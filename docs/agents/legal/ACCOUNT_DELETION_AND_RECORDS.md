# Closing an account that club records name

**Last verified:** 2026-11-30
**Re-verify by:** 2027-11-30, or a trigger — an account-closure build; the first deletion request from a person records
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

## Sources
- [PIPEDA, Schedule 1](https://laws-lois.justice.gc.ca/eng/acts/P-8.6/page-7.html) (current to 2026-11-12) — accessed 2026-11-30
- [OPC, Personal Information Retention and Disposal](https://www.priv.gc.ca/en/privacy-topics/privacy-for-businesses/appropriate-handling-of-personal-information/gd_rd_201406/) — accessed 2026-11-30 (disposal once the purpose is met "unless otherwise required to be retained by law"; says nothing specific on account closure)

Both read through a fetch helper in quoted fragments.

## Lawyer's eye needed?
Yes, not a gate: whether a person's name may stay on a club's records after they ask for deletion, and on whose
authority (the club's as its records, or ours); and Law 25 before a first Québec account.
