# Close my account Stage 3: who pays for a paid coach team after its ownership moves (handover B, head-coach-acts-as-owner C)
**Last verified:** 2026-12-14
**Re-verify by:** the Stage 3 build commit; or if: a handed-over team's plan is ever allowed to keep renewing, a new owner is allowed to start a plan before the paid-through date, Terms §8's no-refund sentence changes, Québec or US coaches open
**Depends on facts:** registered for GST/HST (effective 2026-09-26, annual filer, regular method); a coach buys the Premium Coaches Portal as an individual on their own Stripe customer; plans are Stripe subscriptions with Stripe Tax, tax added on top; invoices keep their buyer copy (Stripe)

## Question(s) this answers
- After the owner of a coach-paid team hands it over (or the head coach is made owner on a close), whose card, name, address and tax location apply; is leaving `billing_owner_user_id` on the payer right; what to flag on "start your own plan on the paid-through date".

## Finding (code read 2026-12-14, report only; our own books)
- **No new supply at a handover.** The paid period is the old owner's supply, invoiced to them, place of supply fixed by their address on the invoice date. Nothing to re-invoice, re-rate, credit or refund. The invoices already issued keep the old owner's name and address (never edit; a change is a credit note, SOR/91-44 s.3).
- **The new owner's own plan is a new supply**: their name and billing address on Stripe's customer, tax at the province of THEIR billing address on the invoice date (GST_HST_ON_SUBSCRIPTIONS_CANADA.md). A different province is simply a different rate on a new invoice. Québec and US addresses are closed at save, as for anyone.
- **`billing_owner_user_id` must stay equal to the person whose Stripe customer is `stripe_customer_id`.** `buyerOfStripeCustomer` (`lib/billing-location-server.ts:423-452`) reads it first; it decides whose billing location and card country the tax record and card events use. Moving it with the customer left unchanged would file the old owner's customer, invoices and card events under the new owner.
- **`/api/billing/portal` opens Stripe's billing portal on `auth.org.stripeCustomerId` for any org owner** (route lines 16 and 66): after a handover the new owner would see the old owner's name, address, tax ID, card and invoices.
- Stripe's `customer.email` is the buyer's; Stripe's own mail (credit note, receipt) goes there.

## Recommendation
**Verdict: recommendation 1-4 is right.** Records standpoint: not moving `billing_owner_user_id` is correct; it moves only when the new owner's own checkout changes the customer (the existing checkout already writes both together).

MUST (before B/C ship):
1. The billing portal route, the plan page's card and invoice-link panels and any receipt/invoice link refuse to show a customer to anyone but its billing owner (and refuse when it is null). Today they key on the org owner role.
2. Handover and C set the plan not to renew by the existing cancel-at-renewal path; the handover screen states it (figure rows: Plan · won't renew; Paid through · date; "your card is not charged again"; "the time already paid is not refunded", Terms §8).
3. "Keep my plan" refuses anyone who is not the billing owner, and undo of a close restores it only for that person.
4. The new owner's purchase must not stack a second live subscription on a team whose paid plan is still running (reject, or schedule it, never two charging).

SHOULD:
5. Before the new owner's checkout overwrites `stripe_customer_id` / the subscription id, keep the previous customer and subscription ids (the change log), so a goodwill credit note on the old owner's last invoice is still findable in the refund console.
6. At the old owner's wipe, blank the Stripe customer's email for a handed-over team instead of moving it to the new owner (the plan's §6.1 recommendation): otherwise the new owner receives Stripe mail addressed to the old owner's name. Issue any credit note before day 14.
7. The handover offer should say that taking the plan up needs their own billing address, and that a Québec or US address cannot (the team stays free).

## Start-your-own-plan on the paid-through date (optional later)
Flag for the build review: (a) the first TAXED invoice is dated the start date: tax point = that invoice date, rate from the address held then, so the address must be saved before the subscription is made (START_DOORS_CHECKOUT_REVIEW.md: $0 start invoice and a charge at the start date are normal, no return effect); (b) do not present it as a free trial, and the shared trial rule must not apply (a "trial" words line would promise a free period that is the paid time already given); (c) old subscription ending and new one starting on one day: the old subscription's ended event must not downgrade a team whose new plan is live (ids differ); (d) the gap-free start is a convenience, not a tax requirement; a gap is simply a free interval, nothing to charge or credit.

## Owner questions
- Should an old owner who has not closed be allowed to keep paying for the new owner (gift) instead? Recommend no for now (flexible: a later opt-in; needs the payer to keep billing access, which MUST 1 removes).
- Does Terms permit transferring a team to another person, and does the handover screen's "stays with the team, not refunded" wording suffice? To /legal.

## Sources
- Code read 2026-12-14: `lib/billing-location-server.ts`, `app/api/billing/portal/route.ts`; CLOSE_MY_ACCOUNT_PLAN.md §6.1-6.2; Stage 3 build prompt B and C; Terms 2026-11-28 §8
- GST_HST_ON_SUBSCRIPTIONS_CANADA.md, CREDIT_NOTES_ON_REFUNDS.md, START_DOORS_CHECKOUT_REVIEW.md, REFUND_UNUSED_PLAN_TIME.md (rules applied, not repeated)

## Professional sign-off needed?
No for the tax treatment (no new supply, new owner's plan is an ordinary taxed sale). Privacy exposure of MUST 1 and the Terms transfer question go to `/legal`.
