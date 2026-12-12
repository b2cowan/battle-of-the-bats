# House league practice changes join "Changes to send" (Scheduling simplicity pass, Stage 4d drawing)
**Last verified:** 2026-12-12 (the drawing, read against the code on dev; build read of the differing sentences added 2026-12-12, before the code)
**Re-verify by:** the built words (hand-off); the email gains a link, line or offer; the coach-copy owner call is ruled; Bill C-36; first Québec club
**Depends on facts:** `LEGAL_FACTS.md` (FieldLogicHQ is the club's service provider for family records); `CASL_PRIVACY_TEAM_CHANGE_EMAILS.md` (house league service notices, s.6(6) fallback); `REP_FAMILIES_TOLD_ONLY_REAL_CHANGES_REVIEW.md` (the "is notified, never will" shape); plan `SCHEDULING_SIMPLICITY_PASS_PLAN.md` §8 conditions

## Question(s) this answers
Eight drawn sentences and two policy questions for one door: a house league practice change waits in the division's Changes to send beside game changes, one Send, one email per family (games then practices); a team's first-ever practice dates stay their own reminder.

## Finding
- **CASL: no change in character.** Both parts are factual information about the family's own registration (a game or practice that moved), already sent as service notices through `sendFamilyServiceBatch` (`lib/league-schedule-mail.ts`, `lib/club-schedule-league-mail.ts`; `lib/family-email.ts:46-51`). Putting them in one email lowers volume and changes nothing in kind. Not a CEM on its face; s.6(6) is the fallback and lifts consent only. It stays transactional only while the email carries no offer, promotion or extra link, and the envelope line ("Sent by {club} because your family is registered in {season}.") names the sender and the reason. No unsubscribe is added, as for the two emails today.
- **Privacy: no new kind of data.** The child's first name goes to that child's own registered guardian, as both emails do today (`readHouseholds` groups active registrations with an email, published divisions only, `club-schedule-league-mail.ts:47-66`). Rows and email name team, day, time and place only.
- **The coach copy is colleague mail** (`copyCoaches`, `league-schedule-mail.ts:350-369`): team-level lines, no child, to the team's staff. Adding practice lines carries no new exposure.

## Verdicts
| # | Sentence | Verdict |
|---|---|---|
| 1 | "Nobody is notified yet. The change waits in Changes to send, with the games." | OK, SHOULD: "...with any game changes." (no games may be waiting) |
| 2 | Edit form line | OK, SHOULD same fix; SHOULD add "Notes are never emailed." only if true (build condition below) |
| 3 | Foot | OK; two build conditions below |
| 4 | Admin rows | OK |
| 5 | Combined email | OK except the link label: MUST change "See the full schedule →" to "See the games schedule →" when the email has practice lines (the public page shows games only, `club-schedule-league-words.ts:176`) |
| 6a | Never-told team | SHOULD: "No practice change is sent for Blues: its families haven’t been sent their practice times." (a bare "Nobody" is false if games for Blues wait in the same Send) |
| 6b | No families | SHOULD: "No family on Blues has an email we can use, so no one is notified." when families exist but none has an email; else as drawn |
| 6c | Unpublished | OK; use "No family is notified" if coaches may be copied |
| 7 | "will get the change" | Confirmed a "will" promise (`league-practice-tell.ts:382`); retire it (MUST not to keep it). Neighbours must move with it |

## Build conditions
- The foot's count is the households that get EITHER part (a family whose team changed only a practice counts). "The 4 teams’ coaches get a copy" counts only teams whose coaches really get one (depends on the owner call).
- Practice Notes never appear in a row or the email (`familyRowLines` carries none today; keep it so).
- Neighbours of the retired step that go false or stale: `againNext` ("You’ll choose whether to tell those families next"), `everyoneFoot`, `COACH_TOLD_WORDS.changed` ("haven’t been sent these times yet"), help `house-league.tsx:900` and `:1563` (to `/docs`).
- If the first-tell window keeps any changed-team line, replace 7 with: "{n} families registered on these teams are notified of the change."

## Build read (2026-12-12): sentences that differ from the drawing
Read before they go into code. Same standing conditions: "N families registered on these teams are notified", never "will", "delivered" or "everyone"; team, day, time and place at most; never a child, coach, reason, note or money. Still no CASL change (service mail, no offer or extra link).

| # | Sentence | Verdict | Final words |
|---|---|---|---|
| 1 | Foot, one team, many families | OK, SHOULD fix grammar: "The 1 team’s coaches" is a count bleeding into a singular | "12 families registered on this team are notified, one email each. The team’s coaches get a copy. Doesn’t count toward today’s 3." (two or more teams: "The {n} teams’ coaches get a copy.") |
| 2 | Foot, one family on two teams | OK | "1 family registered on these teams is notified, one email. The 2 teams’ coaches get a copy. Doesn’t count toward today’s 3." |
| 3 | No coach copy | OK, leave the sentence out | Build condition: the sentence appears only when a copy will really go to at least one team's coaches. Check practice-only notices send the copy at all: `league-schedule-mail.ts:338` copies only on `notice.kind === 'games_changed'`, so a practice-only send must either send it or the foot must omit the sentence |
| 4 | Admin rows | OK, all four | Staff-only window; team, day, time, place only. "added" for a cancelled practice put back is what the family email already says and is true to the told snapshot. Rows keep using `formatTime()` ("6:00 p.m."); no notes in any row |
| 5 | Practice claim refused | SHOULD: "they’re still waiting" may be false (the set can be empty after the change) | "The practice changes changed while this window was open, so they weren’t sent. Any that still apply are waiting in Changes to send." |
| 6a | Hand out again confirm | OK (retires the will-promise `againNext`) | "Their families aren’t notified yet. The changes wait in Changes to send, along with any game changes." |
| 6b | First-email window, everyone told | OK | "The reminder on the schedule is gone. A later change to these teams’ practices waits in Changes to send." |
| 6c | Coach team page line | OK ("yet" states a fact, not a promise) | "Families were told different times on {Thu, Jan 7}. The change hasn’t been sent to them yet." |
| 7 | No usable email | SHOULD ship "can use", not "on file": an address can be on file and refused or unusable, so "on file" would be false | "No family on Blues has an email we can use, so no family is notified." |
| 8 | Coaches' copy subjects | OK | "Blues’ schedule changed" (both), "Blues’ practices changed" (practices only), "Blues’ games changed" (games only). Body: team lines only (day, time, place; Now / Was / Cancelled / Added). No child, no notes, no family count or family-facing envelope line |
| 9 | Fallback before the read | SHOULD show the short form | "Nobody is notified yet." Show "It waits in Changes to send, along with any game changes." only once the read says the team's families were told; an unread page cannot know the team was never told, where nothing waits |

Standing: the foot counts households that get either part; Practice Notes stay out of every row and email; these words are final unless the email itself gains a link, offer or line.

## Owner question
Coaches receiving practice-change copies: no legal issue (staff mail, no child). The foot count must match the decision.

## Lawyer's eye needed?
No.

## Built read (2026-12-12, after the build)
The built words, read in the code (uncommitted tree). Standing conditions held: "notified", never "will", "delivered" or "everyone"; team, day, time and place at most; service sender; practice-only send copies the coaches. No CASL change: the families' email gained no offer and no new link (practice-only keeps no link; a combined email's one link is the existing games page, labelled for what it shows).

| Sentence | Where | Verdict |
|---|---|---|
| Foot (one team / many teams, family count, coach copy) | `league-schedule-words.ts:98-104` | OK. "is notified, one email" / "are notified, one email each"; the coach sentence is dropped at 0 and uses "The team’s" / "The {n} teams’" (drawing's grammar fix applied). `coachTeams` is the copy's own rule (`schedule/changes/route.ts:52-64`: address, not the sender, not a coach-parent the send reaches). SHOULD: at 0 families (games waiting, no household with a usable email) it reads "0 families registered on these teams are notified", see below |
| practiceRow, practiceWho, practiceBack | `league-schedule-words.ts:109-113` | OK. Rows are team, day, time, place only (`practiceTrayRows`, `league-practice-tell.ts:231-266`, no notes); "Blues families · 5 families" is a count, not a promise |
| practicesLeft | `league-schedule-words.ts:115` | OK (the review's wording, verbatim) |
| hear (act, edit, nobodyYet, neverTold, teamsFirst, noFamily, noEmail) + `practiceHearWords` | `league-practice-time.ts:779-866` | OK. "Nobody is notified yet" is the unread default; the waits sentences appear only once the read says the team was told; "an email we can use" shipped; no "will" |
| againNext, everyoneFoot | `league-practice-tell.ts:438, 428` | OK. "aren’t notified yet", "waits in Changes to send"; no "will get" left |
| againNobody | `league-practice-tell.ts:439` (shown beside againNext, `PracticeTimeWindow.tsx:239`) | SHOULD: "Nobody is emailed until you press Send." points at a button that is not in this window. Say: "Nobody is emailed until you send the changes." |
| COACH_TOLD_WORDS.changed / changedEmptied | `league-practice-tell.ts:497-498` | OK. "hasn’t been sent to them yet" states a fact |
| Combined family email (subject, link) | `league-schedule-email.ts:123-152`; words `league-schedule-words.ts:204-207` | OK. "Schedule changed for …" only when both kinds are in it; link reads "See the games schedule →"; practice lines come from `changeLines` (Now / Was / Cancelled / Added, no notes); a child's first name appears only in that child's own guardian's email, as both emails did before. Edge, not a breach: if a household's practice part has no first date, `practices` filters to empty and the email is games lines under the "schedule changed" subject; still true and still labelled "games schedule" |
| Sender | `league-schedule-mail.ts:545-550`; `family-email.ts:280-302` | OK. Families go through `sendFamilyServiceBatch` with the club-name display and reply-to only, kinds `house_league_games_changed` / `house_league_practice_times` (both `klass: 'family'`, `email-kinds.ts:150,152`); no club-domain From; the same path as before |
| Practice-only send copies coaches | `league-schedule-mail.ts:585` (the `games_changed` gate at `:360` is the games-only path) | OK. `copyCoaches` runs for every combined send, practice lines included; subjects "Blues’ practices changed" (`familySubject`), "Blues’ schedule changed" (both), "Blues’ games changed" (games). Notes shown only when games are in the copy (`:388`) |
| Coaches' copy body | `league-schedule-mail.ts:380-393`; `coachCopyWords` `families-email-coaches.ts:87-96`; lead `families-words.ts:678` | OK on the condition (team lines only: no child, no note, no fee, no family-facing envelope). DIFFERS from the review's row 8, which said no family count: the lead still says "A copy of the email {club} sent to the families on {team} ({n} reached). You’re getting it as a coach. Families don’t see this note." An aggregate count to the team's own coach is not exposure; accepted as built |

### Conditions not met
None that blocks. Two SHOULDs:
1. `league-schedule-words.ts:99-101`, n = 0: show "No family registered on these teams has an email we can use, so no family is notified." (then the "Doesn’t count toward today’s {cap}." sentence) in place of "0 families … are notified". Reachable when games wait for teams whose households have no usable address; the earlier foot had the same shape, so this is not new.
2. `league-practice-tell.ts:439`: "Nobody is emailed until you send the changes."

Minor, no wording change needed: a coach copy can read "(0 reached)" when no family's email went (copy is sent regardless, `league-schedule-mail.ts:384-393`). True, and the games-only path did the same.

Lawyer's eye: No.
