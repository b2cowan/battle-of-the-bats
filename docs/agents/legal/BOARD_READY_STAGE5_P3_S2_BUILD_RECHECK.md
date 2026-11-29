# Board Ready Stage 5 Part 3, Session 2 (the public event page and the public season row) — /legal build re-check
**Last verified:** 2026-11-29 (code read on dev, uncommitted; Events still held on production by `lib/events-open.ts`; no outside source opened)
**Re-verify by:** Session 3's build (the free sign-up, its email, the clean-up); Session 4's flip and policy version; Part 5 (link-only events)
**Depends on facts:** `BOARD_READY_STAGE5_P3_DRAWING_REVIEW.md` (Ask 4, Ask 8, carried item 8), `BOARD_READY_STAGE5_P2_S3_BUILD_RECHECK.md`; plan `BOARD_READY_PLAN.md` §5 Stage 5 "Part 3 Session 1" rulings 2, 3, 4, 7, 8. Report only; not legal advice.

## Question
Does Session 2's build keep the drawing review's conditions for the public event page, its card, the sitemap, the season row and the event window?

## Finding, condition by condition
| Condition (drawing review) | Built | Verdict |
|---|---|---|
| A Club staff event is never on a public page, card, sitemap, feed or public data | One public read (`readPublicEvent`, `lib/club-events-server.ts`) asks the plan and `eventReaches(…, 'public')`; the sitemap read and the season row ask the same rule; the card route comes through the same door and draws the neutral card otherwise; no public API route added | **Holds** |
| Staff, deleted, unknown, no Events, the hold: one identical page | One `notFound()` in the page; metadata for every one of them is the club's name, the neutral card, noindex | **Holds** |
| The page shows no one | Day, time, name, the club's About, the place and address, Directions, the club's public contact email. No list of people, no instructor, no count yet (Session 3) | **Holds** |
| MUST-FIX: "This name is public" helper under Name | `EventWindow.tsx`, words verbatim, tied to the field for a screen reader | **Holds** |
| MUST-FIX: the Add window must not pre-select "Everyone" | Neither picked; Add event refuses with "Choose who it's shown to." (the stricter alternative, ruled 8A) | **Holds** |
| Should-fix: mint the address at first Everyone, not at add | Mig 568's trigger fires on insert or a change of Shown to, only for Everyone; probe 4a–4c | **Holds** |
| Should-fix: an ended page names no event in title, meta or card | Ended: "This event has ended", no description, the club's card, noindex, not in the sitemap | **Holds** |
| Cards through the shipped guard (3F) | The event card is on `club-stage4b2b-guard`'s card list; the card draws names only | **Holds** |
| Sitemap = coming Everyone, not cancelled; cancelled and ended noindex | As built | **Holds** |
| Carried item 8: the Club staff hint reads its Part 2 Session 3 words | Present in `club-events-words.ts` | **Holds** (the help line stays owed to Session 4) |
| **Should-fix: keep a hash of a deleted event's address, not its readable words** | **Built 2026-11-29** (owner: "yes, both, re-apply"): on delete the address becomes `gone-{md5}`; the "-2" loop checks the hash; probe 5a/5a2 | **Holds** |

## SHOULD
1. **APPLIED 2026-11-29.** ~~A deleted event's address outlives it in readable words.~~ The address is the event's name ("mayas-8th-birthday-skate-2027" if a club ignores the helper). Ruling 2 only needs the address never given out again; a hash does that. Recommended: on delete, the row's address becomes a fixed prefix plus a hash of the old address, and the "-2" loop checks both forms. Small, inside mig 568 before it leaves dev. Same reasoning as the Part 2 Session 2 "was held by" note.
2. **The card's address carries the event's name in its version string** (`?v=name|dates`). It is public while the event is Everyone, so no new exposure, but a hash of the same string does the job without repeating the name in yet another URL. Advisory.
3. **A cached card or page can outlive a switch to Club staff by a few minutes** (the shipped card cache is 10 minutes; chat apps keep a fetched preview indefinitely). Nothing to build; the Session 4 help article should say a shared link's preview can't be pulled back, as the drawing review said. Advisory.

## MUST-FIX
None for Session 2.

## Owner question
- SHOULD 1: ruled yes 2026-11-29 and built (mig 568 re-applied on dev). None open.

## Policy text
Nothing published changes in Session 2. Privacy §5's events bullet, Data Terms §12 and the listing sentence stay owed to Part 3's own version (Session 4), written true after Session 3. The Shown to hints that promise a public site stay true only on dev until the flip.

## Lawyer's eye needed?
No new item. The drawing review's list stands.

## Sources
Code read 2026-11-29: `supabase/migrations/568_a_club_event_has_a_public_address.sql`, `lib/club-events-server.ts`, `lib/club-event-public-server.ts`, `lib/club-event-public.ts`, `app/[orgSlug]/events/[eventSlug]/page.tsx` and `opengraph-image.tsx`, `components/public/ClubEventPageView.tsx`, `lib/directory.ts`, `app/[orgSlug]/league/[seasonSlug]/schedule/page.tsx`, `components/admin/kit/club/events/EventWindow.tsx` and `EventPage.tsx`; probe `.probe/stage5-p3-address-steps.sql` (9/9, rolled back).
