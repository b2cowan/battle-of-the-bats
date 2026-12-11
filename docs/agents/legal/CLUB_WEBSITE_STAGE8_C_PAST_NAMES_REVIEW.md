# Club Website Stage 8 follow-ups, Session 5 (C · Past names, part 1) — legal read of the built club and coach screens

**Last verified:** 2026-12-11 (read against the shape of the change on dev, uncommitted; the law was not re-read at its primary sources: the position rests on the earlier files named below). This is research and a recommendation, not legal advice.
**Re-verify by:** Session 6 (past names reach families, the public News and exports); the next Privacy / Data Terms version; first Québec club; Bill C-36
**Depends on facts:** FieldLogicHQ is the club's service provider for roster and registration records, and an organization in its own right only for account holders (`LEGAL_FACTS.md`). A team's name is the club's own words (Team structure ruling t); a Premium coach's team name is the coach's.
**Builds on:** `CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md` (MUST 16), `CLUB_WEBSITE_STAGE8_B_OWN_WIN_REVIEW.md`, `CLUB_WEBSITE_STAGE8_SEALED_RECORD_REVIEW.md`.

## Question(s) this answers

1. Does Session 5 (each season remembers the team name it was played under; a rename asks what the running season and the spelling-fix box do; the club's "Played as" and "Team name that season" with Change; the Premium coach's same window) need a gate or a must-fix?
2. What must Session 6 watch when the old name reaches family records, the family export, the recap, the keepsake card, Season Wrapped, certificates, printouts, News headlines and coach history?

## Finding

**Session 5: no gate, no must-fix.** It collects nothing new about a person, sends no email, shows nothing on a public page, and changes no promise in the Privacy Policy, the Data Terms or the Terms.

- **What is stored:** a team name per season (`rep_program_years.team_name`, mig 630). It is the club's (or the Premium coach's) own words, held in the same place and under the same club-scoped rules as the team's current name. It holds no person and needs nothing blanked when an account is erased.
- **Who can change it:** the rename and "Change" routes use the club's existing rule for changing a team (the owner, an admin, or someone who runs the team's level), and the coach rename stays the workspace owner's alone. Both were read for cross-club reach and none was found (the `/review` security read of 2026-12-11).
- **The change log:** a rename already wrote `renamedFrom`; it now also says what the running season was set to and whether past seasons were reached; "Change" says what the season now reads. These are team names, never a person. The Premium coach's rename leaves no change-log row (a standalone workspace has no club log); that is today's behaviour and not new exposure.
- **The trophy case:** untouched. Rows keep the name they were entered with, and "By team" keeps the 2026-12-07 rule (a renamed team reads as two), which is the safer reading for a public page because it never merges wins into a team the club did not name.

## What Session 6 must watch (the real exposure arrives there)

1. **A child's name inside a team name.** A club may name a team after a coach or a sponsor, and (decision 2026-12-02) a club's own words may name a player. Today a rename takes the old name off every screen. After Session 6 the old name **stays** on past-season surfaces by design, so a name the club later wants gone would stay on each of them. The remedy has to be real: the club's "Change" on a past season (ruling C3) must reach **every** surface Session 6 wires, or the "a request about their child's name has a remedy" line in the drawing's end state is hollow.
2. **Public surfaces are the sensitive ones.** News headlines and "Filed under" read a season's name on a public page. Use the season's stamped name only where the post is about that past season, and keep the D take-down rules (our staff can take a News post or trophy down; the club can edit or delete) as the route for a name that must go. A taken-down post must not be re-published through a past-name reader.
3. **MUST 16 is unaffected, keep it so.** A News win headline names the club's own linked team only, never a visiting team. A past-name reader must not start naming an opponent.
4. **Exports and the child's record.** The family export and the child's record carry the season's played-as name; that is the record's own content and belongs in a family's access copy. It adds no new category of information.
5. **Sealed records and hashes.** The sealed tournament record and its hash are never touched by a team rename. Nothing in Session 6 should re-read a sealed record through the live team name.
6. **Retention.** The stamp is removed with its season (and with the club). No separate clock is needed; do not copy a past name into a table that outlives the season.

## What the product does today

Not checked beyond the build: the drawing, the plan Phase C, the migration and the review of the built files. No policy text names team names as a category of stored information.

## Recommendation

Proceed. Record Session 6's list above in its build prompt. No Privacy / Data Terms edit is needed for Session 5; recheck at Session 6 only if a public surface starts reading a past name that the club cannot already change or take down.

## Sources

- `CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md` (MUST 16, MUST 18); `CLUB_WEBSITE_STAGE8_B_OWN_WIN_REVIEW.md`; `CLUB_WEBSITE_STAGE8_SEALED_RECORD_REVIEW.md`.
- `docs/projects/active/CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md` Phase C and rulings C1 to C3.

## Lawyer's eye needed?

No, for this session. A lawyer is worth a look only if a club asks us to remove a name from exports and printouts after the fact.
