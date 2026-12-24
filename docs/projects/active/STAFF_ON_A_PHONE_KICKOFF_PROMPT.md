# Staff on a phone — kickoff prompt (Session 0)

Paste into a fresh chat: **Read and follow docs/projects/active/STAFF_ON_A_PHONE_KICKOFF_PROMPT.md — Session 0**

Written 2026-12-24 on the owner's request: *"walk through every screen in stages for the backend users of each portal
from a mobile perspective and recommend changes we can make to make it a true mobile experience along the way. As we
identify themes that we want consistent across our app, log them in our design rules so each subsequent review will
keep them into consideration."* He left the phasing to us. This prompt proposes it; he rules it.

---

## 1. What this project is

A new project, **Staff on a phone**. Every screen that a person who *works* in the product uses (coaches, club staff,
tournament staff, game-day volunteers) is walked at phone width, stage by stage, and each stage ends with drawn
proposals the owner rules, then builds. Along the way, every theme the owner wants consistent becomes a written,
numbered rule in **one phone standard** that every later design and UX review reads first.

**End state:** a staff member can do every job they do from a phone without pinching, hunting, or hitting a desk page;
every job they shouldn't do on a phone says so plainly and stays reachable; and the rules that make that true are
written down, enforced by the layout sweep where they can be measured, and loaded by `/design` and `/ux` on every
future review.

## 2. ⚠ Read this first: most of the measuring is already done, and two stages already exist

The owner's request reads like a new walk from zero. Neither part of that is true, and pretending otherwise would plan
the same screens twice:

- **The 2026-12-19 One app evaluation already measured 440 screens at phone width**, including every staff surface:
  paid coach portal 125, free coach 12, club admin 149, tournament admin 42, volunteers 5. It graded each area and found
  the defects by count (targets under 44px, fields under 16px, tables wider than the screen). Read the table and grades
  in `ONE_APP_PLAN.md` §9 Track C. The instrument is local, not in git: `.probe/one-app-eval/` (`capture.mjs`,
  `summarize.mjs`, `compose.mjs`, `build.mjs`, `check.mjs`). **Reuse it. Do not write a new capture tool.** Recapture
  (code has moved since 12-19), but compare against the 12-19 numbers so the owner sees what moved.
- **One app Track C already holds the staff part of this project:**
  - **C5 · Staff phone jobs:** "the jobs done from a phone match the coach portal's best", in pieces, house league
    first (ruled L2). This is R5's phone audit.
  - **C8 · One navigation for everyone:** added by the owner 2026-12-22; a navigation deep dive for every kind of user.
    **Camps must not open on production with the camp instructor stuck on My sessions in the app.**
  - **C7 · Scoring and the gate with no signal:** its own design session first.
  - Already ruled and binding here: **F1** (desk jobs stay reachable with one quiet line, "Best on a computer", and are
    not redrawn; its list of jobs, and the page's two other columns, *phone first* and *fine on a phone*), **H1** (16px
    fields on a phone everywhere, computers keep their size), **D1–D3**, **E1**, **G1**, **A2**, **A3** as amended
    2026-12-22, **P5**, **P6**.
- **The coach portal has already had six or more phone projects** (`docs/projects/archive/COACH_MOBILE_EXPERIENCE_*`,
  and in `active/`: the phone bar, list frame, money, practice plans, roster chrome, tryouts, ledger filter, account
  sheet). It is the benchmark the other portals are graded against (memory: *Portal = the benchmark*).
- **Phone rules already written down, in four places that don't know about each other:**
  `docs/agents/design/NAV_STANDARD.md` (bars, More sheet, tiles, tabs, one level down, the "?"),
  `docs/agents/design/TABLE_AND_LIST_STANDARD.md`, the One app plan's **ten standing rules** (not put to the owner as a
  list; each one is in force only as far as an answered question carries it), and `memory/design_decisions.md`
  (1.6 MB: no reviewer reads it whole, which is the real reason the owner's "log them in our design rules" needs a new home).

**Ask 1 of this project (recommend: yes):** this project **takes over C5 and C8** from One app Track C. Track C keeps
C1–C4, C6 and **C7** (a technical capability with its own design question, the two-volunteers conflict). Until he says
yes, do not edit the One app plan or its board line. Once he does: in the same commit, C5 and C8 in Track C each become
one line pointing here, and the One app board line's "remains" drops them.

## 3. Who and what is in scope

**People:** decide from the code, by what each seat can open, never by a role's name (the same rule as N10).
Expected seats (verify them; a helper can do the census):
- **Club:** owner, admin, registrar, treasurer, league admin, head of rep teams, head of a level, fields and permits,
  website and announcements (the four Club seats Stage 3 choices included), tournament director/staff inside a club.
- **Tournament-only organization:** director, staff.
- **Coaches:** paid portal head coach, assistant, any other staff role on a team; the free coach portal.
- **Game day:** scorekeeper, gate/check-in, camp instructor (and officials, if any screen is theirs).

**Out of scope:** platform admin and the support console (owner-only, at a desk); marketing pages; fan, follower and
public pages (One app Track C, C3 and C4); families (One app R2 and the family accounts project).

**Widths and containers:** 412×880 for the captures, spot checks at 360 (the narrowest) and 768 (a tablet wears the
phone's chrome at 900 and under, NAV_STANDARD). Both the phone browser and inside the app (the app's user-agent
marker; the installed web app counts as inside the app, C1-B ruling 4). Capture on **staging** (it shares the dev
database), never a whole-product sweep on the dev server (owner 2026-10-13).

**A screen gets a verdict, not necessarily a redraw.** Every staff screen lands in one of F1's three columns:
**Phone job** (redrawn to the coach portal's best), **Fine on a phone** (fixed to the standard, not redrawn), **Desk
job** ("Best on a computer", reachable, not redrawn). Proposing a move between columns is an ask, with a reason.

## 4. The phone standard: where "design rules" live from now on

Create **`docs/agents/design/PHONE_STANDARD.md`**, shaped like `NAV_STANDARD.md`: a table of numbered rules (**PH1,
PH2, …**). Each row gives:
- the rule, in one or two plain sentences;
- **Ruled** (owner, date, the stage and ask that ruled it) or **Proposed** (not enforced; names the stage that will
  ask it);
- what it applies to and its exceptions, each with a stated reason (memory: *Lean flexible*, *Staff tools' nav = coach/admin nav*);
- **Held by:** the sweep rule or guard test that fails when it breaks, or "not yet held".

**Seed it in Session 0**, without inventing anything: the ten standing rules (keep their ruled/proposed status exactly
as the One app plan words it), H1, F1 and its list, and the memory rules that already bind phones (*Phone figures are
rows*, *Money figures are one band*, *No dotted lines in cells*, *Staff tools' nav = coach/admin nav*, the 44px floor).
**Never restate another standard; point at it.** A nav rule stays in NAV_STANDARD and the phone standard links to its
N-number. Two copies drift, which is how this repo ended up with four homes.

**Make every later review read it.** Add it to the load lists of `memory/agents/design-review-agent.md`,
`memory/agents/ux-flow-agent.md`, `.claude/commands/design.md` and `.claude/commands/ux.md` as *binding for anything
at phone width*. These files are not on the watched-automation list, but the change alters what every later review
reads: give it its own commit with a message that says so.

**How a theme becomes a rule, every stage:**
1. The stage's walk opens with **the standard check**: its screens against every Ruled rule. Breaking a ruled rule is a
   finding to fix, not a question to ask again.
2. A new pattern the stage finds that should hold everywhere goes to the owner as its own ask: *"Make this a rule
   everywhere?"*, with a count of the screens it would change in other portals (the census answers that), and a
   recommendation.
3. Ruled: it goes into the standard **in the same commit as the ruling record**, with one dated line in
   `memory/design_decisions.md` pointing at its PH number. If it can be measured (targets, type floor, field size,
   tables wider than the screen, rows of controls above content), the stage's build adds it to the layout sweep, as C3-A
   did with `app-floor`, and the row's "Held by" names it.
4. A later stage may propose changing a ruled rule only as an ask with its reason. It never quietly works around one.

## 5. The ladder (proposed: the owner sets the order)

Order by: **the frame first** (every later drawing sits inside it), then **how often the job is done on a phone ×
how weak today's grade is × how big the surface is**. On 12-19 the club admin was the largest and weakest (149 screens,
55 of 59 with fields under 16px, C+ house league, C Help/Setup); the coach portal is the benchmark and goes late.

| Stage | Covers | Notes |
|---|---|---|
| **S0 · Census, standard, ladder** | Fresh capture of every staff screen; a verdict per screen; grades against 12-19; the phone standard seeded; this ladder; Stage 1 drawn | This session |
| **S1 · Getting around (was C8)** | Every seat's bar, More sheet, back arrow, way back to Today, staff tools (camp instructor's bar, the Today row on the shared Account sheet); A2's open question for staff tools | Watch the camps deadline (§2) |
| **S1b · The floor** | Ruled rules applied once across every portal instead of stage by stage: 16px fields (H1), 44px targets, anything else Ruled by then that touches shared styling | **First check what C2 already delivered** (it carried 16px fields and the Back stack). Build only the gap |
| **S2 · House league** (C5's first piece, L2) | Sign-ups (P6, ruled as a direction), the schedule toolbar, the season's tab row (D2), approve from an alert | Registrar and league admin |
| **S3 · Families and people** | Look up a family and message them, People and members, documents | Duplicates and merging are F1 desk jobs |
| **S4 · The club's day** | Calendar, close a place and tell everyone, Permits & venues, Events and camps, Communications send, a notice or photo on the public site, sponsors | |
| **S5 · Club money** | Who paid and what is waiting, payment requests, payouts, Accounting as rows, the treasurer seat | Budget build, BvA by line, the ledger are F1 desk jobs |
| **S6 · Rep teams for the club** | Head of rep teams and head of a level: teams, rosters, coaches, tryouts (admin side) | |
| **S7 · Tournament staff** | Game-day Dashboard, check-in, staff kit, results and scores, schedule changes, messages; the review strip (G1); settings (C); the bracket editor (D: an F1 candidate) | |
| **S8 · Game-day volunteers** | Scorekeeper, gate, camp instructor: their screens, not the no-signal capability (C7 stays in One app) | |
| **S9 · Coaches** | Paid: Documents (D), Help (D), Insights and money tables (C+), the roster list (D3), coach budget rows (D1), forms; assistant and other staff seats. Free: E1 | Benchmark portal; expect few redraws |
| **S10 · Help, Setup, first run** | P5 across every portal: the frame, phone topics only, app words | |
| **S11 · Close-out** | The whole sweep against every Ruled rule; the standard tidied; help guides checked | |

Stages are sized for drawing, not building: each drawing produces its own build brief with sessions sized for one chat.
**The next stage's drawing may start once the one before is ruled, not built.**

## 6. Every stage's cycle (the owner's deep-dive pattern, memory: *A deep dive = walk, then stages*)

1. **One owner page per stage** (a Claude Artifact, HTML; search `list_artifacts` by title first and update rather
   than make a twin). Tabs: the measured walk (stations in the order the seat meets them: *as built* = fresh captures
   and measured numbers; *my read*; Keep · Reshape · Not yet questions with a recommendation); the standard check; **the
   end state drawn at true phone size from the shipped components** (before = capture, after = drawn,
   NEW/RESTYLED/UNCHANGED tags, each ask beside the drawing that answers it; never a drawing that looks like today);
   the asks with one checkbox per option; a **Copy summary** button. Run `/design` and `/ux` on it before hand-off,
   check the tabs in a browser (the `[hidden]` rule), and **open it** for the owner after publishing.
2. The owner pastes the summary back. Record the rulings as ruled (in the plan), move the ruled themes into the
   standard, and leave the unanswered ones open (memory: *Agreement ≠ a go to build*: ask build-now vs later).
3. Build brief → builds in fresh chats → each ends with `/simplify` (when it adds an abstraction), `/review`, `/docs`
   (staff flows change, so the help guides do), `npm run check:layout -- --changed`, and a checkable walk (20–50 steps,
   one action per step, exact logins, Copy summary) with its ledger section.

## 7. Session 0: what to produce, and where to stop

1. **Census** (delegate the reading; open the cited lines yourself before relying on them): the seats and what each
   can open; every staff screen from `scripts/layout-screens.mjs`, plus any staff screen the list lacks (say which).
2. **Capture** on staging with the 12-19 instrument, per seat. Measure what 12-19 measured, plus: the type floor (C3
   ruled 12px on the app's own pages only; whether it extends to the portals is an ask), dialogs vs sheets, and rows of
   controls above the first content.
3. **The page** (one artifact, the §6 shape): what moved since 12-19, grades per area and seat, every screen's F1
   column, the cross-portal themes, the seeded standard (Ruled/Proposed), the ladder, and **Stage 1 (getting around)
   drawn as its end state** with its asks. Ask 1 (§2) and the ladder order are asks on it.
4. **The files:** `STAFF_ON_A_PHONE_PLAN.md` and `STAFF_ON_A_PHONE_PM_BRIEF.md` in `docs/projects/active/`,
   `docs/agents/design/PHONE_STANDARD.md`, a saved copy of the page, a board entry in
   `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (hand-formatted; never re-stringify the file) and one TODO line.
5. **Stop** once the page is open in front of the owner. No build in Session 0.

## 8. Do not

- Do not re-measure as if 12-19 never happened, or write a second capture tool.
- Do not touch One app's plan or board line before Ask 1 is ruled.
- Do not merge workspace bars, or reopen the parked navigation-frame unification (2026-11-05) or A1's "bars keep their
  destinations". S1 may question them **only as asks**, with reasons.
- Do not redraw an F1 desk job for a phone.
- Do not restate a NAV_STANDARD or TABLE_AND_LIST_STANDARD rule inside the phone standard. Link to it.
- Do not put a rule in the standard as Ruled unless the owner ruled it, and do not drop a 12-19 rule's bracket of what
  carries it.
- Do not add release timing to the plan (memory: *No release timing in plans*).

## 9. Traps that cost earlier sessions

- Words in a walk are traced to the branch that renders them, not to a plan.
- Fixture logins use `UATPassword2026!`. Coach walks use **uat-rep-club**, not the plan-walled uat-test-org team. Club
  seats walks hold logins for the newer seats.
- Shared working copy: stage explicit paths, check `git show --stat HEAD` after each commit, and do partial commits out
  of shared files (the board and the ledger are edited by other sessions all day).
- One apostrophe in a hub's script kills every tab; tabbed pages need the `[hidden]` rule. Check in a browser first.
- A new artifact means listing the first five artifact-cleanup candidates in the same reply (CLAUDE.md).
- Commit only after the owner confirms.
