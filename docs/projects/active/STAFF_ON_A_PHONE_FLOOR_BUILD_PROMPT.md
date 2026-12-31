# Staff on a phone — the floor

Two pieces. Each is its own go and its own fresh chat. Paste one line:

1. "Execute Session F-A of docs/projects/active/STAFF_ON_A_PHONE_FLOOR_BUILD_PROMPT.md" (every small tap target and small typing field, on a phone and a tablet)
2. "Execute Session F-B of docs/projects/active/STAFF_ON_A_PHONE_FLOOR_BUILD_PROMPT.md" (the line "Best on a computer")

**Both are built:** F-A 2026-12-30 (part 4 on 12-31), F-B 2026-12-31. One walk covers the floor (ledger §749,
[STAFF_ON_A_PHONE_FLOOR_WALK.html](STAFF_ON_A_PHONE_FLOOR_WALK.html)). The four questions were ruled
2026-12-31, all as recommended. The drawing: <https://claude.ai/artifact/HhzCD2tySXTxLACjAANGeA> (slug
`874b3747-efd4-452c-be21-81d25d95e7ff`; saved copy [staff-on-a-phone-floor/index.html](staff-on-a-phone-floor/index.html)).

**Pasting a line is the go for that piece only.** No commit, push or release without the owner's yes.

**What the floor is.** Ruling L2 (owner, 2026-12-24): everything ruled and not built that needs no new drawing of a
screen. It is the small fields, the small targets and "Best on a computer" (after one small drawing of the line). Stage 1's
fixes were part of L2 and are already built (S1-D, S1-E); this brief does not repeat them.

## Ruled (owner; binding)

| Ruling | In words | Session |
|---|---|---|
| PH6(a) (2026-08-19, 08-27, 11-25) | At 768 and under a control is at least 44px tall. A control with **no words** is 44px wide as well. A control with words is judged by its height alone. A name that opens a record from a table row counts (`TABLE_AND_LIST_STANDARD.md` §3.1) | F-A |
| PH6(b), H1 (2026-12-19) | Typed text is 16px or more at 768 and under, in every portal. A computer keeps today's size | F-A |
| PH8, F1 (2026-12-19) | A desk job stays reachable on a phone, carries one quiet line, "Best on a computer", and is not redrawn for a phone | F-B |
| L2 (2026-12-24) | The line goes on the desk screens the owner named on 2026-12-19, after one small drawing | F-B |
| D1 (2026-12-19) | Coach Budget and Budget vs. Actual become rows on a phone. Built in Stage S9, not here | neither |

## The four questions (ruled 2026-12-31)

| # | Question | Recommended | Ruled |
|---|---|---|---|
| 1 | Where the line sits | The first thing under the tabs. Where the page opens with a row holding only buttons at the right, it takes that row's empty left end. In a full-screen window it is first in the body, under the title | As recommended |
| 2 | Which pages carry it | Only where it is true: the 11 places in F-B's table. This **narrows** F1's list, so it needs his word | As recommended |
| 3 | Phones only, or tablets too | Phones only, 640 and under | As recommended |
| 4 | The board's "Coaches portal tap targets" project | Fold what is left of it into the floor (F-A, part 4), and close it when the floor is walked | As recommended |

Question 4 changes only part 4 of F-A, built on 2026-12-31 after it was ruled.

## What was measured (2026-12-30)

**How.** The project's own instrument, `.probe/one-app-eval/capture.mjs`, with a new `--floor` switch: for every control drawn
under 44px it also finds the area a finger really hits. All 356 staff screens in `scripts/layout-screens.mjs`, at 412 and at
768, on staging, which was serving `deb23763e`; the camp screens on the dev server, because staging has camps off.
`floor-ruled.mjs` applies the ruled measure and drops what sits behind an open window. Local, not in git:
`out-floor-412`, `out-floor-gap`, `out-floor-gapdev`, `out-floor-768`, `out-floor-768b`, `out-floor-768dev`.

| | Session 0 (24 Dec) | Phone (412) | Tablet (768) |
|---|---|---|---|
| Screens with a small target | 38 | **19** | **27** (the same 19 and 8 more) |
| Screens with a small typing field | 7 | **4** | **6** (the same 4 and 2 more) |

**Why it fell.** Session 0 counted any control under 44 in **either** direction, so "Edit" (33 by 44) and the minute chips
"5, 10, 15" (38 by 44) counted; the ruling passes them. It read drawn size, so the roster's names (19px drawn, 44 to a
finger on a phone) counted. It counted controls behind an open window. The scorekeeper's date and search boxes (30 and 22px drawn) sit in 44px `<label>`s that
pass the tap on, so they are not counted here; the layout check still sees the small input. Three of its seven field screens (the player page's
skills, goals and archive) measure 16px now.

**Not measured:** the four `coach-first-plan-*` states of Practice plans Session 1B on a phone (not on staging that day) and
`admin-event-camp-staff-add` at 768. A capture sees a screen as it opens; a control behind a tap that no sweep entry makes
is unseen. That is why F-A fixes the **part**, not the screen, and why its field list includes a static read of the styles.

**The layout check still accepts old debt.** `scripts/.layout-baseline.json` holds 421 accepted `tap-floor` and
`control-width` entries on 92 staff screens, 155 with no reason written. Many no longer measure small. F-A retires them.

---

## Session F-A — Every small target and small field

**What a person sees.** On a phone and a tablet, the last small controls grow to a fingertip and typing no longer makes an
iPhone zoom. A computer looks the same. No words, order or behaviour change.

**Before code:** a short plain-language summary. No asks: the sizes are ruled. Bring one only if a fix would wrap or push a
row at 360, with a picture.

**How to fix.** Fix the **part**, once, at the band where the rule lives:
- Height: `min-height: var(--tap-min, 44px)` inside `@media (max-width: 768px)`. Icon only: `min-width` as well.
- Field text: `max(<its size>, var(--field-min))`, never a media block of its own (`app/globals.css:735` and `:747`).
- A link in a row borrows its box (`.rowTapLink`, `coaches.module.css:3562`; `TABLE_AND_LIST_STANDARD.md` §3.6, §3.10.3).
- An inline style becomes a class. An inline `minHeight` would grow the computer too.
- The layout check reads the control's **own** box. A 44px `::after` serves a finger but fails the check, so prefer growing
  the control and drawing the small shape inside it.

`CM` = `app/[orgSlug]/coaches/coaches.module.css`. `RT` = `app/[orgSlug]/admin/rep-teams`. Lines are 2026-12-30's; find by name.

### 1. Small targets (measured)

| # | Where | Today | The fix |
|---|---|---|---|
| 1 | A player's page: Player, Guardian and Health forms (`roster/[playerId]/page.tsx`) | fields 39 to 41 | `.input/.select` (`CM:5010`) have no floor; windows get theirs from `.windowBody` (`CM:4955`). Give on-page forms the same floor. Start narrow (`.pageSectionBody`); the pitcher's two fields sit in plain divs, so use a descendant selector |
| 2 | Same page: position chips (`components/coaches/PositionProfileEditor.tsx`, inline; also the depth chart's phone sheet), "Gold-medal starter" (`page.tsx:932`, inline), the tick boxes at `:896` and `:1397` (the same inline label twice) | 22 to 32 | One class each |
| 3 | Tick box rows: `.formCheck` (`CM:5422`; `ScheduleEventForm`, `PlaceSheet`); the club's Assistant coaches (`RT/assistant-coaches/page.tsx:173`) and Shared library (`RT/shared-library/page.tsx:618`), identical inline labels | 22 to 24 | The class; one class for the club's two |
| 4 | The "?" (`HelpTooltip.tsx:58`, `help.module.css:132`); four callers | 16 to 20 | A 44px button with negative margins, the circle on an inner span |
| 5 | Help drawer: Close (`help.module.css:1671`), "Open the full guide" (`:1706`), and a topic link of 41px whose class was not found | 22 to 41 | Add to the block at `:2507`; measure again to name the topic link |
| 6 | Depth chart (`DepthChartBoard.module.css`): "Edit in Settings", "Prepare a game lineup"; on a tablet the name and star; in the phone sheet `.checkLabel`, `.rankSelect`, `.capNum` (40, read in the styles) | 20 to 40 | The existing 768 block. Rows are 52px, so nothing moves. Scope `.pname` to the table: the phone row uses the class on a span |
| 7 | Tryouts: `.nextBtn` (`TryoutFlowHeader.module.css:29`), `.addBtn` (`TryoutDayCard.module.css:122`) and its second copy (`TryoutRubricCard.module.css:231`) | 38 to 39 | 768 floor on all three |
| 8 | The month arrows, `.colPagerBtn` (`CM:15764`; Budget vs. Actual, Dues, the period grid) | 36 wide | ⚠ A note at `CM:15788` refuses the width because it pushes the range to its own line. Take the 16px from the range's own padding, and check 360. If it still wraps, stop and show the owner |
| 9 | Tablet only: a player's section buttons such as Upload (`.pageSectionAction`, `CM:5622`, every coach section head); Insights call-outs (`.insightsCo`, `CM:2171`); roster names (`.playerNameLink`, whose row-wide box stops at 640, `CM:4563`) | 24 to 40 | 768 floors. The name takes the `.rowTapLink` recipe from 641 to 768 only; do not compose it (`CM:3574` pads the last row at every width) |
| 10 | PDF settings, club and tournament (`admin/org/settings/pdf/page.tsx:304`): the colour box, its code, and the page's other fields | 36 to 42 | The pattern in `TeamDocumentsLookCard.module.css:156`. The global `.form-input` has no floor: raising it reaches the whole admin, so fix this page and say so |
| 11 | Rep teams stylesheet (`rep-teams.module.css`: `.input`, `.btnPrimary`, `.btnSecondary`, `.btnGhost`; six pages) | 24 to 40 | One 768 block. While there: the Save ✓ and Cancel ✕ icon buttons on Shared library have **no spoken name** (`:134`, `:135`, `:144`, `:315`, `:316`, `:479`, check `:475`); give each one |
| 12 | "Full history" (`RT/past/page.tsx:16`); "View by team" (`Members.module.css:21`, inside a closed fold); "Exit preview" (`PreviewExitPill.module.css:6`) | 16 to 38 | 768 floors |
| 13 | A schedule's "See why" on a tablet (`Schedules.module.css:599` sets `min-height: 0` and beats the floor at `:713`) | 20 | Limit `:599` to 769 and up |
| 14 | Scorekeeper's date and search (`scorekeeper.module.css:154`) | 44 to a finger | Stretch the input inside its label so the check sees it, and so a tap opens the date rather than only choosing the field |

### 2. Small fields

| Seen in the capture | Where |
|---|---|
| Skill session attempts | `DevelopmentSession.module.css:145`; `.attemptTap` (`:161`) must match |
| Category and item | `BudgetItemPicker.module.css:23` (coach and club) |
| Who it is paid to, how it is paid | `PayeeCombobox.module.css:11`; the stylesheet also dresses the payment-method, business and place pickers |
| The Share kit's own words, on a tablet | `ShareKitWindow.module.css:103`; then delete the 640 copy at `:138` |

| Found by reading the styles, in windows no capture opens | Where |
|---|---|
| Tryouts: walk-up and check-in, session, scorecard | `TryoutCheckIn.module.css:120`, `TryoutDayCard.module.css:143`, `TryoutRubricCard.module.css:53` and an inline 0.82rem at `TryoutRubricCard.tsx:514` |
| Coach Schedule import | `ScheduleImportSheet.module.css:38` |
| Every chat: search, the message box, a poll. A new room | `ChatPanel.module.css:181`, `:774`, `:1130`; `NewRoomDialog.module.css:71` |
| Delete request, on both billing pages | `Billing.module.css:200` |
| Teams bulk bar (a select) | `teams-admin.module.css:236` |
| Trophy import | `Trophies.module.css:52` (may lose to the club kit's own rule: measure first) |

Chat is shared with families: the same 16px is right for them, and One app is told in one line. Fan and family pages
(`discover`, `FamilyAnswers`, `FollowAccountNudge`, the house-league coach's fallback box) are **not** this project's:
write them down for One app, do not fix them.

### 3. Make it hold

1. Add a unit guard, `tests/unit/staff-phone-floor.test.ts`: no stylesheet rule for a typed field sets a size under 16px
   without `--field-min`, with a short list of named exceptions. Today only the rendered check looks, and it sees only the
   windows it opens.
2. Add the windows above to `scripts/layout-screens.mjs` where the fixture can open them (Tryouts' three, Schedule import,
   a chat room, the open "View by team" fold).
3. Re-run `.probe/one-app-eval/capture.mjs --floor` at 412 and 768 and `floor-ruled.mjs`: both counts reach 0 but for any
   control the owner kept. "See it by month" will still list: it is a link inside a sentence, which the rule leaves alone.
4. Take the entries that no longer apply out of `scripts/.layout-baseline.json`. ⚠ Never write a reason onto an entry to make
   it quiet (`COACH_TOUCH_TARGET_DEBT_PLAN.md`).

### 4. What is left of "Coaches portal tap targets" (only if question 4 is ruled yes)

The older coach sheets' foot buttons, all read from the styles, so measure each first. One rule covers most: at 768 and under,
`.modalFooter :is(button, a)`, `.lineupSheetFoot button` and `.tagDrawerDialogActions button` take the floor (extend `CM:15240`).
- Dues: the schedule editor's Cancel and Save (`dues/panel.tsx:5240`). The tag manager's confirm (`TagManagerList.tsx:462`).
- The staff sheet's foot: its floor stops at 640 (`CoachStaffPanel.module.css:321`); move it to 768.
- Practice groups' Done (`PracticeGroupsRoom.tsx:401`), the portal tour's Skip and Close (`CoachPortalTour.tsx:187`), call-ups on a tablet.

Then the board line `touch-targets` closes on the owner's word, with the floor's walk, and its plan moves to the archive.

### Done when
- Both counts are 0 at 412 and 768, with the exceptions named. Nothing wraps or scrolls sideways at 360.
- A computer is pixel-for-pixel the same on the screens touched (compare at 1280 before and after).
- `PHONE_STANDARD.md` PH6's "Held by" names the new guard. The endings under "What both sessions keep to" are done.

### Built (2026-12-30)

Parts 1 to 3 are built. **Part 4 was built 2026-12-31**, once question 4 was ruled; see below.

- **Found on the way and fixed with it:** the answer picker in a team list's window (12px, found by the new guard); the scorecard
  builder's other controls (the move arrows, the lock and share steppers, the category's note and delete); a schedule import's
  template links; tryouts' "Go to Set up"; the Close on a tournament's plan details.
- **Links inside a line of text stay small on purpose:** "See it by month", house league Teams' "Review on Registrations", and two in the
  help drawer.
- **The month arrows (row 8) fit at 360.** Their 16px came out of the range's own padding and the gaps; the range keeps its line.
- **The layout check's accepted list:** 224 entries for small targets and fields dropped, each on a screen measured again (the changed
  screens on dev, the rest on staging). What stays is mostly tick boxes inside a full-height row, and names whose whole row opens.
- **Not swept:** a chat room. Chat is paused in the product, so its pages send you elsewhere; `staff-phone-floor` holds its fields.
- **For One app, not fixed here:** typed fields under 16px on fan and family pages: the discover search, a family's answers, the
  follow-an-account nudge and the house-league coach's fallback box. They are the guard's named exceptions. Chat's three fields
  and the new room's are now 16px on a phone for families as well.
- **A computer:** 35 screens and five windows compared at 1280 before and after. What differs is data, badges still loading, and
  words other sessions changed; nothing of this session's.

**Part 4 (2026-12-31).** Four of these windows had never been opened by a check, so each was measured first.
- **One rule covers the feet:** at 768 and under, any button or link in an older sheet's foot, a lineup sheet's foot and the tag
  manager's ask is 44px tall. The staff sheet's own copy of the rule (640 only) is gone.
- **Found inside the same windows and fixed:** a staff member's Hidden / View / View + edit choices, their tick boxes (a 44px
  label round the small box) and the Role menu, which every coach form with that menu shares; the dues schedule's fields; the tag
  manager's rename box; the tour's Close, its "Open Roster" link, Skip and Next.
- **Practice groups' Done already measured 44** (the foot stretches it), so nothing was added for it.
- **The dues schedule's bar touched the Notes box on a phone.** It did before too; fixed.
- **Five new entries in the layout check,** and the call-up entry now waits for the list (it had been measuring the loading line).
- **On a computer the tour's title and Close sat under the top bar,** so Close could not be clicked. It was there before this part.
  Fixed 2026-12-31 on the owner's yes: from 901 up the tour starts just below the bar.

---

## Session F-B — "Best on a computer"

The four questions were ruled on 2026-12-31, all as recommended, and the text below is written to those answers.

**What a person sees.** A treasurer who opens the budget on a phone sees one quiet line, a small computer and "Best on a
computer", before the work starts. Everything still opens and works. A computer and a tablet never show it.

**The part.** One small shared component (`components/shared/BestOnAComputer.tsx`): lucide `Monitor` at 13px, hidden from
screen readers, then the words. `--type-support` (12px, the PH20 floor), `--text-secondary`, a 0.45rem gap, the mark on
the first line: the look of the accounting lock line (`Money.module.css:210`). Hidden above 640. Not a link, not a
button, nothing to dismiss, no plan or price words. It carries `data-best-on-a-computer` for the check.

**Where it sits.**
- A page that opens with a row holding only buttons at the right: the row's left end, centred on the buttons, no added height.
  If the words and the buttons do not fit at 360, the line takes its own row above. It never squeezes a button.
- Any other page: the first thing under the tabs, 0.75rem above the content.
- A full-screen window: the first thing in its body. It scrolls away with the form. It needs no new slot in `KitDialog`.
- Not in a header's title block: both page headers refuse a subtitle by ruling (`AdminPageHeader.tsx:14`, `CoachPageHeader.tsx`).
  The line is a neighbour of the header's buttons, not a caption to its title.
- Not on a loading, failed or "not yours" screen, so it mounts in the page, not in `AdminChrome`.

| # | Place | Where it mounts | Sits | Why it is true |
|---|---|---|---|---|
| 1 | Club Budget | `admin/accounting/budget/page.tsx:274`, before the figures | own row | the table runs off |
| 2 | Club Budget vs. Actual | `admin/accounting/budget-vs-actual/page.tsx:316` | own row | the table runs off |
| 3, 4 | Coach Budget; Budget vs. Actual (every view) | the Money page's own button row, by section (`accounting/page.tsx`, near `:614`): one mount for both | shares | the tables run off; D1 revisits it in S9 |
| 5 | House league: Teams & draft | `league/teams/TeamsScreen.tsx:321`, above the season line | own row | rating several at once is not offered (`RateWindow.tsx:105`) |
| 6 | House league: Generate games | `GenerateGamesWindow.tsx:497` | window | builds a schedule |
| 7 | Round-robin generator | `schedule/Generator.tsx:1401` | window | builds a schedule |
| 8 | Playoff generator | `schedule/PlayoffGenerator.tsx:897` | window | builds a schedule |
| 9 | Bracket editor | the Schedule's button row while the editor is open (`BracketEditor.tsx:466`, mounted at `schedule/page.tsx:1634`) | shares | no zoom, no joining lines (`BracketBuilder.module.css:365`, `:594`) |
| 10, 11 | Import games; Import teams | `ImportSheet.tsx:217`, one mount for both | window | starts from a spreadsheet file |

**If question 2 comes back "every job I named"**, add: club Ledger, Payees and the payee report; the coach's bank check;
Permits (list, one permit, adding, setup); Families' Duplicates and Split; both audit logs; both PDF settings; both sites'
Look. Put the Look's line inside its own section, never over the whole Public site page. The small question card about a
tournament's look carries none.

**Not in either list.** **New schedule** is absent on a phone by an earlier ruling (`CLUB_PERMITS_AND_SCHEDULER_PLAN.md` §5.9;
`admin/schedules/page.tsx:106`), so `admin-schedule-new` and `-new-opening` measure the Schedules list at phone width. Leave it.
The bank balance check and People's document rules were Session 0's own additions; both fit a phone.

**Hold it.** A rule in the layout check, `best-on-a-computer`: at 640 and under each place above shows exactly one line; above
640 none does; no other staff screen shows one. A unit test pins the words, the token size and the list of callers.

### Done when
- The 11 places show the line at 360 and 412, sharing the row where the table says so; none at 641 and up.
- `PHONE_STANDARD.md`: PH8 is built and names its check. If question 2 is ruled as recommended, "F1's three columns" carries the
  test ("cut off, left out, seen whole, or starts from a file") and the date. The plan's §5 sort keeps its columns.
- `memory/design_decisions.md` has the four rulings in words, not "as drawn".

### Built (2026-12-31)

The 11 places carry the line, from one part. A coach's or a tournament's page header draws it in its row of buttons when the page
asks (`bestOnAComputer`), so no header gained a slot for words under a title.

- **A coach who can only view money has no button row on a phone** (nothing to record, and Import is a computer's). The line keeps
  the row alone there. The brief had not covered this.
- **The coach's two tabs say when their table is up,** because the header sits above them: no line while a tab loads, when it
  failed.
- **No line where there is no table:** a team with no budget yet, or a club year with nothing in it, on Budget and on Budget vs. Actual.
  Nothing is cut off there, so the words would not be true.
- **Generate games:** no line while a step is still reading its time or its choices.
- **Two small buttons the floor had missed,** found while pressing through its walk: "Set dues for all players" and "Set dues schedule",
  on a team with no dues yet, were 31px tall. Now 44 on a phone and a tablet. No sweep entry has a team with no dues. The cause is
  wider: the coach portal's main button is 31px by itself and each screen raises it. Raising it once is a call in the walk.
- **`TournamentAdminUI.tsx`** passes the word through to the shared header; it draws nothing itself.

---

## What both sessions keep to

- **Read first:** `PHONE_STANDARD.md`, the plan's §2.4 and §2.5, `TABLE_AND_LIST_STANDARD.md` §3.1, §3.6 and §3.10.
- **A computer is unchanged.** These are rulings about a phone and a tablet.
- **PH20 on every screen touched:** read text under 12px rises to 12; labels over figures 11; badges and bar labels stay.
- **Do not redraw a desk job for a phone,** and do not fix a wide table here: those are later stages.
- **Other work is in the same files.** On 2026-12-30 Practice plans had `coaches.module.css` open and One app's fan pages were
  building. Read both board lines first; explicit paths only; stage, check the list and commit in one command, on `dev`.
- No schema, no plan gates, no prices.
- **Each ends with:** `/simplify` where it added a shared part, `/review`, `/docs` (F-B only; F-A changes no words),
  `npm run typecheck`, `npm run verify:changed`, `npm run check:layout -- --changed`, and the board line in the same commit.
- **One walk for the floor,** after the second session: 20 to 50 boxes, one action a step, exact logins, Copy summary, in a phone
  browser, on a 768-wide window, and in the Android app against staging. If the owner wants F-A live first, it gets its own.
  Next free § in the QA ledger.
- **Logins** (dev and staging; the password is in the walk rule): the rep club's owner, treasurer and head coach
  (`uat-rep-club`); the tournament organizer (`uat-plus-org`); `uat-plus-scorekeeper@uat-plus-org.local`.
