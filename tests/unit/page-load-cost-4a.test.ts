/**
 * ASK ONCE PER PAGE (Lighter page loads Stage 4a, 2026-12-18; docs/projects/active/PAGE_LOAD_COST_PLAN.md). The admin hub
 * fired 20 calls on open (the coach-access route six times, one per hook instance), the coach home 18 (the unread count three
 * times, the lineup read twice). The server now hands down what it already knows when it draws the page, and each question
 * is asked once. ⚖ Per request ONLY: every handed-down answer lives in one render and dies with it (owner ruling — no module
 * or cross-request cache of an access, role, plan or coach-access answer).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { filesUnder, readCode, readSource as read } from './_source-code.ts';

const ASSIGNMENTS_FETCH = /\/api\/coaches\/\$\{[^}]+\}\/assignments/;

describe('Stage 4a — the admin side asks nothing about coach access', () => {
  it('nothing under components/admin/ or app/[orgSlug]/admin/ fetches the assignments route', () => {
    const files = [...filesUnder('components/admin', '.tsx'), ...filesUnder('components/admin', '.ts'),
      ...filesUnder('app/[orgSlug]/admin', '.tsx'), ...filesUnder('app/[orgSlug]/admin', '.ts')];
    assert.ok(files.length > 50, 'the walk found the admin files');
    const offenders = files.filter(f => ASSIGNMENTS_FETCH.test(readCode(f)));
    assert.deepEqual(offenders, [], 'the admin layout hands the answer down (AdminCoachAccessSeed); the hub page hands the teams down');
  });

  it('the layout reads it once with the route’s own reader, and the chrome seeds every hook', () => {
    const layout = read('app/[orgSlug]/admin/layout.tsx');
    assert.match(layout, /readCoachAssignmentsFor\(authCtx\.org, authCtx\.user\.id\)\.then\(coachAccessFromAnswer, \(\) => NO_COACH_ACCESS\)/);
    assert.match(layout, /onPreview \|\| isOrgBillingSuspended\(authCtx\.org\)\s*\?\s*Promise\.resolve\(NO_COACH_ACCESS\)/, 'never for a cancelled club or a preview');
    assert.match(read('app/[orgSlug]/admin/AdminChrome.tsx'), /<AdminCoachAccessSeed access=\{coachAccess\}>/);
    const hook = readCode('lib/use-current-org-coach-access.ts');
    assert.match(hook, /const access = useContext\(SeedContext\);/);
    assert.doesNotMatch(hook, /fetch\(/, 'the hook reads the seed and fetches nothing');
    assert.match(read('app/api/coaches/[orgSlug]/assignments/route.ts'), /readCoachAssignmentsAnswer\(ctx\.org\.id, ctx\.user\.id, isTeamWorkspaceOrg\(ctx\.org\)\)/);
  });

  it('the hub page, not the layout, reads the hub-only answers', () => {
    const page = read('app/[orgSlug]/admin/page.tsx');
    assert.ok(page.includes('readCoachAssignmentsFor(org, user.id)'), 'the hub page reads the teams this person coaches');
    for (const reader of ['getPlanGatingMap()', 'readTwoStepOverview(']) {
      assert.ok(page.includes(reader), `the hub page reads ${reader}`);
      assert.ok(!read('app/[orgSlug]/admin/layout.tsx').includes(reader), `the layout (every admin page) must not read ${reader}`);
    }
    const hub = read('components/admin/kit/club/ClubHubKit.tsx');
    assert.match(hub, /closedProgramPlansSentence\(seed\.gating\)/);
    assert.doesNotMatch(hub, /usePlanGating\(/, 'the hub asks nothing about the gating map');
    assert.match(hub, /facts=\{seed\.twoStep\}/);
    assert.doesNotMatch(readCode('components/admin/kit/club/TwoStepOverviewNotice.tsx'), /useEffect/, 'the notice reads nothing itself');
    assert.match(read('app/api/admin/org-settings/two-step/overview/route.ts'), /readTwoStepOverview\(ctx\.org\.id, ctx\.role\)/);
  });

  it('never a module-level or cross-request store for the handed-down answers', () => {
    for (const f of ['lib/coach-assignments-answer.ts', 'lib/coach-access.ts', 'lib/use-current-org-coach-access.ts',
      'lib/two-step-overview.ts', 'lib/coach-last-team.ts', 'lib/use-plan-gating.ts']) {
      const src = readCode(f); // the code, not the comments that name what it must never do
      assert.doesNotMatch(src, /^(?:const|let) \w+ = new (?:Map|WeakMap|Set)\b/m, `${f} holds a module-level store`);
      assert.doesNotMatch(src, /unstable_cache|'use cache'/, `${f} caches across requests`);
      assert.doesNotMatch(src, /^let \w+/m, `${f} keeps module state`);
    }
  });
});

describe('Stage 4a — the portals’ chrome asks once', () => {
  it('both strips take the Workspaces list from their layout', () => {
    assert.match(read('app/[orgSlug]/admin/layout.tsx'), /readWorkspaceDoors\(authCtx\.user\.id, authCtx\.user\.email\)/);
    assert.match(read('app/[orgSlug]/coaches/layout.tsx'), /readWorkspaceDoors\(authCtx\.user\.id, authCtx\.user\.email\)/);
    assert.doesNotMatch(readCode('components/admin/AdminTopStrip.tsx'), /useRoleSummary/);
    assert.match(read('components/coaches/CoachTopStrip.tsx'), /useRoleSummary\(workspaces === undefined\)/);
  });

  it('the coach shell owns the unread count once; the bell and the phone bar read it', () => {
    const chrome = readCode('components/coaches/CoachesChrome.tsx');
    assert.equal(chrome.match(/useNotificationUnread\(/g)?.length, 1);
    assert.match(chrome, /<CoachesBottomNav notifUnread=\{notif\.count\} \/>/);
    assert.doesNotMatch(readCode('components/coaches/CoachesBottomNav.tsx'), /useNotificationUnread/);
    const strip = read('components/coaches/CoachTopStrip.tsx');
    assert.match(strip, /count=\{notifCount\}\s*onCountChange=\{onNotifCountChange\}/);
  });

  it('the strip keeps its doors at one place in the tree (the bell is not remounted when it splits)', () => {
    const strip = readCode('components/coaches/CoachTopStrip.tsx');
    assert.equal(strip.match(/\{doors\}/g)?.length, 1, 'the doors are drawn in ONE place');
    assert.match(strip, /<div className=\{split \? own\.rcell : styles\.doorsHome\}>/);
    assert.match(read('components/coaches/CoachTopStrip.module.css'), /\.doorsHome \{ display: contents; \}/);
  });

  it('the overview asks for lineup analytics once the first setup read has settled', () => {
    const page = read('app/[orgSlug]/coaches/teams/[teamId]/page.tsx');
    assert.match(page, /if \(loading \|\| isClosedTeam \|\| !setupSettled\) return;\n\s+const a = assignments\.find/);
    // Moved deliberately (One app C2-A's /review, 2026-12-21, committed c8d8a1216): a quiet re-read on return never ends an
    // ordinary read's loading state, so the first read still settles it, now behind `!quiet`. Same order, same meaning.
    assert.match(page, /if \(!quiet\) \{ setSetupLoading\(false\); setSetupSettled\(true\); \}/);
  });

  it('a window focus within 30 s of the last worklist answer asks nothing', () => {
    const w = read('lib/admin-worklist.tsx');
    assert.match(w, /const FOCUS_QUIET_MS = 30_000;/);
    assert.match(w, /if \(Date\.now\(\) - lastAnswer >= FOCUS_QUIET_MS\) ask\(\);/);
    assert.match(w, /window\.setInterval\(ask, REFRESH_MS\)/, 'the 90-second timer is unchanged');
  });
});

describe('Stage 4a — the coaches home sends the coach on from the server (Ask 5)', () => {
  it('the last-team cookie holds the team id only, on the club’s /coaches path', async () => {
    const src = read('lib/coach-last-team.ts');
    assert.match(src, /document\.cookie = `\$\{COACH_LAST_TEAM_COOKIE\}=\$\{teamId\}; Path=\/\$\{encodeURIComponent\(orgSlug\)\}\/coaches; Max-Age=\$\{YEAR_SECONDS\}; SameSite=Lax; Secure`;/);
    const { coachLandingPath } = await import('../../lib/coach-last-team.ts');
    const live = [{ teamId: '11111111-1111-1111-1111-111111111111' }, { teamId: '22222222-2222-2222-2222-222222222222' }];
    const closed = [{ teamId: '33333333-3333-3333-3333-333333333333' }];
    assert.equal(coachLandingPath('c', live[1].teamId, live, closed, false), `/c/coaches/teams/${live[1].teamId}`);
    assert.equal(coachLandingPath('c', closed[0].teamId, live, closed, false), `/c/coaches/teams/${closed[0].teamId}/season-end`);
    // A cookie naming a team that is not theirs is ignored, never trusted.
    assert.equal(coachLandingPath('c', '99999999-9999-9999-9999-999999999999', live, closed, true), `/c/coaches/teams/${live[0].teamId}?success=1`);
    assert.equal(coachLandingPath('c', null, [], closed, false), `/c/coaches/teams/${closed[0].teamId}/season-end`);
    assert.equal(coachLandingPath('c', null, [], [], false), null, 'no team: the empty state');
    assert.match(src, /if \(!isUuid\(teamId\) \|\| !orgSlug\) return;/, 'a non-UUID is never written into the cookie line');
  });

  // Owner (a), 2026-12-18: a send-on from the page was measured and saved nothing (it waited for the whole coaches layout);
  // the request gate sends a remembered team on before anything renders.
  const TEAM = '0c656d0b-3f8d-494c-8b12-f1b0b9d670fe';
  const gate = async (path: string, cookie?: string) => {
    const { NextRequest } = await import('next/server');
    const { proxy } = await import('../../proxy.ts');
    return proxy(new NextRequest(`http://localhost:3000${path}`, {
      headers: { host: 'localhost:3000', ...(cookie ? { cookie } : {}) },
    }));
  };

  it('the request gate sends the portal home straight to a remembered team, carrying the query', async () => {
    const res = await gate('/falcons/coaches?success=1', `flhq_coach_last_team=${TEAM}`);
    assert.equal(res.status, 307);
    assert.equal(new URL(res.headers.get('location')!).pathname + new URL(res.headers.get('location')!).search,
      `/falcons/coaches/teams/${TEAM}?success=1`);
    assert.equal(res.headers.get('cache-control'), 'private, no-store', 'a per-browser answer is never cached');
  });

  it('nothing usable remembered, or any other portal page: no send-on', async () => {
    for (const [path, cookie] of [['/falcons/coaches', undefined], ['/falcons/coaches', 'flhq_coach_last_team=x; Path=/'],
      ['/falcons/coaches/billing', `flhq_coach_last_team=${TEAM}`], [`/falcons/coaches/teams/${TEAM}`, `flhq_coach_last_team=${TEAM}`]] as const) {
      const res = await gate(path, cookie);
      assert.equal(res.headers.get('location'), null, `${path} with ${cookie ?? 'no cookie'}`);
    }
  });

  it('only a team that is the coach’s own is ever remembered, and a stale one is forgotten', () => {
    const sidebar = readCode('components/coaches/CoachesSidebar.tsx');
    assert.match(sidebar, /if \(!ownsTeam\(urlTeamId, assignments, closedAssignments\)\) return;\s+rememberLastTeam\(orgSlug, urlTeamId\);/);
    const overview = readCode('app/[orgSlug]/coaches/teams/[teamId]/page.tsx');
    assert.match(overview, /const notTheirs = !loading && !ownsTeam\(teamId, assignments, closedAssignments\);/);
    assert.match(overview, /if \(!notTheirs \|\| !remembersTeam\(orgSlug, teamId\)\) return;\s+forgetLastTeam\(orgSlug, teamId\);\s+router\.replace\(/);
    assert.match(readCode('components/coaches/CoachesHomeRedirector.tsx'), /if \(ownsTeam\(lastId, assignments, closedAssignments\)\) rememberLastTeam/);
  });

  it('the home itself is the first visit’s browser fallback only', () => {
    const page = readCode('app/[orgSlug]/coaches/page.tsx');
    assert.match(page, /return <CoachesHomeRedirector orgSlug=\{orgSlug\} \/>;/);
    assert.doesNotMatch(page, /redirect\(|cookies\(/, 'no second send-on on the page');
    assert.match(read('app/[orgSlug]/coaches/layout.tsx'), /readCoachPortalTeams\(authCtx\.org\.id, authCtx\.user\.id, isTeamWorkspace\)/);
  });
});
