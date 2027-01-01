# Camps and clinics: the accounting check before they open on production (Session 6)
**Last verified:** 2026-12-31 (code and migrations read on `dev` at `97472442d`; nothing run; no production access; report only)
**Re-verify by:** the first live camp payment; any change to the camp money, refund or fee-record paths; the policy version's wording changing in C1 to C10, A16 or B1
**Depends on facts:** FieldLogicHQ GST/HST-registered; R1 (tax inside OUR application fee, one record per fee); our fee kept on every refund; the club is the seller of a camp

## Question(s) this answers
- Are the earlier camps reviews' MUSTs and "before the flip" items closed?
- Did anything built since change what FieldLogicHQ or the club charges, records, invoices or refunds?
- Are Payments Terms C1 to C10 and the retention sentences (A16, B1) right? What is owed in our books on opening day?

## Finding
**Pass, no must-fix.** Migrations are `supabase/migrations/`.

| Earlier item | State | Proof |
|---|---|---|
| S1 MUST 1, real fee shown, none on cash or cheque | closed | `lib/club-camp-money-words.ts:362`; 668 hand payments carry no fee (review S4) |
| S1 MUST 2, receipt footer | closed | `lib/club-camp-money-words.ts:587` |
| S1 MUST 3, terms frozen, tax class locked | closed | 668:491 onward; 668:1055-1058 |
| S1 MUST 4, received not prices, versions | closed | `lib/club-camp-money-words.ts:8`; 668:660-695 |
| S1 MUST 5, split per child, last share takes cents | closed | 668 `club_camp_payment_make` |
| S1 MUST 6, drawing contradictions | closed (drawings only) | review S4 |
| S2, venue province sets the rate; "Tax included." | closed | 667; `lib/club-camp-terms-server.ts` (`venueProvince`), `lib/club-camp-money.ts:24-27`; `components/public/ClubEventPageView.tsx:136` |
| S4 defects 1 to 5 | closed | fee tax on receipt 668:129, 691; pay-page email 668:1088; note number 669:163-167; fee tax by running total 669:53-57; refund date 669:289 |
| S4 defect 6 and S5B, QC/SK/BC/MB warning | closed (owner kept it; QST/PST out of scope) | `components/admin/kit/club/events/CampBlock.tsx:455-458` |
| S5B free-only sign-up; money to give back | closed | 683; 678 |
| S6 step 1, refund failing at the bank after clean-up | **open, rare, not a blocker** | no Mark refunded screen once the sign-up is gone |

**Since the last money review (`3a35b30ed`):** nothing changes a charge, tax, receipt, refund or book entry. Refund server and payment landing are unchanged. 684 adds "Decline the whole sign-up": it ends unpaid fees only, and a child holding money stays.

**Our fee on a camp payment: right.** 604 `online_payment_fee_record_write` writes one record per payment that turns paid, `source` = the flow (`camp` is allowed), with province from the club's billing address, rate, tax inside and net. A club's camp refund never returns our fee. The write never blocks a landing; a club with no billing location is flagged `needs_review`.

**A16 and B1: right.** Payer, amounts and refunds stay with the organization; children's names leave lines, receipts and credit notes on January 1 of the seventh year after the camp's end year (668:1104-1117). The child's name is not what a tax record turns on. Our own six-year fee record is already in Payments Terms §4.

**C1 to C10: nothing wrong; two gaps (SHOULD).**
1. §4's "An event that charges GST/HST" bullet (`lib/legal-documents/payments/2026-12-16.md:65-67`) is event-only. A camp does the same: the family-paid processing fee carries the club's tax inside it. Make it "An event, camp or clinic that charges GST/HST … on an event or camp".
2. §6 "A refund made in your Stripe account for an event" (`:150-151`) has no camp twin, though camps record such refunds and issue the credit note (669:311-333). Add "or a camp or clinic".

## Owner: our books and Stripe on opening day
Nothing to set up, register or enter. After the first live camp card payment, check its fee record shows as a camp fee and is not flagged for review. Do not refund our application fee by hand in Stripe on a camp payment: no credit record is written for a camp.

## Not checked
Production (which migrations are on it, including 604; billing locations); no code was run; Stripe Dashboard settings.

## Sources
- The six `BOARD_READY_STAGE7_CAMPS*` reviews and the code above. No web research.

## Professional sign-off needed?
No for our books. A Taxable camp in Québec or Saskatchewan remains the club's accountant's question.
