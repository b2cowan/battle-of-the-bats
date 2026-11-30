# Coach trades, Session 4D built — the club's notice, window and switch
**Last verified:** 2026-11-29
**Re-verify by:** Session 4E's `/marketing` words pass (a changed notice or window sentence comes back here); the club's
notice gains a person's details beyond a coach's name; Stage 5 (money moves with a trade)
**Depends on facts:** `COACH_TRADES_4C_BUILT_REVIEW.md`; Privacy `lib/legal-documents/privacy/2026-11-28.md` (§12, L361–367;
the push-service row, L208); Data Terms `lib/legal-documents/data-terms/2026-11-28.md`; Security page roles
(`lib/security-page-words.ts` L124–125)

## Question(s) this answers
Is the club's new trade notice (to the schedule's builders, else every owner and admin who can open Rep Teams), its
optional email, the club's "Coach trades…" window and the traded slot's line consistent with what FieldLogicHQ has
published; is a coach's name to the club's admins fine; does 4D lift 4C's release condition; anything MUST before hand-off?

## Finding
**No MUST against the build.** Checked in the code on 2026-11-29:
- **What the notice carries.** Title and one-line body name only the two teams and the schedule
  (`TRADE_NOTICES.club`, `lib/club-schedule-trade-words.ts`). The stored facts (the opened notice only) add each team's new
  and old time and field, the offering and accepting coach by **display name only** (`coachNames`, never the email the
  shared namer falls back to; a test holds it), and the same-time rule sentences (team names). The coaches' note is never
  read on the club's side (`tellClubOfTrade`, `clubTradesView`, the route; a test holds it).
- **Push and email** take the title and body only (`lib/notify.ts`), so no person's name leaves the product by push or
  email; push goes through the browser's push service, which Privacy L208 already names.
- **Email, CASL.** Off by default; sent only to an owner or admin who turns Email on for "Two teams traded practices" on
  their own Schedules card. It is a notice about the club's own schedule to a member of that club, with no offer or
  promotion: not a commercial electronic message, the same class as "A team handed back club time". No unsubscribe link is
  owed; the person's own preference card turns it off. Nothing in Privacy §12 is contradicted (that section is about
  promotional and family emails).
- **A coach's name to the club's admins.** The club is the organization the coach coaches for, and its owners and admins
  already see its members and coaches (Security page Owner and Admin rows, L124–125). Naming who offered and who accepted a
  change to the club's own schedule is the club's own record of its own operations; no published text limits it.
- **Who receives it.** The fallback to every owner and admin is filtered to people who can open Rep Teams, so the notice
  never reaches an admin the owner has kept out of Rep Teams (consistent with the Admin row's "unless the owner grants it"
  and with the page refusing them).
- **The window and the slot line** show team names, times, dates and the accepting coach's name to the club's owners and
  admins with the scheduler and Rep Teams: within the Admin row's access. No year is read; nothing new is collected.
- **Switching off** sends 4C's existing "ended" notice to both teams' coaches (already reviewed); the person who switched
  is not told.
- **4C's release condition.** "And the club is told" (the coach's offer lead, the page's sentence after an accept) is now
  true: the accept route sends the club's notice. The condition becomes **ship 4C and 4D together** (and mig 567 first):
  neither is promotable alone.

## Recommendation
- **SHOULD (a product promise) — the switch's hint.** "…The time moves when both agree, and you’re told each time." is said
  to whichever owner or admin opens the window, but the notice goes to the schedule's builders (and to every owner and
  admin only when none remains). An admin who didn't build the schedule is not told, so "you’re" can be untrue for the
  reader. Say "**and the club is told each time**", the same words the coaches' screens use. *(Applied in this session.)*
- **NOTE — no published text needs a change.** The Security page's Owner and Admin rows already cover what the window
  shows; the Privacy Policy and Data Terms are silent on internal notices of this kind, as for every sibling club notice.
- **NOTE for 4E's words pass:** keep the push and email limited to team and schedule names; if a name is ever added to the
  title or body, it leaves the product by email and push, and this review should be re-run.

## Sources
- Product files read 2026-11-29: `lib/club-schedule-trade-words.ts` (`TRADE_NOTICES.club`, `CLUB_TRADE_WORDS`),
  `lib/club-schedule-trade-coach.ts` (`tellClubOfTrade`, `clubTradesView`, `setScheduleTrades`),
  `lib/club-schedule-send.ts` (`tellBuilders`), `lib/notify.ts` (email and push carry title and body),
  `app/api/admin/schedules/[scheduleId]/trades/route.ts`, `lib/security-page-words.ts` L124–125.
- Privacy Policy `lib/legal-documents/privacy/2026-11-28.md` §12 (L361–367) and the push-service row (L208).
- CASL position as recorded in `CASL_PRIVACY_TEAM_CHANGE_EMAILS.md` and the 4C review (operational notices to a club's own
  members are not commercial electronic messages); not re-researched (unstale).

## Lawyer's eye needed?
No — nothing new is collected, kept or published, and no customer document changes.
