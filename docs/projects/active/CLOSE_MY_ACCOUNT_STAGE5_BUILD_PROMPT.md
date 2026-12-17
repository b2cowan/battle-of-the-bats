# Close my account — Stage 5: the public request page and the emailed link (the close Google needs)

Written 2026-12-15 for a fresh session. Plan of record: [CLOSE_MY_ACCOUNT_PLAN.md](../archive/CLOSE_MY_ACCOUNT_PLAN.md). Read §2 (the
rulings), §8 (the 14 days), **§9.4 (the public request page)**, §9.5 (the emails), §10 test 8 (no-tell) and test 11 (a closed
account is sent nothing), §11 (/legal (f): the retention line), §12 and its D1 to D5 rulings, the §13 Stage 4 line (what Stage 4
already built, and its /review, /legal and /accounting notes), and in §16: ask 6 (a code or a backup code), ask 8 (the link lives
1 hour) and the line that the public page must not close a banned account. PM brief:
[CLOSE_MY_ACCOUNT_PM_BRIEF.md](../archive/CLOSE_MY_ACCOUNT_PM_BRIEF.md).

**The approved drawing:** [Close my account · drawing brief](https://claude.ai/artifact/F6TcVYaNjU9LHhDSnjXtkr) (source
[CLOSE_MY_ACCOUNT_DRAWING_BRIEF.html](CLOSE_MY_ACCOUNT_DRAWING_BRIEF.html)). Stage 5 builds frames **10** (the request page),
**11** (check your email) and **12a, 12b, 12c** (the confirm page: plain, with a two-step code, a club's only owner), plus **the
request email**, which the drawing does not show. Frame 9 (the reopen page) and email 13a (closed, with the undo link) were
built in Stage 4. **Email 13b (the day-14 note) is Stage 6's**, with the nightly wipe; the §13 Stage 5 line that names it is stale
(fix it while you are there).

Commits so far: Stage 1 `a85d042da`, Stage 2 `a60e722b0`, Stage 3 A and D `c33ec54a3`, Stage 3 B and C `20d6f707d`, S3-6 to
S3-8 `05eb78386`, **Stage 4 `41514a18c`** and its follow-up `05d1f652e` (the owners' "renews again" email). Copy their shapes.

## What the code already says (verified 2026-12-15; open the lines before you build on them)
- **The engine takes a web close already.** `ClosedVia = 'app' | 'web_request'` (`lib/account-close.ts`), and
  `closeAccountNow(userId, 'web_request', CLOSE_EMAILS)` (`lib/account-close-server.ts`). It refuses a club's only owner with
  `clubs` and `waysOut`. ⚠ **It does not refuse a banned account** (a support ban): §16 says the public page must not close one,
  or the undo would lift the ban. Check it in the route (`accountIsReachable`, as forgot-password does) or in the engine, and
  test it.
- **The in-app close is the model.** `POST /api/account/close` (proof, then the engine, then sign-out, then the plan lines), the
  screen's one server read `readCloseScreen` (`lib/account-close-screen-server.ts`: what ends, what stays, the paid team's plan
  rows, plans on their card), the words in `lib/account-close-words.ts`, frame 8's closed screen. Reuse them; the confirm page
  shows the same lists ("screen 2's lists in olive cards", the drawing) and a paid team's owner sees 6b's plan rows.
- **The no-tell precedent is forgot-password.** `app/api/auth/forgot-password/route.ts`: three limiters (per IP 10 per 15 min, per
  address 3 per hour, global 60 per 5 min), `holdUntilFloor` (`lib/no-tell-floor.ts`, a 2-second floor), the same answer whether
  or not the address has an account, a banned account sent nothing, and the emailed link **wrapped in our own confirm page** so a
  mail scanner that opens links changes nothing (`/auth/reset-confirm?link=…`, which follows the sign-in service's own link only
  on a press). ⚠ `lib/rate-limit.ts` counts per server instance: the global limiter is the real ceiling. No captcha (§9.4).
- **The page pattern** is the reopen page: `app/(consumer)/auth/reopen/` (force-dynamic, noindex; `StartColumn`, `StartHead`,
  `accountForm`, `StartFoot legal`). Frame 10 borrows forgot-password's page (`EmailField`, the lime Send, the sent state).
- ⚠ **A two-step code cannot be checked without a session today.** `verifyAuthenticatorCode` (`lib/two-step-codes.ts`) needs a
  signed-in client (the sign-in service's own code check); `redeemBackupCode` needs a session id. That is Step 1's ask.

## Step 1 — owner asks before code (put them in chat, flexible option recommended, per AGENCY_RULES 2026-12-07)
1. **How the emailed link proves it is them, and where the two-step code fits.**
   - *Recommended:* the link works like the password-reset link. It is the sign-in service's own one-time link (1 hour; check the
     project's link lifetime and say what it is), wrapped in our scanner-safe page. Pressing it signs the person in for this
     purpose and lands them on the confirm page; a person with two-step types their code there through the shipped sign-in code
     step (or a backup code; "lost them" points to support's 24-hour reset). The close then runs through the same proof as the
     app (`requireFreshCode`) with `via = 'web_request'`. No new table. Trade-off: pressing **Keep my account** leaves them signed
     in, exactly as a reset link does; say so to the owner.
   - *Alternative:* our own one-hour link (a new table, migration 651, a `/dba` call, dev only), no session. Then the two-step
     account can only use a backup code (an authenticator code needs a session), which contradicts ask 6 for most people.
2. **The request email's words** (undrawn). Draft them through `/marketing` and show the owner before building: subject, one line
   of what it is, the button, the 1-hour life, "if this wasn't you, ignore it: nothing changes", the support address. A service
   message (no offer). A new email kind (`account_close_request`), story or not as the owner says.
3. **The page address.** *Recommended:* `/auth/close-account` (public, beside the other sign-in pages; a top-level path would sit
   in the clubs' address space). Store listings will link to it.

Record each ruling in §16 and the PM brief before building it.

## Step 2 — build Stage 5 to the drawing and the rulings
- **Frame 10, the request page.** One email field, the lime "Send me a link", "What happens next" (the §9.4 text), the retention
  line with the Privacy link (/legal (f)). ⚠ Fix the drawn foot: the in-app door is **Account › Sign-in & security › Close
  account** (ruling 5), not "Account, then Close account".
- **The request route.** Same answer, same status, same timing for every address (test 8); the three limiters and the floor; a
  banned or unknown address sent nothing; the send awaited (Amplify drops an un-awaited one).
- **Frame 11, check your email.** "If an account exists for {email}…", 1 hour, the spam folder; "Use a different email" and
  "Back to home" as drawn.
- **Frame 12, the confirm page.** Nothing happens on opening it; only the press acts. 12a the lists and the 14-day undo line
  (Close white, Keep lime, D1); 12b the code field and the lost-codes line; 12c a club's only owner: the warning and one **Sign
  in** button (handing over needs the app). After a close, frame 8's closed screen (Back to sign in), and email 13a goes as in
  the app.
- Words in `lib/account-close-words.ts` beside the others, through `/marketing`; no price or plan name anywhere (test 10).
- Layout: add each new screen to `scripts/layout-screens.mjs` (session `anon` for 10 and 11; the confirm page as far as a
  fixture allows), then `npm run check:layout -- --only=<them>` (never `--changed`: the dev server is shared).

## Checks and reviews (before hand-off)
- Unit tests: a no-tell test beside `tests/unit/sign-in-words-and-no-tell-guard.test.ts` (test 8: words, status and timing the
  same); the banned-account refusal; the engine with `web_request`. Guards the new files will trip; run them, don't guess:
  `account-close-senders` (a file that finds a user by email must ask `accountIsReachable` or be on REVIEWED),
  `legal-acceptance-doors` (`generateLink` → `NOT_A_DOOR`), `legal-links-surfaces-guard` (FOOT_DOORS for each `StartFoot
  legal`), `support-console-stage5-guard` (the logged-kinds count, 69 today), `request-path-sends-awaited-guard`,
  `two-step-part2` (FRESH_CODE_DOORS), `workspace-flip-guard`, `possessive-guard`.
- `npm run typecheck` (8 GB heap: `NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit`), `npm run verify:changed`,
  `npm run lint:focused -- <files>`, `npm run check:spelling`.
- `/design` against frames 10 to 12, then `/review` (high-risk: a public, unauthenticated door that closes accounts; no-tell;
  rate limits; two-step), then **`/legal`** (the request email, the retention line, the no-tell answer) and `/accounting` only if
  the plan lines' words change. Offer `/docs` (help is Stage 7's; say so).
- Plan: tick the §13 Stage 5 line with what was built (and move 13b to Stage 6's line; Stage 6's migration is the next free number
  then, not `643`), the Step 1 rulings in §16, the PM brief, the board's close-my-account line (targeted replace, never
  re-stringify; `next` ≤200 characters, others ≤400), and add Stage 5's screens to the Stage 7 walk list.

## Standing rules
- ⚠ **Release condition (Stage 4 /legal MUST):** Stage 6's wipe ships with or before Stages 4 and 5; their words say what it
  deletes. Nothing here goes to production.
- Production data: counts and schema only, never rows that hold a person's information (AGENCY_RULES 2026-11-18).
- Any migration is a `/dba` call, **dev only**.
- No commit without the owner's yes: ask once, at the end, naming the files. Explicit pathspecs; re-check the branch is `dev`;
  `git show --stat HEAD` after. Other sessions' files sit uncommitted in this working copy — never stage them; in a shared file
  (the board, the data dictionary, `MANUAL_PROD_STEPS.json`, the indexes) stage only your own lines. No co-author footer.
- Pushing: check for a release freeze (AGENCY_RULES 2026-12-09) and ask; push only on the owner's yes.
- The dev server: leave it running; this adds files, so say a restart is needed before the owner tries it. On dev the undo link
  is written to the server log (Stage 4), so a walk can reopen.
- Speak to the owner in product-owner language.
