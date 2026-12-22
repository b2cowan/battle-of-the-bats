# People "Under 18": the built change (report only)
**Last verified:** 2026-12-21 (code read on `dev`, uncommitted: `lib/club-people-model.ts`, `club-people-server.ts`, `club-people-import.ts`, `club-people-reminders-server.ts`, `club-people-email.ts`, `club-people-warning-server.ts`, `club-people-words.ts`, `components/admin/kit/club/people/AddPersonWindow.tsx`, `PersonScreen.tsx`, the help article in `lib/help-content/org.tsx`; mig 670 on dev). Not a lawyer's opinion.
**Re-verify by:** the day reminders to a parent are built (new words, §3); the next dated Privacy / Data Terms version; Camps Session 5 (helpers).
**Depends on facts:** `BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md` "Junior helpers" (H1, H2, policy owed); Terms §3 and Privacy §8 (every account holder confirms 18 or older); Data Terms §12; production holds no People rows (counted 2026-12-21: 0 clubs, 0 people).

## Question(s) this answers
(1) Are the new words true and enough, and does a parent's address that nothing uses need a stated purpose? (2) The Privacy §5 and Data Terms §12 sentences owed. (3) Should reminders go to a parent? (4) What must change before this ships.

## Finding
**H1 is met in the code.** A person under 18 is stored with no `email`, no `user_id` and no join (a database CHECK, mig 670), and every path that matches by address reads `email` only, so none can find them: Add (`club-people-server.ts` `rowByEmail`), the import's keys, the sync (`club-people-model.ts` `byEmail`), the team document warning, Duplicates, join. The tick is refused for anyone with an account, anyone a seat or invitation made, and anyone another row was joined into. A parent who joins staff later cannot take on a teen's row or files.

**The words are true today.**
| Words | True? | Why |
|---|---|---|
| "They aren't matched with anyone by email, and they get no sign-in." | Yes | above; accounts need 18 or older (Terms §3, Privacy §8) |
| "Kept with their record. FieldLogicHQ doesn't send anything to it." | Yes | `reminderAddress` returns null for a person under 18; the daily reminder and "Email everyone who needs a document" both skip a person with no address (`club-people-reminders-server.ts` filter, `club-people-email.ts` `world`); no other sender reads `parent_email` |
| "No reminders: nothing is emailed to a person under 18." | Yes | same |
| Help article paragraph | Yes | same |

**H2's untrue line is gone by design:** it said reminders go "to the email in People"; with nothing sent to a parent, the old line "sends no email" is true again for a teen. Camps Session 5's window line can say so.

**A parent's address nothing uses (PIPEDA 4.2 and 4.4, purpose and limiting collection).** The club, not FieldLogicHQ, decides to collect it; we store it for the club (Data Terms). It has a real purpose for the club: a person to reach about a minor, seen by whoever opens People. It is still personal information about a third party (the parent), so Privacy §5 must say it is there and that FieldLogicHQ does not send to it. **No new exposure for FieldLogicHQ** if §5 says that; the lowest-exposure alternative is not to collect it at all until reminders to parents exist. I recommend keeping it (optional, and a club that wants no address types none) and saying so in §5.

**CASL.** No email goes to a parent, so no CASL question arises now.

## What the product does today / gaps (not legal MUSTs)
- The plan's "Nobody to remind" line on the **Documents list** (plan §2.5) is not built yet; the person's own page says it. A club reading the Documents board will not see that a teen's document is not being chased.
- Printed "What the club holds" sheet shows the parent's address as "Parent: …" (to People openers only). Fine.

## Recommendation
1. **Ship the words as built; reminders to a parent stay OFF** for now (answers Q3). Every reminder template is addressed to the person ("one of yours needs attention", "you got this because you're on…"). Sent to a parent about a child it would be wrong. If the owner wants them, they need their own words, drafted here for `/marketing` and a word-for-word `/legal` check (§3), and the same CEM position as the current reminders (no offer, so not a CEM; the club's own record about a document it asked for).
2. **Policy sentences (answers Q2) in the next dated version, the same promote as this code** (owner ruling 2026-12-21, A4). **Replace** the sentence in `BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md` ("…and any email about their documents goes to it"): it is no longer true.
3. **Do not describe the Documents-list gap as legal.** Route it to the build.

## §2 · The sentences owed (draft; report only; the product's copy becomes the one source when frozen)
**Privacy §5 "About the people who help run a club"**, change the existing "holds the person's name and email address" to "holds the person's name and email address (for a person under 18, a parent's or guardian's address if the club enters one, and no address of their own)", and add:
> Some of them may be under 18, for example a high school student who helps at a camp. A person under 18 is not given a FieldLogicHQ account and is never matched with anyone by email address. A club may enter a parent’s or guardian’s email address for them; FieldLogicHQ does not send anything to it.

**Privacy §9** (how long): no change; "a club's record of a person … stays until the club deletes the person" already covers the parent's address.

**Data Terms §12** add: "If you list someone under 18 among the people who help run your organization, get a parent’s or guardian’s consent where the law requires it." Keep "Children don't hold FieldLogicHQ accounts" (now also enforced for People).

## §3 · If reminders to a parent are ever built (draft, for `/marketing` then a word-for-word check)
- Greeting: "Hello," (never the child's first name alone in a subject; subject stays "A reminder from {club}").
- Lead: "{club} keeps a few documents for the people who help run it. One of {first}'s needs attention."
- Reason: "You got this because {club} entered your email address for {first}, who helps at {club}. To ask what {club} holds, to have something corrected or deleted, or to stop these reminders, reply to this email."
- First email only: "{adder} at {club} added your address."
- Never list a screening result; the existing rule (document name only in the body) stands.

## Lawyer's eye needed?
Optional, owner's call. If wanted: whether the club's duty to get a parent's consent for a minor volunteer is stated strongly enough in Data Terms §12, and the Québec position for a minor's information once a Québec club is real (Law 25 consent for under 14 is the parent's, 14 and over is the minor's).

## Sources
- Terms §3, Privacy §5/§8, Data Terms §12 in `lib/legal-documents/`: read 2026-12-21.
- [PIPEDA fair information principles](https://www.priv.gc.ca/en/privacy-topics/privacy-laws-in-canada/the-personal-information-protection-and-electronic-documents-act-pipeda/p_principle/) — principles 4.2 and 4.4, as cited in earlier reviews here; not re-fetched today.
