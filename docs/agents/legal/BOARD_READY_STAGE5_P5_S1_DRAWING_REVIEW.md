# Board Ready Stage 5 Part 5, Session 1 drawing (team sign-ups for club events) — legal read BEFORE the owner rules asks 50 to 64
**Last verified:** 2026-12-09 (CASL s.11(1)(a), s.11(2), s.11(3) re-read on laws-lois.justice.gc.ca today; s.10(9) and s.10(10) only partly returned by the fetch, so they rest on the round 3 review's 2026-11-25 reading; PIPEDA, Québec Law 25, CRTC guidance and Ontario CPA NOT opened)
**Re-verify by:** the owner's rulings on asks 50 to 64; the Session 2 build prompt; the first invitation email sent on production; the next Privacy / Data Terms version; first Québec club or Québec team; Bill C-36
**Depends on facts:** `BOARD_READY_STAGE5_TEAM_SIGNUPS_REVIEW.md` (round 3, the base); `BOARD_READY_STAGE6_SPONSORSHIPS_DRAWING_REVIEW.md` (the offer email and its stop); `CLUB_WEBSITE_TRACK_P_REVIEW.md` (the address stop, bearer codes); `BOARD_READY_STAGE5_P3_S4_POLICY_REVIEW.md` (zero days); Privacy `lib/legal-documents/privacy/2026-12-09.md` (§5, §9, §12, §13); plan rulings 34 to 49 (`BOARD_READY_PLAN.md` 1378-1465); `LEGAL_FACTS.md`

Not legal advice, not reviewed by a lawyer, no gate (owner 2026-10-31, 2026-11-04). A club's own legal duties are out except where the product creates our exposure. Nothing is built; this reads the drawing's words and the shipped code it names. Words checked: tabs 3, 6, 7, 8, 9 and asks 50 to 64 in `docs/projects/active/BOARD_READY_STAGE5_P5_DRAWINGS.html`. Code read: `lib/sponsor-offer-email.ts`, `lib/email-address-stops.ts`, `lib/email-sender.ts`, `app/unsubscribe/page.tsx`, `app/api/unsubscribe/route.ts`, `lib/unsubscribe-words.ts`, `lib/club-sponsorship-deals.ts` (reasons and clocks).

## Verdict table

| Ask | Verdict | One line |
|---|---|---|
| 50 free lists and free invitations with Events | **Agree with A, three release conditions** (M10) | Each release carries only the Privacy sentences for what it ships; the clean-up must already take team lists; counts at the promote. |
| 51 one picker | No legal angle. Agree with A | |
| 52 team sign-ups on any Shown to | **Agree with A, one carve-out** (M4) | An invitation to ANOTHER club's team is refused on a Club staff event. |
| 53 field name | No legal angle. Agree with A | |
| 54 who sends, level limits | Agree with A; one check (S13) | The family-contact picker must show only what that staff member may already see on the roster. |
| 55, 56, 57 | No legal angle beyond the notes in M1, S12. Agree with A | |
| 58 one stop list | **Agree with A, three changes** (M6, S2) | Policy sentences and both emails' foot words move with it. |
| 59 product-wide stop | **Agree with A (both honour it)**; not required by CASL, advisable (below); neutral window words (S6); do not wait for Session 5 (S7) | |
| 60 withdraw | Agree with A; free-event words (S14) | |
| 61 link-only address | **Agree with A, code at least 8 characters** (M8) | The drawing's five-character example is too short to call "not guessable". |
| 62 who flips to Everyone | Agree with A; one added line (S8) | |
| 63 clocks | **Agree with A** (90 days own team, 60 days another club) | One added row for the invitation record (M5). |
| 64 build order | Agree with A; row 6 reworded (S11) | |
| The free-invitation question | **Same form either way** (answered below) | |

## MUST

**M1. The food note on the phone drops its last sentence, and the visiting team's page has none.** Round 3's note is one fixed note and the "will not know" half is the safety half: it is how the club stays honest about not asking allergies (round 3 finding 1, reason 4).
- Tab 3, phone sheet. Old: "We don’t ask food allergies on a team list. Each person coming, or a parent for a child, tells Riverdale Minor Ball their own food needs by Fri, Jun 11: events@riverdaleball.ca."
  New: "We don’t ask food allergies on a team list. Each person coming, or a parent for a child, tells Riverdale Minor Ball their own food needs by Fri, Jun 11: events@riverdaleball.ca. Riverdale Minor Ball will not know unless they do." (the desktop window already has it, so the phone and the window read the same).
- Repeat the same note on the visiting team's page (tab 7) and in the confirmation whenever the event has a Meal choice.
- Build rules: the date is the Teams pay by day, else the day sign-ups close, else "before the event"; **Send is refused until the event has a contact** (the club's contact for events, else its public contact), because a note pointing at nobody is a dead end; never "the caterer will accommodate".

**M2. The invitation email's foot has no contact line.** CASL s.6(2) with SOR/2012-36 (the sponsor email's own comment, `lib/sponsor-offer-email.ts:8-12`) needs the sender's name, a mailing address AND one of a phone, an email or a web address, in the message. The drawing's foot has the address and no contact (a Reply-To header is not "in the message"). The sponsor email prints one ("questions" line).
- Tab 7 email foot. Old: "Sent by Riverdale Minor Ball. 42 Lions Park Rd, Riverdale ON. Stop invitations from Riverdale Minor Ball: stop these emails. Sent through FieldLogicHQ, the software Riverdale Minor Ball uses."
  New: "Sent by Riverdale Minor Ball, 42 Lions Park Rd, Riverdale ON, events@riverdaleball.ca. Don’t want offers or invitations from Riverdale Minor Ball? Stop these emails. Sent through FieldLogicHQ, the software Riverdale Minor Ball uses."
- The contact is required before Send (the same rule as M1's), the same contact the sponsor email uses.

**M3. The Invite a team window lacks the sponsor window's dated reason.** The sponsor machinery records the day a reason rests on and refuses a stale one: "paid us" holds 24 months, "asked us" six, checked again at every later send (`lib/club-sponsorship-deals.ts:39-60`, `parseReasonInput`). Round 3 says reuse it ("the two-year clock computed on the server, not trusted", burden of proof on the sender, s.13). The drawing shows four radio rows and no date.
- Add the "When?" field under the first two reasons, exactly as the sponsor window has it, and the same server refusal ("too long ago").
- Third reason, add a hint. Old: "They gave us this address, or publish it for their team" (no hint). New hint under it: "Only for something about their team’s part in this." (s.10(9)(b) and (c) work only for a message relevant to the person's role; round 3 finding 4).
- First reason reads for a team: "They paid us in the last two years" (as drawn, fine). Second, old: "They asked us about it in the last six months", new: "They asked us about events like this in the last six months" ("it" is unclear when the event is free).

**M4. Ask 52: an invitation to another club's team is refused on a Club staff event.** "Club staff" tells the club the event is not shown outside the club; an invited team's page opens the event, its place and day, to an outsider. That makes the Shown to label untrue for that event.
- Add under the Shown to choice, when Club staff is picked and an invitation exists or is tried: "Invitations to other clubs’ teams need Everyone or Only people with the link." Own-team lists on a Club staff event stay as ask 52's A has them.

**M5. Tab 9 has no clock for the invitation record, and the clean-up must take every team list.** The table covers the names; it says nothing for the invited contact (a stranger's name and email the club typed), the reason and its day, or "opened". Round 3 said the contact goes with the event except the stop entry; the sponsor path, though, keeps its offer record for the life of the organization, and Track P keeps its consent record three years. The proof of the reason (s.13) needs the address and the day for as long as a complaint can arrive.
- Add a row to the tab 9 table. Row: "Invitation record: the contact’s name and email, the reason and its day, who sent it, when, and when the link was first opened." Names removed: "3 years after it was sent (owner call, as Track P’s consent record)." Kept: "The stop stays while the club’s account exists." Riverdale reads: "The invited-teams card, until then."
- Owner call, shorter is possible: delete the contact's name at the event's end and keep only email, reason, day and sender for the three years. Recommended: keep it simple, one clock.
- Build condition (not a word): the six-hourly clean-up must take **a saved, unsent own-team list**, a "not coming" answer and an own-team list that was never sent, on the same 90 / 30-day dates as the family sign-ups. If the sweep skips a saved draft, the Privacy sentence below is false.

**M6. The shipped Privacy §12 and §5 sentences, and both emails' stop words, must move in the same release as ask 58 and ask 59.** Today's §12: "A club's sponsorship offer to a business has its own unsubscribe link. It stops that club's sponsorship offers to that business … A club also can't offer a sponsorship to an address that has unsubscribed from its emails to families." After ask 58 the same press also stops team invitations, and after ask 59 both honour a stop from us. A sentence that understates what a press does is not false, but the page's own words are widened, so keep them one story. Proposed replacement, §12 (publish with the release that carries Session 5; until then leave §12 as is):

> A club's **sponsorship offer** to a business, or its **invitation** to another club's team, has an unsubscribe link. It stops that club's sponsorship offers and team invitations to that address (for a business, at every address the club has for it). Invoices, bills, receipts and refund emails about something you have already agreed to still come. A club also can't send either to an address that has unsubscribed from its emails to families, or that has asked us for no more promotional email.

§5, the "Sponsorship offers" paragraph, last two sentences. Old: "When a business unsubscribes, or the club marks it "Do not offer again", we keep the address, the date and how it happened. The club can't remove that." New: "When a business or a team’s contact unsubscribes, or the club marks it "Do not offer again", we keep the address, the date and how it happened. The club can't remove that."

The confirm page (ask 58) as drawn is right with one word: "Press the button to stop sponsorship offers and team invitations from {club} to {email}. Bills and receipts for something you have already agreed to still come." Keep it. CASL s.11(1)(a) lets a mechanism cover "any specified class" of messages, and the page names the class it stops (read today). The press leaves a team's existing link and list as they are (nothing else on the page says otherwise; say nothing more).

**M7. The visiting team's page and email must not run ahead of the policy** (the zero-days rule applied). Each release's Privacy sentences describe only the features that release turns on. The invited-team sentences wait for Session 5's release; Session 2's release carries only the own-team sentence; Session 4's carries the link-only clause. The existing event sentence "The page never shows who is coming" stays true (it is about the event page); the team's own page shows the team's own list to anyone with its link, and the new sentence says so.

Proposed text, own-team lists (Session 2's release), added to §5 under "About a club's events":

> **About a team's list for a club's event:** when a club offers an event to its own teams, a coach or other staff of the team can list who from the team is coming, and the head coach sends it. The list holds each person's name and whether they are an adult or a child, and, where the event asks one, a meal choice. A player's name comes from the team's roster and a parent's name from the contact the club already holds for that player; nothing else is copied from either (no date of birth, health information, phone number or email address). A team list asks no food allergy question: each person tells the club their own food needs. The club sees a team's list once it is sent.

and to §9's "Event sign-ups" bullet, one sentence at its end: "A team's list for a club's event is removed on the same dates."

Proposed text, invited teams (Session 5's release), added to §5:

> **About a team a club invites to an event:** a club can invite another club's team to an event by email, or by a link it gives the team. We keep the contact's name and email address that the club typed, the reason the club gave for why it may email them and the day that reason rests on, who at the club sent it and when, and when the team first opened the link. When the team signs up, its contact lists the people coming: an adult's name and, for a child, a first name and the first letter of the last name, and confirms the people listed know. We delete those names 60 days after the event, or 30 days after the club cancels it if that comes first; the number of people, the payment and the contact who paid stay with the payment record. Anyone who has the team's link can open the team's page and change its list until sign-ups close. We keep the invitation record for 3 years after it was sent, and an address that unsubscribed stays on the club's list as long as the club's account exists.

Data Terms: the same two paragraphs as one sentence each in §11/§12 (the club's sign-up data is on the event's clock; invited teams' names go earlier); Terms: nothing. One dated version for Privacy, Data Terms and a Terms file to carry the date (the owner's one-version precedent, 2026-11-30). **No notice email is owed under the owner's 2026-12-02 precedent as long as the production counts at the promote are 0 paying subscriptions and 0 family accounts** (counts only; stop and ask if not). A team list is the same kind of information as a sign-up (name, adult or child), so it is not a new use under §13; the invited team is a new source of the same kind, minor.

**M8. "Anyone who has the link", made true (ask 61 and tab 8).**
- The code: **at least 8 characters from letters and digits, from a cryptographic random source, not derived from the id or the name**, with the per-visitor rate limit on a wrong guess. The drawing's "-k7q2m" is five characters (about 60 million possibilities with a fixed name prefix): fine against a casual guess, thin against a script. Change the drawing's example to "…/events/guest-speaker-night-k7q2m8wd".
- Build rules that make "Not listed on your website, or in search" true (round 3 finding 3, repeated because the drawing says "never searchable" but does not list them): `noindex` and `X-Robots-Tag` on the event page and on every invited team's page; no robots.txt line and no sitemap entry; the team's name never in a page title, a share card or a link preview; a withdrawn or stopped link shows no event details.
- The invited team's page shows its own list to anyone with the link, adults by full name (ruling 44). The page's own line ("Anyone who has this link can open this page and change your team’s list until Fri, May 7") is the honest notice for that; keep it as drawn.

**M9. A condition on ask 59 (below): the stop is read at every send path.** Invite, Send the link again by email, Invite again, and the batch window all read the club's stop list, the family opt-out and, if ask 59 is ruled A, the product-wide stop, each time and fail-closed, as `isAddressStopped` already is (`lib/email-address-stops.ts:12-22`). Extend the build check that every sender of a FieldLogicHQ unsubscribe link reads the address stop (`tests/unit/preview-club-p4-guard.test.ts` section 7 per the Track P review) to the sponsor and invitation senders, or the promise can quietly stop being true again.

## SHOULD

**S1. Add the "why you get this" line to the invitation email** (the sponsor email has it, `lib/club-sponsorship-deal-words.ts:473-477`; Privacy and Track P both lean on it; round 3 says reuse the sponsor machinery). One line per reason, above "Sent by":
- Paid: "You get this because your team paid Riverdale Minor Ball in the last two years."
- Asked: "You get this because your team asked Riverdale Minor Ball about events like this."
- Gave: "You get this because you gave Riverdale Minor Ball this address."
- Published: "You get this because your team publishes this address."

**S2. Both feet name both things the link stops.** Sponsor foot, old: "Don’t want sponsorship offers from {club}?" New: "Don’t want offers or invitations from {club}?" The invitation foot is in M2. The confirm page then says the same two words, no surprise.

**S3. The tick, for a child.** Ruling 44's words: "The people on this list know I am giving their names to {club} for this event." A child cannot "know" in the sense that counts; the parent is the person whose yes matters (round 3 finding 1; Québec under 14 needs a parent). Old: "The people on this list know I am giving their names to Riverdale Minor Ball for this event." New: "The people on this list, and a parent of each child on it, know I am giving their names to Riverdale Minor Ball for this event." This changes a ruled sentence; the owner decides (the recommendation is to change it).

**S4. "Invite again" re-checks and does not nag.** Re-run the stop list, the family opt-out and the reason's clock on every send (M3, M9). Owner call, recommended: one reminder per team per event; a second needs the club to start a new invitation. (Round 3 said one message per address; the drawing's batch reminder is a second message to the same address under the same basis.)

**S5. Belt and braces for the link in a browser.** `Referrer-Policy: no-referrer` (or `same-origin`) on the link-only event page and the team pages. Modern browsers send only the origin across sites by default, so this is a backstop, not a hole. Page titles without the team's name (M8).

**S6. Ask 59's window message must say nothing about why.** The drawing says the window "says why". A line that tells a club "this address pressed no more email from FieldLogicHQ" discloses one person's choice to a different organization (a club learns that FieldLogicHQ once marketed to a contact it typed). Words: "FieldLogicHQ can’t email this address. You can still make the link and give it to them yourself." The address-stop confirm page (`lib/unsubscribe-words.ts:26`) says "stop every promotional email from FieldLogicHQ to {email}", so once ask 59 is ruled A, widen it so the page stays true. Old: "Press the button to stop every promotional email from FieldLogicHQ to {email}. Receipts and sign-in emails for an account you hold with us still come." New: "Press the button to stop every promotional email from FieldLogicHQ, and offers and invitations that clubs send through FieldLogicHQ, to {email}. Receipts and sign-in emails for an account you hold with us still come."

**S7. Do not wait for Session 5 to close the sponsor-offer gap.** The gap exists on production today (sponsor offers on production since 2026-11-27; 0 offers at the 2026-11-25 count). It is a small, fail-closed read at the one send path; the build check in M9 holds it. Owner call: pull it into the next release.

**S8. Link-only to Everyone and back.** Add one line to the Everyone → Link only note. Old: "it comes off every list at once. The old address shows the same not-found as a Club staff event, and a new address is made." New: "it comes off every list at once. The old address shows the same not-found as a Club staff event, and a new address is made. Search engines may still show the old address for a while." (Never promise what a search engine or a cache does; the Instagram review's rule.) For Link only → Everyone, the line before Done: old "It will be listed on your public site and calendar, and search engines can find it." New: "It will be listed on your public site and calendar, and search engines may list it." (matches Privacy §5, "Search engines may list the page"). Say which address Everyone uses after the flip (the coded address stays, or a name-only one is made); the drawing is silent and the owner should see it.

**S9. A child typed by name on an own team's list is first name and last initial**, as on the sign-up form (Privacy §5). A roster child is the club's own and stays as the roster has it. The "Add someone" control labels it: "Child: first name and last initial."

**S10. The visiting team's page foot** shows the club's own privacy link when it has set one, as the sign-up page does (Terms §4's promise; round 3 finding 2).

**S11. Ask 64 row 6.** Old: "6 Help, the policy drafts merged, the release list for /release". New: "6 Help and the release list for /release. Each session’s Privacy and Data Terms sentences are written with it and frozen at that release’s promote, never held for the last session." (Otherwise a release that carries session 2 could ship before the sentence exists.)

**S12. The head coach's "your event is offered" notice.** Tab 1 calls it "the late-bill kind"; for a free event there is no bill. The class is the same (inside the club, not a CEM: `CASL_COACH_GROUP_EMAIL.md`, `CASL_LATE_BILL_EMAIL.md`), and it keeps Privacy §12's promise only if it says who sent it and why they got it, and that a reply reaches a person. Reuse the late-bill foot; if that foot lacks the "why", add: "{Club} sent this to you because you are a head coach of {Team}. Reply to tell {Club} it isn’t right for you." No promotion line ("sell more tickets"), no link beyond the portal.

**S13. Family contacts on the coach's list.** Ruling 36 pulls an adult's name from each player's family contact. That is the club's own record, a new purpose (a head count), name only (round 3 rule A1/A3). Check in the build that the picker shows a contact only to staff who can already see it on that roster, and that the saved list stores the name and "adult", never the link back to the child. Not checked against the code (it is a build rule).

**S14. Ask 60, free events.** "After it signs up, the club takes its list off under its refund policy" has no meaning on a free event. Words for a free event: "After it signs up, the club can take the team’s list off." Any name saved on the page before the team signs up goes when the invitation is withdrawn, or on the 60-day date, whichever is first.

## The free invitation: is it a CEM, and is the picker needed?

**Answer: build one path; a free invitation uses the same form.** Reasons, in order of weight:
1. **Free is not a safe line to draw by a tick.** CASL s.1(2) catches a message that encourages "commercial activity" (any transaction or conduct "of a commercial character", profit or not). A free social evening is most likely outside it on its face (round 3 finding 4); but an event can carry a priced add-on, a donation ask or a registration pitch, and the club decides "free" at the press. The product cannot tell a free social from a promotion, and s.13 puts the burden of proof on the sender.
2. **FieldLogicHQ is the software that sends it.** A second, looser path where a club emails a stranger with no recorded basis is where our own exposure for "causing or permitting" a message (s.6(1)) and for provider reputation sits. The recorded basis, the stop and the sender's mailing address are the due diligence we can show.
3. **The cost to the club is one click in the common case.** A neighbouring team's coach usually has a published team address (third reason). A team the club has never dealt with gets "make the link and give it to them yourself", which is a phone call or a message from the club's own account.
4. **Lean flexible does not push the other way here:** the restriction has a stated legal reason (CASL's burden and the platform's exposure), which the rule asks for.
Only wording moves for the free case (M3's second reason: "events like this").
**Lawyer's eye, not a gate:** whether a free social invitation to a stranger's published address is a CEM at all, and which s.10(9) basis is safest for a neighbouring club's published contact (carried from round 3, flag (b)).

## Ask 59: is honouring the product-wide stop required or advisable?

- **Required by CASL: no.** The unsubscribe duty (s.11(1)(a)) binds the person who sent the message "or the person, if different, on whose behalf" it is sent. The club is the sender (the foot says "Sent by {club}"); FieldLogicHQ is the software. Someone who withdrew consent to FieldLogicHQ's own promotional email has not, in law, withdrawn it for a club. I did not re-read the CRTC guidance on who counts as "on whose behalf".
- **Advisable: yes, ruled A.**
  1. **Our own words:** the address-stop page promises "every promotional email from FieldLogicHQ" and the owner ruled 2026-11-26 that every promotional send honours it. An email whose header reads "{Club} via FieldLogicHQ" and whose foot says "Sent through FieldLogicHQ" is, to the person who pressed the button, a FieldLogicHQ email. A page that stops less than it says is the defect this agency treats as a defect.
  2. **Cost is nil:** one fail-closed read at an existing choke point (`lib/email-address-stops.ts`); the club loses an email to an address that said "no more".
  3. **Exposure:** a provider that keeps sending bulk unsolicited commercial email for customers to an address that told the provider to stop, is the story a complaint is written about.
- B (invitations honour it, offers do not) is inconsistent and gets the worst of both; C (neither) leaves the confirm page untrue (S6). **Agree with A.** Conditions: M9 (every send path, fail-closed), S6 (neutral window words, widened confirm page), S7 (do not wait). A club that hands the link over by hand is not blocked (that is the club's own message, not ours).

## What the product does today
Nothing in Part 5 is built; checked against the sponsor offer code and the unsubscribe page and route only. The product-wide stop is written only by the preview email's address link (`app/api/unsubscribe/route.ts`, branch `address`, `source: 'preview_link'`) and read by the promotional sender (`lib/email-sender.ts:155-156`) and the preview email; the sponsor offer sender (`lib/sponsor-offer-email.ts`) builds its own link and never reads it, which is the gap the drawing's finding F7 names. Confirmed from the code.

## Recommendation
Rule each ask as the drawing recommends; make the changes in M1 to M9 on the drawing before it becomes a build prompt; take S3, S4, S7 and the 3-year clock (M5) to the owner as calls; carry the sentences in M6 and M7 into a draft per release. **No gate.** Owner calls raised here: (1) the invitation record's 3 years (M5); (2) the tick's words for a child (S3); (3) one reminder per team per event (S4); (4) pull the sponsor-offer stop fix forward (S7); (5) which address Everyone uses after a flip (S8).

## Sources
- [Canada's Anti-Spam Legislation, S.C. 2010, c. 23, s.10 to s.11](https://laws-lois.justice.gc.ca/eng/acts/E-1.6/page-2.html) — s.11(1)(a) ("any specified class of such messages"), s.11(2) (60 days), s.11(3) (10 business days) read 2026-12-09; s.10(9), s.10(10) only partly returned today.
- The earlier topic files named at the top, read 2026-12-09; their readings of CASL s.1(2), s.6 and SOR/2012-36 are theirs.
- Not opened: PIPEDA Schedule 1; Québec Law 25; CRTC Compliance and Enforcement Information Bulletins; Ontario CPA 2002.

## Lawyer's eye needed?
Yes, flag only (no gate; the owner decides when): (a) whether a free social invitation to a stranger's address is a CEM, and the safest s.10(9) basis for a neighbouring club's published contact; (b) whether a club's lister can give valid indirect consent for adults and children on another club's list (the tick); (c) a Québec team or a child under 14 on a list (Law 25; text not opened); (d) whether a platform that sends for a club is "on whose behalf" for the unsubscribe duty.
