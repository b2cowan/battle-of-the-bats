# Board Ready Stage 5 Part 1 (club Events place) — /legal re-check of the build
**Last verified:** 2026-11-27
**Re-verify by:** Part 2 or Part 3 build prompt (the first public reader of `club_events`); any edit to `lib/events-open.ts`
**Depends on facts:** `BOARD_READY_STAGE5_7_EVENTS_CAMPS_REVIEW.md` (the four rules). Report only; not legal advice.

## Verdicts (checked against the code)
1. **Helper line on the description: holds.** `EVENTS_WORDS.window.aboutHint` ("Don’t write a child’s name or health details here.") sits under About it (`EventWindow.tsx:186`) and in the help article. The Name field has no such line (a name like "Maya’s party" is possible); low, optional.
2. **Staff event never public; no public reader: holds.** Only `lib/club-events-server.ts` and `lib/venue-library-server.ts` touch `club_events`. The venue library does a count only (`:249`) and a words-only update of `location`/`location_address` (`:374-381`). No page, feed, sitemap, share image or public route imports the events lib. Table is RLS-on, no policy, service role only (mig 556 `:61-63`). Every route asks `requireEvents`; the whole place is held off production (`lib/events-open.ts`, `next dev` on the dev database only).
3. **No announcement email: holds.** No mail import in the events lib, routes or components; help says "sends no email".
4. **End date as its own fact: holds.** `ends_on date NOT NULL` with a CHECK (`:31, :44`), mapped to `endsOn`, edited independently.

## Gaps and soft spots
- **The "Shown to" and empty-state words promise what Part 1 does not build** (`club-events-words.ts:28, 37`; help `org.tsx:2437`): "On your public site and your calendar". No public reader and no calendar row exist. Safe only because of the hold (dev only), and the words file says so. Condition: the hold must not open before Part 3.
- **Default is Everyone** (`EventWindow.tsx:34`, column default `'everyone'`). Part 1 rows therefore carry an unchosen "Everyone" that a Part 3 public reader would publish with its name, address and About. Dev-only data today. Part 3 must not treat the stored value as a conscious choice (re-confirm, or default to Club staff), and its `/legal` review should cover this.
- **Org deletion is covered** (`ON DELETE CASCADE`). No retention sweep exists or is owed in Part 1 (no personal data kind).

## New: any Events holder can add a venue to the Venue library
`app/api/admin/events/venues/route.ts` accepts the library's own add body, so the window carries **Notes and the Bookings contact email** (`VenueLibraryWindows.tsx:288`), not just a name. Effects:
- It **widens who writes the club-wide library**: the library's own save rule is owner, admin, league admin, tournament permission (`org/venues/route.ts:174`); Events adds the registrar and any granted member, including one limited to some teams. Add only, no change or archive, and plan-gated.
- A bookings contact is the one thing Events can now write that is a contact detail (a business address, sometimes a person). It is not read back through Events (`readEventVenues` returns id, name, address only), so no leak. But the build's rationale ("an event holds no contact details") is true of an event, not of this door.
- No Audit log line for the add, same as the library's own route. No privacy-policy change; no CASL change (no email sent).
- Recommendation: acceptable as ruled. Either hide Bookings contact in the Events-raised window, or say it in the access sentence.

## Wording fixes
- `member-summary.ts:101` "gains": "the club’s events, and can add, change and delete them" omits the venue door. Suggest: "the club’s events, and can add, change and delete them, and add a venue to the Venue library". The code comment on `:100` "(no contact details…)" should say "none in an event".
- Help `club-events-t-add`: after "＋ Add a venue", add "A venue you add here joins the club’s Venue library for everyone who uses it."
- Optional: a helper line under Name, or widen `aboutHint` to name the event name.

## Lawyer's eye needed?
No for Part 1. Revisit at Part 3 (public events, default Everyone) and Part 5+ (sign-ups, children).
