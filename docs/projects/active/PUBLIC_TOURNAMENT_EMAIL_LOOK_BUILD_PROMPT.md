# Public tournament pages · Tournament emails wear the page's look — build prompt

**Written 2026-11-28** from the ruled drawing (https://claude.ai/artifact/XoAHFvBHaZPk8NtaJaeH7C, source
`PUBLIC_TOURNAMENT_EMAIL_LOOK_DRAWINGS.html`; **all 11 asks ruled A on 2026-11-28**, recorded in
`memory/design_decisions.md` 2026-11-28 and `PUBLIC_TOURNAMENT_SITE_REVIEW_PLAN.md` §9, "Later · Emails and link
previews"). **The drawing is the spec**; its nine tabs and the eleven rulings are the contract. Legal basis:
`docs/agents/legal/CASL_TOURNAMENT_EMAIL_LOOK.md` (read it before Part 2; its build guard is binding). Three sessions, a
`/clear` between each. Every part starts with the plain-language UX summary (AGENCY_RULES) and ends with no commit until
the owner says so.

**Already done, do not redo:** ask 9 (the results email's two FieldLogicHQ promotions) was built on its own on
2026-11-28, guard `tests/unit/tournament-results-email-no-promotion.test.ts`.

## ⚖ Owner call before Part 1: a Tournament Plus event with no colours of its own

Found while writing this prompt, after the rulings. The drawing's tab 1 said such an event's emails stay **plain**. But
its page does not wear the plain card: `resolveTournamentLook` returns `source: 'plain'` (`lib/tournament-look.ts:99-108`,
preset `'platform'`) and `publicFrameRolesOf` (`lib/public-frame.ts:42-50`) gives that a real band in FieldLogicHQ's
navy (#1E3A8A) with the event's logo or initials; only a free event (`source: 'neutral'`) gets the near-black band with
no mark. So ask 1 ("the page's band exactly") and tab 1 disagree for this one case.
- **A (recommended): follow the page.** The email band is the page's navy band with the event's name and logo or
  initials. Ask 1 is the rule; the inbox matches the page the coach already saw; a paid event's name and logo lead.
- **B:** the plain card (the drawing's tab 1 wording), so only an event with colours of its own gets a band.
**RULED 2026-11-28: A, the page's navy band** (owner: "go with the navy band"). Part 1 step 1 and its test build A.

## What already ships (do not rebuild)

- **The look rule:** `resolveTournamentLook(org, tournament)` (`lib/tournament-look.ts:92-134`): the plan gate
  (`advanced_tournament_branding`, else `neutral`), the club layer (`module_public_site`), the club's
  `tournamentLookPolicy` (`club_default` / `always_club`), the logo order (the tournament's, else the club's; a
  Tournament Plus event its own only). `publicFrameRolesOf` turns it into the band's colours. **Call these; restate
  nothing.**
- **The email band:** `clubBand` (`lib/email-club-identity.ts:89-120`) over `clubColourRoles` (the same pale-colour guard
  as the page band), the lime-like accent dropped, a logo only when it is an https PNG/JPEG on our storage with a known
  size (`isEmailableLogoUrl`), else the initials. `clubBandHtml` / `clubEmailBody` / `warmEmailDocument(inner, club)` in
  `lib/email-envelope-warm.ts:197-277`; the plain card is `warmEmailDocument(inner)` (= `wrap()` in `lib/email.ts:265`).
- **Sender and replies:** `familySenderName` (`email-club-identity.ts:135`, "{Org} via FieldLogicHQ", 48-character cap,
  format characters stripped); `sendEmail(to, subject, html, { fromName, replyTo, kind, orgId })` (`lib/email.ts:136`).
  The tournament's contact, with the organizer's "Communication with coaches" switch applied:
  `resolveTournamentContactEmail(tournamentId, fallback, 'coach')` (`lib/db.ts:1855`); the organizer's public contact:
  `clubPublicContact(orgId)` (`lib/club-email-context.ts:105`).
- **A face for system mail:** `systemMailFace(org)` (`lib/club-email-context.ts:159-171`), the pattern (never throws; a
  face that cannot be read is a plainer email, never a missed one). The logo-size read is inside `clubEmailFacts`.
- **Customisable templates:** `sendTransactionalEmail` (`lib/platform-email-templates.ts:218`) renders through
  `renderResolvedEmail` with an optional `family` face (`FamilyTemplateFace`, which also adds the family account-notice
  footnote — tournament mail must NOT get that footnote).

## The census (2026-11-28; re-check each line before changing it)

**Wear the band (asks 1, 3): the 14 emails to a team** — registration received and waitlist (`register/route.ts:732,745`
→ `email.ts:357, 589`); team registered (`admin/teams/route.ts:400`, `import/commit/route.ts:428` → `email.ts:389`);
invitation to claim (`admin/teams/route.ts:386`, `resend-access/route.ts:70` → `email.ts:431`); accepted
(`admin/teams/route.ts:685` raw `sendEmail` → `email.ts:544`; bulk `registrations/bulk/route.ts:168` through
`sendTransactionalEmail`); not accepted (`admin/teams:703`, `bulk:181` → `email.ts:612`); payment recorded
(`team-payment-notices.ts:45`, `bulk:194` → `email.ts:626`); payment reminder (`payment-reminders/route.ts:220` →
`email.ts:696`); announcement (`communications/route.ts:365` → `email.ts:675`); schedule published
(`schedule-publish/route.ts:187` → `email.ts:1628`); game-day reminder (`schedule-publish:269`, resync
`game-day-reminders.ts:115` → `email.ts:871`, sent by **`sendMarketingEmail`** in `lib/email-sender.ts:94`, which
defaults its own From to hello@ and sets Reply-To to the FieldLogicHQ contact at `:205`); results final
(`admin/tournaments/route.ts:227` → `email.ts:819`, through `sendTransactionalEmail`); coach access reminder
(`resend-access:87` → `email.ts:794`); chat sign-up reminder (`chat/remind-signups/route.ts:207`, same builder).
**Move to the event's look (ask 2): the 4 team-fee emails** — receipt, refund, pay link, new pay link
(`lib/online-payment-receipt.ts:149, 209, 254, 340`), today on `systemMailFace(org)`. The league payment receipt in the
same file (`:113`) is house league: **untouched**.
**Stay plain (ask 3):** the new registration alert (`email.ts:460`), staff notices (`lib/notify.ts:99,375`), the card
dispute emails (`lib/online-dispute-email.ts:25,50`).

## Part 1 — One face, the envelope, the team-fee emails

1. **`tournamentMailFace(org, tournament)`**, server-only, beside `systemMailFace` (never throws; null → the plain card
   with today's From): the look from `resolveTournamentLook`; `neutral` (free) → **no band**; otherwise the band facts
   for `clubBand` from the look's preset/primary/accent and logo (size read as `clubEmailFacts` does), the **band's name
   = the tournament's name** (ask 4), and the organizer's name kept apart for the foot. `plain` (Tournament Plus, no
   colours) gets the page's navy band with its logo or initials (ruled A, above). `sendOpts` on **every plan, free
   included** (asks 5–7): `fromName: familySenderName(org.name)` (never the tournament's name);
   `replyTo: resolveTournamentContactEmail(t.id, null, 'coach') ?? clubPublicContact(org.id) ?? null` — **the switch
   matters: when "Communication with coaches" is off, a reply must not reveal the tournament's contact**, so it falls to
   the public contact or none.
2. **The envelope names the organizer in the foot, not the band's name** (ask 4): today `platformLineHtml(band.name)`
   uses the band's name, which for a tournament would read "the software Winter Warmup 2027 uses". Give the facts an
   optional organizer name the foot reads, defaulting to the band's name, so **every club family email renders byte for
   byte as today** (a test pins three of them).
3. **A secondary button** `warmEmailButtonSecondary` (white, the olive edge, ink text, the same table-cell build as
   `warmEmailButton` so Outlook desktop draws it) for ask 11.
4. **Ask 2:** the four team-fee emails take `tournamentMailFace` instead of `systemMailFace(org)`; keep their reply line
   true to the new Reply-To.
5. Tests: the face per case (club `club_default` with own colours → its colours; `always_club` → the club's; Tournament
   Plus own colours; Tournament Plus none → the navy band (#1E3A8A) with its logo or initials; free → no band but `sendOpts` set); the pale gold #F2D16B →
   fill kept, near-black name, #806F39 rule (the drawing's values); a WebP logo → the tournament's initials; the switch
   off → public contact or none; family emails unchanged; a face read that fails → the plain card, still sent.
6. `/simplify` (a second face beside `systemMailFace`), then `/review`.

**Part 1 built on dev 2026-11-28** (steps 1–6 done; `/simplify` and `/review` run, one review fix applied; commit at the
owner's word — check `git log` for it before Part 2 starts). What Part 2 builds on:
- `tournamentMailFace(org, tournament)` in `lib/club-email-context.ts`: `org` is an `Organization` (the look rule's
  fields), `tournament` needs its look fields **plus `logoAspect`, `id`, `name`** (a `Tournament` from `mapTournament`
  has them all). It returns a `MailFace` (`club` null on a free event; `contact` = the address the Reply-To keeps;
  `sendOpts` = From + Reply-To). `SystemMailFace` is now `MailFace & { club: ClubEmailFacts }`, built through the same
  private `mailFace()` — so one type takes either face.
- The logo: the tournament's own logo is sized by its stored `logo_aspect` (no fetch); the club's logo file by the
  club's remembered size; any other logo with no stored shape → the initials. There is NO second logo-size memory.
- `warmEmailButtonSecondary(label, href)` in `lib/email-envelope-warm.ts`, unused until Part 2 step 4.
- `tournamentBandFacts(look, names, logoSize)` (pure, `lib/email-club-identity.ts`) and `ClubEmailFacts.organizerName`
  (the foot's name; absent → the band's name).
- Guard: `tests/unit/tournament-email-look-face.test.ts` (extend it, don't fork it).
- ⚖ Owner call open from Part 1's `/review` (not blocking Part 2): with "Communication with coaches" on, the fee
  emails name the tournament's contact to whoever paid, which can be a staff member's own login address
  (`resolveTournamentContactEmail` prefers the contact member's account email over the typed one). As ruled (ask 7);
  recommendation: keep. The reply-line words around it are Part 3's.

## Part 2 — The 14 team emails

1. Each builder in the census takes the face's band (`wrap(content, club)` or the builder's own document call) and each
   send passes `face.sendOpts`. One face read per send or per batch, never per recipient.
2. **`sendTransactionalEmail`** (bulk accept, bulk decline, results final) takes a tournament face that sets the band and
   `sendOpts` and adds **no** family footnote; a customised template wears it too. ⚠ Its family path takes the From
   from `family.face.club.name` (`platform-email-templates.ts` ~253) and the reply from `familyContact`: on a tournament
   face `club.name` is the TOURNAMENT, so the new option must send with the face's own `sendOpts` (Part 1 built
   `MailFace` in `club-email-context.ts`, which both faces satisfy, for exactly this), never re-derive From from the band.
   The same trap in `lib/family-email.ts` (~171) and the builders in `lib/email.ts` that word "Sent by {club}", the pay-to
   line and "the club" from `face.club.name` (~900, ~1101, ~1174, ~1221; Part 1 `/review`): a tournament face names the
   organizer from `org.name`, never from the band.
3. **`sendMarketingEmail`** (the game-day reminder): the face's From name and Reply-To, so its replies reach the
   organizer, not FieldLogicHQ. Do not change what it does for our own marketing.
4. **One lime per email (ask 11):** in every tournament team email with two lime buttons (the accepted email's Pay now
   + dashboard; census the rest with a grep for `warmEmailButton(` per builder), the second becomes secondary.
5. **The staff three stay plain** (ask 3); a test asserts they take no face.
6. **A long name (ask 10)** wraps in full: no truncation anywhere in the band; a test with the drawing's 77-character
   name. The subject lines are unchanged.
7. **The `/legal` build guard** (`CASL_TOURNAMENT_EMAIL_LOOK.md` Recommendation 3), over every tournament team email's
   rendered output built from fixed sample words: no FieldLogicHQ plan name or price from `lib/plan-config.ts`, none of
   pricing, trial, upgrade, sign up, discount, offer, "try FieldLogicHQ", "learn more", "get started", and no link to our
   marketing site or `/pricing`; the From name exactly `familySenderName(org.name)`; the foot exactly "Sent through
   FieldLogicHQ, the software {Organizer} uses." with no link. (The Announcement's organizer-typed body is excluded, as
   the coach group email's guard excludes its body.)
8. **The dev email preview** (`app/dev/email-preview/page.tsx`) gains the drawing's cases (club, own colours, free, pale
   gold, long name) for the walk.
9. `/simplify`, then `/review`.

**Part 2 built on dev 2026-11-28, committed with Part 1** (steps 1–9 done; `/simplify` applied, `/review` found one HIGH
and it is fixed; the four calls below ruled and built; check `git log` for the commit). What Part 3 builds on:
- Every team email in the census takes the band (`builder(p, face?.club)`, `wrap(content, club)`) and its From/Reply-To
  (`...face?.sendOpts`, or `tournament: face` on `sendTransactionalEmail`, whose `TransactionalFace` union refuses
  `family` + `tournament` together). `sendMarketingEmail` takes `fromName`/`replyTo` (absent → ours, as before); both senders
  build From through `fromHeaderFor` (`lib/email-club-identity.ts`).
- `tournamentMailFaceFor(tournamentId, org?)` (`lib/club-email-context.ts`) for a send that holds only an id. ⚠ It reads
  the owner from the row's `org_id`: `Tournament.organizationId` is mapped from a column the table does not have, so it
  is never set (the HIGH `/review` caught — registration and a single game edit's reminders were going out plain). A
  caller's `org` is worn only when it IS the owner. `getOrganizationByIdForServer` (`lib/server-organizations.ts`).
- The face is read once per send or batch, and not on a run that sends nothing (schedule publish with both emails off,
  no results recipients, no announcement recipients, game-day reminders off).
- Guard: `tests/unit/tournament-email-look-face.test.ts` now renders all 13 builders (16 cases) through the suite's TS
  loader — band, one lime, the long name, the `/legal` build guard (no plan, price, offer, sign-up wording, only allowed
  links, the exact unlinked foot) — pins each send site's band + From/Reply-To, and RUNS `tournamentMailFaceFor` against
  a row shaped like the real table.
- ⚖ **Part 2's four calls, RULED 2026-11-28 as recommended and built the same day** (owner: "yes to all 4
  recommendations, fix them now, then commit"):
  1. **A team's bank-debit emails** (debit started, returned, reversed; `lib/bank-debit-email.ts`, the team branch) wear
     the event's look through `tournamentMailFace`, as the four card-fee emails do (the census had missed them). A
     house-league family's keep the club's.
  2. **Names are escaped** in the five builders that printed them raw (`manualTeamRegistrationHtml`, `acceptanceHtml`,
     `rejectionHtml`, `paymentConfirmationHtml`, `schedulePublishedHtml`, and the contact address in the accepted and
     declined emails' mailto): a team name from the public form never reaches an inbox as HTML.
  3. **The announcement's "Questions? Contact …" honours "Communication with coaches"**: the reply address, else the
     tournament's coach-facing contact, else none (it printed the raw `contact_email` with the switch off).
  4. **The body names the address a reply reaches** wherever a team email prints a contact (accepted, declined, the bulk
     pair, the game-day reminder, the announcement): `face.contact`, else the route's old contact. Left for Part 3's
     reply line: with no tournament contact AND no public contact, the body still names the owner's address while a
     reply lands at our sending address.
  - Noted, no change: scheduled game-day reminders keep the From/Reply-To they were queued with until the next reschedule
    (as their body contact always did).

## Part 3 — The reply line, the words, the close

1. **The event's settings** (`app/[orgSlug]/admin/tournaments/settings/event/page.tsx`, the Contact section, ~line
   1424): a quiet line under the contact that says where replies to the tournament's emails go — the contact itself
   when "Communication with coaches" is on ("Replies to your tournament's emails come here."), else the public contact
   or that replies reach no one. `/marketing` settles the off-switch words; `npm run check:spelling`.
2. `/legal` re-reads the build against its file (the trigger list: any offer line; the From moving to the tournament's
   name). `/docs`: the guides that describe tournament emails and the event's contact settings. `/design` on the built
   emails from the dev preview. Restart the dev server before the walk (shared modules changed).
3. **The owner walk** as a checkable artifact (20–50 steps, one action each, exact logins, fixture password
   `UATPassword2026!`): the dev email preview's cases on a phone and a computer, then one real send of each kind to an
   address the owner names (a club tournament, a Tournament Plus event, a free event), Reply pressed once, images
   blocked once. Fixtures: UAT Rep Club Invitational (`seed-club-fixture.mjs --tournament-sponsors`), the Tournament Plus
   org (`UAT_PLUS_ORG_SLUG`), the free org (`seed-tournament-sponsors-walk.mjs free`).
4. The board line, the plan's §9 row and the ledger entry in the same commit as the work (commit hashes, never
   "uncommitted").

**Part 3 built on dev 2026-11-29, in the commit that carries this note** (steps 1–4 done). What it did:
- ⚖ **Two owner rulings (2026-11-29, both as recommended):** (1) **replies follow the settings page.** The case Part 2 left
  was wider than one corner: with no contact member picked, the dropdown shows "{Owner} (owner)" and says "Defaults to the
  owner", yet the Reply-To skipped the owner (public contact, else our sending address) while accepted, declined and
  game-day bodies printed the owner (18 of 71 dev events). Now the Reply-To and `face.contact` are the chosen member, else
  the legacy typed address, else the owner, each shape-checked, with the switch applied (off → the public contact, else
  none). (2) **No contact → none printed:** the accepted and declined emails no longer fall back to FieldLogicHQ support
  (the declined one drops its button and its "reach out", /marketing's words).
- One chain for the emails and the page: `readTournamentContactChain` (`lib/db.ts`, which `resolveTournamentContactEmail`
  now composes unchanged) and `tournamentContactTarget` (`lib/club-email-context.ts`; the owner read only when needed, a
  failed owner read never displaces a chosen contact).
- The settings line (`EVENT_SETTINGS_WORDS.replyLine`, /marketing's words): the branding GET's `with=reply` returns the
  address the emails would use, the public contact and the legacy address, or nothing on any failed read (no line rather
  than a wrong one); the line names the address whenever it isn't the one the dropdown shows; "won't reach anyone" in the
  warn tone (/design). "Hidden everywhere" warning reworded.
- `/review` (4 lenses): 5 fixes applied (above). `/legal` re-read: `CASL_TOURNAMENT_EMAIL_LOOK.md` finding 6, no trigger
  fired. `/docs`: the tournaments guide (`team-emails-look-and-replies`, the contact paragraph, `faq-public-contact`; it
  pointed at a Contacts page that no longer exists). `/design`: the eight preview emails match the drawing.
- Walk §596: https://claude.ai/artifact/S18Aehdizp9V6bwdbDidNG; fixture `scripts/seed-tournament-email-look-walk.mjs`;
  the dev preview gained the two no-contact emails. **PASSED 38 of 38 on 2026-11-30** (owner paste-back).
- ⚖ Three calls from the hand-off, RULED 2026-11-29 as recommended (owner: "go with your recommendations on the three"):
  (1) a contact member who has left the organization stays the contact and keeps receiving replies: its own fix, routed to
  `/plan`, not built here (planned 2026-11-30, `TOURNAMENT_CONTACT_STANDING_PLAN.md`, which corrects the wording: removal
  clears the pick; the gap is a suspended or never-accepted contact); (2) the line says "won't reach you", never "won't reach anyone", because such replies land at
  FieldLogicHQ's sending address (which forwards to our inbox; the drawing called it a mailbox nobody reads) — the club
  family emails' own "won't reach anyone" line is not this work's; (3) the drawing's accepted email shows a Coaches Portal
  line the builder has not had since before this work: the drawing is wrong, no line added.
- Open, the owner's call when: one privacy-policy sentence for the next version (`/legal` finding 6).

## Out of scope (ruled or seen)

- The club's family emails (unchanged byte for byte), the house-league payment receipt, every staff email.
- The signed-in coach portal's post-event card (inside the coach's own account, not an email).
- Today's words: "🎉 Team Accepted!", title-case buttons (a `/marketing` pass of its own).
- Seen in the census, each its own fix: the one-team Accept and Decline ignore a customised template the bulk path
  honours; a game edit can schedule a game-day reminder for a free event that publishing never would.
- Link previews: the share images already wear the look (Stage 1a).
