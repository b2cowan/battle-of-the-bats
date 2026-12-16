# The deletion request window — Premium Coaches Portal and the Tournament plans
**Last verified:** 2026-11-20
**Re-verify by:** 2027-11-20, or a trigger — the build changes what platform-admin deletion does (subscriptions, accounts,
the deletion record); the first Québec customer; guardian accounts ship (a family then holds its own sign-in in a team's
space); Bill C-36 passes (see `PRIVACY_POLICY_REQUIREMENTS_PIPEDA.md`)
**Depends on facts:** `LEGAL_FACTS.md` § two privacy roles, § where data lives (Gmail inbox, ImprovMX, organization
deletion), § consent and email mechanics (every active owner gets the purchase email)

## Question(s) this answers
The drafted "Ask us to delete {name}?" window and its Plan & billing section (drawing
https://claude.ai/artifact/K6TYzjQ1NZSZxfug9u4Rpz tab 6; `docs/projects/active/SETTINGS_BOTH_WORKSPACES_DRAWINGS.html`),
for the Premium Coaches Portal and Tournament / Tournament Plus — the seven questions put with it. Plans:
`TOURNAMENT_PLAN_MISSING_SETTINGS_PLAN.md` Stage 2, `RETIRE_OLD_TOURNAMENT_ONLY_NAV_PLAN.md` step 2b. Owner rulings
taken as given (2026-11-20): placement last on Plan & billing, owner-only; each request recorded (A10); a request does not
cancel the plan and the window says so (A11).

## Finding
1. **This is a customer's instruction, not an individual's privacy request.** Terms §4: everything an organization puts
   in is the customer's ("It is yours"); we act as its service provider and process it "to carry out your instructions".
   Deleting the organization is that instruction. Privacy Policy §11's rights (and its 30-day promise) are about
   information **we** hold about a person (§3, §4) — the requester's own account. The window must keep the two apart,
   and the draft does: what is deleted (the organization), what isn't (your sign-in), where a person asks instead
   (privacy@fieldlogichq.ca, the §2 contact).
2. **The 30 days.** PIPEDA's 30-day limit (s. 8(3), Principle 4.9) is for access requests; nothing in PIPEDA sets a
   deadline for acting on a customer's instruction to delete its own data. Promising a **reply** within 30 days is a
   voluntary promise matching §11's tone. It is safe to make **because** the request is now recorded (A10) and so can be
   shown to have been met. Promise the reply, not the deletion date: nothing in the product deletes on a clock, and
   deletion waits on things outside our control (below).
3. **What survives deletion — the draft's "What isn't" line was too thin.** Published Privacy Policy §9: an
   organization's deletion keeps (a) our tax and billing records (about six years), (b) "our record that the deletion
   happened (the organization's name and web address, who deleted it, when and why)", and (c) copies in routine backups
   that "age out on our database host's schedule". Each person's Terms-acceptance record is tied to their account and is
   untouched. A window that names only "records the law makes us keep" understates (b) and (c). Not a falsehood, but a
   window is where a customer reads what deletion means; say all three in plain words.
4. **Accounts are not deleted.** The platform-admin deletion (`app/api/platform-admin/orgs/[id]/delete/route.ts`) has no
   account deletion in it (checked 2026-11-20: no `auth.admin.deleteUser`); people keep their sign-ins and lose the
   organization. "Your own sign-in" is accurate; the coaches' and staff's sign-ins are kept too, worth one clause.
5. **⚠ A paid plan blocks deletion — the draft's A11 line is incomplete.** The same route **refuses to delete while a
   Stripe subscription is not cancelled** (`:174-181`, "Cancel it first … then return here to delete"), and while a card
   dispute or bank debit is open (`:185-190`). A Premium owner who cancels on the billing page keeps the plan to the end of
   the paid period (Terms §8), so the subscription is still live until then. So a paying customer's request is answered
   in one of two ways only: **we delete when the paid period ends**, or **staff cancel the subscription immediately and
   delete now** — and Terms §8 gives no refund for the unused part. "Cancel it first if you don't want another payment" is
   true but does not tell the customer that deletion cannot happen before the paid time runs out unless they give it up.
   For a coach buying as an individual (Terms §16, `ONTARIO_CONSUMER_INTERNET_AGREEMENTS.md`) an early end with no refund
   must be said before they choose it.
6. **More than one owner.** The purchase email and yearly reminder go to **every active owner** (`LEGAL_FACTS.md`). A
   deletion request from one owner, confirmed only with that owner, lets one owner delete an organization the others
   run. The confirmation should go to every active owner, and deletion should wait for the sender's confirmation with the
   others copied (one confirmation is enough — a co-owner can object in reply).
7. **Families' information.** Deleting a team or organization deletes families' contact details and children's records
   it held. As service provider we follow the customer's instruction (Terms §4); the families' relationship is with the
   club or coach (Privacy Policy §5: "please contact the club first"), and nothing obliges us to notify them. No change to
   the window beyond asking the requester to download what they need first (Terms §9 says the same at plan end).
8. **Where requests land.** The route emails `fieldlogichq@gmail.com`; privacy@fieldlogichq.ca forwards into the same
   Gmail through ImprovMX (`LEGAL_FACTS.md`). Same inbox, two addresses. Sending the request to **privacy@** keeps every
   deletion request under the one address the policy names. Nothing new reaches a supplier either way: ImprovMX and Gmail
   already carry privacy@ mail.
9. **The record (A10).** Privacy Policy §3 already lists "a request to delete your organization" among what we hold "to
   answer you", so recording it is not a new purpose. §9 says nothing of how long it is kept. Keep it with the
   organization; on deletion it becomes part of "our record that the deletion happened" (which §9 already promises, with
   the same fields: name, web address, who, when, why). Hold no more than the email holds today, plus its status and when
   we answered.
10. **CASL.** Our reply is a response to the owner's own request with no commercial purpose: not a commercial
    electronic message. Keep it that way — no win-back offer, no "come back" pricing in the reply.
11. **Staff who are not owners.** They never see this door, and the window is not their route: Privacy Policy §11
    (privacy@) covers their own information, and §5 sends members to the club. No change here. The missing "close my
    account" door on the Account page is a separate gap (policy: "email privacy@").

## What the product does today
- The window and route (`components/admin/kit/club/SettingsKit.tsx:351-373`; `app/api/admin/org/request-deletion/route.ts`):
  owner only, emails the Gmail inbox (org name, slug, id, owner email, plan, reason, time), **records nothing**, sends the
  owner nothing.
- Platform-admin deletion: refuses an active subscription and money in flight; deletes the organization's rows and files;
  leaves accounts; keeps the deletion record (Privacy Policy §9).
- A Tournament or Premium owner has no deletion door at all today (club Settings only); a cancelled Premium coach none.

## Recommendation
Apply to the window and its section (drawing tab 6, wording v0.2; the build takes it from there):

**Section (last on Plan & billing):** "Delete {name}" · "Ask us to delete {what} and everything in it. Nothing is deleted
until you confirm by email." · white button, red words: "Request deletion…" · once sent, until answered: "Request sent
{date}. We'll reply to {owner email} within 30 days."

**Window:**
- Title: **Ask us to delete {name}?**
- "We'll reply by email to {owner email} within 30 days. Nothing is deleted until you confirm." With more than one owner:
  "We'll reply to {name}'s owners within 30 days. Nothing is deleted until you confirm."
- **What is deleted** — Premium: "The team's Coaches Portal and everything in it: every season, the roster and families'
  contact details, money records, documents, and the tournaments you run." Tournament: "The organization and everything
  in it: every tournament with its teams, schedule, results and registrations, your staff list, and the payment records
  here." Then: "Download or print anything you need to keep first."
- **What isn't** — "Your own sign-in, and your coaches' (or: your staff's). They lose access to {name}. To close your own
  account, or to ask what we hold about you, email privacy@fieldlogichq.ca." · "Our records of what you bought, and a
  note that {name} was deleted, by whom, when and why (our privacy policy, section 9)." · "Copies in our backups, which
  expire on their own."
- **Paid plan (Premium, Tournament Plus) — replaces the A11 line, owner call L-A, ⚖ ruled yes 2026-11-20** (and L-B, copy
  every active owner, ruled the same day): "{Plan} is paid until {date}. We can
  delete {name} then, or now. Deleting now ends {plan} early, and the time left isn't refunded. Tell us which when we
  reply." — and no "Cancel it first" pointer (cancelling does not make deletion sooner).
- Online payments part (Tournament Plus with payouts): unchanged, shipped text — except "Export them first from
  Accounting" must name a page the organization has (a build check, not wording).
- "Why are you leaving?" (optional) · "For our records. You can leave it empty."
- Buttons: "Don't send" · red "Send deletion request".

**Build:** send the request to privacy@fieldlogichq.ca; record it (A10: organization, who asked, when, reason, status,
when answered; kept with the organization, then as part of the deletion record); email the confirmation to every active
owner; the reply carries nothing commercial.

**Privacy Policy, next version:** one §9 clause — a deletion request and our answer are kept with the organization, and
after deletion as part of our record that it happened. §3's row already covers holding it. Carried forward in the index.

## Sources
- Personal Information Protection and Electronic Documents Act, s. 8(3) and Schedule 1 Principles 4.1, 4.5.3, 4.9 —
  via `PRIVACY_POLICY_REQUIREMENTS_PIPEDA.md` (verified 2026-11-05, not stale).
- FieldLogicHQ Terms of Service 2026-11-17 §4, §8, §9, §16 (`lib/legal-documents/terms/2026-11-17.md`) — read 2026-11-20.
- FieldLogicHQ Privacy Policy 2026-11-17 §2, §3, §5, §9, §11 (`lib/legal-documents/privacy/2026-11-17.md`) — read 2026-11-20.
- Code: `app/api/platform-admin/orgs/[id]/delete/route.ts:97-98, 174-190`; `app/api/admin/org/request-deletion/route.ts` —
  read 2026-11-20.

## Lawyer's eye needed?
No for the window. Optional, low: whether one co-owner's confirmation should be enough to delete an organization others
own (finding 6) — a governance question the Terms do not answer today, worth a line in the Terms' next version.

## Addendum 2026-11-20 — the NEW words as built (Settings in both workspaces, Session 1): CASL + promise check
Read: `lib/org-deletion-words.ts`, `orgDeletionReceivedHtml` (`lib/email.ts:1964`), `acknowledge()` (`lib/org-deletion-requests.ts:111`),
`app/api/platform-admin/orgs/[id]/delete/route.ts`, `supabase/migrations/514_a_deletion_request_is_recorded.sql`, Privacy Policy 2026-11-17 §9.
No new outside source opened (CASL text already read; see `CASL_PURCHASE_DETAILS_EMAIL.md`).

1. **Acknowledgement email — OK, one wording change.** Not a CEM (no commercial purpose; a reply to the owner's own request), so no
   s.6 sender-identification or unsubscribe duty; the signature line plus Reply-To privacy@ is more than a non-CEM needs. Requester's
   email shown to co-owners: fine (same organization, same class as "Bought by" to every owner); the reason is NOT in the email
   (good, keep it out). Matches L-B (one owner's confirmation is enough, a co-owner objects in reply). **Change:** "confirms by replying
   to that email" reads as this email. Use: "Nothing is deleted until an owner confirms in answer to our reply." Runbook point (not
   wording): if one owner objects, staff hold the deletion.
2. **Club "What is deleted" / "What isn't" — accurate, nothing overstated.** The cascade removes the club's rows and files; accounts
   are not deleted (no `deleteUser` in the route); `team_org_links.linked_org_id` is ON DELETE CASCADE, so a coach's own linked
   Premium workspace survives and only loses its link, while a team the club took over (ownership transferred, `org_id` moved) goes
   with the club. Optional clause for the club window only: "A coach's own Coaches Portal stays theirs; it loses its link to {name}."
   When guardian accounts ship, the people clause needs "and families'" (existing re-verify trigger).
3. **Export lines — OK.** Nothing in them is a promise we break ("deleted with everything else" is true of our copy; Stripe and the
   club's own bank hold their own records, and the window already says "Download or print anything you need to keep first").
4. **The record (mig 514) — matches finding 9 and Privacy §9 as published.** Holds: organization name and web address, who asked
   (email as text, no account link), the optional reason, status, times, the staff email that closed it. It holds no more than the
   request email held. §9's "who deleted it, when and why" covers it. **Carry-forward §9 clause still OWED (do not edit the
   published policy), restated with the one fact finding 9 missed — the requester's email address and the reason outlive the account:**
   "If you ask us to delete an organization, we keep your request (the email address you used, the reason you gave if any, when you
   asked, and when and how we answered) with the organization. After the organization is deleted we keep it as part of our record
   that the deletion happened. Closing your account does not remove it." Two notes: a withdrawn or answered request for an
   organization that is later deleted stays as an orphan row (`markDeletionRequestDeleted` only marks sent/answered): harmless, covered
   by the clause as worded; and the reason is free text that can name a person (backlog L16 class), so the hint should read
   "For our records. Please don't name anyone. You can leave it empty."
5. **Club Settings card's hint — soft over-promise, owner call.** "Permanently remove your organization and all its data. This can't be
   undone." implies the button deletes at once and that everything goes; records, the deletion note and backups survive and nothing
   is deleted until the owner confirms. The window corrects it, so not a defect, but the card is where the customer first reads it.
   Recommended: reuse the ruled section line, "Ask us to delete {name} and everything in it. Nothing is deleted until you confirm by
   email." (`ORG_DELETION_WORDS.section.body`), the same as the other two workspaces.

## Addendum 2026-12-16 — the window now reaches cancelled accounts
Change (owner 2026-12-16): an owner whose plan is cancelled can send the request (Premium, Tournament, Tournament Plus;
League and Club from the bottom of Plan & billing). Read: `lib/org-deletion-words.ts`, `lib/online-payment-words.ts`
(`delete.export`), Terms 2026-12-11 §9, Data Terms 2026-12-11 §11, Privacy Policy 2026-12-11 §9.

1. **Opening the door is right.** Data Terms §11 already says we delete a lapsed organization's information sooner "if your
   owner asks". No policy text needs to change.
2. **Two sentences can't be followed by a cancelled account**, whose tools are closed (a cancelled organization is held on
   Plan & billing; a Premium coach keeps only Basic tournament records): "Download or print anything you need to keep first."
   and "… Export them first from {Accounting | Payouts …}." Not a false statement about deletion, but the owner could
   confirm believing no copy is to be had. Recommended, **cancelled accounts only**:
   - "Your downloads are closed while your plan is cancelled. If you want a copy of your records, ask us when we reply,
     before you confirm."
   - "Your payment records here are deleted with everything else. Ask us for a copy before you confirm." (in place of the
     export line).
3. **Promise it creates:** staff must be able to produce that copy. Data Terms §11 already commits to one "within 30 days"
   on an owner's written request (its bullet opens "While you use FieldLogicHQ"; the Data Terms apply for as long as we
   hold the data). **Not checked:** whether platform admin has a tool that produces it.
4. **Unchanged:** "They lose access to {name}", the owner-reply lines, "What isn't", and the paid line (never shown once
   cancelled).

**Lawyer's eye needed?** No.

**Ruled and built 2026-12-16 (owner), two changes to the words above:**
- The keep-first sentence reads "while your plan is **inactive**", not "cancelled": a Premium coach whose free time ended
  cancelled nothing and reads it too.
- On a cancelled account the owed line is the count alone ("3 families still owe today."), without "Their pay pages close
  when we disconnect.": the pages closed when the plan ended.

## Addendum 2026-12-16 — closing an account stops the club's plan renewing (owner approved, being built)
The change: a club's sole owner with an open request closes their account, and the club's paying plan is set not to renew
(to its paid-through date, no refund; undo within 14 days and before the date restores it). Read: the close words,
deletion words, engine, both close pages, `lib/plan-ending.ts:264-285`, Terms 2026-12-11 §8, §9, the close-account drafts.
The club side was not yet in the code read.

1. **No separate tick needed.** Only owners control billing (Terms §3); it takes no money, keeps the paid time, can be undone,
   and is said before the press. A card belonging to the club changes nothing: stopping a charge harms no cardholder.
2. **MUST: the emailed confirm page needs the line.** `CloseConfirmClient.tsx:133-145` draws `CloseFacts` and paid teams,
   not the club cards, so a sole owner with a request open would close there without reading it.
3. **MUST: "paid through" is only true of an `active` plan.** `PAYING` includes `trialing` and `past_due`
   (`plan-ending.ts:264`), and `deletionPaidUntil` is `active` only, so it must not be the test for sentence (3).
   - Trial, close card: "Closing stops {club}'s plan renewing. Its free trial runs to {date}, and you won't be charged."
   - Failed payment being retried: "Closing stops {club}'s plan renewing. A payment that hasn't gone through may still be
     taken." (Stripe's retry behaviour not re-read.)
   - Closed screen and email likewise: "{name}'s plan won't renew." plus the same second sentence.
4. **Closed email, "before then" over-promises** on a long plan (the link lasts 14 days; the team line has it too): "If you
   reopen your account within 14 days, and before that date, it renews again."
5. **Window sentence:** "Sending this doesn't stop your {plan} plan renewing." From the close screen: "Sending this doesn't
   stop the plan renewing." Web Plan & billing and Settings may add "To stop that, cancel on Plan & billing." Store app: keep
   the warning (no price, no link), never the pointer. Owner's call under the store rule.
6. **Public request page:** "A paid team plan won't renew, nor will the plan of a club you alone own and have asked us to
   delete."
7. **Policy text:** nothing published is contradicted. Before the close-account Terms draft is frozen, add to its §8:
   "If you are a club's only owner and have asked us to delete it, closing your account stops the club's plan renewing. It
   runs to the date it is paid to, then ends as if you had cancelled (§9), with no refund of the time already paid. If you
   reopen your account within 14 days, and before that date, it renews again." Draft §11: "a paid team" becomes "a paid
   plan". Data Terms and Privacy drafts: no change.
8. **Runbook:** after day 14 the club has no owner to warn (Terms §9 "We will try to email the owner"). Staff answer the
   open request at the address it was sent from and do not leave it to lapse.
9. **Owner questions:** tell the club's other admins that the plan won't renew; the store-app sentence in 5.

**Lawyer's eye needed?** No.

**Built the same day, and carried outside the close (owner: "fix that wording too"):** item 3's rule now also governs the
team hand-over emails and windows and Account › Plans you pay for (the Stop renewing window, its owners' email and the card
label). Applied from this addendum; no new review was run.
