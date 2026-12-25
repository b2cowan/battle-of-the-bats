import { formatTime } from './utils';
import { formatShortWeekdayDate, utcToZonedInputs } from './timezone';
import { familyClose, familyPartOpening } from './club-schedule-league-words';
import type { EmailBlock, EmailWords } from './club-schedule-words';
import { placeDiffers, type GameSnapshot, type NetChange } from './league-game-changes';
import { SCHEDULE_EMAIL_WORDS as W, whenAndPlace } from './league-schedule-words';
import { parkFieldWords, type FieldSections } from './field-parts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE FAMILIES' GAME EMAILS, PURE (House League 9d-2b Part 4; frame f3; rulings 9d2·1, 9d2·2; words settled in
 * HOUSE_LEAGUE_STAGE9D2_11B_COPY.md "Stage 9d-2b" f3). One email per family per Publish or send, one part per child:
 *   · Schedule published — the child's team's games as families now know them, one line each;
 *   · Games changed — the NET effect of each game's sent changes (`netChangeOf`), one item per game: a moved game's Now
 *     and Was are its own lines, and Was names only what changed.
 * The sender (lib/league-schedule-mail.ts) reads the rows; the previews ("See the email") read the same words. Pure.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** "Thu, Jun 24" and "6:00 p.m." in the club's zone ('' for a game with no date). */
export function dayAndClock(iso: string | null): { day: string; clock: string } {
  const z = utcToZonedInputs(iso);
  return { day: z.date ? formatShortWeekdayDate(z.date) : '', clock: z.time ? formatTime(z.time) : '' };
}

/** How a family reads a game's place: "Maple Grove Park · Diamond 1", or the typed place. */
export type PlaceText = (s: GameSnapshot) => string;

/** A game's place in a family email from the club's names: "Maple Grove Park · Diamond 1", its part after a comma
 *  ("Field 1, side A", Club schedules Stage 2) from (mask, the field's split) at read time; the typed place otherwise. */
export function placeTextOf(places: {
  venues: ReadonlyMap<string, { name: string }>; facilities: ReadonlyMap<string, string>; sections: ReadonlyMap<string, FieldSections>;
}): PlaceText {
  return s => {
    const venue = s.venueId ? places.venues.get(s.venueId) : null;
    if (!venue) return s.location?.trim() ?? '';
    const facility = s.facilityId ? places.facilities.get(s.facilityId) : null;
    return parkFieldWords(venue.name, facility, s.sectionMask, (s.facilityId ? places.sections.get(s.facilityId) : null) ?? 1);
  };
}

/** A published game's line: "Tue, Jun 1 · 6:00 p.m. · Cardinals vs Rays · Maple Grove Park · Diamond 1". */
export function publishedLine(s: GameSnapshot, title: string, placeOf: PlaceText): string {
  const { day, clock } = dayAndClock(s.scheduledAt);
  return W.gameLine(day, clock, title, placeOf(s));
}

/** "Was: 6:00 p.m." — only what changed: the day, the clock, the place. */
function wasClause(before: GameSnapshot, now: GameSnapshot, placeOf: PlaceText): string {
  const b = dayAndClock(before.scheduledAt), n = dayAndClock(now.scheduledAt);
  const when = [b.day !== n.day ? b.day : '', b.clock !== n.clock ? b.clock : ''].filter(Boolean).join(', ');
  const place = placeDiffers(before, now) ? placeOf(before) : '';
  return [when, place].filter(Boolean).join(' · ');
}

/** One game's item in a "Games changed" part (Now / Was), or null when there is nothing to say. The admin tray's row has
 *  its own words on purpose (`trayChangeLine`, "6:00 p.m. → 7:30 p.m."). */
export function emailChangeLine(net: NetChange, title: string, placeOf: PlaceText): string | null {
  const now = dayAndClock(net.now.scheduledAt);
  const nowFull = whenAndPlace(now.day, now.clock, placeOf(net.now));
  switch (net.kind) {
    case 'added': return W.added(title, nowFull);
    case 'back_on':
    case 'given_date': return W.backOn(title, nowFull);
    case 'cancelled': {
      const was = net.before ?? net.now;
      const b = dayAndClock(was.scheduledAt);
      return W.cancelled(title, whenAndPlace(b.day, b.clock, placeOf(was)));
    }
    case 'postponed': return W.postponed(title, dayAndClock((net.before ?? net.now).scheduledAt).day);
    case 'moved':
    case 'place': {
      if (!net.before) return null;
      // A game that had no date and has one (or the reverse) has no "Was": it says what it is now.
      const had = dayAndClock(net.before.scheduledAt).day;
      if (!had && now.day) return W.dated(title, nowFull);
      if (had && !now.day) return W.undated(title);
      const was = wasClause(net.before, net.now, placeOf);
      return was ? W.moved(title, nowFull, was) : null;
    }
  }
}

/**
 * The coach's copy of a team's changes (owner 2026-12-25): a moved game is its name in bold, then Now, then Was, each on its
 * own line; every other item (Cancelled, Added, a rainout's note) stays a paragraph. ⚠ Only a GAME's first line is a title:
 * a practice's lines are "Now: …" and "Was: …" with no name above them, and are never bold.
 */
export function coachChangeBlocks(p: { note: readonly string[]; games: readonly string[]; practices: readonly string[] }): EmailBlock[] {
  const plain = (line: string): EmailBlock => ({ title: null, lines: [line] });
  return [
    ...p.note.map(plain),
    ...p.games.map(line => {
      const [game, ...rest] = line.split('\n');
      return rest.length ? { title: game, lines: rest } : plain(line);
    }),
    ...p.practices.map(plain),
  ];
}

/** One child's part: "{Club} changed Ava’s games with Twins:" and its games' lines. */
export interface SchedulePart { child: string; team: string; teamId?: string; lines: string[] }

/** A family's email words (the house mail's `EmailWords`, which the preview draws too). */
export function scheduleEmailWords(p: {
  kind: 'published' | 'changed';
  club: string;
  season: string;
  guardianFirst: string | null;
  parts: readonly SchedulePart[];
  zoneSentence: string;
  /** The public schedule's path ("See the full schedule →"). */
  schedulePath: string;
  /** 9e·14: the club's own line from a rainout (`rainMail.line`), verbatim, above the first part (the sender passes it on Games changed only). */
  note?: readonly string[];
}): EmailWords {
  const teams = p.parts.map(x => x.team);
  return {
    subject: p.kind === 'published' ? W.publishedSubject(teams) : W.changedSubject(teams),
    greeting: p.guardianFirst?.trim() ? `Hi ${p.guardianFirst.trim()},` : 'Hi,',
    paragraphs: [...(p.note ?? [])],
    lists: p.parts.map(x => ({
      title: p.kind === 'published' ? W.publishedPart(p.club, p.season, x.child, x.team) : W.changedPart(p.club, x.child, x.team),
      items: x.lines,
    })),
    link: { label: W.seeSchedule, path: p.schedulePath },
    outro: familyClose(teams),
    foot: p.zoneSentence,
  };
}

/**
 * 4d · ONE EMAIL FOR GAMES AND PRACTICES (call 3, ruled 2026-12-12): a household whose games AND practices changed in one
 * Changes to send press. Each child's games part, then that child's practices part, in today's words; "Schedule changed
 * for …" (/marketing: only when both kinds are in it); the link reads "See the games schedule →" (/legal, a must: families
 * have no page that shows practices). A household with one kind keeps today's email (`scheduleEmailWords`,
 * `practiceTimesEmailWords`), so this is only ever called with both. A practice part's lines come from `changeLines`, which
 * carries no notes (/legal build condition).
 */
export function combinedScheduleEmailWords(p: {
  club: string;
  guardianFirst: string | null;
  games: readonly SchedulePart[];
  /** A change part always has a first changed date (a part with no lines is never made). */
  practices: readonly { child: string; team: string; lines: string[]; firstDay: string }[];
  zoneSentence: string;
  schedulePath: string;
  note?: readonly string[];
}): EmailWords {
  const key = (x: { child: string; team: string }) => `${x.child}|${x.team}`;
  const order = [...new Set([...p.games.map(key), ...p.practices.map(key)])];
  const lists: EmailWords['lists'] = [];
  for (const k of order) {
    for (const g of p.games.filter(x => key(x) === k)) lists.push({ title: W.changedPart(p.club, g.child, g.team), items: g.lines });
    for (const x of p.practices.filter(y => key(y) === k)) {
      lists.push({ title: familyPartOpening(p.club, x.child, x.team, x.firstDay), items: x.lines });
    }
  }
  const teams = [...p.games.map(x => x.team), ...p.practices.map(x => x.team)];
  return {
    subject: W.bothSubject(teams),
    greeting: p.guardianFirst?.trim() ? `Hi ${p.guardianFirst.trim()},` : 'Hi,',
    paragraphs: [...(p.note ?? [])],
    lists,
    link: { label: W.seeGamesSchedule, path: p.schedulePath },
    outro: familyClose(teams),
    foot: p.zoneSentence,
  };
}
