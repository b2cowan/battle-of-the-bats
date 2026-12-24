# One app — Track C, stage C3 "The app's own pages": the drawing session

**Paste into a fresh chat:** "Execute docs/projects/active/ONE_APP_C3_DESIGN_PROMPT.md"

**The go, and what it covers.** The owner asked for this prompt on 2026-12-23, after C2-C's walk passed (25 of 25, ledger
§719). Pasting it is his go for **the drawing session only**: look at the screens, draw the proposal, publish it for him
to rule. **No code is built in this session.** The plan says C3 gets "its own drawing" first (`ONE_APP_PLAN.md` §9, stage
table), and B1 was ruled "Reshape … drawn in its own session". The build is a second prompt, written after he rules.
No commit, push or release without his yes.

**Why C3 now.** It is the first five minutes of anyone who downloads the app with no account, and the Google closed-test
testers will spend their time on exactly these screens. It is also the review Release 1 promised ("the app's own pages
reviewed on a phone") and the one the first evaluation owed. The plan says it can run before or during the closed test.

## Ruled already (binding; the words he ticked are in ONE_APP_PLAN.md §9, "Track C rulings")

| | Ruled |
|---|---|
| B1 | **Discover, Scores and Following: Reshape.** What you follow comes first; the whole card opens the tournament (no "View tournament →" text link inside a tappable card); filters fold into one row. **Drawn in its own session: this one.** |
| B2 | **Empty screens: Reshape.** One sentence and one next step ("Find a team to follow"), not "Nothing on this week." |
| P1, P2, A1 | **Shipped in C1-A** (walk §702, 43/43): the bare logo mark at the left then the page name on first-level pages; a back arrow and the page name one level down. Do not redraw the bar. |
| Rule 10 | **App words:** nothing in the app says "click", "sidebar", "new tab" or "scan with your phone". C2-B built part of this; find out what is left before drawing "Get the app". |

Standing rulings that bind the drawing: bars never shrink on scroll; back is the arrow only; 44px targets; one lime per
screen; Warm and Dark both; nothing in the app names a plan or a price (a guard test pins it, so "Plans" inside the app
needs care: check what the page may say); a row is a door (the whole row opens, at most one worded action on it).

## What the evaluation found (2026-12-19; **a lead, not evidence: it predates C1 and C2, so recapture before drawing**)

Source: the owner page <https://claude.ai/artifact/Eq9vvEJtdwb8xJtzJgxZXX> (tab 2, "the walk"), saved copy
`docs/projects/active/one-app-evaluation/`, captures in its `shots/` (`app-follower-*.jpg`). Its measured census: 46
screens; smallest text 8.6px (the place cards on Today; Discover's labels 9 to 11px); 18 screens with a target under 44px
(filter pills 40px, the "Past events" line 29px, "← Home" 18px).

- **Today, a new fan:** three "nothing" lines, a heading with nothing under it, half a blank screen, no next step.
- **Discover:** search, two empty headings, filters and a view switch come before the first tournament, which starts
  almost half-way down.
- **Scores and Following:** read as web pages (controls first; a text link inside a card that is itself tappable).
- **Account sub-pages are thin:** Help is a page with one row; Plans is two paragraphs; Appearance repeats its own title;
  **Get the app inside the app asks you to scan a code with the phone you are holding.**
- **Inbox:** rows mix five icon styles and only some have a chevron; a club owner's list is ten screens long (rows run
  four lines). The coach's Today and the Schedule are the benchmark: "the best of the app's own pages".
- **Sign-in:** a different heading style from the app around it; its bar highlights "Sign in" while you are signing in.

## What to do

1. **Open with the plain-language summary** of what a new fan sees and does differently, then the asks below, before
   drawing anything. Read `ONE_APP_PLAN.md` §9 (stage C3 row, rulings B1/B2/P1/P2, the "What this track does not do"
   note), `memory/design_decisions.md`, and the shipped code for these screens (consumer pages under `app/`,
   `components/consumer/`, `lib/consumer-page-bar.ts`, `components/shared/PageBar`, `LoadingState`, `PageNotice`).
   **Before stating any fact about a screen, open the code or the capture.** The evaluation was wrong five times when the
   C1/C2 brief mapped it; a helper's summary is a lead.
2. **Recapture today's screens** at the phone width the earlier captures used, **as the app** (`html[data-app-shell]`
   path), for the new fan (no account, no team) and a signed-in follower. The capture instrument is local only:
   `.probe/one-app-eval/` (`capture.mjs`, run from the repo root). A new fan needs a login with no family team: no fixture
   has one on dev; ask the owner, and do not read a real family's row (owner 2026-11-18). Cover: Today, Discover, Scores,
   Following, every Account page (home, Plans, Help, Get the app, Appearance, alerts), Inbox (a coach and a club owner),
   sign-in and sign-up, and **every empty state** among them.
3. **Draw the END STATE, not an intermediate one** (owner 2026-10-17, Club Tier Stage 5: an "after" that looks like today
   is not reviewable). One proposal screen per surface, **before = the recapture, after = drawn at true size**, each
   changed part tagged NEW / RESTYLED / UNCHANGED, the question beside the drawing that answers it. Draw from the
   **shipped** components (the bar, the row, the loading line, the notice), never a fresh imitation. Warm and Dark.
4. **Put each doubtful call to him as an ask, flexible recommended** (AGENCY_RULES: lean flexible), with a Keep, Reshape,
   Not yet choice and a notes box. Candidates to widen into asks:
   - What a new fan's **Today** is when there is nothing to show: one sentence and one door ("Find a team to follow"),
     or Discover's best content in place of it.
   - **Get the app, inside the app:** the page that asks you to scan a code is a dead end in the app. Reshape it, or
     hide the row inside the app (a link that cannot work is a defect; hide the entry point).
   - **Plans inside the app:** what the page may say given "nothing in the app names a plan or a price".
   - **Help is one row:** keep the page or take the row straight to the Help hub.
   - **Inbox rows:** one icon style and a chevron on every row; the ten-screen list (group, collapse older, or leave).
   - **Sign-in:** the app's heading recipe; stop highlighting "Sign in" in the bar while signing in.
   - **The 8.6px type** on Today's place cards, Discover's 9 to 11px labels: a floor (suggest 12px), what yields.
   - **The 18 targets under 44px:** list each one; the drawing fixes them all, no exceptions without a stated reason.
   - **Anything you find the evaluation missed.** Push back where a ruling or the evaluation looks wrong, out loud, from
     what the code does. Widen the question if the evidence is wider than the ask.
5. **Build order, stated but not built:** end the drawing with a short stage ladder (what ships in C3-A, C3-B …, each
   small enough for one session), the layout and guard checks each would add, and what rides on each ask.
6. **Publish as a Claude Artifact** (HTML page, never the canvas; search `list_artifacts` by title first and update
   rather than twin; read the artifacts `guide` first). **Run `/design` on it before handing over.** Playwright-check
   that any tabs actually hide (the `[hidden]` rule) and that the page's script parses. Give it a **Copy summary**
   button, a checkbox per option, and clickable highlights. Open the link for him (`Start-Process`). Save a copy under
   `docs/projects/active/` and link it from the plan and the board line, replacing the old text (board = the only home of
   status). When a new artifact is created, the same reply lists the first five entries of
   `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` with a delete or keep recommendation each.
7. **Stop there.** When he pastes his rulings back, record them in ONE_APP_PLAN.md §9 "as ruled", then ask: build now,
   or in the project? (Agreement is not a go to build.) Then write the C3 build brief as its own file, in the shape of
   `ONE_APP_C1_C2_BUILD_PROMPT.md`.

## What every session here keeps to

- Disagree out loud, before the work. Do not manufacture disagreement.
- A computer is unchanged unless an ask says otherwise: these are rulings about the app on a phone.
- One way to tell "inside the app": `lib/app-shell.ts` and `html[data-app-shell]`. No second detector.
- Build nothing in this session; no schema; no plan gates. Phone checks on the Pixel need it unlocked and awake; ask.
- A closed season stays one page and a team with no live season has one door (CLAUDE.md): nothing drawn here shows a
  live tool for such a team.
- Other sessions share this working copy: stage explicit paths only; check you are on `dev`; **ask before any commit or
  push**; no commit footer naming an assistant.
- No production rows holding a person's information (owner 2026-11-18). Product-owner voice in every message to him.
