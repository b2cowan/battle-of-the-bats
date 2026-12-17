# Scheduling simplicity pass, stage 6 session 6-4: the five rulings from the timed run (PRODUCT)

Paste into a fresh chat: **"Execute docs/projects/active/SCHEDULING_SIMPLICITY_PASS_STAGE6_4_BUILD_PROMPT.md."**

**Go given 2026-12-13** (owner: "commit, then write the 6-4 prompt", after the 6-3 session recommended building 6-4 before any
prospect sees the demo: beat 2's drafts open on "8 teams short … 91 slots short of their share" at 69/100 right after the
presenter says "The product works out who gets what").
This session is **6-4 only**: build the five fixes the owner ruled on 2026-12-13 (plan §6e, "The five questions, ruled"), on dev,
walk them, and hand over. The re-timed run on staging and taking the "Until 6-4" lines off the run sheet come after, with their own
go. Stage 7 has no go.

**What may change.** Product code, its words, its help articles and its tests, for the five fixes only. **No migration** (if one
looks needed, stop and ask). **No plan gate moves.** **What a team is given and what any bill charges do not change:** the share
fix changes only what a team is measured against (the shortage, the warning, the score, the tile, the page line); the drafts still
hand out exactly what they hand out today, and the bill is priced from the slots a team got (`fairBill` → `priceTheBill` on the
view's slots, `lib/club-schedule-view.ts:567-576`), never from a target. If a change would move either, stop and ask. The demo
layer and the seeds do not change. The earlier optional words list (the paper walk's old 6-4 row: "game slots" against "open
times", "Handed out" leftovers, New schedule's From pairs, "Add a date off" placement, "Give U9 this time") is **not** in scope;
it waits for the next words pass (ask 7).

## Read first

1. [SCHEDULING_SIMPLICITY_PASS_PLAN.md](../archive/SCHEDULING_SIMPLICITY_PASS_PLAN.md) **§6e**: "6-2 run" (the owner questions as found, with
   the numbers) and "The five questions, ruled"; "6-3 run sheet". **§9** (rules for a build session): note rule 3 says no stage
   changes "a team's share"; ruling 1 is the owner's exception, kept to the measure as above.
2. The run sheet [SCHEDULING_SIMPLICITY_PASS_STAGE6_RUN_SHEET.html](SCHEDULING_SIMPLICITY_PASS_STAGE6_RUN_SHEET.html) (artifact
   https://claude.ai/artifact/XttBtGteXqLYjN98K8kfMc): the orange "Until 6-4" lines and the table "Which screens change when 6-4
   is built" say what the presenter sees today. The paper walk page's six beats carry the staging screenshots
   (https://claude.ai/artifact/VCUgAuZS3VztWiQ4Ra9awD).
3. The code map below (a helper's census for 6-3, 2026-12-13; the 6-3 session opened the key lines again). **A lead, not
   evidence: open each line before building on it.**
4. Auto-memory: *Walk logins name exact accounts*, *Fixture logins = UATPassword2026!*, *QA walks = checkable artifacts*,
   *Walk words traced to the RENDER branch*, *Hub script parse trap*, *OPEN every walk/drawing you hand over*, *Owner QA
   Ledger* (never sort the § numbers), *Staging shares the dev DB*.

Delegate broad reading (CLAUDE.md); open cited lines yourself before relying on them.

## The five fixes, and where they live

**1. A share counts the club's own rules.** A team is short only of what the club's rules would let it have. At one practice a
day on Sunday-only time it is due its 26 Sundays, and the drafts neither call that short nor mark it down.
- Today: `shareTargets` (`lib/club-schedule-engine.ts:471-532`) splits the whole capacity; only `maxPerWeek` caps a share.
  `maxPerDay`, game days, days off and field rules never do. The shortfall (`teamResults` ~1804, `r.short` ~1847) and the score
  (`measure()` ~1782-1795: the shortage penalty is the whole 31 points of 69/100) follow from it.
- **Already there:** `teamsCanHold` (~894-928) works out each team's ceiling under the per-day rule and its eligibility, and
  `placeableCount` (~851-874) one team's. Today they feed only a hint and the Slots column ("25 of 65"). The natural fix caps
  each target at that ceiling where one is said. Check what `teamsCanHold` returns null for (shared slots, "many" teams) and keep
  today's behaviour there.
- **One change reaches several screens**, by design: the drafts step (`shortWhy`, `components/admin/kit/club/schedules/NewScheduleWindow.tsx`
  ~1956-1962 and ~2067-2072; the card score ~2096; the Slots column ~1387-1442 and ~1580-1606), the generate route
  (`app/api/admin/schedules/generate/route.ts`, `dayLimit` ~90, measures ~143-144), the saved schedule's fairness and the
  "Teams short of time" tile (`FairShares.tsx:72`, `lib/club-schedule-server.ts` ~1300), the page line (`app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx`
  ~661-664) and the Gaps reasons (`lib/club-schedule-gaps.ts`, `sharesLine` ~253-272). Say each in the UX summary.
- **What replaces the warning.** When nobody is short of what the rules allow, the drafts say nothing about shortage. The open
  time is still a fact the admin should see (the demo leaves 728 of 936 slots open at one a day): if a line says it, it says it
  as open time under the club's rule, never as "short". The Slots column must not read "25 of 25" or keep a figure the rules
  rule out. New words go through `/marketing`.
- **Tests that pin today's behaviour:** `tests/unit/club-schedule-engine.test.ts` (`shareTargets` ~139-170 and ~477-481; score order ~98 and
  ~129; ~856 and `tests/unit/club-stage13c-b-guard.test.ts:172` assert two drafts score the same). The block "Stage 13 fix-now 3 · Evenly is
  even, whatever the per-day limit" (~663-728) pins **what teams get**, which this fix must not change: it should pass untouched.
  Also `club-schedule-send.test.ts` ~140-142 (`draftShortLine`), `club-schedule-gaps.test.ts` ~119, `club-schedule-view.test.ts`
  ~102-103, `club-scheduler-screens-guard.test.ts` ~457, ~551, ~579. Change a pinned expectation only where the ruling changes it,
  and say which in the hand-off.

**2. No bill, no figure.** A schedule with no bill set reads "Not billed" on its tile before Send, as after. Beat 2 never adds a
bill.
- Today: `FairShares.tsx` ~74-75 (`fairBill`, `showBill`), ~130 `finalNoBill = showBill && schedule.state === 'final' && !view.bill`, the tile
  ~143. "Not billed" is said only on a final schedule; a draft shows the permit-price estimate ($2,133.33 in the timed run).
- **Keep the money layout.** If "no bill" turned `showBill` false, the fourth tile would become "Open" and the Bill column would go.
  Change the tile's condition, not `showBill`. Check how a bill set before Send is known (`bill_plan` via `billViewOf`, `lib/club-schedule-server.ts`
  ~1007; `allocation_id` once final) so a draft that HAS a bill still shows its figure.
- `tests/unit/club-scheduler-screens-guard.test.ts` ~449-453 pins the tile literal and says "Not billed" appears nowhere else; update it
  with the ruling. Help: `lib/help-content/org.tsx` ~1676 ("…the figure reads Not billed" on a final schedule) changes.

**3. A new schedule starts no earlier than today by default** when its permit began earlier. The date stays editable. The spoken
sentence keeps "October to March".
- Today: `fromPermit()` (`NewScheduleWindow.tsx` ~256-262) copies `p.startsOn`; ticking permits (`togglePermits` ~503-517, via
  `permitsSpan`) does the same unless the date was typed; Copy a schedule (`pickCopy` ~600-623) moves last year's dates on a year.
- **The model is already built:** parts start at `max(permit start, today)` (`partFromFor`, `lib/club-schedule-family.ts:255`;
  tests `club-schedule-add-part.test.ts` ~51-59). Default every prefill the same way. A date the admin types is kept as typed (no new
  refusal: the ruling is a default, not a rule). A permit that ends before today keeps its own dates (nothing to clamp to).
- New schedule has no unit test on its prefilled dates: add one.

**4. House league's time names the park in a row's heading.** Two Saturday rows read the same today because the park is missing.
- The heading is `stretchTitle` (`lib/league-time.ts:266-275`): since stage 4a it reads "Sat, 9:00 a.m.–12:00 p.m. at Diamond 2 and
  Diamond 3" (staging showed the older dotted form). The place is `placeOf` (`lib/league-time-server.ts:234`): the facility, or the venue
  only when there is none. `LeagueTimePart` (~66-83) carries no venue name; the part key does carry `venueId`.
- Add the park so two stretches at different parks can never read the same, in words `/marketing` reads. **No new " · "**: the
  heading lost its dots in 4a, and `check:dot-joins` fails a new dotted line.
- The title also reaches `lib/league-time-handoff-server.ts:76` and `lib/league-schedule-summary-server.ts:59`; say what they show after.
  `tests/unit/league-time.test.ts` ~58-62 pins the titles.
- **The row's new use:** ruled "6-4 reads the code first: if it already refreshes, nothing to build". The 6-3 census read it: "Use
  it for" saves, then re-reads with `no-store`, then tells the page (`HouseLeagueTimeWindow.tsx` ~113-125, ~290); rows render from the
  re-read; no optimistic state, no stale memo. The lag on staging was the round trip, with the menu disabled meanwhile. **Confirm
  it in the code; if it holds, build nothing and record it.**

**5. Words.**
- **(a) Up next joins place and field one way:** "Harbourview Park · Diamond 3", never "Kestrel Bay Indoor Dome, Field 2". Your
  family (`app/(consumer)/family/page.tsx` ~98) joins with a comma; the team page (`FamilyTeamClient.tsx` ~41-43, `placeLabel`) with a dot.
  Use the one helper that already holds the ruled form, `parkFieldWords` (`lib/field-parts.ts:173-181`, already marked for the dot
  gate), on both. Watch the field part: today both go through `eventFieldName`, which joins a part with a comma; keep that.
  Families read this, and it was ruled (question 5), so it needs no further ask; it changes how a place is written, not what
  families are told, so `/legal` is not needed.
- **(b) The permit window says "every field" where the form says Fields.** `PermitWindows.tsx` ~632-633 (`blockWhere` uses
  `PERMIT_WORDS.everyFacility`, `lib/permit-words.ts:403`). The form's noun follows the venue kind (`partsWord()`, `facilityWordAt`
  ~211-215; `permitNoun(view.kinds)` ~862): use the same noun, so a rink's permit does not say "field". See ask 2 for the other
  places that say "every facility". "Permit · 2026" stays (the club's fiscal year).

## Asks to rule at the start (one AskUserQuestion, recommended first)

1. **The Fair shares Bill column on a schedule with no bill.** Ruling 2 names the tile. The column beside it shows each team's
   estimate too. **A (recommended): the column follows the tile** (no figure without a bill; "Bill the teams ›" is where the
   figures are made). Check first that the Bill the teams window shows each team's share before it saves; if it doesn't, say so
   and recommend B. **B:** the column keeps the estimate, headed so it can't read as billed.
2. **Where "every facility" changes.** Ruled for the permit window. The same idea is said on the Permits list
   (`app/[orgSlug]/admin/permits/page.tsx` ~68), in New schedule (`lib/club-schedule-words.ts` ~925 and ~1280, the hint ~889) and the
   permit-use workbook export (`lib/permit-use-workbook.ts` ~47, its test ~79). **A (recommended): every customer-facing "every
   facility" for a permit's place uses the form's noun**, since it is one idea on neighbouring screens. **B:** the permit window
   only, as ruled; the rest waits for the words pass. Leave the price words' default noun and "No facility set" alone either way
   unless the owner widens it.

## Before code (blocking)

The **product manager UX summary** in the reply (AGENCY_RULES): what the club admin sees on New schedule's drafts, the schedule
page, house league's time and the permit window, and what a family sees on Your family and the team page, before and after; the
demo's beats 1, 2, 3 and 6 by name. Then build.

## Checks and reviews

- Focused tests for every file touched, then `npm run verify:changed` (spelling, dot-joins, dictionary). `npm run typecheck`
  (the engine is shared). `npm run check:layout -- --changed` for the screens touched (AGENCY_RULES, 2026-12-09).
- `/marketing` reads every new or changed sentence before it goes in. `/review` on the diff (engine logic). `/simplify` first only
  if a new shared helper or a new field on a shared type appears. `/docs` for the help articles above, plus
  `lib/help-content/org.tsx` ~1624 and ~1672 (the "short of their share" example), ~1261 and ~1428 (New schedule's dates),
  `house-league.tsx` ~1404 and ~1453 if the heading is shown, `org.tsx` ~4416 (family Up next). `/accounting` is not triggered (no
  price, cost, bill or share of a bill changes): say so in the hand-off after confirming it in the code.
- Before editing any guard test, check that it is not on `WATCHED_PATHS` (`scripts/check-agent-automation.mjs`); a unit test
  pinning a screen is product code and changes with the ruling.

## The owner's walk

A checkable walk artifact (tick boxes, verdict per part, notes, Copy summary; the house walk look with the `[hidden]` rule if
tabbed; one action per box, 20 to 50 boxes) and a QA ledger section (the next free § when you write it; another session may have
taken §670). **Where:** the local dev server (`npm run dev`, then the login check in AGENTS.md) on **Kestrel Bay**, because its
demo world shows all five: the permit, eight teams, the drafts, U9's time, the parent. Name the seats exactly: club admin
`president@kestrel-bay.example.test`, parent `adaeze.baptiste@kb.example.test`, password `UATPassword2026!`. **Walking Kestrel
Bay spends its demo state** (the permit line, a schedule, U9's time): ask the owner once whether to reseed Kestrel Bay before and
after the walk (the base seed, the layer, `--counts` all OK; the run sheet's morning steps 3 to 5). Staging reads the same
database, so a reseed reaches it too. Trace every word the walk quotes to the branch that renders it. Open the walk for the owner
after publishing.

## Records, at the end

- **Plan §6e:** "6-4 built" with what changed per ruling, the two asks as ruled, what was confirmed and not built (the row
  refresh), tests changed and why, the reviews' findings. §5 row 6 points at it.
- **The run sheet:** do NOT take the "Until 6-4" lines off yet; staging does not carry 6-4 until a push. Add one line under its
  6-4 table: "Built on dev (date, commit); the lines come off after the re-timed run on staging." Republish with `edit_version`;
  update the repo copy.
- **Board** (`scheduling-end-to-end`): replace `next` (200 characters at most) with the owner's walk, then the push and the
  re-timed run; add this prompt and the walk to `files`. Hand-formatted JSON: edit in place, stage only this line.
- **Claude memory:** `project_scheduling_end_to_end_walk.md`.
- A new artifact (the walk) comes with the 5 cleanup candidates (CLAUDE.md).
- **Commit only on the owner's yes**, explicit pathspecs, `git show --stat HEAD` afterwards. No push (staging and the freeze are the
  demo's step, on the owner's word).

**Stop when the five are built and reviewed, the walk is published and open, the records are written and the owner has the link.**
No prompt for the re-timed run unless asked.
