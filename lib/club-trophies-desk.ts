import 'server-only';
/**
 * THE TROPHY CASE, THE CLUB'S SIDE (Club Website Stage 8, Session 8A; mig 609; plan §7 T2–T4, T13, T16, T20). The club keeps
 * its trophies by hand: add one, add several from one tournament, edit, hide with a reason, put back, remove.
 *
 * ⚖ A trophy is a SAVED COPY (finding 1). Picking one of the club's teams copies its name, age group and level AS TEXT, read
 *   here from the team at save, never from the window, and never read back (legal §1: the name only, no coach, roster or
 *   players). `rep_team_id` is a reference only.
 * ⚖ The club's own words (a typed team, the event, where, another finish) go through the News desk's one name check
 *   (`nameCheck`, finding 6). Asked once in each window, never refused (/legal MUST 1, T16); "Save anyway" records who and when
 *   (the mig 588 pattern), never the player's name. Hide never asks; Put back asks again, before the row goes back up.
 * ⚖ Our logic never writes or offers a name (MUST 2): every word stored here was typed or picked by the club.
 * ⚖ Nothing is sent to anyone when a row is added, hidden or removed (amended MUST 18). Nothing here is public (8C reads it).
 *
 * Every read and write is scoped `.eq('org_id', org.id)`. Unexpected database errors are thrown (withObservability has them).
 */
import { supabaseAdmin } from './supabase-admin';
import { orgDayKey } from './timezone';
import { isUuid } from './utils';
import { names } from './club-photos-club';
import { nameChecks } from './club-name-check';
import { readTeamPlaces } from './team-order-server';
import { orderTeams, placeByName } from './team-order';
import {
  SEVERAL_MAX, TROPHY_MAX, cleanText, readEventPart, readFinishPart, readTypedTeam,
  type FinishPart, type TeamCopy, type TrophyFinish, type TrophyInputRefusal, type TrophyLevel, type TrophyListRow,
} from './club-trophies-rules';
import type { Organization } from './types';

// ── Reading ────────────────────────────────────────────────────────────────────────────────────────────────────

const COLS = 'id, year, won_on, team_name, age_group, team_level, rep_team_id, event_name, event_level, where_text, finish, finish_text, '
  + 'source, state, hidden_reason, hidden_by, hidden_at, created_by, created_at, names_player_confirmed_by, names_player_confirmed_at';

type DbRow = {
  id: string; year: number; won_on: string | null; team_name: string; age_group: string | null; team_level: string | null; rep_team_id: string | null;
  event_name: string; event_level: TrophyLevel; where_text: string | null; finish: TrophyFinish; finish_text: string | null;
  source: string; state: 'on_site' | 'hidden'; hidden_reason: string | null; hidden_by: string | null; hidden_at: string | null;
  created_by: string | null; created_at: string; names_player_confirmed_by: string | null; names_player_confirmed_at: string | null;
};

/** One row of the club's list. Who and when are the club's own (admin-side only, MUST 13); dates are day keys. */
export type TrophyDeskRow = TrophyListRow & {
  repTeamId: string | null;
  state: 'on_site' | 'hidden';
  source: string;
  added: { on: string; by: string | null };
  hidden: { on: string; by: string | null; reason: string } | null;
  namesConfirmed: { on: string; by: string | null } | null;
};
/** A team the Add window offers: the copy it would save today. */
export type TrophyTeamOption = { id: string; name: string; ageGroup: string | null; level: string | null };
export type TrophyDesk = { rows: TrophyDeskRow[]; teams: TrophyTeamOption[] };

const PAGE = 1000;
const MAX_ROWS = 20000;

async function trophyRows(orgId: string): Promise<DbRow[]> {
  const out: DbRow[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    const { data, error } = await supabaseAdmin.from('club_trophies').select(COLS).eq('org_id', orgId)
      .order('year', { ascending: false }).order('id').range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...((data ?? []) as unknown as DbRow[]));
    if ((data ?? []).length < PAGE) break;
  }
  return out;
}

/** The club's teams the Add window offers (its rep teams, not archived), in the club's one team order, each with the copy a
 *  pick would save today. The age group shows only once the club has checked its list (the team list's rule). */
export async function trophyTeamOptions(org: Organization, onlyIds?: readonly string[]): Promise<TrophyTeamOption[]> {
  if (onlyIds && onlyIds.length === 0) return [];
  let q = supabaseAdmin.from('rep_teams').select('id, name, group_id, label_id, created_at').eq('org_id', org.id).eq('is_archived', false);
  if (onlyIds) q = q.in('id', [...onlyIds]);
  const { data, error } = await q;
  if (error) throw error;
  const teams = (data ?? []).map(t => ({
    id: t.id as string, name: t.name as string, groupId: (t.group_id as string | null) ?? null,
    labelId: (t.label_id as string | null) ?? null, createdAt: (t.created_at as string | null) ?? null,
  }));
  if (teams.length === 0) return [];
  const read = await readTeamPlaces(org, teams);
  const placeOf = (t: { id: string; name: string }) => read.places.get(t.id) ?? placeByName(t.name);
  return orderTeams(teams, placeOf, read.ordered)
    .map(t => ({ id: t.id, name: t.name, ageGroup: placeOf(t).age?.name ?? null, level: placeOf(t).level?.name ?? null }));
}

/** The copies the given teams give today, read from the teams (never from the window), by id. A team that is not the club's,
 *  or is archived, is missing. */
async function teamCopies(org: Organization, ids: readonly unknown[]): Promise<Map<string, TeamCopy & { repTeamId: string }>> {
  const asked = [...new Set(ids.filter(isUuid))];
  const teams = await trophyTeamOptions(org, asked);
  // Cut to the saved copy's lengths (mig 609 CHECKs): a team or a place named longer than a trophy holds still saves.
  const cut = (v: string | null, max: number) => (v === null ? null : v.slice(0, max));
  return new Map(teams.map(t => [t.id, {
    repTeamId: t.id, teamName: t.name.slice(0, TROPHY_MAX.team), ageGroup: cut(t.ageGroup, TROPHY_MAX.age), teamLevel: cut(t.level, TROPHY_MAX.level),
  }]));
}

/** The copy one of the club's teams gives today. Null when it is not the club's. */
async function teamCopy(org: Organization, repTeamId: unknown): Promise<(TeamCopy & { repTeamId: string }) | null> {
  return isUuid(repTeamId) ? (await teamCopies(org, [repTeamId])).get(repTeamId) ?? null : null;
}

export async function readTrophyDesk(org: Organization): Promise<TrophyDesk> {
  const [[rows, people], teams] = await Promise.all([
    trophyRows(org.id).then(async rs => [rs, await names(org.id, rs.flatMap(r => [r.created_by, r.hidden_by, r.names_player_confirmed_by]))] as const),
    trophyTeamOptions(org),
  ]);
  const person = (id: string | null): string | null => (id ? people[id] || null : null);
  return {
    teams,
    rows: rows.map(r => ({
      id: r.id, year: r.year, wonOn: r.won_on, teamName: r.team_name, ageGroup: r.age_group, teamLevel: r.team_level, repTeamId: r.rep_team_id,
      event: r.event_name, eventLevel: r.event_level, where: r.where_text, finish: r.finish, finishText: r.finish_text,
      source: r.source, state: r.state,
      added: { on: orgDayKey(r.created_at), by: person(r.created_by) },
      hidden: r.state === 'hidden' && r.hidden_at && r.hidden_reason
        ? { on: orgDayKey(r.hidden_at), by: person(r.hidden_by), reason: r.hidden_reason } : null,
      namesConfirmed: r.names_player_confirmed_at
        ? { on: orgDayKey(r.names_player_confirmed_at), by: person(r.names_player_confirmed_by) } : null,
    })),
  };
}

// ── The name check, at save (finding 6; T16) ───────────────────────────────────────────────────────────────────

/** The club's own words a trophy holds. A picked team's copy (name, age group, level) is the club's team, not typed words: it
 *  is not asked until the club changes it. */
export type TrophyWordField = 'team' | 'age' | 'teamLevel' | 'event' | 'where' | 'finishText';
/** One matched place: `row` is the team's row in Add several (null for the event's own words, or a single trophy). */
export type TrophyNameHit = { row: number | null; field: TrophyWordField; name: string | null; team: string | null };
export type TrophyRefusal =
  | TrophyInputRefusal
  | { ok: false; code: 'name_ask'; hits: TrophyNameHit[] }
  | { ok: false; code: 'gone' | 'team_gone' };

/** Every matched place across the words given, one per row (the first matching field of each). One roster read in all. */
async function nameHits(
  orgId: string, parts: Array<{ row: number | null; fields: Partial<Record<TrophyWordField, string | null>> }>, seesLeague: boolean,
): Promise<TrophyNameHit[]> {
  const found = await nameChecks<TrophyWordField>(orgId, parts.map(p => p.fields), seesLeague);
  return parts.flatMap((p, i) => { const hit = found[i]; return hit ? [{ row: p.row, ...hit }] : []; });
}

/** Who confirmed, and when: only on a real hit the club saved anyway; a checked save with no hit clears both (mig 588). */
const confirmRecord = (confirm: boolean, userId: string, now: string) =>
  (confirm ? { names_player_confirmed_by: userId, names_player_confirmed_at: now } : { names_player_confirmed_by: null, names_player_confirmed_at: null });

// ── Writes ─────────────────────────────────────────────────────────────────────────────────────────────────────

export type TrophySaved = { ok: true; trophyId: string } | { ok: true; added: number };

async function ownRow(orgId: string, trophyId: unknown): Promise<DbRow | null> {
  if (!isUuid(trophyId)) return null;
  const { data, error } = await supabaseAdmin.from('club_trophies').select(COLS).eq('org_id', orgId).eq('id', trophyId).maybeSingle();
  if (error) throw error;
  return (data as unknown as DbRow | null) ?? null;
}

/** A team's three saved words as name-check fields. `was` is the row being edited: a picked team's word is asked only once
 *  the club has changed it; a typed team's words are always asked. */
function teamWords(t: TeamCopy, was?: Pick<DbRow, 'rep_team_id' | 'team_name' | 'age_group' | 'team_level'> | null) {
  const asked = (now: string | null, before: string | null) => !was?.rep_team_id || now !== before;
  return {
    ...(asked(t.teamName, was?.team_name ?? null) ? { team: t.teamName } : {}),
    ...(asked(t.ageGroup, was?.age_group ?? null) ? { age: t.ageGroup } : {}),
    ...(asked(t.teamLevel, was?.team_level ?? null) ? { teamLevel: t.teamLevel } : {}),
  };
}

const asRecord = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {});

/**
 * Add one trophy, or change one (`trophyId`). A new one is either one of the club's teams (`repTeamId`: its copy is read here)
 * or a typed team; an edit changes the saved copy's words. `allowName` is the club's "Save anyway".
 */
export async function saveTrophy(
  org: Organization, userId: string, input: Record<string, unknown>, seesLeague: boolean, today: string,
): Promise<TrophySaved | TrophyRefusal> {
  const existing = input.trophyId !== undefined ? await ownRow(org.id, input.trophyId) : null;
  if (input.trophyId !== undefined && !existing) return { ok: false, code: 'gone' };

  // The team: picked (a new trophy only), or the club's words.
  let team: TeamCopy & { repTeamId: string | null };
  let teamFields: Partial<Record<TrophyWordField, string | null>>;
  if (!existing && input.repTeamId) {
    const copy = await teamCopy(org, input.repTeamId);
    if (!copy) return { ok: false, code: 'team_gone' };
    team = copy;
    teamFields = {};
  } else {
    const typed = readTypedTeam(input);
    if (!typed.ok) return typed;
    team = { ...typed.value, repTeamId: existing?.rep_team_id ?? null };
    teamFields = teamWords(typed.value, existing);
  }
  const ev = readEventPart(input, today);
  if (!ev.ok) return ev;
  const fin = readFinishPart(input);
  if (!fin.ok) return fin;

  const hits = await nameHits(org.id, [{
    row: null,
    fields: { ...teamFields, event: ev.value.event, where: ev.value.where, finishText: fin.value.finishText },
  }], seesLeague);
  if (hits.length > 0 && input.allowName !== true) return { ok: false, code: 'name_ask', hits };

  const now = new Date().toISOString();
  const words = {
    year: ev.value.year, won_on: ev.value.wonOn, team_name: team.teamName, age_group: team.ageGroup, team_level: team.teamLevel,
    event_name: ev.value.event, event_level: ev.value.eventLevel, where_text: ev.value.where,
    finish: fin.value.finish, finish_text: fin.value.finishText,
    ...confirmRecord(hits.length > 0, userId, now),
  };
  if (existing) {
    const { data, error } = await supabaseAdmin.from('club_trophies')
      .update({ ...words, edited_by: userId, edited_at: now })
      .eq('org_id', org.id).eq('id', existing.id).select('id');
    if (error) throw error;
    if (!data || data.length === 0) return { ok: false, code: 'gone' };
    return { ok: true, trophyId: existing.id };
  }
  const { data, error } = await supabaseAdmin.from('club_trophies').insert({
    ...words, org_id: org.id, rep_team_id: team.repTeamId, source: 'typed',
    created_by: userId, created_at: now, confirmed_by: userId, confirmed_at: now,
  }).select('id').single();
  if (error) throw error;
  return { ok: true, trophyId: data.id as string };
}

/**
 * Add several from one tournament (T13): the event, its level, its year, its day and where once; then a team and its finish per row.
 * One save, one name question covering every row whose words matched. All rows are written in one insert, or none.
 */
export async function saveSeveral(
  org: Organization, userId: string, input: Record<string, unknown>, seesLeague: boolean, today: string,
): Promise<TrophySaved | TrophyRefusal> {
  const ev = readEventPart(input, today);
  if (!ev.ok) return ev;
  const given = Array.isArray(input.teams) ? input.teams.map(asRecord) : [];
  if (given.length === 0) return { ok: false, code: 'missing', field: 'teams' };
  // Refused, never cut short: a save that dropped rows would say "added" for fewer than the club typed.
  if (given.length > SEVERAL_MAX) return { ok: false, code: 'bad', field: 'teams' };

  const picks = await teamCopies(org, given.map(t => t.repTeamId));
  const rows: Array<TeamCopy & FinishPart & { repTeamId: string | null; typed: boolean }> = [];
  for (const [row, t] of given.entries()) {
    let team: TeamCopy & { repTeamId: string | null; typed: boolean };
    if (t.repTeamId) {
      const pick = isUuid(t.repTeamId) ? picks.get(t.repTeamId) : undefined;
      if (!pick) return { ok: false, code: 'team_gone' };
      team = { ...pick, typed: false };
    } else {
      const typed = readTypedTeam(t);
      if (!typed.ok) return { ...typed, row };
      team = { ...typed.value, repTeamId: null, typed: true };
    }
    const fin = readFinishPart(t);
    if (!fin.ok) return { ...fin, row };
    rows.push({ ...team, ...fin.value });
  }

  const hits = await nameHits(org.id, [
    { row: null, fields: { event: ev.value.event, where: ev.value.where } },
    ...rows.map((r, i) => ({ row: i, fields: { ...(r.typed ? teamWords(r) : {}), finishText: r.finishText } })),
  ], seesLeague);
  if (hits.length > 0 && input.allowName !== true) return { ok: false, code: 'name_ask', hits };

  // The confirm is recorded on each row whose words were asked about: all of them when the event's own words matched.
  const shared = hits.some(h => h.row === null);
  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin.from('club_trophies').insert(rows.map((r, i) => ({
    org_id: org.id, year: ev.value.year, won_on: ev.value.wonOn, team_name: r.teamName, age_group: r.ageGroup, team_level: r.teamLevel,
    rep_team_id: r.repTeamId, event_name: ev.value.event, event_level: ev.value.eventLevel, where_text: ev.value.where,
    finish: r.finish, finish_text: r.finishText, source: 'typed',
    created_by: userId, created_at: now, confirmed_by: userId, confirmed_at: now,
    ...confirmRecord(shared || hits.some(h => h.row === i), userId, now),
  }))).select('id');
  if (error) throw error;
  return { ok: true, added: (data ?? []).length };
}

/** Hide a trophy with the club's reason: it comes off the site at once (MUST 14) and stays in the club's list. Never asks. */
export async function hideTrophy(org: Organization, userId: string, input: Record<string, unknown>): Promise<TrophySaved | TrophyRefusal> {
  if (!isUuid(input.trophyId)) return { ok: false, code: 'gone' };
  const reason = cleanText(input.reason, TROPHY_MAX.reason);
  if (reason === null) return { ok: false, code: 'missing', field: 'reason' };
  if (reason === 'too_long') return { ok: false, code: 'too_long', field: 'reason' };
  const { data, error } = await supabaseAdmin.from('club_trophies')
    .update({ state: 'hidden', hidden_reason: reason, hidden_by: userId, hidden_at: new Date().toISOString() })
    .eq('org_id', org.id).eq('id', input.trophyId).eq('state', 'on_site').select('id');
  if (error) throw error;
  if (!data || data.length === 0) return { ok: false, code: 'gone' };
  return { ok: true, trophyId: input.trophyId };
}

/** Put a hidden trophy back. Every word it holds is asked again before it goes back up (MUST 1: on Put back too), a picked
 *  team's saved copy among them: the club may have edited it while it was hidden. */
export async function putTrophyBack(
  org: Organization, userId: string, input: Record<string, unknown>, seesLeague: boolean,
): Promise<TrophySaved | TrophyRefusal> {
  const row = await ownRow(org.id, input.trophyId);
  if (!row || row.state !== 'hidden') return { ok: false, code: 'gone' };
  const hits = await nameHits(org.id, [{
    row: null,
    fields: { team: row.team_name, age: row.age_group, teamLevel: row.team_level, event: row.event_name, where: row.where_text, finishText: row.finish_text },
  }], seesLeague);
  if (hits.length > 0 && input.allowName !== true) return { ok: false, code: 'name_ask', hits };
  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin.from('club_trophies')
    .update({ state: 'on_site', hidden_reason: null, hidden_by: null, hidden_at: null, ...confirmRecord(hits.length > 0, userId, now) })
    .eq('org_id', org.id).eq('id', row.id).eq('state', 'hidden').select('id');
  if (error) throw error;
  if (!data || data.length === 0) return { ok: false, code: 'gone' };
  return { ok: true, trophyId: row.id };
}

/** Remove a trophy for good (confirmed in the window). Gone from the page at once (MUST 14). */
export async function removeTrophy(org: Organization, input: Record<string, unknown>): Promise<TrophySaved | TrophyRefusal> {
  if (!isUuid(input.trophyId)) return { ok: false, code: 'gone' };
  const { data, error } = await supabaseAdmin.from('club_trophies').delete().eq('org_id', org.id).eq('id', input.trophyId).select('id');
  if (error) throw error;
  if (!data || data.length === 0) return { ok: false, code: 'gone' };
  return { ok: true, trophyId: input.trophyId };
}
