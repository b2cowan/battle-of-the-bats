import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { between, functionBody, readCode, sourceExists } from './_source-code.ts';
import { mergePdfSettings, pdfSettingsPatch, unchangedSince } from '../../lib/pdf-settings-save.ts';
import { PAST_SEASON_WORDS } from '../../lib/past-season-words.ts';
import { usageText } from '../../lib/shared-library-words.ts';

/** Club seats and navigation Stage 5, Session 5B (owner 2026-12-30): the screens. The tab lists are in club-stage13i-places-guard
 *  and team-structure-stage2a; the standings words in league-standings. */
const A = 'app/api/admin/rep-teams';

describe('Waiting on you (ask 3)', () => {
  const waiting = readCode('lib/rep-teams-waiting.ts');
  it('counts and lists by the approve route’s own rule, and never sends an email address', () => {
    assert.match(functionBody(waiting, 'countInvitesWaiting'), /answerableTeamIds\(ctx, teams\)/);
    assert.match(functionBody(waiting, 'readInvites'), /answerableTeamIds\(ctx, rows\)/);
    assert.doesNotMatch(waiting, /invited_email|\bemail\b['":,]|\.email\b/i);
    assert.match(waiting, /coach: cleanName\(m\.coachName\)/);
    assert.match(waiting, /answersMoves = \(ctx: AuthContextWithRole\): boolean => ctx\.role === 'owner' \|\| ctx\.role === 'admin'/);
  });
  it('a failed read is said, never an empty band', () => {
    assert.match(readCode('app/[orgSlug]/admin/rep-teams/page.tsx'), /waiting === 'failed' && <p className=\{repKit\.notes\} role="status">\{RW\.waitingFailed\}/);
  });
  it('an archived team’s invite is not approved, and a yes is held to its own team and club', () => {
    assert.match(readCode(`${A}/teams/[teamId]/coaches/invites/[inviteId]/route.ts`), /if \(team\.isArchived\)[\s\S]*approveAssistantInvite\(inviteId, \{ id: team\.id, orgId: ctx\.org\.id \}\)/);
    assert.match(functionBody(readCode('lib/assistant-invites.ts'), 'approveAssistantInvite'), /\.eq\('team_id', team\.id\)\.eq\('org_id', team\.orgId\)/);
  });
  it('only an invite still waiting is approved or declined, and an approved link’s seven days start then', () => {
    const invites = readCode('lib/assistant-invites.ts');
    for (const fn of ['approveAssistantInvite', 'declineAssistantInvite']) assert.match(functionBody(invites, fn), /\.eq\('status', 'pending_approval'\)/, fn);
    assert.match(functionBody(invites, 'approveAssistantInvite'), /expires_at: new Date\(Date\.now\(\) \+ INVITE_LINK_DAYS \* 86_400_000\)/);
  });
  it('the old Assistant coaches address opens Teams, and its route is gone', () => {
    assert.match(readCode('app/[orgSlug]/admin/rep-teams/assistant-coaches/page.tsx'), /redirect\(`\/\$\{encodeURIComponent\(orgSlug\)\}\/admin\/rep-teams`\)/);
    assert.ok(!sourceExists(`${A}/assistant-coaches/route.ts`));
  });
});

describe('Tags, awards and drills (ask 6)', () => {
  it('renaming a drill sends and saves the name alone: its minutes, words and tags stay', () => {
    const route = readCode(`${A}/shared-drills/[drillId]/route.ts`);
    assert.match(route, /Object\.entries\(parsed\.drill\)\.filter\(\(\[key\]\) => body\[key\] !== undefined\)/);
    assert.match(route, /updateRepTeamDrill\(drillId, scope, sent\)/);
    assert.doesNotMatch(route, /updateRepTeamDrill\([^)]*parsed\.drill\)/, 'the validator’s blanks never reach the drill');
  });
  it('bringing back a retired award or drill is held to the same limit as adding one', () => {
    assert.match(readCode(`${A}/shared-drills/[drillId]/route.ts`), />= MAX_SHARED_DRILLS_PER_ORG/);
    assert.match(readCode(`${A}/shared-award-types/[typeId]/route.ts`), />= MAX_SHARED_AWARD_TYPES/);
  });
  it('a tag’s usage counts this club’s teams only, and only for the owner and admins', () => {
    const read = between(readCode('lib/db.ts'), 'export async function getOrgSharedTagUsage', 'export async function getOrgSharedTag(');
    assert.match(read, /\.eq\('host\.org_id', orgId\)/);
    const route = readCode(`${A}/shared-tags/[tagId]/route.ts`);
    assert.match(functionBody(route, 'gate'), /role !== 'owner' && ctx!?\.role !== 'admin'/);
    const get = between(route, 'export const GET', 'export const PATCH');
    assert.ok(get.indexOf('gate(ctx)') < get.indexOf('getOrgSharedTag(tagId, ctx!.org.id)'));
    assert.match(get, /if \(!tag\) return/);
  });
  it('says what a tag is on in plain words', () => {
    assert.equal(usageText({ games: 2, expenses: 0, fundraisers: 0, teams: 1 }), '2 games on 1 team');
    assert.equal(usageText({ games: 0, expenses: 1, fundraisers: 3, teams: 2 }), '1 expense and 3 fundraisers across 2 teams');
    assert.equal(usageText({ games: 0, expenses: 0, fundraisers: 0, teams: 0 }), null, 'an unused tag never reads "0 games"');
  });
});

describe('PDF settings (ask 7)', () => {
  const stored = { headerLine1: 'Ridge', footerText: 'See you Sunday', accentColor: '#112233', showPageNumbers: false, logoDataUrl: 'data:x', logoDerived: { source: 'a', dataUrl: 'b' } };
  it('one row saved alone keeps every other row, and the print logo', () => {
    assert.deepEqual(mergePdfSettings(stored, pdfSettingsPatch({ orientation: 'landscape' })), { ...stored, orientation: 'landscape' });
  });
  it('a line sent blank clears that line alone; a key of the wrong kind changes nothing', () => {
    const { footerText: _gone, ...rest } = stored;
    assert.deepEqual(mergePdfSettings(stored, pdfSettingsPatch({ footerText: '  ' })), rest);
    assert.deepEqual(pdfSettingsPatch({ showPageNumbers: 'yes', accentColor: 'red', orientation: 'sideways', headerLine1: 4 }), {});
  });
  it('nobody can turn the FieldLogicHQ line off, or store the notes keys no PDF reads', () => {
    assert.deepEqual(pdfSettingsPatch({ showBranding: false, includePlayerNotes: true, includeInternalNotes: true }), {});
    const resolve = between(readCode('lib/export/resolve-pdf-settings.ts'), 'export async function resolveOrgPdfSettings', 'export function applyTeamLook');
    assert.match(resolve.slice(resolve.lastIndexOf('return {')), /\.\.\.stored,[\s\S]*showBranding: true,\s*\}/, 'after what is stored, so an old switch changes nothing');
  });
  it('the save reads what is stored and writes the merge, owner and admin only', () => {
    const post = readCode('app/api/admin/org/pdf-settings/route.ts').split('export const POST')[1];
    assert.ok(post.indexOf("ctx.role !== 'owner' && ctx.role !== 'admin'") < post.indexOf('pdfSettingsPatch(body)'));
    assert.match(post, /mergePdfSettings\(stored, patch\)/);
    assert.match(post, /for \(const \[column, value\] of unchangedSince\(stored\)\)/, 'two people saving at once: neither answer is put back');
  });
  it('a write lands only while every key a save can write still reads as it did', () => {
    const was = Object.fromEntries(unchangedSince(stored));
    assert.equal(was['pdf_settings->>headerLine1'], 'Ridge');
    assert.equal(was['pdf_settings->>showPageNumbers'], 'false');
    assert.equal(was['pdf_settings->>includeGuardianContacts'], null, 'not stored yet');
    assert.ok(!Object.keys(was).some(k => /logo/i.test(k)), 'never the picture: it is too long for a filter');
    assert.deepEqual(pdfSettingsPatch({ logoDataUrl: 'data:image/png;base64,AA' }), {}, 'no request stores a logo');
  });
});

describe('Windows that save each answer on its own', () => {
  const windows = ['PdfSettingsWindows.tsx', 'RepTeamsSetup.tsx', 'shared-library/ItemWindows.tsx'].map(f => readCode(`components/admin/kit/club/${f}`));
  it('leaving saves what is typed: ×, Escape and Back go through `leave`', () => {
    for (const w of windows) assert.match(w, /onClose=\{\(\) => void leave\(/);
  });
  it('nothing is disabled by a save in flight: a press straight from a field would be swallowed', () => {
    for (const w of windows) assert.doesNotMatch(w, /disabled=\{saving\}|busy=\{saving\}/);
  });
});

describe('One past season (ask 10)', () => {
  const page = readCode('app/[orgSlug]/admin/rep-teams/teams/[teamId]/history/[yearId]/page.tsx');
  it('three folds, Roster open, and no Documents', () => {
    assert.deepEqual([...page.matchAll(/<Fold title=\{W\.(\w+)\}/g)].map(m => m[1]), ['roster', 'schedule', 'coaches']);
    assert.match(page, /<Fold title=\{W\.roster\}[^>]*\bopen>/);
    assert.doesNotMatch(page, /Documents|role="tab"/);
  });
  it('any of its four reads failing says so with a way to try again', () => {
    assert.match(page, /if \(!pyRes\.ok \|\| !rosterRes\.ok \|\| !eventsRes\.ok\) throw new Error\(\);/);
    assert.match(page, /if \(!coachesRes\.ok\) throw new Error\(\);/);
    assert.match(page, /<LoadFailed title=\{W\.seasonFailed\} onRetry=/);
  });
  it('an active player says nothing; anyone else says why', () => {
    assert.equal(PAST_SEASON_WORDS.playerState('active'), null);
    assert.equal(PAST_SEASON_WORDS.playerState('callup'), 'Call-up');
    assert.equal(PAST_SEASON_WORDS.playerState('released'), 'Inactive');
  });
});
