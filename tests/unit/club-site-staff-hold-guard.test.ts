import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { filesUnder, readCode, readSource } from './_source-code.ts';

/**
 * OUR STAFF TAKE A NEWS POST OR A TROPHY OFF A CLUB'S SITE, AND NOTHING THE CLUB PRESSES BRINGS IT BACK (Club Website Stage 8
 * follow-ups, Phase D, Session 2; T17, D1, D2; mig 623; owner 2026-12-09 Q1: the hold starts at tell).
 *
 * The database is the hold (tests/sql/club-site-staff-hold-fixture.sql proves it on dev, 8 of 8). These guards pin what the
 * database cannot see:
 *   1. the migration keeps its shape: the put back answers 'held' BEFORE a skipped win is deleted (else a held skipped win comes
 *      back through Ready to post), the triggers are on the tables (every route), and the record has no column for the words;
 *   2. a staff take-down never reads "Automatic" on the club's News list (Phase D's guard);
 *   3. the club's Put it back asks about the hold before the name question (a held item never asks the club to confirm a name
 *      for a post that cannot go up);
 *   4. the Story and the audit values carry the kind and the item's id only: never the words, never a person;
 *   5. only our staff's route reaches the staff steps.
 */

const MIG = readSource('supabase/migrations/623_our_staff_can_take_a_post_or_trophy_off_a_club_site.sql');
const fn = (name: string): string => {
  const start = MIG.indexOf(`FUNCTION public.${name}(`);
  assert.ok(start >= 0, `mig 623 defines ${name}`);
  return MIG.slice(start, MIG.indexOf('END $$;', start));
};

describe('the staff hold (mig 623)', () => {
  it('the put back answers held before a skipped win is deleted', () => {
    const body = fn('news_post_put_back');
    const held = body.indexOf("RETURN 'held'");
    const skipped = body.indexOf("taken_down_reason = 'skipped'");
    assert.ok(held > 0 && skipped > held, 'held is answered first');
    assert.ok(!/RAISE EXCEPTION/.test(body), 'the put back never throws (the win rule runs it from a score change)');
  });

  it('the hold sits on the tables, so every route is covered', () => {
    assert.match(MIG, /CREATE TRIGGER news_posts_staff_hold BEFORE UPDATE ON public\.news_posts/);
    assert.match(MIG, /CREATE TRIGGER club_trophies_staff_hold BEFORE INSERT OR UPDATE ON public\.club_trophies/);
    assert.match(fn('news_posts_staff_hold'), /NEW\.state = 'on_site' AND OLD\.state <> 'on_site' AND club_site_post_held/);
  });

  it('the request record has no column for the words, the parent or the child', () => {
    const table = MIG.slice(MIG.indexOf('CREATE TABLE IF NOT EXISTS public.club_site_staff_requests'), MIG.indexOf('CREATE UNIQUE INDEX'));
    const columns = [...table.matchAll(/^\s{2}([a-z_]+)\s+(?:uuid|text|date|timestamptz|boolean)/gm)].map(m => m[1]);
    assert.ok(columns.length >= 20, `read ${columns.length} columns`);
    const wordy = columns.filter(c => /headline|details|own_line|words|name|parent_|child|player|guardian|event_name|team_name/.test(c)
      && c !== 'parent_wrote_on');
    assert.deepEqual(wordy, []);
  });
});

describe('the club side of the hold', () => {
  const desk = readCode('lib/club-news-desk.ts');

  it('a staff take-down reads as FieldLogicHQ, never "Automatic"', () => {
    assert.match(desk, /const by = reason === 'staff' \? W\.byFieldLogicHQ/);
    assert.match(desk, /reason === 'staff' \? W\.takenDownByStaff/);
    const words = readCode('lib/club-news-words.ts');
    const staff = words.match(/takenDownByStaff: '([^']+)'/)?.[1] ?? '';
    assert.ok(staff && !/automatic/i.test(staff), staff);
  });

  it('Put it back asks about the hold before the name question', () => {
    const news = desk.slice(desk.indexOf('export async function putDeskPostBack'));
    assert.ok(news.indexOf("code: 'held'") > 0 && news.indexOf("code: 'held'") < news.indexOf('nameGate('));
    const trophies = readCode('lib/club-trophies-desk.ts');
    const back = trophies.slice(trophies.indexOf('export async function putTrophyBack'));
    assert.ok(back.indexOf("code: 'held'") > 0 && back.indexOf("code: 'held'") < back.indexOf('nameHits('));
  });
});

describe('the record keeps no words', () => {
  it('the Story reads only the kind and the outcome', () => {
    const story = readCode('lib/platform-story.ts');
    const block = story.slice(story.indexOf("r.action === 'site_item_told'"), story.indexOf("r.action === 'cancel_subscription'"));
    const read = [...block.matchAll(/v\?\.([a-zA-Z]+)/g)].map(m => m[1]);
    assert.deepEqual([...new Set(read)].sort(), ['kind', 'stillDown', 'urgent']);
  });

  it('the audit values are the kind and the item id', () => {
    const route = readCode('app/api/platform-admin/orgs/[id]/site-items/route.ts');
    assert.match(route, /const valuesOf = \(f: StaffSiteFacts, extra\?: Record<string, unknown>\) => \(\{ kind: f\.kind, itemId: f\.itemId, \.\.\.extra \}\)/);
  });
});

describe('only our staff reach the staff steps', () => {
  it('the staff steps are called from one module, imported by the staff route only', () => {
    const files = ['app', 'components', 'lib'].flatMap(d => [...filesUnder(d, '.ts'), ...filesUnder(d, '.tsx')])
      .filter(rel => !rel.endsWith('.test.ts'));
    const callers = files.filter(rel => /club_site_staff_(tell|take_off|put_back)/.test(readCode(rel)));
    assert.deepEqual(callers, ['lib/club-site-staff.ts']);
    const importers = files.filter(rel => /from '@\/lib\/club-site-staff'|from '\.\/club-site-staff'/.test(readCode(rel)));
    assert.deepEqual(importers.sort(), ['app/api/platform-admin/orgs/[id]/site-items/route.ts', 'app/platform-admin/orgs/[id]/SiteItemTakedownWindow.tsx']);
  });
  it('the staff module only reads the two tables: every change goes through a staff step', () => {
    const staff = readCode('lib/club-site-staff.ts');
    assert.doesNotMatch(staff, /from\('(news_posts|club_trophies|club_site_staff_requests)'\)[\s\S]{0,40}\.(update|insert|upsert|delete)\(/);
  });

  it('every refusal the hold triggers raise is one the club desks read as held (else a stale screen gets a 500)', () => {
    // isHoldRefusal's pattern, read from the source (the module is server-only, so it is not imported here).
    const src = readCode('lib/club-site-holds.ts');
    const m = /export const isHoldRefusal[\s\S]*?e\.code === '23514' && \/((?:[^/\\]|\\.)+)\/\.test/.exec(src);
    assert.ok(m, 'isHoldRefusal tests check_violation against one pattern');
    const pattern = new RegExp(m[1]);
    const isHoldRefusal = (e: { code: string; message: string }) => e.code === '23514' && pattern.test(e.message);
    // Left out: "never written already taken off" (no club write ever creates a row already down by our staff).
    const raised = [...['news_posts_staff_hold', 'club_trophies_staff_hold'].map(fn).join('\n')
      .matchAll(/RAISE EXCEPTION '((?:[^']|'')+)' USING ERRCODE = 'check_violation'/g)].map(m => m[1].replace(/''/g, "'"))
      .filter(message => !/never written already/.test(message));
    assert.ok(raised.length >= 4, 'the hold triggers raise their refusals');
    for (const message of raised) assert.ok(isHoldRefusal({ code: '23514', message }), `read as held: ${message}`);
  });
});
