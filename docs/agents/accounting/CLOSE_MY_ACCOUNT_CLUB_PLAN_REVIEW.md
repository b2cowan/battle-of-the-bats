# Closing an account stops the club's own plan (owner 2026-12-16): build review
**Last verified:** 2026-12-16 (code read of the uncommitted build; production counts only; Stripe cancel page read)
**Re-verify by:** the commit; a club billed by a second subscription; a change to the close's plan rules
**Depends on facts:** registered for GST/HST; club plans are one Stripe subscription on the club's customer

## Question(s) this answers
- Does cancelling `organizations.stripe_subscription_id` stop everything a club is billed by us?
- Can a failed invoice still charge the card? Any invoice, credit note, refund or bookkeeping consequence?

## Finding
- One plan subscription per club. `org_team_addon` was a second one; it is retired (no caller starts its checkout;
  production: 0 rows). Online payment fees are taken out of families' payments, not charged to the closer. No
  `invoiceItems.create`; up moves invoice at once, down moves are a no-proration schedule (carried, restored on undo).
- Cancel at period end and its undo raise no invoice, credit note or tax record. No Bookkeeping change.
- **MUST 1:** `endCoachPlan` asks the portal free-time check for a club too. `runningPortalFreeTime` matches any running,
  dated `subscription_status` override, which staff can give a club in bulk, so a paying club would be skipped and keep
  billing. Skip the check when the account is not a Coaches Portal (engine and close screen).
- **MUST 2 (words):** `past_due` is scheduled like a paid plan. Cancel at period end does not switch off retries (Stripe
  switches them off only on an actual cancel), so the failed renewal can still be charged, and "stays paid through {date}
  / the time already paid isn't refunded" is untrue.
- **SHOULD:** the same words on a trial (nothing paid yet).

## Recommendation
Fix MUST 1 and 2. Owner question: after a close, keep retrying a failed renewal (approved behaviour: keep, and say so),
or stop collecting it (then decide bad debt on line 107 or a credit note: see UNPAID_SUBSCRIPTION_INVOICES.md).

## Sources
- [Stripe: Cancel subscriptions](https://docs.stripe.com/billing/subscriptions/cancel) — accessed 2026-12-16

## Professional sign-off needed?
No for this change. The bad-debt questions already in UNPAID_SUBSCRIPTION_INVOICES.md stand.

## Addendum 2026-12-16: Keep refuses a closed payer's card

Short build review, no new research. Staff can no longer renew a plan on the card of a person who has closed their account.
A refused renewal is no new supply: no invoice, credit note, tax or Bookkeeping change; the paid period runs out as before.
