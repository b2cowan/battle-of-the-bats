'use client';

import type { ReactNode } from 'react';
import { Bell, Clock, ShieldCheck, TriangleAlert, UserRound, Users } from 'lucide-react';
import SystemScreen, { SystemAction } from '@/components/shared/SystemScreen';
import { CLOSE_SCREEN_WORDS as W, CLOSED_WORDS as D } from '@/lib/account-close-words';
import type { CloseScreenView, PaidTeam } from '@/lib/account-close-screen-server';
import type { PlanStanding } from '@/lib/account-close';
import styles from './close.module.css';

/**
 * THE CLOSE SCREEN'S READ-ONLY PARTS, shared by the in-app screen (Account › Sign-in & security › Close account, Stage 4) and
 * the public page's emailed confirm page (/auth/close-account/confirm, Stage 5: "screen 2's lists in olive cards", and a paid
 * team's owner sees 6b's plan rows there too, §9.4 item 7). One drawing, so one rendering: the web path never says less.
 */

/** The drawing's callout: an 18px icon, a bold first line, then the rest in soft ink (amber warns, olive tells). */
export function Callout({ tone, icon: Icon, lead, children, role }: {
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

/** Frame 6b's card for a paid coach team the person alone owns: the plan's two facts, and who steps in. */
export function PaidTeamCard({ team: t }: { team: PaidTeam }) {
  return (
    <section className={styles.card} aria-label={t.teamName}>
      {t.ends && (
        <>
          <h3 className={styles.head}>{t.otherCoaches.length > 0 ? W.withoutHandOver : W.planHeading}</h3>
          <dl className={styles.figures}>
            <div className={styles.figure}><dt>{W.planFacts.plan}</dt><dd>{W.planFacts.wontRenew}</dd></div>
            {t.ends.standing !== 'retrying' && (
              <div className={styles.figure}>
                <dt>{t.ends.standing === 'trial' ? W.trialRunsTo : W.planFacts.paidThrough}</dt>
                <dd>{t.ends.paidThrough ?? '—'}</dd>
              </div>
            )}
          </dl>
          <p className={styles.fine}>{t.ends.standing === 'trial' ? W.noCharge : t.ends.standing === 'retrying' ? W.stillTaken : W.noRefund}</p>
        </>
      )}
      {t.otherCoaches.length > 0 && (
        <p className={styles.body}>{t.stepIn ? W.stepsIn(t.stepIn) : W.nobodyStepsIn(t.otherCoaches)}</p>
      )}
    </section>
  );
}

/** What ends, the warnings, plans on their card, plans left alone, what stays, and the 14-day undo line (frames 2 to 5). */
export function CloseFacts({ view }: { view: CloseScreenView }) {
  return (
    <>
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
          {view.paidFor.map((p, i) => <p key={i} className={styles.body}>{W.paidForLine(p.team, p.date, p.standing)}</p>)}
          <p className={styles.fine}>{W.paidForNote(view.paidFor.some(p => !p.standing))}</p>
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
    </>
  );
}

export type ClosedResult = {
  until: string; email: string | null;
  plans: { team: string; date: string | null; standing?: PlanStanding }[]; paidFor: { team: string; date: string | null; standing?: PlanStanding }[]; endedNow: string[];
};

/** Frame 8 (D4): every session has ended, so the one action is Back to sign in. */
export function ClosedScreen({ closed }: { closed: ClosedResult }) {
  return (
    <SystemScreen
      icon="mail"
      surface="inline"
      title={D.title}
      notes={[
        ...(closed.email ? [D.emailed(closed.email)] : []),
        ...closed.plans.map(p => D.plan(p.team, p.date, p.standing)),
        ...closed.paidFor.map(p => D.paidFor(p.team, p.date, p.standing)),
        ...closed.endedNow.map(team => D.endedNow(team)),
      ]}
      actions={<SystemAction kind="primary" href="/auth/login">{D.back}</SystemAction>}
    >
      {D.until(closed.until)}
    </SystemScreen>
  );
}
