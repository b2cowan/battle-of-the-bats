# Coach Awards and Goals, Stage 5: clean-up passes and three artifact deletions

**The go (owner, 2026-12-09):** pasting this into a fresh chat is the go to (1) run `/simplify`, then `/review`, on the
Stage 5 work only, fixing what they find, and (2) delete three named artifacts. It is **not** a go to commit, push,
promote or touch production. Stage 5's walk (§649) has not come back yet.

**Read first:** [COACH_AWARDS_GOALS_PLAN.md](COACH_AWARDS_GOALS_PLAN.md) §6 "Stage 5", §7 (the 2026-12-09 rows) and the
last Progress line; ledger §649 in [OWNER_QA_LEDGER.md](../active/OWNER_QA_LEDGER.md). The rulings there are settled: a fix that
would change what the owner ruled (the shelf's layout, its gate, per-kind printing, "Left during the season", no note on
the shelf) is an owner question, not a clean-up.

## The Stage 5 diff (uncommitted on `dev`; scope both passes to these and nothing else)

- New: `app/api/coaches/[orgSlug]/teams/[teamId]/season-awards/route.ts` (GET-only history route, `canManageAwards`).
- `app/[orgSlug]/coaches/teams/[teamId]/season-end/page.tsx` (the Awards shelf, `mayReadAwards`, its fetch effect, `awardKinds`).
- `app/[orgSlug]/coaches/teams/[teamId]/history/awards/certificate/page.tsx` (reads `?year=`: awards, printed season
  name and Back from the new route; `PrintableAward`).
- `app/[orgSlug]/coaches/teams/[teamId]/history/awards/panel.tsx` (one line: `awardFor = awardForText`).
- `lib/rep-award-occasion.ts` (new `SeasonAward` type and `awardForText` helper).
- `components/coaches/CoachTeamSeasonGate.tsx` (third record path).
- Words: `components/coaches/StartNextSeasonModal.tsx`, `components/coaches/CloseSeasonModal.tsx`,
  `app/[orgSlug]/coaches/teams/[teamId]/settings/page.tsx`, `lib/club-season-words.ts`, `lib/club-season-notice.ts`,
  `lib/walkthrough-content.ts`.
- Shared files where **only some lines are Stage 5's** (other sessions have unsaved work in them): `coaches.module.css`
  (the `.seasonAward*` block after `.seasonSplitName`), `lib/help-content/coaches.tsx` (the Awards article and the
  closed-season / Season's End wording only).
- Tests: `tests/unit/coach-history-endpoint-guard.test.ts`, `tests/unit/coach-finished-season-surfaces.test.ts`,
  `tests/unit/coach-awards-any-event.test.ts`, `tests/unit/club-stage2-server-guard.test.ts` (one notice string).

## Part 1: `/simplify`, then `/review`

1. **`/simplify` first**, on the files above. Where to look: whether the certificate's `PrintableAward` and the new
   `SeasonAward` should be one type; whether the panel's `awardFor = awardForText` alias should simply be the helper;
   whether the shelf's per-kind count duplicates anything in `lib/awards-by-player.ts`. Behaviour must not change.
2. **Then `/review`** on the same files, and fix what survives verification. Places worth the adversarial read: the
   certificate page's access answer with and without `?year=`; a coach on a team WITH a live season opening an older
   year from Season's End; the gate's exact-path match for the certificate page; the shelf's quiet failure.
3. **Re-run:** `node --import ./tests/ts-resolver.mjs --test tests/unit/coach-finished-season-surfaces.test.ts
   tests/unit/coach-history-endpoint-guard.test.ts tests/unit/coach-awards-any-event.test.ts`, then `npm run verify:changed`
   and `npm run typecheck` (`NODE_OPTIONS=--max-old-space-size=8192`). Known failures in other sessions' files, reported
   not fixed: club schedule parts, house league permit window, Stripe-mode allow-list, platform-admin console record,
   `lib/club-news-desk.ts` (typecheck). Run `node scripts/check-dot-joins.mjs` and `check-spelling-consistency.mjs` on
   anything you reword.
4. **If a fix changes anything the owner will see**, update the walk to match: edit
   `docs/projects/active/COACH_AWARDS_GOALS_STAGE5_WALK.html` and republish the SAME artifact (slug
   `5f4b327f-8702-4fd6-94a1-1f94efc7c5cf`, link https://claude.ai/artifact/CmW7zDNsZfZoAa3223gFHY), so the link in
   §649 stays right. Restart the dev server (`npm run dev`) only if you add or delete a file or change a shared module.
5. **Record:** one Progress line in the plan (what each pass found and fixed, or "nothing"), and one line added to
   ledger §649's "Checked before writing". Leave the board line as it is unless the next step changes.

## Part 2: delete three artifacts (owner's yes, 2026-12-09, to these three by name)

| Artifact | Link | Why it can go |
|---|---|---|
| One Surface Walk | https://claude.ai/artifact/TFdA8BJdmyhpm1uCUUgJcE | Walk §146 passed 49/49 and committed; saved copy `COACH_MONEY_ONE_SURFACE_WALK.html` |
| Four Fixes to the Notification Feed | https://claude.ai/artifact/KJ6qLaG9WmjRjTRzSF7mhG | On production 2026-09-08 (job 262); the plan states the four rulings in words |
| Bill Room Running Order | https://claude.ai/artifact/EMYFvmu1PYLuhuiifxLjEW | The design log's 2026-09-06 entry states both rulings in words; QA passed |

- For each: `get_artifact` with the link to read its uuid slug and exact title, then `delete_artifact` (each delete asks
  the owner to confirm). Delete nothing else.
- **Record in `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`** (another session has unsaved lines there: small exact edits
  only): remove the three lines from Queue and add a note line in the file's style, "(2026-12-09, Coach Awards Stage 5
  clean-up: three more deleted on the owner's yes — One Surface Walk, Four Fixes to the Notification Feed, Bill Room
  Running Order.)". Move the two the owner kept to **Kept** with their reasons: **The Words in the Template**
  (HTfym1fXKGaWdbCayJjj6X), the §147 walk with no recorded result, so deletable once §147 is recorded passed; **Dues by
  Family** (FKYCysp7T2AkD9q4LaGEfX), the approved drawing for dues-by-player work of which only step 1 is built.
- This session creates no new artifact unless Part 1 needs one, so the "5 cleanup candidates" rule only applies if it does.

## What every session here keeps to

- **One shared working copy.** Stage explicit paths only; other sessions have unsaved work in the shared files above.
  **Do not commit** (the owner commits Stage 5 after walk §649). No Co-Authored-By line. Never push.
- **No production rows.** The walk's dev fixture stays in place until the walk comes back (tidy: `.probe/cag5-tidy.sql`).
- Reply to the owner in product-owner voice: what each pass changed for a coach (usually nothing), what was deleted.
