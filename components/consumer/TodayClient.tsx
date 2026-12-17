'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Search, Radio } from 'lucide-react';
import type { TodayPayload, TodayEvent, TodayNeed } from '@/lib/today';
import { tournamentToday, utcToZonedInputs, addCalendarDays, formatInOrgZone } from '@/lib/timezone';
import { formatTime } from '@/lib/utils';
import { coachWarmAttr } from '@/lib/coach-warm-preview';
import { fireConsumerEvent } from '@/lib/consumer-events-client';
import PendingInvitationsCard from '@/components/home/PendingInvitationsCard';
import { WorkspaceCard, WaitingWorkspaceCard, FollowCard, OrgCard, HideRow, LapsedCard } from './HomePersonalization';
import home from './HomePersonalization.module.css';
import warm from './warmTheme.module.css';
import styles from './TodayClient.module.css';

/** "Tonight, 7:30 p.m.", "Tomorrow, 9:00 a.m.", "Saturday, 10:00 a.m.", "Dec 28, 6:00 p.m." — in the club's zone. */
export function whenWords(iso: string | null | undefined): string {
  if (!iso) return '';
  const { date, time } = utcToZonedInputs(iso);
  if (!date) return '';
  const today = tournamentToday();
  const clock = time ? formatTime(time) : '';
  let day: string;
  if (date === today) day = time >= '17:00' ? 'Tonight' : 'Today';
  else if (date === addCalendarDays(today, 1)) day = 'Tomorrow';
  else if (date > today && date <= addCalendarDays(today, 6)) day = formatInOrgZone(iso, { weekday: 'long' });
  else day = formatInOrgZone(iso, { month: 'short', day: 'numeric' });
  return clock ? `${day}, ${clock}` : day;
}

/**
 * Today (One app R1, Session 1 — drawing ONE_APP_R1_TODAY_INBOX_DRAWING.html, owner rulings 2026-12-16): the signed-in app's
 * first screen. "Needs you" across every hat, then what is next by time, then the person's places and what they follow.
 *
 * Everything on it comes from ONE request (/api/consumer/today, lib/today.ts) and every fact is the one its own screen shows.
 * Places and follows are Home's own cards (HomePersonalization), so the two can never draw a workspace differently. Find
 * stays where it was (`/discover`), one tap away through the search button.
 */
export default function TodayClient() {
  const [data, setData] = useState<TodayPayload | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/consumer/today', { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      setData(await res.json());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  // Hide / Show a paused workspace — the same write Home makes; then Today re-reads, so what shows is what the server says.
  const [busyOrg, setBusyOrg] = useState<string | null>(null);
  const [hideError, setHideError] = useState<string | null>(null);
  async function setWorkspaceHidden(orgId: string, hidden: boolean) {
    setBusyOrg(orgId);
    setHideError(null);
    try {
      const res = await fetch('/api/consumer/hidden-workspaces', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId, hidden }),
      });
      if (!res.ok) throw new Error(String(res.status));
      await load();
    } catch {
      setHideError(hidden ? 'Couldn’t hide that just now. Try again.' : 'Couldn’t show that just now. Try again.');
    } finally {
      setBusyOrg(null);
    }
  }

  const todayLabel = formatInOrgZone(new Date().toISOString(), { weekday: 'long', month: 'long', day: 'numeric' });
  const h = data?.home;
  const invites = h?.pendingInvites ?? [];
  const coachInvites = h?.coachInvites ?? [];
  const needs = data?.needs ?? [];
  const next = data?.next ?? [];
  const workspaces = h?.workspaces ?? [];
  const lapsed = h?.lapsed ?? [];
  const hidden = h?.hiddenWorkspaces ?? [];
  const waiting = h?.waitingWorkspace ?? null;
  const following = h?.following ?? { current: [], past: [] };
  const organizations = h?.organizations ?? [];
  const hasInvites = invites.length > 0 || coachInvites.length > 0;
  const hasPlaces = workspaces.length > 0 || lapsed.length > 0 || !!waiting;
  const hasFollowing = following.current.length > 0 || following.past.length > 0 || organizations.length > 0;
  const followsButEmpty = (h?.followCount ?? 0) > 0 && following.current.length === 0 && following.past.length === 0;
  const newAccount = !!data && !hasInvites && !hasPlaces && !hasFollowing && !followsButEmpty;
  const [lead, ...rest] = next;

  return (
    <div className={`${warm.warmTab} ${styles.ground}`} {...coachWarmAttr}>
      <div className={styles.page}>
        <div className={styles.titleRow}>
          <div>
            <h1 className={styles.title}>Today</h1>
            <p className={styles.date}>{todayLabel}</p>
          </div>
          <Link href="/discover" className={styles.iconDoor} aria-label="Find teams, clubs and tournaments" title="Find">
            <Search size={20} aria-hidden />
          </Link>
        </div>

        {!data && !failed && <div className={home.skeleton} aria-hidden />}
        {failed && !data && (
          <p className={styles.quiet} role="status">
            Today didn&rsquo;t load. <button type="button" className={styles.retry} onClick={() => void load()}>Try again</button>
          </p>
        )}

        {data && !newAccount && (
          <section className={styles.section} aria-labelledby="today-needs">
            <h2 id="today-needs" className={styles.kicker}>Needs you</h2>
            {hasInvites && <PendingInvitationsCard invitations={invites} coachInvitations={coachInvites} />}
            {needs.length > 0 ? (
              <ul className={styles.rows}>
                {needs.map(n => <NeedRow key={n.key} need={n} />)}
              </ul>
            ) : !hasInvites && (
              <p className={styles.quiet}>Nothing needs you today.</p>
            )}
          </section>
        )}

        {data && !newAccount && (
          <section className={styles.section} aria-labelledby="today-next">
            <h2 id="today-next" className={styles.kicker}>{needs.length === 0 && !hasInvites ? 'Next up' : 'Next'}</h2>
            {lead ? (
              <>
                <EventCard event={lead} />
                {rest.length > 0 && (
                  <ul className={styles.rows}>
                    {rest.map(e => <EventRow key={e.key} event={e} />)}
                  </ul>
                )}
              </>
            ) : (
              <p className={styles.quiet}>Nothing on this week.</p>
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

        {(hasFollowing || followsButEmpty) && (
          <section className={styles.section} aria-labelledby="today-following">
            <div className={home.sectionHead}>
              <h2 id="today-following" className={styles.kicker}>Following</h2>
              <Link href="/following" className={`${home.headLink} ${styles.headLink}`}>
                All following <ChevronRight size={11} strokeWidth={2.4} aria-hidden />
              </Link>
            </div>
            <div className={home.cardList}>
              {following.current.map(card => <FollowCard key={card.key} card={card} />)}
              {organizations.map(org => <OrgCard key={org.key} card={org} />)}
            </div>
            {followsButEmpty && organizations.length === 0 && (
              <p className={home.quietEmpty}>Game info for your followed teams isn&rsquo;t available right now — try again shortly.</p>
            )}
            {following.past.length > 0 && (
              <details className={home.pastGroup}>
                <summary className={home.pastSummary}>Past events ({following.past.length})</summary>
                <div className={home.pastList}>
                  {following.past.map(card => <FollowCard key={card.key} card={card} past />)}
                </div>
              </details>
            )}
          </section>
        )}

        {newAccount && (
          <section className={styles.section}>
            <p className={styles.quiet}>Nothing here yet. Follow a team, tournament or club and its games show up here.</p>
            <Link href="/discover" className={styles.cta}><Search size={16} aria-hidden /> Find a team to follow</Link>
            {/* Not inside the store app (lib/app-shell.ts; plan §8.3): the start page sells plans. */}
            <Link href="/start" className={home.startLine} data-store-hidden="">Want to run your own? Start a team or a tournament</Link>
          </section>
        )}

        {/* Paused workspaces this person hid: the quietest thing on the screen, closed by default, at the very bottom. */}
        {hidden.length > 0 && (
          <details className={home.pastGroup}>
            <summary className={home.pastSummary}>Hidden workspaces ({hidden.length})</summary>
            <div className={home.pastList}>
              {hidden.map(w => (
                <div key={w.orgId} className={home.hiddenRow}>
                  <span className={home.hiddenName}>{w.orgName}</span>
                  <button type="button" className={home.hideBtn} disabled={busyOrg === w.orgId}
                    aria-label={`Show ${w.orgName} again`} onClick={() => setWorkspaceHidden(w.orgId, false)}>
                    Show
                  </button>
                </div>
              ))}
            </div>
          </details>
        )}
        {hideError && <p className={home.hideError} role="status">{hideError}</p>}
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

function attendanceWords(a: NonNullable<TodayEvent['attendance']>): string {
  // Attendance as staff and families marked it; nobody's answer is "not marked", never "hasn't answered" (ask 9's word).
  const parts = [`${a.in} in`, `${a.out} out`];
  if (a.maybe > 0) parts.push(`${a.maybe} maybe`);
  parts.push(`${a.notMarked} not marked`);
  return parts.join(', ');
}

function EventCard({ event: e }: { event: TodayEvent }) {
  return (
    <article className={styles.card} data-live={e.live ? 'true' : undefined}>
      <Link href={e.href} className={styles.cardMain} onClick={() => fireConsumerEvent('home_card_tapped', { kind: 'today_next', event: e.kind })}>
        <span className={styles.cardWhen}>
          {e.live ? <><Radio size={14} aria-hidden /> Playing now</> : (e.day ? 'Tournament today' : whenWords(e.startsAt))}
        </span>
        <span className={styles.cardTitle}>{e.title}</span>
        <span className={styles.cardWho}>{e.who}</span>
        {e.place && <span className={styles.cardPlace}>{e.place}</span>}
        {e.score && (
          <span className={styles.cardScore} aria-label={`Score ${e.score.mine ?? 0} to ${e.score.theirs ?? 0}`}>
            {e.score.mine ?? 0}<span aria-hidden>–</span>{e.score.theirs ?? 0}
          </span>
        )}
        {e.attendance && <span className={styles.cardFact}>{attendanceWords(e.attendance)}</span>}
        {e.day && (
          <span className={styles.dayFacts}>
            <span><strong>{e.day.games}</strong> games today</span>
            <span><strong>{e.day.finished}</strong> finished</span>
            <span>{e.day.nextStart ? <>Next start <strong>{formatTime(utcToZonedInputs(e.day.nextStart).time)}</strong></> : 'No more starts today'}</span>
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
  const when = e.live ? 'Playing now' : e.day ? 'Tournament today' : whenWords(e.startsAt);
  return (
    <li>
      <Link href={e.href} className={styles.row} onClick={() => fireConsumerEvent('home_card_tapped', { kind: 'today_next', event: e.kind })}>
        <span className={styles.rowBody}>
          <span className={styles.rowTitle}>{e.title}{e.score ? ` ${e.score.mine ?? 0}–${e.score.theirs ?? 0}` : ''}</span>
          <span className={styles.rowSub}>{[when, e.who].filter(Boolean).join(', ')}</span>
        </span>
        <ChevronRight size={16} strokeWidth={2.2} className={styles.chevron} aria-hidden />
      </Link>
    </li>
  );
}
