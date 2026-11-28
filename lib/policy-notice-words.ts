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
 * WHICH NOTICE. The next upcoming version of the Terms, the Privacy Policy and the Data Terms (`lib/legal-documents.ts`): the
 * earliest date any of them takes effect, naming every document whose next version takes effect that day. Its key is that date
 * (`policies:YYYY-MM-DD`), so a version moved later (owner ruling 2026-11-27) is a new notice and everyone is told the new date.
 * What it says is NEW is keyed by the texts it announces (`NOTICE_NEW_USES`), never by the date.
 */

import { nextUpcomingVersion, publishedSha, type LegalPageKey } from './legal-documents.ts';
import { legalPagePath } from './legal-paths.ts';
import { DATA_TERMS_LINK, LEGAL_TITLES, PRIVACY_TITLE } from './legal-words.ts';
import { PRIVACY_EMAIL } from './org-deletion-words.ts';
import { addCalendarDays, daysBetweenDateStrings, formatStoredDate } from './timezone.ts';
import { joinWithAnd } from './utils.ts';
import { escText, warmEmailDocument, warmEmailFootnote, warmEmailParagraph } from './email-envelope-warm.ts';

/** Every document a notice can name, in the order the email lists them. */
export const NOTICE_DOCUMENTS = ['privacy', 'terms', 'data-terms'] as const satisfies readonly LegalPageKey[];
export type NoticeDocument = (typeof NOTICE_DOCUMENTS)[number];

/** The send refuses once fewer days than this remain before the date (Privacy §13, `/legal`: 30, as Terms §18 and Data Terms §6). */
export const POLICY_NOTICE_MIN_DAYS = 30;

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

/** The notice that is due on `today`, or null when no document has an upcoming version. */
export function policyNoticeFor(today: string): PolicyNotice | null {
  const next = NOTICE_DOCUMENTS.map(doc => ({ doc, v: nextUpcomingVersion(doc, today) }));
  const dates = next.map(n => n.v).filter((v): v is string => v !== null).sort();
  if (dates.length === 0) return null;
  const effectiveOn = dates[0];
  const documents = next.filter(n => n.v === effectiveOn).map(n => n.doc);
  return { key: noticeKeyFor(effectiveOn), effectiveOn, documents, texts: documents.map(d => publishedSha(d, effectiveOn) ?? '') };
}

/** The last day the notice may be sent: `POLICY_NOTICE_MIN_DAYS` days before the date. */
export const sendByDate = (effectiveOn: string): string => addCalendarDays(effectiveOn, -POLICY_NOTICE_MIN_DAYS);

/** May the notice still be sent on `today`? (On the send-by day itself, yes: exactly 30 days remain.) */
export const noticeStillSendable = (notice: PolicyNotice, today: string): boolean =>
  daysBetweenDateStrings(today, notice.effectiveOn) >= POLICY_NOTICE_MIN_DAYS;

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
    // Club Website Stage 3, club photos: Privacy PH1–PH7, Terms TH1, Data Terms DH1–DH4. Words /legal then /marketing,
    // owner-approved 2026-11-27. /legal: keep the switch-off promise; the photo switch waits for it.
    texts: [
      'b0e32aabffaa1398c45f637a59a9d5a66028731c44f2a21ecad5a089a078ff21', // privacy
      'b96354454dd9aba6e4121226a079aa472974af55077a4a57c2b591b4a60ef8c4', // terms
      '4d5edbffb75098fc5cebc7d15e974c6c7e348af9ad8b64751569dd1c0fdccc80', // data-terms
    ],
    newUse: dateText =>
      `There is one new use of information: clubs that choose to turn it on can show team photos on their website, only when a player’s parent has said yes, and never with a child’s name. The photo features stay off until after ${dateText}, and each club decides whether to turn them on.`,
  },
];

/** The notice's "what is new" sentence, or null when no approved words cover exactly the texts it announces. */
export function noticeNewUse(notice: Pick<PolicyNotice, 'texts'>): ((dateText: string) => string) | null {
  const want = [...notice.texts].sort().join();
  return NOTICE_NEW_USES.find(n => [...n.texts].sort().join() === want)?.newUse ?? null;
}

export const POLICY_NOTICE_WORDS = {
  /** `/marketing` 2026-11-27: "FieldLogicHQ: our Privacy Policy and Terms change on {date}". */
  subject: (docs: readonly NoticeDocument[], dateText: string) => `FieldLogicHQ: our ${subjectNames(docs)} change on ${dateText}`,
  greeting: 'Hello,',
  lead: (docs: readonly NoticeDocument[], dateText: string) =>
    `On ${dateText}, new versions of our ${joinWithAnd(docs.map(d => LEGAL_TITLES[d]))} take effect. You don’t need to do anything, and nobody has to agree again.`,
  readNow: 'You can read each new version now, before it takes effect:',
  questions: 'Questions about any of this? Write to',
  questionsEnd: 'and we will answer.',
  /** The identification line (`/legal` CASL verdict 2026-11-27): who sent it, why, why there is no unsubscribe, the contact. */
  footer: 'You are getting this notice because you have a FieldLogicHQ account. It is about our policies, so it has no unsubscribe link.',
  footerContact: 'Privacy Officer, FieldLogicHQ',
} as const;

/** The subject line alone (the platform-admin page shows it). */
export const policyNoticeSubject = (notice: PolicyNotice): string =>
  POLICY_NOTICE_WORDS.subject(notice.documents, longDate(notice.effectiveOn));

/**
 * The email for a notice, or null when no approved words cover it (`noticeNewUse`). `origin` is the site's address (no
 * trailing slash); each link opens that version's own page.
 */
export function policyNoticeEmail(notice: PolicyNotice, origin: string): { subject: string; html: string } | null {
  const newUse = noticeNewUse(notice);
  if (!newUse) return null;
  const W = POLICY_NOTICE_WORDS;
  const dateText = longDate(notice.effectiveOn);
  const mail = `<a href="mailto:${POLICY_NOTICE_REPLY_TO}">${POLICY_NOTICE_REPLY_TO}</a>`;
  const links = notice.documents
    .map(d => `<a href="${escText(`${origin}${legalPagePath(d, notice.effectiveOn)}`)}">${escText(LEGAL_TITLES[d])}</a>`)
    .join('<br>');
  return {
    subject: policyNoticeSubject(notice),
    html: warmEmailDocument([
      warmEmailParagraph(escText(W.greeting)),
      warmEmailParagraph(escText(W.lead(notice.documents, dateText))),
      warmEmailParagraph(escText(newUse(dateText))),
      warmEmailParagraph(`${escText(W.readNow)}<br>${links}`),
      warmEmailParagraph(`${escText(W.questions)} ${mail} ${escText(W.questionsEnd)}`),
      // dot-join-ok: the identification fine print, two items (who and the address), as /legal wrote it.
      warmEmailFootnote(`${escText(W.footer)}<br>${escText(W.footerContact)} · ${mail}`),
    ].join('\n')),
  };
}
