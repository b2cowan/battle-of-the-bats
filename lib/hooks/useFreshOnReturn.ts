'use client';
/**
 * lib/hooks/useFreshOnReturn.ts — A SCREEN LEFT OPEN IS UP TO DATE WHEN THE PERSON COMES BACK TO IT (One app C2-A, owner ruling
 * 3, 2026-12-21): every bottom-bar destination reads again, quietly and in place, once it has been out of sight for a minute.
 *
 * THE LOADER'S HALF. The hook hands the page's own loader a `quiet` reader, and the loader passes each answer it must have
 * through it (`const take = quiet ?? asIs; const res = await take(fetch(…))`). With `quiet` there is no loading state, and
 * `take` throws `QuietMiss`, which the loader swallows (the screen stays as it was), when the answer should not land:
 *   - it failed: a phone waking with no signal must not empty a good list;
 *   - the person has pressed or typed anything since it was asked for. ⚠ This is the one that matters: an answer read BEFORE a
 *     save and landing after it would put the old score, status or price back on screen. No loader has to know what its page
 *     can write. The screen is asked again a few seconds later.
 * A sign-in that has ended, or access that was taken away, reloads the page, so the ordinary door answers.
 *
 * It never STARTS over a person's hands either: skipped while the page says so (`paused`: a save in flight, an inline draft), and
 * while `handsFull()`: a window or sheet is open, a form is unsaved, or the cursor is in a field. The next return asks again.
 * The game-day screens (Results, Check-in, the event's Dashboard) keep their own faster rhythm (`useVisiblePoll`).
 *
 * ⚠ A closed season is never read here: it has one page, and that page is a record (CLAUDE.md).
 */
import { useEffect, useRef } from 'react';
import { openBackSteps } from '../../components/coaches/backStep';
import { unsavedForms } from '../unsaved-forms';

/** How long a screen must have been out of sight before it reads again. Shorter trips (a text, a code) cost nothing. */
export const AWAY_MS = 60_000;

/** The one rule, apart from the browser so it can be tested. */
export function readsAgain({ hiddenAt, now, paused, busy }: { hiddenAt: number | null; now: number; paused: boolean; busy: boolean }): boolean {
  return hiddenAt !== null && now - hiddenAt >= AWAY_MS && !paused && !busy;
}

const FIELD = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea, select, [contenteditable="true"]';

/** Is the person in the middle of something this page did not think to mention? */
export function handsFull(): boolean {
  if (openBackSteps() > 0 || unsavedForms() > 0) return true;
  if (document.querySelector('[aria-modal="true"], .modal-overlay')) return true;
  return !!document.activeElement?.matches(FIELD);
}

/** Passes an answer through, or throws `QuietMiss` when the screen should stay as it is.
 *  `{ soft: true }` is for a read the screen may go without (a column that hides, a line that is left off): its own failure or
 *  refusal passes through for the page to handle as it always has, and only a touch drops it. ⚠ Every read a quiet loader
 *  waits on goes through the reader, soft or not: one left out is the one that lands late, after a save. */
export type QuietRead = {
  <R extends { ok: boolean; status: number }>(answer: Promise<R>): Promise<R>;
  <R extends { ok: boolean; status: number }>(answer: Promise<R | null>, how: { soft: true }): Promise<R | null>;
};
export class QuietMiss extends Error {}
/** An ordinary read: every answer lands. */
export const asIs: QuietRead = (<R,>(answer: Promise<R>) => answer) as QuietRead;

/** Statuses whose answer carries no body: a rebuilt answer for one must not be given one. */
const NO_BODY = new Set([101, 204, 205, 304]);

/** One quiet reader, apart from the browser so it can be tested. */
export function quietReader({ touched, onTouched, onRefused }: { touched: () => boolean; onTouched: () => void; onRefused: () => void }): QuietRead {
  return (async <R extends { ok: boolean; status: number }>(answer: Promise<R | null>, how?: { soft: true }): Promise<R | null> => {
    let got = await answer.catch(() => null);
    // The whole body first: on a slow signal the person can save something between an answer's first byte and its last.
    if (got instanceof Response) {
      const was: Response = got;
      const body = await was.arrayBuffer().catch(() => null);
      got = body && (new Response(was.ok && !NO_BODY.has(was.status) ? body : null, { status: was.status, headers: was.headers }) as unknown as R);
    }
    if (touched()) { onTouched(); throw new QuietMiss('touched'); }
    if (how?.soft) return got;
    if (got && (got.status === 401 || got.status === 403)) { onRefused(); throw new QuietMiss('refused'); }
    if (!got?.ok) throw new QuietMiss('failed');
    return got;
  }) as QuietRead;
}

/** How long after an answer was dropped for a touch the screen is asked again, and how many times. */
const ASK_AGAIN_MS = 5_000;
const ASK_AGAIN_TIMES = 3;
/** A press counts as soon as it starts: a drag (a roster's order, a game's time on the timeline) never becomes a click. */
const TOUCHES = ['pointerdown', 'click', 'keydown', 'input'] as const;

export function useFreshOnReturn(
  read: (quiet: QuietRead) => void,
  { enabled = true, paused = false, alone = false }: {
    /** False until there is something on screen to refresh: a first read still on its way lands by itself. */
    enabled?: boolean;
    paused?: boolean;
    /** The read touches nothing the person could be holding (a badge's count), so an open window does not stop it. */
    alone?: boolean;
  } = {},
): void {
  const latest = useRef({ read, paused, alone, enabled });
  useEffect(() => { latest.current = { read, paused, alone, enabled }; });
  // The ask on its way, so a screen that stops reading (`enabled` turned off) can drop its answer.
  const dropAsk = useRef(() => {});
  useEffect(() => { if (!enabled) dropAsk.current(); }, [enabled]);
  // ⚠ Always watching, whatever `enabled` says: the minute away is counted from when the screen was hidden, and a screen that
  // was between reads when the person left must not lose that return.
  useEffect(() => {
    if (typeof document === 'undefined') return; // a render outside a browser (a test) has no screen to come back to
    let hiddenAt: number | null = document.visibilityState === 'hidden' ? Date.now() : null;
    let timer: number | undefined;
    let stopWatching = () => {};
    const askAgain = (left: number, over: () => boolean) => {
      window.clearTimeout(timer);
      if (left <= 0 || over()) return;
      // Still busy at the time: wait again rather than give up, until the tries run out.
      timer = window.setTimeout(() => (free() ? ask(left - 1) : askAgain(left - 1, over)), ASK_AGAIN_MS);
    };
    const ask = (left: number) => {
      dropAsk.current();
      window.clearTimeout(timer);
      let touched = false;
      // Dropped (the screen went, stopped reading, or asked again): an answer still on its way counts as touched, so it never lands.
      let dropped = false;
      const over = () => dropped || !latest.current.enabled;
      const touch = () => { touched = true; stopWatching(); };
      TOUCHES.forEach(t => document.addEventListener(t, touch, true));
      stopWatching = () => TOUCHES.forEach(t => document.removeEventListener(t, touch, true));
      dropAsk.current = () => { dropped = true; stopWatching(); window.clearTimeout(timer); };
      latest.current.read(quietReader({
        touched: () => touched || over(),
        onTouched: () => askAgain(left, over),
        onRefused: () => { if (!over()) window.location.reload(); },
      }));
    };
    const free = () => latest.current.enabled && !latest.current.paused && (latest.current.alone || !handsFull());
    const onChange = () => {
      if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
      const was = hiddenAt;
      hiddenAt = null;
      if (readsAgain({ hiddenAt: was, now: Date.now(), paused: latest.current.paused, busy: !free() })) ask(ASK_AGAIN_TIMES);
    };
    document.addEventListener('visibilitychange', onChange);
    return () => {
      document.removeEventListener('visibilitychange', onChange);
      dropAsk.current();
      window.clearTimeout(timer);
    };
  }, []);
}
