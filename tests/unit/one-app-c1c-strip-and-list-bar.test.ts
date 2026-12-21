/**
 * One app Track C, Session C1-C (owner rulings 2026-12-19): G1 + asks 2 and 3 (the "teams to review" strip's standing action
 * shows on the tournament Dashboard and Teams only; More's pill unchanged), and ask 5 (on a phone the club's Tournaments LIST
 * wears the CLUB's bar unless the organization runs tournaments only; an opened event wears the event's).
 * The desktop sidebar's predicate (`isTournamentEventShell`) is pinned by admin-nav-phase2b and is NOT touched here.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  isStripStandingPage, isTournamentEventShell, isTournamentPhoneBarPath, kitPortalDoors,
} from '../../lib/admin-kit-nav.ts';
import { readCode } from './_source-code.ts';

const B = '/o/admin';

describe('C1-C · G1: the strip’s standing action shows on the Dashboard and Teams only', () => {
  it('Dashboard and Teams carry it, with or without a trailing slash or a query', () => {
    assert.ok(isStripStandingPage('/o/admin/tournaments/dashboard'));
    assert.ok(isStripStandingPage('/o/admin/tournaments/registrations'));
    assert.ok(isStripStandingPage('/o/admin/tournaments/registrations/'));
    assert.ok(isStripStandingPage('/o/admin/tournaments/dashboard?tournamentId=1'));
  });
  it('no other tournament screen carries it', () => {
    for (const p of ['results', 'schedule', 'divisions', 'teams', 'summary', 'chat', 'manage', 'archives', 'settings/members',
      'registrations/export', 'dashboardx', 'accounting']) {
      assert.ok(!isStripStandingPage(`/o/admin/tournaments/${p}`), `${p} has no strip`);
    }
    assert.ok(!isStripStandingPage('/o/admin'));
    assert.ok(!isStripStandingPage('/o/admin/rep-teams/dashboard'));
  });
  it('the component gates the standing action on it and leaves the “Score saved” nudge ungated', () => {
    const code = readCode('components/admin/AdminContextStrip.tsx');
    assert.match(code, /!isStripStandingPage\(pathname\)\) return null;/, 'the standing action is gated');
    // The nudge is its own early return, ahead of (and independent from) the gated action.
    const nudge = code.indexOf('if (seeLive) {');
    const gated = code.indexOf('if (!visible || !action) return null;');
    assert.ok(nudge > 0 && gated > nudge, 'the nudge returns before the standing action is considered');
    assert.match(code, /const showStrip = !!seeLive \|\| visible;/, 'the reserved height follows what shows (0 when nothing does)');
    assert.match(code, /showStrip \? `\$\{STRIP_HEIGHT\}px` : '0px'/);
    assert.match(code, /pathname\.includes\('\/admin\/tournaments\/chat'\)/, 'the chat guard literal (chat-pause-guard) stays');
  });
  it('More’s pill is untouched (ask 3): the bar still reads the worklist only for its own tab keys', () => {
    const bar = readCode('components/admin/kit/AdminKitBottomNav.tsx');
    assert.match(bar, /count: tournamentBar \? worklist\[t\.key\] \?\? 0 : programCount\(t\.key\)/);
    assert.match(bar, /\{tournamentBar && <AdminContextStrip \/>\}/);
  });
});

describe('C1-C · ask 5: the club’s Tournaments list wears the club’s bar on a phone', () => {
  const bar = (path: string, tournamentOnly: boolean) => isTournamentPhoneBarPath(`${B}${path}`, B, { tournamentOnly });
  it('a club’s list (manage, archives) is the CLUB bar', () => {
    assert.ok(!bar('/tournaments/manage', false));
    assert.ok(!bar('/tournaments/manage/', false));
    assert.ok(!bar('/tournaments/archives', false));
  });
  it('a tournament-only organization keeps the tournament bar on its list (it has no club bar)', () => {
    assert.ok(bar('/tournaments/manage', true));
    assert.ok(bar('/tournaments/archives', true));
  });
  it('an opened event wears the event’s bar, in a club and a tournament-only organization', () => {
    for (const p of ['/tournaments/dashboard', '/tournaments/registrations', '/tournaments/results', '/tournaments/schedule']) {
      assert.ok(bar(p, false), `${p} (club)`);
      assert.ok(bar(p, true), `${p} (tournament-only)`);
    }
  });
  it('the organization’s other tournament screens are NOT the list: they keep the tournament bar, as before', () => {
    for (const p of ['/tournaments/sponsors', '/tournaments/settings', '/tournaments/settings/members', '/tournaments/settings/subscription']) {
      assert.ok(bar(p, false), p);
    }
  });
  it('anything outside Tournaments is never the tournament bar', () => {
    assert.ok(!bar('/rep-teams', false));
    assert.ok(!bar('', false));
    assert.ok(!isTournamentPhoneBarPath('/o/admin/tournamentsx', B, { tournamentOnly: false }));
  });
  it('on the list the More sheet’s You doors are the club’s: Tournaments (not Club); on an event, Club', () => {
    const doors = (path: string) => kitPortalDoors({
      base: B, onTournaments: isTournamentPhoneBarPath(`${B}${path}`, B, { tournamentOnly: false }), tournamentOnly: false,
      isCanceled: false, tournamentsDoor: true, canUse: () => true, coachDoor: { show: false, href: '' },
    }).map(d => d.key);
    assert.deepEqual(doors('/tournaments/manage'), ['tournaments']);
    assert.deepEqual(doors('/tournaments/dashboard'), ['club']);
  });
  it('the computer is unchanged: the list still wears the event’s shell in a club', () => {
    assert.ok(isTournamentEventShell(`${B}/tournaments/manage`, B, { tournamentOnly: false, hasEvent: true }));
    assert.ok(!isTournamentEventShell(`${B}/tournaments/manage`, B, { tournamentOnly: true, hasEvent: true }));
  });
  it('the hook feeds the phone flag from the one predicate, and the bar reads it', () => {
    // Help reads the address it was opened from (P5, C1-C); every other page reads its own.
    assert.match(readCode('components/admin/kit/useAdminKitNav.ts'), /const onTournaments = isTournamentPhoneBarPath\(openedFrom\?\.split\(\/\[\?#\]\/\)\[0\] \?\? pathname, base, \{ tournamentOnly \}\);/);
    assert.match(readCode('components/admin/kit/AdminKitBottomNav.tsx'), /const tournamentBar = onTournaments \|\| tournamentOnly;/);
  });
});
