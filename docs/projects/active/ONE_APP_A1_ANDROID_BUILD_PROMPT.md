# One app — build prompt, Stage A1 (first half): prove the wrapper on an Android phone

**Paste into a fresh chat:** "Execute docs/projects/active/ONE_APP_A1_ANDROID_BUILD_PROMPT.md"

**The go:** on 2026-12-11 the owner ruled all twelve asks of the plan as recommended (plan §10; logged the same day as
four entries in `BUSINESS_DECISIONS.md`), heard the recommendation to start with the two-phone test, Android half first,
and asked for this prompt. **Pasting it is his go for this half only.** The iPhone half, the store-ready stage and every
release wait for their own prompts. Build nothing from them here.

**Plan of record, read before anything else:**
[ONE_APP_PLAN.md](ONE_APP_PLAN.md): **§10 (the rulings, binding)**, §2 (the argument), **§8 (how it ships: the options,
the Apple risk, the store rules, what the owner sets up)**, §9 Track A, §13 (risks). Then the decisions log entry
"2026-12-11 — The store app goes ahead: today's product in a native wrapper…".

**What this stage is.** A test, not a product build. It puts today's web product inside an Android app container on the
owner's own phone and finds out what works. Nothing reaches a store, a customer or production. It runs **two candidates
on the same phone**, because the choice between them is this stage's main output:

- **Candidate 1, the Chrome-based container (a Trusted Web Activity).** Chrome renders the product full screen inside an
  app. Expected to need almost no code and to keep every browser feature, the existing alerts included.
- **Candidate 2, the WebView wrapper (Capacitor-style).** This is the kind of container an iPhone must use, so running
  it on Android first is the rehearsal for the iPhone half, with no Apple account and no Mac. Expected to lose things a
  browser gives for free (alerts, downloads, wallets), and the list of what it loses is the iPhone half's to-do list.

The session **opens with a short product-manager summary before any work** (in your own words, after reading the plan
and the code), and that summary carries the questions below.

## What every session here keeps to

- **The rulings are settled** (plan §10): one codebase and no second product; one app and one listing for everyone;
  nothing of ours is sold inside the app; Canadian stores only; no text messages. A ruling the test makes impossible is
  an owner question: stop, say what you found, recommend. **Disagree out loud, and argue from what the phone and the
  code do**, not from this prompt. A helper's summary is a lead; open the lines.
- **The seller's name is ruled (Ask 9, option B, 2026-12-11):** the app starts under the owner's own name, so no
  company is needed for any account this stage or the next one opens. Nothing here is published.
- **The container's code lives outside this working copy for this stage.** Read 2026-12-11: the root `tsconfig.json`
  includes `**/*.ts` and excludes only `node_modules`; the lint config has no folder limit; `scripts/check-root-files.mjs`
  fails `verify:changed` on a top-level folder that is not on its list; the hosted build runs `pnpm install` at the root
  with a frozen lockfile; a `pnpm-workspace.yaml` is **git-ignored on purpose**, because the hosted build's pnpm stops
  on one (`.gitignore`, the pnpm note), so a workspace is not a way in; and other sessions share this tree. A container
  project dropped into it would be type-checked, linted and installed by things that should never see it. Use a sibling
  folder with its own git history. **Add nothing to the root `package.json` or lockfile.** Where the container's code
  lives for good is a closing recommendation, not a decision to take on the way.
- **Keys and signing files never enter this repo, a memory note or the conversation:** the alert service's account key,
  the app signing keystore and its passwords. Say where each is kept. The commit hook scans for secrets; do not rely on it.
- **The app's permanent ID is the owner's to confirm** (question 3). It cannot be changed after the first store upload.
- **Which product the test opens:** staging (`dev.fieldlogichq.ca`, the `dev` branch's hosted build), which shares the
  dev database. Never production. **Not the local dev server either:** the service worker, which carries alerts and the
  no-signal start, registers only in a production build (`components/ServiceWorkerRegistration.tsx`). Staging names
  itself "FieldLogicHQ (Dev)" with its own bar tint (the manifest reads the address), so that is the name the test app
  wears. Test with UAT fixture logins and name the exact ones used in the hand-off.
- **Changes to the web product allowed in this stage: one, and only if a candidate needs it** — serving Android's
  link-verification file, `/.well-known/assetlinks.json` (Part 1; Apple's file belongs to the iPhone half). No
  database change. No change to how the product sends
  alerts: the WebView candidate's alert is proved by a one-off send to the owner's own phone, not by wiring a new
  delivery path. Anything else the test shows the product needs is a **finding**, written down and not built.
- **Publishing that one change to staging means a push to `dev`.** Ask first, and respect a release freeze if one is on.
- **Look things up. Do not build from memory.** Container tooling, Android requirements and store rules change often.
  Read the current official pages before choosing a tool or a version (starting list at the end), record the versions
  you used, and say when a page contradicts this prompt.
- **Tools on this machine** (Windows 11; Git Bash and PowerShell): installing the Android build tools is several
  gigabytes; ask first (question 2). Keep paths short: this repo's long route names already strain Windows path limits.
- One shared working copy; stage explicit paths; **ask the owner before any commit or push**; no commit footer naming an
  assistant. Dev server: it is running; a new route file means one restart at hand-off (AGENTS.md).
- **Outside services:** the owner creates his own accounts and projects. Do not put his name, email or the business's
  details into any request you make.

## What people see and do differently

- Customers and staff: nothing. Nothing ships.
- The owner: a FieldLogicHQ icon on his Android phone, twice during the test (one per candidate, wearing staging's
  "(Dev)" name), opening the staging product with no browser bar. He signs in once and stays signed in, gets a test alert with the app closed, taps an
  emailed link and lands on the right screen inside the app, and opens a pay page.

## Bring to the owner first (in the product-manager summary)

Ask each as one question with a recommendation. Do not build past them on a guess.

1. **The phone.** Which Android phone and version, and can he plug it in and allow a test app to be installed?
2. **Tools.** May the Android build tools be installed on this machine (say the size you found)?
3. **The permanent ID and name.** Recommended: `com.fieldlogichq.app`, shown as "FieldLogicHQ". Say plainly that the ID
   is permanent once a store has seen it, and that the test builds may use it or a throwaway (recommended: the real one,
   so link verification and the alert project are set up once).
4. **The alert project** (Candidate 2 only). A free Google project under his own account, which he creates from your
   written steps and which gives one settings file for the app and one private key for sending. Recommended: yes, and
   the key stays on this machine outside the repo. If he would sooner not yet, Candidate 2's alert check is recorded as
   not run.
5. **The link-verification file on staging.** Candidate 1 shows a browser bar until its link file is served from the
   address it opens, and an emailed link opens the app only once that file is there. Recommended: add it, ask for one
   push to `dev`, verify on staging.
6. **Logins.** Which fixture people to use: a follower with no role, a rep coach, a club admin. Confirm the two "UAT
   Test Team" trap (the coach walk uses the rep club's team).

## The work

### Part 0 — read, verify, set up

Open every fact in "Facts read on 2026-12-11" below before building on it. Read how the product does these today: the
service worker and what it caches; the alert subscribe, send and tap paths; the session cookie and where it is
refreshed; the request handler's matcher and what it does with a path it does not know; how a pay page is opened and
where a payer returns to; the install prompts. Then read the current official guides for both candidates.

### Part 1 — Candidate 1, the Chrome-based container

Generate the app from the product's own manifest, sign it with a test key, install it on the phone over the cable.
Serve the link-verification file (question 5) so it opens with no browser bar. Run the whole test list.

### Part 2 — Candidate 2, the WebView wrapper

Build the smallest wrapper that opens the same address. **Settle first how it loads the product**: the product is
server-rendered and cannot be bundled into the app, and the wrapper's own documentation marks its "load a remote
address" setting as meant for development. Find the supported way to do this in production (or report that there is
none and what others do), because the iPhone half and the Apple review inherit the answer. Mark the wrapper's requests
so the product could tell it is inside the app (record how; do not build the product's reading of it, which belongs to
the store-ready stage). Add the alert library, print the phone's alert address in the test build, and send it one alert
from a one-off script. Run the whole test list.

### Part 3 — the test list (both candidates; record pass, fail or not run, with what you saw)

- **A. Looks like an app.** No browser bar; the launch screen; the status bar colour on the warm ground; nothing under
  the notch or the gesture bar; the back gesture closes a sheet or a window before it leaves a page, and never drops
  the person out of the app by surprise; the keyboard never covers the field being typed in. **Does the product know
  it is the app?** It decides "installed" from the browser's standalone signals (`lib/device.ts`), and by the owner's
  ruling of 2026-10-28 following a team exists only in the installed app. Report, per candidate: whether following and
  the app-only layout appear, and whether the "install the app" prompts still show inside the app.
- **B. Sign-in holds.** Sign in, the two-step code included. Still signed in after closing the app, after a force
  stop, after a restart of the phone, the next day, and after installing a newer build over it. Sign out works. A
  second person can sign in after the first signs out. **Emailed sign-in links:** ask for a password reset from inside
  the app, then tap the emailed link; do the same with a staff invite and a family join link. The link's code can only
  be finished in the browser storage that asked for it (`app/(consumer)/auth/callback/page.tsx`), so say for each
  candidate where the link opens and whether the person ends up signed in.
- **C. Alerts.** Candidate 1: turn alerts on in the product's own settings, run its "Test this device" check, then
  cause a real alert; each arrives with the app closed, and a tap opens the right screen **inside the app**. Candidate
  2: report what the product's alert settings show when the browser feature is missing; the script-sent alert arrives
  with the app closed and a tap opens the right screen. Note the Android permission prompt and when it appears. The
  plan folds [PUSH_DELIVERY_TEST_PLAN.md](PUSH_DELIVERY_TEST_PLAN.md) into this stage (plan §12): read it first, run
  its Android steps as part of this check, and say which of its steps stay open for the iPhone half or production.
- **D. Links.** An emailed link to a tournament page, to a coach's team and to a pay page opens the app at that screen
  when the app is installed, and the browser when it is not. A link to a club's own web address: report what happens
  and recommend. A link out of the product (a sponsor, directions) leaves to the browser and Back returns.
- **E. The pay page.** Open a test-mode pay link. Does Stripe's page open, does a wallet button appear, does a card
  payment complete, and does the payer come back into the app on the right page? For Candidate 2 try it inside the
  wrapper and in a browser tab over the app, and recommend one.
- **F. Files and the device.** Download a PDF and a spreadsheet export and open them; subscribe to a calendar feed;
  add a photo from the gallery and from the camera; copy, share and print; phone, email and directions links.
- **G. No signal.** Start the app in airplane mode: what shows, and is it ours? Lose signal mid-use and get it back.
- **H. The bars.** The follower bar, the coach's bottom bar and More sheet, the admin's phone bar: fixed where they
  should be, with the keyboard up, in both orientations, through long lists and sheets.
- **I. A web release reaches the app.** Show that a change published to staging appears in the installed app with no
  new app build, and that nothing in the container pins an old copy.
- **J. Speed.** Time from tap to a usable screen, cold and warm, beside the installed web app on the same phone.
- **K. What stays on the phone.** After sign-out, and after removing the app: what each candidate leaves behind (the
  session, the service worker's saved pages, downloaded files). Hold it against the rule that a signed-in person's
  pages are never kept on the device ([INSTALLED_APP_PRIVATE_COPIES_PLAN.md](../archive/INSTALLED_APP_PRIVATE_COPIES_PLAN.md)).
  The plan gives this stage the question of keeping a signed-in person's next two days for use at a field with no
  signal (plan §7, idea 13; §13, risk 9): bring a recommendation for the owner and `/legal`. Do not build it.

**What this half cannot answer, say so in the hand-off:** whether Apple accepts the app; whether alerts arrive on an
iPhone; how an iPhone's wrapper keeps a session; Apple Pay.

### Part 4 — findings and recommendation

One table, the test list down the side and the two candidates across. Then: which container Android should use and
why; what the iPhone half must cover, taken from Candidate 2's failures; every product gap found, one line each with
the stage it belongs to (store-ready, or a release), none built; the versions and the steps that worked.

## Facts read on 2026-12-11 (open each before relying on it)

**Opened and confirmed that day:**

- **One app per address.** The manifest is `app/manifest.json/route.ts`: `id` and `scope` `/`, `start_url`
  `/?source=pwa`, `display` standalone; on a `dev.` address it names itself "FieldLogicHQ (Dev)".
- **The service worker** is `public/sw.js` (cache version `v16` that day), registered only in a production build. It
  keeps a small set of start-up files, last-good public tournament pages and anonymous public data, and never a
  signed-in page. It shows an arriving alert and, on a tap, opens the alert's own link (the payload's `link`).
- **Browser alerts** are on only where the browser has a service worker, push and notifications (`isPushSupported`
  in `lib/push-client.ts`); a WebView is expected to have none of the three working, which is Candidate 2's first
  finding to confirm. Three settings carry them: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_EMAIL`
  (`amplify.yml`). The product's own check is the "Test this device" control
  (`components/notifications/PushDeviceTester.tsx`).
- **Who gets a phone alert today.** Families get none, a deliberate hole until delivery is proved on real phones (the
  header of `lib/family-notify.ts`). Followers' alerts pass a plan check (`fanPushContext` in `lib/fan-notify.ts`), so
  test a follower on an event whose organizer has Tournament Plus. The ruling that a moved or cancelled game alerts
  followers on every plan (Ask 7) is decided and not built; do not build it here.
- **The request handler (`proxy.ts`) does not run on most paths of our own addresses.** Its matcher lists the admin,
  coach, sign-in, account and API paths; a catch-all entry applies only to an address that is **not** ours (a club's
  own web address). So a request for `/.well-known/assetlinks.json` on staging never reaches it.
- **No `.well-known` file or route exists**, and `.well-known` is not among the names that can never be a club's
  address (`lib/reserved-slugs.ts`). **Trap:** with no route of its own, that path falls to the page for a club
  called ".well-known". Find out what it returns today (expected: a not-found page, after a look-up for that club)
  before choosing between a file under `public/` and a route. The file must answer with no session, as JSON.
- **Link verification is per address.** The test verifies `dev.fieldlogichq.ca`; the store build verifies the real
  address; a club's own address is a third question, and there the handler rewrites the path into the club's space
  (test list D). Check whether staging asks a visitor for a password before relying on a check made from outside.
- **An emailed sign-in link is finished by a code exchange in the browser that asked for it**
  (`app/(consumer)/auth/callback/page.tsx`), which is why test list B tries one inside each candidate.
- **"Installed" is read from the browser's standalone signals** (`isStandalonePWA` in `lib/device.ts`; the same test
  hides the install prompt in `components/InstallAppPrompt.tsx`).
- **A pay page is Stripe's hosted page, reached by leaving our page whole** (`window.location.assign` in
  `components/public/TeamPayContent.tsx`, `LeaguePayBlock.tsx`, `SponsorDealContent.tsx`, `ClubEventSignupForm.tsx`),
  with no embedded form and no new tab.
- **The hosted build** is `amplify.yml`: `pnpm install` at the root, then the build. Staging is the `dev` branch.
- The plan's own list of what this stage settles is §8.2, "Technical points for the spike to settle". Every point on
  it needs an answer or a "not answered on Android, and why" in the findings.

**Reported by a helper's census the same day and NOT opened (leads, with rough counts):**

- No cookie options are set on the session, so the library's defaults apply (host-only, lax, long-lived); how long a
  person really stays signed in is a Supabase project setting that is not in the repo.
- Our bare address redirects to `www` (`next.config.ts`), so the store build's link file must answer on `www`.
- The payer returns to our page with `?paid=` or `?left=1` (`lib/stripe-connect.ts`, the pay routes).
- Things a WebView handles differently from a browser, each a line for the findings table: downloads built in the
  page (about 13 files, `lib/export/`) and served as attachments (about 15 routes); file pickers (about 23, none asks
  for the camera); calendar subscribe links (`lib/calendar-subscribe.ts`); email, phone and map links; one share call
  (`lib/share-card.ts`); copy to clipboard (about 26 files); print (3 screens); links and windows that open a new tab
  (about 70 files, 6 `window.open` calls, one of them the club's Stripe payouts card). No camera, scanner or location
  use was found.
- Sign-out removes this device's alert subscription before the session ends (`lib/auth.ts`).
- An archived plan already said "Android first, the Chrome-based container, which hands alerts to the existing web
  push" (`docs/projects/archive/UNIFIED_APP_CONSUMER_LAYER_PLAN.md`, Phase 6). It is reference, not authority.

## Closing the stage

1. Write the findings (Part 4) into the plan as "A1 results, Android" under §9, and the steps that worked into a new
   living reference, `docs/agents/ops/ONE_APP_CONTAINER_RECIPE.md`.
2. Hand the owner a **checkable walk he runs on the phone**, published as a page he reads on his desk screen: 20 to 50
   boxes, one action per step, the exact logins, a Copy-summary button. Run it through `/design`, open it for him, and
   list five cleanup candidates in the same reply. Say plainly which items you proved yourself and which only he can.
3. True the records that disagree about whether alerts arrive on a real phone (plan §4, "Records that disagree") with
   what this phone showed. A line in the decisions log changes only through `/strategy`.
4. If the web product changed (the link-verification route): `npm run verify:changed`, the unit tests for the files
   touched, an offer of `/review`, and one dev server restart. Otherwise say that no product code changed.
5. List what the app would collect from a person's phone as tested (for the store privacy forms), as an input to the
   `/legal` read in the plan's first stage. Nothing is collected from anyone but the owner in this stage.
6. Ask before committing. In the same commit as the work: the plan's results section, and the project's board line
   (`one-app` in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`, edited by hand, never re-written whole).
7. Write the iPhone-half prompt, and say what the owner must have in place first (an Apple developer account in
   his own name, which is what Ask 9 ruled, and a Mac or a build service).

## Where to read first (official pages; check each is current)

- Android's guide to Trusted Web Activities, and its link-verification (Digital Asset Links) guide.
- The command-line tool Google publishes for packaging a web app this way, and its requirements.
- The WebView wrapper's configuration reference (how it loads content, what it allows the view to navigate to, what
  it shows on an error) and its alerts guide.
- Chrome's page on payments inside a WebView, and Google's on its wallet in a WebView. Read 2026-12-11: the wallet is
  off in a WebView unless the app turns it on, and needs recent versions of the WebView and of Google's services.
- Stripe's guidance on opening its hosted pay page from inside an app.
- Android's notification permission (Android 13 and later).
