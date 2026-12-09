# Team Structure Stage 4 — the close-out (prompt for a fresh session)

Read and follow this file. It finishes Stage 4 of `docs/projects/active/TEAM_STRUCTURE_STAGE4_BUILD_PROMPT.md` (read that
prompt for the rulings S4-1 to S4-7 and what a family sees; the plan's §7b is the ruling record). **Do not rebuild
anything.** Stage 4 is built on dev, all three sessions; what is left is `/simplify`, `/review` and the commit.
**Running this prompt is the owner's go to commit (2026-12-08)**, unless the review raises something that needs his call:
then stop and ask before committing.

## Where it stands (2026-12-08)

**Built on dev, NOTHING committed, no migration:**
- The public Teams page, Tryouts and the home's Teams section on the club's one order. Before a club checks its age
  groups: today's list and today's Born in filter (the tests prove it against a copy of the old page). Once checked: the
  level band, the age group said once with its live-only birth years, each team by its label, Born in MARKS the team for
  the year (ruling p), teams with no birth years after the matches (S4-6), the house league line (S4-4).
- The Level pill (S4-7) on Teams and Tryouts, kept in the address by name (`?level=select`, `other`), Back undoes it; the
  page renders every level and an injected style rule hides the unticked ones. The phone sheet writes the address only
  after its own Back step (`MultiSelectDropdown`'s new `onClosed`).
- The home's Teams section is one line per level (`homeTeamLines`).
- Found while writing the walk and fixed: the computer table's Age group column and Tryouts' When column are drawn only
  while some team fills them (`ageColumn`, `hasWhen`).
- Done: `/marketing` (every sentence kept, plan §10), `/docs` (club guide public-page articles, Rep teams' levels
  article), typecheck clean, `club-public-team-list.test.ts` 21/21 and every touched guard pass, `check:layout --only`
  on club-home, club-teams, club-home-rep-only, club-tryouts: no new findings. Records: board line, plan Stage 4 record
  and Progress, PM brief, the build prompt's family section, ledger §643.
- **Walk §643 is published and OWED by the owner:** https://claude.ai/artifact/9DZpTyr68r5yRgqSWFpHGq (artifact slug
  `428a4272-4308-45fa-888f-ba96d66aa86e`; repo copy `TEAM_STRUCTURE_STAGE4_WALK.html`). Two owner questions on its card.

**Not ours (do not chase):** `npm test` fails only on `scripts/seed-milton-followup-extras.mjs` (another session's
untracked seed: the schedule-parts guard and the key-prefix guard). The dot-join, CSS-selector and public-type findings in
`verify:changed` are in other sessions' files (ClaimDoor, house-league, platform-admin). The family's own signed-in view
(`lib/family-view.ts`) still lists teams its own way: out of this stage, the team-order guard's one public exception.

## The files (this stage's, and only these)

- **New:** `lib/club-public-team-list.ts`, `components/public/ClubTeamList.tsx`, `components/public/ClubTeamList.module.css`
  (moved from `app/[orgSlug]/teams/ClubTeams.module.css`, which is DELETED), `components/public/ClubListTools.tsx`,
  `components/public/AnchorToVisible.tsx`, `tests/unit/club-public-team-list.test.ts`.
- **Changed:** `app/[orgSlug]/teams/page.tsx`, `app/[orgSlug]/tryouts/page.tsx`, `components/public/BornInPill.tsx`,
  `components/public/ClubSiteHome.tsx`, `components/coaches/MultiSelectDropdown.tsx`, `lib/club-public-teams.ts`,
  `lib/club-site-home.ts`, `lib/club-tryouts.ts`, `lib/tryout-season.ts`, `lib/org-section-availability.ts`,
  `lib/club-home-data.ts`, `lib/help-content/org.tsx`, `lib/help-content/rep-teams.tsx`.
- **Tests and baseline:** `tests/unit/team-order-guard.test.ts`, `club-stage4b2a.test.ts`, `club-stage4b2b-guard.test.ts`,
  `club-open-now.test.ts`, `club-frame-guard.test.ts`, `public-page-layout-guard.test.ts`; `scripts/.layout-baseline.json`
  (the three `club-teams|320/361/768|tap-floor|input·<input>` entries and the `generated` date).
- **Docs:** `TEAM_STRUCTURE_PLAN.md`, `TEAM_STRUCTURE_PM_BRIEF.md`, `TEAM_STRUCTURE_STAGE4_BUILD_PROMPT.md` (untracked until
  now), `TEAM_STRUCTURE_STAGE4_WALK.html`, this prompt, `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` (the 2026-12-08 deletes
  and keeps).
- **Shared with other sessions — stage your hunks only:** `docs/projects/active/OWNER_QA_LEDGER.md` (§643 only; §642 above
  it is another session's) and `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (the `team-structure` line only: phase,
  stage, next, remains; hand-formatted, never re-stringify).

## State after the checks (2026-12-08, later the same day)

**Steps 1–3 and 5 are done** (outcome in the plan's Stage 4 "*Checks:*" lines and ledger §643); the walk needed no change;
the dev server was restarted. **Left: the owner's call, then step 6.** The call: the Level pill adds its address with a
push after the phone sheet's own Back, which Chrome's history rule can make Back skip past the whole site. A = the Level
pill replaces the address, as Born in does (Back leaves Teams for the page before; walk C and D's Back steps change); B =
push on a computer, replace on a phone (only walk D changes); C = keep as built if the owner's Back on this computer at
phone width stays on Teams.

**Also in the commit, added by the checks:** `components/coaches/SingleSelectDropdown.tsx`, `usePhonePillSheet.ts`,
`components/public/ClubSiteHome.module.css`, `lib/club-born-public.ts`,
`app/[orgSlug]/tournaments/ClubTournaments.module.css` (a comment), `tests/unit/club-stage4c2-public.test.ts`,
`tests/unit/club-stage4b2a-guard.test.ts`. **`lib/help-content/org.tsx` now also holds another session's two hunks (the
trophy case's "Headline titles" and "Narrowing it" lines): stage this stage's hunks only.**

**The owner chose B (2026-12-08, "b and commit"):** built (`MultiSelectDropdown`'s `onClosed` says how the list closed;
the pill replaces on a phone), walk D and the help sentence corrected, walk republished. Nothing above is still open.

## The steps, in order

1. **`/simplify`** on the files above (the code, not the docs). Places most worth a look:
   - The two pages build near-identical phone and computer blocks (list, undated list, frames): is there one shape?
   - `lib/club-public-team-list.ts` has grown several small helpers (level choices, slugs, address, places, home lines):
     anything duplicated with `lib/team-order.ts`, `lib/club-born-public.ts` or `lib/team-list-words.ts`?
   - `ClubListTools`' count-line logic, and the `ageColumn` / `hasWhen` rules (one helper or two?).
   Apply what it finds; keep every word a family reads unchanged (the walk's words are traced to the render).
2. **`/review`** (high-risk: a shared component used by every club tick-list changed, and public pages). Points to press:
   - `MultiSelectDropdown`'s `onClosed`: every existing caller unchanged (it is optional); on a phone, the 800 ms fallback
     versus the sheet's Back step: can the address be written twice, or Back leave the page?
   - The injected `<style>` rule built from level values: values come from the club's level ids and the `house-league`
     constant, never from the address; confirm nothing a visitor types reaches the CSS.
   - `?level=` parsing: unknown, repeated, mixed-case and comma values; a name clash falls back to the id.
   - Unchecked clubs: byte-for-byte today's list and filter (the test's copy of the old page is the oracle).
   - `readClubTeams` / `readTeamPlaces` never throw on a public page (an age read that fails falls back to unchecked).
   - `houseLeagueTabShows` agrees with the tab bar's own rule.
   Fix what it finds.
3. **Re-check** after any change: `npm run lint:focused -- <changed files>`, the typecheck
   (`NODE_OPTIONS=--max-old-space-size=8192 node node_modules/typescript/bin/tsc --noEmit`), the guard and list tests
   (`node --import ./tests/ts-resolver.mjs --test tests/unit/club-public-team-list.test.ts tests/unit/team-order-guard.test.ts tests/unit/club-stage4b2a.test.ts tests/unit/club-stage4b2b-guard.test.ts tests/unit/club-open-now.test.ts tests/unit/club-frame-guard.test.ts tests/unit/public-page-layout-guard.test.ts`),
   `npm run check:spelling`, and `npm run check:layout -- --only=club-home,club-teams,club-home-rep-only,club-tryouts`
   (never `--changed` or a whole sweep on the dev server).
4. **If a fix changes anything the walk describes**, correct the step in `TEAM_STRUCTURE_STAGE4_WALK.html` and republish
   the artifact with `edit_version` (slug above; keep its storage key so ticks survive), and note it in ledger §643.
   Otherwise leave the walk alone.
5. **Records:** add the `/simplify` and `/review` outcome to the plan's Stage 4 record ("*Checks:*" line) and ledger §643's
   "Checked before writing" line, replacing "offered".
6. **Commit (the owner's go is this prompt), explicit pathspecs only** — the tree holds other sessions' work:
   - Check `git rev-parse --abbrev-ref HEAD` is `dev`.
   - `git diff` the two shared files first and stage only this stage's hunks (partial commit; `git apply --cached` of your
     hunks, never `git add -p` interactively). Stage the deleted `app/[orgSlug]/teams/ClubTeams.module.css` too.
   - One commit. Message, in the repo's style: "Team Structure Stage 4: the club's public Teams page, Tryouts and home
     read the club's one order; Born in marks the team; a Level pill kept in the address (walk §643)". No Co-Authored-By
     line.
   - `git show --stat HEAD` after: only the files listed above. If a foreign file slipped in, `git reset --soft HEAD~1`,
     unstage it, commit again.
   - Then update the board line's "next" (hand-formatted, replace the text) to say committed `<hash>` and the walk is
     owed, in the same commit if you can, otherwise a second small one.
7. **Hand-off:** restart the dev server only if `/simplify` or `/review` added or deleted files or changed a shared module
   (stop the Next process; `scripts/dev.mjs` restarts it in its own terminal; check
   `http://localhost:3000/platform-admin/login?next=%2Fplatform-admin` returns 200). Tell the owner in plain words what
   simplify and review changed, the commit hash, and that walk §643 is his next step.
