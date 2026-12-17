# Scheduling simplicity pass, stage 4d: house league practices through the one door ("Changes to send") — the DRAWING session

Paste into a fresh chat: **"Execute docs/projects/active/SCHEDULING_SIMPLICITY_PASS_STAGE4D_DRAWING_PROMPT.md."**

**What this session is, and is not.** The owner asked for this prompt on 2026-12-12. Stage 4d has **no build go**: the plan
(§5, stage 4 row) says it is "its own later stage with its own drawing". So this session **draws and asks; it builds
nothing**. Its output is a drawing (a Claude Artifact), a list of owner calls with a recommendation on each, and the
records. The build prompt comes only after the owner rules the calls and says go.

**Read first, in this order:**
1. [SCHEDULING_SIMPLICITY_PASS_PLAN.md](../archive/SCHEDULING_SIMPLICITY_PASS_PLAN.md): §2 (the model), §3 census item 8 ("families are
   told, and the window sometimes says so"; house league games and practices leave by two doors), §5 stage 4, §6 asks 7 and 8.
2. [SCHEDULING_SIMPLICITY_PASS_STAGE4_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_STAGE4_BUILD_PROMPT.md): what 4a to 4c built, and its
   "Out of scope" line that names 4d. [SCHEDULING_SIMPLICITY_PASS_STAGE4B_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_STAGE4B_BUILD_PROMPT.md)
   for the coach side's "Tell connected families" tick (§6b), which is **not** this stage.
3. [SCHEDULING_SIMPLICITY_PASS_STAGE4_DRAWINGS.html](SCHEDULING_SIMPLICITY_PASS_STAGE4_DRAWINGS.html): the shape and tone of the
   last drawing for this stage (real screenshots of the shipped windows, a "Show only what differs" view, a words list, a stages tab).
4. The auto-memory notes on drawings and walks (the index names them): the portal is the formatting benchmark, draw from the
   SHIPPED component, money figures are one band, phone figures are rows, no dotted lines in cells, mockups are Claude Artifacts
   (never the canvas) at true size, `/design` on every mockup before hand-off, open the artifact for the owner.

## The question this stage answers

Today a house league **game** change on a published division waits in the division's **Changes to send**, with Undo on each row
and one Send (one email per family). A house league **practice** change does not: Cancel and Put it back on a practice tell
nobody at the press, and the change waits in a separate reminder, **"Tell the families their practice times"**, which compares a
stored snapshot with the current practices. So an admin who moves a game and a practice meets two doors, two reminders and two
emails. 4d asks: **should a practice change wait in the same Changes to send as a game change, and what does that mean for the
admin and the family?**

**Argue from the code, not from this paragraph.** Every pointer below is a lead read on 2026-12-12; open each before you draw on it:
- The division's Changes to send and its count pill: `app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx`
  (~976 to 1340); `components/admin/kit/club/league/SchedulesBlock.tsx`; `components/admin/kit/club/SendParts.tsx` (the "See the email" sample).
- How a game change is recorded as waiting (find the stored record, what it holds, how Undo and Send read it): start from the
  words in `lib/club-schedule-league-words.ts` and follow to the server.
- The practice side: `app/api/admin/house-league/seasons/[seasonId]/practices/[practiceId]/route.ts` (the comment at ~94 says nobody is
  told at the press), `lib/league-practice-tell.ts`, `lib/league-practice-tell-server.ts`, `lib/league-practice-coach-copy.ts`,
  `lib/league-practice-time.ts`, and the stage 4c Put it back.
- The family email: what it carries today for games and for practices (house league's family emails are logged in Families › Emails;
  rep family notices are unlogged by design, and **neither changes here**).
- Help that says how practices are told: `lib/help-content/house-league.tsx` (~900, "Who is told").

**First, in the code, answer these and put the answers on the drawing's first tab:**
1. What exactly does a game change record when it waits, and could a practice change use the **same** record, or does it need its own?
2. **Does this need a migration?** The plan expects none for 4a to 4c; for 4d a practice-change record may need one. If it does, say so
   plainly as an owner call. Do not write one. (Related and already recorded, not part of this stage: "Changed since sent" stays after
   a change is undone, which needs a database change.)
3. Which practice changes count: cancel, put back, a new time, a new place, a new coach or team? Reuse the **real-change rule** from
   §6b (`lib/coach-event-real-change.ts`) if it fits; do not write a second definition of "what counts".
4. What does a family read today when a game and a practice both changed, and what would they read after?

## What to draw (one Claude Artifact, tabs, true size, at 1440 and 390)

- **A.** The admin's practice window after Cancel / Put it back / an edit: what it says now and what it says after (the foot sentence
  must follow the legal conditions below).
- **B.** A division's Changes to send holding games **and** practices: row words, the count pill, Undo on a practice row, one Send.
  Also the **phone** (rows, not a table; no dotted joins in a cell).
- **C.** "Tell the families their practice times": what becomes of it (retired, folded in, or kept for a draft division).
- **D.** The family email as a sample (use the real "See the email" read, not an invented one): games only, practices only, both.
- **E.** The edge states: a **draft** division (nothing waits, nobody told); a practice cancelled and put back before sending (the two
  cancel out, as a game does?); a practice the club gave from its own time; a division with no connected families.
- **F.** An **owner calls** tab: every open choice, one recommendation each (the flexible option unless a stated reason), and a clear
  line on what it costs (migration or not, code size, what it changes in 4a to 4c's words and the §657 and §660 walks).
- **G.** A **stages** tab: how the build would be cut, so the owner can give a go for part of it.

Draw each window from the **shipped component** with the proposed words patched in (as the stage 4 drawing did). Do not invent
controls the kit does not have. One lime button per window.

## Rules that hold here

- **Disagree out loud.** If the premise (practices should join Changes to send) is wrong, or the cost is out of proportion to what
  a league admin gains, say so first and draw the cheaper alternative beside it (for example: leave the reminder, and make its words
  match). Widen the question if the code says the real problem is elsewhere.
- **Opens with a short product-manager summary before any drawing work**: what a league admin and a family see and do differently,
  the benefit, who sees what.
- **Legal conditions on every family-notice sentence (standing since 2026-12-04):** "N connected families are notified that …";
  never "will", "delivered" or "everyone"; name team, day, time and place at most, never a child, a coach, a reason or money. Run
  **`/legal`** on the drawn sentences before hand-off; **`/marketing`** on the words. Apply what they find or record an owner call.
- **Words.** Times only through `formatTime()` ("8:00 a.m."); "Put it back"; one spelling everywhere (`npm run check:spelling`);
  no dotted joins in a row.
- **No production rows**, counts and schema only. **No code change, no migration, no database write** in this session.
- **One shared working copy.** Other sessions commit on `dev`. Stage explicit paths; check whose hunks are in a shared file (the
  board JSON, the plan, the ledger) before staging; **ask the owner before any commit**. No commit footer naming an assistant.
- **Plan gates, permit costs, bills and money figures do not move.**
- **Re-read this file before you publish or hand off.** Another session may have edited it.

## Done when

- The drawing is published as a Claude Artifact, **opened for the owner**, and `/design` has read it at 1440 and 390.
- Every owner call has a recommendation and a cost; the first tab answers the four code questions with file and line.
- The records say so: plan §5 stage 4 row (4d "drawn, calls owed"), the board line in
  `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (replace the old text, never add; the file is hand-formatted), and the drawing's
  link in the plan. The ledger gets an entry only if the owner's calls come back in the same chat.
- The reply that hands over a **new** artifact also lists the first 5 entries under "Queue" in
  `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`, each with a delete or keep recommendation (never delete without his yes).
- **Hand-off:** product-owner voice. Ask before committing. Say plainly that 4d still has **no build go**: the build prompt waits on
  the owner's calls.

## Out of scope

Any code; the coach side's tick (§6b, done); rep family notices and their logging; "Changed since sent" after an undo (unless the
calls show 4d needs the same database change, in which case say so as one owner call); migrating the house league cancel modal to
the kit (recorded drift); stages 6 and 7; any plan gate or money figure.

## Progress

- [x] PM summary given
- [x] The four code questions answered, with file and line
- [x] Drawing built from the shipped components, `/design` read at 1440 and 390
- [x] `/legal` and `/marketing` read the drawn sentences
- [x] Artifact published and opened (https://claude.ai/artifact/T4F5gQhoPkgQdcM9YJw9MP, 2026-12-12); cleanup candidates listed
- [x] Plan and board records written (commit asked, not assumed)
