import 'server-only';
import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, type AuthContextWithRole } from './api-auth';
import { familyDoor, familyReader, memberPlaceFacts, seasonDoorOpen, websiteDoorOpen, type PlaceFacts } from './club-communications-place';
import { levelLogReaderFor, type FamilyLogReader } from './families-emails-log';
import type { Seat } from './club-group-email-rules';
import { SAY } from './club-group-email-words';

/**
 * CLUB COMMUNICATIONS — THE GATES (Stage 1, Session 2). Every family send and every read of the place asks these, on the
 * server, per route (legal §2c): a hidden button proves nothing.
 *
 *   · `requireClubFamilyEmail` — the club's family window: the owner and admins, the switch on, the plan carries Families.
 *     The Families book is NOT asked (direction ruling 4); what it still guards ("Families from a list", the one-family
 *     rows, household records) is asked by the caller from `facts.holdsBook`.
 *   · `requireCommunications` — the place's list and records: a seat that may write to families, coaches or the board.
 *   · `seasonEmailSwitch` — the season door asks the switch too (ask 5: off = no group email from any screen).
 */

/** The facts for this request's member. A level lead's levels are their limit as read on THIS request (legal condition 3):
 *  never from the page, never remembered. */
const placeFactsFor = (ctx: AuthContextWithRole): PlaceFacts => memberPlaceFacts(ctx, ctx.org);

const refused = () => NextResponse.json({ error: SAY.noPlace, code: 'no_place' }, { status: 403 });

async function contextOf(req: Request): Promise<AuthContextWithRole | null> {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  return getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
}

/**
 * The club's family window: the owner and admins (the `club` door), and since Team Structure Stage 2b a LEVEL LEAD (the
 * `level` door, `isLevelLead(facts.seat)`) — whom the route then holds to the `level` audience of a level they run. ⚖ Club seats
 * Stage 3, ruling 4 (owner 2026-12-21): and whoever holds Website and announcements (`websiteDoorOpen`), whom the route then
 * holds to "Every family" and nothing else, with counts and no names. The Public site's own switch is not asked.
 */
export async function requireClubFamilyEmail(req: Request): Promise<{ ctx: AuthContextWithRole; facts: PlaceFacts } | { failure: Response }> {
  const ctx = await contextOf(req);
  if (!ctx) return { failure: unauthorized() };
  const facts = placeFactsFor(ctx);
  const door = familyDoor(facts);
  if (door !== 'club' && door !== 'level' && !websiteDoorOpen(facts)) return { failure: refused() };
  return { ctx, facts };
}

/** `families`: the family log's reader for this seat, ready to read — a level lead's is their levels' teams as THIS request
 *  reads them (Stage 2b), so no reader of the list or a record has to complete it. */
export interface CommunicationsGate { ctx: AuthContextWithRole; facts: PlaceFacts; seat: Seat; families: FamilyLogReader | null }

/** The list and the records: any seat with a group to write to (each row then filtered by its own read rule). */
export async function requireCommunications(req: Request): Promise<CommunicationsGate | { failure: Response }> {
  const ctx = await contextOf(req);
  if (!ctx) return { failure: unauthorized() };
  const facts = placeFactsFor(ctx);
  const { seat } = facts;
  const reader = familyReader(facts);
  if (!reader && !seat.any) return { failure: refused() };
  const families = reader?.scope === 'level' ? await levelLogReaderFor(ctx.org.id, seat, ctx.user.id) : reader;
  return { ctx, facts, seat, families };
}

/** The season door's switch (its own right is `houseLeagueRefusal(ctx, 'email')`, asked first by the route). */
export function seasonEmailSwitch(ctx: AuthContextWithRole): Response | null {
  return seasonDoorOpen(placeFactsFor(ctx)) ? null : refused();
}
