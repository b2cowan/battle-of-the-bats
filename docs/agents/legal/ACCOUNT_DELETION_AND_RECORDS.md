# Closing an account that club records name

**Last verified:** 2026-11-30 (law); 2026-12-14 (Close my account Stage 2 code read)
**Re-verify by:** 2027-11-30, or a trigger — the policy's closing section is frozen; the day-14 wipe is built (Stage 6); the first deletion request from a person records
name; the first Québec account (Law 25 not read here); Bill C-36 passes
**Depends on facts:** `LEGAL_FACTS.md` § two privacy roles

## Question(s) this answers
May a club's Remove keep the account of a person the club's records name? What happens when that person asks us to
delete their account?

## Finding
- **PIPEDA Schedule 1, 4.5.3:** information no longer required "should be destroyed, erased, or made anonymous", with
  guidelines and procedures for destruction. 4.5.2: retention guidelines "should include minimum and maximum retention
  periods" (guidance wording).
- **4.3.8:** consent may be withdrawn at any time, "subject to legal or contractual restrictions and reasonable notice";
  the organization "shall inform the individual of the implications".
- PIPEDA has no free-standing right to erasure in the text read. **Our own policy promises more than the Act's words:**
  Privacy `2026-11-28.md:251` "When it is closed, we delete it, except where we must keep records (below)" and `:351`
  "ask us to close your account and delete your information, except the records the law makes us keep (§9)".
- A club's money, document and email records are the club's (we are its service provider). Nothing in §9's list says
  that a record naming who did the work keeps a person's account alive.

## What the product does (2026-11-30, built on dev, uncommitted when written)
- 14 links from records to an account block its deletion, the same set on dev and production
  (`lib/member-account-keep.ts` `ACCOUNT_RECORD_LINKS`), and 4 more are refused by a database guard
  (`ACCOUNT_GUARDED_LINKS`).
- Club **Remove**: the membership goes, the account is kept, the window says so.
- Staff **Delete this person**: refuses, deletes nothing (before: it failed after deleting the person's solo free coach
  teams).
- **So the §9/§11 deletion promise cannot be kept for such a person.** That was already true before this change: the
  delete failed in the database.
- No self-serve account deletion exists (searched `app`, `components`, `lib`; only the staff action and the club's
  organization-deletion request).
- Found on the way: a membership-only removal leaves the person's rep-team staff seats in place (nothing ties them to the
  club membership). Club pages are closed to them (`lib/api-auth.ts` needs the membership), but they stay listed as team
  staff. The review read the senders: their coach calendar link, team emails and push notices still reach them. The
  Remove window and help now say coaching is ended in Rep teams; ending it on removal is an owner call. Route to `/plan`.

## Recommendation
1. **Ship the Remove change.** Removing someone from a club is not closing their account; no published text read
   (Privacy, Terms, Data Terms 2026-11-28, deletion passages) promises deletion on removal. The removal email's "Your
   account … [is] unaffected" is now true for these people too.
2. **Build "close an account" (`/plan`, owner call):** sign-in and contact details removed, no access anywhere, a bare
   name left on the records that need a "who". Unverified lead: the sign-in provider offers a soft delete that keeps the
   row records point at; it would not clear memberships by itself.
3. **Until then, a request:** answer within 30 days (§11), remove their memberships, block sign-in (**Ban this
   person**), and tell them what is still held and why (4.3.8). Do not tell them the account is deleted.
4. **Next privacy version:** a §9 sentence, only once approved, e.g. "If a club's records name you as the person who did
   something (for example a money entry), those records keep showing it was you after you leave or close your account."

## Close my account Stage 2, the engine (build review 2026-12-14, code read; the law read of 2026-11-30 stands)
The trigger "an account-closure build" fired. Checked against `docs/agents/legal/drafts/PRIVACY_POLICY_STORE_APP.md` §9
"Closing your account" (draft A6, not yet frozen) and the Stage 2 code.
- **Fine, as drafted:** the kept-as-who placeholder (no reachable address, random password, banned for good, profile
  emptied) with, per club, the name THAT club knew the person by is the draft's "a bare name … no email address, no phone
  number and no sign-in behind it". A removed person is no longer shown by their address, nor by their own self-written
  account name (only the club's name, else "a coach"): privacy-positive. The kept name lives in the sign-in account's
  server-only metadata, keyed by club, read only for that club.
- **Fine:** no email to a closed or banned account except the two closure emails (CASL never requires a send); a club
  inviting a closed address gets the row written and no email, and is not told (discloses nothing about the closure).
- **Defect against the draft (MUST before §9 publishes; route to `/plan`, Close my account Stage 6):** the draft promises
  a bare name "with no email address" and "we can no longer tell whose account it was", but (a) the club's member history
  log shows the address of people no longer in the club in its email column, and (b) addresses are saved INSIDE club history
  rows (the "member removed" row's payload, and any other history payload that copies an address); the day-14 wipe clears
  columns (SCRUB_COPIES) but no address inside a history row. Either the wipe clears the closing person's address from those
  payloads, or the policy says those history rows keep it. Recommended: clear it (it matches the promise and the club keeps
  the name).
- **Defect against the draft (route to `/plan`):** club records stay "while the club's organization exists"; the kept name
  for a club must go when that club's organization is deleted (nothing removes that club's key today), and a placeholder
  left with no club name and no record naming it can then be deleted.
- **Owner question, with S2-3:** a support ban now stops all email to that person. If they still own a paid plan, Terms §8
  promises the owner notice before a price change (30 days' email notice); a ban that silences that mail breaks our own
  promise. Either plan mail still reaches a banned owner, or a ban of a paying owner also ends or hands over the plan.
- **Owner question (low):** the payouts page shows the stored address of whoever agreed to the Payments Terms after they
  leave. The policy already says that record keeps the address (§9); SHOWING it to the club is a choice. Recommended: show the
  kept club name, keep the address in the record.
- **Wording at publish (A6 reconcile):** "your name … wiped for good" sits beside "keeps a bare name"; say plainly that the
  name kept is the one each club knew you by, shown only on that club's records.

## Sources
- [PIPEDA, Schedule 1](https://laws-lois.justice.gc.ca/eng/acts/P-8.6/page-7.html) (current to 2026-11-12) — accessed 2026-11-30
- [OPC, Personal Information Retention and Disposal](https://www.priv.gc.ca/en/privacy-topics/privacy-for-businesses/appropriate-handling-of-personal-information/gd_rd_201406/) — accessed 2026-11-30 (disposal once the purpose is met "unless otherwise required to be retained by law"; says nothing specific on account closure)

Both read through a fetch helper in quoted fragments.

## Lawyer's eye needed?
Yes, not a gate: whether a person's name may stay on a club's records after they ask for deletion, and on whose
authority (the club's as its records, or ours); and Law 25 before a first Québec account.
