/**
 * WHERE A DROP PILL'S PANEL OPENS, so all of it can be seen without scrolling. PURE: `useDetailsOutsideClick` measures the
 * page and sets what this answers.
 *   · Sideways: it hangs from the pill's left edge; from the right edge when it would run past the box and fits leftward.
 *   · Up or down: below the pill when it fits there; otherwise on the side with more room, cut to that room (it scrolls
 *     inside itself), never shorter than `MIN_HEIGHT`.
 * The BOX is what can be seen around the pill: the screen, narrowed by every ancestor that clips (a window's scrolling body).
 */
export type Edges = { left: number; top: number; right: number; bottom: number };

const EDGE = 8;
/** The pill's own space above or below it (FilterPill.module.css, `multiSelectPanel`). */
const GAP = 4;
/** About four rows. In a box with less room than this on both sides, the panel overruns it rather than become a sliver. */
const MIN_HEIGHT = 160;

export function placePanel(pill: Edges, box: Edges, panel: { width: number; height: number }) {
  const end = pill.left + panel.width > box.right - EDGE && pill.right - panel.width >= box.left + EDGE;
  const below = box.bottom - pill.bottom - GAP - EDGE;
  const above = pill.top - box.top - GAP - EDGE;
  // A closed panel has no height to place.
  if (!panel.height || panel.height <= below) return { end, up: false, maxHeight: null };
  const up = above > below;
  const room = up ? above : below;
  return { end, up, maxHeight: panel.height <= room ? null : Math.max(Math.floor(room), MIN_HEIGHT) };
}
