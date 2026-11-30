# Board Ready Stage 5 Part 3, Session 3A (the free sign-up: form, email, Your sign-up, clean-up) — /legal build re-check
**Last verified:** 2026-11-29 (code read on dev, uncommitted; Events still held on production by `lib/events-open.ts`; no outside source opened)
**Re-verify by:** Session 3B's build (Who's coming, Export, a sign-up's window, the cancel and put-back emails); Session 4's flip and policy version
**Depends on facts:** `BOARD_READY_STAGE5_P3_DRAWING_REVIEW.md` (asks 5, 6, 9), `BOARD_READY_STAGE5_P3_S2_BUILD_RECHECK.md`; plan `BOARD_READY_PLAN.md` §5 Stage 5 "Part 3 Session 1" rulings 5 and 6 and "Part 3 Session 3's calls"; CASL ss.1(2) as read in `CASL_LATE_BILL_EMAIL.md`. Report only; not legal advice.

## Question
Does 3A keep the drawing review's conditions for the sign-up, its email, Your sign-up and the clean-up?

## Fixed in this session (found by this re-check, 2026-11-29)
| Gap | Fix |
|---|---|
| **MUST-FIX.** Your sign-up, which needs no sign-in, showed and pre-filled health answers | As house league: the words never leave the server there; the page reads "Answered"; Change your answers keeps a health answer unless replaced, or cleared when optional. An answer to a removed question isn't sent either |
| **MUST-FIX.** The private link wasn't redacted from stored errors and feedback (the build's own gate was failing) | The `your-sign-up/{token}` shape added to `lib/observability/redact-links.ts` |
| **MUST-FIX.** The installed app would have kept an offline copy of Your sign-up on the device | Never cached, on either address (`public/sw.js`, cache version moved) |
| "We sent your sign-up link to …" showed when the email hadn't gone | The confirmation says it couldn't be emailed and to open it now |
| The event's question editor spoke of the draft board and "a coach" under Health | Its own line for an event's form |

## The five points put to this check
1. **No File question on an event form: fine, and better than asked.** A no-account form storing a family's file would need its own removal path. Held in the editor, the question route and the database. No document tick either (the database does not itself refuse one; the editor and routes do).
2. **The confirmation uses the house account-notice footer: fine.** "Sent by {club} because you signed up for this event." says what the drawn sentence said, with Reply-To and the "Sent through FieldLogicHQ" line. The only link is the button; no name, calendar link, event-page link or offer. Most likely not a commercial electronic message (s. 1(2)); that holds only while nothing promotional is added. No unsubscribe and none needed.
3. **The bot trap answers 200 and keeps nothing: acceptable as ruled** (Session 3 call 1). One soft spot: if a real browser ever filled the hidden field, that person would read "You're signed up" with no reference and no names, and nothing would be kept. The field is hidden from people and assistive technology with autofill off. Accept; look again if a club reports a missing sign-up.
4. **Health answers kept but readable by nobody yet: acceptable on dev only.** Nothing releases before 3B. **MUST hold before Events opens:** 3B's reading is limited to members who open Registrations (published Data Terms), never in the list or the plain export, the export logged and fail-closed. The Sign-up questions page already says "Health answers open only for people who also open Registrations", which is true only once 3B ships.
5. **Can't come anymore removes the answers at once, keeps names and contact until the clean-up: fine** (more removal than asked). The page says "They come off the list now".

## Everything else
| Condition | Verdict |
|---|---|
| Name helper "This name is public. Don't use a child's name." | **Holds** |
| Health line is the shipped one; "seen only by the people who run this event" nowhere | **Holds** |
| Only names, Adult or Child and the contact always asked; no phone, birth date or account | **Holds** |
| Your sign-up first names only; no last name leaves the server there, or in the email | **Holds**. The child's "first letter is enough" is a hint, not enforced (as drawn) |
| Both new pages noindex; no third-party analytics | **Holds**. No-store and referrer rest on the framework's defaults for a live page, as house league's does (the default sends another site the domain only) |
| Link stops 30 days after the event; the page says so | **Holds** |
| Public form throttled per address and per recipient; no answer says whether an address already signed up | **Holds** |
| No sign-up name or address reaches any club email list, audience or export | **Holds** (every reader of the shared form tables is scoped to its own season or sponsorship) |
| Clean-up: 90 days after the last day, 30 after a cancel, at once on delete or take-off; runs in the six-hourly job before any sign-up can be taken | **Holds** (probe 21/21 on dev). The job's heartbeat records that it was started, not that this part succeeded: Session 4's "proved on production" reads the job's own record of the sign-ups part |
| The keep line | Reads as drawn ("{Club} removes this sign-up 90 days after the event."), on the form only, as ruling 6 says |

## Owner questions (nothing built)
1. **No way back to a lost link.** If a family loses the email, nothing resends it, and the club can't reset one that was forwarded. The drawing doesn't draw either and 3B's list doesn't name them. Recommend: draw "Send the link again" (and a new link) on the sign-up's window in 3B.
2. **The line above the people** ("Only add people you can sign up. {Club} sees these names.") was in the drawing review, not in the ruled drawing. Recommend leaving the form as drawn: the club's consent duty is already in the Terms and the page names the club throughout.
3. **Your sign-up has no privacy-policy link** (the form has the club's, when set; none is drawn there). Recommend adding the same line in 3B.

## Owed to 3B or Session 4
- The access sentence for Events ("…and see who has signed up") and the Events place's header note that an event holds no contact details: true only once 3B shows them.
- The Delete question doesn't say an event's sign-ups go with it, and Cancel still says "Nobody is emailed." (3B's cancel email).
- The club's line "These names and answers are deleted on {date}…" (3B, Who's coming).
- Policy text (Privacy §3/§5/§6/§9, Data Terms §11/§12): Session 4, in Part 3's own version. Add: a health answer is never shown on the family's link page.

## Seen outside 3A (not changed)
On a club's own web address, a house league family's sign-up page has no organization segment, so the installed app's "never keep" rule may not match it (`public/sw.js`). Worth its own check.

## Lawyer's eye needed?
No new item. The drawing review's list stands.

## Sources
Code read 2026-11-29: migration 569, `lib/club-event-signup*.ts`, `app/api/public/events/**`, the two public sign-up pages and components, `lib/observability/redact-links.ts`, `public/sw.js`, the six-hourly sweep route, the admin event form routes; probe `.probe/stage5-p3-signup-steps.sql` (21/21, rolled back).
