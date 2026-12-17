# Scheduling simplicity pass, stage 6 session 6-3: the run sheet (DOCS)

Paste into a fresh chat: **"Execute docs/projects/active/SCHEDULING_SIMPLICITY_PASS_STAGE6_3_BUILD_PROMPT.md."**

**Go given 2026-12-13 (owner: "go ahead with 1 2 and 3", after the 6-2 timed run and its five questions were ruled).**
This session is **6-3 only**: write the presenter's run sheet for the five-minute scheduling demo on Kestrel Bay, from what the
timed run on staging actually took. Session 6-4 (the five rulings' fixes) has no go. Stage 7 has no go.

**What may change.** Documents only: the run sheet, the paper walk page's "Run sheet" tab, the Milton run sheet where the cut
says, and the records. **No product code, no seed or layer change, no migration.** Do not rehearse on staging: a run spends the
permit line, U9's games and the home game, and leaves Kestrel Bay needing a reseed (owner's yes each time). The screenshots
already exist (6-2's, on the paper walk page).

## Read first

1. [SCHEDULING_SIMPLICITY_PASS_PLAN.md](../archive/SCHEDULING_SIMPLICITY_PASS_PLAN.md) **§6e**, all of "6-2 run": the timing table, the
   five open points answered, what `--reset-run` can't take back, what the run queued, **the five questions as ruled**, and
   **"What 6-3 must say"**. §7 (the six beats and the rule: if the presenter must explain a screen, the screen failed).
2. The paper walk page [SCHEDULING_SIMPLICITY_PASS_STAGE6_PAPER_WALK.html](SCHEDULING_SIMPLICITY_PASS_STAGE6_PAPER_WALK.html)
   (artifact https://claude.ai/artifact/VCUgAuZS3VztWiQ4Ra9awD): "The six beats" (each card's taps, its timed-run line and the
   staging screenshot), "Run sheet (draft)" (sentences, morning-of order, "Between runs", what not to claim), "Stage 6 cut".
3. The Milton run sheet [MILTON_DEMO_RUN_SHEET.html](MILTON_DEMO_RUN_SHEET.html) (artifact
   https://claude.ai/artifact/J7QuDbZoRg3tZQsbYCh76W) and its plan
   [MILTON_DEMO_WORLD_PLAN.md](MILTON_DEMO_WORLD_PLAN.md) (§ on the run sheet, ~line 206): its part 1 "Winter dome" is the
   scheduling part the cut names. It runs on Milton Bats, not Kestrel Bay.
4. The demo layer script's header (`scripts/seed-kestrel-demo-layer.mjs`): the morning commands and `--counts`.
5. Auto-memory: *Walk logins name exact accounts*, *Fixture logins = UATPassword2026!*, *QA walks = checkable artifacts*
   (a Copy-summary button), *Hub script parse trap*, *Tabbed drawings need the [hidden] rule*, *A hub publish needs the saved
   live copy read*, *OPEN every walk/drawing you hand over*.

Delegate broad reading (CLAUDE.md); open cited lines yourself before relying on them.

## One ask to rule at the start (AskUserQuestion, recommended first)

**Where the five minutes live.** The cut says it "replaces the Milton run sheet's scheduling part", but the two demos run on
different clubs (Milton Bats there, Kestrel Bay here) with different seats. Read both, then ask with options such as: A) its
own run sheet for Kestrel Bay, with Milton's part 1 pointing to it in one line; B) inside the Milton sheet as its part 1,
switching club and seats for five minutes; C) inside the Milton sheet, rewritten to run on Milton's world (needs a data
session there: say so). Recommend from what you read; say what each costs the presenter (logins, tabs, reseeds).

## What the run sheet holds

- **The six beats**, one spoken sentence each (§7's rule), the seat, the slot, and the taps exactly as staging took them:
  - beat 1: name the permit, then tap away from the day list;
  - beat 2: Tools › Coach trades, both switches, Close, then Send; say nothing about billing (ruling 2);
  - beat 3: the first Saturday-morning row;
  - beat 4: the coming Sunday's practice (on a Sunday the finished one is listed first); Calendar may need Next week;
  - beat 5: House league, the season, Schedule and the Division pill to U9 (or a second tab left there, if the 6-3 session can
    show it holds the pick: say which);
  - beat 6: as it is.
- **The slots**, re-budgeted from the timed run if needed (6-2 estimated about 4:15 at a presenter's pace; beat 2 at its 1:05
  limit). Say which beat to cut short if the room is slow.
- **Which screens change when 6-4 is built** (the ruled fixes: the drafts' shortage warning, the "Billed to teams" tile, the
  schedule start date, the house league time headings, the Up next joiner). Until then, one presenter line per affected beat,
  kept short; the page says plainly that 6-4 is not built.
- **The morning of, in order:** staging carries today's dev and nothing is pushed after (the release-freeze rule); the base seed,
  then the layer, then `--counts` all OK (about 20 to 23 seconds; on the owner's yes); the three seats signed in, each named
  with its exact login; no rehearsal after the seats are signed in.
- **Between runs:** the measured reset, and that `--reset-run` alone is not a reset (U9's published games stay).
- **What the presenter must not claim:** keep the draft page's two, and add what 6-2 showed (no bill went to the teams; family
  emails go to addresses that receive nothing).
- A **Copy summary** button, as every walk page has.

## Records, at the end

- **Plan §6e:** "6-3 run sheet" with where it lives (the ask's ruling) and the artifact link. §5 row 6 points at it.
- **The paper walk page:** the "Run sheet (draft)" tab points to the final sheet (or becomes it, per the ask). Republish with
  `edit_version` from the current version (its images make it large: edit text, never resend the page); update the repo copy.
  Any other page changed the same way. Check every tab in a browser before publishing; open the link for the owner.
- **Board** (`scheduling-end-to-end`): replace `next` (200 characters at most) with the next step (6-4's go, or the demo
  itself); add this prompt to `files`. Hand-formatted JSON: edit in place, stage only this line.
- **Claude memory:** `project_scheduling_end_to_end_walk.md`.
- A new artifact (only if the ask rules A) comes with the 5 cleanup candidates (CLAUDE.md).
- **Commit only on the owner's yes**, explicit pathspecs, `git show --stat HEAD` afterwards.

**Stop when the run sheet is published, the records are written and the owner has the link.** No 6-4 prompt unless asked.
