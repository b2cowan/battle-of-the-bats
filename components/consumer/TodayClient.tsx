'use client';

import { useCallback, useEffect, useState } from 'react';
import { asIs, QuietMiss, useFreshOnReturn, type QuietRead } from '@/lib/hooks/useFreshOnReturn';
import LoadingState from '@/components/shared/LoadingState';
import { APP_LOADING } from '@/lib/bar-loading-words';
import Link from 'next/link';
import { ChevronRight, Search, Radio } from 'lucide-react';
import type { TodayPayload, TodayEvent, TodayNeed } from '@/lib/today';
import { tournamentToday, utcToZonedInputs, addCalendarDays, formatInOrgZone, formatWeekdayDate, zonedWallClockToUtc } from '@/lib/timezone';
import { formatTime } from '@/lib/utils';
import { attendanceLine } from '@/lib/my-schedule-view';
import { NO_SCORE_YET } from '@/lib/game-status';
import { coachWarmAttr } from '@/lib/coach-warm-preview';
import { BAR_ACTIONS, todayDateLabel } from '@/lib/consumer-page-bar';
import { fireConsumerEvent } from '@/lib/consumer-events-client';
import { clearTripFromToday, markTripFromTodayOnClick } from '@/lib/from-today';
import PendingInvitationsCard from '@/components/home/PendingInvitationsCard';
import FindTeamButton from './FindTeamButton';
import {
  useHideWorkspace, PastFollows, HiddenWorkspaces, HideRow, LapsedCard, WorkspaceCard, WaitingWorkspaceCard, FollowCard, OrgCard,
} from './HomePersonalization';
import PageNotice, { useNotice } from '@/components/shared/PageNotice';
import { stepDownNoticeText, takeStepDownNotice } from '@/lib/owner-step-down';
import home from './HomePersonalization.module.css';
import warm from './warmTheme.module.css';
import styles from './TodayClient.module.css';

/** A club-local day (YYYY-MM-DD) in words: "Today", "Tomorrow", "Saturday" within the week, else "Saturday, January 9". */
function dayName(date: string): string {
  const today = tournamentToday();
  if (date === today) return 'Today';
  if (date === addCalendarDays(today, 1)) return 'Tomorrow';
  if (date > today && date <= addCalendarDays(today, 6)) {
    return formatInOrgZone(zonedWallClockToUtc(date, '12:00') ?? `${date}T12:00:00Z`, { weekday: 'long' });
  }
  return formatWeekdayDate(date);
}

/** "Tonight, 7:30 p.m.", "Tomorrow, 9:00 a.m.", "Saturday, 10:00 a.m.", "Saturday, January 9, 6:00 p.m." — in the club's zone. */
function whenWords(iso: string | null | undefined): string {
  if (!iso) return '';
  const { date, time } = utcToZonedInputs(iso);
  if (!date) return '';
  const clock = time ? formatTime(time) : '';
  const day = date === tournamentToday() && time >= '17:00' ? 'Tonight' : dayName(date);
  return clock ? `${day}, ${clock}` : day;
}

/**
 * Today (One app R1, Session 1 — drawing ONE_APP_R1_TODAY_INBOX_DRAWING.html, owner rulings 2026-12-16): the signed-in app's
 * first screen. "Needs you" across every hat, then what is next by time, then the person's places and what they follow.
 *
 * Everything on it comes from ONE request (/api/consumer/today, lib/today.ts) and every fact is the one its own screen shows.
 * Places and follows are Home's own cards (HomePersonalization), so the two can never draw a workspace differently. Find
 * stays where it was (`/discover`), one tap away through the search button.
 *
 * NO EMPTY SECTION, FOR ANYONE (One app C3, ruling 4 as amended 2026-12-24). A section with nothing in it is not drawn; with
 * nothing ahead at all, one line says so beside the Schedule link. Both only when everything behind them loaded: a read that
 * failed says so at the top instead, because an empty answer is then not "nothing".
 */
export default function TodayClient({ initial = null }: {
  /** What to draw before the first read. The page passes nothing; a test draws the screen from it. */
  initial?: TodayPayload | null;
}) {
  const [data, setData] = useState<TodayPayload | null>(initial);
  const [failed, setFailed] = useState(false);

  /** `quiet`: see lib/hooks/useFreshOnReturn. */
  const load = useCallback(async (quiet?: QuietRead) => {
    try {
      const res = await (quiet ?? asIs)(fetch('/api/consumer/today', { cache: 'no-store' }));
      if (!res.ok) throw new Error(String(res.status));
      const read: TodayPayload = await res.json();
      // Coming back to a good Today: a partial answer must not take rows off it.
      if (quiet && (read.missed.needs || read.missed.next)) throw new QuietMiss();
      setData(read);
      setFailed(false);
    } catch (e) {
      if (!(e instanceof QuietMiss)) setFailed(true);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);
  // ⚖ The way back to Today (One app C1-C, A2 + ask 4, 2026-12-19): Today showing ends any earlier trip; a tap on a workspace
  // door below marks a new one (`onClickCapture` on the screen), which the workspace's bar claims for the screen it lands on.
  useEffect(() => { clearTripFromToday(); }, []);
  // An owner who stepped down and left a club lands here (Club seats Stage 3, the drawing's "Leave the club: your Home
  // page"): the notice rides across in this tab's session storage, read once.
  const [leftNotice, setLeftNotice] = useNotice();
  useEffect(() => {
    const left = takeStepDownNotice('leave');
    if (left) setLeftNotice({ tone: 'good', text: stepDownNoticeText(left) });
  }, []);

  useFreshOnReturn(quiet => void load(quiet), { enabled: !!data });

  // Today re-reads after a Hide / Show, so what shows is what the server says.
  const { busyOrg, hideError, setWorkspaceHidden } = useHideWorkspace(load);

  const todayLabel = todayDateLabel();
  const h = data?.home;
  const invites = h?.pendingInvites ?? [];
  const coachInvites = h?.coachInvites ?? [];
  const campInvites = h?.campInvites ?? [];
  const needs = data?.needs ?? [];
  const next = data?.next ?? [];
  const workspaces = h?.workspaces ?? [];
  const lapsed = h?.lapsed ?? [];
  const hidden = h?.hiddenWorkspaces ?? [];
  const waiting = h?.waitingWorkspace ?? null;
  const following = h?.following ?? { current: [], past: [] };
  const organizations = h?.organizations ?? [];
  const hasInvites = invites.length > 0 || coachInvites.length > 0 || campInvites.length > 0;
  const hasPlaces = workspaces.length > 0 || lapsed.length > 0 || !!waiting;
  const hasFollowing = following.current.length > 0 || following.past.length > 0 || organizations.length > 0;
  const followsButEmpty = (h?.followCount ?? 0) > 0 && following.current.length === 0 && following.past.length === 0;
  const hasCurrentFollowing = following.current.length > 0 || organizations.length > 0;
  const onlyPastFollowing = following.past.length > 0 && !hasCurrentFollowing;
  const newAccount = !!data && !data.hasSchedule && !data.missed.next && !data.twoStepHref && !hasInvites && !hasPlaces && !hasFollowing && !followsButEmpty;
  // The first row is the lead card, unless nothing is ahead and it is only today's game with no score (`nextRows`).
  const lead = next.length > 0 && !next[0].noScore ? next[0] : null;
  const rest = lead ? next.slice(1) : next;
  // "Nothing" is only said when everything was read.
  const nothingAhead = !lead && !!data && !data.missed.next && !data.twoStepHref;
  const someMissed = !!data && (data.missed.needs || data.missed.next);
  const showFollowing = hasFollowing || followsButEmpty;

  return (
    <div className={`${warm.warmTab} ${styles.ground}`} {...coachWarmAttr} onClickCapture={markTripFromTodayOnClick} data-app-floor="">
      <div className={styles.page}>
        {/* At phone width the app's top bar carries the name, the date and the search (One app C1-A). */}
        <div className={styles.titleRow} data-bar-named="">
          <div>
            <h1 className={styles.title}>Today</h1>
            <p className={styles.date}>{todayLabel}</p>
          </div>
          <Link href={BAR_ACTIONS.find.href} className={styles.iconDoor} aria-label={BAR_ACTIONS.find.label} title={BAR_ACTIONS.find.title}>
            <Search size={20} aria-hidden />
          </Link>
        </div>
        {leftNotice && <PageNotice notice={leftNotice} />}

        {!data && !failed && <LoadingState label={APP_LOADING['/today']} inline />}
        {failed && !data && (
          <p className={styles.quiet} role="status">
            Today didn&rsquo;t load. <button type="button" className={styles.retry} onClick={() => void load()}>Try again</button>
          </p>
        )}

        {someMissed && (
          <p className={styles.quiet} role="status">
            Some of Today didn&rsquo;t load. <button type="button" className={styles.retry} onClick={() => void load()}>Try again</button>
          </p>
        )}

        {data?.twoStepHref && (
          <p className={styles.quiet}>
            A club of yours asks for two-step sign-in before it shows here. <Link href={data.twoStepHref} className={styles.retry}>Continue</Link>
          </p>
        )}

        {(needs.length > 0 || hasInvites) && (
          <section className={styles.section} aria-labelledby="today-needs">
            <h2 id="today-needs" className={styles.kicker}>Needs you</h2>
            {/* The card answers from its own copy; a re-read that brings a different set of invitations starts it afresh. */}
            {hasInvites && <PendingInvitationsCard key={[...invites.map(i => i.memberId), ...coachInvites.map(i => i.inviteId), ...campInvites.map(i => i.staffId)].join()} invitations={invites} coachInvitations={coachInvites} campInvitations={campInvites} />}
            {needs.length > 0 && (
              <ul className={styles.rows}>
                {needs.map(n => <NeedRow key={n.key} need={n} />)}
              </ul>
            )}
          </section>
        )}

        {data && !newAccount && (next.length > 0 || nothingAhead) && (
          <section className={styles.section} aria-label="Next up">
            {/* "Next" is the first rows of Schedule's list (Session 3 ruling 7); its link opens the whole list. With nothing
                ahead the one line stands where the heading was. */}
            <div className={home.sectionHead}>
              {lead || !nothingAhead
                ? <h2 className={styles.kicker}>{needs.length === 0 && !hasInvites ? 'Next up' : 'Next'}</h2>
                : <p className={styles.quiet}>Nothing coming up</p>}
              <Link href="/schedule" className={`${home.headLink} ${styles.headLink}`}>
                Schedule <ChevronRight size={11} strokeWidth={2.4} aria-hidden />
              </Link>
            </div>
            {lead && <EventCard event={lead} />}
            {rest.length > 0 && (
              <ul className={styles.rows}>
                {rest.map(e => <EventRow key={e.key} event={e} />)}
              </ul>
            )}
          </section>
        )}

        {hasPlaces && (
          <section className={styles.section} aria-labelledby="today-places">
            <h2 id="today-places" className={styles.kicker}>Your places</h2>
            <div className={home.cardList}>
              {workspaces.map(ws => ws.paused && ws.orgId ? (
                <div key={ws.id} className={home.pausedItem}>
                  <WorkspaceCard ctx={ws} />
                  <HideRow name={ws.title} busy={busyOrg === ws.orgId} onHide={() => setWorkspaceHidden(ws.orgId!, true)} />
                </div>
              ) : <WorkspaceCard key={ws.id} ctx={ws} />)}
              {waiting && <WaitingWorkspaceCard door={waiting.door} />}
              {lapsed.map(l => (
                <div key={l.orgId} className={home.pausedItem}>
                  <LapsedCard workspace={l} />
                  <HideRow name={l.orgName} busy={busyOrg === l.orgId} onHide={() => setWorkspaceHidden(l.orgId, true)} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* A new account: one sentence and one door, with the Scores row under it (One app C3, ruling 3). */}
        {newAccount && (
          <section className={styles.section} aria-label="Get started">
            <p className={styles.quiet}>Follow a team, tournament or club and its games show up here.</p>
            <FindTeamButton />
          </section>
        )}

        {data && (
          <section className={styles.section} aria-label={showFollowing ? 'Following' : 'Scores'}>
            {showFollowing && (
              <div className={home.sectionHead}>
                <h2 className={styles.kicker}>Following</h2>
                <Link href="/following" className={`${home.headLink} ${styles.headLink}`}>
                  All following <ChevronRight size={11} strokeWidth={2.4} aria-hidden />
                </Link>
              </div>
            )}
            {hasCurrentFollowing && (
              <div className={home.cardList}>
                {following.current.map(card => <FollowCard key={card.key} card={card} />)}
                {organizations.map(org => <OrgCard key={org.key} card={org} />)}
              </div>
            )}
            {followsButEmpty && organizations.length === 0 && (
              <p className={home.quietEmpty}>Game info for your followed teams isn&rsquo;t available right now — try again shortly.</p>
            )}
            {/* Everything followed is over (owner 2026-12-18): one quiet line instead of an empty list under the heading. */}
            {onlyPastFollowing && <p className={home.quietEmpty}>Nothing you follow is on right now.</p>}
            {/* Scores leaves the bar and keeps its page (Session 3 ruling 6): one row opens it as it is, with no heading
                over it while nothing is followed (One app C3, ruling 3): it is a signed-in person's only way there. Past events fold BELOW it (owner 2026-12-18): what is on now comes before the record. */}
            <ul className={styles.rows}>
              <li>
                <Link href="/scores" className={styles.row} onClick={() => fireConsumerEvent('home_card_tapped', { kind: 'today_scores' })}>
                  <Radio size={18} className={styles.rowIcon} aria-hidden />
                  <span className={styles.rowBody}>
                    <span className={styles.rowTitle}>Scores</span>
                    <span className={styles.rowSub}>Every live tournament, and your events</span>
                  </span>
                  <ChevronRight size={16} strokeWidth={2.2} className={styles.chevron} aria-hidden />
                </Link>
              </li>
            </ul>
            <PastFollows cards={following.past} />
          </section>
        )}

        {/* Not inside the store app (lib/app-shell.ts; plan §8.3): the start page sells plans. */}
        {newAccount && (
          <Link href="/start" className={home.startLine} data-store-hidden="">Want to run your own? Start a team or a tournament</Link>
        )}

        <HiddenWorkspaces rows={hidden} busyOrg={busyOrg} setHidden={setWorkspaceHidden} />
        {hideError && <PageNotice notice={{ tone: 'bad', text: hideError }} inline />}
      </div>
    </div>
  );
}

function NeedRow({ need }: { need: TodayNeed }) {
  const when = whenWords(need.at);
  return (
    <li>
      <Link href={need.href} className={styles.row} onClick={() => fireConsumerEvent('home_card_tapped', { kind: 'today_need' })}>
        <span className={styles.rowBody}>
          <span className={styles.rowTitle}>{need.title}</span>
          <span className={styles.rowSub}>{when ? `${need.place}, ${when.charAt(0).toLowerCase()}${when.slice(1)}` : need.place}</span>
        </span>
        <ChevronRight size={16} strokeWidth={2.2} className={styles.chevron} aria-hidden />
      </Link>
    </li>
  );
}

/** An event's "when": live, then a tournament day, then the clock (an all-day club event: its day alone). */
function eventWhen(e: TodayEvent): string {
  if (e.live) return 'Playing now';
  if (e.day) {
    const day = dayName(e.date);
    return `Tournament ${day === 'Today' || day === 'Tomorrow' ? day.toLowerCase() : day}`;
  }
  // A game with a day and no time yet still says its day.
  return e.allDay ? dayName(e.date) : whenWords(e.startsAt) || dayName(e.date);
}

function EventCard({ event: e }: { event: TodayEvent }) {
  return (
    <article className={styles.card} data-live={e.live ? 'true' : undefined}>
      <Link href={e.href} className={styles.cardMain} onClick={() => fireConsumerEvent('home_card_tapped', { kind: 'today_next', event: e.kind })}>
        <span className={styles.cardWhen}>
          {e.live && <><Radio size={14} aria-hidden /> </>}{eventWhen(e)}
        </span>
        <span className={styles.cardTitle}>{e.title}</span>
        <span className={styles.cardWho}>{e.who}</span>
        {e.place && <span className={styles.cardPlace}>{e.place}</span>}
        {e.score && (
          <span className={styles.cardScore} aria-label={`Score ${e.score.mine ?? 0} to ${e.score.theirs ?? 0}`}>
            {e.score.mine ?? 0}<span aria-hidden>–</span>{e.score.theirs ?? 0}
          </span>
        )}
        {e.attendance && <span className={styles.cardFact}>{attendanceLine(e.attendance)}</span>}
        {e.day && (
          <span className={styles.dayFacts}>
            <span><strong>{e.day.games}</strong> {e.date === tournamentToday() ? 'games today' : 'games'}</span>
            <span><strong>{e.day.finished}</strong> finished</span>
            {e.day.nextStart
              ? <span>Next start <strong>{formatTime(utcToZonedInputs(e.day.nextStart).time)}</strong></span>
              : e.date === tournamentToday() && <span>No more starts today</span>}
          </span>
        )}
      </Link>
      {e.actions.length > 0 && (
        <div className={styles.cardActions}>
          {e.actions.map((a, i) => (
            <Link key={a.label} href={a.href} className={i === 0 ? styles.actionPrimary : styles.action}>{a.label}</Link>
          ))}
        </div>
      )}
    </article>
  );
}

function EventRow({ event: e }: { event: TodayEvent }) {
  const when = eventWhen(e);
  return (
    <li>
      <Link href={e.href} className={styles.row} onClick={() => fireConsumerEvent('home_card_tapped', { kind: 'today_next', event: e.kind })}>
        <span className={styles.rowBody}>
          <span className={styles.rowTitle}>{e.title}{e.score ? ` ${e.score.mine ?? 0}–${e.score.theirs ?? 0}` : ''}</span>
          <span className={styles.rowSub}>{[when, e.who].filter(Boolean).join(', ')}</span>
        </span>
        {e.noScore && <span className={styles.rowState}>{NO_SCORE_YET}</span>}
        <ChevronRight size={16} strokeWidth={2.2} className={styles.chevron} aria-hidden />
      </Link>
    </li>
  );
}
