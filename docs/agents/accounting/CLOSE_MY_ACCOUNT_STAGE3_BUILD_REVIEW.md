# Close my account Stage 3 B and C, build review: who pays after a handover or a head coach stepping in (post-build)
**Last verified:** 2026-12-14
**Re-verify by:** the fix commits for the SHOULDs below; or if: a handed-over team's plan is allowed to keep renewing, the start-on-the-date option is built, Terms §8's no-refund sentence changes, Québec or US coaches open
**Depends on facts:** registered for GST/HST (effective 2026-09-26); a coach buys the Premium Coaches Portal as an individual on their own Stripe customer; Stripe Tax adds tax on top; Stripe keeps its own buyer copy of each invoice
Pre-build review: CLOSE_MY_ACCOUNT_STAGE3_HANDOVER_BILLING_REVIEW.md. Code read 2026-12-14 (working tree), report only, nothing run.

## Verdict
**No new must-fix. All four pre-build must-fixes are honoured in code; recommendations 5 and 6 honoured, 5 only partly (step-in), 7 not honoured (SHOULD).** Nothing built here issues, changes or credits an invoice, rate or tax record: a handover and a step-in only set the old plan not to renew by the existing cancel path; the new owner's plan is an ordinary new taxed sale on their own customer and address.

## Must-fixes
1. **Card and invoices only to the payer: honoured.** `lib/team-payer.ts` `personPaysFor` / `payerGateRefusal` (73-86; null billing owner refuses; team_direct always, platform_override only with a Stripe customer, club-paid never) enforced in `lib/team-payer-server.ts` `refuseNonPayer` on: portal (`app/api/billing/portal/route.ts` after the capability check), plan move preview/move/undo (`authorizeMove(..., {payerOnly:true})`), club checkout (`create-checkout/route.ts`), cancel confirm. Plan page hides card, invoices and plan changes (`BillingBody.tsx`, `notPayer`). The billing-address door stays for the non-payer but saves THEIR person row (`billingBuyerOf`), and `buyerCustomerIds` finds no customer of theirs, so nothing is stamped on the payer's customer. Old-customer late events still resolve to the old payer (metadata `ownerUserId`) after the new owner's checkout overwrites the ids.
2. **Plan set not to renew, stated: honoured.** `lib/team-handover.ts` `handoverEndsPlan` then `endCoachPlan(... reason 'handed_over', door 'owner')` into `scheduleEnding`; a refused end rolls the handover back (178). Words: `HANDOVER_WORDS.plan` and the two emails (`lib/email.ts` ~2008) say won't renew, paid through the date, not refunded, card not charged again. Gap (SHOULD): the window states it generically; the date is in the emails and plan page, not on the confirm.
3. **Keep my plan payer-only, incl. undo: honoured.** `keepPlanRefusal` called inside `keepEnding` (`lib/plan-ending.ts` ~791), so every door asks. Payer set from `team_direct` + billing owner (`plan-ending-server.ts`). Undo of a close passes because the closer is the payer by construction (`isCoachPaidPlanToEnd` now needs billing owner = closer).
4. **No second live subscription: honoured at the route.** `create-team-checkout/route.ts` returns 409 `plan_still_running` with the date when the new owner reactivates while a coach-paid plan on someone else's card runs; other paths hit `portal_exists`. Server backstop after payment is `decideTeamReactivation` (only a canceled portal reactivates), so after the date the old subscription has ended before the new one starts. Residual: the 409 check is before Stripe, not atomic.

## Recommendations
5. **Keep old customer and subscription ids: honoured for a handover** (`writeAudit` payload, `team-handover.ts` 184-192, best effort), **not for a step-in** (`announceStepIn` audit records only the previous primary owner and plan outcome). SHOULD: add the two ids there, so a goodwill credit note stays findable after the new owner's checkout overwrites them.
6. **Wipe blanks, not moves, a coach team's customer email: honoured** (`account-close-server.ts` `moveStripeCustomerEmails`: `billsACoachTeam` skips owner lookup, so `email: ''`; a club's customer, including one that also bills a club-paid team, still moves). Keyed on the customer's email, so it works though the closer stopped being an owner. Issue any credit note before day 14 (Stripe cannot mail a blank).
7. **Say the new owner needs their own billing address (Québec/US cannot): not honoured.** No wording in the dialog, emails or plan page. SHOULD; the checkout still refuses a Québec/US address with its own words, so no wrong tax can result.

## Tax and records read
- No new supply at a handover or step-in; paid time stays the old owner's supply; invoices issued keep their buyer copy. Nothing to re-invoice, re-rate or credit. No Bookkeeping, return-line or report path changed.
- New owner's plan: tax point = invoice date, rate from THEIR billing province.

## For the owner or a professional
- Owner ruled (2026-12-14): the old owner losing in-app access to their own card and invoices after handing over is accepted for now. Cost to remember: a past_due retry or Stripe's own emails reach them only by email; receipts stay in their inbox (the email says so).
- Residual (owner question): a payer who stops being an owner by a route other than handover or close (platform-admin transfer-ownership, or an older ownership transfer) keeps a plan renewing on their card that nobody can stop in-app (the payer gate now also refuses the new owner). Recommend platform-admin transfer route reuses the handover's plan end, or support is told to stop it.
- Terms transfer question (to /legal) unchanged from the pre-build review.
- No professional sign-off needed for tax.
