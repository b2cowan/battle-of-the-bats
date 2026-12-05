# Club Website · a club's own Instagram post shown in place, behind a tap — drawing prompt (paste into a fresh chat)

You are running the **drawing session** for this add-on to Stage 4 (News). Nothing is built. Read `CLAUDE.md`, `AGENCY_RULES.md`, the plan's
ladder item "Stage 4 add-on — a club's own Instagram post shown in place" in `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md`, and
`docs/agents/legal/CLUB_WEBSITE_INSTAGRAM_EMBED_REVIEW.md` (the 11 MUSTs and the exact words; do not reword the legal lines without `/legal`).
Speak to the owner as a product owner. Disagree out loud before drawing something you think is wrong.

## What is ruled (2026-12-04, "proceed as recommended")
A pasted Instagram post link shows on that News post's own page behind a per-post button. Nothing loads from Instagram until the tap. The plain
"See this post on Instagram" link always stays under it. Embeds only on the post's own page. No call to Meta from our server, nothing of Meta's
stored, no count of taps. Always a tap (no per-province setting). Instagram first; Facebook later (its own review).

## Draw (one Claude Artifact, whole screens, before and after, TRUE SIZE; read memory first: "Mockups → Claude Artifacts", "Draw from the SHIPPED component", "/design on every mockup BEFORE hand-off")
1. **The post page, before the tap** at 1280 and 390: the button "Show this Instagram post", the notice line beside it (MUST 2's words), the plain link beneath, the club's own words above. A post with and without a photo of the club's own.
2. **After the tap:** Instagram's box inside the page (draw it as a dashed, labelled box "Instagram's own box", as the Stage 0 drawing did, because we do not control its look); the 320 to 658 px width limit on a 390 phone; the blank or failed state (the plain link still there, no claim the post exists).
3. **The News card** for an embed post: our words only, no picture (MUST 6).
4. **The add window** (the existing "Link to your Instagram or Facebook post" field): the link field, the "own post" tick, the **second confirmation** ("Nobody in this post has said no to photos on our website"), and a "Check how it looks" tap that loads the box in the admin's own browser with the same notice line; the refusal for a link that is not one post.
5. **The caption question** drawn both ways (caption shown; caption hidden), marked as an owner call that depends on the spike.
6. **The empty and error cases** the shipped add window already has, so nothing is lost.

## Owner calls: four RULED 2026-12-04 ("proceed as recommended"); do not re-ask them, draw to them
(1) **Account-holder email on the new Privacy version: none while production has no customers; yes if any exists on the day it goes live** (the promote session counts customers, counts only). (2) **A new dated Privacy version**, not a re-freeze of the unserved 2026-12-02 one. (3) **The second confirmation is its own box** under the "own post" tick. (4) **Caption hidden by default if the build spike proves hiding works; shown otherwise**: draw both, mark which one the spike picks.
**One call stays open and goes on the drawing's last card with a recommendation:** (5) whether the add-window preview ("Check how it looks", a tap that loads the box in the admin's own browser) is worth its extra tap. Recommend **yes**: it is how a club sees a dead or blank post before saving, since we never check with Meta.
**Done 2026-12-04:** drawn (`CLUB_WEBSITE_INSTAGRAM_EMBED_DRAWINGS.html`); call 5 and the drawing's own calls 6 to 8 RULED A the same day. The rulings are written out in the plan's ladder item.

## Before hand-off
`/design` on the drawing; `/marketing` on any word the legal review did not fix; a `/ux` pass on the tap (a button that says what loads, a notice a visitor reads before pressing). The drawing's words that are legal text come from the review file verbatim.
Every NEW artifact comes with the first 5 entries of the queue in `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` (link, delete or keep, one-line reason); never delete without the owner's yes.

## After the drawing
The **build spike** (four questions in the review: does the box build from the address alone, does the caption-off attribute work, do videos and Reels play in place with sound, which outside hosts must a page allow; add a Report-Only policy in the same pass), then the build prompt, then the build. The policy versions and the subprocessor copy are `/legal`'s drafts, in force before the first embed can load on production (MUST 9).

## Do not
Call Meta's oEmbed from our server, even to check a post still exists. Count taps. Store the returned box. Show an embed anywhere but the post's own page. Describe our "names a rostered player" check as covering an embed's caption. Commit without the owner's word.
