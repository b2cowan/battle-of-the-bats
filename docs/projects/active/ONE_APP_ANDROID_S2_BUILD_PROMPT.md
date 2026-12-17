# One app — Android session 2: alerts reach the phone

**Paste into a fresh chat:** "Execute docs/projects/active/ONE_APP_ANDROID_S2_BUILD_PROMPT.md"

**The go:** the owner asked for this prompt on 2026-12-15 after session 1's walk passed (ledger §669, 41 of 41) and A1's
walk passed (§664, 50 of 50). **Pasting it is his go for this session only.** Session 3 (pay page, files, offline page),
the store-ready items, "close my account" Stages 4 to 7 and every release wait for their own prompts. Build nothing from
them here.

**Plan of record, read before anything else:** [ONE_APP_PLAN.md](ONE_APP_PLAN.md): §9 "A1 results, Android" (row C and the
product gaps 1, 6 and 9), §9 "Session 1 results" ("Still open" items 4 to 7), §10 (the rulings, binding), §8.3 (store
rules). Then `docs/agents/ops/ONE_APP_CONTAINER_RECIPE.md` (how to build, sign, install, probe; the alert notes near its
line 135), [HOSTING_DROPPED_SENDS_FIX_PLAN.md](HOSTING_DROPPED_SENDS_FIX_PLAN.md) (why a send must be awaited),
`docs/agents/legal/APP_STORE_DUTIES_STAGE_A0.md` ("What the product does today" and the recommendation on Firebase) and
[CLOSE_MY_ACCOUNT_PLAN.md](../archive/CLOSE_MY_ACCOUNT_PLAN.md) §9.3 (alert addresses at account close).

**What this session is.** Today the store app cannot receive an alert from the product. A1 proved the phone side with a
one-off message sent by hand from the owner's computer; the product itself has no way to store a phone's alert address or
send to it. Inside the app the follow-alerts switch is hidden and the notification settings say alerts are not supported,
because the WebView has no browser alerts. This session closes that gap end to end: **the app asks for permission in our
own words, the product stores that phone's address against the signed-in person, every alert the product already sends
(follower scores, staff notices, family alerts, "Test this device") also reaches the app, a tap opens the right screen,
and sign-out and account close remove the address.** It changes the shell (the app project), the web product and the
database, so it is a real release to a shared product.

The session **opens with a short product-manager summary before any work** (in your own words, after reading the plan and
the code), carrying the questions below.

## What every session here keeps to

- **The rulings are settled** (plan §10; the 2026-12-12 "Android first, in full" ruling; "plan as a fact, no link"
  2026-12-14): one shell for both stores, the WebView kind; nothing of ours is sold inside the app; Canadian stores only.
  A ruling the work makes impossible is an owner question: stop, say what you found, recommend. **Disagree out loud, and
  argue from what the phone and the code do**, not from this prompt. A helper's summary is a lead; open the lines.
- **The iPhone is not this session's.** Build the stored address with a platform column and the sender behind one
  function so Apple's route can be added later, but write nothing iPhone-specific, make no Apple account or file, and say
  in the hand-off what Android-only code was written.
- **Keys and signing files never enter any repo, a memory note or the conversation:** the alert service's account key,
  `google-services.json`, the signing keystore and its password. They live in `C:\flhq-keys`. ⚠ The 12-12 session printed
  the test keystore password into the chat through a shell trace. Never trace a command that touches a key; read it from
  its file into an environment variable, never echoed. The sending key reaches the product as a **server environment
  value the owner sets** (locally in the untracked env file; on staging and production in the host's settings, which is
  an owner step, never yours): the session writes the code and says exactly which value is needed, never the value.
- **No row that holds a person's information is read from the production database** (owner ruling 2026-11-18): counts
  and schema only. Prove delivery on dev and staging with the fixture accounts.
- **The product's rules for alerts stand, unchanged:** families are told only for real changes ("Families are told only
  for real changes", commit `9e5ecf0b4`); an alert never carries a sales pitch; **nothing that names a child leaves the
  signed-in product** (a family alert that names a child needs its own ruling, `BUSINESS_DECISIONS.md` about `:4544`; do
  not change what any alert says). This session changes **where** an alert can go, not **what** it says or **who** gets it.
- **Plans stay out of the app.** Follow is free everywhere; score alerts follow the plan that carries them today. Any lock
  line or "not available" line the new screens show inside the app reads as the A2 rule: "Not included in your current
  plan", with no plan name to buy, no price, no link. Read `lib/store-app-words.ts` and use its words; new words go in
  that file, not in a screen.
- **Every send is awaited.** Our hosting drops work started after the reply (the dropped-sends plan; a guard test fails a
  new one). The new sender is awaited like the web one and time-boxed.
- **Look things up. Do not build from memory.** Capacitor, Firebase and Android change often. Read the current official
  pages (list at the end), record the versions, and say when a page contradicts this prompt.
- **Test against staging, which the app now loads** (`https://dev.fieldlogichq.ca/?source=app`; verify in the shell's
  config), so a web change must be on staging before the phone sees it. The owner pushes; asking him is part of the
  session. Never a local production build. Use `npm run dev` only for the web product's own checks.
- One shared working copy; stage explicit paths; **ask the owner before any commit or push**; no commit footer naming an
  assistant. Another session may switch branches: re-check you are on `dev`.
- **Outside services:** the owner creates his own accounts. Do not put his name, email or the business's details into any
  request you make.

## What people see and do differently

- **A follower, in the store app:** the first time they turn alerts on, they see one of our own screens that says what
  the alerts are and that they can stop them any time, then Android's own permission box. Choosing "Not now" leaves
  everything else working and the switch off, with one line saying how to turn alerts on later. Once on, a followed
  team's score alert reaches the phone with the app closed and a tap opens that game inside the app.
- **Coaches, admins, scorekeepers and officials:** the notices they get today (a bell and a web alert) also arrive on the
  phone, grouped under a heading they can switch off in Android's settings.
- **The owner, in Account, Notifications:** the Push column and "Test this device" work in the app and list the phone.
- **Signing out** removes that phone's alert address first, so the next person on the phone gets nothing meant for the
  last. **Closing an account** removes every address, web and phone.
- **A browser or the installed web app:** nothing visible changes.

## Bring to the owner first (in the product-manager summary)

Ask each as one question with a recommendation. Do not build past them on a guess.

1. **Alert groups on the phone (Android "channels").** Android lets a person switch each kind off separately. Recommended:
   two: **Scores** (followed teams) and **Your team and club** (staff notices and, later, family alerts). A third for
   messages waits until chat returns. Words come from `/marketing`.
2. **Phones that also have the web app installed from the browser.** Today that copy takes every alert and the store app
   gets none (A1 found this). The product cannot tell from inside the app whether the same phone has a web copy. Options:
   (a) one plain line on the app's alert screen and in Help ("If you also installed FieldLogicHQ from your browser, turn
   its alerts off to avoid doubles"); (b) also, when a person turns alerts on in the app, offer to remove their other
   web alert addresses (a list of their devices with a Remove each). Recommended: **(a) now, (b) only the list the
   account's notifications page already has**, no new automatic removal.
3. **Where the permission screen first appears.** Recommended: only when a person taps to turn alerts on (the follow
   star's switch or Account, Notifications), never at launch, with a one-time gentle nudge after their first follow. A
   screen at first launch costs permission and trust before the app has shown any value.
4. **The Firebase project for the store build.** The test app uses the owner's test project. The store build needs the
   real project and its sending key set on staging, then production. Both are his steps (create, accept the terms, turn
   data sharing off, set the host values). This session builds against the test project and writes the exact checklist.
   Confirm he has done or will do them before the closed test.
5. **Who is the app for, on an alert's tap when signed out.** A tap while signed out opens the sign-in page and then the
   game. Recommended: yes, the same as a web alert does today. Say if the code does otherwise.

## The work

### Part 0: read, verify, set up
Read the plan sections and files above. `git fetch`; confirm ahead and behind on `dev`; check the board line
`dropped-sends`: its fix is on staging (walked 2026-12-14, closed-phone alert **not** yet tested) and **ships to
production with the next promote**, so say plainly that production alerts do not work until then. Confirm the Pixel 9 is
reachable (`adb devices`), the tools and keys are where the recipe says, and which version of the test app is installed.
**Verify the facts below before relying on them.**

### Part 1: the database (migration first)
A new table for native alert addresses, **one row per phone per person**. Recommended columns: id; user id (same reference
and delete rule as the web push table); platform (text, 'android' for now); the Firebase registration token (unique);
the Firebase installation id; a device label; the app's version; created, last used. Row security as the web table has;
nothing readable by another account. Rules of the repo: the **migration, the data dictionary, `npm run refresh:snapshots`
and `npm run check:dictionary` in the same unit of work**; apply to dev and verify through the live schema; **production
waits for the owner's release step, never applied by you**. `tests/unit/account-alert-addresses.test.ts` already fails
the build on an alert-shaped column not named in the account-close list: add the new table to
`ACCOUNT_ALERT_ADDRESS_TABLES` (`lib/account-close-plan.ts` about `:433`) and to `lib/account-alert-addresses.ts`, **in the
same change**, together with Firebase's installation delete (below).

### Part 2: the product sends to the phone
- **One sender**, beside `lib/web-push.ts`: sends through Firebase Cloud Messaging's current server interface (read the
  current page; the old "legacy" send is retired), signs in with the service account the owner provides as an environment
  value, and sends the **same payload shape the web path uses**: title, body and a relative `link`, as `data.link` plus the
  title and body, high priority, the channel from question 1. Time-box it like the web one (5 s). Treat the "token no
  longer valid" answers as a signal to delete that row, as the web path deletes on 410 and 404.
- **Call it from every place that sends a web alert today:** staff notices (`lib/notify.ts` about `:302-350`), follower
  score alerts (`lib/fan-notify.ts` about `:176-190`), family alerts, and "Test this device" (`app/api/notifications/push/test`
  and `PushDeviceTester`). Merge the person's web rows and native rows into one send list. **A person with both is sent
  both; do not try to guess they are the same phone** (question 2). Awaited, never after the reply.
- **Not configured is a state, not an error**: with no key the native send returns `not_configured`, like the web path.
- **A probe that proves it:** send to the Pixel 9 from staging with the app closed, the same way A1 proved it by hand.

### Part 3: the app registers, and asks first (shell and web product)
- **The phone's side (shell):** the app already carries Firebase messaging and the push-notifications plugin (versions in
  the recipe). Add what is missing and **only that**: the runtime permission request for Android 13 and later
  (`POST_NOTIFICATIONS`; the shell's own manifest declares none today), the alert channels, showing an alert while the app is
  open (the config already allows badge, sound and alert), handling a **tap** (the shell's `openFromIntent` opens a
  relative `link` on our own address only; keep that rule and prove cold start, warm start and a tap while another
  screen is open), and the **token refresh** event (Firebase can change the token: the page must be told and must send
  the new one).
- **The page's side (web product, only inside the app):** use the marker helpers (`isAppShell()`, `useInStoreApp()`);
  **the bridge is reachable on a remote page** (A1 proved it) **but a payment page must not get it** (session 1's open
  item 7: keep the shell's bridge off the pay pages; if that is not yet done, do it here for the new calls at least, and
  say so). New small module beside `lib/push-client.ts`: `isNativePushAvailable()`, the permission check, `register()`
  (ask, get the token and installation id, send them to the server once per launch and on refresh, signed in only) and
  `unregister()`. **`isPushSupported()` stays what it is for browsers.**
- **Make every web surface that reads "not supported" or hides itself ask the new answer too:**
  `components/public/FollowAlertsToggle.tsx` (hides at `:164`), `components/notifications/useOrgPreferences.ts` (`pushSupported`)
  with `PreferenceGroups.tsx` and `PreferencesTable.tsx` (the Push column and its "n/a"), `EnablePushBanner.tsx`,
  `AlertsNudge.tsx`, `PushDeviceTester.tsx`. Census them yourself from the source; do not trust this list to be whole.
- **The permission screen is ours** (the A2 "alert-permission screen"): what the alerts are, that they are optional, that
  they can be stopped from Account or the phone's settings, one button to continue and one for "Not now". If a person has
  said no to Android's box twice, Android will not ask again: the screen must then say so and offer the phone's settings,
  not loop. Words: `/marketing` (list below). Look: `/design`, drawn from the shipped sheet/window components, true phone
  size.
- **Routes (web product):** register and remove a phone's address (auth required; the person's own row only; the same
  hardening as `app/api/notifications/push/*`: read one of them first and match it). An address registered by one person
  and then by another on the same phone **moves** to the second person at sign-in (the token is unique), never stays on
  both.

### Part 4: sign-out and closing an account
- **Sign-out:** `signOut()` in `lib/auth.ts` (about `:102-121`) already removes the web address first, time-boxed to 3 s.
  Do the same for the native one, and have the shell **delete the Firebase token** so the phone stops being addressable;
  prove the next person on the phone receives nothing meant for the last.
- **Close my account (§9.3):** add the table and Firebase's **installation delete** (the Installations service's server
  delete, with the owner's service account) to the removal that already runs, plus the 180-day clearing Firebase applies
  for itself (say so in the hand-off, `/legal` needs it for the privacy wording). The close-account tests must keep
  passing and gain a case for the new table.

### Part 5: one more look at the web product
Run the dropped-sends guard, the account-alert-addresses test and the app-store plans guard. The build check on plan names
does not read the wording files under `lib/` (open item from A2); if you add words there, read them yourself for any plan
name, price or link. **A new send path that is not awaited fails the guard: do not allowlist it.**

### Part 6: build, install, and run the checks
Build the app per the recipe, install it over the test app, and on the Pixel 9 record **pass, fail or not run with what
you saw**, in the shape of plan §9's tables:

- **Permission:** first ask from our screen; allow; deny once; deny twice and the "turn on in settings" line; allow later
  from the phone's settings and the page notices.
- **Delivery, app closed:** a followed team's score alert (score a game from the computer as `uat-owner@uat-test-org.local`
  while the phone is **locked and the app force-stopped**: this is the closed-phone lock-screen alert never yet tested);
  a staff notice for the rep coach; "Test this device".
- **Tap:** cold start, warm start, another screen open, signed out. Lands on the right game or sign-in then the game.
- **Groups:** each channel shows under its own name in Android's settings and switching one off silences only it.
- **Sign-out and a second person:** the first person's alerts stop arriving; the second's start; the first's row is gone.
- **Both rows:** a person with a web address and a native one gets both alerts once each.
- **Account close:** on a throwaway account, closing it leaves no row in either table (counts on dev).
- **Regression:** Chrome and the installed web app on the phone still subscribe, receive and unsubscribe; a desktop
  browser's notification settings are unchanged.
- **Not this session's:** the pay page, downloads and the offline page (mark "session 3"), the overnight sign-in result
  (the owner reports it separately).

### Part 7: findings
Write the results and what is still open into plan §9 (a new "Session 2 results" block, replacing session 1's "Still open"
item 4), and fix the recipe where it was wrong (including how a token reaches the server now). Name anything the iPhone
will need that this session could only do on Android, and what the owner must set on staging and production.

## Words for /marketing (settle in one pass, a helper, before the walk)

The alert-permission screen (headline, one sentence on what the alerts are, the two buttons, the "turned off on this
phone" line, the "turn it on in settings" line); the two channel names and their one-line descriptions; the line for
people who also installed the web app (question 2); the switch's states inside the app; the "Test this device" results
as they read inside the app. All obey the voice rules and the plan-out rule above; none names a plan, price or link.

## Facts read on 2026-12-15 (open each before relying on it)

Opened by the author: `lib/account-alert-addresses.ts:6-7` and `lib/account-close-plan.ts:433-435` (both say session 2
adds the native addresses and Firebase's installation delete here); `lib/push-client.ts:21` (`isPushSupported()` needs a
service worker, `PushManager` and `Notification`, so it is false in the WebView); the shell's `MainActivity.java:127-130`
(it only **logs** the token; nothing sends it anywhere) and `:134` (`openFromIntent` opens a relative `link` on our own
address, once, only from a fresh launch or a new intent); the shell's config loads `https://dev.fieldlogichq.ca/?source=app`;
`APP_STORE_DUTIES_STAGE_A0.md`: Firebase Cloud Messaging is **a new supplier** (a Data Terms line, a dated subprocessor row,
a new privacy version that corrects "encrypted so only your device can read it" for native alerts and states the 180-day
clearing, Firebase's terms accepted and dated in the console).

Found by a helper, not yet opened: `lib/web-push.ts` (`sendWebPush` about `:76`, payload `:53`, timeout `:66`);
`lib/fan-notify.ts` `sendToTargets` (about `:176`; merges account rows with legacy anonymous rows); the web table
`push_subscriptions` (migration 101); `components/notifications/PushDeviceTester.tsx` and `app/api/notifications/push/test/route.ts`;
`public/sw.js` `push` and `notificationclick` (`:305-380`, the payload and tap rules to mirror); the shell's
`send-test-alert.mjs` (how A1 sent by hand, with no channel, so alerts landed in Android's catch-all group); the shell's
plugin versions in `package.json`. The legal drafts for the privacy version and the Data Terms line exist but are **not
published**: `docs/agents/legal/drafts/PRIVACY_POLICY_STORE_APP.md`, `DATA_TERMS_STORE_APP.md`,
`STORE_FORMS_ANSWER_SHEET.md`.

## Closing the session

1. `npm run verify:changed`; the unit tests for every file touched (the four listed in Part 5 and the close-account
   tests); `npm run typecheck` (shared modules and the database layer are touched); `npm run check:layout -- --changed` for
   the screens touched; `/legal` before hand-off (the product now collects a device identifier and sends alert text through
   Google: apply what it finds or record it as an owner question, **publishing the privacy version and Data Terms line is
   the owner's step**); `/accounting` is not needed (nothing changes what is charged); offer `/simplify` (a second
   sender beside the first invites duplication), then `/review`, then `/docs` (the notifications help article inside the
   app; the plan-out rule applies to its words). One dev-server restart at hand-off (new files and a new table).
2. Hand the owner a **checkable walk he runs on the Pixel 9** (and, for the install-conflict row, a phone that has the web
   app installed): 20 to 50 boxes, one action per step, exact logins (rep coach, club admin, the owner's own staging
   account, `uat-owner@uat-test-org.local` scoring from the computer; the standard fixture password), a Copy-summary
   button. Run it through `/design`, **open it for him**, and in the same reply list the **first five entries under
   "Queue"** in `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` as cleanup candidates. Say which items you proved yourself and
   which only he can.
3. Ask before committing. One commit per repository: the web product's (migration, dictionary and snapshots, sender,
   routes, the web surfaces, tests, the plan's results block, the board line `one-app` edited by hand, **replacing** its old
   text) and the app's own repository. Stage explicit paths; after each commit `git show --stat HEAD`.
4. **Say plainly what must happen before an alert reaches a real phone from production:** the dropped-sends release
   promoted; the migration applied to production; the sending key set on production; the privacy version, Data Terms line
   and subprocessor row published; the Firebase terms accepted and dated in the console; the store build on the real
   Firebase project. Each is an owner or release step; none is yours.
5. Say what the app still cannot do (the pay page, downloads, the offline page, the store build's test-only items), and
   write session 3's prompt only when the owner asks.

## Where to read first (official pages; check each is current)

- Firebase Cloud Messaging: sending to Android with the current server interface and a service account; registration
  token lifecycle and refresh; channels and the default channel setting; Firebase Installations (deleting an
  installation); data handling (the 180-day clearing).
- Android developers: the notification runtime permission (Android 13+) and what happens after two refusals;
  notification channels; opening a screen from a tapped notification.
- Capacitor: the push-notifications plugin for Android (permissions, channels, listeners, `registrationError`);
  the bridge on a remote address.
- The product's own `AGENTS.md` (Next.js 16 differences) and `node_modules/next/dist/docs/` before editing a route.
