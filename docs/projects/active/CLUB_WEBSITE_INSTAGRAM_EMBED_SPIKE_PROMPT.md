# Club Website · Instagram post in place — the build spike, then the build prompt (paste into a fresh chat)

You are running the **build spike** for the Stage 4 add-on "a club's own Instagram post shown in place, behind a tap", and,
if it settles, writing its **build prompt**. **Nothing in the product is built in this session, and nothing is committed
without the owner's word.** Speak to the owner as a product owner; disagree out loud before doing something you think is wrong.

## Read first
- `CLAUDE.md`, `AGENCY_RULES.md`.
- The plan's ladder item "Stage 4 add-on — a club's own Instagram post shown in place" in `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md`
  (every ruling, calls 1 to 9, is written there).
- `docs/agents/legal/CLUB_WEBSITE_INSTAGRAM_EMBED_REVIEW.md`: the 13 MUSTs (11 in the review, 12 and 13 in the 2026-12-04
  addendum), the exact words, the "Build spike" section, and the owner's call-9 note at the end.
- The drawing `CLUB_WEBSITE_INSTAGRAM_EMBED_DRAWINGS.html` (published https://claude.ai/artifact/QHhyX1XX8ccmtcn5AVfMyV):
  what the build must look like, tab by tab.

## Step 1 · /legal redraft (call 9, ruled 2026-12-04)
The owner ruled that our staff's 10-day take-down step DOES cover an Instagram post on a news post: if the club has not
acted within 10 days of a family writing to us, our staff switch off that post's Instagram box on the club's page (we
cannot remove anything from Instagram). Run `/legal` to redraft the Privacy sentence its addendum wrote ("…our 10-day step
for photos does not cover it") and any matching Data Terms clause. Do not write these words yourself.

## Step 2 · The spike (a throwaway page, never product code)
Build one static test page in `.probe/` (git-ignored), served by a small local Node server. It does exactly what the build
will do and nothing more: Instagram's own blockquote from the post's address, then Instagram's embed script added **on a
button press**. **Never call Meta's oEmbed**, not even to test (MUST 7). Use public posts from a public account (a photo, a
carousel, a Reel), plus one made-up address for a dead post. Ask the owner to look where your own tools can't (a phone).

Answer, with what you saw, not what a page says:
1. Does the box build from the blockquote with only the post's address and version, for `/p/` and `/reel/`?
2. Does leaving the caption out (the caption attribute absent) hide it? This decides the caption default (ruled: hidden if it
   works, shown otherwise; the drawing's tab 5 shows both).
3. Do videos and Reels play in place, and with sound?
4. Which outside hosts does the page load from (scripts, frames, images, media)? Write the list a Report-Only content policy
   would need. Drafting it is the spike's job; adding the header to the product is the build's.

Also record:
- The box's real width at 390 and 1280, and at 320.
- What a dead or private post shows.
- What happens when the script is blocked, so the build can time out at about 10 seconds.
- Whether a box added after the script has loaded needs Instagram's re-process call.
- What is left running after the box is removed, which the build must clean up (MUST 5).
- Which cookies the browser shows. These are a fact for /legal; the policy must still not name cookies it can't confirm.

If an answer contradicts the drawing or a ruling, say so to the owner before writing the build prompt.

## Step 3 · Record, then the build prompt
- Write the results into the review's "Build spike" section through `/legal` (it owns that file), and into the plan's ladder
  item. Mark which caption default the spike picked on the drawing's tab 5 (republish the same file).
- Write `CLUB_WEBSITE_INSTAGRAM_EMBED_BUILD_PROMPT.md`. Its blocking gate starts with "build to the drawing" and the 13
  MUSTs. It names the shipped pieces to reuse: the club kit's secondary button (full width on a phone), the News post
  page, the News window and its foot's left slot for the "Tick both…" line, and the shipped tick.
- The build prompt also covers:
  - the second box's own date and words version (MUST 12);
  - the render-time check of both records (MUST 12);
  - the take-down line's new condition (MUST 13);
  - no families' email means no button;
  - the staff switch for call 9;
  - the new dated Privacy, Subprocessors and Data Terms versions, in force before the first box can load on production (MUST 9);
  - the Report-Only policy;
  - help-doc wording that never says our roster check reads an Instagram caption (MUST 11).
- Update the board line (`OWNER_BRIEF_PROJECTS.json`, club-website, replace the text, never add to it).

## Do not
Call Meta from our server. Count taps. Store anything of Meta's. Show the box anywhere but the post's own page. Build the
feature. Commit without the owner's word.
