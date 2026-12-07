/**
 * THE PATH ON THE SCREEN — where a house league division is between "the club has no time for us" and "the games are saved"
 * (Scheduling end to end, Stage 7; rulings S7·1, 2, 6, 7, 9; drawing SCHEDULING_STAGE7_DRAWINGS.html). Client-safe and pure:
 * it takes the plain values the Schedule tab already holds (no rows, no reads of its own) and returns the four steps, each
 * `done`, `open` (with its door) or `later` (a sentence, no door), the count, and the closing sentence.
 *
 *   1 time from the club      done when the season has time at all (the club's, or the season's own — Stage 6)
 *   2 the division's game time done when some of that time is given to the division's GAMES
 *   3 teams published         done when the division's teams are published
 *   4 games                   never done on this screen: once a division has a game this returns null and Stage 2's figures
 *                             band takes the place (so publish, practices and telling families can never be steps here;
 *                             one closing sentence names them — S7·2)
 *
 * ⚖ S7·6: every step that would work carries its button; a step that would be refused says why and has none. Making games
 * does not need the teams published (only publishing the schedule does), so step 4 does not wait on step 3.
 * ⚖ S7·1: step one names who is waiting on whom. An owner or an admin is the club, so they are never told to wait for it.
 * Words settled by /marketing 2026-12-03 (reuses House league's time, Generate games, Teams & draft, game slots, the start-from
 * sentences "The club hasn’t given this season any time yet." and the owner's give line).
 */
import { pluralize, possessive } from './utils.ts';
import type { LeagueTimeSource } from './league-time.ts';
import { cutClock } from './slot-cut.ts';

type PathStepKey = 'time' | 'division' | 'teams' | 'games';

/** What a step's button does — the page maps each to the window or tab it already has. */
export type PathDoorKind =
  | 'give'      // an owner or an admin: House league's time, on the form that offers a permit or a place of their own
  | 'ask'       // a league admin: the Ask for time control
  | 'time'      // House league's time, to divide it
  | 'teams'     // the Teams & draft tab
  | 'generate'; // the Generate games window

interface PathDoor { kind: PathDoorKind; label: string }

interface PathStep {
  key: PathStepKey;
  state: 'done' | 'open' | 'later';
  title: string;
  line: string;
  door: PathDoor | null;
  /** A league admin's text door under step one's sentence ("Add your own time"). Never a second button (S7·1). */
  ownDoor: { label: string } | null;
}

export interface DivisionPath {
  heading: string;
  /** "2 of 4 done" — the steps still to come on this screen count too, the later ones included. */
  countWords: string;
  done: number;
  total: number;
  steps: PathStep[];
  closing: string;
}

export interface PathInput {
  divisionName: string;
  divisionId: string;
  /** The plan carries the club's schedule: without it there is no club time to wait on (no Generate door either). */
  clubTime: boolean;
  /** Runs the season (the one house-league gate). Anyone else reads the screen as it is and is shown no steps. */
  canRun: boolean;
  /** A league admin: asks the club rather than gives. */
  canAsk: boolean;
  /** An owner or an admin: gives the time. */
  canGive: boolean;
  /** Adds time of the season's own (Stage 6): the league admin's text door. */
  canAddOwn: boolean;
  /** Generate games would open for this division (two teams or more, no games, a plan that has the club's schedule). */
  canGenerate: boolean;
  /** House league's time as the Schedule tab already read it; null while it has not loaded (no steps rather than wrong ones). */
  sources: readonly LeagueTimeSource[] | null;
  teams: number;
  teamsPublished: boolean;
  /** Games the division has: any, and the steps are gone. */
  games: number;
  /** Game slots from now that no game holds, or null when they could not be read. */
  openGameSlots: number | null;
  /** The division's game length, fitted to its time (Stage 8); null or absent = the whole slot. */
  gameMinutes?: number | null;
}

export const PATH_WORDS = {
  heading: (division: string) => `Getting ${possessive(division)} schedule started`,
  count: (done: number, total: number) => `${done} of ${total} done`,
  closing: 'After the games are saved, you publish the schedule, then hand out practices and tell the families.',
  time: {
    title: 'Time for the season',
    giveLine: 'This season has no time yet. Give it time from the club’s permits, or add time at a place the club holds no permit for.',
    giveButton: 'Give house league time',
    askLine: 'The club hasn’t given this season any time yet.',
    askButton: 'Ask for time',
    ownDoor: 'Add your own time',
    clubDone: (slots: number) => `The club gave house league ${pluralize(slots, 'slot')}.`,
    ownDone: (slots: number, place: string) => `You added ${pluralize(slots, 'slot')} of your own at ${place}.`,
    bothDone: (club: number, own: number, place: string) =>
      `The club gave house league ${pluralize(club, 'slot')}, and you added ${own} of your own at ${place}.`,
  },
  division: {
    title: (division: string) => `${possessive(division)} game time`,
    later: 'Once the season has time.',
    open: (total: number, division: string) => total > 0
      ? `House league has ${pluralize(total, 'slot')}. None is given to ${possessive(division)} games yet.`
      : `House league has no time left to divide. None is given to ${possessive(division)} games.`,
    done: (division: string, slots: number) => `${division} has ${pluralize(slots, 'game slot')}.`,
    button: 'House league’s time',
  },
  teams: {
    title: (division: string) => `Publish ${possessive(division)} teams`,
    line: 'Families see their child’s team once the teams are published.',
    none: (division: string) => `${division} has no teams yet. Add them in Teams & draft, then publish them.`,
    done: 'The teams are published.',
    button: 'Open Teams & draft',
  },
  games: {
    title: (division: string) => `${possessive(division)} games`,
    laterTime: (division: string) => `Once ${division} has game time.`,
    needTeams: (division: string) => `${division} needs at least 2 teams.`,
    noOpenSlots: (division: string) => `${division} has no open game slots left. Give it more from House league’s time.`,
    open: (slots: number, division: string) => `${pluralize(slots, 'game slot')} ${slots === 1 ? 'is' : 'are'} open for ${division}.`,
    openUnread: (division: string) => `${division} has game time to play on.`,
    button: 'Generate games',
  },
} as const;

/** The slots a set of House league's time rows holds (a part carries its slot ids). */
function slotCount(sources: readonly LeagueTimeSource[], pick: (row: LeagueTimeSource['stretches'][number]['rows'][number]) => boolean,
  gameMinutes: number | null = null): number {
  let n = 0;
  for (const s of sources) for (const x of s.stretches) for (const r of x.rows) if (pick(r)) {
    for (const p of r.parts) n += p.slotIds.length * (gameMinutes ? cutClock(p, gameMinutes).pieces : 1);
  }
  return n;
}

/**
 * The four steps for the division picked, or null where no steps belong: a division with games (the band takes over), a
 * plan with no club schedule, someone who cannot run the season, or time not read yet.
 */
export function divisionPath(i: PathInput): DivisionPath | null {
  if (i.games > 0 || !i.clubTime || !i.canRun || !i.sources) return null;
  const W = PATH_WORDS;
  const div = i.divisionName;

  // 1 · time from the club
  const hasTime = i.sources.length > 0;
  const ownSources = i.sources.filter(s => s.own);
  const ownSlots = slotCount(ownSources, () => true);
  const clubSlots = slotCount(i.sources.filter(s => !s.own), () => true);
  const ownPlace = ownSources[0]?.own?.venueName ?? '';
  const time: PathStep = hasTime
    ? { key: 'time', state: 'done', title: W.time.title, door: null, ownDoor: null,
        line: ownSources.length === 0 ? W.time.clubDone(clubSlots)
          : clubSlots === 0 ? W.time.ownDone(ownSlots, ownPlace)
          : W.time.bothDone(clubSlots, ownSlots, ownPlace) }
    : i.canGive
      ? { key: 'time', state: 'open', title: W.time.title, line: W.time.giveLine, door: { kind: 'give', label: W.time.giveButton }, ownDoor: null }
      : { key: 'time', state: 'open', title: W.time.title, line: W.time.askLine,
          door: i.canAsk ? { kind: 'ask', label: W.time.askButton } : null,
          ownDoor: i.canAsk && i.canAddOwn ? { label: W.time.ownDoor } : null };

  // 2 · the division's game time
  // Counted in game slots (room for one game, S8·GL7), as step 4 and the Generate window count them.
  const gameSlots = slotCount(i.sources, r => r.use?.divisionId === i.divisionId && r.use.kind === 'games', i.gameMinutes ?? null);
  const total = slotCount(i.sources, () => true);
  const division: PathStep = !hasTime
    ? { key: 'division', state: 'later', title: W.division.title(div), line: W.division.later, door: null, ownDoor: null }
    : gameSlots > 0
      ? { key: 'division', state: 'done', title: W.division.title(div), line: W.division.done(div, gameSlots), door: null, ownDoor: null }
      : { key: 'division', state: 'open', title: W.division.title(div), line: W.division.open(total, div),
          door: { kind: 'time', label: W.division.button }, ownDoor: null };

  // 3 · teams published — does not wait on time, so it carries its button from the first day
  const teams: PathStep = i.teamsPublished
    ? { key: 'teams', state: 'done', title: W.teams.title(div), line: W.teams.done, door: null, ownDoor: null }
    : { key: 'teams', state: 'open', title: W.teams.title(div), line: i.teams === 0 ? W.teams.none(div) : W.teams.line,
        door: { kind: 'teams', label: W.teams.button }, ownDoor: null };

  // 4 · the games — waits on game time, and on two teams; makes no demand on the teams being published
  const noRoom = i.openGameSlots === 0;
  const gamesLine = division.state !== 'done' ? W.games.laterTime(div)
    : i.teams < 2 ? W.games.needTeams(div)
    : noRoom ? W.games.noOpenSlots(div)
    : i.openGameSlots == null ? W.games.openUnread(div) : W.games.open(i.openGameSlots, div);
  // ⚖ S7·6: game time given but every slot already used or past would be refused, so it says why and has no button.
  const canMake = division.state === 'done' && i.teams >= 2 && !noRoom;
  const games: PathStep = {
    key: 'games', state: canMake ? 'open' : 'later', title: W.games.title(div), line: gamesLine,
    door: canMake && i.canGenerate ? { kind: 'generate', label: W.games.button } : null, ownDoor: null,
  };

  const steps = [time, division, teams, games];
  const done = steps.filter(s => s.state === 'done').length;
  return { heading: W.heading(div), countWords: W.count(done, steps.length), done, total: steps.length, steps, closing: W.closing };
}
