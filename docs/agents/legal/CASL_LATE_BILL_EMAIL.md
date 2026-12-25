# The late bill email and notice ("Send the bill", Stage 13c) — CASL, privacy, wording
**Last verified:** 2026-11-13; Stage 4 as built re-read against the code 2026-11-15 (CASL ss.1(2), 6(1), 6(2), 6(3), 6(6) and the two regulations' text read on laws-lois.justice.gc.ca today; PIPEDA and Law 25 not re-fetched, reasoning from `PRIVACY_POLICY_REQUIREMENTS_PIPEDA.md`)
**Re-verify by:** the email gains any offer, promotion, price list or sign-up/pricing link; the club's bill gets a reply or dispute path; Bill C-36; first Québec customer
**Depends on facts:** `LEGAL_FACTS.md` § two privacy roles (FieldLogicHQ is the club's service provider for this mail), § Where data lives (Resend)

## Question(s) this answers
Commit 64bb5544d: a club admin with Accounting bills a finalized schedule's teams later; each team's coaches get one email and one in-app notice. (1) CASL status and whether the envelope identifies enough. (2) Is the wording safe, and does it bind a coach personally. (3) Privacy beyond the Finalize bill email. (4) A note for the club in the Send window.

## Finding
1. **CASL: most likely not a commercial electronic message at all, and say that, not "transactional so no unsubscribe".** s.1(2) asks whether, reading the content, links and contact details, one purpose is to encourage participation in a commercial activity. A statement of what a team now owes for time it already got, with no offer, advert or promotion and links only to the team's own Money tab, does not. If it is not a CEM, s.6 is not engaged: no consent, no identification block, no unsubscribe. ⚠ **Correction to how this is usually put:** s.6(6) ("confirms a transaction previously agreed", "factual information about an ongoing … account … or similar relationship") lifts **only** the consent requirement, paragraph 6(1)(a). Paragraph 6(1)(b) stays, so a CEM that fits s.6(6) **still needs** the s.6(2) identification, contact information and unsubscribe mechanism. So the safe position rests on "not a CEM", and it holds only while the email stays free of any promotional content. "Existing business relationship" (s.10, implied consent) is not needed on this reading.
   - **If a regulator read it as a CEM anyway:** the two exits are the organization-to-organization exclusion (Electronic Commerce Protection Regulations SOR/2013-221 s.3(a)(ii): recipient is a representative of another organization, the organizations have a relationship, and the message concerns the recipient organization's activities) and the legal-obligation exclusion (s.3(c): "to provide notice of an existing or pending right, legal … obligation"). Neither is clean: a club-owned team is arguably not "another organization", and a team's bill to its club is a debt in a loose sense. Do not rest on them.
2. **Identification.** If CASL applied, the form regulation (SOR/2012-36 s.2(1)) needs the sender's name, who it is sent on behalf of, a mailing address and a phone, email or web address. The email names the club in its first line, carries the FieldLogicHQ wordmark, and replies reach the admin who pressed Send; it carries no mailing address. On the "not a CEM" reading none of that is required. **No change recommended**, and nothing should be added that would make the email look like marketing.
3. **Wording: "billed … for the time you got".** The first line bills the **team** ("{Club} has billed {team}"), which is right: the debtor in the product is the team's book, and the club is named as the creditor in the same line. The list title said "for the time **you** got", under a greeting to one person; read alone it sounds personal. **Fixed today** to "the time your team got" (the same line is in the Finalize and review emails; wording only). The email creates no contract and no new right: the amount and dates are the club's own terms; whether the team owes them is between the club and the team (the club's own arrangement, outside FieldLogicHQ). Say who it is owed to: already done by "{Club} has billed". **How to dispute: the email gives nothing,** and the late bill skips the review step the Finalize bill had (no "Ask for a change" before it is made). No law requires a dispute line here (a volunteer coach acting for a team is not a consumer buying from the club). It is a fairness and support point: owner question 2.
4. **Privacy: no new data kind, one real defect.** Personal information in the email is the recipient's first name, the team's name and the club's charges: the same as the Finalize bill email. The club decides to send and supplies the people; FieldLogicHQ sends on the club's instructions (service-provider role); Resend is already listed (policy §6). Law 25 is not engaged until a Québec club exists. **The defect:** the audience is "head coach and staff with schedule access" (`schedulePeople`, `lib/club-schedule-send.ts:174-190`, filter `canViewSchedule`), but money terms belong to people who hold **Money** access (`canViewMoney`, `lib/coach-capabilities.ts:551`). The **Assistant** and **Helper** presets hold schedule with money `off` (`coach-capabilities.ts:268-271, 317-319`). So a game-day helper whose head coach deliberately withheld Money gets the amounts and dates by email, with a sentence ("The bill is on **your** Money › Club tab") that is false for them and a link that goes nowhere. That is a need-to-know failure (PIPEDA principle 4.7, safeguards by sensitivity and access; and the policy's own "people see what their role opens" promise) and a broken product promise. The same is true of the bell (`scheduleUserIds`, `:193`) and, since before this commit, of the Finalize bill email. Not changed (send logic); build item below. **BUILT 2026-11-13** — committed `507f4505b` (the send engine) and `39eb59955` (the Send window); the owner's walk is owed (OWNER_QA_LEDGER §527).
5. **The Send window.** `lateBillStatement` said where each share lands and that the schedule stays final. It did not say coaches are emailed, or that replies reach the admin. **Added today:** "…and its coaches are emailed the bill; replies come to you." Both halves are true as built (recipient list, `replyTo` the sender).

## What the product does today
Read 2026-11-13: `lib/club-schedule-words.ts` (`billEmail`, `billList`, `SCHEDULE_NOTICES.bill`, `lateBillStatement`); `lib/club-schedule-send.ts:174-198` (audience), `:988-990` (send: `kind: 'club_schedule_coach'`, `replyTo` the sender), `:1111-1140` (bell); the envelope `warmEmailBody` has the wordmark and no footer or club band.

## Recommendation
1. CASL and identification: no change. Keep the email free of offers and links beyond the team's Money tab; a build guard like the invite email's is the cheap way to hold it.
2. **Build (route to `/plan`), the one real finding:** for kind `bill` (and ideally the bill half of Finalize and the changes' correction line) address only staff whose capability includes Money (`canViewMoney`), and the bell likewise; a team with nobody who qualifies then reads as unreachable, "Its bill goes on its Money › Club tab; nobody is emailed about it." (already worded). Until then the sentence "your Money › Club tab" is untrue for some recipients. **Done 2026-11-13 (`507f4505b`, `39eb59955`)**: the late bill, Finalize, Send the changes and the review go through one Money-audience helper; a team with nobody who qualifies reads as unreachable for the late bill and carries a "Bill not emailed" note on Finalize and changes.
3. Owner questions below.

### Owner questions
1. **Audience (above):** confirm the rule "the bill goes only to people who can open Money" for the late bill, and whether to apply it to Finalize's bill too.
2. **A way to ask about the bill: BUILT 2026-11-13 (owner said go).** The late bill email now ends "Questions about the bill? Reply to this email; it goes to the person at the club who sent it." True while the Reply-To is set (every send today). Late bill only; the Finalize email did not get it, because that bill had a review step.
   **Question 1 RULED 2026-11-13 (owner agreed to the recommendation as given; BUILT 2026-11-13, `507f4505b` + `39eb59955`; the owner's walk is owed):** the bill goes only to people who can open Money, in the late bill, the Finalize bill and the correction line. For Finalize and changes the person still gets the slots email, minus the bill list and the "your Money tab" sentence; for the late bill they are simply not emailed. The bell follows the same rule.
3. **Purchase-details email file:** its finding 1 said s.6(6) meant "no consent and no unsubscribe". Corrected today (one line) to the s.6(6) text above; its "not a CEM" conclusion stands.

### Reviewed 2026-11-14 (after the owner's walk §527 passed) — the Money-audience build
Read in the code: `lib/club-schedule-money-audience.ts` (who gets which email and bell), `lib/club-schedule-words.ts` (`teamEmail`, `billEmail`, `changesEmail`, the hints, the Send window words). Not re-fetched: the statute (read 2026-11-13, unchanged conclusion).
- **CASL: no change.** The plain variants (same email, money lines off) add no offer, price list or link, so the "most likely not a CEM" reading in finding 1 holds for both variants. The late bill's "Reply to this email" line is true while Reply-To is set. The bell's opt-in email copy is the same class as the email.
- **Privacy / need to know: the rule now keeps the promise it was built for.** Checked that a person without Money gets no money word: the review email says "slots" (not "slots and bill") and drops "or your Club tab"; Finalize drops "The bill is on your Money › Club tab"; the changes email drops the correction and the credit; the late bill is not sent to them and gets no bell. The Send window to the sender names no one who "gets it without the bill" any more (the owner's 2026-11-13 ruling, in the tree), which also removes a hint that a bill exists.
- **The six Send-window words: all true as the product behaves, none needs a change for law.** "Replies are due by {date}", the review hint, the late-bill hint and both door labels say what happens. The second door naming only the first person is accurate (it names someone who does get that email); leave it.
- **One wording to fix (product promise, not law): the new refusal** "Turn off “Bill the corrections” to send the changes without it." reads as a harmless workaround. It is not: with the switch off, the team is not credited for the time it lost, and the send moves the baseline on (`lib/club-schedule-send.ts` ~l.990), so a person with Accounting cannot pick the credit up later. Recommended: "Only the people who hold the club’s Accounting can credit a team for time it lost. Ask one of them to send these changes, or turn off “Bill the corrections”: the changes go out, but the team isn’t credited for the time it lost."
- **Optional (cosmetic, not law):** the callout heading "Bill not emailed · N teams" sits over a credit-only team's sentence, which now says "credit". Either leave it, or head it "Money not emailed". Owner's call; nothing turns on it.
- **One pre-existing promise finding, not caused by this build (BUILT 2026-11-14, owner ruling Q-E: the reply sentence and the "Review it" link are dropped from the copy a non-head coach reads, no new words):** the review email goes to everyone with schedule access, including an Assistant or Helper, and ends "Reply Looks good, or Ask for a change", with a link to the Overview; the card that takes the reply (`components/coaches/ClubReviewCard.tsx`) is the head coach's. Someone who cannot answer is told to. Recommended: leave until the next pass on the review email, then say "the head coach replies" in the copy sent to non-heads. Not a CASL point.

### Words the build wrote beyond the owner's list — for the next `/legal` pass (2026-11-13; **all reviewed 2026-11-14, see above**)
All are admin-facing (the Send window); none reaches a coach's inbox. The build prompt's §6 sentences are used as written.
- "Replies are due by {date}." — the review statement (it was a clause: "…and reply by {date}").
- "{Team}’s bill goes on its Money › Club tab; nobody with Money access is emailed about it." — §6 said "Its bill…"; the callout lists several teams, so it names each. ⚠ It says "bill" even when the only money is a credit or owed-back line (a team that only lost time): the wording needs a credit variant.
- The review hint: "Each team’s coaches get one email with their slots, and the bill too if they can open Money; a reply comes to you."
- The late bill hint: "Every team here is billed. Each team’s coaches who can open Money get one email with that team’s bill, and unticking a team only skips its email; …"
- "See {Name}’s email, with the bill" — the first door's name, beside §6's "See the email {Name} gets, without the bill". ⚠ The second door names only the first person when two coaches don't get the bill (the row line names both).
- "Bill not emailed · N teams" — the callout's heading.

### Reviewed 2026-11-14 — opt-in notice emails shortened to one line (Notifications read at a glance, Stage 2, ruling Q7)
The generic notice email (`lib/notify.ts` `notificationEmailHtml`: title, the notice's body, a View button) is off by default
and switched on per kind by the recipient. Stage 2 shortened the body of four kinds that can carry it (`team_money_sent`,
`club_payment_not_received`, `club_hand_back_asked`, `club_hand_back_unasked`); `club_bill_arrived` and `club_schedule_review`
kept theirs. Not re-fetched: the statute (finding 1's reading unchanged).
- **CASL: not owed.** Removing detail adds no offer, price, promotion or link, so the "most likely not a CEM" reading in
  finding 1 holds for the shorter emails exactly as for the longer ones. Nothing to add (no identification block, no unsubscribe
  beyond what the product already has); keep it that way: a one-line email must not gain a promotional line to "fill it out".
- **Product promise: none broken.** The kinds' settings descriptions (`NOTIFICATION_EVENT_DESCRIPTIONS`) describe the event, not
  what the email contains, and no help article promises the email carries the details. The detail is one click away (View).
- **Note, not a finding:** the four emails now name less (the method and reference of a payment a team says it sent, the
  method and date of a payment that never arrived, what an asked hand-back waits on, that the money can be asked back). Fine for
  a notice whose View button opens the record; if a club ever asks for the email to stand alone, that is a product call.

### Reviewed 2026-11-15 — six list notices shortened to one line (Notifications read at a glance, Stage 3, ruling Q7)
Same email and push (title, the body, a View button; email off by default, switched on per kind). Five kinds can carry it:
`club_schedule_league_changes` (keeps its first sentence; the game lines and "Families hear once you send them" move into the
opened notice), `family_availability_response` (unchanged up to three children; past three it names three and counts the rest),
`coach_insights_digest` (push ON by default), `club_hand_back_answered` (accepted drops the per-payment sentences),
`champions_crowned` (push ON by default for staff; the fans' push is a separate message and untouched). `card_refund_whose` has
no email setting. Not re-fetched: the statute (finding 1's reading unchanged, verified 2026-11-13).
- **CASL: not owed.** No kind gains an offer, price, promotion or link; shorter text cannot make a non-commercial notice
  commercial. Nothing to add. Same guard as before: a one-line email must not gain a promotional line to "fill it out".
- **Privacy: no new data.** The champions line may gain each champion's division, which the tournament already publishes on its
  public results. Family answers still never carry a parent's note (`FAMILY_ANSWERS_AND_REMINDER_PRIVACY.md` unchanged).
- **Product promise, one wording note for `/docs` (not a law point):** the coaches' help answer "What is the ‘Your week in
  review’ notification?" (`lib/help-content/coaches.tsx` ~1991) says the push carries "the top items from Insights". If the owner
  picks the shorter digest line (the first finding and a count), that sentence should say the push leads with one and the note
  opens to all of them. If the digest line stays as today, nothing changes. The settings descriptions
  (`NOTIFICATION_EVENT_DESCRIPTIONS`) describe the event, not the email, and stay true either way.
- **The declined hand-back's reason is a person's words.** Keeping it in the one line or only in the opened notice is a product
  call, not a legal one: either is fine, as long as it is never shortened or reworded (it is the club's statement to the team,
  and rewording it would put words in the club's mouth).

### Reviewed 2026-11-15 — Stage 4 proposal: six few-facts notices (Notifications read at a glance, ruling Q7)
A proposal review before code. Read in the code: `lib/notify.ts:150-203` (recipients), `:81-90` (defaults), `:99-108` (the email);
`app/api/league/[orgSlug]/[seasonSlug]/register/route.ts:305-316` and `app/api/admin/house-league/seasons/[seasonId]/registrations/route.ts:196-203`
(both senders, no `userIds`); `lib/notify-recipients.ts:107-118` (`houseLeagueDeskUserIds`); `lib/assistant-invites.ts:77-105`;
`lib/family-notify.ts:150-239`; `lib/club-season-notice.ts:71-76` and `app/api/admin/rep-teams/teams/[teamId]/program-years/route.ts:66-70`.
Statute not re-fetched (finding 1's reading, verified 2026-11-13, unchanged).
- **CASL, all six: not owed.** Every notice is a message to the org's own staff or coaches about their own work, or (kind 3) the
  families' existing service notice; none gains an offer, price, promotion or link, and shorter text cannot make a non-commercial
  notice commercial. Guard unchanged: a one-line email or push must not gain a promotional line to "fill it out".
- **1. `house_league_registration_new` — CASL fine; PRIVACY FINDING (need to know, pre-existing).** Both senders omit `userIds`, so
  `notify()` takes the "all active org members" branch (`notify.ts:167-203`): every role, bell on by default (`systemDefaults`), and the
  bell API reads by user, not by role or module. Children's full names and the guardian's name therefore reach tournament staff and
  anyone else in the org who holds no house-league seat. Same class as the late-bill audience finding (PIPEDA 4.7; the policy's "people
  see what their role opens"), and the link goes to a screen they cannot open. This build makes it a little worse (the admin-entered
  notice gains the guardian's name; the opened notice lists every child with an outcome) and adds no new reader. **Recommend: fix in
  this build, it is one line per sender** — `userIds: await houseLeagueDeskUserIds(org)` (never hand `notify()` an empty list: skip
  the notice) and, on the admin-entered path, `excludeUserIds: [the admin who typed it]`. If the owner holds the "no audience change"
  line, it is a named, dated finding to `/plan`, not a blocker. Push/email off by default stays fine.
- **2. `house_league_withdraw_request` — CASL fine; privacy: choose (b).** The family's note is free text on a public form whose hint
  invites a reason ("why"), so it can hold health or family detail. In a push it sits on a lock screen and passes through the browser's
  push service; in the email, through Resend. (a) puts 120 characters of it there, (c) all 300; (b) puts none ("with a note" / "No note")
  and matches the rule already kept for family answers (the bell never carries a parent's words, `FAMILY_ANSWERS_AND_REMINDER_PRIVACY.md`).
  The audience (the desk) is right. **Retention catch:** the opened Note row stores the note in `notifications.metadata`; "cleared" only
  sets `cleared_at` (`needs-attention.ts` `clearIds`), the row stays, and there is no retention clock (privacy draft finding 11). Today
  the body already holds 120 characters; (b) with a full copy holds up to 300 in a place that outlives the registration. **Prefer a Note
  row read live from the registration** (the id is in the notice's link/metadata) so the words have one home and go when it goes; if it
  must be copied, say so under finding 11. Never shortened or reworded when shown to the desk: agreed.
- **3. `family_game_update` — CASL fine; privacy fine; confirm nothing owed.** Kept sentence, or same body plus coach-only rows: the
  family email (`familyEmailHtml`, `sendFamilyEmail`) is byte-identical either way, so the earlier reading stands (a service notice to a
  family that follows the team, suppression list honoured, "you follow {team}" reason, one CTA to the team schedule). It must stay a
  plain service message: no sponsor, no registration or "invite a friend" link. Rows (opponent, when, where) are the team's own
  schedule, no new person's data. Nothing owed.
- **4. `assistant_coach_approval_requested` — CASL fine; audience correct; one promise conflict.** Audience is Rep Teams holders for
  the team's group (`clubModuleUserIds`), good. The invitee is a non-user whose address a head coach typed; it reaches club admins to
  decide approval (a fair purpose). **But the privacy draft §6 says the browser push service gets "the alert text — no name or email",
  and this kind is push ON by default with the invitee's email in the line** (true today, not new). Recommend the one line **without
  the address** ("Sam Lee invited an assistant coach to Ridge 12U."), the exact address only in the opened row. If the owner prefers
  the address in the line, the §6 row must be reworded instead (it is also already untrue for any kind that names a child or person).
  Rows in `metadata.facts` join finding 11's class (no retention clock).
- **5. `practice_plan_sent` — CASL fine; privacy fine.** The line is the recipient's own assignment, chosen by the sending coach, one
  person per notice (`userIds: [r.userId]`). Naming three and counting the rest is a length choice, no law point. The separate
  practice-plan email is untouched. Nothing owed.
- **6. `club_season_changed` (started) — CASL fine; privacy fine; one real accuracy defect, agree the fix.** Audience is the team's
  active staff, actor excluded: right. Verified: the first season is created with `tryoutOpen: body.tryoutOpen === true`
  (`program-years/route.ts:70`) while `clubSeasonNotice` always says "Tryouts are closed until you open them". That is more than
  cosmetic: an open tryout is a live public form collecting children's information, and the coach is told it is closed. Say what is
  true from the stored flag (open / closed); I did not check the roll-forward path, so read the flag there too rather than assume.
- **Policy follow-through (route to `/plan`/owner, nothing blocks):** (i) privacy draft §6 push-service row wording (above);
  (ii) finding 11 now covers the new `metadata.facts` rows (child, guardian and invitee names, the invitee's email): fix at the root
  for every kind, not per kind.
- **Owner questions:** Q1 fix the registration audience in this build (recommended) or log it. Q2 withdrawal line (b) and a live-read
  Note (recommended). Q3 invitee address out of the push line (recommended) or reword §6. Q4 none for kinds 3, 5, 6.

**Owner ruled 2026-11-15 ("as recommended") and BUILT 2026-11-15, committed `3902fc9e5` 2026-11-15:** the new-registration notice goes to the
house-league desk only; the withdrawal line names "with a note", never its words, and the note is quoted in full in the
opened notice (copied into the stored rows, so it joins the retention finding 11); the invitee's address stays in the line
and the privacy draft §6 push row now says the alert text can name a person, a child or a team; the first season's
tryouts are told as they are. The moved family game keeps its sentence (its email unchanged).

## Reviewed 2026-11-15 — Stage 4 as built (commit `3902fc9e5`)

Checked against the code, not the plan. **Verdict: nothing blocks; one wording gap closed; finding 11 widened.**

- **Withdrawal note: held.** The line is "Pat Doe · Spring 2026 · with a note" or "No note", never the words (`ASK_WORDS.notice`,
  `lib/house-league-money-words.ts`). `notify()` hands the push and the email only the title and body (`lib/notify.ts` push `:325-327`,
  email `:368`), and the notice's `metadata` goes only into the recipient's own bell row (`:272-281`). So the note is on no lock screen and in no
  email. It IS stored in full in each desk member's bell row (up to 300 characters, a free-text field that invites a reason). The
  registration already keeps it (`withdraw_request_note`), so this is a second copy with no clock. **Done:** finding 11 now names it,
  and §9 says in plain words that an in-app note can hold what it was sent with and is kept until deleted. **Still the owner's:** the
  one-home option (read the note live, store no copy) would remove the second copy; he chose the copy on 2026-11-15, so a retention
  clock on notification rows is the real fix and goes to `/plan`.
- **Registration audience: held.** Both senders use `houseLeagueDeskUserIds` (the members whose seat can register), so children's
  and guardians' names no longer reach members with no house-league seat. The hand-entered one leaves out the person who typed it;
  an empty list sends nothing (a `userIds.length` guard on both, so `notify()` never reads an empty list as everyone). The notice also
  gained the guardian's name and one line per child with an outcome, but only for readers who already see the registration.
- **Assistant-coach approval: wording gap closed.** The invitee's address is in the line, so the push CAN carry an email address,
  and the 11-15 rewording of §6 said "a person, a child or a team". An address is a contact detail, not a name; §6 now says "or give an
  email address". No other sentence in either draft still says a push carries "no name or email" (searched). The audience is still the
  Rep Teams holders for that team's group, which is a fair purpose.
- **Practice plan and season started: nothing owed.** The new stored rows are a person's own station names and arrive and start times;
  and, for a season, counts and yes/no flags of what carried (players as a number, budget, fee plan, opening balance), last season's name,
  and the tryouts' state. No child's name or detail is stored, and the audiences are unchanged (the person, or the team's staff). The
  season notice now tells the truth about open tryouts, which closes the accuracy defect the proposal found (an open tryout is a live
  public form).
- **CASL: still not owed on any of the six.** Every body and title is a plain service message to staff or to a family the sender
  already serves; none gained an offer, price, sponsor or sign-up link. The family game email is byte-identical.
- **Finding 11 as a whole.** Re-read and tightened (see the privacy draft). It was "Low" because it held a parent's first name and an
  answer; it now holds a family's own free text, so it is "Low to medium". Not a blocker (nothing is sold, and each row is visible only
  to the person it was sent to), but it should not stay unscheduled: it is the one finding on the notification record that grows with
  every stage.
- **Owner questions: none new.** One for `/plan`: a retention clock on notification rows (and hiding a removed member's old notices).
- **Lawyer's eye:** no, for what shipped. Finding 11's retention length is a judgment a lawyer could confirm if the club tier goes on sale.

## Reviewed 2026-11-15 — Stage 5 as built: "Score submitted" (uncommitted on review)

Checked against the code (`lib/score-notice.ts`, `lib/score-notice-server.ts`, `resultsUserIds` in `lib/notify-recipients.ts`).
**Verdict: nothing owed; one count in finding 11 updated.**

- **What is stored about a person: unchanged in kind.** The only person in the notice is whoever entered the score, by the address on
  their account, which the old body already carried ("Submitted by scorekeeper …"). It is now also in the row's stored facts (Entered by),
  a second copy inside the same notification row, not a new place. A blank address means no part and no row (nothing invented).
- **Teams, division, score, status: not personal information.** Youth team names ("Ridge 12U") and a division ("U13") identify a team,
  not a child; the notice names no player.
- **Audience: narrowed, which lowers exposure.** It went to every active member of the org (house-league desk, treasurers, coaches with no
  tournament seat); it now goes only to people who can open that tournament's Results screen (`canScore`, staff to their assigned
  tournaments, a volunteer only on a plan with volunteers), never the person who entered it, and nothing when that list is empty. Fewer
  people receive the scorekeeper's address than before.
- **Push and email.** `notify()` still hands the push and the opt-in email only the title and the one line; §6's push row already says
  the alert text can name a team or give an email address, so it reads true. No new sentence needed.
- **CASL: not owed.** A plain service message to staff about their own event; no offer, price, sponsor or sign-up link. The opt-in email
  is off by default and prints the new line.
- **Finding 11:** the count of kinds whose stored copy carries names or addresses moves from about 27 to about 28 (the score notice,
  the scorekeeper's address). No change to its rating or its `/plan` route.
- **Lawyer's eye:** no.

## Reviewed 2026-11-17 — Add time as its own part, Session 3 (commit `839645c5c`): the separate-bill email, a part-way send

Checked against the code: `lib/club-schedule-words.ts` (`changesEmail`, `PART_WORDS.emailBillTitle` / `emailBillsOutro` / `sentPartWay`),
`lib/club-schedule-money-audience.ts` (`emailForPerson`, `teamBells`), `lib/club-schedule-family-send.ts`, `lib/club-schedule-send.ts` (~1141-1180).
Statute not re-fetched (finding 1's reading, verified 2026-11-13, unchanged). **Verdict: nothing blocks; one wording gap closed; two optional notes.**
- **CASL: same class as the late bill, not owed.** The email gains a titled bill list ("A separate bill, {schedule} · {label}: {amount} in N
  payments") and a plain explanatory sentence. No offer, price list, promotion or link beyond the team's own schedule and Money tab, so the
  "most likely not a CEM" reading holds. Keep it that way: the outro must stay a statement of what was billed, never a prompt to pay online
  or to add time.
- **Does it say why the bill is separate? Yes.** "The added time is billed on its own, so it is a separate charge on your Money › Club tab.
  Nothing already billed changes." says why (billed on its own), where it lands, and the thing a coach worries about (earlier payments).
  True as built: the part's bill is its own allocation, the parent's is untouched (fixture, case 2). The list title was reworded today from
  "{name}, a bill of its own: …" to "A separate bill, {name}: …", so the word the outro uses is the word the title uses (wording only).
- **Who reads it: the need-to-know rule holds.** `changesEmail` receives `partBills` only for a person who can open Money; others get the
  slots email without the bill list or the "your Money › Club tab" sentence, and the bell goes to the money group only (`billBell(g.money, …)`).
  So the sentence is never put in front of someone who cannot see that tab.
- **A send refused part-way: the notice is accurate, and now says so.** Only the members that landed tell their families (`teamsFor(landed)`),
  so no family is told of practices or a bill that did not land. The admin's notice used to append the refusal text bare after "Sent to …";
  it now reads "Only part of it went out. {refusal} The rest is still waiting to be sent." (`PART_WORDS.sentPartWay`, wording only). Nothing
  in a customer-facing policy promises all-or-nothing.
- **Privacy: no new data kind.** First name, team name, club charge — as the late bill email. Service-provider role unchanged; Resend already listed.
- **Optional (owner), not law:** (a) the late bill email ends "Questions about the bill? Reply to this email; it goes to the person at the club who
  sent it" (owner ruling 2026-11-13, late bill only). The part's bill rides in the changes email without that line, though the Reply-To is set the same
  way. A coach opening a brand-new bill with no stated way to ask is the one soft spot; adding the sentence is a one-line wording build if the owner wants it.
  (b) "{label} was sent without a bill" in Needs attention shows to people who cannot open Money; it names no figure, so it is not a privacy point,
  only a row they cannot act on (the owner call already open in the build prompt).
- **Lawyer's eye:** no, for what shipped.

## Sources
- [Canada's Anti-Spam Legislation (S.C. 2010, c. 23) — ss.1(2), 6(1)–(3), 6(6)](https://laws-lois.justice.gc.ca/eng/acts/E-1.6/page-1.html) — accessed 2026-11-13
- [Electronic Commerce Protection Regulations (SOR/2013-221) — s.3](https://laws-lois.justice.gc.ca/eng/regulations/SOR-2013-221/page-1.html) — accessed 2026-11-13
- [CRTC Electronic Commerce Protection Regulations (SOR/2012-36) — ss.2–3](https://laws-lois.justice.gc.ca/eng/regulations/SOR-2012-36/page-1.html) — accessed 2026-11-13

## Lawyer's eye needed?
No for the email as built (the owner decides). One line a lawyer could confirm if the club tier goes on sale: whether a billing message to a team's volunteers is a CEM at all, since the answer rests on the s.1(2) purpose test rather than an exemption.

## 2026-12-24 — a coach can turn the club's emails off (owner ruling; read in the code before the commit)
Ten club-to-coach emails (`OWN_EMAIL_EVENTS`, `lib/notification-labels.ts`: schedule for review, final and changed, the late bill, the
four club-event notices, guardian emails needed, a family's payment handed over) follow the coach's own Email switch, which starts on.
- **CASL: no change.** The contents did not move, so finding 1 holds. An off switch is more choice than the Act asks of a service message.
- **Notice of a bill or a credit note is not lost:** off leaves the bell, and the bill and its credit notes stay on the team's Money › Club
  tab and in its downloadable bill. Nobody with Email off is counted as a failed send.
- **Privacy: no new data kind** (a setting we already hold is read in more places). The served policy (2026-12-21) promises nothing about these emails.
- **MUST, done in the same change:** the club's windows said each coach "gets one email"; they now say a coach who turned it off is told in the app.
- **Pause (settled, owner 2026-12-25): it holds these ten emails too,** so what the Pause card says is true of them. CASL: no change (more choice
  again). A paused coach gets no bell either; the bill and its credit notes stay on Money › Club, and the club is told its message didn't
  reach them, never that they paused (a personal setting).
- **Pause, second part (owner 2026-12-25): it also holds seven team emails that have no switch of their own:** the club's money
  reminder to coaches, a place closed or reopened, a club-sent schedule change to house-league coaches, the coach's copy of a
  house-league game or practice change, the coach's copy of the practice times, and to connected parents the availability
  reminder and the game or practice change. A held message is never sent later. Whoever sent it is told someone couldn't be
  reached, never why.
  - **MUST, done in the same change (/review 2026-12-25): a sender must not be able to work out who paused.** Nothing shown before a send
    changes when someone pauses (counts and "gets a copy" lines name everyone connected); a send that would reach nobody answers in
    the words of any send that failed; the help tells a sender what the result says, never that a pause caused it. This narrows the
    4d condition ("counts only teams whose coaches really get one") in Changes to send: the line before the press may count a paused
    coach's team, and the result says who wasn't reached. What remains: on a team with one coach or one family, "couldn't be
    reached" after a real send still points at one person, without the reason.
  - **CASL: no change** (again more choice, same contents).
  - **Privacy, checked against the served policy (2026-12-21):** §12's "sent regardless" is about unsubscribing from emails a
    registration needs; those go to families, and Pause does not hold them. The **Remind** paragraph says a reminder goes to each
    connected parent of a player with no answer; a parent who paused now gets neither the note nor the email. Less is sent than
    the policy says, by the parent's own choice. **Next policy version:** add "unless they paused notifications" there. Not urgent.
  - **Still sent while paused, and the card says so:** account and security, payments, documents, anything a person signed up
    for, and an email someone writes.
- **Lawyer's eye:** no.
