/**
 * Club seats Stage 4, Session 4C (owner rulings 10 and 11 of 2026-12-23): "Tell families it's open". Plan:
 * docs/projects/active/CLUB_SEATS_AND_NAVIGATION_PLAN.md §6 Stage 4 and §11; legal MUSTs 8 and 11 to 14, re-read 2026-12-30.
 *
 * What these pin, and why:
 *  - The email row is ticked only by an every-family email sent after registration really opened: a planned date is not a press.
 *  - The card exists only while registration is open; the volunteer's only while families can sign up and nobody has told them.
 *  - The door composes nothing, and no row points at a finished season's families (/legal 2026-12-30).
 *  - Nobody but the owner is named, and the reads carry a date, never a subject, a count or a family.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { functionBody, readCode } from './_source-code.ts';
import { registrationJustOpened } from '../../lib/league-registration-state.ts';
import { TELL_FAMILIES_WORDS as W, emailedSince, registrationOpenedInstant, showsTellFamilies, writeToFamiliesHref } from '../../lib/league-tell-families.ts';

const NOW = '2027-03-10T09:00';
const season = (status: string, opens: string | null = '2027-03-01T00:00:00Z', closes: string | null = '2027-03-31T23:59:00Z') =>
  ({ status, registrationOpenAt: opens, registrationCloseAt: closes });

describe('When registration opened (mig 682)', () => {
  it('a press opens it: Open, Reopen, and a new close date once the old one had passed', () => {
    assert.equal(registrationJustOpened(season('draft'), season('registration_open'), NOW), true);
    assert.equal(registrationJustOpened(season('draft'), season('registration_open', '2027-04-01T00:00:00Z', '2027-04-30T23:59:00Z'), NOW), true, 'opened ahead of its date');
    assert.equal(registrationJustOpened(season('registration_closed'), season('registration_open'), NOW), true);
    assert.equal(registrationJustOpened(season('registration_open', '2027-02-01T00:00:00Z', '2027-03-01T23:59:00Z'), season('registration_open'), NOW), true);
  });
  it('an edit to an open season, a close or a start opens nothing', () => {
    assert.equal(registrationJustOpened(season('registration_open'), season('registration_open', '2027-03-05T00:00:00Z'), NOW), false);
    assert.equal(registrationJustOpened(season('registration_open'), season('registration_closed'), NOW), false);
    assert.equal(registrationJustOpened(season('registration_closed'), season('active'), NOW), false);
    assert.equal(registrationJustOpened(season('draft'), season('draft'), NOW), false);
  });
  it('the route stamps it, and a caller can’t send one', () => {
    const route = readCode('app/api/admin/house-league/seasons/[seasonId]/route.ts');
    assert.match(route, /if \(registrationJustOpened\(season, \{ \.\.\.season, \.\.\.patch \}, clubWallClock\(undefined, orgTimeZone\(ctx!\.org\)\)\)\) \{\s*patch\.registrationOpenedAt = new Date\(\)\.toISOString\(\);/);
    assert.doesNotMatch(route, /body\.registrationOpenedAt/);
  });
});

describe('The email row’s tick', () => {
  it('counts from the press; an email sent before a late press is no tick', () => {
    const opened = { ...season('registration_open'), registrationOpenedAt: '2027-03-05T15:00:00.000Z' };
    const at = registrationOpenedInstant(opened, 'America/Toronto');
    assert.equal(at, '2027-03-05T15:00:00.000Z');
    assert.equal(emailedSince('2027-03-03T12:00:00Z', at), false, 'after the planned date, before the press');
    assert.equal(emailedSince('2027-03-06T12:00:00Z', at), true);
  });
  it('a season opened before the stamp existed reads its planned date in the club’s own zone', () => {
    assert.equal(registrationOpenedInstant(season('registration_open'), 'America/Toronto'), '2027-03-01T05:00:00.000Z');
    assert.equal(registrationOpenedInstant(season('registration_open'), 'America/Winnipeg'), '2027-03-01T06:00:00.000Z');
  });
  it('with nothing to count from, or no email, there is no tick', () => {
    assert.equal(emailedSince('2027-03-06T12:00:00Z', registrationOpenedInstant(season('registration_open', null), 'America/Toronto')), false);
    assert.equal(emailedSince(null, '2027-03-05T15:00:00.000Z'), false);
  });
  it('reads one date, of an email to every family that reached someone', () => {
    const read = functionBody(readCode('lib/league-tell-families-server.ts'), 'latestEveryFamilyEmail');
    assert.match(read, /\.select\('sent_at'\)/);
    assert.match(read, /\.eq\('org_id', orgId\)\.eq\('audience_kind', 'every'\)\.is\('season_id', null\)\.gt\('reached_count', 0\)/);
  });
});

describe('When the cards show', () => {
  it('the season’s card: from the day registration opens until it closes', () => {
    assert.equal(showsTellFamilies(season('registration_open'), NOW), true);
    assert.equal(showsTellFamilies(season('registration_open', '2027-04-01T00:00:00Z', '2027-04-30T23:59:00Z'), NOW), true);
    for (const s of [season('draft'), season('registration_closed'), season('active'), season('completed'), season('registration_open', '2027-02-01T00:00:00Z', '2027-03-01T23:59:00Z')]) {
      assert.equal(showsTellFamilies(s, NOW), false, s.status);
    }
  });
  it('the volunteer’s: hub only, for a sender of "Every family" who can’t open a season, while the site is on', () => {
    const lib = readCode('lib/league-tell-families-server.ts');
    assert.match(lib, /planCarriesModule\(ctx\.org, 'module_house_league'\) && !canHouseLeague\(ctx, ctx\.org, 'read'\) && clubWindowKinds\(memberPlaceFacts\(ctx, ctx\.org\)\) === 'every'/);
    const card = functionBody(lib, 'readTellFamiliesCard');
    assert.match(card, /if \(!isPublicClubSiteOpen\(org\)\) return null;/);
    assert.match(card, /takesSignups\(s, nowWall\)/);
    // Public facts only (legal MUST 13): the name and the last day.
    assert.match(card, /\.map\(s => \(\{ name: s\.name, closesOn: [^}]*\}\)\)/);
    assert.match(readCode('lib/club-brief.ts'), /if \(readHubParts && tellsFamiliesFromOverview\(ctx\)\)/);
  });
  it('the server says who may email; the poster follows the season’s own gate', () => {
    assert.match(readCode('lib/league-tell-families-server.ts'), /canEmail: clubWindowKinds\(memberPlaceFacts\(ctx, org\)\) !== null/);
    assert.match(readCode('app/[orgSlug]/admin/house-league/seasons/[seasonId]/page.tsx'), /canPoster=\{canRun\}/);
  });
});

describe('The words', () => {
  const owner = 'Morgan Ellis';
  const all = [W.title, W.foot, W.site.open('Spring'), W.site.ahead('Spring', 'Mar 1'), W.site.off('Spring'), W.email.can, W.email.cant(owner), W.email.sent('Mar 6'),
    W.poster.can, W.poster.cant(owner), W.card.title([{ name: 'Spring', closesOn: null }]), W.card.email, W.card.poster(owner)];
  it('the email row says who it reaches, and doesn’t send anyone to a finished season’s families', () => {
    assert.match(W.email.can, /Families from a finished season aren’t included\.$/);
    assert.doesNotMatch(all.join(' '), /pick that season/);
  });
  it('the tick says only that an email went out', () => assert.equal(W.email.sent('Mar 6'), 'An email to families went out on Mar 6.'));
  it('no "seat", and the owner reads as a role when no name is known', () => {
    assert.doesNotMatch(all.join(' '), /\bseat\b/i);
    assert.equal(W.poster.cant(null), 'The club’s owner, the club’s admins and league admins can make them.');
  });
  it('one season by its name and last day; no close date invents none; two are each named, more are counted', () => {
    const today = '2027-03-10';
    assert.equal(W.card.title([{ name: 'Spring', closesOn: '2027-03-31' }]), 'Spring registration is open');
    assert.equal(W.card.until([{ name: 'Spring', closesOn: '2027-03-31' }], today), 'Families can sign up until Mar 31.');
    assert.equal(W.card.until([{ name: 'Spring', closesOn: null }], today), 'Families can sign up now.');
    assert.equal(W.card.until([{ name: 'Spring', closesOn: '2027-03-31' }, { name: 'Summer', closesOn: null }], today), 'Spring takes sign-ups until Mar 31. Summer takes sign-ups now.');
    assert.equal(W.card.until(['A', 'B', 'C'].map(name => ({ name, closesOn: null })), today), '3 seasons are taking sign-ups.');
  });
});

describe('Write the email', () => {
  it('opens the every-family window blank, from both cards (legal MUST 11)', () => {
    assert.equal(writeToFamiliesHref('/club/admin'), '/club/admin/club-emails?new=families');
    const opened = readCode('components/admin/kit/club/league/TellFamiliesCard.tsx').match(/<EmailFamiliesWindow[\s\S]*?\/>/)![0];
    assert.doesNotMatch(opened, /subject|message|initialList|season=|level=/);
    const comms = readCode('components/admin/kit/club/communications/CommunicationsScreen.tsx');
    assert.match(comms, /if \(!slug \|\| !offersFamilies \|\| familiesDoorRef\.current\) return;/);
    assert.match(comms, /const offersFamilies = !!facts && clubWindowKinds\(facts\) !== null;/);
  });
});
