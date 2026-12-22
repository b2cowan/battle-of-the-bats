import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { functionBody, readCode, readSource } from './_source-code.ts';
import { hasOrgVenueLibrary } from '../../lib/plan-features.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * CLUB TIER STAGE 10a — PERMITS: THE TIME THE CLUB HOLDS (ratified 2026-10-11; plan
 * docs/projects/active/CLUB_PERMITS_AND_SCHEDULER_PLAN.md; hub K4MPu4ni53Ct7yrDcmWJd9 → Stages 10 + 11).
 *
 * 1. ONE MODEL OF THE CLUB'S TIME (Stage 11 Ask 2): a block is the only record of time the club holds or hands out. No
 *    second table holds weekly club time — Stage 11a's schedule becomes the block's second OWNER (a column and a CHECK
 *    on org_time_blocks), never a second slot model. This list only grows by a decision.
 * 2. THE PLAN (Ask 4, BUSINESS_DECISIONS 2026-10-11): permits ride the Venue library's gate — League Plus and both Club
 *    bands — checked on the SERVER by every permit route, never only by a page.
 * 3. WHO (owner, 10a build): a coach never reads a permit; a permit's money reads only to those who hold the club's
 *    Accounting, stripped on the server for anyone else; the quiet line a coach reads carries a facility, days and hours.
 * 4. THE HOUSE FORMAT (Ask 26): the club's Excel reports read the club's paper settings (its logo, its branding switch).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const ROOT = path.join(import.meta.dirname, '..', '..');

describe('one model of the club\'s time (Stage 11 Ask 2)', () => {
  /** The tables that hold the club's weekly time. ⚠ Only grows by a decision: 11a adds an OWNER here, never a table. */
  const HOLDS_CLUB_TIME = ['org_time_blocks'];
  const migrations = readdirSync(path.join(ROOT, 'supabase', 'migrations')).filter(f => f.endsWith('.sql'));

  it('no migration creates a second table of weekly time (weekdays + a start and an end of day)', () => {
    const found: string[] = [];
    for (const f of migrations) {
      const sql = readSource(`supabase/migrations/${f}`).toLowerCase();
      for (const m of sql.matchAll(/create table (?:if not exists )?(?:public\.)?([a-z_]+)\s*\(([\s\S]*?)\n\);/g)) {
        const [, table, body] = m;
        if (/\bweekdays?\b/.test(body) && /\b(start_time|starts_at_time)\b/.test(body) && /\b(end_time|ends_at_time)\b/.test(body)) found.push(table);
      }
    }
    assert.deepEqual([...new Set(found)].sort(), HOLDS_CLUB_TIME,
      'a second table of weekly club time — make it an owner of org_time_blocks instead (one model of time)');
  });
  it('the block\'s owner is the permit today; 11a adds the schedule as the second owner', () => {
    const sql = readSource('supabase/migrations/322_the_club_holds_its_time.sql');
    assert.match(sql, /permit_id\s+uuid not null references public\.org_permits\(id\) on delete cascade/);
    assert.match(sql, /Stage 11a adds `schedule_id` and a one-owner CHECK/);
  });
  it('11a made the schedule the block\'s second owner — exactly one owner, on the blocks and the dates off (mig 326)', () => {
    const sql = readSource('supabase/migrations/326_the_club_hands_out_its_time.sql');
    for (const table of ['org_time_blocks', 'org_time_dates_off']) {
      assert.match(sql, new RegExp(`alter table public\\.${table}\\s+add column if not exists schedule_id uuid references public\\.club_schedules\\(id\\) on delete cascade;`));
      assert.match(sql, new RegExp(`alter table public\\.${table} alter column permit_id drop not null;`));
      assert.match(sql, new RegExp(`add constraint ${table}_one_owner check \\(num_nonnulls\\(permit_id, schedule_id\\) = 1\\)`));
    }
    // A schedule's slots are instants cut from its blocks — never a weekly pattern of their own.
    const slots = /create table if not exists public\.club_schedule_slots \(([\s\S]*?)\n\);/.exec(sql)?.[1] ?? '';
    assert.ok(slots, 'club_schedule_slots exists');
    assert.doesNotMatch(slots, /\bweekdays?\b|\bstart_time\b|\bend_time\b/, 'a slot is a dated instant pair, its pattern its block\'s');
  });
  it('a permit\'s reads never see a schedule\'s blocks (they select by permit)', () => {
    const lookup = readCode('lib/permit-lookup.ts');
    assert.match(lookup, /from\('org_time_blocks'\)[\s\S]{0,200}\.in\('permit_id', c\)/);
    assert.match(lookup, /from\('org_time_dates_off'\)[\s\S]{0,120}\.in\('permit_id', c\)/);
  });
});

describe('permits ride the Venue library\'s plans, checked on the server (Ask 4)', () => {
  it('League Plus and both Club bands carry them; no Tournament plan does', () => {
    for (const p of ['league', 'club', 'club_large'] as const) assert.equal(hasOrgVenueLibrary(p), true, p);
    for (const p of ['tournament', 'tournament_plus', 'team'] as const) assert.equal(hasOrgVenueLibrary(p as never), false, p);
  });
  it('every permit route refuses a plan without the Venue library, before anything else', () => {
    for (const f of ['app/api/admin/org/permits/route.ts', 'app/api/admin/org/permits/document/route.ts']) {
      const code = readCode(f);
      const gates = (code.match(/if \(!hasOrgVenueLibrary\(ctx\.org\.planId\)\) return/g) ?? []).length;
      assert.ok(gates >= 1, `${f} has no plan gate`);
    }
    // Both verbs of the permits route.
    assert.equal((readCode('app/api/admin/org/permits/route.ts').match(/if \(!hasOrgVenueLibrary\(ctx\.org\.planId\)\) return/g) ?? []).length, 2);
  });
  it('the quiet line\'s permit read checks the plan itself — every check and every save reply, whoever calls it', () => {
    const body = functionBody(readCode('lib/permit-lookup.ts'), 'checkClubPermits');
    // The plan right now, through the door (Support console Stage 4): free Club time opens the library too.
    assert.match(body, /effectiveOrgFactsForId\(orgId\)/);
    assert.match(body, /if \(!hasOrgVenueLibrary\(plan\?\.planId \?\? null\)\) return out;/);
  });
  it('a venue\'s permits come only through a gated read: its page reads the Permits tab\'s own (Club seats 1B)', () => {
    assert.match(readCode('app/[orgSlug]/admin/permits/venues/[venueId]/page.tsx'), /`\/api\/admin\/org\/permits\?\$\{q\}`/);
    // The library read no longer carries each venue's permits (the window stopped listing them).
    assert.doesNotMatch(readCode('app/api/admin/org/venues/route.ts'), /readVenuePermits\(/);
  });
});

describe('who reads a permit, and who reads its money (owner, 10a build)', () => {
  it('only those who schedule, run tournaments or handle money read a permit or its document (trust close-out 2)', () => {
    assert.match(readCode('app/api/admin/org/permits/route.ts'), /if \(!canReadVenueLibrary\(\{ role: ctx\.role, capabilities: ctx\.capabilities, limited: me\.limited \}, ctx\.org\)\) return forbidden\(\);/);
    assert.match(readCode('app/api/admin/org/permits/document/route.ts'), /if \(!canReadVenueLibrary\(ctx, ctx\.org\)\) return \{ error: forbidden\(\) \};/);
    assert.match(readCode('app/api/admin/org/venues/route.ts'), /if \(!canReadVenueLibrary\(\{ role: ctx\.role, capabilities: ctx\.capabilities, limited: me\.limited \}, ctx\.org\)\) return forbidden\(\);\s*const venues = await readVenues\(ctx\.org\.id, \{ withArchived: true \}\);/);
    // The place sends a non-reader away, never into a page whose every read is refused. Since Club seats Stage 1 the Venues tab
    // lives UNDER that layout (`permits/venues`), so one refusal covers both tabs; the old address only forwards.
    assert.match(readCode('app/[orgSlug]/admin/permits/layout.tsx'), /!canReadVenueLibrary\(authCtx, authCtx\.org\)\) redirect\(/);
    assert.ok(!existsSync('app/[orgSlug]/admin/org/venues'), 'no page is left at the old address');
    assert.match(readSource('proxy.ts'), /segments\[2\] === 'org' && segments\[3\] === 'venues'/, 'the old address forwards');
  });
  it('the read is the file-opening set: no reader is shown a file they cannot open (trust close-out 9)', () => {
    const lib = readCode('lib/venue-library.ts');
    assert.match(lib, /if \(!member\.role \|\| member\.role === 'coach'\) return false;\s*return canOpenPermitDocument\(/);
    // And the window sends no name or size to anyone who cannot open it, whatever the read rule becomes.
    // Stage 6 (S6·5): who opens the file is its own answer (`canOpenFile`), apart from who changes the permit.
    assert.match(readCode('lib/permit-server.ts'), /opts\.canOpenFile && !fileShut\s*\? \{ name: p\.document\.name[^}]*\}\s*: \{ name: null, size: null/);
    assert.match(readCode('app/api/admin/org/permits/route.ts'), /const canOpenFile = canOpenPermitDocument\(canSaveVenueLibrary\(ctx\.role, ctx\.capabilities, me\.limited\), canMoney\);/);
  });
  it('a member limited to some team groups (leftover calls 1 + 2, owner 2026-11-19)', () => {
    const scope = readCode('lib/permit-group-scope.ts');
    // Changing: a permit held for no team (the whole club, the rep program, the league) is outside every limit.
    assert.match(functionBody(scope, 'permitChangeOutsideGroups'), /if \(heldForTeamIds\.some\(t => !t\)\) return true;/);
    // Opening: the whole club's permits open; only a team outside the groups shuts the file.
    assert.match(functionBody(scope, 'permitFileOutsideGroups'), /if \(!ctx\.repGroupIds \|\| !heldForTeamId\) return false;/);
    const route = readCode('app/api/admin/org/permits/route.ts');
    // Every changing door asks it: add, edit (stored + draft), renew, delete.
    assert.match(route, /teamOutsideGroups\(read\.draft\.heldForTeamId\)/);
    assert.match(route, /teamOutsideGroups\(permit\.heldForTeamId, read\.draft\.heldForTeamId\)/);
    assert.equal((route.match(/await teamOutsideGroups\(permit\.heldForTeamId\);/g) ?? []).length, 2, 'renew and delete both ask');
    assert.match(route, /readPermitWindow\(orgId, id, \{ org: ctx\.org, levelHeadings: await levelHeadings\(\), setting, canSave, canMoney, canOpenFile, fileOutsideGroups \}\)/);
    const doc = readCode('app/api/admin/org/permits/document/route.ts');
    assert.match(doc.slice(doc.indexOf('export const GET'), doc.indexOf('export const POST')), /permitFileOutsideGroups\(g\.ctx, g\.ctx\.org\.id, g\.permit\.held_for_team_id\)\) return forbidden\(\);/);
    assert.match(doc, /permitChangeOutsideGroups\(g\.ctx, g\.ctx\.org\.id, \[g\.permit\.held_for_team_id\]\)/);
  });
  it('the money is stripped on the server for a reader without Accounting', () => {
    const server = readCode('lib/permit-server.ts');
    assert.match(functionBody(server, 'readPermitsYear'), /if \(canMoney\) row\.cost = p\.cost;/);
    assert.match(functionBody(server, 'readPermitWindow'), /if \(opts\.canMoney\) \{\s*view\.cost = p\.cost;/);
    assert.match(functionBody(server, 'readPermitWindow'), /if \(opts\.canMoney\) view\.hour = prices\.hourOf\(pl\.unit\);/);
    // The budget line is read at all only for a money reader.
    assert.match(functionBody(server, 'readPermitWindow'), /opts\.canMoney && p\.budgetLineId/);
  });
  it('a save from a reader without Accounting keeps the money stored', () => {
    assert.match(readCode('app/api/admin/org/permits/route.ts'), /if \(!canMoney\) \{ payload\.cost = keep\?\.cost \?\? null; payload\.budgetLineId = keep\?\.budgetLineId \?\? null; \}/);
  });
  it('the money reads and writes ask the club\'s one money rule', () => {
    assert.match(readCode('app/api/admin/org/permits/route.ts'), /const canMoney = canMoveClubMoney\(ctx, ctx\.org\);/);
  });
  it('the quiet line a coach reads names a facility, days and hours — never a cost, issuer or reference', () => {
    const words = readSource('lib/permit-words.ts');
    const shape = words.slice(words.indexOf('export interface PermitOutside'), words.indexOf('}\n', words.indexOf('export interface PermitOutside')));
    assert.doesNotMatch(shape, /\b(cost|issuer|reference|budget|name)\b\s*:/, 'the coach\'s wire shape grew a field it must not carry');
  });
  it('the venue\'s bookings contact stays off the pickers\' list (a coaching-staff login reads it)', () => {
    assert.match(readCode('app/api/admin/org/venues/route.ts'), /venues\.map\(v => \(\{ \.\.\.v, bookingsEmail: undefined \}\)\)/);
  });
});

describe('a closed fiscal year locks a permit\'s money, never its time', () => {
  it('the route refuses a money change in the closed stretch, in the money windows\' words', () => {
    const route = readCode('app/api/admin/org/permits/route.ts');
    assert.match(route, /refuseIfClosed\(setting, \[draftIn\.startsOn\], \{ canMove: canMoney, kind: 'plan' \}\)/);
  });
  it('the database is the floor', () => {
    const sql = readSource('supabase/migrations/322_the_club_holds_its_time.sql');
    assert.match(sql, /raise exception 'year_closed: the permit "%" starts in a closed fiscal year'/);
    assert.match(sql, /raise exception 'permit_line_year:/);
  });
  it('a permit carrying money in a closed year can\'t be deleted — the route, and the floor under it (/review 10a)', () => {
    const route = readCode('app/api/admin/org/permits/route.ts');
    assert.match(route, /const carriesMoney = permit\.cost != null \|\| permit\.budgetLineId != null;/);
    assert.match(route, /refuseIfClosed\(s, \[permit\.startsOn\], \{ canMove: canMoney, kind: 'plan' \}\)/);
    const sql = readSource('supabase/migrations/322_the_club_holds_its_time.sql');
    assert.match(sql, /create trigger org_permits_check\s+before insert or update or delete on public\.org_permits/);
    assert.match(sql, /if tg_op = 'DELETE' then[\s\S]*?carries money in a closed fiscal year[\s\S]*?return old;/);
  });
});

describe('a venue a permit holds, and the club\'s own removal (/review 10a)', () => {
  const sql = readSource('supabase/migrations/322_the_club_holds_its_time.sql');
  it('the venue and facility links are NO ACTION, never RESTRICT — the club\'s own removal still cascades', () => {
    assert.doesNotMatch(sql, /on delete restrict/i);
    assert.match(sql, /org_venue_id\s+uuid not null references public\.org_venues\(id\),/);
    assert.match(sql, /facility_id\s+uuid not null references public\.org_venue_facilities\(id\),/);
  });
  it('a delete that clears the club\'s facilities first clears its held time before them', () => {
    for (const f of ['lib/org-delete-server.ts', 'scripts/seed-club-fixture.mjs']) {
      const code = readCode(f);
      const blocks = code.indexOf("from('org_time_blocks').delete()");
      const facilities = code.indexOf("from('org_venue_facilities').delete()");
      assert.ok(blocks > 0 && blocks < facilities, `${f}: org_time_blocks go before org_venue_facilities`);
    }
  });
  it('the venue\'s bookings contact never reaches a member\'s own session', () => {
    assert.match(sql, /revoke select on public\.org_venues from anon, authenticated;/);
    const grant = /grant select \(([^)]+)\) on public\.org_venues to authenticated;/.exec(sql);
    assert.ok(grant, 'a column-list grant on org_venues');
    assert.doesNotMatch(grant![1], /bookings_email/);
  });
});

describe('the house format reaches the club\'s Excel reports (Ask 26)', () => {
  it('the club\'s money export reads its paper settings for every file with letterhead, not the PDF alone', () => {
    const code = readCode('components/admin/kit/club/money/ClubMoneyExport.tsx');
    assert.match(code, /const pdfSettings = format !== 'csv'/);
    assert.doesNotMatch(code, /format === 'pdf'\s*\?\s*await fetchResolvedPdfSettings/);
  });
  it('the new workbooks set print setup and the page footer; the FieldLogicHQ mark stays the last row', () => {
    // One helper holds the branded parts, on the club's own switch — since Stage 11a part B it is the club's
    // (`clubWorkbookBrand`), shared by the permit's use, the Permits list and a schedule's workbook…
    const brand = functionBody(readCode('lib/export/club-schedule-export.ts'), 'clubWorkbookBrand');
    assert.match(brand, /const branded = settings\?\.showBranding \?\? true;/);
    assert.match(brand, /logoDataUrl: settings\?\.logoDataUrl/);
    assert.match(brand, /footer: branded \? \{ text: BRANDING_TEXT/);
    assert.match(brand, /print: \{ landscape: true, fitToWidth: true, pageFooter: pageFooterText\(branded\) \}/);
    // …and all three workbooks wear all three.
    for (const [f, call] of [
      ['components/admin/kit/club/PermitWindows.tsx', /const brand = await clubWorkbookBrand\(q\);/],
      // The Permits list moved to its own place (Club Tier 13c, C1 = A) and took its workbook with it.
      ['app/[orgSlug]/admin/permits/page.tsx', /const brand = await clubWorkbookBrand\(q\);/],
      ['lib/export/club-schedule-export.ts', /const brand = await clubWorkbookBrand\(input\.q\);/],
    ] as const) {
      const code = readCode(f);
      assert.match(code, call, f);
      for (const part of [/logoDataUrl: brand\.logoDataUrl/, /footer: brand\.footer/, /print: brand\.print/]) assert.match(code, part, f);
    }
  });
});

describe('the issuer list ends with "Manage payees…", as the Ledger\'s does (owner 2026-10-11; Stage 3d Ask 7a)', () => {
  const code = readCode('components/admin/kit/club/PermitWindows.tsx');
  it('the Issuer picker offers the door, and both permit windows raise Payees BESIDE themselves, never inside the form', () => {
    assert.match(functionBody(code, 'PermitFields'), /<PayeeCombobox[^>]*onManage=\{onManagePayees\}/);
    for (const name of ['PermitWindow', 'AddPermitWindow']) {
      const body = functionBody(code, name);
      assert.match(body, /onManagePayees=\{\(\) => setManaging\(true\)\}/, name);
      assert.match(body, /<\/KitDialog>[\s\S]*<PayeesWindow q=\{q\} raised/, `${name}: Payees mounts after its own window closes`);
    }
  });
  it('the form follows what Payees changed: a rename, a merge, and a payee deleted from under it', () => {
    const follow = functionBody(code, 'followIssuer');
    assert.match(follow, /followPayeeChange\(/);
    assert.match(follow, /change\.kind === 'deleted'/);
  });
});

describe('Add permit\'s Venue field ends with "＋ Add a venue" (Scheduling end to end S1·2, owner 2026-11-27)', () => {
  const code = readCode('components/admin/kit/club/PermitWindows.tsx');
  it('a block\'s Venue field is the library-only Venue box the event window wears, active venues offered, an archived one shown as chosen', () => {
    const fields = functionBody(code, 'PermitFields');
    assert.doesNotMatch(fields, /<select id=\{`\$\{idPrefix\}-b\$\{i\}-venue`\}/, 'the native list is gone');
    assert.match(fields, /<VenuePicker id=\{venueField\} venues=\{activeVenues\}/);
    assert.match(fields, /activeVenues = useMemo\(\(\) => clubVenueOptions\(venues\)/, 'archived venues are never offered');
    assert.match(fields, /current=\{v && !v\.isActive \? v : null\}/);
    assert.doesNotMatch(fields, /<label className=\{ck\.field\} htmlFor=\{venueField\}/, 'never a label wrapped round the picker');
  });
  it('Add permit raises the library\'s own Add venue window BESIDE itself, and the new venue comes back chosen in its block', () => {
    const add = functionBody(code, 'AddPermitWindow');
    assert.match(add, /onAddVenue=\{\(blockKey, fieldId\) => setAddingVenue\(\{ blockKey, fieldId \}\)\}/);
    assert.match(add, /<\/KitDialog>[\s\S]*<AddVenueWindow q=\{q\} raised/, 'Add venue mounts after the permit\'s own window');
    assert.doesNotMatch(add, /<AddVenueWindow[^>]*endpoint=/, 'the library\'s route, the save rule Add permit\'s route checks');
    assert.match(add, /b\.key === addingVenue\.blockKey \? \{ \.\.\.b, venueId: v\.id, facilityIds: \[\] \}/);
    assert.match(add, /onVenueAdded\?\.\(v\)/, 'the host hears of it');
    assert.match(readCode('app/[orgSlug]/admin/permits/page.tsx'), /onVenueAdded=\{v => setVenues\(vs => \(vs \? withAddedVenue\(vs, v\) : \[v\]\)\)\}/,
      'the Permits page keeps it: the permit it opens next and the next Add permit offer it');
  });
  // Widened by Club seats Stage 1, ask 9 (owner 2026-12-18): anyone who can save the form a venue picker sits in may add
  // a venue from it, so Edit permit offers it too (it was Add permit only, 2026-11-27).
  it('the permit\'s edit form offers the add as well (Club seats ask 9), and the events window still does', () => {
    assert.match(functionBody(code, 'PermitWindow'), /onAddVenue=\{\(blockKey, fieldId\) => setAddingVenue\(\{ blockKey, fieldId \}\)\}/);
    assert.doesNotMatch(functionBody(code, 'PermitWindow'), /<AddVenueWindow[^>]*endpoint=/, 'the library\'s route, as Add permit');
    assert.match(readCode('components/admin/kit/club/events/EventWindow.tsx'), /<VenuePicker id="ev-where"[\s\S]*?onAddVenue=\{\(\) => setAddingVenue\(true\)\} \/>/);
  });
});

describe('a payee a permit names: merged, never deleted (mig 325, 2026-10-11)', () => {
  it('the club merge carries the permit to the payee kept, name and all, before the payee goes', () => {
    const sql = readSource('supabase/migrations/325_a_payee_merge_carries_its_permits.sql');
    assert.match(sql, /UPDATE org_permits SET issuer_payee_id = p_into, issuer_name = v_into\.name\s+WHERE issuer_payee_id = p_from AND org_id = p_org;[\s\S]*DELETE FROM org_payees WHERE id = p_from;/);
    assert.match(sql, /GREATEST\(v_from\.shared_at, v_into\.shared_at\)/, '316\'s sharing honesty is kept');
    assert.match(sql, /REVOKE ALL ON FUNCTION public\.club_payee_merge\(uuid, uuid, uuid\) FROM public, anon, authenticated;/);
  });
  it('the Payees window reads it as in use, and the server refuses its delete', () => {
    const lib = readCode('lib/club-payees.ts');
    assert.match(functionBody(lib, 'listClubPayees'), /inUse: [^\n]*\|\| permitNamed\.has\(p\.id\)/);
    assert.match(functionBody(lib, 'deleteClubPayee'), /from\('org_permits'\)\.select\('id'\)\.eq\('org_id', orgId\)\.eq\('issuer_payee_id', payeeId\)/);
  });
});

describe('a permit window\'s Export heads it, and its cost reads as rows (owner 2026-10-11)', () => {
  const win = () => readCode('components/admin/kit/club/PermitWindows.tsx');
  it('Export sits at the right of "The permit" — its workbook is the whole permit — and nowhere else in the read', () => {
    const code = win();
    assert.match(code, /<span>\{W\.sectionPermit\}<\/span>\s*<button[^>]*iconOnlyPhone[^>]*onClick=\{\(\) => void exportUse\(\)\}/,
      'Export belongs in The permit\'s heading row, its word hidden on a phone');
    assert.equal(code.match(/void exportUse\(\)/g)?.length, 1, 'one Export in the window');
    assert.match(code, /<h3 className=\{vl\.sectionHead\}>\{W\.sectionUse\}<\/h3>/, 'the Use heading carries no door');
  });
  it('the cost band holds two figures; every other price is a row, and the budget line is a read line', () => {
    const code = win();
    const tiles = code.slice(code.indexOf('const costTiles'), code.indexOf('const priceRows'));
    assert.deepEqual([...tiles.matchAll(/key: '(\w+)'/g)].map(m => m[1]), ['cost', 'hour'], 'no half tile, no budget tile');
    assert.match(code, /priceGroups\(view\.places, noun\)/, 'one row per price, not per field');
    assert.match(code, /<dl className=\{`\$\{fy\.read\} \$\{own\.budgetRead\}`\}>\s*<dt>\{W\.onTheBudget\}<\/dt>/, 'On the budget reads as a read line');
  });
});
