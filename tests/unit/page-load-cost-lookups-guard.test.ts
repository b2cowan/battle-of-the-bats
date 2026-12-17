/**
 * ONE LOOKUP PER SERVER PASS (Lighter page loads Stage 2; docs/projects/active/PAGE_LOAD_COST_PLAN.md). A page's layouts
 * and the page each ask who is signed in, which club, its membership and its plan; before Stage 2 each asked the database
 * again (the 2026-12-17 probe: 25–95 sign-in checks and 30–65 club reads for one page open). These reads go through React
 * `cache()`: once per request, read fresh on the next. ⚖ Per request ONLY: the answers are one person's access and one
 * club's plan (money correctness), so a module-level or cross-request cache is refused here.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const read = (f: string) => readFileSync(path.join(ROOT, f), 'utf8');

describe('Stage 2 — each per-render read is once per request', () => {
  it('the sign-in check: both page readers share getSessionTwoStep', () => {
    assert.match(read('lib/api-auth.ts'), /export const getSessionTwoStep = cache\(/);
    assert.match(read('lib/supabase-server.ts'), /export const getAuthUserCached = cache\(async \(\) => \{\s*const state = await getSessionTwoStep\(\);/);
  });

  it('memberships, the accepted member, the club by address and its grants are request-cached', () => {
    const auth = read('lib/api-auth.ts');
    assert.match(auth, /const readMemberOrgRows = cache\(async \(userId: string\)/);
    assert.match(auth, /export const getAcceptedMember = cache\(async function getAcceptedMember\(orgId: string, userId: string\)/);
    assert.match(read('lib/db.ts'), /export const getOrganizationBySlug = cache\(async \(slug: string\)/);
    const grants = read('lib/entitlement-grants.ts');
    assert.match(grants, /const runningGrantsForOrg = cache\(async \(orgId: string\)/);
    assert.match(grants, /const rows = enabled \? await runningGrantsForOrg\(org\.id\) : \[\];/);
  });

  it('never a module-level or cross-request store for access or plan answers', () => {
    for (const f of ['lib/api-auth.ts', 'lib/supabase-server.ts', 'lib/entitlement-grants.ts']) {
      assert.doesNotMatch(read(f), /^(?:const|let) \w+ = new (?:Map|WeakMap)\b/m, `${f} holds a module-level cache`);
      assert.doesNotMatch(read(f), /unstable_cache|'use cache'/, `${f} caches across requests`);
    }
  });
});

describe('Stage 3 — the club home counts its open events in one read', () => {
  it('Open now reads the counts once for all its events, and the boxes use them', () => {
    const door = read('lib/club-event-public-server.ts');
    const openNow = door.slice(door.indexOf('export async function readOpenNowEvents'), door.indexOf('export type ComingUpEvent'));
    assert.match(openNow, /const counted = await readPeopleComingMany\(events\.map\(\(\{ event \}\) => event\.id\)\);/);
    assert.match(openNow, /readSignupBox\(event, org\.id, now, counted\)/);
  });

  it("the event page's own box keeps its single live read", () => {
    const door = read('lib/club-event-public-server.ts');
    assert.match(door, /readEventPageBox = \(event: ClubEvent, orgId: string\): Promise<SignupBox> => readSignupBox\(event, orgId\);/);
    assert.match(door, /readSignupBox\(found\.event, found\.org\.id\), readEventSignupForm/);
  });

  it('a count the page did not read is read on its own, never guessed as 0', () => {
    assert.match(read('lib/club-event-signup-server.ts'), /const coming = counted\?\.get\(event\.id\) \?\? await readPeopleComing\(event\.id\);/);
  });

  it('the database step wraps the one count rather than re-implementing it', () => {
    const sql = read('supabase/migrations/659_the_club_home_counts_its_open_events_once.sql');
    assert.match(sql, /public\.club_event_people_coming\(e\.id\)/);
    assert.doesNotMatch(sql, /club_event_signup_people|club_event_payments/, 'the count lives in club_event_people_coming only');
    assert.match(sql, /grant execute on function public\.club_event_people_coming_many\(uuid\[\]\) to service_role;/);
  });
});
