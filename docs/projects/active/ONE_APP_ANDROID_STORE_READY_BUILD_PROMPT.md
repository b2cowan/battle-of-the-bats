# One app — Android, store-ready (Stage A2's Android remainder)

Two sessions, in this order. Each is its own go and its own fresh chat.

- **Session A, the app itself:** "Execute Session A of docs/projects/active/ONE_APP_ANDROID_STORE_READY_BUILD_PROMPT.md"
- **Session B, the store front:** "Execute Session B of docs/projects/active/ONE_APP_ANDROID_STORE_READY_BUILD_PROMPT.md"

**The go:** the owner asked for this brief on 2026-12-16, after session 3's walk passed (27 of 27). Pasting a session's
line is his go for that session only. The iPhone half, the Today and Inbox screens (R1) and every release wait for their
own prompts.

**⚖ Owner, 2026-12-16:** Google's 14-day closed test starts when he feels the app is ready. No date, no hurry: finish
things properly.

**Read first:** [ONE_APP_PLAN.md](ONE_APP_PLAN.md) §8.3 and §8.4 (store rules), §9 (the three Android results), §10
(rulings, binding); `docs/agents/ops/ONE_APP_CONTAINER_RECIPE.md`; the legal A0 read
(`docs/agents/legal/APP_STORE_DUTIES_STAGE_A0.md`).

**The owner's own steps** are on the tick-off page [ONE_APP_STORE_OWNER_STEPS.html](ONE_APP_STORE_OWNER_STEPS.html)
(<https://claude.ai/artifact/XaKNFns5M573JdNgyJ1gzb>). Its store alert files land in `C:\flhq-keys` as
`google-services-store.json` and a new service-account key, beside the test ones: check they are there before wiring them.
His paste-back gives this brief its inputs: the permanent app ID, the store name, the icon ruling, the state of the Play
account, the store Firebase project and the tester count. **Ask for the paste-back if it isn't in the chat; do not guess
an ID, a name or an icon.**

## What every session here keeps to

- Rulings are settled: one WebView shell for both stores; nothing of ours is sold in the app; Canadian stores only; the
  pay page opens in the phone's secure tab and returns on our main address.
- Argue from what the phone and the code do. Open the lines behind any summary, this brief's included.
- Keys and signing files live only in `C:\flhq-keys`. Never in a repository, memory or the conversation. Never `bash -x`
  a build. Never print a key file.
- No production rows holding a person's information (owner 2026-11-18): counts and schema only.
- One shared working copy: stage explicit paths; ask before any commit or push; no assistant footer; stay on `dev`.
- **Push the app shell's repository** (`C:\flhq-app`, private) when its commits are made, on the owner's yes: on
  2026-12-16 builds 6 and 7 existed only on this computer.

## Session A — the app itself

**What the owner sees after it:** an app with its real name, icon and opening screen that opens the live site, sends a
real alert from the live site, and is ready to upload to Google.

0. **Count first, read only:** how many real organizations production holds. It decides the Data Terms' 30-day notice
   for Google Firebase (`DATA_TERMS_STORE_APP.md`, "Notice to organizations"). Above zero: put the ruling to the owner and,
   if he sends the notice, its date goes on the board, because no alert may flow through Firebase for those people for
   30 days. Zero: record the count and date.
1. **Identity:** the permanent app ID `com.fieldlogichq.app` (kept for the store since A1; it cannot change after the
   first upload); the name and icon the owner picked; an opening screen to match, `/design` on both. Version and build numbers that only go up.
2. **Live address:** the store build opens `https://www.fieldlogichq.ca` and claims that host for links. Keep a staging
   build for walking (the test ID may stay beside the store one). Never leave the local address in a committed config.
3. **Signing and upload:** a store signing key made once, kept in `C:\flhq-keys`, with the owner told to copy it and its
   password to his password manager; Google's app signing; the file Google asks for (read Google's current page: an app
   bundle, not the test APK). Then the link file on the main address lists the right certificate, including the one
   Google signs with (`lib/android-app-links.ts`).
4. **Lock down the test switches:** the localhost security file, web debugging, `allowBackup`, opened links written to the
   log, and file sharing narrowed to the hand-over folder (no external storage).
5. **Alerts from the hosted site.** `amplify.yml` does not pass the sending key to the running site (checked 2026-12-16), so
   setting it in the hosting console does nothing today. The key is a multi-line file: pass it in a form that survives a
   one-line environment file, and have the reader accept it. `amplify.yml` is a shared build file: its own commit, the
   message saying what changes. **This brief's go covers that one change.** Then walk the owner through setting the value
   himself (staging first); never handle its contents in the conversation.
6. **Loose ends, fix and walk:** the bank-debit return page saying "Your sign-up is paid" while the payment is clearing;
   the payouts link still read out as "opens in a new tab"; Back from the offline page closing the app (2 of 5 once);
   the windows that ignore Back (plan §9, session 1's open list); the plan-name build check not covering the wording
   files in `lib/`.
7. **Try what was never tried on the phone:** team, house-league and sponsor pay; camera and file pickers on upload
   fields; phone-number links; an emailed link opening the app; an old installed web app not taking the store app's
   alerts. Also the phone check owed from the Back fix (ledger §685).

**Close:** tests, typecheck, `npm run check:layout -- --changed` on screens touched, `/legal` for any new permission or
new data leaving the phone, offer `/simplify` then `/review`; a tick-off walk (20 to 50 boxes, one action each, exact
logins, Copy-summary button, `/design`, opened for him, with the cleanup candidates); plan §9 "Store-ready A results";
the recipe; the board line; ask before committing.

## Session B — the store front

**Needs:** Session A done, the Play account open.

0. **The words are drafted** on the owner steps page (listing; privacy, Data Terms and supplier row, rebased on the
   2026-12-16 texts). The files in `docs/agents/legal/drafts/` are older: bring them up to what he approved. Carry too:
   his answer on Google's "Contains ads"; the lawyer flag that Google may use alert data to improve Firebase even with
   sharing off, against Data Terms §6; and, optional, a Data Terms §10 line on a person closing their own account.
1. **Listing:** name, short and full description and screenshot captions (`/marketing`; screenshots taken from the store
   build, `/design`); the 512 px icon and Google's feature graphic. The owner approves the pictures on a page.
2. **Google's forms:** data safety, target audience (18+, ruled), content rating, and any health or financial
   declaration. Re-read `drafts/STORE_FORMS_ANSWER_SHEET.md` against the build first. **Stop and ask** if a declaration
   would force an organization account (it collides with listing under the owner's own name, Ask 9).
3. **Reviewer logins:** a way for Google to sign in on the live site. It needs a demonstration organization on
   production: propose it, the owner rules, nothing is created on production without his yes.
4. **Words to publish:** the privacy, Data Terms and supplier-list additions naming the app and Google's alert service,
   rebased on the versions live that day (`/legal`), the owner approving the sentences; they ship with a release.
5. **The closed test:** a checklist for the owner to add testers and start the 14 days when he says the app is ready.

**Close:** as Session A, then name what Google still needs before a public release.

## Open with the owner, not to be built past

- Whether the first **public** Android release needs the Today and Inbox screens (R1 calls itself the first store
  release). Recommended: run the closed test without them; they arrive through the live site without a new upload.
  Decide before going public.
- **Ruled 2026-12-19 (the plan's §9, "Track C rulings", L1):** Track C's first two stages, "One frame" and "Behaves like
  an app", come before the first **public** release. They can run while these sessions, the owner's store steps and the
  14-day test are under way, and they reach phones through the live site. They are not part of either session here.
- **Gaps found on 2026-12-19, none ruled** (the plan's §9, "Store path: gaps found"): Google's production access
  application after the 14-day test and the tester feedback it asks for; Release 1 on the live site before testers open
  the store build; a "you must update" switch; the adaptive icon; crash reports; the trader declaration (a `/legal`
  question first); "Contains ads"; the stale deletion answer on the store forms sheet. A session reads that section
  before its step 0 and asks the owner about any gap its steps touch. It does not build one unasked.
