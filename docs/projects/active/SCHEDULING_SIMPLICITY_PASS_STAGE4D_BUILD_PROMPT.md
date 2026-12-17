# Scheduling simplicity pass — build prompt, stage 4d: house league practice changes wait in Changes to send

**Paste into a fresh chat:** "Execute docs/projects/active/SCHEDULING_SIMPLICITY_PASS_STAGE4D_BUILD_PROMPT.md"

**The go:** on 2026-12-12 the owner saw the stage 4d drawing, ruled **all ten calls as recommended** and asked for this
prompt ("i agree all as recommended … get me the prompt to start the 4d build"). That is the go to build **4d-1 (words) and
4d-2 (one door) as one session**. 4d-3 (the club's practice changes wait too) is **not** built: call 8 was ruled "leave it".
Stages 6 and 7 still have no go.

**Plans of record, read before anything else:**
- [SCHEDULING_SIMPLICITY_PASS_PLAN.md](../archive/SCHEDULING_SIMPLICITY_PASS_PLAN.md): **§6c (findings and the ten calls as ruled, binding)**,
  §5 stage 4 row, §8, §9.
- **Drawing (binding):** https://claude.ai/artifact/T4F5gQhoPkgQdcM9YJw9MP, source
  [SCHEDULING_SIMPLICITY_PASS_STAGE4D_DRAWINGS.html](SCHEDULING_SIMPLICITY_PASS_STAGE4D_DRAWINGS.html). Tab 1 answers the four
  code questions with file and line; tabs A to E are the windows (real screenshots, sample rows and words put in through the
  browser); the **Words** tab is the working list of every sentence; tab G is the cut. The capture scripts are in `.probe/s4d/`
  (`cap.mjs` feeds sample replies to the real window and blocks every write: a good start for the walk's own checks).
- **/legal's review:** [HOUSE_LEAGUE_PRACTICES_ONE_DOOR_REVIEW.md](../../agents/legal/HOUSE_LEAGUE_PRACTICES_ONE_DOOR_REVIEW.md)
  (one MUST applied in the drawing; three build conditions below).
- Ledger §663 (the rulings) and [SCHEDULING_SIMPLICITY_PASS_STAGE4_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_STAGE4_BUILD_PROMPT.md)
  (4c: the house league practice Put it back this stage builds on).

One session, in a fresh chat. It **opens with a short product-manager summary before any code** (what a league admin sees and
does differently, what a family receives instead of two emails, who sees what).

## What every session here keeps to

- **The rulings are settled.** A ruling the code makes impossible is an owner question: stop, say what you found, give a
  recommendation (the flexible option unless there is a stated reason). **Disagree out loud**, and **argue from the code**:
  every `file:line` below was read on 2026-12-12 by the drawing session or its helpers; open each before you build on it.
- **One shared working copy.** Other sessions commit on `dev` while you work. Stage explicit paths; check whose hunks are in a
  shared file (the board JSON, the plan, the ledger, `lib/help-content/*`, the dictionary) before staging; **ask the owner
  before any commit**. No commit footer naming an assistant.
- **No production rows**, counts and schema only. **No migration** (ruled: two email-history lines per combined send is the
  price of none). If the build finds one is needed after all, **stop and ask**.
- **Words.** Times only through `formatTime()` / `formatTimeRange()`. Possessives only through `possessive()` ("Blues’",
  "U10 Parts’"). One spelling everywhere (`npm run check:spelling`). One lime button per window. A foot sentence sits at the
  LEFT of a KitDialog foot. Practice rows keep the shipped game rows' grammar ("team · day: what changed"); add no new joins.
- **Standing legal conditions on every family-notice sentence:** "N families registered on these teams are notified …" (house
  league says *registered*, never *connected*), never "will", "delivered" or "everyone"; name team, day, time and place at most,
  never a child, a coach, a reason or money. House league notices stay on the service sender.
- Dev server: start nothing; it is running. New files mean a restart before the owner's browser test (AGENTS.md); do it once,
  at hand-off. (Seen on 2026-12-12: an unrelated "archives availability check failed" error box on every dev page load; it is
  not this stage, leave it.)

## What people see and do differently

- **A league admin** who cancels, puts back or moves a house league practice reads, in the question or the edit form,
  **"Nobody is notified yet. It waits in Changes to send, along with any game changes."** The change then waits in the
  division's **Changes to send**, below the game changes, counted in the same pill and the same "Send 4 changes" button. A practice
  row has **no Undo**; one line under the practice rows says **"Change a practice back and its row goes."**
- **One Send** emails each family **once**: each child's games part, then their practices part, in today's words, under
  **"Schedule changed for Blues and Reds"** (one team: "Blues’ schedule changed"). A family with only game changes or only
  practice changes keeps today's subject. Coaches' copies carry practice changes too.
- **"Tell the families their practice times"** stays only for a team's **first** practice email (every date). Its change
  window, "Tell the families about the changes", and its line "10 families who were told will get the change." are gone.
- **Families** stop getting a second email for practice changes.

## The rulings this builds (plan §6c, all as recommended)

1. **Practice changes join Changes to send.** Read them from the existing told snapshot (`league_team_practices_told` vs
   `readPracticesNow`, `lib/league-practice-tell-server.ts:58-107`; `tellStateOf`, `teamChange`, `changeLines`,
   `lib/league-practice-tell.ts:54-231`). A team counts when it has been told before and its state is `changed`, has
   registered families, and sits in a division whose teams are published. Never a second definition of "what changed".
2. **No Undo on a practice row.** The admin changes the practice back (Put it back, the pencil); the row goes by itself because
   the snapshot matches again. No per-practice change record.
3. **One email per family, no migration.** One press claims the games through the existing send
   (`league_division_changes_send`, `lib/league-game-changes-server.ts:99-115`; `sendChangesAndTell`,
   `lib/league-schedule-mail.ts:375-383`) **and** the practice teams through the existing practice send (`tellFamilies`,
   `league-practice-tell-server.ts:396-421`, restricted to `changed` teams), each with its own "the window saw exactly this"
   refusal. Then one email per household built from both builders' parts (`scheduleEmailWords`, `lib/league-schedule-email.ts:88-113`;
   `practiceTimesEmailWords`, `league-practice-tell.ts:285-300`), and each household's rows marked in **both** row tables (the
   practice one is what moves a team's told snapshot forward, mig 415:363-386). The season's email history shows a games line
   and a practices line for that press (ruled). **Never half-sent:** find an order and a recovery so that a refusal of either
   claim, or a failure between them, never leaves a family claimed and silently unsent (the existing "Send again" path for a
   notice with missed families is the place to look). If that cannot be done without a migration, stop and ask.
4. **The first practice email stays its own reminder.** `readTellReminders` (`league-practice-tell-server.ts:591-609`) and the
   Tell window count and list only `untold` teams; the change window and its words retire (`changeTitle`, `changeStatement`, the
   "will get" line at `league-practice-tell.ts:379-382`). A household with a child on an untold team and one on a changed team can
   still get two emails (first email and changes); that is accepted.
5. **A practice change is not held back** from coaches' pages or anything else: it shows at once, as today. The header line keeps
   "the old games".
6. **The coaches' copy carries practice changes** (`copyCoaches`, `league-schedule-mail.ts:350-369`), team lines only, never a child.
7. **The door shows whenever something waits:** game changes once the schedule is published (as today), practice changes once a
   team has had its first email, **even on a draft game schedule** (the pill today is `canManage && divPublishing ? held : 0`,
   `app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx:976-977`, `1127-1131`). On a draft schedule there is no
   publish line, so nothing says "the old games".
8. **The club's own Send the changes is left as it is** (it emails house league practice changes at once and refreshes the told
   snapshot, `refreshToldAfterClubSend`, `league-practice-tell-server.ts:92-107`). Nothing waits from it on the practice side.
9. **What counts is house league's own rule** (day, start, end, place with the side of a field, cancel, put back, added, removed;
   upcoming only; never notes). Name it beside §6b's coach rule in a comment; do not merge them.
10. **"published" stays the word for teams.**

**One correction to the drawing, found writing this prompt:** tab B drew a practice put back after families heard it was off as
"…: back on". The snapshot cannot tell that apart from an added practice (a cancelled practice is simply absent from it), and
today's practice email already says "Added:" for it. Build the row as **"…: added"**, matching the email. If the build finds a
cheap, honest way to say "back on" in both places, bring it to the owner as a question rather than building it.

## The build, in order

1. **The words first, and `/legal` before they go into code** for anything that differs from the drawing's Words tab. Strings
   live beside their kin (`lib/league-practice-time.ts:768-824` for the practice questions, `lib/league-schedule-words.ts:70-181`
   for Changes to send and the game email, `lib/league-practice-tell.ts:307-409` for the reminder). From the Words tab:
   - Cancel practice and Put practice back questions (the older modal; the sentence sits in its body as 4c left it,
     `schedule/page.tsx:164-246`): "Nobody is notified yet. It waits in Changes to send, along with any game changes."
   - The edit form, a hint line under Notes (`components/admin/kit/club/league/practices/PracticeFormWindow.tsx`): "Nobody is
     notified yet. A new day, time or place waits in Changes to send, along with any game changes."
   - Edge variants in those places: a team never sent its first email, "No practice change is sent for Blues. Its families haven’t
     been sent their practice times yet."; teams not published, "U10 Parts’ teams aren’t published yet, so no family is notified.";
     no registered family, "No family is registered on Blues yet, so no family is notified."; registered but none with an email,
     "No family on Blues has an email address on file, so no family is notified."
   - The foot: "18 families registered on these teams are notified, one email each. The 4 teams’ coaches get a copy. Doesn’t count
     toward today’s 3." and the one-family form "1 family registered on this team is notified, one email." **/legal build
     conditions:** the family count is every household that gets either part; the coaches' count names only teams whose coaches
     really get a copy; a practice's notes never reach a row or the email.
   - The email: subject "Schedule changed for …" / "{Team}’s schedule changed" only when a household has both kinds; the link reads
     **"See the games schedule →"** whenever the email has practice lines (/legal MUST: families have no page that shows practices,
     `lib/club-schedule-league-words.ts:176`).
   - The neighbours /legal named, reworded in the same change: "You’ll choose whether to tell those families next", the reminder's
     `everyoneFoot`, the coach page's "They haven’t been sent these times yet." (`COACH_TOLD_WORDS`, `league-practice-tell.ts:435-450`).
2. **The read:** the Changes to send GET (`app/api/admin/house-league/seasons/[seasonId]/schedule/changes/route.ts:38-99`) returns
   practice rows beside the games (per team: its rows and added groups from `teamChange`, its family count, the team name), and the
   schedule read's count includes them (`schedulePublishing`, `lib/league-schedule-summary-server.ts:26-44`, counts games only and
   only for published divisions: the practice count must reach a draft-schedule division too). The household note counts practice
   changes.
3. **The window** (`components/admin/kit/club/league/schedule/ChangesToSendWindow.tsx`): practice rows after the game rows, no
   Undo, the one line under them, Send counting every row, the sample ("See their email") reading the combined words.
4. **The send** (ruling 3), the coaches' copy (ruling 6), and the reminder trimmed to first emails (ruling 4).
5. **Help** through `/docs`: `lib/help-content/house-league.tsx` around 898-900 ("Who is told": add the pencil, and say the change
   waits in Changes to send) and around 1563; any article that names "Tell the families about the changes".

## Tests

- A practice cancelled then put back before sending leaves no row and no count (it replaces 4c's "the reminder picks up a
  put-back" test, which moves here).
- A moved practice, a cancelled one, an added series, a notes-only edit (no row), a side-of-field move (a row), a past date (no row).
- A team never told stays in the reminder and never appears in Changes to send; a told team never returns to the reminder.
- One press with games and practices: one email per household with both parts, rows marked in both tables, the snapshot moved,
  two history lines; a refusal of either claim leaves nothing silently claimed.
- The door on a draft game schedule with a practice change waiting; no door when nothing waits.
- The foot's counts follow the /legal conditions; no notes in a row or the email; the link label with and without practice lines.

## Walk, checks and records

- **Phone first-class.** Every changed window at 390 px. `npm run check:layout -- --changed` (or `--only=` the house league schedule
  screens) before the commit.
- **Run `/design` on the built windows** against the drawing; apply its fixes; report what it changed.
- **`/simplify`** is worth offering (a new combined sender beside two old ones is the duplication risk). Offer **`/review`** once at
  the end. `npm run verify:changed` and `npm run typecheck` (shared modules touched).
- **Built words back to `/legal`.**
- **Walk.** A walk fixture on dev, re-runnable, on `uat-rep-club`: a published division with registered families on at least two
  teams (one household with children on two teams), practices whose families were already told, one team never told, and a game
  ready to move. Publish a checkable walk (Claude Artifact, 20 to 50 boxes, one action per step, a Copy summary button, exact
  logins: league admin `uat-club-league-admin@uat-rep-club.local`, password `UATPassword2026!`, `http://localhost:3000`). It
  proves, at 1440 and 390: the question and edit-form sentences; a practice row appearing and going when changed back; the count;
  one Send; the never-told team staying in the reminder; the draft-schedule door. **How it proves "sent":** house league family
  emails are logged in the season's own email history (Email families), so the walk reads the two lines there; say plainly what it
  cannot check (the inbox itself). Next free ledger number: grep the ledger (§664 or later). Open the walk in the owner's browser.
- **Records**, in the same commit as the work, replacing old text, never adding: the plan (§5 row, §6c "built"), the **board line**
  (`docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`, hand-formatted, never re-stringify), ledger §663 (built) and the walk's
  entry, and the Claude memory note. **Ask before committing.** Anything the owner rules on the way goes in as ruled.

## Done when

- A house league practice change on a told team waits in Changes to send with the games, counted, without Undo, and goes by itself
  when changed back; a never-told team stays in the first-email reminder; the change window is gone.
- One Send emails each household once, games then practices, rows marked and the snapshot moved, coaches copied, never half-sent.
- Every sentence matches the Words tab or was read again by `/legal`; `/design`, `check:layout`, `verify:changed` and `typecheck`
  pass (or the failure is named and is another session's); the walk is published and opened; plan, board and ledger say so.

## Out of scope

The club's own Send the changes (call 8), Undo on a practice row, holding a practice change back from coaches' pages, one history
line per send (each needs a migration or was ruled out), rep family notices and their logging, "Changed since sent" after an undo,
the older house league cancel modal (recorded drift), the practice email's "Was:" line repeating what did not change (recorded by
/design; a family-read change needs its own ask), any plan gate or money figure, stages 6 and 7. Record, do not build.

## Progress

- [ ] PM summary given
- [ ] Words in place (Words tab), anything new read by `/legal` first
- [ ] Practice rows read from the told snapshot; count reaches a draft-schedule division
- [ ] Window: rows, no Undo, the line, Send counts every row, the combined sample
- [ ] One press sends both, one email per household, both row tables marked, never half-sent
- [ ] Coaches' copy carries practices; reminder trimmed to first emails; change window retired
- [ ] Tests added; 4c's put-back test moved
- [ ] `/docs`, `/design`, layout check, `verify:changed`, `typecheck`
- [ ] Built words back to `/legal`
- [ ] Walk fixture seeded on dev, re-runnable; walk published and opened
- [ ] Plan, board, ledger, memory written (commit asked, not assumed)
