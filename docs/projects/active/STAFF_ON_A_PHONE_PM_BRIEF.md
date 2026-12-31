# Staff on a phone — PM brief

**Plan:** [STAFF_ON_A_PHONE_PLAN.md](STAFF_ON_A_PHONE_PLAN.md) · **Status:** on the board.

## What it is

A stage-by-stage review of every screen that people who work in the product use on a phone: coaches, club staff,
tournament staff, game-day volunteers and camp instructors. Each stage walks its screens at phone size, draws what
should change, and the owner rules it before anything is built. Along the way, every pattern the owner wants the same
everywhere is written into one phone standard that every later design review reads first.

## Why it matters

- Staff do their work standing up: at the field, in the car park, at the gate. A screen that only fits a phone is not
  the same as one made for it.
- The product has five workspaces that grew at different times. A coach who also helps run the club should not have to
  learn where things are twice.
- Rules about phones were scattered across four documents. A rule nobody reads is a rule that gets broken. One short
  page fixes that.

## What changes for people

- **Getting around is the same everywhere.** The same top bar, the same bottom bar style, the same sheet, the same way
  back to Today, whether you are a treasurer, an assistant coach, a scorekeeper or a camp instructor.
- **Jobs done on a phone are drawn for a phone:** approving a sign-up, closing a field and telling everyone, looking up
  a family, seeing who has paid.
- **Jobs that belong at a desk say so.** Building a budget or generating a schedule stays reachable on a phone and
  carries one quiet line, "Best on a computer".
- **Nothing is too small to tap or read.** Tap targets, typing fields and the smallest words follow one written floor.

## Who sees a difference

Every staff seat: club owner and admin, treasurer, registrar, league admin, head of rep teams, head of a level, fields
and permits, website and announcements, member manager, tournament organizers and staff, head and assistant coaches,
free coaches, scorekeepers, gate volunteers, camp instructors. Families and fans are covered by the One app project.

## Where it stands (24 December 2026)

Session 0 is done: all 353 staff screens were captured on a phone and measured against the 19 December evaluation,
each was sorted into phone job, fine on a phone or desk job, the phone standard was written with twenty rules already
ruled or proposed, and the first stage (getting around) is drawn. The owner answered all ten questions the same day,
as recommended, and asked for the first stage's build brief. Its first session (the camp instructor, and one Account
sheet) was built the same day; whether it has been walked is on the board.

Since 19 December, typing fields under 16px fell from 133 screens to 13, and the scorekeeper, the gate and the Help
centres took on the shared frame. What has not moved is what was ruled for staff and not yet built: wide money tables,
long tab rows, the house-league toolbar, and "Best on a computer".

## Stage 1 in five build sessions

Each is started by the owner, one at a time ([the build brief](STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md)).

1. **The camp instructor, and one Account sheet.** The instructor gets a bottom bar (My sessions, Account). The
   scorekeeper, the gate and the instructor share one Account sheet: who you are, Today, Send feedback, Sign out. All
   three show the arrow back to Today when you came from Today.
2. **A tablet at the field.** On a tablet, or a phone on its side, the three tools wear the phone's bars and sheet,
   as every other workspace does. A computer gets one way back to Today.
3. **The coach pages with no top bar.** Notifications, Plan & billing, Join a club and the free coach's Notifications
   get the same top bar as every other coach screen. (Built 30 Dec.)
4. **The More sheets.** The free coach's You takes the common order; "What's new" fits on one line; Account opened
   from the club's sheet carries the way back; a seat with fewer than three tiles shows none.
5. **One build of the top bar.** The bar is drawn by one part in every workspace, so the next change to it is made once.
   Two small things are seen: a free coach's "?" is in the bar on every page, and the club's and the tournament's back arrow
   sits where the coach portal's does. (Built 30 Dec.)

## How it fits with One app

One app keeps the app itself: Today, the Inbox and alerts, the fan pages, scoring with no signal, the stores and the
iPhone half. This project has every screen inside a workspace and the three staff tools. Where they meet, the order is
ruled (owner, 24 December 2026):

- **Camps do not open on production** until session 1 is built and walked. The camps release checklist checks it.
- **One app's Inbox rows come before session 3,** because both change the coach's Notifications page.
- **One app designs scoring with no signal starting from this stage's rulings;** the volunteers' own screens here
  follow that design.
- **Session 5 comes before One app's iPhone half,** so the iPhone's spacing is fitted to one bar.
- **This project's last stage compares the app's own pages with the workspaces,** so fans, families and staff get
  around the same way.
- Club seats decides what each person's More sheet lists; this project decides how the sheet looks and behaves.

## Priority

The first stage, getting around, comes first because every later drawing sits inside it, and because camps must not
open on production while a camp instructor has no bar and no way back to Today. The order after that is ruled: the
floor (sizes and "Best on a computer"), house league, the volunteers' own screens (moved up 2026-12-30, to be built with
One app's scoring with no signal), coaches, then families and people, the club's day, club money, rep teams for the club,
tournament staff, Help, and a close-out.

**The floor comes in two sessions.** The first makes the last small buttons and typing boxes finger-sized, on a phone and a
tablet, with no change on a computer. The second adds one quiet line, "Best on a computer", to the 11
places where a phone cuts the table off, leaves part of the job out, builds a schedule or bracket, or starts from a spreadsheet.
Everything there still opens and works. A tablet and a computer never show it. Both are built (2026-12-31); one walk covers them.

## Success looks like

- Every staff screen has a verdict, and every phone job has been drawn, ruled and built.
- The nightly layout check holds every rule that can be measured, on every staff seat.
- A design or flow review of anything a phone shows starts from the phone standard, and a later stage never has to
  re-ask something already ruled.
- A person who holds two seats moves between them without relearning the frame.
