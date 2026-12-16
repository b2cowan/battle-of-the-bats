# One app — Android session 3: paying, files and no connection

**Paste into a fresh chat:** "Execute docs/projects/active/ONE_APP_ANDROID_S3_BUILD_PROMPT.md"

**The go:** the owner asked for this prompt on 2026-12-16, after session 2's walk passed (39 of 39) and its review fixes
were committed. **Pasting it is his go for this session only.** The store-ready items (icons, listing, forms, reviewer
accounts, signing), "close my account" going to production, the iPhone half and every release wait for their own
prompts.

**⚖ Owner, 2026-12-16:** Google's 14-day closed test **starts when he feels the app is ready**. There is no hurry and no
date: finish things properly rather than cutting scope to start the clock.

**Plan of record, read first:** [ONE_APP_PLAN.md](ONE_APP_PLAN.md): §9 "A1 results, Android" (the pay page, files and
offline rows), "Session 1 results" and "Session 2 results" (what is still open), §10 (rulings, binding), §8.3 (store
rules). Then `docs/agents/ops/ONE_APP_CONTAINER_RECIPE.md` (build, sign, install, probe).

**What this session delivers.** In the app today a person cannot be trusted to pay (Stripe's page loads inside the app's
own web view), cannot get a file (a roster PDF fails silently), and with no connection sees a plain unbranded page. After
this session: **paying opens in the phone's secure browser tab and comes back into the app; every download, share and
upload either works or is honestly not offered; and "no connection" looks like us.**

The session **opens with a short product-manager summary** in your own words, after reading the plan and the code, with
the questions below. Do not build past them on a guess.

## What every session here keeps to

- Rulings are settled: one WebView shell for both stores; nothing of ours is sold in the app; Canadian stores only; the
  pay page opens in a Custom Tab and returns on our main address (2026-12-12); plan as a fact, no link (2026-12-14).
  If the work makes one impossible, stop and say so.
- **Argue from what the phone and the code do.** A helper's summary is a lead; open the lines. Read current official
  Capacitor and Android pages; record versions.
- **Not the iPhone's session.** Prefer cross-platform plugins (the iPhone half needs the same pay page and file paths);
  say in the hand-off what Android-only code was written.
- **Change one seam, not forty screens.** One web helper for "leave for Stripe", one for "hand the person a file". A
  browser and the installed web app behave exactly as today.
- Keys and signing files never enter a repo, memory or the conversation (`C:\flhq-keys`). Never `bash -x` a build.
- No production rows holding a person's information (owner 2026-11-18).
- One shared working copy, often with other sessions' files: stage explicit paths; **ask before any commit or push**; no
  commit footer naming an assistant; check you are on `dev`.
- The phone (Pixel 9) must be unlocked for any adb check: ask, and ask him to keep it awake. Never tap the autofill's
  real saved cards; use Stripe test cards.

## Part 0: put the ground right first

1. **The committed app config points at this computer** (`cap/capacitor.config.json` in `C:\flhq-app` is
   `http://localhost:3000`, committed with shell build 6). The staging address belongs there; the local one belongs only
   in `capacitor.config.local.json` (`build-apks.sh cap-local` swaps it in). Fix, and check the script restores it.
2. **Session 2's and later commits are not pushed.** Staging testing needs a push: ask him. Staging now serves the app
   link file (`/.well-known/assetlinks.json`, seen 2026-12-16; `www` does not yet), so **re-verify the link on the
   phone** (`adb shell pm get-app-links`), which was never verified before.
3. **Short phone checks owed from the 2026-12-16 changes** (not walked): "Sign out" on a computer leaves the phone signed
   in and alerted; "Sign out everywhere else" stops it; a house-league sign-up alert names nobody; a schedule change
   lands under "Your team and club". Put them in this session's walk.

## What people see and do differently

- **Paying** (team fee, house league fee, event sign-up, sponsorship): Stripe opens in a secure tab over the app, with
  its own address bar, and the phone's wallet and saved cards available. After paying, or closing the tab, they are back
  in the app and the page shows the true state.
- **Files:** a PDF, spreadsheet, calendar file, receipt or template opens Android's share sheet or saves to the phone.
  Nothing fails silently. Anything that cannot work in the app is not offered there.
- **No connection:** our own branded page with "Try again", on a cold start and mid-use.
- **A browser:** nothing changes.

## Questions to bring to the owner first

1. **Where a downloaded file goes.** Recommended: Android's share sheet (save, send, open), which the iPhone will also
   use. Alternative: save straight to Downloads with a "Saved" line.
2. **Print buttons.** The app's web view has no print of its own. Recommended: where a PDF already exists, offer that in
   the app; where only printing exists, hide the button in the app and say nothing.
3. **Club payout setup and Stripe's dashboard** (admins; these need a signed-in return, and the secure tab does not share
   the app's sign-in). Recommended: open them in the secure tab, and refresh the app's page when the tab closes. Check on
   the phone what the admin actually sees on return before recommending anything else.
4. **"Plans you pay for" offers "Invoices and card", which opens Stripe's billing portal inside the app.** Recommended:
   keep the facts, hide that button in the app (it fits the 2026-12-14 "a fact, no link" ruling), and extend the build
   check so it cannot come back. Confirm first; `/legal` reads the store rule if unsure.

## The work

### Part 1: the pay page
- Every hand-off is a `window.location.assign(url)` from a JSON answer, with no shared client helper. Read each before
  changing: team fee (`components/public/TeamPayContent.tsx` ~:170), house league (`LeaguePayBlock.tsx` ~:101), event
  sign-up (`ClubEventSignupForm.tsx` ~:142), sponsorship (`SponsorDealContent.tsx` ~:226, ~:554), and the club payout
  doors (`PayoutsCard.tsx`, `money/PayoutsList.tsx`, `DisputeBlock.tsx`, some of which open a blank tab first). Grep for
  more: another session is building online payments (Stage 5) in the same code. Build on its server seams
  (`lib/pay-return.ts`, `lib/stripe-page-close.ts`, `lib/club-takes-payments.ts`); do not fork them.
- Add `@capacitor/browser` (Custom Tabs); **remove `checkout.stripe.com` from `allowNavigation`** (it gives Stripe's page
  the whole app bridge, a known open finding).
- The return: `?paid=` / `?left=1` on our address, opened by a verified app link. `MainActivity.openFromIntent` accepts
  only the server address's own host, and a localhost build cannot take an app link, so prove the return on staging.
- **Closing the tab without finishing** must leave a page that rechecks, never one stuck on "opening". Test: paid, left,
  closed with Back, app killed while Stripe is open, a bank debit still pending.

### Part 2: files, sharing and uploads
- Seams that exist: `downloadCSVBlob` (`lib/export/csv.ts`), `downloadXLSX` (`lib/export/xlsx.ts`), `downloadPDF`
  (`lib/export/pdf.ts`), `downloadICSFromInstants`. About 90 call sites use them; some PDFs call jsPDF `.save` directly,
  and there are one-off blob anchors (backup codes, family record window, document pages, share card). Put the app branch
  in the seams and move the strays onto them; add a guard test so a new blob anchor or `.save` fails.
- Server attachment links (templates, exports, event receipt, club rules PDF) and signed `target="_blank"` document
  links: find out on the phone which ones do nothing. A shell download listener needs the sign-in cookie; decide from
  what you see.
- Also prove or fix: share, copy, camera and document pickers on the upload fields (add `CAMERA` only if a picker needs
  it), `tel:`, and "add to calendar" (not completed in the web view in A1).

### Part 3: no connection
- The shell shows `cap\www\offline.html` (plain, no mark). The product's `public/offline.html` is branded. Make the
  shell's page ours (`/design` on it, `/marketing` for the words; self-contained, no network). Then find out on staging
  what the service worker does inside the web view mid-use (the dev server runs without it), and check the v5 Back and
  "Try again" behaviour, which was never checked on the phone.
- An offline "next game" screen is **not** this session (A2 and later; an Apple argument, plan §8.2).

### Part 4: build, install, prove
`bash C:/flhq-app/build-apks.sh cap-local` for local work, `cap` for staging; bump the shell version; `adb install -r`;
`bash C:/flhq-app/phone-link.sh` for the link. Probes are in the recipe. Logins and the standard password: ledger §674.

## Closing the session

1. `npm run verify:changed`; tests for every file touched; `npm run typecheck`; `npm run check:layout -- --changed` on the
   screens touched; `/legal` (a new permission or new data leaving the phone changes the store forms and the privacy
   draft); `/accounting` only if what we charge or collect changes; offer `/simplify`, then `/review`, then `/docs` (the
   plan-out rule applies to app words).
2. A **checkable walk for the Pixel 9**, 20 to 50 boxes, one action each, exact logins, Copy-summary button, run through
   `/design`, opened for him, with the first five cleanup candidates from `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`.
   Say which items you proved and which only he can.
3. Write "Session 3 results" into plan §9, fix the recipe where it was wrong, replace the board line `one-app`.
4. Ask before committing: one commit per repository (web, app shell).
5. **Name what still stands between the app and the closed test** (close my account on production; the privacy, Data
   Terms and supplier-list version; the store Firebase project and terms; icons and splash, which are still the
   framework's defaults; app id, store key and the `www` link file; listing words and pictures; data safety and target
   audience forms; reviewer accounts; the test-only switches: localhost security config, web debugging, `allowBackup`,
   the logged links). That list is the next session's prompt, written only when he asks.

## Where the facts came from

Gathered 2026-12-16 by a helper reading both repositories; the config address and the billing button were opened by the
author. Everything else: open before relying on it.
