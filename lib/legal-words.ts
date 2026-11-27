/**
 * The words the legal pages and the links to them show (GST/HST Stage 6 step 6.2). Every string here is `/legal`-owned:
 * they are copied from the Terms draft §20 "Page words" block (items 4a–4f, `docs/agents/legal/drafts/TERMS_OF_SERVICE.md`),
 * never invented by the build. Since 6.7 (2026-11-17) the draft is deleted and this file is the words' one home; a change of
 * wording is a `/legal` pass, then one edit here.
 *
 * One constant per title, so a spelling change is one edit (no spelling-gate rule: the owner has not ruled to widen the gate).
 * Dates are written with `formatStoredDate(..., { longMonth: true })` ("November 8, 2026") by the caller — a legal page is a
 * document people print and quote, and the full month cannot be misread.
 */

import type { LegalPageKey } from './legal-documents';

export const TERMS_TITLE = 'Terms of Service';
export const PRIVACY_TITLE = 'Privacy Policy';
/** Board Ready 0a-5 (2026-11-19): the Data Terms' own name, as Terms §4 (T1) writes it. */
export const DATA_TERMS_TITLE = 'Data Terms for organizations';
/** Board Ready 0a-5: the list's title line (`/marketing` 2026-11-19; the address keeps the board's word, "subprocessors"). */
export const SUBPROCESSORS_TITLE = 'The companies that handle your information';

/** The Payments Terms (2026-11-24): the name the Terms §1 and the document itself use. */
export const PAYMENTS_TERMS_TITLE = 'Payments Terms';

export const LEGAL_TITLES: Record<LegalPageKey, string> = {
  terms: TERMS_TITLE, privacy: PRIVACY_TITLE, 'data-terms': DATA_TERMS_TITLE, subprocessors: SUBPROCESSORS_TITLE,
  payments: PAYMENTS_TERMS_TITLE,
};

/**
 * Board Ready 0a-5: the marketing footer's two extra links (`/marketing` 2026-11-19). The sign-in doors never show them. Each is its
 * page's title, shortened, so the link and the page read as one thing; "information", never "data" — the list, its title and the
 * Terms all say "handle your information".
 */
export const DATA_TERMS_LINK = 'Data Terms';
export const SUBPROCESSORS_LINK = 'Companies that handle your information';

/** (4a) Under the page title on a current version. `dateText` is the long-month date. */
export const LEGAL_EFFECTIVE_PREFIX = 'Effective';
export const legalEffectiveLine = (dateText: string): string => `${LEGAL_EFFECTIVE_PREFIX} ${dateText}`;
/** Board Ready 0a-5: under the list's title in place of (4a) — a living page has no effective date, it has a last change. */
export const legalListChangedLine = (dateText: string): string => `Last changed ${dateText}`;

/** (4b) Under the page title on a version that is no longer current (replaces 4a). The last words are the link to the current page. */
export const legalEarlierVersionLine = (fromText: string, toText: string): string =>
  `This is an earlier version, in effect from ${fromText} to ${toText}.`;
export const LEGAL_READ_CURRENT = 'Read the current version.';

/**
 * An UPCOMING version (Club Website Stage 3 Session 3A2, owner 2026-11-27; `/legal` no objection 2026-11-27): under its title on
 * its own address in place of (4a), and one line on the page in force whose last words are the link to it.
 */
export const legalTakesEffectLine = (dateText: string): string => `Takes effect ${dateText}`;
export const legalUpcomingLine = (dateText: string): string => `A new version takes effect on ${dateText}.`;
export const LEGAL_READ_UPCOMING = 'Read it.';

/** (4c) The draft banner — the dev preview only, above the title, one line. */
export const LEGAL_DRAFT_BANNER_TITLE = 'Draft — not published.';
export const LEGAL_DRAFT_BANNER_BODY = 'The text can change before it goes live.';

/** The label over the contents list that sits beside the text on a wide screen (drawing tab 1). */
export const LEGAL_CONTENTS_LABEL = 'Contents';

/** (4d) A fact still blank in the preview, in place of `[phone]` and `[mailing address]`; the mark keeps the fact's name. */
export const legalToBeFilled = (fact: string): string => `[${fact} — to be filled]`;
/** With no effective date yet, (4a) reads `Effective [date — to be filled]`. */
export const LEGAL_EFFECTIVE_BLANK_FACT = 'date';

/**
 * (4e) Full forms wherever a link has room. The account menu carries NO legal link (owner 2026-11-09: the links go only where
 * they are needed; the account page has them) — so there are no short forms.
 * (4f) The account page's two rows use the full titles (`LEGAL_TITLES`): no chooser, no combined label.
 */
