# Coach trades, Session 4C built — the coach's words, rechecked
**Last verified:** 2026-11-29
**Re-verify by:** Session 4E's `/marketing` words pass (a changed notice comes back here); a trade notice gains email; the
club's notice (Session 4D) built
**Depends on facts:** the drawing review's notes (plan `SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md`, "Session 4A — what was
drawn", "What /legal found"); Privacy `2026-11-28.md`; Data Terms `2026-11-28.md`

## Question(s) this answers
Do the built words of coach practice trades (Club schedules Stage 4, Session 4C) keep the `/legal` notes made on the
drawing; is leaving the note out of the opened notice right; is the Security page's new Coach row accurate; does anything
contradict the published Privacy Policy or Data Terms?

## Finding
**No MUST against the words themselves.** Each note from the drawing review holds in the code:
- **The note's hint and helper** are the reviewed words: `TRADE_WORDS.noteHint` ("Say why in a few words. Don’t name a
  child or give health or family details.") and `noteLabel` ("A note (optional). 11U AA’s coaches will see this.") in
  `lib/club-schedule-trade-words.ts`. At most 200 characters (the textarea, the reader, the step).
- **The note is never copied into anything sent.** `TRADE_NOTICES` takes no note (a test holds it); the trade read gives
  the note to the asked team's practice only, read live (`lib/club-schedule-trade-coach.ts`, `note: mySide === 'asked' ?
  t.note : null`); the step blanks it at every close (mig 567). **Leaving the drawing's "Their note" row out of the opened
  notice is right**: the notice's facts are stored on the notification row, so a note row there would be a copy that
  outlives the offer.
- **Email: off by default, but a coach can turn it on** (corrected at the recheck below; this bullet first said the coach
  card offers no email switch, which was wrong — the footnote it quoted is the organization card's).
- **The families' message** names only the family's own team's new day, time and place (`describe()` in
  `lib/family-notify.ts`, the event as it now stands) and adds ", and every week after, until {date}" for a weekly trade.
  Same message class as a coach's own move: Privacy 2026-11-28 line 365 ("schedule changes for your team … are sent
  regardless") covers it; for CASL it is a message about the family's own team's schedule, not a CEM, as before.
- **The coach-who-is-a-parent change** drops only a second bell; the family email is unchanged. Nothing published
  promises that bell.
- **"Ended" never blames the club** (`TRADE_NOTICES.ended`, `tradeRefusalWords('practice_changed')`,
  `SETTLED_WORDS.tradeEnded.club_changed`; a test holds it): accurate, since a coach's own edit ends an offer too.
- **The published texts promise nothing this breaks.** Neither the Privacy Policy nor the Data Terms says a coach sees
  only their own team; the one statement that did is the Security page row, changed in this session. Data Terms line 39
  (coach names public only when a coach chooses) is about public pages; the offering coach's name reaching the asked
  team's coaches inside the club is the sender of a message they chose to send.

## Recommendation
- **SHOULD — the Security page's Coach row** (`lib/security-page-words.ts`, the Coach row): the pick list shows which
  TEAM has each time (T4: team name, time and field). "the day, time and field of other teams' practices" can read as
  anonymous slots to a board. Say the team: *"Their own team in the Coaches Portal. Where the club turns on practice
  trades, the team, day, time and field of other teams' practices, and nothing else club-wide."* The page's "as of" date
  moves with its next full re-read, as the brief's rule says; the private board brief's own copy is unchanged.
- **MUST, a release condition, not a wording fix:** the offer's lead ("…both teams’ practices move at once and the club is
  told") and the page's sentence after an accept ("…13U AA and the club are told") are true only once Session 4D sends the
  club's notice. Trades can't be switched on before 4D builds the switch, so no coach meets them early; **never promote
  4C's code without 4D's.**
- Note, not a finding: the offering coach's name reaches the asked team's coaches (the opened notice's From row, the
  callout's "Offered … by"). It identifies the sender of an offer they chose to send, which a coach expects; the form's
  helper need not say it.

## Recheck after the build's /review pass (2026-11-29)

**No MUST.**
- The families' weekly message now also says ", except {days}" for the weeks the trade leaves out, and "; some weeks are
  at a different place, so check the schedule" where true: still only the family's own team's information, the same message
  class — no issue.
- The offering coach is named to the other team by name only (the shared namer's fallback to an email address is no longer
  used for the offer or the "Withdrawn by" line) — no issue.
- **The email switch (ruled 2026-11-29, owner "A": never email unless the coach turns it on).** The coach's "Your club" card draws an Email switch for the six trade notices,
  as for every sibling club notice; default off. A coach who turns it on gets the title, body and link (never the note) at
  their own account address: most likely not a commercial electronic message under CASL, and a use the person chose under
  PIPEDA. **SHOULD (done by that ruling):** correct the written "never email"; blocking it would buy no legal protection.

## Sources
- The product files cited above, read 2026-11-29; Privacy Policy `lib/legal-documents/privacy/2026-11-28.md` (line 365);
  Data Terms `lib/legal-documents/data-terms/2026-11-28.md` (line 39).

## Lawyer's eye needed?
No — nothing here changes what is collected, kept or published; the only published-text change is the Security page
row, a description of the product (not a contract).
