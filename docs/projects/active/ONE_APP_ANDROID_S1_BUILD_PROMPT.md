# One app — Android session 1: the app behaves like an app

**Paste into a fresh chat:** "Execute docs/projects/active/ONE_APP_ANDROID_S1_BUILD_PROMPT.md"

**The go:** on 2026-12-12 the owner ruled **Android first, in full; the iPhone half waits** (plan §9, "Ruled 2026-12-12 …
Android first"), chose **"own private repo"** for the app's code, and asked for this prompt. **Pasting it is his go for
this session only.** Session 2 (alerts), session 3 (pay page, files, offline page), the store-ready stage and every
release wait for their own prompts. Build nothing from them here.

**Plan of record, read before anything else:** [ONE_APP_PLAN.md](ONE_APP_PLAN.md): **§9 "A1 results, Android" (the
failure table is this session's to-do list, and the 12-12 ruling under it)**, §10 (the rulings, binding), §8.2 and §8.3
(the Apple risk and the store rules), §13. Then [ONE_APP_A1_ANDROID_CONTINUE_PROMPT.md](ONE_APP_A1_ANDROID_CONTINUE_PROMPT.md)
(where everything is, the snags already solved) and `docs/agents/ops/ONE_APP_CONTAINER_RECIPE.md` (how to build, sign,
install and probe).

**What this session is.** The first build session after the test. The WebView app (Candidate 2, "FLHQ Dev · WebView",
`com.fieldlogichq.app.captest`) was found to behave like a browser in a frame: it opens the marketing home page with
plans and prices, the product does not know it is the app (no bottom bar, no follow stars, install prompts, "Open app"
twice), Back can close the app, and a sign-in closed within about 15 seconds is lost. This session makes it behave like
the Chrome-based app already did on those points. It changes both **the shell** (the app project) and **the web product**
(shared with every browser and the installed web app), so the web half is a real release to a shared product.

The session **opens with a short product-manager summary before any work** (in your own words, after reading the plan
and the code), carrying the questions below.

## What every session here keeps to

- **The rulings are settled** (plan §10 and §9's 12-12 ruling): one codebase, one shell for both stores (the WebView
  kind), Android first; nothing of ours is sold inside the app; Canadian stores only. A ruling the work makes impossible
  is an owner question: stop, say what you found, recommend. **Disagree out loud, and argue from what the phone and the
  code do**, not from this prompt. A helper's summary is a lead; open the lines.
- **The iPhone is not this session's.** Every fix is made in the shared shell and the shared product so the iPhone
  inherits it, but write nothing iPhone-specific and make no Apple account, file or guess. Android-only code is named as
  such in the hand-off.
- **Keys and signing files never enter any repo, a memory note or the conversation:** the alert service's account key,
  the settings file `google-services.json`, the signing keystore and its password file. They live in `C:\flhq-keys` and
  stay there. ⚠ The 12-12 session printed the test keystore password into the chat through a shell trace (`bash -x`).
  Never trace a command that touches it; read it from the file into an environment variable, never echoed. Offer the
  owner the password change (it is the test key; same key, new password) if he has not done it.
- **The web product changes in this session are allowed, and only these:** the app marker (Part 2a), the entry route
  (2b), the marketing and sign-up doors inside the app (2c) with the guard that holds them, and Back for the phone More
  sheets (2d). **No database change. No change to how alerts are sent** (session 2, after the dropped-sends fix). The
  billing pages and lock lines inside the admin and coaches portals are **not** reworked here (see 2c); anything else
  the work shows the product needs is a **finding**, written down and not built.
- **The app loads the live product, so a web change is only visible on the phone once it is served somewhere the phone
  can reach.** Staging is blocked: `dev` and `origin/dev` have diverged (12-12: 66 local commits not on GitHub, 12 on
  GitHub not local) and reconciling them belongs to the sessions that own those commits, not this one. **Test against the
  local dev server over the USB cable** (`adb reverse tcp:3000 tcp:3000`, a test-only build that allows that one clear-text
  address, the setting named in the recipe). Use `npm run dev` only (AGENTS.md); **never a local production build for
  this**, which reads the production environment. The service worker does not register on the dev server; nothing in
  this session depends on it. Record "not yet seen on staging" for every web change.
- **Look things up. Do not build from memory.** Capacitor, Android and WebView behaviour changes often. Read the current
  official pages before choosing an approach (list at the end), record the versions you used, and say when a page
  contradicts this prompt.
- One shared working copy for the web product; stage explicit paths; **ask the owner before any commit or push**; no
  commit footer naming an assistant. Another session may switch branches: re-check you are on `dev`.
- **Outside services:** the owner creates his own accounts. Do not put his name, email or the business's details into any
  request you make.

## What people see and do differently

- **Customers and staff on the web:** nothing visible. The marker only matters when it is present. One real change for a
  browser user: the coach More sheet on a phone browser also closes on Back, and the installed web app too.
- **The owner, on the Pixel 9, in the WebView app:** opens straight to his workspace (or the directory if signed out),
  never the marketing home. Sees the app bottom bar, follow stars, no install prompts and no duplicate "Open app".
  Sees no plans or prices on the doors he enters through. Back closes a sheet or window first, then goes back a page,
  and leaves the app only at the top. A sign-in survives closing the app immediately. The status bar matches the portal.
- Roles: the same for everyone. Coach and admin bars sit inside the app as they do on a phone browser.

## Bring to the owner first (in the product-manager summary)

Ask each as one question with a recommendation. Do not build past them on a guess.

1. **Making an account inside the app.** Plan §10 keeps our plans out of the app, but a follower or parent must be able to
   make an account (and delete it: store rule). Today the sign-in page's "Get started" leads to the chooser that sells
   plans. Recommended: inside the app that link becomes **"Create an account"** and goes only to the follower/family
   sign-up; the plan chooser and "start a club or team" are not reachable from the app. Is there any case where a club
   or coach must start from inside the app? (Recommended: no; they start on the web.)
2. **Billing pages inside the app, for now.** The admin and coaches **Plan & billing** pages, lock lines, upgrade
   panels and the free coach portal's Premium teasers show prices and "upgrade" and are reachable by a club admin or coach
   inside the app. The plan puts their store-app reading in A2. Recommended: **leave them for A2**, name each in the
   guard's allowlist as "A2", and say plainly that **the app is not fit for the Google closed test until A2 closes
   them**. Alternative: hide them from the app now. (Only the owner uses the app today.)
3. **The app's code, in its own private repository (ruled).** Recommended: first commit made locally in place at
   `C:\flhq-app` (no path moves; the recipe and probes use it), then creating the private remote under his own account
   with his say-so. Confirm the remote's name (recommended: `flhq-app`) and that creating it is a yes.
4. **Testing over the cable against the local server (recommended)** or waiting for staging to be reconciled. Waiting
   blocks the whole session; say so.
5. **The Pixel 9 clean-up.** If he has not yet said "walk done", ask for the overnight result and run the reversals in
   the continue prompt ("Temporary changes on the Pixel 9") **before** this session installs anything. Do not uninstall
   either test app until he has finished the walk's overnight and uninstall steps.

## The work

### Part 0 — read, verify, set up

Read the plan sections above, the continue prompt, the recipe. Re-check `git fetch` and ahead/behind on `dev`. Confirm
the Pixel 9 is reachable (`adb devices`), the tools are where the recipe says, and what the owner did on the walk
(plan §9 and the walk's ledger section). Verify the facts below before relying on them.

### Part 1 — put the app's code in its own private repository

- The folder already has its own git with **no commits**. Add a `.gitignore` first: the signing key and passwords, the
  alert settings file and any copy of it inside `cap\android\app\`, `node_modules`, build outputs, logs
  (`cap-gradle.log`, `cap-sync.log`), the phone's alert-address file. Run a secrets scan over the staged set before the
  first commit and read the result. Probe scripts and notes (`A1-session2-notes.md`, `*.mjs` probes) are kept: they are
  the test method. A short README says what the project is, that it is the one shell for both stores, and points to
  the recipe in the product repo.
- Ask, then make the first local commit. Ask again before creating the private remote under his account and pushing.
  Never add the keys folder, the keystore or the settings file to any repository, public or private.
- Record in the recipe where the code lives now and that the keys do not.

### Part 2 — the changes

**2a · The product learns the app marker (web product).** The shell's requests already end `FieldLogicHQApp/0.1 (Android;
captest)`. Today the product decides "installed" only by the display-mode media query and an iPhone flag. Read 2026-12-12
(verify each in the code):
- The shared JS check is `isStandalonePWA()` (`lib/device.ts:38`), with `subscribeStandalone` and `useStandalonePWA()`
  (`:46-56`) and `isInstallEligibleBrowser()` (`:79`), which builds on it. One edit there is the single best place.
  Define the marker test once (say `isAppShell()`) and call it from there; do not scatter user-agent tests.
- **Copies that bypass it and need the same change** (a helper found them; open each): the auto-show and manual-show checks
  in `components/InstallAppPrompt.tsx` (about `:196` and `:247`), `components/LegacyInstallBanner.tsx` (about `:30`) and
  the local copy in `components/public/PublicAppOnly.tsx`.
- **CSS that a user agent cannot reach**: rules under `@media (display-mode: standalone)` hide and show the follow stars,
  the tournament app bar (`[data-app-bar]`) and the "browser-only" bands (`PublicParts.module.css`,
  `PublicStandings.module.css`, `TournamentFrame.module.css`). The way across is an attribute on `<html>` set by the
  no-flash script (`lib/no-flash-script.ts`, rendered in `app/layout.tsx`), with a parallel `html[data-…]` selector
  beside each media query. ⚠ **A root hydration failure wipes `<html>` attributes** (memory note: the white bar on a dark
  portal): set it where the theme attribute is set, and prove it survives a reload and a hydration pass on the phone.
- **Guard tests pin those CSS strings** (`public-tournament-stage1-frame-guard`, `-stage2-guard`, `-stage4-guard`,
  `account-sheet-phone-guard`). Update each deliberately to the new pair of rules. **Never loosen a pin to make it pass.**
- Set the marker's name and value once and use the same one in the shell's user-agent string.

**2b · The right door (web product).** `app/page.tsx` (about `:324`) routes only `source === 'pwa'`: signed in goes to
`getAuthDestination()`, otherwise `/discover`. The shell opens `/?source=app`, which fell through to the marketing home.
Recommended: route on **either** the `source` marker **or** the app marker in the request, so a person who opens the app
always lands in their workspace or the directory, whatever address the shell used. Crawlers and browsers never carry the
marker, so the marketing page and its SEO are unchanged. Prove: signed in as the rep coach, the app opens on the team;
signed out, on the directory.

**2c · No plans or prices through the doors a person enters by, and the guard that holds it.** Inside the app, these
must not be reachable: the marketing home, `/pricing`, the persona pages, the plan chooser at `/start`, the marketing
Navbar and Footer ("Open app", "Pricing"), and "Get started" on the sign-in page (see question 1). Recommended approach:
in the app those routes go to the app's own front door. Then add **a build-enforced guard in the style of
`tests/unit/chat-pause-guard.test.ts`**: scan the product's source for plan names, `PLAN_CONFIG` prices, `/pricing`
and the plan chooser; every hit must read the app marker or sit in a named allowlist with a regex proving what gates
it. **The allowlist names the A2 surfaces** (the admin and coaches Plan & billing pages, the plan panels, lock lines,
upgrade dialogs, the free coach portal's Premium teasers and explore catalogue, onboarding's plan step); a surface
that is in neither list fails the build. **Do not rework the A2 surfaces here.** Say in the hand-off, in words the
owner can read, exactly what a club admin can still see in the app.

**2d · Back (the shell and the web product).**
- *Web product:* the phone More sheets (`components/coaches/CoachesBottomNav.tsx`, its free-portal twin
  `CoachFreeBottomNav.tsx`, and the admin one `components/admin/kit/AdminKitBottomNav.tsx`) close only on an outside
  tap or Escape (`useDismissable`). The shared Back mechanism exists: `useBackStep` (`components/coaches/useBackStep.ts`),
  already used by `SheetFrame` and the kit dialog through `useDialogFloor`. Put the More sheets on it (or on
  `SheetFrame`). Do **not** copy the hand-rolled history code in `SettingsKit.tsx`. Walk every other phone sheet and
  window reachable from the three bars and name any that still ignores Back.
- *Shell:* the wrapper has no Back handling (Back closed the app). Add it with the App plugin (`@capacitor/app`, read its
  current page): if the page has a sheet or earlier page, go back; at the top of the stack, leave the app the way a
  well-behaved app does. Check what the page's own history does with the entry address.

**2e · The sign-in survives a quick close (the shell).** A force-stop about 15 seconds after sign-in lost the session
because the WebView had not written its cookies to disk. Fix by flushing the cookie store when the app pauses and after
sign-in (find the supported call; read the current Android and Capacitor pages). Prove: sign in, force-stop within five
seconds, reopen: still signed in.

**2f · The status bar matches the portal (the shell).** The status bar is flat grey. The product already sets a
`theme-color` per portal (root default in `app/layout.tsx`; the consumer shell, coach and admin portals change it as
you move). Recommended: the shell watches the page's `theme-color` and sets the native status bar to match, and picks
dark or light icons for the contrast. No per-portal product change. Prove it on the public site, the consumer account,
the coach portal in light and dark, and the admin portal.

### Part 3 — build, install over the test app, and run the checks

Build the WebView app per the recipe, install it **over** the existing test app (the session must survive that, as it
did before), and run these on the Pixel 9, recording **pass, fail or not run, with what you saw**, in the same table
shape as plan §9's A1 results, beside the earlier result:

- **A · looks like an app:** opens on the right screen signed in and signed out; app bottom bar; follow stars on a
  tournament that has published teams; no install prompt and no duplicate "Open app"; status bar by portal; notch and
  the gesture bar; the keyboard over a long form (Roster, Add player, both sections open); landscape and back.
- **A · no marketing:** from the app try every door in 2c, including a typed address and a tap on a link in an email
  or a sponsor link, and record where each lands.
- **B · Back:** a sheet, a window, a pushed page, the coach More sheet, the schedule's game sheet, the top of the stack.
- **B · sign-in holds:** the quick force-stop above; a force-stop a minute later; an install over the app; a second
  person after sign-out.
- **Regression:** the same pages in the **Chrome-based app** and in **Chrome itself** still behave (the marker must
  change nothing there), and on the Chrome desktop at phone width the More sheet closes on Back.
- The earlier test list's other rows (alerts, links, pay page, files, offline page, speed) are **not** this session's:
  mark them "session 2 or 3", unchanged.

### Part 4 — findings

Write what you found, in plain words, as a short results table and a list of what is still open, into the plan under §9
(a new "Session 1 results" block), and fix the recipe where it was wrong. Name anything the iPhone will need that this
session could only fix on Android.

## Facts read on 2026-12-12 (open each before relying on it)

Opened by the author of this prompt: `lib/device.ts:38-56` (`isStandalonePWA`, `useStandalonePWA`) and `:79`; `app/page.tsx`
about `:324` (`source === 'pwa'`, then `getAuthDestination()` or `/discover`); `components/coaches/CoachesBottomNav.tsx`
about `:180` (`useDismissable` is the only close for the More sheet); `components/coaches/useBackStep.ts:340`
(`useBackStep(active, onBack, address?)`).

Found by a helper, not yet opened: `app/layout.tsx` about `:74` (default `theme-color`), `:86` (the no-flash script), `:117`
(the tournament bottom bar mounted globally); `components/consumer/ConsumerNav.tsx` (tabs Home, Scores, Account while chat
is paused; the tournament variant carries `data-app-bar`); `app/(consumer)/auth/login/page.tsx` about `:316` ("Get
started"); `components/Navbar.tsx` about `:182` and `components/Footer.tsx` about `:76` ("Open app" in the marketing
chrome; this is the likely "twice"); the manifest's `start_url` `/?source=pwa` in `app/manifest.json/route.ts`; the
per-portal theme colour in `components/consumer/ConsumerThemeManager.tsx` and `components/coaches/CoachThemeColor.tsx`.
The plan and price surfaces for the guard's census: `components/billing/*` (Plan panel, upgrade gate, billing body, move and
cycle dialogs), `components/admin/tournament/PlanLockLine.tsx`, `components/admin/ExportMenu.tsx`,
`components/admin/kit/club/MembersKit.tsx` and its team-cap dialog, `components/coaches/ScopeShelf.tsx`,
`CoachExploreCatalog.tsx`, `CoachStartInterest.tsx`, the admin onboarding plan steps, and the persona and pricing pages.
Build the census yourself from the source, with the guard, and do not trust this list to be whole.

## Closing the session

1. `npm run verify:changed`; the unit tests for every file touched, including the four guard tests that pin the CSS;
   `npm run check:layout -- --changed` for the screens touched (the More sheets, the sign-in page); an offer of
   `/simplify` (a new shared marker helper and a new guard are the shape that invites it), then `/review`, and `/docs`
   if a help article describes the installed app's behaviour. One dev-server restart at hand-off (new files).
2. Hand the owner a **checkable walk he runs on the Pixel 9**, published as a page he reads on his desk screen: 20 to 50
   boxes, one action per step, exact logins (the continue prompt lists them), a Copy-summary button. Run it through
   `/design`, open it for him, and in the same reply list the **first five entries under "Queue"** in
   `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` as cleanup candidates. Say which items you proved yourself and which only he can.
3. Ask before committing. One commit per repository: the web product's (the marker, the door, the guard, Back, the
   updated pins, with the plan's results block and the board line `one-app` in
   `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`, edited by hand, never re-written whole, **replacing** the old text)
   and the app's own repo. Stage explicit paths; after each commit run `git show --stat HEAD`.
4. **No push of the web product while `dev` is diverged**; say that the staging check of these changes is owed and
   what must happen first.
5. Say plainly what the app still cannot do (alerts, the pay page, downloads, the offline page, the admin and coach
   billing pages), and write session 2's prompt only when the owner asks.

## Where to read first (official pages; check each is current)

- Capacitor: Android and the App plugin (`backButton`); the config reference for `server`, `appendUserAgent` and
  `allowMixedContent`; the Status Bar plugin; the Cookies documentation (and what flushes WebView cookies to disk).
- Android developers: `CookieManager.flush()`; `OnBackPressedCallback` and predictive back for the WebView activity;
  `adb reverse`.
- The product's own `AGENTS.md` (Next.js 16 differences) and `node_modules/next/dist/docs/` before editing a route or
  `app/page.tsx`.
