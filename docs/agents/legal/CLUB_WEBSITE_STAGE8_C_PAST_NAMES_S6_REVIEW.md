# Club Website Stage 8 follow-ups, Session 6 (C · Past names, part 2) — legal read of the readers

**Last verified:** 2026-12-11. Read against the code on dev, uncommitted. The law was not re-read at its primary sources; the position rests on the files named below. This is research and a recommendation, not legal advice.
**Re-verify by:** the next Privacy / Data Terms version; a club asks us to remove a name from something already sent, downloaded or printed; first Québec club; Bill C-36
**Depends on facts:** FieldLogicHQ is the club's service provider for roster and registration records, and an organization in its own right only for account holders (`LEGAL_FACTS.md`). A team's name is the club's own words (Team structure ruling t); a Premium coach's team name is the coach's.
**Builds on:** `CLUB_WEBSITE_STAGE8_C_PAST_NAMES_REVIEW.md` (Session 5, and the six things it said Session 6 must watch), `CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md` (MUST 16), `CLUB_WEBSITE_STAGE8_B_OWN_WIN_REVIEW.md`, `CLUB_WEBSITE_STAGE8_SEALED_RECORD_REVIEW.md`.

## Question(s) this answers

1. Session 6 makes every reader of a past season show the team name that season was played under. That covers the child's record and family pages (including the duplicate-children review), the families export, the recap and keepsake card, Season Wrapped, certificates and the award picture, the past practice sheet, the roster printout, the coach's closed-season page, "played for … in the 2025 Season", and **public club News win headlines**. Does any of this need a gate, a must-fix or a policy change?
2. The owner's ruling of 2026-12-11 removed the "keep the old name for the running season" choice and the "also rename past seasons" box, and added a team-name field to Start next season. Does that change anything?

## Finding

**No gate. One should-fix, applied in this session. No policy text changes.** No new information about a person is collected, no email is sent, and nothing reaches a public page that the club cannot change or take down.

The six things Session 5 said to watch, checked against the code:

1. **A child's name inside a team name: the remedy is real.**
   - Every Session 6 reader reads the one stored field through one rule, the season's name, else today's. So the club's "Change" on a past season reaches every surface at once: family pages, export, keepsake, certificates and public News.
   - **The should-fix, applied:** a Change on a past season's name now clears the cached public News straight away, as a team rename already does. Before the fix, an old name could stay on a public headline for up to about a minute after the club removed it.
   - What the remedy cannot reach is listed below under "What cannot change"; none of it is new.
2. **Public surfaces: only the club's own past season, and take-downs hold.**
   - Only a **win headline** for a game played in a past season reads that season's name. A post the club wrote keeps the club's own words: its headline is never rewritten, and its "Filed under" keeps today's team.
   - The post page looks up the past name only for a post that is on the site. A taken-down post still answers "no longer on the site", so a past-name reader cannot bring it back. The D take-down route is unchanged: our staff take a post down, the club edits or deletes.
3. **MUST 16 holds.** The headline's team is the club's own team the game belongs to, through that team's own season. The opponent is still the free text the coach typed, and no visiting team is named from our records.
4. **Exports and the child's record.** These now carry the name the team had that season. That is the record's own content and belongs in a family's access copy; no new category of information is added.
5. **Sealed records.** Untouched. The sealed tournament record and its hash do not read a team's name through any Session 6 reader.
6. **Retention.** The name lives only on the season and goes with it, and with the club. Session 6 copies it into no other table. The News lookup lives only in the cache, about a minute at a time.

**The 2026-12-11 ruling.** It narrows what a rename does: it names this year's team only, with no running-season choice and no reach into past seasons. That is the safer shape, because a rename can no longer quietly change what a past season's family records say. The Start next season field uses the same permissions as a rename (any club user who may change the team; on a Premium coach's team, the workspace owner only), and it is checked before anything starts. The change log records team names only (`renamedFrom`), never a person. The Premium coach's rename still leaves no change-log row; that is today's behaviour, not new exposure.

## What cannot change (stored copies, listed for the owner, not new exposure)

- Trophies (their saved name), tournament entries and sealed records.
- Event team lists and bills, staff invitations, and emails and notices already sent.
- Headlines and words the club typed itself.
- Anything a family or coach already downloaded, shared or printed.

A club that needs a name gone from these has the same remedies as before: edit or delete its own words, ask us to take a public item down, and accept that a copy already in someone's hands is outside our reach.

## What the product does today

Checked in the code (dev, uncommitted):
- One rule decides which name a past season shows, and every reader uses it. A build guard test lists every reader so none can drift back to today's name.
- The public News lookup is limited to win posts for the club's own team that are on the site.
- The cached News is cleared on a team rename, on Start next season with a new name, and on a past season's Change.
- The Start next season field is refused before anything happens when the user may not rename the team.

## Recommendation

Proceed. The one should-fix is applied. No Privacy Policy, Data Terms or Terms edit is needed: none of them names team names as a category, and nothing here promises anything new.

## Sources

- `CLUB_WEBSITE_STAGE8_C_PAST_NAMES_REVIEW.md` (the Session 5 watch list), `CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md` (MUST 16), `CLUB_WEBSITE_STAGE8_B_OWN_WIN_REVIEW.md`, `CLUB_WEBSITE_STAGE8_SEALED_RECORD_REVIEW.md`.
- `docs/projects/active/CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md` Phase C, and the owner ruling of 2026-12-11 recorded there.

## Lawyer's eye needed?

No, for this session. It is worth a look only if a club asks us to remove a name from something already sent, downloaded or printed.
