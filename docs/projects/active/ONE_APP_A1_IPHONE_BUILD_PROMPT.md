# One app — build prompt, Stage A1 (second half): prove the wrapper on an iPhone

**Write: 2026-12-12, after the Android half.**

**Paste into a fresh chat:** "Execute docs/projects/active/ONE_APP_A1_IPHONE_BUILD_PROMPT.md"

**The go:** the Android half was tested on 2026-12-11 and 12-12 (results: [ONE_APP_PLAN.md](ONE_APP_PLAN.md) §9, "A1
results, Android"); check the board line for whether the owner's phone walk and the emailed-link checks (which wait on
the staging push) have since run. **Pasting this prompt is the owner's go for the iPhone half only.** The store-ready stage (A2), the release
train (A3) and every release wait for their own prompts. Build nothing from them here. Nothing in this stage is
published, sold or released, and nothing is submitted to App Review.

**Plan of record, read before anything else:** [ONE_APP_PLAN.md](ONE_APP_PLAN.md): **§10 (the rulings, binding)**, §8
(how it ships, the Apple risk, the store rules, what the owner sets up), **§9 "A1 results, Android"**, §13 (risks).
Then [ONE_APP_A1_ANDROID_BUILD_PROMPT.md](ONE_APP_A1_ANDROID_BUILD_PROMPT.md) (this prompt keeps its rules and test
list shape) and `docs/agents/ops/ONE_APP_CONTAINER_RECIPE.md` (the Android recipe; this stage adds an iPhone section to
it). Also [PUSH_DELIVERY_TEST_PLAN.md](PUSH_DELIVERY_TEST_PLAN.md) and
[INSTALLED_APP_PRIVATE_COPIES_PLAN.md](../archive/INSTALLED_APP_PRIVATE_COPIES_PLAN.md).

## What the Android half settled (cited, not restated)

The findings are in plan §9 "A1 results, Android"; read them, do not re-run them. In one line each: the Chrome-based
container worked best on Android alone, but **the owner ruled one shell for both stores (2026-12-12): the WebView kind
(Capacitor)**; the WebView wrapper failed on the product reading the app, Back, native alerts, downloads, the offline page
and the pay page; the bridge works on a remote page there; and nine product gaps were found, none built. **An iPhone has
no Chrome-based container**, so the iPhone's container is the WebView kind, and the Android WebView column is this
stage's rehearsal result, not its answer. **Everything this half proves or fixes in the shared shell becomes the Android
app too:** keep the Capacitor project building both platforms, note any choice that would differ on Android (Google Pay
in the WebView, a download handler, alert channels, the Back button), and keep the Chrome-based Android result as the
yardstick for "working".

**What the iPhone half must cover** (plan §9, "What the iPhone half must cover, from Candidate 2's failures"), turned
into test items. Each needs a result or a "not answered on iPhone, and why":

1. **Entry address.** Enter through the product's app router (`/?source=pwa`; `?source=app` opened the marketing home with
   plans and prices). No plans, prices or "Get started" reachable. (Test A, L.)
2. **The product reads the app's marker.** Capacitor's `appendUserAgent` (it has an `ios` override) adds
   `FieldLogicHQApp/…`. Record what the product shows with no product change; the reading is store-ready. (Test A.)
3. **Native alerts:** a delivery path for the phone's token, a permission screen, arrival with the app closed, a tap to the
   right screen. (Test C.)
4. **Back:** the swipe, and that nothing drops the person out. (Test A.)
5. **The bridge on a remote `server.url`** (Capacitor: "not intended for use in production") and guideline 4.2. (Test A.)
6. **The session written down after sign-in** (Android lost one on a force-stop 15 s after sign-in). (Test B.)
7. **A branded offline page.** (Test G.)  8. **Downloads through the share sheet.** (Test F.)
9. **The pay page in the system's in-app browser, returning by a verified link.** (Test E.)
10. **Calendar subscribe, photo pickers and the camera.** (Test F.)

## What every session here keeps to

The same rules as the Android prompt, restated where they bite:

- **The rulings are settled** (plan §10): one codebase, one app and listing for everyone, nothing of ours sold inside the
  app, Canadian store only, no text messages, the app starts under the owner's own name (Ask 9, B). A ruling the test makes
  impossible is an owner question: stop, say what you found, recommend. **Disagree out loud, argue from what the phone and
  the code do.** A helper's summary is a lead; open the lines.
- **The container's code lives outside this working copy**, with its own git history (the Android half's `C:\flhq-app`;
  the iPhone project beside it). Add nothing to the root `package.json` or lockfile. Where it lives for good is a closing
  recommendation (Android's: a separate private repository).
- **Keys and signing files never enter this repo, a memory note or the conversation:** the Apple certificate and profiles,
  the Apple alert key, any service-account file. Say where each is kept, by name. Never print a password or run a script that
  echoes one (the Android half's `bash -x` incident is in the recipe).
- **Staging only** (`dev.fieldlogichq.ca`, the shared dev database); never production, never the local dev server (the
  service worker registers only in a production build). Name the exact fixture logins used: club admin
  `uat-club-owner@uat-rep-club.local`; rep coach `uat-club-coach-15aaa@uat-rep-club.local` (UAT Rep Club's team, not the
  `uat-test-org` copy); a no-role follower on a Tournament Plus event; the owner's plus-address person for any emailed link
  (fixture `.local` addresses get no mail).
- **One change to the web product is allowed, only if the iPhone build needs it:** serving
  `/.well-known/apple-app-site-association` **the same way `assetlinks.json` is served** (a file under `public/`, JSON, no
  session, no redirect; check what the club-address router does with the path). No database change, no change to how alerts
  are sent, no product reading of the app marker. Anything else is a **finding**, written down and not built.
- **Publishing it to staging is a push to `dev`: ask first.** The Android half's push is still blocked (`dev` 43 ahead and 12
  behind `origin/dev` on 2026-12-12); **both link files go in one push once `dev` is reconciled.** Re-check at the start.
  **Respect a release freeze if one is on** (owner 2026-12-09).
- **Look things up; do not build from memory.** Cite each official page with the date read, record versions, say when a page
  contradicts this prompt, and write "to be confirmed" rather than guess.
- One shared working copy; stage explicit paths; **ask before any commit or push**; no commit footer naming an assistant.
  The owner creates his own accounts; put none of his details into any request you make.

## Bring to the owner first (in the product-manager summary)

The session **opens with a short summary in plain language before any work.** Ask each as one question with a
recommendation. Do not build past them on a guess. Several have a long lead time, so the owner can start them now.

1. **An Apple Developer account in his own name** (Ask 9, ruled B). Nothing iPhone-side can be installed or tested without
   it. Apple's current page (read 2026-12-12, developer.apple.com/programs/enroll/ and /programs/): **US$99 per membership
   year**, "prices may vary by region and are listed in local currency during the enrollment process." An individual needs an
   Apple Account with two-factor sign-in turned on, to be of legal age, and the **legal name** entered exactly (an alias or
   company name "will cause a delay"); Apple verifies name, email, phone and address, and does not accept a P.O. box.
   **Lead time: Apple's pages state none, so to be confirmed**; the 30-day D-U-N-S wait in plan §8.4 applies to company
   accounts, not to this. Say again that the seller line on the listing will read his legal name (he has asked before that
   it not be published; Ask 9 was ruled with that known). Recommended: enrol now, before anything else.
2. **A Mac, or a cloud build service.** Windows cannot build an iPhone app. Capacitor 9 needs **Xcode 27.0 or later**
   (capacitorjs.com/docs/getting-started/environment-setup, read 2026-12-12), and Xcode 27 needs **macOS Tahoe 26.6 or
   later** (developer.apple.com/xcode/system-requirements/, same date). Apple requires uploads to be built with Xcode 26 or
   later (developer.apple.com/news/upcoming-requirements/, read 2026-12-12), so a newer Xcode is fine. The options, in
   general: (a) a Mac he borrows or buys, simplest and best for a first build and for debugging; (b) a rented cloud Mac by
   the hour or day; (c) Apple's own Xcode Cloud, 25 compute hours a month included with membership, paid tiers from
   US$49.99 a month (developer.apple.com/xcode-cloud/, read 2026-12-12; whether the first setup needs a Mac is **to be
   confirmed**); (d) a Capacitor build service that signs and uploads from Windows (vendor pages name Capawesome Cloud and
   Capgo Build; they are vendor claims and their prices were not checked; Ionic's Appflow is being retired). **Recommended:
   a borrowed or rented Mac for this test**, because a test needs the debugger and the device log; a build service is a
   question for the store-ready stage.
3. **The phone and how to install.** Which iPhone and iOS version (Capacitor 9 supports iOS 16 and later,
   capacitorjs.com/docs/ios, read 2026-12-12; an older phone proves less about today's parents). Install by cable from the
   Mac, or through **TestFlight**: up to 100 internal testers who are members of his team, up to 10,000 external testers once
   the first build passes App Review (developer.apple.com/testflight/, read 2026-12-12; build expiry and whether internal
   builds are reviewed: **to be confirmed**). Recommended: cable first, TestFlight once for the install-over test.
4. **The app ID (bundle ID).** Permanent once a store has seen it. Recommended, matching the Android test: **a throwaway**
   (for example `com.fieldlogichq.app.ioscaptest`, shown as "FLHQ Dev"), keeping `com.fieldlogichq.app` clean for the store.
   Link files and the alert setup then name the test ID now and the real one later.
5. **The Apple push key.** Alerts on an iPhone go through Apple's push service. He creates a push key in his own Apple
   Developer account and keeps the file outside the repo (`C:\flhq-keys` by name, never printed, also in his password
   manager). Apple's page (developer.apple.com/documentation/usernotifications/establishing-a-token-based-connection-to-apns)
   could not be read by the tool on 2026-12-12, so these are **to be confirmed** there: where the key is made, that the
   file downloads only once, that the key ID and Team ID are the non-secret parts, and whether one key serves test and live
   and every app of the team. Decide: send straight to Apple, or through the Firebase test project (`flhq-app-test`, which
   would need his key uploaded). Recommended: straight to Apple for the one-off script; the other is a store-ready choice.
6. **The staging push.** Apple's link file needs the same push to `dev` that `assetlinks.json` is waiting for. Is `dev`
   reconciled yet? If not, every emailed-link check (test D) is recorded "not run, waiting on staging", as on Android.

## The work

### Part 0 — read, verify, set up

Open every fact in "Facts to open" below. Read how the product does these today (manifest, service worker, session cookie,
alert subscribe, send and tap paths, how a pay page opens and where the payer returns), the Android recipe and its "Snags
already solved", then the current Capacitor iOS guides and Apple's pages. Add iOS to the same Capacitor project (Swift
Package Manager is the recommended dependency manager).

### Part 1 — build the smallest iPhone wrapper

Open the same staging address through the app router, with the same `appendUserAgent` marker (Capacitor's `ios` value).
Enable the **Push Notifications capability** and add the two `AppDelegate.swift` methods the plugin's page lists (the plugin
posts the device token as `token.value`, the APNs token; it does not support silent or data-only pushes on iOS,
capacitorjs.com/docs/apis/push-notifications, read 2026-12-12). Add the **Associated Domains** capability for
`applinks:dev.fieldlogichq.ca` (use Apple's developer mode while testing; the removal of it from a release build is a
store-ready item). **Settle first how the app loads the product** and say plainly what the iPhone shows against Android:
`server.url` is the only way a server-rendered product loads, and guideline 4.2 is the risk. Print the phone's alert
address in the test build, and send it one alert from a one-off script (the Android `send-test-alert.mjs` is the model).
Also check `ios.limitsNavigationsToAppBoundDomains` and `ios.contentInset` (default `never`: a notch trap) against the product's bars.
**The top bar and the notch (left by Staff on a phone S1-E, 2026-12-30).** One part draws the phone's top bar
(`components/shared/PageBar`) and one declaration pads it (`--page-bar-pad`, `app/globals.css`), with the safe areas already
in it; they are zero today because the page does not reach under the notch. Turn that on, and add the top inset to the
heights declared for the first paint: `--coach-bar-h`, the free portal's `.mhead` and `--dayof-bar-h`.

### Part 2 — the test list (record pass, fail or not run, with what you saw)

- **A. Looks like an app.** No browser bar; launch screen; status bar and the notch and home-indicator areas (safe areas)
  under every bar (follower, coach bottom bar and More sheet, admin phone bar); the **swipe-back** closes a sheet or a window
  before it leaves a page and never drops the person out; the keyboard never covers the field being typed in. **Does the
  product know it is the app?** Report whether following and the app-only layout appear, whether install prompts show, and
  whether plans or prices are reachable. **The bridge on a remote server.url:** `Capacitor.isNativePlatform()` and the push
  plugin callable from the staging page (Android passed; iPhone must prove its own). **Guideline 4.2:** list, in the
  findings, what a reviewer would meet first, quoting 4.2 as read (developer.apple.com/app-store/review/guidelines,
  read 2026-12-12: "features, content, and UI that elevate it beyond a repackaged website"). This test cannot show whether
  Apple accepts.
- **B. Sign-in holds.** Sign in; still signed in after closing the app, after a **force-quit** (swipe away), ~15 seconds
  after sign-in (the Android defect), after a restart of the phone (the owner's passcode: his step), the next day, after an
  install over it (cable, then TestFlight); sign out works; a second person signs in. **Persistence in WKWebView** is the
  question: say where cookies live and when they are written. **Emailed links** (reset, staff invite, family join) with
  the plus-address person: where each opens (the app via the link file, Safari, or the Mail app's own browser) and whether
  the person ends signed in. The code exchange must finish in the storage that asked for it (`app/(consumer)/auth/callback`).
- **C. Alerts.** The permission prompt: when it appears and its words. A native alert arrives **with the app closed** (swiped
  away) and a tap opens the right screen **inside the app**; also arrives with the phone locked. What the product's own alert
  settings show with the browser feature missing. Run the iPhone steps of PUSH_DELIVERY_TEST_PLAN.md and say which remain open
  for production. Note: Apple's rule that push must not be required to use the app and may not be used for promotion
  without opt-in (guideline 4.5.4).
- **D. Links.** With the link file served: an emailed link to a tournament page, a coach's team and a pay page opens the app
  at that screen when installed. **Universal links need a tap, not a typed address**, and Apple caches the file through its own
  servers (developer mode for tests). A club's own address (same finding as Android: its link file is rewritten into the
  club's space; recommend). Links out (sponsor, directions) and the way back.
- **E. The pay page.** Open a test-mode pay link. Stripe's hosted page must open in the **system's in-app browser**
  (`SFSafariViewController` or `ASWebAuthenticationSession`; say which you used and why), pay with a test card, and the payer
  must come back **into the app on the right page** (`?paid=`) by a universal link. **Does Apple Pay appear there?** Also try
  it inside the WKWebView: WebKit's note on iOS 13 (webkit.org/blog/9674, read 2026-12-12) says WKWebView can accept Apple Pay
  but "cannot be used alongside" script-injection APIs (`WKUserScript`, `evaluateJavaScript`), which the bridge uses, so
  expect it off in the WebView. Whether the system's in-app browser shares sign-in state with the app is **to be confirmed**
  on the phone. Plan §9 says Stripe advises against paying inside an iPhone web view; the Stripe page was not re-read on
  2026-12-12 (to be confirmed). Recommend one. Never tap the owner's real saved cards; use Stripe's test card.
- **F. Files and the device.** Download a PDF and a spreadsheet through the **share sheet**; calendar subscribe
  (`webcal`); photo library, camera and file pickers (the permission strings Apple requires: record what the prompts say);
  copy, share, print; phone, email and maps links.
- **G. No signal.** Start the app in airplane mode: what shows, and is it ours? Lose and regain signal mid-use.
- **H. The bars.** Safe areas with the keyboard up, both orientations, long lists and sheets.
- **I. A web release reaches the app.** A staging change appears with no new app build (needs the push; otherwise show
  that nothing is pinned).
- **J. Speed.** Cold and warm start to a usable screen, same method as Android (phone's clock; same public page, three
  runs), beside Safari and the installed web app on the same phone.
- **K. What stays.** After sign-out and after removing the app: cookies, saved pages, files. Hold it against
  INSTALLED_APP_PRIVATE_COPIES_PLAN.md. Also **what the app collects** from the phone as tested (alert address, session,
  anything the prompts reveal) for Apple's privacy labels: input to `/legal`.
- **L. Nothing of ours is sold.** Search the app for any price, plan name, upgrade button or "buy on our website" link
  (guideline 3.1.1; family fees to a club are 3.1.3(e)). Report each place it is reachable.

**What this half cannot answer, say so in the hand-off:** whether Apple accepts the app (only a real submission answers
it); Android results (done); anything that needs a production build or a store listing.

### Part 3 — findings and recommendation

One table: the test list down the side, Android WebView (plan §9) and iPhone across. Then what the iPhone container must do
for A2; every product gap, one line each with its stage, none built; the versions and the steps that worked.

## Facts to open (read 2026-12-12; open each before relying on it)

- Capacitor 9: Xcode 27.0 or later; Swift Package Manager recommended; iOS 16 and later (capacitorjs.com/docs/ios and
  /docs/getting-started/environment-setup). `server.url` and `allowNavigation` "not intended for use in production";
  `server.errorPath` is a bundled page (capacitorjs.com/docs/config).
- Apple: US$99 a year; individual enrolment rules; uploads need Xcode 26+ and an iOS 13+ target (since 2026-09-09).
- **Not readable by the tool on 2026-12-12, to be confirmed on Apple's own page:** the associated-domains page (the file's
  path under `.well-known`, JSON content type, no redirect, no sign-in, Team ID plus bundle ID in each entry, developer
  mode `?mode=developer`); the APNs key page; `SFSafariViewController`'s sharing of cookies with Safari; how long Apple
  takes to approve an individual; how many days a TestFlight build lasts.
- Product facts (from the Android notes; open the lines): `public/sw.js` caches no signed-in page; pay pages assign
  `window.location` to Stripe and the payer returns with `?paid=`; `lib/club-host.ts` answers `/.well-known/...` on a club
  address as a club page; the bare address redirects to `www`, so the store build's link file must answer on `www`.
- Android's product defect that bites here (a release item): follower and staff alert sends are not awaited and are
  dropped on Amplify, so a real alert may never leave staging; prove the phone's half with a local-server send.

## Closing the stage

1. Findings into the plan as "A1 results, iPhone" under §9, and the iPhone steps into
   `docs/agents/ops/ONE_APP_CONTAINER_RECIPE.md` (new section: versions, setup, build, sign, install, probes, snags).
2. Hand the owner a **checkable walk he runs on the phone**: 20 to 50 boxes, one action per step, exact logins, a Copy-summary
   button; through `/design`; open it for him; list five cleanup candidates in the same reply. Say which items you proved
   and which only he can (his passcode, his inbox, TestFlight on his own device).
3. True the plan §4 records that disagree about alerts arriving on a real phone; list what the app collects on an iPhone
   (Apple's privacy labels) as input to `/legal`.
4. If the web product changed (the link file): `npm run verify:changed`, the unit tests for the files touched, an offer
   of `/review`, one dev server restart. Otherwise say no product code changed.
5. Ask before committing. In the same commit: the plan's results section and the board line (`one-app` in
   `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`, edited by hand, never re-written whole).
6. Reverse and list every temporary change on the owner's iPhone; re-state the open question of where the container code
   lives for good. Write the store-ready (A2) prompt only if the owner asks.

## Where to read first (official pages; check each is current)

Capacitor (capacitorjs.com/docs): iOS guide, environment setup, configuration reference, push notifications plugin. Apple
(developer.apple.com): enrolment, App Review Guidelines (4.2, 2.5.2, 3.1.1, 3.1.3(e), 4.5.4, 5.1.1(v), 1.2), TestFlight, Xcode
Cloud, Xcode system requirements, associated domains, token-based APNs, `SFSafariViewController` and
`ASWebAuthenticationSession`. WebKit: "New WebKit Features in Safari 13" (webkit.org/blog/9674). Stripe: opening the hosted
pay page from inside an app (not re-read on 2026-12-12).
