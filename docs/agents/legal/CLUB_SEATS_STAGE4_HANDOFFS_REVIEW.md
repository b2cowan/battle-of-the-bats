# Club seats Stage 4 — Hand-offs (legal check AFTER the owner's rulings, BEFORE the build)
**Last verified:** 2026-12-23 (reasoned from the topic files named below and the 2026-12-21 published texts; the drawing's `ASKS`
read in `docs/projects/active/CLUB_SEATS_STAGE4_DRAWING.html`; `lib/league-time-handoff.ts` and the dictionary row for
`league_season_time_asks` opened for the pattern being copied. No statute re-read: nothing here turns on a changed provision;
CASL s. 1(2), s. 6 as recorded in `CASL_COACH_GROUP_EMAIL.md` and `CLUB_COMMUNICATIONS_STAGE1.md`)
**Re-verify by:** the as-built read of Stage 4 (code), any edit to the next dated Privacy / Data Terms version, the first Québec club
**Depends on facts:** `LEGAL_FACTS.md` § FieldLogicHQ's two privacy roles, § Consent and email mechanics; published
`lib/legal-documents/{terms,data-terms,privacy}/2026-12-21.md`

## Question(s) this answers
The owner ruled all 14 asks of the Stage 4 drawing as recommended (2026-12-23). Does the stage touch the privacy policy or Data
Terms (a new stored record of who asked for which page; staff names shown to other staff; the owner named on walls; the "Tell
families it's open" card and the every-family email under CASL), make any published sentence false, and what must the build carry?

## Finding
**No gate, no new Privacy / Data Terms / Terms version needed to ship, if the MUSTs below hold.** Every published text defers
in-club access to the club (Terms :33-35; Data Terms :17, :97 "limited to the people you authorize"; Privacy :33, :373 "The club
controls which of its people can see which records"), and in-club boundaries are product features, not privacy commitments
(`IN_CLUB_VISIBILITY_PROMISES.md`). The exposure is the usual one: a published sentence a build makes false, and a record kept
without a clock. Checked against the published words:

- **A stored "who asked for which page" record.** New kind of staff-account information, but low sensitivity (a person, a fixed page
  name, a date; no message, no family data), held for the club's own staff, never public. The precedent is house league's Ask for
  time (`league_season_time_asks`, mig 486), which shipped with no policy sentence. Privacy :570 already says an in-app note is kept
  until the person deletes it or the account or club goes, and "can hold a name"; the notices fit that sentence. Recommend one
  clarifying sentence in the NEXT dated version (SHOULD 1), not a version of its own.
- **Staff names shown to other staff** (the asker's name on the owner's card and notice; the owner's name on a wall): inside one club,
  to signed-in members of that club, on pages that already name people (the Manage list). The same class as today's wall sentence
  "Morgan Ashby (owner) can give a staff member access". Fine.
- **The Audit log.** Privacy §3 promises records of changes to roles and access. An ask is not a change, so no line is owed; giving
  access already writes one. `AUDIT_LOG_SCOPE_WORDING.md`'s trigger does not fire (no new kind appears on that screen).
- **The two-step status sentence (Privacy :285)** is not touched: no new screen shows it.
- **CASL.** The ask and the "access given" notice are in-app, no offer, no price, no link beyond the page: not commercial electronic
  messages. No email is added. The every-family email is the club's own message through the shipped window (club envelope, the
  club's unsubscribe, the opt-out suppression, "Sent by {club}", the shared 3-in-24-hours allowance; `CLUB_COMMUNICATIONS_STAGE1.md`
  finding 7). The card only opens that window and composes nothing, so our position does not change. Honest flag: a "registration is
  open" email to families is the kind a regulator could read as a club's commercial message, and the card makes sending one more
  likely; the consent basis for it is the club's (LEGAL_FACTS: sign-up records an opt-out, not an express opt-in). That is why MUST 11
  keeps the card from describing or pre-writing the email.
- **Children's information.** No wall, ask, notice or card holds a child's name or any family record. The Families wall names the
  owner as the one who can look a family up, and does NOT list other Families holders (that would tell a reader who can read
  children's records; ruled, and right).

## MUSTs (the build rules)
**The ask record and its notices (asks 1 to 4, 14)**
1. **A table of its own, server-only** (RLS on, no policies, nothing to `anon` or `authenticated`; never columns on a readable
   table). It holds only: org, asker, the wall (a fixed key from a list in code, or a team for the rep-side ask), and when. **No
   message, no reason field, no free text, no IP, no device, no family or child data.**
2. **The words are fixed.** A notice or card says the asker's name, the page's fixed name (and, rep-side, the team and the time as
   already shown on the booking line), nothing typed by anyone. Registered like `house_league_time_asked`: **bell only, email copy
   off by default, and a plain line on the phone** (`lib/phone-alert-words.ts`: a notice that names a person never puts the name in
   an app alert).
3. **The server decides who may ask.** The ask route refuses any wall not in the "access can be switched on for this person" list
   (Families, Registrations and the rest of the green rows), and refuses the closed-on-purpose walls (level head's Families,
   Accounting, Members, Sponsorships; Settings, Plan & billing, Audit log) even if a request is crafted by hand. Hiding the button
   is not the guard.
4. **Who is told and who sees.** Owners and `manage_members` holders (field time: owners and Fields-and-permits holders), decided on
   the server, never the asker. The asker sees only their own button state ("Asked Dec 23."). No list of asks anywhere else.
5. **A clock for every state.** The row is deleted when access is given (by switch or by a role that opens the page), when the
   asker is removed from the club, when their account closes, and when the organization is deleted. Leave it clears the card and
   every notice at once; the only remnant is what the 7-day rule needs (asker, wall, `asked_at`), swept at 7 days. Readers also
   require "still a member" and "still a wall" (house league's rule), so a stale row never shows. The new asker column is
   classified in `lib/account-close-plan.ts` as **delete** (not `blank`: an ask with no asker means nothing) and in the dictionary.
6. **The 7-day rule is enforced on the server** the way Ask for time does it (insert, then update only where `asked_at` is 7 days
   old), per asker and wall; per team for the rep-side ask. No Audit log line for an ask.
7. **The words promise only what is true.** "The owners and people who manage members see it", never "will answer", "is
   reviewing" or a time. Leave it tells no one and the words never imply a refusal was sent. The "access given" notice names the
   page, not who gave it.

**Walls and pages (asks 5 to 9, 13)**
8. **The owner is named only on signed-in, same-club pages**, from the club's own membership; never on a public or unauthenticated
   surface. A wall or footer names the OWNER, then roles ("people who also open Registrations"); never another named person, and
   never who holds Families.
9. **The tournament wall (ask 13) is decided on the server:** for someone who can't run tournaments nothing of the tournament
   renders (no tournament, team or coach name, no contact) beyond the wall and the way back; the API's refusal stays.
10. **Owed to the club shows totals only:** the band, one row per team, one row per live house league season. No per-player or
    per-family row, no payer name. A treasurer's house league row opens that season's Money page (their read-only door today),
    never Registrations or Families. Figures come from the readers the band already uses.

**Tell families it's open (asks 10, 11)**
11. **The email row opens the existing every-family window and composes nothing:** no pre-filled subject, body or recipients; the
    sender path, unsubscribe, suppression and allowance unchanged. The card never calls the email a promotion, never promises its
    content, and the window's existing lines stay.
12. **The tick is derived, not stored:** the date of the latest every-family email after registration opened, nothing else (no
    subject, count or names). The website volunteer's card shows no more (that seat reads counts, not names; Stage 3 MUST). No
    per-person "hide" or "dismissed" record (none ruled).
13. **The website volunteer's card shows only what the public season page shows once registration is open** (season name, open
    dates): no sign-up counts, names or fees, and it exists only while registration is open. House league only (ask 11); rep tryouts
    get their own check when drawn.

**Words**
14. **The /marketing pass (ask 12) goes through `/legal` for every sentence that names a person, a seat, who can see, or what an
    email is** before it is built; the closed-on-purpose sentences state a fact (who can help), never a promise.

## SHOULDs
1. **One sentence in the NEXT dated Privacy version** (§4 or §9): when someone asks the club for access to a page, we keep who
   asked, which page and when, until it is answered or they leave, and the owner and people who manage members can see it. Minor
   under §13, no notice email. Say the same in Data Terms §11 only if the next version opens it anyway.
2. A cap on asks per person per day across all walls, so one account cannot fill the owners' bell (the 7-day rule is per wall).
3. The as-built re-read (code) before the walk: ask route refusals, the clearing paths and the close-my-account census.
4. A note on the card's email row (not in the email) that the club chooses what to send and to whom it may send it, if /marketing
   can say it plainly; the exposure is the club's.

## What the product does today
`league_season_time_asks` (mig 486): server-only, one row per season, `asked_at`, `asked_by` (SET NULL; `blank` in
`lib/account-close-plan.ts:228`), updated only after 7 days, deleted when time is given; the owner's card says "by its league
admin", not a name. The notice kind `house_league_time_asked` is bell only (`lib/notification-labels.ts`), and `phone-alert-words.ts`
gives a notice that can name a person a plain line. Stage 4 copies this shape, with two differences the MUSTs cover: the asker's
name IS shown to the answerers, and there is an outer state ("Leave it").

## Recommendation
Go to `/marketing` for the words, then the build. No Privacy, Data Terms or Terms version for Stage 4; one sentence rides the next
dated version. No blocking owner question. Optional owner call: whether an ask nobody answers ever ages out (ruled "no expiry"; it
dies with the person's membership and with the wall, and Privacy :570 already says notes have no end date today).

## Sources
- Published documents, read 2026-12-23: `lib/legal-documents/privacy/2026-12-21.md` (:33, :285, :373, :570), `data-terms/2026-12-21.md`,
  `terms/2026-12-21.md` (:33-35).
- `CLUB_SEATS_STAGE3_SEATS_REVIEW.md`; `CLUB_COMMUNICATIONS_STAGE1.md` (finding 7); `IN_CLUB_VISIBILITY_PROMISES.md`;
  `AUDIT_LOG_SCOPE_WORDING.md`; `CASL_COACH_GROUP_EMAIL.md` (CASL s. 1(2), s. 6 as recorded there, not re-researched).
- Code opened: `lib/league-time-handoff.ts`, `lib/account-close-plan.ts:228`, `lib/phone-alert-words.ts` header.

## Lawyer's eye needed?
No gate. Optional: the consent basis for a club's "registration is open" email to its families (the club's exposure, not ours;
MUST 11 keeps us from writing it for them).

## Addendum 2026-12-25 — Ask for this time (4B), as re-ruled
**Re-ruled (owner, 2026-12-25):** anyone who can add to a team's schedule and can't give field time gets the button, on both the
"hasn't given" line and the blocked line; once in 7 days per TEAM. **Read:** the build plan as described to this review; no 4B code
read. Published texts: `2026-12-21` (no sentence mentions field time).

**Verdict: pass with the MUSTs below. No published sentence is made false; no new Privacy, Data Terms or Terms version.** No email
by default, no offer: not a commercial electronic message.

**MUST 1 is amended for this ask.** The row may also hold what was asked for: venue id, facility id, start, end, number of dates.
They are values about a field, not about a family or a child, and the answerers can't act without them. Conditions: ids,
timestamps and a whole number only (no typed text, no labels stored from the browser); the server checks that the place belongs to
the club and that the time is not already the team's.

**MUSTs for 4B (beside 1 to 7 and 14)**
- A1. The server decides who may ask: can add to this team's schedule AND can't give field time. Hiding the button is not the guard.
- A2. The Schedules list and the card are served only to owners, admins and Fields and permits holders (server gate; never to a
  member limited to some teams). This list is the one exception to MUST 4's "no list of asks anywhere else". The team's coaches get
  the date only: no name, no place.
- A3. On Leave it, clear the asker and what was asked (keep org, team, asked_at, left_at); delete the notices. The row means nothing
  after 7 days.
- A4. A new clock: once the last asked date has passed, the ask and its notices are cleared. A past time can't be given, so a card
  still asking for it would be untrue and the row would have no end.
- A5. The words match the clearing rule. If ANY time sent to the team clears the ask, say "until the club sends the team time",
  never "until someone gives it".
- A6. The after-sentence names admins (they see the card). A sentence about who sees a name must not leave a group out.
- A7. The Schedules wall's third sentence no longer says "your team's page" (false for a level head who coaches no team).
- A8. `asked_by` is classified **delete** in `lib/account-close-plan.ts` and the table is in the dictionary.

**SHOULD:** count these asks in the 5-a-day cap; confirm in the as-built read that the schedule notices coaches get when the club
sends time reach the asker (that is why there is no "given" notice).

**SHOULD 1 above, restated for the next dated Privacy version:** "When you ask your club for access to a page, or for field time
for a team, we keep who asked, what was asked for and when, until it is answered or cleared. The people at your club who can answer
it see your name. We may keep the date of the ask a little longer, so the same ask isn’t sent again right away." No notice email.

## Addendum 2026-12-30 — Tell families it's open (4C), as built

**Read:** the card, its rules and server reads, the Overview card, the `?new=families` door, migration 682 and the help additions.
**Verdict: pass.** MUSTs 8 and 11 to 14 hold, as do the words check's four conditions (finished seasons said as not included; the email
row and the volunteer's card decided on the server from the Communications switch and the plan; no volunteer's card with the public site
off; no invented closing date). The email row opens the existing window blank; sender, unsubscribe, suppression and allowance are
unchanged. Nothing new is stored about a person (one timestamp on the season). No published sentence is made false; no new Privacy,
Data Terms or Terms version.

**Finding for the owner (predates 4C):** a club can email a finished season's families, from that season's screens or by picking the
season, and the send does not read the "may email me about future seasons" tick (`lib/families-audience.ts:31`; the form's line is at
`app/api/league/[orgSlug]/[seasonSlug]/register/route.ts:74`). Unsubscribes are still honoured. The card does not point there, and
"Every family" leaves finished seasons out. Whether a given email has a CASL consent basis is the club's question, but the product
records an answer and does not use it at send time. Owner call in the Stage 4 walk (ledger §739), not a 4C blocker. CASL
implied-consent periods were not re-researched.
**Owner answer 2026-12-30 (walk §739, call 3): keep as built for now.** The fix is on the ideas list by the
owner's word the same day (`docs/projects/IDEAS_BACKLOG.md`, "Emailing a finished season's families").
