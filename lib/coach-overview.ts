// Pure decision logic for the Premium Coaches Portal team Overview (Chunk I, "The One Thing").
//
// WHY THIS MODULE EXISTS
// ----------------------
// The Overview used to render NINE independent bands, each testing its own predicate, in source
// order, with no priority between them. Two of them shipped opposite instructions off the SAME
// state: the in-season lull card ("Add an event") fired on `in_season && !nextEvent`, and the
// winding-down cue ("Close out the season") fired on that predicate PLUS four more facts. The cue's
// predicate is a STRICT SUPERSET, so whenever it could render the lull card was already wrong — and
// both drew. A coach was told to book an event and to close the season, in two stacked cards.
//
// The fix is not copy. It is a single ordered resolver: exactly one anchor may render, and a more
// specific state REPLACES the general state it is a superset of (design log 2026-07-30, rule 1).
//
// Selection lives here — PURE and unit-tested — because selection is where the defect was. Copy and
// formatting stay in the page: a resolver that also owned sentences would be untestable at the size
// that matters, and every future card would have to touch this file.
//
// D14, the rule that makes this safe: STATE PROPOSES, CAPABILITY DISPOSES. With only one action on
// the page, showing an action the coach cannot complete makes the whole page useless — so a
// candidate is only eligible if this coach can COMPLETE it. Gates here mirror
// `lib/coach-capabilities` ("can complete"), never `lib/coach-nav-visibility` ("can see").

import type { CoachRepPhase } from './coach-rep-phase';
// A TYPE import only — this module is read under plain node by the layout sweep, and the practice
// state module's runtime imports are not.
import type { PracticePlanState } from './practice-state';
import {
  type CoachCapabilities,
  canViewMoney,
  hasRecordAccess,
  canManageSchedule,
  canViewSchedule,
  canWritePracticePlans,
  canViewDevelopmentGoals,
} from './coach-capabilities';
import { isCoachNavItemVisible } from './coach-nav-visibility';
import { daysBetweenDateStrings } from './timezone';

// ── The one thing ────────────────────────────────────────────────────────────

/** Which situation won the single anchor slot. */
export type AnchorKind = 'welcome' | 'game_day' | 'next_event' | 'season_check' | 'lull' | 'preseason';

/**
 * The three shapes one card can take (design log 2026-07-30, rule 3). The desktop mockups framed
 * this as "always a question"; that was CORRECTED at the mobile pass because game day is not a
 * decision — it is work, and turning the portal's highest-value moment into a prompt would have
 * been a regression.
 */
export type AnchorShape = 'working' | 'question' | 'next_step';

/** The primary action. `null` means the card renders INFORMATIONALLY — never a disabled button. */
export type AnchorAction =
  | 'build_lineup'
  | 'take_attendance'
  | 'open_schedule'
  /**
   * A PRACTICE's three doors (practices re-evaluation stage 0, D7, 2026-09-14): the card follows
   * the practice's state — no plan → plan it; plan set → open it; inside the run window → the
   * field screen — instead of always offering attendance. Attendance falls to the quiet answers
   * row while it is still outstanding, exactly where it sits for a game.
   */
  | 'plan_practice'
  | 'open_plan'
  | 'run_practice'
  /**
   * The bench console. Offered ONLY inside the game's live window (`gameDayOpen`) — outside it
   * the console is a read-only recap of a game that has not happened, which is not an action.
   */
  | 'open_game_day'
  | 'add_event'
  /**
   * ⚠ **RENAMED FROM `close_season`, BECAUSE THAT IS NOT WHAT IT DID** (2026-08-18,
   * COACH_SEASON_CLOSE_AND_ARCHIVE_PLAN §1). The action labelled "Close out the season" opened the
   * ROLLOVER sheet and closed nothing on its own — so a team that had aged out had no way to finish
   * its season at all. The rollover is still the right PRIMARY (most teams do come back), so it
   * keeps the slot and is now called what it is; ending a season without starting another is the
   * `close_season_only` answer beside it.
   */
  | 'start_next_season'
  | 'setup_step'
  /** Chunk B — opens the portal tour drawer. Not a navigation; the page owns the handler. */
  | 'take_tour';

/** Secondary text answers, rendered as one row (never a stack of buttons — rule 8). */
export type AnchorAnswer =
  | 'take_attendance'
  | 'open_schedule'
  /** The field door as the quiet link beside "Open the plan" — on any day (P10 revised, 2026-09-17). */
  | 'run_practice'
  | 'add_event'
  | 'view_tournaments'
  | 'not_yet'
  | 'got_it'
  | 'skip_step'
  /**
   * ⚠ **THE QUIET DOOR OUT OF A SEASON** (2026-08-18). Aging out is the rarer case, so it gets
   * words rather than a button — but it is never hidden behind a menu, because for the coach it
   * applies to it is the ONLY way to finish. Offered on exactly the same condition as the primary:
   * both are the same power (`canManageSeasons`), and a coach who may roll forward may also stop.
   */
  | 'close_season_only'
  /** Chunk B — the pre-season door the welcome INHERITS when it replaces that card (rule 2). */
  | 'setup_step';

export interface AnchorInput {
  phase: CoachRepPhase;
  hasNextEvent: boolean;
  /** The next event is a game (a Game — scrimmage or not — or a tournament game), not a practice or team event. */
  nextIsGame: boolean;
  /**
   * The winding-down predicate, already evaluated by the caller: a real finalized game exists,
   * nothing is scheduled ahead, no registered tournament is coming, the team has been quiet
   * >= 14 days, and the coach has not dismissed it this season.
   */
  seasonWindingDown: boolean;
  /** A still-open setup step exists that THIS coach can complete (already capability-filtered). */
  hasOpenSetupStep: boolean;
  /**
   * Chunk B (P1 #12) — has this coach never been offered the portal tour, on a team that has not
   * been used yet? The account-scoped `tourDismissed` preference is what retires it, so this can
   * only ever be true BEFORE the coach takes or skips the tour once, on any team.
   *
   * Deliberately several facts, not one. `tourDismissed` alone would welcome an established coach
   * on a brand-new team they just rolled into; "no activity" alone would re-welcome someone who
   * already took the tour every time they started a season. Both together describe exactly the
   * person P1 #12 is about: a paying coach who never had a free team and has just arrived.
   *
   * The caller also folds in the Quiet Mode hints switch — a welcome IS a hint, and that switch is
   * independent of the tour flag, so a coach who turned hints off must not be met by one.
   */
  isColdStart: boolean;
  /** A registered tournament is upcoming or live — the lull card's second door. */
  hasUpcomingTournament: boolean;
  /** The caller's FULL resolved capabilities — gates below go through the exported predicates. */
  caps: CoachCapabilities;
  /**
   * Standalone head coach or club admin — the only people who can close a season. Not a capability:
   * it comes from the season's management scope, so it is passed alongside rather than folded in.
   */
  canManageSeasons: boolean;
  /**
   * ── GAME PREP (owner 2026-08-12) ──────────────────────────────────────────────────────────
   * The three facts that stop the card contradicting itself.
   *
   * THE DEFECT THESE FIX: the primary used to be chosen from CAPABILITY alone — "may this coach
   * build lineups?" — and never from PROGRESS. The readiness row underneath read the real state.
   * So a coach who had already built the lineup was shown "Lineup ready" and asked to "Build
   * lineup", in the same card, and "Take attendance" beside a headcount that proved attendance was
   * taken. Two systems on one card with no conversation between them: correct only by coincidence,
   * and the coincidence ended the moment the coach did the work.
   *
   * D14 is unchanged and still first — capability still DISPOSES. This adds the second question it
   * was always missing: of the things this coach CAN do, which are still undone?
   */
  /**
   * Does the next game already have a lineup? `null` = not known yet (the read is in flight, or
   * the next event is not a game). Null is treated as NOT ready on purpose: the card must never
   * claim work is finished on the strength of an unfinished read — the safe direction is to offer
   * the work, which is exactly what shipped before this input existed.
   */
  lineupReady: boolean | null;
  /** Has anyone been marked present/late/absent for the next event? Same not-yet-known discipline. */
  attendanceTaken: boolean;
  /**
   * Is the game's live window open right now (arrival time or 2h before start → 3h after the end)?
   * Comes from `lib/coach-game-day`'s single predicate, the same one the schedule row and lineups
   * hub use to decide whether to show their "Game day" door — one clock, no drift.
   */
  gameDayOpen: boolean;
  /**
   * The next PRACTICE's state (D7) — `none` (no plan, or a blockless one) · `planned` · `run` (planned
   * and inside the practice run window). `null` when the next event is not a practice. Read
   * through `lib/practice-state` — the same definition the Practice plans hub's card uses, so the
   * two screens can never disagree about what tonight needs.
   */
  practicePlan: PracticePlanState | null;
}

export interface AnchorDecision {
  kind: AnchorKind;
  shape: AnchorShape;
  /** `null` ⇒ informational card: it keeps its sentence and drops its button. */
  primary: AnchorAction | null;
  answers: AnchorAnswer[];
}

/**
 * Of the preparation THIS coach can do for the next event, what is still undone: a lineup (a coach with lineup access,
 * the lineup not known to be ready) and attendance (a coach with attendance access, nobody marked yet). The Overview's
 * card and Today's "Needs you" (One app R1, 2026-12-17) both ask it here, so "Lineup not set" means the same on both.
 * ⚠ `!== true` rather than `=== false`: an unfinished read must fall on the OFFER-THE-WORK side.
 */
export function prepOutstanding(
  caps: Pick<CoachCapabilities, 'lineups' | 'attendance'>,
  prep: { lineupReady: boolean | null; attendanceTaken: boolean },
): { lineup: boolean; attendance: boolean } {
  return { lineup: caps.lineups && prep.lineupReady !== true, attendance: caps.attendance && !prep.attendanceTaken };
}

/**
 * The event-shaped action chain, shared by game day and the next-event card so the two can never
 * diverge. Two questions in order, never one:
 *
 *   1. CAN this coach do it?   (D14 — unchanged, still first)
 *   2. Is it still UNDONE?     (owner 2026-08-12 — the question the card was missing)
 *
 * Game day and next-event NEVER yield to a later candidate when their gates fail. Opponent, time and
 * place matter to every coach on the staff, so the card stays and loses its button instead — the
 * alternative would show a coach without lineup access a "season is winding down" card on the
 * morning of a game.
 */
function eventActions(
  nextIsGame: boolean,
  caps: CoachCapabilities,
  prep: Pick<AnchorInput, 'lineupReady' | 'attendanceTaken' | 'gameDayOpen' | 'practicePlan'>,
): Pick<AnchorDecision, 'primary' | 'answers'> {
  // ⚠ 2026-08-03: this door OPENS the schedule, so it wants the VIEW half of the split — not the
  // half that adds and cancels events. Both are true for every coach invited before the split, so
  // this changes no behaviour; it stops the wrong one being inherited by the next reader.
  const canSchedule = canViewSchedule(caps);
  const { lineup: lineupOutstanding, attendance: attendanceOutstanding } = prepOutstanding(caps, prep);

  if (!nextIsGame) {
    // A PRACTICE (D7): the plan is the preparation, and the card says which of its three doors is
    // next. Attendance, while still outstanding, becomes the quiet answer — it was the primary for
    // every event type before, six days early for a practice whose plan was not yet written.
    if (prep.practicePlan !== null) {
      const quiet: AnchorAnswer[] = [
        ...(attendanceOutstanding ? ['take_attendance' as const] : []),
        ...(canSchedule ? ['open_schedule' as const] : []),
      ];
      // The field door is on every planned practice, any day; the day decides only its weight —
      // the one thing on the day, the quiet link beside the plan otherwise.
      if (prep.practicePlan === 'run' && canSchedule) return { primary: 'run_practice', answers: quiet };
      if (prep.practicePlan === 'planned' && canSchedule) return { primary: 'open_plan', answers: ['run_practice', ...quiet] };
      if (prep.practicePlan === 'none' && canWritePracticePlans(caps)) return { primary: 'plan_practice', answers: quiet };
      // A coach who can neither read nor write the plan keeps the card as it was.
    }
    // A team event (or a practice this coach cannot plan): there is no lineup and attendance is
    // the only real preparation.
    if (attendanceOutstanding) return { primary: 'take_attendance', answers: canSchedule ? ['open_schedule'] : [] };
    return { primary: canSchedule ? 'open_schedule' : null, answers: [] };
  }

  // ── A GAME ────────────────────────────────────────────────────────────────────────────────
  // `answers` is deliberately EMPTY on every game branch. The card's chip row carries each prep
  // item, its state and its door, so a text link beside it would be the same fact twice — which is
  // the duplication this pass exists to delete, re-created one row lower.
  if (lineupOutstanding) return { primary: 'build_lineup', answers: [] };
  if (attendanceOutstanding) return { primary: 'take_attendance', answers: [] };

  // Nothing outstanding. Inside the live window the console is genuinely the next thing a coach
  // touches, so it becomes the primary. OUTSIDE it there is nothing to do yet, and the card says so
  // by going quiet — the console at that URL is a read-only recap of a game that has not happened,
  // and offering it would be a button that does nothing a coach wanted.
  if (prep.gameDayOpen && canSchedule) return { primary: 'open_game_day', answers: [] };
  // A coach with NO prep grants has no chips either — both reads are denied to them at the API, so
  // the row has nothing to draw — and silence here would leave them a dead end. They keep the
  // schedule door, the shape that shipped before prep state existed.
  const hasPrepChips = caps.lineups || caps.attendance;
  if (hasPrepChips) return { primary: null, answers: [] };
  return { primary: canSchedule ? 'open_schedule' : null, answers: [] };
}

/**
 * Resolve the ONE anchor. First match wins; every later candidate is discarded.
 *
 * Order (design log 2026-07-30, rule 1; welcome added by Chunk B):
 *   0. welcome         — first visit, never toured  ← STRICT SUPERSET of (5); tested FIRST
 *   0b. next practice  — no players yet, and the next event is a practice this coach can plan
 *   1. game day        — a game is today
 *   2. next event      — something is scheduled ahead
 *   3. season check    — winding down  ← STRICT SUPERSET of (4); must be tested FIRST
 *   4. in-season lull  — nothing scheduled, season still open
 *   5. pre-season      — the next setup step
 *
 * Returns `null` for D15: nothing is actionable for this coach, so no card renders and the page
 * opens on the board. A calm board beats narrating a situation the reader cannot act on.
 */
export function resolveOverviewAnchor(input: AnchorInput): AnchorDecision | null {
  const { phase, hasNextEvent, nextIsGame, seasonWindingDown, hasOpenSetupStep, hasUpcomingTournament, caps, canManageSeasons, isColdStart, lineupReady, attendanceTaken, gameDayOpen, practicePlan } = input;
  const prep = { lineupReady, attendanceTaken, gameDayOpen, practicePlan };
  // ⚠ TWO answers since the 2026-08-03 split, and this function needs both. `canSchedule` gates the
  // "add an event" DOOR (a write); `canSeeSchedule` gates any card that makes a CLAIM about what is
  // or isn't on the calendar. Conflating them is how a coach who cannot see the schedule gets told,
  // confidently, that there is nothing on it.
  const canSchedule = canManageSchedule(caps);
  const canSeeSchedule = canViewSchedule(caps);

  // (0) Chunk B (P1 #12). A cold-signup coach IS a pre-season coach plus two extra facts, so this is
  // the same superset relation as (3)→(4): the specific state REPLACES the general one rather than
  // stacking beside it. A welcome BANNER next to the anchor would have re-created the exact
  // nine-independent-bands defect this resolver exists to remove.
  //
  // It inherits the replaced card's door (rule 2): "Add your players instead" carries the setup step
  // the welcome displaced, so a coach who would rather get on with it loses nothing. The inherited
  // answer is offered only when a step actually exists AND this coach can complete it — the same
  // capability filter the pre-season card applies, since `hasOpenSetupStep` arrives pre-filtered.
  //
  // Rule 4 (state proposes, capability disposes) is satisfied for free: every coach can take a tour,
  // so this card can never be the button-less variant.
  //
  // Only reachable in pre-season. A coach arriving mid-season to a live team meets their real
  // situation — a game today outranks an introduction, and this must never displace game day.
  if (isColdStart && phase === 'preseason') {
    return {
      kind: 'welcome',
      shape: 'next_step',
      primary: 'take_tour',
      answers: hasOpenSetupStep ? ['setup_step'] : [],
    };
  }

  // (0b) A PRACTICE NEXT AND NO PLAYERS YET (Practice plans Stage 1, ruling 13, 2026-12-30). A practice can be planned
  // before there is a roster, so the roster card no longer stands in front of it. The phase stays `preseason` — it also
  // orders the board — and only the card changes. A game next, or nothing scheduled, keeps the roster card. Attendance
  // is not offered: there is nobody to mark.
  if (phase === 'preseason' && canSchedule && hasNextEvent && practicePlan !== null && canWritePracticePlans(caps)) {
    const actions = eventActions(nextIsGame, caps, prep);
    return { kind: 'next_event', shape: 'working', ...actions, answers: actions.answers.filter(a => a !== 'take_attendance') };
  }

  // Every event-shaped candidate reads from the events fetch, which a coach without schedule
  // access never makes. Without it the page has NO event data — so these cards could only ever
  // announce "nothing scheduled" to someone simply not permitted to see the schedule.
  if (canSchedule && hasNextEvent && phase === 'game_day') {
    return { kind: 'game_day', shape: 'working', ...eventActions(nextIsGame, caps, prep) };
  }

  if (canSchedule && hasNextEvent && phase === 'in_season') {
    return { kind: 'next_event', shape: 'working', ...eventActions(nextIsGame, caps, prep) };
  }

  // (3) before (4). This single ordering is the defect fix.
  if (seasonWindingDown) {
    const canClose = canManageSeasons;
    const answers: AnchorAnswer[] = [];
    // D2 — a state that REPLACES another inherits the replaced card's door. Suppressing the lull
    // card must not cost the coach the "add an event" answer it was offering.
    if (canSchedule) answers.push('add_event');
    /**
     * ⚠ **TWO DOORS OUT, ONE LOUD AND ONE QUIET** (2026-08-18). Starting next season is the common
     * case and keeps the button; "no next season — just close it" is the aged-out team's only way
     * to finish, so it rides beside it as a text answer rather than being hidden. Both are the
     * SAME power, so neither is offered to a coach whose club manages its seasons.
     */
    if (canClose) answers.push('close_season_only');
    answers.push(canClose ? 'not_yet' : 'got_it');
    return {
      kind: 'season_check',
      shape: 'question',
      // A coach who cannot close the season keeps the sentence and loses both doors — the club
      // closes it, and their Wrapped appears when it does. Already the shipped cue behaviour.
      primary: canClose ? 'start_next_season' : null,
      answers,
    };
  }

  /**
   * ⚠ Needs BOTH halves, and for two different reasons.
   *
   * "Nothing on your schedule" is a CLAIM — without view access there is no event data, so it would
   * be a confident wrong answer rather than a fact. And the card's whole shape is a single next
   * step, "Add an event": to someone who can see the schedule but not change it, it would be a
   * statement with no action, which is a control that exists only to refuse. Neither half alone
   * earns this card, so it yields to the board rather than rendering half of itself.
   */
  if (canSeeSchedule && canSchedule && phase === 'in_season' && !hasNextEvent) {
    return {
      kind: 'lull',
      shape: 'next_step',
      primary: 'add_event',
      // When a registered tournament is what is keeping the season alive, the card is ABOUT that
      // tournament — so it keeps a door to it. Dropping this link was a silent loss in the rewrite.
      answers: hasUpcomingTournament ? ['view_tournaments'] : [],
    };
  }

  if (phase === 'preseason' && hasOpenSetupStep) {
    return { kind: 'preseason', shape: 'next_step', primary: 'setup_step', answers: ['skip_step'] };
  }

  return null;
}

// ── The board ────────────────────────────────────────────────────────────────

export type TileKey =
  | 'record'
  | 'roster'
  | 'schedule'
  | 'tournaments'
  | 'dues'
  | 'budget'
  | 'moneySetup'
  | 'attendance'
  | 'playingTime'
  | 'development';

/**
 * The schedule slot's two faces. When the anchor is already about what's next, repeating it in a
 * tile is the "say it three times" defect — so the slot reports a DIFFERENT fact (this week's
 * counts + birthdays) instead of being removed, which would leave a five-tile board in the single
 * most common state.
 *
 * This refines D3 ("the anchor's subject drops out of the tile row") rather than contradicting it:
 * the SUBJECT (what's next) does drop out; the slot is reused rather than emptied.
 */
export type ScheduleFace = 'nextUp' | 'thisWeek';

export interface BoardInput {
  phase: CoachRepPhase;
  /** The winning anchor, so its subject can drop out of the tile row. */
  anchorKind: AnchorKind | null;
  caps: CoachCapabilities;
  /**
   * Has this team started using money AT ALL (a budget is set, or dues installments exist)?
   *
   * D16 — while a money-capable coach has neither, the pair COLLAPSES to one "set up your team's
   * money" tile and the freed slot fills with Attendance: two muted tiles side by side spent a
   * third of a phone screen saying "not set" and read as a broken product to the exact coach least
   * able to judge. This is the ONE documented exception to the fixed-set rule, and it is keyed on a
   * once-per-season lifecycle transition rather than a fluctuating value — so the board still
   * cannot reshuffle underneath a coach mid-season.
   *
   * **`null` = not known yet.** This matters: the answer arrives over a fetch, and guessing either
   * way makes two tiles CHANGE IDENTITY after first paint (label, icon and destination all move)
   * for one population or the other — which is precisely the spatial-memory guarantee above. When
   * it is `null` the two slots are reported as PENDING instead, so the board never claims a tile it
   * may have to take back.
   */
  moneyStarted: boolean | null;
}

export interface BoardDecision {
  slots: TileKey[];
  scheduleFace: ScheduleFace;
  /**
   * How many trailing slots are still undecided. The caller renders this many neutral placeholders
   * — a placeholder makes no identity claim, so resolving it into a real tile is not a reshuffle.
   */
  pendingSlots: number;
}

/**
 * Preference order per phase — most time-sensitive first. Every key appears in every list so a
 * selected tile always has a rank; unselected keys are simply never looked up.
 */
const TILE_ORDER: Record<CoachRepPhase, TileKey[]> = {
  preseason: ['roster', 'schedule', 'moneySetup', 'dues', 'budget', 'attendance', 'playingTime', 'development', 'record', 'tournaments'],
  in_season: ['dues', 'moneySetup', 'budget', 'attendance', 'playingTime', 'development', 'record', 'roster', 'schedule', 'tournaments'],
  game_day: ['roster', 'record', 'attendance', 'playingTime', 'development', 'schedule', 'dues', 'moneySetup', 'budget', 'tournaments'],
  result: ['record', 'tournaments', 'dues', 'moneySetup', 'budget', 'attendance', 'playingTime', 'development', 'roster', 'schedule'],
};

/** The board is capped at six: past that a phone stops being scannable and becomes a list. */
export const BOARD_SLOT_COUNT = 6;

/**
 * The coaching pair — the two season-health tiles a coach without money access gets in slots 5–6,
 * and the source of the freed slot when the money pair collapses (D16).
 *
 * Exported because the PAGE needs the same answer before it fetches: these tiles are the only ones
 * backed by their own request, and firing those requests for a tile the board will not show is two
 * wasted round trips on a landing page. One function, so the fetch gate and the board can never
 * disagree about what is needed.
 *
 * Gated on nav visibility rather than raw capability flags: a tile is a DOOR, and the question
 * "may this coach open Attendance / Development" already has exactly one owner.
 */
export function resolveCoachingPair(caps: CoachCapabilities): TileKey[] {
  const pair: TileKey[] = [];
  if (isCoachNavItemVisible(caps, 'Attendance')) pair.push('attendance');
  // Playing time reads the season's saved lineups; without that access it falls back to
  // Development, then to a shorter board. A documented chain, never a ranked list.
  if (caps.lineups) pair.push('playingTime');
  // The tile is a DOOR to Skills & goals, so it needs the door (the Development grant, since the
  // re-evaluation's stage 0, D5, 2026-09-14 — before that the section opened on any record duty,
  // and this tile was gated on notes alone; /review caught the notes-only assistant being handed
  // a live goal count that landed on the not-granted block). AND its value is a GOAL COUNT, and
  // goals are notes-gated — the route redacts them without that grant, so a granted coach without
  // notes would read a confident "No goals yet". A tile is only offered when its number is real
  // AND its door opens.
  else if (isCoachNavItemVisible(caps, 'Skills & goals') && canViewDevelopmentGoals(caps)) pair.push('development');
  return pair;
}

/**
 * Compose the board: a FIXED set of tiles in a VARIABLE order (rule 5), so a coach keeps their
 * spatial memory as the season changes state. The only removals are capability-driven.
 *
 * Slots 5–6 are a season-health PAIR resolved once by capability:
 *   money access    → Dues + Budget      (who owes me / am I overspending)
 *   no money access → Attendance + Playing time  (is my squad showing up / is everyone playing)
 *
 * Both pairs sit at the same altitude and neither is visible at a glance anywhere else today.
 * Playing time falls back to Development, then to a shorter board — a documented chain, never a
 * ranked list that could reshuffle week to week.
 */
export function resolveBoard(input: BoardInput): BoardDecision {
  const { phase, anchorKind, caps, moneyStarted } = input;

  const selected: TileKey[] = [];
  // ⚠ VIEW half (2026-08-03). Both tiles below REPORT — the record and what is next — and neither
  // asks the coach to change anything, so they ride the ability to see the schedule rather than the
  // ability to edit it. Unchanged for every coach invited before the split, who holds both.
  const canSchedule = canViewSchedule(caps);

  // Always-on four (capability-filtered).
  // The record is derived from the season's games, so without schedule access it would read as
  // "no record" rather than "not yours to see".
  if (canSchedule) selected.push('record');
  // A1 (2026-08-03): the roster tile is a DOOR into the roster page, so it follows the same record
  // access the page and its nav item now use. Names on it were never the question.
  if (hasRecordAccess(caps)) selected.push('roster');
  if (canSchedule) selected.push('schedule');
  /**
   * ⚠ WAS UNCONDITIONAL — the one tile on this board that ignored its own rule (`/review`,
   * 2026-09-10). A tile is a DOOR, and the Tournaments door hides in the nav unless the coach may
   * configure the team; the read behind the tile now refuses the same people, so an unconditional
   * tile would have sat on "…" forever for every assistant without schedule editing — the first
   * screen they land on. Same gate as the nav item, asked once.
   */
  if (isCoachNavItemVisible(caps, 'Tournaments')) selected.push('tournaments');

  // The season-health pair. A tile is a DOOR into a section, so its gate is the same one that
  // decides whether that section appears in the coach's navigation — asking the question a second
  // way here is how a tile ends up linking somewhere the coach cannot open.
  const coachingPair = resolveCoachingPair(caps);
  let pendingSlots = 0;

  if (canViewMoney(caps)) {
    if (moneyStarted === null) {
      // Not known yet — claim nothing. Two placeholders hold the space until the answer lands.
      pendingSlots = 2;
    } else if (moneyStarted) {
      selected.push('dues', 'budget');
    } else {
      // D16 — collapse, and hand the freed slot to the first available coaching tile.
      selected.push('moneySetup');
      if (coachingPair.length > 0) selected.push(coachingPair[0]);
    }
  } else {
    selected.push(...coachingPair);
  }

  const order = TILE_ORDER[phase] ?? TILE_ORDER.in_season;
  const slots = selected
    .slice()
    .sort((a, b) => order.indexOf(a) - order.indexOf(b))
    .slice(0, BOARD_SLOT_COUNT - pendingSlots);

  // The anchor's subject drops out: when the card is already about what's next, the schedule slot
  // reports this week instead of repeating it.
  const anchorIsAboutNextEvent = anchorKind === 'game_day' || anchorKind === 'next_event';

  return { slots, scheduleFace: anchorIsAboutNextEvent ? 'thisWeek' : 'nextUp', pendingSlots };
}

/**
 * Which coaching tiles the board will ACTUALLY draw — the exact subset, including D16's rule that
 * a collapsed money pair frees only ONE slot.
 *
 * The page uses this to decide which of the two tile-backed requests to fire. It exists because
 * `resolveCoachingPair` returns everything ELIGIBLE, which is a superset: a coach with money access
 * but nothing set up gets `moneySetup` + one coaching tile, so fetching for the second one is a
 * wasted round trip on the landing page. Unit-tested in both directions — no tile the board draws
 * is missing here, and nothing here is absent from the board.
 */
export function resolveCoachingTilesShown(caps: CoachCapabilities, moneyStarted: boolean | null): TileKey[] {
  if (!canViewMoney(caps)) return resolveCoachingPair(caps);
  if (moneyStarted === null || moneyStarted) return [];
  return resolveCoachingPair(caps).slice(0, 1);
}

// ── The coaching pair's two summaries ────────────────────────────────────────
//
// Both carry an EARNED-IT threshold, inherited from the Season Wrapped honesty rule: a verdict
// drawn from one game is not a verdict. Below the threshold the tile says so rather than printing a
// confident number — a coach acting on "62% attendance" computed from a single rained-out practice
// is worse served than one told there isn't enough yet.

/** A player is "slipping" below this share of the sessions they were expected at. */
export const ATTENDANCE_LOW_SHARE = 0.7;
/** Fewer recorded sessions than this and the tile reports "not enough yet". */
export const ATTENDANCE_MIN_SESSIONS = 3;

export interface AttendanceStat { attended: number; known: number }
export interface AttendanceRow { games: AttendanceStat; practices: AttendanceStat }

export interface AttendanceSummary {
  /** Team attendance share 0–1, or null when the season has not earned a verdict yet. */
  share: number | null;
  /** Total recorded player-sessions behind the share (the honest denominator). */
  sessions: number;
  /** Active players below `ATTENDANCE_LOW_SHARE` — only counted once THEY have enough sessions. */
  lowCount: number;
}

/**
 * Team attendance across games AND practices. Both count: a squad that shows up for games and skips
 * practice is exactly the pattern this tile exists to surface, and splitting them would need two
 * tiles the board does not have.
 */
export function summariseAttendance(rows: readonly AttendanceRow[]): AttendanceSummary {
  let attended = 0;
  let known = 0;
  let lowCount = 0;

  for (const row of rows) {
    const playerAttended = row.games.attended + row.practices.attended;
    const playerKnown = row.games.known + row.practices.known;
    attended += playerAttended;
    known += playerKnown;
    // A player with two recorded sessions is not "slipping" — they are new, or the season is.
    if (playerKnown >= ATTENDANCE_MIN_SESSIONS && playerAttended / playerKnown < ATTENDANCE_LOW_SHARE) {
      lowCount += 1;
    }
  }

  if (known < ATTENDANCE_MIN_SESSIONS) return { share: null, sessions: known, lowCount: 0 };
  return { share: attended / known, sessions: known, lowCount };
}

/** How far below the team's average field share a player must sit to be called out. */
export const PLAYING_TIME_BELOW_MARGIN = 0.15;
/** Fewer games with a saved lineup than this and the tile reports "not enough yet". */
export const PLAYING_TIME_MIN_GAMES = 3;

export interface PlayingTimeRow { fieldInnings: number; benchInnings: number }

export interface PlayingTimeSummary {
  verdict: 'even' | 'uneven' | 'insufficient';
  games: number;
  /** Players sitting more than `PLAYING_TIME_BELOW_MARGIN` below the team's average field share. */
  belowCount: number;
}

/**
 * Playing-time equity from the season's saved lineups. Measured as each player's share of the
 * innings that were DECIDED for them (on field vs. explicitly benched), compared to the team
 * average — not as raw innings, which would punish a player who missed games for reasons that have
 * nothing to do with fairness.
 *
 * "Decided" is deliberate and worth knowing: the underlying analysis tracks a third bucket,
 * `unassigned` (innings left blank in the grid), which is NOT counted on either side here. A
 * half-filled lineup therefore contributes only what the coach actually decided, rather than
 * scoring blanks as bench time and manufacturing an unfairness that has not happened yet.
 */
export function summarisePlayingTime(
  rows: readonly PlayingTimeRow[],
  gamesWithLineup: number,
): PlayingTimeSummary {
  const played = rows.filter(r => r.fieldInnings + r.benchInnings > 0);
  if (gamesWithLineup < PLAYING_TIME_MIN_GAMES || played.length < 2) {
    return { verdict: 'insufficient', games: gamesWithLineup, belowCount: 0 };
  }

  const shares = played.map(r => r.fieldInnings / (r.fieldInnings + r.benchInnings));
  const mean = shares.reduce((sum, s) => sum + s, 0) / shares.length;
  const belowCount = shares.filter(s => s < mean - PLAYING_TIME_BELOW_MARGIN).length;

  return { verdict: belowCount > 0 ? 'uneven' : 'even', games: gamesWithLineup, belowCount };
}

// ── How far ahead a registered tournament counts ─────────────────────────────

/**
 * A registered tournament is the team's "Next up" — and keeps the season "in season" — only inside
 * this many days of its first day (owner ruling 2026-11-15). Further out it is a date on a calendar,
 * not something to prompt about: a tournament entered for July said "Tournament coming up" in
 * November and hid the season-end prompt from a team that had not played since September.
 * Games and practices on the team's own schedule are NOT bounded — that is the coach's own plan.
 */
export const TOURNAMENT_NEXT_UP_HORIZON_DAYS = 30;

/**
 * True when a registered tournament should read as "next up": it is on today, or its first day is
 * no more than {@link TOURNAMENT_NEXT_UP_HORIZON_DAYS} days away. `nextDate` is the earliest start
 * among the team's tournaments that have not ended (a stored calendar date, `YYYY-MM-DD`), `today`
 * the org's calendar date.
 */
export function tournamentIsNextUp(
  nextDate: string | null | undefined,
  liveNow: boolean,
  today: string,
  horizonDays: number = TOURNAMENT_NEXT_UP_HORIZON_DAYS,
): boolean {
  if (liveNow) return true;
  if (!nextDate) return false;
  return daysBetweenDateStrings(today, nextDate) <= horizonDays;
}
