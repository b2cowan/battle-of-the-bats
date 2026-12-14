# PM Brief — Alerts and emails that never leave

**Plan of record:** [HOSTING_DROPPED_SENDS_FIX_PLAN.md](HOSTING_DROPPED_SENDS_FIX_PLAN.md) · routed 2026-12-12 from the
One app Android test.

**What it does:** Makes alerts, bell notices and emails the product already sends actually arrive. Today some of them
are cut off before they leave, because our hosting stops work the moment a screen gets its answer back.

**Why it matters:** A Tournament Plus organizer pays for live score alerts to followers' phones. On staging those alerts
never went out, and production runs on the same hosting. The same happens to the staff's "Score submitted" notice and
about two dozen other notices and emails: a check-in, a team added, a team marked paid, a failed subscription payment
told to the owner, a family's refund email, the feedback confirmation, game-day reminders after a time change. Nobody
noticed, because on a developer's own machine they all work.

**Who benefits:** Tournament followers (score alerts, a Tournament Plus feature); tournament and club staff (their bell
and phone notices); house league families (refund emails); club owners (the payment-failed notice). Every plan that
carries one of these today; no gate changes.

**Expected impact:** The alerts and emails we promise start arriving. Score saves stay fast (alerts go to many phones
at once rather than one by one). Some customers will notice alerts they never got before; that is the fix working.
Separately, undoing a playoff score will take the winner back out of the next game (unless that game has been played: then it keeps the teams who took the field, owner 2026-12-13) instead of leaving them placed there.

**What the scope check found (2026-12-13):** 39 places, not about 26. The extra ones are house league family emails
(approved, waitlisted, moved up off the waitlist, declined with a refund), the staff access emails (removed, suspended,
changed) and the tryout application email. On production no tournament has saved a score since July 12, so no
follower has actually missed an alert yet; the defect waits for the first live tournament. A new automatic check fails
the build if a send is ever started without waiting again.

**Priority:** High, recommended as a release fix ahead of the app work: it sits in production today, waiting for the first live tournament, app or no app, and
the app's first release leans on these alerts.

**Success criteria:** On staging, a score saved from a second device reaches a follower's phone and the staff bell
within seconds, every time; production counts after the release show score alerts and staff notices moving; a score
save on the biggest real tournament stays quick; undoing a semifinal leaves the final's slot empty again.
