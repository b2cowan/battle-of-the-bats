/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE ONE EMAIL "EMAIL ME WHEN IT OPENS" SENDS (Club Website Stage 9, Session 9B; the drawing's tab 4; /legal MUSTs 6, 7, 12).
 *
 * From the club, in the club's look (the warm envelope with its band), replies to the club's contact. Per kind: the subject,
 * the heading, one line of the page's own facts, ONE button to the season page or the team's tryout page, and a line saying
 * where the button goes. The foot (MUST 7): why they got it and that it won't come again, the club's name, mailing address
 * and contact, the unsubscribe, and — added by the envelope itself — "Sent through FieldLogicHQ, the software {club} uses."
 *
 * Never a photo, a player's name or a number (MUST 12): it reads the season's or team's name and the page's dates only.
 * The email names the same season or team the sign-up named (MUST 6): the sender resolves it from the row's own target.
 * Pure and framework-free: the sender builds it and the guard reads it.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { WARM_EMAIL_STYLE, escText, warmEmailButton } from './email-envelope-warm';
import { formatShortWeekdayDate } from './timezone';
import type { OpeningEmailKind } from './opening-email';

/** The words, in one place for /marketing and /legal. */
export const OPENING_EMAIL_MESSAGE = {
  subject: {
    season: (season: string) => `${season} registration is open`,
    tryout: (team: string) => `${team} tryout sign-ups are open`,
  },
  heading: {
    season: (season: string) => `${season} registration is open`,
    tryout: (team: string) => `Sign-ups for ${team} tryouts are open`,
  },
  button: { season: 'Sign up', tryout: 'Sign up for tryouts' },
  goes: {
    season: 'The button opens the season page on our website.',
    tryout: 'The button opens the team’s tryout page on our website.',
  },
  /** MUST 7, as the drawing reads. `day` is the sign-up's own day ("Sat, Dec 12, 2026"). */
  asked: (day: string) => `You asked for this one email on our website on ${day}. You won’t get it again, and your address is used for nothing else.`,
  unsubscribe: 'Unsubscribe',
} as const;

/** "Sat, Dec 12, 2026" — the club's day of the sign-up, with its year (the foot is read long after). */
export function askedOnDay(clubDayKey: string): string {
  return `${formatShortWeekdayDate(clubDayKey)}, ${clubDayKey.slice(0, 4)}`;
}

/** One tryout day as the page names it: its club day and its place. */
export type OpeningTryoutDay = { day: string; place: string | null };

/**
 * The tryout's facts line: "Tryouts are on Sat, Sep 11 at Lakeshore Dome." or "Tryouts are Sat, Sep 11 to Mon, Sep 13 at
 * Lakeshore Dome." The place only when every remaining day is there (naming one venue when the days are split sends someone
 * to the wrong park — the tryout door's own rule). Null when no day remains.
 */
export function tryoutFactsLine(days: readonly OpeningTryoutDay[]): string | null {
  if (days.length === 0) return null;
  const first = formatShortWeekdayDate(days[0].day);
  const last = formatShortWeekdayDate(days[days.length - 1].day);
  const places = new Set(days.map(d => d.place?.trim() ?? ''));
  const place = places.size === 1 ? [...places][0] : '';
  const when = first === last ? `on ${first}` : `${first} to ${last}`;
  return `Tryouts are ${when}${place ? ` at ${place}` : ''}.`;
}

export interface OpeningEmailContent {
  kind: OpeningEmailKind;
  /** The season's name, or the team's. */
  name: string;
  /** The page's own facts, one line (the close day and the early bird; the tryout days), or null. */
  facts: string | null;
  /** The season page or the team's tryout page, absolute. */
  url: string;
  club: string;
  mailingAddress: string;
  contact: string;
  /** The sign-up's day, as `askedOnDay` says it. */
  askedOn: string;
  unsubscribeUrl: string;
}

export function openingEmailSubject(kind: OpeningEmailKind, name: string): string {
  return OPENING_EMAIL_MESSAGE.subject[kind](name);
}

/** The email's content, inside the club's envelope (`warmEmailDocument(…, club)` adds the band and the platform line). */
export function openingEmailHtml(e: OpeningEmailContent): string {
  const M = OPENING_EMAIL_MESSAGE;
  const p = (text: string, style: string = WARM_EMAIL_STYLE.paragraph) => `<p style="${style}">${escText(text)}</p>`;
  const fine = (html: string, top = true) => `<p style="${WARM_EMAIL_STYLE.finePrint}${top ? 'margin-top:6px;' : ''}">${html}</p>`;
  return [
    `<h1 style="${WARM_EMAIL_STYLE.heading}">${escText(M.heading[e.kind](e.name))}</h1>`,
    e.facts ? p(e.facts) : '',
    warmEmailButton(escText(M.button[e.kind]), escText(e.url)),
    p(M.goes[e.kind], WARM_EMAIL_STYLE.small),
    `<div style="${WARM_EMAIL_STYLE.footRule}">`,
    fine(escText(M.asked(e.askedOn)), false),
    // dot-join-ok: the email foot's sender identity line as drawn (tab 4; /legal MUST 7), not a table cell or a list row
    fine(escText(`${e.club} · ${e.mailingAddress} · ${e.contact}`)),
    fine(`<a href="${escText(e.unsubscribeUrl)}" style="${WARM_EMAIL_STYLE.finePrintLink}">${escText(M.unsubscribe)}</a>`),
    '</div>',
  ].filter(Boolean).join('\n');
}
