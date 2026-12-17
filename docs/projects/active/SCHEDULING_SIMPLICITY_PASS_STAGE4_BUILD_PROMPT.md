# Scheduling simplicity pass — build prompt, stage 4 (4a, 4b, 4c): one word per act, and who is told

**Paste into a fresh chat:** "Execute docs/projects/active/SCHEDULING_SIMPLICITY_PASS_STAGE4_BUILD_PROMPT.md"

**The go:** on 2026-12-10 the owner saw the Stage 4 drawing and said "looks good, go ahead with your recommendations", then
asked for this prompt. That rules all ten asks of the drawing **as recommended** (list below) and is the go for **4a, 4b
and 4c**. **4d (practices through the one door "Changes to send") has no go**: it is its own later stage with its own
drawing. Stages 6 and 7 have no go either.

**Plans of record, read before anything else:**
- [SCHEDULING_SIMPLICITY_PASS_PLAN.md](../archive/SCHEDULING_SIMPLICITY_PASS_PLAN.md): §2 (the model), §3 census items 4 and 8, §5
  stage 4, §6 asks 7 and 8, §8, §9.
- **Drawing (binding):** https://claude.ai/artifact/A6qTfAApgsTUag3ymhsUZy, source
  [SCHEDULING_SIMPLICITY_PASS_STAGE4_DRAWINGS.html](SCHEDULING_SIMPLICITY_PASS_STAGE4_DRAWINGS.html). Nine tabs; tab 6
  ("Every sentence") and tab 7 ("Stages") are the working lists. The pictures are real screenshots of the shipped windows
  with the proposed words patched into the live page; the "Show only what differs" view frames what changes.
- [SCHEDULING_SIMPLICITY_PASS_PM_BRIEF.md](../archive/SCHEDULING_SIMPLICITY_PASS_PM_BRIEF.md) and, for how earlier sessions ran and
  closed: [SCHEDULING_SIMPLICITY_PASS_STAGE5_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_STAGE5_BUILD_PROMPT.md).

One session, in a fresh chat. It builds 4a to 4c in one pass, obvious polish included (phone widths, empty and edge states),
and **opens with a short product-manager summary before any code** (what a coach, a league admin and a tournament director
see and do differently, the benefit, who sees what). Then it runs the **/legal read** and the **/marketing read** below
**before** the words and sentences go into code.

## What every session here keeps to

- **The rulings are settled.** A ruling the code makes impossible is an owner question: stop, say what you found, give a
  recommendation (the flexible option unless there is a stated reason). **Disagree out loud**, and **argue from the code**:
  every `file:line` below is a lead read on 2026-12-10; open it before you build on it.
- **One shared working copy.** Other sessions commit on `dev` while you work. Stage explicit paths; check whose hunks are in a
  shared file (the board JSON, the plan, the ledger, `lib/help-content/*`, the dictionary) before staging; **ask the owner
  before any commit**. No commit footer naming an assistant.
- **No production rows**, counts and schema only. **Expect no migration** (a cancelled house league practice is already a
  soft-cancel `status`). If one turns out to be needed, stop and ask.
- **Words.** Times only through `formatTime()` ("8:00 a.m."). One spelling everywhere (`npm run check:spelling`). **No dotted
  joins in a cell or list row.** One lime button per window. Before adding a word with a known variant, grep the other.
- **Standing legal conditions on every family-notice sentence (2026-12-04):** "N connected families are notified that …",
  never "will", "delivered" or "everyone"; name team, day, time and place at most, never a child, a coach, a reason or money;
  a money-back hand-back tells families only when the club accepts. **Built words go back to `/legal` before hand-off.**
- **A foot sentence sits at the LEFT of a KitDialog foot, never among the buttons** (a test guards it).
- **Plan gates, permit costs, bills and money figures do not move.** If a change would touch one, stop and say so.
- **Re-read this file before you publish or hand off.** Another session may have edited it.

---

## What people see and do differently

- **A tournament director** reads one word for each act in the game window: **Cancel this game**, **Put it back** (was
  "Reinstate game"), **Delete this game**. Deleting asks **"Delete this game?"** with a button **Delete** (was "Remove game?"
  and "Confirm"). Cancel and put back stay **one press with the Undo toast**.
- **A house league admin** reads **Put it back** (was "Put it back on") on a cancelled game, and a cancelled **practice now has
  Put it back** with the same three choices as Cancel (this practice only, this and all remaining, the entire series). The
  Cancel practice question says **"Families hear when you tell them their practice times."**
- **A coach** reads who is told, in the window, before pressing: **Hand back** ("12 connected families are notified that
  those practices are off."; with the money-back tick on, "…notified once the club accepts the practices back."), **Take
  back** ("…The club's schedulers are told, and 12 connected families are notified that they are on again."), and the **pencil
  edit** of a coach's own practice or game ("12 connected families are notified that it has changed."). Adding stays silent.
- **Families see nothing different.** No notice, email or family page is touched; the windows now say what already happens.

## The rulings this stage builds (drawing tab 9, all as recommended)

1. **One word to put a cancelled thing back:** "Put it back" everywhere. The coach side and club events already say it
   (shipped 2026-12-08); tournament and house league join. The rainout's "Put all N back" stays (same word, plural).
2. **Tournament cancel and put back: one press with Undo**, unchanged.
3. **Tournament delete window:** door "Delete this game", question "Delete this game?", button "Delete".
4. **Hand back and Take back say that families are told**, in the Cancel question's own sentence shape, with its shipped
   variants ("This team's schedule isn't open to families, so no one is notified." / "No family is connected yet, so no one is
   notified.").
5. **A coach's pencil edit says who is told; adding stays silent.**
6. **A window says who is told whenever someone is, and where a person would assume so and nobody is** (Delete keeps
   "Families aren't told: to call it off, cancel it instead"). No new "nobody is told" line on forms where nothing happens.
7. **House league practice gets Put it back**, same three scopes, same checks as the coach side.
8. **House league Cancel practice says when families hear** (sentence above).
9. **4a to 4c now; 4d as its own stage** with its own go and drawing. Build none of 4d.
10. **Rep family notices stay unlogged** (not in Families › Emails). A sentence says "notified", never "sent".

---

## The stages, in the order to build them

**4a · Words.**
- Tournament: Reinstate game → **Put it back**; Cancel game → **Cancel this game**; Delete game → **Delete this game**; the
  delete window "Remove game?" / "Confirm" → **"Delete this game?" / "Delete"** (and its dependents variant, "Remove game and
  reset linked slots?", gets the same verb). The tournament window's "Who sees it" sentence on a published division becomes
  "Putting it back alerts both teams' followers." (it says "Reinstating" today).
- House league: **Put it back on** → **Put it back**.
- Retire "Call off" from the words list (ruled for a practice, built nowhere).
- **The stray words stage 5 recorded ride here:** the Overview card's sub, the league window's stretch headings, "Hand out the
  time", "Not given yet". Find each, change only these, and record any others you meet instead of sweeping.
- The coach help article still says **"Restore this game"**: change it to "Put it back" (and run `/docs` for the rest).
- Tests that pin the old labels move with them. Grep every spelling of each old word (strings, `data-label`, help
  `keywords`/`searchText`, toasts, API errors).

**4b · Who is told, coach side.**
- Pass the connected-family count (`connectedFamilies`, `lib/club-time-event-server.ts:30`, already read for the Cancel
  question) to the Hand back and Take back windows, and say it in the **foot's left**, with the shipped variants.
- Money tick on (Hand back): the sentence reads "…notified once the club accepts the practices back." A practice the coach
  cancelled before handing back is **not** told again, so the count is the families it reaches now.
- The coach's own practice or game edit: one sentence on the edit foot, one notice per series.
- **Fix the false test:** `tests/unit/club-hand-back-change-guard.test.ts:74`, titled "the builders are told; families are sent
  nothing", passes only through a gap in its pattern. Retitle it and make it assert what the code does (families are told).

**4c · House league practice.**
- A cancelled house league practice gets **Put it back**, offered with the same three scopes and the same clash and place
  checks the coach side runs when it revives a practice; **refused** for a practice the club gave from its own time. Today the
  route accepts only `edit` and `cancel` (`app/api/admin/house-league/seasons/[seasonId]/practices/[practiceId]/route.ts`) and
  the window refuses with "This practice is cancelled, so it can't move."
- The Cancel practice question (`app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx`, the older house
  league modal, ~159-220, **not a KitDialog**) gets the sentence **in the body under the scope list**, styled like the lead
  line, because that modal has no foot slot. Do not migrate the modal to the kit here: record the drift.
- The existing "Tell the families their practice times" reminder picks the put-back up by itself (it compares the stored
  snapshot with the current practices). Prove that with a test; do not add a second path.

## Where the code stands (leads read 2026-12-10; open each before building on it)

- **Hand back** calls `tellFamiliesOfPractices` at `lib/club-schedule-coach.ts:393` and `lib/club-hand-back.ts:390`; **Take
  back** at `lib/club-hand-back.ts:571`. The function is `lib/club-schedule-family-tell.ts:159`. A guard test for "a family
  is told" is `tests/unit/club-schedule-families-told-guard.test.ts`.
- **Words:** tournament `lib/schedule-words.ts:661` (`reinstateGame`) and the game window and page
  (`app/[orgSlug]/admin/tournaments/schedule/page.tsx`, the delete question ~902); house league `lib/league-season-calendar.ts:549`
  (`putBack: 'Put it back on'`) and its help line `lib/help-content/house-league.tsx:~1047`; coach help
  `lib/help-content/coaches.tsx:~3418`; tournament help `lib/help-content/tournaments.tsx:~1778`.
- The coach side's Cancel question and its three variants: `components/coaches/ScheduleEventSheet.tsx` (~1367, `reached`),
  `lib/club-time-coach-words.ts:61`. Reuse the sentence builder; **do not write a second one.**
- House league practice words: `lib/league-practice-time.ts:~769` (`cancel: 'Cancel this practice'`);
  `lib/league-practice-tell.ts`, `lib/league-practice-tell-server.ts`, `lib/league-practice-coach-copy.ts`.
- A tournament **delete** may alert followers: **this is unchecked.** Read the code. If a delete alerts, stop and ask the
  owner (the drawing deliberately drew no sentence for it); if it does not, leave the window as drawn and record the result.
- **Rep family notices are unlogged by design**; house league's are logged in Families › Emails. Do not change either.

## Before the words go in

1. **`/legal`** on the five sentences (Hand back, Hand back with money, Take back, pencil edit, house league Cancel/Put it
   back) and on the standing conditions above. Apply what it finds, or record an owner question. Do this **before** 4b and 4c
   are built; 4a has no family-facing sentence.
2. **`/marketing`** on the eight 4a strings and the five sentences, as read on the built screen.
3. **`/design`** on every changed window at a desk (1440) and a phone (390), run `npm run check:layout -- --changed`.

## Done when

- Every window in tabs 2 to 6 of the drawing reads as drawn, at a desk and a phone, on the dev data. The words list has no
  "Reinstate", "Remove game?", "Confirm" (on delete), "Put it back on" or "Restore this game" left anywhere a customer reads.
- A cancelled house league practice can be put back with each of the three scopes; the reminder to tell families picks it up.
- Hand back, Take back and the pencil edit say who is told, and the test that claimed "families are sent nothing" now says
  and asserts the opposite.
- `npm run verify:changed`, the typecheck, `npm run check:spelling` and the focused tests are green. Report anything skipped.
- Offer `/review`, `/simplify` (a shared sentence builder is touched) and `/docs` (help articles change), once each.
- **Hand-off:** a checkable walk as a Claude Artifact (20 to 50 boxes, one action each, exact logins, a Copy-summary button),
  then the records: the plan §5 stage 4 row, the board line in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (replace the
  old text, never add; the file is hand-formatted), and the ledger. **Ask before committing.** Stage 4d stays "no go".

## Out of scope

4d (practices through Changes to send, a practice-change record, the family email gaining practices); logging rep family
notices; migrating the house league cancel modal to the kit; **"Changed since sent" after an undo** (needs a database
change); the New schedule form on a phone; any plan gate or money figure. Record, do not build.

## Progress

- [x] PM summary given
- [x] /legal and /marketing reads done
- [x] 4a words built and pinned by tests
- [x] 4b who-is-told sentences built; false test fixed
- [x] 4c house league Put it back + Cancel sentence built
- [ ] /design, layout check, verify:changed — verify:changed's tests (22,601), typecheck and spelling green; its lint stop is
  another session's file. The layout check and /design are owed after the walk (the dev server stopped answering mid-run).
- [x] Walk published and opened (§657, https://claude.ai/artifact/4cuzuuE4Ja38Pqrm6VGXgE)
- [x] Plan, board and ledger records written (commit asked, not assumed)
