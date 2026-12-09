# A coach's share picture of one award (Coach Awards and Goals Stage 4)
**Last verified:** 2026-12-08 (read against the drawings, not a description)
**Re-verify by:** the Stage 4 build's words recheck; or a trigger: the first Québec club; Bill C-36 passes second reading;
a per-family "don't name my child" answer ships; the picture gains a photo, a link, a QR code or a stored copy.
**Depends on facts:** `LEGAL_FACTS.md` "FieldLogicHQ's two privacy roles" (service provider for Customer Data); Privacy
Policy, Data Terms and Terms version 2026-12-06 as published in `lib/legal-documents/`.

Drawings read: `docs/projects/archive/COACH_AWARDS_GOALS_STAGE4_SHARE_PICTURE.html` (tabs 1–4), rendered at a computer and
a phone width.

## Question(s) this answers
May a coach make a 1080×1080 picture of one award (team, season, award, the child's first name and jersey number, the
occasion and date, the team colour, the team crest or else the club logo, the coach's note only if ticked, "Made with
FieldLogicHQ") on their own device and send it themselves? What has to change in the drawing, the product words, help and
the policies? Does it replace the 2026-08-01 "family-initiated share card" boundary (Chunk D §8.2) that
`lib/keepsake-card.ts` cites?

## Finding
**Buildable as drawn, with four musts.** Nothing in it is FieldLogicHQ disclosing a child's information: the picture is
made in the coach's browser from what the coach can already open, nothing is stored or sent by us, and there is no public
address. That is processing on the customer's instruction (Data Terms §2, "We act for you"; Terms §4 licence "to carry out
your instructions"). Sending it is the coach's act for the club (or for their own team, on a standalone plan), and the
consent that act may need is the organization's responsibility (Terms §4 "consent from a parent or guardian for
information about children" and "what you publish"; Data Terms §2). A non-profit club's non-commercial activity is mostly
outside PIPEDA and Ontario has no general private-sector privacy law; a Québec club is not (its private-sector Act reaches
enterprises including many non-profits, and communicating a minor under 14's information needs a parent's consent):
lawyer's eye when the first Québec club signs. (Statutory points carried from `CLUB_WEBSITE_STAGE0_RULINGS_REVIEW.md` and
`MINORS_IMAGES_AND_CLUB_FEED.md`; not re-opened this session.)

**It is still personal information about a child, and identifying.** First name + number + team + season names one child to
anyone who knows the team, and a club's public schedule adds where the team plays. The drawn content is the least
identifying form that still names someone. The real exposure is the family's reasonable expectations and trust, not a
statute against us: the 2026-07-09 call's reason ("a child's name in front of an audience needs its own consent
conversation") is answered by keeping the content minimal and making the coach the visible sender, not by a consent record,
which the product has nowhere (no publicity or name-sharing answer exists).

**Item by item:**
- **(a) First name, number, team, season, logo.** Acceptable. The boundary that must hold: never a surname, photo, date of
  birth, health fact, venue, field, address or time of day; no link, QR code or web address of any kind. The file name of
  the saved picture carries no surname either.
- **(b) Occasion and date.** Acceptable because an award is for a past or the same day's occasion: "vs Kelso Ridge Raptors,
  Sat, Sep 12" says where a team was, not where a child will be. A tournament name ("Milton Slo-Pitch Classic") often names
  a town; same reasoning. The venue never goes on it.
- **(c) The coach's note.** The real risk. Free text (200 characters) written for the coach's record can name another child
  or describe an injury, which is **health information about a different child** going out on a picture
  (drawing tab 4, "Stayed with Liam after his fall"). Off unless ticked (R2) is right but not enough on its own: the coach
  must see the exact words in the preview before sending (drawn), and must be told plainly what ticking does. The product
  already has the mechanism for a club's own words that name a rostered player (2026-12-02 ruling: warn and confirm, never
  refuse); the same warning fits here.
- **(d) The club's logo on a coach's say-so.** Low. A club's own coach putting the club's own mark on a picture celebrating
  the club's own player is ordinary use of the mark by its owner's volunteer; FieldLogicHQ is not the user of the mark and
  draws it only on the customer's instruction (Terms §4 licence). The club logo is already public on the club's site. No
  club setting is needed now; if a club asks to keep its logo off, that is a club setting with logo-on as the default.
- **(e) What the product says today.** Nothing published becomes untrue:
  - Privacy 2026-12-06 `:265` "FieldLogicHQ does not itself put a player's name… on any public page" and `:331` "never
    shown on public pages by FieldLogicHQ" stay true: we host nothing; the coach sends it.
  - Privacy `:244` and Data Terms `:53` "A photo is never used in a share image" stay true: no photo is on it.
  - The family's photo question ("photos are never used on… share images or downloads") stays true.
  - Data Terms `:34` "We never use it to advertise": the "Made with FieldLogicHQ" credit is a maker's mark on a picture the
    customer chose to make, the same line Season Wrapped and the keepsake already carry; it is not us using Customer Data to
    advertise. It stays defensible only while it is a credit: **no link, web address, QR code or offer, ever.**
  - Internal words that do become untrue: the `lib/keepsake-card.ts` header ("the one artifact… designed to leave the app…
    do not add a second surface that names a child", already untrue since Season Wrapped's Most awarded tile) and the plan's
    "An award never leaves the portal". Help's Season Wrapped line ("leaves your bench notes out") stays true for Wrapped;
    the award picture needs its own sentence because it CAN carry a note.
- **(f) The 2026-07-09 call.** R1 reopened it for this one picture. Legally it can be reopened on these terms; the consent
  conversation it deferred is put where it belongs (the organization, Terms §4), with help telling the coach to check with
  the family before anything public.

**The precedents tested, not passed.** Neither Season Wrapped nor the keepsake card ever had a legal review. The keepsake
is the family's own choice about their own child; Season Wrapped is a coach's choice naming a child (the Most awarded tile),
the same class as this picture at lower frequency. **The §8.2 "family-initiated" condition is already gone in practice.**
The honest boundary that covers all three pictures is below (Recommendation 3).

## What the product does today
- Picture rail: `lib/share-card.ts:293-313` (share sheet, else a download), `lib/wrapped-share-card.ts:119-126` (Most
  awarded: `First #N`), `lib/keepsake-card.ts:10-15` (the header rule), `lib/family-recap.ts:60-110` (keepsake reachable for a
  verified guardian after a closed season). No `drawImage` anywhere: no logo has ever gone on one.
- Award note: 200 characters, `components/coaches/AwardSheet.tsx:301`; "For" free text 80 characters `:287`.
- No publicity, name-sharing or award-sharing answer exists for any family (helper census 2026-12-08: `photo_answers`
  covers club website and social photos only).
- Not checked: production counts (none needed; nothing stored).

## Recommendation
**Musts before the build is called done:**
1. **The boundary in the data shape** (a guard test): the picture's data has a first name and a number and no surname,
   photo, date of birth, venue, time or URL field; no server route, no stored image; the saved file name is
   `award-<first name>-<date>.png` or similar, never a surname.
2. **The note:** off when the window opens; when ticked the preview shows it exactly as it goes; the line under the tick
   reads **"Your note goes on the picture word for word. Leave it off if it names another player or says anything
   private."**
3. **The internal rule rewritten** (the `lib/keepsake-card.ts` header, and the plan line): *a picture that names a child
   leaves the app only when (1) it is made by someone who may already open that child's record, (2) on their own device and
   sent by them, (3) with a first name and number only — never a surname, photo, date of birth, health fact, place or
   link, (4) with no stored copy, no public address and nothing sent by FieldLogicHQ, and (5) with any free text off until
   the person ticks it and shown in full before it goes. The printed certificate stays the paper exception.* That covers
   Season Wrapped, the keepsake and this picture with one rule.
4. **Help (Awards):** what the picture carries and never carries; the note only goes when ticked; you send it yourself and
   FieldLogicHQ keeps no copy; **"Before you post it anywhere public, such as a club page or social media, check that the
   family is happy with it: it names their child."**

**Shoulds (owner calls):**
5. Warn, never refuse, when a ticked note contains the first name of another player on the roster ("Your note names Liam,
   another player."), reusing the News rule (2026-12-02).
6. No share door for a player who has left the roster. The coach's relationship with that family has ended; Print stays.
7. A per-player **"Leave out of share pictures"** mark a coach or the club sets on the player (default off). It hides this
   door for that child and drops the child from Season Wrapped's Most awarded tile. It is the cheap answer to the one case
   the content rule cannot cover: a child who must not be locatable (a custody or protection situation). Strictness that
   follows what the club enters (owner rule 2026-12-07).

**Policy text:** no new version is needed now; no published promise breaks and nothing new is collected or disclosed by
us. One sentence rides the next dated Privacy version (no version of its own), in §5 "What we don't do": *"A coach can make
a picture of one award, with the player's first name and number and never a surname or a photo, on their own device and
send it themselves; we keep no copy and send nothing."*

**In-window words** (drawing tab 3): helper line "You send this picture yourself. It shows a first name and number, never a
surname." (where the device can share) or "Saves the picture to this device. You send it yourself." (where it cannot).

## Sources
- Privacy Policy, Data Terms, Terms of Service, version 2026-12-06 (`lib/legal-documents/`), the lines cited above — read
  2026-12-08.
- Statutory and regulator points (PIPEDA s. 4(1)(a), s. 4(2)(b), s. 5(3); OPC position that children's information is
  sensitive; Québec private-sector Act s. 4.1) as researched and cited in `CLUB_WEBSITE_STAGE0_RULINGS_REVIEW.md` and
  `MINORS_IMAGES_AND_CLUB_FEED.md` (2026-11-24); not re-opened this session.
- `docs/projects/archive/COACH_PORTAL_CHUNK_D_FAMILY_EXPERIENCE_DISCOVERY.md:398-404, :434-435` (§8.2 and decisions #5, #6);
  `docs/projects/archive/COACH_TAGS_AWARDS_PLAN.md:32-35` and its PM brief `:11` (the 2026-07-09 call and its reason).

## Lawyer's eye needed?
Yes, two things, neither a gate: (1) a Québec club, where communicating a minor under 14's information needs a parent's
consent and the club, not the coach, carries it; (2) whether the "Made with FieldLogicHQ" credit on a picture naming a
child sits comfortably with Data Terms "never use it to advertise" if the credit ever grows beyond a plain line.

## Build re-check 2026-12-08
**Verdict: the four musts are met; no new must-fix. Three shoulds.** Read against the working tree (uncommitted), not a description. Last verified for the BUILD: 2026-12-08.

**Musts**
1. **Data shape: met.** `lib/award-share-picture.ts:19-33` (no surname, photo, DOB, venue, time or URL field), `:56-58` allow-list, `:111-125` copies only that list, `:133-139` file name is first name + day. Guard test `tests/unit/award-share-picture.test.ts:41-60` (a wider object cannot widen it; no field name matches last/photo/birth/venue/time/url), `:85-97` file name, `:107-124` no server route draws or stores a picture and the window has no `fetch`/upload.
2. **The note: met.** Off when the window opens (`AwardShareWindow.tsx:38`); the row is absent with no note (`:103`); the preview IS the picture that goes (`:95-98`, remade on tick `:47-65`); the line under the tick is the review's wording verbatim (`award-share-picture.ts:65`). L2 warning built (`award-note-names.ts`, `AwardShareWindow.tsx:67-70,112-117`), warn-never-block.
3. **The five-part rule written once: met.** `lib/share-picture-look.ts:6-17`; the keepsake header (`lib/keepsake-card.ts:10-19`), Wrapped header (`lib/wrapped-share-card.ts:9-14`) and award file point at it; the test (`:126-133`) pins that. The plan's own line was not checked.
4. **Help: met.** `lib/help-content/coaches.tsx:3608` carries "check that the family is happy with it: it names their child", plus what it carries, note only if ticked, you send it, FieldLogicHQ keeps no copy. Wrapped (`:1774`) and keepsake (`:6475`, `:6480`) help match the code.

**Owner calls as built:** L2 yes. L3 (no door off the roster): `GiveAwardModal.tsx:260,277` and `AwardSheet.tsx:228,244` read the active list only. L4: mig 620, PATCH head-coach-only (`roster/[playerId]/route.ts:132,207`), awards list returns the mark to every award-giver (`awards/route.ts:73-76`), Wrapped drops the whole tile when the top player or any tied player is marked (`rep-season-wrapped.ts:160-165`, `season-wrapped.ts:159`), carried by roll-forward (test `:195-198`).

**Five-part rule across the three pictures: held.** All three are made in the browser, sent by the person, first name and number only, nothing stored or sent. Free text exists only on the award picture and is off until ticked. Keepsake and Wrapped carry no coach free text.

**Logo and "place" (part 3): no concern.** The team name and season already sit on every picture, so a crest or club logo adds no location the picture did not already give; it is the club's own mark, already public (club logo) or printed on team paper (crest). Watch only for a crest whose artwork prints a street address; nothing in the code can tell.

**Crest data URL to families (`lib/family-recap.ts:121-125`): not a disclosure of personal information.** It is the team's own branding, sent only to a verified guardian after the recap is ready, to be drawn on their own device. It does not need a policy line. It is a first appearance of that image in a family response, so the recap's data census should mention it.

**L4 wording: honest.** "Their name stays off award pictures and the Season Wrapped picture. The family's own keepsake card is the family's choice." is exactly what the code does (the on-screen Wrapped card and the printed certificate still show the child, and the help says Print stays). Showing "Share pictures: Left out / Included" to every coach (`roster/[playerId]/page.tsx:1415-1418`) is fine: it says nothing about why, and the award window already shows the same line to any award-giver.

**Shoulds (none blocks)**
- **Privacy section 5 sentence needs one clause.** "never a surname or a photo" is true of the fields but not of a ticked note, which goes word for word. Suggested: "...and, only if the coach chooses, their own note..." Row in `LEGAL_INDEX.md` otherwise correct (rides the next Privacy version).
- **"Word for word" can overpromise for a long note.** The picture cuts a note at three lines with an ellipsis (`award-share-picture.ts:239`, `wrapLines` max 3). The preview shows exactly what goes, so no harm; the line under the tick could say a long note is shortened.
- **The note's name check reads the active roster only** (`AwardShareWindow` roster = active players), so a note naming a player who has left is not warned. Pass the former players too, or accept it (warn-only anyway).
- Edge: the L4 mark is per roster entry; a child marked on one team who joins another team is not marked there. Worth one line in help for a coach receiving a transfer.
