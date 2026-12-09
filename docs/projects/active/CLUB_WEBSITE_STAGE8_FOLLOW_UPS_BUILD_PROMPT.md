# Club Website Stage 8 follow-ups — build prompt (champions, take-down, our own win, past names)

> Written 2026-12-08, after the nine asks were ruled all A and the owner set the order: **A, D, B, C**.
> **Six sessions, in this order**, each pasted into a fresh chat (`/clear` first):
> *"Read and follow docs/projects/active/CLUB_WEBSITE_STAGE8_FOLLOW_UPS_BUILD_PROMPT.md — Session N"*
>
> | Session | Phase | What it delivers |
> |---|---|---|
> | 1 | A · Champions | Past tournaments name the right champions |
> | 2 | D · Take-down, part 1 | The hold no club button can lift, the staff door, the record |
> | 3 | D · Take-down, part 2 | What the club reads; then the policy words and help |
> | 4 | B · Our own win | Link a finished team; the trophy case line |
> | 5 | C · Past names, part 1 | Each season's name, the rename window, club screens |
> | 6 | C · Past names, part 2 | Family, coach, News and trophy readers; help |
>
> **Sessions 2 and 3 go out together, and so do 5 and 6.** Half of either one is a broken promise on screen: a ten-day step
> the club is never told about, or a rename window whose "keeps the old name" is not yet true everywhere.

**Plan:** `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md`. Its **Rulings** section is what to build; read it first.
Status lives on the board (project `club-website`).
**The drawing is the spec for the look and the words:** `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_DRAWINGS.html`
(https://claude.ai/artifact/S2f5gQJ19ySR6JgK9saXCS). Tabs: 2 champions, 3 own win, 4 past names, 5 take-down, 6 ladder and
end state. The frames and their captions are drawn by the script at the foot of the file; **read the captions, they carry
rules the frames do not.** The shipped CSS and admin kit are the truth for styling.
Where this prompt and the plan differ, the plan wins. Where the plan or the drawing and the CODE differ, the code wins.
**Say so out loud before you build on a claim.**

## Start conditions (every session)

1. The nine rulings are ticked in the plan. If not, stop and tell the owner.
2. **Other sessions share this working copy and the `dev` branch.** Stage explicit paths only, and commit shared files (the
   plan, the board, the dictionary, `MANUAL_PROD_STEPS.json`, the ledger, the help files) through a private index
   (`reference_partial_commit_shared_tree.md` in auto-memory). Then check `git show --stat HEAD`. **No commit without the
   owner's word. No Co-Authored-By line.**
3. **Dev server:** check for a healthy one before starting. Start only with `npm run dev`, with network access, and verify as
   AGENTS.md says. Restart once near hand-off when the session added files or a migration.
4. **Product Manager UX summary before any code:** what a visitor, a club admin, a coach, a family and our staff see and do
   differently after THIS session, plus the session's plan.
5. **Production is counts and schema only.** Fixtures, probes and walks run on dev.
6. **A migration:** run `/db` on the shape first; take the next free number (618 when this was written; `ls
   supabase/migrations`); apply to dev only on the owner's word; same unit of work = `DATA_DICTIONARY.md`,
   `npm run refresh:snapshots`, a `MANUAL_PROD_STEPS.json` entry. Edit that JSON as text. Production gets the migration
   before the code (and the trophy case's own, 609–616, first).

## Every session closes with

- `/simplify` where a new pattern appeared, then `/review`.
- `/design` at 390 and 1280 against the drawing; `npm run check:layout -- --changed`.
- `/legal` on what changed (report; apply or record each finding). Its pre-drawing flags are in the plan under "Reviews
  heard"; they are not written up in `docs/agents/legal/`, so record the review there this time.
- `/marketing` for any customer word the drawing does not already give; `npm run check:spelling`.
- `/docs` for a changed flow (**except Session 2**, and see Session 3 on when take-down may be mentioned at all).
- A walk handed to the owner, not marked passed: one action per step, exact logins (`UATPassword2026!`), a Copy-summary
  button.
- Records: tick the plan's tasks, replace the board line, add the Owner QA Ledger entry.

## Not in this work

Correcting a record already sealed · offering a lower tier's winner to the trophy case · refusing a name a club types again
(the check warns; a repeat is a new request) · any plan gate · any AI-written text · naming a child by our own doing · the
coach Settings "Past seasons · Season Review" link (a side finding, its own chore) · rewriting a club's words (we take the
whole item down).

---

## Session 1 — A · The right champions (rulings A1, A2; drawing tab 2)

**Goal.** One rule for who won, the live Champions page's own: every division and tier, a grand final counts, a tie crowns
nobody.

**Why first.** Two finished production tournaments each have two or more champions and **must not be sealed until this is
live** (a seal keeps one, for good).

**What is wrong today** (check each line before building): `app/api/admin/seal-tournament/route.ts` takes the first `FIN`
final in any division and gives a tie to the home team (`>=`); it copies coach name and email into the snapshot and ignores
failed reads; the snapshot has no bracket id or label. `app/[orgSlug]/tournaments/page.tsx` sends `champion: null` for a
finished, unsealed tournament. A phone shows no champion line there at all.

**Build.**
1. Migration: champions on the sealed record, written once at seal (empty = a record sealed before this). Keep bracket id
   and label in the snapshot. Starting shape is `/db`'s, in the plan.
2. Sealing derives with `lib/champions.ts` (`deriveTierChampions`). Unapproved scores do not count. A failed read refuses the
   seal. Stop copying coach name and email.
3. **The seal window** lists division, tier and who will be recorded, and names each gap with its reason ("No champion · the
   final is tied"; the unapproved-score line on the drawing). Sealing stays allowed (A2).
4. **Past tournaments list (A1):** one champion as today; two or three named, one line each, beside their divisions; four or
   more read "8 champions" and the row opens the page that names them (the Champions page, or the sealed record). A finished,
   unsealed row fills Division, Champion, Teams and Games, using the Champions page's own gate (standings shown, every
   division published, every playoff finished); otherwise dashes. Never read `champions_crowned_at` as the result.
5. **Phone:** a label and a value per line, no dotted separators.
6. **Sealed record page:** one champion card each, as the live Champions page shows them. An old record keeps today's
   two-name card. A final decided by forfeit is listed in playoff results and counts in pool standings.
7. Help: the sealing articles in `lib/help-content/tournaments.tsx`.

**Guards.** Two tiers give two champions, before and after sealing · a tie crowns nobody · GF/GF2 resolves · a forfeit final
is listed · the snapshot holds no coach email · a failed read seals nothing · one source for "who won" (no second rule).

---

## Session 2 — D · Take-down, part 1: the hold, the staff door, the record (rulings D1, D2; drawing tab 5)

**Goal.** Our staff can take a News post or a trophy off a club's site, and nothing the club can press brings it back.

**What is true today:** staff can take off a photo and switch off an Instagram post (club record › Access; two steps, ten
days, urgent, platform audit log). Follow those windows. Nothing can take down a News post's words or a trophy. The
database's own put-back would undo a take-down; removing a trophy and adding it again, and "Also post it in News", are ways
round it.

**Build.**
1. Migration (`/db` first): a staff hold on News posts (held = never on the site) and on trophy rows (held = always hidden),
   and one request record (told → taken off → put back) that survives deletion and **never copies the words, the parent's
   name or the child's name**: which item, the dates, which staff member. **The database refuses a put-back on a held item,
   not only the app.** The automatic win step skips a held post.
2. **One staff door**, "Take a News post or trophy off the club's site", beside the photo and Instagram doors. Step 1 tells
   the club (which item, when the parent wrote, Why with the drawn hint; drafts, taken-down posts and hidden trophies listed
   below); "This can't wait" tells and takes off in one press. Step 2 is refused until ten days after. "Already off the
   site" when the club acted. Put it back is staff only, with a Why.
3. The step 1 window reminds staff to **email the club's owner by hand** (D2). The product sends nothing.
4. If the club edited the name out, staff leave the item up. Staff also check linked items: a trophy's story post and any
   draft of it.
5. Public: a taken-down post shows the words that already ship, with no reason; a trophy row disappears and counts update.
   Clear cached News at once (`forgetClubNews`).
6. Close every way round: the club's put-back and publish, remove-then-add of a held trophy, "Also post it in News".

**Guards.** No club role can lift a hold through any route or database function · a held item is on no public read, count,
home row or share image · the record holds no free copy of the words.

**Walk note:** the staff console asks for a sign-in code, so these windows were drawn from the shipped windows' code, not
captured. The owner walks them.

---

## Session 3 — D · Take-down, part 2: what the club reads (D1, D2; drawing tab 5)

**Build.**
1. **During the ten days:** the notice on the club's News tab or Trophy case tab and in the item's window, and the "A name to
   take out by {date}" chip on the row. Words as drawn.
2. **After:** the News row reads "Taken down by FieldLogicHQ, at a parent's request"; the window says what the drawing says.
   The club can **edit or delete**; there is no "Put it back" and no "Post"; it asks support by email. A removed trophy we
   were holding is not offered to the club again. A win the site wrote cannot be reworded, but its own line can be cleared
   while held.
3. `lib/club-news-desk.ts` labels some take-down reasons "automatic" (search `W.automatic`). A staff reason must never read
   that way.

**Then, and only once the tool works:** `/legal` writes one dated policy version's sentence for News and trophies together
(it may also carry the 12-month coach-answer retention sentence, if it is the next version). **Publishing it needs the
owner's go**, and it must never be served ahead of the tool. **No help article mentions the step before that version.**

**Guards.** A held item offers the club no publish or put-back control · no staff reason renders as automatic.

---

## Session 4 — B · Our own team's win (rulings B1, B2; drawing tab 3)

**Goal.** A host club can say, after the fact, "that winner was ours".

**What is true today:** a finished tournament's records are read only, so "Link to a rep team" is not there at all. The link
route has no status check of its own.

**⚖ The 2026-07-22 ruling (linking is passive, no match prompts) is narrowed by exactly one line** (B1). Nothing guesses,
matches or asks about a team. Do not widen it. Update the route comment that states the old rule.

**Build.**
1. On a finished tournament the team record's pencil returns and **opens only Rep team**. Every other field stays locked, and
   the server refuses a coach name or email change on a finished event (the head coach can still do that today).
2. **The confirm (B2)**, before a late link: "Link only if this was your own team. The coaching staff of {team} will be able
   to open this registration, including the coach's name and email. If a player roster came with it, they'll see that too,
   with birth dates and notes." The drawing shows it for finished tournaments only; do not add it to a running one without
   asking.
3. An entry with money recorded stays refused: "This entry can't be linked", with "Add to the trophy case" by hand.
4. Once linked, when that team's result is offered: "Its championship is waiting in your trophy case, under To approve."
5. **The trophy case line (B1):** one per finished tournament with champions, only once they are public, only for clubs with
   rep teams; names no team or person; "Open its teams" and "Dismiss"; Dismiss clears it for the whole club; no email, no bell.
6. Link and unlink are recorded in the change log.
7. **⚠ The drawing and plan said "no database". That looks wrong:** a dismissal needs a home, and
   `club_trophy_offer_skips` (mig 612) requires a division AND a team. Confirm with `/db`; expect a small migration.

**Settle before code and say which way:** whether the line goes once any team from that tournament is linked, and how far
back it looks (the shipped offers look back 365 days; recommended: the same).

**Keep:** `/legal` MUST 16 (a result is offered only to the club the winner is linked to);
`tests/unit/our-team-one-answer-guard.test.ts`.

---

## Session 5 — C · Past names, part 1 (rulings C1–C3; drawing tab 4)

**⛔ Ask the owner this before code (it was never one of the nine asks).** Drawing tab 4's caption says the public trophy
case's "By team" would keep a renamed team as ONE team. That reverses the ruling of 2026-12-07 (Stage 8C): "one team is one
SAVED name inside its saved age group; a renamed team reads as two" (`lib/club-trophies-public-rules.ts`).
**Recommended: keep the 12-07 ruling.** Imported past wins are tied to a team record only when their name matches a current
team (`lib/club-trophies-desk.ts`, the import's `byName`), and typed ones are not tied at all, so grouping by the record
would join some of a team's years and not others. **Build the ruling unless the owner changes it.**

**Build.**
1. Migration (`/db` first): a team name on each season (empty = the current name), stamped with the old name on closed
   seasons at rename; a spelling fix changes only empty or matching seasons; reopening keeps the stamp. Backfill can only use
   the club change log's `renamedFrom`; renames it did not record cannot be recovered.
2. **The club's Team details:** the name reads, with a **Rename** button (today the field saves as you type).
3. **The rename window**, as drawn: the new name; "Name for the {running} Season" with both choices always shown; the line
   naming what closed seasons keep; the box "Also change past seasons that show {old name}" with its spelling-mistake note
   (trophies and tournament entries keep the name they were entered with). The running season comes ticked by the door: new
   name from the team page, old name from Start next season (C2).
4. **Start next season (C2):** the name stays read only; "The team keeps its name. Rename it. The {year} Season stays
   {name} unless you choose otherwise."
5. **A coach who runs their own team gets the same window** (`rename_team_workspace`, mig 517).
6. **C3:** the club's page for a past season shows "Team name that season" with **Change**. ⚠ Do not add a Change to the
   Coaches Portal's closed-season page without asking: the ruled drawing shows the club's page, and that page is one-page
   and read only by rule.
7. Club › Rep teams › Past seasons: the heading is today's name, each season reads "Played as {name}".

**Guards.** Closed seasons never change unless the box is ticked · `tests/unit/settings-names-and-addresses.test.ts` ·
`tests/unit/coach-history-endpoint-guard.test.ts` if a route learns a season.

---

## Session 6 — C · Past names, part 2: every other reader

**Build.** Find **every** past-season reader first (about twenty; delegate the census, then open the lines), and list them
for the owner. From the drawing: the child's record, the family record and its export, the family season recap, the keepsake
card, Season Wrapped and its share picture, award certificates, a closed season's printouts, News headlines and "Filed
under". Live screens, pickers and this season's money keep today's name. A trophy keeps the name it was saved with. Then help.

**Owner to check by eye:** production has one finished rep season, and a coach portal rename leaves no record of an old name.

**Guards.** After a rename, a closed season reads the old name on every listed surface; the running season reads what was
chosen.

---

## Done means

- A two-tier tournament shows both champions before and after sealing; a tie names nobody.
- Only our staff can restore a post or trophy we took down, and the club was told what happened and what it can do.
- A club can link a finished team of its own after reading what that opens; nothing ever suggests which team.
- A renamed team's closed seasons read the old name wherever that season is read.
