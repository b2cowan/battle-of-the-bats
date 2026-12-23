# Club seats Stage 3, Session 3C as-built: the emailed code and Step down as owner
**Last verified:** 2026-12-23 (working tree on `dev`, code read only, report only; no outside sources)
**Re-verify by:** the next dated Privacy / Data Terms version; any edit to `lib/step-code-server.ts`, `lib/owner-step-down*.ts`, `stepCodeHtml` or `ownerSteppedDownHtml`; first Québec club
**Depends on facts:** Terms `2026-12-21` §11 (`:227-228`, "only owner … hand the club over"); Privacy `2026-12-21` §3 (`:37` two-step row), §9 (`:484-486`, `:606-608`), `:285`; `docs/agents/db/DATA_DICTIONARY.md` Two-step gotcha 4

## Question(s) this answers
Does the built emailed code and the built step-down contradict a served sentence, break CASL, or need a new policy version? (Build prompt 3C item 5; earlier read: `CLUB_SEATS_STAGE3_SEATS_REVIEW.md` §3 and §4.)

## Finding
**Pass. No MUST-FIX. No served sentence is made false. No new Privacy or Data Terms version is needed to ship.** One SHOULD-FIX in code (retention of the code marks) and one wording SHOULD for the next version.

**Step down (Terms :227-228, Privacy :608).** Both sentences say a club's only owner must hand the club over first. Built: the route refuses `last_owner` unless another ACTIVE owner exists (`app/api/admin/members/step-down/route.ts:68-74`), counts again after the write and puts the step-down back at zero owners (`:99-113`), and the member save refuses an owner changing their own role (`[memberId]/route.ts`, `own_role_owner`). So the sentences stay true. Leave the club takes the membership only and keeps the account (`lib/member-removal-server.ts`); nothing published says leaving deletes an account. The club's own record keeps the name (Privacy `:628-633`, a bare name). "Plan & billing and the Audit log leave your sidebar" is true (`hasBillingAccess` is the owner's alone, `lib/roles.ts:226-236`; Audit log row is `role === 'owner'`, `lib/admin-kit-nav.ts:628`). The earlier SHOULDs are built: record written first (`writeOrgAuditFirst`, `route.ts:84-88`), other owners told and a copy to the stepper (`owner-step-down-server.ts:95-127`), billing email moved only when it was the stepper's own (`:75-88`), card never touched.

**The two emails.** `stepCodeHtml` and `ownerSteppedDownHtml` (`lib/email.ts`): no plan, price, offer or sign-up link; sent to the person's own sign-in address or to co-owners of the same club; code only in the body, never the subject. Not commercial electronic messages (no commercial purpose; the service-message exception in CASL s. 6(6) is the fallback), the same class as `coOwnerNoticeHtml`. Identification and contact line present (FIELDLOGICHQ_CONTACT_EMAIL). The owner-notice names the new billing owner by name only, never an address. The code email fails closed (no key or no address: the step is refused, `step-code-server.ts:91`).

**Personal data.** The code is never stored (keyed digest of a sealed challenge). What is stored: two hash rows in `two_step_code_uses` (a person-bound sha-256, no code, no address). The after notice in `sessionStorage` holds the club name and owner names, removed on read; Privacy `:67` already says browser storage is for the product's own use. `devCode` only when `NODE_ENV === 'development'` and a reserved test address (`:113`); a production build, staging included, never returns it.

## What the product does today / findings
1. **SHOULD-FIX (code, before the promote): the code marks are not swept on time.** `step-code-server.ts` writes the two rows (`spendChallenge` :72-78, the proof upsert :162-166) but never runs the cutoff delete. The only deleter is `recordCodeUse` (`lib/two-step-codes.ts:157-160`), which runs only when someone enters an AUTHENTICATOR code. A person with no two-step never does. So the rows live until some other person next enters an authenticator code, and the Data Dictionary and the file header ("the 5-minute sweep keeps the mark") describe a clock that this path does not start; the review brief's "≤ 15 minutes" is not what the code does. Hashes only, deleted with the account, low sensitivity, but Privacy `:37` and `:484-486` promise "a short-lived record … cleared the next time you enter a code". Fix: run the same `delete().lt('used_at', cutoff)` at the top of `issue()` and `checkEmailedCode()` (one line, no schema). Then true in step with the sentence.
2. **SHOULD (next dated version, words only):** Privacy `:37` and `:484-486` are written for "if you use two-step". Add: "If you make someone an Admin or an owner, or step down as an owner, without two-step, we email you a one-time code; we keep only a one-way record that it was used, for a few minutes." Minor under §13 (no new kind of data about a new group of people, a hash). No notice email.
3. **SHOULD (security, not law):** the try and send limits are in memory per server instance (`:50-51`), as the authenticator window's are; the 10-minute code is one in a million per try. Fine as ruled; a database count would be stronger.
4. **NOTE:** the audit sentence for the Leave ending is written as a removal by the person themselves ("Stepped down as owner and left the club"); the log lists it under Removals (`lib/audit-log-scope.ts`), accurate.

**Owner ruling 2026-12-23 on finding 2:** agreed. The sentence rides the next dated Privacy version, with no notice
email. Finding 1 was applied in commit `785dbe336`.

## Recommendation
1. Apply finding 1 before promote. 2. Add the finding 2 sentence to the next dated Privacy / Data Terms version (it can ride the Camps Session 6 version). 3. No policy version is needed for 3C itself. 4. `/docs`: the help line "no emailed codes" changes (already on the prompt).

### Audit-log scope note (`AUDIT_LOG_SCOPE_WORDING.md`)
Add one line (not written there; this review may touch no other file): **Re-verify 2026-12-23, Club seats 3C:** two new sentences on existing actions, no new kind: `role_changed` + `steppedDown` "Stepped down as owner: now an Admin" (and `stepDownPutBack` "Step-down put back: another owner stepped down at the same moment"), and `member_removed` + `steppedDown` "Stepped down as owner and left the club" (`lib/member-audit.ts`). The window's two lines already name them ("an owner who left the club"; "co-owners made and owners who stepped down", `lib/audit-log-scope.ts`); ids only, written before the change; still owner only; "isn't listed here" holds. Words only, no new promise.

## Sources
Code only (paths above); Terms and Privacy `2026-12-21`; `CASL_MEMBER_INVITE_EMAILS.md` (same class as the co-owner notice). No statute text re-fetched.

## Lawyer's eye needed?
No.
