/**
 * The registry of FieldLogicHQ's own legal documents (GST/HST Stage 6 step 6.2, rulings Q1 and Q2).
 *
 * HOW A VERSION IS MADE. A change starts as a draft in `docs/agents/legal/drafts/` (begun from the published file); a Terms or
 * Privacy draft sets `draftPath` so the dev preview reads it (`lib/legal-draft-preview.ts`). Once the owner approves it, the
 * customer text (the draft filter's output: no owner note, no title heading) is written ONCE as that date's frozen file
 * `lib/legal-documents/<doc>/<YYYY-MM-DD>.md`, registered below with its sha256, and the draft is deleted. A published version
 * is FROZEN by the build: its sha256 is the hash of the file's text with line endings normalized to LF, and an edit fails
 * `tests/unit/legal-documents.test.ts`.
 *
 * ⚠ A version is named for the day it takes effect (the promote day, owner 2026-11-17). A file frozen only in the working tree may
 *   still be renamed to the real promote day (same text, same sha256); after production serves a version, never rename it again,
 *   and never reuse a date production already served.
 *
 * Versions so far: 2026-11-22 (the first published Terms and Privacy Policy), 2026-11-23 (the Club release: the Data Terms and the
 * list of companies join, Terms and Privacy follow), 2026-11-24 (the Payments Terms publish; the Terms, Privacy Policy and Data
 * Terms carry the sentences that name them — `docs/agents/legal/PUBLISHED_CLUB_RELEASE_DOCUMENTS_NOTES.md`), 2026-11-28 (the
 * sponsorship version: a business paying a sponsorship by card, in the Payments Terms, the Privacy Policy, the Terms and the Data
 * Terms; same notes file), 2026-12-01 (the club photos and club events version of the Terms, the Privacy Policy and the Data
 * Terms, frozen 2026-11-27 in Club Website Stage 3 Session 3A2 as 2027-01-11 and renamed to its promote day, 2026-12-01: zero
 * days, owner 2026-11-30; once production serves it, never rename it again), 2026-12-02 (a club's own words: a post that
 * names a player is warned, never refused, and our promises cover only what our own logic writes; joined by the event page's
 * taken-off sentences, migration 586; owner-approved 2026-12-02, no notice email; its Privacy Policy re-frozen 2026-12-03 with
 * the sponsor counts sentence, Club Website Stage 5 — owner: one release, one version). Each later version
 * was a minor change: the version in force moved, `oldestAccepted` stayed 2026-11-22, nobody
 * accepts the Terms or the Privacy Policy again (a connected club is asked to agree to a new Payments Terms version).
 *
 * ── How 6.3 (acceptance at every door) uses the two values — build it there, NOT here ──────────────────────────────────────
 *   · `currentVersion(doc)` is what a door records when someone accepts: the dated version in force on the day (`inForceAt`)
 *     when published, `'draft'` in the preview, `null` when the pages are off (record nothing, show no tick box line).
 *   · A recorded version counts as accepted when it is a date `>= oldestAcceptedVersion(doc)`. The string `'draft'` NEVER
 *     satisfies a dated `oldestAccepted`, so nothing accepted on a dev preview ever counts as accepted on production.
 *   · the version in force moves on every change; `oldestAccepted` moves only for a significant one (Terms §18), which brings the
 *     accept-again screen back.
 *
 * ── A version with a later date: UPCOMING (Club Website Stage 3 Session 3A2, owner ruling "3A2 is A", 2026-11-27) ──────────
 *   · The version in force is COMPUTED, never stored: the newest registered version whose date is today or earlier on the Toronto
 *     day (`inForceAt`). A version registered with a later date is UPCOMING: served at its own address with "Takes effect {date}",
 *     named by one line on the page in force, and it takes over BY ITSELF on its date — no release has to land that day, so the
 *     date the policy notice email names (`lib/policy-notice.ts`) is the date it really takes effect.
 *   · ⚠ An upcoming version takes effect whether or not the notice was sent. There is no minimum lead (owner 2026-11-30,
 *     "zero days"): a release usually dates its version its own promote day, and the notice can still be sent for
 *     `POLICY_NOTICE_LATE_DAYS` after that day. A change that carries its own period (Terms §18, Data Terms §6) is registered
 *     that far ahead.
 *   · `oldestAccepted` is untouched by this: it moves only for a significant change.
 *   · The Data Terms, the list of companies and the Payments Terms are NOT keys here — see `LegalPageKey` below.
 *
 * ⚠ RENAMING an UPCOMING version (owner rulings 2026-11-27, Session 3A2, and 2026-11-30): until production has served it, a
 *   version may be moved to another date (same text, same sha256; the release moves it to its promote day, which may be
 *   earlier than the provisional date; never onto a date production already served). Moving it makes it a new notice (the
 *   notice is keyed by the date), so every account holder is emailed that date. Once production has served it, never rename
 *   it again.
 * ⚠ Never register a version on a date whose notice was already sent: that notice named only the documents it named, so the
 *   added one would take effect untold. Give it a later date (its own notice).
 *
 * No `server-only` import so the unit tests can load it; it reads no file itself.
 */

import { legalPagesMode } from './legal-pages-switch.ts'; // .ts: scripts import this module under plain Node
import { tournamentToday } from './timezone.ts';

export type LegalDocKey = 'terms' | 'privacy';
export const LEGAL_DOC_KEYS: readonly LegalDocKey[] = ['terms', 'privacy'];

/** What `currentVersion` returns in the dev preview. */
export const DRAFT_VERSION = 'draft';

export interface PublishedVersion {
  /** The effective date, `YYYY-MM-DD`. */
  version: string;
  /** sha256 (hex) of the version file's text with CRLF normalized to LF. */
  sha256: string;
}

export interface LegalDocument {
  /** The draft file, repo-relative, while a version is being written — the dev preview reads it. null when there is no draft
   *  (since 6.7, 2026-11-17: the approved text is the frozen version file and the draft was deleted). A later change writes a new
   *  draft in `docs/agents/legal/drafts/` and sets this again. */
  draftPath: string | null;
  /** Every published version, including any upcoming one (a date after today). The version in force is computed from these
   *  (`inForceAt`), never stored. */
  published: PublishedVersion[];
  /** The oldest version still treated as accepted. */
  oldestAccepted: string | null;
}

export const LEGAL_DOCUMENTS: Record<LegalDocKey, LegalDocument> = {
  terms: {
    draftPath: null,
    published: [
      { version: '2026-11-22', sha256: 'b5f8e3d6428cc4709908b4bb199c95ea4ee47df993300589dfc29a5cca877eba' },
      { version: '2026-11-23', sha256: 'e322a101cf5b1b33618858dc68a25e556c8c268e3a3bcd29159a447a4bf46cfe' },
      { version: '2026-11-24', sha256: '179758c92fd25cb48c98fda35b42d4ba029b25f283294bb5d4f7899a58fcb8a6' },
      { version: '2026-11-28', sha256: '05f4bc5c30f310d96a36c428be4fc287c139defcf3a148aadf005b14cf709843' },
      // UPCOMING — the club photos and club events version (Session 3A2; Board Ready Stage 5 Part 3 joined it 2026-11-30, owner: one release,
      // one version). PROVISIONAL date: the release that first takes it to production sets the
      // real one (its own promote day: zero days, owner 2026-11-30) before production serves it; then the notice email names it.
      { version: '2026-12-01', sha256: '9d447e9ef5cef8e1df3b50f92de7b777dedca851195f499a0641ccb0127592e3' },
      // The club's-own-words version (owner ruling and approval 2026-12-02: a post that names a player is warned, never
      // refused) joined by the event page's taken-off sentences (migration 586): one release, one version. PROVISIONAL date,
      // never ahead of any promote day; the release may rename it to its own promote day. Minor (no notice email: owner
      // 2026-12-02, production has no families or paying customers).
      { version: '2026-12-02', sha256: '44675e48912333962cfd58d927193321d915a75e687982148bf3fc1cb1769edf' },
      // The Instagram post in place version (Club Website Stage 4 add-on). On production 2026-12-06 (master job 300): SERVED, so frozen: never rename or re-hash it.
      { version: '2026-12-06', sha256: 'eb0cc9f10b0b69e9b2d3bb8f63f02669b01ace6c07c7b16286cf03a082095a8d' },
      // The carrier of the 2026-12-09 Data Terms (a Data Terms version exists only at a Terms date). Its text is the 2026-12-06 text, word for word.
      { version: '2026-12-09', sha256: 'eb0cc9f10b0b69e9b2d3bb8f63f02669b01ace6c07c7b16286cf03a082095a8d' },
      // UPCOMING — the paid club events version (Board Ready Stage 5 Part 4, the switch): §4 names what a club sells and the one
      // refund we make. PROVISIONAL date: the switch's promote day; renamed (same text, same sha256) if the promote moves, until
      // production serves it. MINOR (Terms §18): oldestAccepted stays 2026-11-22; no notice email (owner 2026-12-04).
      { version: '2026-12-10', sha256: 'ee7fef25737dec8c4e24401a0340c33b73885166e7b40f4a181c1ef824c8bef0' },
      // Online payments, one standard, Stage 1 (owner ruling L1, 2026-12-11; draft docs/agents/legal/drafts/ONLINE_PAYMENTS_STAGE1_ADDENDUM.md) and Close my account (owner approved the words 2026-12-16; /legal: docs/agents/legal/CLOSE_MY_ACCOUNT_STAGE7_REVIEW.md): who is told about event money, and closing an account. Dated the promote day; the 2026-12-11 entry, which production never served, was folded into it. MINOR (Terms §18): oldestAccepted stays 2026-11-22; no notice email.
      { version: '2026-12-16', sha256: '547fd3a8265d18825a1866972d9e589449b59fe03d3d1cf9c4d81f587bbcc44c' },
      // The carrier of the 2026-12-21 Data Terms (a Data Terms version exists only at a Terms date). Its text is the 2026-12-16 text, word for word.
      { version: '2026-12-21', sha256: '547fd3a8265d18825a1866972d9e589449b59fe03d3d1cf9c4d81f587bbcc44c' },
      // The carrier of the 2027-01-01 Data Terms, the camps version (a Data Terms version exists only at a Terms date). Its text is the 2026-12-21 text, word for word.
      { version: '2027-01-01', sha256: '547fd3a8265d18825a1866972d9e589449b59fe03d3d1cf9c4d81f587bbcc44c' },
    ],
    oldestAccepted: '2026-11-22',
  },
  privacy: {
    draftPath: null,
    published: [
      { version: '2026-11-22', sha256: 'abdaa491af8b11109ac2471e9db9106c5ab361d50c125948b42519bd86800552' },
      { version: '2026-11-23', sha256: '013c2bca8c15ce6f3fb7507449412ee75c41e46e4dbf40e068e74c8abf6b4423' },
      { version: '2026-11-24', sha256: '4799eb1df81bf71c26aad6416161c39b4ef106de800a118da6f045df1457f3d5' },
      { version: '2026-11-28', sha256: '6953b37f794439f3e97f54a030fb83326ef5fa006132c2b7ac63d0669f77b379' },
      { version: '2026-12-01', sha256: '80f60e9fe9681ccfb532fcdc8bee2188bf670e4479dcfc9f80f123132adc3467' }, // the club photos and club events version, dated its promote day (zero days, owner 2026-11-30)
      // the club's own words + event take-offs (see terms), joined by the sponsor counts sentence (Club Website Stage 5, 5B;
      // owner 2026-12-03 "fold into the Dec 2 version": one release, one version; re-frozen while production had not served it)
      { version: '2026-12-02', sha256: '170205f47a972a7367df6d343d99dc66e254f515e46cbe52e58ae2f5d11f26f3' },
      // The Instagram post in place version (Club Website Stage 4 add-on). On production 2026-12-06 (master job 300): SERVED, so frozen: never rename or re-hash it.
      { version: '2026-12-06', sha256: 'e728674792706e9d2ed454fb5600888c98bca066f88990623045ba00f171fe90' },
      // The 2026-12-09 version (Club Website Stage 8 trophy case and sealed record, Coach Awards and Goals, Team Structure): dated its promote day. MINOR (Terms §18): oldestAccepted stays 2026-11-22; no notice email, none of it is a new use or a new company (/legal 2026-12-09, owner left the call to /legal).
      { version: '2026-12-09', sha256: '4506839cb9703638ec11c7956fe4c3270e9cbba0b50c4be16b715428e5e98398' },
      // UPCOMING — the paid club events version (the switch; addendum docs/agents/legal/drafts/PRIVACY_POLICY_PAID_EVENTS_ADDENDUM.md
      // 0.5 on this 2026-12-09 text). PROVISIONAL date, as the Terms'. MINOR: oldestAccepted stays; no notice email (owner 2026-12-04).
      { version: '2026-12-10', sha256: '67d1ec5a6503d15ad633ecd6194faa348e75113b5bd6d7a96b9d5555a20cdf36' },
      // Online payments, one standard, Stage 1 (owner ruling L1, 2026-12-11; draft docs/agents/legal/drafts/ONLINE_PAYMENTS_STAGE1_ADDENDUM.md) and Close my account (owner approved the words 2026-12-16; /legal: docs/agents/legal/CLOSE_MY_ACCOUNT_STAGE7_REVIEW.md), joined by the release wording approved 2026-12-16 (people who help run a club and their documents, team lists and
      // bills, follows and score alerts, the sealed record take-off). Dated the promote day; the 2026-12-11 entry, which production never served, was folded into it. MINOR (Terms §18): oldestAccepted stays 2026-11-22; no notice email.
      { version: '2026-12-16', sha256: '45e6a9d3508f619629950b8c1072adbc562bdeb7c343759fd348a53203973fe1' },
      // the followers' Inbox copies and "Email me when it opens" (owner approved the words 2026-12-21; draft /legal OPENING_EMAIL_POLICY_VERSION_DRAFT). Dated the promote day. MINOR (Terms §18): oldestAccepted stays 2026-11-22; no notice email.
      { version: '2026-12-21', sha256: '8b663c56596aed91f42f8dbddecaadf0a3c554c7c7dae70e3f293cda9b997a74' },
      // Camps and clinics open with it (Board Ready Stage 7, C18; owner approved all 37 pieces as written 2027-01-01; docs/agents/legal/drafts/CAMPS_RELEASE_POLICY_VERSION_WORDING.md). With it: a person under 18, asking a club for access or field time, and
      // the corrections named in that file. Dated the promote day: until production serves it, it may be renamed (same text, same sha256); after that, never. MINOR (Terms §18): oldestAccepted stays 2026-11-22; no notice email (owner 2027-01-01).
      { version: '2027-01-01', sha256: '2c110aa050d20d5da20154893e2e86bddb4d36b974cd728899c39fb3065cf5a6' },
    ],
    oldestAccepted: '2026-11-22',
  },
};

/*
 * ── The pages the sign-in doors never record (Board Ready 0a-5, built 2026-11-19; the Payments Terms 2026-11-24) ────────────────
 *   Kept OUT of `LegalDocKey` on purpose: that key is the doors' acceptance contract (each entry carries its versions and
 *   `oldestAccepted`, and the registry test requires both once the pages are published). None of these is ticked at a sign-in
 *   door, and the acceptance record keeps exactly two versions (`tests/unit/legal-data-terms-and-list.test.ts` asserts it).
 *
 *   · DATA TERMS for organizations (`docs/agents/legal/DATA_TERMS_ACCEPTANCE_NOTE.md`): PART OF the Terms, so a version exists
 *     only at a Terms version date, and that Terms file must name and link it (T1). One frozen file per carrying Terms version,
 *     `lib/legal-documents/data-terms/<terms-date>.md`; the page in force is the newest one at or before the Terms in force
 *     (a Terms version that leaves the Data Terms alone writes no new file).
 *   · THE LIST of the companies that handle your information: a LIVING page that changes without a Terms version. Each change is
 *     a new frozen copy, `lib/legal-documents/subprocessors/<date>.md`, that adds exactly one row, dated that day ("November 19,
 *     2026"), to its "Changes to this list" table and changes no earlier row. The newest copy is the page; the older copies are
 *     the record of what the list said on each date (no route serves them). A copy whose companies the Privacy Policy in force
 *     does not name fails the build.
 *   · Both lists were EMPTY until the Club release (2026-11-23, the Terms version that names the Data Terms): until a text is
 *     registered, the page answers "not found" and no link to it renders.
 *   · THE PAYMENTS TERMS (`docs/agents/legal/PUBLISHED_CLUB_RELEASE_DOCUMENTS_NOTES.md`): added to the Terms for an organization
 *     that takes payments online, and agreed to by an owner's tick in the Payouts card — that tick has its own record
 *     (`payments_terms_agreements`, mig 497) and its own version constant, `PAYMENTS_TERMS_VERSION` in
 *     `lib/online-payment-words.ts`, which must equal the newest date below (`tests/unit/online-payments-terms.test.ts`). Versions
 *     of their own (Payments Terms §13), one frozen file each, `lib/legal-documents/payments/<date>.md`; the newest is in force,
 *     and each earlier one stays served at its own address (the card's "Read the terms" opens the version that owner agreed to).
 *     ⚠ Every new version asks every connected club to agree again and emails its owners (the daily job), minor or not.
 *   · A frozen text starts at its first section: the page draws the title, so the file carries no title heading of its own.
 */
export type LegalPageKey = LegalDocKey | 'data-terms' | 'subprocessors' | 'payments';

export const DATA_TERMS_VERSIONS: PublishedVersion[] = [
  { version: '2026-11-23', sha256: '23d88e4ae12c751b9513dffb7d31f01953ca3923998afb9f1d096af24e4af358' },
  { version: '2026-11-24', sha256: '6f3ca5d077558a46ee3cf257370bc4c0ec6e4f10794f7aa709af794e92b35c2d' },
  { version: '2026-11-28', sha256: 'b19c83f15ee4cfafe14250164a6be8c994cca3569920a3f81747e0611b42387d' },
  { version: '2026-12-01', sha256: 'b51e8503f3cc46635dc2adc754a168c8777c4679595d5fcc30a324507bac09c8' }, // the Terms' date, its promote day
  { version: '2026-12-02', sha256: '41076288a313b92ff7708c77f9c405cc500a256aff443fd698575413561772b9' }, // the club's own words + event take-offs
  { version: '2026-12-06', sha256: '8adaf2077d362971b8f7507264bac6013faac31b12008576a25d24683f351844' }, // the Instagram post in place version, the Terms' date; on production 2026-12-06 (job 300): frozen
  { version: '2026-12-09', sha256: 'e4a004d816dd42ab1f24e925e366aadacdb960fc415d220573bc3bbbd6a38b53' }, // the trophy case answer's 12 months, a sealed record, and championships in what you may publish; the Terms' date
  { version: '2026-12-10', sha256: '9815c3614402f1df148da6d65fa6bb04ba90a58c82e3966adab1f1bb5d476b06' }, // paid club events (a payer's record, the emails, notices, books); the Terms' date; on production 2026-12-10 (job 304): frozen
  // Online payments, one standard, Stage 1 (owner ruling L1, 2026-12-11; draft docs/agents/legal/drafts/ONLINE_PAYMENTS_STAGE1_ADDENDUM.md) and Close my account (owner approved the words 2026-12-16; /legal: docs/agents/legal/CLOSE_MY_ACCOUNT_STAGE7_REVIEW.md): §12's notices go to the people who open Events and the owners, a dispute's answerer is emailed and reminded; joined by
  // the release wording approved 2026-12-16 (documents about helpers, team lists and bills, the sealed record take-off, clearing a
  // tournament team). The Terms' date. Dated the promote day; the 2026-12-11 entry, which production never served, was folded into it. MINOR (Terms §18): oldestAccepted stays 2026-11-22; no notice email.
  { version: '2026-12-16', sha256: '9e91ced3ae1faedfbccbfed22232b91200b39fbac87e8d5eec7eae7b01b9244d' },
  // the followers' Inbox copies and "Email me when it opens" (owner approved the words 2026-12-21; draft /legal OPENING_EMAIL_POLICY_VERSION_DRAFT). Dated the promote day. MINOR (Terms §18): oldestAccepted stays 2026-11-22; no notice email.
  { version: '2026-12-21', sha256: '04723f22575fd94f6280d420fc02624533aaa669c5faccfa6d999be3470e5a6d' },
  // Camps and clinics open with it (Board Ready Stage 7, C18; owner approved all 37 pieces as written 2027-01-01; docs/agents/legal/drafts/CAMPS_RELEASE_POLICY_VERSION_WORDING.md). The Terms' date. Dated the promote day: until production serves it, it may be renamed (same text, same sha256); after that, never. MINOR (Terms §18): oldestAccepted stays 2026-11-22; no notice email (owner 2027-01-01).
  { version: '2027-01-01', sha256: '8442e89247f0be0702ef4fe0b1857f5da8427dbd60823ef2d63cf1f8ecd793c9' },
];
export const PAYMENTS_TERMS_VERSIONS: PublishedVersion[] = [
  { version: '2026-11-24', sha256: '3fe278cb35e129f806c10a3cfca96fcde3bc87e35612e4cf9f1701cd3d20d951' },
  { version: '2026-11-28', sha256: '6b72288a4147f79214eb34be886fe70a416248a683c4e0e8b1eca36f388bd5b2' },
  // Event tickets (the paid-events switch; addendum PAYMENTS_TERMS_EVENTS_ADDENDUM.md 0.5). In force once registered (the
  // Payments Terms carry no upcoming date); `PAYMENTS_TERMS_VERSION` and `EVENT_TICKETS_TERMS_VERSION` name it. Every
  // connected club is asked to agree again; production had 0 agreements on 2026-12-09 (count again on the promote day).
  // On production since 2026-12-10 (master job 304): SERVED, so frozen: never rename or re-hash it. Stage 0 of online payments
  // (039ee4f5a) edited it in place on dev; Stage 1 restored production's text (/legal finding F1, owner ruling L1 2026-12-11).
  { version: '2026-12-10', sha256: '802dc4f1835cba303de341d53b2c621914a621d533fb946747d03342b26fc3fc' },
  // Online payments, one standard, Stage 1 (owner ruling L1, 2026-12-11; ONLINE_PAYMENTS_STAGE1_ADDENDUM.md): Stage 0's fee correction
  // (our fee is kept on the late event refund, S0-6), who is told about event money (A1), and a refund we make waits while online
  // payments are switched off (S2). In force once registered, so ⚠ Stage 0's code (039ee4f5a) and this version reach production
  // TOGETHER, never the code first. S0-6 increases what a club pays: on the promote day count connected clubs on production —
  // 0 means no notice; more than 0 means Payments Terms §13's 30-day email first (stop and ask the owner).
  // Session B2 (owner ruling 2026-12-12, /legal Session B SHOULD 1-3 and the B2 review): edited in place while unserved, re-hashed:
  // Cancel during an event dispute holds that one refund; a lost event dispute ends a sign-up whose refund waited; a win refunds.
  // Owner ruling 2026-12-12 (/legal Session A review): §10 names a bank's question about a payment as an open dispute. Re-hashed.
  // Stage 2 Session A (owner rulings A8/W5 and Stage 1's carried /legal SHOULD 1, 2026-12-12): §6's sponsor refund says the
  // card company decides when it shows; §6 gains "A team payment we can't record". Re-hashed.
  // Board Ready Stage 5 P5 Session 3 part 5, "A move is the club's choice" (owner ruling 2026-12-14; /legal M1 in
  // docs/agents/legal/BOARD_READY_MOVE_IS_THE_CLUBS_CHOICE_REVIEW.md): §6's move bullet says the club chooses, when it moves,
  // whether to refund anyone who asks; a refund is owed without a Say no only then or under the old "or moves" line. MINOR.
  // Ships in the same promote as migration 648's code, never apart. Re-hashed.
  // Frozen as 2026-12-11 and renamed to its promote day, 2026-12-16 (same text, same sha256; production never served the
  // earlier date). Once production serves it, never rename it again.
  { version: '2026-12-16', sha256: 'd2f115a9f9147d6edb4cd844232e42a9e7a4a8574bb3e8504f817be9741d7eb2' },
  // Camps and clinics open with it (Board Ready Stage 7, C18; owner approved all 37 pieces as written 2027-01-01; docs/agents/legal/drafts/CAMPS_RELEASE_POLICY_VERSION_WORDING.md). One agreement covers events and camps (owner 2027-01-01), so
  // `PAYMENTS_TERMS_VERSION` and `EVENT_TICKETS_TERMS_VERSION` both name it. Production held 0 connected clubs and 0 agreements on 2027-01-01.
  // Dated the promote day: renamed only until production serves it.
  { version: '2027-01-01', sha256: 'cbc304f27f127a3c5cd95059e64503deda8403ccd73e27feff0bc71175496580' },
];
export const SUBPROCESSOR_LIST_VERSIONS: PublishedVersion[] = [
  { version: '2026-11-23', sha256: '45de07d8b2a178bbb17bde58bca2235878490b979be74e116233fc04368078e8' },
  { version: '2026-12-06', sha256: '37b0c1986587feba9fd5bee26da0dfc060ea47e4b20a719a05baf89a05941766' }, // Instagram's post box added to "not on this list" (no notice: Meta handles nothing for us); on production 2026-12-06 (job 300): frozen
];

/** Is this one of the two documents a door records (rather than a page that is only read)? */
export const isDoorDocument = (page: LegalPageKey): page is LegalDocKey => (LEGAL_DOC_KEYS as readonly string[]).includes(page);

const versionsOf = (page: LegalPageKey): PublishedVersion[] =>
  page === 'data-terms' ? DATA_TERMS_VERSIONS
    : page === 'subprocessors' ? SUBPROCESSOR_LIST_VERSIONS
      : page === 'payments' ? PAYMENTS_TERMS_VERSIONS
        : LEGAL_DOCUMENTS[page].published;

const VERSION_RE = /^\d{4}-\d{2}-\d{2}$/;
export const isVersionDate = (v: string): boolean => VERSION_RE.test(v);

/** Where a published version's frozen text lives (repo-relative). */
export const publishedFilePath = (doc: LegalPageKey, version: string): string => `lib/legal-documents/${doc}/${version}.md`;

type Env = Record<string, string | undefined>;

/** Today on the Toronto day, `YYYY-MM-DD` — the day every "in force" question is asked on unless a caller passes one. */
export const legalToday = (): string => tournamentToday();

/**
 * A door document's version in force on `today`: the newest registered version dated today or earlier. null when none is (no
 * text yet). Upcoming versions (a later date) are never in force before their date.
 */
export function inForceAt(doc: LegalDocKey, today: string = legalToday()): string | null {
  return publishedVersions(doc).find(v => v <= today) ?? null;
}

/**
 * The version a door records: the dated version in force on `today` when published, `'draft'` in the preview, null when the pages
 * are off. A door records the version in force on the day of the tick.
 */
export function currentVersion(doc: LegalDocKey, env: Env = process.env, today: string = legalToday()): string | null {
  const mode = legalPagesMode(env);
  if (mode === 'preview') return DRAFT_VERSION;
  if (mode === 'published') return inForceAt(doc, today);
  return null;
}

/** Same rule as `currentVersion`, for the oldest version still treated as accepted. */
export function oldestAcceptedVersion(doc: LegalDocKey, env: Env = process.env): string | null {
  const mode = legalPagesMode(env);
  if (mode === 'preview') return DRAFT_VERSION;
  if (mode === 'published') return LEGAL_DOCUMENTS[doc].oldestAccepted;
  return null;
}

export const isPublishedVersion = (doc: LegalPageKey, version: string): boolean =>
  versionsOf(doc).some(p => p.version === version);

/** Published versions, newest first. */
export const publishedVersions = (doc: LegalPageKey): string[] =>
  versionsOf(doc).map(p => p.version).sort().reverse();

/**
 * The version a page shows at its plain address on `today`, or null when it has no text yet. A door document: the version in force
 * (`inForceAt`). The Data Terms: the newest version at or before the Terms in force. The list and the Payments Terms: the newest
 * copy (they carry no upcoming version — the Payments Terms ask each club to agree to a new version instead).
 */
export function pageVersionInForce(page: LegalPageKey, today?: string): string | null {
  if (isDoorDocument(page)) return inForceAt(page, today);
  const newestFirst = publishedVersions(page);
  if (page === 'subprocessors' || page === 'payments') return newestFirst[0] ?? null; // dateless: no "today" asked
  const termsInForce = inForceAt('terms', today);
  return termsInForce === null ? null : newestFirst.find(v => v <= termsInForce) ?? null;
}

/**
 * Every registered version of a page dated after `today`, oldest first — each is served at its own address with "Takes effect
 * {date}" (the version in force is always dated today or earlier). Only the two door documents and the Data Terms (which follow
 * the Terms' dates) carry one; the list and the Payments Terms never do.
 */
export function upcomingVersions(page: LegalPageKey, today: string = legalToday()): string[] {
  if (page === 'subprocessors' || page === 'payments') return [];
  return publishedVersions(page).filter(v => v > today).reverse();
}

/** A registered version's sha256, or null (the policy notice keys its words by the texts it announces). */
export const publishedSha = (page: LegalPageKey, version: string): string | null =>
  versionsOf(page).find(p => p.version === version)?.sha256 ?? null;

/** The NEXT version to take effect (the one the page in force names), or null. */
export const nextUpcomingVersion = (page: LegalPageKey, today: string = legalToday()): string | null =>
  upcomingVersions(page, today)[0] ?? null;

/**
 * Does this page answer at its address (and may a link to it render)? The door documents follow the switch alone (the dev preview
 * shows their drafts); the two read-only pages also need a published text, and have no preview.
 */
export function legalPageLive(page: LegalPageKey, env: Env = process.env): boolean {
  const mode = legalPagesMode(env);
  if (mode === 'off') return false;
  if (isDoorDocument(page)) return true;
  return mode === 'published' && pageVersionInForce(page) !== null;
}

function dayBefore(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

/**
 * The span a version was in force, for the earlier-version line. `from` is its effective date; `to` is the LAST DAY it applied
 * (the day before the next version's effective date, so no day shows two versions) — null for the newest version.
 */
export function versionSpan(doc: LegalPageKey, version: string): { from: string; to: string | null } | null {
  const all = publishedVersions(doc); // newest first
  const i = all.indexOf(version);
  if (i < 0) return null;
  return { from: version, to: i === 0 ? null : dayBefore(all[i - 1]) };
}
