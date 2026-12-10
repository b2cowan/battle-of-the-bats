# Club Website Stage 8 follow-ups, Session 4 (B · Our own team's win) — legal read of the built screens

**Last verified:** 2026-12-10 (read against the code on dev, uncommitted; the law was not re-read at its primary sources: the position rests on the earlier files named below)
**Re-verify by:** the first production use of a late link; the next Privacy / Data Terms version; first Québec club; Bill C-36
**Depends on facts:** FieldLogicHQ is the club's service provider for registration and roster records, and an organization in its own right only for account holders (`LEGAL_FACTS.md`). The club decides who its own teams are.
**Builds on:** `CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md` (MUST 16 and MUST 18 are its numbers), `CLUB_WEBSITE_STAGE8_SEALED_RECORD_REVIEW.md`.

## Question(s) this answers

1. Does the new trophy case line, the waiting note and the Dismiss table keep MUST 16 (a result is offered only to the club the
   winning team is linked to, never about a visiting team)?
2. Is the confirm before a late link ("Link only if this was your own team…") enough notice for what the link opens?
3. Do the change log rows for every link and unlink carry what they should and nothing more?
4. Is the head coach lock on a finished tournament sound?

## Finding

**No gate, no must-fix. One wording note, one product note, two things to watch on the walk.**

### 1. MUST 16 holds (built, read in the code)
- **The line says nothing about any team.** `readTournamentLines` (`lib/club-trophy-offers.ts`) uses `offeredChampions` only to ask
  "is there a champion, and is none of them linked to one of this club's teams?". It returns a tournament id and name. The
  line's words (`TOURNAMENT_LINE_WORDS.lead`, `lib/club-trophies-words.ts`) name the tournament only: "If one of your rep teams
  won, link the winning registration to that team." A visiting champion is never named, hinted at, or offered as a result.
- **The line goes to the host club's own seat only.** `lineSeat` (`app/api/admin/trophy-case/route.ts`) needs `mayLinkRepTeams`
  (Create tournaments and the rep teams module) and the member's own tournament ticks, so a member the link route would refuse
  neither sees the line nor can dismiss it; a failed ticks read gives no line.
- **The waiting note is the same derivation as To approve.** `waitingRegistrations` (`lib/club-trophies-desk.ts`) returns
  only registrations the offers already treat as the club's own (`kind === 'our_tournament'`, a linked winner), and the route
  answers it only for a tournament the seat may open. It cannot name a visiting team.
- **A result is still offered only after a link.** The B1 line asks the club to link; it never links, matches or pre-fills.
  The 2026-07-22 passive-linking ruling is narrowed by exactly that one line, as ruled (B1, 2026-12-08), and the route comment
  now says so. One bit leaks by design: a club that did not link sees the line come and go. It already sees the public
  standings, so it learns nothing new.
- **The Dismiss table holds no person.** `club_trophy_line_dismissals` (migration 627): tournament id, club id, a date. No
  actor, no name. It goes with the club or the tournament (both cascade), a trigger forbids a row on a tournament the club did
  not host, and only the service role can touch it. Nothing to blank on erasure, no new personal information, no new line in
  Privacy §4.

### 2. The B2 confirm: the words are enough for the club; one thing to watch
- It tells the member who will see what: the coaching staff of the team, the registration, "the coach's name and email", and,
  if a roster came with it, "birth dates and notes". Each fact the link opens is named. That is the notice the club needs in
  order to decide, and the lead sentence ("Link only if this was your own team") is the right guard against the real risk: a
  visiting team's registration (a stranger's coach contact and children's birth dates) opened to a club by mistake.
- It is a confirm, not consent from the people in the record. That is the right shape: the registrant who gave the data to
  the host entered it for tournament administration, and a late link for a team that is the club's own does not change whose
  team it is. The club is responsible for linking only its own; the confirm and the change log (3 below) are the product's half.
- **Watch on the walk:** the confirm says the staff "will be able to open this registration". Open the linked registration as
  that team's head coach on a finished tournament and check that what the confirm lists (coach name and email, the roster with
  birth dates and notes) is what shows, no more and no less. If the portal shows less, the sentence is still true; if more,
  the confirm must say so. Not checked in this read.
- It is shown for a finished tournament only (as drawn). A link made while the tournament runs has no confirm and is unchanged
  today. Not widened; asking is the owner's call, as the build prompt says.
- **The refusal with money recorded** ("This entry can't be linked", "A payment is recorded for this entry, so it can't be
  linked as your own team. You can still add the trophy by hand.") promises nothing the product cannot do: "Add to the trophy
  case" is offered only to a member who can keep the trophy case.

### 3. The change log: right, and nothing new about a person
- Each link and unlink writes a row on the team's own record (`auditLinks`): the tournament name, the entry's team name, and
  "after the tournament finished" when it was, plus who and when as every change log row has. A relink writes one row to each
  team. That is the accountability a late link needs: the link opens a coach's contact and a roster, so who opened it is kept.
- The entry's team name is a team's name, not a person's. A club that names a team after a family or a sponsor is the club's own
  words (as everywhere in the trophy work); no check, none needed.
- No new category and no new use: "who did what, when" is already in Privacy §4. No new policy version, no notice email.
- A failed log write is logged and swallowed, never turned into a failed link. Acceptable (the link is not made worse by it),
  but the log can then miss a link. **Not a must-fix**; if the owner wants the log to be a precondition, that is a product call
  to route to `/plan`.

### 4. The coach lock on a finished tournament: sound, one note
- The change only tightens: after a tournament is finished (completed or archived) the head coach on an entry cannot be changed,
  the page shows a line, the server refuses with a 409. Nothing more is exposed. It matches the club side, which already refuses
  every edit on a completed tournament. It also removes the case this review was asked about: a late link opening a finished
  record to staff while a coach quietly swaps the contact.
- **Note (a SHOULD, not a MUST):** the same lock means a head coach whose name or email on a finished event is wrong cannot
  correct it in the coaches portal, and the club side is locked too. PIPEDA's accuracy and challenge-accuracy principle (the
  person may ask for an inaccurate record to be corrected) is still met by asking the club or us, and the product's own
  refusal line ("This tournament is finished, so its head coach can't be changed.") is honest. It does not say whom to ask.
  Recommend `/marketing` consider "Ask the club to fix it." on the line; it is the owner's call. The owner's walk call (c) already
  covers the archived-tournament part.

## What the product does today
Read in the code, dev, 2026-12-10: the files named above, migration 627, and the Session 4 test file
`tests/unit/club-website-followups-b-own-win.test.ts` (it pins the link-only pencil, the trophy case seat, the `?waitingFor`
scope and the change log labels). Not read in a browser. Dev has migration 627; production does not (its step is in
`MANUAL_PROD_STEPS.json`).

## Recommendation
1. No policy version change and no notice email: nothing new is collected, no new use, no new recipient.
2. Owner calls (none are gates): (a) whether to add the "Ask the club to fix it." clause above; (b) whether the change log write
   should become a precondition of the link (recommended: no, as built).
3. Add to the walk: open a linked, finished registration as the team's head coach and compare it to the confirm's list.
4. Production: migration 627 goes before the code (the line reads the table; a missing table would drop the line, not the tab,
   by the desk's own catch, but do not rely on it).
5. Never add: a team name, a score or "your team won" to the line or to any email, bell or News text. That would break MUST 16
   and the 2026-07-22 ruling together.

## Sources
- `CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md` MUST 16 and MUST 18; `CLUB_WEBSITE_STAGE8_SEALED_RECORD_REVIEW.md`.
- Code as named in each finding. Law (PIPEDA principles 4.1, 4.4, 4.7, 4.9; Québec Law 25) not re-read at the primary sources in this
  review; the position is carried from the files above.

## Lawyer's eye needed?
No gate. Advisable, whenever the owner chooses: whether a club that links a team by mistake (a visiting team's registration
opened to the club's staff) is a breach under PIPEDA s. 10.1 that the club must report, and what the product owes the club in
that case (`BREACH_PROCEDURE.md` covers our side only). The confirm and the change log are the product's best answer; the legal
characterization is a question for counsel.
