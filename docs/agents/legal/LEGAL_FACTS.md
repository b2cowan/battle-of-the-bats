# FieldLogicHQ — Legal Facts
**Last updated:** 2026-11-27 (the sponsorship version 2026-11-28 frozen in the product, on production the same day, job 296: Payments Terms, Privacy, Terms, Data Terms); 2026-11-23 (the Payments Terms published as version 2026-11-24, in the product; online payments still off in production, 0 payout accounts and 0 agreements there); 2026-11-20 (Stage 4 Part 2: family sign-up form answers and waiting files); 2026-11-18 (Board Ready data terms follow-through: the four supplier dates, ImprovMX countersigned, notices subscribed, server logs 90 days, the AI rule written into `AGENCY_RULES.md`); 2026-11-18 (Board Ready data terms: ImprovMX, suppliers' notice terms, the 2026-11-18 census incl. the AI and Auth-mailer findings); 2026-11-17 (email only for contact, no phone or mailing address; breach procedure approved and its record's place; Terms §6 receipts line settled); 2026-11-16 (the accept step and the 6.4 emails as built, Stage 6 step 6.6); 2026-11-12 (two-step sign-in fact reworded; 2026-11-08: supplier data-processing mechanisms, Supabase encryption wording, breach procedure; GST/HST
Stage 6 step 6.1). Seeded 2026-11-04 from a repo census — each fact carries its source; re-open the source before a draft
rests on it.

The facts the Legal Agent (`/legal`) reasons from. About **FieldLogicHQ the business** and what the
product actually does, not about any club's own obligations. Update the moment one changes, and name the
topic files and drafts it puts at risk.

## The business — read it from its one home
Legal form, owner, trading name, province, GST/HST registration, staff and fiscal year live in
`docs/agents/accounting/ACCOUNTING_FACTS.md` § Structure / Jurisdiction / Registrations / Staffing.
**Do not copy them here.** The ones that matter most to legal work, as of this date: sole proprietorship
(not incorporated — the owner is personally liable), Ontario, no employees, **business name FieldLogicHQ
registered with ServiceOntario 2026-11-06** (renewal date still to be read off the registry dashboard).

## Who the customers are
- **Clubs and leagues** (organizations) buy the tournament / league / club plans.
- **Coaches** buy coach plans — often as **individuals**, so consumer-protection rules for internet
  agreements may apply to them where they would not to a club. *(Unconfirmed: whether any coach plan is
  bought by a club rather than the coach — check before relying on "always a consumer".)*
- **Families, guardians and players** are end users of a club's space; family sign-in is the ruled end
  state (`memory` → project_end_state_signed_in_family_app).
- **Canada only today.** US customers are in scope once the US work is done
  (`docs/agents/strategy/BUSINESS_DECISIONS.md` ~L251–255). Québec: no customer on record — the first one
  triggers Law 25 and the French-language standard-form contract rules.
- **Nothing has been sold yet** (`ACCOUNTING_FACTS.md` § Registrations).
- **Online payments are switched ON in production since the 2026-11-24 promote** (release history). Counts read on production
  2026-11-25 (counts only): 0 payout accounts, 0 Payments Terms agreements, 0 online payments, 0 sponsors, deals, offers, offer
  stops or sponsor payments, 0 sign-up form files or answers. Sponsorships up to the invoice and recorded payments are on
  production since 2026-11-23; a sponsor's card payment and Offer again since 2026-11-27.

## FieldLogicHQ's two privacy roles
1. **Its own organization** for account holders' information (owner, coaches, club admins: name, email,
   billing address for sales tax).
   *(Also, from 2026-11-12: a parent may type another family's child's name, an optional parent name, or a friend code on a house-league sign-up — Board Ready friend requests. Seen only by the seats that open Registrations, used only for team placement, deleted when the season is marked finished or 60 days after its last day. The published Privacy Policy (version 2026-11-17) carries the text (§5, §9); the feature itself has been on production since the 2026-11-15 promote; see `FRIEND_REQUESTS_PRIVACY.md`.)*
2. **Service provider to each club** for the information the club puts in — rosters, players, families,
   tryout registrants. The club decides what it collects; FieldLogicHQ processes it for the club. The
   documents must say which role applies to what.

## Personal information the product holds (lead list — verify against `docs/agents/db/DATA_DICTIONARY.md`)
- **About minors:** date of birth, medical notes, emergency contacts (dictionary ~L2057, ~L2261,
  ~L2885–2889); uploaded signed medical and waiver files; tryout consent records including IP address
  (~L4348).
- **About a person who is not a user:** a second parent's email address, typed by the first parent on a house-league sign-up,
  unconfirmed; gets copies of sign-up emails with no unsubscribe link (shipped Stage 3, 2026-11-03; see
  `CASL_SECOND_PARENT_EMAIL.md`). `drafts/PRIVACY_POLICY.md` does not yet mention it.
- **About a child, written by a parent or a coach (Stage 4b, built on dev 2026-11-13, guardian tier off; ONE ATTENDANCE RECORD 2026-11-13/14):** the
  player's attendance answer for an event — In / Late / Maybe / Out — set by a connected parent OR a coach (latest change wins), with who set it (account
  id, shown as first name to coaches; a coach shows to a parent only as "Coach"), when, the answer before it, an optional one-line family note (200
  characters) and the coach's own private note; plus a reminder email to the account's own address and an in-app bell line for the coach. Family note
  deleted 30 days after the event; who-set-it and the previous answer removed 60 days after the team's last event of the season; the answer itself
  stays as the club's attendance record, never deleted by the clean-up (migs 476/477/479/480/482/483/484/485; applied to production 2026-11-15, but inert while the guardian tier is off). Topic: `FAMILY_ANSWERS_AND_REMINDER_PRIVACY.md`; possibly stale because of it:
  the published Privacy Policy §5/§9 (already describes it), `drafts/GUARDIAN_CONSENT_STAGE4.md`.
- **About a person who has not accepted a club's invitation (built on dev 2026-11-18, Board Ready trust close-out 13 call (b)):**
  name and email (the club typed them), a pending membership, and for a new person an unconfirmed sign-in account the invitation
  created. The invitation runs out 30 days after it was last sent (a Resend restarts it); a nightly sweep removes it 30 days after
  that (the pending row; a coach's waiting board role is cleared), and deletes the account only if never confirmed, never signed in
  to, used for nothing else, and made by this club's first invitation. The club's audit line "Invitation removed after it ran out"
  keeps the email (append-only, kept while the organization exists, like Cancel's). **The sweep's schedule (mig 504, the owner's
  go 2026-11-18) runs on dev only; production gets it after the code: until it runs there, nothing is deleted on production and
  the privacy policy must not say so.** Topic:
  `CASL_MEMBER_INVITE_EMAILS.md`; draft `drafts/PRIVACY_POLICY.md` §9 (0.3, conditional).
- **About anyone signed up for a club's event, with no account (Board Ready Stage 5 Part 3 Session 3A, built on dev 2026-11-29; held from production with Events):** each person's first and last name and Adult or Child, one contact's name and email, the club's own answers (some marked health; no files, no documents). The family's only key is a signed link (30 days past the event). The whole sign-up is removed 90 days after the event's last day, 30 after a cancel, at once on delete or take-off. A health answer is never shown on the family's link page. Topic: `BOARD_READY_STAGE5_P3_S3A_BUILD_RECHECK.md`; no published policy says any of this yet (Session 4's version).
- **About a paid event's withdraw requests, receipt versions and credit notes (Board Ready Stage 5 Part 4, Session 4B Session 1, built on dev 2026-12-02, committed ab100ada6, migs 589/590 applied to dev 2026-12-02; paid events closed on production):** a family's request to withdraw is stored as counts (adults, children), whether it named everyone, its state and dates, and the answering staff member's name as written then; no attendee's name and no free text; kept with the payment record while the organization exists. The people it named are marked on their own sign-up rows (name on the sign-up's clean-up clock; answers deleted at once on a yes). Receipt versions 2 and later and credit notes hold the payer's name, amounts, tax and the club's GST/HST number, never an attendee, and are never edited. New family emails (all most likely not a CEM): the club's answer (yes by card, bank, hand payment or Stripe refused, no), Mark refunded's email with its credit note, a refund made in the club's own Stripe account, and the club's own "Email the receipt to the family" (no link). Topic: `BOARD_READY_STAGE5_P4_S4B_SESSION1_BUILD_RECHECK.md`; possibly stale because of it: the published Privacy §5/§9, Payments Terms §6 and Data Terms (Session 5 owes the sentences; the Privacy "emails the contact again only when someone presses a button" sentence must name four more triggers).
- **About a child, written by a parent on a club's sign-up form (Board Ready Stage 4 Part 2, built on dev 2026-11-20; dev only):** the club's own questions
  (some marked health) and an optional PDF or photo per file question, up to 8 MB, typed from its bytes, in a private bucket under the club's id. A file is
  stored "waiting" before the sign-up exists and deleted within 12 hours if never attached (the sweep's 6-hourly schedule, mig 516, is not applied: until it
  is, only an upload triggers it, so the policy must not say "within a day"). A health answer's words never return to Your sign-up (it reads "Answered"); the
  question's health mark cannot come off once answered. No IP is stored with a tick or an upload. Topic: `BOARD_READY_STAGE4_PART2_BUILT_REVIEW.md`; possibly
  stale because of it: the published Privacy Policy §5/§9 and Data Terms §12 (Part 3 owes the sentences).
- **Re-verified 2026-11-21 against production code (`origin/master` `f12aad4d9`):** no page anyone can open without a link
  or an account shows a player's name, date of birth or roster (club site and team pages, team calendar feeds, share
  images, every tournament page incl. champions, house-league pages, the public JSON routes). Private links show names to
  their holder only: a family's "Your sign-up" link (its own children, first names), a volunteer's tryout-scoring link
  (full names unless the tryout is anonymous), a pay link (first name on Stripe's page). A club's own free text shows as
  typed. Topic: `MILTON_PRESENTATION_SECURITY_BRIEF_REVIEW.md` §0.
- **The staff tools' two records (read 2026-11-21):** the change log (`platform_audit_log`) is append-only (mig 429 triggers
  block update, delete, truncate); the log of records opened (`platform_record_opens`, mig 365) is NOT locked (the server
  may update or delete), covers club, person and sent-email records and, from mig 521 (Board Ready D1, owner 2026-11-22,
  built on dev 2026-11-22, prod pending), feedback and early-access lead records (not list views, exports or Find
  results), skips a repeat within 10 minutes, is kept 90 days, and a line that fails to save is NOT silent: it opens an
  issue in the error feed and, on production, can email an alert (leftover call 18 (a), 2026-11-19; the 2026-11-21 note
  here said "fails silently" and was out of date). A second, separate list, `platform_admin_visits`, holds the address of
  every platform-admin page a staff browser visits (browser-driven, so a visit can be missed; no API routes or exports; no
  set end date), and Privacy §9 already says so. **Wording (D1, read 2026-11-22):** the published Privacy 2026-11-17 §5/§10
  (frozen) and the Data Terms draft said "every page they open in our own tools is recorded"; Privacy draft 0.6 (§5, §10),
  the Data Terms draft §5 and the live Security page now say "every club, person, sent email, feedback or early-access
  lead record they open", which the code does (census guard `tests/unit/records-opened-census-guard.test.ts`). The
  published 2026-11-17 sentence stays on production until the next privacy version publishes with the Payments Terms.
- **About coaches and board members, in the club's record of group email (Club Communications Stage 1, built on dev, uncommitted 2026-11-22; migs 492/493/520 dev only):**
  for each email a club sends to its coaches or its board: the sender's account id and name and seat as sent, the group, the
  counts, and each person it went to (source id, name and team line or board seat as sent, why, and whether it reached
  them); the subject and message stored apart. No address in any column (CHECKs reject an "@" in a name or line); a sender
  can type one into their own message. The subject and message are deleted 12 months after the send and the list of people 24
  months after, by a nightly job on dev only; the date, sender, group and counts stay while the organization exists; deleting
  an organization deletes all three tables. A deleted account's name is not removed from these rows before then. Read by the
  owner and admins; a league admin or registrar reads only house-league coach rows and never a pick that reached a rep staff
  member; a board email only by its sender, its recipients, the owner and admins. Topic: `CLUB_COMMUNICATIONS_STAGE1.md`
  (as-built review 2026-11-22); possibly stale because of it: the published Privacy Policy §5/§9/§12 (see the draft 0.5).
- **About sponsors and other businesses, which can be a person or a family** (census 2026-11-25; on production up to
  invoices since 2026-11-23, cards and Offer again since 2026-11-27): the club's record (names, contact email and phone, invoice
  address, website, logo), deals, form answers, files and ticks (no IP), an offer record per emailed offer (reason, date,
  sender's name) and a stop list no club seat can clear. **No time limit on any of it**: kept while the organization
  exists and deleted with it (row delete checked on dev 2026-11-25, rolled back; files go with the org file sweep). Only
  never-attached form uploads are swept; a waiting logo is not. A shown logo stays publicly reachable. Error reports keep
  the page address and the IP for 30 days. A private link's secret and unsubscribe addresses are removed before storing
  (Part B-1, on production 2026-11-27; production held none, counted 2026-11-26). A report also names the signed-in account
  and its email address. The grouped summary of each error keeps a short entry (type, page address, counts and dates)
  until 90 days after it is resolved, with no end date while open; its latest technical trace and context are cleared 30
  days after the error was last seen by migration 555 (2026-11-27; apply state in `MANUAL_PROD_STEPS.json`). Said in
  Privacy Policy version 2026-11-28.
- **Sponsor counts** (Club Website Stage 5, migration 591, built on dev 2026-12-03; apply state in `MANUAL_PROD_STEPS.json`):
  a daily tally per sponsor, page and kind (open, seen, click) with no visitor data; the page's note is sent without cookies
  or a referrer and the counting route reads no cookie or address. A browser that has opened a club's admin carries a
  local-storage flag (`flhq.clubStaff.<slug>`), never sent, so its visits to that club's public pages send nothing. Kept
  with the sponsor and deleted with it or the organization. Said in Privacy Policy version 2026-12-02 §4, §5, §9 (re-frozen
  2026-12-03). Topic: `SPONSOR_VISIT_COUNTING.md`.
- **Sponsor report** (Club Website Stage 5, Session 5C, migration 593, built on dev 2026-12-03): a club admin with Sponsorships
  sees per-sponsor totals for a fiscal year and prints or saves a one-page paper. The product emails nothing, offers no link
  and puts nothing on the deal page (S12 A). The paper carries only that sponsor's own page opens and clicks per page, the
  club's name, the club's counting start day, and a byline contact (Setup's contact for sponsors, else the club's public
  contact). Topic: `SPONSOR_VISIT_COUNTING.md` § Session 5C.
- **Our own fee record** (migration 604, on production 2026-12-05; read in the 2026-12-06 third read): a record per paid online payment
  with an application fee (all flows, late event payments included): the club's name and Stripe account, its billing country, region
  and postal code, payout and card country, the fee and the GST/HST inside it, the rate, Stripe ids; **no payer name, email or attendee**.
  A credit record only for a late-payment refund (the fee given back, the tax reversed, a receipt reference). Neither can be deleted;
  kept six years, outliving a deleted club; read by platform staff only (Fees page, CSV). Covered by Privacy §9's tax-record sentence;
  Payments Terms are silent (one sentence owed, should-fix). Topic: `BOARD_READY_STAGE5_P4_S5_POLICY_ROUND_REVIEW.md` § Third read.
- **Sign-up form clean-up is running on production** (`club_form_files_sweep` last ran `ok` 2026-11-25; its 2026-11-23 to 2026-12-05 failures were a bare DELETE refused by the API login, fixed by mig 602, applied 2026-12-05; a clean run is still to be read): health answers
  and file answers removed 90 days after the season is finished or 120 days after its last day (a reopened season waits);
  never-attached uploads older than 12 hours removed. Said in Privacy Policy §9 and Data Terms §11, version 2026-11-28.
- **A coach's tournament-finish answer** (club trophy case; the answer, any words typed for another finish, who sent it and
  when): emptied 12 months after it was sent with no club action, or 12 months after the club skipped it (migrations 615 and
  616, built on dev 2026-12-08; apply state in `MANUAL_PROD_STEPS.json`). An answer behind a trophy is kept. No published
  policy says this yet. Topic: `CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md` § 8C-2 as built.
- **A sealed tournament record** (Tournament Plus; `tournament_archives`): team names, scores and champions on a public page, kept
  while the organization exists and after its tournament is deleted; no person's name from migration 618 (2026-12-08) on, older
  records still hold coach name and email, shown nowhere. No club-side way to hide or remove one today; Phase E (planned
  2026-12-09, not built) adds a reversible hide. **Privacy §9 and Data Terms §11 say so from 2026-12-09** (the promote day); until then no published policy did (searched every version, 2026-12-09); the
  sentence is owed in the next version before the first production seal. Production held none at the 2026-12-08 count. Topics:
  `CLUB_WEBSITE_STAGE8_SEALED_RECORD_REVIEW.md`, `CLUB_WEBSITE_STAGE8_SEALED_RECORD_TAKE_OFF_REVIEW.md`.
- No public sharing of a child's data (`BUSINESS_DECISIONS.md` ~L2871); no one-to-one adult–minor
  messaging (`docs/projects/active/COACH_PORTAL_CHUNK_D_COUNSEL_PACKET.md` ~L188).
- **Known gaps on file:** no player-information retention or purge rule (TODO, raised 2026-07-17); the
  club export's "everything this organization holds" statement is not true
  (`CLUB_TIER_PRODUCTION_READINESS_PLAN.md` E04, ~L258).

## Where data lives and who touches it
- **Supabase and AWS (us-east-2) and Stripe — i.e. outside Canada**
  (`docs/agents/accounting/RECORDS_RETENTION_AND_LOCATION.md` ~L8, ~L42).
- **Confirmed by code census 2026-11-05:** email goes through **Resend** (`lib/email.ts:31`); **no third-party analytics,
  error monitoring, advertising cookies, AI/LLM service or SMS**; fonts are served from our own site; web push uses the
  browser's push service. The business inbox that receives org-deletion requests is a **free Gmail account**. **Supabase
  production project: AWS us-east-2 (USA), Pro plan** (read from the Supabase Management API 2026-11-08; the dev project is
  ca-central-1 and is not what any policy describes). Stripe's customer portal is always opened with our own configuration,
  built from code: cancel at the period end, no refund, no plan switches (production code, read 2026-11-08; the live copy is
  created on the first live open). Two-step sign-in (authenticator app + hashed backup codes; club-requirable; staff always) is built on dev, Parts 1–4 (`docs/projects/active/BOARD_READY_TWO_STEP_BUILD_PROMPTS.md`, 2026-11-11/12; see `TWO_STEP_SIGNIN_PRIVACY.md`); deployment state lives in the release-history record, and the privacy policy describes it only once it is live. No automatic purge at the end of a retention window. Deleting an organization
  removes the files uploaded to it after its rows (every file under its id in the six club stores, and its old rules files
  no other club links to); a removal that fails is shown to staff and logged by the club's id (built, committed `45c134bea` 2026-11-15; the refusal of the public demo clubs left with the demos,
  `2c8ead6b7` 2026-11-26; deployment state: the release-history record). **Read 2026-11-20:** that
  deletion (our staff's tool) refuses while the organization's Stripe subscription is not cancelled, and while a card
  dispute or bank debit is open; it deletes no sign-in account. The owner's in-product request records nothing (a record
  ruled 2026-11-20, A10, not built). Topic: `ORG_DELETION_REQUEST_WINDOW.md`. Deleting one tournament,
  team, player or person still leaves that item's files. Full list: `drafts/PRIVACY_POLICY.md` § Product findings.
- **Stripe:** a data-processing addendum is in place (`FACILITATED_PAYMENTS_COUNSEL_BRIEF.md` ~L37).
- **Data-processing terms — how each supplier's are accepted** (read on each supplier's own site 2026-11-08; owner P3 ruled
  "accept each supplier's standard terms"). All three are **part of the service terms, accepted with them — no request or
  signature needed**:
  - **Supabase** — its DPA "supplements and forms part of the Supabase Terms of Service" ([supabase.com/legal/dpa](https://supabase.com/legal/dpa));
    "acceptance of the Agreement shall have the same effect as signing the SCCs" (cl. 12.2). Plan tier not mentioned (we are on
    Pro). A separately signed agreement on the same subject would replace it. Subprocessors: supabase.com/legal/subprocessors.
  - **AWS** — "These Service Terms incorporate the AWS Data Processing Addendum … when you use AWS Services to process Customer
    Data" ([aws.amazon.com/service-terms](https://aws.amazon.com/service-terms/) §1.14.1).
  - **Resend** — "This Addendum shall become legally binding upon Customer entering into the Agreement or upon execution of this
    Addendum"; the signature blocks are "for reference purposes only"; an executed copy is in the Resend dashboard
    ([resend.com/legal/dpa](https://resend.com/legal/dpa)). Subprocessors: resend.com/legal/subprocessors.
  - **Dates accepted** (owner records each — the date the account accepted the supplier's terms, or the day the owner reads and
    accepts the current DPA): Supabase **2026-11-18** · AWS **2026-11-18** · Resend **2026-11-18** (owner, Q10). Stripe: in place.
  - **Google (the business Gmail):** a free consumer account; Google's business data-processing terms do not cover it. Listed
    honestly in the privacy policy §6 (P4).
  - **ImprovMX** (added 2026-11-18): forwards mail to our @fieldlogichq.ca addresses into the Gmail inbox (MX records
    resolve to mx1/mx2.improvmx.com, checked 2026-11-18; live since the 2026-11-12 receiving fix). Inbound mail is "stored
    transiently in France, in AWS's Paris region, and is deleted once delivered"; outbound in France and the US. Its DPA
    is "pre-signed by us, so you just need to countersign" — **NOT accepted with the service terms; countersigned by the owner 2026-11-18** (Q4).
    No published sub-processor list; no certification. **Not named in the published privacy policy** (edits P1–P4,
    `BOARD_READY_DATA_TERMS_REVIEW.md`, are in the held privacy draft, publishing with the Payments Terms).
  - **Sub-processor notices to us** (read 2026-11-18): Supabase 30 days only if subscribed, 5 days to object; AWS 30 days
    (email if subscribed); Resend 14 days in writing; Stripe list update, email if subscribed. Owner ruled 2026-11-18 to subscribe to all three (Q8); **subscribed to all three by the owner 2026-11-18**.
- **Census 2026-11-18 (Board Ready data terms; path:line in `BOARD_READY_DATA_TERMS_REVIEW.md` §1), adding to 2026-11-05:**
  web push payloads are encrypted for the device (`web-push` with the subscription keys), so the push service cannot read
  them; the server (not visitors' browsers) fetches Google Fonts files for share images; calendar services pull a signed
  feed only when a person subscribes; map addresses are plain links; a club's online payment sends Stripe the child's
  first name and division (line items) and the children's full names with the season (payment description); server
  `console.error` lines reach AWS CloudWatch (**kept 90 days: the owner set it on every log group of the website
  2026-11-18**, Q7; not set from the repo, so a new log group would start at AWS's default of never expiring); bookkeeping receipts sit in AWS S3/DSQL
  us-east-2. **AI:** the product calls no AI service, but AI assistant sessions can run read-only queries on the
  production database (`scripts/db-query.mjs --prod`), so "never given to an AI service" rests on a rule, not on the tool. **Owner ruled 2026-11-18 (Q3): assistant sessions read production only as counts and schema, never rows holding a person's information** — written into `AGENCY_RULES.md` (Workflow Requirements) 2026-11-18 (`90f808598`), so it binds every session; the Data Terms §4 and the list now say "never given to an AI service". Nothing in the query runner enforces it: a rule, not a guard (a guard is shared automation, the owner's own call).
  **Auth email:** the product sends every account email through its own Resend sender; the host sends none. Production Auth
  has **no custom SMTP** (owner's dashboard check 2026-11-18), so the host's built-in mailer, which delivers only to the
  project's team, is unused: the host's stock "password changed" notice (briefly on 2026-11-18) was **switched off in
  production by the owner 2026-11-18** (owner question 5 answered). Our own "password changed" email covers all three ways a
  password changes: Account change-password, the backup-code reset, and the ordinary forgot-password reset (the last added
  2026-11-18, commit on `dev`; reaches production with the next promote, so until then an ordinary reset sends no email
  there). The first password chosen on an invitation sends none, by choice.
- **Supabase encryption** (its own security page, [supabase.com/security](https://supabase.com/security), read 2026-11-08): "All
  customer data is encrypted at rest with AES-256 and in transit via TLS." Used in the privacy policy §10.
- **Breach procedure and record:** `BREACH_PROCEDURE.md` v0.1, **owner-approved 2026-11-17**. The record lives in **a spreadsheet in
  the business Google account** (two-step sign-in checked on, shared with no one; started 2026-11-17 with the "No breaches as of"
  line). Place only — never its contents.
- **Payments:** Stripe Connect direct charges; **the club is the merchant of record**; no card data stored.
  The fee is legally FieldLogicHQ's charge to the club (`BUSINESS_DECISIONS.md` T3, ~L243).
  **Census 2026-11-17 (for the payments terms draft):** Stripe Accounts v2, Express Dashboard, country `ca`, CAD; Stripe's
  processing fees are billed to FieldLogicHQ and paid out of our fee (`fees_collector: 'application'`); Stripe covers a
  negative balance as against us (`losses_collector: 'stripe'`, public preview); the payment never passes through our
  balance (no transfers); our fee is never refunded; the payer-pays fee is added as a "Processing fee" line at a higher card
  rate than bank debit; no Québec check on payouts; the terms record has no IP address, sits on the club's one payouts
  row (a new agreement overwrites the old) and is deleted with the organization (mig 358:50-61;
  `lib/stripe-connect.ts:38-53`, `:188-205`). Topic: `CARD_SURCHARGE_PAYER_FEE.md`.
  **Superseded in part 2026-11-18 (Stripe-owned pricing Stages 2 and 4, `142ef12d6`, `6dc9c6119`):** accounts are now
  created with `fees_collector: 'stripe'` (Stripe charges the club its processing fee and its extras from the club's own
  balance; nothing is billed to FieldLogicHQ or billed on by us) and our application fee is our margin only (the fee less
  Stripe's standard Canadian cost, stored per payment); `losses_collector: 'stripe'` is unchanged. The terms record and
  the Québec check were rebuilt 2026-11-17 (mig 497 append-only, survives deletion; Québec payouts refused). The
  Payments Terms (published version 2026-11-24, `lib/legal-documents/payments/2026-11-24.md`) describe this. Re-checked
  2026-11-23 against the code: true except that our fee coming back on a debit that fails before it clears is Stripe's doing,
  seen in test mode only (no code of ours reverses it; `lib/stripe-connect.ts:224`) — confirm on a live payment before
  switch-on.

  **Sponsor card payments (Board Ready Stage 6 Part 3b, on production 2026-11-27, job 296):** a third payer
  kind, a BUSINESS that pays a club's sponsorship deal by card from its own link (no sign-in, no FieldLogicHQ terms shown to it). Data
  held: the email typed on its sponsor form, card brand and last four, Stripe session, payment-intent and refund ids, receipt and invoice
  numbers, amounts, and the club's free-text refund reason (shown to the business, up to 300 characters) with the name of the refunding
  member; no full card number, no IP. For a refund the club makes in its own Stripe account (on production 2026-11-27, migration
  542) also: when Stripe made it (shown to the business), Stripe's reason code (shown to the club only), and the
  name of the member who finished it on the deal. **A sponsor's card dispute is recorded and booked** (since migrations 532 and 534, walk §564;
  re-read 2026-11-25, `lib/online-payment-landing.ts` `applyCardDispute`): a dispute row, a notice to whoever opens Sponsorships, a loss
  reversed in the club's books with no credit note and the deal back to owing, a win put back; there is no "Copy the facts" screen for a
  sponsorship. Until the 2026-11-23 build it was silent. Described by the Payments Terms and Privacy Policy version
  2026-11-28 (frozen 2026-11-27, on production 2026-11-27; deployment state: the
  release-history record).

## Consent and email mechanics that exist today
- **Payments terms:** a checkbox an owner ticks in "Before you set up payouts" (and again in the card's "new payments terms"
  window after a change); every tick is kept append-only with who, when, the version and the sentence (mig 497). Since
  2026-11-23 the text is the published **Payments Terms, version 2026-11-24** (`/legal/payments`; the card links the exact
  version being ticked, and the version an owner agreed to); the placeholder is gone. The newest registered version is
  **2026-11-28** (adds a sponsor's card payment; frozen 2026-11-27, on production the same day). Any new version asks every connected club
  to agree again and emails its owners (daily job), minor or not.
- **Tryout registration:** two required consents (data collection, eligibility) and a separate optional
  marketing consent.
- **League registration:** a waiver checkbox, required and recorded.
- **Guardian consent:** placeholder wording; the guardian tier is switched off.
- **Club privacy link:** each club may set its own privacy-policy web address; it is shown on their forms.
- **Unsubscribe:** signed links at three levels — organization, user and per family.
- **Signup records an opt-out, not an express opt-in** — the lawful basis for any commercial email must be
  settled before one is sent (`BUSINESS_DECISIONS.md` ~L3537).

## What does NOT exist
- No cookie notice. ~~No published subprocessor list or data terms.~~ **Corrected 2026-11-24 (found stale by the Club
  Website Stage 0 rulings review):** both are published in code, the subprocessor list as version 2026-11-23
  (`lib/legal-documents/subprocessors/`) and the Data Terms as versions 2026-11-23 and 2026-11-24
  (`lib/legal-documents/data-terms/`); the release history records when each reached production.
- ~~No published Terms of Service or privacy policy; no legal links.~~ **Superseded 2026-11-17 (Stage 6 step 6.7):** both are
  published in code as version 2026-11-17 (frozen files in `lib/legal-documents/`, the switch `LEGAL_PAGES_PUBLISHED` on), with
  the links in the site footer, the account menu and page, and the sign-in and sign-up cards, and acceptance at every door. **On
  production from the promote that carries the switch** (the release history records the day). The product's contact address
  is support@ from step 6.7 (was hello@).
- ~~No "I agree" at account or organization signup.~~ **Superseded 2026-11-16 (6.6 review):** the accept step is built
  (Stage 6 step 6.3, walked §506) and held behind the legal-pages switch until 6.7 — every account door refuses without the
  tick; the record is append-only (account id, email as text, both versions, the exact box sentence, door, time; **no IP**;
  migration 455); purchases and organization creation are refused without the current Terms, cancel never is. The purchase
  email and yearly reminder (6.4, walked §525) go to every active owner. The 2026-11-08 door census, for history: **Census 2026-11-08** (Stage 6 plan §7): accounts are created at about eight
  doors, two with no sign-up page (the account a tournament registration makes for the registering coach; the "follow this
  tournament" nudge, which lets anyone — possibly a teenage player — make an account). Organizations at four routes; plans at
  about six.

## Professional review — no gates
- Not gates: an accountant; a US lawyer (owner 2026-10-31); **Canadian counsel for online payments in
  production and for the guardian tier** (owner 2026-11-04, "we can deal with that later"). The questions
  those gates covered stay open as backlog L3–L6; they no longer hold a launch.

## IP
- Trademark search for "FieldLogicHQ": Canada only, word mark only, no conflicting hits, closed
  2026-10-23 (`docs/agents/brand/VISUAL_IDENTITY.md` ~L195). Not filed.
