# Club seats Stage 1B: the venue page's "This week" and its Print (naming check)
**Last verified:** 2026-12-18 (code read on `dev`, before the build; report only; no outside source opened)
**Re-verify by:** the 1B build lands; the naming in ruling 6 changes; the page gains a link, a contact or a free-text title; Print gains a link, email or stored copy; first Québec club
**Depends on facts:** `BOARD_READY_STAGE5_P2_S2_BUILD_RECHECK.md` (the 2026-11-28 rule: a reader who doesn't open Events is never told an event's name); Team Structure Stage 2a (owner 2026-12-04: a level-limited reader is never told an out-of-scope team's name on the Calendar). Report only; not legal advice.

## Question(s) this answers
Build prompt `CLUB_SEATS_STAGE1_BUILD_PROMPT.md` § "The /legal check before 1B builds 'This week'": does the per-venue page show a name, team or contact to anyone today's venue window does not, and do club events stay masked?

## Finding
1. **The prompt's test passes on names, teams and contacts.** Readers are the same set (`canReadVenueLibrary`, `lib/venue-library.ts:66-75`: owner, admin, league admin, "Run tournaments", or anyone who opens Accounting; never a coach), behind the same gated layout. Today's window already names every rep team, every house-league season and every tournament booking the venue, to all of them, with no reader scope (`readVenueUsage` called bare at `app/api/admin/org/venues/route.ts:146`; `VenueLibraryWindows.tsx:161-174`). The Permits "Booked" strip is the same reader set and names every team that booked the venue, level-limited readers included (`lib/permit-server.ts:247-249`; only the LEVEL name is withheld). No person, head coach or contact is on the proposed rows.
2. **Club events:** the page is the first place events appear next to a venue window, but the masking rule holds if built as proposed: name only for `opensEvents` readers, otherwise "a club event" (same words as `lib/venue-clash-words.ts:52`; the pool gives such a reader no name). A booking's FREE-TEXT title is never shown (rep titles can name a player; the event name is free text too).
3. **What is new (not a new reader of a name):** (a) the day and time of each named team's booking, for a reader who does not open that program; (b) a house-league team's own name ("Lynx vs Ospreys"), only for a reader who opens house league (they already read it there); (c) club events appear at all, masked as above.
4. **The one real tension (owner question A).** Stage 2a ruled that a level-limited reader is never told an out-of-scope team's name on the Calendar (`lib/club-calendar.ts:344-349`, "A team practice"). Such a person can still reach this page only as a league admin or a "Run tournaments" staff seat (Accounting is barred to a limited member, `lib/member-access.ts:117-135`; owner, admin, treasurer are never limited). Today's window and the Permits strip already name every team to them, so this is not a new reader, but the page would be the first place that name sits beside a day and time that the Calendar withholds from the same person.

## Is team + time + place a privacy concern for a reader who doesn't open that program?
Low, and I do not recommend masking for treasurers and the like. No child, parent or coach is named; a team name is the club's own words (club-written names that carry a surname are the club's, per `CLUB_WEBSITE_STAGE8_C_PAST_NAMES_REVIEW.md`); the readers are the club's own scheduling, tournament and money seats, who need the venue's use to do their work (permits are billed per use); and a team's practice time and field is what clubs post publicly at the field and on their sites. FieldLogicHQ is service provider and the club decides who holds each seat; no served Privacy, Data Terms or Terms sentence promises a narrower circle for this (searched `data-terms/2026-12-16.md`: no venue or permit text). PIPEDA/Law 25 give no rule against it; no Québec customer.
**Owner question A (flexible default recommended per the 2026-12-07 rule):** keep ruling 6 as drawn for everyone, except give a LEVEL-LIMITED reader "A team" (the Calendar's word) for a team outside their levels, so the page never says more than the Calendar says to the same person. Cheaper alternative: accept the window's existing disclosure. Either is lawful; the first is consistent with a ruling already made.

**Ruled (owner 2026-12-18): A team.** A level-limited reader sees a team outside their levels as "A team" on the venue page and on its printed week, the Calendar's word. Built in `lib/venue-week.ts` (`weekRowFromPool`) from the server's level scope (`teamIdsInScope` in `app/api/admin/org/venues/week/route.ts`); the Calendar rows arrive already masked.

## Print this week
Adds no reader (same gate) and no new data kind; it makes a copy that leaves the app and can be forwarded or posted. MUSTs: (1) build it on the server per reader with the reader's own masks (never an admin's masked-off version for a lower seat; "a club event" for non-Events readers; "A team" per owner question A); (2) no contact, email, head coach, free-text title, or permit reference on the sheet; (3) generated and downloaded, never stored, emailed, or given a share link; (4) refuse for a reader who cannot read the page (a 403 on the route, not only a hidden button). A "Printed by {club} on {date}" foot line is advisable.

## Recommendation
Build as drawn. No policy, Terms or Data Terms change; no email, so no CASL angle; no notice. Bring owner question A to the owner; apply the Print MUSTs.

## Lawyer's eye needed?
No.
