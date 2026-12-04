'use client';
import { useState, useEffect, useCallback } from 'react';
import { Trash2, Check, X, ShieldCheck } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { STAFF_KIND_COPY, staffKindWord, type CoachCapabilities, type StaffKind } from '@/lib/coach-capabilities';
import KitDialog from '@/components/shared/KitDialog';
import styles from '../rep-teams.module.css';
import LoadingState from '@/components/shared/LoadingState';

/**
 * ⚠ The SERVER's type, not a structural copy of it. This page carried its own hand-written twin
 * until A1 (2026-08-03), which is exactly why A1's `roster` retirement did not show up here as a
 * compile error the way it did in every other caller — the copy kept declaring a field the model no
 * longer has, and `grantSummary` below went on reporting on it. Aliasing the real type is what makes
 * the next grant change a build failure here instead of a silent divergence.
 */
type Caps = CoachCapabilities;
interface Assistant {
  coachId: string; teamId: string; teamName: string; programYearName: string;
  displayName: string | null; email: string | null; capabilities: Caps;
  /** The kind the head coach chose (mig 288) — a label; null on rows written before it. */
  staffKind: StaffKind | null;
}
interface PendingInvite {
  id: string; teamId: string; teamName: string | null; invitedEmail: string;
  status: 'pending' | 'pending_approval'; staffKind: StaffKind | null; expiresAt: string;
}

/** "Team treasurer" / "Helper" / … — the word the head coach chose, or the derived one for older rows. */
const kindWord = (a: Assistant) => staffKindWord(a.capabilities, a.staffKind);
const inviteKindWord = (p: PendingInvite) => STAFF_KIND_COPY[p.staffKind ?? 'assistant'].name;

// Additive: an assistant always has the coaching basics; show what's granted BEYOND them and
// anything turned OFF, so the summary never hides the base access.
function grantSummary(c: Caps): string {
  const grants: string[] = [];
  if (c.money === 'read') grants.push('money: view');
  if (c.money === 'write') grants.push('money: edit');
  if (c.rosterPii) grants.push('contacts & DOB');
  if (c.notes) grants.push('internal notes');
  if (c.documents === 'manage') grants.push('manage team forms');
  // `documents` alone is blank TEAM forms; a player's signed waiver / medical consent needs
  // contacts too (canViewPlayerDocuments). Naming it plain "documents" here let an admin read
  // this row as covering player files when it did not — and, once contacts are also granted,
  // miss that it now does. Say which. (/review 2026-07-31)
  if (c.documents !== 'off' && c.rosterPii) grants.push("players' signed forms");
  if (c.announcementsSend) grants.push('send announcements');
  if (c.tryouts) grants.push('tryouts');
  // Manage staff (2026-09-13): the one grant that reaches the others — an admin reading "who can
  // change what people see on this team?" needs it on the row.
  if (c.manageStaff) grants.push('manage staff');
  // Run tournaments (2026-09-13): the one grant that reaches OTHER teams' coaches and their payments.
  if (c.tournaments) grants.push('run tournaments');
  if (c.registerTournaments) grants.push('register for tournaments');
  const off: string[] = [];
  // A1 (2026-08-03): "no roster" left this list with the switch that produced it. Names are baseline
  // now, and the roster PAGE follows record access rather than a grant an admin can read off a row.
  if (!c.schedule) off.push('schedule');
  if (!c.attendance) off.push('attendance');
  if (!c.lineups) off.push('lineups');
  if (c.documents === 'off') off.push('team forms');
  if (grants.length === 0 && off.length === 0) return 'Coaching basics only';
  const segs = ['Coaching basics'];
  if (grants.length) segs.push('+ ' + grants.join(' · '));
  if (off.length) segs.push('(no ' + off.join(', ') + ')');
  return segs.join(' ');
}

// The page's panels — the kit card (the last one sits flush) — and the faint lines under each name.
const panel = { padding: '1rem', marginBottom: '1rem', background: 'var(--card-bg)', border: '1px solid var(--home-line)', borderRadius: '8px' };
const lastPanel = { padding: '1rem', background: 'var(--card-bg)', border: '1px solid var(--home-line)', borderRadius: '8px' };
const whoInk = { color: 'var(--text-tertiary)', fontSize: '0.85rem' };
const staffMeta = { margin: '0.1rem 0 0', fontSize: '0.82rem', color: 'var(--text-tertiary)' };

export default function AdminAssistantCoachesPage() {
  const { currentOrg } = useOrg();
  const orgSlug = currentOrg?.slug ?? '';
  const orgQuery = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';

  const [assistants, setAssistants] = useState<Assistant[]>([]);
  const [pending, setPending] = useState<PendingInvite[]>([]);
  const [requireApproval, setRequireApproval] = useState(false);
  // The SERVER decides who may write — trust its answer, not a client-derived role. `canWrite`: act on the rows shown (the
  // owner, an admin, or someone who runs their levels, whose rows are their levels' teams — Team Structure Stage 2a).
  // `canChangeSetting`: the club-wide approval switch, the owner's and an admin's only (ruling y).
  const [canWrite, setCanWrite] = useState(false);
  const [canChangeSetting, setCanChangeSetting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingSetting, setSavingSetting] = useState(false);
  const [error, setError] = useState('');
  const [removingAssistant, setRemovingAssistant] = useState<Assistant | null>(null);

  const load = useCallback(async () => {
    if (!orgSlug) return;
    setLoading(true); setError('');
    try {
      const res = await fetch(`/api/admin/rep-teams/assistant-coaches${orgQuery}`);
      if (!res.ok) throw new Error('Could not load assistant coaches.');
      const data = await res.json();
      setAssistants(data.assistants ?? []);
      setPending(data.pendingInvites ?? []);
      setRequireApproval(!!data.requireApproval);
      setCanWrite(!!data.canWrite);
      setCanChangeSetting(!!data.canChangeSetting);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load assistant coaches.');
    } finally {
      setLoading(false);
    }
  }, [orgSlug, orgQuery]);

  useEffect(() => { void load(); }, [load]);

  async function toggleApproval(next: boolean) {
    setSavingSetting(true);
    setRequireApproval(next); // optimistic
    try {
      const res = await fetch(`/api/admin/org/coach-settings${orgQuery}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ require_assistant_approval: next }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setRequireApproval(!next); // revert
    } finally {
      setSavingSetting(false);
    }
  }

  async function act(payload: Record<string, unknown>, busyKey: string) {
    setBusyId(busyKey);
    try {
      const res = await fetch(`/api/admin/rep-teams/assistant-coaches${orgQuery}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error();
      await load();
    } catch {
      setError('That action could not be completed.');
    } finally {
      setBusyId(null);
    }
  }

  const approvalPending = pending.filter(p => p.status === 'pending_approval');
  const awaitingAccept = pending.filter(p => p.status === 'pending');

  return (
    <div className={styles.page}>
      {/* Header — the way back is the eyebrow's "Rep Teams" (the same door as on every Rep Teams page);
          the page's framing, which tells an owner that head coaches set their own staff and this is the
          override, sits word for word at the top of the body it frames (F3). */}
      {/* ⚖ No title of its own: Rep teams' frame names the place and lights this tab (Club Tier Stage 13i, A2). */}
      <p className={styles.kitLede}>Oversight across your teams. Head coaches invite and set their own staff — assistant coaches, team managers, treasurers and helpers — and this is your view + override.</p>

      {error && <p className={styles.errorText}>{error}</p>}

      {/* Approval setting */}
      <section style={panel}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <ShieldCheck size={18} style={{ color: 'var(--text-tertiary)', marginTop: 2 }} />
            <div>
              <p style={{ margin: 0, fontWeight: 600 }}>Require admin approval</p>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: 'var(--white-55)', maxWidth: 560 }}>
                When on, a head coach&apos;s assistant invite waits for an admin to approve it here before the invite email is sent.
                Leave off (default) to let head coaches add their own assistants directly.
              </p>
            </div>
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: canChangeSetting ? 'pointer' : 'default', opacity: canChangeSetting ? 1 : 0.6 }}>
            <input type="checkbox" checked={requireApproval} disabled={!canChangeSetting || savingSetting}
              onChange={e => toggleApproval(e.target.checked)} />
            <span style={{ fontSize: '0.85rem' }}>{requireApproval ? 'On' : 'Off'}</span>
          </label>
        </div>
      </section>

      {loading && <LoadingState label="Loading assistant coaches…" />}

      {/* Awaiting approval */}
      {approvalPending.length > 0 && (
        <section style={panel}>
          <h2 style={{ margin: '0 0 0.6rem', fontSize: '1rem' }}>Awaiting your approval ({approvalPending.length})</h2>
          {approvalPending.map(p => (
            <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0', borderTop: '1px solid var(--border-2)', flexWrap: 'wrap' }}>
              <div>
                <span style={{ fontWeight: 600 }}>{p.invitedEmail}</span>
                {/* Which KIND is being approved — an admin approving a helper is answering a different
                    question from one approving a team treasurer with the books. */}
                <span style={whoInk}> — {p.teamName ?? 'a team'} · as {inviteKindWord(p).toLowerCase()}</span>
              </div>
              {canWrite && (
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button className="btn btn-lime" style={{ fontSize: '0.78rem', padding: '0.3rem 0.7rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                    disabled={busyId === p.id} onClick={() => act({ action: 'approve', inviteId: p.id }, p.id)}>
                    <Check size={13} /> Approve
                  </button>
                  <button className="btn btn-ghost" style={{ fontSize: '0.78rem', padding: '0.3rem 0.7rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                    disabled={busyId === p.id} onClick={() => act({ action: 'decline', inviteId: p.id }, p.id)}>
                    <X size={13} /> Decline
                  </button>
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Invited, awaiting acceptance */}
      {awaitingAccept.length > 0 && (
        <section style={panel}>
          <h2 style={{ margin: '0 0 0.6rem', fontSize: '1rem' }}>Invited — awaiting acceptance ({awaitingAccept.length})</h2>
          {awaitingAccept.map(p => (
            <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0', borderTop: '1px solid var(--border-2)', flexWrap: 'wrap' }}>
              <div>
                <span style={{ fontWeight: 600 }}>{p.invitedEmail}</span>
                <span style={whoInk}> — {p.teamName ?? 'a team'} · as {inviteKindWord(p).toLowerCase()}</span>
              </div>
              {canWrite && (
                <button className="btn btn-ghost" style={{ fontSize: '0.78rem', padding: '0.3rem 0.7rem' }}
                  disabled={busyId === p.id} onClick={() => act({ action: 'decline', inviteId: p.id }, p.id)}>
                  Revoke
                </button>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Active assistants */}
      <section style={lastPanel}>
        <h2 style={{ margin: '0 0 0.6rem', fontSize: '1rem' }}>Active staff ({assistants.length})</h2>
        {!loading && assistants.length === 0 && (
          <p className={styles.muted}>No staff yet. Head coaches add their own from a team&apos;s Staff page.</p>
        )}
        {assistants.map(a => (
          <div key={a.coachId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', padding: '0.6rem 0', borderTop: '1px solid var(--border-2)', flexWrap: 'wrap' }}>
            <div>
              <p style={{ margin: 0, fontWeight: 600 }}>{a.displayName || a.email || kindWord(a)}</p>
              <p style={staffMeta}>
                {kindWord(a)} · {a.teamName}{a.programYearName ? ` · ${a.programYearName}` : ''}{a.email && a.displayName ? ` · ${a.email}` : ''}
              </p>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.78rem', color: 'var(--white-55)' }}>{grantSummary(a.capabilities)}</p>
            </div>
            {canWrite && (
              <button className="btn btn-ghost" style={{ fontSize: '0.78rem', padding: '0.3rem 0.6rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                disabled={busyId === a.coachId}
                onClick={() => setRemovingAssistant(a)}>
                <Trash2 size={13} /> Remove
              </button>
            )}
          </div>
        ))}
      </section>

      {removingAssistant && (
        <KitDialog
          kind="question"
          title={`Remove ${removingAssistant.displayName || removingAssistant.email || 'this assistant'}?`}
          onClose={() => setRemovingAssistant(null)}
          openOn="panel"
          footer={(
            <>
              <button type="button" className="btn btn-outline" onClick={() => setRemovingAssistant(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  const target = removingAssistant;
                  setRemovingAssistant(null);
                  void act({ action: 'remove', coachId: target.coachId }, target.coachId);
                }}
              >
                Remove
              </button>
            </>
          )}
        >
          <p>They lose access to {removingAssistant.teamName} immediately.</p>
        </KitDialog>
      )}
    </div>
  );
}
