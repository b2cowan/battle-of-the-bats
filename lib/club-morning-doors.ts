/**
 * lib/club-morning-doors.ts — WHAT EACH "THIS MORNING" CARD IS CALLED AND WHERE IT OPENS, for the club's Overview and for
 * Today's "Needs you" (One app R1, Session 1, 2026-12-17). Lifted out of ClubHubKit's card list unchanged, so a row on
 * Today and a card on the club's Overview carry the same name and open the same page: both read this file.
 *
 * The counts themselves are lib/club-brief.ts and lib/attention-summary.ts; the line under each card (its facts) stays the
 * Overview's own. Pure and client-safe.
 */

import { pluralize } from './utils';

export type MorningBriefKey = 'tryoutApplications' | 'paymentRequests' | 'installmentsDue' | 'assistantCoaches';

/** The parts of the brief the doors read. */
export interface MorningBriefDetail {
  tryoutApplications?: { teams: number; oldest: { teamId: string; programYearId: string } | null };
}

/** What the person can open, as the Overview asks it: Rep Teams, and Accounting. */
export interface MorningCan {
  repTeams: boolean;
  accounting: boolean;
}

export interface MorningBriefDoor {
  label: string;
  /** Where the card opens, or null when this person cannot open that page. `base` is `/{org}/admin`. */
  href: (base: string, detail: MorningBriefDetail, can: MorningCan) => string | null;
}

/** Written in the order the Overview draws them; Today lists them in this order. */
export const MORNING_BRIEF_DOORS: Record<MorningBriefKey, MorningBriefDoor> = {
  tryoutApplications: {
    label: 'Tryout applications',
    // Opens the tryouts of the team with the OLDEST application (specimen 1's note).
    href: (base, d, can) => {
      if (!can.repTeams) return null;
      const oldest = d.tryoutApplications?.oldest;
      return oldest
        ? `${base}/rep-teams/teams/${oldest.teamId}/program-years/${oldest.programYearId}/tryouts`
        : `${base}/rep-teams`;
    },
  },
  paymentRequests: {
    label: 'Payment requests',
    // ⚖ A DOOR since Club Tier Stage 3a: the Payment requests tab.
    href: (base, _d, can) => (can.accounting ? `${base}/accounting/payment-requests` : null),
  },
  installmentsDue: {
    label: 'Installments due',
    // Allocations on Coming due: the same 14-day window with the overdue band, so the count and the bands agree (S3A-05).
    href: (base, _d, can) => (can.accounting ? `${base}/accounting/allocations?view=coming-due` : null),
  },
  assistantCoaches: {
    label: 'New team staff',
    // Teams, whose "Waiting on you" band is at the top (Club seats Stage 5B, ask 3).
    href: (base, _d, can) => (can.repTeams ? `${base}/rep-teams` : null),
  },
};

/** The registration cards the Overview adds from the attention summary, by the same names and doors. */
export const MORNING_REGISTRATION_DOORS = {
  league: {
    label: 'League registrations',
    sub: 'waiting for review',
    href: (base: string, openLeagueSeasonId: string | null) =>
      (openLeagueSeasonId ? `${base}/house-league/seasons/${openLeagueSeasonId}/registrations` : `${base}/house-league`),
  },
  tournament: {
    label: 'Tournament registrations',
    sub: 'waiting for review',
    href: (base: string) => `${base}/tournaments/registrations`,
  },
  // Board Ready Stage 7 Session 3 (C8): a child in a camp session waiting for the club, on Events › Sign-ups' To review.
  camps: {
    label: 'Camp sign-ups',
    sub: 'to review',
    href: (base: string) => `${base}/events/sign-ups?view=review`,
  },
  // Session 5 second half (C21): families still owing the rest of a camp fee, from 7 days before its rest-due day; the camp's
  // page holds Send a reminder.
  campRest: {
    label: 'Camp fees',
    sub: (n: number) => (n === 1 ? 'family still owes the rest' : 'families still owe the rest'),
    href: (base: string, eventId: string | null) => (eventId ? `${base}/events/${eventId}` : `${base}/events`),
  },
  // Session 6 (/legal O-1, owner 2026-12-23): camps that are over with a refund the club still has to send, or a request to
  // withdraw nobody answered. Opens Sign-ups, on the camp when it is one: its callouts lead to each.
  finishedCamps: {
    label: 'Finished camps',
    sub: ({ refunds, asks, giveBacks }: { refunds: number; asks: number; giveBacks: number }) => [
      refunds > 0 && pluralize(refunds, 'refund to send', 'refunds to send'),
      giveBacks > 0 && pluralize(giveBacks, 'sign-up with money to give back', 'sign-ups with money to give back'),
      asks > 0 && pluralize(asks, 'request to withdraw to answer', 'requests to withdraw to answer'),
    ].filter(Boolean).join(', '),
    href: (base: string, eventId: string | null) => `${base}/events/sign-ups${eventId ? `?camp=${eventId}` : ''}`,
  },
} as const;
