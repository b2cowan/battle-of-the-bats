# Scheduling simplicity pass, stage 6 (the five-minute demo): the PAPER WALK session

Paste into a fresh chat: **"Execute docs/projects/active/SCHEDULING_SIMPLICITY_PASS_STAGE6_PAPER_WALK_PROMPT.md."**

**What this session is, and is not.** The owner asked for this prompt on 2026-12-12, after stage 4 finished its walks
(4d walk §666 passed 35 of 35). Stage 6 has **no build go** (plan §5, row 6: "Ruled: Kestrel Bay, seeded. No go. Scripted,
timed on paper only."). This session **walks the six demo beats on paper against the product as it stands today and
builds nothing.** Its output is one Claude Artifact: a verdict on each beat, what the demo club must hold, a draft run
sheet, a proposed cut of stage 6 into build sessions, and the owner's asks with a recommendation on each. The build
prompt comes only after the owner rules the asks and says go. Agreeing with the page is not a go.

**⚠ The demo here is a presenter's sales demo, not a public demo.** The owner retired both public no-login demos on
2026-11-25 (`docs/agents/strategy/BUSINESS_DECISIONS.md`, "Both public demos are RETIRED"; no partial demo, no club demo,
no demo tour, no demo sentences or doors in the product). Stage 6 is different: a presenter runs three seats (club admin at
a computer, a coach's phone, a parent's phone), **each signed in beforehand with its own login**, on a seeded club. The
prospect previews (Milton, Track P) are the precedent and were left untouched by the retirement. If any beat seems to need
a public door, a shared login, or words in the product that exist only for the demo, that is an **owner ask**, not a build.

## Read first, in this order

1. [SCHEDULING_SIMPLICITY_PASS_PLAN.md](../archive/SCHEDULING_SIMPLICITY_PASS_PLAN.md): §3 finding 5 ("the demo cannot run on one
   club"), §5 (every stage row: what each built, and its walk), §6 ask 13 (Kestrel Bay, seeded), **§7 (the six beats and
   what blocked each on 2026-12-07)**, §9 (rules for a build session).
2. The hub's five-minute demo script tab: [SCHEDULING_SIMPLICITY_PASS_HUB.html](SCHEDULING_SIMPLICITY_PASS_HUB.html).
3. [SCHEDULING_SIMPLICITY_PASS_PM_BRIEF.md](../archive/SCHEDULING_SIMPLICITY_PASS_PM_BRIEF.md): the success line ("the six-beat
   script runs in five minutes on one club, and the presenter says six sentences").
4. The demo club machinery: `scripts/seed-prospect-demo.mjs` (its header; `--club=kestrel` builds Kestrel Bay) and
   `scripts/on-sale-pictures.kestrel.config.mjs`. Also `SCHEDULING_END_TO_END_PLAN.md` ~760: Kestrel Bay's U11 gets
   90-minute games "once the other uncommitted changes in `scripts/seed-prospect-demo.mjs` are committed". Find out
   whether that happened.
5. The auto-memory notes the index names for walks and drawings, plus *End state = signed-in family app* (everyone signs
   in, no no-login stopgaps) and *BOTH public demos RETIRED*.

**Delegate the broad reading** (CLAUDE.md, "Broad reading and searching go to a helper agent"). Good helper jobs: "trace
beat N from its first screen to its last and return every tap, field and sentence with file:line", and "census what
Kestrel Bay holds on dev". Treat a helper's claim as a lead and open the cited lines yourself before it goes on the page.

## The question this session answers

**If the owner said go tomorrow, what stands between today's product and the six beats running in five minutes on Kestrel
Bay, with one sentence each?** Sort every gap into one of four kinds:
- **code** (the product can't do it),
- **data** (Kestrel Bay doesn't hold it),
- **words** (the screen needs a second sentence to explain),
- **sign-in** (a seat can't get in or stay in).

The plan's §7 "Blocked today by" column is from 2026-12-07. Stages 1 to 5 and 4a to 4d have shipped since. **Verify each
old blocker in the code. Do not copy the column forward.** Mark each one as *cleared by stage N (commit)*, *still there*, or
*changed shape*.

## Per beat, find out (argue from the code, not from the plan)

For each of the six beats in §7, put these on the page:
- the seat, the device (1440 or 390), and the first screen;
- **every tap and every field** in order, counted, plus the words on screen at each step;
- what Kestrel Bay's data must hold for the beat to work;
- the beat's time budget against a time counted from taps and fields (not a stopwatch; the timed run belongs to stage 6
  itself);
- the one sentence the presenter says, and whether the screen supports it without a second.

**Specific points to settle:**
1. **Kestrel Bay on dev today, as counts only:** permits (the 12-07 census found none), venues, teams by group, a house
   league season and its divisions (with teams in each?), coaches with logins, families with logins, and games and
   practices in the coming two weeks. Production is counts and schema only and is not needed here. Staging shares the dev
   database.
2. **What the seed builds against what the beats need:** a permit the admin can add in beat 1 (or does beat 1 add it
   fresh?), a club schedule ready for New schedule with three drafts (beat 2), house league's share on the same Schedules
   page (beat 3), a rep team with club time and a practice a coach can turn into a home game on a phone (beat 4), a
   division with teams so Generate games and publish works (beat 5), and **a parent login whose child has a published
   week** (beat 6).
3. **Beat 6, the family seat:** what does a house league parent sign in to today, and what do they see for their week on a
   phone? Is that screen built, and on which sign-in? Read `docs/projects/active/ONE_APP_PLAN.md` and the family-facing
   routes as leads. If the honest answer is "the end-state family app isn't built yet", say so and propose what beat 6 can
   truthfully show. **No no-login stopgap.**
4. **Beat 4 on a phone:** confirm stage 3's three doors ("Make it a home game", "Cancel this practice", "Trade, give or hand
   back") on a 390 coach screen, and what the coach is told.
5. **Beat 5:** confirm stage 2 closed "a league admin in this seat is refused where the coach was told".
6. **Beat 2's known sightings from the 12-07 walk:** the in-review tile "Handed out 15 of 0", the badge "Changed since sent"
   beside "nothing waits to be sent". Are they still there? Beat 2 is the beat most likely to run long.
7. **Seat swaps:** three logins signed in beforehand on three devices. Does anything sign another seat out (a reseed resets
   passwords and kills sessions; see the memory note on that)? What has to be done the morning of the demo, and in what
   order?
8. **Reset between runs:** can the demo be run twice in a row? What does a run leave behind (a permit added, a schedule sent,
   games published, a practice turned into a game), and does the seed's reset put Kestrel Bay back cleanly without
   disturbing the on-sale pictures, which are shot from the same club?
9. **Where the demo runs:** dev, staging (same database as dev), or production as a prospect preview the way Milton was?
   Name what each choice costs. This is an owner ask.

## What to publish (one Claude Artifact, tabs)

Call `guide` (topics `pages` and `design`) before writing. Tabs:
- **Verdict:** six rows, one per beat, each *ready* / *blocked: code* / *blocked: data* / *blocked: words* /
  *blocked: sign-in*, with the one-line reason and the counted time against the budget.
- **The six beats:** one card per beat with the taps, fields and words above. Use a real screenshot of the shipped screen
  where a beat's screen is in doubt, taken on dev from data that already exists. Phone figures are rows.
- **What Kestrel Bay must hold:** today against needed, as a table (facts in columns, no dotted joins in a cell).
- **Run sheet (draft):** the six presenter sentences, the morning-of checklist (seed, sign-ins, order), and the reset
  between runs.
- **Stage 6 cut:** proposed build sessions, each with what it changes, its size, migration yes or no, and which seat it
  serves. Data-only fixes (the seed) are a separate session from product changes.
- **Asks:** each with options, the flexible option recommended unless a stated reason says otherwise (AGENCY_RULES "Lean
  flexible"), and a **Copy my answers** button. Every walk and call list also carries a **Copy summary** button.

If any tab draws a *proposed* screen rather than a shipped one, run `/design` on it before hand-off. Tabbed pages need the
`[hidden]` rule (memory: tabs otherwise show all at once), so check the tabs with Playwright before handing over. Save a
repo copy as `SCHEDULING_SIMPLICITY_PASS_STAGE6_PAPER_WALK.html`, publish it, and **open it** for the owner. A new artifact
means the same reply lists the first 5 entries of the artifact cleanup queue (CLAUDE.md).

## Rules

- **Builds nothing.** No product code, no migration, no seed change. If a fix looks small, it goes on the Stage 6 cut tab;
  it does not go into the code.
- **Do not run `seed-prospect-demo.mjs` on dev without the owner's yes.** It resets Kestrel Bay, which the on-sale
  pictures are shot from, and a reseed can sign other sessions out. Read the seed and count the data instead.
- **Do not re-run the Playwright sign-in setup** (`--project=auth-setup`) without asking. It signs every other session out.
- **Production: counts and schema only**, never rows that hold a person's information (AGENCY_RULES, 2026-11-18).
- **Disagree out loud.** Ask 13 (Kestrel Bay) was ruled on 2026-12-07. Past rulings are reference, not authority. If the
  evidence says the demo should run elsewhere, or that beat 6 can't be honest until the family app exists, say so on the
  Verdict tab with the evidence. Don't bend the beats to fit.
- Times only through `formatTime()`, the "8:00 a.m." house style, in anything a customer could read.

## Records, at the end

- **Plan:** a new §6e "Stage 6 paper walk (2026-12-…)" with the verdict, the link, and the asks as asked (not ruled).
  Point §5 row 6 at it.
- **Board** (`scheduling-end-to-end`): replace the `next` text (200 characters at most) with "Rule the stage 6 asks"
  and the artifact link. Add this prompt and the repo HTML to the line's `files`. The board JSON is hand-formatted:
  edit it in place, never re-stringify it. Other sessions may have unsaved edits in it, so stage only your line.
- **Claude memory:** update `project_scheduling_end_to_end_walk.md`.
- **Commit only on the owner's yes** (memory: no commit without confirmation), with explicit pathspecs. Run
  `git show --stat HEAD` afterwards.

**Stop when the artifact is open and the asks are in front of the owner.** No build prompt in this session.
