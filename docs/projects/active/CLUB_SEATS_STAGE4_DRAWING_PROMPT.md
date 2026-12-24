# Club seats and navigation — drawing prompt, Stage 4: hand-offs

**Where things stand (2026-12-23):** Stages 1, 2 and 3 are built, walked and closed (Stage 3's combined walk §720 passed 33 of
33 on 2026-12-23, and its two follow-up builds, test codes on staging and no owner demoting another, are committed
`50f0bd04e`). Stage 4 is not drawn. **Plan of record:** [CLUB_SEATS_AND_NAVIGATION_PLAN.md](CLUB_SEATS_AND_NAVIGATION_PLAN.md):
read §2 ("Walls without a sign"), §5 (the standing rule "a row the club cannot fix says who can", 2026-10-17, and the Kept
list), §6 Stage 4, §7 (the seven rows Stage 4 fixes, listed below), §8 (what every stage runs), §11 (the words). **PM brief:**
[CLUB_SEATS_AND_NAVIGATION_PM_BRIEF.md](CLUB_SEATS_AND_NAVIGATION_PM_BRIEF.md). **The review page:**
[CLUB_SEATS_REVIEW.html](CLUB_SEATS_REVIEW.html), https://claude.ai/artifact/QhuhCz5Haa8U3nsAAFSJqo (it drew nothing for Stage 4).
**Stage 3's drawing, for the frame and the look:** https://claude.ai/artifact/BmEQwhr1QhoxHMTH51Wb4z (saved copy
[CLUB_SEATS_STAGE3_DRAWING.html](CLUB_SEATS_STAGE3_DRAWING.html)); Stage 2's: https://claude.ai/artifact/3wbSDu7acqRFDgfKtSQAwi.

**This is a DRAWING session, not a build.** It ends with one drawing (computer and phone) and a list of asks for the owner,
each with a recommendation. The build prompt is written only after he rules them, and agreeing the drawing is not a go to
build (memory: feedback_agreement_is_not_a_build_go). The plan sizes Stage 4 **medium**.

## ⚠ Disagree out loud: the plan's premise is half out of date. Say so first, in the hand-off.

The plan (§2, §6 Stage 4) says "the screens do not say who can" at each wall. **The code of 2026-12-23 says otherwise for the
page walls:** a shared screen, `NotYoursScreen` (words in `lib/not-yours-words.ts`), already stands in place of a page the
person cannot open, in the admin frame: *"{Title} isn’t one of your pages"*, one sentence of what the page is, a second that
**names the owner** ("{Owner} (owner) can give an admin access."), and one lime button, *"Back to {home}"*. Families, Accounting,
Rep teams, Public site, House league, Season money, Season email, Schedules and the rest use it. (Nothing in the code says "Your
president turns this on"; that was the review's placeholder.) So the work is **not** "add a message". It is three narrower things,
and the drawing must be honest about which is which:

1. **A page wall names the owner but has no way to ask.** The ask is what is missing. The model is house league's **Ask for
   time**, already built: a button on the season Overview, one in-app bell (not an email) to the owners and to the members who
   hold Fields and permits by grant, never the asker, once per 7 days ("Asked Dec 23." / "Ask again" after 7 days), one stored
   row per season, a card on the owner's Overview ("House league asks for time"). The ask names no place and no time.
2. **A control that is absent has no sign at all.** A treasurer sees no Refund button, no greyed button, and no sentence
   (`lib/house-league-access.ts:41`, "a control a person can't use is absent, not greyed"). The tournament refund route answers a bare
   `{error:'Forbidden'}`. Here the fix is a line that says who refunds, not an ask (see ask 3).
3. **Some walls are closed on purpose and must not offer an ask.** A level head (a member limited to some teams) is never given
   Families; the wall already says "It opens only for people who aren’t limited to certain teams" and names no one. An ask
   button there is a button that can never be answered: **hide the entry point rather than dead-end it** (the rule the
   product keeps elsewhere). Say what the person can do instead.

## What every session here keeps to

- **Settled rulings are not re-asked**, except where a later ruling or the code contradicts the plan's words (the premise
  above): put both side by side and recommend. A ruling the code makes impossible is an owner question: stop and say what you
  found. **Argue from the code:** every lead below was read on 2026-12-23; open it before you act on it. A helper's summary is
  a lead, not evidence.
- **A "missing" claim is checked twice.** Read the screen's render, its server route AND the rule behind it before the drawing
  says something does not exist or is refused.
- **Lean flexible** (owner ruling 2026-12-07, `AGENCY_RULES.md`): an open restrictive-or-flexible call is an ask, flexible
  recommended unless you state a reason (a plan gate, legal/privacy, money correctness, data integrity). Access to families'
  records is a legal/privacy reason; say so where you use it.
- **Search the artifacts before making a new one** (`list_artifacts` by title; update, never twin). **Drawings are Claude
  Artifacts** (an HTML page, never the canvas), drawn from the SHIPPED components at true size, computer and phone; the
  coaches portal is the formatting benchmark; `/design` and `/ux` run on the drawing BEFORE hand-off; every new sentence is a
  placeholder for `/marketing`. Asks sit beside the drawing each one concerns (Keep, Reshape, Not yet, with a recommendation).
  Tags on a drawing are clickable and open what they stand for. Tabs need the `[hidden]` rule and a Playwright check. A
  Copy-summary button. Open the page for the owner after you make it.
- **House rules for what is drawn:** times read "8:00 a.m."; no dotted joins in a cell or a list (facts get columns); money
  figures sit in one joined band; on a phone figures are rows; a record page one level down has a back arrow and no tab row;
  one lime button per window; required fields are starred, never "(optional)"; tab rows stay one line and scroll sideways;
  "fiscal year" on the club side; one spelling ("installment").
- **A new artifact comes with the five cleanup candidates** from `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` (CLAUDE.md).
- **One shared working copy.** Stage explicit paths; ask before any commit. **No production rows:** counts and schema only.
- **Records in the same unit of work:** the board line `club-seats` (replace its text, never add; next step up to 200
  characters; the file is hand-formatted, never re-stringify it) and the plan's §6 Stage 4 checklist. The design decisions log
  and `docs/agents/design/NAV_STANDARD.md` are **not** changed here: they change in the build.
- **Re-read this file before you publish or hand off.** Another session may have edited it.

## The seven rows this stage fixes (plan §7; the code's verdicts are beside each)

| Seat | Job | Plan says | What the code does today |
|---|---|---|---|
| Treasurer | Chase what is owed | One list behind every owed figure | The treasurer's home tile "Owed to the club" is **plain text**, no door (`app/[orgSlug]/admin/accounting/page.tsx:311-314`, comment "the season's door is the line under the books"). The **owner's** Overview tile of the same name already links (`components/admin/kit/club/ClubBand.tsx:88-109`, to Accounting › Teams where readable). Figure and caption: `lib/club-band-view.ts:56-100` (`owedToTheClub()`), the teams' Owed plus house league's Still owing |
| Treasurer | Refund a family | The screen says who refunds | Control absent, no sign. House league: the registration desk only, the treasurer never refunds (owner ruling 2026-10-26; `lib/online-payment-access.ts:39-43`). Tournaments: whoever runs tournaments, the treasurer excluded (`:33`). Events: a treasurer only if the owner gave them Events (`:47`) |
| Admin | Help a parent who calls | The screen says who can open Families | The wall exists and names the owner ("{Owner} (owner) can give an admin access.", `app/[orgSlug]/admin/families/layout.tsx:33-40`, `lib/families-access.ts:12`). No ask |
| House league | Tell families it is open | The tell-families step | Nothing joins the four. Poster and picture: "Poster and picture" on the season Overview, **owner, admin or league admin only** (`app/[orgSlug]/admin/house-league/seasons/[seasonId]/page.tsx:134-155`, route gate `'run'`); absent while the season is a draft; the Website switch plays no part. The site: Public site (website switch). The email: Season email, wall "leagueDesk" (`lib/not-yours-words.ts:56`) |
| Select | Give their teams practice time | Stays with the president and Admins; the screen says who to ask | Schedules wall says "It’s where the club hands out its field time to its programs. {Owner} (owner) and the club’s admins open it." The Fields and permits switch is barred for a limited member (`lib/club-switches.ts`, `lib/member-access.ts:129-143`). **No rep-side Ask for time exists** (checked under rep-teams and `lib/level-lead-words.ts`) |
| Select | Look up a Select family | Stays closed by design; the screen says who to ask | Families wall for a limited member names no one (`familiesLimited`, `:50`); `lib/level-lead-words.ts` (`orientRun`) already says "Money, Families and the rest of the club stay with the club’s owner and admins." |
| Marketing | Announce that registration is open | The tell-families step | A website volunteer reaches Public site and the every-family email but **not** the season poster and picture, nor a season's own email, unless also owner, admin or league admin. No link from "registration opens" to the four |

## What is settled (do not re-ask; draw it as the product's behaviour)

- **The standing rule (2026-10-17):** a row the club cannot fix says who can.
- **The treasurer never refunds house league (owner ruling 2026-10-26)**, and refunds on tournaments follow whoever runs them.
  Stage 4 says who; it does not give the treasurer refunds.
- **A member limited to some teams never has Families, Accounting, Members or Sponsorships (Team Structure ruling aa).** Stage 4
  does not open any of them; it says whom to ask.
- **No seat opens family records (Stage 3, A1).** Whoever manages members gives ANY access in Manage (owner ruling 2026-12-19)
  except Plan & billing and organization settings, which are the owner's alone, and Suspend, also the owner's. An ask for a
  page therefore has real answerers: the owner, and anyone who manages members.
- **House league's Ask for time as built** (Club Tier 13d; Stage 3 ruling 13 added the Fields and permits holders to who is
  told). It is the model, not a thing to redraw.
- **No plan gate or price changes** (`docs/agents/strategy/PLAN_PRICING_FACTS.md` is the only home of a plan fact).
- 13f, "actions that reach a family say so", is parked under "Club, after launch" and is **not** taken by this stage.

## What the person should see and do differently (for the owner; confirm or correct it in the drawing)

**An Admin or treasurer who meets a page they cannot open** sees the same wall as today, plus one button, *Ask {owner}*; after
pressing it the wall says *Asked Dec 23*, and the owner sees one card and one bell. **A treasurer looking at a refund they
cannot send** finds a line that says who sends it. **A treasurer** taps "Owed to the club" and lands on one list of who owes
what. **A level head** meets Families or Schedules and is told plainly who to ask, with no button that can never be answered.
**Whoever opens registration** sees one short checklist: the site, the email, the poster, the social picture, each marked "you
can do this" or "{name} can do this". **A club that does none of this** sees no change.

## What to do (one session, in this order)

1. **Walk today's walls** on dev, computer and phone and at 1366 × 768, one login per wall (logins below): the treasurer on a
   house league season's Money tab and on a tournament's registrations; the Admin (with Families off) on Families; a level head
   on Families and on Schedules; a league admin's Ask for time end to end (press it, then read the owner's Overview card and
   bell); the treasurer's and the owner's "Owed to the club" tile side by side; a season at the moment registration opens,
   as owner, as league admin, and as the website volunteer. Capture what each says, word for word.
2. **Census from code** (not from this list):
   - every wall that uses `NotYoursScreen` (the page names at `lib/not-yours-words.ts:47-79`) and every place a control is
     simply absent where a person might look for it, so the drawing says which kind each is;
   - **who an ask would tell, per wall**: the owner, anyone who manages members (they can grant), the holders of the switch the
     page sits behind. Ask for time tells owners and Fields-and-permits holders only, never plain admins; say whether the
     same list fits Families, Accounting and the rest, and what happens when the only person who could answer is the asker;
   - the three owed lists and what each answers: Accounting › Teams (each team's standing), Accounting › Allocations with its
     View pill (By allocation, Coming due: Overdue, Sent-waiting, Due-in-the-next), and a house league season's Money tab
     (`?tab=owing`, still owing by player with owing since and days). **A treasurer cannot open House league's season list**,
     so a list that reads house league's owing for a treasurer is a new read; find how it would be scoped;
   - every moment registration "opens" in the product (house league season; also check rep tryouts, camps, events and
     tournaments: do not assume it is only house league) and who can reach each of the four things there;
   - how an ask is recorded: Ask for time stores one row and sends an in-app bell; is there an Audit log line for it, and
     should one exist?
3. **Draw the end state once, as one set**, computer and phone:
   - the page wall with its ask: before pressing, after pressing ("Asked Dec 23." and "Ask again" after 7 days), and when
     the ask failed ("The ask didn’t go. Try again."), for an Admin on Families and for a treasurer on a page they lack;
   - what the owner sees: the bell and the card on the Overview, and what answering looks like (a link to Manage, with the
     person chosen);
   - the closed-by-design wall for a level head (Families): no button, and what the screen says instead;
   - the level head's Schedules wall, with the recommended answer to ask 2 drawn and the alternative beside it;
   - the refund line for a treasurer on each of the three surfaces (house league season Money, a tournament's
     registrations, Events), saying who refunds;
   - **the one who-owes list**: opened from the treasurer's home tile and from the owner's Overview tile; its columns; how it
     sits beside the three lists of today (recommended: over them as a door, each of the three stays);
   - **the tell-families step**: where it appears, its four items, and for each item whether the viewer can do it or who can,
     as an owner, a league admin and a website volunteer; what a closed or draft season shows;
   - a club with no house league, to show nothing new appears.
4. **`/marketing` placeholders:** the ask button and its states, the wall's added sentence, the closed-by-design sentence, the
   refund line, the who-owes list's name and columns, the checklist's heading and four items, the owner's card and bell.
   "Seat" already means a counted plan sign-in; use "access" or a role, never "seat", for a person's position.
5. **`/design` and `/ux`** on the drawing before hand-off.
6. **Bring the asks** (below), each with a recommendation.
7. **`/legal` one line, now; the full pass after the owner rules** (plan §8 marks this stage). If every ask is an in-app bell
   like Ask for time, no email is sent and no CASL question arises; say so. If any ask or the checklist sends an email, or the
   checklist composes the season email, name it for `/legal` (the topic files `CASL_MEMBER_INVITE_EMAILS.md` and
   `CASL_LATE_BILL_EMAIL.md` are the nearest precedents). **An ask must never carry a family's name or record** (the Families
   ask says "someone asked for Families", never who they were helping). `/billing` and `/dba` one line each: a stored ask is a
   new table or a reuse of `league_season_time_asks`'s shape; say which and what the dictionary needs.

## The asks to bring (add the ones the walk finds)

1. **Does a page wall get an ask at all, and how?** (A) As today, names only, no button. (B) *Ask {owner}* sends one in-app
   bell and a card on the owner's Overview, once per 7 days, exactly like Ask for time. (C) The same plus an email. Recommend
   B: it is the model the owner already approved, it sends no email, and it is the smallest thing that stops "who do I call".
2. **Who is told**, per wall. Recommend: the owner, and anyone who manages members (they can give any access since
   2026-12-19); for Schedules, the owner and the Fields-and-permits holders as Ask for time does. Say what a club with a
   single owner who is also the asker sees.
3. **The refund line.** The plan says "the screen says who refunds". The census will show the three surfaces differ.
   (A) A fixed sentence per surface ("Refunds are sent by the league’s registration desk."). (B) The same with names where one
   person or few hold it. (C) A sentence and an ask. Recommend A or B by what the names can be without a per-page read; **not C**,
   because a refund is a person to call, not an access to give (the owner ruled 2026-10-26 that a treasurer never refunds).
4. **The closed-by-design walls** (a level head on Families and on money pages). Recommend no button, and a sentence that
   names the people who can look something up for them. Is a level head allowed an ask for **Schedules** (a rep-side Ask for
   time) given the Fields and permits switch is barred for a limited member? Recommend yes for Schedules only, answered by
   the owner and the Fields-and-permits holders, because a level head handing out time is a daily job and the answer exists.
5. **The one who-owes list: replaces, or sits over, the three lists?** The three answer different questions (each team's
   standing, what is coming due, each house league player). Recommend a fourth view that is a door, not a replacement: one
   list, name and amount, each row opening where the detail lives; the three stay. Also: does it include house league's still
   owing for a treasurer who cannot open House league? Recommend yes, read-only, via the same figure the tile already sums.
6. **Where the "Owed to the club" tile opens**, for the treasurer and the owner: the same list. Recommend the same door for both.
7. **The tell-families step:** (A) a checklist card on the season Overview the moment registration opens, four items, each
   marked by what the viewer can do; (B) the same plus moving "Poster and picture" so a website volunteer can reach it without
   opening house league; (C) leave the poster inside the season. Recommend A first and B as a follow-on only if the walk shows
   the website volunteer needs it, because B moves a gate (poster and picture follow `'run'`) and the plan does not rule it.
8. **Does the checklist reach beyond house league** (rep tryouts, camps, events, tournaments)? Recommend house league only
   now, naming the others as the same pattern later, unless the census finds registration opens elsewhere with the same four
   trips.
9. **The words**, from `/marketing`: one ask.

## Hand-off (what you give the owner)

Lead with the premise correction (the page walls already name the owner; the missing parts are the ask, the sign where a
control is absent, and the tell-families step). Then what a volunteer sees and does differently, by seat, in plain words; the
drawing link; the asks with a recommendation each; the `/legal`, `/billing` and `/dba` lines; the five cleanup candidates; and
the build-or-not question. **Do not write the build prompt** until he rules.

## Fixtures (check each exists and what it is; say so if one is missing)

Password `UATPassword2026!`, org `uat-rep-club` (all `@uat-rep-club.local`): `uat-club-owner` (Morgan Ellis), `uat-club-owner2`
(Elliot Brandt), `uat-club-admin`, `uat-club-treasurer`, `uat-club-league-admin`, `uat-club-registrar`, `uat-club-head-senior`
(staff limited to Senior, runs it; the level-head fixture), `uat-club-head-rep`, `uat-club-fields`, `uat-club-website`,
`uat-club-membership`, `uat-events-only`. Re-run `scripts/seed-club-seats-stage3.mjs` first (dev only, idempotent). The Admin
with Families off and a season at the moment registration opens may need a seed of their own: say so rather than assume.

## Progress (tick as you go)

- [x] Walk of today's walls (each login, computer and phone) — 2026-12-23, `.probe/club-seats-s4-walk.mjs`; Ask for time
  not pressed (no season without time on dev); no Admin with Families off on dev
- [x] Census: wall kinds, who an ask tells, the three owed lists, every "registration opens" moment, how an ask is recorded
- [x] Drawing made, `/design` and `/ux` applied, opened for the owner, five cleanup candidates offered — https://claude.ai/artifact/V4Wb1oPg22Tvbh1TnXCBRs
- [x] `/legal` (one line), `/billing` and `/dba` lines (in the drawing's Summary, The checks)
- [x] Asks handed to the owner; plan checklist and board line updated (14 asks)
- [x] Owner ruled all 14 as recommended (2026-12-23); recorded in the plan's Stage 4 checklist
- [x] Build prompt written — [CLUB_SEATS_STAGE4_BUILD_PROMPT.md](CLUB_SEATS_STAGE4_BUILD_PROMPT.md) (2026-12-23)
