/**
 * lib/team-age-group.ts — A TEAM'S AGE GROUP, READ (Team Structure Stage 1; plan §7 rulings b, r, s, u, v; build prompt
 * "Settled in code" items 1–3). Every surface that shows a club team's age group calls this; nothing works it out by hand.
 *
 * ⚖ NOTHING IS READ OUT OF A TEAM'S NAME (AD-3). No function here takes a name to read from. A team's age group is never
 * typed and never stored: it is read from its season's birth years (rep_program_years.born_from_year/born_to_year)
 * against the club's one age list (rep_age_groups: AGES, not years) and the team's sport cut-off
 * (organizations.birthday_cutoffs, read through lib/born-years.ts).
 *
 * THE AGE RULE. With the season's `year` Y and cut-off c, a pair (F, T) holds ages
 *   youngest = Y − T,   oldest = Y − F − (c is January 1 ? 0 : 1)
 * — the age each cohort reaches on the day before the cut-off in year Y. A one-sided pair reads the side given. The team's
 * age group is the entry holding its OLDEST age (ruling s: years spanning two age groups read as the older one).
 *
 * WHICH SEASON. The board's rule (`readSeasonOf`): the live season (newest CREATED draft or active), else the latest closed
 * one ("No live season"). It is the season whose birth years Team details edits. Coach screens read it server-side, never
 * through the client's `resolveLiveSeason` (highest year).
 *
 * ⚠ PURE: no database, no React. Until the club checks its list (organizations.age_groups_checked_at), only the check
 * window and Levels and age groups call `proposeAgeGroups`; every other reader shows nothing new.
 */

import { isJan1, bornShowable, type BornYears, type Cutoff } from './born-years';
import { liveSeasonOf, latestClosedSeasonOf } from './season-live';

export type AgeGroup = { id: string; name: string; youngestAge: number; oldestAge: number };
export type AgeGroupDraft = { name: string; youngestAge: number; oldestAge: number };
export type AgeSpan = { youngest: number; oldest: number };

/** The age list's bounds, matching the CHECK on rep_age_groups (mig 596). */
export const MIN_AGE = 1;
export const MAX_AGE = 30;
export const AGE_GROUP_NAME_MAX = 20;

// ── Which season ────────────────────────────────────────────────────────────────────────────────────────────────────

/** The season a team's age group is read from: live (newest created), else the latest closed. Null = no season yet. */
export function readSeasonOf<T extends { status: string; year: number; createdAt: string }>(
  seasons: readonly T[],
): { season: T; live: boolean } | null {
  const live = liveSeasonOf(seasons);
  if (live) return { season: live, live: true };
  const closed = latestClosedSeasonOf(seasons);
  return closed ? { season: closed, live: false } : null;
}

/** The year most of the club's live seasons carry (ties → the later), else this calendar year (ruling 4). */
export function clubSeasonYear(liveSeasonYears: readonly number[], thisYear: number): number {
  const n = new Map<number, number>();
  for (const y of liveSeasonYears) n.set(y, (n.get(y) ?? 0) + 1);
  let best: number | null = null;
  for (const [y, c] of n) if (best === null || c > n.get(best)! || (c === n.get(best)! && y > best)) best = y;
  return best ?? thisYear;
}

// ── The age rule ────────────────────────────────────────────────────────────────────────────────────────────────────

/** The ages a season's pair holds; null for no years or a pair the cut-off makes unshowable. */
export function agesOf(years: BornYears, seasonYear: number, c: Cutoff): AgeSpan | null {
  const { from, to } = years;
  if (from == null && to == null) return null;
  if (!bornShowable(years, c)) return null;
  const oldest = from != null ? seasonYear - from - (isJan1(c) ? 0 : 1) : null;
  const youngest = to != null ? seasonYear - to : null;
  return { youngest: youngest ?? oldest!, oldest: oldest ?? youngest! };
}

/** The list's entry holding this age, or null. */
export function ageGroupHolding<G extends Pick<AgeGroup, 'youngestAge' | 'oldestAge'>>(list: readonly G[], age: number): G | null {
  return list.find(g => g.youngestAge <= age && age <= g.oldestAge) ?? null;
}

/** The list youngest first (the ages are the order; there is no stored one). */
export function byAge<G extends Pick<AgeGroup, 'youngestAge'>>(list: readonly G[]): G[] {
  return [...list].sort((a, b) => a.youngestAge - b.youngestAge);
}

export type TeamAge =
  | { group: AgeGroup; ages: AgeSpan }
  | { group: null; reason: string };

/**
 * A team's age group, or the reason it has none ("Age not set"). Takes the club's list, the read season's birth years and
 * `year` (null when the team has no season), and the team's sport cut-off. Never a name.
 */
export function teamAgeGroup(list: readonly AgeGroup[], years: BornYears, seasonYear: number | null, c: Cutoff): TeamAge {
  if (seasonYear == null) return { group: null, reason: 'No season yet' };
  if (years.from == null && years.to == null) return { group: null, reason: `No birth years for the ${seasonYear} season` };
  const ages = agesOf(years, seasonYear, c);
  if (!ages) return { group: null, reason: `Its birth years can’t be read for the ${seasonYear} season` };
  const group = ageGroupHolding(list, ages.oldest);
  if (group) return { group, ages };
  const born = years.from ?? years.to!;
  const sorted = byAge(list);
  const oldestGroup = sorted[sorted.length - 1];
  const youngestGroup = sorted[0];
  if (oldestGroup && ages.oldest > oldestGroup.oldestAge) return { group: null, reason: `Born ${born}, older than ${oldestGroup.name}` };
  if (youngestGroup && ages.oldest < youngestGroup.youngestAge) return { group: null, reason: `Born ${born}, younger than ${youngestGroup.name}` };
  return { group: null, reason: `Born ${born}, no age group holds age ${ages.oldest}` };
}

/** The birth years an age group holds for a season under a cut-off (the window's "born 2016–2017" line). */
export function bornOfAges(g: Pick<AgeGroup, 'youngestAge' | 'oldestAge'>, seasonYear: number, c: Cutoff): BornYears {
  return { from: seasonYear - g.oldestAge - (isJan1(c) ? 0 : 1), to: seasonYear - g.youngestAge };
}

/** "Ages 10 and 11" · "Age 11" · "Ages 10 to 12" (the window's quiet line). */
export function agesWords(g: Pick<AgeGroup, 'youngestAge' | 'oldestAge'>): string {
  if (g.youngestAge === g.oldestAge) return `Age ${g.oldestAge}`;
  if (g.oldestAge === g.youngestAge + 1) return `Ages ${g.youngestAge} and ${g.oldestAge}`;
  return `Ages ${g.youngestAge} to ${g.oldestAge}`;
}

// ── The proposal (ruling v) ─────────────────────────────────────────────────────────────────────────────────────────

const nameFor = (oldest: number) => `U${oldest}`;
const draft = (youngestAge: number, oldestAge: number): AgeGroupDraft => ({ name: nameFor(oldestAge), youngestAge, oldestAge });
const inBounds = (s: AgeSpan) => s.youngest >= MIN_AGE && s.oldest <= MAX_AGE && s.youngest <= s.oldest;

/**
 * "Check your age groups": the list proposed from the teams' read ages (one span per team that has one).
 *   'two' — a team whose pair spans two or more years proposes that span; one-year teams are grouped two years at a time,
 *           named by the older age, choosing the pairing that puts the most teams inside a two-year group (tie: the older
 *           age odd, U11, U13 …). A pair that would overlap a spanning group shrinks to the age it still has.
 *   'one' — every age a team uses, one per group.
 * Ages no team uses are left out; the club adds them later.
 */
export function proposeAgeGroups(teamSpans: readonly AgeSpan[], shape: 'two' | 'one'): AgeGroupDraft[] {
  const spans = teamSpans.filter(inBounds);
  if (shape === 'one') {
    const ages = new Set<number>();
    for (const s of spans) for (let a = s.youngest; a <= s.oldest; a++) ages.add(a);
    return [...ages].sort((a, b) => a - b).map(a => draft(a, a));
  }
  // Spanning teams first, the most common span winning an overlap; a span that loses gives its ages to the one-year pool.
  const spanCount = new Map<string, { s: AgeSpan; n: number }>();
  for (const s of spans) if (s.oldest > s.youngest) {
    const k = `${s.youngest}-${s.oldest}`;
    spanCount.set(k, { s, n: (spanCount.get(k)?.n ?? 0) + 1 });
  }
  const kept: AgeSpan[] = [];
  for (const { s } of [...spanCount.values()].sort((a, b) => b.n - a.n || b.s.oldest - a.s.oldest)) {
    if (!kept.some(k => k.youngest <= s.oldest && s.youngest <= k.oldest)) kept.push(s);
  }
  const covered = (a: number) => kept.some(k => k.youngest <= a && a <= k.oldest);
  const singles: number[] = [];
  for (const s of spans) {
    if (kept.some(k => k.youngest === s.youngest && k.oldest === s.oldest)) continue;
    for (let a = s.youngest; a <= s.oldest; a++) if (!covered(a)) singles.push(a);
  }
  const pairUp = (olderParity: 0 | 1) => {
    const groups = new Map<number, AgeSpan>();
    let inside = 0;
    for (const a of singles) {
      const older = a % 2 === olderParity ? a : a + 1;
      const ages = [older - 1, older].filter(x => x >= MIN_AGE && x <= MAX_AGE && !covered(x));
      const span = { youngest: Math.min(...ages), oldest: Math.max(...ages) };
      groups.set(span.oldest, span);
      if (ages.length === 2) inside++;
    }
    return { groups: [...groups.values()], inside };
  };
  const odd = pairUp(1);
  const even = pairUp(0);
  const chosen = even.inside > odd.inside ? even : odd;
  return [...kept, ...chosen.groups].sort((a, b) => a.youngest - b.youngest).map(s => draft(s.youngest, s.oldest));
}

/** A club whose teams carry no birth years picks a start: two-year (U9 … U19), one-year (U8 … U19), or nothing. */
export function startList(shape: 'two' | 'one' | 'empty'): AgeGroupDraft[] {
  if (shape === 'empty') return [];
  const out: AgeGroupDraft[] = [];
  if (shape === 'two') for (let o = 9; o <= 19; o += 2) out.push(draft(o - 1, o));
  else for (let a = 8; a <= 19; a++) out.push(draft(a, a));
  return out;
}

// ── Checks the routes and windows share ─────────────────────────────────────────────────────────────────────────────

export type AgeGroupCheck = { ok: true; value: AgeGroupDraft } | { ok: false; error: string };

/** One age group's name and ages against the rest of the list (`selfId` = the row being edited). Refusals name the clash. */
export function checkAgeGroupInput(
  input: { name: unknown; youngestAge: unknown; oldestAge: unknown },
  list: readonly (AgeGroupDraft & { id?: string })[],
  selfId?: string,
): AgeGroupCheck {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name) return { ok: false, error: 'Give the age group a name.' };
  if (name.length > AGE_GROUP_NAME_MAX) return { ok: false, error: `Keep the name to ${AGE_GROUP_NAME_MAX} characters.` };
  const y = Number(input.youngestAge);
  const o = Number(input.oldestAge);
  if (!Number.isInteger(y) || !Number.isInteger(o) || y < MIN_AGE || o > MAX_AGE) {
    return { ok: false, error: `Ages run from ${MIN_AGE} to ${MAX_AGE}.` };
  }
  if (y > o) return { ok: false, error: 'The youngest age can’t be older than the oldest.' };
  const others = selfId === undefined ? list : list.filter(g => g.id !== selfId);
  const same = others.find(g => g.name.toLowerCase() === name.toLowerCase());
  if (same) return { ok: false, error: `There’s already an age group called ${same.name}.` };
  const overlap = [...others].sort((a, b) => a.youngestAge - b.youngestAge).find(g => g.youngestAge <= o && y <= g.oldestAge);
  if (overlap) return { ok: false, error: `${overlap.name} already holds age ${Math.max(y, overlap.youngestAge)}.` };
  return { ok: true, value: { name, youngestAge: y, oldestAge: o } };
}

/** A whole list at once (the check): each entry checked against the ones before it. */
export function checkAgeList(list: readonly unknown[]): { ok: true; value: AgeGroupDraft[] } | { ok: false; error: string } {
  const out: AgeGroupDraft[] = [];
  for (const raw of list) {
    const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
    const c = checkAgeGroupInput({ name: r.name, youngestAge: r.youngestAge, oldestAge: r.oldestAge }, out);
    if (!c.ok) return c;
    out.push(c.value);
  }
  return { ok: true, value: out };
}

/** An optional id in a request body: a string = that id, null or "" = none, absent = leave it, anything else = refuse. */
export function parseOptionalId(body: Record<string, unknown>, key: string): { given: false } | { given: true; id: string | null } | null {
  if (!(key in body)) return { given: false };
  const v = body[key];
  if (v === null || v === '') return { given: true, id: null };
  return typeof v === 'string' ? { given: true, id: v } : null;
}

/**
 * The label Start next season suggests (ruling t): by birth year inside the age group the team lands in — the group's
 * OLDEST age takes the club's first label, the next age the second, and so on (Milton: Purple the older birth year, White
 * the younger). A team whose place has no label in the club's order keeps the label it has. Editable in the window.
 */
export function suggestLabel<L extends { id: string }>(
  group: Pick<AgeGroup, 'oldestAge'>, ages: AgeSpan, labelsInOrder: readonly L[], current: string | null,
): string | null {
  // A team with no label (one team in its age group) is never handed one: the suggestion only moves an existing label.
  if (!current) return null;
  const at = group.oldestAge - ages.oldest;
  return labelsInOrder[at]?.id ?? current;
}

export const LABEL_NAME_MAX = 20;

/** A label's name, trimmed, 1–20 characters (the CHECK on rep_team_labels, mig 596). */
export function cleanLabelName(raw: unknown): { ok: true; name: string } | { ok: false; error: string } {
  const name = typeof raw === 'string' ? raw.trim() : '';
  if (!name) return { ok: false, error: 'Give the label a name.' };
  if (name.length > LABEL_NAME_MAX) return { ok: false, error: `Keep the name to ${LABEL_NAME_MAX} characters.` };
  return { ok: true, name };
}

/**
 * A label already used in this level and age group (Add team, Team details, Start next season): the other team, or null.
 * Only knowable when both teams have an age group; no label is never a clash; a team never clashes with itself.
 */
export function labelClash<T extends { id: string; groupId: string | null; labelId: string | null; ageGroupId: string | null }>(
  team: { id?: string | null; groupId: string | null; labelId: string | null; ageGroupId: string | null },
  others: readonly T[],
): T | null {
  if (!team.labelId || !team.ageGroupId) return null;
  return others.find(o => o.id !== team.id && o.labelId === team.labelId && o.groupId === team.groupId
    && o.ageGroupId === team.ageGroupId) ?? null;
}
