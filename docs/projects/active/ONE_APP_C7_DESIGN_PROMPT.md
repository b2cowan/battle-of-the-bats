# One app — Track C, stage C7 "Scoring and the gate with no signal": the design session

**Paste into a fresh chat:** "Execute docs/projects/active/ONE_APP_C7_DESIGN_PROMPT.md"

**The go, and what it covers.** The owner asked for this prompt on 2026-12-30. Pasting it is his go for **the design session
only**: settle what happens, draw it, publish it for him to rule. **No code is built.** The build (row 6 of the order) gets
its own brief after he rules. No commit, push or release without his yes.

**Where it sits.** Row 3 of "The order of what is left" (`ONE_APP_PLAN.md` §9). Rows 6 (the build) and 7 (Staff on a phone's
S8, the volunteers' own screens) wait on it. It may run beside C4's build and the floor: it changes no code.

**Who it is for.** A volunteer at a diamond with one bar or none: one enters final scores, one checks teams in at the gate.
They must know, without thinking, whether what they tapped has reached the club.

## Ruled already

| | Ruled |
|---|---|
| G2, 2026-12-19 | "Taps are kept on the phone and sent when the signal returns, with a visible 'waiting to send'." He ruled it **against** the recommendation ("not yet"). Do not re-argue it; say what it costs |
| Same day | Two volunteers can score one game with no signal, and a held tap can arrive after someone corrected the score. **What happens then is his to rule here; nothing is built before it** |
| P1 to P3, 2026-12-24 | The arrow back to Today, a Today row in the Account sheet, and the phone's frame up to 900px, on the staff tools. Each leaves a screen that works with no signal for one that does not: **say what a held score does then** (`STAFF_ON_A_PHONE_PLAN.md` §2.5 note 3) |
| Standing | One top bar, 44px targets, 16px fields, main button lime (`PHONE_STANDARD.md`, `BUTTON_AND_COLOUR_STANDARD.md`). No signed-in page is kept on the phone (`INSTALLED_APP_PRIVATE_COPIES_PLAN.md`) |

## What the code does today (read 2026-12-30, from source, not in a browser)

Leads: open the line before you state one to him. The lines marked ✔ were opened twice.

**The scorekeeper** (`app/[orgSlug]/scorekeeper/page.tsx`; tournaments only)
- One save per game: the two final numbers, not a tally (600-607 ✔). There is no running score to hold.
- With no signal: the sheet stays open and says "Score not saved" (666-672 ✔). No retry; a reload loses the numbers.
- Only an ended sign-in keeps a score, one per tab, and brings it back after sign-in (613-624 ✔).
- A failed load, such as changing the day, empties the list (342-356 ✔).

**The score on the server** (`lib/tournament-scoring-service.ts`)
- A score waiting for review can be overwritten by the next save: last one wins, and nobody is told.
- A final score, a cancelled game and a forfeit refuse with a 409 (210-219 ✔). **So a volunteer whose save landed but whose
  reply was lost is told "already been finalized" about their own score.** A resend must recognise itself.
- Nothing marks two sends as the same one. A resent score that is waiting for review alerts staff and followers again.
- A final score moves the bracket and can announce champions. Held scores can therefore land out of order and late.

**The gate** (`components/admin/CheckInBoard.tsx`, on the volunteer's page and the admin's; `app/api/admin/check-in/route.ts`)
- Checked in, No-show and Undo set a state; the last one wins, stamped with the **server's** time (193-238 ✔): a team held for
  40 minutes would read as arriving 40 minutes late.
- Those writes ignore a database error and still answer "ok" (193-238 ✔). **"Sent" cannot be trusted until that is fixed.**
- The tap shows at once. If the send and the reload both fail, it stays on screen as if it were saved.
- Mark paid records money. Undo paid is limited to the person's own last 12 hours, and with no payment named removes all of those.
- Saving a roster **deletes the players missing from the list it sends** (312-323 ✔): an old held list could remove players
  added since. Rosters carry birth dates.
- No-show alerts the people running check-in.

**Around both**
- With no signal a reload shows "You're offline": the service worker never keeps these pages (`public/sw.js` 94, 234-241 ✔).
  **Keeping the taps is not enough: if the phone drops the page, the volunteer cannot get back in to score the next game.**
- Nothing in the product stores a queue on the phone. The nearest pattern is the camp instructor's "Not sent yet"
  (`components/camp-instructor/InstructorPhone.tsx`): kept in memory only, retried when the signal returns and every 20
  seconds, with a warning on leaving. "Nothing is kept on the phone" was a deliberate choice there.
- House league coach scores already refuse a save made on an old copy (`supabase/migrations/428_…`): a pattern to reuse.
- A held tap can be refused later: the sign-in ended, the person was taken off the event, the job was removed, the event was
  completed.

## What to do

1. **Open with the plain-language summary**: what each volunteer sees with a signal, without one, and when it returns. Say
   out loud anything you disagree with, before drawing.
2. **Settle the size first, as ask 1.** Offer both honestly, with what each costs:
   - **A · The open page survives.** Scores and check-ins are kept while the screen stays open or comes back with a signal.
   - **B · The screen also opens with no signal.** Today's games or teams are kept on the phone too, so a dropped page or a
     restarted phone can carry on. This keeps a signed-in list on a phone and needs a stated exception to the standing rule.
   Recommend one from the evidence. If phones drop the page while a volunteer waits between games, A fails in the case it
   was ruled for. Check that on the Pixel if you can; if not, say it is not proven.
3. **Recapture** both screens with the existing instrument (`.probe/one-app-eval/capture.mjs`, `--only=`, a new `--out=`) and
   the sweep's own states (the score sheet, the gate's team sheet and the Account sheet in `scripts/layout-screens.mjs`),
   plus what each shows today with the network off.
4. **Draw the END STATE**, true size, from the shipped parts, Warm and Dark, on a phone: before, after, and each part tagged
   NEW, RESTYLED or UNCHANGED. For both screens: signal lost; one waiting; several waiting; sending; all sent; one refused,
   with what to do; a conflict; leaving with something waiting (Back, the arrow, Today, Sign out, closing the app); the
   sign-in ended. Then the club's side: does the organizer see that a score or check-in arrived late?
5. **Asks**, each with a recommendation, flexible by default:
   - **Two scores for one game.** Same numbers: accept quietly. Different: which stands, and who is told. Suggested: a held
     score never silently replaces a newer one; it goes to the organizer with both shown.
   - **A held score for a game that is now final, cancelled or a forfeit.** Suggested: your own score reads as sent; anything
     else says so plainly, keeps your numbers in view, and is cleared by you.
   - **Which gate actions may wait.** Suggested: Checked in, No-show and Undo wait. **Money and roster edits do not**: they
     say they need a signal, because one records a payment and the other can delete players.
   - **What time a held check-in shows:** when it was tapped, or when it arrived. Suggested: tapped, with a mark.
   - **Alerts from held taps.** Suggested: a late score still alerts followers once; a no-show that was undone while waiting
     alerts nobody.
   - **How long a tap may wait,** and what Sign out does with it. A shared phone matters here.
   - **Whose tap it is** when a second volunteer signs in on the same phone. Suggested: sent only as the person who made it.
   - **A phone browser as well, or only the app?** Suggested: both. Many volunteers arrive by a link.
   - **The same treatment elsewhere** (house league coach scores, tryout check-in, the camp instructor). Suggested: not now;
     build it once so they can join. Name them; do not absorb them.
6. **Reviews inside the session.** `/legal` on anything kept on the phone (team names, contacts, a roster with birth dates,
   how it is wiped) and on what the privacy policy says about it; `/db` on recognising a repeated send and an old copy.
   Neither builds anything. Suggested floor: no roster and no contact details are ever kept.
7. **Build order, stated and not built:** a short ladder, one session each, with the tests each moves. Put the server first
   (a save that recognises itself, a stale one refused, the gate reporting a failed write): it is useful with a signal too.
   Say what S8 should draw together with it.
8. **Publish as a Claude Artifact** (an HTML page, never the canvas). Read the artifacts `guide` first; search
   `list_artifacts` by title and update rather than twin. **Run `/design` on it before handing over.** Check that the tabs hide
   and the script runs. Every ask has a choice, a notes box and a place in the **Copy summary** button; highlights are
   clickable. Open the link for him. Save a copy under `docs/projects/active/one-app-c7-drawing/`, link it and this file from
   the plan's C7 row, and set the board's `mobile` state for row 3. The same reply offers **one** cleanup candidate from
   `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` for each new artifact.
9. **Stop there.** When he pastes his rulings back, record them in `ONE_APP_PLAN.md` §9 as ruled, then ask: build now, or in
   the project? Agreement is not a go to build.

## What the session keeps to

- Disagree out loud, before the work. Do not manufacture disagreement.
- Never show "saved" for something that is only kept. That one word is the whole feature.
- Two defects are true today, with a signal: the gate says "ok" when its write failed, and a lost reply turns your own score
  into an error. If he wants them sooner, they are a small fix of their own; do not fold them in silently.
- Other sessions share this working copy: check you are on `dev`, stage explicit paths only, **ask before any commit or
  push**, no commit footer naming an assistant.
- No production rows holding a person's information (owner 2026-11-18). Product-owner voice in every message to him.
