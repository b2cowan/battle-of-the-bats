/**
 * seed-club-seats-stage3.mjs — dev fixtures for Club seats Stage 3 (Session 3A): the seats a club hands out below Admin.
 *
 * ADDS to the standing `uat-rep-club` fixture (scripts/seed-club-fixture.mjs, which this script never touches or rebuilds).
 * Idempotent: every row is found first and updated or left alone, so a re-run changes nothing harmful. It only ever sets a
 * password on a NEW login of its own (ensureFixtureUser skips the reset when the password already works) and never signs
 * an existing user out.
 *
 *   node --env-file=.env.local scripts/seed-club-seats-stage3.mjs
 *
 * Sign-ins (all `UATPassword2026!`), org `uat-rep-club`:
 *   uat-club-head-rep@uat-rep-club.local      Head of rep teams — staff, NOT limited, runs every level (`runs_every_level`)
 *   uat-club-head-senior@uat-rep-club.local   Head of Senior — staff, limited to Senior, runs it (People on, people_files off)
 *   uat-club-fields@uat-rep-club.local        Fields volunteer — staff, `fields_permits` only
 *   uat-club-website@uat-rep-club.local       Website volunteer — staff, `website_announcements` + site/news/sponsors/communications
 *   uat-club-membership@uat-rep-club.local    Member manager — staff, `module_members` + `manage_members`
 *   uat-club-owner2@uat-rep-club.local        A SECOND owner (Session 3C)
 * Coaches (existing logins, reused):
 *   Sam Whitford (uat-club-coach-15aa@…) is head coach on 15U AA (Senior) and gets an ASSISTANT seat on 13U AAA (Junior) —
 *     a coach in two levels, for the level head's walk.
 *   Taylor Brooks (uat-club-coach-14aa@…) coaches Senior only (14U AA head, 15U AAA assistant) and gets a SAVED first aid
 *     certificate (a small PDF) in People.
 *
 * ⚠ DEV ONLY: refuses to run unless the Supabase URL is the DEV project (and always refuses the production one).
 */
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { ensureFixtureUser, findUserByEmail } from './lib/fixture-user.mjs';

const PROD_REF = 'qcttcboqysynwcdyghil';
const DEV_REF = 'npgnrxaitgbtbtvvykto';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('✗ Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. Run with --env-file=.env.local'); process.exit(1); }
if (url.includes(PROD_REF)) { console.error('✗ Refusing to run: that is the PRODUCTION project.'); process.exit(1); }
if (!url.includes(DEV_REF)) { console.error('✗ Refusing to run: the Supabase URL is not the known DEV project.'); process.exit(1); }

const db = createClient(url, key, { auth: { persistSession: false } });
const PASSWORD = 'UATPassword2026!';
const ORG_SLUG = 'uat-rep-club';
const nowIso = new Date().toISOString();

const die = (label, error) => { if (error) { console.error(`✗ ${label}: ${error.message}`); process.exit(1); } };
const ok = (m) => console.log(`  ✓ ${m}`);
const head = (m) => console.log(`\n── ${m} ${'─'.repeat(Math.max(0, 74 - m.length))}`);
async function one(label, q) { const { data, error } = await q; die(label, error); return data; }

const org = await one('org', db.from('organizations').select('id, name, plan_id').eq('slug', ORG_SLUG).maybeSingle());
if (!org) { console.error(`✗ ${ORG_SLUG} does not exist on dev. Build it first: node --env-file=.env.local scripts/seed-club-fixture.mjs`); process.exit(1); }
const orgId = org.id;
head(`Club seats Stage 3 fixtures on ${org.name} (${orgId})`);

const groups = await one('groups', db.from('rep_team_groups').select('id, name').eq('org_id', orgId));
const groupId = (name) => groups.find(g => g.name === name)?.id;
if (!groupId('Senior') || !groupId('Junior')) { console.error('✗ The Senior and Junior levels are missing; rebuild the club fixture.'); process.exit(1); }

/** The seats. `limited` seats also write the levels, in the product's fail-closed order (fact first, then the rows). */
const SEATS = [
  { key: 'head-rep', name: 'Hayden Marsh', title: 'Head of rep teams', role: 'staff',
    capabilities: { module_rep_teams: true, runs_every_level: true, module_people: true, module_communications: true, fields_permits: true, module_tournaments: false } },
  { key: 'head-senior', name: 'Quinn Delacroix', title: 'Head of Senior', role: 'staff',
    limited: { levels: ['Senior'], runs: true },
    capabilities: { module_rep_teams: true, module_people: true, module_communications: true, module_tournaments: false } },
  { key: 'fields', name: 'Rowan Pickett', title: 'Fields and permits', role: 'staff',
    capabilities: { fields_permits: true, module_tournaments: false } },
  { key: 'website', name: 'Sasha Imani', title: 'Website and announcements', role: 'staff',
    capabilities: { website_announcements: true, module_public_site: true, module_communications: true, news_photos: true, module_sponsorships: true, module_tournaments: false } },
  { key: 'membership', name: 'Devon Achterberg', title: 'Membership', role: 'staff',
    capabilities: { module_members: true, manage_members: true } },
  { key: 'owner2', name: 'Elliot Brandt', title: 'Co-owner', role: 'owner', capabilities: null },
].map(s => ({ ...s, email: `uat-club-${s.key}@uat-rep-club.local` }));

for (const s of SEATS) {
  const { user, created } = await ensureFixtureUser(db, { email: s.email, password: PASSWORD, userMetadata: { full_name: s.name } });
  const limited = !!s.limited;
  const row = {
    role: s.role, status: 'active', display_name: s.name, title: s.title, accepted_at: nowIso,
    capabilities: s.capabilities,
  };
  let member = await one(`member ${s.key}`, db.from('organization_members').select('id').eq('organization_id', orgId).eq('user_id', user.id).maybeSingle());
  if (!member) {
    member = await one(`insert member ${s.key}`, db.from('organization_members').insert({
      organization_id: orgId, user_id: user.id, invited_at: nowIso, limited_to_levels: false, runs_rep_groups: false, ...row,
    }).select('id').single());
  } else {
    // Our own account: put the seat back exactly as drawn (a walk may have edited it). Limit fields are written below.
    die(`update member ${s.key}`, (await db.from('organization_members').update(row).eq('id', member.id)).error);
  }
  if (limited) {
    // Fact first (the CHECK needs it before runs_rep_groups), then the level rows, replace-all.
    die(`limit fact ${s.key}`, (await db.from('organization_members').update({ limited_to_levels: true }).eq('id', member.id)).error);
    const want = s.limited.levels.map(groupId);
    die(`level rows ${s.key}`, (await db.from('org_member_rep_group_scopes').upsert(want.map(g => ({ member_id: member.id, group_id: g })), { onConflict: 'member_id,group_id' })).error);
    const stale = (await one(`scope rows ${s.key}`, db.from('org_member_rep_group_scopes').select('group_id').eq('member_id', member.id))).map(r => r.group_id).filter(g => !want.includes(g));
    if (stale.length) die(`stale rows ${s.key}`, (await db.from('org_member_rep_group_scopes').delete().eq('member_id', member.id).in('group_id', stale)).error);
    die(`runs ${s.key}`, (await db.from('organization_members').update({ runs_rep_groups: s.limited.runs }).eq('id', member.id)).error);
  } else {
    die(`unlimit ${s.key}`, (await db.from('organization_members').update({ runs_rep_groups: false }).eq('id', member.id)).error);
    die(`unlimit ${s.key}`, (await db.from('organization_members').update({ limited_to_levels: false }).eq('id', member.id)).error);
    die(`no rows ${s.key}`, (await db.from('org_member_rep_group_scopes').delete().eq('member_id', member.id)).error);
  }
  ok(`${s.email} — ${s.role}, "${s.title}"${limited ? ` (limited to ${s.limited.levels.join(', ')}, ${s.limited.runs ? 'runs' : 'looks only'})` : ''}${created ? ' [login created]' : ''}`);
}

// ── A coach in TWO levels: Sam Whitford (15U AA head, Senior) is also an assistant on 13U AAA (Junior) ──────────────
head('A coach in two levels');
{
  const sam = await findUserByEmail(db, 'uat-club-coach-15aa@uat-rep-club.local');
  if (!sam) { console.error('✗ Sam Whitford (uat-club-coach-15aa@) does not exist; rebuild the club fixture.'); process.exit(1); }
  const team = await one('13U AAA', db.from('rep_teams').select('id').eq('org_id', orgId).eq('slug', '13u-aaa').single());
  const py = await one('13U AAA live year', db.from('rep_program_years').select('id').eq('team_id', team.id).eq('status', 'active').single());
  const grants = { schedule: true, scheduleManage: false, registerTournaments: false, tournaments: false };
  const staff = await one('staff row', db.from('rep_team_staff_memberships').select('id, status').eq('team_id', team.id).eq('user_id', sam.id).maybeSingle());
  if (!staff) {
    die('staff membership', (await db.from('rep_team_staff_memberships').insert({
      org_id: orgId, team_id: team.id, user_id: sam.id, coach_role: 'assistant_coach', status: 'active', staff_kind: 'assistant', capabilities: grants,
    })).error);
  } else if (staff.status !== 'active') {
    die('staff membership', (await db.from('rep_team_staff_memberships').update({ status: 'active', revoked_at: null, revoked_by: null }).eq('id', staff.id)).error);
  }
  const proj = await one('projection', db.from('rep_team_coaches').select('id').eq('program_year_id', py.id).eq('user_id', sam.id).maybeSingle());
  if (!proj) die('projection', (await db.from('rep_team_coaches').insert({
    program_year_id: py.id, team_id: team.id, org_id: orgId, user_id: sam.id, coach_role: 'assistant_coach', capabilities: grants,
  })).error);
  ok('Sam Whitford: head coach 15U AA (Senior) + assistant coach 13U AAA (Junior) — uat-club-coach-15aa@uat-rep-club.local');
}

// ── A Senior coach with a SAVED document in People: Taylor Brooks, first aid certificate ──────────────────────────
head('A Senior coach with a saved document');
{
  const TYPE_NAME = 'First aid certificate';
  const FILE_NAME = 'first-aid-certificate.pdf';
  const taylor = await findUserByEmail(db, 'uat-club-coach-14aa@uat-rep-club.local');
  if (!taylor) { console.error('✗ Taylor Brooks (uat-club-coach-14aa@) does not exist; rebuild the club fixture.'); process.exit(1); }

  // The People row. The app's sync (lib/club-people-server.ts syncPeople) matches a coach by user_id and each seat by
  // `rep_seat|<staff membership id>`. When it has already run (the usual case) the row is simply reused; when it has not,
  // write the same rows the sync would, so its first run finds them and changes nothing.
  let helper = await one('helper', db.from('club_helpers').select('id, joined_into').eq('org_id', orgId).eq('user_id', taylor.id).is('joined_into', null).maybeSingle());
  if (!helper) {
    helper = await one('insert helper', db.from('club_helpers').insert({
      org_id: orgId, user_id: taylor.id, email: 'uat-club-coach-14aa@uat-rep-club.local', first_name: 'Taylor', last_name: 'Brooks',
    }).select('id, joined_into').single());
    const seats = await one('seats', db.from('rep_team_staff_memberships').select('id, team_id, coach_role, staff_kind, status').eq('org_id', orgId).eq('user_id', taylor.id).eq('status', 'active'));
    const teams = await one('teams', db.from('rep_teams').select('id, name, is_archived').in('id', seats.map(x => x.team_id)));
    for (const x of seats) {
      const t = teams.find(t => t.id === x.team_id);
      if (!t || t.is_archived) continue;
      const has = await one('helper role', db.from('club_helper_roles').select('id').eq('org_id', orgId).eq('source', 'rep_seat').eq('source_key', x.id).maybeSingle());
      if (has) continue;
      die('helper role', (await db.from('club_helper_roles').insert({
        org_id: orgId, helper_id: helper.id, source: 'rep_seat', source_key: x.id, seat: x.coach_role,
        role_label: x.coach_role === 'head_coach' ? 'Head coach' : 'Assistant coach', team_label: t.name, rep_team_id: t.id,
      })).error);
    }
    ok('People row written for Taylor Brooks (the sync had not met them yet)');
  }

  // The document type: the club's own "First aid certificate" (36 months, needed by coaches and the board).
  let type = await one('type', db.from('club_document_types').select('id').eq('org_id', orgId).eq('name', TYPE_NAME).is('retired_at', null).maybeSingle());
  if (!type) {
    type = await one('insert type', db.from('club_document_types').insert({ org_id: orgId, name: TYPE_NAME, lasts_months: 36, needed_by: ['group:coaches', 'group:board'] }).select('id').single());
    ok(`document type "${TYPE_NAME}" created`);
  }

  const have = await one('doc', db.from('club_helper_documents').select('id, file_path').eq('org_id', orgId).eq('helper_id', helper.id).eq('type_id', type.id).eq('file_name', FILE_NAME).maybeSingle());
  if (have?.file_path) {
    ok(`saved document already there (${have.id}) — left alone`);
  } else {
    const pdf = Buffer.from(
      '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
      '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 100]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n' +
      '4 0 obj<</Length 66>>stream\nBT /F1 14 Tf 20 50 Td (First aid certificate - Taylor Brooks (UAT)) Tj ET\nendstream endobj\n' +
      '5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R/Size 6>>\n%%EOF\n', 'latin1');
    const id = crypto.randomUUID();
    const path = `${orgId}/${helper.id}/${id}/${crypto.randomUUID()}-${FILE_NAME}`;
    const up = await db.storage.from('club-people-files').upload(path, pdf, { contentType: 'application/pdf', upsert: false });
    die('upload', up.error);
    const received = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
    const expires = new Date(`${received}T12:00:00Z`); expires.setUTCMonth(expires.getUTCMonth() + 36);
    const ins = await db.from('club_helper_documents').insert({
      id, org_id: orgId, helper_id: helper.id, type_id: type.id, received_on: received, expires_on: expires.toISOString().slice(0, 10),
      recorded_by_name: 'Club seats Stage 3 seed', file_path: path, file_name: FILE_NAME, file_size: pdf.byteLength, file_type: 'application/pdf',
    });
    if (ins.error) { await db.storage.from('club-people-files').remove([path]).catch(() => undefined); die('insert document', ins.error); }
    ok(`saved ${FILE_NAME} (${pdf.byteLength} bytes) for Taylor Brooks — received ${received}, expires ${expires.toISOString().slice(0, 10)}`);
  }
  ok('Taylor Brooks: 14U AA head coach + 15U AAA assistant (Senior only) — uat-club-coach-14aa@uat-rep-club.local');
}

head('Done');
console.log(`  Password for every new sign-in: ${PASSWORD}`);
