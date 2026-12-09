# Board Ready Stage 3 · People and documents · settled words

Words pass on `docs/projects/active/BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_DRAWINGS.html` (round 1, Dec 9, 2026), all 18 asks
ruled as recommended. Words only, no rulings reopened. Read for this pass: the /marketing procedure, the brand voice note,
the drawing's full text, and the code greps cited below. The pricing files were not read: no plan name, price or gate is
in these words.

Standing rules applied: one spelling per word (`npm run check:spelling`), "people who help run the club" (never "adults" or
"volunteers"), sport-neutral, dates as "Mar 3, 2027", /legal's wording untouched.

**Status of each entry:** KEEP = the drawing's word stands. CHANGE = recommended change (old → new).

## The place and its tabs

| Word | Where | Settled | Why / clash |
|---|---|---|---|
| People (the place) | Club group of the rail, phone More sheet, page title, Manage member row, Settings card | **KEEP** "People" | No other club-admin screen is named People. Other hits are not in this portal: `lib/club-events-words.ts:190,234` (an event's headcount column), platform admin `app/platform-admin/console-menu.ts:39` (a different portal). "Helpers" was considered and rejected: it reads small for an owner or treasurer. "Volunteers" is barred (`lib/member-access.ts:296` calls a member role "Volunteer"). |
| People (first tab, same name as the place) | tab row | **KEEP** | Same pattern as Families: `lib/admin-kit-nav.ts:791` ("Families" tab under Families). |
| Documents (tab) | tab row | **KEEP**, only ever inside People | Coach portal uses "Documents" for a player's papers (`lib/coach-team-nav.ts:85`). Club admin does not: its own page is "Document templates" (`lib/admin-kit-nav.ts:121`). No clash inside the club portal. |
| Document types (tab) | tab row | **KEEP** | Sits beside "Document templates" (families' forms) under Rep teams. They are different things; the pair is readable because "types" is the club's own list and "templates" are what families sign. |
| Duplicates (tab) | tab row | **KEEP** | Families' tab is the same word (`lib/admin-kit-nav.ts:793`, `lib/families-words.ts:189`). |
| Not the same / Same person | Duplicates question window | **CHANGE** "Not the same" → "Not the same person"; "Same person" → "Join as one person" | "Not the same person" is the exact shipped string (`lib/families-words.ts:167`); "Join as one child" is the shipped join verb (`lib/child-join-words.ts`, `join:`). "Same person" on a button does not say that something happens. |

## Columns

| Word | Where | Settled | Why / clash |
|---|---|---|---|
| Role, Status | People list, Documents tab | **KEEP** | Plain. |
| Needed by | Document types table and window | **KEEP** | "Needed by Every coach" reads as a sentence. |
| Needed for | a person's Documents card | **KEEP** | Reads "needed for Head coach, House league coach". Opposite direction to "Needed by" on purpose (the person's roles, not the group). |
| Lasts | Document types, window | **KEEP** ("36 months" / "Never expires") | Plain; no clash. |
| On file | Document types count column, "22 on file" | **KEEP** | Same meaning the product already gives it: a held document (`lib/document-state.ts` chip "On file"; `lib/families-words.ts:293` `onFile`). Duplicates window's "None on file" matches `consentNone`. |
| Received | document record, cards | **KEEP** | Matches the legal posture (the club received a document). |
| Expires | cards, Documents tab | **KEEP**, and put it AFTER Received everywhere | The drawing orders it Received · Expires on a person's page but Expires · Received on the Documents tab and in the Export line. One order everywhere. |
| Recorded by | document cards and record | **KEEP** | Shipped word (`lib/club-ledger.ts:313`, `lib/club-photo-words.ts:357`). Roles keep "Added by" (a role is added, a document is recorded). |
| File, values Kept / Not kept | document cards | **CHANGE** "Kept" / "Not kept" → "Saved" / "No file" | "Not kept" reads as "was thrown away", but it means the club recorded the document and chose to keep no copy. "Kept" is also Photos' status word with another meaning (`lib/club-photo-words.ts:150`). "Saved" matches "Open saved files" and "Keep saved files". The account page's "Not kept" changes the same way. |
| Roles card column "From" (values Rep teams, Members, House league, Added by Aisha Noor) | a person's Roles card | **CHANGE** "From" → "Where" | "From" reads as a date next to "Season". "Where" is the field name the Add a role window already uses. |
| Ended | Not-helping person's Roles card | **KEEP** | |

## Statuses

| Word | Settled | Why / clash |
|---|---|---|
| Valid | **CHANGE** → "Up to date" | /legal's rule is that status comes from dates only and never judges a person (finding F6). "Valid" next to a vulnerable sector check reads as "the check passed". "Up to date" says only that the date is fine. "Up to date" already exists on coach dues with the same sense, nothing late (`lib/dues-status.ts:162`). If the owner prefers "Valid", it is acceptable but a /legal question. |
| Due soon | **KEEP** | Money chip already says "Due soon" for an approaching date (`components/admin/kit/club/money/MoneyKit.tsx:204`, 14-day window there, 60 days here). Same sense. The count band's "within 60 days" must print the club's own setting, not a fixed 60. |
| Expired | **KEEP** | |
| Missing | **KEEP** | Families already says "Missing" for a form not held (`lib/families-words.ts:291`, "Missing forms"). |
| None needed | **KEEP** | |
| Not helping now | **KEEP** | Plain, and matches "people who help run the club". |

## Buttons and doors

| Word | Where | Settled | Why / clash |
|---|---|---|---|
| ＋ Add a person | People tab | **KEEP** | "＋" is the house glyph (`lib/club-events-words.ts:127`, "＋ Add a venue"). |
| ＋ Add a role, End this role | person page, role window | **KEEP** | |
| ＋ Add a document | person page | **KEEP** | |
| Add a new one | a document's record, to renew | **CHANGE** → "Add a renewal" | "A new one" of what? Window title can stay "Marcus Feld's new First aid". |
| Open the file | record | **KEEP** | The error line "The file didn't open. Try again." is fine. |
| Email everyone who needs a new one | Documents tab and its window | **CHANGE** → "Email everyone who needs a document" | A Missing person holds none, so "a new one" is wrong for the biggest band. |
| Retire this type | type record | **KEEP** | Shipped verb for something kept but no longer used (`components/coaches/DrillSheet.tsx:130`, "Retire this drill"). |
| What the club holds about {name} | person page door | **KEEP** | Plain. |
| Delete {name} | person page door and its confirm | **KEEP** | |
| Keep Kelly (the cancel in the delete confirm) | confirm window | **CHANGE** → "Cancel" | "Keep Kelly" can be read as "keep her files". Every other confirm says Cancel (`lib/families-words.ts` `cancel:`). |
| Their own (caption under Recorded by) | Jordan Patel's Respect in Sport row | **CHANGE** → "Themselves" under the name | "Their own" has no noun. Low stakes: any wording that says the person recorded it themselves is fine. |
| Send {name} reminders | person-page switch | **KEEP** | |

## Manage member and Settings

| Word | Settled | Why |
|---|---|---|
| Manage member row "People", fold "Open saved files" | **KEEP** | Parallel to "Families" and "Communications" rows. |
| Settings card "People and documents" | **KEEP** | |
| Due soon starts | **KEEP** ("60 days before a document expires") | Reads as a sentence with its value. |
| Send reminders | **KEEP** | Same words the club already uses (`components/admin/kit/club/money/RemindersWindow.tsx`). |
| Keep saved files | **KEEP** | |
| Needed by group "Volunteers" (checkbox) and Ask 15's "Volunteers" | **CHANGE** → "Volunteer" (the member seat's own label, beside "Staff") | Corrected by the main session 2026-12-09: the tick means members holding the Volunteer seat (ruling 15: "Needed by also offers each other seat by name"), so it takes the role's shipped label (`lib/member-access.ts:296`), singular like "Staff". The club's own roles (Bench helper, Equipment manager) are already listed one tick each, so no "Roles the club added" group is needed. The bar on "Volunteers" is on naming the PLACE, not on the seat's own label. |

## Hints, warnings, empty states

| Word | Settled | Why |
|---|---|---|
| Add-a-person email hint | **CHANGE** "Reminders go here. For a helper under 18, enter a parent's email." → "Reminders go to this address. For anyone under 18, use a parent's email." | Plain; "helper" is kept only where it is /legal's own word (reminder email). |
| Warning, house-league window | **CHANGE** "Priya Raman has no Vulnerable sector check on file. Priya will still be added; record it in People." → "Priya Raman has no Vulnerable sector check on file. Priya is still added. You can record one in People." | One shape for all three warnings; two short sentences, no semicolon. |
| Warning, rep invitation | **CHANGE** "…has no First aid on file, which a head coach needs. You can still send the invitation." → "Chris Doyle has no First aid on file, and a head coach needs one. You can still send the invitation." | Same shape. |
| Warning, a document that has expired | **ADD** "Marcus Feld's First aid expired on Mar 3, 2027. Marcus is still added." | The drawing only words "has no … on file"; an expired one is not "no". Due soon gets no warning. |
| Empty state, Document types | **KEEP** "No document types yet" / "Add each document your club keeps for the people who help, such as a screening check or a first-aid certificate, with how long it lasts and who needs it." | Plain, sport-neutral, specific. |
| Not-helping line | **KEEP** "Not helping now since Oct 15, 2026. Kelly's files will be deleted on Oct 15, 2027." | |
| Settings, no contact address | **KEEP** | |
| Hints, windows | **KEEP** the rest ("Applies to documents added from now on. The 22 on file keep their dates.", "31 people will need it.", file-size lines) | |
| Dates | **KEEP** "Mar 3, 2027" everywhere. | `invited Apr 2` has no year; fine inside the current year only if the screen uses `formatStoredDate`. |

## Left exactly as /legal wrote them, with notes for /legal

Not changed. Notes for /legal to answer, not to apply:

1. **Add-file notice:** "Only people you give document access to can open it." The switch the club actually flips is named "Open saved files". Suggest "Only people you let open saved files can open it", so the notice names the switch.
2. **Status word:** "Valid" (see Statuses). If it stays, say so in the F6 finding.
3. **Delete-person confirm:** "Files are in no backup, so this can't be undone." Reads oddly. Suggest "The files can't be brought back, because there is no backup of them." Words only; the fact is /legal's.
4. **Reminder email:** the body reads "expires on {date}" for both sends. The expiry-day send needs "expires today" or "expired on", or it says a past date in the future tense. Subject line is fine. **Main session note 2026-12-09:** /legal's Wording already gives the expiry-day send its own line ("expired today, {date}."); the drawing shows only the first send. No change needed.
5. **Consent line "Marcus should know the club keeps this file":** addressed to the club admin and uses the person's first name as "Marcus". Fine as written; flagged only so /legal knows a parent's-email case (a child under 18) shows the child's name.
