/**
 * WHAT A REP FAMILY IS TOLD when the club changes their team's practices (Scheduling end to end Stage 8, S8·1 to S8·5).
 *
 * One pure function: a team's name and the runs of changes the club confirmed in the Send window (`ChangeGroup`s, read for
 * their plain values, never for the club's words) in; a title and a list out. ⚖ /legal (REP_FAMILIES_TOLD_CLUB_PRACTICE_CHANGE_REVIEW.md):
 * it names the TEAM, the DAY, the TIME and the PLACE, and nothing else — never a child, a coach, the club's reason, a note,
 * a part's label ("Time added Nov 16") or money. Nothing here takes any of those in, so none can reach it; the test searches
 * for them anyway.
 *
 * A run reads once ("12 Thursday practices move to 7:15 p.m. at Field 3, from Apr 8 to Jun 17"), never one line per date. A
 * cancelled practice reads by its day. Times are built only with `formatTime` ("7:15 p.m.").
 *
 * C2 (Scheduling simplicity pass, owner 2026-12-08): a home game the team made on the club's time reads as the game it is —
 * "The Sun, Jan 10 home game vs Oakville Owls 15U at 9:00 a.m. is cancelled." — the opponent being the one more fact, as the
 * coach's own game notices already say it (`lib/family-notify.ts`).
 */
import { formatTime, joinWithAnd, pluralize } from './utils';
import { daysBetweenDateStrings, formatShortWeekdayDate, formatStoredDate } from './timezone';
import { weekdayOf } from './permit-time';
import { weekdayOne, weekdayPlural } from './permit-words';
import type { ChangeGroup, GroupFacts } from './club-schedule-words';

/** What happened to a run, as a family hears it. `back_on` is a take-back (the practice was cancelled; it is not now). */
export type FamilyRunKind = 'moved' | 'added' | 'cancelled' | 'back_on';

export interface FamilyRun { kind: FamilyRunKind; facts: GroupFacts }

/** Why a family is told, as the email's footer says it ("Sent by {club} because you follow 15U AAA."). One home: the real
 *  email and the Send window's sample both read it, so the sample can never promise a footer the email does not carry. */
export const familyNoticeReason = (teamName: string) => `you follow ${teamName}`;

/** The most lines one notice lists; the rest are counted and the full schedule is one tap away. */
export const FAMILY_LINES_MAX = 10;

export interface FamilySummary {
  title: string;
  /** The list's heading in the email: "Practice changes", "Game changes", or "Schedule changes" for both. */
  intro: string;
  /** One sentence per run, soonest first. */
  lines: string[];
  /** The bell's body: the same sentences, one paragraph. */
  body: string;
}

/** The club's four kinds as a family hears them: a practice lost to the team and one it handed back are both cancelled. */
const KIND: Record<NonNullable<ChangeGroup['kind']>, FamilyRunKind> = {
  moved: 'moved', gains: 'added', loses: 'cancelled', handed_back: 'cancelled',
};

/** A run cut to the dates from `today` on (club-zone `YYYY-MM-DD`), or null when none is left. A moved date is kept while it still
 *  lands on or after today, even from a past date (the new date is news); its landing dates (the same shift, sorted the same way)
 *  are cut with it. */
function fromToday(f: GroupFacts, today: string): GroupFacts | null {
  const lands = f.toDays.length === f.days.length ? f.toDays : f.days;
  const keep = f.days.map((d, i) => (d >= today || lands[i] >= today ? i : -1)).filter(i => i >= 0);
  if (!keep.length) return null;
  if (keep.length === f.days.length) return f;
  return { ...f, days: keep.map(i => f.days[i]), toDays: f.toDays.length === f.days.length ? keep.map(i => f.toDays[i]) : f.toDays };
}

/** The runs a send's groups hold. A carried line (no plain values: house league's rows) is not a rep practice and is left out.
 *  ⚖ `today` (owner 2026-12-09, "option A"): a family is never told about a date already past — as the coach's own changes
 *  never are (ruling 16). The coaches' email still lists every date; only this notice is cut. Left out, nothing is cut. */
export function familyRuns(groups: readonly ChangeGroup[], today?: string): FamilyRun[] {
  return groups.flatMap(g => {
    if (!g.kind || !g.facts || !g.facts.days.length) return [];
    const facts = today ? fromToday(g.facts, today) : g.facts;
    return facts ? [{ kind: KIND[g.kind], facts }] : [];
  });
}

const at = (place: string) => (place ? ` at ${place}` : '');
const weekdaysOf = (days: readonly string[]) => [...new Set(days.map(weekdayOf))].sort((a, b) => a - b);
const dayName = (days: readonly string[]) => weekdaysOf(days).map(weekdayOne).join(' and ');
const dayPlural = (days: readonly string[]) => weekdaysOf(days).map(weekdayPlural).join(' and ');
const sameDays = (a: readonly string[], b: readonly string[]) => dayName(a) === dayName(b);
const monthDay = (day: string) => formatStoredDate(day, { withYear: false });

/** What a run is to a family: "practice", or the team's "home game vs Oakville Owls 15U" (C2). */
const noun = (f: GroupFacts, n: number) => (f.game
  ? `home ${n === 1 ? 'game' : 'games'}${f.game.opponent ? ` vs ${f.game.opponent}` : ''}`
  : n === 1 ? 'practice' : 'practices');
/** "12 Thursday practices" / "2 Sunday home games vs Oakville Owls 15U" — the run's weekdays, said once. */
const runNoun = (f: GroupFacts) => `${f.days.length} ${dayName(f.days)} ${noun(f, f.days.length)}`;
/** Every weekday in the run recurs every 7 days, so "from the first to the last" says exactly the days it holds. A run is keyed on
 *  time and place only, so a skipped week (a holiday) still merges into it: "from Jun 3 to Jun 24" would then read as the skipped
 *  week too. */
const everyWeek = (days: readonly string[]) => {
  const byWeekday = new Map<number, string[]>();
  for (const d of days) (byWeekday.get(weekdayOf(d)) ?? byWeekday.set(weekdayOf(d), []).get(weekdayOf(d))!).push(d);
  return [...byWeekday.values()].every(ds => ds.every((d, i) => i === 0 || daysBetweenDateStrings(ds[i - 1], d) === 7));
};
/** ", from Apr 8 to Jun 17" — a run's first and last day; nothing for a single practice. A run with a gap names its days
 *  (", on Jun 3, Jun 10 and Jun 24"), or, past six, says it is not every week. */
const range = (f: GroupFacts) => {
  if (f.days.length < 2) return '';
  const first = monthDay(f.days[0]), last = monthDay(f.days[f.days.length - 1]);
  if (everyWeek(f.days)) return `, from ${first} to ${last}`;
  return f.days.length <= 6 ? `, on ${joinWithAnd(f.days.map(monthDay))}` : `, from ${first} to ${last}, not every week`;
};

function sentence(run: FamilyRun): string {
  const f = run.facts;
  const n = f.days.length;
  const day = formatShortWeekdayDate(f.days[0]);
  const time = formatTime(f.time);
  if (run.kind === 'cancelled' || run.kind === 'back_on') {
    const state = run.kind === 'cancelled' ? 'cancelled' : 'back on';
    return n === 1 ? `The ${day} ${noun(f, 1)} at ${time} is ${state}.` : `${runNoun(f)} at ${time} are ${state}${range(f)}.`;
  }
  if (run.kind === 'added') {
    return n === 1 ? `A practice is added on ${day} for ${time}${at(f.place)}.` : `${runNoun(f)} are added for ${time}${at(f.place)}${range(f)}.`;
  }
  // moved
  const toTime = formatTime(f.toTime);
  if (n === 1) return `The ${day} ${noun(f, 1)} at ${time} moves to ${formatShortWeekdayDate(f.toDays[0] ?? f.days[0])} at ${toTime}${at(f.toPlace)}.`;
  const dayChanged = !sameDays(f.days, f.toDays.length ? f.toDays : f.days);
  const timeChanged = f.time !== f.toTime;
  const placeChanged = f.place !== f.toPlace;
  const bits = [dayChanged ? dayPlural(f.toDays) : '', timeChanged ? (dayChanged ? `at ${toTime}` : toTime) : ''].filter(Boolean).join(' ');
  const place = placeChanged ? f.toPlace : '';
  const where = bits && place ? `${bits} at ${place}` : bits || place || toTime;
  return `${runNoun(f)} move to ${where}${range(f)}.`;
}

/** The notice: null when nothing in it is a rep practice change. */
export function familySummary(teamName: string, runs: readonly FamilyRun[]): FamilySummary | null {
  if (!runs.length) return null;
  const total = runs.reduce((n, r) => n + r.facts.days.length, 0);
  const only = (k: FamilyRunKind) => runs.every(r => r.kind === k);
  const what = only('added') ? 'added' : only('cancelled') ? 'cancelled' : only('back_on') ? 'back on' : 'changed';
  // C2: games and practices are each named; a notice holding both says both.
  const games = runs.filter(r => r.facts.game).length;
  const said = games === 0 ? (total === 1 ? 'practice' : 'practices')
    : games === runs.length ? (total === 1 ? 'home game' : 'home games')
    : 'practices and games';
  const title = `${teamName} — ${said} ${what}`;
  const intro = games === 0 ? 'Practice changes' : games === runs.length ? 'Game changes' : 'Schedule changes';
  const all = runs.map(sentence);
  const lines = all.length > FAMILY_LINES_MAX
    ? [...all.slice(0, FAMILY_LINES_MAX), `And ${pluralize(all.length - FAMILY_LINES_MAX, 'more change')}. The full schedule lists every one.`]
    : all;
  return { title, intro, lines, body: lines.join(' ') };
}

/** The club's four kinds' runs, said as a hand-back or a take-back sends them: every run takes the one kind. */
export function runsAs(kind: FamilyRunKind, groups: readonly ChangeGroup[]): FamilyRun[] {
  return familyRuns(groups).map(r => ({ ...r, kind }));
}
