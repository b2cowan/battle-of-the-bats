// "EMAIL ME WHEN IT OPENS" (Club Website Stage 9, Session 9A, 2026-12-16). The build-enforced half of the rulings (q4 count
// only, q9 no standalone team, q10 a parent's own take-off) and /legal's MUSTs in
// docs/projects/active/CLUB_WEBSITE_STAGE9_BUILD_PROMPT.md:
//   · MUST 1  the button's show/hide rule: both identity facts, something coming, the policy switch;
//   · MUST 2  the consent words name the club, its mailing address, once, the target, and how to withdraw;
//   · MUST 4  the record keeps the words and their version, and NO IP address (the migration has no such column);
//   · MUST 5  both public routes answer ONE body ({ ok: true }) on every path, a throttle included;
//   · MUST 13 production stays off until a registered Privacy + Data Terms version is in force;
//   · q4      the admin routes return a count, never an address; nothing lists the rows.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { filesUnder, readCode, readSource } from './_source-code.ts';
import {
  OPENING_EMAIL_WORDS_VERSION, formOpensWords, openingEmailAddress, openingEmailConsent, openingEmailOffered, tryoutSeasonLabel,
  type OpeningEmailClub,
} from '../../lib/opening-email.ts';
import { OPENING_EMAIL_POLICY_VERSION, openingEmailOn } from '../../lib/opening-email-switch.ts';
import { isPublishedVersion } from '../../lib/legal-documents.ts';

const CLUB: OpeningEmailClub = { name: 'Kestrel Bay Softball Association', mailingAddress: 'PO Box 120, Kestrel Bay, ON', contact: 'info@kestrel-bay.example.test' };

describe('MUST 1: the button shows only when every condition holds', () => {
  it('offers it with both identity facts, something coming and the switch on', () => {
    assert.equal(openingEmailOffered({ switchOn: true, club: CLUB, coming: true }), true);
  });
  it('hides it for any one condition missing', () => {
    const cases: Array<[string, Parameters<typeof openingEmailOffered>[0]]> = [
      ['the switch off (MUST 13)', { switchOn: false, club: CLUB, coming: true }],
      ['nothing coming', { switchOn: true, club: CLUB, coming: false }],
      ['no mailing address', { switchOn: true, club: { ...CLUB, mailingAddress: null }, coming: true }],
      ['a blank mailing address', { switchOn: true, club: { ...CLUB, mailingAddress: '   ' }, coming: true }],
      ['no contact email', { switchOn: true, club: { ...CLUB, contact: null }, coming: true }],
      ['a blank contact email', { switchOn: true, club: { ...CLUB, contact: ' ' }, coming: true }],
    ];
    for (const [why, input] of cases) assert.equal(openingEmailOffered(input), false, why);
  });
  it('the page and the route ask the same reader (a season: the Form opens ahead; a tryout: not open yet, never a standalone team)', () => {
    const server = readCode('lib/opening-email-server.ts');
    assert.match(server, /registrationState\(season\) === 'opensAhead'/);
    assert.match(server, /standing\.state === 'notOpenYet'/);
    assert.match(server, /isTeamWorkspaceOrg\(resolved\.org\)\) return null/, 'q9: no "Email me" for a standalone coach’s team');
    assert.match(server, /resolvePublicClub\(orgSlug, 'league'\)/, 'the club’s public gate (its plan’s modules)');
    assert.match(server, /resolvePublicTryout\(orgSlug, teamSlug\)/);
    assert.match(readCode('app/[orgSlug]/league/[seasonSlug]/page.tsx'), /seasonOpeningPage\(orgSlug, seasonSlug\)/);
    assert.match(readCode('app/[orgSlug]/teams/[teamSlug]/tryouts/page.tsx'), /tryoutOpeningPage\(orgSlug, teamSlug\)/);
  });
});

describe('MUST 2: the consent words', () => {
  it('a season: the club, its mailing address, once, the season, nothing else, how to withdraw', () => {
    assert.equal(
      openingEmailConsent(CLUB, { kind: 'season', seasonName: '2027 House League' }),
      'Kestrel Bay Softball Association, PO Box 120, Kestrel Bay, ON, will email this address once, when 2027 House League '
        + 'registration opens. Nothing else. The email has an unsubscribe link; to withdraw before then, write to info@kestrel-bay.example.test.',
    );
  });
  it('a tryout: the team and its season', () => {
    const words = openingEmailConsent(CLUB, { kind: 'tryout', teamName: 'U13 Ospreys', seasonLabel: tryoutSeasonLabel({ year: 2027, name: '2027' }) });
    assert.match(words ?? '', /will email this address once, when sign-ups open for U13 Ospreys tryouts \(2027 season\)\. Nothing else\./);
  });
  it('no words, so no button, without either identity fact', () => {
    assert.equal(openingEmailConsent({ ...CLUB, mailingAddress: null }, { kind: 'season', seasonName: 'S' }), null);
    assert.equal(openingEmailConsent({ ...CLUB, contact: '' }, { kind: 'season', seasonName: 'S' }), null);
  });
  it('a season with no year names itself', () => {
    assert.equal(tryoutSeasonLabel({ year: null, name: 'Fall 2027' }), 'Fall 2027');
  });
});

describe('MUST 3 and 4: one field, the words kept, no IP', () => {
  const sql = readSource('supabase/migrations/656_a_visitor_asks_to_be_emailed_when_it_opens.sql');
  const columns = (sql.match(/CREATE TABLE IF NOT EXISTS public\.club_opening_email_signups \(([\s\S]*?)\n\);/) ?? [])[1] ?? '';
  it('the record keeps the address, the words and their version, the page and the target', () => {
    for (const col of ['email', 'words_version', 'words_shown', 'page', 'season_id', 'program_year_id', 'created_at', 'claimed_at', 'sent_at']) {
      assert.match(columns, new RegExp(`^\\s+${col}\\s`, 'm'), col);
    }
  });
  it('no column names an IP, a device, a name or a child', () => {
    const stops = (sql.match(/CREATE TABLE IF NOT EXISTS public\.club_opening_email_stops \(([\s\S]*?)\n\);/) ?? [])[1] ?? '';
    assert.ok(columns && stops);
    for (const body of [columns, stops]) {
      const names = body.split('\n').map(l => l.trim().split(/\s+/)[0]).filter(Boolean);
      for (const n of names) assert.doesNotMatch(n, /^(ip|ip_address|user_agent|device|first_name|last_name|child|name|phone)$/i, n);
    }
  });
  it('the sign-up keeps the server’s words and version, never the visitor’s', () => {
    const server = readCode('lib/opening-email-server.ts');
    assert.match(server, /words_version: OPENING_EMAIL_WORDS_VERSION/);
    assert.match(server, /words_shown: page\.words/);
    assert.match(OPENING_EMAIL_WORDS_VERSION, /^\d{4}-\d{2}-\d{2}$/);
  });
  it('the window asks for one address: no box, nothing ticked, no name', () => {
    const ui = readCode('components/public/OpeningEmailButton.tsx');
    assert.doesNotMatch(ui, /type="checkbox"|defaultChecked|name="(first|last|child|phone)/);
    assert.equal((ui.match(/<input\b/g) ?? []).length, 2, 'the address and the hidden trap, nothing else');
  });
  it('the address is kept trimmed and lower-case', () => {
    assert.equal(openingEmailAddress('  Sam.P@Example.COM '), 'sam.p@example.com');
    assert.equal(openingEmailAddress(42), '');
  });
  it('a stop is insert-only for the server, and the tables are closed to the public', () => {
    assert.match(sql, /REVOKE ALL ON public\.club_opening_email_signups, public\.club_opening_email_stops FROM anon, authenticated;/);
    assert.match(sql, /REVOKE UPDATE, DELETE ON public\.club_opening_email_stops FROM service_role;/);
    assert.match(sql, /GRANT SELECT, INSERT ON public\.club_opening_email_stops TO service_role;/);
  });
});

describe('MUST 5: one answer from both public routes', () => {
  for (const route of ['app/api/public/opening-email/sign-up/route.ts', 'app/api/public/opening-email/take-off/route.ts']) {
    const code = readCode(route);
    it(`${route}: every answer is { ok: true } at the floor`, () => {
      const answers = code.match(/NextResponse\.json\([^)]*\)/g) ?? [];
      assert.deepEqual([...new Set(answers)], ['NextResponse.json({ ok: true })']);
      assert.match(code, /holdUntilFloor\(started\)/);
      assert.doesNotMatch(code, /status:\s*4\d\d|TOO_MANY|throttlePublicForm\(/, 'a throttle answers the same, never a 429');
      assert.match(code, /openingEmailThrottled\(req, orgSlug\)\) return same\(\)/);
      assert.match(code, /body\.website/, 'the trap');
      assert.doesNotMatch(code, /\bafter\(|waitUntil/, 'awaited (Amplify drops work after the answer)');
    });
  }
});

describe('q4: a count, never a list', () => {
  const routes = [
    'app/api/admin/house-league/seasons/[seasonId]/opening-email/route.ts',
    'app/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/opening-email/route.ts',
  ];
  for (const route of routes) {
    it(`${route} answers counts and { ok }, never an address`, () => {
      const code = readCode(route);
      assert.match(code, /NextResponse\.json\(await openingEmailCounts\(/);
      assert.doesNotMatch(code, /from\('club_opening_email|supabaseAdmin/, 'the rows are read only through the counting helper');
    });
  }
  it('the counting helper reads counts (head: true) and the last sent time, no address', () => {
    const server = readCode('lib/opening-email-server.ts');
    const counts = server.slice(server.indexOf('export async function openingEmailCounts'));
    assert.match(counts, /count: 'exact', head: true/);
    assert.doesNotMatch(counts, /select\('[^']*email/);
  });
  it('no other app code touches the two tables (one helper writes and counts; no list endpoint)', () => {
    const files = ['app', 'lib', 'components'].flatMap(dir => [...filesUnder(dir, '.ts'), ...filesUnder(dir, '.tsx')]);
    const touching = files.filter(f => /club_opening_email_(signups|stops)/.test(readCode(f)));
    assert.deepEqual(touching, ['lib/opening-email-server.ts']);
  });
});

describe('MUST 13: production waits for the policy version', () => {
  const TEST = { STRIPE_SECRET_KEY: 'sk_test_x' };
  const LIVE = { STRIPE_SECRET_KEY: 'sk_live_x' };
  it('dev and staging (a test key) are on so the build can be walked', () => {
    assert.equal(openingEmailOn(TEST, null), true);
  });
  it('production is off while no version is set, and before its day', () => {
    assert.equal(openingEmailOn(LIVE, null), false);
    assert.equal(openingEmailOn({}, null), false);
    assert.equal(openingEmailOn(LIVE, '2099-01-01', '2098-12-31'), false);
  });
  it('the switch names a registered Privacy and Data Terms version, once set', () => {
    if (OPENING_EMAIL_POLICY_VERSION === null) return;
    for (const page of ['privacy', 'data-terms'] as const) {
      assert.ok(isPublishedVersion(page, OPENING_EMAIL_POLICY_VERSION), `${page} ${OPENING_EMAIL_POLICY_VERSION}`);
    }
  });
});

describe('the admin line says when it goes', () => {
  it('the Form opens as the club typed it', () => {
    assert.match(formOpensWords('2027-03-01T08:00:00Z') ?? '', /Mar 1, 2027 at 8:00 a\.m\.|Mar 1 at 8:00 a\.m\./);
    assert.equal(formOpensWords(null), null);
  });
});
