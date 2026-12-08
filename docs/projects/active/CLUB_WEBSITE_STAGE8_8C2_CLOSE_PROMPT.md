# Club Website Stage 8 · Session 8C-2 — the close-out (prompt for a fresh session)

Read and follow this file. It finishes Session 8C-2 of `docs/projects/active/CLUB_WEBSITE_STAGE8_BUILD_PROMPT.md`
(read that prompt's Session 8C section for the rulings; the drawing links are there). **Do not rebuild anything.** 8C-2 is
built on dev, simplified and reviewed; what is left is the close.

## Where it stands (2026-12-08)

**Built, on dev, NOTHING committed:**
- Build item 3, News both ways (T10).
  - The trophy Add/Edit window has a "News post" picker (club-written posts only) and an "Also post it in News" tick. The tick
    starts a News DRAFT with a fixed sentence and links it; the window then opens that draft in News.
  - A News post's window lists its trophies and has "Add to the trophy case". That opens Add with the post linked, its year,
    and its team when its photos name one.
  - The public trophy case shows "Story" only while the post is on the site and the club's News page opens.
  - A club post's public page shows "In the trophy case" with a link back, only for a trophy on the site.
- Build item 4, the 12-month clean-up.
  - A coach's answer, and who sent it, is EMPTIED, never deleted, 12 months after it was sent with no action, or 12 months
    after the club skipped it. The row closes as `cleared`.
  - "Nothing to report" is on the same clock. "Put it back" starts a fresh 12 months.
  - The clean-up runs nightly at 09:19 GMT.
- **Migrations (dev only):**
  - 615 is the column, the CHECKs and the function.
  - 616 is ONLY the nightly pg_cron schedule. It is WATCHED AUTOMATION: the owner's go was given 2026-12-08 ("Go: write
    616"), and it is **committed on its own**.
  - Both are in `supabase/migrations/MANUAL_PROD_STEPS.json`.
- **Proof:** `tests/sql/club-trophy-answers-clear-fixture.sql` (rolled back) passes on dev, cases A–H. Guard tests: 48/48
  trophy guard, 61/61 8B guard, all trophy and News tests pass.
- **Done in the close:**
  - /simplify: 13 fixes.
  - /review, high-risk, four lenses: nothing Critical, High or Medium; 3 Low items fixed.
  - check:layout on the four trophy and News screens is clean. The Add window's tick checkbox is recorded in
    `scripts/.layout-baseline.json` with its reason, after the tick row got a 44 px floor at every width.
- **The four calls (approved as recommended):**
  1. Only club posts link.
  2. Build the drawn picker.
  3. "Nothing to report" goes on the clock.
  4. A News-and-Photos-only helper gets no "Add to the trophy case".

  Plus the owner's: a draft keeps the words the club confirmed at the name question, and News asks again at Post.

**Production:** the trophy case is not there yet. Order: migrations 609, 611, 612, 614, 615, 616, then the code. Never
apply to production in this session.

**Not ours (do not chase):**
- `npm test` fails only on `scripts/seed-milton-followup-extras.mjs`, an untracked file from another session.
- Schema parity and check:migrations show 609–616 waiting for production.
- The other verify failures (admin type, public type, index coverage, CSS selectors, dot-joins) are in other sessions'
  files.

## The steps, in order

1. **/design**
   - What to look at: the drawn tabs for 8C-2 (the build prompt names them), at 390 and 1280.
   - Screens: the trophy Add window with the News lines, a News post window with its trophy lines and "Add to the trophy
     case", the public trophy case with Story (desk column and phone chevron row), and a club post's "In the trophy case"
     line.
   - Change: a desk list now gets the Story column only when it holds a story.
   - Fix what it finds; re-run `npm run check:layout -- --only=admin-trophy-case,admin-trophy-case-add,pubt-news-pale`.
     Note: `--changed` widens to every screen and must not run on the dev server.
2. **/legal**
   - What our Privacy policy, the Data Terms and the help say about how long a coach's answer is kept. Policy §9 has no
     trophy line.
   - Whether "cleared 12 months after it was sent, or after the club skipped it" needs a policy sentence. If it does, it
     goes through a new policy version: say so, don't publish one.
   - The News links: the public trophy case reads only whether a post is up, never its words or photos (T11).
   - Apply what it finds, or record it as an owner question.
3. **/docs**
   - Update the existing Trophy case help article for the News post picker, "Also post it in News", "Add to the trophy
     case", the public "Story" link, and the 12-month clean-up.
   - Remove the comment at `lib/help-content/org.tsx` ~3196–3199 that says the clean-up is deliberately not described.
4. **The walk (8C-2 only)**
   - A checkable Claude Artifact, 20–50 boxes, one action per step, a Copy-summary button. Open it after publishing.
   - Boxes:
     - A trophy starts a News draft, and the window lands on it.
     - Posting that draft: the public post shows "In the trophy case" with its link back.
     - The public trophy case shows "Story" only while the post is published: take it down, and Story goes.
     - "Add to the trophy case" works from a News post (year and team filled; the post linked).
     - The picker links an existing club post.
     - A News-and-Photos-only helper sees no trophy lines.
   - The clean-up is proven by the SQL proof and the guard tests, not walked. Say so in the walk.
   - Fixture: Kestrel Bay, logins as in ledger §641:
     - `president@kestrel-bay.example.test` and `rep.coach@kestrel-bay.example.test`, password `UATPassword2026!`;
     - the empty club is uat-rep-club.
   - Reset with `.probe/trophy-8b/seed.sql`, then `.probe/trophy-8c/seed.sql`.
   - Trace each box's words to the render branch.
   - Add the walk to the Owner QA Ledger as the next § (never re-sort the § numbers).
   - New artifact, so list the first 5 under "Queue" in `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`, each with a
     delete/keep recommendation.
5. **Restart the dev server before hand-off.** New files and two migrations: stop it, `rm -rf .next`, `npm run dev`, then
   check the platform-admin login returns 200.
6. **Follow-through, to report:**
   - T18 is not in the Business Decisions Log: offer /strategy.
   - T19's four items sit unticked in `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` §9 (~line 3857) and never reached /plan: offer to
     route them.
   - T17: the legal review leans yes (`CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md`:96), and no dated policy wording is written.
     Report where it stands.
7. **Only on the owner's word:**
   - Tick Stage 8 and move the board line on (`OWNER_BRIEF_PROJECTS.json`: hand-formatted, never re-stringify), and §6 of
     the plan.
   - **Commit only on his word, in TWO commits, explicit pathspecs only** (the tree holds other sessions' work):
     - **(a) the 8C-2 commit:**
       - lib: `club-trophies-words.ts`, `club-trophies-desk.ts`, `club-trophies-public.ts`,
         `club-trophies-public-rules.ts`, `club-photos-route.ts`, `club-trophy-reports.ts`, `trophy-report-rules.ts`;
       - routes: `app/api/admin/trophy-case/route.ts`, `app/api/admin/news/route.ts`;
       - pages: `app/[orgSlug]/trophy-case/page.tsx`, `app/[orgSlug]/news/[postId]/page.tsx`;
       - public components: `components/public/ClubTrophyCase.tsx` and its `.module.css`;
       - trophy admin components (`components/admin/kit/club/trophies/`): `TrophyWindows.tsx`, `TrophyCase.tsx`,
         `Trophies.module.css`;
       - News admin component: `components/admin/kit/club/news/NewsWindows.tsx`;
       - migration 615, `MANUAL_PROD_STEPS.json` (the 615 entry), `docs/agents/db/DATA_DICTIONARY.md` (club_trophy_reports
         only), and the schema snapshots;
       - tests: `tests/sql/club-trophy-answers-clear-fixture.sql`, `tests/unit/club-trophies-guard.test.ts`,
         `club-trophies-public.test.ts`, `club-trophies-8b-guard.test.ts`, `public-tournament-stage2-guard.test.ts`;
       - `scripts/.layout-baseline.json` (the two admin-trophy-case-add entries);
       - the help and legal edits from steps 2–3, the walk file and the ledger §;
       - this prompt.
     - **(b) migration 616 on its own:** the file, its `MANUAL_PROD_STEPS.json` entry, and its line in the 8B guard test.
       The message says what behavior changes: "the coach-answer clean-up now runs nightly at 09:19 GMT".
   - Before staging, `git diff` each shared file: `DATA_DICTIONARY.md`, the snapshots, `MANUAL_PROD_STEPS.json`, and
     `app/api/admin/news/route.ts` may hold other sessions' hunks. Stage your hunks only (partial commit), and check
     `git show --stat HEAD` after each commit.
   - No Co-Authored-By line.
