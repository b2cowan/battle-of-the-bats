import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { between, readCode, readSource } from './_source-code.ts';
import { clearDetailsUrl, clearRefusal, mayClearTeamDetails } from '../../lib/team-clear-details.ts';
import { CLEAR_DETAILS_WORDS } from '../../lib/registration-words.ts';
import { AUDIT_LOG_ACTIONS, TEAM_DETAILS_CLEARED_ACTION, auditChangeSentence, isTournamentTeamAuditAction } from '../../lib/member-audit.ts';

/**
 * Online payments, one standard — Stage 3 Session B2, ruling P2: "Clear personal details" on a tournament team that can't be
 * deleted (drawing ONLINE_PAYMENTS_STAGE1_P2_DRAWING.html, eight asks ruled 2026-12-12; owner calls 2026-12-13). What this
 * pins: who may call the route; which team; what the database half clears and what it leaves; the log line before any
 * change; no email sent and a queued reminder cancelled or nothing happens; the pay link closing; its OWN route.
 */

const ROUTE = 'app/api/admin/tournaments/[tournamentId]/registrations/[regId]/clear-details/route.ts';
const MIGRATION = 'supabase/migrations/640_a_club_clears_a_teams_personal_details.sql';
const RECORD = 'app/[orgSlug]/admin/tournaments/registrations/components/TeamRecord.tsx';
const PAGE = 'app/[orgSlug]/admin/tournaments/registrations/page.tsx';

const route = readCode(ROUTE);
const post = between(route, 'export const POST', '}, { route:', 'the POST handler');
const fn = between(readSource(MIGRATION), 'CREATE OR REPLACE FUNCTION public.tournament_team_clear_details', '$$;', 'the clear function');

describe('Ask 4 — owners and admins not limited to some tournaments; nobody else', () => {
  it('the rule', () => {
    assert.equal(mayClearTeamDetails('owner', null), true);
    assert.equal(mayClearTeamDetails('owner', []), true); // an owner is never limited
    assert.equal(mayClearTeamDetails('admin', null), true);
    assert.equal(mayClearTeamDetails('admin', ['t1']), false);
    for (const role of ['staff', 'official', 'treasurer', 'league_admin', 'league_registrar', 'coach']) {
      assert.equal(mayClearTeamDetails(role, null), false, role);
    }
  });

  it('both the GET and the POST ask it before anything else, and refuse with 403', () => {
    const auth = between(route, 'async function auth(', 'export const GET', 'auth');
    assert.match(auth, /if \(!ctx\) return \{ denied: unauthorized\(\) \};/);
    assert.match(auth, /if \(!mayClearTeamDetails\(ctx\.role, ctx\.assignedTournamentIds\)\) return \{ denied: forbidden\(\) \};/);
    assert.match(auth, /scopeGuard\(ctx, tournamentId\)/);
    for (const handler of ['export const GET', 'export const POST']) {
      const body = between(route, handler, '}, { route:', handler);
      assert.match(body, /const a = await auth\(req, params\);\s*if \(a\.denied\) return a\.denied;/, handler);
    }
  });

  it('its own route: never the locked teams route, and the teams route does not learn to clear', () => {
    const page = readCode(PAGE);
    assert.match(page, /clearDetailsUrl\(currentTournament\.id, openTeam\.id, orgQuery\)/);
    assert.equal(clearDetailsUrl('t 1', 'r', '?orgSlug=x'), '/api/admin/tournaments/t%201/registrations/r/clear-details?orgSlug=x');
    // It may READ the stamp (the Delete refusal's pointer, /review B2); it never writes it or calls the clear.
    assert.doesNotMatch(readCode('app/api/admin/teams/route.ts'), /tournament_team_clear_details|contact_cleared_\w+\s*:/);
    assert.doesNotMatch(readCode('lib/team-update-allowlist.ts'), /contact_cleared|coach_email/);
  });
});

describe('Which team — one that can’t be deleted, never Our team, never twice', () => {
  const t = { alreadyCleared: false, ourTeam: false, hasMoney: true, tournamentFinished: false };
  it('money on it, or a finished tournament (owner 2026-12-13: a finished one refuses every delete)', () => {
    assert.equal(clearRefusal(t), null);
    assert.equal(clearRefusal({ ...t, hasMoney: false, tournamentFinished: true }), null);
    assert.equal(clearRefusal({ ...t, hasMoney: true, tournamentFinished: true }), null);
    assert.equal(clearRefusal({ ...t, hasMoney: false }), 'can_be_deleted');
  });
  it('Our team has no door (Ask 2); a cleared team has none either', () => {
    assert.equal(clearRefusal({ ...t, ourTeam: true }), 'our_team');
    assert.equal(clearRefusal({ ...t, alreadyCleared: true }), 'cleared');
  });
  it('the route reads the Stage 0 money rule, the one Our team answer and the finished state', () => {
    const read = between(route, 'async function readTeam(', 'async function isLinked(', 'readTeam');
    assert.match(read, /teamsWithMoney\(\{ teamIds: \[regId\] \}\)/);
    assert.match(read, /isOurTournamentTeam\(ctx\.org\.id, regId\)/);
    assert.match(read, /tournamentFinished: tournament\.status === 'completed'/);
    assert.match(read, /tournament\.org_id !== ctx\.org\.id/);
    assert.match(post, /if \(read\.refusal\) return json\(/);
    assert.doesNotMatch(route, /isTournamentLocked|requireWritableTournament/);
  });
});

describe('What it clears, and what it leaves (Ask 1, /legal 2026-12-13)', () => {
  it('the coach, both emails, the roster and its dates, the stamp', () => {
    assert.match(fn, /SET coach = NULL, email = '', coach_email = NULL,/);
    assert.match(fn, /roster_submitted_at = NULL, roster_confirmed_at = NULL,/);
    assert.match(fn, /contact_cleared_at = now\(\), contact_cleared_by = p_by,/);
    assert.match(fn, /DELETE FROM public\.tournament_roster_players WHERE team_id = p_team_id;/);
  });
  it('every answer’s value and file link; the payers’ emails; the coach’s name on the ledger lines', () => {
    assert.match(fn, /SET value_text = NULL, value_json = NULL, file_url = NULL\s+WHERE registration_id = p_team_id/);
    assert.match(fn, /UPDATE public\.online_payments SET payer_email = NULL, updated_at = now\(\)\s+WHERE team_id = p_team_id/);
    assert.match(fn, /UPDATE public\.accounting_entries e SET payee_payer = NULL/);
    // /review B2 (owner 2026-12-13): every online-landed line of this team (a coach renamed since still leaves), and by hand
    // only the coach's current name; a linked payee never; names trimmed of every kind of space.
    assert.match(fn, /AND e\.payee_id IS NULL/);
    assert.match(fn, /WHERE p\.team_id = p_team_id AND p\.entry_id IS NOT NULL AND p\.online_payment_id IS NOT NULL\)/);
    assert.match(fn, /OR \(v_coach IS NOT NULL/);
    assert.match(fn, /\\u00a0/);
  });
  it('never the name, the notes, the card, an amount or a receipt', () => {
    for (const kept of ['name =', 'admin_notes', 'check_in_notes', 'card_last4', 'card_brand', 'total_paid', 'amount', 'receipt_no']) {
      assert.ok(!new RegExp(`\\b${kept.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(fn.replace(/--[^\n]*/g, '')), `the clear touches ${kept}`);
    }
  });
  it('the closed-year lock lets only a payer’s name leave a line (owner 2026-12-13)', () => {
    const lock = between(readSource(MIGRATION), 'CREATE OR REPLACE FUNCTION public.accounting_entries_fiscal_lock', '$$;', 'the lock');
    // …and only while the clear runs (owner 2026-12-13): it sets the flag around its one ledger update, then empties it.
    assert.match(fn, /PERFORM set_config\('flhq\.team_details_clear', p_team_id::text, true\);\s+UPDATE public\.accounting_entries e/);
    assert.match(fn, /GET DIAGNOSTICS v_lines = ROW_COUNT;\s+PERFORM set_config\('flhq\.team_details_clear', '', true\);/);
    assert.match(lock, /IF NEW\.payee_payer IS NULL AND OLD\.payee_payer IS NOT NULL\s+AND coalesce\(current_setting\('flhq\.team_details_clear', true\), ''\) <> ''\s+AND \(to_jsonb\(NEW\) - \(c_labels \|\| ARRAY\['payee_payer'\]\)\) = \(to_jsonb\(OLD\) - \(c_labels \|\| ARRAY\['payee_payer'\]\)\) THEN/);
  });
  it('service_role only', () => {
    assert.match(readSource(MIGRATION), /REVOKE ALL ON FUNCTION public\.tournament_team_clear_details\(uuid, uuid, text\) FROM PUBLIC, anon, authenticated;/);
  });
  it('the files themselves are deleted, from the team’s own folder', () => {
    assert.match(post, /removeFolderFiles\(supabaseAdmin\.storage, REGISTRATION_FILES_BUCKET, registrationFileFolder\(ctx\.org\.id, tournamentId, regId\)\)/);
  });
  it('the window lists five things, and says the claims /legal checked', () => {
    assert.equal(CLEAR_DETAILS_WORDS.goes.length, 5);
    assert.match(CLEAR_DETAILS_WORDS.goes[0], /ledger lines/);
    assert.match(CLEAR_DETAILS_WORDS.goes[3], /positions and notes/);
    assert.match(CLEAR_DETAILS_WORDS.stays, /check-in notes/);
    assert.match(CLEAR_DETAILS_WORDS.lead('Harvest Classic'), /can’t be undone/);
    assert.doesNotMatch(Object.values(CLEAR_DETAILS_WORDS).join(' '), /permanently|no copy remains/i);
  });
});

describe('No email, the log line, the pay link — in that order', () => {
  const at = (needle: string) => {
    const i = post.indexOf(needle);
    assert.ok(i >= 0, `the POST has ${needle}`);
    return i;
  };
  it('a queued reminder to EITHER address is cancelled first, or nothing happens (owner 2026-12-13)', () => {
    assert.match(post, /if \(!await cancelQueuedEmailsFor\(ctx\.org\.id, COACH_GAME_DAY_REMINDER_EMAIL_KEY, \[team\.email, team\.coach_email\]\)\) \{\s*return json\(\{ error: W\.errorTryAgain/);
  });
  it('the order: cancel, log first, pay pages and link, files, then the clear', () => {
    const steps = [
      at('cancelQueuedEmailsFor('),
      at('writeOrgAuditFirst('),
      at('closeTeamPayPages([regId]'),
      at("replaceTeamPayLink(regId, { mode: 'stop' })"),
      at('removeFolderFiles('),
      at("rpc('tournament_team_clear_details'"),
    ];
    assert.deepEqual([...steps].sort((a, b) => a - b), steps);
  });
  it('the log row holds ids only, and refuses the clear when it can’t be written', () => {
    assert.match(post, /if \(!await writeOrgAuditFirst\(ctx\.org\.id, ctx\.user\.id, null, TEAM_DETAILS_CLEARED_ACTION, \{ tournamentId, teamId: regId \}\)\) \{\s*return json\(/);
  });
  it('the route sends nothing: no mail helper, and the pay link is stopped, never sent', () => {
    assert.doesNotMatch(route, /sendEmail|sendMarketingEmail|sendTeamPayLink|notify|announceTeamPaid/);
    assert.doesNotMatch(route, /mode: 'send'/);
  });
  it('the owner’s log lists it, in words, with the team as its “To”', () => {
    assert.ok((AUDIT_LOG_ACTIONS as readonly string[]).includes(TEAM_DETAILS_CLEARED_ACTION));
    assert.ok(isTournamentTeamAuditAction(TEAM_DETAILS_CLEARED_ACTION));
    assert.equal(auditChangeSentence(TEAM_DETAILS_CLEARED_ACTION, { tournamentId: 't', teamId: 'x' }), CLEAR_DETAILS_WORDS.auditSentence);
    const log = readCode('app/api/admin/members/audit/route.ts');
    assert.match(log, /team_details_cleared: CLEAR_DETAILS_WORDS\.auditLabel/);
    assert.match(log, /teamNames && isTournamentTeamAuditAction\(r\.action\)/);
  });
});

describe('The record (Asks 6 and 7)', () => {
  const record = readCode(RECORD);
  it('the door sits above Delete, in its own section, only while the route says so and the team isn’t cleared', () => {
    const door = record.indexOf('{CW.door}');
    const del = record.indexOf('{W.deleteTeam}');
    assert.ok(door > 0 && del > door, 'the door comes before Delete');
    assert.match(record, /\{props\.clearDoor && !cleared && \(/);
  });
  it('each cleared value reads “Cleared”, never “Email not provided”, and one line names the day and who', () => {
    assert.match(record, /: blank\(W\.noEmail\)/);
    assert.match(record, /const blank = \(empty: ReactNode\): ReactNode => \(cleared \? <span className=\{styles\.clearQuiet\}>\{CW\.cleared\}<\/span> : empty\);/);
    assert.match(record, /CW\.clearedLine\(formatStoredDate\(t\.contact_cleared_at!, \{ withYear: true \}\)/);
    assert.equal(CLEAR_DETAILS_WORDS.clearedLine('Dec 13, 2026', 'Priya Nair'), 'Cleared Dec 13, 2026 by Priya Nair.');
    assert.equal(CLEAR_DETAILS_WORDS.clearedLine('Dec 13, 2026', null), 'Cleared Dec 13, 2026.');
  });
  it('the Delete refusal points to the door, for one team its asker may clear (the server says it)', () => {
    const refusal = between(readCode('app/api/admin/teams/route.ts'), 'async function moneyRefusal(', 'export const DELETE', 'moneyRefusal');
    assert.match(refusal, /const clearInstead = one && mayClearTeamDetails\(ctx\.role, ctx\.assignedTournamentIds\) && await clearIsOpen\(ctx\.org\.id, ids\[0\]\);/);
    assert.match(refusal, /CLEAR_DETAILS_WORDS\.refusalAddition/);
    // /review B2: never for Our team or a team already cleared, and a failed read leaves the pointer off, never a 500.
    const open = between(readCode('app/api/admin/teams/route.ts'), 'async function clearIsOpen(', 'async function moneyRefusal(', 'clearIsOpen');
    assert.match(open, /return !ours && !!data && !data\.contact_cleared_at;/);
    assert.match(open, /\} catch \{\s*return false;/);
  });
});
