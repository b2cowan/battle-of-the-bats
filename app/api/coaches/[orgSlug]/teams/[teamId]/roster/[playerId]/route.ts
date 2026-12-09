import { refuseWithoutLiveSeat } from '@/lib/coach-season-refusal';
import { NextResponse } from 'next/server';
import { getAuthContext, unauthorized, forbidden } from '@/lib/api-auth';
import {
  getCoachingAssignmentsForUser,
  getRepTeam,
  getActiveRepProgramYear,
  getRepRosterPlayer,
  updateRepRosterPlayer,
  getRepPlayerAttendanceSummary,
  getRepPlayerDuesSummary,
  getRepPlayerAwardsSummary,
  getRepRosterPlayers,
} from '@/lib/db';
import { cleanNamePart, playerName } from '@/lib/coach-roster-name';
import type { RepRosterStatus, LineupProfile } from '@/lib/types';
import { BATS_OPTIONS, THROWS_OPTIONS, JERSEY_SIZE_OPTIONS, normalizeOption } from '@/lib/rep-roster-options';
import { getSportPack } from '@/lib/sports';
import { buildLineupProfileWrite } from '@/lib/lineup-profile';
import { withObservability } from '@/lib/observability';
import { resolveCoachTeamRead } from '@/lib/coach-team-read';
import { readHealthCheck, readYearsWithTeam } from '@/lib/child-documents';
import { withTeamLine } from '@/lib/child-page-words';
import {
  denyUnless, canViewMoney, hasRecordAccess, redactRosterPlayer,
} from '@/lib/coach-capabilities';

function trimmedOrNull(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t.length ? t : null;
}

async function resolveCoachContext(orgSlug: string, teamId: string) {
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { error: unauthorized() };
  if (ctx.org.slug !== orgSlug) return { error: forbidden() };

  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx.org.id) {
    return { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) };
  }

  const assignments = await getCoachingAssignmentsForUser(ctx.org.id, ctx.user.id);
  const assignment = assignments.find(a => a.teamId === teamId);
  if (!assignment) return { error: await refuseWithoutLiveSeat(ctx.org, ctx.user.id, teamId) };

  const programYear = await getActiveRepProgramYear(teamId);
  if (!programYear) {
    return { error: NextResponse.json({ error: 'No active program year for this team' }, { status: 404 }) };
  }

  return { ctx, team, assignment, programYear };
}

// READ: season-scoped (Chunk F). Without this, tapping a player on an archived roster landed on
// "No active program year for this team" — a dead end at the end of a door the archive opened.
// The player must belong to the SEASON being read, not merely to the team, or a past season's
// page would happily show a current player's record.
export const GET = withObservability(async (_req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string; playerId: string }> },) => {
  const { orgSlug, teamId, playerId } = await params;
  const resolved = await resolveCoachTeamRead(orgSlug, teamId);
  if ('error' in resolved) return resolved.error;
  const { ctx, team, capabilities, programYear, isReadOnly } = resolved;
  // A1 (2026-08-03): a player's own page is a record surface — see the roster list route.
  // `redactRosterPlayer` below is untouched and still strips PII and notes.
  const denied = denyUnless(hasRecordAccess(capabilities), 'You do not have access to the roster.');
  if (denied) return denied;

  const player = await getRepRosterPlayer(playerId);
  if (!player || player.teamId !== teamId || player.orgId !== ctx.org.id
      || player.programYearId !== programYear.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  /* ⚠ A CALL-UP HAS NO PROFILE (mig 309) — and the 404 above already covers it, because
     `getRepRosterPlayer` returns null for one. That is deliberate depth: the same four-clause
     ownership check is copy-pasted into nine sibling routes (notes, documents, development, goals,
     measurables, and the shared development-player resolver), none of which knew about call-ups, so
     a borrowed player's id posted at any of them would have attached a note or a document to them.
     Refusing in the read fixes all ten without touching nine of them.
     This page in particular carries a *Take them off the roster* control that flips `status` — it
     would have offered to move a borrowed player ONTO the roster. */

  /**
   * ⚰ The bench MOMENTS left this payload on 2026-09-13 (roster + player page review, hub F20).
   * They were a section of their own on the record tab; they now read on the player's Notes tab,
   * in one timeline with observations, goal reviews and general notes — served by
   * `roster/[playerId]/notes`, which keeps the same live-season-only, can-log-a-moment gate.
   *
   * Playing time (hub Q9) is NOT here either, on purpose: it is a whole-season lineup roll-up
   * (every saved lineup, every entry), and the page's landing tab never shows it. The page asks
   * the existing `lineup-analytics` route for it only when This season is open.
   *
   * The ROSTER NAMES (the Switch player dropdown) ride here instead — one narrow map the page
   * would otherwise fetch as a second full roster request per player opened.
   */
  // The once-a-season health check (Club Tier Stage 14 S4): only for someone who sees the values (`rosterPii`), only
  // on the working season.
  // "With the {team} {years}" (Stage 14 S5): THIS team's seasons only (Ask 9) — no other team, never the house league.
  const [attendance, dues, awards, rosterRows, healthCheck, yearsWithTeam] = await Promise.all([
    getRepPlayerAttendanceSummary(playerId, programYear.id),
    getRepPlayerDuesSummary(playerId, programYear.id),
    getRepPlayerAwardsSummary(playerId),
    getRepRosterPlayers(programYear.id),
    capabilities.rosterPii && !isReadOnly ? readHealthCheck(player, programYear) : Promise.resolve(null),
    readYearsWithTeam(player),
  ]);

  return NextResponse.json({
    isReadOnly,
    player: redactRosterPlayer(player, capabilities),
    attendance,
    dues: canViewMoney(capabilities) ? dues : null,
    awards,
    healthCheck,
    withTeam: withTeamLine(team.name, yearsWithTeam),
    // Active players in the coach's own (display) order — name and jersey number, nothing to redact.
    // The number is the phone roster sheet's quiet trailing qualifier (stage 5 · F2, 2026-09-23).
    roster: rosterRows.filter(p => p.status === 'active').map(p => ({
      id: p.id, name: playerName(p) || 'Unnamed player', number: cleanNamePart(p.playerNumber) || null,
    })),
  });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/roster/[playerId]' });

export const PATCH = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string; playerId: string }> },) => {
  const { orgSlug, teamId, playerId } = await params;
  const resolved = await resolveCoachContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error!;
  const { ctx, team, assignment } = resolved;
  const denied = denyUnless(assignment.capabilities.rosterWrite, 'Only the head coach can edit the roster.');
  if (denied) return denied;

  const player = await getRepRosterPlayer(playerId);
  if (!player || player.teamId !== teamId || player.orgId !== ctx.org.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  // A call-up never gets here — `getRepRosterPlayer` returns null for one (mig 309), so the 404
  // above catches it. Worth knowing why it matters on THIS route specifically: the `status` field
  // below would otherwise promote a borrowed player onto the roster in a single PATCH.
  // Year-scope guard (Batch 3 rider): a roster row from a PAST season must never be editable
  // just because the team currently has an open year — "read-only past season" has to hold
  // per-row, not only per-team. (The season-end verification found this hole: the fetch
  // above checks team/org but not which season the row belongs to.)
  if (player.programYearId !== resolved.programYear.id) {
    return NextResponse.json({ error: 'This player belongs to a past season, which is read-only.' }, { status: 409 });
  }

  const body = await req.json();

  // The once-a-season health check (Stage 14 S4): Confirm, or CHANGING a Safety value, marks THIS season's entry checked.
  // ⚠ "Changing", not "sending": the player page autosaves the whole form, so every save carries the three fields.
  // Confirm needs the grant that shows the values — nobody confirms what they cannot see.
  const changes = (k: 'medicalNotes' | 'emergencyContactName' | 'emergencyContactPhone') =>
    body[k] !== undefined && trimmedOrNull(body[k]) !== trimmedOrNull(player[k]);
  const savesSafety = changes('medicalNotes') || changes('emergencyContactName') || changes('emergencyContactPhone');
  if (body.confirmHealth === true && !assignment.capabilities.rosterPii) {
    return NextResponse.json({ error: 'You do not have access to this player’s medical note and emergency contact.' }, { status: 403 });
  }
  const healthConfirmedBy = body.confirmHealth === true || savesSafety ? ctx.user.id : undefined;

  // Lineup Intelligence: the Best/Never picker sends a `lineupProfile` payload; derive the
  // primary/secondary columns + the stored profile from it server-side so they can't drift. Falls
  // back to explicit primary/secondary for legacy/quick-add-style callers.
  let positionWrite: {
    primaryPosition?: string | null;
    secondaryPosition?: string | null;
    lineupProfile?: LineupProfile | null;
  };
  if (body.lineupProfile != null) {
    const pack = getSportPack(team.sport);
    positionWrite = buildLineupProfileWrite(body.lineupProfile, pack.positions, pack.pitcherPosition);
  } else {
    positionWrite = {
      primaryPosition:  body.primaryPosition  !== undefined ? (body.primaryPosition?.trim() || null)   : undefined,
      secondaryPosition:body.secondaryPosition!== undefined ? (body.secondaryPosition?.trim() || null) : undefined,
    };
  }

  const updated = await updateRepRosterPlayer(playerId, {
    // First name is required — skip the write when it's null/undefined rather than coercing
    // `String(null)` into the literal text "null". (`!= null` covers both null and undefined.)
    playerFirstName:  body.playerFirstName  != null ? String(body.playerFirstName).trim()  : undefined,
    // Optional fields: an emptied field must store real null, never the string "null".
    playerLastName:   body.playerLastName   !== undefined ? trimmedOrNull(body.playerLastName)   : undefined,
    playerDateOfBirth:body.playerDateOfBirth !== undefined ? (body.playerDateOfBirth || null)     : undefined,
    playerNumber:     body.playerNumber     !== undefined ? (body.playerNumber?.trim() || null)   : undefined,
    ...positionWrite,
    // ⚠ Only the ROSTER lifecycle is writable here — on/off the team. `callup` is a different KIND
    // of entry (mig 309) and is refused above; letting it through would turn a rostered player into
    // a borrowed one and drop them out of dues, development and the season report in one PATCH.
    status:           body.status === 'active' || body.status === 'inactive' ? body.status as RepRosterStatus : undefined,
    guardianFirstName:body.guardianFirstName !== undefined ? trimmedOrNull(body.guardianFirstName): undefined,
    guardianLastName: body.guardianLastName  !== undefined ? trimmedOrNull(body.guardianLastName) : undefined,
    guardianEmail:    body.guardianEmail     !== undefined ? trimmedOrNull(body.guardianEmail)    : undefined,
    guardianPhone:    body.guardianPhone     !== undefined ? (body.guardianPhone?.trim() || null) : undefined,
    notes:            body.notes            !== undefined ? (body.notes?.trim() || null)          : undefined,
    adminNotes:       body.adminNotes       !== undefined ? (body.adminNotes?.trim() || null)     : undefined,
    medicalNotes:          body.medicalNotes          !== undefined ? trimmedOrNull(body.medicalNotes)          : undefined,
    emergencyContactName:  body.emergencyContactName  !== undefined ? trimmedOrNull(body.emergencyContactName)  : undefined,
    emergencyContactPhone: body.emergencyContactPhone !== undefined ? trimmedOrNull(body.emergencyContactPhone) : undefined,
    bats:        body.bats        !== undefined ? normalizeOption(body.bats, BATS_OPTIONS)               : undefined,
    throws:      body.throws      !== undefined ? normalizeOption(body.throws, THROWS_OPTIONS)           : undefined,
    jerseySize:  body.jerseySize  !== undefined ? normalizeOption(body.jerseySize, JERSEY_SIZE_OPTIONS)  : undefined,
    // L4 (mig 620): "Leave out of share pictures". Only a real boolean is a change; anything else is ignored.
    leaveOutOfSharePictures: typeof body.leaveOutOfSharePictures === 'boolean' ? body.leaveOutOfSharePictures : undefined,
    healthConfirmedBy,
  });

  return NextResponse.json({ player: updated });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/roster/[playerId]' });
