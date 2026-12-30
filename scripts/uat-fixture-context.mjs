/**
 * Resolve the UAT coach fixture from the DEV database, by LOOKUP rather than by hard-coded id.
 *
 * ⚠ WHY THIS EXISTS. The per-feature layout probes each pinned the team as a literal UUID and took
 * the practice id from a `PROBE_EVENT_ID` env var, guarded by `test.skip(!EVENT)`. Two failure
 * modes followed, and both are silent:
 *   · reseeding the fixture changes the ids, so a pinned UUID rots into "team not found";
 *   · a missing env var SKIPS the probe, and a skip reads as green. One of those probes was
 *     already guarding nothing.
 *
 * This resolves the same rows the seeder writes, using the same lookup order, so there is nothing
 * to keep in sync by hand. When something is missing it THROWS with the repair command — a check
 * that cannot see its fixture must fail, never pass quietly.
 *
 * ⚠ IT ALSO WRITES, in exactly one place: the probe GAME is re-anchored to "now" when it has drifted
 * out of its live window, because the Game-Day console does not exist outside one. See the block at
 * the bottom for why a stale game is worse than a missing one.
 *
 * DEV ONLY. It reads `.env.local`, which points at the dev project, and refuses prod outright.
 */
import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { DATES_OFF_MARK } from './lib/club-fixture-marks.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.join(here, '..', '.env.local'), quiet: true });

const PROD_REF = 'qcttcboqysynwcdyghil';
const REPAIR = 'node scripts/seed-uat-coach-fixture.mjs';

class FixtureError extends Error {
  constructor(what, repair = REPAIR) {
    super(`${what}\n  Repair: ${repair}`);
    this.name = 'FixtureError';
  }
}

/**
 * How far either side of "now" the probe game's start may sit before it is re-anchored.
 *
 * ⚠ This is DELIBERATELY NARROWER than the real live window (`gameDayWindow()` in
 * `lib/coach-game-day.ts`, which opens ~2h before and lingers ~3h after). It is not a copy of that
 * predicate and must not be maintained as one — a `.mjs` script cannot import the TypeScript source,
 * and a hand-kept duplicate of a window that decides whether a door exists would be a liability.
 * Staying well inside the real window means the console is unambiguously LIVE when the sweep opens
 * it, however the real predicate is tuned later.
 */
const GAME_MAX_AGE_MS = 3 * 60 * 60_000;   // started at most 3h ago
const GAME_MAX_LEAD_MS = 30 * 60_000;      // starts at most 30m from now

/**
 * @returns {Promise<{orgSlug:string, orgId:string, teamId:string, programYearId:string,
 *                    practiceEventId:string, gameEventId:string, fundraiserId:string,
 *                    sponsorId:string, clubBillId:string, finishedTeamId:string, finishedYearId:string,
 *                    finishedPracticeEventId:string, receiptPlayerId:string, commitmentId:string,
 *                    baseUrl:string}>}
 */
export async function resolveUatContext() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // The coach fixture's org (Club Tier Stage 1, B05): the coaches portal now checks the club's PLAN,
  // so the coach fixture must live in an org whose plan carries it — UAT Rep Club. Falls back to
  // UAT_ORG_SLUG, so nothing moves until UAT_COACH_ORG_SLUG is set.
  const orgSlug = process.env.UAT_COACH_ORG_SLUG || process.env.UAT_ORG_SLUG;

  if (!url || !key || !orgSlug) {
    throw new FixtureError(
      'Missing env: needs NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, UAT_ORG_SLUG in .env.local.',
      'populate .env.local from docs/agents/ops/ setup notes',
    );
  }
  if (url.includes(PROD_REF)) {
    throw new FixtureError('Refusing to run: NEXT_PUBLIC_SUPABASE_URL points at PRODUCTION.', 'point .env.local at dev');
  }

  const db = createClient(url, key);

  // ⚠ Every select below checks `error` before trusting an empty result. A supabase-js select that
  // errors returns no rows, and reading that as "zero rows" is exactly how an earlier session
  // mis-diagnosed this fixture twice (see the seeder's header).
  const org = await db.from('organizations').select('id, slug').eq('slug', orgSlug).maybeSingle();
  if (org.error) throw new FixtureError(`organizations lookup failed: ${org.error.message}`);
  if (!org.data) throw new FixtureError(`No organization with slug "${orgSlug}".`);

  // By SLUG, never "the org's first team": in a club the coach's team is one of several.
  const team = await db.from('rep_teams').select('id, name').eq('org_id', org.data.id).eq('slug', 'uat-test-team').maybeSingle();
  if (team.error) throw new FixtureError(`rep_teams lookup failed: ${team.error.message}`);
  if (!team.data) throw new FixtureError(`No rep team in org "${orgSlug}".`);

  const py = await db.from('rep_program_years')
    .select('id, year').eq('team_id', team.data.id).eq('status', 'active')
    .order('year', { ascending: false }).limit(1).maybeSingle();
  if (py.error) throw new FixtureError(`rep_program_years lookup failed: ${py.error.message}`);
  if (!py.data) throw new FixtureError(`Team "${team.data.name}" has no ACTIVE program year.`);

  // The seeder names its practice exactly this; resolving by name keeps the two in step without
  // an env var handoff.
  const ev = await db.from('rep_team_events')
    .select('id').eq('program_year_id', py.data.id).eq('name', 'UAT probe practice').maybeSingle();
  if (ev.error) throw new FixtureError(`rep_team_events lookup failed: ${ev.error.message}`);
  if (!ev.data) throw new FixtureError('No "UAT probe practice" event on the active program year.');

  // ── A finished practice on the LIVE season — the record's face (stage 6, R1 · R2) ─────────────
  // May's written-up practice: a plan, a recap, and a run window that shut months ago, so the plan
  // page draws it as a record ("How it went" first, the sheet read-only). The sweep had never
  // measured that face until stage 6 built it; a screen that is a mode of another page is a screen.
  const recordEv = await db.from('rep_team_events')
    .select('id').eq('program_year_id', py.data.id).eq('name', 'Practice review — written up').maybeSingle();
  if (recordEv.error) throw new FixtureError(`record practice lookup failed: ${recordEv.error.message}`);
  if (!recordEv.data) {
    throw new FixtureError(
      'No "Practice review — written up" practice on the active program year, so the record\'s face cannot be swept.',
      'node scripts/seed-uat-coach-fixture.mjs',
    );
  }

  // ── The probe GAME, kept live ──────────────────────────────────────────────────────────────
  // ⚠ THIS RESOLVER WRITES. That is unusual for a lookup and is the point: the Game-Day console
  // has no door outside a live window, so a game seeded yesterday resolves to the read-only recap
  // instead. The sweep would then render a real screen, measure it happily, and report green —
  // having never opened the console at all. That is the same failure shape as a probe that skips
  // itself when its fixture is missing: a check reporting on a screen it did not see.
  //
  // Re-anchoring is idempotent, touches only this one named fixture row, and only fires when the
  // game has actually drifted out of range.
  const game = await db.from('rep_team_events')
    .select('id, starts_at, ends_at').eq('program_year_id', py.data.id).eq('name', 'UAT probe game').maybeSingle();
  if (game.error) throw new FixtureError(`probe game lookup failed: ${game.error.message}`);
  if (!game.data) throw new FixtureError('No "UAT probe game" event on the active program year.');

  const startedAt = Date.parse(game.data.starts_at);
  const drift = Date.now() - startedAt;
  if (!Number.isFinite(startedAt) || drift > GAME_MAX_AGE_MS || drift < -GAME_MAX_LEAD_MS) {
    const upd = await db.from('rep_team_events').update({
      starts_at: new Date(Date.now() - 30 * 60_000).toISOString(),
      ends_at: new Date(Date.now() + 90 * 60_000).toISOString(),
    }).eq('id', game.data.id);
    if (upd.error) throw new FixtureError(`could not re-anchor the probe game: ${upd.error.message}`);
    console.log('  · probe game re-anchored to now (it had drifted out of its live window)');
  }

  /**
   * A GAME WITH NO LINEUP — the builder's "new lineup" state (phone re-evaluation stage 3 · D1: the
   * Setup row in the primary tone, the strip at "Not started"). Seeded five days out so it is never
   * the Overview's anchor while the probe game is live; the seeder deletes any lineup left on it,
   * because a sweep that finds one here is measuring the saved-lineup screen twice.
   */
  const bareGame = await db.from('rep_team_events')
    .select('id').eq('program_year_id', py.data.id).eq('name', 'UAT probe game · no lineup').maybeSingle();
  if (bareGame.error) throw new FixtureError(`no-lineup game lookup failed: ${bareGame.error.message}`);
  if (!bareGame.data) {
    throw new FixtureError(
      'No "UAT probe game · no lineup" event on the active program year, so the builder\'s new-lineup state cannot be swept.',
      'node scripts/seed-uat-coach-fixture.mjs',
    );
  }

  // The drive whose ROOM the sweep opens (`?section=fundraisers&fundraiser=`) — a room with no id
  // to open would sweep the LIST twice and report green on a screen nobody looked at.
  //
  // ⚠ RESOLVED BY NAME, like the probe practice (List · Room · Question Phase B, 2026-09-02). The
  // seeder writes two drives in ONE insert, so they share a created_at and "the oldest" was a coin
  // toss between the active drive that holds entries and the closed one that holds none — and a
  // room swept in its emptiest state is the trap this repo keeps re-learning.
  const fr = await db.from('rep_fundraisers')
    .select('id').eq('program_year_id', py.data.id).eq('kind', 'fundraiser')
    .eq('name', 'Chocolate sale').maybeSingle();
  if (fr.error) throw new FixtureError(`rep_fundraisers lookup failed: ${fr.error.message}`);
  if (!fr.data) throw new FixtureError('No "Chocolate sale" drive on the active program year — the drive room cannot be swept.');

  // ⚠ A SPONSOR'S ROOM IS A DIFFERENT SCREEN — the one two-zone room — and nothing automated had
  // ever opened a sponsor until 2026-08-15. Resolved BY NAME (Phase B, 2026-09-02): "the oldest
  // sponsor" resolved to a bare pledge with no cheques and no credit split whenever an earlier QA
  // walk had left a specimen behind, so the sweep measured the room's emptiest state while the
  // seeder's own two-cheque sponsor never even got seeded (its guard matched ANY received sponsor).
  const sp = await db.from('rep_fundraisers')
    .select('id').eq('program_year_id', py.data.id).eq('kind', 'sponsor')
    .eq('name', 'Northside Physio').maybeSingle();
  if (sp.error) throw new FixtureError(`sponsor lookup failed: ${sp.error.message}`);
  if (!sp.data) throw new FixtureError('No "Northside Physio" sponsor on the active program year — the sponsor room cannot be swept.');

  /**
   * ⚠⚠ THE BETWEEN-SEASONS TEAM — the fixture gap that hid three rounds of defects (closed
   * 2026-08-16, P2). Until this existed the rendered sweep's world had NO completed season, so
   * Season's End, the compare list and every "this season has finished" state were invisible to it.
   * A separate TEAM rather than a second season, because the state worth rendering is a team with
   * no live year at all — which the main fixture team cannot be without losing every other screen.
   */
  const pastTeam = await db.from('rep_teams')
    .select('id, name').eq('org_id', org.data.id).eq('name', 'UAT Between Seasons').maybeSingle();
  if (pastTeam.error) throw new FixtureError(`between-seasons team lookup failed: ${pastTeam.error.message}`);
  if (!pastTeam.data) throw new FixtureError('No "UAT Between Seasons" team — the finished-season screens cannot be swept.');

  const pastYear = await db.from('rep_program_years')
    .select('id, year, status').eq('team_id', pastTeam.data.id)
    .order('year', { ascending: false }).limit(1).maybeSingle();
  if (pastYear.error) throw new FixtureError(`finished season lookup failed: ${pastYear.error.message}`);
  if (!pastYear.data) throw new FixtureError('The between-seasons team has no program year.');
  // ⚠ A live year here would silently turn every finished-season screen into a live one, and the
  // sweep would render them happily. The state is the point, so it is asserted rather than assumed.
  if (pastYear.data.status !== 'completed' && pastYear.data.status !== 'archived') {
    throw new FixtureError(
      `"UAT Between Seasons" has a ${pastYear.data.status} year — it must have NO live season, or `
      + 'the finished-season screens render as live ones and the sweep measures the wrong thing.',
    );
  }

  /**
   * ⚠ THE PLAYER THE ATTENDANCE RECEIPTS OPEN ON (Reports Portal P2, 2026-08-19).
   *
   * The Attendance report's drill-in is addressed by `?player=`, and **a drill-in that arrives
   * CLOSED is invisible to the layout sweep** — it opens a URL and cannot click. Without an id here
   * the receipts would never be measured at any width, which is the trap `OWNER_QA_LEDGER §58`
   * records against this exact portal.
   *
   * Resolved BY NAME, like the probe practice above, so reseeding cannot rot it. Devon is the
   * player the seeder deliberately gives absences to — across BOTH a practice run and a game, and
   * all on the same weekday — so the row that opens exercises the receipt list, the kind chips and
   * the "every one of these falls on a …" note in one render. Any other player would open onto
   * "nothing missed", which measures the empty state and reports it as coverage.
   */
  const receiptPlayer = await db.from('rep_roster_players')
    .select('id').eq('program_year_id', py.data.id)
    .eq('player_first_name', 'Devon').eq('status', 'active').maybeSingle();
  if (receiptPlayer.error) throw new FixtureError(`receipts player lookup failed: ${receiptPlayer.error.message}`);
  if (!receiptPlayer.data) {
    throw new FixtureError(
      'No active player "Devon" on the live season, so the attendance receipts drill-in cannot be '
      + 'swept — it would be measured closed, which measures nothing.',
    );
  }

  /**
   * ⚠ A practice from the FINISHED season that carries a plan — the read-only past-plan page has no
   * other way to be addressed, and until P3 C3 (2026-08-16) that page had NO rendered coverage at
   * all despite being the bottom of the whole look-back layer.
   *
   * ⚠ It asserts rather than falling back. A soft `?? null` here would build a URL with `undefined`
   * in it, which renders as a 404 that the sweep reports as a layout failure — the drift this
   * file's own typedef note warns about, one level further down.
   */
  const pastPractice = await db.from('rep_team_events')
    .select('id').eq('program_year_id', pastYear.data.id).eq('event_type', 'practice')
    .not('practice_plan', 'is', null).neq('status', 'cancelled')
    .order('starts_at', { ascending: false }).limit(1).maybeSingle();
  if (pastPractice.error) throw new FixtureError(`finished-season practice lookup failed: ${pastPractice.error.message}`);
  if (!pastPractice.data) {
    throw new FixtureError(
      'The between-seasons team has no practice carrying a plan, so the practices shelf and the '
      + 'read-only plan page cannot be swept. Repair: node scripts/seed-uat-coach-fixture.mjs',
    );
  }

  /**
   * ⚠⚠ THE THREE DRILL-INS THAT WERE NEVER SWEPT AT ALL (back-in-header spread, 2026-08-26).
   * A plan template, a lineup template and an evaluation session are real coach screens that no
   * fixture row addressed, so `check:layout` had no entry for them — not skipped with a reason,
   * ABSENT, which reads as coverage from every direction. They fail loudly here for the same
   * reason `pastPractice` above does: a soft fallback builds a URL with `undefined` in it, and the
   * sweep reports the resulting 404 as a layout failure instead of a missing fixture.
   */
  const planTemplate = await db.from('rep_team_plan_templates')
    .select('id').eq('team_id', team.data.id).eq('is_active', true)
    .order('created_at', { ascending: true }).limit(1).maybeSingle();
  if (planTemplate.error) throw new FixtureError(`plan template lookup failed: ${planTemplate.error.message}`);
  if (!planTemplate.data) {
    throw new FixtureError(
      'No plan template on the probe team, so the plan-template editor cannot be swept.',
      'node scripts/seed-uat-coach-fixture.mjs',
    );
  }

  const lineupTemplate = await db.from('rep_team_lineup_templates')
    .select('id').eq('team_id', team.data.id).eq('program_year_id', py.data.id)
    .order('created_at', { ascending: true }).limit(1).maybeSingle();
  if (lineupTemplate.error) throw new FixtureError(`lineup template lookup failed: ${lineupTemplate.error.message}`);
  if (!lineupTemplate.data) {
    throw new FixtureError(
      'No lineup template on the probe team, so the lineup-template editor cannot be swept.',
      'node scripts/seed-uat-coach-fixture.mjs',
    );
  }

  const measurableType = await db.from('rep_team_measurable_types')
    .select('id').eq('team_id', team.data.id).eq('is_active', true).eq('kind', 'test')
    .ilike('name', '60-yd sprint').limit(1).maybeSingle();
  if (measurableType.error) throw new FixtureError(`measurable type lookup failed: ${measurableType.error.message}`);
  if (!measurableType.data) {
    throw new FixtureError(
      'No active "60-yd sprint" on the probe team, so the metric editor cannot be swept.',
      'node scripts/seed-uat-coach-fixture.mjs',
    );
  }

  /**
   * The RANGE test and the OBSERVED skill (development lifecycle Phase 3, fixture §16): the progress
   * report draws a band for the first and a timeline for the second, and a sweep over the sprint
   * alone would never open either drawing. Both fail loudly, like the sprint above.
   */
  const rangeType = await db.from('rep_team_measurable_types')
    .select('id').eq('team_id', team.data.id).eq('aim', 'range')
    .ilike('name', 'Changeup speed').limit(1).maybeSingle();
  if (rangeType.error) throw new FixtureError(`range type lookup failed: ${rangeType.error.message}`);
  if (!rangeType.data) {
    throw new FixtureError(
      'No range test "Changeup speed" on the probe team, so the progress chart\'s band cannot be swept.',
      'node scripts/seed-uat-coach-fixture.mjs',
    );
  }
  const skillType = await db.from('rep_team_measurable_types')
    .select('id').eq('team_id', team.data.id).eq('kind', 'skill')
    .ilike('name', 'Sets feet before throwing').limit(1).maybeSingle();
  if (skillType.error) throw new FixtureError(`skill type lookup failed: ${skillType.error.message}`);
  if (!skillType.data) {
    throw new FixtureError(
      'No observed skill "Sets feet before throwing" on the probe team, so the observation timeline cannot be swept.',
      'node scripts/seed-uat-coach-fixture.mjs',
    );
  }

  const evalSession = await db.from('rep_team_evaluation_sessions')
    .select('id').eq('team_id', team.data.id).eq('program_year_id', py.data.id)
    .order('session_date', { ascending: false }).limit(1).maybeSingle();
  if (evalSession.error) throw new FixtureError(`evaluation session lookup failed: ${evalSession.error.message}`);
  // The SCOPED session (development lifecycle Phase 2, fixture §16): a scope, two attempts, a
  // correction, a not-assessed mark, a player outside the scope — the grid's every state at once.
  const scopedSession = await db.from('rep_team_evaluation_sessions')
    .select('id').eq('team_id', team.data.id).eq('program_year_id', py.data.id)
    .eq('note', 'Phase 2 probe — scoped').maybeSingle();
  if (scopedSession.error) throw new FixtureError(`scoped session lookup failed: ${scopedSession.error.message}`);
  if (!scopedSession.data) {
    throw new FixtureError(
      'No scoped evaluation session on the probe team (fixture §16, Phase 2), so the record grid\'s states cannot be swept.',
      'node scripts/seed-uat-coach-fixture.mjs',
    );
  }
  if (!evalSession.data) {
    throw new FixtureError(
      'No evaluation session on the probe team, so that drill-in cannot be swept.',
      'node scripts/seed-uat-coach-fixture.mjs',
    );
  }

  /**
   * ⚠⚠ ONE COMMITMENT, FOR A PAGE THAT HAD NO FIXTURE AND THEREFORE NO SWEEP AT ALL (Payables
   * Rebuild Part B, 2026-08-26). Same family as the three drill-ins above: not skipped with a
   * reason, ABSENT — which reads as coverage from every direction until someone goes looking.
   *
   * ⚠ IT MUST BE A `tournament_payable`. A plain cost has no commitment page: `?bill=` addresses
   * an expense id, and the page looks it up among the team's COMMITMENTS, so a plain cost's id
   * would render the Payables list and the sweep would measure the wrong screen while passing.
   *
   * ⚠ OLDEST FIRST, so the row is stable across reseeds and the sweep's baseline compares like with
   * like. The seeded fixture's first commitment carries a multi-piece schedule and a recorded
   * payment, which is the shape worth measuring — a one-line bill would leave the schedule, the
   * fold and the payments block undrawn.
   */
  const commitment = await db.from('rep_team_expenses')
    .select('id').eq('team_id', team.data.id).eq('program_year_id', py.data.id)
    .eq('expense_type', 'tournament_payable')
    .order('created_at', { ascending: true }).limit(1).maybeSingle();
  if (commitment.error) throw new FixtureError(`commitment lookup failed: ${commitment.error.message}`);
  if (!commitment.data) {
    throw new FixtureError(
      'No commitment on the probe team, so the one-commitment page cannot be swept.',
      'node scripts/seed-uat-coach-fixture.mjs',
    );
  }

  /**
   * ⚠ A CLUB BILL, for the room the Club tab opens by `?clubBill=` (List · Room · Question Phase A,
   * 2026-09-02). The tab's fold was rebuilt over a fixture with ZERO club bills — the QA ledger
   * records the bills fold as unmeasured by it — so the seeder now writes one. Oldest first, like
   * the commitment, so the sweep's baseline compares like with like across reseeds.
   */
  const clubBill = await db.from('rep_allocation_splits')
    .select('id').eq('team_id', team.data.id).eq('program_year_id', py.data.id)
    .order('created_at', { ascending: true }).limit(1).maybeSingle();
  if (clubBill.error) throw new FixtureError(`club bill lookup failed: ${clubBill.error.message}`);
  if (!clubBill.data) {
    throw new FixtureError(
      'No club bill on the probe team, so the Club tab\'s bill room cannot be swept — it would be measured closed.',
      'node scripts/seed-uat-coach-fixture.mjs',
    );
  }

  /**
   * ⚠ The opponent scouting book is keyed by the opponent's NAME, not a row id — the book is
   * derived from played games. Reading it from a real game rather than hard-coding "Ridgeview"
   * keeps this honest if the seeded opponents are ever renamed.
   */
  const scouted = await db.from('rep_team_events')
    .select('opponent').eq('program_year_id', py.data.id)
    .not('opponent', 'is', null).not('result', 'is', null)
    .order('starts_at', { ascending: true }).limit(1).maybeSingle();
  if (scouted.error) throw new FixtureError(`scouted opponent lookup failed: ${scouted.error.message}`);
  if (!scouted.data?.opponent) {
    throw new FixtureError(
      'No played game with a named opponent, so the opponent drill-in cannot be swept.',
      'node scripts/seed-uat-coach-fixture.mjs',
    );
  }

  /**
   * ⚠ THE TEAM WITH NOTHING TO START FROM (Practice plans Stage 1, 2026-12-30): one upcoming practice, and no players,
   * plan, templates, circuits, drills or tags. Its empty screens exist on no other team, so a populated one would be
   * measured green in their place: anything a walk left on it refuses the run instead. A practice that has passed is
   * moved a week at a time until it is ahead again (the probe game's re-anchoring, above).
   */
  const FIRST_PLAN = 'node --env-file=.env.local scripts/seed-first-plan-team.mjs';
  const firstTeam = await db.from('rep_teams').select('id').eq('org_id', org.data.id).eq('slug', 'uat-first-plan').maybeSingle();
  if (firstTeam.error) throw new FixtureError(`first-plan team lookup failed: ${firstTeam.error.message}`);
  if (!firstTeam.data) throw new FixtureError('No "UAT First Plan" team, so the empty Practice plans screens cannot be swept.', FIRST_PLAN);
  for (const table of ['rep_team_plan_templates', 'rep_team_circuits', 'rep_team_drills', 'rep_roster_players']) {
    const rows = await db.from(table).select('id').eq('team_id', firstTeam.data.id).limit(1);
    if (rows.error) throw new FixtureError(`first-plan ${table} lookup failed: ${rows.error.message}`);
    if (rows.data.length) throw new FixtureError('"UAT First Plan" is no longer empty, so its empty screens cannot be swept.', FIRST_PLAN);
  }
  const firstPractices = await db.from('rep_team_events').select('id, starts_at, ends_at, practice_plan').eq('team_id', firstTeam.data.id);
  if (firstPractices.error) throw new FixtureError(`first-plan practice lookup failed: ${firstPractices.error.message}`);
  if (firstPractices.data.length !== 1 || firstPractices.data[0].practice_plan?.blocks?.length) {
    throw new FixtureError('"UAT First Plan" should hold one practice with no plan.', FIRST_PLAN);
  }
  const firstPractice = firstPractices.data[0];
  const weeksLate = Math.ceil((Date.now() + 86_400_000 - Date.parse(firstPractice.starts_at)) / (7 * 86_400_000));
  if (weeksLate > 0) {
    const later = (iso) => new Date(Date.parse(iso) + weeksLate * 7 * 86_400_000).toISOString();
    const moved = await db.from('rep_team_events')
      .update({ starts_at: later(firstPractice.starts_at), ends_at: later(firstPractice.ends_at) }).eq('id', firstPractice.id);
    if (moved.error) throw new FixtureError(`could not move the first-plan practice ahead: ${moved.error.message}`);
  }

  return {
    orgSlug: org.data.slug,
    orgId: org.data.id,
    /** The team with nothing to start from, and its one unplanned practice. */
    firstPlanTeamId: firstTeam.data.id,
    firstPlanEventId: firstPractice.id,
    teamId: team.data.id,
    programYearId: py.data.id,
    practiceEventId: ev.data.id,
    /** May's written-up practice on the live season — the plan page as a RECORD (stage 6). */
    recordPracticeEventId: recordEv.data.id,
    gameEventId: game.data.id,
    /** A game with NO lineup — the builder's new-lineup state (stage 3 · D1). */
    noLineupGameEventId: bareGame.data.id,
    fundraiserId: fr.data.id,
    sponsorId: sp.data.id,
    /** The club bill whose ROOM the sweep opens (`?clubBill=`). */
    clubBillId: clubBill.data.id,
    /** A team whose WORKING season has finished — Season's End, the compare list, read-only records. */
    finishedTeamId: pastTeam.data.id,
    finishedYearId: pastYear.data.id,
    /** A practice in that finished season carrying a plan — the read-only past-plan page (P3 C3). */
    finishedPracticeEventId: pastPractice.data.id,
    /** The roster player whose attendance receipts the sweep opens (`?player=`, Reports Portal P2).
     *  ⚠ ALSO the player whose PROFILE the sweep opens — that drill-in had no entry until the
     *  back-in-header spread (2026-08-26). One player, two screens; nothing else needs choosing. */
    receiptPlayerId: receiptPlayer.data.id,
    /** One plan template, one lineup template, one evaluation session — see the block above. */
    planTemplateId: planTemplate.data.id,
    lineupTemplateId: lineupTemplate.data.id,
    evalSessionId: evalSession.data.id,
    /** The scoped session — every row state of the Phase 2 grid on one screen. */
    scopedSessionId: scopedSession.data.id,
    /** The active "60-yd sprint" — a defined test WITH readings, so the editor shows its unit as fixed. */
    measurableTypeId: measurableType.data.id,
    /** The range test and the observed skill the progress report draws (Phase 3). */
    rangeTypeId: rangeType.data.id,
    skillTypeId: skillType.data.id,
    /** One commitment, for the `?bill=` page — a `tournament_payable`, never a plain cost. */
    commitmentId: commitment.data.id,
    /** The opponent the scouting drill-in opens, taken from a real played game. */
    opponentKey: scouted.data.opponent,
    baseUrl: process.env.UAT_BASE_URL ?? 'http://localhost:3000',
  };
}

/**
 * THE CLUB'S EVENT FOR THE PUBLIC SIGN-UP SCREENS (Board Ready Stage 5 Part 3 Session 4) — an Everyone event that takes
 * sign-ups, not cancelled, not over: its id (the admin page), its public address (`club_event_addresses.slug`), and the
 * family's Your sign-up token for one of its `coming` sign-ups. Picked by SHAPE, soonest first (the club seeder writes no
 * events yet). Nothing is written; every field is null when the shape is not there.
 *
 * The token is the app's own signer (lib/club-event-signup-link.ts, loaded through the unit tests' TypeScript hook) under
 * PAY_LINK_SECRET. A server with another secret reads the link as "no longer works", and the screen then fails its ready mark.
 * A read that errors is said on the console, so a renamed column never passes as "no event seeded".
 */
/**
 * Staging (the Amplify dev branch) signs family links with ITS OWN PAY_LINK_SECRET, not .env.local's, so a link signed here read
 * "This link no longer works" there and the "Your sign-up" screen never rendered (release sweeps 2026-12-06 and 12-09, fixed by
 * hand both times). When the sweep targets staging, read the branch's secret from Amplify into this process's memory only:
 * never printed, never written. An explicit UAT_PAY_LINK_SECRET wins; no AWS CLI leaves the local one (the screen then reports
 * "did not render", as before).
 */
function applyStagingLinkSecret() {
  if (process.env.UAT_PAY_LINK_SECRET) { process.env.PAY_LINK_SECRET = process.env.UAT_PAY_LINK_SECRET; return; }
  let host = '';
  try { host = new URL(process.env.UAT_BASE_URL ?? '').host; } catch { return; }
  if (host !== 'dev.fieldlogichq.ca' && host !== 'dev.d3ld0l2bgmmlga.amplifyapp.com') return;
  try {
    const out = execFileSync('aws', ['amplify', 'get-branch', '--app-id', 'd3ld0l2bgmmlga', '--branch-name', 'dev', '--region', 'us-east-2',
      '--query', 'branch.environmentVariables.PAY_LINK_SECRET', '--output', 'text'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 30_000 }).trim();
    if (out && out !== 'None') process.env.PAY_LINK_SECRET = out;
  } catch { console.warn('  (UAT fixture) could not read staging\'s link secret from Amplify; "Your sign-up" may not render on staging'); }
}

async function resolveClubEvent(db, orgId) {
  const none = { clubEventId: null, clubEventSlug: null, clubEventSignupToken: null };
  applyStagingLinkSecret();
  await import('../tests/ts-resolver.mjs');
  const { eventSignupToken } = await import('../lib/club-event-signup-link.ts');
  const read = async (what, q) => {
    const { data, error } = await q;
    if (error) console.warn(`  (UAT fixture) the club event read "${what}" failed: ${error.message}`);
    return data ?? null;
  };
  // The club's Toronto day, and only events whose sign-up is still open, so the form is what gets measured. FREE events only
  // (price_kind 'free'): a priced event reads "Sign-ups are closed" while paid events are switched off, and the page has no
  // Sign up link to wait for (found 2026-12-05, the release sweep's canary).
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date());
  const events = await read('events', db.from('club_events').select('id, signup_closes_on').eq('org_id', orgId).eq('shown_to', 'everyone')
    .eq('signups_on', true).eq('price_kind', 'free').is('cancelled_at', null).gt('starts_on', today).order('starts_on').order('id').limit(20));
  const open = (events ?? []).filter((e) => !e.signup_closes_on || e.signup_closes_on >= today);
  if (!open.length) return none;
  const signups = await read('sign-ups', db.from('club_event_signups').select('id, link_version, event_id').eq('org_id', orgId)
    .in('event_id', open.map((e) => e.id)).eq('state', 'coming').order('created_at'));
  const ev = open.find((e) => signups?.some((s) => s.event_id === e.id)) ?? open[0];
  const signup = signups?.find((s) => s.event_id === ev.id);
  const address = await read('address', db.from('club_event_addresses').select('slug').eq('org_id', orgId).eq('event_id', ev.id).limit(1).maybeSingle());
  return {
    clubEventId: ev.id,
    clubEventSlug: address?.slug ?? null,
    clubEventSignupToken: signup ? eventSignupToken(signup.id, signup.link_version ?? 0) : null,
  };
}

/**
 * THE ADMIN SIDE'S FIXTURE (Admin Design Continuity, slice 0, 2026-09-25) — a SECOND world, resolved
 * only when an admin or volunteer screen is selected, so a coach-only sweep never depends on it.
 *
 * Two orgs, because the admin draws two different frames:
 *   · the CLUB — `uat-rep-club` (`scripts/seed-club-fixture.mjs`): every club module, the house
 *     league, rep teams, accounting, families, and the club's own tournament inside the club frame;
 *   · a TOURNAMENT org — `uat-plus-org`: the tournament-only frame, on its Championship, the one
 *     tournament in the dev world with divisions, teams AND games (3 · 22 · 11). The club's own
 *     Invitational has no games, so its schedule and results screens would be swept EMPTY — the
 *     "green sweep over an empty screen" trap the coach entries keep documenting.
 *
 * ⚠ EVERY ROW IS RESOLVED BY NAME, never by position or id: the club seeder deletes and rewrites its
 * whole world on each run (the rows it writes share one created_at, so "the oldest" is a coin toss),
 * and a pinned id rots into a 404 the sweep reports as a layout failure.
 */
export async function resolveAdminContext() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const clubSlug = process.env.UAT_REP_CLUB_ORG_SLUG;
  const tournOrgSlug = process.env.UAT_PLUS_ORG_SLUG;
  // The onboarding wizard only opens for an org that has NOT finished onboarding, and the rep club
  // has (the wizard redirects it to the hub). The plain Club-plan UAT org never has.
  const onboardingOrgSlug = process.env.UAT_CLUB_ORG_SLUG;
  const CLUB_REPAIR = 'node --env-file=.env.local scripts/seed-club-fixture.mjs';

  if (!url || !key || !clubSlug || !tournOrgSlug || !onboardingOrgSlug) {
    throw new FixtureError(
      'Missing env: the admin screens need UAT_REP_CLUB_ORG_SLUG, UAT_PLUS_ORG_SLUG and UAT_CLUB_ORG_SLUG in .env.local.',
      'populate .env.local from docs/agents/ops/ setup notes',
    );
  }
  if (url.includes(PROD_REF)) {
    throw new FixtureError('Refusing to run: NEXT_PUBLIC_SUPABASE_URL points at PRODUCTION.', 'point .env.local at dev');
  }
  const db = createClient(url, key);
  /** One named row or a loud failure — a soft `?? null` builds a URL with `undefined` in it. */
  const need = async (what, q, repair = CLUB_REPAIR) => {
    const r = await q;
    if (r.error) throw new FixtureError(`${what} lookup failed: ${r.error.message}`, repair);
    if (!r.data) throw new FixtureError(`No ${what} in the admin fixture.`, repair);
    return r.data;
  };

  const club = await need(`organization "${clubSlug}"`, db.from('organizations').select('id').eq('slug', clubSlug).maybeSingle());
  // 15U AAA carries a finished 2025 season AND a live 2026 one — the only team with both, so the
  // history drill-in and the working season are one team's two faces.
  const team = await need('rep team "15U AAA"', db.from('rep_teams').select('id').eq('org_id', club.id).eq('name', '15U AAA').maybeSingle());
  const year = await need('live 15U AAA season', db.from('rep_program_years').select('id')
    .eq('team_id', team.id).eq('status', 'active').order('year', { ascending: false }).limit(1).maybeSingle());
  const pastYear = await need('finished 15U AAA season', db.from('rep_program_years').select('id')
    .eq('team_id', team.id).eq('status', 'completed').order('year', { ascending: false }).limit(1).maybeSingle());
  // Club Tier Stage 2 · session 3: a team BETWEEN seasons (a closed season, no next one) — the team
  // page's closed-season card and the closed tryout record. Added to the fixture that session.
  const closedTeam = await need('rep team "16U AA" (between seasons)', db.from('rep_teams').select('id')
    .eq('org_id', club.id).eq('slug', '16u-aa').maybeSingle());
  const season = await need('house league season', db.from('league_seasons').select('id')
    .eq('org_id', club.id).eq('name', '2026 Fall House League').maybeSingle());
  // The Okafor household has a child on two teams — the family page's fullest shape.
  const person = await need('family "Chidi Okafor"', db.from('org_people').select('id')
    .eq('org_id', club.id).eq('last_name', 'Okafor').eq('first_name', 'Chidi').eq('email_normalized', 'okafor.family@example.test').maybeSingle());
  // A child of that household (Club Tier Stage 14 S5): the child's page, opened from the family.
  const childRow = await need('a rep child of the Okafor household', db.from('rep_roster_players').select('child_id')
    .eq('org_id', club.id).eq('person_id', person.id).neq('status', 'callup').order('created_at', { ascending: false }).limit(1).maybeSingle());
  const ledger = await need('the club\'s General ledger', db.from('accounting_ledgers').select('id')
    .eq('org_id', club.id).eq('entity_type', 'org').eq('is_archived', false).limit(1).maybeSingle());
  // The payee the club SHARES with its teams (Ledger Parity D7) — its report is Club Tier 3b's.
  const sharedPayee = await need('shared payee "Town of Milton"', db.from('org_payees').select('id')
    .eq('org_id', club.id).is('team_id', null).eq('name', 'Town of Milton').eq('shared_with_teams', true).maybeSingle());
  // ⚠ One per FISCAL year since Club Tier Stage 3c (the closed 2025–26 plan and the open 2026–27 one share the word):
  // the open year's — the one with money left to allocate, which the Budget opens on.
  const lines = await need('budget line "Diamond permits — city fields"', db.from('org_budget_lines')
    .select('id, org_fiscal_years ( first_day, closed_at )')
    .eq('org_id', club.id).eq('description', 'Diamond permits — city fields'));
  const line = lines.filter(l => !l.org_fiscal_years?.closed_at)
    .sort((x, y) => String(y.org_fiscal_years?.first_day ?? '').localeCompare(String(x.org_fiscal_years?.first_day ?? '')))[0];
  if (!line) throw new FixtureError('No open fiscal year holds the budget line "Diamond permits — city fields" in the admin fixture.', CLUB_REPAIR);
  // The fixture names it for its year ("Diamond fees 2026", Club Tier Stage 3a's money loop).
  const allocation = await need('allocation "Diamond fees <year>"', db.from('rep_cost_allocations').select('id')
    .eq('org_id', club.id).like('description', 'Diamond fees %').order('created_at', { ascending: false }).limit(1).maybeSingle());
  // By the seeder's own slug ("uat-rep-club-invitational-<year>"), newest year first — not "the
  // most recent tournament", which would silently re-aim if the club ever gains a second one.
  const clubTournament = await need('the club\'s Invitational', db.from('tournaments').select('id')
    .eq('org_id', club.id).like('slug', 'uat-rep-club-invitational-%')
    .order('year', { ascending: false }).limit(1).maybeSingle());

  const onboarding = await need(`organization "${onboardingOrgSlug}"`, db.from('organizations').select('onboarding_completed_at').eq('slug', onboardingOrgSlug).maybeSingle());
  if (onboarding.onboarding_completed_at) {
    throw new FixtureError(`"${onboardingOrgSlug}" has finished onboarding, so the wizard redirects to the hub and cannot be swept.`, 'clear its onboarding_completed_at on DEV');
  }

  const tOrg = await need(`organization "${tournOrgSlug}"`, db.from('organizations').select('id').eq('slug', tournOrgSlug).maybeSingle(),
    'the Phase 2C plus-org fixture (tests/uat/create-uat-accounts.sql)');
  const tournament = await need('the Plus Championship', db.from('tournaments').select('id, slug')
    .eq('org_id', tOrg.id).eq('name', 'UAT Phase 2C Plus Championship 2026').maybeSingle(),
    'the Phase 2C plus-org fixture (tests/uat/create-uat-accounts.sql)');
  // The volunteer screens show ONE DAY's games, and the Championship's games are in June 2026 — so
  // the scorekeeper's clock is pinned to its busiest day (see the guest entries' `clock`). Asserted,
  // not assumed: a day with no games is the scorekeeper's empty state measured as coverage.
  const games = await db.from('games').select('game_date').eq('tournament_id', tournament.id);
  if (games.error) throw new FixtureError(`games lookup failed: ${games.error.message}`);
  const perDay = {};
  for (const g of games.data ?? []) perDay[g.game_date] = (perDay[g.game_date] ?? 0) + 1;
  const busiest = Object.entries(perDay).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  if (!busiest) throw new FixtureError('The Plus Championship has no games, so the scorekeeper can only be swept empty.');

  return {
    clubSlug,
    clubTeamId: team.id,
    clubYearId: year.id,
    clubPastYearId: pastYear.id,
    clubClosedTeamId: closedTeam.id,
    clubSeasonId: season.id,
    clubPersonId: person.id,
    clubChildId: childRow.child_id,
    clubLedgerId: ledger.id,
    clubSharedPayeeId: sharedPayee.id,
    clubBudgetLineId: line.id,
    clubAllocationId: allocation.id,
    clubTournamentId: clubTournament.id,
    /** The club's newest schedule (Club Tier 11a part B) — null until one exists: the fixture seeds none, the dome walk
     *  builds it. Never thrown, so the rest of the admin sweep runs without one; its entries wait for the schedule
     *  page's own switch, so a club with none is reported as unmeasured rather than measured on a "not found". */
    clubScheduleId: (await db.from('club_schedules').select('id').eq('org_id', club.id).is('part_of_schedule_id', null).order('created_at', { ascending: false }).limit(1).maybeSingle()).data?.id ?? null,
    /** The club's first active venue by name (Club seats 1B: a venue's own page) — null when the club has none, never thrown. */
    clubVenueId: (await db.from('org_venues').select('id').eq('org_id', club.id).eq('is_active', true).order('name').limit(1).maybeSingle()).data?.id ?? null,
    /** The first date off of the 13c fixture permit ("Saturday diamonds", `--club-dates-off`) — the day its bookings stand
     *  on, where the Calendar's day mark is drawn. Null until that step has run: never thrown, as the schedule above. */
    clubDatesOffDay: await (async () => {
      const permit = (await db.from('org_permits').select('id').eq('org_id', club.id)
        .eq('notes', DATES_OFF_MARK).maybeSingle()).data;
      if (!permit) return null;
      return (await db.from('org_time_dates_off').select('day').eq('permit_id', permit.id).order('day').limit(1).maybeSingle()).data?.day ?? null;
    })(),
    /** The schedule started from that permit (13c Session C — its top line's door and the "Outside the permit" row). Null
     *  until `--club-dates-off` has run: never thrown. */
    clubDatesOffScheduleId: await (async () => {
      const permit = (await db.from('org_permits').select('id').eq('org_id', club.id).eq('notes', DATES_OFF_MARK).maybeSingle()).data;
      if (!permit) return null;
      return (await db.from('club_schedules').select('id').eq('org_id', club.id).eq('started_from_permit_id', permit.id).is('part_of_schedule_id', null).limit(1).maybeSingle()).data?.id ?? null;
    })(),
    // Board Ready Stage 5 Part 3 Session 4: the club's Everyone event with free sign-ups, its address, and a family's Your
    // sign-up link. READ-ONLY (as the schedule above): null until `seed-club-fixture.mjs --club-events` has run, and the
    // four entries that open them each wait on a `ready` mark only the real screen has.
    ...(await resolveClubEvent(db, club.id)),
    // Board Ready Stage 7 Session 3: the club's soonest camp or clinic not cancelled (the camp page's Sign-ups half). READ-ONLY;
    // null when the club has none (Session 2's walk left "Summer skills camp" on dev). Camps are held off production builds.
    clubCampId: (await db.from('club_events').select('id').eq('org_id', club.id).in('kind', ['camp', 'clinic']).is('cancelled_at', null)
      .order('starts_on').order('id').limit(1).maybeSingle()).data?.id ?? null,
    onboardingOrgSlug,
    tournOrgSlug,
    tournamentId: tournament.id,
    tournamentSlug: tournament.slug,
    /** The Championship's busiest game day (YYYY-MM-DD) — the volunteer screens' pinned date. */
    tournamentGameDay: busiest[0],
  };
}

/**
 * The FREE coach's world (Free coach header parity B4, 2026-10-19): `UAT_FREE_COACH_EMAIL`, a coach with no
 * organization and one free team (`scripts/seed-free-coach-fixture.mjs`). Resolved only when a free-coach
 * screen is in the run, so a sweep that does not open one never fails on a fixture it does not need.
 *
 * ⚠ THE TEAM IS FOUND BY THE ACCOUNT'S OWN MEMBERSHIP — never by name or position, the same lookup the seeder
 * makes. A team that has been linked to a paid workspace is refused: its free pages redirect to the paid
 * portal, and the sweep would measure the portal behind the redirect as the free screen it asked for.
 */
export async function resolveFreeCoachContext() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const email = (process.env.UAT_FREE_COACH_EMAIL ?? '').trim().toLowerCase();
  const FREE_REPAIR = 'node scripts/seed-free-coach-fixture.mjs';

  if (!url || !key || !email) {
    throw new FixtureError('Missing env: the free-coach screens need UAT_FREE_COACH_EMAIL in .env.local.', 'add the UAT_FREE_COACH_* block from UAT_SETUP.md');
  }
  if (url.includes(PROD_REF)) {
    throw new FixtureError('Refusing to run: NEXT_PUBLIC_SUPABASE_URL points at PRODUCTION.', 'point .env.local at dev');
  }
  const db = createClient(url, key);

  let user = null;
  for (let page = 1; page <= 20 && !user; page += 1) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new FixtureError(`free coach lookup failed: ${error.message}`, FREE_REPAIR);
    user = data.users.find((u) => u.email?.toLowerCase() === email) ?? null;
    if (data.users.length < 200) break;
  }
  if (!user) throw new FixtureError(`No free coach account ${email}.`, FREE_REPAIR);

  const { data: membership, error: mErr } = await db.from('basic_coach_team_users')
    .select('team:basic_coach_teams!inner(id, team_workspace_id)').eq('user_id', user.id).eq('status', 'active').limit(1).maybeSingle();
  if (mErr) throw new FixtureError(`free team lookup failed: ${mErr.message}`, FREE_REPAIR);
  if (!membership) throw new FixtureError(`The free coach ${email} has no active team.`, FREE_REPAIR);
  const { team } = membership;
  if (team.team_workspace_id) {
    throw new FixtureError(`The free coach's team is linked to a paid workspace — its free pages redirect away.`, FREE_REPAIR);
  }
  return { freeTeamId: team.id };
}
