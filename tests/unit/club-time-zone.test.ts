/**
 * ════════════════════════════════════════════════════════════════════
 * A CLUB HAS A CLOCK (Club time zone plan, Stage 1; migration 674; docs/projects/active/CLUB_TIME_ZONE_PLAN.md).
 *
 * Stage 1 adds the column, the list, `orgTimeZone()`, a zone argument on every helper that lacked one, the layout's provider,
 * and the check that holds converted files. NOTHING visible changes: every club reads Eastern. This file holds:
 *   1. The list of seven zones, the migration's CHECK and the type agree.
 *   2. The per-zone table from the plan (winter/summer offsets, Saskatchewan without daylight saving, Newfoundland's half
 *      hour, the two 2027 changeover days) against the real helpers.
 *   3. Every helper that gained a zone argument: no argument = Toronto exactly as before; a zone = that zone's day.
 *   4. The wiring: the layout mounts the provider, the club mapper reads the column, the check is in verify:changed.
 *   5. The finder behind `check:time-zone` (so the ratchet cannot go quietly green).
 * ════════════════════════════════════════════════════════════════════
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readSource } from './_source-code.ts';
import {
  CLUB_TIME_ZONES, ORG_TIME_ZONE, isClubTimeZone, orgTimeZone,
  orgDayKey, orgWeekKey, orgMonthKey, formatOrgDayMonth, formatOrgShortWeekdayDay,
  formatStoredDate, formatRecordDay, tournamentToday, tournamentNow, zonedWallClockToUtc, utcToZonedInputs,
} from '../../lib/timezone.ts';
import { zoneLessCalls } from '../../scripts/lib/org-time-zone-core.mjs';

/** The plan's table: [zone, winter offset minutes, summer offset minutes]. */
const OFFSETS: Array<[string, number, number]> = [
  ['America/St_Johns', -210, -150],
  ['America/Halifax', -240, -180],
  ['America/Toronto', -300, -240],
  ['America/Winnipeg', -360, -300],
  ['America/Regina', -360, -360],
  ['America/Edmonton', -420, -360],
  // ⚠ Pacific: this runtime's time-zone data (2026b) has British Columbia on UTC−7 ALL YEAR from 2026 (no clock change). A server whose
  // data predates that reads January in Vancouver an hour off from a browser that has it (guarded below, and a Stage 6 gate).
  ['America/Vancouver', -420, -420],
];

/** The UTC instant of noon on a day in a zone, by the helper under test. */
const noonUtc = (date: string, zone: string) => zonedWallClockToUtc(date, '12:00', zone);
const noonAt = (date: string, offsetMinutes: number) => new Date(Date.parse(`${date}T12:00:00Z`) - offsetMinutes * 60_000).toISOString();

describe('the list of club zones', () => {
  it('holds exactly the seven zones of the plan, Eastern first', () => {
    assert.deepEqual(CLUB_TIME_ZONES.map(z => z.id).sort(), OFFSETS.map(o => o[0]).sort());
    assert.equal(CLUB_TIME_ZONES[0].id, ORG_TIME_ZONE);
    assert.equal(ORG_TIME_ZONE, 'America/Toronto');
  });

  it('is the migration’s CHECK, id for id', () => {
    const sql = readSource('supabase/migrations/674_a_club_has_a_time_zone.sql');
    const check = /CHECK \(time_zone IN \(([\s\S]*?)\)\)/.exec(sql)?.[1] ?? '';
    const ids = [...check.matchAll(/'([^']+)'/g)].map(m => m[1]);
    assert.deepEqual([...ids].sort(), CLUB_TIME_ZONES.map(z => z.id).sort());
    assert.match(sql, /time_zone text NOT NULL DEFAULT 'America\/Toronto'/);
  });

  it('every id is a zone this runtime knows, and every label is written once', () => {
    for (const z of CLUB_TIME_ZONES) {
      assert.doesNotThrow(() => new Intl.DateTimeFormat('en-CA', { timeZone: z.id }));
      assert.ok(z.label.length > 3);
    }
    assert.equal(new Set(CLUB_TIME_ZONES.map(z => z.label)).size, CLUB_TIME_ZONES.length);
  });

  it('orgTimeZone reads the club’s zone and falls back to Eastern for anything else', () => {
    assert.equal(orgTimeZone({ timeZone: 'America/Vancouver' }), 'America/Vancouver');
    for (const bad of [undefined, null, '', 'Europe/London', 'America/New_York', 'toronto']) {
      assert.equal(orgTimeZone({ timeZone: bad as string | null | undefined }), ORG_TIME_ZONE, String(bad));
    }
    assert.equal(orgTimeZone(null), ORG_TIME_ZONE);
    assert.equal(orgTimeZone(undefined), ORG_TIME_ZONE);
    assert.equal(isClubTimeZone('America/Regina'), true);
    assert.equal(isClubTimeZone('America/Chicago'), false);
  });
});

describe('the seven zones, against the real helpers (plan: per-zone test table)', () => {
  for (const [zone, winter, summer] of OFFSETS) {
    it(`${zone}: noon is the right UTC hour in January and July`, () => {
      assert.equal(noonUtc('2027-01-15', zone), noonAt('2027-01-15', winter));
      assert.equal(noonUtc('2027-07-15', zone), noonAt('2027-07-15', summer));
    });

    it(`${zone}: the clocks change on 14 March and 7 November 2027 (never in Saskatchewan or, from 2026, British Columbia)`, () => {
      assert.equal(noonUtc('2027-03-13', zone), noonAt('2027-03-13', winter));
      assert.equal(noonUtc('2027-03-14', zone), noonAt('2027-03-14', summer));
      assert.equal(noonUtc('2027-11-06', zone), noonAt('2027-11-06', summer));
      assert.equal(noonUtc('2027-11-07', zone), noonAt('2027-11-07', winter));
    });

    it(`${zone}: a wall clock goes in and comes back out the same`, () => {
      const instant = zonedWallClockToUtc('2027-06-10', '18:30', zone);
      assert.deepEqual(utcToZonedInputs(instant, zone), { date: '2027-06-10', time: '18:30' });
    });
  }

  it('this runtime’s time-zone data knows British Columbia stopped changing its clocks (tz 2026b)', () => {
    const tz = process.versions.tz ?? '';
    assert.ok(tz >= '2026a', `Node’s time-zone data is ${tz}; it predates BC’s permanent daylight time, so Vancouver winter times would convert an hour off`);
  });

  it('Saskatchewan and Pacific keep one UTC hour all year; Newfoundland sits on the half hour', () => {
    for (const zone of ['America/Regina', 'America/Vancouver']) {
      assert.equal(noonUtc('2027-01-15', zone), noonUtc('2027-07-15', zone)!.replace('-07-15', '-01-15'), zone);
    }
    assert.match(noonUtc('2027-01-15', 'America/St_Johns') ?? '', /T15:30:00/);
    assert.match(noonUtc('2027-07-15', 'America/St_Johns') ?? '', /T14:30:00/);
  });

  it('a 9:00 p.m. game in Vancouver is already tomorrow in Toronto — each zone names its own day', () => {
    const instant = zonedWallClockToUtc('2027-07-15', '21:00', 'America/Vancouver')!;
    assert.equal(orgDayKey(instant, 'America/Vancouver'), '2027-07-15');
    assert.equal(orgDayKey(instant, 'America/Toronto'), '2027-07-16');
    assert.equal(orgDayKey(instant), '2027-07-16', 'no zone = Eastern, as before');
    assert.equal(tournamentToday(new Date(instant), 'America/Vancouver'), '2027-07-15');
    assert.equal(tournamentToday(new Date(instant), 'America/Halifax'), '2027-07-16');
    assert.deepEqual(tournamentNow(new Date(instant), 'America/Vancouver').date, '2027-07-15');
  });
});

describe('the helpers that gained a zone', () => {
  // 2027-07-16 03:30 UTC: Toronto 11:30 p.m. on the 15th, Halifax 12:30 a.m. on the 16th, Vancouver 8:30 p.m. on the 15th.
  const late = '2027-07-16T03:30:00.000Z';
  // 2027-07-19 (a Monday) 03:30 UTC: still Sunday the 18th in Toronto and Vancouver, already Monday in Halifax.
  const sundayNight = '2027-07-19T03:30:00.000Z';

  it('no zone argument reads Toronto, exactly as before', () => {
    assert.equal(orgDayKey(late), orgDayKey(late, 'America/Toronto'));
    assert.equal(orgWeekKey(sundayNight), orgWeekKey(sundayNight, 'America/Toronto'));
    assert.equal(orgMonthKey(late), orgMonthKey(late, 'America/Toronto'));
    assert.equal(formatOrgDayMonth(late), formatOrgDayMonth(late, 'America/Toronto'));
    assert.equal(formatOrgShortWeekdayDay(late), formatOrgShortWeekdayDay(late, 'America/Toronto'));
    assert.equal(formatStoredDate(late), formatStoredDate(late, { timeZone: 'America/Toronto' }));
    assert.equal(formatRecordDay(late, '2027-07-16'), formatRecordDay(late, '2027-07-16', 'America/Toronto'));
  });

  it('a zone moves the day, the week and the month with it', () => {
    assert.equal(orgDayKey(late, 'America/Halifax'), '2027-07-16');
    assert.equal(orgDayKey(late, 'America/Vancouver'), '2027-07-15');
    assert.equal(orgWeekKey(sundayNight, 'America/Toronto'), '2027-07-12', 'Sunday night in Toronto belongs to the week of the 12th');
    assert.equal(orgWeekKey(sundayNight, 'America/Halifax'), '2027-07-19', 'Monday in Halifax starts the next week');
    assert.equal(orgMonthKey('2027-08-01T02:00:00.000Z', 'America/Toronto'), '2027-07');
    assert.equal(orgMonthKey('2027-08-01T05:00:00.000Z', 'America/Halifax'), '2027-08');
  });

  it('the formatted days follow the zone', () => {
    assert.equal(formatOrgDayMonth(late, 'America/Halifax'), '16 Jul');
    assert.equal(formatOrgDayMonth(late, 'America/Vancouver'), '15 Jul');
    assert.equal(formatStoredDate(late, { timeZone: 'America/Halifax' }), 'Jul 16, 2027');
    assert.equal(formatStoredDate(late, { timeZone: 'America/Vancouver', withYear: false }), 'Jul 15');
    assert.match(formatOrgShortWeekdayDay(late, 'America/Halifax'), /Fri.*Jul 16, 2027/);
    assert.match(formatOrgShortWeekdayDay(late, 'America/Vancouver'), /Thu.*Jul 15, 2027/);
    assert.equal(formatRecordDay(late, '2027-07-16', 'America/Halifax'), 'Jul 16');
  });

  it('a date-only value is never moved by a zone', () => {
    for (const [zone] of OFFSETS) assert.equal(formatStoredDate('2027-07-16', { timeZone: zone }), 'Jul 16, 2027');
  });
});

describe('the wiring', () => {
  it('the club layout mounts the provider with the club’s zone, above every page under it', () => {
    const layout = readSource('app/[orgSlug]/layout.tsx');
    assert.match(layout, /<OrgTimeZoneProvider timeZone=\{orgTimeZone\(org\)\}>/);
    assert.ok(layout.indexOf('<OrgTimeZoneProvider') < layout.indexOf('<PublicClubProvider club='));
    assert.ok(layout.indexOf('</PublicClubProvider>') < layout.indexOf('</OrgTimeZoneProvider>'));
  });

  it('the provider falls back to Eastern for an unknown zone, and a component reads it with one hook', () => {
    const ctx = readSource('components/shared/OrgTimeZoneContext.tsx');
    assert.match(ctx, /createContext<string>\(ORG_TIME_ZONE\)/);
    assert.match(ctx, /isClubTimeZone\(timeZone\) \? timeZone : ORG_TIME_ZONE/);
    assert.match(ctx, /export function useOrgTimeZone\(\)/);
  });

  it('the club mapper reads the column through orgTimeZone, and the type carries it', () => {
    assert.match(readSource('lib/db.ts'), /timeZone: orgTimeZone\(r\.time_zone \? \{ timeZone: r\.time_zone \} : null\)/);
    assert.match(readSource('lib/types.ts'), /timeZone\?: string;/);
  });

  it('the check is wired into verify:changed and has its own script', () => {
    const pkg = JSON.parse(readSource('package.json')).scripts as Record<string, string>;
    assert.equal(pkg['check:time-zone'], 'node scripts/check-org-time-zone.mjs');
    assert.match(pkg['verify:changed'], /node scripts\/check-org-time-zone\.mjs/);
  });
});

describe('the finder behind check:time-zone', () => {
  const names = (src: string, file = 'x.tsx') => zoneLessCalls(src, file).map(c => c.name);
  const IMPORT = "import { orgDayKey, formatStoredDate } from '@/lib/timezone';\n";

  it('finds a helper called without the club’s zone', () => {
    assert.deepEqual(names("const d = orgDayKey(iso);"), ['orgDayKey']);
    assert.deepEqual(names("formatStoredDate(row.paidAt, { withYear: false })"), ['formatStoredDate']);
    assert.deepEqual(names("formatInOrgZone(iso, { hour: 'numeric' })"), ['formatInOrgZone']);
    assert.deepEqual(names("formatInOrgZone(iso, { hour: 'numeric' }, 'en-CA')"), ['formatInOrgZone']);
    assert.deepEqual(names("zonedWallClockToUtc(date, time)"), ['zonedWallClockToUtc']);
    assert.deepEqual(names("tournamentToday()"), ['tournamentToday']);
    assert.deepEqual(names("tournamentToday(new Date(), undefined)"), ['tournamentToday']);
    assert.deepEqual(names("formatRecordDay(day, today)"), ['formatRecordDay']);
    assert.deepEqual(names("timesInZoneSentence()"), ['timesInZoneSentence']);
    assert.deepEqual(names("orgDayKey(...args)"), ['orgDayKey']);
  });

  it('a zone that is not the club’s does not count: null, undefined, a literal, or the default', () => {
    assert.deepEqual(names("orgDayKey(x, null)"), ['orgDayKey']);
    assert.deepEqual(names("orgDayKey(x, 'America/Toronto')"), ['orgDayKey']);
    assert.deepEqual(names("orgDayKey(x, ORG_TIME_ZONE)"), ['orgDayKey']);
    assert.deepEqual(names("formatStoredDate(x, { timeZone: undefined })"), ['formatStoredDate']);
    assert.deepEqual(names("formatStoredDate(x, { timeZone: 'America/Toronto' })"), ['formatStoredDate']);
    assert.deepEqual(names("formatStoredDate(x, opts)"), ['formatStoredDate'], 'an options variable cannot be read: flagged');
    assert.deepEqual(names("formatStoredDate(x, { label: 'timeZone' })"), ['formatStoredDate']);
  });

  it('accepts a helper that carries a zone, however the call is laid out', () => {
    assert.deepEqual(names("orgDayKey(iso, zone)"), []);
    assert.deepEqual(names("orgDayKey(\n  iso,\n  orgTimeZone(org),\n)"), []);
    assert.deepEqual(names("orgDayKey(iso, useOrgTimeZone())"), []);
    assert.deepEqual(names("orgDayKey(iso, club?.timeZone ?? zone)"), []);
    assert.deepEqual(names("formatStoredDate(x, { timeZone })"), []);
    assert.deepEqual(names("formatStoredDate(x, { withYear: false, timeZone: zone })"), []);
    assert.deepEqual(names("formatStoredDate(x, { ...base, timeZone: zone })"), []);
    assert.deepEqual(names("formatInOrgZone(iso, { hour: 'numeric' }, 'en-CA', zone)"), []);
    assert.deepEqual(names("zonedWallClockToUtc(date, time, zone)"), []);
    assert.deepEqual(names("formatRecordDay(day, today, zone)"), []);
    assert.deepEqual(names("tournamentToday(new Date(), zoneOf(a, b))"), []);
  });

  it('ignores prose, strings, declarations, imports and methods of other objects', () => {
    assert.deepEqual(names("// call orgDayKey(iso) here"), []);
    assert.deepEqual(names("/* orgDayKey(iso) */ const x = 1;"), []);
    assert.deepEqual(names("const s = 'orgDayKey(iso)';"), []);
    assert.deepEqual(names("const s = `see orgDayKey(iso)`;"), []);
    assert.deepEqual(names("export function orgDayKey(iso: string) { return iso; }"), []);
    assert.deepEqual(names("class A { orgDayKey(x: string) { return x; } }"), []);
    assert.deepEqual(names("import { orgDayKey } from '@/lib/timezone';"), []);
    assert.deepEqual(names("thing.orgDayKey(iso)"), []);
    assert.deepEqual(names("myorgDayKey(iso)"), []);
    assert.deepEqual(names("const o = { orgDayKey: 1 };"), []);
  });

  it('is not blinded by a quote in a regex or in page text (the first version was: review 2026-12-23)', () => {
    assert.deepEqual(names("const r = /'/; const d = orgDayKey(x);\nconst s = 'a';"), ['orgDayKey']);
    assert.deepEqual(names("const r = /[\"']/g; orgDayKey(x); const t = `a`"), ['orgDayKey']);
    assert.deepEqual(names("const a = <p>Don't</p>;\nconst d = orgDayKey(x);\nconst s = 'ok'"), ['orgDayKey']);
    assert.deepEqual(names("const a = <div>It's {orgDayKey(x)}</div>;\nconst b = <b>{orgDayKey(y)}</b>;\nconst z = 'ok'"), ['orgDayKey', 'orgDayKey']);
    assert.deepEqual(names("const h = s.replace(/\"/g, '&quot;').replace(/'/g, '&#39;');\norgDayKey(x);"), ['orgDayKey']);
    assert.deepEqual(names("const q = a / b; const d = orgDayKey(x); const e = c / d;"), ['orgDayKey']);
  });

  it('sees a call inside a template expression, a generic call, an optional call and a non-null call', () => {
    assert.deepEqual(names("const s = `${orgDayKey(iso)} day`;"), ['orgDayKey']);
    assert.deepEqual(names("orgDayKey<string>(iso)", 'x.ts'), ['orgDayKey']);
    assert.deepEqual(names("orgDayKey?.(iso)"), ['orgDayKey']);
    assert.deepEqual(names("orgDayKey!(iso)"), ['orgDayKey']);
  });

  it('follows how the helper is imported: an alias, a namespace', () => {
    assert.deepEqual(names("import { orgDayKey as day } from '@/lib/timezone';\nday(x);"), ['orgDayKey']);
    assert.deepEqual(names("import { orgDayKey as day } from '@/lib/timezone';\nday(x, zone);"), []);
    assert.deepEqual(names("import * as tz from '@/lib/timezone';\ntz.orgDayKey(x);"), ['orgDayKey']);
    assert.deepEqual(names("import * as tz from '@/lib/timezone';\ntz.orgDayKey(x, zone);"), []);
    assert.deepEqual(names("import * as other from './other';\nother.orgDayKey(x);"), [], 'a namespace of another module is not ours');
  });

  it('flags a helper passed along by reference, because it would be called without a zone', () => {
    assert.deepEqual(names(IMPORT + "rows.map(orgDayKey);"), ['orgDayKey']);
    assert.deepEqual(names(IMPORT + "const f = formatStoredDate;"), ['formatStoredDate']);
    assert.deepEqual(names(IMPORT + "filed(rows, orgDayKey);"), ['orgDayKey']);
    assert.deepEqual(names(IMPORT + "const dayOf = (iso: string) => orgDayKey(iso, zone);"), []);
    assert.deepEqual(names(IMPORT + "export { orgDayKey };"), []);
  });

  it('honours the in-place opt-out only as a comment on one of the call’s lines', () => {
    assert.deepEqual(names("orgDayKey(iso); // tz-default: platform operator clock"), []);
    assert.deepEqual(names("orgDayKey(\n  iso, // tz-default: platform operator clock\n);"), []);
    assert.deepEqual(names("orgDayKey(iso); /* tz-default: platform */"), []);
    assert.deepEqual(names("orgDayKey(iso); // tz-default:"), ['orgDayKey']);
    assert.deepEqual(names("// tz-default: r\norgDayKey(x);"), ['orgDayKey'], 'a note on another line does not cover the call');
    assert.deepEqual(names("orgDayKey('tz-default: x');"), ['orgDayKey'], 'a string is not a comment');
  });

  it('reports the line of each call', () => {
    const found = zoneLessCalls("a();\n\nconst d = orgDayKey(iso);\n");
    assert.equal(found.length, 1);
    assert.equal(found[0].line, 3);
  });
});
