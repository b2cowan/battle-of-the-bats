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
order is the owner's as the project goes; the recommended order is by dependency.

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
