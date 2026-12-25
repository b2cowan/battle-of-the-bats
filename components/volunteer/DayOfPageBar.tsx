'use client';

/**
 * The staff tools' top bar at 900 and under — the one bar recipe (`components/shared/PageBar`) in the scorekeeper, gate and camp
 * instructor shells (One app C1-C, owner ruling A3, 2026-12-19: "same top bar recipe — the page name, the event under it — and the same
 * bar style. Score, Gate and Account stay.").
 *
 *   - The NAME is the screen's word (`SCOREKEEPER_WORDS.title` / `GATE_WORDS.title` / `INSTRUCTOR_WORDS.title`, passed by the
 *     layout — one spelling). It is the page's <h1> unless the page keeps its own (the instructor's: the camp's name).
 *   - The small LINE is the event's name when the day has exactly one event, otherwise the organization's name, so the line
 *     always says where you are. The event's name is known only inside each page, so the page publishes it through
 *     `usePublishDayOfEvent` and this bar reads it — the same page → header bridge as `ScorekeeperFlipProvider`, which carries the
 *     public-site tournaments for the flip pill and has no business on the gate (it mounts no flip), so the event name rides here.
 *   - THE ARROW BACK TO TODAY shows when the person came from Today, as in every workspace (owner 2026-12-22, a staff tool has the
 *     coach and admin navigation; 2026-12-24, Staff on a phone P1, all three tools; `lib/from-today.ts`). It replaced "no arrow, a
 *     gloved volunteer is never one mis-tap from the consumer app". No lead mark. Any other arrival: no arrow, and the Account
 *     sheet's Today row is the way.
 *   - The flip pill (scorekeeper) stays where it was, in the header's doors, which sit at this bar's right end at every width.
 *
 * Drawn at 900 and under, the one width where the phone's frame starts (owner 2026-12-24, Staff on a phone P3; it was 640). Above it
 * the header keeps its own face: the inert lockup over the organization's name, and the doors. CSS decides, never a width in script.
 */

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { usePublicPathname } from '@/lib/use-public-pathname';
import PageBar from '@/components/shared/PageBar';
import { TODAY_BACK, useArrowToToday } from '@/lib/from-today';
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
export default function DayOfPageBar({ name, orgName, nameAs }: { name: string; orgName: string; nameAs?: 'span' }) {
  const eventName = useContext(DayOfEventContext)?.eventName ?? null;
  // Score or Gate just tapped: the bar names it while its screen is on its way (One app C2-A).
  const tapped = useTap()?.title;
  const toToday = useArrowToToday(usePublicPathname());
  return <PageBar name={tapped ?? name} nameAs={nameAs} line={eventName ?? orgName} back={toToday ? TODAY_BACK : null} className={styles.phoneBar} marker="data-dayof-page-bar" />;
}
