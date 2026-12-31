# One app — Track C, stage C7 "Scoring and the gate with no signal": the build

Four pieces, in this order. Each is its own go and its own fresh chat. **Only the first has its brief here;** the others are
written when he asks, after the one before has been walked.

1. "Execute Session C7-A of docs/projects/active/ONE_APP_C7_BUILD_PROMPT.md" (the save tells the truth) — **built 2026-12-30, walk §746**
2. C7-B, the organizer's side
3. C7-C, waiting to send
4. C7-D, the screen opens with no signal

**The go:** the owner ruled the drawing on 2026-12-30 (all sixteen as recommended) and asked for this brief the same day.
Question 16 puts C7-A first, on its own. Pasting the line is the go for C7-A only. No commit, push or release without his yes.

**Ruled words:** [ONE_APP_PLAN.md](ONE_APP_PLAN.md) §9, "C7's asks, ruled 2026-12-30". Drawing: saved copy
[one-app-c7-drawing/index.html](one-app-c7-drawing/index.html), live at <https://claude.ai/artifact/AotXfD4Pn3jaxfJLMFtaWA>. It
draws C7-B to C7-D; **C7-A was not drawn**, because it adds no screen: it changes what today's screens say.

---

## Session C7-A — the save tells the truth

**What a volunteer gets:** the screen never says a thing happened unless the club has it, and pressing the button again is
always safe. Nothing waits on the phone yet: with no signal the answer is "not saved, try again", said plainly.

### Say these first, with the plain-language summary

- **No database step.** The drawing and the plan said C7-A has one (a receipts table and a database function). Mapping the code
  for this brief found it can wait for C7-B, the first session with a second score to keep. One conditional update
  is enough here, so this session can go live without a step before it. If the build finds otherwise, stop and say so.
- **Ten seconds with no answer is not a failed save.** The save's reply waits for every alert to go out (below), so a slow reply often means
  the score *did* land. The words must say "no answer yet", never "not saved".
- **More was untrue than the five faults.** The list is under "What is wrong today".

### Ask before building

1. **Someone else scores the same game while your sheet is open.** Today the last one saved wins and nobody is told. Recommended:
   say so in the sheet with both scores, and let the volunteer keep the one that is there or use theirs, while the game still
   waits for a score or for review. That is today's "Correct the score", made knowingly. Once the game is final only the
   organizer changes it. (Question 3 rules a score that arrives *late*, with nobody looking; this is a person looking at both.)
   The other choice: refuse, and send them to the organizer every time.
2. **A finished tournament's games on Field scores.** A volunteer assigned to that event still sees them. Recommended: keep them
   listed, closed, with the reason. The other choice: take them off the list.
3. **Refresh with no signal empties the list and says "No games for this date".** Not one of the five; ruled for C7-C as part of
   question 2. Recommended: fix it here, since it is the same untruth in the same file. The list stays, with a line above it.

### What is wrong today

Read 2026-12-30 by the session that wrote this, at the lines given; re-open each before changing it (other sessions are
working in this copy).

**The five faults**

| | Fault | Where |
|---|---|---|
| 1 | Mark paid with no signal shows "Paid at the gate" | `components/admin/CheckInBoard.tsx:353-387`: `action()` paints the change first (`optimisticPatch`, :104) and undoes it only by re-reading the board (`loadBoard(true)`, :382), which also fails with no signal and stays silent |
| 2 | Save roster with no signal shows "Confirmed" | The same, and `saveRoster` (:608) closes the editor whatever came back, so **the typed names are gone** |
| 3 | The gate can say it worked when it didn't | `app/api/admin/check-in/route.ts`: the database error is ignored on check in (:199), no-show (:208), undo (:232), confirm roster (:292), every roster write (:312, :323, :329, :339, :352) and notes (:358); :365 answers OK |
| 4 | A lost reply turns your own final score into an error | `lib/tournament-scoring-service.ts:213`: pressed again, the finished game answers "This score has already been finalized." |
| 5 | A score is accepted into a finished tournament | `app/api/scorekeeper/[orgSlug]/score/route.ts` never reads the tournament's status; Results does (`app/api/admin/games/route.ts:1354`) |

**Found with them, same cause, in scope**

- A check-in or no-show with no signal shows as done too, under a red "Failed to fetch". The one undo below fixes all of them.
- "Saving…" never gives up, and Cancel is off while it lasts (`app/[orgSlug]/scorekeeper/page.tsx:586, :600`). Watched for 45
  seconds on a held connection.
- The last score saved wins silently: the update names the game and nothing else (`lib/db.ts:1040`).
- Pressing No-show twice alerts the gate's people twice; checking in a team already in overwrites its time and the name of who
  did it (route :199). Question 6: two check-ins keep the earlier time.
- A roster save whose first read fails treats every player as new, so it would add them all a second time (:312-316).

### What to build

**1. The score route and service: one conditional write.**

- The page sends what its sheet opened on, `seen: { status, homeScore, awayScore, homeTeamId, awayTeamId }`. The update carries
  those as conditions, in the *same* statement, and counts the rows it changed. No row changed means the game moved: re-read
  it and answer with what it is now. Never read, compare, then write.
- `updateGame` (`lib/db.ts:1008`) is shared by the whole product, and other sessions have edits in that file. Add one optional
  condition; with none given it behaves as today. An empty score needs an "is null" test, not an equals.
- **Leave `score_submitted_at` out of `seen`,** though the plan's note lists it. The page does not learn the new time after its
  own save, so a volunteer correcting their own score would be refused.
- **Order on the server:** access → the tournament is not finished (`requireWritableTournament`, `lib/api-auth.ts:583`, which already
  covers scope, club and status; reword its sentence for a volunteer) → is it already so → the conditional write → alerts.
- **"Already so" answers OK and sends no alert** (fans, staff notice, "Champions crowned"). It means: the same two numbers, *and*
  the game is final, or is waiting for review and this person's score would wait too. Two traps:
  - **The host saving the same numbers on a score waiting for review must still finalize it.** Same numbers, new status.
  - **A forfeit waiting for approval holds 1–0.** It is never "already so" (`scoreSubmissionSource === 'forfeit'`).
- **"Already so" on a final playoff game still runs the bracket step.** The score is written first and the winner moved after
  (`lib/db.ts:1040-1056`), so a failure in between is a saved score, an error on the phone, and a stuck bracket. Pressing again
  must finish it. Running it twice is safe: `feedWrites` writes only a side that is wrong. Prove that with a test.
- **Only the scorekeeper's save changes.** Results shares this service, and re-saving there is how an organizer re-asks about a
  played game (A1). Results' own two-people case is C7-B's.
- **An old page left open over the release sends no `seen`:** accept it as today. Remove that allowance in C7-C.
- "Use mine" (ask 1) sends the save again with `seen` set to the score they were just shown.
- Replies the page can tell apart: changed by someone else (with the score now), teams changed, already final (with the score),
  tournament finished. Send the numbers and status only: no name, no email of who entered it (Board Ready W2, fix E,
  `get-score.ts:166`).

**2. Field scores, the page.**

- **`seen` is what the sheet opened on,** not the live card behind it: the live update can change the card while they type.
  ⚠ The "sent back" handling (:394) sets the open game to scheduled but keeps its old numbers. Clear them there, or the next
  save is refused for no reason.
- **Give up after 10 seconds** (`AbortSignal.timeout`, as `lib/hooks/useClubGamesCheck.ts:46`). The typed numbers stay, Cancel works,
  and the button can be pressed again. A reply arriving after that is ignored; the next read shows the truth.
- On "already final" or "changed", the card behind updates to what the club has. A game must not sit in To score once the server
  has said it is final.
- A finished tournament (ask 2): the read sends the status, and the card is closed with its reason. **Today counts these games
  too:** "3 games to score" would lead to games nobody can score (`lib/today.ts:212` has no status check; the organizer's line
  at :202 has one).
- Ask 3: a failed read for the *same* day keeps the cards. A failed read after changing the day must not show the old day's
  games under the new date.

**3. The gate board (shared with the organizer's Check-in).**

- **Undo on the phone, not by re-reading.** Keep the fields the tap changed and put those back if it fails, only when nothing
  newer has painted that team (`loadSeqRef`). Still re-read when there is a signal.
- **Mark paid, Mark unpaid, Confirm roster and Save roster wait for the reply** before anything on screen changes. Check in,
  No-show and Undo may still paint at once: the volunteer has a line of people, and the undo above covers a failure.
- **A failed Save roster keeps the editor open with every name typed.**
- The same 10 seconds. A second Mark paid is already safe (it pays only what is still owed); check that the undo still works
  after a lost reply, when the phone has no payment id (route :264-271 covers it).
- The success buzz stays on real success only (`tests/unit/app-buzz.test.ts`).

**4. The check-in route.**

- Every write and read checks its error and refuses, in words. A failed write clears no notice and sends no alert.
- **Check in:** changes only a team not already in; one already in answers OK and keeps its time and name. **No-show:** one already
  marked answers OK with no second alert. The reply carries the team's state, time and name, so the board shows the club's, not
  the phone's.
- **The roster save is several writes and stops at the first failure.** Saving again finishes it: rows the first try added are
  removed and added again, so nobody is doubled. Test that; do not add a database function for it.
- The finished check (:43) treats a failed read as "not finished". Make it refuse.

### Words (draft; run them past `/marketing`, keep them in `lib/volunteer-words.ts`)

| When | Says |
|---|---|
| No signal, score | **Not saved: no signal.** Your numbers are still here. Try again when you have a signal |
| 10 seconds, no answer | **No answer yet.** It may have saved. Press again to be sure; it won't be entered twice |
| Someone else's score is there (ask 1) | **Another score was entered: Freeze 6, North Stars 4.** Buttons: Keep that score · Use mine |
| Already final, different numbers | **This game is already final: Freeze 6, North Stars 4.** Ask the organizer if that's wrong |
| The teams changed | **The teams in this game changed.** Check them, then enter the score again |
| Finished tournament | **This tournament is finished, so scores are closed.** Ask the organizer if one is wrong *(the gate's existing sentence, for scores)* |
| Gate, no signal | **Not checked in: no signal.** Try again *(and the same shape for No-show, Undo, Mark paid and the roster)* |

"Failed to fetch" reaches no one. Never "saved" for anything the club has not confirmed. C7-C replaces the no-signal lines with
"Waiting to send", so keep them in one place.

### Not in this session

Keeping anything on the phone; two scores on Results; late marks; the top-row signal box (C7-B, C7-C). The rows' three facts and
the date field (S8). Any change to who may score or check in, or to the plan gates.

**Found, and left alone on purpose: a roster save removes players added since the sheet was opened.** The route deletes every
player not in the list it was sent (:321), so a coach adding a player while a volunteer edits loses that player. It is older than
this work and needs its own answer: name it in the hand-over and put it on the ideas list unless he takes it in.

**Known and accepted:** if the server stops between writing a score and sending its alerts, pressing again sends none. C7-B's
receipts can close that.

### Tests and checks

- **Runs the service with fakes:** `tests/uat/scenarios/tournament-scoring-service.spec.ts` (add: same numbers on a final game, the
  host finalizing the same numbers, a pending forfeit at 1–0, a changed game, changed teams, no `seen`; count the alerts).
- **Move deliberately, with the reason in the test:** `tournament-scoring-sends-awaited` (counts three awaited sends),
  `needs-attention-clears-itself` (counts two clears and pins the no-show text), `notification-facts` (reads the routes as text),
  `team-payments-guard`, `online-payments-stage0`, `app-buzz`.
- **New:** a check-in guard that no write in the route ignores its error; the board's undo; the page's `seen` after "sent back".
- **Prove on dev, not by reading:** two saves at the same moment leave one winner and one told; a reply cut off after the write,
  then pressed again, gives one alert. Playwright's offline switch does **not** cut the service worker: use a proxy you can close
  (`.probe/one-app-eval/c7-cut.mjs`, local only, may be gone).
- **Measure on staging** how long a real save takes for a game with followers: 10 alerts go at once, each allowed 5 seconds
  (`lib/fan-push-dispatch.ts:13`, `lib/web-push.ts:66`). If ordinary saves pass 10 seconds, the limit is wrong: bring him the number.
- `/simplify` if a shared part was added, `/review`, `npm run typecheck`, `npm run verify:changed`,
  `npm run check:layout -- --only=guest-scorekeeper,guest-scorekeeper-sheet,guest-check-in,guest-check-in-sheet,admin-t-check-in`.
- `/docs`: "Hand scoring and check-in to volunteers" (`lib/help-content/tournaments.tsx`, `scores-and-results`) gains what the screen
  says with no signal and on a finished tournament. No privacy or tax review: nothing new is collected, kept or sent.

### The hand-over

- **The walk:** checkable, 20 to 50 boxes, one action a step, exact logins, a Copy summary button, "Settled elsewhere" on each
  call. The volunteer is `UAT_PLUS_SCOREKEEPER_*` on `uat-plus-org` (`tests/uat/auth.setup.ts:130`). In a phone browser and in the
  Android app on staging, using airplane mode; a second device for the two-people steps; a
  short part on the organizer's Check-in and Results to show nothing else moved. The lost-reply step cannot be done by hand:
  say it was proved by test.
- **Records, in the same commit:** the board line (replace the text) and `mobile` state for "Scoring and the gate with no signal
  (C7): the build" → Building, then Walk owed; the ledger's next free number; the plan's C7 row; one cleanup candidate for the
  walk's artifact (the queue is empty: refill it first).
- Then stop. C7-B's brief is written when he asks.

### As built (2026-12-30), for whoever writes C7-B

- A volunteer's save has its own path in the scoring service (`field: { seen }`). `seen` missing is a page left open over the
  release and still writes: **C7-C takes that allowance away.**
- The gate's walk club is `uat-signal-club` (`scripts/seed-one-app-c7a-walk.mjs`, `--day=`, `--remove`), not `uat-plus-org`:
  that club is on the free plan on dev, which shuts volunteers out, so the `guest-*` layout screens measure a closed page.
- **Left for C7-B:** a roster save removes players someone else added since the sheet opened (walk call 6); Finalize on a game
  whose bracket is stuck does not finish it (a volunteer's own save does); a pending forfeit at the very numbers a sheet opened
  on is not seen by the conditional write; if the server stops between the score and its alerts, none are sent.
