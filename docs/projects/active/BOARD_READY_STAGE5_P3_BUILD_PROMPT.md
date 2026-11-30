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

## Session 4: opening Events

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
