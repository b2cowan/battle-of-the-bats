import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SPONSORSHIPS_WORDS as W } from '../../lib/club-sponsorships-words.ts';
import { sponsorshipsDealId, sponsorshipsReportSponsorId, sponsorshipsTabs } from '../../lib/admin-kit-nav.ts';
import { between, readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE SPONSOR REPORT, ITS GUARDS (Club Website Enhancements Stage 5, Session 5C; plan §7 "Stage 5 asks S1–S18, RULED
 * 2026-12-03"; build prompt CLUB_WEBSITE_STAGE5_BUILD_PROMPT.md "Session 5C" item 7; drawing tabs 6, 7 and 11). The rules
 * themselves are club-sponsor-report.test.ts; the sum is mig 593 (tests/sql/club-sponsor-count-totals-fixture.sql).
 *
 *   · S11: a Report tab between Sponsors and Setup; one sponsor's page is a record page under it.
 *   · A report names that sponsor only: never another sponsor, a person or a time of day; the byline is the club's own
 *     contact, never the person who pressed Print.
 *   · It only READS: the two routes answer GET and nothing else, and neither screen writes, so a locked year offers no write.
 *   · S12 A: the product sends nothing — no email, no private link, no path into the offer email.
 *   · S6: no rate anywhere, never a bare zero; the club side says "fiscal year", never "season".
 *   · Print is off, and nothing prints, when there is nothing to report.
 *   · Never "people", "views", "reach" or "impressions".
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const TAB = 'components/admin/kit/club/sponsorships/ReportScreen.tsx';
const PAGE = 'components/admin/kit/club/sponsorships/SponsorReportScreen.tsx';
const API = 'components/admin/kit/club/sponsorships/report-api.ts';
const ROUTE = 'app/api/admin/sponsorships/report/route.ts';
const ONE = 'app/api/admin/sponsorships/report/[sponsorId]/route.ts';
const RULES = 'lib/club-sponsor-report.ts';
const SERVER = 'lib/club-sponsor-counting-server.ts';

/** Every word the Report tab and the sponsor's page can show. */
const R = W.report;
const P = W.sponsorPage;
const words: string[] = [
  ...(Object.values(R) as unknown[]).filter((v): v is string => typeof v === 'string'),
  ...(Object.values(P) as unknown[]).filter((v): v is string => typeof v === 'string'),
  R.ofShowing(5), R.began('Dec 14, 2026'), R.beganPhone('Dec 14, 2026'), R.countingSince('Mar 15, 2027'), R.pageOpens('1,216', false),
  R.clicked('14'), R.open('Miller Foods'), R.footnote('Dec 14, 2026'), R.nothingCountedSub('Dec 14, 2026'),
  P.nothingYetSub('Harbour Bakery', 'Mar 15, 2027'), P.nothingInYear('Harbour Bakery'), P.subtitle('2026–27'),
  P.range('Dec 14, 2026', 'Mar 22, 2027'), P.division('U9 Rookie'), P.tournament('Spring Classic'), ...P.notes('Dec 14, 2026'),
  P.byline('UAT Rep Club', 'Mar 22, 2027', 'info@example.com'), W.sponsors.notShowingGated, W.tabs.report,
];

describe('the Report tab sits between Sponsors and Setup (S11)', () => {
  it('in the place\'s tab row', () => {
    assert.deepEqual(sponsorshipsTabs('/c/admin').map(t => t.id), ['deals', 'packages', 'sponsors', 'report', 'setup']);
  });
  it('one sponsor\'s page is a record under it, never read as a deal', () => {
    assert.equal(sponsorshipsReportSponsorId('/c/admin/sponsorships/report/abc', '/c/admin'), 'abc');
    assert.equal(sponsorshipsReportSponsorId('/c/admin/sponsorships/report', '/c/admin'), null);
    assert.equal(sponsorshipsDealId('/c/admin/sponsorships/report', '/c/admin'), null);
    assert.equal(sponsorshipsDealId('/c/admin/sponsorships/report/abc', '/c/admin'), null);
  });
});

describe('it only reads, so a locked year offers no write', () => {
  it('the two routes answer GET and nothing else, behind the Sponsorships gate', () => {
    for (const f of [ROUTE, ONE]) {
      const code = readCode(f);
      assert.match(code, /export const GET = withObservability/, f);
      assert.doesNotMatch(code, /export const (POST|PATCH|PUT|DELETE)\b/, f);
      assert.match(code, /requireSponsorships\(req\)/, f);
    }
  });
  it('neither screen sends anything', () => {
    for (const f of [TAB, PAGE, API]) assert.doesNotMatch(readCode(f), /\bsend\(|method:\s*'(POST|PATCH|DELETE)'/, f);
  });
  it('the read writes nothing: the server reads the one sum and two selects', () => {
    const code = readCode(SERVER);
    assert.doesNotMatch(code, /\.(insert|update|upsert|delete)\(/);
    assert.match(code, /rpc\('club_sponsor_count_totals'/);
  });
});

describe('a report names that sponsor only (drawing tab 7; tab 11 guards)', () => {
  it('the sponsor\'s page is built from that sponsor\'s own counts', () => {
    assert.match(readCode(ONE), /read\.totals\.filter\(t => t\.sponsorId === sponsorId\)/);
  });
  it('the reads hold no person, no contact of a family and no time of day', () => {
    const code = readCode(SERVER);
    for (const sel of code.match(/\.select\('([^']*)'\)/g) ?? []) {
      assert.doesNotMatch(sel, /email|phone|user|by\b|_by|guardian|player|family|address/i, sel);
    }
    // A place's made time is turned into its Toronto DAY at once; no clock is ever sent.
    assert.match(code, /madeOn: tournamentToday\(new Date\(p\.createdAt!\)\)/);
  });
  it('the byline is the club\'s own contact, never the person who pressed Print', () => {
    const code = readCode(ONE);
    assert.match(code, /readSettings\(org\.id\)\.then\(settings => offerContactOf\(org\.id, settings\)\)/);
    assert.doesNotMatch(code, /ctx\.(user|email|userId)|actorOf|displayName/);
  });
  it('the screens print no time of day', () => {
    for (const f of [TAB, PAGE]) assert.doesNotMatch(readCode(f), /formatTime|toLocaleTimeString|created_at|\bat \$\{/, f);
  });
});

describe('the product sends nothing (S12 A)', () => {
  it('no email, no private link, and no path into the offer email', () => {
    // What the report's own files import (the shared kit they reach is the whole admin, and is not the report's to judge).
    for (const f of [TAB, PAGE, API, ROUTE, ONE, RULES, SERVER]) {
      for (const imp of readCode(f).match(/from '[^']+'/g) ?? []) {
        assert.doesNotMatch(imp, /offer-send|offer-email|sponsor-offer|email-send|send-email|mailer|deal-link/i, `${f} imports ${imp}`);
      }
    }
    for (const f of [TAB, PAGE]) assert.doesNotMatch(readCode(f), /mailto:|navigator\.share|clipboard/i, f);
    for (const s of words) assert.doesNotMatch(s, /\bemail this\b|\bsend (it|this) to\b/i, s);
  });
});

describe('the words (S6, S9, plan §10)', () => {
  it('never people, views, reach or impressions', () => {
    const NEVER = /\b(people|person|views?|viewers?|reach|impressions?|visitors?)\b/i;
    // The footnote's two honest negations are the one place these words may stand: they say what a count is NOT.
    const said = (s: string) => s.replace('It is not a count of people', '').replace('the same person opening a page twice', '');
    for (const s of words) assert.doesNotMatch(said(s), NEVER, s);
  });
  it('no rate anywhere', () => {
    for (const s of words) assert.doesNotMatch(s, /%|\brate\b|\bper (visit|open|page|day)\b|\bclick-through\b/i, s);
    for (const f of [TAB, PAGE, RULES]) assert.doesNotMatch(readCode(f), /\/\s*(row\.|r\.|f\.)?opens\b|\* 100|toFixed|percent/i, f);
  });
  it('the club side says "fiscal year", never "season"', () => {
    for (const s of words) assert.doesNotMatch(s, /\bseason/i, s);
  });
  it('the numbers can go up as well as down (5B carry; never "runs low")', () => {
    for (const s of [R.footnote('Dec 14, 2026'), P.notes('Dec 14, 2026').join(' ')]) {
      assert.match(s, /raise or lower the numbers/);
      assert.match(s, /not audited\.? (and are|They are) provided as counted/);
      assert.match(s, /not a count of people/);
      assert.doesNotMatch(s, /runs? low|never high/i);
    }
  });
  it('the groups and columns read as drawn', () => {
    assert.deepEqual([R.counted, R.notCounted], ['Counted', 'Not counted']);
    assert.deepEqual([R.colBusiness, R.colShowsOn, R.colOpens, R.colClicked, R.colSince], ['Business', 'Shows on', 'Page opens', 'Clicked', 'Counting since']);
    assert.equal(P.colPages, 'Pages that named you');
  });
});

describe('never a bare zero; no page-open total (S6; opens belong to the page)', () => {
  it('the tab draws a dash with its reason, never a 0', () => {
    const code = readCode(TAB);
    assert.match(code, /row\.opens > 0\s*\n?\s*\?/);
    assert.match(code, /f\.clicks > 0 \? count\(f\.clicks\) : '—'/);
    assert.doesNotMatch(code, /figOpens|totalOpens|opensTotal/);
  });
  it('the figures carry no opens', () => {
    const figures = between(readCode(RULES), 'figures: {', '};', 'the report\'s figures');
    assert.doesNotMatch(figures, /opens/);
  });
});

describe('Print is off, and nothing prints, with nothing to report', () => {
  it('the button is disabled and the printed copy absent while the page is empty', () => {
    const code = readCode(PAGE);
    assert.match(code, /disabled=\{page\.empty\}/);
    assert.match(code, /\{!page\.empty && \(/);
    const after = code.slice(code.indexOf('{!page.empty && ('));
    assert.ok(after.includes('<PrintedPage'), 'the printed copy sits inside the not-empty branch');
    assert.equal((code.match(/<PrintedPage/g) ?? []).length, 1);
  });
});
