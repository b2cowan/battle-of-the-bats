# One App A2 · Help in the app — hide the buying instructions, keep the plan facts

Written 2026-12-14 for a fresh session. Plan of record: [ONE_APP_PLAN.md](ONE_APP_PLAN.md) §9 "Still open" item 1 (A2) — the
"help articles name plans" census was owed there. Walk it comes out of: [ONE_APP_A2_PLANS_OUT_WALK.html](ONE_APP_A2_PLANS_OUT_WALK.html)
(ledger §674, owner call 1). Prior prompt: [ONE_APP_A2_CLEANUP_AND_STAGING_PROMPT.md](ONE_APP_A2_CLEANUP_AND_STAGING_PROMPT.md).

## The ruling (owner, 2026-12-14, walk call 1 — record it as ruled)

**Hide the buying instructions in the app; keep the plan facts.** Inside the store app nothing shows a price, a plan to buy, an
upgrade, a trial offer or a link to buy ("plan as a fact, no link"). A sentence that only says what a plan INCLUDES ("comes with
League Plus and Club", "PDF needs Tournament Plus or above", team limits of 15 and 30) stays: it has no price, no link and no
call to action. **No separate app version of the help** (doubles the upkeep): one article, parts of it hidden in the app. A
browser sees every article word for word, as before.

## What is already done (uncommitted at the time of writing — check `git status` for `lib/help-content/exports.tsx` and `tournaments.tsx`)

Five small hides with the existing `data-store-hidden` marker (the "plan it needs" clause, the locked Teams export paragraph, the
greyed-PDF "Upgrade to Tournament Plus" sentence, the tournament guide's locked-row sentence, upgrade-prompt clause, and the
"locked line opens a panel" paragraph). If they are still uncommitted when this session starts, commit them first with their own
message; if the owner committed them, leave them.

## The five items to build (the census is below; re-verify any line you act on — it is a lead, not evidence)

1. **Plan facts in articles: keep them.** Nothing to build. Do NOT add a flag to hundreds of fact sentences.
2. **The buy walkthrough: hide it in the app.** Add one "hide in the app" setting to the help content contract that works on a
   WHOLE SECTION, a SUB-TOPIC and an FAQ. A hidden one disappears from the contents list, from its own page, from the "?" panel and
   from search results, together, so there is never a blank page or a dead link. Browsers unchanged. The main target is the
   Plan & billing article in the Club setup guide (`lib/help-content/org.tsx`, section `club-plan-and-billing` and `subscription-ends`,
   roughly lines 446-745): "Upgrade to [plan]", the trial window, checkout, "Setting up [plan]", "Move to [plan]", the cap
   window, "Coming soon", Reactivate. Read it first and decide per sub-topic: what teaches a purchase or a move is hidden; what
   is a plain fact about the plan the club HAS (its status, paid-through date, the billing address, GST/HST on what we charge) may stay if it
   reads true without the buttons. Other sub-topics to judge the same way: `tournaments.tsx` (locked lines and the "Tournament
   Plus panel" articles ~476-491, 2412-2459), `house-league.tsx:111,326`, `rep-teams.tsx:237,504-507` (the "larger plan" offer),
   `accounting.tsx:18`, `coaches.tsx:68, 355-361, 1163-1170, 1582-1654` (Premium upgrade, "Start your club on this page",
   Reactivate Premium), `exports.tsx:109-118` (the "PDF needs a paid plan" note — a FACT; probably stays).
   - Decide in the phone, never by the server: the help layout is a client component, so it may use `useInStoreApp()`
     (`lib/hooks/useInStoreApp.ts`) to drop flagged sections from the contents and search, and it must ALSO set
     `data-store-hidden` on a flagged section's markup so nothing flashes before the hook answers (the server's HTML renders
     both). Do not convert a server component to client.
3. **Close the two doors into that article from the app.** (a) The "?" on the Plan & billing pages
   (`lib/admin-page-help.ts` ~lines 133 and 168, billing and tournament settings/subscription): not offered in the app. (b) The admin
   help home's quick links "Plan & billing, your billing address and taxes" and "If your subscription ends" (the role paths in
   `app/[orgSlug]/admin/help/page.tsx`): dropped in the app. The Plan & billing page already says what the app needs.
4. **Search.** Whole hidden sections stop matching in the app (item 2). Plain words like "upgrade" left in `keywords` /
   `searchText` of sections that STAY are harmless (never shown). A displayed search snippet (`summary`, FAQ `answerText`) that
   reads as an upgrade sentence is reworded for everyone only if it is a plain "upgrade to…" with no meaning of its own in a
   browser — **list each one to the owner before changing it**, do not change them silently.
5. **The "Plus" shortcuts in the "?" panel.** `components/help/HelpDrawer.tsx` ~171-186 ("I want to…"): a locked shortcut shows a
   "Plus" chip and links to the billing page (`lib/tournament-guidance.ts` ~272-333). In the app: no chip, no link, the words
   "Not included in your current plan" (`STORE_APP_WORDS.notInPlan`, `lib/store-app-words.ts`), dimmed.

## The census (from 2026-12-14; verify before acting)

- No help content states a dollar price for a plan. No help content links to pricing, `/start`, `/coaches/start`, `/for-*` or a
  `plan=` panel; the stylesheet safety net therefore catches none of it. The Export table's "Plan required" column is already
  hidden (`components/help/ExportAvailabilityTable.tsx`).
- Where a section's body renders: route pages are server components that pass the content module to the client
  `HelpPageLayout`; helper blocks (`HelpNote`, `HelpDef`, `HelpSteps`…) are client components; the "?" panel (`HelpDrawer`,
  `HelpSectionBlock`) is client. `data-store-hidden` works on any element in the content; plain-string fields (`intro`,
  `summary`, `keywords`, `searchText`, `answerText`) cannot carry it. Search matches heading, summary, keywords, searchText,
  sub-topic titles, FAQ question, `answerText` (not bodies) — see `HelpPageLayout.tsx` ~284-303.
- No help route is hidden for app users today (three sections are held by feature switches only). Staff help in platform admin
  is out of scope.
- The coaches guide groups 32 sections as "Premium Coaches Portal", ~25 headings end "(Premium)": these are FACTS about what
  Premium includes and stay, except where a sub-topic is a sign-up or upgrade instruction (`coaches.tsx` 355-361, 1163-1170,
  1582-1654) — judge those like item 2.

## The build check (do not skip)

`tests/unit/app-store-no-plans-guard.test.ts` says plan names in help articles are "not seen by this scan, and owed". Close that:
extend the check to the help content so a new article cannot bring a buying instruction back unnoticed. A workable rule: in
`lib/help-content/*.tsx` (not platform-admin) any line with an upgrade / trial / "Move to" / "Start a ... " instruction is inside a
section or answer that carries the new setting, or an element with `data-store-hidden`, or is on a short allow-list with a
reason. Facts (a plan's name beside what it includes, no instruction) pass. Prove the check bites (a deliberate fixture fails it).
Update the header comment that says help is owed.

## Standing rules (same as the A2 prompts)

- Branch `dev`; stage explicit paths only; after each commit `git show --stat HEAD` and confirm only your files landed.
  Other sessions have uncommitted work in the tree (`docs/agents/*`, `lib/club-people-words.ts`, `scripts/*`, `memory/design_decisions.md`,
  `ONE_APP_PLAN.md`, `OWNER_QA_LEDGER.md`): never `git add -A`; the ledger is shared, so stage only your own hunks.
- **Commit locally; do NOT push until the owner says yes** (the 2026-12-14 yes covered the A2 cleanup push only). Release-freeze check
  before any push; list what `git log --oneline origin/dev..dev` would send and name other sessions' commits.
- Do not touch the app shell (`C:\flhq-app`). No whole-product layout sweep on the dev server; this touches the help screens, so run
  `npm run check:layout -- --changed` only if it stays narrow. Do not run the auth-setup that signs every session out without asking.
- Product-owner language in every message to the owner; no file paths or function names there.
- Disagree out loud: if the census is wrong somewhere, or a sub-topic is a fact that should stay, say so rather than hiding it.
- Lean flexible: when unsure whether a sentence is an instruction or a fact, keep it and list it for the owner.

## Steps

1. **Plan and tell the owner in plain words** (AGENCY_RULES: UX summary before any code): what an app user sees differently in Help, what a
   browser sees (nothing), and the list of sub-topics you will hide and the ones you will keep, with one line why each.
2. Build items 2 to 5 and the build check. Content edits: follow the help format standard in `.claude/commands/docs.md` (a hidden
   sub-topic must not leave a landing page that points at it; keep `keywords`/`searchText` honest).
3. `/review` on the diff (hydration: does a hidden section flash in the server's HTML for an app user? does the contents list
   and the search drop it consistently? does a deep link to a hidden section land somewhere sensible — a hidden anchor must fall
   back to the guide's top, never a blank page). Apply confirmed findings.
4. Gates, serially: the new guard test and every test that names a changed file (`grep -l`), the help tests
   (`tests/unit/*help*`), `npm run check:help-shots`, `NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit`,
   `npm run check:spelling`, `npm run check:dot-joins` (only your lines matter), `npm run lint:focused -- <files>`. A full
   `npm test` had 3 failures on 2026-12-14, all other sessions' unfinished work (dispute reversal migration, club schedule parts,
   team season-window reload): compare against that list.
5. **Walk:** a short NEW follow-on walk (the A2 walk is at its 50-box cap) as a Claude Artifact with a Copy-summary button, 8 to 12 boxes,
   one action per step, exact logins (password `UATPassword2026!`), run on staging after the owner approves the push: in the app, Plan &
   billing has no "?" and Club setup help has no buy walkthrough; the help home has no plan quick links; searching "upgrade" in
   the app finds nothing that tells you to buy; the free Tournament plan's "?" shortcuts read "Not included in your current plan"
   and open nothing; the Exports article reads cleanly with no pointer at a missing column; and, in desktop Chrome, every one of
   those is still there. Ledger section: next free number; board line `one-app`: replace its `next`/`youOwe` text (hand-formatted
   JSON, targeted string replace, `next` ≤200 chars). Open the artifact with `Start-Process` and list the five cleanup candidates
   from `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` (a new artifact = the offer, AGENCY rule).
6. Update ledger §674 owner call 1 to say ruled 2026-12-14 and built in this stage (replace the "not built" text, do not add).
   Commit (explicit paths). Hand off.

## Hand-off (product-owner language)

What an app user sees differently in Help (and that a browser sees nothing), which sub-topics are hidden and which plan facts stay,
what the review found and fixed, the walk link and its box count, what is committed but not pushed, the search snippets you want to
reword (a list for the owner), and anything skipped and why.
