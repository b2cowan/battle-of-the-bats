# Scheduling simplicity pass — build prompt, stage 4 follow-up: families are told only for real changes, and the coach chooses

**Paste into a fresh chat:** "Execute docs/projects/active/SCHEDULING_SIMPLICITY_PASS_STAGE4B_BUILD_PROMPT.md"

**The go:** on 2026-12-11 the owner ruled the rule and the choice (plan §6b), saw the drawing, ruled all eight of its calls
**as recommended**, and asked for this prompt. That is the go to build. It also reverses walk §657 call 3 ("as built") and
rules call 4. Stage 4d, 6 and 7 still have no go.

**Plans of record, read before anything else:**
- [SCHEDULING_SIMPLICITY_PASS_PLAN.md](../archive/SCHEDULING_SIMPLICITY_PASS_PLAN.md): **§6b (the rulings, binding)**, §5 stage 4 row, §8, §9.
- **Drawing (binding):** https://claude.ai/artifact/MsNhJG48gGKhYbpYnf8haz, source
  [SCHEDULING_SIMPLICITY_PASS_STAGE4B_TELL_FAMILIES_DRAWINGS.html](SCHEDULING_SIMPLICITY_PASS_STAGE4B_TELL_FAMILIES_DRAWINGS.html).
  Seven tabs; tab 5 ("Every sentence") is the working list of words, tab 6 the design check (read it: it lists what the
  pictures got wrong on purpose, such as the tick drawn 32 px high). The pictures are real screenshots of the shipped coach
  windows, with the tick added in the browser.
- The ledger entry §657 (call 3 reversed, call 4 ruled) and
  [SCHEDULING_SIMPLICITY_PASS_STAGE4_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_STAGE4_BUILD_PROMPT.md) for how the last stage ran and closed.

One session, in a fresh chat. It **opens with a short product-manager summary before any code** (what a coach sees and does
differently, what families stop receiving, the benefit). The owner's four owed items are the spine of the session, in this order:
**(1) the build, (2) the `/legal` read, (3) the silent-path code check, (4) walk fixtures.** Items 2 and 3 come **before the
words and the notify branch go into code**; item 4 comes before the walk is published.

## What every session here keeps to

- **The rulings are settled.** A ruling the code makes impossible is an owner question: stop, say what you found, give a
  recommendation (the flexible option unless there is a stated reason). **Disagree out loud**, and **argue from the code**:
  every `file:line` below is a lead; the ones marked *read* I opened myself on 2026-12-11, the ones marked *reported* came from
  a helper's capture session. Open each before you build on it.
- **One shared working copy.** Other sessions commit on `dev` while you work. Stage explicit paths; check whose hunks are in a
  shared file (the board JSON, the plan, the ledger, `lib/help-content/*`, the dictionary) before staging; **ask the owner
  before any commit**. No commit footer naming an assistant.
- **No production rows**, counts and schema only. **Expect no migration.** If one turns out to be needed, stop and ask.
- **Words.** Times only through `formatTime()`. One spelling everywhere (`npm run check:spelling`). **No dotted joins in a cell
  or list row.** One lime button per window. A foot sentence sits at the LEFT of a KitDialog foot, never among the buttons
  (a test guards it).
- **Standing legal conditions on every family-notice sentence (2026-12-04):** "N connected families are notified that …",
  never "will", "delivered" or "everyone"; name team, day, time and place at most, never a child, a coach, a reason or money.
- Dev server: start nothing; it is running. New files mean a restart before the owner's browser test (AGENTS.md); do it once,
  at hand-off.

## What people see and do differently

- A coach who **cancels, puts back, or edits** an event sees one tick, **"Tell connected families (3)"**, on by default, in the
  card of the Cancel and Put it back questions and in the foot of the pencil form. Unticked, the change saves and **nobody is
  told**; the sentence says so ("No one is notified.").
- A coach who changes **only** notes, uniform, tags, arrival time, opponent, attendance or a score sees **no tick** and, on the
  pencil, the line "No one is notified." Families get no email or bell for those, ever.
- Families are told only for a cancel, a put-back, a date, a start or **end** time, a place, or the club's time. A save that moves
  nothing is silent. A series is one message, as now.
- The coach's own practice's Cancel sentence reads like the club-given one, with the count, and **Cancel is red on both**.

## The rulings this builds (plan §6b + the drawing's eight calls, all as recommended)

**The rule.** Decided on the server by comparing the event **before and after the save**, never by what the form sent. One
definition of "a real change", **shared by the server and the form** (put it in one module under `lib/`; the form uses it to
show or hide the tick, the route uses it to decide whether to notify). Compare times as instants, not text.
**The choice.** The request carries an optional `notifyFamilies` (absent = on, so an older tab behaves as today). The server
notifies only when a real change exists **and** the flag is not false. A tick on with nothing real changed sends nothing.
1. One tick, on by default; the button keeps its name (Cancel practice, Put it back, Save changes).
2. It does not remember: on every time a window opens.
3. The consequence sentence stays; unticked it reads "No one is notified." (the club-given Cancel keeps "15U AAA keeps the time.";
   an own practice keeps "It stays on the schedule, marked Cancelled."; the pencil adds "The change shows on the schedule.").
4. A save with no real change: no tick, the line "No one is notified." in the pencil's foot. Add Event stays silent, no line.
5. An own practice's Cancel and Put it back sentences take the club-given shape, with the count (today they say "families who
   follow the team are told it's off", no count).
6. Cancel is red on both kinds of practice (it already is on an own one). The tournament window does not change.
7. A change saved silently cannot be told later. Build nothing for it.
8. The tick is a copy of Hand back's ("Ask the club for … back"): same box, olive-lime when ticked. **44 px tall** (the drawing
   set it 32 to fit; the shipped class already gives 44).

**Not here:** the house league (its reminder already lets the admin choose), tournaments (followers), Hand back and Take back,
anything on the club side. No tick where there is no one to tell: a team whose schedule is closed to families, or with no family
connected yet, keeps the shipped lines ("…so no one is notified.") and shows no tick.

The full sentence table is tab 5 of the drawing. Build from it, and add the two sentences the table implies for a series
("3 connected families are notified that they have changed." one message; unticked "No one is notified. The change shows on the schedule.").

## The four items, in order

### 1 · The build

Where the code stands (open each):
- **Single save, notify block** — `app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/route.ts` ~400-434 (*read*). It
  builds `familyUpdateKind` from `changed()`, which compares the form's value to the stored one with `!==`: a re-sent date in a
  different text form reads as moved. It checks `startsAt` and `location`, **not `endsAt`**, so an end-time-only change tells
  nobody. Replace with the shared before/after comparison (start and end as instants, place and the club-venue links, status).
- **Series save** — same file ~153-233 (*read*). `seriesMoved` is true whenever the body carries `startsAt`, `endsAt` or
  `location`, which the form always does. The code already knows per date whether the time moved (`seriesEditDates(...).moved`)
  and whether the place moved (`placeMoves`, venue and facility ids only; the place's free text also counts). Notify once, only
  when the run's time of day or place really moved.
- **Add** — `events/route.ts` POST ~427 (*read*): adding a game on club time tells families a club-change notice (`change.notice`,
  e.g. "now a home game"). The ruling says Add stays silent, but this is a different notice, made on purpose in Session B. **Do not
  decide this yourself: leave it as shipped and put it to the owner as a question in the summary** (recommend: leave, it is a fact
  about the club's time rather than an edit).
- **Cancel and Put it back cards** — `components/coaches/ScheduleEventSheet.tsx` (*reported*): `askToggle` ~625, the question copy
  ~1366-1386 (own copy hardcoded ~1378-1386), card markup ~1415-1424. Club-given words:
  `lib/club-time-coach-words.ts` `cancelBody` ~51, `putBackBody` ~55 (*read*).
- **Pencil form foot** — `components/coaches/ScheduleEventForm.tsx` (*read*): `ownEditFoot` ~709 (hidden while `saveRefused`),
  `footerStart` ~1035; shell `components/coaches/QuestionShell.tsx`. A series form shows its sentence even before anything is
  edited: under the rule it shows "No one is notified." until a real change exists.
- **The tick to copy** — `components/coaches/ClubSlotParts.tsx` ~356-364, class `money` in `ClubSlot.module.css` ~40-47
  (*reported*). Reuse the component or class; do not rebuild it from a rule.
- **The notify function** — `lib/family-notify.ts` `notifyFamiliesOfGameUpdate` ~140 (*read*): it already returns silently when the
  team's schedule is closed to families (`isVisibleToFamilies`), and its comment says that test is **mirrored** by the events GET
  route's `familiesSeeSchedule`. The count the feet say comes from `lib/club-time-event-server.ts`. Change none of that.
- **Existing tests that pin the old behaviour** — `tests/unit/scheduling-stage4.test.ts`, `club-time-event.test.ts`,
  `coach-schedule-sheet-guard.test.ts`. Walk §657 call 3 ("a series save notifies on a notes-only change") may be pinned somewhere:
  find it and change it **with a comment saying why** (owner reversal 2026-12-11, plan §6b), never delete it silently.

Tests to add: a notes-only save, an arrival-time-only save, a uniform/tags save and an unchanged re-save notify nobody (single and
series); a start-time, an end-time-only, a place, a cancel and a put-back each notify once; `notifyFamilies: false` notifies
nobody on every one of those; an absent flag behaves as on; a re-sent date in another text form (same instant) is not a change;
the form and the route share the one definition (a test that imports it from both).

### 2 · The `/legal` read — before the sentences go into code

Run `/legal` on the unticked and no-change sentences, and on the claim they make. "No one is notified." is a promise to the
coach about every channel (bell, push, email, and the club's schedulers) and the tick lets a coach choose not to tell families
of a cancellation. Ask it: is the sentence safe as worded; does the default-on tick and the sentence beside it carry whatever the
club or platform owes families; does anything in the privacy policy or data terms promise families a notice that a silent save
now skips. Apply what it finds, or record it as an owner question. **Built words go back to it before hand-off.**

### 3 · The silent-path code check — before the notify branch is written

Prove, from the code, that when the tick is off **nothing else about that save tells anyone**, because the sentence says "No one".
Walk each save path (cancel, put back, single pencil, series pencil) and list every call that sends a bell, push or email as a
consequence: `notifyFamiliesOfGameUpdate`, anything in `lib/club-schedule-family-tell.ts`, `lib/club-schedule-family-reach.ts`,
`lib/club-time-event-server.ts`, club-scheduler notices, coach-trade or waiting-on endings (`endWaitingOnEvent`), calendar-feed
effects. For a **club-given practice**, find out whether the club's schedulers are told when a coach cancels it (the card says
"15U AAA keeps the time"); if they are, the sentence "No one is notified" is wrong for the club-given card and needs its own words
(for example "No family is notified. The club's schedulers are told."): say what you found and put the wording to the owner. Report the table
of paths in the summary. A path that tells someone the sentence denies is a finding to fix before hand-off, not a footnote.

### 4 · Walk fixtures

The walk needs two things dev lacks for 15U AAA on `uat-rep-club`: **a practice the coach cancelled themselves** (to put back) and
**a repeating series the coach made** (to edit with the which-practices choice). The drawing had to invent both in the browser.
Find the existing fixture seeds (`scripts/seed-club-fixture.mjs`, `scripts/seed-4b-walk-fixture.mjs`; `scripts/uat-fixture-context.mjs` was another session's uncommitted file on 2026-12-10: check `git status` and leave a file that is not yours alone) and add the two, **dev database only**, idempotent, on
dates with no club-time refusal (a time change on a made-up series was refused on club time in the drawing: pick dates the club
has given, or keep to place and arrival changes for the walk). Say how to re-run the seed. Never run against production
(host guard, as the other seeds do).

## Walk, checks and records

- **Phone first-class.** Every window at 390 px: the tick row at the 44 px floor, the foot stacking tick, sentence, then buttons,
  nothing clipped. `npm run check:layout -- --changed` (or `--only=` the screens) before the commit.
- **Run `/design` on the built windows** against the drawing, apply its fixes, report what it changed.
- **`/docs`:** the help articles that name Cancel, Put it back, the pencil and "who is told" (the stage 4 session fixed ten of them;
  open them again). **`/simplify`** is worth offering: one shared "real change" definition and one tick component are the point.
  Offer **`/review`** once at the end. `npm run verify:changed` and `npm run typecheck` (shared module touched).
- **Walk.** Publish a checkable walk (Claude Artifact, 20 to 50 boxes, one action per step, a Copy summary button, exact logins:
  coach `uat-club-coach-15aaa@uat-rep-club.local`, password `UATPassword2026!`, `http://localhost:3000`). It must prove, at 1440
  and 390: a notes-only edit tells no one; a start-time edit tells once, and tells no one when unticked; an end-time-only edit tells;
  cancel and put back, ticked and unticked; the series edit is one message; the no-tick cases (closed schedule, no family connected);
  the own-practice sentence has its count and Cancel is red on both. **How the walk proves "told" or "not told":** family emails are
  unlogged (a probe cannot see them), so the walk reads the family-side **bell** for a connected family on dev, and says
  plainly what it could not check. Next free ledger number: grep the ledger (§660 or later). Open the walk in the owner's browser.
- **Records**, in the same commit as the work, replacing old text, never adding: the plan (§5 row, §6b "built"), the **board line**
  (`docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`, hand-formatted, never re-stringify), the ledger entry, and the Claude memory
  note. **Ask before committing.** Anything the owner rules on the way goes in as ruled, not as proposed.

## Done when

- Notes, uniform, tags, arrival, opponent, attendance and score saves notify no one; a start-time, end-time, place, cancel and put-back
  notify once; a series notifies once; the tick turns any of those off; tests pin each.
- The tick is the shipped control at 44 px, on in every window's first open, absent when nothing real changed or no one can be told.
- `/legal` has read the built words; the silent-path table is in the summary with no path that contradicts "No one is notified.";
  the two fixtures are seeded on dev and re-runnable.
- `/design`, `check:layout`, `verify:changed` and `typecheck` pass (or the failure is named and is another session's);
  the walk is published and opened; the plan, board and ledger say so.

## Out of scope

The house league, tournaments, Hand back and Take back, the club side, telling a silent change later, a "Tell the families"
reminder for coaches, the notice sent when an event is **added** on club time (an owner question above), any plan gate or money
figure, stage 4d, 6 and 7. Record, do not build.

## Progress

- [ ] PM summary given
- [ ] `/legal` read done (before the words go in)
- [ ] Silent-path code check done and tabled (before the notify branch is written)
- [ ] One shared "real change" definition; server and form both use it
- [ ] Cancel, Put it back, pencil and series windows carry the tick; sentences per tab 5; Cancel red on both
- [ ] Tests added; old pins changed with a comment
- [ ] Walk fixtures seeded on dev, re-runnable
- [ ] `/design`, layout check, `verify:changed`, `typecheck`, `/docs`
- [ ] Built words back to `/legal`
- [ ] Walk published and opened
- [ ] Plan, board, ledger, memory written (commit asked, not assumed)
