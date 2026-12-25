'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClashFinding } from '@/lib/venue-clash';
import { refusesSave, type ClubTime } from '@/lib/club-time';
import type { MyTeamAsk } from '@/lib/team-time-asks';

/**
 * The Venue field's live check (Club Tier Stage 6a, Ask 5): re-asked on any change of date, times, venue or facility,
 * debounced, one small read through the shared lookup. `request` is null while the form can't be checked (no club
 * venue, no date); a result is shown only for the exact request it answered, so the line never describes a diamond
 * the person has already moved off.
 *
 * `lineIsCurrent` is Save's own check — ONE rule for every form that wears the field: it asks again at once, and if
 * the fresh answer holds more than the line on screen (a booking made while the form sat open), the line updates
 * and the form does NOT save yet; pressing Save again saves anyway. It never refuses, and a failed read never
 * holds a save back.
 *
 * `checking` is true while Save's own check is out. A form disables its Save on it: the save now starts after an
 * awaited read rather than inside the press, so without it a double press would create the booking twice. A press
 * that lands while a check is out answers false (the same press, never a second save).
 *
 * `pending` is true while the line for what is now on the form hasn't answered yet. Only a form whose line can REFUSE
 * holds its Save on it (house league, `useLeagueLine`), so the button never reads as ready in the gap before the red
 * line. It ends on the answer, on a failed read, or after `GIVE_UP_MS`: the hold never outlasts a check that can't
 * answer. (A press still waits for its own read, `checking`.)
 */
const GIVE_UP_MS = 6000;

export function useClashCheck<T>(
  request: { path: string; body: unknown } | null,
  read: (json: unknown) => T,
  count: (result: T) => number,
  delayMs = 350,
): { result: T | null; pending: boolean; checking: boolean; lineIsCurrent: () => Promise<boolean> } {
  const [state, setState] = useState<{ key: string; result: T } | null>(null);
  /** The question that got no answer (failed, or too slow). An answer that arrives late still shows. */
  const [unanswered, setUnanswered] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const inFlight = useRef(false);
  const key = request ? JSON.stringify([request.path, request.body]) : null;
  // A new question starts unheard: one that went unanswered before is held again when the form comes back to it.
  const [asked, setAsked] = useState(key);
  if (asked !== key) { setAsked(key); setUnanswered(null); }
  const latest = useRef({ request, read, count, key });
  // Kept current after every render; declared before the debounce, so it runs first.
  useEffect(() => { latest.current = { request, read, count, key }; });

  const run = useCallback(async (): Promise<T> => {
    const { request: r, read: parse } = latest.current;
    if (!r) throw new Error('nothing to check');
    const res = await fetch(r.path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r.body) });
    if (!res.ok) throw new Error('check failed');
    return parse(await res.json());
  }, []);

  useEffect(() => {
    if (key === null) return;
    let live = true;
    const giveUp = setTimeout(() => setUnanswered(key), GIVE_UP_MS);
    const t = setTimeout(() => {
      run().then(result => {
        if (!live) return;
        clearTimeout(giveUp);
        setState({ key, result });
      })
        // Offline or refused — no line, never an error on the form.
        .catch(() => { if (live) setUnanswered(key); });
    }, delayMs);
    return () => { live = false; clearTimeout(t); clearTimeout(giveUp); };
  }, [key, delayMs, run]);

  const result = key !== null && state?.key === key ? state.result : null;
  const pending = key !== null && state?.key !== key && unanswered !== key;

  const lineIsCurrent = useCallback(async (): Promise<boolean> => {
    if (key === null) return true;
    if (inFlight.current) return false;
    inFlight.current = true;
    setChecking(true);
    const shown = result === null ? 0 : latest.current.count(result);
    try {
      const fresh = await run();
      // Only while the form still asks the same question — an answer for a diamond already left never replaces
      // the line for the one now picked.
      if (latest.current.key === key) setState({ key, result: fresh });
      return latest.current.count(fresh) <= shown;
    } catch {
      return true;
    } finally {
      inFlight.current = false;
      setChecking(false);
    }
  }, [key, result, run]);

  return { result, pending, checking, lineIsCurrent };
}

/** The coach's check answers one list of findings per date it was asked about (`…/venue-clashes`). */
export function readFindingsPerDate(json: unknown): ClashFinding[][] {
  const results = (json as { results?: unknown } | null)?.results;
  return Array.isArray(results) ? results as ClashFinding[][] : [];
}

/** How many findings a per-date answer holds — what Save compares with the line on screen. */
export function countFindings(perDate: readonly (readonly ClashFinding[])[]): number {
  return perDate.reduce((n, f) => n + f.length, 0);
}

/**
 * The coach's check, whole: the findings per date AND, beside them, each date's answer to whose time it is (Scheduling
 * simplicity pass, Session A — `lib/club-time.ts`; null when there is nothing to say), and whether this reader may open
 * Permits (the door after the line). A told line never holds Save; a refusal does, and `countCoachCheck` counts it with the
 * findings, so a refusal that appears between the last look and Save is shown before the save is sent.
 */
/** `ownTimeEventId` (Session B, ruling 14): one game added inside the team's own club time — the practice it becomes, and the
 *  other teams given the same time (`ownTimeSharedWith`). `ownTimeDates`: for a series of games, which dates fall on it. */
export interface CoachCheck { findings: ClashFinding[][]; clubTime: (ClubTime | null)[]; readsPermits: boolean; booker: string; ownTimeEventId: string | null; ownTimeSharedWith: string[]; ownTimeDates: boolean[];
  /** "Ask for this time" (Club seats Stage 4, ruling 14): the team's last ask, only for someone who may ask; null draws no button. */
  ask: MyTeamAsk | null }
export function readCoachCheck(json: unknown): CoachCheck {
  const j = json as { clubTime?: unknown; readsPermits?: unknown; booker?: unknown; ownTimeEventId?: unknown; ownTimeSharedWith?: unknown; ownTimeDates?: unknown; ask?: MyTeamAsk } | null;
  return {
    findings: readFindingsPerDate(json),
    clubTime: Array.isArray(j?.clubTime) ? j!.clubTime as (ClubTime | null)[] : [],
    readsPermits: j?.readsPermits === true,
    booker: typeof j?.booker === 'string' ? j.booker : '',
    ownTimeEventId: typeof j?.ownTimeEventId === 'string' ? j.ownTimeEventId : null,
    ownTimeSharedWith: Array.isArray(j?.ownTimeSharedWith) ? (j!.ownTimeSharedWith as unknown[]).filter((x): x is string => typeof x === 'string') : [],
    ownTimeDates: Array.isArray(j?.ownTimeDates) ? (j!.ownTimeDates as unknown[]).map(x => x === true) : [],
    ask: j?.ask ?? null,
  };
}
export const countCoachCheck = (c: CoachCheck) => countFindings(c.findings) + c.clubTime.filter(refusesSave).length;
