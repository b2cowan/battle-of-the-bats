import { zonedWallClockToUtc } from './timezone';
import { clubDay, isRegistrationOpened, registrationState, type RegDated } from './league-registration-state';

/**
 * TELL FAMILIES IT'S OPEN (⚖ Club seats Stage 4, rulings 10 and 11, owner 2026-12-23; legal MUSTs 8, 11 to 14; words: the plan's §11).
 * Opening registration puts a house league season on the public site and emails only the families who asked. What is left is an
 * email to every family and the poster and picture. The season's Overview gathers them on one card while registration is open; the
 * website's volunteer, who can't open a season, gets a short card on their own Overview. No gate moves.
 *
 * The email row's tick is DERIVED (legal MUST 12): the latest every-family email since registration opened, its date and nothing
 * else. The product can't tell what an email was about, so the row says only that one went out. The poster has no record: it is a
 * door, never ticked. Pure and client-safe; the reads are lib/league-tell-families-server.ts. House league only (ruling 11).
 */

/** What the season's Overview needs to draw the card. Present only while registration is open (or opened ahead of its date). */
export interface TellFamilies {
  /** The club's public site is on: a season is on it by itself from the moment registration opens. */
  siteOn: boolean;
  /** Opened ahead of its date: the day the form opens (YYYY-MM-DD), from which the season is under Open now. */
  opensOn: string | null;
  /** The day the latest every-family email since registration opened went out (the club's day), or null. */
  emailedOn: string | null;
  /** This viewer may send the every-family email (the Communications switch, the plan and their role, decided on the server). */
  canEmail: boolean;
  /** The first owner by name: the one person a row may name (legal MUST 8). */
  ownerName: string | null;
}

/** A season the website's volunteer can still tell families about: its public name and its last day to sign up (legal MUST 13). */
export interface SeasonToTell { name: string; closesOn: string | null }
export interface TellFamiliesCardFacts { seasons: SeasonToTell[]; ownerName: string | null }

type OpenedSeason = RegDated & { registrationOpenedAt?: string | null };

/** The moment registration opened, or null when nothing says. A season opened before mig 682 has only its planned open date. */
export function registrationOpenedInstant(season: OpenedSeason, timeZone: string): string | null {
  if (season.registrationOpenedAt) return season.registrationOpenedAt;
  const planned = season.registrationOpenAt;
  return planned ? zonedWallClockToUtc(planned.slice(0, 10), planned.length >= 16 ? planned.slice(11, 16) : '00:00', timeZone) : null;
}

/** Did an every-family email go out since this season's registration opened? No known opening is never a tick. */
export function emailedSince(sentAt: string | null, openedAt: string | null): boolean {
  return !!sentAt && !!openedAt && Date.parse(sentAt) >= Date.parse(openedAt);
}

/** The card shows from the day registration opens until it closes: never on a draft, a closed, a running or a finished season. */
export const showsTellFamilies = (season: RegDated, nowWall: string): boolean => isRegistrationOpened(registrationState(season, nowWall));

const ownerFirst = (ownerName: string | null) => (ownerName ? `${ownerName} (owner)` : 'The club’s owner');
const posterWho = (ownerName: string | null) => `${ownerFirst(ownerName)}, the club’s admins and league admins`;

export const TELL_FAMILIES_WORDS = {
  title: 'Tell families it’s open',
  foot: 'Only families who asked are emailed when registration opens. These are the ways to tell the rest.',
  site: {
    title: 'On your public site',
    open: (season: string) => `${season} shows under Open now and on its own page.`,
    ahead: (season: string, day: string) => `${season} has its own page now, and shows under Open now from ${day}.`,
    off: (season: string) => `The club’s public site is off, so families can’t see ${season} or sign up. The owner can turn it on.`,
    door: 'View season page',
  },
  email: {
    title: 'Email the club’s families',
    /** Who "every family" is, said here because the families a new season most wants may be last season's. ⚠ States the limit and never
     *  points at a finished season (/legal 2026-12-30): some of those families left "may email me about future seasons" unticked. */
    can: 'You write one email, from Communications. It goes to families with a child on a team or in a season now. Families who unsubscribed aren’t sent it. Families from a finished season aren’t included.',
    cant: (ownerName: string | null) => `${ownerFirst(ownerName)}, the club’s admins and anyone with Website and announcements can send it.`,
    sent: (day: string) => `An email to families went out on ${day}.`,
    door: 'Write the email',
  },
  poster: {
    can: 'A letter poster to print and a picture for social media, each with a code to the sign-up page.',
    cant: (ownerName: string | null) => `${posterWho(ownerName)} can make them.`,
  },
  /** The website volunteer's Overview card. */
  card: {
    title: (seasons: readonly SeasonToTell[]) => (seasons.length === 1 ? `${seasons[0].name} registration is open` : 'House league registration is open'),
    /** Two are each named; from three it counts them, so the card stays one line or two. */
    until: (seasons: readonly SeasonToTell[], today: string) => (seasons.length > 2 ? `${seasons.length} seasons are taking sign-ups.` : seasons.length === 1
      ? (seasons[0].closesOn ? `Families can sign up until ${clubDay(seasons[0].closesOn, today)}.` : 'Families can sign up now.')
      : seasons.map(s => (s.closesOn ? `${s.name} takes sign-ups until ${clubDay(s.closesOn, today)}.` : `${s.name} takes sign-ups now.`)).join(' ')),
    email: 'You can tell the club’s families by email from Communications.',
    poster: (ownerName: string | null) => `${posterWho(ownerName)} can make the poster and picture.`,
  },
} as const;

/** Communications with the every-family window open (`?new=families`), for a door on another screen. It composes nothing (legal MUST 11). */
export const WRITE_TO_FAMILIES_PARAM = 'new';
export const WRITE_TO_FAMILIES_VALUE = 'families';
export const writeToFamiliesHref = (base: string) => `${base}/club-emails?${WRITE_TO_FAMILIES_PARAM}=${WRITE_TO_FAMILIES_VALUE}`;
