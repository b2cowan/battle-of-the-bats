/**
 * HEADINGS THAT TICK — the one rule for a tick list whose choices sit under headings (Team Structure Stage 3b item 4, the
 * team picker standard, ruled A 2026-12-07; drawing https://claude.ai/artifact/3jGnorh76tXHBAATT94gD1 tab 3). The faces
 * that ship draw it: the tick-box pill (`MultiSelectDropdown`) and the permit and schedule tick list (`PickField`). One
 * piece, so the two never disagree on what a heading's tick means or what the closed box says.
 *
 * ⚖ A TICK ON A HEADING TAKES THE LEVEL: every choice under it, a dash when only some are. Untick it and they all go.
 * ⚖ A HEADING TICK NEVER CHANGES WHAT IS SAVED. Where a list already stores the level itself (New schedule's rules, whose
 * `g:` choice follows its teams, including one added later), the heading carries that id (`headId`): its tick is the
 * level, and the teams under it show as covered. Everywhere else the tick picks the teams there now.
 * ⚖ A WHOLE LEVEL READS AS ITS NAME on the closed box or filter, and counts as one name in the up-to-three rule (ask 3,
 * `lib/filter-summary.ts`).
 * ⚖ Headings lose their tick while someone is typing (the faces: a run's tick would take choices the search hides).
 */
import { MAX_NAMES } from './filter-summary.ts';

/** A choice in a headed tick list. `group` is its heading's words (consecutive choices share one heading); `headId` is the
 *  id the heading's tick stores when the list saves the level itself (every choice in the run carries the same one).
 *  `sub` is a second heading inside it (an age group inside its level, Email families): consecutive choices with one
 *  `sub.key` share it, and its tick takes just those. */
export type HeadedChoice = { id: string; label: string; group?: string; headId?: string; sub?: SubHeading };
export type SubHeading = { key: string; label: string; detail?: string };

/** A run of consecutive choices under one heading (`heading` null: a run with no heading, drawn as plain rows). */
export type HeadedRun<T extends HeadedChoice> = { key: string; heading: string | null; headId: string | null; choices: T[] };

/** The choices as runs under their headings, in the order given. */
export function headedRuns<T extends HeadedChoice>(choices: readonly T[]): HeadedRun<T>[] {
  const out: HeadedRun<T>[] = [];
  for (const c of choices) {
    const heading = c.group ?? null;
    const last = out[out.length - 1];
    // Two levels that happen to share a name stay two runs: a run is its heading's level as well as its words.
    if (last && last.heading === heading && last.headId === (c.headId ?? null)) last.choices.push(c);
    else out.push({ key: `${out.length}:${heading ?? ''}`, heading, headId: c.headId ?? null, choices: [c] });
  }
  return out;
}

/** A run's choices split under their second headings, in the order given (`sub` null: choices with none). */
export function subRuns<T extends HeadedChoice>(choices: readonly T[]): { sub: SubHeading | null; choices: T[] }[] {
  const out: { sub: SubHeading | null; choices: T[] }[] = [];
  for (const c of choices) {
    const last = out[out.length - 1];
    if (last && (last.sub?.key ?? null) === (c.sub?.key ?? null)) last.choices.push(c);
    else out.push({ sub: c.sub ?? null, choices: [c] });
  }
  return out;
}

/** A heading's tick: all its choices ticked (or its level, `headId`), some of them (the dash), or none. */
export type HeadTick = 'on' | 'some' | 'off';

/**
 * A heading's tick over the choices under it, by id: every one ticked, some (the dash), or none. The long lists use it
 * directly, where headings nest (a level, an age group inside it) and the faces draw their own rows: Email families,
 * New allocation, New schedule's Who and how much, Schedule send, Add our teams, all through `FormTable` or `SendRow`.
 * Their box is the browser's own, so its click already follows `tickHeading`'s rule: from on, everything goes; from some
 * or off, everything comes. A heading over no choice is off.
 */
export function tickOf(ids: readonly string[], selected: ReadonlySet<string>): HeadTick {
  const n = ids.filter(id => selected.has(id)).length;
  return n === 0 ? 'off' : n === ids.length ? 'on' : 'some';
}

/** A heading's box as the browser draws it: ticked when on, the dash (`indeterminate`) when some. */
export const tickBox = (tick: HeadTick) => ({ checked: tick === 'on', mixed: tick === 'some' });

export function headTick(run: HeadedRun<HeadedChoice>, selected: ReadonlySet<string>): HeadTick {
  if (run.headId && selected.has(run.headId)) return 'on';
  const tick = tickOf(run.choices.map(c => c.id), selected);
  // A level that stores itself (`headId`) is on only by its own id: its teams ticked one by one are some of it.
  return tick === 'on' && run.headId ? 'some' : tick;
}

/** Is this choice covered by its heading's level (`headId` ticked)? Drawn ticked and faded, and it cannot be ticked alone. */
export const isCovered = (run: HeadedRun<HeadedChoice>, selected: ReadonlySet<string>) =>
  run.headId != null && selected.has(run.headId);

/** What Enter in the search row ticks: the first match its level's tick does not already cover (a covered choice is never
 *  saved beside its level — a heading tick never changes what is saved). */
export function firstUncovered<T extends HeadedChoice>(matches: readonly T[], all: readonly T[], selected: ReadonlySet<string>): T | undefined {
  const coveredBy = new Set(all.filter(c => c.headId != null && selected.has(c.headId)).map(c => c.id));
  return matches.find(c => !coveredBy.has(c.id));
}

/** A tick on the heading. On → everything under it goes. Off or some → the whole level: its `headId` in place of any of its
 *  teams ticked one by one, or every choice in the run. */
export function tickHeading(run: HeadedRun<HeadedChoice>, selected: ReadonlySet<string>): Set<string> {
  const next = new Set(selected);
  const on = headTick(run, selected) === 'on';
  for (const c of run.choices) next.delete(c.id);
  if (run.headId) {
    if (on) next.delete(run.headId); else next.add(run.headId);
  } else if (!on) {
    for (const c of run.choices) next.add(c.id);
  }
  return next;
}

/** What is ticked, by name in list order: a whole level by its heading (it counts as one name), the rest by their own.
 *  `known` is how many ticks those names account for (a level by its `headId` as one, else its choices). */
export function headedNames(choices: readonly HeadedChoice[], selected: ReadonlySet<string>): { names: string[]; known: number } {
  const names: string[] = [];
  let known = 0;
  for (const run of headedRuns(choices)) {
    if (run.heading != null && headTick(run, selected) === 'on') {
      names.push(run.heading);
      known += run.headId ? 1 : run.choices.length;
      continue;
    }
    for (const c of run.choices) if (selected.has(c.id)) { names.push(c.label); known++; }
  }
  return { names, known };
}

/**
 * What the closed filter says (ask 3): a whole level by its name, then the other ticked choices by theirs, up to three
 * names in list order; past three, "N selected" (N counts the ticks, a level by its own `headId` as one). Nothing ticked =
 * `allLabel`. A tick for a choice no longer offered reads "N selected", never the names alone (`filterSummary`'s rule: a
 * narrowed filter must not read as narrower than it is).
 */
export function headedSummary(choices: readonly HeadedChoice[], selected: ReadonlySet<string>, allLabel: string): string {
  if (selected.size === 0) return allLabel;
  const { names, known } = headedNames(choices, selected);
  return known === selected.size && names.length <= MAX_NAMES ? names.join(', ') : `${selected.size} selected`;
}
