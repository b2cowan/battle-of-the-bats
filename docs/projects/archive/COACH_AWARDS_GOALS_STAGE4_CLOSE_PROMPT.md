# Coach Awards and Goals — Stage 4 close: record the walk, tidy dev, commit

**Paste this into a fresh chat, with the walk's copied summary (§647) under it.** It is the owner's go to tidy the walk's
dev data and to commit Stage 4. It is **not** a go to push, promote, or touch production.

Plan of record: [COACH_AWARDS_GOALS_PLAN.md](COACH_AWARDS_GOALS_PLAN.md) (Progress, 2026-12-08 "Stage 4 Part 2 built").
Build record: [COACH_AWARDS_GOALS_STAGE4_BUILD_PROMPT.md](COACH_AWARDS_GOALS_STAGE4_BUILD_PROMPT.md) ("Part 2 — built").
Ledger: `OWNER_QA_LEDGER.md` §647. Walk: https://claude.ai/artifact/1xYpbb1sHhG4CwDDG1iq3u (saved copy
[COACH_AWARDS_GOALS_STAGE4_WALK.html](COACH_AWARDS_GOALS_STAGE4_WALK.html)).

## 1. Record the walk

- Read the pasted summary. Under §647 (inside its `<!-- §647 -->` markers) add a **RESULT** paragraph in the §644 shape:
  passed N of 45, per walk, notes, and the three questions as ruled.
- **No summary pasted:** stop and ask for it. Do not tidy the data before the walk is done; the walk depends on it.
- A box marked Issue: fix it in this chat if it is small and clearly a defect. Otherwise record it and ask. Say which.
- A question answered against the recommendation: build it only if it is small. Otherwise record it as ruled and owed,
  and ask "build now or later" (an answer is not a go to build).

## 2. Tidy the walk's dev data (dev only, never production)

- Run `node scripts/db-query.mjs --dev -f .probe/cag4-tidy.sql`. It removes the pale colour, Morgan's MVP and the three
  2025 awards, clears Blake's 2025 mark and any leave-out mark on UAT Standalone Team, and puts Blake's Apr 28 note back to "test".
- Check the walk cleaned up after itself, and finish any part it left: UAT Standalone Team has no crest (Team settings ›
  How your documents look), and the award given in walk G on UAT Test Team (uat-rep-club) is gone. Use counts only:
  the walk's added rows have ids starting `c4a90000-`; the walk-G award is the only award on that team.
- Note "Tidy-up done" in the §647 result.

## 3. Commit (the owner asked for this commit; push only if asked)

- Branch `dev` (`git rev-parse --abbrev-ref HEAD`). **Explicit paths only, never `git add -A`.** No Co-Authored-By line
  (owner's standing rule). Run `npm run verify:changed` and `npm run typecheck` (`NODE_OPTIONS=--max-old-space-size=8192`)
  first. Failures that are only in other sessions' files are reported, not fixed (on 2026-12-08: club schedule parts,
  house league permit window, stripe-mode allow-list, admin/public lettering, dead CSS classes, index coverage).
- **Stage 4's own files, whole:**
  - `supabase/migrations/620_a_player_can_be_left_out_of_share_pictures.sql`
  - `lib/share-picture-look.ts`, `lib/award-share-picture.ts`, `lib/award-note-names.ts`
  - `components/coaches/AwardShareWindow.tsx`, `components/coaches/AwardShareWindow.module.css`
  - `tests/unit/award-share-picture.test.ts`, `tests/unit/coach-award-edit.test.ts`
  - `lib/keepsake-card.ts`, `lib/wrapped-share-card.ts`, `lib/share-card.ts`, `lib/past-player-rules.ts`,
    `lib/awards-by-player.ts`, `lib/family-access.ts`, `lib/family-recap.ts`, `lib/rep-player-season-recap.ts`,
    `lib/rep-season-wrapped.ts`, `lib/season-wrapped.ts`
  - `components/coaches/GiveAwardModal.tsx`, `components/coaches/AwardSheet.tsx`, `components/coaches/AwardSheet.module.css`,
    `components/coaches/SeasonWrappedCard.tsx`, `components/family/PlayerRecapView.tsx`
  - `app/(consumer)/family/teams/[teamId]/recap/page.tsx`, `app/[orgSlug]/coaches/teams/[teamId]/history/awards/panel.tsx`,
    `app/[orgSlug]/coaches/teams/[teamId]/roster/[playerId]/page.tsx`
  - `app/api/coaches/[orgSlug]/teams/[teamId]/awards/route.ts`, `.../wrapped/route.ts`, `.../roster/[playerId]/route.ts`,
    `.../roster/[playerId]/recap/route.ts`
  - `docs/agents/legal/COACH_AWARD_SHARE_PICTURE_REVIEW.md`, `docs/projects/active/COACH_AWARDS_GOALS_STAGE4_SHARE_PICTURE.html`,
    `docs/projects/active/COACH_AWARDS_GOALS_STAGE4_WALK.html`, `docs/projects/active/COACH_AWARDS_GOALS_STAGE4_BUILD_PROMPT.md`,
    this file, `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` (five deletions, 2026-12-08)
- **Shared files: stage only Stage 4's hunks** (`git add -p`, or build a patch from the hunks). Check each hunk is yours
  before staging:
  - `lib/types.ts`, `lib/db.ts` (the `leaveOutOfSharePictures` field: type, mapper, create, update)
  - `app/[orgSlug]/coaches/coaches.module.css` (the `--wrapped-*` variables on the Wrapped rules)
  - `components/coaches/ScheduleEventSheet.tsx`, `app/[orgSlug]/coaches/teams/[teamId]/schedule/page.tsx` (the
    `awardShareLook` / `AwardsRosterPlayer` lines only; the club-time "not pinned" lines belong to Scheduling Session B)
  - `lib/help-content/coaches.tsx` (`faq-share-award-picture`, `event-details-awards`, `faq-give-award`,
    `season-end-wrapped`, `faq-family-keepsake`, and the three search-text additions)
  - `docs/agents/db/DATA_DICTIONARY.md` (the `leave_out_of_share_pictures` entry)
  - `docs/agents/legal/LEGAL_INDEX.md` (the review's row and the owed Privacy §5 row)
  - `docs/projects/active/OWNER_QA_LEDGER.md` (§647), `docs/projects/active/COACH_AWARDS_GOALS_PLAN.md` (§2/§3 rule,
    Stage 4 Progress), `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (the `coach-awards-goals` line only; the file is
    hand-formatted, never re-stringify it)
  - Schema snapshots (`docs/agents/db/schema-snapshots/*`, `memory/reference_db_schema.md`): run `npm run refresh:snapshots`
    again and commit them whole only if no other session has an unapplied migration in them; otherwise leave them and say so.
- ⚠ **Line endings:** the wrapped and recap routes were turned to CRLF by the build and put back to LF on 2026-12-08
  (13 lines each). Before staging, compare `git diff --stat` with `git diff --ignore-cr-at-eol --stat` for every Stage 4
  file; if they differ, put the file's line endings back to HEAD's. (Other sessions' files show the same churn: theirs.)
- Message: what a coach sees (the award picture, the note rule, the leave-out mark, Wrapped and keepsake colours) and
  "Production: migration 620 before this code." After it: `git show --stat HEAD`, and confirm only these files landed. If
  foreign files slipped in, `git reset --soft HEAD~1` and redo.

## 4. Records, same commit

- The board line `coach-awards-goals`: **replace** its text with "Stage 4 committed `<hash>`; walk §647 passed" and the
  next step (release with migration 620 first; Stage 5 the Awards shelf). Keep `next` ≤ 200 characters and the other
  notes ≤ 400.
- The plan's Progress: one line with the result, the tidy-up and the hash.
- `MANUAL_PROD_STEPS.json` needs no entry (620 adds a column; the drift check sees it). Production order: 620, then the code.

## What every session here keeps to

- **Disagree out loud** and argue from the code. **One shared working copy:** other sessions have unsaved work on `dev`.
- **No production rows**, only counts and schema. Dev fixture writes only through the tidy file above.
- Reply to the owner in product-owner voice.
