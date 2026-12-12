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
| Current build | version 2 | version 3 |

- **Code is deliberately outside this repo**, in `C:\flhq-app` with its own git history and **no remote yet**. Reason: the
  root `tsconfig.json`, lint config, `check-root-files.mjs` and the hosted build's frozen-lockfile install would all pick up a
  container project placed in this tree. Add nothing to the root `package.json` or lockfile.
- **Where it lives for good is an open owner question.** Recommendation: a separate private repository (it has its own
  toolchain, its own release train, and signing material that must never share history with the web product).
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
  `checkout.stripe.com` and set the user-agent marker to `FieldLogicHQApp/0.3 (Android; captest)`.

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
bash C:/flhq-app/build-apks.sh [twa|cap|both]      # output: C:\flhq-app\out\{twatest,captest}-signed.apk
adb install -r C:\flhq-app\out\twatest-signed.apk  # -r keeps data: tests "install over"
```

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
| `server.url` | `https://dev.fieldlogichq.ca/?source=pwa` | The product's app router lives on `/?source=pwa` (`app/page.tsx`): signed in goes to the workspace, anonymous to the directory. `?source=app` opened the **marketing home with plans and prices** inside the app (build 1). Capacitor's docs still say `server.url` is "not intended for use in production"; no supported alternative exists for a server-rendered product |
| `server.allowNavigation` | `["checkout.stripe.com"]` | Build 2 threw Stripe out to full Chrome and the payer ended outside the app. Build 3 keeps Stripe inside the WebView: card pays and returns to `?paid=`, but there is no wallet, no Link and no address bar. The recommended store route is a Custom Tab (not built) |
| `appendUserAgent` | `FieldLogicHQApp/0.3 (Android; captest)` | The marker the product could read to know it is the app. The product does not read it yet |
| `server.errorPath` | `offline.html` (bundled in `cap\www`) | What shows on a cold start with no signal. It is the wrapper's own page, not the product's branded one, and the service worker does not help here |
| `androidScheme` | `https` | Capacitor's scheme for its own bundled files (the offline page); the remote page is unaffected |
| `PushNotifications.presentationOptions` | badge, sound, alert | Show an arriving alert as a banner |
| `android.webContentsDebuggingEnabled` | `true` | Lets the probes reach the page over USB. **Test builds only; remove for a store build** |

Not set, and known to matter for a store build: the App plugin (without it Back closes the app), cookie flush after
sign-in (a force-stop within ~15 s signed the coach out), notification channels (alerts land in the catch-all
`fcm_fallback_notification_channel`), the permission request, a download handler, and for payments in a WebView:
WebView 136+/137+, androidx.webkit 1.14+, `setPaymentRequestEnabled`, the PAY intent queries and Play services 25.18.30+.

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
- The owner's safety classifier blocks some phone settings until he approves; ask before any similar change.

## Temporary changes on the Pixel 9 (reverse all at the end)

Chrome command-line file and flag (above); WebAPK disabled (`pm enable <package>`); stay-awake while plugged in set to USB
(`adb shell settings put global stay_on_while_plugged_in 0`); both test apps installed; the alert permission for `captest`
was granted from the computer (`pm grant`); Chrome tabs left open by tests (`chrome://flags`, a sponsor link, a tournament page).

## Where the keys live (names only; contents never leave `C:\flhq-keys`)

- `C:\flhq-keys\flhq-test.keystore` and `test-keystore-password.txt`: the test signing key (alias `flhqtest`). The owner was
  asked to copy it into his password manager. A store key is a different, later decision.
- `C:\flhq-keys\google-services.json`: the Firebase app settings for project `flhq-app-test`.
- `C:\flhq-keys\flhq-app-test-firebase-adminsdk-*.json`: the Firebase service-account key used to send alerts.
- `C:\flhq-keys\captest-fcm-token.txt`: the test phone's alert address.
- None of these enters a repo, a memory note or a conversation. The commit hook scans for secrets; do not rely on it.
