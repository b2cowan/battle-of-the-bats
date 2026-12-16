# Online payments Stage 5 follow-up, Session A: a blip is retried; a sponsor refund is read again a day on
**Last verified:** 2026-12-16 (before the build, code and migrations read, report only; the PRODUCT's customer books)
**Re-verify by:** the Session A commit; any edit to `club_sponsor_card_refund_book` or `club_sponsor_book_day`
**Depends on facts:** none of ACCOUNTING_FACTS.md (this is the club's book, not FieldLogicHQ's)

## Question(s) this answers
- Call 7: may the Connect webhook answer 500 (Stripe retries) when a database read fails, instead of reading the blip as
  "no such payment" and answering received?
- Call 2: may the daily job read a sponsor's accepted refund again a day on and book it when Stripe says it finished?
- Does booking a succeeded sponsor refund on the day the job reads it (not Stripe's day) harm the credit note or the period?

## Finding
- **Call 7: GO.** Nothing that is booked changes; only whether a failed read is retried. Today a blip on the payment read
  loses a paid payment from the club's book for good (no payment line, no receipt, no fee record); on the dispute and fee reads
  it drops a dispute or its fee; on the refund read it falls through to "made in the club's Stripe dashboard", a second booking
  path for a refund that is already ours. Every writer below is once-only under its row locks, so a redelivery books once. A
  read that keeps failing for Stripe's whole retry window now ends as a failed event in the event log with an error report,
  where today it ends silent.
- **Call 2: GO.** `club_sponsor_card_refund_book` (mig 542) locks the refund row and answers `already` when it is succeeded, and
  the sponsor's email claims `emailed_at` once, so the webhook's late event and the re-read book once. A failed or cancelled
  refund goes through `club_sponsor_card_refund_failed`, also once-only.
- **The day: no problem.** The app's own refund is booked on `club_sponsor_book_day(org, NULL)`, which is **today** (or today
  when the books are closed) on every road: the press, Stripe's event and now the re-read. The re-read changes only how late
  "today" can be, which is the day the club learns the money left. The credit note (`{invoice}-C{n}`) is the club's document
  and is dated the day it is issued, which is that same day (s.232 asks for the note to be issued, not back-dated to the
  card network's day). Cut-off: a refund Stripe finished on 31 December and read on 1 or 2 January lands in the new year;
  the money and the note agree with each other, and the bank check reads the payout, so it shows only as a day's timing.

## Recommendation
Build both as described. NOTE, not this session (it needs a migration): a refund Stripe finished on a known earlier day
could pass that day into `club_sponsor_book_day` (it already takes one, and moves it to today when the books are closed),
so a year-end straddle books in the year the money left. Worth doing only if a club ever asks.

## Sources
- `supabase/migrations/542_a_refund_made_in_stripe.sql` (`club_sponsor_card_refund_book`, `club_sponsor_book_day`)
- `lib/online-payment-landing.ts` (`settleSponsorRefund`, `sweepStuckSponsorRefunds`, `applyRefundEvent`), `lib/sponsor-invoice-email.ts`

## Professional sign-off needed?
No.
