/**
 * THE POLICY NOTICE — which notice is due, and its email (Club Website Stage 3, Session 3A2; Privacy §13: "we will tell
 * account holders by email before it takes effect"). Pure, no server import, so the unit tests read the same rules.
 *
 * ⚖ The words are `/legal`'s then `/marketing`'s, in one pass (2026-11-27), from the Privacy draft's "Before this can be
 *   published" item 2 (now in `docs/agents/legal/PUBLISHED_CLUB_RELEASE_DOCUMENTS_NOTES.md`); owner-approved 2026-11-27
 *   ("words approved"). A change of wording is a `/legal` pass, then one edit here. CASL (`/legal`): a notice about our
 *   policies, not a commercial message — so NO offer, plan, price or "turn it on" line may ever be added, and it carries the
 *   identification line and no unsubscribe.
 *
 * WHICH NOTICE (`policyNoticeFor`). A version of the Terms, the Privacy Policy or the Data Terms (`lib/legal-documents.ts`),
 * by its date, naming every document with a version that day. Dates from `POLICY_NOTICE_LATE_DAYS` back are looked at: first a
 * date today or past that has approved words (the newest), then the next date ahead. Its key is that date
 * (`policies:YYYY-MM-DD`), so a version moved later (owner ruling 2026-11-27) is a new notice and everyone is told the new date.
 * What it says is NEW is keyed by the texts it announces (`NOTICE_NEW_USES`), never by the date.
 */

import { publishedSha, publishedVersions, type LegalPageKey } from './legal-documents.ts';
import { legalPagePath } from './legal-paths.ts';
import { DATA_TERMS_LINK, LEGAL_TITLES, PRIVACY_TITLE } from './legal-words.ts';
import { PRIVACY_EMAIL } from './org-deletion-words.ts';
import { addCalendarDays, formatStoredDate } from './timezone.ts';
import { joinWithAnd } from './utils.ts';
import { escText, warmEmailDocument, warmEmailFootnote, warmEmailParagraph } from './email-envelope-warm.ts';

/** Every document a notice can name, in the order the email lists them. */
export const NOTICE_DOCUMENTS = ['privacy', 'terms', 'data-terms'] as const satisfies readonly LegalPageKey[];
export type NoticeDocument = (typeof NOTICE_DOCUMENTS)[number];

/**
 * How many days AFTER the versions' date the notice can still go to whoever hasn't had it (owner 2026-11-30, "Yes, 7 days": a
 * release that lands after midnight, or a send that doesn't finish that day, must not leave anyone untold — Privacy §13).
 *
 * ⚖ There is NO minimum lead (owner 2026-11-30, "I want zero days": a new version is published with the release it describes,
 * and Privacy §13 in that version promises the email "when we post the new version"). It was 30, then 7 the same day. No law
 * sets a period for a privacy policy (PIPEDA 4.2.4: a new purpose identified before use, with consent). ⚠ Nothing here
 * enforces a period: a change that carries its own still owes it, and its sender registers and sends it that far ahead —
 * Terms §18 (fewer rights or a higher price, 30 days; for an individual paying in Ontario, O. Reg. 17/05's 30–90 days) and
 * Data Terms §6 (a new company, 30 days). docs/agents/legal/BOARD_READY_STAGE5_P3_S4_POLICY_REVIEW.md.
 */
export const POLICY_NOTICE_LATE_DAYS = 7;

/** Where replies go: the Privacy Officer's address (the published Privacy Policy §2 and §15), the one constant. */
export const POLICY_NOTICE_REPLY_TO = PRIVACY_EMAIL;

/**
 * A claim with no `sent_at` older than this was left by a request that was cut off: it is taken again (the mail service's
 * once-only key, 24 hours, keeps a send that did go from going twice).
 */
export const STALE_CLAIM_MS = 10 * 60_000;

export interface PolicyNotice {
  key: string;
  /** The date the new versions take effect, `YYYY-MM-DD`. */
  effectiveOn: string;
  /** The documents whose next version takes effect that day, in email order. */
  documents: NoticeDocument[];
  /** The sha256 of each of those versions, in the same order: what the notice announces, whatever its date. */
  texts: string[];
}

export const noticeKeyFor = (effectiveOn: string): string => `policies:${effectiveOn}`;

/** The notice for the versions dated exactly `effectiveOn`. */
function noticeOn(effectiveOn: string): PolicyNotice {
  const documents = NOTICE_DOCUMENTS.filter(doc => publishedSha(doc, effectiveOn) !== null);
  return { key: noticeKeyFor(effectiveOn), effectiveOn, documents, texts: documents.map(d => publishedSha(d, effectiveOn) ?? '') };
}

/**
 * The notice that is due on `today`, or null. In order: the newest date from `POLICY_NOTICE_LATE_DAYS` back to today that has
 * approved words (the release day's notice, still owed to anyone it hasn't reached); the next date ahead that has them; then
 * the next date ahead with none, so the page can say no words cover it. A past date with no approved words is never offered,
 * and a version dated today with none never hides a worded one.
 */
export function policyNoticeFor(today: string): PolicyNotice | null {
  const from = addCalendarDays(today, -POLICY_NOTICE_LATE_DAYS);
  const notices = [...new Set(NOTICE_DOCUMENTS.flatMap(doc => publishedVersions(doc)))]
    .filter(d => d >= from).sort().map(noticeOn);
  const worded = notices.filter(n => noticeNewUse(n) !== null);
  return worded.filter(n => n.effectiveOn <= today).at(-1)
    ?? worded.find(n => n.effectiveOn > today)
    ?? notices.find(n => n.effectiveOn >= today)
    ?? null;
}

/** The last day the notice may be sent. */
export const sendByDate = (effectiveOn: string): string => addCalendarDays(effectiveOn, POLICY_NOTICE_LATE_DAYS);

/** Has the versions' own day passed? The email and the page then speak in the past. */
export const noticeIsLate = (notice: PolicyNotice, today: string): boolean => today > notice.effectiveOn;

/** Is this account still owed the email: no row, or a claim that a cut-off request left behind? */
export function stillOwed(row: { claimed_at: string | null; sent_at: string | null }, now: number): boolean {
  if (row.sent_at) return false;
  return row.claimed_at === null || now - Date.parse(row.claimed_at) > STALE_CLAIM_MS;
}

const longDate = (ymd: string) => formatStoredDate(ymd, { longMonth: true });

/** The subject's short names (`/marketing`: "Privacy Policy and Terms"); the Data Terms are part of the Terms, so named only alone. */
const SUBJECT_NAMES: Record<NoticeDocument, string> = { privacy: PRIVACY_TITLE, terms: 'Terms', 'data-terms': DATA_TERMS_LINK };
const subjectNames = (docs: readonly NoticeDocument[]) =>
  joinWithAnd(docs.filter(d => d !== 'data-terms' || !docs.includes('terms')).map(d => SUBJECT_NAMES[d]));

/**
 * WHAT EACH NOTICE SAYS IS NEW, keyed by the texts it announces (their sha256: a version moved to a later date keeps its
 * words, and the NEXT policy change finds none here, so it cannot go out carrying this one's sentence). A notice with no
 * entry is refused by the send until `/legal` writes its sentence and the owner approves it.
 */
const NOTICE_NEW_USES: readonly { texts: readonly string[]; newUse: (dateText: string) => string }[] = [
  {
    // Club Website Stage 3, club photos (Privacy PH1–PH7, Terms TH1, Data Terms DH1–DH4; words /legal then /marketing,
    // owner-approved 2026-11-27), JOINED 2026-11-30 by Board Ready Stage 5 Part 3, club events and free sign-ups (Privacy
    // P-E1–P-E6, Data Terms D-E1–D-E3; owner: "one release, one version"; docs/agents/legal/BOARD_READY_STAGE5_P3_S4_POLICY_REVIEW.md).
    // Events is not a new use (/legal), so the photo sentence stands and one sentence names events. Zero days (owner
    // 2026-11-30): sent the day the versions take effect, the day both switches open (lib/club-photos-switch.ts, lib/events-open.ts).
    // ⚠ Photos open that day only if the release also turns the photo switch on (CLUB_PHOTOS_ENABLED).
    texts: [
      '2d58a52f6391026565ab49b0eb9a7a9656e72b4baf6d580ddf54c8c1fa48af6b', // privacy
      '9d447e9ef5cef8e1df3b50f92de7b777dedca851195f499a0641ccb0127592e3', // terms
      'b51e8503f3cc46635dc2adc754a168c8777c4679595d5fcc30a324507bac09c8', // data-terms
    ],
    newUse: dateText =>
      `There is one new use of information: clubs that choose to turn it on can show team photos on their website, only when a player’s parent has said yes, and never with a child’s name. The new versions also describe club events: an event can have its own public page and take sign-ups from people who have no account. Clubs can use team photos and club events from ${dateText}, and each club decides whether to use them.`,
  },
];

/** The notice's "what is new" sentence, or null when no approved words cover exactly the texts it announces. */
export function noticeNewUse(notice: Pick<PolicyNotice, 'texts'>): ((dateText: string) => string) | null {
  const want = [...notice.texts].sort().join();
  return NOTICE_NEW_USES.find(n => [...n.texts].sort().join() === want)?.newUse ?? null;
}

export const POLICY_NOTICE_WORDS = {
  /** `/marketing` 2026-11-27: "FieldLogicHQ: our Privacy Policy and Terms change on {date}". */
  subject: (docs: readonly NoticeDocument[], dateText: string, late: boolean) =>
    `FieldLogicHQ: our ${subjectNames(docs)} ${late ? 'changed' : 'change'} on ${dateText}`,
  greeting: 'Hello,',
  lead: (docs: readonly NoticeDocument[], dateText: string, late: boolean) =>
    `On ${dateText}, new versions of our ${joinWithAnd(docs.map(d => LEGAL_TITLES[d]))} ${late ? 'took' : 'take'} effect. You don’t need to do anything, and nobody has to agree again.`,
  /** True before the date, on it and after it (the notice can go up to 7 days late). */
  readNow: 'You can read each new version here:',
  questions: 'Questions about any of this? Write to',
  questionsEnd: 'and we will answer.',
  /** The identification line (`/legal` CASL verdict 2026-11-27): who sent it, why, why there is no unsubscribe, the contact. */
  footer: 'You are getting this notice because you have a FieldLogicHQ account. It is about our policies, so it has no unsubscribe link.',
  footerContact: 'Privacy Officer, FieldLogicHQ',
} as const;

/** The subject line alone (the platform-admin page shows it). */
export const policyNoticeSubject = (notice: PolicyNotice, today: string): string =>
  POLICY_NOTICE_WORDS.subject(notice.documents, longDate(notice.effectiveOn), noticeIsLate(notice, today));

/**
 * The email for a notice, or null when no approved words cover it (`noticeNewUse`). `origin` is the site's address (no
 * trailing slash); each link opens that version's own page.
 */
export function policyNoticeEmail(notice: PolicyNotice, origin: string, today: string): { subject: string; html: string } | null {
  const newUse = noticeNewUse(notice);
  if (!newUse) return null;
  const W = POLICY_NOTICE_WORDS;
  const dateText = longDate(notice.effectiveOn);
  const mail = `<a href="mailto:${POLICY_NOTICE_REPLY_TO}">${POLICY_NOTICE_REPLY_TO}</a>`;
  const links = notice.documents
    .map(d => `<a href="${escText(`${origin}${legalPagePath(d, notice.effectiveOn)}`)}">${escText(LEGAL_TITLES[d])}</a>`)
    .join('<br>');
  return {
    subject: policyNoticeSubject(notice, today),
    html: warmEmailDocument([
      warmEmailParagraph(escText(W.greeting)),
      warmEmailParagraph(escText(W.lead(notice.documents, dateText, noticeIsLate(notice, today)))),
      warmEmailParagraph(escText(newUse(dateText))),
      warmEmailParagraph(`${escText(W.readNow)}<br>${links}`),
      warmEmailParagraph(`${escText(W.questions)} ${mail} ${escText(W.questionsEnd)}`),
      // dot-join-ok: the identification fine print, two items (who and the address), as /legal wrote it.
      warmEmailFootnote(`${escText(W.footer)}<br>${escText(W.footerContact)} · ${mail}`),
    ].join('\n')),
  };
}
