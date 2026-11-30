# Board Ready · Stage 5 (Club events) · Part 3: the public event page, the free sign-up, and opening Events

> **Written 2026-11-28** (owner: "give me the prompt for part 3"). Run it in a fresh `/clear` chat:
> *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P3_BUILD_PROMPT.md`, Session 1."*
> **Four sessions.** Session 1 draws what the drawings leave open and gets it ruled; it builds nothing. Session 2 (a new
> chat) builds the public event page and the public season row. Session 3 (a new chat) builds the free sign-up. Session 4
> (a new chat) opens Events on production: the policy text, the help, the Facts doc, the hold, the release. Session 1's
> ask 1 may merge or split sessions; until it does, keep them apart.
> Plan of record: `BOARD_READY_PLAN.md` §5 Stage 5. **The plan beats this prompt; the code beats the plan.** Where either
> happens, say so.
> Model: Opus (a public page, a public form, a migration, a release that opens a held place).
>
> **Session 1 DONE 2026-11-28: drawn and ALL 11 ASKS RULED A** (owner: "all A, as recommended"). Drawing
> https://claude.ai/artifact/YJRYEto6hLh68w2aY4Gaxy (`BOARD_READY_STAGE5_P3_DRAWINGS.html`); the rulings, word for word, are in
> `BOARD_READY_PLAN.md` § Stage 5 "Part 3 Session 1"; `/legal`: `docs/agents/legal/BOARD_READY_STAGE5_P3_DRAWING_REVIEW.md`. Ask 1 kept
> the four sessions. What the rulings add to the sessions below (the plan's words win where these differ):
> - **Session 2:** the address store (a migration: made when the event is first Everyone, never reissued) and "events" on the public
>   section list; tournament create and rename refuse every section word; the admin page's Public page fact; Shown to opens with no
>   choice ("Choose who it's shown to."); Name's helper "This name is public. Don't use a child's name."; every frame of ask 3, the
>   share card and sitemap of ask 4, the season row of ask 7.
> - **Session 3:** a new form kind for an event sign-up ("For each person" / "Once per sign-up"; questions only, no documents); only
>   names, Adult or Child and the contact are always asked, every other question is the club's own (owner, 2026-11-28); health answers
>   only for someone who also opens Registrations; Your sign-up first names only; a NEW clean-up (90 days after the last day, 30 after a
>   cancel, at once on delete or Take off the list) running before the first sign-up; the cancel and put-back emails of ask 11.
> - **Session 4:** Part 3's own policy version dated after 2027-01-11 (not Club website Stage 3's), in force before the flip; recount
>   production's Everyone events and stop on any.
> - Walks §589 and §591's seven calls were ruled A first; §589 call 1 was built in Session 1's chat.
>
> **Session 2 BUILT on dev 2026-11-29, committed `4b8d22c3c`** (walk §593, https://claude.ai/artifact/517fRdHMe1WaecTCTgRs2d, closed by the owner 2026-11-29, both calls ruled A; plan § "Part 3 Session 2 built").
> Migration **568** (the address store) on dev; the production order is now **556, 562, 565, 568**. What Session 3 inherits: the event
> page (`ClubEventPageView`) has no sign-up box yet (its Full and Closed frames are Session 3's), the public door is
> `lib/club-event-public-server.ts` (the listing test names every public file that may use it), and the Open now row (E5) is still
> to build with the sign-up.

## What a club gets

- **The event's own page** at `/{club}/events/{event}`: the shareable link every event has, so an event works before the
  club site lists it (ruled 2026-11-24, "yes to the shareable link"). When, name, who it's for, the club's lines, the place
  with directions, "Questions? Email the club at …". An ended event says so, with one door.
- **A free sign-up** (round 1 ruling 6): who's coming (each person's name, adult or child), the club's own questions,
  optional spots and a closing day. No account. The confirmation email carries only the Your sign-up link; there "Can't
  come anymore" ends it at once and the club sees it.
- **The club home's Open now row** for an event whose sign-up is open (club website E5), and **the public season row**
  (E11): an Everyone event listed on a house league season is a row in its week on that season's public schedule.
- **Events on production.** The hold lifts: every club on League Plus or a Club band gets the Events place, its calendar and
  its team listings, with the policy text, the help and the Facts doc saying so.

## Start conditions

1. Read `BOARD_READY_PLAN.md` §5 Stage 5 in full: round 1 (rulings 2, 3, 6, 19), the SPLIT of 2026-11-24 and the club
   website's E1–E9 outcome, round 2 ruling 33 (paid events are Part 4, "after the free sign-up"), round 3 ask 43 (link-only
   events, Part 5), Part 1 ruling 7 (the hold), and the Part 2 Session 1–3 blocks (built and committed: `3f2967402`,
   `8aa7cfc34`, `2b694590c`, `55c70436f`, `e18e77c47`).
2. **Scope, said out loud (the records disagree):** Part 1's "Not in this part" table gives Part 3 "Public event page, club
   website rows, **sign-ups**" (`BOARD_READY_STAGE5_P1_BUILD_PROMPT.md`), and ruling 33 puts paid events in a fourth part
   "after the free sign-up". Part 2's table dropped "sign-ups". This prompt keeps the free sign-up in Part 3; Session 1's
   ask 1 confirms it.
3. **Walks:** §589 (Part 2 Session 2) and §591 (Session 3) may still be open; their seven owner calls are listed below.
   Anything they turn up is fixed in Session 1's chat before drawing.
4. **Other sessions, checked 2026-11-28 (check again):**
   - **Club website Stage 3 (photos)** is mid-flight: Sessions 3E and 3F remain. It edits the next Privacy version
     (`lib/legal-documents/privacy/2027-01-11.md`), `lib/help-content/org.tsx`, the public-site admin, and 3F widens
     `lib/club-share.ts`'s guard (share cards, og:image, sitemap): the same ground as the event page's share preview.
     Part 3's policy sentences and the event page's share card must be agreed with it, never written over it.
   - **Club website Stage 4 (News)** is unbuilt and owns E1–E3 ("Coming up", the News tab). Part 3 builds E4, E5 and E11's
     public row in their end-state shape, so Stage 4 adds News around them, never redoes them.
   - **Scheduling end to end** has `components/admin/kit/club/events/VenuePicker.tsx` modified (optional `onAddVenue`).
   - Migration 566 is taken (photos); the next free number looked like **567** (check again).
   If the build needs a file another session holds uncommitted, stop and ask.

## The source of truth

- `CLUB_WEBSITE_EVENTS_DRAWINGS.html`: tab 4 (the event page: the AGM frame with nothing to sign up for, the ended page,
  the share preview "the shipped club preview with the event's name, never a photo of a child", no share / add-to-calendar /
  follow buttons; "Sponsored by" is E8, later), the Open now row (an open sign-up; "Full · waitlist open" is camps'; leaves
  Open now when the sign-up closes; inside Stage 1's two-row cap), tab 10 (E11's public season row: one row in its week, in
  every division tab, "Club event", a week holding only an event gets its own heading), and the "Where each kind of event
  lands" table.
- `BOARD_READY_STAGE5_7_EVENTS_CAMPS_DRAWINGS.html` round 1: the free sign-up's frames (who's coming, For each person, spots,
  the closing day, the confirmation, Your sign-up, Can't come anymore). Its tab 5 (an Events tab, Home "Coming up") is
  **superseded** by the SPLIT (8A withdrawn); never build it.
- Part 1 and Part 2's drawings and the shipped Events screens.
- Session 1's drawing, once ruled.

Build to the drawings and rulings. A difference the build needs is drawn and ruled first.

## The rulings this part holds (add nothing to them)

- **Round 1 ruling 3 / 19:** Shown to is Everyone or Club staff. "Who it's for" is the birth years. The site is the "public
  site". Family words: "Sign up", "Can't come anymore", "17 spots left".
- **Round 1 ruling 6:** the free sign-up as above; no account; the email carries only the Your sign-up link, no pay line.
- **Round 1 ruling 9:** Events sends no email by itself (the sign-up's own confirmation is the family's own transaction).
- **The shareable link (2026-11-24):** every sign-up has one, so events work before the site carries them.
- **Club website E4, E5 (2026-11-25):** this project builds the event page and the Open now row; an event with an open
  sign-up is an Open now row, any other a "Coming up" row in News (Stage 4's). Until News exists, an event with no sign-up
  travels by its link.
- **E11 (2026-11-25) and Part 2 ruling 3:** the public season row is Part 3's, Everyone events only, built on
  `lib/club-games-read.ts` and the house league public rule (`isPublicLeagueSeason`, `publicSeasonGamesBetween` in
  `lib/league-game-changes-server.ts`), **never on a copy of either**.
- **Part 1 ruling 7:** open Events "with Part 3, when an Everyone event first reaches the club site". The words were written
  for that day.
- **Round 2 ruling 33:** a price, a refund policy and paying are Part 4. Nothing here charges anyone.
- **Round 3 ask 43:** "Only people with the link" is Part 5; every listing read stays one rule (`eventReaches`) away from
  leaving it out.
- **Gate:** League Plus and both Club bands. No new price, band or key.

## `/legal` rules for this part

Read `BOARD_READY_STAGE5_7_EVENTS_CAMPS_REVIEW.md`, `BOARD_READY_STAGE5_P1_BUILD_RECHECK.md`,
`BOARD_READY_STAGE5_P2_S2_BUILD_RECHECK.md` and `BOARD_READY_STAGE5_P2_S3_BUILD_RECHECK.md` (each names this prompt as its
re-verify trigger). Carried in:
- **A Club staff event never reaches any public page, feed, sitemap, share image or public data**, and never a family's
  signed-in pages beyond what Part 2 ruled.
- **The event page shows** no instructors by default, no child, no roster or sign-up list; a spot count is computed live.
- **MUST CHANGE (round 1 review): the retention clock (mig 518) is keyed to house-league seasons**, so an event form's
  answers (health-marked included) would never be removed. The sign-up's answers go 90 days after the event, in the
  shipped sweep, before any event form takes an answer.
- **Policy text owed** (Privacy §3/§5/§6/§9, Data Terms §12; plus Session 3's: a listed Club staff event reaches those
  teams' staff and their calendar addresses, an Everyone one their families). §9's retention sentence is published only
  once the sweep covers event forms.
- **"Everyone" is the unchosen default** (`shown_to DEFAULT 'everyone'`, mig 556): every event made while held carries it.
  At the flip, nothing may become public that a club didn't choose to publish (Session 1 ask).
- **The hints promise a public site** (`club-events-words.ts` Shown to hints and the empty state): true only from the flip.
- Re-run `/legal` on the event page, the sign-up form and email, and the flip.

## Not in this part

| Left out | Where it goes |
|---|---|
| Price, refund policy, GST/HST, paying, cancelling a paid event | Part 4 |
| "Only people with the link", "Who signs up", team offers | Part 5 |
| The News tab and "Coming up" rows (E1–E3) | Club website Stage 4 |
| An event as a sponsor place, "Sponsored by" (E8) | Club website Stage 5 |
| Champs day: its season picker, its games, one calendar block, E6, E10, its page | Its own slice |
| Sessions, ages, the waitlist ("Full · waitlist open"), the camp receipt | Stage 7 (camps) |
| The family app's events | Later |

---

## Session 1: draw what is open, get it ruled, build nothing

One Artifact page, house layout: before/after, true size, desktop and phone, controls drawn from the shipped components,
every highlight clickable, one numbered ask per open point with a recommendation. Run `/design` before hand-off and
`/marketing` on every new word. `/legal` on asks 4, 5, 6, 8 and 9. `/strategy` on ask 10. Record the rulings as ruled in
the plan, and give the owner the plain-language UX summary `AGENCY_RULES.md` requires before Session 2.

First: the seven open walk calls (§589's four, §591's three; each recommended A) if the owner hasn't ruled them, as a short
list before the drawing, so nothing built in Part 3 lands on an unruled call.

Open on 2026-11-28 (nothing found that settles them; check again):

1. **Scope and order.** The free sign-up in Part 3 (as Part 1's table and ruling 33 say) or its own part; and whether
   Events opens on production at the end of Part 3 (ruling 7) or Part 3's pieces ship held and open together. Recommend:
   the sign-up in, the flip as Session 4.
2. **The address.** `/events` is not reserved: `lib/reserved-slugs.ts`, `lib/club-host.ts` (`PUBLIC_SECTIONS`) and
   `lib/consumer-routes.ts` don't name it, and `app/[orgSlug]/[tournamentSlug]` would catch `/{club}/events`. A tournament
   already called "events" on production? (counts only). The event's slug or id in the address, and that it never changes
   once sent.
3. **The page's every frame.** An event with a sign-up (open, full, closed, past its closing day), without one (an AGM),
   cancelled, ended, a Club staff event's address opened by someone who has it, a deleted event's address, on a phone.
4. **The share preview, the sitemap, the index.** The drawing has one sentence ("the shipped club preview with the event's
   name, never a photo of a child"). Is the page in the sitemap? Is the ended page noindex? Agree the card with Club
   website 3F's `lib/club-share.ts` guard.
5. **The free sign-up's frames.** Who's coming (adults and children, the name fields /legal allows), the club's questions
   (Stage 4's editor with For each person), spots and the closing day, the confirmation screen, the email, Your sign-up
   with Can't come anymore, what the club sees (the event page's sign-ups list, an export), and a sign-up's ended state.
6. **Retention.** How the shipped sweep takes event forms (90 days after the event's last day, /legal), what a club and a
   family read about it, and when §9 can be published.
7. **E11's public row.** The frames in each division tab, a week with only an event, a cancelled event, an event over
   several days, an event listed on some divisions (it shows only in theirs?), and the season page on a phone.
8. **"Everyone" at the flip.** Every event made while held defaults to Everyone. Re-confirm each club's events (a one-time
   line on Events: "These will show on your public site when Events opens"), flip the default to Club staff, or publish
   as they stand. Count them on production (counts only).
9. **The flip itself.** What changes for a club the morning Events opens (the sidebar row, the calendar's fourth program,
   the hints now true), the help articles, the policy version (one with Club website Stage 3's Privacy version, or its
   own), and the order: policy text first, then the flip.
10. **The plan question.** Ruling 7 opens Events for League Plus and both Club bands. `/strategy` confirms nothing changes in
    the Facts doc but the HELD note, and that a club on a lower plan reads no event page.

---

## Session 2: the public event page and the public season row

### Facts read from the code (a helper's census, 2026-11-28: re-check each before relying on it)

- **The hold:** `lib/events-open.ts` (`EVENTS_OPEN = false`; "FLIP `EVENTS_OPEN` TO `true` IN THE PART THAT OPENS IT"),
  read by `planCarriesModule` (`lib/module-entitlements.ts`); `tests/unit/events-switch-guard.test.ts` holds every door. A
  public page asks the club's PLAN (not a member): the shape `clubEventsOn` in `lib/club-events-server.ts` uses (the
  free-time door, `effectiveOrgFactsById`; `plan-reader-door-guard` refuses a raw plan read).
- **The one rule for what is public:** `eventReaches` (`lib/club-event-team-row.ts`): add a `'public'` audience (Everyone
  only) rather than a second rule. `club_events` is read only by `lib/club-events-server.ts` and the venue library.
- **The club site:** the club home's Open now (Club website Stage 1, `lib/club-games-read.ts`), the share guard
  `lib/club-share.ts`, `app/sitemap.ts` (no events today), the public layout and its nav (`PUBLIC_SECTIONS`).
- **E11:** `app/[orgSlug]/league/[seasonSlug]/schedule/page.tsx`, `lib/league-game-changes-server.ts`
  (`isPublicLeagueSeason`, `publicSeasonGamesBetween`), `lib/league-season-calendar.ts` (`seasonWeeks`),
  `lib/club-games-read.ts`; the listing store `club_event_listings` (mig 565; `readListedEvents(…, 'families')` is the
  shape, a `'public'` audience joins it).
- Tests that stand guard today: `board-ready-stage5-p2-listing.test.ts` ("nothing public reads a listing") and
  `board-ready-stage5-p2-field-time.test.ts` (no public page reads field time). Part 3 changes the first deliberately:
  rewrite it to "only the public reads named here".

### Order

1. The UX summary and the task list.
2. The reserved address (ask 2), then the event page in every ruled frame, the share card and the sitemap as ruled.
3. E11's public row on the house league season schedule, Everyone only, through the one games read.
4. Guards and tests: a Club staff event on no public page, feed, sitemap, share image or JSON; the hold on every public
   read (closed while held); a public read never reaches a team listing's staff reach.

## Session 3: the free sign-up

### Start conditions added 2026-11-29 (after Session 2; check again)

- **Walk §593 (Session 2) may still be open** (Session 3 can start before it is walked). Its two calls are
  (1) an event over several days folds into "Show earlier weeks" from the Monday after its first day, and (2) "-2" on a
  second same-name address; neither touches the sign-up. While the owner may be walking it: **do not restart the dev
  server, reseed or edit the event page until the owner says the walk is done or paused** (the UX summary and the migration
  come first and touch neither); anything the walk turns up is fixed in this chat before the sign-up box goes on the page.
- **Migrations:** 566 (club photos, another session's, uncommitted), 567 (coach trades) and 568 (the address) are taken; the
  next free number looked like **569**. Production order after this session: 556, 562, 565, 568, then this one.
- The sign-up box goes on the shipped page (`components/public/ClubEventPageView.tsx`) through the one public door
  (`lib/club-event-public-server.ts`); a new public file that reads events must be added to the listing test's named list
  (`tests/unit/board-ready-stage5-p2-listing.test.ts`), never a second door.

### Facts read from the code (re-check)

- **Stage 4's forms:** the editor (with "For each person"), the form store and `club_form_ticks`; the house league sign-up is
  the shipped path a family follows; "Your sign-up" (the ruled no-account page, its link-only email) and its "Can't come
  anymore" (new for an event).
- **The retention sweep:** mig 518 (keyed to house-league seasons) and its nightly job; the health-marked answers rule.
- **The Open now row:** the club home's two-row cap (Club website Stage 1).

### Order

1. The UX summary for this session.
2. The migration (number checked again), dev only at the owner's yes; dictionary, snapshots, the production step in order
   after 565.
3. The sign-up on the event page, the confirmation and its email, Your sign-up with Can't come anymore, the club's view of
   who's coming, the retention sweep for event forms, the Open now row.
4. Guards and tests: no account, the email's one link, spots computed live, an ended sign-up refuses, the sweep removes an
   event form's answers on time, a Club staff event has no public sign-up.

### Session 3A close (written 2026-11-29 at the owner's word: "get me a prompt to apply 569, run the closing reviews, and commit")

Run in a fresh `/clear` chat: *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P3_BUILD_PROMPT.md`, Session 3A close."*

**DONE 2026-11-29, committed `0988d0925`.** What it found, fixed and left for 3B (five owner questions, the carried items) is in `BOARD_READY_PLAN.md` §5
Stage 5, "Part 3 Session 3A BUILT". 3B starts there. Walk §593 is closed, so the Sign up box goes in with 3B.

**Where 3A stood when this close was written (before its commit).** Session 3's six calls are ruled and recorded in `BOARD_READY_PLAN.md`
§5 Stage 5, "Part 3 Session 3's calls" (read that block first; it includes the "Said out loud" lines). Built: migration 569 (applied
to dev; `.probe/stage5-p3-signup-steps.sql` 20/20, rolled back), the window's Sign-up section, the event page's Sign-up card, Edit
questions (`/admin/events/{id}/questions`, Stage 4's editor with the event shape), the public sign-up page and its two routes,
"You're signed up", the confirmation email, Your sign-up (Change your answers, Can't come anymore), the clean-up in the six-hourly
job. Tests: `tests/unit/board-ready-stage5-p3-signup.test.ts` 18/18; the touched suites 441/441; typecheck clean; spelling clean.

**✅ Walk §593 was closed by the owner on 2026-11-29, so the hold in this paragraph is over:** the dev server and the event page are free. Its two calls are ruled A (keep as built).

**⚠ Walk §593 is being walked by the owner (2026-11-29).** Until he says it is done or paused: **do not restart the dev server,
reseed, or edit the public event page** (`components/public/ClubEventPageView.tsx`, `app/[orgSlug]/events/[eventSlug]/page.tsx`).
So the event page's **Sign up box is NOT built** and is not in this commit; it goes in with 3B (or a short chat after the walk).
The sign-up page is reachable only by its address until then.

**Order:**
1. **Re-apply 569 on dev (owner's yes given, 2026-11-29).** One change first: `club_event_signup_change` must refuse when the club
   unticked the sign-up — add `or not v_event.signups_on` to its ES001 check (Change your answers "closes when the sign-up does",
   drawing tab 6). The route already enforces it (`your-sign-up/[token]/route.ts` PATCH reads the box); the database must too.
   Re-apply the whole file (`node scripts/apply-migration-api.mjs supabase/migrations/569_a_club_event_takes_free_signups.sql`),
   add a probe step for it to `.probe/stage5-p3-signup-steps.sql`, re-run it (expect 21/21), and update the 569 note in
   `MANUAL_PROD_STEPS.json` ("RE-APPLIED TO DEV 2026-11-29 …"). Snapshots refresh by the hook.
2. **The closing reviews that need no browser,** in this order, applying what each finds (or recording it as an owner question):
   - `/legal` re-check of the sign-up form, its email, Your sign-up and the clean-up, against
     `docs/agents/legal/BOARD_READY_STAGE5_P3_DRAWING_REVIEW.md` and `BOARD_READY_STAGE5_P3_S2_BUILD_RECHECK.md`; write its record
     beside them (`BOARD_READY_STAGE5_P3_S3A_BUILD_RECHECK.md`). Points to put to it: no File question on an event form; the
     confirmation uses the house account-notice footer ("Sent by {club} because you signed up for this event") rather than the
     drawing's sentence; the bot trap answers 200 and keeps nothing; health answers are kept but not yet readable by anyone (the
     Registrations gate on reading them is 3B's); Can't come anymore removes the answers at once and keeps the names and contact
     until the clean-up.
   - One `/marketing` pass on every word marked "(not drawn)" in `lib/club-event-signup.ts` and `lib/club-events-words.ts`
     (`check`, `signupCard`, `questions`, `window.signup*`), and the email.
   - `/simplify`, then `/review` (the token-tiered funnel), on 3A's files only.
3. **Not run in this chat (they need the restart the walk forbids):** `/ux` at 390 and the rendered probe. Say so in the commit
   and the plan; they run with 3B's close. Write **no walk** for 3A: the ruling is one walk at the end of 3B.
4. **Records, in the same commit:** the plan's Session 3 block gains "3A committed `<hash>`" with what was built and what was left
   (the box, `/ux`, the walk); the board line in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (Board Ready) and the prompts
   index row, if the project's index lists this prompt.
5. **Commit at the owner's yes.** `npm run verify:changed`, then `NODE_OPTIONS=--max-old-space-size=8192 npm run typecheck`
   (a `.next/dev/types` parse error is the running dev server mid-write: re-run). Stage explicit paths only.
   - **Only this session's lines** in the three shared files other sessions hold uncommitted: `components/admin/kit/club/events/EventWindow.tsx`
     (the BLANK draft's sign-up fields, `signupLine`, the footer's third line, the Sign-up fieldset after Shown to),
     `EventPage.tsx` (the header line, the imports of `ClubEvent`/`EventRead`, the `SignupCard` mount and the `SignupCard` function)
     and `Events.module.css` (the appended `.fixedList`). Use a private index (memory: "Partial commit out of shared files").
   - Every other 3A file holds only this session's lines (checked 2026-11-29): the migration, the probe, `lib/club-event-signup.ts`,
     `lib/club-event-signup-link.ts`, `lib/club-event-signup-server.ts`, `lib/club-event-public-server.ts`, `lib/club-events.ts`,
     `lib/club-events-server.ts`, `lib/club-events-words.ts`, `lib/club-form.ts`, `lib/club-form-words.ts`, `lib/club-form-server.ts`,
     `lib/admin-kit-nav.ts`, `lib/email-kinds.ts`, `components/public/ClubEventSignupForm.tsx`, `ClubEventSignupScreen.tsx`,
     `YourEventSignup.tsx`, `ClubEventSignup.module.css`, `components/admin/kit/club/events/EventQuestionsScreen.tsx` and `api.ts`,
     `components/admin/kit/club/league/form/SignupFormScreen.tsx` and `QuestionWindow.tsx`, `app/[orgSlug]/events/[eventSlug]/sign-up/page.tsx`,
     `app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx`, `app/[orgSlug]/admin/events/[eventId]/questions/page.tsx`,
     `app/api/admin/events/[eventId]/form/**` (three routes), `app/api/admin/events/[eventId]/route.ts`,
     `app/api/public/events/[orgSlug]/[eventSlug]/**` (two routes), `app/api/platform-admin/club-form-files-sweep/route.ts`, the tests
     (`board-ready-stage5-p3-signup`, `-events`, `-p3-public`, `-p2-listing`), `MANUAL_PROD_STEPS.json` (the 569 entry), the
     dictionary (club_events' five columns, the two new tables, club_forms' and club_form_answers' widening), the plan.
     **Re-check each with `git diff` before staging**: another session may have touched one since.
   - The schema snapshots: stage only if their diff is 569's alone; otherwise leave them and say so.
   - Message names 3A and what it does, the migration and its production order (556, 562, 565, 568, then 569), what was not run,
     and the owner's words. No Co-Authored-By footer. `git show --stat HEAD` after.
6. Hand back the hash, and the next step: 3B (Who's coming, Export, a sign-up's window with Take off the list, the cancel and
   put-back emails, Put it back after the 30 days, Open now) plus the Sign up box once §593 is walked, then 3B's close with `/ux`,
   the probe and the one walk for all of Session 3.

### Session 3B (written 2026-11-29 at the owner's word: "give me the prompt for the next step")

Run in a fresh `/clear` chat: *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P3_BUILD_PROMPT.md`, Session 3B."*

**Start conditions (check again).**
- 3A is committed `0988d0925` (records `f1c6dfbcc`). Walk §593 is closed, so the event page is free to edit. Before a dev-server
  restart, ask whether the owner is in the middle of another walk.
- Migration 569 is on dev; the next free number looked like **570**. Production order: **556, 562, 565, 568, 569**, then this
  session's if it needs one.
- Other sessions held uncommitted lines in `components/admin/kit/club/events/` (the event page, the window, the list, the styles and
  others) on 2026-11-29. Read `git status` first; change only this work's lines and commit them through a private index.

**Read first:** `BOARD_READY_PLAN.md` §5 Stage 5: "Part 3 Session 3A BUILT" (the five questions, what is carried), "Part 3's calls"
rulings 5, 6 and 11, and "Part 3 Session 3's calls" 2 and 3. The drawing `BOARD_READY_STAGE5_P3_DRAWINGS.html`, tabs 3 (Full and
Closed), 5 (the sign-up), 7 (the club's side) and 8 (the clean-up); `CLUB_WEBSITE_EVENTS_DRAWINGS.html` for the Open now row (E4, E5).
`docs/agents/legal/BOARD_READY_STAGE5_P3_S3A_BUILD_RECHECK.md`.

**Order:**
1. **Ask the owner the five questions before building** (plain words, each standing alone), and record the answers in the plan as ruled:
   1. Switching to Club staff while people are signed up says "Close the sign-up first", but closing it doesn't help. Recommended:
      reword to say people are signed up.
   2. An all-day event with no earlier closing day closes as its first day begins, while the page says "Sign up by" that day.
      Recommended: keep sign-ups open through the first day.
   3. A family that loses the confirmation has no way back. Recommended: "Send the link again" on the sign-up's window.
   4. A line above the names, "Only add people you can sign up…" (in the review, not the ruled drawing). Recommended: leave it as drawn.
   5. The family's own sign-up page has no privacy policy link. Recommended: add it.
2. The plain-language UX summary (blocking).
3. A migration only if the build needs one: number checked again, dev only at the owner's yes; dictionary, snapshots, the production
   step in order after 569.
4. Build:
   - The **Sign up** box on the public event page, with its Full and Closed frames and ruling 6's line above the button, through the one
     public door (`lib/club-event-public-server.ts`; a new public file that reads events goes on the listing test's named list).
   - The **Open now** row on the club home (the shipped two-row cap).
   - **Who's coming** for anyone who opens Events: figures, the table, Export, and the clean-up line once the event has passed.
   - A sign-up's window with **Take off the list** (the people are cleared at once).
   - **Health answers only for someone who also opens Registrations**, on screen and in the export, as the published Data Terms promise.
     This must hold before Events opens. Follow the shipped rule on logging a health export.
   - The cancel question with the count, the **cancel and put-back emails** with what was sent and what couldn't be (ruling 11), and Put
     it back's words after the 30 days (Session 3 call 2).
   - The outcomes of the five questions.
   - Carried from 3A: the Delete question says the sign-ups go with the event; the Events access sentence gains "…and see who has signed up".
5. Guards and tests.
6. **Report, don't fix** (outside this work): on a club's own web address, check whether the installed app keeps an offline copy of a
   house league family's sign-up page.

**Close (for all of Session 3, 3A included):** `/legal` re-check, one `/marketing` pass, `/simplify` then `/review`, `/ux` at 390 on
3A's screens as well as 3B's, a rendered probe, then **one** walk ("Closing each build session" below). Records in the same commit.
Commit at the owner's yes; no Co-Authored-By footer. Hand back the hashes, the walk number and the prompt for Session 4.

**3B BUILT on dev 2026-11-29**, committed `f0f7dfab0` 2026-11-30 (the five questions ruled A; what was built, said out loud and reported is in
`BOARD_READY_PLAN.md` §5 Stage 5, "Part 3 Session 3B BUILT"). 569 re-applied on dev (probe 25/25). Typecheck clean; the 3B suites and
every Events guard pass (`board-ready-stage5-p3-signup-club` 19/19); spelling, dictionary, org-slug and dot-join checks clean on its
files. Failing in the full run and NOT this work's (other sessions' uncommitted files, checked 2026-11-29): `league-game-patch`,
`club-stage6a-guard`, `club-schedule-parts-guard` (a committed seed script), the admin old-look/type ratchets, schema parity and index
coverage (photos), CSS selectors (`sourceList`), the stray `.probe-edit-g7.cjs`.

### Session 3B close (written 2026-11-29)

**DONE on dev 2026-11-30**, committed `f0f7dfab0` (four calls ruled, all as recommended; walk **§599**). What it fixed and left is in `BOARD_READY_PLAN.md` §5
Stage 5, "Part 3 Session 3B CLOSED".

Run in a fresh `/clear` chat: *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P3_BUILD_PROMPT.md`, Session 3B close."*

1. **Read first:** the plan's "Part 3 Session 3B BUILT" block and `git status`. Before any dev-server restart, ask the owner whether he is
   in the middle of another walk.
2. **`/legal` re-check** of all of Session 3 against `BOARD_READY_STAGE5_P3_S3A_BUILD_RECHECK.md`; record beside it
   (`BOARD_READY_STAGE5_P3_S3B_BUILD_RECHECK.md`). Put to it: (a) Who's coming now holds contact names and emails, and Events still
   admits a member limited to some rep team groups (`lib/club-events-place.ts`'s header; house league registrations already reach one);
   (b) the plain Excel/CSV/PDF carry no contact or health, "Excel with contact details" carries the email, the health file is logged
   first and refused when the line can't be written; the window's one-sign-up health read is not logged (as house league's record);
   (c) the cancel and put-back notices (fixed words, the Your sign-up link only, no names; most likely not a CEM), Send the link again
   (same link, three an hour); (d) the Your sign-up privacy link; (e) the help note that says an event holds no contact details is now
   untrue (Session 4's `/docs`); (f) the house league offline-copy report (`public/sw.js`, own web address) — an owner question, not
   built here.
3. **One `/marketing` pass** on every "(not drawn)" word added in 3B (`lib/club-events-words.ts` `whosComing`, `page.putBack*`,
   `noticesFailed`, `deleteBodySignups`, `closesOnHint`; `lib/club-event-signup.ts` `notice`), and the two notice emails.
4. **`/simplify`, then `/review`** (the token-tiered funnel) on 3A's and 3B's files.
5. **`/ux` at 390** on 3A's screens and 3B's (the event page's box in every frame, the sign-up form, Your sign-up, the event's admin page
   with Who's coming, the window, the cancel and put-back questions), and **a rendered probe**. Restart the dev server first (new files).
6. **One walk** for all of Session 3 ("Closing each build session" below), checkable Artifact, the next free § number.
7. **Records in the same commit:** the plan's 3B block gains the hash and the walk; the board line (`OWNER_BRIEF_PROJECTS.json`, Board
   Ready); the prompts index row if it lists this prompt. **Commit at the owner's yes**, explicit paths through a private index for the
   shared files (`EventPage.tsx`, `Events.module.css` untouched by 3B, `BOARD_READY_PLAN.md`, this prompt, `MANUAL_PROD_STEPS.json`,
   `DATA_DICTIONARY.md`, the board). 3B's own files: `lib/club-event-signup.ts`, `-signup-server.ts`, `-public-server.ts`,
   `lib/club-events-server.ts`, `-words.ts`, `-place.ts`, `lib/club-event-whos-coming.ts`, `lib/club-open-now.ts`, `lib/club-home-data.ts`,
   `lib/email-kinds.ts`, `lib/member-audit.ts`, `components/admin/kit/club/events/WhosComing.tsx` + `.module.css`,
   `EventQuestionsScreen.tsx` (a dot-join note), `components/admin/kit/club/member-summary.ts`, `components/public/ClubEventPageView.tsx`,
   `ClubEventPage.module.css`, `YourEventSignup.tsx`, the event page and Your sign-up pages, the cancel route, the three `signups` routes,
   `app/api/admin/members/audit/route.ts`, the 569 migration, the probe, the tests (`-p3-signup-club` new; `-p3-signup`, `-events`,
   `-p2-listing`, `public-tournament-stage2-guard`, `club-stage4b2b-guard`). Re-check each with `git diff` first.
8. Hand back the hashes, the walk number and the prompt for Session 4.

## Session 4: opening Events

Run in a fresh `/clear` chat: *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P3_BUILD_PROMPT.md`, Session 4."*

> **BUILT on dev 2026-11-30 and RE-RULED** (plan §5 Stage 5, "Part 3 Session 4 BUILT"). Steps 5–7 below are superseded: one release carries photos and
> Events with ONE policy version, ZERO DAYS (dated the promote day, the notice sent that day), and Events opens with it (`lib/events-open.ts`), the
> recount right before the promote and the clean-up check the day after (569's production-steps entry). Steps 1–4 and 6's sweep screens are built. The release is `/release`'s, in the photos prompt's
> release order.

**Start conditions added 2026-11-30 (after Session 3; check again).** Read the plan's "Part 3 Session 3B CLOSED" block and `/legal`'s
`BOARD_READY_STAGE5_P3_S3B_BUILD_RECHECK.md`.
- Walk **§599** may still be open; its one call (a family's own page after the club removes a choice) is unruled.
- Production order is **556, 562, 565, 568, then 569** (569 re-applied on dev 2026-11-30), and any later one this part adds.
- `/docs` also: the Events note that says an event holds no one's contact details is untrue (`lib/help-content/org.tsx`): say that a
  member limited to some teams sees the names and contact emails of the people signed up, and that health answers open only for someone
  who also opens Registrations; the delete topic says sign-ups go too and no email is sent; "Can't come anymore" runs through an all-day
  event's first day.
- The policy text names the cancel, put-back and resent-link emails, who reads a sign-up's contact, and that a health answer never shows
  on the family's link page; the retention sentence only after the clean-up has run on production.
- Owner questions still open: the offline copy of a house league family's sign-up page on a club's own web address (outside this part).

1. `/legal`'s policy text, as ruled in ask 9 (with Club website Stage 3's version or its own), frozen and published before
   the flip; the notice rules for a new version apply.
2. `/docs`: the Events article (`lib/help-content/held.ts` holds it today), the Shown to line (it must say what the hint
   says: "On your calendar and the staff schedules of teams you list it on, not your public site"), the Venue library
   article, Roles explained, the sidebar article ("Programs (Rep teams, House league, Events)"), the calendar's and the
   schedules' lines, the event page and the sign-up.
3. `roleOpensSentence` (`lib/member-access.ts`) names Events for the league admin and the registrar.
4. `/strategy`: the drift check, and the Facts doc's Module inclusions note from "HELD on production until Part 3" to open
   (`PLAN_PRICING_FACTS.md`).
5. Ask 8's ruling on the held events' "Everyone".
6. Flip `EVENTS_OPEN`, update the switch guard, run the layout sweep's Events screens (`admin-events`, `admin-events-add`,
   already in `scripts/layout-screens.mjs`) and add the new public and sign-up screens.
7. The release through `/release`: production migrations **556, then 562, then 565, then Part 3's own**, BEFORE the promote
   that carries the code (`MANUAL_PROD_STEPS.json`; every one is pending today).

### Session 4 close (written 2026-11-30 at the owner's word: "give me the prompt for the reviews and walk")

> **DONE 2026-11-30** (plan §5 Stage 5, "Part 3 Session 4 CLOSED"): walk §600; the late-notice window ruled 7 days.

Run in a fresh `/clear` chat: *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P3_BUILD_PROMPT.md`, Session 4 close."*

1. **Read first:** the plan's "Part 3 Session 4 BUILT" block **including its ZERO DAYS paragraph** (it replaces rulings 2 and 4 above it),
   `docs/agents/legal/BOARD_READY_STAGE5_P3_S4_POLICY_REVIEW.md` (its last section wins), and `git status`. **Before any dev-server restart, ask
   the owner whether he is in the middle of another walk.** Shared modules changed, so restart before he tests.
2. **What Session 4 changed** (re-check each with `git diff` first; several files are shared with the Club Website Stage 3 photos session):
   - Policy: `lib/legal-documents/privacy/2027-01-11.md` (P-E1 to P-E6, and §13 rewritten for zero days) and `data-terms/2027-01-11.md`
     (D-E1 to D-E3). Both are the photos session's files too. Hashes are in `lib/legal-documents.ts` and in `lib/policy-notice-words.ts`'s notice entry.
   - The notice: `lib/policy-notice-words.ts` (floor 0, a version dated today is still the notice due, the combined "what is new" sentence),
     `lib/policy-notice.ts` (a comment), `app/platform-admin/policy-notice/PolicyNoticeClient.tsx` ("The day it takes effect").
   - The switches: `lib/events-open.ts` (`EVENTS_POLICY_VERSION`, open ON the date, `eventsToday`) and `lib/club-photos-switch.ts` (open ON the
     date; photos session's file, a behaviour change for photos, said in the commit message).
   - `lib/member-access.ts` (the league admin's and registrar's invite sentences); `lib/help-content/org.tsx` (the Events help, every line held).
   - Tests: `events-switch-guard`, `board-ready-stage5-events`, `policy-notice`, and one hunk of `club-photos-guard` (the date test; the rest
     of that file's diff is the photos session's).
   - Sweep: `scripts/layout-screens.mjs` (four Events screens), `scripts/uat-fixture-context.mjs` (`resolveClubEvent`, which COPIES the
     sign-up link's signing rule), `scripts/check-layout-invariants.mjs` (one line, `needsAdminContext`).
   - Records: `BOARD_READY_PLAN.md`, this prompt, `MANUAL_PROD_STEPS.json` (569's entry), `PLAN_PRICING_FACTS.md`, one hunk of
     `CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md` (release order step 1), `docs/agents/legal/` (the S4 review, `LEGAL_INDEX.md`,
     `ONTARIO_CONSUMER_INTERNET_AGREEMENTS.md`).
3. **`/legal` re-check** of what was built against the S4 review: the help text (every Events line true to the screens and the new
   policy), §13's new words against Terms §18 and Data Terms §6 (both keep 30 days), and the notice's selection rule on the release day.
   Record it in the S4 review's file, as a dated section.
4. **One `/marketing` pass** on the new customer words: the notice email's combined sentence ("…take sign-ups from people who have no account.
   Clubs can use both from {date}, and each club decides whether to."), Privacy §13's new paragraph, the invite sentences, and the Events help
   article's new topics. A word change in a frozen policy file moves its sha256 in the registry and the notice entry, in the same edit.
5. **`/simplify`, then `/review`** (the token-tiered funnel) on step 2's code. Put to them: (a) the sweep's copied signing rule (can it be
   pinned by a test, or the script load the real one?); (b) `eventsToday` repeats `lib/timezone.ts`'s Toronto day because `events-open.ts`
   takes no imports (keep it, or prove the import is safe for the client bundle); (c) the notice offered only ON the effective day (a missed
   press means no email: is a short look-back worth it?); (d) the switches opening at midnight Toronto on the promote day, before the
   promote lands (the release must re-date the version if the promote slips past midnight).
6. **`/ux` at 390** on what a person sees change: the help pages for Events (in the guide, on a phone), the invite sentences (accept page and
   invitation card), and the platform admin's Policy notice page. The public event page and the sign-up are unchanged since 3B's close.
   Then **a rendered probe**.
7. **The test club needs an event before the sweep can measure the four new screens.** Ask the owner before seeding (a seed resets the
   test logins): one Everyone event with sign-ups on in `uat-rep-club`, its address row and one coming sign-up
   (`scripts/seed-club-fixture.mjs`). Then `check:layout --changed` on those screens only (never a whole-product sweep on the dev server).
8. **One walk** for Session 4 ("Closing each build session" below), as a checkable Artifact with the next free § number. Cover: the help's
   Events article and its new topics; Roles explained; the invite sentence for a league admin and for a registrar; the platform admin's
   Policy notice page (it shows the combined notice, "Send by" reads "The day it takes effect", and the email's words); the upcoming policy
   pages at their own address (the events paragraphs, §9's sign-up line, §13); and a plan without Events reading none of it.
   Exact logins with password `UATPassword2026!`.
9. **Not this session's, carry forward:** the house league "Publish schedule" help sentence about the public season row (another session holds
   `lib/help-content/house-league.tsx`: "A club event shown to Everyone and listed on this season also appears on the season's public
   schedule, as a Club event row among the games by its time.", behind `eventsOpen()`); a coaches' help line for the read-only "Club event"
   row; Terms §18 and Ontario's amendment rule before the first individual pays (`/plan`); walk §599's one call; the offline-copy question.
10. **Records and commit:** the plan's Session 4 block gains the hash and the walk; the board line (`OWNER_BRIEF_PROJECTS.json`, Board
    Ready; another session holds it, so stage only your hunk); the prompts index row if it lists this prompt. **Commit at the owner's yes**,
    explicit paths through a private index for every shared file (the two policy files, `club-photos-switch.ts`, `club-photos-guard.test.ts`,
    `CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md`, the board, `MANUAL_PROD_STEPS.json`). Type-check a clean checkout of the commit. Hand back the
    hash, the walk number, and what the release must do (`/release`): the photos release order, re-dated to the promote day, then the
    three checks on 569's `MANUAL_PROD_STEPS.json` entry (the recount before the promote, the notice that day, the clean-up the day after).

## Standing rules

- Branch `dev`. Explicit paths only. A private index for files other sessions hold. No commit or push without the owner's
  yes; no Co-Authored-By footer.
- `npm run verify:changed` and `npm run typecheck` (with `NODE_OPTIONS=--max-old-space-size=8192`); type-check a clean
  checkout before a commit. Restart the dev server before the owner tests (new files and shared modules).
- Production: counts and schema only. No demo reseed.
- Record the commit and walk number in the plan, the prompts index row and the board line, in the same commit.

## Closing each build session

`/legal` re-check, one `/marketing` pass, `/simplify` then `/review`, `/ux` at 390, a probe, then a checkable Artifact walk
(20–50 boxes, one action each, exact logins with password `UATPassword2026!`: the club owner, the registrar, a person given
Events, a signed-out visitor for the public page and the sign-up, a family's Your sign-up; include a plan without Events
and a Club staff event's address). `/docs` in Session 4 (help that shows on production waits for the flip). Commit at the
owner's yes. Hand back the commit hashes and the walk number.
