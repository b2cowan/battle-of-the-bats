'use client';

/**
 * The day-of volunteer shells' top bar at PHONE width — the one bar recipe (`components/shared/PageBar`) in the scorekeeper and
 * gate shells (One app C1-C, owner ruling A3, 2026-12-19: "same top bar recipe — the page name, the event under it — and the same
 * bar style. Score, Gate and Account stay.").
 *
 *   - The NAME is the screen's word (`SCOREKEEPER_WORDS.title` / `GATE_WORDS.title`, passed by the layout — one spelling).
 *   - The small LINE is the event's name when the day has exactly one event, otherwise the organization's name, so the line
 *     always says where you are. The event's name is known only inside each page, so the page publishes it through
 *     `usePublishDayOfEvent` and this bar reads it — the same page → header bridge as `ScorekeeperFlipProvider`, which carries the
 *     public-site tournaments for the flip pill and has no business on the gate (it mounts no flip), so the event name rides here.
 *   - NO back arrow, NO lead mark, NO door to Today (owner call: the volunteer's screen is one screen; an arrow would sit under the
 *     thumb all shift, and "a gloved volunteer is never one mis-tap from the consumer app" still binds — see DayOfShell.module.css).
 *   - The flip pill (scorekeeper) stays where it was, in the header's doors, which sit at this bar's right end at every width.
 *
 * Above 640px the bar is not drawn and the header keeps today's face (the inert lockup over the organization's name, the doors) —
 * a computer, or a tablet at the scoring table, is unchanged (CSS decides, never a width read in script).
 */

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import PageBar from '@/components/shared/PageBar';
import { useTap } from '@/lib/tap-answer';
import styles from './DayOfShell.module.css';

interface DayOfEventState {
  eventName: string | null;
  setEventName: (name: string | null) => void;
}

const DayOfEventContext = createContext<DayOfEventState | null>(null);

export function DayOfEventProvider({ children }: { children: ReactNode }) {
  const [eventName, setEventName] = useState<string | null>(null);
  const value = useMemo(() => ({ eventName, setEventName }), [eventName]);
  return <DayOfEventContext.Provider value={value}>{children}</DayOfEventContext.Provider>;
}

/** Page side: publish the event's name when the day has exactly one (null otherwise — the bar then names the organization). */
export function usePublishDayOfEvent(name: string | null): void {
  const setEventName = useContext(DayOfEventContext)?.setEventName;
  useEffect(() => {
    setEventName?.(name);
    return () => setEventName?.(null);
  }, [setEventName, name]);
}

/** Header side: the bar. `name` is the page's own word; `orgName` is the fallback line. */
export default function DayOfPageBar({ name, orgName }: { name: string; orgName: string }) {
  const eventName = useContext(DayOfEventContext)?.eventName ?? null;
  // Score or Gate just tapped: the bar names it while its screen is on its way (One app C2-A).
  const tapped = useTap()?.title;
  return <PageBar name={tapped ?? name} line={eventName ?? orgName} className={styles.phoneBar} marker="data-dayof-page-bar" />;
}
