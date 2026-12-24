@AGENTS.md
@AGENCY_RULES.md

# Coaches Portal — A SEASON IS LIVE UNTIL IT IS CLOSED, AND A CLOSED SEASON IS ONE PAGE (owner ruling 2026-08-18, binding)

**Two states, and the middle one does not exist.** A season stays **completely live** — every screen,
every tool, nothing taken away — until the coach closes it. The last game does not end it: money
settlement, awards, documents, family emails and next year's tryout all happen afterwards. When it is
closed it becomes **ONE PAGE** (`/teams/{id}/season-end`): Season Wrapped, four collapsed shelves
(results, roster, practices, money) and the compare door. The same page whether it closed yesterday
or three years ago. Plan of record:
`docs/projects/active/COACH_SEASON_CLOSE_AND_ARCHIVE_PLAN.md`.

⚠⚠ **THIS REPLACED "history is delivered in place" (2026-08-16), which is now WRONG where it says a
finished season renders through the ordinary screens.** That ruling's real target survives and is
strengthened: **no season dial, no second nav, no thirty screens learning a year.** What changed is
the answer to *"what does a finished season look like?"* — it was "all of it, read-only", and it is
now "one page". Seventeen `isReadOnly`/`isRecord` branches, twelve "comes back next season" notices
and `page.canWrite()` were all deleted with it.

**⚠ A team with no live season has ONE DOOR, and this is the load-bearing part.** The live tools are
not rendered at all rather than rendered read-only — `components/coaches/CoachTeamSeasonGate.tsx`
(mounted by the team layout, decided SERVER-side) sends the coach to that team's closed-season page
before any live screen mounts, and both navs collapse to that single entry (desktop sidebar, phone
bar **and the phone More sheet** — the sheet was nearly missed once). Removing a read-only branch
while leaving its screen reachable is not a tidy-up; it shows write controls the server refuses.
**Do not add a thirtieth finished-season branch. If a closed season needs to show something, it
needs a SHELF on that page.**

**Two doors out of a season, both head-coach-and-standalone-only:** *Start next season* (rolls
forward, closes this one) and *Close the season* (ends it, starts nothing — for the aged-out team).
**⚖ Unsettled money WARNS, never blocks.** *Reopen* is offered only while the team has no live
season; undoing an accidental **rollover** is deliberately **not built** (plan §3.4 holds its rule —
do not implement it on the way past).

**A year parameter is a DECISION.** `HISTORY_ENDPOINTS` in
`tests/unit/coach-history-endpoint-guard.test.ts` is the whole look-back layer — the closed-season
page and the routes it calls, and nowhere else. The build fails when a route or a page learns to read
a year, which is the decision point. Before proposing an addition, answer three questions:
1. **Record or instrument?** Anything that moves money, runs a tryout, messages families, or
   configures the team stays on the working season.
2. **Does the whole subtree carry the year?** The unit of work is every page reachable from the
   door, not the door. Chunk F's expensive defects were all one level down.
3. **Could the coach tell which season they are reading?** The page-title season chip is gone; a
   surface that can show two different years needs its own answer to that. (The closed-season page
   answers it by titling itself with the season's NAME — "2025 Season".)

**⚠ Every history shelf gets its own owner mockup session before it is built** (P3 practice plans,
P4 the money book, and anything after them). Binding design constraint for those sessions: **the
current season is always the primary focus** — the historical layer must be quiet (below the live
content, collapsed/on-demand, never default-open). A shelf that makes the live screen noisier is a
failed design regardless of how useful the history is.

**If a surface cannot honestly serve a finished season, hide its entry point** rather than letting it
dead-end — a link that 404s is the same bug wearing a politer face. Standing examples, both
build-enforced: playing-time analytics (recomputed figures, live-season-only PERMANENTLY) and the
opponent scouting book (an instrument — today's book, not a snapshot). ⚠ Both are now guarded on the
**closed-season page**, which is the only surface a finished season is read on; the Insights-hub
assertions that used to hold them moved there when the hub stopped rendering for a finished season.

**⚖ The CLUB's fiscal year is a different thing, and it is read IN PLACE** (owner ruling 2026-10-07, Club Tier
Stage 3c Ask 1). A club admin's closed fiscal year reads on the club's money tabs (Budget, Budget vs. Actual,
the Overview) through the Year pill, locked, every write absent — not as one page. This is deliberate, not drift
to "correct" back to the season rule above: a club book runs across years, and only those tabs read a year (they
already did). It never reaches the coaches portal, which keeps everything above unchanged.

**⚖ A HOUSE-LEAGUE season is read IN PLACE too** (owner ruling 2026-11-04, House League 9f·17). House-league seasons
read in place under Q16 (locked, Money and Email families open). The one-page closed season is the Coaches Portal's
rule. This is deliberate, not drift. Plan of record: `docs/projects/active/HOUSE_LEAGUE_STAGE9_PLAN.md` §0j.

# Broad reading and searching go to a helper agent (owner 2026-10-17)

Helpers already run on Sonnet (`CLAUDE_CODE_SUBAGENT_MODEL` in `.claude/settings.local.json`); this rule
is about **using** them. Measured 2026-10-17: ~97% of all tokens are the main session re-reading its own
conversation on every turn, so a file dump pulled into the Opus loop is paid for again on every later
turn. A helper reads in its own context and hands back only the conclusion. Helper share had fallen
from ~17% of tokens to ~8% while Opus did the reading itself.

- **Delegate** (`Explore` to locate/read; `general-purpose` when it must run commands): a search where
  you don't already know where the answer lives; anything that means reading more than ~3 files, or one
  large file you won't edit; "find every place that…", censuses, audits; cross-checking plans, ledgers,
  hubs or help content against the code; reading a big doc to answer one question. Independent ones go
  out in parallel, in one message.
- **Do it yourself:** one known file or symbol (a single Grep or Read); the file you are about to edit
  (read the hunk, not the whole file); the exact lines a decision turns on.
- **Ask for the answer, not the dump.** Tell the helper what to return — paths with line numbers and a
  short verdict — and what to leave out.
- **A helper's summary is a lead, not evidence.** Before building on a claim, or telling the owner it,
  open the cited lines yourself — "argue from what the code does" applies to helpers too.
- Don't run the same search yourself while a delegated one is in flight.

# Every new artifact comes with ONE cleanup candidate: one in, one out (owner 2026-12-24; was 5, 2026-11-30)

The account holds at most 1,000 artifacts, and walks and drawings create new ones constantly. With the backlog cleared
down, the rule now holds the count flat: **whenever you create a NEW artifact** (a republish of an existing one does
not count), the same reply that hands it over also offers **the oldest entry under "Queue" recommended for delete** in
`docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`, with its link and a one-line reason. One offer per new artifact the reply
created (two new artifacts, two offers). A helper that creates one says so, and the main session makes the offer.
Any **keep**-recommended entry sitting ahead of it is named in one line with its reason, so the owner can confirm it
moves to "Kept". Build prompts written before 2026-12-24 that say "the first 5" are overridden by this rule.

- **Check before recommending delete:** the work is finished, and no live document, plan, ledger or memory note needs
  it. Search the repo and memory for both the short id and the long uuid form (the short id is its base58). Say
  when there is no saved copy. A link found only in an archive or a closed ledger entry does not block deletion.
- **⚖ The written decision is the record, not the drawing** (owner 2026-12-01, standing): a link from a decision entry
  (the design decisions log, a plan's ruled asks, a memory note) does NOT block deletion when that entry reads on its
  own without the picture. Open the entry and check before recommending delete; if it only says "as drawn" or leans on
  the picture for what was decided, recommend keep and say what the entry is missing. A drawing for work not yet built
  or not yet ruled still blocks.
- **Never delete without the owner's yes** to the named items. Each delete still asks the owner to confirm.
- **Record the answer in the queue file:** remove a deleted entry; move a kept one to "Kept" with the reason, so it is
  not offered again. No answer = it stays in the queue and is offered next time.
- **Don't re-list the whole account for this.** When the queue holds no delete-recommended entry, have a helper refill
  it with the next 5 oldest (checked in one go, so the refill is rare), leaving out everything under "Kept".

# Post-edit review

After completing a **substantive** code change (new logic, API/DB/auth/shared-module edits, anything beyond copy/CSS/docs/config tweaks), proactively offer to run `/review` — the token-tiered adversarial funnel in `.claude/commands/review.md` — before treating the work as done. Offer once per logical chunk of work; don't nag on trivial diffs, and skip the offer if the user has already asked for a review or said to skip it. `/review` runs the deterministic gate first, so it's cheap on clean diffs.

# Post-edit simplify

After a substantive code change that also **adds a new abstraction** — a new shared helper/module, a new component prop/pattern, or logic that duplicates/touches something similar elsewhere — proactively offer to run `/simplify` (reuse/simplification/efficiency/altitude cleanup — a built-in Claude Code skill; it has no repo command file), ideally **before** `/review` so correctness review runs on the cleaned-up version. Don't offer it for every substantive change — only when the diff shape suggests overcomplication risk (new duplication, a new special case layered on shared infra, etc.); a straightforward change with no new abstraction doesn't need it. Offer once per logical chunk; skip if the user already asked for it or declined.

# Help-docs sync

When a change alters a **user-facing flow** (admin/coaches UI behavior, a screen/step a customer follows, plan-gating of a visible feature, or new/renamed terminology), proactively offer to run `/docs` — the help-system agent in `.claude/commands/docs.md` — so the in-app guides don't drift. In-app help content is the single source of truth in `lib/help-content/*.tsx` (indexed by the hub arrays in the `help/page.tsx` shells); keeping it current is a code-time task, not a periodic manual sweep. Offer once per logical chunk; skip for purely internal changes (refactors, platform-admin-only ops, DB plumbing with no UI change) and skip if the user already updated docs or declined.

# Accounting & tax review — route it to `/accounting`, by default (owner 2026-10-31)

Any question about **FieldLogicHQ's own** accounting or tax goes to `/accounting` (`.claude/commands/accounting.md`,
research in `docs/agents/accounting/`, index `ACCOUNTING_INDEX.md`) — the same way drawings go through `/design`. This
covers GST/HST, provincial sales tax, US sales tax, zero-rating, invoices and receipts we issue, the payment fee's tax,
Stripe Tax, the owner's Bookkeeping in platform admin, CRA/IRS reporting, currency, and the business's registrations.

- **A question:** answer it from `/accounting` (it reads its index first and only re-researches a stale topic), never
  from memory or a fresh web search in the main chat.
- **Work that touches it:** a session whose change alters what FieldLogicHQ charges, collects, invoices, records or
  reports (checkout, prices, fees, invoices, refunds, payouts, Bookkeeping, a new country or province) runs the
  `/accounting` review **before handing off** — not offered as an optional extra at the end. Apply what it finds, or
  record it as an owner question.
- **Not this agent:** the product's *customer* bookkeeping features (club/coach money tracking) — that is product work.
- **No professional gate:** the owner ruled (2026-10-31, `BUSINESS_DECISIONS.md`) that neither an accountant nor a US
  lawyer holds a launch, and (2026-11-04) removed the two Canadian-counsel gates too — online payments in production and
  the guardian tier. `/accounting` and `/legal` flag what a professional should look at, and the owner decides when.
- Plan of record for our own tax: `docs/projects/active/GST_HST_COLLECTION_PLAN.md`.

# Legal questions — route them to `/legal`, by default (owner 2026-11-04)

Any question about **FieldLogicHQ's own** legal position goes to `/legal` (`.claude/commands/legal.md`, facts and
research in `docs/agents/legal/`, index `LEGAL_INDEX.md`) — the same way tax goes through `/accounting`. This covers our
Terms of Service, payments terms, privacy policy, data-processing terms for clubs, signup acceptance and terms
versioning, privacy law (PIPEDA, Québec Law 25, children's information), anti-spam (CASL) for every email the platform
sends, consumer protection for a coach buying as an individual, money-services rules for online payments, business-name
registration, trademark, and incorporation as a legal question.

- **A question:** answer it from `/legal` (it reads its index first and only re-researches a stale topic), never from
  memory or a fresh web search in the main chat.
- **Work that touches it:** a session whose change alters what the product collects about people, what it tells them
  about that, what it emails them, what a customer agrees to, or what a policy promises, runs the `/legal` review
  **before handing off** — not offered as an optional extra at the end. Apply what it finds, or record it as an owner
  question. A policy that promises what the product doesn't do is a defect to route to `/plan`, not wording to soften.
- **Not this agent:** tax (→ `/accounting`), prices and gates (→ `/strategy`), and a club's *own* legal obligations
  (their waivers, their families' consent) except where the product's design creates FieldLogicHQ's exposure.
- **No lawyer gate** (see the accounting section above): `/legal` flags what a lawyer should look at; the owner decides when.

# Business-decision logging

When a **durable business decision** is reached or changed — pricing, packaging/plan structure, what's gated, positioning, segment/GTM focus, monetization model, or commercially-driven roadmap sequencing — proactively offer to run `/strategy` (the steward agent in `.claude/commands/strategy.md`) to record it in the binding Business Decisions Log at `docs/agents/strategy/BUSINESS_DECISIONS.md`. `/strategy` decides the *what* and routes the follow-through (copy → `/marketing`, gates → `/billing`, plan → `/plan`); it never writes customer copy itself, so logging a decision there keeps it consistent and discoverable across all chats. Offer once per decision; log only what the user has actually accepted (record exploratory direction as **Proposed**, not Decided), and skip the offer for pure execution detail, for decisions already logged, or if the user declined.

# Plan & pricing — single source of truth

`docs/agents/strategy/PLAN_PRICING_FACTS.md` is the **canonical** record of plan names, prices, capacity bands, gating, and inclusions (kept matched to `lib/plan-config.ts`). **Never restate a plan price/name/gate as a fresh copy in another doc** — brand strategy, the pricing-copy appendix, and the pricing memory file **point at** the Facts doc. Before changing or asserting any pricing/packaging fact (in copy, gates, plans, or docs), **reconcile against the Facts doc; if they disagree, that's drift — flag it to `/strategy` rather than silently writing a new number.** Any pricing/packaging change updates the Facts doc + `lib/plan-config.ts` in the same unit of work, and `/strategy` runs a drift check (the checklist at the bottom of the Facts doc) on every such change and before any billing release.
