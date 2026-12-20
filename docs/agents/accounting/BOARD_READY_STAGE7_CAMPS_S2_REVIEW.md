# Camps and clinics Session 2 build: the Exempt default, the warnings, the rate (the PRODUCT's customer books)
**Last verified:** 2026-12-18
**Re-verify by:** Session 4 (camp money moves), or a camp held outside the club's billing province, or Québec/BC/MB/SK opens
**Depends on facts:** none of ours; reads BOARD_READY_STAGE7_CAMPS_REVIEW.md (2026-11-24) and BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md (2026-12-17)

## Question(s) this answers
- Is the Session 2 build (Exempt default, three warnings, club-province rate, registered-only display, prices shown with no tax line) right?
- What is owed before Session 4?

## Finding
Code read 2026-12-18 (`lib/club-event-camp.ts`, `lib/club-event-camp-words.ts`, `CampBlock.tsx`), report only. Nothing moves money in Session 2.
1. **Exempt default, never flipped:** right (C14, prior files).
2. **Warnings:** the three lines are S1 SHOULD 2's words verbatim; shown while Exempt is chosen, never a block: right. The 15+ test counts the age a child turns in the camp's year (`year − earliest birth year ≥ 15`); a child who turns 15 after a July camp is 14 at the camp, so the line can show a little early. Acceptable for a "usually" warning; no change.
3. **Rate = the club's billing province:** wrong as a final rule (the 2026-11-24 file: the camp is taxed where it is held), harmless now: no sign-up, no invoice, no tax figure is produced, and it equals the venue's province for every club whose camps are in its own province. Acceptable until Session 4 under the owner's 2026-12-18 ruling.
4. **Shown only to a club registered today:** right; an unregistered club charges nothing whatever the stored class.
5. **Public prices with no tax words:** right while nobody can buy. Prices are the agreed consideration (early bird = the price on the sign-up day).

## Recommendation
Nothing to change now. Owed before Session 4 (record on the plan):
- **Venue province:** the rate a paid camp sign-up freezes is the province where the camp is held. Give a venue a province (or refuse/flag Taxable when the venue's province is unknown or differs from the club's) before the first paid camp sign-up.
- **Tax-included words:** if camp prices follow events' ruling 29 (tax included), a Taxable camp's public row and box need "Tax included." as events show, and the window's Taxable hint should say the session price includes it. Owner rules tax-included vs tax-added for camps if not already.
- Carry S1 MUSTs (freeze class/rate/number on the sign-up, lock the class once paid, receipt footer words) into Session 4.

## Sources
- Prior files above (ETA Sch. V Part VI s.12; GI-037) — not re-researched.

## Professional sign-off needed?
No for Session 2. The out-of-province camp rule and the tax point on "rest due by" stay accountant items before Session 4.
