# Camps Session 5, the instructor and helpers: Privacy Policy and Data Terms sentences (draft)

| | |
|---|---|
| **Version** | draft 0.3 |
| **Status** | **draft for the owner, 2026-12-21. Not frozen, not registered, `draftPath` not set.** Written against the frozen `lib/legal-documents/privacy/2026-12-21.md` and `data-terms/2026-12-21.md`, which name no camp, no instructor and no person under 18. Checked against the Session 5 code the same day (`BOARD_READY_STAGE7_CAMPS_S5_REVIEW.md`). |
| **Effective date** | none yet. Goes out with the Session 6 version, dated the promote day (see "Where it goes" below). |
| **Last reviewed** | 2026-12-24 |
| **Starts from** | `privacy/2026-12-21.md`, `data-terms/2026-12-21.md` (frozen; never edit them) |
| **Change log** | 0.1 (2026-12-21): P-I1 to P-I5 and D-I1, D-I2 written from the built Session 5 code. 0.2 (2026-12-23, Session 5 second half, `BOARD_READY_STAGE7_CAMPS_S5B_REVIEW.md`): P-I4 reworded (the openings list and Here ticks now go on the usual day even when a sign-up owed money back is kept); P-I6 (a sign-up owed money back is kept until settled) and P-I7 (a new receipts link stops the one before it) added, both amending S4 review defect 1’s sentences; D-I1 names who may add an instructor (owner ruling 2026-12-23); publishing condition 3 updated now that S3 A5 is built. 0.3 (2026-12-24, Session 6 step 1, mig 677, `BOARD_READY_STAGE7_CAMPS_S6A_REVIEW.md`): P-I6 now says the guardian’s phone is not kept on a sign-up owed money back, and that a declined child’s name, year of birth and session stay until it is settled; condition 3 names migration 677. 0.4 (2026-12-24, mig 678, owner ruling the same day): P-I6 also names money the club still has to refund. |

> NOTE — **Merged 2026-12-31 into `CAMPS_RELEASE_POLICY_VERSION_WORDING.md`, which has the newer words. Rule and freeze from there; this file is the record of how they were reached.**

> NOTE — Do not publish, freeze or re-hash anything from this file. One dated Privacy Policy and Data Terms version carries
> the whole camps release (Sessions 2 to 5, plus the "Under 18" sentences in `PEOPLE_UNDER_18_REVIEW.md` §2, which no frozen
> file holds yet). The release session merges these sentences into it. Minor under Terms §18 and Privacy §13 on the camp-side
> reading (no new kind of use of an account holder's information, but a new group of readers of a child's information:
> the notice email is the owner's call, as for 2026-12-04 and 2026-12-21).

## Where it goes: one version, not two

The build prompt says Session 5 is "its own release" with "its own version, in force before the first instructor signs in".
**I recommend against a second dated version.** Every instructor door asks `campsOpen()` first (`lib/camps-open.ts`), and an
instructor has nothing to see until a family's sign-up has been accepted, so no instructor can sign in before the Session 6
promote lifts the hold. "In force before the first instructor signs in" is met by the one version that goes out with the flip.
A second version would cost a second notice-email decision and a second registry entry for no protection. If the owner ever
opens instructors on production while camps stay held for families (not possible today), this file becomes its own version.

## Privacy Policy

**P-I1 — §3, "Your use of the product", a new paragraph after "We keep records of changes made in an organization's space…":**

**If you are invited to instruct a camp.** A club can invite a person to be an instructor on its camp or clinic. We email the
address the club gives us, once; the link works for 7 days. To accept, you sign in with an account at that address and tick
that you are 18 or older. Accepting does not make you a member of the club. We keep that you accepted and when. While you are
an instructor, we record each time you tick a child as here, each time you open a child’s health answer (you, the time and
the session, and the club’s list of who opened that sign-up shows your name), and, as far as we can, each time you tap a
child’s name to show a guardian’s phone number. The club can see these records. If the club removes you from the camp, your
access to it ends at once; your own account, and any club of your own, are not touched.

**P-I2 — §5, "What a club may keep", after the camp bullet the Session 6 version writes (a new bullet):**

- **About a camp’s instructors and helpers:** a club can put two kinds of people on a camp’s sessions. An **instructor** is a
  person from the club’s People list who is 18 or older. On their phone they see, for the children accepted into their own
  sessions and only from the day before a session’s first day to the day after its last, each child’s full name, age this
  year, whether the child has a health answer other than "no", the guardian’s name and phone number, and any answer the club
  has marked "An instructor may see this answer". They tick each child as here each day. They never see a payment, an email
  address, a postal address, a file, a child who is waiting, declined or withdrawn, or another session. A **helper** is a name
  on a session, of any age, with no sign-in and no information about children; the club’s staff and that session’s
  instructors see the name, and nobody else does. A helper’s name is never on a public page.

**P-I3 — §5, in the paragraph on health answers (the one that says answers marked as health open only for someone who can also open the club’s registrations), add:**

For a camp, a club may also let a child’s instructor read an answer it has marked as health. The instructor’s list shows only
that the child has such an answer; the answer opens when the instructor taps it, only on the days described above, and **each
opening is recorded before the answer is shown. If it cannot be recorded, the answer does not open.** When club staff who may
read health answers open a camp sign-up that holds one, that is recorded the same way (once for each person in any half hour).
The sign-up form tells a family when an instructor may read an answer.

**P-I4 — §9, "How long we keep information", a new bullet after the camp bullet:**

- **A camp’s instructors and helpers** (§5). The list of who opened a sign-up’s health answers (their name as it was then,
  whether they opened as an instructor or as club staff, and when) and each tick that a child was here are deleted on the
  day the sign-up’s answers are (P-I6). The club’s audit log keeps one line for each opening for as long as the organization exists: who opened it, when,
  which session and the sign-up’s reference, never a child’s name or an answer. A person’s place on a camp (their name,
  their email address if they are an instructor, the sessions, and when an instructor accepted) stays until the club deletes
  the camp or the person; it is the club’s record. When an account is closed, a name in these records stays as it was typed
  (see "Where a club’s own record needs to show who did something", above).

**P-I6 — §9, the camp bullet the Session 6 version writes (S4 review defect 1): after "The rest of the sign-up is deleted 90 days after the camp’s last day." add:**

A sign-up still owed money back (a refund the club has to send, a refund on its way, money the club still has to refund, or a
request to withdraw the club hasn’t answered) is kept until it is settled, and then deleted. What is kept is the guardian’s name and email address, and each
child’s name, year of birth and sessions, including a child the club declined. The guardian’s phone number, the answers, files
and ticks are still deleted on the usual day (for a declined child, the answers, files and ticks 30 days after the decline, and the phone number too when every child on the sign-up was declined).

> NOTE — The release session also carries this exception into the camp bullet’s "a decline is deleted 30 days after" sentence
> (S1 review): "…unless the sign-up is still owed money back (below)."

> NOTE — S4’s sentence reads "90 days after the camp’s last day"; a cancelled camp’s sign-up goes 30 days after the cancel
> (the sweep, `671`). The release session writes both clocks: "…90 days after the camp’s last day, or 30 days after a
> cancelled camp was cancelled."

**P-I7 — §9, the receipts-link sentence the Session 6 version writes (S4 review defect 1): after "It works for 30 days." add:**

A new link stops the one before it.

**P-I5 — §8 "Children" (only if the owner wants it said once more; no change is needed to ship):** nothing. A helper under 18 has
no account (the "Under 18" sentences in `PEOPLE_UNDER_18_REVIEW.md` §2 say so in §5); §8 stays true.

## Data Terms

**D-I1 — §12 "Children's information", the sentence "inside your organization they are readable only by the people who can open its registrations, except an event's sign-ups (below)" becomes "…except an event's sign-ups and a camp's instructors (below)", and a new paragraph follows "An event's sign-ups…":**

**A camp’s instructors.** If you name someone an instructor on a camp, they can read, for the children accepted into their own
sessions and only from the day before a session’s first day to the day after its last, each child’s name and age, the
guardian’s name and phone number, and the answers you mark "An instructor may see this answer". A health answer you mark
that way is shown to the instructor only when they tap it. We record each opening, who and when, in
your audit log before the answer is shown, and it does not open if the record cannot be written. We record the same way each
time your staff open a camp sign-up’s health answers. An instructor never sees a payment, an email address, a postal address
or a file. Only your people who can also open your registrations can name an instructor or give one more sessions. A helper you add to
a session is a name only, of any age. Which people to name, whether to let an instructor read a
health answer, and getting the consent the law requires from a family (and for a helper under 18, from their parent or
guardian) are your organization’s decisions and responsibility (§2). The sign-up form tells a family when an instructor may
read an answer.

**D-I2 — §11, the sign-up files and health answers bullet:** no change to the clock. Add "and the list of who opened them" after "health answers" so the bullet names what goes with the sign-up.

## Does a live policy already cover any of it?

**Partly, and nothing about a camp.** The served 2026-12-21 Privacy §3 ("people a club invites … volunteers") covers an
instructor holding an account, and §5 "About the people who help run a club" covers a People row (name, email, roles). Nothing
served mentions a camp, an instructor, a helper’s name on a session, what an instructor sees about a child, the recording of a
health opening, a Here tick, or the "Under 18" change. Data Terms §12 limits readers of a family’s answers to people who open
registrations or Events, so an instructor reading one is outside what it says. **Every sentence above is therefore a condition
of the flip, not a cleanup.** While `CAMPS_OPEN = false` nothing here contradicts a served promise.

## Before this can be published
1. The camp sentences of Sessions 2 to 4 (S3 review list B, S4 review defects 1 and 2) and the "Under 18" sentences are in the same version.
2. The two code MUSTs in `BOARD_READY_STAGE7_CAMPS_S5_REVIEW.md` (the family is told about a non-health question an instructor may read; "An instructor may see this answer" cannot be turned on once families have answered) are built. Without them D-I1's last sentence ("The sign-up form tells a family…") is untrue.
3. One clean production run of the camp clean-up before P-I4 and P-I6 are stated as fact. S3 A5 is built (Session 5 second half): the clean-up runs while camps are held, so the run can come before the flip; check the nightly job’s result on production first. P-I6 as worded is true only with migrations 677 and 678 on production.
4. Words through `/marketing`.

## For a lawyer's eye
- A volunteer or part-time instructor reading a child’s health answer: whether the family’s notice on the form (the club’s "A health answer. … your child’s instructor … can read it") is enough consent for the club, and whether a club needs its own written rule for instructors (a club matter; our exposure is that we built the door).
- The 30-minute rule for club staff’s openings (one record per person per sign-up per half hour) as evidence if a family later asks who read a child’s answer.
- A helper under 18: a child’s name shown to instructors, and the parent’s consent the club must get (Data Terms §12).
- Québec Law 25, a child’s information and the French-language rules, once a Québec club is real (the policy says the product is not offered there today, §14).
