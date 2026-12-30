# PM Brief — One app: families, fans and staff, in the app stores

> Plan: [ONE_APP_PLAN.md](ONE_APP_PLAN.md) · Status: on the board (`one-app`) · Next for Android: [store-ready](ONE_APP_ANDROID_STORE_READY_BUILD_PROMPT.md) · Written 2026-12-11 · All twelve asks ruled on 2026-12-11 (plan §10): eleven as recommended, and the seller's name (Ask 9) as "start under the owner's own name".

**What it does.** One FieldLogicHQ app in the App Store and Google Play. A parent, a fan, a coach or a club volunteer
downloads it, signs in once, and sees what belongs to them: every child, every team, every club and every tournament.
It opens on Today, one screen that says what is next and what is waiting for them.

**Why it matters.** Families look for a team app in the store, and on an iPhone today's installed web app cannot buzz a
parent until they add it to the home screen by hand. The product is complete for coaches and club staff on a phone and
thin for families: the family area is built and switched off, families hear from us by email only, and chat is paused.
The incumbents are disliked for things we do not do: ads, fees charged to parents, several apps for one family, alerts
that fail, one contact per child.

**Who benefits.**
- **Fans and tournament families:** find an event, follow a team, get the alerts. No account to follow.
- **House league and rep families:** schedule, "is my child coming", alerts, the coach's announcements, what they owe
  and a way to pay, the season kept. Two households each have their own sign-in. Included wherever the club or coach
  already pays for the team (an ask); never a fee to the family.
- **Coaches:** the Coaches Portal they have, with alerts that arrive and one Today that also covers their own children.
- **Club owners, admins, registrars, treasurers:** the phone moments made excellent (approve a sign-up from the alert,
  close a field and tell everyone, see who has paid), with the desk work left on the desk and saying so.

**How it is built.** Today's product inside a native shell, one listing in each store. Every screen stays one screen in
one codebase; the shell adds what a browser cannot do. No rewrite and no second product.

**The order.**
- **Container:** decide and prepare (the store accounts have the longest lead time) → prove it on
  two real phones → make it store-ready → make store releases a routine step.
- **What is inside:** Game day (followers and staff, finished today) → My child's team (families switched on) →
  Messages → Money in the app → The club on a phone → Team life (duties, rides, photos, the season kept, the club's
  news and events) → what only an app can do (the lock-screen scoreboard, tournament weekends that fill themselves in).

**Expected impact.** A club can tell its board "our families get one free app with no ads". A parent with two children
in two clubs has one schedule and one inbox. A coach stops running a group chat beside the product. Tournament weekends
put the app on phones, and those families find their club in it later.

**Priority.** High for direction now, because it decides how the family work already under way is finished. The build
order is the owner's as the project goes; the recommended order is by dependency. **Set 2026-12-30, together with Staff on a
phone:** the fan pages come next, then scoring with no signal and the small phone tools, all before the Android launch. The
owner's store steps hold up only the launch, not the building. The full order is in the plan, §9.

**Trade-offs named.**
- A store app adds a second kind of release. The plan limits it to changes in the shell itself.
- Our own plans cannot be sold inside the app under the stores' rules; they stay on the web.
- Apple can refuse an app that is only a website in a wrapper. The plan tests this first, on a small scale, and has a
  fallback.
- The iPhone listing shows the owner's own name as the seller until the business is incorporated (ruled 2026-12-11).

**Success criteria.**
- Approved in both stores as one listing.
- An alert reaches a parent's iPhone and Android with no home-screen step, measured before families are promised it.
- A parent with two children in two clubs sees both on one Today, and can answer, pay and read announcements without
  email.
- No ad and no family fee anywhere in the app.
- Each release passes its own checkable walk.

**What the owner ruled.** Twelve asks on 2026-12-11 (the plan's §10), eleven as recommended: today's product in a store
wrapper, one app for everyone, followers and staff in the first store release, a public promise that families pay
nothing and see no ads, the family app on every plan a team already runs under, Messages as the third release, a moved
or cancelled game alerting every follower for free, Canadian stores only, our own plans bought on the web only, and no
text messages. On the seller's name he ruled the other way: Apple does not accept a registered business name, so the
app starts under his own name ("I am fine starting under my own name") and incorporation holds nothing up. A ruling is
not a go to build; no stage has started.

**The two-path evaluation (2026-12-19; Path 2 ruled the same day, nothing built).** The owner asked for the project to
be read as two paths, inside this project. Page: <https://claude.ai/artifact/Eq9vvEJtdwb8xJtzJgxZXX>; detail in the
plan's §9.

- **Path 1, into the stores.** Android is covered by the store-ready brief and the owner's steps page. Nine gaps were
  found, none large: Google's written application after the 14-day test; Release 1 on the live site before testers open
  the store build; a "you must update" switch; the icon in Android's adaptive form; a crash-report decision; the store
  release written up as a routine step; what to tell people who installed the web app from a browser; three new Google
  rules (one of them a question for the legal review: what contact details an individual seller must show); and two
  records on file that disagree with the product. The iPhone half is thin on paper and still waits, as ruled.
- **Path 2, feels like an app.** 440 screens were captured at phone size inside the app and measured. The coach portal's
  phone screens, the club's Accounting and Calendar, Families, the tournament Dashboard and game-day check-in already
  read as an app. What still reads as a web page is mostly **behaviour and frame, not layout**: no app page has a back
  control, the website footer shows on tournament and club pages, club pages have no bottom bar, a tapped tab
  sits still until the server answers, nothing refreshes on return, presses give no feedback, and portal fields are small
  enough for an iPhone to zoom. The pages a new fan meets first (Discover, Scores, Following, empty screens) were never
  reviewed on a phone. On the staff side the weakest phone jobs are house league sign-ups and schedule, the tournament
  bracket editor, coach Documents, and Help.
- **What was ruled.** A third track beside the container and the releases, **Track C: feels like an app**, in seven
  stages: one frame; behaves like an app; the app's own pages; fan pages; staff phone jobs (in pieces, house league
  first); the small things only an app can do; and scoring and the gate with no signal. **An eighth was added on 2026-12-22: one navigation for everyone**, a deep dive so that a fan, a family, a coach, an admin, a volunteer and a camp instructor all get around the app, and back to Today, the same way. A difference stays only if there is a stated reason for it. The first stage is drawn at true
  size. Bars are **not** merged: each workspace keeps its own, as the plan already says.
- **A quiet day on Today (ruled 2026-12-24, not built; the app's-own-pages stage).** Nobody sees an empty section. "Needs
  you" appears only when something does. A week with nothing on shows the next event and its date, and only when nothing
  is ahead at all does Today say "Nothing coming up". What a person follows moves up into the space.
- **Why it matters.** It is what a tester and an Apple reviewer judge the app on, and nearly all of it reaches phones
  through the live site with no store upload.
- **Success criteria.** Every screen in the app names where you are and offers a way back; no screen shows a website
  footer; every bar destination shows placeholders at once and is fresh on return; no field zooms an iPhone; the sweep
  checks each rule.
- **Build brief for the first two stages:** [ONE_APP_C1_C2_BUILD_PROMPT.md](ONE_APP_C1_C2_BUILD_PROMPT.md), six
  sessions, each started by the owner pasting its line. It lists the asks each session opens with.
- **What the owner ruled (2026-12-19).** 23 of the page's 28 questions, all as recommended but one:
  - Every screen in the app gets one top bar: the page name, a small line for where you are, a back arrow one level
    down. On the app's own home pages the logo mark sits at the left, before the name.
  - Tournament and club pages lose the website footer inside the app, and club pages get the app's bar for everyone.
  - The frame and the behaviour stages come **before the first public release**.
  - House league is the first staff phone job to be redrawn. **Since 2026-12-24 the staff side is its own project** (owner): staff phone jobs and one navigation for everyone are planned in [STAFF_ON_A_PHONE_PLAN.md](STAFF_ON_A_PHONE_PLAN.md). One app keeps the app itself: its own pages, the fan pages, scoring with no signal and the stores.
  - Desk jobs stay reachable on a phone, say "Best on a computer", and are not redrawn.
  - Form fields are 16px on a phone in every portal.
  - **Against the recommendation:** scoring and the gate keep working with no signal now, not later. It is the largest
    single piece and gets its own design session first, because two volunteers can score one game while both are
    offline.
- **The fan pages (ruled 2026-12-30, all 18 as recommended; four build sessions, brief
  [ONE_APP_C4_BUILD_PROMPT.md](ONE_APP_C4_BUILD_PROMPT.md)).** For a parent in the stands, on any phone, in the app or a
  browser. A game's page leads with when and where until there is a score, then with the score, and offers Add to calendar,
  Follow and Share in words. The schedule has one row of controls and opens on the game being played. The bracket is read one
  round at a time, each game saying who the winner plays next, with the whole bracket one tap away. A finished event shows how
  it was won. A club team's page starts with its next game. **Success:** the live or next game is on the first screen of the
  schedule, every bracket game can be reached from the rounds, and a computer looks the same as before.
- **Still the owner's.** The five store questions: Google's "Contains ads" answer, iPhone only or iPad too, when to open
  the Apple account, a "you must update" switch, and crash reports.

**The Android test (Stage A1, first half, 2026-12-11 and 12-12).** Both kinds of container ran on the owner's own
Android phone against staging. The Chrome-based one behaved like an installed app: alerts arrive and open the right game,
people stay signed in, the pay page returns inside the app, files download, and the product's own offline page shows.
The WebView one, the kind an iPhone must use, lost alerts, downloads, wallets, Back and the offline page, and opened the
marketing home with our prices until its start address was fixed. **The owner ruled one shell for both stores (12-12):**
the WebView kind, because the iPhone needs those fixes anyway and the same project then builds the Android app, so
there is one app to test and one set of behaviour. The Chrome-based result stays as the yardstick, and as an optional
early Android release if one is ever wanted. The test also found a defect that matters today, app or no app: staging never sends a
follower's score alert, because our hosting stops work begun after a reply, and production very likely does the same.
Details: the plan's §9, "A1 results, Android".
