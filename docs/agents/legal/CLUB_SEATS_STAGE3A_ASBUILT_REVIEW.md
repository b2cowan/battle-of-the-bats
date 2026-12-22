# Club seats Stage 3, Session 3A — the as-built re-read (owner rulings 2, 4 and 11, 2026-12-21)
**Last verified:** 2026-12-21
**Re-verify by:** Session 3B (the invite's "opens" lines, the Manage rows) and the next dated Privacy / Data Terms version; any
edit to `lib/club-people-scope.ts`, `lib/club-group-email-rules.ts` (`seatOf`) or `lib/families-emails-log.ts`
**Depends on facts:** `LEGAL_FACTS.md` § FieldLogicHQ's two privacy roles (service provider for club records); the served
`lib/legal-documents/{privacy,data-terms}/2026-12-21.md`
**Reads:** `CLUB_SEATS_STAGE3_SEATS_REVIEW.md` (MUSTs [1] to [6]). Working tree on `dev` (uncommitted), code read only: no test run,
no browser.

## Verdict
**Pass. No MUST-FIX, no published sentence made false, no new Privacy or Data Terms version.** One SHOULD-FIX (the "Replies come to
me" warning is missing when the club has no public contact), two SHOULD-WORDS for the next dated version, no owner question.

## MUST by MUST

**[1] People for a head of a level (ruling 2) — PASS.** The scope is one function, `peopleScopeOf` (`lib/club-people-scope.ts:32-59`):
a live role (`ended_at` null) on a rep team of the member's levels, joined rows counted by their root person, a limited member with
no levels reads no one (`:34`, `:40`). `requirePeople` computes it once per request and fails closed (`lib/club-people-auth.ts:37`).
All 16 routes under `app/api/admin/people/**` ask the gate; each either narrows or refuses:
- List: filtered, club-wide duplicate count zeroed (`people/route.ts:21`). Person: 404 outside scope, list narrowed
  (`[personId]/route.ts:24-31`). Held page (`[personId]/held/route.ts:21`), person's documents (`[personId]/documents/route.ts:25,35`).
- Documents tab and reminder email both read through `readLiveDocLines(..., scope)` (`lib/club-people-documents-server.ts:431`;
  `lib/club-people-email.ts:51`, options, count, preview and send all pass the scope). Document-type counts narrowed
  (`lib/club-document-types-server.ts:81-82`). Assignment warning filtered (`people/check/route.ts:38`).
- Export: audit line written first, "no line, no file", marked `scope: 'levels'` with a people count (`documents/export/route.ts:24`;
  `documents-server.ts:484`); the file is built from the narrowed tab.
- Saved files: `gate.files` (the Manage switch) and scope both asked, then `openDocumentFile`, which writes the audit line before
  making the one-hour link (`documents/[documentId]/file/route.ts:21-29`; `documents-server.ts:353`). A document outside the
  scope answers as gone (404).
- No delete for a level head: document, file and person DELETE refuse on `gate.scope` (`documents/[documentId]/route.ts:52,64`;
  `[personId]/route.ts:76`); `deletesInPeople` is false when limited (`lib/club-people-access.ts:32-34`).
- Document types owner and Admin only: `editsDocumentTypes` (`club-people-access.ts:38-40`), asked on create, change and delete
  (`document-types/route.ts:24`, `[typeId]/route.ts:20,37`). Import, merge, roles, settings, add a person and add a role refuse a
  level head. PATCH allows a level head the reminders switch only.
- `LIMIT_BARRED_*` no longer bars People or its files (`lib/member-access.ts:133-155`), so the scope is the only thing between a
  level head and the whole register. I found no People door that skips it.
- Known edges, as accepted at the drawing and confirmed in code: a coach in two levels shows all their documents to both heads;
  "last sent" (when, by whom, how many) comes from `lastPeopleSend` club-wide (`documents/route.ts:23`); role names and team labels
  on a person's page are the club's. None names a person outside the scope.
- Published words hold: Privacy `:124-127` and Data Terms `:101-103` ("opens only to the people you allow … each opening is
  recorded in your audit log").

**[2] Family send (rulings 4 and 11) — PASS.**
- Same send path: `sendFamilyEmailToClub` → `deliverFamilyEmail`; the shared allowance (`emailAllowance`) and the unsubscribe
  suppression (`world.suppressed`) are untouched (`lib/families-email.ts:226-229`).
- Counts, not names, for the website holder: `counts = lead || site` strips the list, last-sent, opted-out names and missed names
  (`families-email.ts:226-232, 276-282`); `audienceChoices({ everyOnly })` returns "Every family" and no team, season or list
  (`lib/families-audience.ts:381`); the log reader `{ scope: 'website' }` reads only `audience_kind = 'every'` with no season, never
  a one-family message, and `familyNamesShown` is false (`lib/families-emails-log.ts:194,200,210,223`); `readClubEmail` does not
  even select the family names for such a reader (`:303-306`); a stopped send is finished by "Every family" only and reports a count
  (`club-communications-log.ts:52`; `families-email.ts:589-593,697`).
- "Families from a list" refused: `familyKindAllowed` (`club-group-email-rules.ts:109-114`) is asked in the route and again in the
  send (`route.ts:46`; `families-email.ts:381`), so a `list`, team, season or one-family kind is 403 even if the holder also holds
  the Families book.
- Never board email: a website holder gets `any: false`, no coaches, no board (`club-group-email-rules.ts:152-157`), so the
  colleague reader returns nothing (`canReadSend` first line; `club-group-email-read.ts:132`).
- Who can send: the switch needs Communications on and the plan to carry Families (`club-communications-place.ts:77-79`); the
  Public site's own switch is not asked (as ruled). Never owner/admin by this door, never a limited member or a coach.
- Head of rep teams over every level (`runs_every_level`): decided in the membership read, never a coach, owner, admin or treasurer,
  only with Rep teams (`member-access.ts:73-76`; `lib/api-auth.ts:414`); the write refuses the key on a limited member
  (`members/[memberId]/route.ts:571-576`). `seatOf` makes them a lead over every level (`club-group-email-rules.ts:143-146`):
  replies to the club, counts not names, coach emails only to levels. `levelLogReaderFor` reads every team with a level
  (`families-emails-log.ts:174-176`). The 12-19 ruling's "any member manager can make an Admin" is unchanged.

**"Who can read this" line — PASS (as-built words).** Under the window's existing line ("The club's owner and admins can read this
in Communications and see who it reached. League admins and registrars can read it too when it reaches house-league families or
coaches.") a second line shows when the audience is every family and the sender is not a lead:
**"Anyone with Website and announcements can read an every-family email there too, and sees how many families it reached, not
who."** (`lib/club-group-email-words.ts:206`; `EmailFamiliesWindow.tsx:402-403`). True of the code (the holder also needs
Communications, which the line does not say; it over-states, never under-states).

**"Replies come to me" warning — PASS when the club has a public contact; SHOULD-FIX when it has none.** The row's sub-line reads
**"{address}, your own address, goes to every family who replies."** (`club-group-email-words.ts:209`; `ReplyParts.tsx:62`), shown
before Send for a website holder (`EmailFamiliesWindow.tsx:407`, `meSeen={site}`). **Gap:** `ReplyChoice` returns nothing when the
club has no public contact (`ReplyParts.tsx:52`), the send then defaults to the sender's own address, and the volunteer sees no
warning. Only the sample envelope's "Reply to this email to reach {name}." shows, which names nobody's address. This was the pre-drawing
SHOULD ("the window says so before Send"). Fix: when `site` and no club contact, show the same sentence as a plain hint. Route to
`/plan`. Not a MUST: the address is the sender's own and they chose to send; it is not CASL or Privacy exposure.
**Built in the same session (2026-12-21):** the family window now shows the same sentence as a plain hint for a Website and
announcements sender when the club has no public contact (`EmailFamiliesWindow.tsx`, beside the reply choice).

**[3] Two-step status — PASS.** `GET /api/admin/members` builds the two-step field only when the viewer is owner or admin
(`app/api/admin/members/route.ts:51-54,157`); `members/[memberId]/two-step` refuses every other role (`:34`); the `[memberId]` GET
and PATCH answers carry none. A member manager below Admin therefore sees no field at all. Matches Privacy `:285` ("owners and admins
(no other role)"). The Manage dialog only draws what the list gives it.

## Ruling 4, photos — PASS
`lib/club-photos-access.ts` is unchanged: recording an answer is owner or Admin (`:23-24`) and the route 404s any other (`club-photos-route.ts:25`);
reading is `news_photos`. Nothing ties `website_announcements` to `news_photos`, so a website holder reads the families' photo
answers by name only if the club also gave News and photos. That matches Privacy `:328` and Data Terms `:220` ("the people the
club allows to manage its news and photos"). **3B must say so on the invite's "opens" line** (a family record under a seat that A1
called "no family records"). The same switch also lets that holder write the Public site's pages, notice and trophy case
(`lib/public-site-access.ts`), never the address, the on/off switch or the listing; the club answers for what it publishes (Terms
`:33-35`).

## Published sentences
- **Privacy `:241-243`** ("Only the club's people the club has allowed to use Communications can read it, and what each can read
  depends on their role: someone who runs one program sees only the emails that reached that program's people, and an email to
  the board can be read only by …"): **still true.** The holder is allowed to use Communications, reads every-family emails only,
  never a board email; the every-level lead reads the emails that reached the levels they run.
- **Privacy `:238-240`** (family last names kept): true; the holder and every lead never see them.
- **Privacy `:124-127`, Data Terms `:101-103`, `:97`:** true.
- **Privacy `:285`:** true. **Privacy `:328`, Data Terms `:220`:** true.
- **No new Privacy or Data Terms version is needed** (the pre-drawing condition, "if the MUSTs hold", is met).

## Should-words for the next dated version (not a defect, no notice)
1. Privacy `:241-243`: one clause naming the new reader, e.g. "someone the club gives Website and announcements can also read the
   club's every-family emails, as counts". Today the sentence is true but does not describe this reader.
2. The window's line could say "with Communications on" (precision only).

## Owner questions
None. (The reply warning is a build fix. If the owner would rather refuse a website holder's send when the club has no public contact,
as a lead's is refused, that is a stricter option; the flexible default, warn and let them send, is the recommendation.)

## Lawyer's eye needed?
No. Nothing here turns on a disputed reading of the law.
