# Team Structure — build prompt, Stage 2b: email a level

**Rulings:** Stage 0 ask **k** (2026-12-03): "a level" is an email audience for the club and for that level's own lead
(own level only): the families of players on the level's teams this season, and those teams' coaches, **as two sends**, as
the club (family envelope, the club's unsubscribe, replies to the club), no addresses shown. Stage 2 gate ask **x**
(2026-12-04) split it out of 2a; ask **af** (2026-12-04): one email allowance for the whole club, shared with leads; a
lead's window says how many the club has sent. Ask **l**: no Families book for a lead; the in-club promise stands.
All ruled A. The owner asked for this prompt on 2026-12-04 after walk §624 passed; as with 2a's, **that is the go for this
build, Stage 2b.**
**Plan of record:** [TEAM_STRUCTURE_PLAN.md](TEAM_STRUCTURE_PLAN.md) (§7 k, l, x, af; the Stage 2a record, which built the
"runs a level" fact this stage stands on). **PM brief:** [TEAM_STRUCTURE_PM_BRIEF.md](TEAM_STRUCTURE_PM_BRIEF.md).
**Drawing (binding as far as it goes):** https://claude.ai/artifact/AE3jjHuf7HcgGLzouB7MAk, tab 5 "Email a level"
(source `.probe/team-structure-s2/body.html`, the section `data-panel="email"`; do not read the built 800 KB file).
**/legal:** [TEAM_STRUCTURE_STAGE2_LEVEL_LEADS_REVIEW.md](../../agents/legal/TEAM_STRUCTURE_STAGE2_LEVEL_LEADS_REVIEW.md)
(its table of five conditions, rows 1 to 3, are this stage's build rules; its "re-verify by" names THIS prompt).

## What every session here keeps to

- **Settled rulings are not re-asked.** Something the code makes impossible, or something this prompt could not know, is
  an owner question: stop and say what you found, with a recommendation. The three calls below are the second kind.
- **Argue from the code.** Lines marked ✔ were opened on 2026-12-04; the rest came from a survey and are leads. Open each
  one you build on first. If the code disagrees with this prompt, say so before building.
- **The server is the guard.** Which level a lead may email, and who is in it, is decided on the server on every send and
  every preview, never from the page. A hidden button is a courtesy.
- **One spelling:** "level", "age group", "label"; the product says "You run Select". `npm run check:spelling`.
- **Every new sentence goes through `/marketing`.** The drawing's words are placeholders; use the existing family-email
  words file's voice (`lib/families-words.ts`) and add to it rather than a second words file.
- **One shared working copy.** Stage explicit paths; ask the owner before any commit. The working tree already holds
  Stage 2a's call-5 change (`club_team_added`, uncommitted) and other sessions' files; do not sweep them in.
- **Schema = dictionary, same unit of work** if `/db` says a column is needed (see build step 3). Dev only; production gets
  it with the promote, before the code.
- **No production rows.** Counts and schema only.
- **Records in the same commit as the work:** the board line (`team-structure`, replace its text), the plan's Stage 2b
  record, the help articles, the walk's QA ledger entry. **Re-read this file before you publish or hand off.**

---

## Session — Stage 2b build

### What the person sees and does differently (for the owner; update it if the build changes anything)

**An owner or admin** opens New email › Email families and finds a new row, **A level**, beside Some rep teams: pick a level
and it says "Families of 115 players on the level's teams this season". The same families as ticking every team in the
level by hand, each family once, opted-out families skipped, an empty level says so and has no Send. The "Copy each team's
head coach" box stays. Email coaches gains **A level's coaches** ("10 coaches on the level's teams").

**Someone who runs a level** (Milton's VP of Select) finds **Communications** in their sidebar and phone bar. New email
offers only **Select's families** and **Select's coaches**: no audience to choose, no other level, no "Every family", no
list. Under the message sits one line, "The club has sent 1 of its 3 emails in the last 24 hours." (the club's one
allowance, shared with the owner and the other leads). Their list shows what went to their level, with counts, never
a family's name or address. Someone who only **looks** gets no Communications. Nobody ever sees an address.

**Families** get one email from the club, from the club's usual address, with the club's unsubscribe, replying to the
club, exactly as today's family email. **The owner** finds each level send in the Communications list, by whoever sent it, and in
the existing "families emailed" row of Members › Audit log.

### Three calls the owner rules BEFORE building (each with a recommendation; ask them in one message, first)

1. **Does running a level open Communications by itself, or does the club also have to give the person Communications?**
   Today a person's Communications switch (`module_communications`, ruling 11 ask 5: "off = no group email from any
   screen") is the club's deliberate yes, and a limited member is refused every email door (✔
   `lib/club-communications-place.ts:44-46` `emailSwitchOn`; `lib/club-group-email-rules.ts:45` `seatOf`). The drawing says
   "opens for someone who runs a level" and does not say which. **Recommend: both** — they run the level AND hold the
   Communications switch in Manage member (Communications is not in the barred list, so it can be granted to a limited
   member). It keeps ask 5's promise that an owner who turned email off for someone has turned it off, and it costs the
   club one tick. The alternative (running a level implies it) is simpler for the club but makes "Look only → Run" the
   moment someone can email 115 families, with no separate yes.
2. **What does a lead read in the Communications list?** The drawing is silent; legal §2c's rule is "each seat reads only
   what its role needs". **Recommend:** the sends to their own level(s), by anyone (so the VP sees that the owner
   already emailed Select this morning), shown as date, who, subject, counts. No family names, even the last names
   an owner sees (the lead has no Families book, ask l).
3. **A lead's coach email and the allowance.** Ask af shares ONE allowance between the club and leads. Today that is the
   family send (3 per rolling 24 hours, club bucket) — survey: coach and board mail has no daily cap, only a 60-second
   repeat guard (`lib/club-group-email.ts:10`, unverified). **Recommend:** the level's coaches email stays outside the
   allowance, as coach email is today; only the families send spends from it. Say so in the lead's window.

### What to build

1. **The level as a family audience, resolved on the server.** Add a `level` scope (`{ kind: 'level', levelId }`) to
   `parseScope` (✔ `lib/families-audience.ts:96-118`, which today knows `every`, `list`, `teams` and the `season_*` kinds).
   On the server turn it into the `teams` scope over that level's **live, non-archived teams** and reuse the audience
   function untouched (survey: `familyAudience` / `loadFamilyAudience`, `lib/families-audience.ts:234-296`,
   `lib/families-read.ts`; its `teams` scope already means guardians of players with a CURRENT roster row this season, no
   call-ups, verified co-guardians, opted-out counted not sent, the sender dropped). **Legal condition 2: the level
   audience is the `teams` audience over the level's teams, nothing wider.** No second recipient query. The browser sends
   the level and the `expected` count; the server re-counts and refuses with the existing 409 `changed` if it differs
   (survey: `lib/families-email.ts:294-314`). A level with no one to send to is a 400 the window words, not an empty send.
   Level and team come from `rep_teams.group_id` (survey; nothing in the family-email code reads it today).
2. **The lead's door.** One new rule, written once, beside `club-team-access` (✔ `runsSomeLevel`,
   `lib/club-team-access.ts:43-46`, is its start): *"may this member email this level?"* = owner or admin with the Families
   plan (today's club door, ✔ `familyDoor`, `lib/club-communications-place.ts:49-54`), **or** a limited member who RUNS that
   level, holds the Communications switch (call 1) and the plan carries Rep teams. Asked by the family route's GET
   (preview) and POST (send and resend) and by the colleague route. ⚠ **The empty-limit trap:** use `runsSomeLevel`'s own
   test (a limit row exists AND the run fact is true), never "`repGroupIds` is empty"; zero scope rows reads as EVERY level
   elsewhere in the product. The level a lead sends to must be in their own limit, **rechecked on every request** (legal
   condition 3); a level id not theirs is a 403 that does not confirm the level exists. A lead is refused every other
   family scope (`every`, `teams`, `list`, `season_*`) and every one-family send. The place's door (`opensCommunications`,
   `familyReader`, `seatOf`) learns a lead as a fourth kind of seat, not a widening of owner/admin.
3. **Sending, logging, the allowance.** Family mail goes only through the shared sender (survey:
   `sendFamilyEmailBatch`, `lib/family-email.ts:227`; ✔ legal condition 1: per-address envelope, suppression across a
   person's addresses, unsubscribe, reply-to the club's public contact, refused when there is none). It spends from the
   club's bucket (a null season, survey `family_email_claim`, migration 385: 3 per rolling 24 hours, a repeat inside 60
   seconds refused, a send that reached nobody refunds itself). The window reads the count the existing allowance read
   gives (`emailAllowance`, survey `lib/families-email.ts:139-149`). **Record the level on the send.** Recommended with no
   migration: store it as the `teams` kind with the team ids and a label that names the level; a lead's list (call 2) is
   then "sends whose teams are all in my levels". If `/db` says the stored kind or label cannot carry that, add a
   column the right way (migration on dev, dictionary, snapshots) and say so. The existing `families_emailed` audit row
   (counts only, no words, no addresses) is written for a lead's send too, with the level named.
4. **A level's coaches (the second send).** Today's colleague mail has coach groups `coaches_all`, `rep_staff`, `rep_head`,
   `league_*`, `coaches_picked` (✔ `lib/club-group-email-rules.ts:56-77`) and refuses a limited member outright. Add one
   group, "a level's coaches" (`{ group: 'level_coaches', levelId }`): the head and assistant coaches of the level's live
   teams (as `rep_staff` resolves them, sender dropped, each person once), offered to owner or admin with the Rep plan
   and to a lead for their own level only, rechecked on send. The colleague route's guard that a request holding family
   fields is not colleague mail (✔ `FAMILY_ONLY_FIELDS`, `:80`) stays, and the level id is a colleague field, never a
   family one. Coaches' names and roles appear in the record exactly as for today's coach sends.
5. **The windows.** Owner and admin: the A level row (with a level picker listing every level that has a team, the count
   beside each) in Email families, the A level's coaches row in Email coaches. Lead: Communications in both navs
   (desktop sidebar AND the phone bar and its More sheet), a landing that is not a surprise (they still land on Rep teams
   per 2a), New email with two fixed choices naming their level (one who runs two levels picks between those two), the
   allowance line, the empty-level wording with no Send. Draw from the shipped windows (`app/[orgSlug]/admin/club-emails/`,
   the family and colleague windows), never from the drawing's pixels; the drawing is a placeholder for words and rows.
6. **Manage member.** Communications must be offerable to a limited member (call 1) with the amber reason where it can't
   be (Look only). The Members row's "Runs Select" line may add "can email Select's families" only if it reads as one
   plain sentence; otherwise leave the row alone.
7. **Leaks to close for a lead, on the server:** the Communications list and its counts never return another level's sends
   or any family name; the preview returns a number, never a person; the sent-record detail for a lead's own send shows
   counts and the subject, never the recipient rows; the resend ("send to the families it missed") is the sender's own and
   follows the same level check.

### Tests and checks

Unit and guard tests: the new scope parses and nothing else widens; the level resolves to exactly the level's team ids
(archived and other-club and ungrouped teams excluded); an owner or admin may email any level, a lead only a level they
run, a look-only member, an unlimited Staff member, a treasurer and a lead without the Communications switch none; a
foreign or invented level id is refused; the empty-limit lead is refused; the allowance is shared (a lead's send moves the
owner's count); the 409 `changed` still fires; the level's coaches group resolves only the level's coaches and refuses a
family field; the lead's list holds only their level's sends and no family name; a send records its level. Update the
guards that pin "owner and admin only" for the club door and the colleague seats (search the tests for `familyDoor`,
`seatOf`, `requireClubFamilyEmail`). `npm run verify:changed`; `npm run typecheck` (shared modules, auth); `npm run check:spelling`.

### Not in this session

Anything in Communications beyond the level audience (no new email kinds, no scheduled or recurring sends, no Organization ›
Group email tab, which stays unbuilt by ruling). The level grid and one order everywhere (Stage 3). Public pages (Stage 4).
A Families book for a lead (ask l). The consent-IP chore and the Privacy Policy reword (separate, on TODO and the next policy version).
Production.

### Close

`/marketing` on every new sentence (record them in the plan's §10). `/simplify` (a fourth seat kind over two gates), then
`/review`. `/docs` for the help articles whose screens changed (Communications, New email, Manage member, Rep teams for a
lead). **`/legal` MUST run before hand-off:** re-read this build against its five conditions (envelope; guardians of this
season's rostered players only; the lead's level from their own limit, rechecked; no registration answers; every change
audited), against CASL (a lead sending as the club: sender identification and unsubscribe are the club's, unchanged), and
against what the new list shows a lead. Its prior finding: **no policy version** if this is the existing family send, with
the level named in the record; if the record now differs in any way, say so and draft nothing without the owner.
Restart the dev server (new files, shared modules). **A walk that sends must send only to addresses the owner controls:**
check how dev delivers family email first and never email a real-looking family address; family emails are unlogged in the
platform's account-email table, so prove "it went" from the Communications list and the route's answer, not from that
table. Write the walk as a checkable artifact with exact logins: owner `b2cowan+owner@gmail.com` (the Milton demo password)
and the dev lead Dana Whitfield `b2cowan+selectlead@gmail.com` (`UATPassword2026!`, a private window), on Milton Bats; Dana
is set to Run the teams (walk §624) and needs Communications granted in Manage member as the walk's first step (call 1).
Add its section to the QA ledger (next free number; never sort the section numbers). Replace the board line, add Stage
2b's record to the plan. Hand off in the owner's language and ask before committing. Prod: any migration goes with the
promote.

### Progress (tick as you go)

- [x] calls 1 to 3 ruled · [x] 1 level audience · [x] 2 the lead's door · [x] 3 sending, log, allowance · [x] 4 level's coaches
- [x] 5 windows · [x] 6 Manage member · [x] 7 leaks · [x] tests · [x] `/marketing` · [x] `/simplify` · [x] `/review` · [x] `/docs`
- [x] `/legal` · [x] walk + ledger (§628) · [x] board and plan — built and committed 4a75256df 2026-12-05; the record is the plan's Stage 2b entry.
