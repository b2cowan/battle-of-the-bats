# Club Website Enhancements — Session 9E build prompt (Poster choices)

> Written 2026-12-18. The owner ruled the poster choices drawing the same day: *"yes delete those five and proceed with your
> recommendations"* (all 7 asks as recommended), then *"yes commit it and write the build prompt"*.
> **One session**, pasted into a fresh chat (`/clear` first):
> *"Read and follow docs/projects/active/CLUB_WEBSITE_POSTER_CHOICES_BUILD_PROMPT.md — Session 9E"*.
> It runs **before 9D** (the win picture and the Stage 9 close, `CLUB_WEBSITE_STAGE9_BUILD_PROMPT.md`), so 9D closes a share
> kit that already has its choices.
>
> Plan: `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` §7, "Poster choices (Stage 9 follow-up) … RULED 2026-12-18". Status is on the board
> (project `club-website`).
> **The drawing is the spec:** `CLUB_WEBSITE_POSTER_CHOICES_DRAWINGS.html`, https://claude.ai/artifact/MybH6d8D2AzpeVgCknkWvh.
> Tabs: 1 what really prints, 2 room for more (variant **A** is the ruled one), 3 the club's choices (the window, desktop and
> phone, live), 4 the asks. Its script holds a JS copy of the poster layout with variant A's rules (`poster()`, with `head`,
> `rows`, `bodyRows`, `codeStrip`, `lay`) and the "what gave way" sentence (`fold()`). **Treat that script as a picture of the
> rules, not as code to paste.** The shipped layout lives in `lib/share-kit-poster.ts`.
> **The drawing's frames are the look; the shipped CSS and the shipped kit are the truth.** Where they differ, the shipped code
> wins; say so. Where this prompt and the plan differ, the plan wins. Where the plan and the CODE differ, the code wins. Say so
> out loud before you build on a claim. Every code citation below is a lead from 2026-12-18: open the lines before you rely on it.

## ⛔ Start conditions

1. The 7 rulings are in plan §7, ticked. If not, stop and tell the owner.
2. **Other sessions share this working copy and the dev branch.** Commit through a private index (auto-memory
   `reference_partial_commit_shared_tree.md`), never `git add -A`. The plan, the board, the dictionary, `MANUAL_PROD_STEPS.json`,
   the help files and the cleanup queue are shared: commit only your hunks, then `git show --stat HEAD`. **No commit without the
   owner's word.** No Co-Authored-By line.
3. **Dev server:** check whether one is already running and healthy first. Start it only with `npm run dev` in its own window
   (AGENTS.md "Local Dev Server"). Confirm the platform-admin login returns 200 and the log has no Supabase `EACCES`. Restart once
   near the hand-off, because this session adds a migration and files.
4. **Product Manager UX summary first** (AGENCY_RULES). Say what a club admin sees and does differently after this session, and
   that coaches and parents see nothing new. Then give the session's plan. No code until it is said.
5. **Production is read as counts and schema only** (owner ruling 2026-11-18). Fixtures, probes and walks run on dev.
6. **Shared automation and the database checks need the owner's word in the session** (AGENCY_RULES 2026-09-26). This session
   should need neither.
7. **Not in this session, however tempting:**
   - **The tryout poster's choices.** Not decided. The tryout poster and its window stay exactly as shipped. If there is time
     left, draw the tryout list, checked against the public tryout page, as a new ask. Do not build it.
   - **Any change to the picture** (ask 7). The choices change the poster only.
   - **Any fact the season page doesn't show.** No venues, game days, ages, spots left or coaches.
   - **A player's name, number or photo added by us**, anywhere, ever. The club's own line is theirs (below).
   - **A check, filter or refusal on the club's own line.**
   - **A plan gate or an upgrade prompt.** The choices ride the share kit's existing gates (Stage 9 q2).
   - **A second layout.** The window's preview and the PDF must stay one layout (below). Never give the preview its own.

## What is already built (2026-12-18, commit `99a3481cf`, ask 1)

- `lib/share-kit-poster.ts`: `planSharePoster(jsPDF, words, hasLogo)` returns a `SharePosterPlan`, a list of marks in inches in
  draw order (`rect`, `line`, `text`, `image` with role `logo`, `qr` or `sponsor`). `buildSharePosterDoc` draws the same plan into
  the PDF. The layout itself is the internal `layoutPoster(doc, words, hasLogo)`.
- `lib/share-kit-server.ts` `shareKitResponse`: the window's JSON answer carries `poster: planSharePoster(...)`; `?format=pdf`
  returns the file (`sharePosterResponse`). The season's words come from `seasonShareKit` → `seasonKitWords` in `lib/share-kit.ts`.
- `components/shared/ShareKitWindow.tsx` `PosterPreview` draws `plan.marks` as an SVG. It has no layout of its own.
- `tests/unit/share-kit-poster-preview.test.ts` proves the plan's words equal the PDF's text calls. **Keep it passing and extend it.**

## What the owner ruled (plan §7, 2026-12-18; build exactly this)

- **Ask 2, making room (variant A).** As choices are added, the poster gives way in this order, and only as far as it must:
  1. The scan code steps down from 3 in to 2½ in. This is about 10 times the code's width, so it still scans from a few metres.
  2. The gaps tighten, only when needed. In the drawing: the gap under the band goes from 0.5 to 0.3 in, and the gap between
     facts from 0.3 to 0.2 in.
  3. The words shrink, but never below a readable floor: **headline 54 pt, facts 22 pt, description 18 pt.**
  4. The divisions fold to one summary line, for example "Four divisions, born 2011 to 2018".
  5. The description is cut to one line.
  6. Only then does anything print below a floor, and the window warns that it has.

  **A one-fact poster is the shipped poster, unchanged** (same 3 in code, same sizes). Prove it with the existing text-position
  check (a test, or `.probe/poster-text.mjs`).
- **The window says what gave way**, under the preview, in one sentence. It names each step taken, and "Untick something to give
  them room back." The drawing's `fold()` has the words; /marketing may polish them.
- **Ask 3, ticked at first:** price, season dates and divisions. The description starts unticked. The early bird is ticked while
  one runs. When none is running it shows as a ghost row: "Early bird: none running now. It appears here, ticked, while one runs."
- **Ask 4, divisions:** one line each, the name and "born …" in two columns, worded as the season page words them (`bornLine`,
  `lib/born-years.ts`). When they won't fit at a readable size they become one summary line (step 4 above).
- **Ask 5, kept with the season:** the ticks and the club's own line are saved on the season, so the next visit opens as they
  left it. This needs a migration (the newest on 2026-12-18 was `663`; check before numbering), the DATA_DICTIONARY entry and
  refreshed snapshots (`npm run refresh:snapshots`), and a `MANUAL_PROD_STEPS.json` entry. Ask `/dba` for the shape: a column on
  `league_seasons` or a row of its own. Whichever it picks, an unknown or missing choice reads as the ruled default (ask 3), so
  every season made before this session opens with the defaults.
- **Ask 6, sponsors:** ticked by default and **may be unticked**. This changes Stage 9 q5's "always". Write that in the plan's
  Stage 9 entry when you close.
- **Ask 7:** the picture stays as shipped.
- **The club's own line** (owner, same day): one line of up to **90 characters**, printed exactly as typed, in the club's colour,
  under the facts. It is never checked, filtered or refused. Its label is "A line of your own". The hint is "Printed as written,
  under the facts." with a count of "n / 90". The window's foot says "We never add a player's name or photo." This is the
  owner's standing rule: our defaults follow our rules, and we do not police what a club types (memory decision
  `decision_club_words_may_name_a_player`). Unlike News, there is no roster check and no "Post it anyway" ask here. The line is
  the club's own free text on its own poster.

## Findings that are build rules

1. **One layout, two outputs.** The choices go into `layoutPoster`. The plan the window draws and the PDF the server prints must
   both come from the same call with the same choices. Recommended: the preview's request and the PDF's `?format=pdf` request
   both carry the choices, so a download made before the save lands still prints what the window shows. Saving is its own write.
   If you find a simpler way that keeps one input, say so and use it.
2. **The offered facts come only from the season page as it reads now.** Read each one from the code the public season page uses
   (`app/[orgSlug]/league/[seasonSlug]/page.tsx`), never from a new query:
   - **Price** is the season range (`seasonPriceRange` in `lib/league-price.ts` and its `rangeLine`). It is offered only when the
     page shows it, which is when every division is priced.
   - **Season dates** are the season's start and end, worded as the page words them.
   - **Divisions** are listed with their birth years (`bornLine`).
   - **The description** is `league_seasons.description`, as the page shows it.
   - **The early bird** is the existing `earlyBird` phrase (`seasonShareKit`).

   A fact the page doesn't show is not offered, so it never appears as a row. Its row is missing, not greyed.
3. **"Sign up by" (or the sign-up dates), the headline and the code are always on the poster.** They are not choices. The window
   says so: "Always on it: the headline, Sign up by and the code."
4. **The window copies the coach's Preview development handout:** the choices are on the left and the paper is on the right
   (`components/coaches/DevelopmentHandoutPreview.tsx`, its choices section and its phone jump links). It sits inside the
   existing KitDialog, so there is **no card border inside the dialog**. Its support text is 13 px.
5. **The Poster/Picture switch** is the shipped `components/coaches/kit/ViewSwitch.tsx`, as the calendar uses it (34 px, 44 on
   touch, full width on a phone). It sits at the top of the window and governs the whole window. On Picture the choices grey out
   and say "These choices change the poster only." **On a phone the window opens on Picture** (the shipped
   `.picturePane{order:-1}` rule already puts the picture first). The phone has "See the poster ↓" and "↑ Back to the choices".
6. **Only the house league season's window gains choices.** The admin rep-team tryouts page and the coach tryouts page open the
   same `ShareKitWindow`. Their window must render exactly as shipped; add a test that says so.
7. **The save is the admin's.** It goes behind the same gate as the season's share-kit route
   (`app/api/admin/house-league/seasons/[seasonId]/share-kit/route.ts`), for the same people. A closed or draft season has no
   kit, so it has no choices to save.

## Read first

- The plan's §7 entry (above), and Stage 9's entry under it (q5, q6).
- `lib/share-kit-poster.ts` in full: this is the file you change most.
- `lib/share-kit.ts` (`ShareKitWords`, `seasonKitWords`, `SHARE_KIT_WORDS`) and `lib/share-kit-server.ts` (`seasonShareKit`,
  `shareKitResponse`).
- `components/shared/ShareKitWindow.tsx` and its CSS module.
- `components/coaches/DevelopmentHandoutPreview.tsx` (the pattern), `components/coaches/kit/ViewSwitch.tsx` (the switch).
- The drawing, tabs 2 and 3, on a desktop and at 390 px wide.

## Session 9E — the work

1. **PM UX summary and plan** (start condition 4).
2. **`/dba`:** the choices' storage, then write the migration, dictionary, snapshots and manual prod step.
3. **The layout learns choices.** `layoutPoster` takes the choices and the own line. Add the variant A steps in the ruled order,
   the floors, the two-column divisions, the summary line and the one-line description. It reports what gave way, so the window
   can say it. Add tests:
   - The one-fact poster is unchanged.
   - Each step happens in order, and only when needed.
   - No size goes below its floor until step 6, and step 6 sets the warning.
   - The plan's words still equal the PDF's text calls for several choice sets, including a 90-character own line and four
     divisions.
4. **The words and the routes.** `seasonKitWords` offers only what the page shows (finding 2). Add the save behind the admin
   gate. The preview and PDF requests carry the choices (finding 1).
5. **The window.** The choices column, the switch, the "what gave way" sentence, and the phone order and jumps. The tryout windows
   stay unchanged (finding 6).
6. **Checks:** `npm run verify:changed`, `npm run typecheck`, and `npm run check:layout -- --changed` (or `--only=` the season
   page with the window open). Read the PDF's text positions for at least the one-fact poster and the fullest poster.
7. **Close-out, in order:**
   - `/design` on the built window against the drawing.
   - `/marketing` on the new words.
   - `/docs` for the share kit's help article: what the choices do, that they are kept, and that the picture doesn't change.
   - `/legal`: the club's stored free text and the "we never add a player's name or photo" line. Ask whether any policy sentence
     changes. Expected: none, because the text is the club's own and is not about a person by our design. Let /legal say so.
   - `/review`.
   - The owner's walk: a checkable artifact with a Copy-summary button, 20 to 50 boxes, one action per step, exact logins (UAT Rep
     Club admin, `UATPassword2026!`). Add an Owner QA Ledger entry.
   - The plan: tick "the choices window built", and change Stage 9 q5 to "sponsors may be unticked (2026-12-18)".
   - The board's `club-website` line: replace it, never append.

## Done means

- A club admin opens Poster and picture on an open house league season. They tick and untick the season page's facts and type a
  line of their own. The poster preview changes as they do. The downloaded PDF prints exactly what the preview shows.
- A poster with everything ticked still reads from a few metres (floors held). The window says what gave way.
- The admin's choices are there the next time, and the picture is unchanged.
- The tryout windows (admin and coach) are unchanged.
- Tests, checks, /design, /marketing, /docs, /legal and /review are done. The walk is written. The plan and board are updated.
  Everything is committed on the owner's word.
