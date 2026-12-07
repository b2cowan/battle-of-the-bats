/**
 * TYPE TO FIND, in a pick list — one threshold, one set of words and one match for every list that offers it
 * (Team Structure Stage 3b item 4, the team picker standard, ask 1 ruled A 2026-12-07: "Type to find in every team list
 * longer than 7 choices, both shapes, computer and phone"). The permit and schedule tick lists (`PickField`) had it
 * first; the pick-one dropdown (`SingleSelectDropdown`, `findable`) shares it, so the two never drift apart on when the
 * box appears or what it says.
 */

/** More choices than this and the list opens with a search row. Seven still scans at a glance. */
export const PICK_FIND_FROM = 7;
export const PICK_FIND_PLACEHOLDER = 'Type to find…';
export const PICK_FIND_NONE = 'Nothing matches that.';

/** What was typed, as it is matched: trimmed, lower case. Empty means nothing is being looked for. */
export const findWords = (typed: string) => typed.trim().toLowerCase();

/** Does a choice match what was typed? Its name and any second line count; the words are matched as typed, anywhere. */
export const findMatches = (words: string, ...texts: (string | null | undefined)[]) =>
  !words || texts.some(t => t != null && t.toLowerCase().includes(words));
