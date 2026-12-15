'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, CheckCircle2, ChevronRight, Circle, Clock, FileText, ShieldCheck, TriangleAlert, UserRound, Users } from 'lucide-react';
import CodeAgainWindow, { type CodeAgainCheck } from '@/components/shared/CodeAgainWindow';
import SystemScreen, { SystemAction } from '@/components/shared/SystemScreen';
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
  CLOSE_CONFIRM_WORDS as C, CLOSE_REFUSALS, CLOSE_SCREEN_WORDS as W, CLOSED_WORDS as D, type CloseRefusal,
} from '@/lib/account-close-words';
import type { CloseScreenView, PaidTeam } from '@/lib/account-close-screen-server';
import styles from './close.module.css';

/** The drawing's callout: an 18px icon, a bold first line, then the rest in soft ink (amber warns, olive tells). */
function Callout({ tone, icon: Icon, lead, children, role }: {
  tone: 'amber' | 'olive'; icon: typeof Clock; lead?: string; children?: ReactNode; role?: 'status';
}) {
  return (
    <div className={tone === 'amber' ? styles.calloutAmber : styles.calloutOlive} role={role}>
      <span className={styles.calloutIcon} aria-hidden><Icon size={18} /></span>
      <div className={styles.calloutBody}>
        {lead && <strong>{lead}</strong>}
        {children && <span className={lead ? styles.calloutText : undefined}>{children}</span>}
      </div>
    </div>
  );
}

const ROW_ICONS = { signIn: ShieldCheck, child: UserRound, seat: Users, alerts: Bell } as const;

type Closed = { until: string; email: string | null; plans: { team: string; date: string | null }[]; paidFor: { team: string; date: string | null }[]; endedNow: string[] };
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

  // Frame 8 (D4): every session has ended, so the one action is Back to sign in.
  if (closed) {
    return (
      <SystemScreen
        icon="mail"
        surface="inline"
        title={D.title}
        notes={[
          ...(closed.email ? [D.emailed(closed.email)] : []),
          ...closed.plans.map(p => D.plan(p.team, p.date)),
          ...closed.paidFor.map(p => D.paidFor(p.team, p.date)),
          ...closed.endedNow.map(team => D.endedNow(team)),
        ]}
        actions={<SystemAction kind="primary" href="/auth/login">{D.back}</SystemAction>}
      >
        {D.until(closed.until)}
      </SystemScreen>
    );
  }

  return (
    <div className={styles.stack}>
      <p className={styles.lead}>{W.lead}</p>

      {/* Frame 6a: a club this person alone owns. Close stays off, with its reason, until each has a tick. */}
      {view.clubs.length > 0 && blockedByClubs && (
        <Callout tone="amber" icon={TriangleAlert} role="status" lead={ownerBand.lead}>{ownerBand.text}</Callout>
      )}
      {view.clubs.length > 0 && (
        <section className={styles.card} aria-labelledby="close-clubs">
          <h3 id="close-clubs" className={styles.head}>{W.clubsHeading}</h3>
          <ul className={styles.rows}>
            {view.clubs.map(c => (
              <li key={c.orgId} className={styles.row}>
                <span className={c.state === 'needs' ? styles.tickOff : styles.tickOn} aria-hidden>
                  {c.state === 'needs' ? <Circle size={18} /> : <CheckCircle2 size={18} />}
                </span>
                <span className={styles.rowText}>
                  <span className={styles.rowLabel}>{c.orgName}</span>
                  <span className={styles.rowSub}>{c.state === 'needs' ? W.clubNeeds : c.state === 'requested' ? W.clubRequested : W.clubFine}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {view.clubs.filter(c => c.state === 'needs').map(c => (
            <div key={`ways-${c.orgId}`} className={styles.ways}>
              <button type="button" className={styles.wayRow} disabled={loading} onClick={() => void openCoOwner(c.orgSlug, c.orgName)}>
                <span className={styles.wayIcon} aria-hidden><Users size={18} /></span>
                <span className={styles.rowText}>
                  <span className={styles.rowLabel}>{W.makeCoOwner}{view.clubs.filter(x => x.state === 'needs').length > 1 ? ` · ${c.orgName}` : ''}</span>
                  <span className={styles.rowSub}>{W.makeCoOwnerSub(view.twoStep)}</span>
                </span>
                <ChevronRight size={18} aria-hidden className={styles.chevron} />
              </button>
              <button type="button" className={styles.wayRow} disabled={loading} onClick={() => setOpen({ kind: 'delete', orgSlug: c.orgSlug, orgName: c.orgName })}>
                <span className={styles.wayIcon} aria-hidden><FileText size={18} /></span>
                <span className={styles.rowText}>
                  <span className={styles.rowLabel}>{W.askToDelete}{view.clubs.filter(x => x.state === 'needs').length > 1 ? ` · ${c.orgName}` : ''}</span>
                  <span className={styles.rowSub}>{W.askToDeleteSub}</span>
                </span>
                <ChevronRight size={18} aria-hidden className={styles.chevron} />
              </button>
            </div>
      ))}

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
          <section className={styles.card} aria-label={t.teamName}>
          {t.ends && (
            <>
              <h3 className={styles.head}>{t.otherCoaches.length > 0 ? W.withoutHandOver : W.planHeading}</h3>
              <dl className={styles.figures}>
                <div className={styles.figure}><dt>{W.planFacts.plan}</dt><dd>{W.planFacts.wontRenew}</dd></div>
                <div className={styles.figure}><dt>{W.planFacts.paidThrough}</dt><dd>{t.ends.paidThrough ?? '—'}</dd></div>
              </dl>
              <p className={styles.fine}>{W.noRefund}</p>
            </>
          )}
          {t.otherCoaches.length > 0 && (
            <p className={styles.body}>{t.stepIn ? W.stepsIn(t.stepIn) : W.nobodyStepsIn(t.otherCoaches)}</p>
          )}
          </section>
        </div>
      ))}

      <section className={styles.card} aria-labelledby="close-ends">
        <h3 id="close-ends" className={styles.head}>{W.endsHeading}</h3>
        <ul className={styles.rows}>
          {view.ends.map((r, i) => (
            <li key={i} className={styles.row}>
              {(() => { const Icon = ROW_ICONS[r.icon]; return <span className={styles.rowIcon} aria-hidden><Icon size={18} /></span>; })()}
              <span className={styles.rowText}>
                <span className={styles.rowLabel}>{r.label}</span>
                <span className={styles.rowSub}>{r.sub}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Frames 4 and 5: warnings are lines, never gates (ruling 3). */}
      {view.notices.map((n, i) => (
        <Callout key={i} tone={n.tone} icon={n.tone === 'amber' ? TriangleAlert : Users} lead={n.lead} role="status">{n.text}</Callout>
      ))}

      {/* The Stage 4 ask (2026-12-15): plans on this person's card on teams they don't alone own stop renewing too. */}
      {view.paidFor.length > 0 && (
        <section className={styles.card} aria-labelledby="close-paid-for">
          <h3 id="close-paid-for" className={styles.head}>{W.paidForHeading}</h3>
          {view.paidFor.map((p, i) => <p key={i} className={styles.body}>{W.paidForLine(p.team, p.date)}</p>)}
          <p className={styles.fine}>{W.paidForNote}</p>
        </section>
      )}
      {view.plansLeft.map((line, i) => <p key={`left-${i}`} className={styles.fine}>{line}</p>)}

      <section className={styles.card} aria-labelledby="close-stays">
        <h3 id="close-stays" className={styles.head}>{W.staysHeading}</h3>
        {view.childRecords.map((line, i) => <p key={i} className={styles.stayLine}>{line}</p>)}
        {view.records && (
          <>
            <p className={styles.stayLine}>{view.records.lead}</p>
            <dl className={styles.figures}>
              {view.records.rows.map(r => (
                <div key={r.label} className={styles.figure}><dt>{r.label}</dt><dd>{r.count}</dd></div>
              ))}
            </dl>
          </>
        )}
        <p className={styles.stayLine}>{W.law}</p>
      </section>

      <Callout tone="olive" icon={Clock}>
        {W.undo(view.plansThatRenewAgain).before}<strong>{view.email}</strong>{W.undo(view.plansThatRenewAgain).after}
      </Callout>

      {needsPassword && (
        <Callout tone="amber" icon={TriangleAlert} role="status">
          {W.noPassword}{' '}
          <Link href="/auth/forgot-password" className={styles.inlineLink}>{W.setPassword}</Link>
        </Callout>
      )}

      {error && <p className={styles.noticeBad} role="alert">{error}</p>}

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
  );
}

/** "Ask us to delete the club": the existing request window, read for this club (the owner-only route). */
function DeleteClubWindow({ orgSlug, orgName, onClose, onSent }: { orgSlug: string; orgName: string; onClose: () => void; onSent: () => void }) {
  const { read } = useDeletionRequest(orgSlug);
  if (read.status !== 'ready') return null;
  // No plan line here: the store app shows no plan (test 10), and the club's paid period is the request's own business.
  return <DeletionRequestWindow orgSlug={orgSlug} orgName={orgName} workspace="club" facts={read.data} paid={null} onClose={onClose} onSent={onSent} />;
}
