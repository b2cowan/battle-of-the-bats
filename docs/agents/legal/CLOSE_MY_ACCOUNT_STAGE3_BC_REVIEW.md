# Close my account Stage 3 B, C and S3-5: the new emails, the refusals, the payer's name
**Last verified:** 2026-12-14 (code read on `dev`, uncommitted; report only, no law re-read: the CASL and PIPEDA conclusions rest on the earlier rows in `LEGAL_INDEX.md`, "Free time, the same rules" 2026-11-20 and `ACCOUNT_DELETION_AND_RECORDS.md`)
**Re-verify by:** the first Québec customer; the close window's words are built; the next Terms version
**Depends on facts:** `LEGAL_FACTS.md` § two privacy roles; Terms `2026-12-11.md` §3, §6, §8

## Question(s) this answers
Are the four new emails, the hand-over refusals and the plan page's payer line lawful and true to what the Terms, Privacy Policy and Data Terms promise?

## Finding
- **CASL: none of the four is a commercial message on its face** (`org_co_owner_notice`, `team_handed_over_to_you`, `team_handed_over_by_you`, `team_owner_stepped_in`; `lib/email.ts:1983-2057`). No offer, plan name or price. The one sentence that points at buying ("take it up with your own card on Plan & billing", `:1987-1989`, `:2029-2031`) states what the recipient must do to keep a service of an account they are in; if it were read as a commercial purpose, the exemption for information about an account the person is currently involved in (CASL s. 6(6)) would carry it, as for the free-time ending email. Each names the sender (the product shell) and gives support@ as contact. No unsubscribe needed. Recipients are the account's own address through `reachableEmail`; no mail goes to a closed or banned account.
- **PIPEDA / Law 25, names:** the closer's, old owner's and new co-owner's names go only to people on the same team or club, who already see them there. Acceptable. The plan page names the payer to the new owner (`TEAM_PAYER_WORDS.notYours`, `lib/team-payer.ts:101`): a fact the new owner needs to act on, shown to that team's owner only, falling back to "the payer's" once the payer has left the staff. Acceptable.
- **Refusals disclose a colleague's account state** (`lib/team-handover-words.ts:21-24`): closed their account, "can't sign in right now" (a ban or suspension), already owns a paid team, already has free time. Each is a fact about a named person, told to someone who only needs to know "not now". Not unlawful (the owner chose that person from the team's own staff list), but more than the purpose needs (PIPEDA 4.4, 4.5 limiting collection, use and disclosure).
- **The Terms promise what the product no longer does** (not yet on production; same trigger as the release that carries Close my account):
  - §3 "Only an organization's or portal's owners can buy, change or cancel its plan" (`2026-12-11.md:36-38`): on a handed-over coach team only the payer may open the card, move, cancel or keep (`app/api/billing/portal/route.ts:17-20`), and the payer is no longer an owner.
  - §6 "Your invoices ... are always available from your billing page" (`:121`): the old owner has no billing page. Owner accepted the gap; the sentence still says "always".
  - §8 renewal, price-change and failed-payment notices go to "the account owner" (`:136-146`, `:171`): the person charged is not an owner. Moot while the plan is set not to renew; live if support or the payer undoes the ending.
- **Accepting Terms again: not needed.** A new owner who buys goes through checkout, which refuses without current Terms; owning a team is not a purchase. The same Terms version that fixes the three sentences above is the one point to classify minor or material under §18.
- **Step-in is automatic** (`lib/account-close-server.ts:340-370`): the head coach gets ownership without a yes and learns by name that the closer closed their account. No close-window words exist yet to tell the closer this.

## Recommendation
1. Before this reaches production: fix §3, §6, §8 either in the product (the payer keeps a way to their own invoices and to undo or cancel, even when no longer an owner) or by one Terms sentence each. Product fix recommended.
2. Replace the four refusals with one neutral line ("They can't take this team over right now."), keeping the one-paid-team rule in help.
3. When the close window is built, it must say the head coach becomes owner automatically and is emailed the closer's name.
4. Step-in email: prefer "X is no longer the team's owner" to "closed their account".
5. `/accounting`: is "Your past receipts stay in your email" true for every payer?

## Sources
Code only (paths above); statute text not re-read this session.

## Lawyer's eye needed?
Not a gate. When the owner chooses: whether automatic assignment of ownership (a head coach, no yes) is an "automated decision" under Law 25 before a Québec customer; whether handing a team's player records to another adult staff member needs notice to families (the coach's or club's own duty, flagged only).
