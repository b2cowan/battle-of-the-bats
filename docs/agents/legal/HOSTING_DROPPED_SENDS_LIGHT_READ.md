# Alerts and emails that never left — did we break a published promise?
**Last verified:** 2026-12-13 (code-time light read of the fix, commits `5627dbcd8`, `832a72482`, `63b5f06f5`)
**Re-verify by:** a trigger — the next Privacy version (carry the follow sentence below); a new kind of alert or email
added to a request path; a policy that starts promising the feedback receipt
**Depends on facts:** `LEGAL_FACTS.md` § FieldLogicHQ's two privacy roles; § Where data lives (the browser push services
in the subprocessor list)

## Question(s) this answers
1. On our host, sends a request started without waiting were cut off once the reply went back (39 places; plan
   `docs/projects/active/HOSTING_DROPPED_SENDS_FIX_PLAN.md`). Did any published policy, terms page, help article or
   on-screen line promise one of those alerts or emails, so that the non-delivery broke a promise?
2. Does the fix — now actually sending what was always designed to send — raise a CASL or privacy point?

## Finding
- **No contract term was broken.** The Terms' email promises (purchase details §16, the 30-day renewal and price
  notices) run through paths that were already waited for, or through the daily job; none is among the 39. The Data
  Terms and Payments Terms promise none of these notices. Privacy's score-alert line ("your browser gives us a
  notification address so we can send them") states a purpose, not a delivery.
- **Product promises were broken whenever a send was cut off.** These are the product's own words, on screen and in
  help, and some say the email *has gone*:
  - Score alerts to fans: `components/public/AlertsNudge.tsx:124` ("A push here the moment … scores or finishes"),
    `lib/help-content/tournaments.tsx:1986, 2015, 2806`, `lib/tournament-guidance.ts:195`.
  - Staff bells: `lib/help-content/tournaments.tsx:2296` (everyone who can open Results is told of a score),
    `lib/help-content/org.tsx:977` (a no-show tells whoever runs check-in).
  - House league: "We'll email you if a spot opens" (`components/league/RegisterForm.tsx:646, 766`,
    `app/[orgSlug]/league/[seasonSlug]/status/YourSignup.tsx:341`, `lib/league-pay-words.ts:34`, and the sent
    confirmation emails); "the family is emailed" for a refund and a price change
    (`lib/help-content/house-league.tsx:2146-2147, 2219-2220`).
  - Staff access: "We've emailed them what changed" and "We'll email them to say their access is paused"
    (`components/admin/kit/club/ManageMemberDialog.tsx:347, 384, 829`).
  - Tryout: "A confirmation email has been sent to …" (`components/rep-teams/TryoutRegisterForm.tsx:171`).
  - Game-day reminder after a game moves: the event setting "Sent the evening before each team's first game"
    (`app/[orgSlug]/admin/tournaments/settings/event/page.tsx:1531`).
  - Not affected: the feedback receipt (no promise anywhere; the window says only "Thanks — we've got it"), the
    tournament registration emails (already waited for), the plan emails above.
- **Exposure: low, and now closed.** No fine or statute attaches to a notice we said we would send and did not; the
  harm is a family or staff member not told something (a waitlist spot, a refund, a role change). Production counts at
  the fix (`HOSTING_DROPPED_SENDS_FIX_PLAN.md` Phase 0) show small volumes, and no record says which sends were lost, so
  no one can be told individually. Not a breach of security safeguards under PIPEDA (nothing went to the wrong person
  and nothing was exposed), so nothing to report or record as one.
- **CASL: no change.** Every send is the one already designed and already read: invitations and access emails
  (`CASL_MEMBER_INVITE_EMAILS.md`), purchase and transaction emails (`CASL_PURCHASE_DETAILS_EMAIL.md`), the tryout
  receipt (transactional; the form's own comment), house-league family emails (registration the family made), score
  alerts (a push the person turned on, carrying a score, nothing for sale). Waiting for a send does not change what it
  says or who gets it. No wording changed.
- **Privacy: no change from the fix.** The push services are already in the subprocessor list ("Your browser's push
  service"). Dead push addresses are still removed when the service says they are gone.

## Found on the way — not caused by the fix
- **Privacy says follows stay on the device; a signed-in fan's follows are kept on their account.** Privacy
  `lib/legal-documents/privacy/2026-12-11.md:61-65`: "teams you choose to follow on a tournament site … stay on your
  device" and, for alerts, "We don't ask for your name or email." Since fan accounts, a signed-in fan's follows are
  saved against their account (`fan_follows`, with `user_id`), and their alerts reach every device they are signed in
  on. The policy describes the anonymous path only. Low harm (public teams, the person's own choice), but it is a
  sentence the product does not keep. **Carry to the next Privacy version:** add that a signed-in account keeps the
  teams it follows, to send its alerts, and they go when the account is deleted (confirm the deletion path removes
  them before writing that).

## Recommendation
- Nothing to change in any policy for the fix. Ship it; it makes the product's words true.
- Do not try to tell past recipients: no record exists of which sends were lost.
- Carry the follow sentence above to the next Privacy version (row in `LEGAL_INDEX.md` "Carry-forward").

## Sources
- No new source opened. CASL readings applied from the existing topic files named above (s.1(2), s.6(1), s.6(6), read
  2026-11-06/07); PIPEDA breach-of-safeguards definition as in `BREACH_PROCEDURE.md`.

## Lawyer's eye needed?
No — nothing here carries real exposure. The follow sentence is a drafting fix for the next version.
