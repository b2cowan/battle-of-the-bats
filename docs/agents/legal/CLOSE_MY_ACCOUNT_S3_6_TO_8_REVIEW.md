# Close my account S3-6 to S3-8: the payer's own page, Stop renewing, the new emails
**Last verified:** 2026-12-14 (code read on `dev`, uncommitted; report only; no statute re-read, CASL s. 6(6) and PIPEDA conclusions rest on the earlier rows in `LEGAL_INDEX.md` and `CLOSE_MY_ACCOUNT_STAGE3_BC_REVIEW.md`)
**Re-verify by:** the next Terms version; the first Québec customer; any change to who is emailed a renewal or failed-payment notice
**Depends on facts:** Terms `lib/legal-documents/terms/2026-12-11.md` §3, §6, §8, §7, §18

## Question(s) this answers
Does the built Account › Plans you pay for close the earlier S3-6 must-fix (Terms §3, §6, §8 against a payer who is no longer an owner) with no Terms change? What do the new emails and the payer-sees-owner-name line raise?

## Finding
**S3-6 is closed as a product must-fix. It is not closed as a wording match.** The payer now has invoices (Stripe's portal on their own customer, `app/api/account/plans-you-pay-for/portal/route.ts`) and a cancel (`.../stop/route.ts`). Three sentences still read slightly off the product. None is a launch gate under the ruling; each is a one-sentence fix for the next Terms version (or words in the product).

- **§3 "Only an organization's or portal's owners can buy, change or cancel its plan" (`:36-38`).** Stop renewing is a cancel by a non-owner, so it conflicts in letter. In substance it is the buyer ending the charge on their own card, the plan stays paid through its date, nothing is refunded, and every owner is emailed. The sentence protects an organization from its staff; the payer here is the contracting buyer. Risk: low. Next version: add "The person whose card pays for a plan can stop it renewing on that card, and keeps their invoices, even if they no longer own the organization." That only adds a right (minor under §18, no notice).
- **§6 "invoices ... always available from your billing page" (`:121`).** True in substance (Account › Plans you pay for is the payer's billing page), but the hand-over audit row is the only record behind an ended card's invoices; keep it for as long as the invoices must be kept.
- **§8 "until that date you can change your mind and keep your plan with one click" (`:150-151`).** NOT true for a payer who pressed Stop renewing: their page has no Keep (ask 1) and the new owner's Keep is refused (someone else's card). The stop window (`stopBody`) does not say so. **SHOULD, before production:** add one sentence to the window: "You can't undo this here; write to support@fieldlogichq.ca to keep it." (The code comment says support's door may keep it.) That makes the promise honest for the person who cancelled.
- **§8 renewal, price-change and failed-payment notices go to "the account owner"** (`lib/renewal-reminder-server.ts:121` uses `orgOwnerEmails`). After a hand-over the plan is set to end, so this is moot there. It is live in the "payer stays" case (`team-handover.ts:171`, `endsPlan` false when the payer was not the one handing over, and `planWillDo` kind `payer_stays`): the card keeps renewing, the 30-day notice and the failed-payment notice reach only the owners, and the person charged learns of neither from us. SHOULD: send those two to the payer too when the payer is not an owner (`/plan`). Terms text is kept to the letter; the gap is the person actually charged.
- **S3-7, no trial on a team already paid for** (`teamCheckoutTrialDays`). This makes the product match Terms §7 ("an organization that has had a paid plan with us before ... does not get a trial"). Check that no card, button or checkout line for that new owner still says "free trial" or a trial end date.

**CASL.**
- `team_plan_stopped_by_payer` (`lib/email.ts`): to the team's owners, about the plan on their own account; names the team, payer, paid-through date, and that keeping the plan means their own card. No plan name, price or offer. Not a CEM on its face; if read as one, s. 6(6)(c) (factual information about an account the person is currently in) lifts consent only, and sender and `support@` contact are in the shell. No unsubscribe needed (same class as the other `account` kinds). Keep it free of any plan name or price.
- Hand-over emails and the support variants (`bySupport`): same class, same finding as `CLOSE_MY_ACCOUNT_STAGE3_BC_REVIEW.md`. The "Your invoices stay in your account, under Account › Plans you pay for" line is account information, not an offer. The "If you didn't ask for this" line on the support variant gives the outgoing owner a reply route; good.

**Privacy.**
- The owners' email names the payer, to people who sit on the same team and already see that name (the plan page says "{Name}'s card"). Acceptable, same as the S3-5 finding.
- The payer's card shows the owner's name (`ownerName`, `readPlansYouPayFor`). Fine while the payer is still on the team's staff. **The page also serves a payer who has since been removed from the team** (the ended cards come from the hand-over audit row, not from staff membership). That shows a former colleague the current owner's name. Name only, and it is the person the plan went to, so low harm. SHOULD: show the name only while the payer is still on the team staff, else "the team's owner".
- The Stripe portal lets the payer change billing name, email and tax ID only (`PAYER_PORTAL_FEATURES`), no address (so §6's tax-follows-address is untouched) and no plan buttons. No new data collected; no new subprocessor. Privacy and Data Terms stay true; no new version.

**Terms promises the product now does differently:** only the §8 one-click Keep (above) and the §8 owners-only notices in the "payer stays" case. Support ending a payer's plan at period end with no refund is consistent with §8 ("stays active until the end of the period you have paid for"); §8's refund-on-our-ending clause is not triggered because nothing ends early.

## Recommendation
1. Add the "can't undo here, write to support" sentence to the stop window before production (SHOULD, one line, `/marketing`).
2. Next Terms version (minor, no notice): one §3 sentence naming the payer's right to stop their own card and keep invoices.
3. `/plan`: renewal and failed-payment notices also to a non-owner payer; show the owner's name to the payer only while the payer is on the team.
4. Confirm no "free trial" words reach a new owner of an already-paid team.

## Sources
Code only (paths above); Terms `2026-12-11.md`. Statute text not re-read.

## Lawyer's eye needed?
Not a gate. When the owner chooses: whether a non-owner's cancel conflicts with §3 as a matter of contract (here it helps the person the buyer is), and whether Ontario's consumer rules want the renewal notice to reach the person charged rather than the account owner.
