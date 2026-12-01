# Refund wording by source: legal review (2026-11-30)

Research and recommendation, not legal advice. Reviewed before drawing, for the change ruled in
`docs/projects/active/BOARD_READY_PLAN.md` ("Refund wording per source"). It also takes up index row **L17** (how
prominently a club's refund policy shows before a family pays). Drawing:
`docs/projects/active/BOARD_READY_REFUND_WORDING_DRAWINGS.html`. What the owner rules on the drawing wins over the
recommendations here.

## Must-fix

- **M1 · Shown before paying, with an acknowledgement.** Tournament and house league pay pages hide the words behind a
  "Refund policy" toggle under the buttons; the sponsor page prints them under its button. Visa Rules (24 October 2026,
  [public rules](https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf)) 5.4.2.5, read in primary
  text: a merchant that restricts returns or cancellations discloses the policy "during the sequence of pages before
  final checkout, and include a 'click to accept' button, checkbox, or other acknowledgement. The disclosure may be a
  link to a separate page if that link forms part of the 'click to accept' acknowledgement and refers to the return,
  refund, or cancellation policy." Our reading: a bare toggle doesn't meet it.
  [Stripe's dispute guidance](https://docs.stripe.com/disputes/best-practices) asks for proof of agreement at checkout.
  Recommended: "{Club}'s refund policy", the words open above the buttons, then "By paying, you accept {Club}'s refund
  policy above." No tick box (lawyer's-eye flag). Ontario's internet agreement rules over $50 ask for clear and
  prominent disclosure (`ONTARIO_CONSUMER_INTERNET_AGREEMENTS.md`; not all read in primary text, and whether a club is a
  "supplier" is unsettled).
- **M2 · Keep the words shown, fixed when checkout opens.** The page sends what it showed; on a mismatch it reloads with
  "{Club} changed its refund policy. Read it, then press Pay again." On a match the server's text is stored on the
  payment and never updated or re-read. A reused open Stripe page must also match on the words. Resolve the source by
  what is being paid. **Events have this gap now:** the press compares total and tax only, while the database stores
  whatever the policy is inside the lock.
- **M3 · Payments that kept no words: omit the line** from the copied dispute facts and from the screen's list of facts.
  Never substitute or backfill today's policy. With kept words: "Refund policy shown on the pay page before payment:
  “…”" (say "linked on the pay page" for any stored while behind a link). Optional screen note: "The refund words this
  payer saw weren't kept, so they aren't included." Production had 0 online payments on 2026-11-25; recount at release.
- **M4 · Event payments keep and quote the fixed cancel-or-move line** with the club's words.
- **M5 · Reword what becomes false, same release:** `lib/club-event-paid-words.ts` (the "one refund policy… covers every
  paid event, registration and sponsorship" and "everywhere it takes payments" lines), `RefundPolicyCard.tsx`'s hint,
  `lib/online-payment-words.ts` "Families, teams and sponsors can read it beside Pay" and the paused variants, and the
  help lines in `org.tsx`, `tournaments.tsx`, `house-league.tsx`.

## Published documents

No new terms version and no notice for this change. No refund-policy sentence in the Privacy Policy, Data Terms or Terms
needs changing. Payments Terms (2026-11-28) §6 says "your refund policy" in the singular and never says one policy covers
everything. It stays true if **only owners** write source words, the club policy stays required and writable on the
Payouts card, and payers can read the words that apply before paying. **Should:** add to the events Payments Terms
version already owed: "**Your refund policy.** Your owners write your organization's refund policy before online payments
start. They may also write different words for tournaments, house league, sponsorships or club events. Where they have, a
payer sees those words instead of the organization's policy. A payer can read the words that apply before paying, and we
keep a copy of them with the payment."

## Should

- Setup window: "This choice covers registrations, team fees and tournament entries. Sponsorships have their own
  setting." (second sentence only with Sponsorships; add club events once a Payments Terms version names them, which is
  then required).
- Receipt emails carry the stored words; the sponsor page shows them above its button.
- Words for the club: each source box replaces the club policy (payers don't see both). "Say when someone gets money
  back, how much, whether the processing fee comes back, and what happens if you cancel. Your policy can't take away
  rights a payer has under the law." Events box: payers also read the fixed line; don't contradict it. Sponsorships box:
  "A refund made from a deal doesn't include the processing fee." (Payments Terms §6).

## Re-check: the Payouts card read-only (2026-11-30)

The owner ruled all seven drawing asks as recommended (2026-11-30), including Ask 3: for a club with the Settings
"Refund policy" card, the Payouts card shows the policy **read-only** and links to that card; "Before you set up
payouts" still writes it; tournament-plan organizations keep the editor on the Payouts card.

- **No new terms version still holds, and M1–M4 are unaffected.** Payments Terms 2026-11-28 §6
  (`lib/legal-documents/payments/2026-11-28.md:101`) says "Your owners write your refund policy on the Payouts card
  **before online payments start**". It speaks of the first writing, which the setup window (opened from that card) still
  does on every set-up and reconnect (`app/api/admin/payouts/route.ts:240-242` refuses one without it). §10 (`:155`,
  "shows beside the card button") stays fair with the words directly above the button. Terms and Privacy don't mention it.
- **Condition 1:** the setup window keeps its refund box, required and saved, on every set-up and reconnect, for every
  club, even when Settings already holds a policy. Without it §6 becomes false.
- **Condition 2:** the Settings card keeps refusing a blank (`app/api/admin/org-settings/refund-policy/route.ts:51`),
  so a running club can't empty its policy there.
- **Condition 3:** every owner has one working editor. Read-only on Payouts only where the Settings card actually shows
  for that organization; decide both from one rule.
- **M5 grows:** lines telling a club with the Settings card to write or change the policy "on the Payouts card" become
  false: `lib/online-payment-words.ts` ~`:151-155` (paused), ~`:462`, `:548`, `:570` (setup hints),
  `lib/notification-labels.ts` ~`:178`, and any help line saying the same. A tournament plan keeps "Payouts card". The
  fee-choice lines ("change this later on the Payouts card") stay true.
- **Should:** in the events Payments Terms version already owed, replace §6's second bullet's first sentence with "Your
  owners write your organization's refund policy before online payments start, and can change it in Settings (on a
  tournament plan, on the Payouts card)." It goes with the "Your refund policy" sentences above, not on its own: a new
  version asks every connected club to agree again.

## Built words (2026-11-30)

Read in the working tree against the drawing and this file. Help articles were being edited at the time and are not
covered. **No must-fix. M1–M5 and the three re-check conditions are met.** No published legal text changed for this work.

- **M1:** words open above the buttons with the acceptance sentence on the tournament, house league and both sponsor
  pay doors (`PayBlock.tsx` `RefundWords`; `SponsorDealContent.tsx` `RefundPolicy`).
- **M2:** all pay doors compare the words sent, keep the server's text, reuse an open page only on matching words, and
  mig 580 freezes it; events compare again inside the event's lock (ES015).
- **M3 / M4:** receipts and dispute facts quote only kept words, with no backfill; the screen says when none were kept;
  the event record and its held email carry the fixed line.
- **Conditions:** the setup window still requires and saves the policy; both doors refuse a blank; one rule
  (`refundCardShows`) decides the Settings card and the read-only Payouts card.
- **Check step wording accepted:** "…press Hold my spots again." That screen has no Pay button and takes no money.
- **Event window "No club policy yet" words:** accurate.
- **Carry into paid events Part 4 Session 3:** the acceptance sentence and a "changed" line naming the button pressed;
  receipts and dispute facts for an event payment quote `refund_fixed_line` with the words.
- **At release:** recount production online payments (M3).

**Open, older than this change (owner question; route to `/plan` on a yes).** A sponsor's card payment sends no receipt
email when the club has no mailing address or sponsorship contact email, the business has no email, the payment doesn't
pay the deal in full, or it couldn't be recorded. Payments Terms 2026-11-28 says we "send the receipt in your name", and
the slow-confirmation line promises "we'll email your receipt to…" (`SponsorDealContent.tsx:111`). Recommended: every
card payment taken gets a receipt email with its kept words. Card network receipt rules were not read.

## Re-check: the cleanup-session fixes (2026-12-01)

Changes made after the code review, before the commit, that touch what a payer is told or what is kept. No new research.
**No must-fix. M1–M5 and the three re-check conditions still hold. No published legal text changed.**

- **Event sign-up:** "…changed its refund policy" is no longer said to a family that came from a free check step. It had
  read no words, so nothing it accepted changed. The priced check step shows the words and the press still compares them
  (M1, M2). A press that sends no words for a priced sign-up is still refused.
- **Setup window:** it now starts from the policy just saved in Settings instead of writing the older words back. This
  protects condition 1 and what payers read.
- **Payouts card:** it names sources with their own words only while a club policy exists, which is the rule payers get.
- **Failed reads:** a pay page or pay button still refuses rather than show other words (M1). A house-league sign-up
  already saved now confirms without the pay block; nothing can be paid from it. A sponsor's open card page that can't be
  read answers "couldn't open".
- **Receipts and dispute facts:** unchanged in what they quote (the payment's own words, M3). A sponsor's "Paid in full"
  receipt quotes the newest card payment still standing, including when a later cheque completes the deal; the same
  business read those words.
- **Known, not fixed:** a sponsor form left open from before the release answers its card button with "…changed its
  refund policy" until reloaded, which is not true that once. No money moves and the cheque button works. Acceptable for
  the release while no sponsor card payment has been taken on production; the M3 recount covers it.

## Limits and leads

Mastercard's rules not read. Lawyer's eye when the owner chooses (no gate): acknowledgement without a tick; Ontario's
disclosure and copy rules for club sales. Unchecked, outside this change: Visa 5.8.4.1 also asks for the merchant's
country on the checkout screen or checkout pages.
