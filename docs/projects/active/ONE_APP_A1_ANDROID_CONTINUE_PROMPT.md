# One app — Stage A1, Android half: continuation prompt (session 2)

**Paste into a fresh chat:** "Execute docs/projects/active/ONE_APP_A1_ANDROID_CONTINUE_PROMPT.md"

**What this is.** Session 1 (2026-12-11 to 12-12) ran the opening of
[ONE_APP_A1_ANDROID_BUILD_PROMPT.md](ONE_APP_A1_ANDROID_BUILD_PROMPT.md): the owner answered its six questions, both test
apps were built and installed on his Pixel 9, and part of the test list ran. This prompt carries what was settled and
found, so the next session finishes the stage without re-deriving any of it. **The build prompt stays the authority** for
the rules, the test list (Part 3), the findings shape (Part 4) and the closing steps; read it first, then this file. Its
go covers this continuation (same half, same stage). Nothing here is published, sold or released.

## The owner's answers (2026-12-11/12, binding for this stage)

1. **Phone:** the **Pixel 9** (Android 17; Chrome 158, WebView 157, Play services 26.45) is the test phone, plugged in
   over USB with debugging allowed. His daily **Pixel 11** gets only a short "alert arrives in my pocket, next day" check in
   the walk, Chrome-based app only, no developer mode.
2. **Tools:** yes (installed, see below; Android Studio was NOT needed and is not installed).
3. **IDs and names:** `com.fieldlogichq.app.twatest` (launcher "FLHQ Dev · Chrome") and `com.fieldlogichq.app.captest`
   ("FLHQ Dev · WebView"). `com.fieldlogichq.app` is kept clean for the store.
4. **Alert project:** yes. He created the Firebase project `flhq-app-test`; both files are in `C:\flhq-keys`.
5. **Link file on staging:** yes, with one push to `dev` (see the blocker).
6. **Logins:** club admin `uat-club-owner@uat-rep-club.local`; rep coach `uat-club-coach-15aaa@uat-rep-club.local` (UAT
   Rep Club's "UAT Test Team", never the uat-test-org copy); a no-role follower on a Tournament Plus event; plus **one test
   person with a plus-address of his own inbox** for every emailed-link check (fixture `.local` addresses receive no mail).
   Fixture password: the standard UAT one (memory). Not yet created: the plus-address person.
7. **Chrome testing switch:** he said "go ahead" (2026-12-12) to skipping link verification for
   `https://dev.fieldlogichq.ca` on the Pixel 9 only, to be removed at the end.

## Where everything is (outside this repo, by design)

| What | Where |
|---|---|
| Container code, own git (no commits yet) | `C:\flhq-app` — `twa\` (Bubblewrap project), `cap\` (Capacitor 9.2 project), `gen-twa.mjs`, `send-test-alert.mjs`, `probe-webview.mjs`, `shot.sh` |
| Java 17 (Bubblewrap needs exactly 17), Java 21 (Capacitor 9 needs 21), Android SDK | `C:\flhq-tools\jdk17`, `C:\flhq-tools\jdk21`, `C:\flhq-tools\sdk` (platform-tools 37.0.3, platform 36, build-tools 36.1.0; Gradle pulled 35.0.0 itself) |
| Test signing key + its password (never printed; owner asked to copy it to his password manager) | `C:\flhq-keys\flhq-test.keystore`, `C:\flhq-keys\test-keystore-password.txt` |
| Firebase app settings file, service-account private key, the phone's FCM address | `C:\flhq-keys\google-services.json` (also copied into `cap\android\app\`, git-ignored there), `C:\flhq-keys\flhq-app-test-firebase-adminsdk-*.json`, `C:\flhq-keys\captest-fcm-token.txt` |
| The one product change (uncommitted) | `public/.well-known/assetlinks.json` — lists both test packages with the test key's SHA-256 `55:11:5E:60:…:4F:9D`; served `200 application/json` by the local dev server |

Versions used: Bubblewrap CLI 1.28.1 (core template: androidbrowserhelper 2.8.0, target/compile SDK 36, min 24);
Capacitor 9.2.0 (`@capacitor/android` 9.2.0, `@capacitor/push-notifications` 9.0.2, firebase-messaging 25.0.1, target/
compile SDK 37, min 26); Temurin 17.0.21.1 and 21.0.13.1; Android command-line tools build 17093898.

## Temporary changes on the Pixel 9 — ALL must be reversed at the end (and said so in the hand-off)

1. Chrome command-line file `/data/local/tmp/chrome-command-line` (the verification skip) **and** the Chrome flag
   `chrome://flags/#enable-command-line-on-non-rooted-devices` set to Enabled. Reverse: delete the file, set the flag back
   to Default, relaunch Chrome.
2. The staging installed web app (WebAPK `org.chromium.webapk.ae80c6a9b76526e89_v2`, installed 2026-11-01) is
   **disabled**, not removed. Reverse: `adb shell pm enable org.chromium.webapk.ae80c6a9b76526e89_v2`.
3. Stay awake while plugged in: was `0`, set to USB (`2`). Reverse: `adb shell settings put global stay_on_while_plugged_in 0`.
4. Both test apps installed; the alert permission for `captest` was granted from the computer (`pm grant`).
5. Airplane mode and Wi-Fi were toggled for test G and are already restored.
6. A Chrome tab on `chrome://flags` was left open; close it.

## The blocker: the staging push

`dev` on this machine and `origin/dev` have **diverged** (12-12 morning: 40 local commits not on GitHub, 12 on GitHub
not local, some apparently the same work under different ids, e.g. the paid-events switch-on). A push means reconciling
other sessions' work in a shared working copy. **Not this stage's to do.** The owner was told and asked to route it to
the session owning those commits; he has not answered. Re-check (`git fetch`; ahead/behind counts) at the start. When
`dev` is reconciled: commit `public/.well-known/assetlinks.json` alone, ask the owner, push, then verify
`https://dev.fieldlogichq.ca/.well-known/assetlinks.json` returns 200 JSON and Google's statement-list API confirms it.
**What waits on it:** only Android's verification of emailed links (test list D, the link parts of B). Everything
else runs now under the Chrome testing switch. If it is still blocked at the end, record those checks "not run, waiting
on staging".

## Results so far (record these in the findings table; re-run nothing marked pass unless a build changes)

**Candidate 1, Chrome-based (TWA), verified via the testing switch:**
- A: **pass.** No browser bar; launch screen is the icon on the warm ground; status bar warm with dark icons once
  verified. *Before verification* it showed Chrome's bar and a black status bar, and the launch screen's white clock was
  near-invisible on cream. Page reports `display-mode: standalone` = true (even in the unverified fallback), so the
  product treats it as installed; the app-only bottom bar (Home, Scores, Account) shows on a public tournament page.
  Following not yet seen: the tournament used (`/uat-rep-club/stripe-walk-invitational`) has no published teams — find
  one that does.
- B: shares **Chrome's** sign-in — it opened already signed in as the owner's own `+hladmin` staging account (Milton
  Bats league admin) from earlier Chrome use. Not yet run: sign-out, second person, restart, next day, upgrade-over.
- C: **pass.** "Turn on" raises Android's prompt at the tap, naming "FieldLogicHQ (Dev)" once verified ("FLHQ Dev"
  before); the product's "Test this device" alert arrived with the app closed, **filed under the store app**, and a tap
  opened inside the app at `/` (the test payload's link). **Major finding:** with the staging WebAPK installed, every
  alert was filed under the WebAPK instead, verified or not; only with it disabled did the store app receive them.
  Not yet run: a real alert to a specific screen (PUSH_DELIVERY_TEST_PLAN steps 5–8: follower on a Tournament Plus
  event, score changed from a second device).
- G: **pass.** Cold start with no network shows our own branded "You're offline" page (`/offline.html`); the signed-in
  admin page was NOT served from a saved copy.
- J: cold start to interactive about 2.5–2.7 s, but on a signed-in admin page (redirect + heavy screen): not comparable
  with Candidate 2's figure. Redo on one identical public page, and beside the WebAPK (re-enable it for that).

**Candidate 2, WebView (Capacitor) with `server.url = https://dev.fieldlogichq.ca/?source=app`:**
- **The bridge works on the remote page** (the main Part 2 question): `Capacitor.isNativePlatform()` true, the push
  plugin callable from the staging page. The known Android bug (capacitor #7454 / #8661) affects `allowNavigation`
  hosts, not the `server.url` host. Capacitor's docs still say `server.url` is "not intended for use in production";
  record that no supported alternative exists (vendor Live Updates ship bundled assets) and that Google Play exempts
  WebView content. iPhone must prove its own bridge.
- Requests are marked: user agent ends `FieldLogicHQApp/0.1 (Android; captest)` (`appendUserAgent`). The product does
  not read it (store-ready work).
- A: no browser bar; status bar flat dark grey (not themed); `display-mode: standalone` = **false**, so the product gives
  the plain browser layout (no app bottom bar; following hidden; install prompts would show). The product's service
  worker **does register** inside the WebView. `PushManager` and `Notification` are absent, so the product's alert
  settings say "This browser can't receive notifications" and "Test this device" renders nothing.
- B: rep coach signed in; the keyboard did not cover the password field; bottom bar sits above the gesture bar. **Force-
  stop ~15 s after sign-in = signed out** (WebView cookies not yet flushed); after a minute + backgrounding, the session
  survived a force-stop. Store-ready fix: flush cookies after sign-in / on pause. Separate cookie jar from Chrome.
- C: nothing asks for the Android permission (granted from the computer, recorded as a gap). One-off FCM sends arrived
  with the app's process ended; a tap on the alert opened `/account/notifications` inside the app (the shell's
  `MainActivity` reads the data `link`). Alerts land in Android's catch-all `fcm_fallback_notification_channel`: the store
  app needs its own channels. (The first tap hit the group header and opened home — tap the alert row itself.)
- G: **fail.** Offline cold start shows the container's `errorPath` page, not ours, even with the service worker
  registered. The store app needs a branded offline page.
- J: ~0.5–0.6 s to interactive on the public home page (not comparable, see above).

## Still to run (both candidates unless noted)

A back gesture (a sheet or window closes before the page leaves; never drops out of the app), notch/gesture bar on
every bar, keyboard over fields in a long form, following on a tournament with published teams, install prompts inside
each app · B the rest (sign-out, second person, phone restart, next day, install a newer build over it; emailed reset /
staff invite / family join — with the owner's plus-address person, needs his inbox) · C real alert to a specific screen
(Candidate 1) · D links (after the staging push; meanwhile record where each link opens without verification); club's
own web address: today the club-host router rewrites `/.well-known/assetlinks.json` into the club's space and answers
404 (`lib/club-host.ts`, only root files and five public dirs pass) — record and recommend; links out to a sponsor or
directions and Back · E a test-mode pay link: Stripe's page, wallet button, card payment, return to `?paid=` inside the
app; for Candidate 2 inside the WebView and in a Custom Tab, recommend one (WebView payments need WebView 136+/137+,
androidx.webkit 1.14+, `setPaymentRequestEnabled`, the PAY intent queries, and Play services 25.18.30+; none is set in
this test build) · F PDF and spreadsheet downloads, calendar subscribe, gallery and camera pickers, copy/share/print,
tel/mailto/maps · H the three bars in both orientations, keyboard up, long lists, sheets · I publish a visible change to
staging (needs the same push; or show the app pins nothing: Bubblewrap and Capacitor both load live) · K after
sign-out and after uninstall: cookies, service-worker caches, downloads; hold against
INSTALLED_APP_PRIVATE_COPIES_PLAN.md, and bring the "next two days offline" recommendation for the owner and `/legal`.

## Snags already solved (do not rediscover)

- **Git Bash rewrites a leading-slash argument** into `C:/Program Files/Git/...`: prefix commands with
  `MSYS_NO_PATHCONV=1` (this broke the first test alert's link and `adb shell cat /sdcard/...`).
- Bubblewrap's interactive prompts die without a TTY: the project was generated through `@bubblewrap/core` in
  `gen-twa.mjs`; its config was written by hand to `~/.bubblewrap/config.json`; the SDK needed a `tools` junction to
  `cmdline-tools\latest`; `bubblewrap build` cannot find `gradlew.bat` in this shell, so build with
  `gradlew.bat assembleRelease` (JAVA_HOME = jdk17 for TWA, jdk21 for Capacitor), then `zipalign` + `apksigner` with the
  password read from the file into an env var (`--ks-pass env:P`), never echoed.
- `sdkmanager` packages: pass them with `/` not `;` from PowerShell (`platforms/android-36`), or `cmd` splits on `;`.
  Google now calls the tool "Android CLI"; `sdkmanager` still works, deprecated.
- `am kill` only ends a backgrounded process; FCM restarts it to deliver (normal). Force-stopped apps get no FCM.
- Chrome's inspector: `adb forward tcp:9444 localabstract:chrome_devtools_remote`; the WebView's:
  `webview_devtools_remote_<pid>` (pid changes every launch; re-forward). `probe-webview.mjs <port> "<expr>"` evaluates in
  the first page.
- The phone's own Chrome holds the owner's personal tabs: do not read or screenshot them beyond what a step needs.
- The owner's safety classifier blocked the Chrome switch until he approved it; ask before any similar phone setting.

## Closing (from the build prompt, unchanged)

Findings into the plan as "A1 results, Android" under §9; the recipe into a new
`docs/agents/ops/ONE_APP_CONTAINER_RECIPE.md` (the versions and snags above are its first draft); the checkable walk
(20–50 boxes, exact logins, Copy-summary, through `/design`, opened for him, five cleanup candidates); true the push
records (plan §4); `npm run verify:changed` and the unit tests if the link file is committed (no restart needed: a
`public/` file served without one); the privacy-form list for `/legal`; ask before committing (with the board line and
the plan's results section); the iPhone-half prompt. Recommend where the container code lives for good (it has its own
git in `C:\flhq-app`, no remote).
