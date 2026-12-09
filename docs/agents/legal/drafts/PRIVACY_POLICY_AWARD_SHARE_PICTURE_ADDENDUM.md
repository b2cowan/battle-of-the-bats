# DRAFT — Privacy Policy: the award share picture addendum

| | |
|---|---|
| **Version** | 0.1 (an addendum to the Privacy Policy version 2026-12-06, registered and not yet served; becomes part of the next dated Privacy text, never a version of its own) |
| **Status** | **owner-approved 2026-12-09** (calls 1–3 all as recommended; A1, A2 and A3 all in). Not reviewed by a lawyer. The live Privacy page, `lib/legal-documents.ts` and every version constant are untouched; nothing here is rendered by the product. |
| **Effective date** | none yet. It must be in force no later than the day Coach Awards and Goals Stage 4 reaches production (migration 620 goes first). |
| **Last reviewed** | 2026-12-09 (`/legal`: every sentence checked against the built code, see "What each sentence rests on") |
| **Seller** | the owner, trading as FieldLogicHQ, Ontario (`docs/agents/accounting/ACCOUNTING_FACTS.md`) |

**Change log**
- 0.2 (2026-12-09): owner ruled all three calls as recommended: (1) fold into the 2026-12-06 Privacy file if the Stage 1–5 release promotes it; (2) A3 is in; (3) the credit stays a plain line. Words unchanged.
- 0.1 (2026-12-09): first draft. A1 is the sentence `COACH_AWARD_SHARE_PICTURE_REVIEW.md` ("Policy text", with the build re-check's note clause)
  put on the owed list on 2026-12-08, with its two product facts the build added: a head coach can leave a player out, and the
  picture can carry the team's or club's logo. A2 is the one stored fact the build added (the "leave out" mark), in the list of
  what a club may keep. A3 is optional (owner call 2).

**How to read this.** Each block is text to put into the Privacy Policy 2026-12-06 file. "Adds" is new text; "Replaces" changes
the quoted part. Everything not listed stays word for word. The Data Terms and the Terms need **no** change (see "Before this can
be published", item 3).

---

## §5 "What we don't do" (A1, adds three sentences at the end of the paragraph, after "…after it comes off those pages.")

A coach can also make a picture of one award, showing the team, the season, the award, what it was for, the day, the team's or
the club's logo and the player's first name and number, never a surname, a date of birth or a photo, and, only if the coach
chooses, a note the coach writes. The coach makes it on their own device and sends it themselves: we keep no copy, make no web
address for it, and send nothing. What a coach sends, and where it is posted, is the club's choice, not ours.

## §5 "What a club may keep", the first bullet, "About players" (A2, adds one clause)

**Replaces** "…photos of a team that its coaches send to the club, and a parent's or guardian's yes or no to photos (see Photos
below)." **with** "…photos of a team that its coaches send to the club, a parent's or guardian's yes or no to photos (see Photos
below), and whether a head coach has left the player out of share pictures."

## §5 "What we don't do" (A3, OPTIONAL, owner call 2: adds two sentences after A1)

The same rule holds for the picture of a team's season that a coach can make (Season Wrapped) and for the keepsake card a family
can make of its own child: each shows a first name and number, never a surname or a photo, is made on the device of the person
who sends it, and is not stored or sent by us. A player a head coach has left out of share pictures is left off the Season
Wrapped picture and off award pictures; the family's own keepsake card is the family's choice.

---

## Before this can be published

**1. What each sentence rests on (checked in the code, 2026-12-09):**
- *First name and number, never a surname, date of birth or photo; no web address; no stored copy; nothing sent by us.* The
  picture's data is an allow-list of a first name, a number and the award facts (`lib/award-share-picture.ts:19-33`, `:56-58`,
  `:111-125`); the file name is first name and day (`:133-139`); a guard test (`tests/unit/award-share-picture.test.ts:41-60`)
  fails if a surname, photo, birth, venue, time or address field appears, and (`:107-124`) if a server route draws or stores a
  picture or the window uploads one. The picture is drawn in the browser; "Made with FieldLogicHQ" is a plain credit with no link
  (`lib/share-picture-look.ts:98-106`).
- *Only if the coach chooses, a note.* The note is off when the window opens and is drawn only when ticked
  (`components/coaches/AwardShareWindow.tsx:38`, `:95-98`); the ticked note is the coach's own free text (200 characters,
  shortened to three lines on the picture).
- *The team's or club's logo.* The team's document crest, else the club's logo, else none (plan, Stage 4, L-calls); both are
  already public or on team paper (`/legal` build re-check, "Logo and place").
- *A head coach can leave a player out.* The mark is set by a head coach only (`app/api/coaches/.../roster/[playerId]/route.ts:132,207`;
  migration 620); it hides the share door for that player and drops them from Season Wrapped's Most awarded tile
  (`lib/rep-season-wrapped.ts:160-165`); "Their name stays off award pictures and the Season Wrapped picture. The family's own
  keepsake card is the family's choice." is the shipped help line (`lib/award-share-picture.ts:84`).
- *The mark is a new stored fact about a child.* It is a yes/no on the player's roster entry, set by a coach, and nothing else
  (no reason, no who-set-it). That is why A2 names it: the §5 list says what a club may keep.

**2. Why no new version of its own and no notice email:** nothing here is a new use of information we hold, a new kind of
company, or a new thing we collect from account holders (Privacy §13 reserves the email for those). A1 describes what the
product does for a coach on the club's instruction; A2 lists a yes/no a club enters. Terms §18: minor, `oldestAccepted` stays
2026-11-22. Production has no families or paying customers (owner 2026-12-02). It rides the next dated Privacy version, and
that version also owes the sealed-record and trophy-case sentences (`LEGAL_INDEX.md`, "Next Privacy + Data Terms version" rows).

**3. Data Terms and Terms:** no change. The picture is processing on the customer's instruction (Data Terms §2 "We act for
you"; Terms §4's licence "to carry out your instructions"); the family's consent for what a coach sends is the organization's
(Terms §4). "We never use it to advertise" (Data Terms) stays true while the credit is a plain line: **never a link, address,
QR code or offer.**

**4. How it reaches the product (when the owner says go, not before):** (a) fold A1 and A2 (and A3 if chosen) into the
2026-12-06 Privacy file while production has not served it, then recompute its sha256 in `lib/legal-documents.ts` (the 2026-12-03
precedent: one release, one version), or put them in whatever dated file the release promotes; (b) the Privacy page's tests
(`tests/unit/legal-*`) and `npm run check:spelling`; (c) delete this draft and point the index at the product's text. The
words then become the product's single copy.

**5. Owner calls (RULED 2026-12-09, all as recommended):**
- **Call 1, fold into 2026-12-06 or ride the next file?** Recommended: fold in, if the Stage 1–5 release is the one that promotes
  2026-12-06. A sentence about a feature that is on production should not trail it by a version.
- **Call 2, A3 (Season Wrapped and the keepsake in the same sentence)?** Recommended: yes. Both pictures already exist, name a
  child the same way, and the policy is silent on them today; one honest sentence covers all three, as the review's five-part
  rule does inside the product. The cost is a promise about two more surfaces: both are covered by the guard rule and tests.
- **Call 3, the credit.** Keep "Made with FieldLogicHQ" a plain line (recommended). If it ever gains a link, address or offer,
  A1 and the Data Terms "never advertise" line need a second look first.

**6. For a lawyer's eye (none is a gate; the owner decides when):**
- *A1's "never a surname" on a picture that names a child by first name and number:* the content is the least identifying form
  that still names someone, but a first name, a number, a team and a season identify one child to anyone who knows the team.
  The exposure is families' trust more than a statute; the consent a coach's post may need is the organization's.
- *A Québec club:* communicating a minor under 14's information needs a parent's consent and the club carries it. Re-verify at the
  first Québec club (`COACH_AWARD_SHARE_PICTURE_REVIEW.md`).
- *The credit against "never advertise" (Data Terms),* if it ever grows beyond a plain line.
- *Free text on a picture:* a ticked note can name another child or a health fact; the product warns on a rostered first name and
  never refuses, and says so in the window. The policy says "a note the coach writes" and does not promise the check.
