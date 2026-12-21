'use client';
/**
 * SET UP YOUR CLUB — the club's setup checklist on the kit (Club Tier Stage 1, specimen 10; built to
 * club hub v8). Renders only for a Club owner; every other plan keeps its own setup page (restyled
 * onto the kit in slice 2).
 *
 * Eight steps, each with a REAL done condition (session 1's `computeClubChecklist`) and a button that
 * opens the screen that does the job (A11): the board, the teams, a head coach for every team, the venues, the permits,
 * handing out the time (Scheduling end to end Stage 7), the public page, the budget. ⚖ S7·8: lime on the FIRST open step
 * only, outline on the rest, so the screen has one thing to do next. Families is present — a Club inclusion — but is not a step that can be
 * "done". House league and tournaments are one line each, never steps, for a club that runs neither.
 *
 * ⚖ D6: no tournament plan chooser at the top (A06/A08). v8: the
 * "come back from Overview" sentence sits BESIDE its button, not under the title.
 *
 * ⚖ THE CHECKLIST LETS GO (Stage 13 fix-now 1, F-O1-10): the landing resolver sends a Club owner here at every sign-in
 * while the setup-finished mark is empty. It is set when every step is done and when the owner presses "Go to Overview";
 * a failed mark is ignored. The Overview's "Continue setup" row reads the checklist, not the mark, so the way back stays.
 */
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, AlertTriangle, Users, CalendarDays, Trophy } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import { joinWithAnd, pluralize } from '@/lib/utils';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import ck from './ClubKit.module.css';
import styles from './ClubSetup.module.css';
import LoadingState from '@/components/shared/LoadingState';
import { CLUB_CHECKLIST_NAME, STEP_COPY, handoutAsk, type SetupStepKey } from '@/lib/club-setup-words';
import { CLAIM_WORDS } from '@/lib/preview-claim';

type Step = { key: SetupStepKey; done: boolean; href: string; detail: Record<string, unknown> };
type Checklist = {
  steps: Step[];
  doneCount: number;
  totalSteps: number;
  allDone: boolean;
  families: { available: boolean; href: string };
  optional: { houseLeague: { runs: boolean; href: string }; tournaments: { hosts: boolean; href: string } };
  /** Track P (Session P3): the club came from a claimed preview, so the top line says what stayed. */
  claimedFromPreview?: boolean;
};

/** The fact line under a step — from its own detail, never a guess. */
function stepFact(step: Step): string | null {
  const d = step.detail;
  switch (step.key) {
    case 'board': {
      const joined = (d.joined as { name: string | null; role: string }[] | undefined) ?? [];
      const count = (d.count as number | undefined) ?? 0;
      if (count === 0) return null;
      const named = joined.filter(j => j.name).map(j => `${j.name} (${j.role})`);
      const more = count - named.length;
      return named.length > 0
        ? `${joinWithAnd(named)}${more > 0 ? ` and ${pluralize(more, 'other')}` : ''} ${count === 1 ? 'has' : 'have'} joined`
        : `${pluralize(count, 'board member')} joined`;
    }
    case 'teams': {
      const n = (d.activeTeams as number | undefined) ?? 0;
      return n > 0 ? pluralize(n, 'team') : null;
    }
    case 'coaches': {
      const withHead = (d.withHeadCoach as number | undefined) ?? 0;
      const total = (d.activeTeams as number | undefined) ?? 0;
      const missing = (d.missing as string[] | undefined) ?? [];
      if (total === 0) return 'Add a team first.';
      if (missing.length === 0) return `Every team has a head coach`;
      const named = missing.length <= 3 ? ` · ${joinWithAnd(missing)} ${missing.length === 1 ? 'doesn’t' : 'don’t'}` : '';
      return `${withHead} of ${total} teams have a head coach${named}`;
    }
    case 'venues':
    case 'permits': {
      const n = (d[step.key] as number | undefined) ?? 0;
      return n > 0 ? pluralize(n, step.key === 'venues' ? 'venue' : 'permit') : null;
    }
    case 'handout': {
      const n = (d.sent as number | undefined) ?? 0;
      return n > 0 ? `${pluralize(n, 'schedule')} sent` : null;
    }
    case 'public': {
      // The step ticks on both, so the line says which one is still missing.
      const need = [!d.hasTagline && 'a tagline', !d.hasContactEmail && 'a contact email'].filter(Boolean);
      if (need.length === 0) return 'Your tagline and contact email are saved';
      return need.length === 1 ? `Still needed: ${need[0]}` : null;
    }
    case 'budget': {
      const lines = (d.lines as number | undefined) ?? 0;
      // The fiscal year's NAME ("2026–27" — Stage 3c), from the server.
      const year = d.budgetYear as string | undefined;
      return lines > 0 ? `${pluralize(lines, 'budget line')}${year ? ` for ${year}` : ''}` : null;
    }
  }
}

export default function ClubSetupKit() {
  const { currentOrg, userRole, loading } = useOrg();
  usePageTitle(CLUB_CHECKLIST_NAME);
  const slug = currentOrg?.slug ?? '';
  const base = `/${slug}/admin`;
  const [state, setState] = useState<{ status: 'loading' | 'ready' | 'error'; data: Checklist | null }>({ status: 'loading', data: null });
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  /** Marks setup finished. Best effort: a failed mark never holds the owner here (the legacy page ignores it too). */
  const markFinished = useCallback(
    () => fetch(`/api/admin/org/complete-onboarding?orgSlug=${encodeURIComponent(slug)}`, { method: 'POST' }).catch(() => null),
    [slug],
  );

  const load = useCallback(() => {
    if (!slug) return;
    setState(prev => ({ status: 'loading', data: prev.data }));
    fetch(`/api/admin/org/club-checklist?orgSlug=${encodeURIComponent(slug)}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((data: Checklist) => setState({ status: 'ready', data }))
      .catch(() => setState({ status: 'error', data: null }));
  }, [slug]);

  useEffect(() => { if (userRole === 'owner') load(); }, [load, userRole]);
  // Every step done: setup is finished, and the next sign-in lands on the Overview.
  const allDone = state.data?.allDone === true;
  useEffect(() => { if (allDone) void markFinished(); }, [allDone, markFinished]);

  async function goToOverview() {
    if (leaving) return;
    setLeaving(true);
    await markFinished();
    router.push(base);
  }

  if (loading || !currentOrg || !userRole) return <LoadingState label="Loading the setup steps…" />;

  const { status, data } = state;
  let number = 0;
  // S7·8: the one lime on the page is the first step still to do.
  const firstOpen = data?.steps.find(step => !step.done)?.key;

  return (
    <div className={`${ck.page} ${styles.page}`}>
      <AdminPageHeader eyebrow={CLUB_CHECKLIST_NAME} title={`Get ${currentOrg.name} ready for the season`} />

      {status === 'error' ? (
        <div className={`${ck.notice} ${ck.noticeBad}`} role="alert">
          <AlertTriangle size={15} aria-hidden />
          <div className={ck.noticeBody}>
            The checklist didn’t load.{' '}
            <button type="button" className={ck.link} onClick={load}>Try again</button>
          </div>
        </div>
      ) : !data ? (
        <LoadingState label="Loading the setup steps…" />
      ) : (
        <>
          {data.claimedFromPreview && !data.allDone && (
            // Tab 6.5: what the claim kept and that the sample is gone. Until every step is done, like the checklist itself.
            <div className={`${ck.notice} ${ck.noticeGood}`} role="status">
              <Check size={15} aria-hidden />
              <div className={ck.noticeBody}>{CLAIM_WORDS.landed(currentOrg.name)}</div>
            </div>
          )}
          <ol className={styles.steps}>
            {data.steps.map(step => {
              number += 1;
              const copy = STEP_COPY[step.key];
              const ask = step.key === 'handout'
                ? handoutAsk({ repTeams: step.detail.runsRepTeams === true, houseLeague: step.detail.runsHouseLeague === true })
                : copy.ask;
              const fact = stepFact(step);
              return (
                <li key={step.key} className={`${styles.step}${step.done ? ` ${styles.stepDone}` : ''}`}>
                  <span className={styles.marker} aria-hidden>{step.done ? <Check size={14} strokeWidth={3} /> : number}</span>
                  <div className={styles.stepBody}>
                    <h2 className={styles.stepTitle}>
                      {copy.title}
                      <span className={styles.srOnly}>{step.done ? ' — done' : ' — to do'}</span>
                    </h2>
                    <p className={ck.hint}>{ask}</p>
                    {fact && <p className={styles.fact}>{fact}</p>}
                  </div>
                  <Link href={step.href} className={`btn ${step.key === firstOpen ? 'btn-lime' : 'btn-outline'} ${styles.stepButton}`}>
                    {copy.button}
                  </Link>
                </li>
              );
            })}
            {data.families.available && (
              // A Club inclusion, never a step that can be "done" (specimen 10's note).
              <li className={`${styles.step} ${styles.stepQuiet}`}>
                <span className={styles.marker} aria-hidden><Users size={14} /></span>
                <div className={styles.stepBody}>
                  <h2 className={styles.stepTitle}>Meet your families</h2>
                  <p className={ck.hint}>As rosters fill, every household appears in Families: who owes, who is missing forms.</p>
                </div>
                <Link href={data.families.href} className={`btn btn-outline ${styles.stepButton}`}>Open Families</Link>
              </li>
            )}
          </ol>

          <div className={ck.quietRow}>
            {!data.optional.houseLeague.runs && (
              <span className={ck.quietItem}>
                <CalendarDays size={14} aria-hidden />Running a house league too? <Link href={data.optional.houseLeague.href} className={ck.link}>Set up a season</Link>
              </span>
            )}
            {!data.optional.tournaments.hosts && (
              <span className={ck.quietItem}>
                <Trophy size={14} aria-hidden />Hosting a tournament? <Link href={data.optional.tournaments.href} className={ck.link}>Run one</Link>
              </span>
            )}
          </div>

          <div className={styles.foot}>
            <button type="button" className={`btn btn-outline ${styles.overviewDoor}`} onClick={() => void goToOverview()} disabled={leaving}>
              Go to Overview
            </button>
            <span className={ck.hint}>You can come back to this checklist from Overview at any time.</span>
          </div>
        </>
      )}
    </div>
  );
}
