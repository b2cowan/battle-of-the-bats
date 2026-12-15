# Close my account Stage 3, S3-6 to S3-8: payer's own page, no trial on a paid-for team, support's Make owner
**Last verified:** 2026-12-14
**Re-verify by:** the S3-6 to S3-8 commit; or if: the payer portal's allowed updates change (address, cancel), a payer is allowed to keep a plan renewing after a handover, the take-up gets a start-date or trial, Terms §8 changes
**Depends on facts:** registered for GST/HST (annual filer); coach plans are Stripe subscriptions on the BUYER's own customer with Stripe Tax added on top; the billing address is changed only in our own window (owner ruling 2026-11-04)

## Question(s) this answers
- Are the 2026-12-14 must-fixes 1-4 still honoured; does Account › Plans you pay for satisfy the invoice-access promise; tax on a take-up with no trial; tax ID editing on the payer portal.

## Finding (code read 2026-12-14, report only)
- **Must-fix 1 holds.** `/api/billing/portal` and `create-checkout` still call `refuseNonPayer`; the payer page uses its own routes gated by `payerAccessFor` (billing owner, or the hand-over's record), on the person's own Stripe customer only.
- **Must-fix 2 holds on both doors.** Support's Make owner runs the same `handOverTeam` (door `operator`), ends the outgoing PAYER's plan at period end, no refund; the payer is emailed; the audit line keeps previous customer/subscription ids (rec 5) and `billingMode`/`billingOwnerUserId`, which the payer page reads.
- **Must-fix 3 holds.** Stop renewing uses the existing ending path under its own reason; no Keep on the payer page.
- **Must-fix 4 holds.** The checkout still refuses a take-up while the plan runs on someone else's card.
- **S3-7 no trial:** a team with a stored subscription id never gets a trial, whichever customer buys. The first invoice is dated the checkout day, tax at the buyer's billing address that day: an ordinary taxed sale, nothing special (rule in START_DOORS_CHECKOUT_REVIEW.md, GST_HST_ON_SUBSCRIPTIONS_CANADA.md). It also closes the double free period the earlier review warned about (flag (b)).
- **Payer portal:** name, email and tax ID only (no address, no cancel, no plan change), the same updates as the owners' portal. Edits change future invoices only; issued invoices keep what they said. A tax ID does not change our tax (B2B in Canada is taxed the same). On a plan that has stopped renewing there is no future invoice at all.
- **Invoice access:** the promise ("your invoices stay in your account") is met while the person's account exists; the Stripe hosted invoices and Stripe's emailed receipts also persist.

## Recommendation
Must-fix: none. Safe to hand off: yes.
1. The payer's access to an ENDED team rests on the hand-over's audit line, whose failure is only logged. Treat a missing line as worth an alert (or write it before the first plan step), since it is the sole way back to the old customer.
2. When a payer closes their own account, their closure email should say "download your invoices first" (the page goes with the account).
3. A team whose earlier subscription never charged (cancelled inside its trial) also loses the trial. Acceptable and conservative; owner may want it known.
4. Keep the payer portal's `tax_id` edit only while the plan renews; no action needed.

## Sources
- Code read 2026-12-14: lib/team-payer.ts, lib/team-payer-server.ts, lib/team-handover.ts, lib/account-close.ts, lib/stripe-portal-settings.ts, app/api/account/plans-you-pay-for/*, transfer-ownership route, create-team-checkout route, lib/email.ts
- CLOSE_MY_ACCOUNT_STAGE3_HANDOVER_BILLING_REVIEW.md (rules applied)

## Professional sign-off needed?
No. Invoice retention after account closure goes to `/legal` if the closure wording is touched.
