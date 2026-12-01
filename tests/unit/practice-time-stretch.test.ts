import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { onPracticeTime, type SeasonGameSlot } from '../../lib/league-season-calendar.ts';

/**
 * SCHEDULING END TO END STAGE 6 — A HAND PRACTICE ON ITS DIVISION'S PRACTICE TIME (S6·4a), AND ACROSS BACK-TO-BACK SLOTS
 * (S6·11, owner 2026-11-30): a league admin's practice on a permitted place may span the division's practice slots on one
 * field, inside one unbroken stretch. A gap (a changeover) breaks the stretch; another field, facility or division never joins.
 */

const at = (clock: string, day = '2027-06-14') => new Date(`${day}T${clock}:00-04:00`).toISOString();
const slot = (id: string, from: string, to: string, over: Partial<SeasonGameSlot> = {}): SeasonGameSlot => ({
  slotId: id, divisionId: 'd1', startsAt: at(from), endsAt: at(to), venueId: 'v1', facilityId: 'f1',
  scheduleId: 'sch1', scheduleName: 'Maple Grove · summer 2027', ...over,
});
const practice = (from: string, to: string | null, over: Record<string, string | null> = {}) => ({
  divisionId: 'd1', startsAt: at(from), endsAt: to ? at(to) : null, orgVenueId: 'v1', orgVenueFacilityId: 'f1', ...over,
});

describe('onPracticeTime', () => {
  const six = slot('s6', '18:00', '19:00'), seven = slot('s7', '19:00', '20:00'), eight = slot('s8', '20:00', '21:00');

  it('fits inside one slot, as before', () => {
    assert.equal(onPracticeTime(practice('18:00', '19:00'), [six]), true);
    assert.equal(onPracticeTime(practice('18:15', '18:45'), [six]), true);
    assert.equal(onPracticeTime(practice('18:00', null), [six]), true, 'no end: checked at its start');
  });

  it('spans back-to-back slots on one field (S6·11), in any order they are read', () => {
    assert.equal(onPracticeTime(practice('18:00', '20:00'), [seven, six]), true);
    assert.equal(onPracticeTime(practice('18:30', '20:45'), [eight, six, seven]), true);
  });

  it('overlapping slots join too', () => {
    assert.equal(onPracticeTime(practice('18:00', '19:45'), [six, slot('x', '18:30', '19:45')]), true);
  });

  it('a gap breaks the stretch: a changeover between slots is not the division’s time', () => {
    const later = slot('s7b', '19:15', '20:15');
    assert.equal(onPracticeTime(practice('18:00', '20:00'), [six, later]), false);
    assert.equal(onPracticeTime(practice('19:15', '20:15'), [six, later]), true, 'the second stretch alone still fits');
  });

  it('never runs past the stretch, or starts before it', () => {
    assert.equal(onPracticeTime(practice('17:45', '19:00'), [six, seven]), false);
    assert.equal(onPracticeTime(practice('18:00', '20:15'), [six, seven]), false);
  });

  it('only the same division, venue and facility join', () => {
    assert.equal(onPracticeTime(practice('18:00', '20:00'), [six, slot('o', '19:00', '20:00', { divisionId: 'd2' })]), false);
    assert.equal(onPracticeTime(practice('18:00', '20:00'), [six, slot('o', '19:00', '20:00', { facilityId: 'f2' })]), false);
    assert.equal(onPracticeTime(practice('18:00', '20:00'), [six, slot('o', '19:00', '20:00', { venueId: 'v2' })]), false);
  });

  it('a slot with no end never holds a practice; no division or no venue is never on the time', () => {
    assert.equal(onPracticeTime(practice('18:00', '19:00'), [{ ...six, endsAt: undefined }]), false);
    assert.equal(onPracticeTime(practice('18:00', '19:00', { divisionId: null }), [six]), false);
    assert.equal(onPracticeTime(practice('18:00', '19:00', { orgVenueId: null }), [six]), false);
    assert.equal(onPracticeTime(practice('18:00', '19:00'), []), false);
  });

  it('another day’s slot at the same hours never joins', () => {
    const tomorrow = slot('t', '19:00', '20:00');
    tomorrow.startsAt = at('19:00', '2027-06-15'); tomorrow.endsAt = at('20:00', '2027-06-15');
    assert.equal(onPracticeTime(practice('18:00', '20:00'), [six, tomorrow]), false);
  });
});
