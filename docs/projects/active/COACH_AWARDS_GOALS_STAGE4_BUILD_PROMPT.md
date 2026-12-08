# Coach Awards and Goals — prompt, Stage 4: an award reaches the player

**The go:** the owner asked for this prompt on 2026-12-08, after Stage 3 passed its walk (§644). Pasting it into a fresh
chat is the go for **Stage 4 only**, in two parts with a hard stop between them. **Part 1 writes no product code.**
**Plan of record:** [COACH_AWARDS_GOALS_PLAN.md](COACH_AWARDS_GOALS_PLAN.md): read §3 (the rules that bound it), §5,
§6 Stage 4 and §7 (asks R1, R2) first. **PM brief:** [COACH_AWARDS_GOALS_PM_BRIEF.md](COACH_AWARDS_GOALS_PM_BRIEF.md).
**Drawing:** https://claude.ai/artifact/MU8iDdiiXMFLxHeSUziXkw, saved copy
[COACH_AWARDS_GOALS_DEEP_DIVE.html](COACH_AWARDS_GOALS_DEEP_DIVE.html) (~840 KB: have a helper read the Stage 4 tab's
text, then open its drawings yourself). Stage 5 is NOT in this. No migration is expected: nothing is stored.

## Part 1 — draw the logo version, run `/legal`, stop

1. **Draw the picture as it would really look.** The owner added "team colours and logo" when ruling R1, after the deep
   dive was drawn, so confirm whether any drawing shows it. Draw: team crest, club logo only, no logo; a pale team colour
   and a dark one; with and without the coach's note. Run `/design` on the drawing before handing it over.
2. **Run `/legal` on those drawings, not on a description.** It must weigh:
   - first name + number + team name + season + logo on one image of a child, sent outside the product;
   - the occasion and date (an occasion can name the opponent, the day and so roughly the place);
   - the coach's note when ticked (free text, may name or describe other children);
   - the club's logo going out on a coach's say-so, on a club team;
   - what the product tells the coach, families and clubs today, and whether any of it becomes untrue;
   - the 2026-07-09 "awards are internal only" call, which R1 reopened for this one thing.
3. **Two pictures that already leave the app are precedents to test, not passes.** The Season Wrapped share card (coach)
   and the player recap keepsake card (family). The second may already put award names on a picture a family shares;
   check whether that screen is reachable today, and say so either way.
4. **Put this to the owner, it was not part of any ask.** The header of `lib/keepsake-card.ts` says: first name only,
   the printed certificate is the one exception, *"do not add a second surface that names a child"*. Stage 4 adds one.
   Find where that rule came from (it cites §8.2), check how it squares with the Season Wrapped card's award line, and
   ask: does R1 replace it for this picture? Recommend an answer.
5. **Stop.** Hand the owner the drawing, the legal findings and the open questions, each with a recommendation. Record
   the answers here and in the plan. No product code until they are answered.

## Part 2 — build, only after Part 1's answers

**What the coach sees and does** (plan §6 Stage 4, as amended by Part 1's answers):

- **Doors:** the award's own window, both sizes; no icon in a row. Desktop: "Share as a picture" joins the Edit award
  window's foot beside Remove award and Print certificate. Phone: above "Print certificate" in the award's sheet. The
  schedule's event sheet opens the same Edit award window: decide from the code whether the door shows there, and say so.
- **"Share this award" window:** the 1080×1080 picture; team and season, award, "Ava #7", occasion and date, "Made with
  FieldLogicHQ". "Include your note" unticked by default; ticked, the note appears in quotes. "You send this picture
  yourself, from your phone." Close and Share; Share opens the phone's share sheet, as Share score does.
- **Colours and logo:** the team's colour; logo = the team's document crest, else the club's logo, else none, resolved
  the way team paper already resolves it. Only plans with document branding can set a crest. Text must stay readable on
  any team colour.
- **Nothing stored, nothing sent by FieldLogicHQ,** no public address for the image, no family list touched.
- **Who:** whoever may give and edit awards today (the money-only treasurer stays out, ruled §639). No new plan gate.

**Product Manager UX summary before any code** (AGENCY_RULES).

**Code leads (found 2026-12-08, none verified beyond a search; open each):** `lib/share-card.ts` (canvas drawing and
the share-sheet hand-off), `lib/wrapped-share-card.ts`, `lib/keepsake-card.ts`; `components/coaches/AwardSheet.tsx`
~323 and `components/coaches/GiveAwardModal.tsx` ~269 (the two windows' "Print certificate"); `lib/team-crest.ts`,
`lib/coach-team-tile.ts` (`teamCrestUrl`) and whatever the PDFs use to pick a logo.

**Check early, they can sink the build:**
- A logo drawn from another origin taints the canvas and the picture cannot be made. Prove it with a real club logo and
  a real crest before drawing the rest.
- A desktop browser may have no share sheet for files. See what Share score does there and match it.
- An award for a player who has left the roster, with no jersey number, or with a very long award or team name.
- A window with an unsaved change: Print certificate already guards it; Share must not lose the coach's typing.

## What every session here keeps to

- **The rulings are settled.** One the code or the legal review makes impossible is an owner question with a
  recommendation. **Disagree out loud**, and **argue from the code**.
- **One shared working copy.** Other sessions have unsaved work on `dev`, including (on 2026-12-08) goal screens,
  Coverage and the coaches help file. Stage explicit paths, check whose lines are in a shared file, and ask the owner
  before any commit.
- **No production rows**, only counts and schema.
- **Words:** first name and number only; no surname anywhere in the picture or its file name. No family email.
- **Re-read this file before you publish or hand off.**

## Same unit of work

- Guards: the picture's data has no surname field; the note is off unless ticked; no server route or stored image.
- Help (`lib/help-content/coaches.tsx`): the Awards answers, keywords and search text. Anything that says awards stay in
  the portal becomes false.
- `npm run verify:changed`, then `npm run typecheck` (needs `NODE_OPTIONS=--max-old-space-size=8192`).
- Offer `/simplify`, then `/review`, before calling it done.
- A walk page (checkable, exact logins, one action per step, Copy-summary button) with its §number in the Owner QA
  Ledger. It needs a real phone for the share sheet; say which steps cannot be done on a computer.
- Board line `coach-awards-goals` (replace the text, never add to it) and the plan's Progress section.
