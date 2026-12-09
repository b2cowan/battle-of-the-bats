# Coach Awards and Goals — prompt, Stage 4: an award reaches the player

**The go:** the owner asked for this prompt on 2026-12-08, after Stage 3 passed its walk (§644). Pasting it into a fresh
chat is the go for **Stage 4 only**, in two parts with a hard stop between them. **Part 1 writes no product code.**
**Plan of record:** [COACH_AWARDS_GOALS_PLAN.md](COACH_AWARDS_GOALS_PLAN.md): read §3 (the rules that bound it), §5,
§6 Stage 4 and §7 (asks R1, R2) first. **PM brief:** [COACH_AWARDS_GOALS_PM_BRIEF.md](COACH_AWARDS_GOALS_PM_BRIEF.md).
**Drawing:** https://claude.ai/artifact/MU8iDdiiXMFLxHeSUziXkw, saved copy
[COACH_AWARDS_GOALS_DEEP_DIVE.html](COACH_AWARDS_GOALS_DEEP_DIVE.html) (~840 KB: have a helper read the Stage 4 tab's
text, then open its drawings yourself); Part 2's spec is the later "Award Share Picture" drawing (Part 1 record). Stage
5 is NOT in this. **Part 1 is done and ruled (below); pasting this prompt now is the go for Part 2, and a fresh chat
starts there.** One migration now: the per-player mark the owner ruled in L4. The picture itself stores nothing.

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

### Part 1 — done 2026-12-08, ruled the same day (all nine as recommended)

- **Drawing:** "Award Share Picture", https://claude.ai/artifact/7NjVeJtXuHAnwuzPk6BigY, saved copy
  [COACH_AWARDS_GOALS_STAGE4_SHARE_PICTURE.html](COACH_AWARDS_GOALS_STAGE4_SHARE_PICTURE.html). The deep dive drew no
  logo and no team colour (one fixed purple), so this is the first drawing of either. `/design` ran on it and its changes
  are applied: ink-on-lime buttons (olive is never a fill, 2026-07-22); the Edit award window drawn from its form, with
  Share and Print ending its body; the button keyed to whether the device can share; no note row when there is no note;
  a wide club logo; three text levels on a pale team.
- **Legal:** [COACH_AWARD_SHARE_PICTURE_REVIEW.md](../../agents/legal/COACH_AWARD_SHARE_PICTURE_REVIEW.md). Buildable as
  drawn; four musts (the data-shape guard incl. the file name, the note line under the tick, the keepsake rule rewritten,
  the help sentences); no new policy version (one Privacy §5 sentence rides the next one).
- **Step 3, the precedents:** the family keepsake card IS reachable today (a verified guardian, family layer on, team not
  Staff only, season closed) and puts award names, first name, number and team name on a picture. Season Wrapped puts a
  child's first name and number on a coach-made picture (Most awarded). Neither had a legal review.
- **Step 4, the keepsake rule:** it comes from the 2026-08-01 Chunk D ruling §8.2 (archived discovery `:398-404`), which
  allowed only a family-made picture; Season Wrapped already broke it. Put to the owner as L1.
- **Build-risk found (not an ask):** a team crest is served from our own address, so it draws on a canvas; a club logo is
  a public storage link on another address with no CORS setting confirmed, so it may taint the canvas. The PDF path already
  keeps a re-encoded copy of the club logo; Part 2 proves one of them first, as "Check early" says.
- **Calls put to the owner:** L1 replace the keepsake rule with one five-part boundary; L2 warn when a ticked note names
  another rostered player; L3 no share door for a player off the roster; L4 a per-player "Leave out of share pictures"
  mark; D1 true team colour with text picked; D2 Season Wrapped and the keepsake follow; D3 the logo on a white tile that
  widens; D4 Share or Save picture by what the device can do; D5 Print certificate moves into the Edit award window's body
  (amends 2026-12-08). **Answers, owner 2026-12-08: all nine as recommended.**

| Call | Ruling |
|---|---|
| L1 The keepsake rule | Replaced by the five-part boundary, one rule for every picture that names a child |
| L2 A ticked note names another rostered player | Warn, never refuse ("Your note names Liam, another player.") |
| L3 A player who has left the roster | No share door; Print stays |
| L4 "Leave out of share pictures" | A per-player mark, in Stage 4, default off |
| D1 The team colour | True colour, text picked for contrast; not darkened |
| D2 Season Wrapped and the keepsake | Follow the picture's colour and logo, in Stage 4 |
| D3 The logo | On a white tile that widens for a wide logo |
| D4 The button | Share where the device can share a picture file, else Save picture |
| D5 Print certificate | Moves with Share into the end of the Edit award window's body; Remove award stays alone at the foot's left (amends 2026-12-08) |

## Part 2 — build (the owner's go: pasting this prompt into a fresh chat)

**The spec is the drawing,** "Award Share Picture" (link above; saved copy in this folder): tab 1 the picture, tab 2 the
colours (build the "True colour, text picked" side), tab 3 the windows, tab 4 the hard cases. Where this prompt and the
drawing disagree, the drawing wins unless a ruling below says otherwise; say which you followed. The legal file's four
musts are part of done, not extras.

**What the coach sees and does:**

- **Doors (D5, L3):** the award's own window on both sizes; no icon in a row.
  - **Computer:** the Edit award window's body ends with two links, "Share as a picture" then "Print certificate".
    Print **moves** there from the foot. The foot keeps 🗑 Remove award alone at the left, then Cancel and Save changes
    at the right.
  - **Phone:** "Share as a picture" sits above "Print certificate" in the award's sheet.
  - **The schedule's event sheet** opens the same Edit award window: decide from the code whether the door shows there,
    and say so in the UX summary.
  - **No share door** for a player who has left the roster (L3), or who carries the L4 mark. Print stays for both.
- **"Share this award" window (D4, R2, L2):**
  - The 1080×1080 picture, as drawn: team and season, award, "Ava #7" (first name and number only), occasion and date,
    the note only when ticked, "Made with FieldLogicHQ".
  - **"Include your note"** is unticked when the window opens, and absent when the award has no note. Ticked, the
    preview shows the note word for word, in quotes. The line under the tick: **"Your note goes on the picture word for
    word. Leave it off if it names another player or says anything private."**
  - **L2:** when the ticked note contains the first name of another player on this roster, the window warns: "Your note
    names Liam, another player." It never refuses and never blocks Share. Reuse the club News rule's idea (ruled
    2026-12-02: warn, never refuse); its words live in `lib/club-news-words.ts` (`NAME_ASK_*`), so find its matcher and
    decide whether it fits a first-name-only check. A first name that is also an ordinary word ("Will", "Grace") must
    not make the warning noisy: say how you handled it.
  - **D4, the button follows what the device can do, not its size.** It reads Share where the browser can share a
    picture file, with the helper line "You send this picture yourself. It shows a first name and number, never a
    surname." Otherwise it reads Save picture (a download), with the helper line "Saves the picture to this device.
    You send it yourself." Close stays beside it.
- **Colour (D1):** the team's own colour, not darkened. The text is white or near-black, whichever reads better. The
  accent is lime where it reads on that colour, otherwise as drawn (tab 2 has the rule and seven colours, including white
  and "no colour set", which falls back to the club's colour, then the platform blue). Put the colour rule in one shared
  helper, because Season Wrapped and the keepsake use it too (D2). `lib/color-contrast.ts` (`pickInk`) is the start.
- **Logo (D3):** the team's document crest, else the club's logo, else none, resolved the way team paper already does.
  It sits on a white tile with rounded corners, which widens for a wide logo and gets an edge on a pale team colour. With
  no logo, the team name and season move into the centred block (tab 1). Only plans with document branding can set a
  crest; others get the club logo or nothing. No new plan gate.
- **L4, "Leave out of share pictures":** a per-player mark, off by default.
  - **Who sets it:** whoever can edit that player's roster entry today. No new permission. Check whether a club admin
    edits the same roster row from the club side; if so it shows there too, and if not, say so.
  - **What it does:** the share door is absent for that player, and Season Wrapped's Most awarded tile leaves their name
    off. The tile never swaps in the next player, because that would say something untrue. Decide from Wrapped's code
    whether the tile keeps its count without a name or drops out, and say which in the UX summary.
  - **The family's keepsake card is not covered.** A verified guardian making a picture of their own child is the
    family's choice. Note it in the help article, not in the product.
  - **The award window says why.** For a marked player, a quiet line in the window explains why there is no Share
    (for example "Ava is left out of share pictures."). A missing door with no reason looks like a fault.
  - **It is not drawn.** Before coding it, add a frame to the "Award Share Picture" drawing: the player form's mark on
    both sizes, and the award window for a marked player. Run `/design`, republish the same artifact (not a new one) and
    show the owner with the UX summary. The rest of Part 2 does not wait for that look.
  - **Storage:** `rep_roster_players` is one row per player **per program year**. The mark must survive "Start next
    season" (the roll-forward copies the roster). Check how the roll-forward copies a row and carry the mark with it.
    Check whether a free Basic team (`basic_coach_team_players`) can reach awards at all; if it can, it needs the mark
    too. This is the stage's one migration. In the same unit of work, update `DATA_DICTIONARY.md` and refresh the
    snapshots. On production, the migration runs before the code is promoted.
- **D2, Season Wrapped and the keepsake follow:** both cards take the same true colour, text rule and logo tile. Their
  layout and content do not change, apart from L4's tile rule. ⚠ The keepsake is drawn on the **family** side, and the
  team crest is served from a **coach** address the family cannot call. Find what the family side may read before
  promising the keepsake a crest. If it cannot have one, it gets the club logo or none, and you say so.
- **Nothing stored, nothing sent by FieldLogicHQ.** No server image, no public address, no family list touched, no
  email.
- **Who:** whoever may give and edit awards today. The money-only treasurer stays out (ruled §639).

**The rule, rewritten (L1).** Replace the header of `lib/keepsake-card.ts`, and the plan's §2/§3 line "An award never
leaves the portal", with the five-part boundary from the legal file (Recommendation 3). A picture that names a child
leaves the app only when:
1. it is made by someone who may already open that child's record;
2. it is made on their own device and sent by them;
3. it carries a first name and number only, never a surname, photo, date of birth, health fact, place or link;
4. there is no stored copy, no public address, and nothing sent by FieldLogicHQ;
5. any free text stays off until the person ticks it, and is shown in full before it goes.

The printed certificate stays the paper exception. Put the rule in each of the three picture files, or point the other two
at it, so the next picture added meets it.

**Product Manager UX summary before any code** (AGENCY_RULES).

**Code leads (found 2026-12-08, none verified beyond a search; open each):**
- The picture rail: `lib/share-card.ts`, whose `shareScoreImage` hands off to the share sheet, else downloads.
  `lib/wrapped-share-card.ts`, whose Most awarded tile is at ~119-126. `lib/keepsake-card.ts`, header lines 10-15.
  `lib/family-recap.ts` ~60-110 decides who reaches the keepsake. Nothing calls `drawImage` anywhere, so no logo has ever
  gone on a picture.
- The award windows: `components/coaches/GiveAwardModal.tsx` ~225-294, where `footerStart` holds Remove and Print, and
  whose unsaved-change guard is `leaveGuard`. `components/coaches/AwardSheet.tsx`: the note is capped at 200 characters
  (~301), Print is ~322.
- The logo: `lib/team-crest.ts` and `lib/coach-team-tile.ts` (`teamCrestUrl`). The crest is a data URL in
  `rep_teams.pdf_settings.logoDataUrl`, served from our own address at `/api/coaches/{org}/teams/{id}/crest`. The club
  logo is in the public `org-logos` bucket. `organizations.pdf_settings.logoDerived` is the PDF path's re-encoded copy.
- The colour: `rep_teams.color` (free text, so it may not be a valid colour). `lib/color-contrast.ts`.

**Check early, they can sink the build:**
- **The club logo may refuse to draw.** It comes from another web address with no confirmed setting that lets a picture
  use it, and if it is drawn anyway the picture cannot be saved. Prove it first with a real club logo and a real crest:
  - load it with `crossOrigin`, draw it, save the picture;
  - if that fails, try the PDF path's re-encoded copy, or serve the logo through our own address.
  Settle this before drawing anything else.
- **A computer may have no share sheet for files.** Check what Share score does there, and key the button on that (D4).
- **The hard cases on tab 4:** an award for a player who has left the roster; no jersey number; a very long award or
  team name; a wide logo; a white team colour; a colour that is not valid.
- **An unsaved change.** Print certificate already guards the window; Share must not lose the coach's typing either.

**Words to place (legal musts 2 and 4):**
- **The window:** the note line and both helper lines, above.
- **Help** (`lib/help-content/coaches.tsx`, the Awards answers, keywords and search text):
  - what the picture carries and never carries;
  - the note goes only when ticked;
  - you send it yourself, and FieldLogicHQ keeps no copy;
  - **"Before you post it anywhere public, such as a club page or social media, check that the family is happy with it:
    it names their child."**;
  - the "Leave out of share pictures" mark, and that it does not reach the family's own keepsake.
  
  Anything in help that says awards stay in the portal becomes false: fix it. The Season Wrapped line "leaves your bench
  notes out" stays true for Wrapped.
- **Privacy:** no new version now. The §5 sentence in the legal file rides the next dated version. Check that it is listed
  as owed in `LEGAL_INDEX.md`, and add it if not.

### Part 2 — built on dev 2026-12-08 (not committed)

Record in the plan's Progress (2026-12-08, "Stage 4 Part 2 built"). Decisions the build made, each put to the owner at
hand-off: the schedule's game window shows the door (it opens the same window); the club's logo on every plan, the
crest on document-branding plans only; the L2 warning counts capitalised words only; the mark is set on the coach's
player page only (the club roster is read-only); Wrapped's Most awarded tile leaves the picture only, never the screen;
the family keepsake receives the team crest. Production: migration 620 before the code.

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

- Guards (legal must 1), a test that fails the build:
  - the picture's data has a first name and a number, and no surname, photo, date of birth, venue, time or URL field;
  - the note is off unless ticked;
  - there is no server route and no stored image;
  - the saved file's name carries no surname (`award-<first name>-<date>.png` or similar).
- The L4 migration, `DATA_DICTIONARY.md` and `npm run refresh:snapshots`. Record in the plan that production needs the
  migration before the code.
- `/legal` re-check before hand-off: the L4 mark is a new fact stored about a child, so `/legal` reads the built words and
  the mark.
- Help: as in "Words to place" above.
- `npm run verify:changed`, then `npm run typecheck` (needs `NODE_OPTIONS=--max-old-space-size=8192`).
- Offer `/simplify`, then `/review`, before calling it done.
- A walk page (checkable, exact logins, one action per step, Copy-summary button) with its §number in the Owner QA
  Ledger. It needs a real phone for the share sheet; say which steps cannot be done on a computer. Walk a crest team, a
  club-logo team and a no-logo team; a pale colour; a note naming another player; a player who has left; a marked
  player, both in the award window and in Season Wrapped; and Season Wrapped and the keepsake in their new colours.
- Board line `coach-awards-goals` (replace the text, never add to it) and the plan's Progress section.
