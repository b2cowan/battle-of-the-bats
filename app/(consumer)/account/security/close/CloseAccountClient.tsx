'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, ChevronRight, FileText, TriangleAlert, Users } from 'lucide-react';
import CodeAgainWindow, { type CodeAgainCheck } from '@/components/shared/CodeAgainWindow';
import { CODE_AGAIN_ROUTE, type CodeAgainProof, type CodeAgainRefusal } from '@/lib/code-again';
import { CODE_AGAIN_MANUAL_HEADER } from '@/components/shared/CodeAgainProvider';
import { coachWarmAttr } from '@/lib/coach-warm-preview';
import { AdminKitProvider, PortalKitRoot } from '@/components/admin/AdminKitProvider';
import MakeCoOwnerDialog, { coOwnerCandidates } from '@/components/admin/kit/club/MakeCoOwnerDialog';
import type { KitMember } from '@/components/admin/kit/club/members-types';
import { DeletionRequestWindow, useDeletionRequest } from '@/components/billing/DeletionRequest';
import HandOverTeamDialog, { handOverCandidates } from '@/components/coaches/HandOverTeamDialog';
import type { StaffMember } from '@/components/coaches/CoachStaffSheet';
import {
  CLOSE_CONFIRM_WORDS as C, CLOSE_REFUSALS, CLOSE_SCREEN_WORDS as W, type CloseRefusal,
} from '@/lib/account-close-words';
import type { CloseScreenView, PaidTeam } from '@/lib/account-close-screen-server';
import { Callout, CloseFacts, ClosedScreen, PaidTeamCard, type ClosedResult } from './CloseFacts';
import PageNotice from '@/components/shared/PageNotice';
import accountStyles from '../../account.module.css';
import styles from './close.module.css';

type Closed = ClosedResult;
type Window =
  | null
  | { kind: 'confirm' }
  | { kind: 'coOwner'; orgSlug: string; orgName: string; admins: KitMember[] }
  | { kind: 'delete'; orgSlug: string; orgName: string }
  | { kind: 'handOver'; team: PaidTeam; staff: StaffMember[] };

/**
 * The close screen's one client part (drawing frames 2 to 8). It draws what the server read, opens the windows, and sends
 * the close. Nothing here decides who may close: the route asks the engine again, and a club left with no owner is refused
 * there too.
 */
export default function CloseAccountClient({ view, viewerUserId }: { view: CloseScreenView; viewerUserId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState<Window>(null);
  const [error, setError] = useState<string | null>(null);
  const [closed, setClosed] = useState<Closed | null>(null);
  const [loading, setLoading] = useState(false);

  const blockedByClubs = view.clubs.some(c => c.state === 'needs');
  const ownerBand = W.soleOwnerLead(view.clubs.filter(c => c.state === 'needs').map(c => c.orgName));
  // Two-step on: the code is the proof. Off: the password, so a person with none sets one first (§9.2, ruled).
  const needsPassword = !view.twoStep && !view.hasPassword;
  const canClose = !blockedByClubs && !needsPassword;

  /** The close itself. `manual`: the screen's own window already asked; the product-wide one stays out of it. */
  async function sendClose(body: { password?: string }): Promise<{ ok: true } | { ok: false; code: CloseRefusal | string; error: string }> {
    let res: Response;
    try {
      res = await fetch('/api/account/close', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', [CODE_AGAIN_MANUAL_HEADER]: 'manual' },
        body: JSON.stringify(body),
      });
    } catch {
      // Sent, but no answer came back: the close may have happened (its email says so), so never "nothing changed".
      return { ok: false, code: 'no_answer', error: CLOSE_REFUSALS.no_answer };
    }
    const data = await res.json().catch(() => ({})) as Partial<Closed> & { ok?: boolean; code?: string; error?: string };
    if (res.ok && data.ok) {
      setClosed({ until: data.until ?? '', email: data.email ?? view.email, plans: data.plans ?? [], paidFor: data.paidFor ?? [], endedNow: data.endedNow ?? [] });
      return { ok: true };
    }
    // A club found to need an owner only now (a co-owner left meanwhile): the screen reads again and shows its row.
    if (data.code === 'sole_owner') router.refresh();
    return { ok: false, code: data.code ?? 'failed', error: data.error ?? CLOSE_REFUSALS.failed };
  }

  /** Frame 7a: the password, checked by the close route itself. Frame 7b: the code first, then the close. */
  async function check(proof: CodeAgainProof): Promise<CodeAgainCheck> {
    setError(null);
    if ('password' in proof) {
      const r = await sendClose({ password: proof.password });
      if (r.ok) return { ok: true };
      if (r.code === 'wrong_password') return { ok: false, refusal: 'wrong_password' };
      if (r.code === 'too_many_tries') return { ok: false, refusal: 'too_many_tries' };
      setError(r.error);
      return { ok: true }; // the window closes; the screen says why nothing changed
    }
    const res = await fetch(CODE_AGAIN_ROUTE, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(proof),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({})) as { code?: CodeAgainRefusal };
      return { ok: false, refusal: data.code ?? 'not_checked' };
    }
    const r = await sendClose({});
    if (!r.ok) setError(r.error);
    return { ok: true };
  }

  async function openCoOwner(orgSlug: string, orgName: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/members?orgSlug=${encodeURIComponent(orgSlug)}`, { cache: 'no-store' });
      // A list that could not be read is said as such, never shown as "no admins to choose" (/review 2026-12-15).
      if (!res.ok) { setError(W.listFailed); return; }
      const members = await res.json() as KitMember[];
      setOpen({ kind: 'coOwner', orgSlug, orgName, admins: coOwnerCandidates(members, viewerUserId) });
    } catch {
      setError(W.listFailed);
    } finally {
      setLoading(false);
    }
  }

  async function openHandOver(team: PaidTeam) {
    if (!team.teamId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/coaches/${team.orgSlug}/teams/${team.teamId}/staff`, { cache: 'no-store' });
      if (!res.ok) { setError(W.listFailed); return; }
      const json = await res.json() as { staff?: StaffMember[] };
      setOpen({ kind: 'handOver', team, staff: handOverCandidates(json.staff ?? [], viewerUserId) });
    } catch {
      setError(W.listFailed);
    } finally {
      setLoading(false);
    }
  }

  // Frame 8 (D4): every session has ended, so the one action is Back to sign in. The confirmation stands alone: the
  // "Close my account" heading belongs to the screen before the close, not to the closed state (owner 2026-12-16).
  if (closed) return <ClosedScreen closed={closed} />;

  return (
    <>
    <h2 className={accountStyles.paneHeading} data-bar-named="">{W.title}</h2>
    <div className={styles.stack}>
      <p className={styles.lead}>{W.lead}</p>

      {/* Frame 6a: a club this person alone owns. Close stays off, with its reason, until each is sorted. */}
      {view.clubs.length > 0 && blockedByClubs && (
        <Callout tone="amber" icon={TriangleAlert} role="status" lead={ownerBand.lead}>{ownerBand.text}</Callout>
      )}
      {/* One card per club, named once. A club that needs the person carries its two ways out; a sorted one carries a tick.
          Never an empty circle for "not yet": it reads as a radio button nobody can press (owner 2026-12-16). */}
      {view.clubs.map(c => {
        const headId = `close-club-${c.orgId}`;
        return (
          <section key={c.orgId} className={styles.card} aria-labelledby={headId}>
            <div className={styles.clubHead}>
              {c.state !== 'needs' && <span className={styles.tickOn} aria-hidden><CheckCircle2 size={18} /></span>}
              <div className={styles.rowText}>
                <h3 id={headId} className={styles.head}>{c.orgName}</h3>
                <span className={styles.rowSub}>{c.state === 'needs' ? W.clubNeeds : c.state === 'requested' ? W.clubRequested : W.clubFine}</span>
              </div>
            </div>
            {c.state === 'needs' && (
              <div>
                <button type="button" className={styles.actionRow} disabled={loading} onClick={() => void openCoOwner(c.orgSlug, c.orgName)}>
                  <span className={styles.wayIcon} aria-hidden><Users size={18} /></span>
                  <span className={styles.rowText}>
                    <span className={styles.rowLabel}>{W.makeCoOwner}</span>
                    <span className={styles.rowSub}>{W.makeCoOwnerSub(view.twoStep)}</span>
                  </span>
                  <ChevronRight size={18} aria-hidden className={styles.chevron} />
                </button>
                <button type="button" className={styles.actionRow} disabled={loading} onClick={() => setOpen({ kind: 'delete', orgSlug: c.orgSlug, orgName: c.orgName })}>
                  <span className={styles.wayIcon} aria-hidden><FileText size={18} /></span>
                  <span className={styles.rowText}>
                    <span className={styles.rowLabel}>{W.askToDelete}</span>
                    <span className={styles.rowSub}>{W.askToDeleteSub}</span>
                  </span>
                  <ChevronRight size={18} aria-hidden className={styles.chevron} />
                </button>
              </div>
            )}
          </section>
        );
      })}

      {/* Frame 6b: a paid coach team the person alone owns. Never a block; handing over is optional. */}
      {view.paidTeams.map(t => (
        <div key={t.orgId} className={styles.ways}>
          <Callout tone="olive" icon={Users} lead={W.paidTeamLead(t.teamName, t.otherCoaches)} />
          {t.otherCoaches.length > 0 && t.teamId && t.orgSlug && (
            <button type="button" className={styles.wayRow} disabled={loading} onClick={() => void openHandOver(t)}>
              <span className={styles.wayIcon} aria-hidden><Users size={18} /></span>
              <span className={styles.rowText}>
                <span className={styles.rowLabel}>{W.handOver}</span>
                <span className={styles.rowSub}>{W.handOverSub(t.ends?.paidThrough ?? null, view.twoStep)}</span>
              </span>
              <ChevronRight size={18} aria-hidden className={styles.chevron} />
            </button>
          )}
          <PaidTeamCard team={t} />
        </div>
      ))}

      <CloseFacts view={view} />

      {needsPassword && (
        <Callout tone="amber" icon={TriangleAlert} role="status">
          {W.noPassword}{' '}
          <Link href="/auth/forgot-password" className={styles.inlineLink}>{W.setPassword}</Link>
        </Callout>
      )}

      {/* The product's one notice line (One app Track C, C2-B): an error stays and is announced. */}
      {error && <PageNotice notice={{ tone: 'bad', text: error }} inline />}

      {/* D1: the one lime is Keep my account; Close my account is the white button, easy to find, hard to hit by accident. */}
      <div className={styles.ctas}>
        <Link href="/account/security" className={styles.ctaPrimary}>{W.keep}</Link>
        <button type="button" className={styles.ctaGhost} disabled={!canClose} onClick={() => { setError(null); setOpen({ kind: 'confirm' }); }}>
          {W.close}
        </button>
        {blockedByClubs && <p className={styles.fine}>{W.closeOff}</p>}
      </div>

      {open?.kind === 'confirm' && (
        <CodeAgainWindow
          title={C.title}
          lead={view.twoStep ? C.codeLead : C.passwordLead}
          confirm={C.confirm}
          password={!view.twoStep}
          danger
          check={check}
          onDone={() => setOpen(null)}
        />
      )}

      {/* The club's own windows, exactly as on Members and Settings (the admin's kit). */}
      {(open?.kind === 'coOwner' || open?.kind === 'delete') && (
        <AdminKitProvider on>
          <PortalKitRoot>
            {open.kind === 'coOwner' && (
              <MakeCoOwnerDialog
                orgName={open.orgName}
                orgQuery={`?orgSlug=${encodeURIComponent(open.orgSlug)}`}
                admins={open.admins}
                onClose={() => setOpen(null)}
                onDone={() => { setOpen(null); router.refresh(); }}
              />
            )}
            {open.kind === 'delete' && (
              <DeleteClubWindow orgSlug={open.orgSlug} orgName={open.orgName} onClose={() => setOpen(null)} onSent={() => { setOpen(null); router.refresh(); }} />
            )}
          </PortalKitRoot>
        </AdminKitProvider>
      )}

      {/* The coaches portal's own hand-over window, opened with nobody chosen (Stage 3 B). */}
      {open?.kind === 'handOver' && open.team.teamId && (
        <div style={{ display: 'contents' }} {...coachWarmAttr}>
          <HandOverTeamDialog
            orgSlug={open.team.orgSlug}
            teamId={open.team.teamId}
            teamName={open.team.teamName}
            staff={open.staff}
            onClose={() => setOpen(null)}
            onDone={() => { setOpen(null); router.refresh(); }}
          />
        </div>
      )}
    </div>
    </>
  );
}

/** "Ask us to delete the club": the existing request window, read for this club (the owner-only route). */
function DeleteClubWindow({ orgSlug, orgName, onClose, onSent }: { orgSlug: string; orgName: string; onClose: () => void; onSent: () => void }) {
  const { read } = useDeletionRequest(orgSlug);
  if (read.status !== 'ready') return null;
  // No plan name or date here: the store app shows no plan (test 10). The close screen itself says what closing does to it.
  return <DeletionRequestWindow orgSlug={orgSlug} orgName={orgName} workspace="club" facts={read.data} paid={null} onClose={onClose} onSent={onSent} />;
}
