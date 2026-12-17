# Scheduling simplicity pass, stage 6 session 6-2: the timed run on staging (REHEARSAL)

Paste into a fresh chat: **"Execute docs/projects/active/SCHEDULING_SIMPLICITY_PASS_STAGE6_2_BUILD_PROMPT.md."**

**Go given 2026-12-13 (owner: "go for 6-2, give me the build prompt"), after 6-1 was built and committed (`a3f486686`).**
This session is **6-2 only**: run the five-minute demo once on staging, end to end, as the three seats; time it; settle the
open points; take the run sheet's screenshots; put Kestrel Bay back demo-ready. Sessions 6-3 (the run sheet) and 6-4 (words,
optional) have no go. Stage 7 has no go.

**What may change.** Fixes go into the demo layer script (`scripts/seed-kestrel-demo-layer.mjs`) only. **No product code, no
migration, no base seed change, no change to the on-sale pictures' chain.** If a beat fails on the product (a refusal, a wrong
screen, a word that would mislead), **stop that beat and report it as an owner question**; do not work around a database
check, trigger or constraint, and do not fix product code on the way past.

## Read first

1. [SCHEDULING_SIMPLICITY_PASS_PLAN.md](../archive/SCHEDULING_SIMPLICITY_PASS_PLAN.md) **§6e** (the eight rulings, "6-1 built", what was
   not proved, the review notes) and §7 (the six beats).
2. The paper walk page [SCHEDULING_SIMPLICITY_PASS_STAGE6_PAPER_WALK.html](SCHEDULING_SIMPLICITY_PASS_STAGE6_PAPER_WALK.html)
   (artifact https://claude.ai/artifact/VCUgAuZS3VztWiQ4Ra9awD): tab **"Run sheet (draft)"** (the six sentences with their time
   slots, the morning-of order, "Between runs") and tab **"Stage 6 cut"** (the five open points). "The six beats" has each
   beat's taps.
3. The layer script's header (flags, what `--reset-run` and `--teardown` reach) and `--counts`.
4. Auto-memory: *Staging shares the dev DB*, *A seed's password reset signs everyone out*, *Probe signs in without a
   browser*, *Fixture logins = UATPassword2026!*, *Walk logins name exact accounts*, *Family emails are unlogged*.

Delegate broad reading (CLAUDE.md). Good helper jobs: "how does the product record a house league sign-up fee as paid, and
what does the family's card read after"; "what decides the week Generate games' First games opens on"; "what the parent's Up
next picks for a rep child and for a house league child". Open the cited lines yourself before acting on them.

## Two asks to rule at the start (one AskUserQuestion, recommended first)

1. **The parent's "$120.00 to pay" card** (U9's fee is unpaid, so Your family shows a sign-up card above the children).
   **A (recommended): the layer records the fee as paid the way the product records a paid fee** (the product's own record,
   never a status flipped by hand), so beat 6 shows only the two children. B: leave it; the presenter says nothing about it.
2. **The rep coach has no assistant.** **A (recommended): leave it**, unless a beat shows coach staff. B: the layer adds an
   assistant on `@kestrel-bay.example.test`.

## Before the run

- **Staging is `https://dev.fieldlogichq.ca`**: it runs `origin/dev` on the dev database. Check what staging runs: compare
  `origin/dev` with local `dev` on the scheduling surfaces (Permits, schedules, Generate games, the coach's schedule and
  practice, Your family). If staging lacks product work the beats need, **say so and stop**: pushing needs the owner's yes, and
  a release freeze may be in force (AGENCY_RULES). The layer runs from this machine against dev, so it needs no push.
- **The family pages** must be on for staging (the paper walk says they are on dev and staging): check before beat 6.
- **The clock is real.** The product reads today's date; run the layer with `--demo-day` = today. If "this Sunday's" permit
  slot has already passed (run on a Sunday after 8:00 a.m.), the coach's practice is next Sunday's: record which and
  carry on.
- **Reseeding Kestrel Bay needs the owner's yes in this session.** Ask once, plainly: "May I reseed Kestrel Bay on dev twice:
  before the run and after it?" Then: base seed, then the layer, then `--counts` all OK, **timing each** (the reset's
  length is open point 5).
- **Do not run the Playwright sign-in setup** (`--project=auth-setup`): it signs every session out.

## The run

Drive it in Playwright against staging, one fresh context per seat, saving nothing to the repo's auth files: the club admin at
1440 (`president@kestrel-bay.example.test`), the rep coach at 390 (`rep.coach@kestrel-bay.example.test`), the parent at 390
(`adaeze.baptiste@kb.example.test`), all on `UATPassword2026!`. Sign all three in first (each: no Terms screen, no two-step
code). Then the six beats **in order, as the run sheet says them, saving for real**:

1. Permits, Add permit: the dome, Sundays 8:00 a.m. to 2:00 p.m., October to March, the cost, Add permit. The one-time
   "Permit added…" line shows.
2. Hand out this time in a schedule, Start from the permit, Generate drafts, pick one, Save as a draft, then Tools › Coach
   trades on (6-1's answer: trade and give are switched on per schedule), Send, Send to 8.
3. Schedules (both in one list), then House league's time, Use it for U9 games, Done.
4. Coach's phone: Sunday's practice, Make it a home game, Oakville, Save changes. Back at the computer, Calendar shows it.
5. U9, Generate games, Next, Generate drafts, Save, Publish schedule, Publish.
6. Parent's phone: Your family shows U9's next game and Sunday's home game.

At each beat, record: **wall time** (start of the first tap to the last screen settled, page loads included), the taps
actually needed against the paper walk's count, anything that read differently from the paper walk, and **one screenshot of
the moment the presenter points at** (scratchpad). Machine time is not human time: report both the measured time and the
paper walk's tap-count estimate, and say which beats would run over their slot at a presenter's pace.

Every email the run sends goes to `@kestrel-bay.example.test` or `@kb.example.test` (receive nothing). Say what was queued;
a probe cannot prove an email went.

## Settle the open points (each gets a one-line answer in the hand-off)

1. **The cost:** does beat 2's schedule carry a bill to the teams, does Send open on Final, and what does the coach's team see
   for it.
2. **This Sunday's practice:** did beat 2 give the coach's team one on the coming Sunday.
3. **U9's first games:** which week Generate games chose, and what that puts in the parent's Up next.
4. **Up next for the rep child:** is the home game the Ospreys' next event.
5. **The reset's length:** base seed plus layer, timed (before and after the run).

Plus 6-1's leftovers: the trade and give doors on the coach's phone (open them, do not use them), and **`--reset-run` on the
run's real leftovers**: run it, then `--counts`, and record what it removed and what it could not (U9's published games
cannot be unpublished, so the morning order stays "base seed, then the layer"; confirm or correct that).

## After the run

- Reseed (the second yes), the layer, `--counts` all OK, so Kestrel Bay is left demo-ready, and the three seats sign in again
  (each 200, no Terms screen, no two-step code).
- A fix the run needed (ask 1's fee, a reset gap, a count) goes into the layer script, proved by the same re-run. Offer
  `/review` on the script's diff if it changed in logic. No `/simplify` unless a new helper appears. No `/legal`,
  `/accounting` or `/docs`.

## Records, at the end

- **Plan §6e:** "6-2 run" with each beat's measured time against its slot, the five open points answered, what the reset
  removes and how long it takes, the product questions found (owner asks, not fixed), and what 6-3 must say. §5 row 6 points at it.
- **Paper walk page:** each beat's card gets the staging screenshot (replace dev shots where the staging one is better) and a
  one-line "Timed run 2026-12-…: m:ss against the slot" note; the Run sheet tab's "Between runs" gets the measured reset
  length. Republish with `edit_version` from the current version; update the repo copy. No new artifact.
- **Board** (`scheduling-end-to-end`): replace `next` (200 characters at most) with the 6-3 step; add this prompt to `files`.
  Hand-formatted JSON: edit in place, stage only this line (other sessions have edits in the file).
- **Claude memory:** `project_scheduling_end_to_end_walk.md`.
- **Commit only on the owner's yes**, explicit pathspecs, `git show --stat HEAD` afterwards.

**Stop when the run is timed, the open points are answered, Kestrel Bay is demo-ready again and the owner has the result.**
No 6-3 prompt unless asked.
