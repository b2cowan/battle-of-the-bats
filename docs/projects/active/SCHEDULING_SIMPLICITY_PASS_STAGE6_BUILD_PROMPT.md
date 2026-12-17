# Scheduling simplicity pass, stage 6 session 6-1: the Kestrel Bay demo layer (BUILD)

Paste into a fresh chat: **"Execute docs/projects/active/SCHEDULING_SIMPLICITY_PASS_STAGE6_BUILD_PROMPT.md."**

**Go given 2026-12-13 (owner: "go for 6-1, give me the build prompt"), after all eight paper walk asks were ruled as
recommended the same day.** This session builds **6-1 only**: a data layer for the demo club. Sessions 6-2 (the timed run on
staging), 6-3 (the run sheet) and 6-4 (words, optional) have no go.

**What this session is.** A new script that layers what the five-minute demo needs onto Kestrel Bay, after the base seed.
**Scripts only: no product code, no migration, no change to the base seed's Kestrel output, no change to the on-sale
pictures' chain.** If something on the list below cannot be done without a product change or a migration, **stop that item and
report it** as an owner question; do not work around a database check, a trigger or a constraint.

## Read first

1. [SCHEDULING_SIMPLICITY_PASS_PLAN.md](../archive/SCHEDULING_SIMPLICITY_PASS_PLAN.md) **§6e** (the paper walk's verdict and the eight
   rulings) and §7 (the six beats).
2. The paper walk page: [SCHEDULING_SIMPLICITY_PASS_STAGE6_PAPER_WALK.html](SCHEDULING_SIMPLICITY_PASS_STAGE6_PAPER_WALK.html)
   (artifact https://claude.ai/artifact/VCUgAuZS3VztWiQ4Ra9awD). Its tabs **"What Kestrel Bay must hold"** and **"Stage 6 cut"**
   are this session's spec; "The six beats" says why each item is there.
3. The base seed and its Kestrel settings: `scripts/seed-prospect-demo.mjs` (header, the reset list, Phase B for Milton's rep
   side, the closing message about the guardian contact) and `scripts/on-sale-pictures.kestrel.config.mjs` (`repTeams: []`).
   The pictures' chain: `scripts/seed-on-sale-pictures-extras.mjs` (it makes "Kestrel Bay U13 Ospreys" and
   `rep.coach@kestrel-bay.example.test`) and `scripts/capture-on-sale-pictures.mjs`. Write the layer in the same style as the
   extras script.
4. The shared fixture helper `scripts/lib/fixture-user.mjs` (makes an account, records Terms acceptance, and resets a password
   **only** when it no longer signs in). Use it for every account.
5. How a family account is connected: `lib/family-invitation.ts` (what accepting an invitation writes, ~675),
   `lib/family-access.ts` (what a verified link reaches; a house league child once its division's teams are published, ~510),
   `lib/family-guardian.ts` (the switch). `docs/agents/db/DATA_DICTIONARY.md` and the dev snapshot for every table you write;
   decide what a column is from the snapshot, never from a migration file.
6. Auto-memory: *A seed's password reset signs everyone out*, *Probe signs in without a browser*, *Fixture logins =
   UATPassword2026!*, *Staging shares the dev DB*, *Walk logins name exact accounts*.

**Delegate the broad reading** (CLAUDE.md). Good helper jobs: "what does New schedule tick as a rep team with a running season,
and what makes a season running"; "what rows make a house league division's teams published, and what does publishing them
send"; "where do a club schedule's coach trade and give switches get their values when New schedule creates one". Open the
cited lines yourself before building on them.

## The ruled shape (do not re-open)

- The demo runs on **staging**, which reads the dev database. Nothing deploys; the layer runs against dev.
- **Kestrel Bay**, with the rep side as **its own layer** run after the base seed. The base seed and the pictures are untouched.
- Beat 4's practice comes from **beat 2's live send**: the layer gives the coach's team no practice; it makes sure beat 2 can
  give it one this Sunday.
- Beat 3 **shows house league's schedule beside beat 2's, then uses house league's time for U9 games**: U9's time must be
  unused when the demo starts.
- The parent has **a child on U9 and a child on the coach's rep team**.
- **The layer makes the once-per-club permit line ready again on every run.**

## What the layer builds (each item is a "today → needed" row on the page)

1. **A dome** in the Venue library: an invented indoor venue with several fields (the sentence is "the dome on Sundays, eight
   to two, October to March"; six fields matches the hub's script). No real facility's name.
2. **Eight rep teams, each with a running season** (whatever New schedule needs to tick a team: find it in the code), each with
   a head coach on an `@kestrel-bay.example.test` address and a small roster. **Reuse "Kestrel Bay U13 Ospreys" and
   `rep.coach@kestrel-bay.example.test` if the extras made them** (create both with the same names if not), so the layer works
   with or without the extras and the coach seat is the account a walk already knows. That team is the coach's: no game on the
   coming Sundays (the schedule rule "Never on a team's game day" would skip it).
3. **The coach seat:** `rep.coach` as head coach of that team, with the rights to edit the team's schedule (the three doors need
   them). The standing UAT password, through the fixture helper.
4. **Trade and give for coaches.** The third door reads "Trade, give or hand back" only when the schedule allows coach trades and
   gives. Beat 2 creates that schedule live, so the layer cannot set it on the schedule. **Find where New schedule's values come
   from.** If a club-level default exists, set it. If the only way is a tick in New schedule, do not change the product: record
   it for the run sheet (one more tap in beat 2) and say so in the hand-off.
5. **U9 ready for beats 3 and 5:** its four teams published, as the product publishes them (find what that writes and what it
   sends; every Kestrel family address is on `@kb.example.test`, which receives nothing, but say what was queued); **no games**;
   a game length (90 minutes, as U11 and U15, unless the house league Saturday slot says otherwise; a game must not fill a whole
   three-hour slot); **none of house league's time used for U9**.
6. **The parent:** one account on a no-mail address (the base seed's guardian contact, `parent.lachance@…`, is already the
   guardian of Ella on U9 and Owen on U11; use that family). Connect it as an accepted invitation would: a verified link to the
   U9 child, and a second child of the same family on the coach's rep team roster with a verified rep link. Write what the accept
   route writes so the account cannot be told apart from one that accepted; Terms acceptance recorded by the helper. **No
   no-login door, no invitation email, no shared login.**
7. **The permit line:** remove Kestrel Bay's record that the "Permit added…" line was shown (the `club_time_pointer_shown`
   audit line, `lib/club-time-server.ts` ~73), so the next first permit shows it. If the audit log refuses a delete, stop and
   report: do not loosen it.
8. **No permit, and no club schedule but "2026 field time".** The layer adds none and removes any a demo run left
   (with `--reset-run`, below).

## How the script behaves

- `node --env-file=.env.local scripts/seed-kestrel-demo-layer.mjs [--demo-day=YYYY-MM-DD] [--counts] [--reset-run] [--teardown]`
  (name it as you see fit and say so). Same database guard as the base seed: **refuses anything but the dev project.**
- **Safe to run again**; a second run changes nothing it doesn't need to. `--counts` prints each row of the page's table as
  "today / needed / OK", as counts and names, never a person's details.
- `--demo-day` matches the base seed's flag, so the coming Sundays and Saturdays are counted from the demo day.
- `--reset-run` puts back what one demo run leaves (a permit added, the schedule beat 2 sent and its bookings, U9's time used,
  U9's games, the practice made a home game, the permit line spent), **if that can be done cleanly; if it cannot (for example
  U9's published games), say so and the morning order stays "base seed, then the layer"**.
- `--teardown` removes only what the layer made, by a marker you can find again; it never touches the base seed's or the
  extras' rows.
- **It never sets a password on an existing account** (the fixture helper's rule). A reseed or a layer run must not sign a
  seat out.

## Running it, and the yes you need

- The layer must run on **Kestrel Bay as it is now** (base seed plus the pictures' extras, from earlier) **without a reseed**.
  Run it, `--counts`, `--teardown`, run it again.
- **Reseeding Kestrel Bay (the base seed) needs the owner's yes in this session**: it resets the club the on-sale pictures are
  shot from. Ask once, plainly ("May I reseed Kestrel Bay on dev now?"), and only then prove the morning order: base seed,
  then the layer, then `--counts`.
- **Do not run the Playwright sign-in setup** (`--project=auth-setup`): it signs every session out.

## Proof before hand-off

1. `--counts` all OK.
2. Each seat signs in by password in a fresh client (the probe pattern): the owner, `rep.coach`, the parent. Each answers 200,
   lands on no Terms screen and asks for no two-step code.
3. **The parent's "Your family" at 390**, in a fresh Playwright context on `http://localhost:3000` (saving nothing): two cards,
   U9's team and the rep team. Save the screenshot to the scratchpad and **add it to the paper walk page's beat 6 card**
   (republish the artifact with `edit_version` from the current version; update the repo copy too). This is the screenshot the
   paper walk could not take.
4. Open New schedule as the owner on Kestrel Bay (do not save): exactly the eight rep teams ticked. Open Generate games for U9
   (do not save): it reads "U9 has no game time yet" while U9's time is unused, and the House league's time window offers the
   Saturday rows as "Not used yet".
5. State plainly what was **not** proved (beats 2, 4 and 5 save, so they belong to 6-2).

## Reviews

- `/simplify`, then `/review` on the script, before hand-off (offer them; the owner may skip).
- No `/legal`, `/accounting` or `/docs`: no product words, money or customer flow changes. If item 6 needs anything a real family
  would see changed, stop: that is an owner ask.

## Records, at the end

- **Plan §6e:** "6-1 built" with what the layer makes, its flags, what was not proved and the item-4 answer. §5 row 6 points at it.
- **Board** (`scheduling-end-to-end`): replace `next` (200 characters at most) with the 6-2 step; add this prompt and the script to
  `files`. Hand-formatted JSON: edit in place, stage only this line (other sessions have edits in the file).
- **Paper walk page:** the beat 6 screenshot (proof 3); nothing else changes on it.
- **Claude memory:** `project_scheduling_end_to_end_walk.md`.
- **Commit only on the owner's yes**, explicit pathspecs, `git show --stat HEAD` afterwards.

**Stop when the layer is proved and the owner has the result.** No 6-2 prompt unless asked.
