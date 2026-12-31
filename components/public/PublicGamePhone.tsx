/**
 * components/public/PublicGamePhone.tsx — a tournament game's page on a phone, BY MOMENT (One app C4-A, owner ruling
 * 2026-12-30; drawing docs/projects/active/one-app-c4-drawing/index.html, screen 1). Before the game the time and place
 * lead; once there is a score the score leads, with where the winner plays next, and the time and place move under it; a
 * cancelled game says so first. What each moment holds is decided in lib/public-game-detail.ts (`moment`).
 *
 * This is the page at 640 px and under, in the app and in a browser. A tablet and a computer keep PublicGameDetails' own
 * two cards, unchanged, so the order a screen reader reads is always the order on the screen: neither width re-orders the
 * other's markup with CSS. The page draws both and each width shows one, so nothing moves as the page loads.
 */
import type { ReactNode } from 'react';
import type { publicGameDetailView } from '@/lib/public-game-detail';
import Countdown from './Countdown';
import DirectionsLink from './DirectionsLink';
import { GameStatusPill, ScheduleMatchup, type MatchupSide } from './PublicGameRow';
import kit from './ClubKit.module.css';
import styles from './PublicGamePhone.module.css';

export default function PublicGamePhone({ view, sides, actions }: {
  view: ReturnType<typeof publicGameDetailView>;
  /** The page's own two sides (away, home), names linked to their teams. */
  sides: MatchupSide[];
  actions: ReactNode;
}) {
  const { moment } = view;
  const place = moment.showPlace && (
    <div className={styles.place}>
      <div className={styles.placeText}>
        <span>{view.field}</span>
        {view.address && <span className={styles.small}>{view.address}</span>}
      </div>
      {view.directions && <DirectionsLink worded href={view.directions} name={`Directions to ${view.field}`} />}
    </div>
  );
  const matchup = (
    <section className={kit.list} aria-label={moment.lead === 'score' ? 'Score' : 'Who plays'}>
      {/* Beside a leading time the state is said up there, once. */}
      {/* dot-join-ok: the match's quiet caption, two items (its division and round), as drawn. */}
      <ScheduleMatchup form="stacked" size="lead" time="" division={`${view.division} · ${view.round}`} state={view.state}
        pill={moment.lead === 'score'} sides={sides} noScore={moment.noScore} foot={moment.note}
        footTone={moment.noteGold ? 'gold' : 'plain'} />
    </section>
  );

  if (moment.lead === 'score') return <div className={styles.phone} data-game-phone="score">
    <h1 className="sr-only">{sides[0].name} vs {sides[1].name}</h1>
    {matchup}
    <section className={kit.list} aria-label="When and where">
      <div className={styles.when}>
        <span>{moment.when.main}</span>
        {moment.when.sub && <span className={styles.small}>{moment.when.sub}</span>}
      </div>
      {place}
    </section>
    {actions}
  </div>;

  const cancelled = moment.lead === 'cancelled';
  return <div className={styles.phone} data-game-phone={moment.lead}>
    <section className={kit.list} aria-label="When and where">
      <div className={styles.lead}>
        {cancelled && <p className={styles.calledOff}><GameStatusPill state="cancelled" /><span>{view.foot}</span></p>}
        <div className={styles.timeLine}>
          <h1 className={cancelled ? styles.soft : undefined}>{view.time}</h1>
          {view.live && <GameStatusPill state="live" />}
        </div>
        <p>{moment.dateLine}</p>
        {view.countdown && <p className={styles.dim}><Countdown target={view.countdown} prefix="Starts in " whenPast="Starting soon" /></p>}
      </div>
      {place}
    </section>
    {matchup}
    {actions}
  </div>;
}
