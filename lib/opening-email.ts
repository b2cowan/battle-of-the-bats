/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * "EMAIL ME WHEN IT OPENS" — ONE ANSWER FOR WHEN IT SHOWS AND WHAT IT SAYS (Club Website Stage 9, Session 9A; drawing tab 4,
 * https://claude.ai/artifact/4bdSc811LsNupvBT2rvZvm; rulings q4, q9, q10 and /legal's MUSTs 1–5 in
 * docs/projects/active/CLUB_WEBSITE_STAGE9_BUILD_PROMPT.md).
 *
 * A visitor on a club's public page leaves an email address to be told ONCE when sign-ups open:
 *   - a house league season whose Form opens is still ahead (`registrationState` = 'opensAhead'); or
 *   - a club team's tryout page with tryout days and sign-ups off (`TryoutState` = 'notOpenYet'). Never a standalone coach's
 *     team (q9 = A, not in this stage).
 * The button shows only when the club has BOTH a mailing address and a contact email on its site (MUST 1), and only while the
 * policy switch is on (MUST 13, `lib/opening-email-switch.ts`).
 *
 * The consent words are /legal's (MUST 2) and are STORED with every sign-up, with `OPENING_EMAIL_WORDS_VERSION` (MUST 4):
 * change a word and the version changes with it, in the same commit. Pure and client-safe: the public button, the sign-up
 * route and the guards all read this file, so the words a visitor saw are the words kept.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

import { clubDay } from './league-registration-state';
import { formatTime } from './utils';

/** The words' version, stored with each sign-up. A changed consent sentence needs a new date here. */
export const OPENING_EMAIL_WORDS_VERSION = '2026-12-17';

export type OpeningEmailKind = 'season' | 'tryout';

/** What the sign-up is for, as the consent words name it. */
export type OpeningEmailTarget =
  | { kind: 'season'; seasonName: string }
  | { kind: 'tryout'; teamName: string; seasonLabel: string };

/** The club's two identity facts the button needs (MUST 1); the words name the mailing address. Both come from the club's public-site row, never the org row. */
export type OpeningEmailClub = { name: string; mailingAddress: string | null; contact: string | null };

/** "2027 season" — a tryout's season as the words name it: its year, else its own name. */
export function tryoutSeasonLabel(season: { year: number | null; name: string }): string {
  return season.year != null ? `${season.year} season` : season.name;
}

/**
 * The consent sentence (MUST 2): who writes (the club and its mailing address), how often (once), and for what (this season's
 * registration / this team's tryout sign-ups). Null when the club lacks either identity fact, so no caller can show the
 * button without them.
 *
 * No "Nothing else", no unsubscribe mention, no how-to-withdraw (owner 2026-12-17: it is one email the visitor asked for).
 * The reading that allows it: docs/agents/legal/OPENING_EMAIL_CONSENT_WORDS.md.
 */
export function openingEmailConsent(club: OpeningEmailClub, target: OpeningEmailTarget): string | null {
  const address = club.mailingAddress?.trim();
  const contact = club.contact?.trim();
  if (!address || !contact) return null;
  const when = target.kind === 'season'
    ? `when ${target.seasonName} registration opens`
    : `when sign-ups open for ${target.teamName} tryouts (${target.seasonLabel})`;
  return `${club.name}, ${address}, will email this address once, ${when}.`;
}

/**
 * Does the page offer "Email me"? Every condition at once (MUST 1): the switch, both identity facts, and something known to
 * be coming. The page and the sign-up route both ask this, so the route never takes a sign-up the page wouldn't offer.
 */
export function openingEmailOffered(o: {
  switchOn: boolean;
  club: OpeningEmailClub;
  /** A season with its Form opens ahead, or a club team's tryout with days set and sign-ups off. */
  coming: boolean;
}): boolean {
  return o.switchOn && o.coming && !!o.club.mailingAddress?.trim() && !!o.club.contact?.trim();
}

/** The public words (drawing tab 4). The window's and the take-off's words were not drawn; /marketing may polish them. */
export const OPENING_EMAIL_WORDS = {
  button: { season: 'Email me when it opens', tryout: 'Email me when sign-ups open' },
  under: {
    season: 'One email from the club when it opens.',
    tryout: 'One email from the club when they open.',
  },
  label: 'Your email',
  cancel: 'Cancel',
  submit: 'Email me',
  sending: 'Sending…',
  done: {
    season: 'We’ll email you once, when registration opens.',
    tryout: 'We’ll email you once, when sign-ups open.',
  },
  doneToast: {
    season: 'Done. We’ll email you once, when registration opens.',
    tryout: 'Done. We’ll email you once, when sign-ups open.',
  },
  takeOff: 'Take my address off',
  /** /review 9A: on the done line, so a mistyped address has a way back. */
  differentAddress: 'Use a different address',
  // /legal 9A (d): true in every case (the stop is written whether or not the address was waiting) and says later ones too.
  takeOffLead: 'Type the address you gave. We’ll take it off this club’s list, and it won’t get this email or any later one from it.',
  takeOffSubmit: 'Take it off',
  takeOffDone: 'Done. That address won’t get any “Email me” email from this club.',
  close: 'Close',
  invalid: 'Enter an email address, like name@example.com.',
  failed: 'That didn’t go through. Try again in a minute.',
} as const;

/** The admin's words (drawing tab 4): a count, never a list (q4). */
export const OPENING_EMAIL_ADMIN_WORDS = {
  waiting: { season: (n: number) => `${n} waiting for the opening email`, tryout: (n: number) => `${n} waiting for an email` },
  /** The line under the count: when it goes. Null when the season has no Form opens (the count still shows). */
  goesSeason: (opensAt: string | null) => {
    const when = formOpensWords(opensAt);
    return when ? `It goes to them when the form opens, ${when}.` : null;
  },
  goesTryout: 'It goes to them the moment you open sign-ups. Opening again later sends nothing more.',
  sent: (n: number, when: string) => `Sent to ${n} on ${when}.`,
  /** Under the Sent line (walk §689 call 1 = A): a count of addresses the mail service didn’t take. Never who. */
  failed: (n: number) => `${n} couldn’t be sent.`,
  failedHint: 'They won’t be tried again.',
  remove: 'Remove an address',
  removeTitle: 'Remove an address',
  removeLabel: 'Email address',
  // /legal 9A SHOULD 2: the stop is club-wide (every season and every team), so the words say so.
  removeHint: 'For a parent who asked to be taken off. The address comes off every “Email me” list at the club, for this and later seasons and teams.',
  removeButton: 'Remove',
  removeDone: 'Done. That address won’t get any “Email me” email from the club.',
  invalid: 'Enter an email address, like name@example.com.',
} as const;

/**
 * "Mar 1 at 8:00 a.m." — a season's Form opens as the club reads it. The form stores the time as typed with a literal Z, so
 * the first sixteen characters ARE the club's wall clock (never re-zoned; `lib/league-registration-state.ts`).
 */
export function formOpensWords(opensAt: string | null | undefined): string | null {
  if (!opensAt || opensAt.length < 10) return null;
  const day = clubDay(opensAt);
  return opensAt.length >= 16 ? `${day} at ${formatTime(opensAt.slice(11, 16))}` : day;
}

/** The address as the record keeps it: trimmed and lower-case (MUST 4). */
export function openingEmailAddress(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}
