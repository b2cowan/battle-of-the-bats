/**
 * ══ THE STATE AND METHOD WORDS EVERY PROGRAM SHOWS (Online payments, one standard, Stage 5 C9; plan §3.5 D7 to D11). A
 * tournament team, a house-league registration, an event sign-up and a sponsor's deal say a payment's state and how it
 * arrived in these words, typed once here; every program's words file reads them, and `lib/online-payment-words.ts` passes
 * them on. A file of its own, with no imports, so a light words file (`registration-words`, read by many staff screens)
 * reads six words without the whole online-payments vocabulary. Stage 2 settled the wording
 * (`tests/unit/online-payments-stage2-words.test.ts` pins it); this block only keeps it from being typed twice. A
 * mid-sentence lowercase form ("· refund on its way") is the sentence's own and stays where it is, and so does a record line
 * joined by a dot ("Online, card · receipt 1042"): the dot-join baseline holds each of those as typed.
 */
export const PAY_STATE_WORDS = {
  refundOnItsWay: 'Refund on its way',
  /** A bank debit the bank sent back (D8's bank rail). */
  returnedByBank: 'Returned by the bank',
  /** A card payment lost to a dispute (D8's card rail). */
  takenBack: 'Taken back by the bank',
  stillOwing: 'Still owing',
  onlineCard: 'Online, card',
  onlineBankDebit: 'Online, bank debit',
} as const;
