# Club Website Enhancements — Stage 4 drawing prompt (News)

> Paste into a FRESH session: *"Read and follow docs/projects/active/CLUB_WEBSITE_STAGE4_DRAWING_PROMPT.md"*. Written
> 2026-12-01, after walk §605 passed and Stage 3 went into its release. Plan: `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` (read
> §3, §4 F1 and F4, §5 ideas 4 and 11 with §5.1 in full, §6 Stage 4 and the "What idea 11 would do to this ladder" block,
> §7's Stage 0 rulings, the club-events rulings E1–E4, the Stage 3 rulings T1–T3, and §9's `/news` finding). Status lives
> on the board (project `club-website`). Where this prompt and the plan differ, the plan wins; where the plan and the CODE
> differ, the code wins — say so out loud before drawing on it.
>
> **Other sessions share this working copy and the dev branch.** Re-read the plan and the board line before writing
> them, and commit only your own lines (`reference_partial_commit_shared_tree.md` in auto-memory), never `git add -A`.

## What this session is for

A club's site has scores, schedules, games today and closed fields. It has no voice. Stage 4 gives it one: **News**, the
third thing that lives in the home's moving part and the page at `/{club}/news`. Two kinds of post: the ones the site
writes itself from facts it already holds (a team wins, tryouts open, a division is nearly full) in fixed sentence
patterns with no AI, and the ones the club writes (a post with a photo from the shelf). It is also the first place a
**win post** and a pasted **Instagram post** appear, and the first place a club's own photos are seen in a story rather
than on a team page. It sits after Stage 3 so a post is built with its photo from the start.

**Nothing is built here.** No code, no migration, no gate. The output is one published page and the owner's rulings.

## Part 0 — Re-read what Stage 3 left, and Milton's slot

- **Stage 3 is shipped on dev and in its release.** Draw on what it built, as it stands in the code, not on what the
  drawings said: the shelf and "Photos to look at", the club's pick and its one optional label, take-down, the family's
  question and its answers, "News and Photos" as a real permission (who holds it, what it sees), and the public places
  it opened (a team page's photo, the banner). Open the shipped components before drawing any control.
- **Milton Bats' three answers go in `CLUB_WEBSITE_STAGE0_PROMPT.md`'s feedback slot.** Re-read it first. At
  2026-12-01 it still reads "(not in yet)". If they are in, test every frame against them (what the club's old site did
  that they would miss; what families ask the board; who updates it and how often — the third answer decides whether the
  admin's own post must be a ten-second job). **If they are not in, say so on the asks tab and draw anyway; do not wait.**

## Already ruled — do not re-open (the wording on the Stage 0 drawings' Asks tab and in §7 is the current one)

- **The home's order is fixed (A1):** Open now (capped at two rows) → games → News. News is the third part of the one
  moving region (A2), so it must never push a live game out of the first screen.
- **A7:** `/{club}/news` is the club's News page, with a door to a live tournament.
- **Club events (E1–E4):** an event with an open sign-up is an Open now row; otherwise a "Coming up" row in the home's
  News part, never both. The News page opens with "Coming up" (every public event), then the posts. The News tab shows
  when there is a post OR a coming event. No Events tab (News is the sixth tab on a phone, an Events tab the seventh).
  One page per public event lights News; after the event its old link reads "This event has ended" with a door on.
- **A15:** a post is the unit. No Photos page, no album. Photos live in News, the home and the team's page. T2 added:
  the event grouping lives in the club's "Photos to look at" and in **one post holding several photos from one event,
  which is this stage's to draw** (stacked, no dots).
- **C5 and A12:** one Instagram post at a time from a pasted link, chosen by the admin, caption off by default;
  connecting an account is parked until a second club asks; no third-party feed widget. **A12 was ruled B (the middle
  path): the post shows as the club's own picture with a link**; whether the link alone, with no picture, is ever allowed
  is for this drawing. Read A12's and A16's wording and `docs/agents/legal/CLUB_WEBSITE_STAGE0_RULINGS_REVIEW.md` before
  drawing it. **A16:** an Instagram post that shows players is its own ask and passes Stage 3's photo rule.
- **C6, C8, A8, A14:** the club picks; a player photo shows only while everyone in it has said yes (a missing answer is
  No; withdrawal hides it at once); a photo filed under no team shows no recognizable player; no child is named.
- **A "win post" is composed from what the product holds** (the team, the event, the score) **in fixed sentence
  patterns, with the picked photo. No AI, and no photo or caption sent to an AI service** (the Data Terms).
- **No video stored** (a video is a link to where it was posted). **No follow, alert or share control** in a browser.
  **No comments, likes or follows.** Posting TO Instagram and connecting an account are parked.
- Times only "8:00 a.m." through `formatTime()`. No motion. Words go to `/marketing` in ONE pass before hand-off.

## Hear these before drawing

1. **`/legal` first.** A post is the first place a club's own words and a child's photo sit together on a public page.
   Re-read `docs/agents/legal/MINORS_IMAGES_AND_CLUB_FEED.md`, `CLUB_WEBSITE_STAGE3_PHOTO_DRAWING_REVIEW.md` and the
   Stage 0 rulings review, and the policy versions as they stand now. Say: what wording a post that names a game and a
   team can carry and what it must never carry (a child's name; a score line that identifies a player); what Meta's
   script loading for every visitor needs (the "Show this post" tap, A12); and the three questions already recorded as
   owed to this stage (below).
2. **`/strategy`:** which plan News belongs to (it rides the club site's plan today: League Plus and Club) and whether
   a post count, a photo count or the Instagram post is a gate, against `PLAN_PRICING_FACTS.md`. News is not the shelf's
   2,000-photo allowance; say if a post counts against it.

## Owed to this stage by earlier ones — answer each on the asks tab or in the drawing

1. **The house league answer that no link can change.** A family whose "Your sign-up" link stopped working (30 days
   after the season) changes its photo answer by writing to the club, and the Answers view is rep only (Stage 3's R2).
   Harmless while house league photos have no public place; **a house league photo in a post is exactly a public place,
   so News must give the club a way to record that answer first** (or house league photos stay out of posts; recommend).
2. **`/{club}/news` forwards to the club's latest tournament even after it finished** (plan §9: Kestrel, four days after
   its Fall Classic ended). Verify it is still true in the code; the News frame is the fix. Printed links and QR codes
   rely on this address, so say what an old link does after the change.
3. **Tournament news and club news must coexist.** Tournament news is a title and words, belongs to one tournament, and
   has no picture. Draw a club with its own posts AND a running tournament AND a finished one.
4. **A coach's send is rep staff only (T1);** house league has no coach home and no public team page. Say whether a
   house league post can exist at all, and how a post is filed when its photo has no team.
5. **The Terms and Privacy words a post needs** are Stage 3's versions or a new one; name which, since the notice email
   costs the owner a press and 30 days.

## Read first (delegate the broad reading to helpers; open the lines a conclusion turns on yourself)

- The layout standard (`docs/agents/design/PUBLIC_PAGE_LAYOUT_STANDARD.md`), the club-site look rulings (in-repo
  `memory/design_decisions.md`) and the owner's UI conventions (auto-memory index) before drawing any control.
- The club's public pages today: the home's sections (`lib/club-site-sections.ts` — it has no News section yet), the
  News route, the tournament news page and its admin, the site editor's panels, the footer's social links.
- Stage 3's shipped admin: "Photos to look at", the pick window, take-down, and the Answers view; the one games read
  (Stage 1) that a win post is composed from; the club events' public pages (Board Ready Stage 5).
- The automatic posts' facts: where "a team wins", "tryouts open" and "a division is nearly full" are each known in the
  data today, and how fresh each is. A pattern the data cannot support is not drawn.

## Part 1 — The walk and the census (answer from code, with file and line)

1. **Capture today at true size** (390 and 1280, DPR 1) on Kestrel Bay (dev): the club home, `/{club}/news` as it stands
   (with a tournament running and after it finished), a tournament's own news page, the site editor, the shelf's pick
   window and a team page with a photo. Reuse Stage 0's and Stage 3's captures where a screen has not changed; say which.
   A handful of screens, not a sweep (AGENTS.md for the dev server).
2. **Every place text is published today:** tournament news, notices, the closed-place notice, the club's description;
   who writes each, where it is stored, whether it can be edited or removed, and whether a visitor can reach it by
   address.
3. **Each automatic post's source fact:** the win (the score and the team, rep and house league), tryouts open, a
   division nearly full — where each is known, when it changes, and what a post would say if the fact is corrected later
   (a score fix after a post). What is "nearly full" in the data?
4. **Who may write a post:** owner, admin and the "News and Photos" holder today; what the holder sees; what a coach
   sees. Whether an admin can schedule, edit or unpublish.
5. **The Instagram embed:** re-check Meta's current rules (they changed three times in two years; plan §5.1) — the
   no-key service's limits, whether the caption can be hidden there, whether Facebook's posts and videos are the same
   in this respect, what a deleted or private post looks like. Do not spike code; record what is confirmed and what is not.
6. **Where a post could leak past the rule:** the page's link preview, the calendar and email uses, a share image, the
   address of a stored photo.
7. **What a build would need that does not exist** (for `/db`): the post record (who, when, kind, the fact it was
   composed from, its photos, its state), the pasted post's address, the "Coming up" read, take-down and edit history.

Counts on dev; production as counts only, never rows. Put the findings in the plan's Progress block, then stop and tell
the owner what the walk found in a few plain lines before drawing. A `/clear` between Part 1 and Part 2 is fine.

## Part 2 — The drawing

Whole-screen before (the capture) beside after, true size, phone first, then the computer. Owed:
- **The home's News part** in each state: nothing to say yet; one post; several; a coming event beside a post; a live
  game in the first screen (the dashed 844 px line). It must never push games out.
- **The News page:** "Coming up", then posts newest first; a post with one photo, several photos, no photo, an Instagram
  post behind its "Show this post" tap; a win post, a tryouts-open post, a nearly-full post; and the door to a live
  tournament. What an old printed `/news` link now shows.
- **One post's page:** the words, the photo or photos, the date, the team; no child named.
- **The admin's side:** writing a post (the ten-second version, from a phone), picking photos from the shelf, pasting an
  Instagram link and the plain refusal when Meta will not show it, the automatic posts and how an admin turns each kind
  on, off or edits it, unpublishing, and what the "News and Photos" holder sees that an owner sees more of.
- **A post that cannot show:** a photo whose answer is missing, a withdrawn answer after the post is up, a corrected
  score, a deleted Instagram post, a tournament that ended, an event that was cancelled.
- **The team's page:** its own posts, if any, as Stage 3's photo rule allows.

Hard limits: no AI-written words, and no photo or caption sent to an AI service (the Data Terms); no child named
anywhere; no player photo in posters, share images or previews; every picture on the shelf's re-saved copy, never an
original; no motion; words in fixed sentence patterns over the club's own data.

## Part 3 — Reviews, then hand off

1. `/ux`, then `/design`, on the page before the owner sees it. `/db` reads the post record and who can read a stored
   photo. `/legal` reads the finished drawing, `/marketing` reads the words once, `/strategy` has the gate.
2. **Publish ONE page** (a Claude Artifact, an HTML page, the house layout; never the canvas): the walk, the census,
   the drawings and the asks with a paste-back line. Every highlighted thing is clickable to its ask.
3. **The asks,** a recommendation on each, option A first. Expected at least: which automatic posts exist and whether
   each starts on or off; whether a post can be edited after it publishes; the house league answer (Owed 1); what an old
   `/news` link does; A12's remaining question (the link alone, no picture) and A16's; whether a post counts against
   the storage allowance; the plan gate; the words. Do not ask what to do first; recommend an order.
4. **The build's shape,** written for the build prompt: the migration first (with `DATA_DICTIONARY.md` and
   `npm run refresh:snapshots` in the same unit), the passes (the owner has liked a first pass that shows nothing new
   in public), the guard tests (no post reaches a public page without Stage 3's photo rule), what the help articles
   gain (`/docs`), and what the demos will show.
5. Records: the plan's Progress block and §7 (the asks), §10 for the words, the PM brief if scope moved, the board line
   (phase and next). No commit without the owner's word.

## Done means

One published page the owner can rule from; every place text is published today traced to its code; each automatic
post's source fact traced; `/legal` and `/strategy` heard; every News state drawn at true size, phone and computer; the
five owed items answered; the asks waiting; nothing built.
