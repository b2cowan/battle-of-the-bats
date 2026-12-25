Dotted lines: build the nine redraws the owner ruled on 2026-12-25 (all as recommended).

**Read first, in this order**
1. `memory/design_decisions.md`, entry "2026-12-25 — TEN DOTTED LINES REDRAWN": the nine rulings. This is the spec.
2. `docs/projects/active/DOTTED_LINES_DRAWINGS.html` (https://claude.ai/artifact/UaWNCdTjgJf9gFoAgaeC6a): the look, today beside proposed.
3. `docs/agents/design/TABLE_AND_LIST_STANDARD.md`: the dotted-line rule above §1, §3.5 (a band row's total), §3.6 (a row that opens), §3.10. `docs/agents/design/PHONE_STANDARD.md`, Ruled rows only.

The design is ruled: no new drawing and no new asks before building. Present the short plain-language UX summary AGENCY_RULES asks for, then build all nine in one pass. Line numbers below were read on 2026-12-25 at `48995b0dd`; find the code by its words if they have moved.

## What to build

**1. Sponsorship deals list, phone** (`components/admin/kit/club/sponsorships/DealsList.tsx`, the `phone` block, ~160). Caption = package and items done; the amount goes in `ClubRow`'s `trail`, tabular, beside the chevron. `itemsDone` is null until a deal is invoiced: the caption is then the package alone. The computer table doesn't change.

**2. One deal's top bar** (`DealScreen.tsx` ~137, `useHandNamedPlace`). Detail = package and year. Check nothing else reads that string. The places are already on the page ("Shows on").

**3. Past seasons** (`app/[orgSlug]/admin/rep-teams/past/page.tsx`).
- Computer: one framed table per team with the club kit's table styles (`RepKit.module.css`). Columns: Season ("Played as …" under the name), Year, Age group, Players (right-aligned, heading too), Status, chevron.
- Phone: `ClubRowList` / `ClubRow`. Title = the season's name, plus the year in quiet ink only when the name doesn't already contain it. Caption = "U12 · 13 players"; "Played as …" on its own line above it; status chip and chevron in the trail.
- The season's name is the real link and the row is the shortcut: use `lib/row-door.ts` (`openRowLink`), never a hand-written row click. The View button goes. The link goes where View goes today.
- `ageGroups` can be null (a club that hasn't checked its divisions). Then the team's Division shows beside its name, as today, and the Age group column and the phone's age group are absent. One season missing its age group shows a dash.
- Keep the team's colour dot, name and "Full history →", and the loading, error and empty states.
- `.yearCard*` is shared with other rep-team pages (the team history page uses it). Delete only what nothing uses any more.

**4. Headings in the coach's Club table** (`app/[orgSlug]/coaches/teams/[teamId]/accounting/club/panel.tsx`, the three `.clubGroupRow` bands: an earlier season's bills, "What the club has billed us", "What we've asked the club" ~1955).
- "Name (4)", with the money at the row's right end; with a filter on, "(1 of 4)". One small helper for all three.
- The money is always the band's whole total, never the filtered sum (the comment there says why). No money owed or waiting: nothing at the right.
- On a phone the money wraps to the line under. ⚠ The cell stays a table cell; the flex goes on the div inside it (the CSS comment at `.clubGroupCell` records the bug).
- The "Showing 2 of 6 …" note above the table doesn't change.

**5. The Fee column's third line** (`lib/house-league-money-words.ts` ~744–746: `corrected`, `correctedPending`, `correctedFailed`).
- "Price corrected: $50 back on the card" · "Price corrected: $50 on its way to the card" · "Price corrected: $50 didn't reach the card". A bank debit says "bank account" (`target(bank)`).
- Tone, tip, and the failed line's door don't change. The plain "Price corrected · {reason}" line (no card refund) is two items and stays.

**6. A registration's History** (`registrationHistory` in `lib/house-league-registrations.ts`; `CARD_REFUND_WORDS.history` and `REG_RECORD_WORDS.timeline`; `RegistrationRecordWindow.tsx` ~236; `.history*` in `Registrations.module.css`).
- `HistoryItem.text` becomes a title, an optional quiet line, and an optional signed amount. Only the record window reads it (plus tests).
- ⚠ The amount column holds only money the season's book moved: a payment (plain) and a refund or a bank return (minus). Any other amount goes in the words, so nobody can add up the column and get a wrong figure.
- ⚠ A card refund's column amount is the BOOK's figure (`l.amount`); the card's figure is larger by `feeBack`. Say "with $4.65 of card fee" only when `feeBack` is above zero.

| Line | Title | Quiet line | Amount |
|---|---|---|---|
| Card refund, on its way (ruled) | Refund to Visa •••• 4242 | On its way, with $4.65 of card fee | −$150.00 |
| Card refund, arrived (ruled) | Refund to Visa •••• 4242 | Reached the card, with $4.65 of card fee | −$150.00 |
| Payment (ruled) | Payment received | Card | $275.00 |
| Price corrected (ruled) | Price corrected from $275 to $225 | the reason | |
| Card refund, no arrival time yet (draft) | Refund to Visa •••• 4242 | With $4.65 of card fee | −$150.00 |
| Refund made in Stripe (draft) | Refund to Visa •••• 4242 | Made in Stripe, with $4.65 of card fee | −$150.00 |
| Refund by hand (draft) | Refund | Cheque | −$50.00 |
| Bank took a debit back (draft) | Payment returned by the bank | | −$275.00 |
| Refund failed (draft) | Refund didn't reach the card | $154.65 to Visa •••• 4242 | |
| Sent another way (draft) | Refund sent another way | $154.65 | |
| Card refund never booked here (draft) | Refund to Visa •••• 4242 | $225.00, not on this registration | |
| Voided (draft) | Payment voided | $275.00, marked received by mistake | |
| Price changed on a move (draft) | Price changed on a move from $275 to $225 | | |
| Club kept the money (draft) | The club kept the $275.00 | the reason | |

The other lines (Signed up, Added by hand, Accepted, the ended words, new link) are a title alone. A bank debit reads "the account ending 6789" and "Reached the bank account". "Draft" words are this prompt's, not the owner's: build them, and list them in the hand-over for the owner to confirm. Order, days and what gets a line don't change.

**7. House-league score window** (`lib/league-coach-scores.ts` `winSub`, `winHome`, `winAway`; `CoachScoreWindows.tsx`). Eyebrow = "Sat, Jun 13, 10:00 a.m." in the club's time zone. Each label = the team's name, with "Home, your team" or "Away" under it. Each input keeps its spoken name (`W.box`). The Report window (`repSub`) doesn't change.

**8. The coach's copy of a schedule-change email** (`copyCoaches` in `lib/league-schedule-mail.ts`, the `replace(/\n/g, ' · ')` line).
- The game in bold, then Now, then Was, each on its own line.
- The dots are there because `emailHtml` (`lib/club-schedule-send.ts`) escapes each paragraph and has no line breaks or bold. Many emails use it. Give `EmailWords` an optional way to carry a block (a title and its lines), escape every part, and prove every email without a block renders byte for byte as before.
- `coachCopyWords` also serves the coach's copy of a club-written email. That path must not change.
- The same function carries practice changes, whose lines may be Now / Was with no title: never bold a "Now:" line. Single-line items (Cancelled, Postponed, Added, a rainout's note) stay ordinary paragraphs.
- Check the plain-text part keeps the line breaks.
- Who gets the email, the counts and the paused-notifications rule (added 2026-12-25) don't change.

**9. Open now's last row** (`components/public/ClubOpenNowList.tsx`, `restNames`). Up to three: "A", "A and B", "A, B and C". More: "A, B and 3 others". Reuse an existing list-joining helper if there is one.

## Not in this build
- The families' "schedule is up" email (`gameLine`, up to five facts on a line). Raised with the owner 2026-12-25, not ruled. Leave it and say so in the hand-over.
- The 22 dotted lines in `lib/help-content/org.tsx`.
- Any other older dotted line the check already lists as known.

## Rules
- Never commit or push without the owner's yes. The drawing, the decisions entry, the table standard's one-line change and this prompt may still be uncommitted: they belong to this work.
- Several sessions share this copy. Run `git status` first; edit and stage only your own lines. The email files changed on 2026-12-25, so read them fresh.
- Keep each file's line endings (`tr -cd '\r'`, compared with `git show HEAD:file`).
- Don't touch hooks, `.claude/settings*`, `package.json` scripts, or the check scripts. Don't use `dot-join-ok` to pass one of these ten lines; the two-item captions ruled above may state their reason. Add nothing to the check's list of known lines.
- No database change. Don't restart the dev server; say if one is needed.

## Tests and checks
- New `tests/unit/dotted-lines-rulings.test.ts`: every History line kind above (card and bank, with and without a card fee, and the amount column adding up to the book's net); the three Fee lines for card and bank; the score words in a non-Toronto zone; Open now with 1, 2, 3, 4 and 5 names; the email block (escaping, bold, Now / Was, a practice change with no title, an unchanged email without a block).
- Update tests that hold the old words, after checking each only holds words: `house-league-registrations`, `bank-debit-desk`, `online-payments-12c-review-fixes`, `online-payments-parity`, `online-payments-stage2-words`, `club-time-zone-stage2c2`, `plan-ending-screens`.
- Run: typecheck; focused lint; the tests above, then the full unit suite (`npm test` clears `test-results/`); `check:dot-joins` (only the `org.tsx` lines may remain); `check:spelling`; the CSS and lettering checks in `verify:changed`; `check:layout -- --changed` if a dev server is up, otherwise say it was skipped.
- Then `/simplify` if a shared helper was added, and `/review` at the high-risk tier for 6 and 8 (money and email).

## When done
- Add "built {date}" to the decisions entry's "Applies to" line, and update the table standard's band-row note.
- Search the help pages for the old words and layouts (Past seasons' View button, the History lines, the score window). Fix any that are free; name any another session has open.
- Add a ledger section (the next free § number) and a walk page: 20 to 40 boxes, one action each, exact logins, phone and computer, a Copy-summary button. Search existing artifacts before making a new one, and offer one cleanup candidate as CLAUDE.md asks.
- Hand over in product terms: what changed on each screen, the draft History words to confirm, the families' email question, and any check that was skipped. Ask before committing.
