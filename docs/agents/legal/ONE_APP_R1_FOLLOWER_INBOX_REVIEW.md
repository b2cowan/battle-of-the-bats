# Followers' alerts saved to the Inbox (One app R1, Session 2) — review before the build
**Last verified:** 2026-12-18
**Re-verify by:** the build's finished code (re-read the stored columns and the deletion paths before freezing the words), or 2027-12-18
**Depends on facts:** `LEGAL_FACTS.md` (production has no families; the store app is 18+); the served texts
`lib/legal-documents/privacy/2026-12-16.md` and `lib/legal-documents/data-terms/2026-12-16.md`

## Question(s) this answers
Session 2 of `docs/projects/active/ONE_APP_R1_BUILD_PROMPT.md` saves a copy of each follower alert we already push
(score, schedule change, playoffs set, champions, announcement) for a signed-in follower, listed in their Inbox. What is
new personal information, how long to keep it, what the policies must say, whether a new version and notice are needed,
CASL, and the Data Terms.

## Finding
1. **New personal information, low sensitivity.** Today only the follow (`fan_follows`), the account-wide category
   switches (`fan_alert_prefs`: `game_alerts`, `event_news`; absent row = on) and device addresses are stored
   (`lib/fan-notify.ts:85-138`); the alert itself is sent and forgotten. A saved row adds, per person: which alerts they
   were sent and when, and **when they read each one** (`read_at`, reading behaviour). It is information about an
   identifiable account holder under PIPEDA (and Law 25 once a Québec follower exists). Content is team names, scores,
   tournament names, schedule wording and **an organizer's announcement in their own words** (can name a player:
   2026-12-02 ruling, warn and confirm, never refuse).
2. **The served Privacy Policy does not cover it.** §4 "Following and score alerts" (`privacy/2026-12-16.md:71-76`)
   describes only sending to a notification address, and ties alerts to "when you turn notifications on". §9
   (`:550`) says in-app notes are kept until deleted or until the account or club is deleted, but that sentence is about
   notes from a club; a follower is not a member. Nothing promises that alert content is never stored (the push row `:377`
   and the Security page's "sealed for that device", `lib/security-page-words.ts:78,149`, describe transport only), so no
   promise is broken; the text is simply silent and must say it before the feature is served.
3. **Version and notice.** A new dated version is needed (Privacy §4 and §9; Data Terms §11 one bullet). It is a
   **minor** change under Privacy §13: the purpose (telling you about teams you follow) is unchanged, the copy is shown
   only to the person themselves, and no new company receives it (Supabase already holds every account's data). Same
   precedent as 2026-12-02 and the opening-email draft: **no notice email, subject to a release-day count** on production
   of signed-in followers of a club on a plan with `fan_score_alerts` (0 = nothing to decide; more = ask the owner). Ride
   **the same next version as `drafts/OPENING_EMAIL_POLICY_VERSION_DRAFT.md`** (one version for the release, owner
   precedent 2026-11-30); never reuse 2026-12-16 or any served date.
4. **CASL: no change.** Scores, schedules, playoffs and champions are not commercial. An announcement is the club's own
   notice to people who chose to follow its teams, the same class as every team notice reviewed before (not a CEM;
   s.6(6) as the fallback). Saving a copy of a message we already send adds no new sending. The off switch stays the
   existing alert switches.
5. **Data Terms.** The copies of a club's announcement are Customer Data held on the club's instruction (it chose to push
   to followers). Data Terms §11 "When your organization is deleted" (`data-terms/2026-12-16.md`, §11) already covers
   club deletion **only if the build deletes the rows**. The gap is the club deleting a single announcement: the
   announcement is a stored row the club can delete (`app/api/admin/communications/route.ts:246-261`, delete paths
   below it); a copy left in followers' Inboxes after that would keep the club's words against its instruction (§3).

## The owner's open question (legal angle only)
Saving for a signed-in follower who has **not** turned phone alerts on: **lawful either way.** The follow is the person's
own choice and the copy is shown only to them inside their account; nothing is sent anywhere. The one condition is the
policy wording: §4 now ties alerts to "when you turn notifications on", so if the answer is yes, the new sentence must
say the Inbox copy is kept whether or not notifications are on, and that the category switches stop both. ⚠ The build
prompt says "per-team alert choices"; the code has **account-wide** category switches (`lib/fan-alert-prefs.ts:27`), not
per team. The words must describe what exists.

A related call for the build: the account-wide **pause** (`lib/notification-pause`) stops pushes. Whether a paused
person still gets quiet Inbox copies is a product call; legally either is fine, provided the pause control's own words
do not promise "nothing is kept" (read them at build time).

## Recommendation (what the build must do)
- **MUST 1. Signed-in followers only.** Never a row for a legacy anonymous subscription (`fan_push_subscriptions`); we
  hold no account for them and the policy says we asked for no name or email.
- **MUST 2. Same gates as sending:** the `fan_score_alerts` plan gate, the preview-club silence, the unpublished-division
  rule and the forfeit skip (`lib/fan-notify.ts:228-270, 283-290`), and the category switches. A row exists only where
  a push would have been sent to that person (apart from the device and, if the owner rules so, the phone switch).
- **MUST 3. Store only what the push already says**: title, the same body (the announcement keeps the 160-character
  cap, `lib/fan-notify.ts:453-454`), link, kind, the club and tournament it came from, the game for a score, timestamps.
  No team roster, no player field, no device.
- **MUST 4. Deleted with:** the account (immediately at the 14-day deletion with "its notifications", Privacy §9
  "Closing your account"); the club; the tournament; and **the announcement** it copies (keyed to it, removed when the
  club deletes it). **Built, plus (/review 2026-12-18):** an edit of the post's words rewrites its copies too, so a
  correction (a player's name taken out) does not stay behind in followers' Inboxes.
- **MUST 5. A retention clock: 90 days** after the row was created or last replaced, by the nightly job. An alert about
  a weekend's games has no use after a season; 90 days keeps a season's worth and is a number the policy can state.
  (The portal's own in-app notes have no end date, a gap already on record; don't copy it here.)
- **MUST 6. Never in a portal bell or count**, even for someone who also runs that club (the build prompt's own test).
  Legally this keeps the follower's copy out of the club's view: a club never learns who follows it from the Inbox.
- **MUST 7. Words before serving.** The new Privacy §4 and §9 sentences and the Data Terms §11 bullet below are frozen
  into the next version before the feature reaches production, and match the built behaviour.

**The words: owner-approved 2026-12-18, as proposed.** Their one home is now the next version's draft,
[drafts/OPENING_EMAIL_POLICY_VERSION_DRAFT.md](drafts/OPENING_EMAIL_POLICY_VERSION_DRAFT.md) ("Also in this version:
followers' alerts kept in the Inbox"): Privacy §4 (one paragraph), Privacy §9 (one bullet), Data Terms §11 (one bullet).

## Sources
- PIPEDA, Schedule 1 principles 4.2 (identifying purposes), 4.5 (limiting retention), 4.8 (openness):
  https://laws-lois.justice.gc.ca/eng/acts/P-8.6/page-11.html — accessed earlier for `PRIVACY_POLICY_REQUIREMENTS_PIPEDA.md`
  (not re-researched; within its window)
- CASL s.1(1) "commercial electronic message", s.6(6): https://laws-lois.justice.gc.ca/eng/acts/E-1.6/ — position as in
  `CASL_COACH_GROUP_EMAIL.md` and the team-notice reviews (not re-researched)

## Lawyer's eye needed?
No. Low-sensitivity, self-only data under existing purposes; the one live exposure (a club's words naming a player
outliving the club's deletion) is closed by MUST 4.
