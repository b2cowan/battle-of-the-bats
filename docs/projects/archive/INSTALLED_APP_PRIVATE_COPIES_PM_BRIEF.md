# Installed app: no copies of private pages or files — PM Brief

**Plan:** [INSTALLED_APP_PRIVATE_COPIES_PLAN.md](INSTALLED_APP_PRIVATE_COPIES_PLAN.md) (written 2026-11-30)

**What it does:** stops the phone app keeping copies of private pages and files, and removes the copies already kept.

**Why it matters:** the app saves public pages so scores can be read with no signal. It was also saving things it should
not: a family's house league sign-up page and a house league coach's team page on a club's own web address, club photos
(including ones a family later says no to), a business's sponsorship invoice, and a volunteer evaluator's private tryout
link. On a shared phone these could be seen again with no signal.

**Who benefits:** families, sponsoring businesses, volunteer evaluators, and clubs that make privacy promises to them.
All plans.

**Expected impact:** nothing looks different with a signal. With none, a private page shows the offline screen, a saved
club page shows without its photos, and tournament scores work as before.

**Priority:** High. Small (one session, no database change), and it must be live before club photos are switched on.

**Success criteria:** automated tests show nothing private is saved on either web address; a new private-link page cannot
be added without the build failing until it is covered.
