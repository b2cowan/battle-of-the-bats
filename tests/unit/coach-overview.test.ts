import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  resolveOverviewAnchor,
  resolveBoard,
  resolveCoachingPair,
  resolveCoachingTilesShown,
  summariseAttendance,
  summarisePlayingTime,
  BOARD_SLOT_COUNT,
  TOURNAMENT_NEXT_UP_HORIZON_DAYS,
  tournamentIsNextUp,
  type AnchorInput,
  type BoardInput,
} from '../../lib/coach-overview.ts';
import { deriveRepPhase } from '../../lib/coach-rep-phase.ts';
import { eventWindowOpen, nextOpenEvent } from '../../lib/coach-next-event.ts';
import { isInRunWindow } from '../../lib/practice-state.ts';
import type { CoachCapabilities } from '../../lib/coach-capabilities.ts';

/** A head coach's full-access bundle — the baseline every case overrides from. */
const HEAD_CAPS: CoachCapabilities = {
  isHeadCoach: true,
  schedule: true,
  scheduleManage: true,
  staffChat: true,
  attendance: true,
  lineups: true,
  rosterWrite: true,
  rosterPii: true,
  notes: true,
  money: 'write',
  documents: 'manage',
  announcementsSend: true,
  tryouts: true,
  scoutingBook: true,
  development: true,
  manageStaff: true,
  tournaments: true,
  registerTournaments: true,
  sendPhotos: true,
};

function caps(overrides: Partial<CoachCapabilities> = {}): CoachCapabilities {
  return { ...HEAD_CAPS, ...overrides };
}

function attendanceRow(gamesAttended: number, gamesKnown: number, practicesAttended = 0, practicesKnown = 0) {
  return {
    games: { attended: gamesAttended, known: gamesKnown },
    practices: { attended: practicesAttended, known: practicesKnown },
  };
}

function anchorInput(overrides: Partial<AnchorInput> = {}): AnchorInput {
  return {
    phase: 'in_season',
    hasNextEvent: false,
    nextIsGame: false,
    seasonWindingDown: false,
    hasOpenSetupStep: false,
    hasUpcomingTournament: false,
    caps: HEAD_CAPS,
    canManageSeasons: true,
    isColdStart: false,
    // Game prep defaults = "nothing done, console not open", which is the state the card shipped
    // in before these inputs existed — so every pre-existing case below still describes the same
    // situation it always did.
    lineupReady: null,
    attendanceTaken: false,
    gameDayOpen: false,
    // Not a practice unless a case says so (D7) — a team event keeps the attendance card.
    practicePlan: null,
    ...overrides,
  };
}

function boardInput(overrides: Partial<BoardInput> = {}): BoardInput {
  return {
    phase: 'in_season',
    anchorKind: null,
    caps: HEAD_CAPS,
    moneyStarted: true,
    ...overrides,
  };
}

describe('resolveOverviewAnchor — the collision this module exists to fix', () => {
  it('picks the season check, NOT the lull, when both predicates hold', () => {
    // The reported defect: the lull fires on `in_season && !nextEvent`; the winding-down cue fires
    // on that PLUS four more facts. Both used to render, telling one coach to add an event and to
    // close the season in two stacked cards.
    const decision = resolveOverviewAnchor(anchorInput({
      phase: 'in_season',
      hasNextEvent: false,
      seasonWindingDown: true,
    }));
    assert.equal(decision?.kind, 'season_check');
    /**
     * ⚠ **RENAMED, BECAUSE THE OLD NAME DESCRIBED SOMETHING THE PRODUCT DID NOT DO** (2026-08-18).
     * `close_season` opened the ROLLOVER sheet — the label said one thing and the button did
     * another, which is why a team that had aged out could not finish its season at all. The
     * rollover keeps the primary slot under its real name; ending a season WITHOUT starting
     * another is the answer asserted below.
     */
    assert.equal(decision?.primary, 'start_next_season');
    assert.ok(
      decision?.answers.includes('close_season_only'),
      'the aged-out team\'s only way to finish must ride beside the primary. It is quiet on '
      + 'purpose (the rarer case) but never hidden — for the coach it applies to, it is the whole '
      + 'door.',
    );
  });

  /**
   * ⚠ Both doors are the SAME power. A coach whose club manages its seasons keeps the sentence and
   * loses both — offering "just close it" to someone the server will refuse is a control that
   * exists only to say no.
   */
  it('a coach who cannot manage seasons is offered neither door', () => {
    const decision = resolveOverviewAnchor(anchorInput({
      phase: 'in_season',
      hasNextEvent: false,
      seasonWindingDown: true,
      canManageSeasons: false,
    }));
    assert.equal(decision?.kind, 'season_check');
    assert.equal(decision?.primary, null);
    assert.equal(decision?.answers.includes('close_season_only'), false);
  });

  it('the season check still offers the door the lull was offering (D2)', () => {
    const decision = resolveOverviewAnchor(anchorInput({ seasonWindingDown: true }));
    assert.ok(decision?.answers.includes('add_event'), 'suppressing the lull must not remove its door');
  });

  it('falls through to the lull when the season is NOT winding down', () => {
    const decision = resolveOverviewAnchor(anchorInput({ hasNextEvent: false, seasonWindingDown: false }));
    assert.equal(decision?.kind, 'lull');
    assert.equal(decision?.primary, 'add_event');
  });

  // ── Chunk B (P1 #12): the cold-signup welcome ─────────────────────────────
  // Same superset relation as season_check→lull: a brand-new coach IS a pre-season coach plus two
  // extra facts, so the welcome REPLACES the pre-season card rather than stacking beside it.

  it('welcomes a cold-start coach instead of opening with a task', () => {
    const decision = resolveOverviewAnchor(anchorInput({
      phase: 'preseason',
      isColdStart: true,
      hasOpenSetupStep: true,
    }));
    assert.equal(decision?.kind, 'welcome');
    assert.equal(decision?.primary, 'take_tour');
  });

  it('the welcome inherits the pre-season door it replaced (rule 2)', () => {
    const decision = resolveOverviewAnchor(anchorInput({
      phase: 'preseason',
      isColdStart: true,
      hasOpenSetupStep: true,
    }));
    assert.ok(
      decision?.answers.includes('setup_step'),
      'replacing the pre-season card must not cost the coach its door',
    );
  });

  it('offers no inherited door when there is no step this coach can complete', () => {
    // `hasOpenSetupStep` arrives capability-filtered, so a false here means an assistant who cannot
    // finish any remaining step. Offering it anyway would send them to a read-only surface.
    const decision = resolveOverviewAnchor(anchorInput({
      phase: 'preseason',
      isColdStart: true,
      hasOpenSetupStep: false,
    }));
    assert.equal(decision?.kind, 'welcome');
    assert.deepEqual(decision?.answers, []);
  });

  // THE regression that matters: `isColdStart` folds in the account-scoped tour preference, so once
  // the coach takes or skips the tour this candidate must become permanently ineligible. Without
  // this the portal would re-welcome the same coach on every single visit.
  it('never welcomes again once the tour has been taken or skipped', () => {
    const decision = resolveOverviewAnchor(anchorInput({
      phase: 'preseason',
      isColdStart: false,
      hasOpenSetupStep: true,
    }));
    assert.equal(decision?.kind, 'preseason', 'a toured coach gets their real next step, not a second welcome');
  });

  // ── Practice plans Stage 1, ruling 13 (2026-12-30): a practice can be planned before there is a roster ──
  describe('no players yet, and a practice next', () => {
    const noPlayers = (over: Partial<AnchorInput> = {}) => resolveOverviewAnchor(anchorInput({
      phase: 'preseason', hasOpenSetupStep: true, hasNextEvent: true, practicePlan: 'none', ...over,
    }));
    it('leads with "Plan this practice", and never offers attendance for nobody', () => {
      const decision = noPlayers();
      assert.equal(decision?.kind, 'next_event');
      assert.equal(decision?.primary, 'plan_practice');
      assert.ok(!decision?.answers.includes('take_attendance'));
    });
    it('a planned one offers the plan', () => assert.equal(noPlayers({ practicePlan: 'planned' })?.primary, 'open_plan'));
    it('a game next, or nothing scheduled, keeps the roster card', () => {
      assert.equal(noPlayers({ nextIsGame: true, practicePlan: null })?.kind, 'preseason');
      assert.equal(noPlayers({ hasNextEvent: false, practicePlan: null })?.kind, 'preseason');
    });
    it('a coach who cannot write plans keeps the roster card', () => {
      assert.equal(noPlayers({ caps: { ...HEAD_CAPS, scheduleManage: false } })?.kind, 'preseason');
    });
  });

  it('never displaces game day — an introduction does not outrank a game today', () => {
    // The welcome is pre-season only. A coach arriving mid-season to a live team meets their real
    // situation; showing "this is your portal" on the morning of a game would be the Chunk I
    // regression (turning the portal's highest-value moment into a prompt) in a new costume.
    const decision = resolveOverviewAnchor(anchorInput({
      phase: 'game_day',
      hasNextEvent: true,
      nextIsGame: true,
      isColdStart: true,
    }));
    assert.equal(decision?.kind, 'game_day');
  });

  it('never returns two decisions — one call, one card', () => {
    // Structural: the return type is a single decision. This asserts the ordering holds even when
    // every predicate below game day is simultaneously true.
    const decision = resolveOverviewAnchor(anchorInput({
      phase: 'game_day',
      hasNextEvent: true,
      nextIsGame: true,
      seasonWindingDown: true,
      hasOpenSetupStep: true,
    }));
    assert.equal(decision?.kind, 'game_day');
  });
});

describe('resolveOverviewAnchor — ordering', () => {
  it('game day outranks everything', () => {
    const decision = resolveOverviewAnchor(anchorInput({ phase: 'game_day', hasNextEvent: true, nextIsGame: true }));
    assert.equal(decision?.kind, 'game_day');
    assert.equal(decision?.shape, 'working');
  });

  it('a scheduled event outranks the season check', () => {
    const decision = resolveOverviewAnchor(anchorInput({
      phase: 'in_season',
      hasNextEvent: true,
      nextIsGame: true,
      seasonWindingDown: true,
    }));
    assert.equal(decision?.kind, 'next_event');
  });

  it('pre-season names the next setup step', () => {
    const decision = resolveOverviewAnchor(anchorInput({ phase: 'preseason', hasOpenSetupStep: true }));
    assert.equal(decision?.kind, 'preseason');
    assert.equal(decision?.shape, 'next_step');
    assert.equal(decision?.primary, 'setup_step');
  });

  it('returns null (board-only, D15) when nothing is actionable', () => {
    const decision = resolveOverviewAnchor(anchorInput({ phase: 'preseason', hasOpenSetupStep: false }));
    assert.equal(decision, null);
  });
});

describe('resolveOverviewAnchor — state proposes, capability disposes (D14)', () => {
  it('game day steps down to attendance when the coach has no lineup access', () => {
    const decision = resolveOverviewAnchor(anchorInput({
      phase: 'game_day',
      hasNextEvent: true,
      nextIsGame: true,
      caps: caps({ lineups: false }),
    }));
    assert.equal(decision?.kind, 'game_day', 'the card must NOT yield — the game still matters');
    assert.equal(decision?.primary, 'take_attendance');
  });

  it('game day steps down to informational when the coach has neither lineups nor attendance', () => {
    const decision = resolveOverviewAnchor(anchorInput({
      phase: 'game_day',
      hasNextEvent: true,
      nextIsGame: true,
      caps: caps({ lineups: false, attendance: false }),
    }));
    assert.equal(decision?.kind, 'game_day');
    assert.equal(decision?.primary, 'open_schedule');
  });

  it('an event card with no completable action at all renders informationally, never disabled', () => {
    const decision = resolveOverviewAnchor(anchorInput({
      phase: 'game_day',
      hasNextEvent: true,
      nextIsGame: true,
      // schedule false would normally suppress the whole family; forced here to prove the shape.
      caps: caps({ lineups: false, attendance: false }), canManageSeasons: false,
    }));
    assert.notEqual(decision, null);
    assert.equal(decision?.primary, 'open_schedule');
  });

  it('the season check keeps its sentence and drops its button for a coach who cannot close', () => {
    const decision = resolveOverviewAnchor(anchorInput({
      seasonWindingDown: true,
      canManageSeasons: false,
    }));
    assert.equal(decision?.kind, 'season_check');
    assert.equal(decision?.primary, null, 'never a disabled button');
    assert.ok(decision?.answers.includes('got_it'));
    assert.ok(!decision?.answers.includes('not_yet'));
  });

  it('the lull YIELDS for a coach without schedule access', () => {
    // Without schedule access there is no event data at all, so "Nothing on your schedule" would be
    // a confident wrong answer rather than a fact.
    const decision = resolveOverviewAnchor(anchorInput({
      phase: 'in_season',
      hasNextEvent: false,
      caps: caps({ schedule: false }),
    }));
    assert.equal(decision, null);
  });

  it('a non-game event offers attendance, never a lineup', () => {
    const decision = resolveOverviewAnchor(anchorInput({
      phase: 'in_season',
      hasNextEvent: true,
      nextIsGame: false,
    }));
    assert.equal(decision?.kind, 'next_event');
    assert.equal(decision?.primary, 'take_attendance');
  });
});

/**
 * ── The card must not ask for work it has already reported as done (owner 2026-08-12) ─────────
 *
 * THE REPORTED DEFECT, verbatim: the game-day card showed "✓ Lineup ready" and a "Build lineup"
 * button at the same time, with "Take attendance" offered beside a "10 of 12 in" headcount. The
 * primary was chosen from CAPABILITY alone and never from PROGRESS, while the readiness strip
 * beside it read the real state — so the two could only agree by coincidence.
 *
 * These cases pin the second question (is it still undone?) without loosening the first
 * (can this coach do it?) — the failure mode of a fix like this is quietly offering an action to
 * someone who cannot complete it, so every case below re-checks the capability side too.
 */
describe('resolveOverviewAnchor — the button is the first thing NOT DONE', () => {
  function gameDay(overrides: Partial<AnchorInput> = {}) {
    return resolveOverviewAnchor(anchorInput({
      phase: 'game_day', hasNextEvent: true, nextIsGame: true, ...overrides,
    }));
  }

  it('never offers "build lineup" once the lineup is set', () => {
    // The exact screen that was reported.
    const decision = gameDay({ lineupReady: true, attendanceTaken: true });
    assert.notEqual(decision?.primary, 'build_lineup');
  });

  it('never offers "take attendance" once attendance is taken', () => {
    const decision = gameDay({ lineupReady: true, attendanceTaken: true });
    assert.notEqual(decision?.primary, 'take_attendance');
    assert.ok(!decision?.answers.includes('take_attendance'), 'nor as a text answer');
  });

  it('steps to attendance when the lineup is done but attendance is not', () => {
    const decision = gameDay({ lineupReady: true, attendanceTaken: false });
    assert.equal(decision?.primary, 'take_attendance');
  });

  it('still asks for the lineup when attendance is done but the lineup is not', () => {
    const decision = gameDay({ lineupReady: false, attendanceTaken: true });
    assert.equal(decision?.primary, 'build_lineup');
  });

  it('treats a lineup read that has not landed as NOT ready — never claims done on unknown', () => {
    // `null` is "still loading". Offering work that turns out to be finished is recoverable;
    // telling a coach they are ready when nobody knows is not.
    const decision = gameDay({ lineupReady: null, attendanceTaken: true });
    assert.equal(decision?.primary, 'build_lineup');
  });

  it('opens the game-day console once nothing is outstanding AND the live window is open', () => {
    const decision = gameDay({ lineupReady: true, attendanceTaken: true, gameDayOpen: true });
    assert.equal(decision?.primary, 'open_game_day');
  });

  it('goes quiet — no button — when everything is done but the window has not opened', () => {
    // The console at that URL is a read-only recap of a game that has not happened. A button that
    // does nothing the coach wanted is worse than no button; the chips still carry the state.
    const decision = gameDay({ lineupReady: true, attendanceTaken: true, gameDayOpen: false });
    assert.equal(decision?.kind, 'game_day', 'the card itself must stay — the game still matters');
    assert.equal(decision?.primary, null);
  });

  it('does not offer the console while there is still prep outstanding', () => {
    // Window open at 3:50pm with no lineup: the outstanding work outranks the console, and the
    // masthead already carries a game-day door of its own.
    const decision = gameDay({ lineupReady: false, attendanceTaken: true, gameDayOpen: true });
    assert.equal(decision?.primary, 'build_lineup');
  });

  it('never offers the console to a coach who cannot see the schedule', () => {
    const decision = gameDay({
      lineupReady: true, attendanceTaken: true, gameDayOpen: true,
      caps: caps({ schedule: false, lineups: false, attendance: false }),
    });
    assert.notEqual(decision?.primary, 'open_game_day');
  });

  it('a coach with no prep grants at all keeps the schedule door, never a dead end', () => {
    // They have no chips either, so silence would leave the card with nothing to touch.
    const decision = gameDay({
      lineupReady: true, attendanceTaken: true,
      caps: caps({ lineups: false, attendance: false }),
    });
    assert.equal(decision?.primary, 'open_schedule');
  });

  it('a lineup-less coach is asked for attendance, and never for the lineup, however set it is', () => {
    // D14 still first: progress narrows what is offered, it never widens it.
    const outstanding = gameDay({ lineupReady: false, attendanceTaken: false, caps: caps({ lineups: false }) });
    assert.equal(outstanding?.primary, 'take_attendance');
    const done = gameDay({ lineupReady: false, attendanceTaken: true, caps: caps({ lineups: false }) });
    assert.equal(done?.primary, null, 'their own work is finished — the lineup is not theirs to do');
  });

  it('stops offering attendance on a TEAM EVENT once it is taken', () => {
    const outstanding = resolveOverviewAnchor(anchorInput({
      phase: 'in_season', hasNextEvent: true, nextIsGame: false, attendanceTaken: false,
    }));
    assert.equal(outstanding?.primary, 'take_attendance');
    const done = resolveOverviewAnchor(anchorInput({
      phase: 'in_season', hasNextEvent: true, nextIsGame: false, attendanceTaken: true,
    }));
    assert.equal(done?.primary, 'open_schedule');
  });

  /**
   * D7 (practices re-evaluation stage 0, 2026-09-14): a PRACTICE's card follows the practice's
   * state instead of always offering attendance — the plan is the preparation. Attendance, while
   * outstanding, is the quiet answer beside the schedule door, where it sits for a game.
   */
  describe('a practice follows its plan state (D7)', () => {
    const practice = (o: Partial<AnchorInput>) => resolveOverviewAnchor(anchorInput({
      phase: 'in_season', hasNextEvent: true, nextIsGame: false, ...o,
    }));
    it('no plan → Plan this practice, attendance and the schedule as the quiet answers', () => {
      const d = practice({ practicePlan: 'none', attendanceTaken: false });
      assert.equal(d?.primary, 'plan_practice');
      assert.deepEqual(d?.answers, ['take_attendance', 'open_schedule']);
    });
    it('plan set → Open the plan, with Run practice as the quiet door on ANY day; attendance drops out once taken', () => {
      const d = practice({ practicePlan: 'planned', attendanceTaken: false });
      assert.equal(d?.primary, 'open_plan');
      assert.deepEqual(d?.answers, ['run_practice', 'take_attendance', 'open_schedule']);
      const taken = practice({ practicePlan: 'planned', attendanceTaken: true });
      assert.equal(taken?.primary, 'open_plan');
      assert.deepEqual(taken?.answers, ['run_practice', 'open_schedule']);
    });
    it('on the day → Run practice is the one thing (the day decides the weight, never the door)', () => {
      assert.equal(practice({ practicePlan: 'run' })?.primary, 'run_practice');
    });
    it('a coach who cannot write plans keeps the attendance card for an unplanned practice', () => {
      // Every event card already needs Schedule: View + edit to render at all, so this is the
      // resolver's own honesty rather than a reachable screen today — but a gate that is not
      // asserted is a gate that drifts.
      const d = practice({ practicePlan: 'none', caps: caps({ scheduleManage: false }) });
      assert.notEqual(d?.primary, 'plan_practice');
    });
    it('a game is untouched — a plan state never reaches a game', () => {
      const d = resolveOverviewAnchor(anchorInput({
        phase: 'in_season', hasNextEvent: true, nextIsGame: true, practicePlan: 'none', lineupReady: false,
      }));
      assert.equal(d?.primary, 'build_lineup');
    });
  });

  it('offers no text answers on a game card — the chip row carries them', () => {
    // A text link beside a chip saying the same thing is the duplication this pass removed,
    // re-created one row lower.
    for (const state of [
      { lineupReady: null, attendanceTaken: false },
      { lineupReady: false, attendanceTaken: true },
      { lineupReady: true, attendanceTaken: true, gameDayOpen: true },
    ]) {
      assert.deepEqual(gameDay(state)?.answers, [], JSON.stringify(state));
    }
  });
});

describe('resolveBoard — the fixed set', () => {
  it('a head coach with money underway gets the money pair', () => {
    const { slots } = resolveBoard(boardInput());
    assert.equal(slots.length, BOARD_SLOT_COUNT);
    assert.ok(slots.includes('dues'));
    assert.ok(slots.includes('budget'));
    assert.ok(!slots.includes('attendance'));
  });

  it('a coach without money access gets the coaching pair instead of a thinner board (D13)', () => {
    const { slots } = resolveBoard(boardInput({ caps: caps({ money: 'off' }) }));
    assert.equal(slots.length, BOARD_SLOT_COUNT, 'the board must not shrink');
    assert.ok(slots.includes('attendance'));
    assert.ok(slots.includes('playingTime'));
    assert.ok(!slots.includes('dues'));
    assert.ok(!slots.includes('budget'));
  });

  it('playing time falls back to development without lineup access', () => {
    const { slots } = resolveBoard(boardInput({
      caps: caps({ money: 'off', lineups: false }),
    }));
    assert.ok(slots.includes('development'));
    assert.ok(!slots.includes('playingTime'));
  });

  it('falls to a shorter board rather than inventing a tile', () => {
    const { slots } = resolveBoard(boardInput({
      // ⚠ A1 (2026-08-03): must be an ASSISTANT holding nothing. This case used to reach a short
      // board via `roster: 'off'` on the head-coach baseline — but a head coach always has record
      // access, so the old override was proving less than it looked like it was.
      // `development` too (2026-09-12): the Development grant is the eighth record duty, so an
      // assistant "holding nothing" must not hold it either.
      caps: caps({
        isHeadCoach: false, money: 'off', documents: 'off',
        lineups: false, attendance: false, notes: false, tryouts: false, development: false,
      }),
    }));
    assert.ok(slots.length < BOARD_SLOT_COUNT);
    assert.ok(!slots.includes('roster'));
    assert.ok(!slots.includes('attendance'));
  });

  it('a read-only money coach still gets the money pair (reading is not doing)', () => {
    const { slots } = resolveBoard(boardInput({ caps: caps({ money: 'read' }) }));
    assert.ok(slots.includes('dues'));
    assert.ok(slots.includes('budget'));
  });
});

describe('resolveBoard — D16, the money pair collapses while wholly empty', () => {
  it('collapses to one setup tile and promotes a coaching tile', () => {
    const { slots } = resolveBoard(boardInput({ moneyStarted: false }));
    assert.ok(slots.includes('moneySetup'));
    assert.ok(!slots.includes('dues'));
    assert.ok(!slots.includes('budget'));
    assert.ok(slots.includes('attendance'), 'the freed slot fills rather than sitting empty');
    assert.equal(slots.length, BOARD_SLOT_COUNT, 'a brand-new coach still gets a full board');
  });

  it('restores the pair the moment money is underway', () => {
    const { slots } = resolveBoard(boardInput({ moneyStarted: true }));
    assert.ok(!slots.includes('moneySetup'));
    assert.ok(slots.includes('dues'));
  });

  it('does not apply to a coach with no money access at all', () => {
    const { slots } = resolveBoard(boardInput({
      moneyStarted: false,
      caps: caps({ money: 'off' }),
    }));
    assert.ok(!slots.includes('moneySetup'), 'a coach who cannot see money is not asked to set it up');
  });
});

describe('resolveBoard — the anchor subject drops out (D3)', () => {
  it('the schedule slot reports this week when the anchor is already about what is next', () => {
    for (const anchorKind of ['game_day', 'next_event'] as const) {
      const { slots, scheduleFace } = resolveBoard(boardInput({ anchorKind }));
      assert.equal(scheduleFace, 'thisWeek', `${anchorKind} must not have its subject repeated`);
      assert.ok(slots.includes('schedule'), 'the slot is reused, never emptied');
    }
  });

  it('the schedule slot reports next up otherwise', () => {
    for (const anchorKind of ['season_check', 'lull', 'preseason', null] as const) {
      const { scheduleFace } = resolveBoard(boardInput({ anchorKind }));
      assert.equal(scheduleFace, 'nextUp');
    }
  });
});

describe('resolveBoard — spatial memory', () => {
  it('every phase returns the same SET, only a different order', () => {
    const phases = ['preseason', 'in_season', 'game_day', 'result'] as const;
    const sets = phases.map(phase => [...resolveBoard(boardInput({ phase })).slots].sort().join(','));
    assert.equal(new Set(sets).size, 1, 'the tile set must not vary by phase — only the order may');
  });

  it('orders differ between game day and an in-season lull', () => {
    const gameDay = resolveBoard(boardInput({ phase: 'game_day' })).slots.join(',');
    const inSeason = resolveBoard(boardInput({ phase: 'in_season' })).slots.join(',');
    assert.notEqual(gameDay, inSeason);
  });

  it('never exceeds six tiles in any capability combination', () => {
    const moneyOptions = ['off', 'read', 'write'] as const;
    for (const money of moneyOptions) {
      for (const moneyStarted of [true, false]) {
        for (const lineups of [true, false]) {
          for (const attendance of [true, false]) {
            const { slots } = resolveBoard(boardInput({
              moneyStarted,
              caps: caps({ money, lineups, attendance }),
            }));
            assert.ok(slots.length <= BOARD_SLOT_COUNT, `${money}/${moneyStarted}/${lineups}/${attendance} produced ${slots.length}`);
            assert.equal(new Set(slots).size, slots.length, 'no tile may appear twice');
          }
        }
      }
    }
  });
});

describe('summariseAttendance — earned-it thresholds', () => {
  it('counts games AND practices toward the team share', () => {
    const summary = summariseAttendance([attendanceRow(4, 5, 3, 5)]);
    assert.equal(summary.sessions, 10);
    assert.equal(summary.share, 0.7);
  });

  it('reports no verdict until the season has enough recorded sessions', () => {
    const summary = summariseAttendance([attendanceRow(1, 2)]);
    assert.equal(summary.share, null, 'a verdict from two sessions is not a verdict');
    assert.equal(summary.lowCount, 0);
  });

  it('flags players below 70% once THEY have enough sessions', () => {
    const summary = summariseAttendance([
      attendanceRow(10, 10),
      attendanceRow(5, 10),   // 50% over ten sessions — genuinely slipping
    ]);
    assert.equal(summary.lowCount, 1);
  });

  it('does not flag a player who has barely any recorded sessions', () => {
    const summary = summariseAttendance([
      attendanceRow(10, 10),
      attendanceRow(0, 2),    // a new player, not a slipping one
    ]);
    assert.equal(summary.lowCount, 0);
  });

  it('handles an empty roster without dividing by zero', () => {
    const summary = summariseAttendance([]);
    assert.equal(summary.share, null);
    assert.equal(summary.sessions, 0);
  });
});

describe('summarisePlayingTime — earned-it thresholds', () => {
  const even = [
    { fieldInnings: 12, benchInnings: 6 },
    { fieldInnings: 12, benchInnings: 6 },
    { fieldInnings: 11, benchInnings: 7 },
  ];

  it('reports no verdict below three games with a lineup', () => {
    assert.equal(summarisePlayingTime(even, 2).verdict, 'insufficient');
  });

  it('reports no verdict when only one player has played', () => {
    assert.equal(summarisePlayingTime([{ fieldInnings: 10, benchInnings: 2 }], 10).verdict, 'insufficient');
  });

  it('calls a balanced season even', () => {
    const summary = summarisePlayingTime(even, 10);
    assert.equal(summary.verdict, 'even');
    assert.equal(summary.belowCount, 0);
  });

  it('names players sitting well below the team average', () => {
    const summary = summarisePlayingTime([
      { fieldInnings: 18, benchInnings: 0 },
      { fieldInnings: 18, benchInnings: 0 },
      { fieldInnings: 18, benchInnings: 0 },
      { fieldInnings: 4, benchInnings: 14 },
    ], 10);
    assert.equal(summary.verdict, 'uneven');
    assert.equal(summary.belowCount, 1);
  });

  it('measures SHARE, not raw innings — a player who missed games is not treated as benched', () => {
    // Three players dressed for every game, one dressed for a single game but played all of it.
    const summary = summarisePlayingTime([
      { fieldInnings: 12, benchInnings: 6 },
      { fieldInnings: 12, benchInnings: 6 },
      { fieldInnings: 12, benchInnings: 6 },
      { fieldInnings: 2, benchInnings: 1 },   // same 2/3 share, far fewer innings
    ], 10);
    assert.equal(summary.verdict, 'even');
  });
});

describe('resolveCoachingPair — the fetch gate and the board cannot disagree', () => {
  // The Attendance and Playing-time tiles are the only ones backed by their own request. If the
  // page decided eligibility separately from the board, an established coach would pay two HTTP
  // round trips on every Overview load for tiles that are never drawn. One function answers both.
  it('every tile the board shows from the pair is one the pair function returned', () => {
    const moneyOptions = ['off', 'read', 'write'] as const;
    for (const money of moneyOptions) {
      for (const moneyStarted of [true, false]) {
        for (const lineups of [true, false]) {
          for (const attendance of [true, false]) {
            for (const notes of [true, false]) {
              const c = caps({ money, lineups, attendance, notes });
              const pair = resolveCoachingPair(c);
              const { slots } = resolveBoard(boardInput({ caps: c, moneyStarted }));
              for (const key of ['attendance', 'playingTime', 'development'] as const) {
                if (slots.includes(key)) {
                  assert.ok(pair.includes(key), `board drew ${key} but the fetch gate would have skipped it`);
                }
              }
            }
          }
        }
      }
    }
  });

  it('offers attendance and playing time to a fully-capable coach', () => {
    assert.deepEqual(resolveCoachingPair(caps()), ['attendance', 'playingTime']);
  });

  it('falls back to development, then to nothing, as access narrows', () => {
    assert.deepEqual(resolveCoachingPair(caps({ lineups: false })), ['attendance', 'development']);
    assert.deepEqual(
      resolveCoachingPair(caps({ lineups: false, attendance: false, notes: false, documents: 'off' })),
      [],
    );
  });

  it('respects the shared nav gate — the attendance tile needs the attendance duty', () => {
    // A1 (2026-08-03): this used to assert that attendance ALSO needed roster visibility, because
    // the route gated on it. One grant answers both now, so the tile can no longer 403 when tapped.
    assert.ok(!resolveCoachingPair(caps({ attendance: false })).includes('attendance'));
  });
});

describe('resolveBoard — the money signal is not guessed (review finding)', () => {
  it('claims NO tile for slots 5-6 until the money signal has landed', () => {
    // Guessing either way made two tiles change identity after first paint — label, icon and
    // destination all moving — which is exactly the reshuffle the fixed-set rule forbids.
    const { slots, pendingSlots } = resolveBoard(boardInput({ moneyStarted: null }));
    assert.equal(pendingSlots, 2, 'the two undecided slots are held, not filled with a guess');
    assert.ok(!slots.includes('dues'));
    assert.ok(!slots.includes('budget'));
    assert.ok(!slots.includes('moneySetup'));
    assert.equal(slots.length + pendingSlots, BOARD_SLOT_COUNT, 'the board still holds six places');
  });

  it('a coach with no money access never waits — their pair has no unknown', () => {
    const { slots, pendingSlots } = resolveBoard(boardInput({
      moneyStarted: null,
      caps: caps({ money: 'off' }),
    }));
    assert.equal(pendingSlots, 0);
    assert.ok(slots.includes('attendance'));
  });
});

describe('resolveCoachingTilesShown — the fetch gate matches the board EXACTLY (review finding)', () => {
  // The earlier gate used the full eligible pair, so a coach with money-access-but-not-started
  // fetched Development for a slot the board never gave it — a wasted request on the landing page.
  it('never fetches for a tile the board does not draw, in any combination', () => {
    for (const money of ['off', 'read', 'write'] as const) {
      for (const moneyStarted of [true, false, null]) {
        for (const lineups of [true, false]) {
          for (const attendance of [true, false]) {
            for (const notes of [true, false]) {
              const c = caps({ money, lineups, attendance, notes });
              const shown = resolveCoachingTilesShown(c, moneyStarted);
              const { slots } = resolveBoard(boardInput({ caps: c, moneyStarted }));
              const drawn = slots.filter(s => s === 'attendance' || s === 'playingTime' || s === 'development');
              // Both directions: nothing drawn without a fetch, nothing fetched without a tile.
              assert.deepEqual(
                [...drawn].sort(), [...shown].sort(),
                `money=${money} started=${moneyStarted} lineups=${lineups} attendance=${attendance} notes=${notes}`,
              );
            }
          }
        }
      }
    }
  });

  it('a collapsed money pair frees exactly ONE slot, so only one coaching read is needed', () => {
    const c = caps({ money: 'write', lineups: false });
    const shown = resolveCoachingTilesShown(c, false);
    assert.equal(shown.length, 1);
    assert.equal(shown[0], 'attendance');
    assert.ok(!shown.includes('development'), 'development would have been a wasted request');
  });

  it('fetches nothing while the money signal is unknown', () => {
    assert.deepEqual(resolveCoachingTilesShown(caps(), null), []);
  });
});

describe('resolveCoachingPair — a tile is only offered when its NUMBER is real (review finding)', () => {
  it('does not offer Development to a coach whose goals are redacted', () => {
    // The Development SECTION is visible on record access (measurables ride it), but this tile's
    // value is a goal count and goals are notes-gated — the route redacts them. Offering the tile
    // would print a confident "No goals yet" at someone not cleared to see them.
    const rosterOnly = caps({ lineups: false, notes: false });
    assert.ok(!resolveCoachingPair(rosterOnly).includes('development'));
  });

  it('offers Development to a coach who can actually see goals', () => {
    assert.ok(resolveCoachingPair(caps({ lineups: false, notes: true })).includes('development'));
  });

  /**
   * ⚠ Re-evaluation stage 0, D5 (2026-09-14): Skills & goals opens with the Development grant and
   * with nothing else — an assistant with notes but no grant reaches the not-granted block. A tile
   * is a door; it must not be offered to a coach the door refuses (/review, the same day).
   */
  it('does not offer Development to a notes-only assistant the Skills & goals door refuses', () => {
    const notesOnly = caps({ isHeadCoach: false, lineups: false, notes: true, development: false });
    assert.ok(!resolveCoachingPair(notesOnly).includes('development'));
    assert.ok(resolveCoachingPair(caps({ isHeadCoach: false, lineups: false, notes: true, development: true })).includes('development'));
  });
});

describe('resolveOverviewAnchor — the lull keeps its tournament door (review finding)', () => {
  it('offers View tournaments when a registered tournament is what keeps the season alive', () => {
    const decision = resolveOverviewAnchor(anchorInput({
      phase: 'in_season',
      hasNextEvent: false,
      hasUpcomingTournament: true,
    }));
    assert.equal(decision?.kind, 'lull');
    assert.ok(decision?.answers.includes('view_tournaments'));
  });

  it('offers no such door when there is no tournament', () => {
    const decision = resolveOverviewAnchor(anchorInput({ phase: 'in_season', hasNextEvent: false }));
    assert.deepEqual(decision?.answers, []);
  });
});

/**
 * ═══ THE OVERVIEW'S NEXT EVENT — the first whose WINDOW has not closed (practices re-evaluation
 * stage 6, owner ruling R7, 2026-09-18) ═══
 *
 * "Next" used to be "the first start still ahead", so twenty minutes into tonight's practice the
 * card looked past it to next week ("In 7 days") while the Practice plans card one click away read
 * "Today · Run practice" from the run window. The pick now reads the two windows every door reads —
 * the practice's run window and the game's console window — and nothing of its own.
 */
describe('nextOpenEvent (R7) — a practice in its run window is the card; a game in its; else the next start', () => {
  const NOW = Date.parse('2026-09-17T21:35:00-04:00');
  const H = 60 * 60 * 1000;
  const at = (offsetMs: number) => new Date(NOW + offsetMs).toISOString();
  const practice = (id: string, start: number, end: number | null = null) =>
    ({ id, eventType: 'practice', status: 'scheduled', startsAt: at(start), endsAt: end == null ? null : at(end), arrivalTime: null });
  const game = (id: string, start: number, end: number | null = null) =>
    ({ id, eventType: 'league_game', status: 'scheduled', startsAt: at(start), endsAt: end == null ? null : at(end), arrivalTime: null });
  const teamEvent = (id: string, start: number) =>
    ({ id, eventType: 'other', status: 'scheduled', startsAt: at(start), endsAt: null, arrivalTime: null });

  it('tonight\'s practice, twenty minutes in, is the next event — not next week\'s', () => {
    const tonight = practice('tonight', -20 * 60_000, 70 * 60_000);
    const nextWeek = practice('next-week', 7 * 24 * H);
    assert.equal(nextOpenEvent([nextWeek, tonight], NOW)?.id, 'tonight');
  });
  it('a practice stays the card through the three hours after its end, then gives way', () => {
    const tonight = practice('tonight', -2 * H, -0.5 * H);
    const nextWeek = practice('next-week', 7 * 24 * H);
    assert.equal(nextOpenEvent([tonight, nextWeek], NOW)?.id, 'tonight', 'ended half an hour ago — the write-up window');
    assert.equal(nextOpenEvent([tonight, nextWeek], NOW + 2.5 * H)?.id, 'tonight', 'the window\'s last instant');
    assert.equal(nextOpenEvent([tonight, nextWeek], NOW + 2.5 * H + 1000)?.id, 'next-week', 'shut — the record; next week is next');
  });
  it('a game in progress is next through the console\'s own window — the named blast radius', () => {
    const today = game('today', -1 * H, 1 * H);
    const saturday = game('saturday', 3 * 24 * H);
    assert.equal(nextOpenEvent([saturday, today], NOW)?.id, 'today');
    assert.equal(nextOpenEvent([saturday, today], NOW + 4 * H + 1000)?.id, 'saturday', 'three hours after the end the console shuts');
  });
  it('two open windows: the most recently STARTED wins — a tournament day\'s second game, not the lingering first (/review)', () => {
    // 9–10 a.m. lingers until 1 p.m.; 11–12 is on at 11:30.
    const first = game('first', -2.5 * H, -1.5 * H);
    const second = game('second', -0.5 * H, 0.5 * H);
    assert.equal(nextOpenEvent([first, second], NOW)?.id, 'second');
    // The fixture's evening: a 7:20 game and a 7:30 practice — the practice started last.
    const gameFirst = game('game', -80 * 60_000, 40 * 60_000);
    const practiceAfter = practice('practice', -70 * 60_000, 20 * 60_000);
    assert.equal(nextOpenEvent([gameFirst, practiceAfter], NOW)?.id, 'practice');
    // A started event beats one still to start even when the upcoming one's window is open.
    const lingering = practice('lingering', -4 * H, -2 * H);
    const inAnHour = game('in-an-hour', 1 * H, 3 * H);
    assert.equal(nextOpenEvent([inAnHour, lingering], NOW)?.id, 'lingering');
    assert.equal(nextOpenEvent([inAnHour, lingering], NOW + 1 * H + 1000)?.id, 'in-an-hour', 'and yields once the game starts');
  });
  it('anything else is next only while its start is ahead; the earliest start wins', () => {
    const past = teamEvent('past', -1 * H);
    const later = teamEvent('later', 5 * H);
    const soon = teamEvent('soon', 2 * H);
    assert.equal(nextOpenEvent([later, past, soon], NOW)?.id, 'soon');
  });
  it('a cancelled event is never next, even inside its window; nothing ahead is null', () => {
    const cancelled = { ...practice('c', -20 * 60_000, 70 * 60_000), status: 'cancelled' };
    assert.equal(nextOpenEvent([cancelled], NOW), null);
    assert.equal(nextOpenEvent([practice('old', -2 * 24 * H, -2 * 24 * H + H)], NOW), null);
    assert.equal(nextOpenEvent([], NOW), null);
  });
  it('the pick reads the run window\'s edges exactly — a practice with no end is next until three hours after its START', () => {
    const noEnd = practice('no-end', -3 * H);
    const later = practice('later', 2 * 24 * H);
    assert.equal(nextOpenEvent([later, noEnd], NOW)?.id, 'no-end');
    assert.equal(nextOpenEvent([later, noEnd], NOW + 1000)?.id, 'later');
    assert.equal(eventWindowOpen(noEnd, NOW), isInRunWindow(noEnd.startsAt, NOW, noEnd.endsAt), 'the same predicate, not a copy');
  });
});

describe('tournamentIsNextUp — a far-off tournament is not "next up" (owner ruling 2026-11-15)', () => {
  it('a tournament on today, or live, counts', () => {
    assert.equal(tournamentIsNextUp(null, true, '2026-11-15'), true);
    assert.equal(tournamentIsNextUp('2026-11-15', false, '2026-11-15'), true);
  });
  it('counts up to the horizon, and not a day past it', () => {
    assert.equal(TOURNAMENT_NEXT_UP_HORIZON_DAYS, 30);
    assert.equal(tournamentIsNextUp('2026-12-15', false, '2026-11-15'), true, '30 days out');
    assert.equal(tournamentIsNextUp('2026-12-16', false, '2026-11-15'), false, '31 days out');
  });
  it('July 2 on November 15 does not count', () => {
    assert.equal(tournamentIsNextUp('2027-07-02', false, '2026-11-15'), false);
  });
  it('no tournament does not count', () => {
    assert.equal(tournamentIsNextUp(null, false, '2026-11-15'), false);
    assert.equal(tournamentIsNextUp(undefined, false, '2026-11-15'), false);
  });
  it('a far tournament gives the lull no tournament door (the card is not ABOUT it)', () => {
    const near = tournamentIsNextUp('2027-07-02', false, '2026-11-15');
    const d = resolveOverviewAnchor(anchorInput({ phase: 'in_season', hasNextEvent: false, hasUpcomingTournament: near }));
    assert.equal(d?.kind, 'lull');
    assert.deepEqual(d?.answers, []);
  });
});

describe('deriveRepPhase with a far-off tournament (owner ruling 2026-11-15)', () => {
  const base = { programYearStatus: 'active', rosterCount: 12, nextEvent: null, nextEventDays: null } as const;
  it('a team that has played stays in season whether or not a distant tournament is registered', () => {
    const far = tournamentIsNextUp('2027-07-02', false, '2026-11-15');
    assert.equal(deriveRepPhase({ ...base, hasFinalizedGame: true, hasUpcomingTournament: far }), 'in_season');
  });
  it('a near tournament keeps a team with no results in season; a distant one does not (a brand-new team reads as pre-season)', () => {
    const near = tournamentIsNextUp('2026-12-01', false, '2026-11-15');
    const far = tournamentIsNextUp('2027-07-02', false, '2026-11-15');
    assert.equal(deriveRepPhase({ ...base, hasFinalizedGame: false, hasUpcomingTournament: near }), 'in_season');
    assert.equal(deriveRepPhase({ ...base, hasFinalizedGame: false, hasUpcomingTournament: far }), 'preseason');
  });
});
