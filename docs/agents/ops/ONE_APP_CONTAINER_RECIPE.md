# One app: the Android test containers, how to build, sign, install and test them

Living reference (updated in place). First written 2026-12-12 at the close of Stage A1, Android half. Plan of record:
[ONE_APP_PLAN.md](../../projects/active/ONE_APP_PLAN.md) §8 and §9 "A1 results, Android". Facts here come from the two
session notes and the scripts themselves; when a tool's version moves, update this file, not a plan.

## What it is and where the code lives

Two throwaway Android apps that open **staging** (`https://dev.fieldlogichq.ca`) on a real phone:

| | Candidate 1, Chrome-based (Trusted Web Activity) | Candidate 2, WebView (Capacitor) |
|---|---|---|
| Package | `com.fieldlogichq.app.twatest` | `com.fieldlogichq.app.captest` |
| Launcher name | "FLHQ Dev · Chrome" | "FLHQ Dev · WebView" |
| Project folder | `C:\flhq-app\twa` (Bubblewrap) | `C:\flhq-app\cap` (Capacitor) |
| Current build | version 2 | version 4 (session 1, 2026-12-12) |

- **The code lives in its own repository at `C:\flhq-app`** (ruled 2026-12-12: a private repository named `flhq-app` under
  the owner's GitHub account; each step, the first commit and the remote, asked for first). Its `.gitignore` keeps every key,
  signing file, alert settings file, token file, build output and synced copy out; the 73 files were scanned for secrets
  on 2026-12-12 with nothing found. **The keys do not live there** (they stay in `C:\flhq-keys`, below). Never inside this
  repo: the root `tsconfig.json`, lint config, `check-root-files.mjs` and the hosted build's frozen-lockfile install would
  all pick up a container project placed in this tree. Add nothing to the root `package.json` or lockfile.
- `com.fieldlogichq.app` is kept clean for the store; the test IDs are throwaways.
- Scripts in `C:\flhq-app`: `build-apks.sh`, `gen-twa.mjs`, `send-test-alert.mjs`, `score-game.mjs`, `measure-launch.mjs`,
  `measure-page.mjs`, `probe-chrome.mjs`, `probe-webview.mjs`, `link-out.sh`, `shot.sh`. Session notes:
  `C:\flhq-app\A1-session2-notes.md`.
- The one product change of the stage: `public/.well-known/assetlinks.json` (lists both test packages and the test key's
  SHA-256). Served `200 application/json` by a dev server; **not on staging** until `dev` is reconciled with `origin/dev`
  and pushed (the owner's call; it was 43 ahead, 12 behind on 2026-12-12).

## Versions used (read 2026-12-11 and 12-12)

| Piece | Version |
|---|---|
| Bubblewrap CLI | 1.28.1 (core template: androidbrowserhelper 2.8.0, target/compile SDK 36, min SDK 24) |
| Capacitor | 9.2.0 (`@capacitor/android` 9.2.0, `@capacitor/core` 9.2.0, `@capacitor/push-notifications` 9.0.2, firebase-messaging 25.0.1; target/compile SDK 37, min SDK 26) |
| Java for Bubblewrap/TWA | Temurin 17.0.21.1 (Bubblewrap needs exactly 17) |
| Java for Capacitor | Temurin 21.0.13.1 (Capacitor 9 needs 21) |
| Android command-line tools | build 17093898 (`sdkmanager` still works; Google now calls the tool "Android CLI") |
| SDK packages | platform-tools 37.0.3, platform 36, build-tools 36.1.0; Gradle pulled build-tools 35.0.0 itself |
| Test phone | Pixel 9, Android 17, Chrome 158, WebView 157, Play services 26.45 |
| Android Studio | not needed, not installed |

**Version bumps of 2026-12-12** (to prove "install over keeps the person signed in"; always `adb install -r`):
- TWA: v1 to v2. The notes record the install-over test, not a content change.
- WebView: v1 to v2 changed `server.url` from `/?source=app` to `/?source=pwa`; v2 to v3 added `allowNavigation`
  `checkout.stripe.com` and set the user-agent marker to `FieldLogicHQApp/0.3 (Android; captest)`. v3 to v4 (session 1)
  moved back to `/?source=app` (the product now routes it), set the marker to `FieldLogicHQApp/0.4 (Android; captest)`,
  and added the shell's own Back, cookie flush, status-bar colour and the local-server permission (below).
- **v5 (2026-12-14, built, `out\captest-v5-signed.apk`, NOT installed on the Pixel 9 until the overnight sign-in test
  on v4's dev-site build is read):** the review's shell defects: Back claimed only while the page can go back; the
  offline page is not a Back step and has a Try again that replaces it; a server error shows the product's page, only a
  failed connection shows the offline page; a relaunch from recents does not replay the first link; the bar colour reads
  any CSS colour format, ignores a transparent one and follows a dark-mode `theme-color`. Marker `FieldLogicHQApp/0.5`.
  Not fixed: the payment pages still get the full shell bridge (`allowNavigation` for `checkout.stripe.com`).
- **v6 (2026-12-15, session 2):** alerts (below). Marker `FieldLogicHQApp/0.6`.
- **v7 (2026-12-16, session 3, installed on the Pixel 9 against staging):** `allowNavigation` removed (Stripe opens in a
  Custom Tab, so the payment pages no longer get the shell bridge), file delivery, native print, the branded offline page
  and its bar paint (below). Marker `FieldLogicHQApp/0.7`.
- **v8 (2026-12-23, Track C Session C2-C, built `out\captest-signed.apk` against staging):** the buzz. `FlhqShell.buzz()`
  (in `ShellBarsPlugin`) runs Android's own `performHapticFeedback(CONFIRM)` on the web view, which the phone skips when
  Touch feedback is off. ⚠ **Not `@capacitor/haptics`:** its Android code calls the vibrator directly and ignores that
  switch (read 2026-12-23, version 9.0.0). No new permission, no new dependency. Marker `FieldLogicHQApp/0.8`.

## One-time setup (Windows 11, Git Bash)

Everything under `C:\flhq-tools` (short paths on purpose; this repo's route names already strain Windows limits).

1. **Java:** unpack Temurin 17 to `C:\flhq-tools\jdk17` and Temurin 21 to `C:\flhq-tools\jdk21`. Never rely on a global
   `JAVA_HOME`; every build line sets its own.
2. **SDK:** command-line tools into `C:\flhq-tools\sdk\cmdline-tools\latest`, then install platform-tools, platform 36 and
   build-tools 36.1.0 with `sdkmanager` and accept the licences. From PowerShell pass package names with `/` not `;`
   (`platforms/android-36`), or `cmd` splits on the semicolon.
3. **The `tools` junction:** Bubblewrap looks for `<sdk>\tools`. Create `C:\flhq-tools\sdk\tools` as a link to
   `cmdline-tools\latest`.
4. **Bubblewrap config by hand.** Its interactive prompts die without a TTY. Write `~/.bubblewrap/config.json`:
   `{"jdkPath":"C:\\flhq-tools\\jdk17","androidSdkPath":"C:\\flhq-tools\\sdk"}`.
5. **Generate the TWA project without prompts:** `node gen-twa.mjs` (uses `@bubblewrap/core` and staging's own
   `/manifest.json`; sets package, launcher name, notifications on, the signing key path and alias).
6. **Capacitor project:** `npm install` in `cap`, `npx cap add android`; put the Firebase settings file in
   `cap\android\app\` (git-ignored there; the original stays in `C:\flhq-keys`).
7. **Phone:** developer options on, USB debugging on, USB mode **File transfer**, accept the computer's fingerprint.

## Build, sign, install

```
bash C:/flhq-app/build-apks.sh [twa|cap|both|cap-local]   # output: C:\flhq-app\out\{twatest,captest}-signed.apk
adb install -r C:\flhq-app\out\twatest-signed.apk  # -r keeps data: tests "install over"
```

- **`cap-local`** builds the WebView app against **this computer's dev server** (`cap\capacitor.config.local.json`,
  `http://localhost:3000/?source=app`), so product changes can be tested before they reach staging. Run
  `adb reverse tcp:3000 tcp:3000` first (again after every re-plug). The script swaps the local config in and puts the
  staging one back when it exits, even on failure. A test build only: `res/xml/network_security_config.xml` allows plain
  `http` to `localhost` and `127.0.0.1` and nothing else; **take it out of the store build**.
- adb is not on Git Bash's path: `/c/flhq-tools/sdk/platform-tools/adb.exe`.
- **"No connection" in the WebView app = the link check:** `bash C:/flhq-app/phone-link.sh` (added 2026-12-13). It checks
  the phone, sets `adb reverse tcp:3000 tcp:3000` again and probes the dev server; ends `ALL LINKED` or says what to fix.
  The tunnel is lost on every re-plug, USB-mode change, phone restart or adb restart; a dev server mid-restart looks the same.
  Walks that use `cap-local` carry this check in their "Before you start".
  **Cable-free (2026-12-13):** with the cable in once, the script reads the phone's Wi-Fi address (kept in
  `C:\flhq-app\phone-ip.txt`), runs `adb tcpip 5555` and `adb connect <ip>:5555`; `adb reverse` then works over Wi-Fi with
  the cable out. A phone restart drops `tcpip` mode (cable once more); a changed Wi-Fi network needs the same. Staging
  cannot replace this for walks of unpushed work: on 2026-12-13 it opened the marketing home for `?source=app`, the local
  server the directory (the app behaviour, commit `ad1ff62f7`, was not pushed).

- ⚠ **NEVER run the script with `bash -x`.** The trace prints the keystore password; this happened on 2026-12-12 (test key
  only, the keystore file never left the machine). The script now carries a warning. Whether to change that password with
  `keytool` (same key, same fingerprint) is the owner's call.
- What the script does: reads the password from its file into an env var (`P`) and passes `--ks-pass env:P`; never echoes.
  TWA: Gradle with JDK 17. Capacitor: `npx cap sync android`, then Gradle with JDK 21. Both: `zipalign -f -p 4` then
  `apksigner sign`.
- **Run Gradle as `./gradlew.bat assembleRelease` from Git Bash**; plain `gradlew.bat` is not found, and `bubblewrap build`
  cannot find it either.
- **`apksigner.bat` needs `JAVA_HOME`**; the script exports it (jdk17).
- The push plugin reads `google-services.json` from `cap\android\app\` (git-ignored there).
- Logs: `twa-gradle.log`, `cap-gradle.log`, `cap-sync.log` in `C:\flhq-app`.

## The Capacitor config choices, and why (`cap\capacitor.config.json`)

| Setting | Value | Why |
|---|---|---|
| `server.url` | `https://dev.fieldlogichq.ca/?source=app` | The front door (`app/page.tsx`) sends the app (by `?source=app`, `?source=pwa` or the marker) to the workspace when signed in and to the directory otherwise. Build 1's `?source=app` opened the marketing home because the product did not route it then; since session 1 it does. Capacitor's docs still say `server.url` is "not intended for use in production"; no supported alternative exists for a server-rendered product |
| `server.allowNavigation` | **not set (removed in v7)** | Build 2 threw Stripe out to full Chrome; builds 3 to 6 kept it inside the WebView (no wallet, no address bar, the shell bridge on Stripe's page). Since v7 the page opens every Stripe address in a Chrome Custom Tab (`lib/leave-for-stripe.ts` → `@capacitor/browser`); Stripe returns to our own address, which the app opens (verified links). ⚠ Do not add it back: a Stripe page inside the WebView would get the bridge again |
| `appendUserAgent` | `FieldLogicHQApp/0.8 (Android; captest)` | The marker the product reads (`lib/app-shell.ts`, token `FieldLogicHQApp/`): installed layout, no install prompts, plan pages sent to the front door, plan links hidden. Not an access decision. The iPhone shell must append the same token |
| `server.errorPath` | `offline.html` (bundled in `cap\www`) | What shows on a cold start with no signal. Since v7 it wears our look (cream ground, the mark, "You're offline", Try again replaces it); the shell paints the bars cream with dark icons itself, because the page's bar script does not run there. Mid-use, the product's own service-worker offline page shows instead |
| `androidScheme` | `https` | Capacitor's scheme for its own bundled files (the offline page); the remote page is unaffected |
| `PushNotifications.presentationOptions` | badge, sound, alert | Show an arriving alert as a banner (iOS; on Android a foreground alert is delivered to the page by the plugin: confirm on the phone) |
| `android.webContentsDebuggingEnabled` | `true` | Lets the probes reach the page over USB. **Test builds only; remove for a store build** |

**The shell's own Android code (`cap\android\app\src\main\java\…\captest\`), session 1:**
- **Back:** `MainActivity` registers its own Back handler: the page goes back if it can (a sheet's history step closes the
  sheet first), otherwise Android's default puts the app away. **Do not use the App plugin for this:** `@capacitor/app`
  9.0.2 with no page-side listener swallows Back on the top screen (it only goes back when it can and otherwise does
  nothing); it was tried and removed.
- **Sign-in held:** `CookieManager.flush()` after every page change and page load (and again 2 s later), and when the
  app is put away. Capacitor's cookie docs say nothing about flushing; WebView only writes cookies down on its own timer.
- **Status bar:** `ShellBarsPlugin` (`FlhqShell`) watches the page's `theme-color` and paints the bar area and picks
  dark or light icons by brightness. The Status Bar plugin's colour call does not work on Android 15+ (edge to edge), and
  the wrapper's built-in bar handling repaints the background on rotation, so the shell re-applies after it.

**Alerts (session 2, 2026-12-15, build 6 / `FieldLogicHQApp/0.6`):** `AlertsPlugin` (`FlhqAlerts`) creates the channels `scores` ("Scores") and `team_club` ("Your team and club") at launch, gives the page the Firebase installation id, the phone model and the phone's notification settings, and refuses any page that is not our own address; `POST_NOTIFICATIONS` is declared; the manifest names `scores` as the default channel and a small white icon. **How a token reaches the server now:** the page (not the shell) asks `@capacitor/push-notifications` for permission and the token through `window.Capacitor.Plugins` (the bridge is on our remote page) and POSTs it, with the installation id, to `/api/notifications/push/native` while signed in; the server sends through FCM HTTP v1 with the key in `FCM_SERVICE_ACCOUNT_JSON`. The token is no longer written to the log. Phone checks use `adb shell dumpsys notification` for the channels and posted alerts; `adb shell pm revoke com.fieldlogichq.app.captest android.permission.POST_NOTIFICATIONS` returns the app to "never asked". **The phone must be unlocked** (PIN) for any check: a locked phone cannot be driven by adb.

**Paying, files and print (session 3, 2026-12-16, build 7 / `FieldLogicHQApp/0.7`):**
- **Paying:** every Stripe door (Checkout for events, teams, house league, sponsors; the payout dashboard; the dispute
  page) goes through `lib/leave-for-stripe.ts`: a Custom Tab in the app, an ordinary navigation elsewhere; a guard test
  fails a new bare Stripe navigation. Closing the tab without paying returns to the page, which says nothing was charged;
  the payout/dashboard doors reload the page on close. A killed app relaunches onto the return address. Wallets inside a
  WebView (the old payment-request route) are no longer needed.
- **Files:** the page hands a made file (CSV, XLSX, calendar, PDF, share card) to `lib/export/deliver-file.ts`, which in
  the app writes it to the app's cache with `@capacitor/filesystem` and opens the share sheet with `@capacitor/share`;
  outside the app it downloads as before. A guard test fails a new bare download. The shell's `MainActivity` also catches
  a WebView download and a tap on one of our storage file links and hands them to `ShellFiles`, which fetches over https
  only, keeps the file in the cache under `handed/` (one folder per hand-over; `FileProvider`
  `${applicationId}.fileprovider`), and opens the share sheet. **At launch** the shell removes hand-over folders more than
  a day old (the page's and its own): a file stays until the first launch after a day, so never promise a clock. ⚠
  `res/xml/file_paths.xml` is still Capacitor's template, which also exposes all external storage (`external-path .`);
  narrow it to `<cache-path path="handed/"/>` before a store build (`/legal`, 2026-12-16). **No new permission.** `savePdf` keeps `doc.save` in a browser so
  the pre-commit PDF check (which intercepts it) still works.
- **Print:** `ShellBarsPlugin` overrides `window.print` in the app and opens Android's print screen for the page.
- **The buzz (v8):** the page calls `window.Capacitor.Plugins.FlhqShell.buzz()` through `lib/app-buzz.ts` only after a
  success; an older build has no `buzz` and the page does nothing. The iPhone shell needs its own `buzz` under the same
  name (the official plugin is fine there: iOS haptics obey the phone's setting).
- **Plans you pay for:** in the app, "Invoices and card" and "Stop renewing" are hidden, with "Your plan and billing are
  managed on the web" (store rules).
- **Build guard:** `build-apks.sh cap` refuses when `capacitor.config.json` names `localhost` or a `cap-local` backup is
  left over (build 6 was once committed with the local address).

Still to check before a store build: WebView wallets are moot now, but the Custom Tab needs Chrome (or another Custom
Tab browser) on the phone; with none, Capacitor's browser plugin falls back to the default browser.

## Link verification

- **File:** `https://<host>/.well-known/assetlinks.json`, served as JSON with no session, no redirect. It lists the package
  names and the signing key's SHA-256. The bare address redirects to `www`, so **the store build's file must answer on
  `www.fieldlogichq.ca`**; the test build verifies `dev.fieldlogichq.ca`.
- **Staging does not serve it yet**, so the test runs Candidate 1 under **Chrome's testing switch** (owner's go,
  2026-12-12, Pixel 9 only): file `/data/local/tmp/chrome-command-line` plus the flag
  `chrome://flags/#enable-command-line-on-non-rooted-devices` set to Enabled. Remove both at the end.
- **State check:** `adb shell pm get-app-links <package>`. State `1024` means claimed but not verified (what both apps show
  today). Without verification a VIEW of a staging address opens full Chrome; before verification the TWA shows Chrome's
  address bar and a black status bar.
- **Club addresses cannot be covered.** An Android app's verified hosts are fixed at build time, and a club's own address
  gets `/.well-known/assetlinks.json` rewritten into the club's space and answered 404 (`lib/club-host.ts`: only root files
  and the public static dirs pass). Club addresses stay in the browser; every email that should open the app links to the
  main address.
- Once pushed: check the URL returns 200 JSON, then Google's Digital Asset Links statement-list API.

## Test probes

Phone's own Chrome holds personal tabs: **never read or screenshot beyond what a step needs**, and the probes ignore every
page that is not ours.

- **Devtools sockets.** Chrome (and the TWA): `adb forward tcp:9444 localabstract:chrome_devtools_remote`. WebView:
  `webview_devtools_remote_<pid>`; the pid changes every launch (`adb shell pidof com.fieldlogichq.app.captest`), so
  re-forward each time.
- **`MSYS_NO_PATHCONV=1`** before any adb command with a leading-slash argument (`adb shell cat /sdcard/...`, a test alert's
  link). Git Bash otherwise rewrites it to `C:/Program Files/Git/...`.
- `node probe-chrome.mjs [port] "<js>"`: evaluate in the Chrome-rendered `dev.fieldlogichq.ca` tab (default port 9444).
- `node probe-webview.mjs <port> "<js>"`: evaluate in the WebView's first page (default 9333).
- `node measure-launch.mjs <component> <chrome_devtools_remote|webview> <url-prefix> [runs] [extra-package-to-force-stop]`:
  force-stop, read the phone's clock, `am start`, poll until the load event; prints container time, page time, interactive
  and loaded, in ms. Components: `com.fieldlogichq.app.twatest/.LauncherActivity`, `com.fieldlogichq.app.captest/.MainActivity`.
- `node measure-page.mjs <port> <url-prefix-of-current-page> <url-to-load> [runs]`: navigation timing of one URL inside an
  open app (first byte, interactive, loaded).
- **Timing method:** same public page, phone's own clock, Chrome stopped first, three runs each. Compare like with like:
  a signed-in admin page and a public page are not comparable; the server differs by who is signed in, not the container.
- `bash link-out.sh <twa|cap> <page-url> <js-that-clicks-a-link>`: opens the page, clicks, prints which Android activity
  started (from logcat) and what is on top.
- `node send-test-alert.mjs [link]`: one native alert to the WebView app through Firebase Cloud Messaging (HTTP v1). Reads
  the service-account key and the phone's token from `C:\flhq-keys`; never prints them. Tap the alert **row**, not the group
  header (the header opens home).
- `node --env-file=<repo>/.env.local score-game.mjs <email> <orgSlug> <gameId> submit <home> <away>` (or `revert`): signs a
  fixture person in without a browser and scores a game on staging, as a second device. Set `A1_FIXTURE_PASSWORD` first.
  **Refuses unless the env points at the dev Supabase project.**
- `bash shot.sh <name> [width]`: phone screenshot to the session scratchpad. Look only at what the step needs.
- **Real-alert test:** follower signed in inside the TWA follows a team on a Tournament Plus event; score the game from the
  computer. Through staging the alert never arrived (the send is not awaited and Amplify stops the work; see plan gaps);
  through a local dev server (same data and VAPID key) it arrived in about 1 s.

## Snags already solved (do not rediscover)

- Git Bash rewrites leading-slash arguments: `MSYS_NO_PATHCONV=1`.
- Bubblewrap prompts die without a TTY: generate via `gen-twa.mjs`, write the config by hand; needs the `tools` junction.
- Gradle: `./gradlew.bat assembleRelease` from Git Bash (not `gradlew.bat`, not `bubblewrap build`); JDK 17 for TWA, 21 for
  Capacitor. `apksigner` needs `JAVA_HOME`.
- `sdkmanager` package names with `/` from PowerShell.
- **adb drops when the phone is unplugged or the USB mode changes.** Windows must see the device; choose **File transfer**.
  Re-plug, then `adb devices`.
- `am kill` only ends a backgrounded process; FCM restarts the app to deliver (normal). A **force-stopped app gets no FCM**.
- Chrome's `/json/close` over devtools can hang; leave tabs and close them on the phone.
- **Chrome's network can get stuck** (every request fails while the WebView is online, the TWA shows our offline page):
  restart Chrome.
- **A staging installed web app (WebAPK) steals every alert** from the store app, verified or not. It was disabled for the
  test (package `org.chromium.webapk.ae80c6a9b76526e89_v2`; reverse with `adb shell pm enable <package>`); it was
  re-enabled only for the speed comparison.
- **Stripe card fields sit in frames the inspector cannot reach on Android.** Type with taps on the on-screen keyboard.
  Never press Back to close the keyboard (it backs out of the page). The first tap on a Stripe field only focuses it. `adb
  shell input text` works only once the field is focused.
- ⚠ The keyboard's autofill shows **the owner's real saved cards: never tap them.** Use Stripe's test card.
  Google Wallet then offers to save the test card: answer "No thanks".
- A mailto link may leave an empty draft in the phone's mail app; delete it.
- **Testing "no connection" cuts adb over Wi-Fi** (the Pixel's mobile data has no service). Run the whole test as a
  script on the phone: `adb shell "nohup sh -c 'svc wifi disable; sleep N; …; svc wifi enable' > /dev/null 2>&1 &"`,
  then reconnect and read the result.
- **The local `next dev` skips the paid-events terms check**, so an event that signs up locally can say "Sign-ups are
  closed" on staging: the club's payments terms version is older than `EVENT_TICKETS_TERMS_VERSION`.
- When reading the tray, filter `dumpsys notification` to `pkg=com.fieldlogichq.app.captest`: the phone is the owner's
  and other apps' alerts are his.
- The owner's safety classifier blocks some phone settings until he approves; ask before any similar change.

## Temporary changes on the Pixel 9 (reverse all at the end)

Chrome command-line file and flag (above); WebAPK disabled (`pm enable <package>`); stay-awake while plugged in set to USB
(`adb shell settings put global stay_on_while_plugged_in 0`); both test apps installed (captest at version 7 against staging since 2026-12-16; a `cap-local` build needs `adb reverse
tcp:3000 tcp:3000`, removed afterwards); the alert permission for `captest` was granted from the computer (`pm grant`,
again 2026-12-16; it survives an install over); a long screen timeout for unattended checks (`adb shell settings put system
screen_off_timeout 1800000`, put back to `60000` on 2026-12-16, ask first); Chrome tabs left open by tests (`chrome://flags`, a sponsor link, a tournament page).

## Where the keys live (names only; contents never leave `C:\flhq-keys`)

- `C:\flhq-keys\flhq-test.keystore` and `test-keystore-password.txt`: the test signing key (alias `flhqtest`). The owner was
  asked to copy it into his password manager. A store key is a different, later decision.
- `C:\flhq-keys\google-services.json`: the Firebase app settings for project `flhq-app-test`.
- `C:\flhq-keys\flhq-app-test-firebase-adminsdk-*.json`: the Firebase service-account key used to send alerts.
- `C:\flhq-keys\captest-fcm-token.txt`: the test phone's alert address.
- None of these enters a repo, a memory note or a conversation. The commit hook scans for secrets; do not rely on it.
