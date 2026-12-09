# Board Ready · Stage 3, The club's people and their documents — drawing kickoff prompt

**Use this to start a NEW chat** (`/clear`): *"Read and follow `docs/projects/active/BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_DRAWING_PROMPT.md`."*
This is a **drawing session, not a build**: no product code changes until the drawing is ruled and a build prompt is written
from it. Written 2026-12-09 (owner: "give me the prompts to kick off Stage 5 Part 5 and Stage 3").
Model: Opus (the first step is a `/legal` read of what the club may keep about its helpers, then a drawing).
**A second chat is running Stage 5 Part 5's drawing at the same time.** See "Running beside Part 5" at the end.

## Why this session exists now

Item 4 of the eight things a club board asked for: *"Track volunteers (coaches, parent helpers, board) with documents
attached. The club defines each document type and how long it lasts (police screening = 3 years from receipt), gets told
when one is near or past expiry, and can email those who need a new one."*

The owner's order of 2026-11-20 (`BOARD_READY_PLAN.md` §7b) put this after Club Communications, because its reminders and
groups use that project's coach and board email windows. **Club Communications closed 2026-11-28, so nothing blocks this
stage.** Stage 3 needs neither forms nor events. It was last in the queue only for sequence; the owner has now called it.

## Read first

- `BOARD_READY_PLAN.md`: §1 item 4, §3 (the "Item 4" bullet, overruled by Q2), §4, §5 "Stage 3", §7 Q2 and Q4, §9 (gates).
- `BOARD_READY_PM_BRIEF.md`.
- **⚠ The plan's census of what exists is from 2026-11-10 and is stale** (fact 4: "people are scattered… documents exist
  only for players… absent"). Since then Team Structure (levels, who runs a team, closed 2026-12-08), Club Communications
  (coach and board email windows, live coach groups), the staff-access review and club time all shipped. **Census it again
  before drawing anything**, from the code, and hand the broad reading to helper agents (`CLAUDE.md`: helpers, then open the
  cited lines yourself). What you need from the census: every place the product holds an adult who helps run a club (members
  and their roles, rep staff on a team, house league coaches that have only a name and email, officials, the public Board
  tab), how each is added and removed, and how a person's team assignment is made today (that is where the warning lands).
- **Documents that already exist are for players** (rep document templates, signed waivers). They are not this stage.
  Find them, name them, and keep the two apart on screen and in words.
- **Shipped pieces to draw from**, never from memory (`feedback_draw_controls_from_shipped_component`): the club
  Members place and its Manage member window (capability overrides in `lib/roles.ts`: a seat the club can grant, which is
  how "the documents seat" should work); the Communications place and its send windows (colleague mail, never family
  mail: two mail paths, never mixed); a permit's private file and its signed link (the storage pattern); the club's
  Settings; the public Board tab (ruling R1).
- Memory: `project_board_ready`, `feedback_lean_flexible_bring_doubt_to_owner`, `feedback_no_dotted_lines_in_cells`,
  the UI conventions in `reference_memory_index_settled.md` (read before drawing any control, window, list or export).

## What is already ruled (do not re-open; if you disagree, argue from the reason, out loud, before drawing)

1. **Documents are generic** (owner 2026-11-10, Q2). The club names the types ("Vulnerable sector check", "Respect in Sport",
   "First aid"), each with a default expiry (N months from the date received, or never) and who needs it. **No list of
   allowed or banned documents, and never copy that says "you can't keep a police check here".** What stays our job is who
   can open the files, and what our terms say about a club storing sensitive files (`/legal`).
2. **Warn, never block** when a person without a valid required document is put on a team (Q4).
3. **People is admin-only and never public.** The Board tab keeps names and roles only, never contact details (R1).
4. **One person, many hats, each with its season.** The list fills itself from the seats and rosters that already exist;
   parent helpers who never sign in are added by hand or by CSV. A match between two records is a question the club
   answers, never a silent merge (the standing "a match is a question" ruling).
5. **Per document:** a saved file in a private bucket with signed links as permits do, the date received, an expiry that
   defaults from the type and **can be set per document**, and who recorded it. Files are opened only by seats the club
   grants to documents.
6. **A status board:** Valid · Due soon (the club sets the window, e.g. 60 days) · Expired · Missing, filterable by hat.
7. **Reminders:** an automatic notice to the person before expiry and on expiry, and "Email everyone who needs a new one"
   through the Communications composer (colleague mail).
8. **Groups:** People only **adds** groups to Communications; it does not rewire the live coach groups already built.
9. **Gates (2026-11-10, §9):** Board Ready stages ride League Plus and both Club bands. No price or plan restated here; see
   `docs/agents/strategy/PLAN_PRICING_FACTS.md`. Confirm with `/strategy` if the drawing needs anything the plan didn't ask.
10. **Lean flexible** (owner 2026-12-07): where a choice is open, the more flexible option is the default, a restriction needs
    a stated reason, and a doubtful call is an ask with the flexible side recommended.

## `/legal` comes first (CLAUDE.md: before hand-off, and here before drawing)

This stage changes what the product keeps about **people**, and the files are the most sensitive thing a club will have put
in it (police checks). Run `/legal` before the drawing and again on the finished page. It should settle, in its own file under
`docs/agents/legal/`: the club's role and ours under the Data Terms for a stored screening file; how long a file and a
record are kept, and what happens when a person leaves or a season ends; who may open a file and that opening is logged;
what a reminder email may say (no document type or result in a subject line, role-based mail to a volunteer carrying no
offer); a person's right to see and have deleted what the club holds about them; and the wording a club sees when it adds a
file. **A policy that would promise what the product doesn't do is a defect to route to `/plan`, not wording to soften.**
⚠ The Privacy Policy is one dated version for the whole release and its text is frozen once in force: **do not publish or
re-hash any version from this session.** Draft sentences go in `docs/agents/legal/drafts/` with "Effective date: none yet".

## What the drawing has to decide (ranked asks for the owner at the end, each with a recommendation)

1. **Who is a person, and how the list fills.** Which existing records become rows (members by role, rep staff, house league
   coaches, officials), how a person who holds two records appears once, how a parent helper is added by hand and by CSV, and
   what happens to a row when its source seat is removed.
2. **Hats and "who needs it".** How a club says "all coaches", "on-field helpers", "board" needs this document, given that
   hats come from seats, teams and what the club types in. One question: is a hat a fixed list or club-named?
3. **Document types.** Name, default expiry (months from received, or never), who needs it, the due-soon window (per type or
   one for the club), and what happens to documents already held when a type is edited or retired.
4. **The file.** Size and type limits, one file or several per document, replacing a file with a renewed one (is the old one
   kept, and for how long), and who opens it: which seats get "documents" by default, how a club grants it to one more
   member, and where an open is logged.
5. **The status board.** Columns (a fact gets a column; no dotted lines), filters, the Missing rule for a person a required
   type applies to, sorting by soonest expiry, and an export.
6. **Reminders.** Who is emailed (a person with no account only has an address), how many days before, how often after, what
   the email says and what it does not say, the club's own copy of what was sent, and the "Email everyone who needs a new
   one" window built on the shipped send window.
7. **The warning.** Where "this person has no valid {document}" appears when someone is put on a team (rep staff assignment
   from Team Structure, house league coach rows, the staff windows), its words, and that it never blocks.
8. **Leaving and seasons.** What a season roll or a removed seat does to a person's row and files, and how long a departed
   person's record is kept (`/legal`).
9. **What the person sees.** Can a signed-in person see their own documents and upload a renewal, or is it the club's record
   only in this first pass? Recommend the flexible answer if `/legal` allows it; draw both if it is close.
10. **The phone.** The status board and a person's page on a phone (rows, not tables of figures).
11. **The plan without it.** What a club below the gate sees (hide the entry point; no dead end).
12. **The words** for people, hats, documents and statuses, one spelling everywhere (`npm run check:spelling`).

## The stations to draw (desktop and phone, true size, in the house layout)

A. The People place in the club's admin and its entry in the nav. B. An untouched People list, filled from the seats.
C. One person's page: hats and seasons, their documents, adding a document with a file. D. Document types: defining one,
editing one, the plain empty state. E. The status board. F. Reminders: the automatic notice a person gets, and Email everyone
who needs a new one. G. The warning on a team assignment. H. A seat without the documents grant and one with it. I. A
person who left, and a closed season. J. The plan without the stage.

## How to run it

- **Mockups are a Claude Artifact HTML page**, never the canvas, in the house layout (sticky tabs, *Everything* / *Show only
  what differs*), whole-screen at true size (`feedback_mockups_as_claude_artifacts`). The coach portal's written formatting
  rules are the benchmark. Every highlight is clickable. Open the published page for the owner after publishing.
- **Run `/design` on the mockup before it goes to the owner** (`feedback_always_run_design_on_mockups`); `/ux` on the person's
  page and the phone; `/marketing` on every new word after the rulings.
- **Product-owner summary first** (`AGENCY_RULES.md`): what the club sees and does differently, the benefit, role differences.
- **End with the asks**, ranked by how much they change, each with a recommendation, in a paste-back block on the page.
  Record the rulings as ruled in `BOARD_READY_PLAN.md` (Stage 3 and §7b) and the Board Ready board line in the same commit,
  add the drawing to `BOARD_READY_PROMPTS_INDEX.md`, then write the build prompt (migration first, dictionary and snapshots in
  the same unit of work). **No commit without the owner's yes.**

## Out of scope

- Players' own documents and the rep document templates.
- Ordering or integrating a police check, or any outside screening service.
- Contact details on the public Board tab (R1 stands).
- Stage 7's instructor records (camps), beyond leaving room: an instructor is one more person with hats.
- Moving or rewiring Communications' live groups.

## Running beside Part 5

Stage 5 Part 5's Session 1 (team sign-ups) is drawn in another chat today. Both are drawing sessions, so neither writes
code. Shared serial points: (a) edit only your own Stage block in `BOARD_READY_PLAN.md`; (b) stage explicit paths and use a
private index for shared files (plan, prompts index, board JSON, ledger); (c) neither takes a migration number until its
build; (d) **the Privacy Policy version is one text for both**, so each puts its sentences in its own draft file and the
release session merges them; (e) if you find Part 5 needs a person record (its team list picks adults from "the coaching
staff"), say so in the plan, do not build it.
