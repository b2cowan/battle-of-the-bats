/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * TEAMS AT THE SAME TIME IN HOUSE LEAGUE (Club schedules Stage 3, Session 3D — round 2 Ask 6 A; drawing
 * SCHEDULE_HALVES_SAME_TIME_DRAWINGS.html, round 2 tab 7 "House league rule"). Client-safe, pure.
 *
 * Practice time's "Hand it to the teams" holds the season's same-time rules: teams of ANY division (siblings are usually
 * in different divisions), "At the same time" or "Never at the same time" (R9), teams only (R10). One list per season
 * (`league_practice_rules`, mig 560), shown in the window of every division a rule names, saved by Hand out (owner
 * 2026-11-27: Cancel drops an unsaved rule). Whichever division is handed out matches the other's practices as they
 * stand (the planner, `planPractices`, lib/league-practice-time.ts).
 *
 * On entry, as the club's (lib/club-schedule-same-time.ts — its refusals are asked as they are): a team in two
 * at-the-same-time rules, two teams both together and apart, and R6 — a rule whose teams can never line up, read from
 * BOTH divisions' time (each division's starts on its own settings: the window's for this division, the saved ones for
 * another). A division with no practice time yet is not known, so it refuses nothing. The window and the server ask the
 * same function.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { SAME_TIME_WORDS as S, SCHEDULE_SCREEN_WORDS as SW } from './club-schedule-words.ts';
import { GAP_WORDS } from './club-schedule-gaps.ts';
import { sameTimeProblems, type SameTimeProblem } from './club-schedule-same-time.ts';
import { weekdayOne, weekdayPlural } from './permit-words.ts';
import { formatTime, joinWithAnd, possessive } from './utils.ts';
import {
  distinctRuleIds, practiceStarts, readRuleShape, type PartnerPractice, type PracticeMiss, type PracticeRule,
  type PracticeRuleKept, type PracticeSettings, type PracticeTimeSlot,
} from './league-practice-time.ts';

/** A team of the season, with its division (the rule's Teams list names every division's). */
export interface SeasonTeam { id: string; name: string; divisionId: string; divisionName: string }

/** Another division's practice time and the settings it was handed out on (the defaults before its first hand-out). */
export interface OtherTime { divisionId: string; name: string; settings: PracticeSettings; slots: PracticeTimeSlot[] }

/** What the window's read carries for the rules (and the server's hand-out reads again). */
export interface PracticeRulesRead {
  list: PracticeRule[];
  /** The stored version (0 before the first save): a hand-out sends it back, and a different one is `rules_changed`. */
  version: number;
  teams: SeasonTeam[];
  others: OtherTime[];
  /** The other divisions' practices still to come inside this division's dates, as they stand. */
  partners: PartnerPractice[];
  /** The moment that read starts from: a hand-out sends it back and reads from it too (the fingerprint's same span). */
  partnersFrom: string;
}

export { MAX_PRACTICE_RULES } from './league-practice-time.ts';

/** "U12 Cardinals": the team's division before its name (round 2 tab 7, note 1), unless the name already starts with it. */
export function teamLabel(t: Pick<SeasonTeam, 'name' | 'divisionName'>): string {
  return t.name.toLowerCase().startsWith(t.divisionName.toLowerCase()) ? t.name : `${t.divisionName} ${t.name}`;
}

/** The stored list, as read: unknown teams dropped (a team deleted since), and a rule left with fewer than two dropped. */
export function readStoredRules(v: unknown, seasonTeamIds: ReadonlySet<string>): PracticeRule[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((r): PracticeRule[] => {
    const o = readRuleShape(r);
    if (!o) return [];
    const teamIds = distinctRuleIds(o.teamIds.filter((x): x is string => typeof x === 'string')).filter(x => seasonTeamIds.has(x));
    return teamIds.length >= 2 ? [{ teamIds, when: o.when }] : [];
  });
}

/** The same list, rule for rule (the order of a rule's teams included: it is the sentence's). */
export const sameRules = (a: readonly PracticeRule[], b: readonly PracticeRule[]) =>
  JSON.stringify(a.map(r => [r.when, r.teamIds])) === JSON.stringify(b.map(r => [r.when, r.teamIds]));

/** Does a rule name one of this division's teams (it shows in this division's window)? */
export const ruleIsHere = (rule: Pick<PracticeRule, 'teamIds'>, divisionId: string, teams: readonly SeasonTeam[]) =>
  rule.teamIds.some(id => teams.find(t => t.id === id)?.divisionId === divisionId);

/**
 * What a hand-out saw of the other divisions' practices that its rules read: the server plans on its own read, so when a
 * linked team's partner moved underneath (another division handed out meanwhile), the plan would not be the one the
 * window counted — `changed`. A short fingerprint, never the rows.
 */
export function partnersKey(partners: readonly PartnerPractice[], rules: readonly PracticeRule[]): string {
  const named = new Set(rules.flatMap(r => r.teamIds));
  const text = partners.filter(x => named.has(x.teamId))
    .map(x => `${x.teamId}|${Date.parse(x.scheduledAt)}|${Date.parse(x.endsAt)}|${x.venueId ?? ''}`).sort().join(',');
  // FNV-1a, 32-bit: enough to tell "the same as I saw" from "not".
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return `${named.size}:${(h >>> 0).toString(16)}`;
}

/**
 * EVERY RULE'S REFUSAL, in the rules' order (null where a rule is fine, or doesn't name this division's teams — another
 * division's window answers for it). `mine`: this division's time on the window's settings; `others`: every other
 * division's on its own.
 */
export function practiceRuleProblems(p: {
  rules: readonly PracticeRule[];
  teams: readonly SeasonTeam[];
  divisionId: string;
  mine: { slots: readonly PracticeTimeSlot[]; settings: PracticeSettings };
  others: readonly OtherTime[];
}): (SameTimeProblem | null)[] {
  if (!p.rules.length) return [];
  const ticked = p.teams.map(t => ({ id: t.id, groupId: null, name: teamLabel(t) }));
  // The club's own refusals, asked as they are: house league has no sharing rules, days off, windows or kept fields.
  const club = sameTimeProblems({
    sharing: [], daysOff: [], windows: [], fieldsBy: [],
    sameTime: p.rules.map(r => ({ teamIds: r.teamIds, groupIds: [], when: r.when })),
  }, ticked, null);
  const startsOf = new Map<string, ReturnType<typeof practiceStarts>>();
  const starts = (divisionId: string) => {
    if (!startsOf.has(divisionId)) {
      const o = divisionId === p.divisionId ? p.mine : p.others.find(x => x.divisionId === divisionId);
      startsOf.set(divisionId, o ? practiceStarts(o.slots, o.settings) : []);
    }
    return startsOf.get(divisionId)!;
  };
  return p.rules.map((rule, i) => {
    if (!ruleIsHere(rule, p.divisionId, p.teams)) return null;
    if (club[i]) return club[i];
    if (rule.when !== 'same') return null;
    const members = rule.teamIds.map(id => p.teams.find(t => t.id === id)).filter((t): t is SeasonTeam => !!t);
    const why = lineUp(members, starts);
    if (!why) return null;
    const names = joinWithAnd(members.map(teamLabel));
    return { short: S.never(names), open: S.neverWhy(names, why) };
  });
}

/** R6 in house league: some start at one venue that every division of the rule offers, with a place for each of its
 *  teams there. Null when one exists, or when a division has no practice time yet (nothing is known of it). */
function lineUp(members: readonly SeasonTeam[], starts: (divisionId: string) => ReturnType<typeof practiceStarts>): string | null {
  const need = new Map<string, { name: string; n: number }>();
  for (const t of members) need.set(t.divisionId, { name: t.divisionName, n: (need.get(t.divisionId)?.n ?? 0) + 1 });
  const room = new Map<string, Map<string, number>>();
  for (const d of need.keys()) {
    const list = starts(d);
    if (!list.length) return null;
    const at = new Map<string, number>();
    for (const q of list) { const k = `${q.venue}|${q.startMs}`; at.set(k, (at.get(k) ?? 0) + q.cap); }
    room.set(d, at);
  }
  const divisions = [...need.keys()];
  const shared = [...room.get(divisions[0])!.keys()].filter(k => divisions.every(d => room.get(d)!.has(k)));
  if (!shared.length) return PRACTICE_RULE_WORDS.neverStartTogether(divisions.map(d => need.get(d)!.name));
  if (shared.some(k => divisions.every(d => room.get(d)!.get(k)! >= need.get(d)!.n))) return null;
  const short = divisions.find(d => !shared.some(k => room.get(d)!.get(k)! >= need.get(d)!.n))
    ?? divisions.find(d => need.get(d)!.n > 1) ?? divisions[0];
  return PRACTICE_RULE_WORDS.tooFewPlaces(need.get(short)!.name, need.get(short)!.n);
}

/** [marketing] The rule's sentences in Practice time (round 2 tab 7). Drawn: the door, the title, the two fields, the
 *  never hint, the closed sentence, and the notice's lines ("U12 Cardinals and U9 Rays are at the same time on 6 of 10
 *  Sundays. On the other 4, Rays are at 9:00 a.m., before U12's time starts." · "U12 Blue Jays and U9 Orioles are never
 *  at the same time."). Not drawn, worded here for the Stage 3 /marketing pass: the same-time hint, the other reasons,
 *  a "never" rule broken, a rule naming none of this division's teams, and the refusals. Settled in that pass (owner
 *  2026-11-27, "yes to all, practice time yes"): the drawn "U12's time" reads "U12's practice time", as the lines
 *  after it do; the hints say a start time at one venue and overlapping times. */
export const PRACTICE_RULE_WORDS = {
  add: '+ Add teams at the same time',
  // New schedule's rule row, word for word: one home, so a change to the club's reaches Practice time too.
  title: SW.ruleKinds.sameTime.title,
  teams: SW.ruleTeams,
  chooseTeams: SW.chooseTeams,
  when: SW.sameTimeWhen,
  same: SW.sameTimeSame,
  never: SW.sameTimeNever,
  sameHint: 'The practices try to put these teams at the same start time at one venue. A team never gets an extra practice to match another.',
  neverHint: 'The practices keep these teams apart: no two of them practice at overlapping times.',
  remove: SW.removeRule,
  done: SW.ruleDone,
  edit: SW.editRule,
  unfinished: SW.ruleUnfinished,
  /** A rule added here naming none of this division's teams would vanish from this window once saved. */
  notHere: (division: string) => `Name at least one ${division} team. A rule shows in the Practice time of each division it names.`,
  /** The error line when Hand out is pressed on a rule that can't be saved. */
  fixFirst: 'Finish or change the rules marked in amber before handing out.',
  // R6's reasons, from both divisions' time.
  neverStartTogether: (divisions: readonly string[]) =>
    `${joinWithAnd(divisions.map(possessive))} practice times never share a start at one venue`,
  tooFewPlaces: (division: string, n: number) => `${possessive(division)} practice time never has ${n} places at one start`,
  /** The closed row: the club's sentence (s-1). */
  sentence: S.sentence,
  /** The notice's lines, one rule each (note 4): the kept sentence, then the commonest reason for the rest. The span
   *  ("on 6 of 10 Sundays") is the club report's (`GAP_WORDS.ruleSpan`). */
  kept(k: PracticeRuleKept, labelOf: (teamId: string) => string, division: string): string[] {
    const who = joinWithAnd(k.teamIds.map(labelOf));
    if (k.when === 'never') {
      if (!k.together) return [`${who} are never at the same time.`];
      return [`${who} are at the same time ${GAP_WORDS.ruleSpan(k, k.together)}, though a rule keeps them apart.`,
        'Their practice times leave nowhere else to put them.'];
    }
    if (!k.wanted) {
      return [k.fewestPractices ? `${who} aren’t at the same time: they never practice in the same week.`
        : `${who} aren’t at the same time: ${labelOf(k.fewest)} has no practices yet.`];
    }
    if (k.together >= k.wanted) {
      const every = k.weekday ? `every ${weekdayOne(k.weekday)}` : 'every time';
      return [`${who} are at the same time ${every}${k.unequal ? `, as often as ${labelOf(k.fewest)} practices` : ''}.`];
    }
    const missed = k.wanted - k.together;
    const lead = k.together
      ? `${who} are at the same time ${GAP_WORDS.ruleSpan(k, k.together, k.wanted)}.`
      : `${who} aren’t at the same time in any week.`;
    if (!k.why) return [lead];
    // The reason is said of as many times as it explains (/review 2026-11-27: "Each time" was said of 6 of 10).
    const which = k.why.count >= missed ? (k.together ? `On the other ${missed}` : 'Each time')
      : k.together ? `On ${k.why.count} of the other ${missed}` : `On ${k.why.count} of the ${missed}`;
    return [lead, `${which}, ${missWords(k.why.miss, labelOf, division)}.`];
  },
  // The route's refusals.
  rulesChanged: 'The rules changed while you were looking: another hand-out saved them. Nothing was handed out. Here they are again.',
  othersChanged: 'Another division’s practices changed while you were looking. Nothing was handed out. Here they are again.',
  badRules: 'A rule needs two different teams. Change the rule, or remove it.',
} as const;

function missWords(m: PracticeMiss, labelOf: (teamId: string) => string, division: string): string {
  switch (m.kind) {
    case 'before': return `${labelOf(m.teamId)} practices at ${formatTime(m.clock)}, before ${possessive(division)} practice time starts`;
    case 'after': return `${labelOf(m.teamId)} practices at ${formatTime(m.clock)}, after ${possessive(division)} practice time ends`;
    case 'between': return `${labelOf(m.teamId)} practices at ${formatTime(m.clock)}, which isn’t one of ${possessive(division)} practice times`;
    case 'noTime': return `${labelOf(m.teamId)} practices on ${weekdayPlural(m.weekday)}, when ${division} has no practice time`;
    case 'elsewhere': return m.place ? `${labelOf(m.teamId)} practices at ${m.place}` : `${labelOf(m.teamId)} practices at another venue`;
    default: return 'the time that lines up is kept for another rule’s teams';
  }
}
