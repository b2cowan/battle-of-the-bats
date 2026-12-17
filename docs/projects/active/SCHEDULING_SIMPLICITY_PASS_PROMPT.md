# Scheduling, end to end — the simplicity pass (one final pass before anything else is built)

**Written 2026-12-07 at the owner's request**, after he ruled all 17 rep home games asks ("I agree with your recommendations,
before implementing anything, give me a prompt to do one final pass on the overall solution including the proposed changes").
**This is a REVIEW-AND-DRAW session, not a build.** It ends with one published hub (the walk, the end state drawn, a five-minute
demo script, the asks) and a plan with stages. Agreeing it is not a go to build (memory: feedback_agreement_is_not_a_build_go).
**Plan of record:** [SCHEDULING_END_TO_END_PLAN.md](../archive/SCHEDULING_END_TO_END_PLAN.md) (§2 the 17 rulings, §5 Stage 8 "Rep home
games" with its 17 ruled asks). **The rep home games build prompt is not written until this pass is ruled.**

## The owner's brief, in his words (read it twice; it is the acceptance test)

> "Focus on simplicity and ease of use. Ensure that we differentiate **permits**, which are simply booking time to a location,
> and **what gets booked on that permit**. Things that get booked, in the club schedules, calendar, team schedules, etc., need
> to **feel isolated from the permits but have the ability to tie to them in the ways that make sense**: showing conflicts with
> other calendars if they try to book the same place, showing whether or not a permit exists at a place when booking a game or
> practice. Does our user flow make sense the way we book games, practices, events? Are we consistent across the app, where it
> makes sense, in the way we let users book, adjust, trade, remove games, practices, events on these schedules, and in how they
> tie to permits? **Simplicity is absolutely paramount.** Behind the scenes this can feel very complex to a user, given the moving
> pieces and dependencies. Taking something this complex and showing users how simple we make it is the critical part of
> scheduling and one of our biggest selling features. **Being able to demo this in five minutes is one of our best wow factors**,
> and I don't want those demos to create questions like 'why is that there? what does that mean? how do these things relate?'"

**The test every screen must pass:** in the five-minute demo, nothing on screen needs narrating. A label, line, chip, door or
setting that would draw "what does that mean?" is either reworded, moved to where it is needed, or removed.

## What every session here keeps to

- **⚖ Lean flexible; bring doubtful calls to the owner** (`AGENCY_RULES.md`; `BUSINESS_DECISIONS.md` 2026-12-07). Strictness
  follows what the club enters. A club with no permits must see nothing about permits anywhere.
- **⚖ One way to do a thing** (standing interface rule). Two doors to one action is a finding unless one is a plain shortcut.
- **Rulings are reference, not authority** (memory: feedback_past_decisions_are_reference_not_authority), and the owner asked
  for this pass to include the proposed changes. **A ruled item may be re-opened, but only as an owner ask with the reason and a
  recommendation**, never changed silently. That includes the 17 rep home games rulings and the earlier scheduling rulings.
- **Disagree out loud, argue from the code, widen when the evidence is wider** (AGENCY_RULES). Every lead below was true on
  2026-12-07 and is a lead, not evidence: open it before you build a finding on it.
- **The deep-dive shape** (memory: feedback_deep_dive_is_walk_then_stages): a measured walk first, then standing back, then a
  stage ladder, and **the END STATE drawn for every surface in the SAME first publish** (before = capture, after = drawn, each
  changed part tagged with the stage that delivers it). Never draw an intermediate state that looks like today.
- **Drawings are Claude Artifacts** (HTML pages, never the canvas), from the SHIPPED components, true size, phone and computer;
  the coaches portal is the formatting benchmark; `/design` and `/ux` run on it BEFORE hand-off; every new word is a placeholder
  for `/marketing`. Times read "8:00 a.m."; no dotted joins in a cell or list; one lime per window. Every walk and call list
  carries a Copy-summary button. A new artifact comes with the five cleanup candidates (CLAUDE.md).
- **Broad reading goes to helpers** (CLAUDE.md): the census and the walk are helper work; open the lines a finding turns on.
- **Production: counts and schema only.** One shared working copy: explicit paths, ask before any commit.
- **Records in the same unit of work:** the board line `scheduling-end-to-end` (replace its text; next step ≤200 characters;
  hand-formatted JSON, never re-stringify), the plan's §5, and a new `SCHEDULING_SIMPLICITY_PASS_PLAN.md` +
  `SCHEDULING_SIMPLICITY_PASS_PM_BRIEF.md` pair (AGENCY_RULES: a significant pass gets both).
- **Re-read this file before you publish or hand off.** Another session may have edited it.

## The model to test (the owner's framing, stated as a proposal the pass must confirm or correct)

**Two layers, and the user should always know which one they are looking at.**

1. **A permit is time the club holds at a place.** It is a record: where, which days and hours, from when to when, what it
   costs. It is not a schedule and nobody plays "on a permit" in the user's mind. Only the club owner, admins and the money
   people ever need to see it. A family never sees it. A coach should rarely need the word.
2. **A booking is something happening at a place:** a game, a practice, a club event, a tryout, a tournament game. Bookings live
   on schedules and calendars (the club's schedules, house league's schedule, a team's schedule, the club calendar, the family
   app). A booking stands on its own; the permit is never required to make one.
3. **The ties, and only where they help the person booking:**
   - **Another booking already there** → the clash line (every booker, every surface, the same words).
   - **Whether the club holds this place at this time** → one quiet, consistent line where a booker picks a place (held / not
     held / outside the hours), and nothing at all for a club with no permits.
   - **Whose time it is** (time the club has handed to a team or to house league) → the line that the rep home games ruling adds,
     warned or refused by the one club switch.
   - **What a permit is used for** → the permit's own Use figure, read by the club, never shown to the booker.

The pass decides whether this model holds as stated, where the product departs from it today, and what the simplest end state is.

## Known tensions to resolve (found while writing this prompt; verify each)

1. **Two strictness rules for the same field.** House league on a permitted place may use only the time the club gave it (ruling
   10, derived, no setting); a rep coach is now warned by default with a club switch to refuse (rep home games asks 3, 4, 8).
   Club events, tryouts and tournaments have neither, as far as the 2026-12-07 reading goes. A demo that shows both will be asked
   "why can the league admin not do what the coach can?". Recommend one rule, or say plainly why two. (Ask 9 "house league
   untouched" was ruled today; re-open it only as an owner ask.)
2. **Vocabulary.** The product today speaks of permits, the club's time, time held, given time, field time, slots, Practice
   time, House league's time, Add time of our own, hand out, hand back, give, trade, take back, Send the changes, Finalize,
   final, in review, changed since sent, Outside the permit. Census every customer-visible word in the booking and permit
   layers and propose the smallest vocabulary a five-minute demo needs (one word per idea, one spelling, `/marketing` settles it).
3. **The doors the rep home games ruling adds.** A home game on club time now has Make it a practice again, Call off this game,
   Hand back this time, and the pencil. Test that set against the demo. Fewer doors may say the same thing.
4. **Where a permit leaks into the booking layer today:** "From the permit Winter dome 2026–27 ›" on a club schedule, "OUTSIDE
   THE PERMIT" on the club calendar's day, "Outside the club's permit for Field 1. It covers…" on a coach's Add game form,
   the permit's Use counting bookings. Decide for each: keep, reword, move to the club-only layer, or remove.
5. **The setting's home.** Rep home games ask 4 put the switch in Organization › Settings ("they don't need to see this every
   time they open permits"). Check it sits with every other booking rule the club sets, and that a club with no permits never
   meets it.

## What to do (one session, in this order)

1. **Census from code (helpers, in parallel), as a matrix.** Rows: every booking kind (league game, coach's own game, home game
   on club time, practice the club handed out, coach's own practice, house league practice, club event, tryout session,
   tournament game, a closure or date off). Columns: every verb (book, see, adjust time, move place, swap or trade, give, hand
   back, cancel or call off, put back, remove, tell families) × who can do it × on which surface × with which words × how it ties
   to a permit (clash line, held line, given-time line, refuse, nothing). Cells that differ for no reason are the findings.
   Also census every place a permit or "the club's time" is named to someone who is not the club.
2. **Walk on dev, phone and computer, in the order a club meets it:** the venue library, a permit, a club schedule (new, hand
   out, final, Send the changes), house league's schedule (its time, Generate games, Practice time, a published change), a
   coach's team schedule (club-given time, own game, own practice), a club event with field time, a tryout session, the club
   calendar, the family app. Do it at **two clubs**: one that allocates everything to permit time (`uat-rep-club`, permits and
   rep teams on club time; `milton-bats` too) and one with no permits entered (`uat-rep-only`). Fixture logins use
   `UATPassword2026!`; logins and fixtures are in `SCHEDULING_END_TO_END_STAGE7_WALK.html`,
   `SCHEDULING_STAGE8_REP_FAMILIES_WALK.html` and the rep home games prompt's progress list. Capture what a demo would show.
3. **Write the five-minute demo script first, as the acceptance test.** Against the prospect demo club (the Kestrel Bay sales
   demo; `PROSPECT_DEMO_PROGRAM_PLAN.md`, `MILTON_DEMO_WORLD_PLAN.md`): the club enters a permit, builds a schedule, hands time
   out, a coach turns a Sunday into a home game, house league generates its games, a family sees its week. Time each step. Mark
   every spot where a prospect would ask "why is that there / what does that mean / how do these relate". Those spots are the
   findings that matter most.
4. **Stand back: the rules that cut across the surfaces.** One booking model, one set of ties to a permit, one vocabulary, one
   pattern per verb (the same adjust / trade / remove shape wherever the same act happens), one strictness rule (or a stated
   reason for two), and nothing about permits for a club that has none.
5. **Draw the END STATE, every surface, in one publish:** each surface's before (capture) and after (drawn), each changed part
   tagged with its stage, the demo script beside the screens it walks through, and the matrix from step 1 with each cell as it
   will be. Include the rep home games screens as ruled and as this pass would change them.
6. **The stage ladder** (stage · covers · asks · state), ordered by what makes the demo simplest soonest, and where each stage
   lands against the rep home games build (before it, folded into it, or after it).
7. **The asks**, each with a recommendation and the reason, flexible recommended unless a reason is stated. Re-opened rulings are
   asks, marked as such.
8. **`/ux` and `/design` on the hub before hand-off; `/marketing` reads the proposed vocabulary** (placeholders until it does).
   `/legal` only if a change alters what families are told or what a policy says; `/accounting` only if a permit's cost or a
   bill changes.

## Hand-off (what the owner gets)

The hub link (opened in his browser), the model in five plain sentences (confirmed or corrected), the five-minute demo script
with its question spots, the findings that most hurt the demo first, the ladder, the asks with recommendations, the five cleanup
candidates, and the build-or-not question. **Do not write any build prompt until he rules.**

## Progress (tick as you go)

- [x] Census matrix (booking kinds × verbs × surfaces × permit ties) and the permit-leak census
- [x] Walk on dev, two clubs, phone and computer (2026-12-07; not reached: a family's pages, `uat-rep-only` stopped at the
  Terms screen so the no-permit club was seen on `qa-families-fixture` as club admin only; listed in the plan §3)
- [x] Five-minute demo script, with question spots (timed on paper only: a stopwatch run saves at every beat, so it is
  stage 6 of the plan)
- [x] Standing back: one model, one vocabulary, one pattern per verb, one strictness rule
- [x] End state drawn, one publish (https://claude.ai/artifact/7XsduQX9bKUCbAGyWA2DgT); `/ux`, `/design`, `/marketing`,
  `/legal`; 5 cleanup candidates
- [x] Ladder and asks handed to the owner; plan + PM brief written; plan §5 and board line updated
  ([SCHEDULING_SIMPLICITY_PASS_PLAN.md](../archive/SCHEDULING_SIMPLICITY_PASS_PLAN.md)). **All 14 asks ruled 2026-12-07, as recommended ("i agree
  with your recommendations here"). Go for stages 1 to 3 the same day ("commit, then give me the build prompt"):
  [SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md).**
