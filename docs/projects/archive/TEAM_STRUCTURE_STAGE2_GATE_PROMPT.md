# Team Structure — gate prompt, Stage 2: people who run a level

**Rulings:** the owner ruled all 21 Stage 0 asks **A** on 2026-12-03; Stage 2's own asks are already among them:
**j** (what a level lead changes), **k** (a level as an email audience), **l** (no Families book for a lead), **m** (who runs a
level is set on the person), **n** (a lead's name never on the public site), plus AD-2 (a lead is a limited member who may
write, not a new role). Stage 1 is built, committed (`2cf6acb96`, `a67caf154`) and walked (§623, 42 of 42).
**Plan of record:** [TEAM_STRUCTURE_PLAN.md](TEAM_STRUCTURE_PLAN.md) — read §2 ("People who run a level: half built"), §3, §7
(j to n), §8 (AD-2), §9 (the ~30-copies finding) and §6 Stage 2 before anything else. **PM brief:**
[TEAM_STRUCTURE_PM_BRIEF.md](TEAM_STRUCTURE_PM_BRIEF.md). **Stage 0's drawing**, tab 6 holds `/legal`'s written conditions:
https://claude.ai/artifact/NdkBpSVh8uTAQabfaGmv8c (source `.probe/team-structure/src.html`; the built HTML is 2.3 MB, never read it whole).

**This is a GATE session, not a build.** Nothing is built, no migration is written. It ends with one drawing and a list of
asks for the owner. The build prompt is written only after he rules them (the way Stage 1 went: gate, rulings, then build).

## What every session here keeps to

- **Settled rulings are not re-asked.** A ruling the code makes impossible is an owner question: stop and say what you found,
  with a recommendation.
- **Argue from the code, and disagree out loud.** Every citation is a lead until you have opened it. Say so before building
  anything if the code and this prompt disagree.
- **One spelling:** "level", "age group", "label"; a lead is "a level lead" in our words, and the **club names the role**
  ("VP of Select" is Milton's word, never ours). `npm run check:spelling`.
- **Every new sentence goes through `/marketing`.**
- **One shared working copy.** Stage explicit paths; for a file with other sessions' lines in it, commit from the index
  (a commit with named paths takes the whole working-copy file). Ask before any commit.
- **No production rows.** Counts and schema only (`AGENCY_RULES.md`); who a person is, on dev or by the owner.
- **Records in the same unit of work:** the board line (`team-structure`, replace its text), the plan's Stage 2 section.
- **A new artifact comes with the five cleanup candidates** (CLAUDE.md).

## What the person sees and does differently (for the owner; confirm or correct it in the drawing)

**A level lead** (Milton's VP of Rep, VP of Select) signs in and sees **their level's teams and nothing else club-wide**. On
those teams they can change the team's details, start the next season, close and reopen a season, set coaches, run tryouts
and handle documents. They read the club's one money figure per team and never move money. They can't add or archive a team,
can't open the Families book, Sponsorships or another level, and never see a level they don't run. One person may run
several levels. **An owner or admin** sets who runs which level on the person's own page (Manage member); the level only
shows it. **A club** can email "a level": the families of that season's rostered players on the level's teams and those
teams' coaches, as two sends, as the club, no addresses shown; a lead can send to their own level only. The public site
never names a lead.

## What to do (Session A)

1. **Find out who a level lead actually is, in code, first.** The write rule is `lib/club-team-route.ts:39` (owner or admin
   only), and owners, admins and treasurers are never limited (`org_member_rep_group_scopes`; plan §2). So "a limited member
   who may write" needs a role that can be limited AND can hold Rep Teams. Open `lib/roles.ts`, `lib/member-access.ts`,
   `lib/api-auth.ts` and the Manage member route and answer: **which role is Milton's VP of Select, what can that role open
   today, and what is the smallest change that lets them write inside their limit?** If the answer is not "AD-2 as written",
   stop and say so: it is the biggest risk in the stage.
2. **Census the write rule (the stage's real size).** Every copy of "owner or admin": the shared guards in
   `lib/club-team-route.ts`, the inline copies under `app/api/admin/rep-teams/**`, the 7 screen `canWrite` flags, and the
   ones in tryouts, documents, coaches and seasons. For each row: file:line, what it protects, **lead may / owner-admin
   only / needs a new rule**, and whether the route checks the team's level against the caller's limit (the **limit must be
   enforced on the server for every write**, a hidden button is not a guard). Say how many copies one shared guard replaces.
3. **Check what a lead must NOT reach** (each a file:line answer): Families, Sponsorships, other levels' teams (a 404, never
   a 403, as `resolveClubTeam` does), club-wide settings, the levels/age groups/labels window, money moves, bank and
   reconciliation, the audit log, Members, exports, search, the activity feed and notifications (a lead's count must not
   leak other levels). Anything that leaks today is a finding even if no one has been given the limit yet.
4. **Fold in the four carried items:** S2-08 (create, rename and delete of a level checks the limit; chore w already
   scoped them to the club), the silent count request for a limited admin (`CLUB_TIER_STAGE13_NAVIGATION_JOURNEYS_PLAN.md`
   ~680), Access Sweep 3's club-wide permit a limited member can save, and journey J10's one line of orientation for a
   limited member. Open each and say whether it is still true.
5. **The level email.** Find where Communications builds audiences (the house league division audience is the precedent),
   how a send reaches a family (the family envelope, the club's unsubscribe, replies to the club), and what a lead's audience
   would be derived from (their limit, server-side, never from the page). Note the write is **two sends**.
6. **Money:** list every surface where a lead would read a team's money and confirm each is "the club's one cash figure" and
   never the coach's own book (BD 2026-11-06, "Coach books stay the team's").
7. **Dictionary:** correct `DATA_DICTIONARY.md` ~327 ("visibility AND edit" is wrong today; the code reads only).
8. **Read the live walk, as the person.** Sign in on dev as Milton's limited member (if no such fixture exists, say what is
   missing and what it would take; seeds sign everyone out, so **never run one mid-walk, and ask first**) and capture, at 390
   and 1280, what they see today: Rep teams, a team page, the sidebar, notifications, Communications. Those captures are the
   drawing's "before".
9. **`/legal` first, before the drawing is handed off** (CLAUDE.md: a change to what the product emails or shows about
   people): the written conditions from Stage 0 tab 6 (level email goes as the club through the family envelope; families =
   guardians of this season's rostered players only; the lead's audience derived server-side from their own limit; tryout
   access never opens registration answers or family files; every lead edit audited). Re-read them against the code, and
   record anything new as an owner question, not a softening.

## Deliverable

**ONE published drawing** (a Claude Artifact, house layout, true size, phone first, built from the real captures), holding:
the **table of rights by area** (lead / admin / owner × team details, seasons, coaches, tryouts, documents, money read,
Families, Sponsorships, levels setup, email, audit log) with every cell tied to a file:line; what a lead sees today versus
the end state; Manage member's "Runs these levels" control; the "email a level" window for an owner and for a lead; and the
orientation line for a limited member. Then **asks, lettered, each with a recommendation**, for the real forks only. Likely
forks to test, not to assume: whether the stage splits into **2a** (the shared write guard, Manage member, orientation,
leaks) and **2b** (email a level, which carries `/legal` and a different review) — I would split it; which role a lead is
(step 1); whether a lead may add a coach or invite an assistant; and whether a lead sees the audit log (recommend no).

Run `/ux` and `/design` on the drawing **before** handing it off. Then **stop**: no build prompt until he rules the asks.

## Close

Replace the board line (`team-structure`: stage, next step, what you owe); tick Stage 2's gate in the plan's ladder with the
artifact link; list the five cleanup candidates; hand the owner the drawing and the asks, in product-owner words.

### Owner steps still owed that touch this stage

- Ask Milton Bats how their VP of Rep and VP of Select split the work (board "youOwe"): their answer goes in the drawing's
  feedback slot, and if it contradicts ask **j**, it overrides this prompt.
- Say when the Milton seed may run on dev (age list and labels).

### Progress (tick as you go)

- [x] 1 who a lead is · [x] 2 census · [x] 3 leaks · [x] 4 carried items · [x] 5 email · [x] 6 money · [x] 7 dictionary
  (already corrected by Stage 1)
- [x] 8 live captures (fixture made at the owner's yes) · [x] 9 `/legal` · [x] drawing + `/ux` + `/design` · [x] board and
  plan updated — 2026-12-04, https://claude.ai/artifact/AE3jjHuf7HcgGLzouB7MAk. Asks x to af await the owner.
