# Close my account Stage 4: the in-app close screens, the closed email, the reopen page
**Last verified:** 2026-12-15
**Re-verify by:** Stage 6 (the nightly wipe) is built; or if: the close's words, the closed email or the reopen page change; the privacy policy's §9 is republished
**Depends on facts:** the served privacy policy 2026-12-11 §9 ("When it is closed, we delete it"); the store-app draft `drafts/PRIVACY_POLICY_STORE_APP.md` A6; the close bans sign-in for 10 years (`CLOSE_BAN`), lifted by the undo; no wipe route exists until Stage 6

## Question(s) this answers
- Do the close screen, the closed email (`account_closed`), the reopen page and the owners' "payer stopped" email promise only what the product does? Are the emails CEMs under CASL? What must the privacy policy add?

## Finding (code read 2026-12-15, report only; not legal advice)
- **CASL:** the closed email goes to the account's own address, carries no offer and its button undoes the person's own act: most likely not a CEM (fallback s. 6(6) lifts consent only, so keep every promotion out of it). No unsubscribe needed; support@ is named. The owners' email follows the S3-6 finding. The undo token is not logged in production.
- **Applied in the build (2026-12-15):** "deleted for good" → "we delete your sign-in and contact details; records a club or the law makes us keep stay" (screen undo line, email `fine`, reopen spent line); "comes back as it was" → "comes back with its teams and clubs; phone alerts, calendar links and invitations are not restored" (closed screen, email, reopen done line); records keep "only the name the club knew you by" (not "a bare name and nothing else"); the paid-for note says the owners are told "with your name"; the step-in email says the closer "is no longer the team's owner"; a child's records line says to write to the club to ask for deletion.
- **MUST before Stage 4 reaches production:** the words "we delete your sign-in and contact details" and "the team is deleted" (the only-coach bands) are true only once Stage 6's wipe runs. Ship Stage 6 with or before Stage 4 in the same release.
- **MUST (from Stage 2, still open, Stage 6):** addresses inside club history rows (the member history log) are not cleared by the wipe.
- **SHOULD, built 2026-12-15 on the owner's yes:** an undo that keeps a payer-stopped plan renewing now emails the team's owners (`team_plan_renews_again`): it renews again on the same card, nothing to do, no reason given, no offer (a service notice like the stop email).
- **NOTE (Stage 6, CASL):** copy a marketing opt-out to the address level at the wipe so an unsubscribe outlives the account.
- **Privacy policy must add** (publish the A6 draft with the release that carries this): the 14-day hold and the undo email; the kept name per club; the closure record (a bare account id, no retention clock); the Firebase 180 days; the owners' and head coach's emails that name the closer; the email log keeps the closer's address on its own clock.
- **Lawyer's eye (not a gate):** hold-then-wipe plus a kept name against PIPEDA 4.3.8 / 4.5.3 and the store deletion rules; Law 25 on the automatic head-coach step-in; on whose authority a club keeps a name.
- Checked fine: Stage 3 recs 2 and 3 met (neutral refusals; the screen names the step-in); no-refund line before the button; the reopen page writes nothing on open; the closed email goes before the steps that cannot be put back.
