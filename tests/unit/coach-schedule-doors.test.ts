import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ASSISTANT_DEFAULTS,
  HELPER_PRESET,
  canManageAwards,
  resolveCoachCapabilities,
  sanitizeAssistantGrants,
  type AssistantCapabilityGrants,
  type CoachCapabilities,
} from '../../lib/coach-capabilities.ts';
import { scheduleDrawerDoors, type ScheduleDrawerEvent } from '../../lib/coach-schedule-doors.ts';

/**
 * The schedule's event panel shows a door only to a coach whose grants open it — the rule the
 * staff access review (2026-09-10) found the panel breaking on eight controls at once. These pin
 * the answer per persona so a future control added to the panel has a place to be asserted.
 */

const assistant = (grants?: AssistantCapabilityGrants): CoachCapabilities =>
  resolveCoachCapabilities('assistant_coach', grants);
const helper = () => assistant(HELPER_PRESET);
const head = () => resolveCoachCapabilities('head_coach');
const treasurer = () => assistant(sanitizeAssistantGrants({
  money: 'write', schedule: true, scheduleManage: false, attendance: false, lineups: false,
  staffChat: false, documents: 'off', rosterPii: false, notes: false, announcementsSend: false, tryouts: false,
}));

const game: ScheduleDrawerEvent = { isGame: true, isLineupEvent: true, hasOpponent: true, scoutingAvailable: true };
const tbdGame: ScheduleDrawerEvent = { ...game, hasOpponent: false };
const practice: ScheduleDrawerEvent = { isGame: false, isLineupEvent: false, hasOpponent: false, scoutingAvailable: true };

describe('a helper on a game meets the Scouting tab and nothing else', () => {
  it('holds no tab, no score form, no award button and no lineup door', () => {
    const d = scheduleDrawerDoors(helper(), game);
    assert.equal(d.attendanceTab, false);
    assert.equal(d.lineupTab, false);
    assert.equal(d.scoreForm, false);
    assert.equal(d.awards, false);
    assert.equal(d.editEvent, false);
    // The bench observes — open to every schedule-holder by ruling (2026-08-04).
    assert.equal(d.scoutingTab, true);
  });

  it('meets NO tab on a game with no named opponent — a TBD slot is never a dead end', () => {
    const d = scheduleDrawerDoors(helper(), tbdGame);
    assert.equal(d.scoutingTab, false);
    // Photos is the one door a helper keeps: "Send photos to the club" is on for every kind of staff (W2, Club Website
    // Stage 3), and a game's photos need no opponent.
    const { photos, ...rest } = d;
    assert.equal(photos, true);
    assert.equal(Object.values(rest).some(Boolean), false);
  });
});

describe('a game’s Photos door (Club Website Stage 3, 3D) rides the photo routes’ own gate', () => {
  it('opens on a game for a coach who holds "Send photos to the club", never on a practice', () => {
    assert.equal(scheduleDrawerDoors(assistant(), game).photos, true);
    assert.equal(scheduleDrawerDoors(assistant(), practice).photos, false);
  });
  it('closes when the head coach turned the switch off for them, and while capabilities load', () => {
    assert.equal(scheduleDrawerDoors(resolveCoachCapabilities('assistant_coach', { sendPhotos: false }), game).photos, false);
    assert.equal(scheduleDrawerDoors(null, game).photos, false);
  });
});

describe('a default assistant keeps every door they had', () => {
  it('has both tabs, the score form, awards and editing', () => {
    const d = scheduleDrawerDoors(assistant(), game);
    assert.equal(d.attendanceTab, true);
    assert.equal(d.lineupTab, true);
    assert.equal(d.scoutingTab, true);
    assert.equal(d.scoreForm, true);
    assert.equal(d.awards, true);
    assert.equal(d.editEvent, true);
    // Sending announcements is off by default until the head coach grants it.
    assert.equal(ASSISTANT_DEFAULTS.announcementsSend, false);
  });

  it('has no lineup tab on a practice, whatever they hold', () => {
    const d = scheduleDrawerDoors(assistant(), practice);
    assert.equal(d.lineupTab, false);
    assert.equal(d.scoreForm, false);
    assert.equal(d.attendanceTab, true);
  });

  /** Awards at any event (owner, 2026-09-25): the door is PERMISSION on every kind of event —
   *  whether this practice can carry one yet (started, not cancelled) is `awardUnlockState`,
   *  the event's state, and is pinned in rep-award-occasion.test.ts. */
  it('holds the awards door on a practice exactly as on a game', () => {
    assert.equal(scheduleDrawerDoors(assistant(), practice).awards, true);
    assert.equal(scheduleDrawerDoors(assistant(), practice).awards, scheduleDrawerDoors(assistant(), game).awards);
    assert.equal(scheduleDrawerDoors(helper(), practice).awards, false, 'a helper cannot give awards anywhere');
  });
});

describe('a money-only treasurer reads the panel and changes the schedule nowhere on it', () => {
  it('sees no schedule write door', () => {
    const d = scheduleDrawerDoors(treasurer(), game);
    assert.equal(d.attendanceTab, false);
    assert.equal(d.lineupTab, false);
    assert.equal(d.scoreForm, false);
    assert.equal(d.editEvent, false);
    assert.equal(d.scoutingTab, true);
    // ⚠ Awards MIRROR the API's own rule (`canManageAwards`), and since Coach Awards and Goals
    // Stage 2 (defect 1, 2026-12-07) that rule is a NON-money duty — the Insights door's own — so a
    // money-only treasurer no longer gives awards from the schedule.
    assert.equal(d.awards, canManageAwards(treasurer()));
    assert.equal(d.awards, false);
  });
});

describe('the panel fails closed and a head coach is never narrowed', () => {
  it('shows nothing while capabilities are still loading', () => {
    for (const caps of [undefined, null]) {
      const d = scheduleDrawerDoors(caps, game);
      assert.equal(Object.values(d).some(Boolean), false, 'no door may flash before the grants arrive');
    }
  });

  it('opens every door for a head coach on a game', () => {
    const d = scheduleDrawerDoors(head(), game);
    assert.equal(Object.values(d).every(Boolean), true);
  });
});
