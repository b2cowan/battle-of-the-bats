/**
 * THE OUTLINE — four named blocks sized to the practice (Practice plans Stage 1, rulings 3 to 7, owner 2026-12-30).
 *
 * The example on a new team's blank plan, "Use this outline", and "An outline" in "Start this plan from…" all read this.
 *
 * ⚠ NAMES AND MINUTES, NOTHING ELSE. We write no drill content (owner 2026-08-01, reaffirmed 2026-12-30): a line of text
 * in one of these blocks would be ours in a coach's plan.
 */
import type { PlainBlock } from './rep-practice-plan';

/** Under this there is no outline: four blocks of at least five minutes do not fit (owner, 1B ask 2, 2026-12-30). */
export const OUTLINE_MIN_MINUTES = 20;

/** With no end time the outline is the 60-minute one (ruling 7). */
const NO_END_MINUTES = 60;

const STEP = 5;

/** A percentage of the practice to the nearest five minutes, a half rounding up. Whole numbers throughout: 35% of 150 is
 *  exactly 52.5, and in floating point it may land a hair under it and round the wrong way. */
const share = (length: number, percent: number) => Math.floor((length * percent + 50 * STEP) / (100 * STEP)) * STEP;

/**
 * About 15% warm-up, 35% game play and 10% wrap-up (never under five), each to five minutes; skill work takes the rest,
 * so the four always add up to the practice. Null when the practice is too short for an outline.
 *
 * ⚠ At 22 to 24 minutes the rounding leaves skill work under five, so game play gives it one step back.
 */
export function practiceOutline(lengthMinutes: number | null): PlainBlock[] | null {
  const length = lengthMinutes ?? NO_END_MINUTES;
  if (length < OUTLINE_MIN_MINUTES) return null;
  const warmUp = Math.max(STEP, share(length, 15));
  const wrapUp = Math.max(STEP, share(length, 10));
  let gamePlay = Math.max(STEP, share(length, 35));
  if (length - warmUp - gamePlay - wrapUp < STEP) gamePlay -= STEP;
  return [
    { title: 'Warm-up', minutes: warmUp },
    { title: 'Skill work', minutes: length - warmUp - gamePlay - wrapUp },
    { title: 'Game play', minutes: gamePlay },
    { title: 'Wrap-up', minutes: wrapUp },
  ];
}

/** The one sentence over the example (ruling 3): what a plan is, and what the rows under it are. */
export function outlineSentence(lengthMinutes: number | null): string {
  const length = lengthMinutes == null ? 'an hour' : `your ${lengthMinutes} minutes`;
  return `A plan is a list of blocks: what you’re doing, for how long, and who’s running it. Here is a simple outline for ${length}.`;
}
