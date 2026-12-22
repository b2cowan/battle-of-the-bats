import 'server-only';
/**
 * PEOPLE — THE SERVER (Board Ready Stage 3, Session 1). Reads the seats the club already has, files them under people
 * (`planSync`, lib/club-people-model.ts), and answers the place's reads and writes. Every route asks `requirePeople` first;
 * everything here is scoped by the org id it is handed and runs service-role (mig 626: RLS on, no policies).
 *
 * Sources (census 2026-12-09, re-read at build):
 *   · member seats: organization_members, status 'active', role one of PEOPLE_MEMBER_ROLES (the board, Staff, Volunteer).
 *     The source key is `{member id}:{role}`, so a role change ends the old role and starts the new one.
 *   · rep staff: rep_team_staff_memberships 'active' on a team that is not archived; open invitations
 *     (assistant_invite_tokens 'pending' | 'pending_approval', not run out) shown "Invited".
 *   · house-league coaches: league_team_coaches not removed, in a season that is ready or running.
 */
import { supabaseAdmin } from './supabase-admin';
import { chunked, fetchAll, fetchAllIn } from './supabase-paging';
import { resolveCoachUserIdentities, resolvePersonNamer } from './db';
import { listActiveStaffForTeams, resolveMembershipCapabilities, revokedAtByMembershipIds } from './coach-membership';
import { PLACE_TEAM_COLUMNS, placeTeamOf, teamPicks } from './team-order-server';
import type { AgeOrg } from './team-age-group-server';
import type { TeamPick } from './team-order';
import { STAFF_KIND_COPY, staffKindWord, type StaffKind } from './coach-capabilities';
import { seasonGroup } from './house-league-season';
import { ROLE_LABEL } from './member-access';
import { volunteerJobOf } from './volunteer-jobs';
import { VOLUNTEER_DUTY } from './volunteer-words';
import { writeOrgAudit } from './org-audit';
import { PEOPLE_REMINDERS_SET_ACTION, PEOPLE_UNDER_18_SET_ACTION } from './member-audit';
import {
  buildPeople, fullName, looksLikeEmail, minorKey, normEmail, pairKey, planSync, proposeDuplicates, rootOf, splitName,
  joinMixesAccounts, type HelperRow, type PersonView, type RoleRow, type SourceSeat,
} from './club-people-model';
import { isUuid } from './utils';
import { tournamentToday } from './timezone';
import { staffRoleLastDay } from './club-camp-staff';
import { checkImportRows, PEOPLE_IMPORT_MAX_ROWS, type CheckedImportRow, type ImportInputRow } from './club-people-import';
import type { OrgRole } from './types';

/** The member seats People lists (ruling 1, ruling 15): the board, Staff and the Volunteer seat. Never a coach row. */
export const PEOPLE_MEMBER_ROLES: readonly OrgRole[] = ['owner', 'admin', 'league_admin', 'league_registrar', 'treasurer', 'staff', 'official'];

const HELPER_COLS = 'id, user_id, email, first_name, last_name, joined_into, joined_at, created_by, added_by_name, created_at, reminders_on, under_18, parent_email';
const ROLE_COLS = 'id, helper_id, source, source_key, seat, role_name_id, role_label, title, team_label, season_label, rep_team_id, league_team_id, league_season_id, ends_with_season, started_at, ended_at, ended_by, ended_by_sync, added_by_name, created_at';

type Raw = Record<string, unknown>;
const s = (v: unknown) => (v == null ? null : String(v));

function helperFrom(r: Raw): HelperRow {
  return {
    id: String(r.id), userId: s(r.user_id), email: s(r.email), under18: r.under_18 === true, parentEmail: s(r.parent_email), first: String(r.first_name ?? ''), last: String(r.last_name ?? ''),
    joinedInto: s(r.joined_into), joinedAt: s(r.joined_at), createdBy: s(r.created_by), addedByName: s(r.added_by_name),
    createdAt: String(r.created_at), remindersOn: r.reminders_on !== false,
  };
}
function roleFrom(r: Raw): RoleRow {
  return {
    id: String(r.id), helperId: String(r.helper_id), source: r.source as RoleRow['source'], sourceKey: s(r.source_key), seat: s(r.seat),
    roleNameId: s(r.role_name_id), roleLabel: String(r.role_label), title: s(r.title), teamLabel: s(r.team_label),
    seasonLabel: s(r.season_label), repTeamId: s(r.rep_team_id), leagueTeamId: s(r.league_team_id),
    leagueSeasonId: s(r.league_season_id), endsWithSeason: !!r.ends_with_season, startedAt: String(r.started_at),
    endedAt: s(r.ended_at), endedBy: s(r.ended_by), endedBySync: r.ended_by_sync === true, addedByName: s(r.added_by_name), createdAt: String(r.created_at),
  };
}

// Paged: a select stops at 1,000 rows without an error, and ended roles are kept for good (lib/supabase-paging.ts).
async function readHelpers(orgId: string): Promise<HelperRow[]> {
  const rows = await fetchAll<Raw>((a, b) => supabaseAdmin.from('club_helpers').select(HELPER_COLS).eq('org_id', orgId).order('id').range(a, b));
  return rows.map(helperFrom);
}
async function readRoles(orgId: string): Promise<RoleRow[]> {
  const rows = await fetchAll<Raw>((a, b) => supabaseAdmin.from('club_helper_roles').select(ROLE_COLS).eq('org_id', orgId).order('id').range(a, b));
  return rows.map(roleFrom);
}

// ════════════════════════════════════════════════════════════════════════════════════════════════
// THE SEATS
// ════════════════════════════════════════════════════════════════════════════════════════════════

interface SeasonRow { id: string; name: string; status: string; finished_at: string | null }

async function readSeasons(orgId: string): Promise<SeasonRow[]> {
  const { data, error } = await supabaseAdmin.from('league_seasons').select('id, name, status, finished_at').eq('org_id', orgId);
  if (error) throw error;
  return (data ?? []) as SeasonRow[];
}

/** A season People counts as live: ready (draft) or running. */
const seasonLive = (s: SeasonRow) => seasonGroup({ status: s.status as never }) !== 'past';

/**
 * Every live seat. `knownUsers`: accounts already on a person's row — their names and addresses are not looked up again
 * (the sync matches them by account), which keeps the account reads to the people People has never seen.
 */
async function readSeats(orgId: string, knownUsers: ReadonlySet<string>, seasons: readonly SeasonRow[]): Promise<SourceSeat[]> {
  const liveSeasons = seasons.filter(seasonLive);
  const seasonName = new Map(liveSeasons.map(x => [x.id, x.name]));
  const seasonIds = liveSeasons.map(x => x.id);
  const [members, repTeams, allInvites, coaches, lteams] = await Promise.all([
    supabaseAdmin.from('organization_members').select('id, user_id, role, status, display_name, title, capabilities')
      .eq('organization_id', orgId).eq('status', 'active').in('role', [...PEOPLE_MEMBER_ROLES]),
    supabaseAdmin.from('rep_teams').select('id, name').eq('org_id', orgId).eq('is_archived', false),
    supabaseAdmin.from('assistant_invite_tokens').select('id, team_id, coach_role, staff_kind, status, expires_at, invited_email')
      .eq('org_id', orgId).in('status', ['pending', 'pending_approval']),
    // Paged: a coach past the 1,000th row would read as gone, and the sync would end their role.
    seasonIds.length
      ? fetchAll<Raw>((a, b) => supabaseAdmin.from('league_team_coaches').select('id, season_id, team_id, name, first_name, last_name, email, user_id')
          .eq('org_id', orgId).in('season_id', seasonIds).is('removed_at', null).order('id').range(a, b)).then(data => ({ data, error: null }))
      : Promise.resolve({ data: [] as Raw[], error: null }),
    seasonIds.length
      ? supabaseAdmin.from('league_teams').select('id, name').in('season_id', seasonIds)
      : Promise.resolve({ data: [] as Raw[], error: null }),
  ]);
  if (members.error) throw members.error;
  if (repTeams.error) throw repTeams.error;
  if (allInvites.error) throw allInvites.error;
  if (coaches.error) throw coaches.error;
  if (lteams.error) throw lteams.error;
  const lteamName = new Map((lteams.data ?? []).map(t => [String(t.id), String(t.name)]));
  const teamName = new Map((repTeams.data ?? []).map(t => [t.id as string, t.name as string]));
  const staff = await listActiveStaffForTeams([...teamName.keys()]);
  const invites = { data: (allInvites.data ?? []).filter(i => teamName.has(String(i.team_id))) };

  const memberRows = members.data ?? [];
  const unknown = [...new Set([
    ...memberRows.map(m => m.user_id as string),
    ...staff.map(x => x.userId),
  ].filter(u => u && !knownUsers.has(u)))];
  const who = await resolveCoachUserIdentities(orgId, unknown);

  const seats: SourceSeat[] = [];
  for (const m of memberRows) {
    const role = m.role as OrgRole;
    const id = who.get(m.user_id as string);
    const name = splitName((m.display_name as string | null) ?? id?.displayName ?? null);
    const job = role === 'official' ? volunteerJobOf((m.capabilities as Record<string, boolean> | null) ?? null) : null;
    const jobWord = job === 'scoring' ? VOLUNTEER_DUTY.scoring : job === 'gate' ? VOLUNTEER_DUTY.gate : null;
    seats.push({
      source: 'member', sourceKey: `${m.id as string}:${role}`, seat: role, roleLabel: ROLE_LABEL[role] ?? role,
      title: ((m.title as string | null) ?? '').trim() || null, teamLabel: jobWord, seasonLabel: null,
      repTeamId: null, leagueTeamId: null, leagueSeasonId: null,
      userId: m.user_id as string, email: id?.email ?? null, first: name.first, last: name.last,
    });
  }
  for (const x of staff) {
    const id = who.get(x.userId);
    const name = splitName(id?.displayName ?? null);
    seats.push({
      source: 'rep_seat', sourceKey: x.id, seat: x.coachRole,
      roleLabel: staffKindWord(resolveMembershipCapabilities(x), x.staffKind), title: null,
      teamLabel: teamName.get(x.teamId) ?? null, seasonLabel: null, repTeamId: x.teamId, leagueTeamId: null, leagueSeasonId: null,
      userId: x.userId, email: id?.email ?? null, first: name.first, last: name.last,
    });
  }
  const now = Date.now();
  for (const i of invites.data ?? []) {
    if (i.expires_at && new Date(String(i.expires_at)).getTime() <= now) continue;
    const head = i.coach_role === 'head_coach';
    seats.push({
      source: 'rep_invite', sourceKey: String(i.id), seat: head ? 'head_coach' : 'assistant_coach',
      roleLabel: head ? 'Head coach' : STAFF_KIND_COPY[((i.staff_kind as StaffKind | null) ?? 'assistant')]?.name ?? 'Assistant coach',
      title: null, teamLabel: teamName.get(String(i.team_id)) ?? null, seasonLabel: null,
      repTeamId: String(i.team_id), leagueTeamId: null, leagueSeasonId: null,
      userId: null, email: s(i.invited_email), first: '', last: '',
    });
  }
  for (const c of coaches.data ?? []) {
    const split = (c.first_name || c.last_name)
      ? { first: String(c.first_name ?? ''), last: String(c.last_name ?? '') }
      : splitName(s(c.name));
    seats.push({
      source: 'league_coach', sourceKey: String(c.id), seat: 'league_coach', roleLabel: 'House league coach', title: null,
      teamLabel: lteamName.get(String(c.team_id)) ?? null, seasonLabel: seasonName.get(String(c.season_id)) ?? null,
      repTeamId: null, leagueTeamId: String(c.team_id), leagueSeasonId: String(c.season_id),
      userId: s(c.user_id), email: s(c.email), first: split.first, last: split.last,
    });
  }
  return seats;
}

/** A gone role's own end, where its source still says when (a revoked seat, a removed coach, a finished season). */
async function readGoneAt(roles: readonly RoleRow[], live: ReadonlySet<string>, seasons: readonly SeasonRow[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const gone = roles.filter(r => r.source !== 'club' && r.source !== 'camp' && !r.endedAt && !live.has(`${r.source}|${r.sourceKey}`));
  const rep = gone.filter(r => r.source === 'rep_seat');
  const league = gone.filter(r => r.source === 'league_coach');
  const [revoked, leagueRows] = await Promise.all([
    revokedAtByMembershipIds(rep.map(r => r.sourceKey!)),
    // In chunks: a finished season ends every coach at once, and one long id list fails on its length.
    fetchAllIn<Raw>(league.map(r => r.sourceKey!), (ids, a, b) => supabaseAdmin.from('league_team_coaches')
      .select('id, removed_at, season_id').in('id', ids).order('id').range(a, b)),
  ]);
  const finished = new Map(seasons.filter(x => !seasonLive(x)).map(x => [x.id, x.finished_at]));
  const removed = new Map(leagueRows.map(r => [String(r.id), { at: s(r.removed_at), season: String(r.season_id) }]));
  for (const r of rep) { const at = revoked.get(r.sourceKey!); if (at) out.set(r.id, at); }
  for (const r of league) {
    const row = removed.get(r.sourceKey!);
    const at = row?.at ?? (row ? finished.get(row.season) ?? null : null);
    if (at) out.set(r.id, at);
  }
  return out;
}

/**
 * A camp role ends the day after its line's last session, or when the person is taken off the camp (Board Ready Stage 7 C12a,
 * mig 671). The camp code writes the end when it removes someone; this catches the calendar's end, on any People read. A live camp
 * role whose line is gone (the camp was deleted) ends now. Only ends roles: never adds one, never touches another source.
 */
async function endFinishedCampRoles(orgId: string): Promise<void> {
  const { data: live, error } = await supabaseAdmin.from('club_helper_roles').select('id, source_key, started_at')
    .eq('org_id', orgId).eq('source', 'camp').is('ended_at', null);
  if (error) throw error;
  const roles = (live ?? []) as { id: string; source_key: string; started_at: string }[];
  if (roles.length === 0) return;
  const staffIds = roles.map(r => r.source_key);
  const [staffRows, links] = await Promise.all([
    fetchAllIn<{ id: string; removed_at: string | null }>(staffIds, (ids, a, b) => supabaseAdmin.from('club_camp_staff')
      .select('id, removed_at').in('id', ids).order('id').range(a, b)),
    fetchAllIn<{ staff_id: string; club_event_sessions: { days: string[] } | null }>(staffIds, (ids, a, b) => supabaseAdmin
      .from('club_camp_staff_sessions').select('staff_id, club_event_sessions(days)').in('staff_id', ids).order('staff_id').order('session_id').range(a, b)),
  ]);
  const staff = new Map(staffRows.map(s => [s.id, s]));
  const days = new Map<string, string[][]>();
  for (const l of links) days.set(l.staff_id, [...(days.get(l.staff_id) ?? []), l.club_event_sessions?.days ?? []]);
  const today = tournamentToday(new Date());
  const nowIso = new Date().toISOString();
  for (const r of roles) {
    const s = staff.get(r.source_key);
    const last = staffRoleLastDay(days.get(r.source_key) ?? []);
    let endedAt: string | null = null;
    if (!s) endedAt = nowIso;
    else if (s.removed_at) endedAt = s.removed_at;
    else if (last && today > last) endedAt = campDayEnd(last);
    if (!endedAt) continue;
    const at = endedAt < r.started_at ? r.started_at : endedAt;
    const { error: endErr } = await supabaseAdmin.from('club_helper_roles').update({ ended_at: at, updated_at: nowIso })
      .eq('org_id', orgId).eq('id', r.id).eq('source', 'camp').is('ended_at', null);
    if (endErr) throw endErr;
  }
}

/** A camp role's end on its calendar day: noon in the club's zone that day, so it reads as that day everywhere it is shown. */
const campDayEnd = (day: string) => `${day}T17:00:00.000Z`;

export interface CampPersonInput { first?: string; last?: string; email?: string; under18?: boolean }

/**
 * The person a camp's "Add them here" names (Board Ready Stage 7 C12a): the People row their address is filed under, or (under 18)
 * the one with the same name and parent address, else a new row with no role of the club's own; the camp gives the role. A person
 * under 18 is never found by an address (mig 670).
 */
export async function findOrAddCampPerson(actor: Actor, input: CampPersonInput, retried = false): Promise<Outcome<{ personId: string; under18: boolean }>> {
  const under18 = input.under18 === true;
  const typed = normEmail(input.email);
  if (under18) {
    if ((input.email ?? '').trim() && (!typed || !looksLikeEmail(typed))) return no(400, 'bad_email');
  } else if (!typed || !looksLikeEmail(typed)) return no(400, typed ? 'bad_email' : 'no_email');
  const first = (input.first ?? '').trim().slice(0, 80).trim();
  const last = (input.last ?? '').trim().slice(0, 80).trim();
  const existing = under18 ? await minorByNameAndParent(actor.orgId, first, last, typed) : await rowByEmail(actor.orgId, typed!);
  if (existing) return { ok: true, value: { personId: existing.id, under18: !!existing.under18 } };
  if (!first || !last) return no(400, 'no_name');
  const { data, error } = await supabaseAdmin.from('club_helpers').insert({
    org_id: actor.orgId, email: under18 ? null : typed, under_18: under18, parent_email: under18 ? typed : null,
    first_name: first, last_name: last, created_by: actor.userId, added_by_name: actor.name.slice(0, 120),
  }).select('id').single();
  if (error?.code === '23505' && !retried) return findOrAddCampPerson(actor, input, true);
  if (error || !data) throw error;
  return { ok: true, value: { personId: String(data.id), under18 } };
}

// ════════════════════════════════════════════════════════════════════════════════════════════════
// THE SYNC
// ════════════════════════════════════════════════════════════════════════════════════════════════

/** Bring People up to date with the seats. Idempotent; a race with another sync is retried once. */
export async function syncPeople(orgId: string, attempt = 0): Promise<{ helpers: HelperRow[]; roles: RoleRow[] }> {
  if (attempt === 0) await endFinishedCampRoles(orgId);
  const [helpers, roles, seasons] = await Promise.all([readHelpers(orgId), readRoles(orgId), readSeasons(orgId)]);
  const knownUsers = new Set(helpers.map(h => h.userId).filter((u): u is string => !!u));
  const seats = await readSeats(orgId, knownUsers, seasons);
  const liveKeys = new Set(seats.map(x => `${x.source}|${x.sourceKey}`));
  const goneAt = await readGoneAt(roles, liveKeys, seasons);
  const finishedSeasons = new Map(seasons.filter(x => !seasonLive(x)).map(x => [x.id, x.finished_at ?? new Date().toISOString()]));
  const now = new Date().toISOString();
  const plan = planSync({ seats, helpers, roles, goneAt, finishedSeasons, now });
  const nothing = !plan.newHelpers.length && !plan.setUser.length && !plan.setName.length && !plan.insertRoles.length && !plan.refreshRoles.length
    && !plan.endRoles.length && !plan.reopenRoles.length && !plan.dropRoles.length;
  if (nothing) return { helpers, roles };

  try {
    const ids = new Map<string, string>();
    if (plan.newHelpers.length) {
      const { data, error } = await supabaseAdmin.from('club_helpers').insert(plan.newHelpers.map(h => ({
        org_id: orgId, user_id: h.userId, email: h.email, first_name: h.first.slice(0, 80), last_name: h.last.slice(0, 80),
      }))).select('id, email');
      if (error) throw error;
      const byEmail = new Map((data ?? []).map(r => [String(r.email), String(r.id)]));
      for (const h of plan.newHelpers) ids.set(h.key, byEmail.get(h.email)!);
    }
    for (const u of plan.setUser) {
      const { error } = await supabaseAdmin.from('club_helpers').update({ user_id: u.userId, updated_at: now })
        .eq('org_id', orgId).eq('id', u.id).is('user_id', null).eq('under_18', false); // a row ticked under 18 meanwhile is left alone
      if (error) throw error;
    }
    for (const n of plan.setName) {
      const { error } = await supabaseAdmin.from('club_helpers')
        .update({ first_name: n.first.slice(0, 80), last_name: n.last.slice(0, 80), updated_at: now })
        .eq('org_id', orgId).eq('id', n.id).eq('first_name', '').eq('last_name', '');
      if (error) throw error;
    }
    if (plan.insertRoles.length) {
      const { error } = await supabaseAdmin.from('club_helper_roles').insert(plan.insertRoles.map(r => ({
        org_id: orgId, helper_id: ids.get(r.helperRef) ?? r.helperRef, source: r.source, source_key: r.sourceKey, seat: r.seat,
        role_label: r.roleLabel.slice(0, 80), title: r.title?.slice(0, 80) ?? null, team_label: r.teamLabel?.slice(0, 120) ?? null,
        season_label: r.seasonLabel?.slice(0, 120) ?? null, rep_team_id: r.repTeamId, league_team_id: r.leagueTeamId,
        league_season_id: r.leagueSeasonId,
      })));
      if (error) throw error;
    }
    for (const r of plan.refreshRoles) {
      const p = r.patch;
      const row: Raw = { updated_at: now };
      if ('roleLabel' in p) row.role_label = p.roleLabel;
      if ('title' in p) row.title = p.title;
      if ('teamLabel' in p) row.team_label = p.teamLabel;
      if ('seasonLabel' in p) row.season_label = p.seasonLabel;
      if ('repTeamId' in p) row.rep_team_id = p.repTeamId;
      if ('leagueTeamId' in p) row.league_team_id = p.leagueTeamId;
      if ('leagueSeasonId' in p) row.league_season_id = p.leagueSeasonId;
      if ('seat' in p) row.seat = p.seat;
      const { error } = await supabaseAdmin.from('club_helper_roles').update(row).eq('org_id', orgId).eq('id', r.id);
      if (error) throw error;
    }
    for (const e of plan.endRoles) {
      const { error } = await supabaseAdmin.from('club_helper_roles').update({ ended_at: e.endedAt, ended_by_sync: true, updated_at: now })
        .eq('org_id', orgId).eq('id', e.id).is('ended_at', null);
      if (error) throw error;
    }
    for (const ids of chunked(plan.reopenRoles)) {
      const { error } = await supabaseAdmin.from('club_helper_roles').update({ ended_at: null, ended_by_sync: false, updated_at: now })
        .eq('org_id', orgId).in('id', ids).eq('ended_by_sync', true);
      if (error) throw error;
    }
    if (plan.dropRoles.length) {
      const { error } = await supabaseAdmin.from('club_helper_roles').delete().eq('org_id', orgId).in('id', plan.dropRoles)
        .eq('source', 'rep_invite');
      if (error) throw error;
    }
  } catch (e) {
    // Another sync got there first (a unique index refused a second copy): read again and finish the rest.
    // Another sync wrote the same rows a moment ago: read again and finish (a few times; each pass has less to write).
    if ((e as { code?: string }).code === '23505' && attempt < 3) return syncPeople(orgId, attempt + 1);
    throw e;
  }
  const [h2, r2] = await Promise.all([readHelpers(orgId), readRoles(orgId)]);
  return { helpers: h2, roles: r2 };
}

// ════════════════════════════════════════════════════════════════════════════════════════════════
// READS
// ════════════════════════════════════════════════════════════════════════════════════════════════

export interface RoleNameRow { id: string; name: string }
export interface WhereOption {
  value: string; label: string; kind: 'league' | 'lteam' | 'rteam'; seasonId: string | null; seasonName: string | null;
  /** A rep team's place in the club's one order (its level, its age): the picker's headings. Only on a read for a screen. */
  team?: TeamPick;
  /** A team's own name, without the season the label may add. */
  teamName?: string;
}

async function readRoleNames(orgId: string): Promise<RoleNameRow[]> {
  const { data, error } = await supabaseAdmin.from('club_helper_role_names').select('id, name').eq('org_id', orgId).order('name');
  if (error) throw error;
  return (data ?? []).map(r => ({ id: String(r.id), name: String(r.name) }));
}

async function readRejections(orgId: string): Promise<Set<string>> {
  const { data, error } = await supabaseAdmin.from('club_helper_match_rejections').select('helper_a_id, helper_b_id').eq('org_id', orgId);
  if (error) throw error;
  return new Set((data ?? []).map(r => pairKey(String(r.helper_a_id), String(r.helper_b_id))));
}

/** "Where" choices for a role the club adds: the house league of each ready or running season, its teams, and rep teams.
 *  Given the org, the rep teams come in the club's one order with their level (a screen's picker); without it, the values
 *  alone (a check of what was sent). */
export async function readWhereOptions(orgId: string, org?: AgeOrg): Promise<WhereOption[]> {
  const seasons = (await readSeasons(orgId)).filter(seasonLive);
  const ids = seasons.map(x => x.id);
  const [lteams, rteams] = await Promise.all([
    ids.length ? supabaseAdmin.from('league_teams').select('id, name, season_id, sort_order').in('season_id', ids).order('sort_order') : null,
    supabaseAdmin.from('rep_teams').select(PLACE_TEAM_COLUMNS).eq('org_id', orgId).eq('is_archived', false),
  ]);
  if (lteams?.error) throw lteams.error;
  if (rteams.error) throw rteams.error;
  const many = seasons.length > 1;
  const out: WhereOption[] = [];
  for (const season of seasons) {
    out.push({ value: `league:${season.id}`, label: many ? `House league, ${season.name}` : 'House league', kind: 'league', seasonId: season.id, seasonName: season.name });
    for (const t of (lteams?.data ?? []).filter(t => t.season_id === season.id)) {
      out.push({ value: `lteam:${t.id}`, label: many ? `${t.name}, ${season.name}` : String(t.name), kind: 'lteam', seasonId: season.id, seasonName: season.name, teamName: String(t.name) });
    }
  }
  const teams = (rteams.data ?? []).map(placeTeamOf);
  if (!org) {
    for (const t of teams) out.push({ value: `rteam:${t.id}`, label: t.name, kind: 'rteam', seasonId: null, seasonName: null });
    return out;
  }
  for (const t of (await teamPicks(org, teams)).teams) {
    out.push({ value: `rteam:${t.id}`, label: t.name, kind: 'rteam', seasonId: null, seasonName: null, team: t });
  }
  return out;
}

export interface PeopleRead {
  people: PersonView[];
  duplicates: number;
  roleNames: RoleNameRow[];
  where: WhereOption[];
}

async function readAll(org: AgeOrg): Promise<{ read: PeopleRead; helpers: HelperRow[] }> {
  const orgId = org.id;
  // The sync and the reads it doesn't change, side by side.
  const [{ helpers, roles }, roleNames, where, rejected] = await Promise.all([
    syncPeople(orgId), readRoleNames(orgId), readWhereOptions(orgId, org), readRejections(orgId),
  ]);
  const people = buildPeople(helpers, roles);
  return { read: { people, duplicates: proposeDuplicates(people, rejected).length, roleNames, where }, helpers };
}

export async function readPeople(org: AgeOrg): Promise<PeopleRead> {
  return (await readAll(org)).read;
}

/** The people as stored, WITHOUT the sync: for a read that changes nothing and must stay cheap (a person's own documents). */
export async function readStoredPeople(orgId: string): Promise<PersonView[]> {
  const [helpers, roles] = await Promise.all([readHelpers(orgId), readRoles(orgId)]);
  return buildPeople(helpers, roles);
}

export async function readDuplicates(orgId: string) {
  const { helpers, roles } = await syncPeople(orgId);
  return proposeDuplicates(buildPeople(helpers, roles), await readRejections(orgId));
}

// ════════════════════════════════════════════════════════════════════════════════════════════════
// WRITES
// ════════════════════════════════════════════════════════════════════════════════════════════════

export type Outcome<T> = { ok: true; value: T } | { ok: false; status: number; code: string };
/** A refused outcome: the status and the code the route turns into words (`refuseCode`). One definition for every People server file. */
export const no = (status: number, code: string): Outcome<never> => ({ ok: false, status, code });

export interface Actor { orgId: string; userId: string; name: string }

export async function actorOf(ctx: { org: { id: string; name: string }; user: { id: string; email?: string | null } }): Promise<Actor> {
  const name = (await resolvePersonNamer(ctx.org.id, [ctx.user.id]).catch(() => () => null))(ctx.user.id);
  return { orgId: ctx.org.id, userId: ctx.user.id, name: name ?? ctx.user.email ?? ctx.org.name };
}

/**
 * "Send {name} reminders" (Session 3, ruling 10; /legal condition e): the person's own switch, on their page. Anyone who opens
 * People records the person's ask. Only a row nobody was joined into (the page's own id) is changed.
 */
/**
 * The "added your address" line (/legal B5), read and marked in ONE place for both People emails (the sweep and "Email everyone
 * who needs a document"): the people the club typed in (Add a person, the import: `created_by` set) who have had no People email
 * yet (`first_mail_at` null), each with who added them. Their first email says so, then `markFirstMailed`.
 */
export async function typedUnmailedAdders(orgId: string): Promise<Map<string, string>> {
  const rows = await fetchAll<{ id: string; added_by_name: string | null }>((a, b) => supabaseAdmin.from('club_helpers')
    .select('id, added_by_name').eq('org_id', orgId).is('first_mail_at', null).not('created_by', 'is', null).order('id').range(a, b));
  return new Map(rows.map(r => [String(r.id), r.added_by_name?.trim() || 'Someone']));
}

export async function markFirstMailed(helperId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('club_helpers').update({ first_mail_at: new Date().toISOString() }).eq('id', helperId).is('first_mail_at', null);
  if (error) console.error('[club-people] a first email was not marked (the send stands):', error.message);
}

export async function setPersonReminders(actor: Actor, personId: string, on: boolean): Promise<Outcome<{ remindersOn: boolean }>> {
  if (!isUuid(personId)) return no(404, 'gone');
  const { data, error } = await supabaseAdmin.from('club_helpers').update({ reminders_on: on, updated_at: new Date().toISOString() })
    .eq('org_id', actor.orgId).eq('id', personId).is('joined_into', null).select('id');
  if (error) throw error;
  if (!data?.length) return no(404, 'gone');
  // Who turned a person's reminders off (or back on) is the club's to see: ids and the answer only.
  await writeOrgAudit(actor.orgId, actor.userId, personId, PEOPLE_REMINDERS_SET_ACTION, { on });
  return { ok: true, value: { remindersOn: on } };
}

export interface RoleInput {
  /** An existing club role name, or a new one by name ("＋ New role"). */
  roleNameId?: string | null;
  newRoleName?: string | null;
  /** '' | league:{season} | lteam:{team} | rteam:{team} */
  where?: string | null;
  /** For a house-league place: ends with the season (the default there, ruling 16) or when the club ends it. */
  endsWithSeason?: boolean;
}

async function resolveRoleName(actor: Actor, input: RoleInput): Promise<Outcome<RoleNameRow>> {
  if (input.roleNameId) {
    const { data } = await supabaseAdmin.from('club_helper_role_names').select('id, name').eq('org_id', actor.orgId).eq('id', input.roleNameId).maybeSingle();
    return data ? { ok: true, value: { id: String(data.id), name: String(data.name) } } : no(400, 'no_role');
  }
  const name = roleNameOf(input.newRoleName ?? '');
  if (!name) return no(400, 'no_role');
  const existing = (await readRoleNames(actor.orgId)).find(r => r.name.toLowerCase() === name.toLowerCase());
  if (existing) return { ok: true, value: existing };
  const { data, error } = await supabaseAdmin.from('club_helper_role_names')
    .insert({ org_id: actor.orgId, name, created_by: actor.userId }).select('id, name').single();
  if (error?.code === '23505') {
    const again = (await readRoleNames(actor.orgId)).find(r => r.name.toLowerCase() === name.toLowerCase());
    return again ? { ok: true, value: again } : no(409, 'role_taken');
  }
  if (error || !data) throw error;
  return { ok: true, value: { id: String(data.id), name: String(data.name) } };
}

/** A typed role name as stored: one space between words, at most 60 letters, no space at either end. */
const roleNameOf = (typed: string) => typed.trim().replace(/\s+/g, ' ').slice(0, 60).trim();

interface Place { teamLabel: string | null; seasonLabel: string | null; repTeamId: string | null; leagueTeamId: string | null; leagueSeasonId: string | null }

const NO_PLACE: Place = { teamLabel: null, seasonLabel: null, repTeamId: null, leagueTeamId: null, leagueSeasonId: null };

/** A Where choice as the role's saved place. */
function placeOf(opt: WhereOption): Place {
  const id = opt.value.slice(opt.value.indexOf(':') + 1);
  if (opt.kind === 'rteam') return { ...NO_PLACE, teamLabel: opt.label, repTeamId: id };
  if (opt.kind === 'league') return { ...NO_PLACE, teamLabel: 'House league', seasonLabel: opt.seasonName, leagueSeasonId: opt.seasonId };
  return { ...NO_PLACE, teamLabel: opt.teamName ?? opt.label, seasonLabel: opt.seasonName, leagueTeamId: id, leagueSeasonId: opt.seasonId };
}

async function resolvePlace(orgId: string, where: string | null | undefined): Promise<Outcome<Place>> {
  if (!where) return { ok: true, value: NO_PLACE };
  const opt = (await readWhereOptions(orgId)).find(o => o.value === where);
  return opt ? { ok: true, value: placeOf(opt) } : no(400, 'no_place_choice');
}

/** A club role's row (one shape for Add a role and the import). */
function clubRoleRow(actor: Actor, helperId: string, name: RoleNameRow, place: Place, endsWithSeason: boolean) {
  return {
    org_id: actor.orgId, helper_id: helperId, source: 'club', role_name_id: name.id, role_label: name.name.slice(0, 80),
    team_label: place.teamLabel, season_label: place.seasonLabel, rep_team_id: place.repTeamId,
    league_team_id: place.leagueTeamId, league_season_id: place.leagueSeasonId, ends_with_season: !!place.leagueSeasonId && endsWithSeason,
    created_by: actor.userId, added_by_name: actor.name.slice(0, 120),
  };
}

async function insertClubRole(actor: Actor, helperId: string, input: RoleInput): Promise<Outcome<{ roleId: string; roleName: string }>> {
  const [name, place] = await Promise.all([resolveRoleName(actor, input), resolvePlace(actor.orgId, input.where)]);
  if (!name.ok) return name;
  if (!place.ok) return place;
  const { data, error } = await supabaseAdmin.from('club_helper_roles')
    .insert(clubRoleRow(actor, helperId, name.value, place.value, input.endsWithSeason !== false)).select('id').single();
  if (error || !data) throw error;
  return { ok: true, value: { roleId: String(data.id), roleName: name.value.name } };
}

/** The person a typed address already belongs to (joined rows resolve to the row they were joined into). */
/** The row a typed address is filed under (a joined row answers with the row it was joined into), shown in the list or
 *  not: a hidden row (an invitation that closed) is still that person, and their address can't be a second row. */
async function rowByEmail(orgId: string, email: string): Promise<HelperRow | null> {
  const { helpers } = await syncPeople(orgId);
  const byId = new Map(helpers.map(h => [h.id, h]));
  const hit = helpers.find(h => !h.under18 && h.email === email); // a person under 18 is never found by an address (mig 670)
  return hit ? byId.get(rootOf(hit.id, byId)) ?? null : null;
}

export interface AddPersonInput extends RoleInput { first?: string; last?: string; email?: string; /** Ticked "Under 18": the email is a parent's, optional, and never matches anyone (mig 670, /legal H1). */ under18?: boolean }

/**
 * Add a person (ruling 16): a new row with the club's role — or, when the address is already in People, the role added to
 * that person's row (`joined: true`).
 */
/** The person under 18 already in People with this name and this parent address (case and spacing aside); none when no parent address. */
async function minorByNameAndParent(orgId: string, first: string, last: string, parent: string | null): Promise<HelperRow | null> {
  if (!parent || !first || !last) return null;
  const { helpers } = await syncPeople(orgId);
  const k = minorKey(first, last, parent);
  return helpers.find(h => h.under18 && !h.joinedInto && minorKey(h.first, h.last, h.parentEmail ?? null) === k) ?? null;
}

export async function addPerson(actor: Actor, input: AddPersonInput, retried = false): Promise<Outcome<{ personId: string; joined: boolean }>> {
  const under18 = input.under18 === true;
  const typed = normEmail(input.email);
  // A person under 18 may have no address; one that is typed is a parent's and is checked for its shape only.
  if (under18) {
    if ((input.email ?? '').trim() && (!typed || !looksLikeEmail(typed))) return no(400, 'bad_email');
  } else if (!typed || !looksLikeEmail(typed)) return no(400, typed ? 'bad_email' : 'no_email');
  const email = under18 ? null : typed;
  const first = (input.first ?? '').trim().slice(0, 80).trim();
  const last = (input.last ?? '').trim().slice(0, 80).trim();
  // An adult is the row their address is filed under; a person under 18 is the same person only by name AND the same parent address.
  const existing = under18 ? await minorByNameAndParent(actor.orgId, first, last, typed) : await rowByEmail(actor.orgId, email!);
  if (existing) {
    const r = await insertClubRole(actor, existing.id, input);
    if (!r.ok) return r;
    if (!existing.first && !existing.last && first && last) { // a row with no name yet takes the one typed
      await supabaseAdmin.from('club_helpers').update({ first_name: first, last_name: last, updated_at: new Date().toISOString() })
        .eq('org_id', actor.orgId).eq('id', existing.id).eq('first_name', '').eq('last_name', '');
    }
    return { ok: true, value: { personId: existing.id, joined: true } };
  }
  if (!first || !last) return no(400, 'no_name');
  if (!input.roleNameId && !(input.newRoleName ?? '').trim()) return no(400, 'no_role');
  const { data, error } = await supabaseAdmin.from('club_helpers').insert({
    org_id: actor.orgId, email, under_18: under18, parent_email: under18 ? typed : null, first_name: first, last_name: last,
    created_by: actor.userId, added_by_name: actor.name.slice(0, 120),
  }).select('id').single();
  // The address arrived a moment ago: add the role to that row (once; the row is there now, so the second pass joins it).
  if (error?.code === '23505' && !retried) return addPerson(actor, input, true);
  if (error || !data) throw error;
  const personId = String(data.id);
  // The new row goes with a role that failed, unless someone added a role to it meanwhile (the delete would take theirs).
  const dropRow = async () => {
    const { count } = await supabaseAdmin.from('club_helper_roles').select('id', { count: 'exact', head: true }).eq('org_id', actor.orgId).eq('helper_id', personId);
    if (!count) await supabaseAdmin.from('club_helpers').delete().eq('org_id', actor.orgId).eq('id', personId);
  };
  let r: Awaited<ReturnType<typeof insertClubRole>>;
  try {
    r = await insertClubRole(actor, personId, input);
  } catch (e) {
    await dropRow();
    throw e;
  }
  if (!r.ok) {
    await dropRow();
    return r;
  }
  return { ok: true, value: { personId, joined: false } };
}

/**
 * "Under 18" on a person already in People (plan §2.6). Ticking moves their address to the parent's field and takes them out of
 * every email match; it is refused for anyone with an account, anyone another row was joined into, and anyone a seat or an
 * invitation made (those are matched by their address and would come back as a second person): the club adds the teen fresh.
 * Unticking (they turned 18) needs their own address, which must not already be someone else's.
 */
export async function setPersonUnder18(actor: Actor, personId: string, under18: boolean, ownEmail?: string | null): Promise<Outcome<{ under18: boolean }>> {
  if (!isUuid(personId)) return no(404, 'gone');
  await syncPeople(actor.orgId); // a seat or invitation that arrived since the last read is seen before the checks below
  const { data: row } = await supabaseAdmin.from('club_helpers').select('id, user_id, email, parent_email, under_18, joined_into')
    .eq('org_id', actor.orgId).eq('id', personId).maybeSingle();
  if (!row) return no(404, 'gone');
  if (row.joined_into) return no(409, 'joined');
  const now = new Date().toISOString();
  if (under18) {
    if (row.under_18) return { ok: true, value: { under18: true } };
    if (row.user_id) return no(409, 'has_account');
    const [{ count: joinedIn }, { count: seatRoles }] = await Promise.all([
      supabaseAdmin.from('club_helpers').select('id', { count: 'exact', head: true }).eq('org_id', actor.orgId).eq('joined_into', personId),
      supabaseAdmin.from('club_helper_roles').select('id', { count: 'exact', head: true }).eq('org_id', actor.orgId).eq('helper_id', personId).neq('source', 'club').neq('seat', 'camp_helper'), // a camp helper may be any age (C12a)
    ]);
    if (joinedIn) return no(409, 'has_joined');
    if (seatRoles) return no(409, 'from_a_seat');
    const { data, error } = await supabaseAdmin.from('club_helpers')
      .update({ under_18: true, parent_email: row.email, email: null, updated_at: now })
      .eq('org_id', actor.orgId).eq('id', personId).eq('under_18', false).is('user_id', null).is('joined_into', null).select('id');
    if (error) throw error;
    if (!data?.length) return no(409, 'person_changed');
    // A seat's role or a join can land between the checks above and the update (one sync, one tab). Looked for again now, and the
    // tick taken back if either did: the person is then not one the club typed in alone.
    const [{ count: joinedLate }, { count: seatLate }] = await Promise.all([
      supabaseAdmin.from('club_helpers').select('id', { count: 'exact', head: true }).eq('org_id', actor.orgId).eq('joined_into', personId),
      supabaseAdmin.from('club_helper_roles').select('id', { count: 'exact', head: true }).eq('org_id', actor.orgId).eq('helper_id', personId).neq('source', 'club').neq('seat', 'camp_helper'), // a camp helper may be any age (C12a)
    ]);
    if (joinedLate || seatLate) {
      const { error: undo } = await supabaseAdmin.from('club_helpers')
        .update({ under_18: false, email: row.email, parent_email: null, updated_at: new Date().toISOString() })
        .eq('org_id', actor.orgId).eq('id', personId).eq('under_18', true);
      if (undo) console.error('[club-people] an Under 18 tick could not be taken back (check the person by hand):', undo.message);
      return no(409, seatLate ? 'from_a_seat' : 'has_joined');
    }
    await writeOrgAudit(actor.orgId, actor.userId, personId, PEOPLE_UNDER_18_SET_ACTION, { under18: true });
    return { ok: true, value: { under18: true } };
  }
  if (!row.under_18) return { ok: true, value: { under18: false } };
  const email = normEmail(ownEmail);
  if (!email || !looksLikeEmail(email)) return no(400, email ? 'bad_email' : 'no_email');
  if (await rowByEmail(actor.orgId, email)) return no(409, 'email_taken');
  const { data, error } = await supabaseAdmin.from('club_helpers')
    .update({ under_18: false, email, parent_email: null, updated_at: now })
    .eq('org_id', actor.orgId).eq('id', personId).eq('under_18', true).select('id');
  if (error?.code === '23505') return no(409, 'email_taken');
  if (error) throw error;
  if (!data?.length) return no(409, 'person_changed');
  await writeOrgAudit(actor.orgId, actor.userId, personId, PEOPLE_UNDER_18_SET_ACTION, { under18: false });
  return { ok: true, value: { under18: false } };
}

/** ＋ Add a role, on a person's page (ruling 16). */
export async function addRole(actor: Actor, personId: string, input: RoleInput): Promise<Outcome<{ roleId: string; roleName: string }>> {
  const { data } = await supabaseAdmin.from('club_helpers').select('id, joined_into').eq('org_id', actor.orgId).eq('id', personId).maybeSingle();
  if (!data) return no(404, 'gone');
  if (data.joined_into) return no(409, 'joined');
  return insertClubRole(actor, personId, input);
}

/** A club-added role's place or name changed from its own window (a seat's role changes where the seat lives). */
export async function changeClubRole(actor: Actor, roleId: string, input: RoleInput): Promise<Outcome<null>> {
  const { data: role } = await supabaseAdmin.from('club_helper_roles').select('id, source, ended_at').eq('org_id', actor.orgId).eq('id', roleId).maybeSingle();
  if (!role) return no(404, 'gone');
  if (role.source !== 'club' || role.ended_at) return no(409, 'not_changeable');
  const patch: Raw = { updated_at: new Date().toISOString() };
  if (input.roleNameId !== undefined || input.newRoleName !== undefined) {
    const name = await resolveRoleName(actor, input);
    if (!name.ok) return name;
    patch.role_name_id = name.value.id;
    patch.role_label = name.value.name.slice(0, 80);
  }
  if (input.where !== undefined) {
    const place = await resolvePlace(actor.orgId, input.where);
    if (!place.ok) return place;
    Object.assign(patch, {
      team_label: place.value.teamLabel, season_label: place.value.seasonLabel, rep_team_id: place.value.repTeamId,
      league_team_id: place.value.leagueTeamId, league_season_id: place.value.leagueSeasonId,
      ends_with_season: !!place.value.leagueSeasonId && input.endsWithSeason !== false,
    });
  } else if (input.endsWithSeason !== undefined) {
    const { data: cur } = await supabaseAdmin.from('club_helper_roles').select('league_season_id').eq('id', roleId).single();
    patch.ends_with_season = !!cur?.league_season_id && input.endsWithSeason;
  }
  const { error } = await supabaseAdmin.from('club_helper_roles').update(patch).eq('org_id', actor.orgId).eq('id', roleId);
  if (error) throw error;
  return { ok: true, value: null };
}

/** End this role (a club-added role only; a seat ends where the seat lives). */
export async function endClubRole(actor: Actor, roleId: string): Promise<Outcome<null>> {
  if (!isUuid(roleId)) return no(404, 'gone');
  const { data: role } = await supabaseAdmin.from('club_helper_roles').select('started_at')
    .eq('org_id', actor.orgId).eq('id', roleId).maybeSingle();
  if (!role) return no(404, 'gone');
  // Never before it started: started_at is the database's clock, and this server's can run a moment behind it.
  const now = new Date().toISOString();
  const endedAt = Date.parse(String(role.started_at)) > Date.parse(now) ? String(role.started_at) : now;
  const { data, error } = await supabaseAdmin.from('club_helper_roles')
    .update({ ended_at: endedAt, ended_by: actor.userId, ended_by_sync: false, updated_at: now })
    .eq('org_id', actor.orgId).eq('id', roleId).eq('source', 'club').is('ended_at', null).select('id');
  if (error) throw error;
  return data?.length ? { ok: true, value: null } : no(409, 'not_changeable');
}

/** One person, as their page reads them. A joined row's id answers with the row it was joined into. */
export async function readPerson(org: AgeOrg, personId: string): Promise<(PeopleRead & { person: PersonView }) | null> {
  const { read, helpers } = await readAll(org);
  const byId = new Map(helpers.map(h => [h.id, h]));
  if (!byId.has(personId)) return null;
  const root = rootOf(personId, byId);
  const person = read.people.find(p => p.id === root);
  return person ? { ...read, person } : null;
}

// ── Duplicates ──────────────────────────────────────────────────────────────────────────────────

async function stillProposed(orgId: string, keepId: string, otherId: string) {
  const pairs = await readDuplicates(orgId);
  return pairs.find(p => p.key === pairKey(keepId, otherId)) ?? null;
}

/** Join as one person: `otherId` points at `keepId`. Nothing else moves, so Undo is exact. */
export async function joinPeople(actor: Actor, keepId: string, otherId: string): Promise<Outcome<{ keepId: string; otherId: string }>> {
  const pair = await stillProposed(actor.orgId, keepId, otherId);
  if (!pair) return no(409, 'changed');
  if (pair.a.under18 || pair.b.under18) return no(409, 'under_18'); // a person under 18 is never joined (mig 670)
  // Two people who each sign in with their own account are two people (walk §675, call 4): refuse, whichever rows hold the
  // accounts (a person's joined rows count). Judged per SIDE, so a legacy two-account person is not locked out of every join.
  const sideA = [pair.a.id, ...pair.a.joined.map(j => j.id)];
  const sideB = [pair.b.id, ...pair.b.joined.map(j => j.id)];
  const { data: accounts, error: accountsError } = await supabaseAdmin.from('club_helpers').select('id, user_id').eq('org_id', actor.orgId)
    .in('id', [...sideA, ...sideB]).not('user_id', 'is', null);
  if (accountsError) throw accountsError;
  const accountsOf = (ids: string[]) => (accounts ?? []).filter(r => ids.includes(String(r.id))).map(r => String(r.user_id));
  if (joinMixesAccounts(accountsOf(sideA), accountsOf(sideB))) return no(409, 'both_sign_in');
  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin.from('club_helpers')
    .update({ joined_into: keepId, joined_by: actor.userId, joined_at: now, updated_at: now })
    .eq('org_id', actor.orgId).eq('id', otherId).is('joined_into', null).eq('under_18', false).select('id');
  if (error) throw error;
  if (!data?.length) return no(409, 'changed');
  // The opposite join pressed at the same moment (a second tab) would leave each row joined into the other, and both would
  // drop out of the list. The row kept must still be its own: if it was joined meanwhile, this join is taken back.
  const { data: kept, error: keptError } = await supabaseAdmin.from('club_helpers').select('joined_into').eq('org_id', actor.orgId).eq('id', keepId).maybeSingle();
  if (keptError) throw keptError;
  if (!kept || kept.joined_into) {
    await supabaseAdmin.from('club_helpers').update({ joined_into: null, joined_by: null, joined_at: null, updated_at: now })
      .eq('org_id', actor.orgId).eq('id', otherId).eq('joined_into', keepId);
    return no(409, 'changed');
  }
  // Ids only, never a name (/legal Stage 3 review finding 2): the log lives as long as the club, and a person deleted later
  // must not stay named in it.
  await writeOrgAudit(actor.orgId, actor.userId, keepId, 'people_joined', { kept: keepId, joined: otherId });
  return { ok: true, value: { keepId, otherId } };
}

/** Undo a join: the joined row stands on its own again. Nothing was moved, so nothing else changes. */
export async function undoJoin(actor: Actor, keepId: string, otherId: string): Promise<Outcome<null>> {
  if (!isUuid(keepId) || !isUuid(otherId)) return no(404, 'gone');
  const { data, error } = await supabaseAdmin.from('club_helpers')
    .update({ joined_into: null, joined_by: null, joined_at: null, updated_at: new Date().toISOString() })
    .eq('org_id', actor.orgId).eq('id', otherId).eq('joined_into', keepId).select('id'); // that join, never a later one
  if (error) throw error;
  if (!data?.length) return no(409, 'changed');
  await writeOrgAudit(actor.orgId, actor.userId, otherId, 'people_join_undone', {});
  return { ok: true, value: null };
}

/** Not the same person: the pair is never asked about again. */
export async function notSamePerson(actor: Actor, aId: string, bId: string): Promise<Outcome<null>> {
  if (!isUuid(aId) || !isUuid(bId)) return no(404, 'gone');
  aId = aId.toLowerCase(); bId = bId.toLowerCase();
  if (aId === bId) return no(400, 'same_row');
  const { data } = await supabaseAdmin.from('club_helpers').select('id').eq('org_id', actor.orgId).in('id', [aId, bId]);
  if ((data ?? []).length !== 2) return no(404, 'gone');
  const [a, b] = aId < bId ? [aId, bId] : [bId, aId];
  const { error } = await supabaseAdmin.from('club_helper_match_rejections')
    .insert({ org_id: actor.orgId, helper_a_id: a, helper_b_id: b, rejected_by: actor.userId });
  if (error && error.code !== '23505') throw error;
  await writeOrgAudit(actor.orgId, actor.userId, a, 'people_not_same', { other: b });
  return { ok: true, value: null };
}

// ── Add people from a file ──────────────────────────────────────────────────────────────────────

/** Check rows against People as it is now (the add re-checks the same way). */
export async function checkImport(orgId: string, rows: readonly ImportInputRow[]): Promise<CheckedImportRow[]> {
  return (await readImportCheck(orgId, rows)).checked;
}

/** The check, and what it read (the add writes from it rather than reading again). */
async function readImportCheck(orgId: string, rows: readonly ImportInputRow[]) {
  const [{ helpers, roles }, roleNames, where] = await Promise.all([syncPeople(orgId), readRoleNames(orgId), readWhereOptions(orgId)]);
  const byId = new Map(helpers.map(h => [h.id, h]));
  const nameOf = new Map(buildPeople(helpers, roles).map(p => [p.id, p.name]));
  const emails = new Map<string, string>();
  for (const h of helpers) {
    const n = nameOf.get(rootOf(h.id, byId));
    if (n && h.email && !h.under18) emails.set(h.email, n); // a person under 18 has no address to be found by
  }
  const minors = new Map<string, string>();
  for (const h of helpers) {
    const key = h.under18 && !h.joinedInto ? minorKey(h.first, h.last, h.parentEmail ?? null) : null;
    if (key) minors.set(key, fullName(h));
  }
  const checked = checkImportRows(rows, { people: emails, minors, roleNames: roleNames.map(r => r.name), where });
  return { checked, helpers, roleNames, where };
}

/** Add every row the check passes; a held row is never added. One read of People, then three batched writes: the new role
 *  names, the new people, the roles. */
export async function addImport(actor: Actor, rows: readonly ImportInputRow[]): Promise<{ added: number; held: number }> {
  const { checked, helpers, roleNames, where } = await readImportCheck(actor.orgId, rows.slice(0, PEOPLE_IMPORT_MAX_ROWS));
  const ready = checked.filter(r => !r.problem);
  const optionOf = new Map(where.map(o => [o.value, o]));

  // The role names: the club's, then the new ones in one insert (a name someone added meanwhile is read back).
  const names = new Map(roleNames.map(r => [r.name.toLowerCase(), r]));
  const newNames = [...new Map(ready.map(r => [roleNameOf(r.role), r]))].map(([n]) => n)
    .filter(n => n && !names.has(n.toLowerCase()));
  if (newNames.length) {
    const unique = [...new Map(newNames.map(n => [n.toLowerCase(), n])).values()];
    const { error } = await supabaseAdmin.from('club_helper_role_names')
      .insert(unique.map(name => ({ org_id: actor.orgId, name, created_by: actor.userId })));
    if (error && error.code !== '23505') throw error;
    if (error) {
      for (const name of unique) { // one was added meanwhile: add the rest one by one
        await supabaseAdmin.from('club_helper_role_names').insert({ org_id: actor.orgId, name, created_by: actor.userId });
      }
    }
    for (const r of await readRoleNames(actor.orgId)) names.set(r.name.toLowerCase(), r);
  }

  // The new people, in one insert; an address that arrived meanwhile keeps its row.
  const fresh = [...new Map(ready.filter(r => !r.joins && !r.under18).map(r => [r.email, r])).values()];
  let all = helpers;
  if (fresh.length) {
    const { error } = await supabaseAdmin.from('club_helpers').upsert(fresh.map(r => ({
      org_id: actor.orgId, email: r.email, first_name: r.first.slice(0, 80), last_name: r.last.slice(0, 80),
      created_by: actor.userId, added_by_name: actor.name.slice(0, 120),
    })), { onConflict: 'org_id,email', ignoreDuplicates: true });
    if (error) throw error;
    all = await readHelpers(actor.orgId);
  }
  const byId = new Map(all.map(h => [h.id, h]));
  const rowOf = new Map(all.filter(h => h.email && !h.under18).map(h => [h.email as string, rootOf(h.id, byId)]));
  // People under 18, one row each (they have no address to key on): a repeat of a name and parent address joins the row that is there.
  const minorRow = new Map<string, string>();
  for (const h of all) {
    const key = h.under18 ? minorKey(h.first, h.last, h.parentEmail ?? null) : null;
    if (key) minorRow.set(key, h.id);
  }
  const lineRow = new Map<(typeof ready)[number], string>(); // keyed by the row itself: a line number is the client's to repeat
  for (const r of ready.filter(x => x.under18)) {
    const parent = r.email ? normEmail(r.email) : null;
    const key = minorKey(r.first, r.last, parent);
    const there = key ? minorRow.get(key) : undefined;
    if (there) { lineRow.set(r, there); continue; }
    const { data, error } = await supabaseAdmin.from('club_helpers').insert({
      org_id: actor.orgId, email: null, under_18: true, parent_email: parent, first_name: r.first.trim().slice(0, 80), last_name: r.last.trim().slice(0, 80),
      created_by: actor.userId, added_by_name: actor.name.slice(0, 120),
    }).select('id').single();
    if (error || !data) throw error;
    lineRow.set(r, String(data.id));
    if (key) minorRow.set(key, String(data.id));
  }

  const roleRows = [];
  for (const r of ready) {
    const name = names.get(roleNameOf(r.role).toLowerCase());
    const opt = r.where ? optionOf.get(r.where) : null;
    const personId = r.under18 ? lineRow.get(r) : rowOf.get(r.email);
    if (!name || !personId || (r.where && !opt)) continue;
    roleRows.push(clubRoleRow(actor, personId, name, opt ? placeOf(opt) : NO_PLACE, true));
  }
  if (roleRows.length) {
    const { error } = await supabaseAdmin.from('club_helper_roles').insert(roleRows);
    if (error) throw error;
  }
  return { added: roleRows.length, held: checked.length - roleRows.length };
}

/** The Duplicates count from what People already holds, with no seat sync (the club brief asks it on every page). */
export async function countStoredPeopleDuplicates(orgId: string): Promise<number> {
  const [helpers, roles, rejected] = await Promise.all([readHelpers(orgId), readRoles(orgId), readRejections(orgId)]);
  return proposeDuplicates(buildPeople(helpers, roles), rejected).length;
}
