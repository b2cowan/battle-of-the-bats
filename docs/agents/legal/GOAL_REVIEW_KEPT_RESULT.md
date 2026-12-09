# A goal review keeps a copy of a child's test result
**Last verified:** 2026-12-07
**Re-verify by:** a change to what a review keeps, a family-facing view of reviews, an export of a child's coaching records, or the next privacy / Data Terms version
**Depends on facts:** FieldLogicHQ is the club's service provider for player information (LEGAL_FACTS.md)

## Question(s) this answers
A coach's review of a development goal now keeps its own copy of the result it showed (the test's name, the result in
words, the result's date). Removing that result later leaves the copy. Removing the player removes everything. Is that
consistent with what the Privacy Policy and Data Terms promise about a child's records being deleted or corrected?

## Finding
Yes. No policy, Data Terms or consent change is owed.

- **What we promise** (both `2026-12-06`): a club decides what it keeps and how long (Data Terms, opening); its people
  "can correct most records on the screens that hold them" (§10); a child's whole record is deleted by us at the club's
  or a parent's request, or with the organization (Privacy §9; Data Terms §10 and §11). Nothing promises that removing
  one record also removes every later record that quotes it.
- **What the law asks** (PIPEDA Schedule 1): accuracy as far as the use needs it (4.6), no routine updating without a
  purpose (4.6.2), erase what is no longer needed (4.5.3), and amend, delete or add when a person shows information is
  wrong (4.9.5). The copy is a record of what the coach looked at on that day. It must be removable when it is wrong,
  and it is: removing the review removes it.

## What the product does today (checked 2026-12-07, on dev)
- Written only by the review save; editing a review never changes it (`lib/db.ts` `updateRepDevelopmentGoalReview`).
- Removed by removing the review, or the goal (reviews cascade; migration 295), or the player's roster rows.
- A past season is read-only on screen, for the result and the copy alike.
- No export, family screen or printed handout carries it.
- The "Remove this review?" message and the coach help say the copy goes only with the review (this change).

## Recommendation
1. Ship as built.
2. **Optional, not required:** let a coach take a wrong copy off a review without losing the review's note and status
   (recorded as an owner question in `docs/projects/archive/COACH_AWARDS_GOALS_PLAN.md`).
3. **At the next privacy version (not caused by this change):** §3 names "development notes" and "tryout results" but
   not development test results or goals. Naming "development records (test results, goals and reviews)" would be
   clearer. Fold into backlog L9 with the retention work.

## Sources
- [PIPEDA, Schedule 1](https://laws-lois.justice.gc.ca/eng/acts/P-8.6/page-7.html) — accessed 2026-12-07 (page says
  current to 2026-11-12)
- `lib/legal-documents/privacy/2026-12-06.md`, `lib/legal-documents/data-terms/2026-12-06.md`

## Lawyer's eye needed?
No.
