import 'server-only';
import { getAuthContextWithScope, scopeGuard, unauthorized, type AuthContextWithScope } from './api-auth';
import { canOpenModule } from './member-access';
import { hasCapability } from './roles';
import { isUuid } from './utils';
import { supabaseAdmin } from './supabase-admin';
import { tournamentSponsorsShow } from './club-sponsorships';
import { refused } from './club-sponsorships-auth';
import { isFinished, type EventStatus } from './tournament-lists';
import type { SponsorTournament } from './tournament-sponsors';
import { SPONSORSHIPS_WORDS } from './club-sponsorships-words';
import { TOURNAMENT_SPONSORS_WORDS as W } from './tournament-sponsors-words';

/**
 * A TOURNAMENT'S SPONSORS — THE GATE EVERY ROUTE ASKS (Public tournament pages Part 2, §7a ruling 1). The control that
 * already decides who changes a tournament's public site decides its sponsors too: `manage_branding` ("Manage tournament
 * branding and sponsors"), for a tournament the person opens (their tournament ticks, `scopeGuard`), of THIS
 * organization, on a plan with the branding gate (`tournamentSponsorsShow`, the one gate Part 1's strip asks). NOT
 * `module_sponsorships` (ruling 1): a director puts sponsors on their tournament without opening the club's Sponsorships.
 *
 * A finished tournament still opens: its sponsors stay until their last day (ruling 7), so a last day can be set and a
 * place taken off; only a NEW place is refused (the add route asks `finished`).
 */
export interface TournamentSponsorsGate {
  ctx: AuthContextWithScope;
  tournament: SponsorTournament;
}

const say = (error: string, status: number, code: string) => ({ failure: refused(error, status, code) });

export async function requireTournamentSponsors(req: Request, tournamentId: string): Promise<TournamentSponsorsGate | { failure: Response }> {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { failure: unauthorized() };
  if (!canOpenModule(ctx, ctx.org, 'module_tournaments') || !hasCapability(ctx.role, ctx.capabilities, 'manage_branding')) {
    return say(W.noAccess, 403, 'no_access');
  }
  if (!isUuid(tournamentId)) return say(SPONSORSHIPS_WORDS.say.notFound, 404, 'not_found');
  if (scopeGuard(ctx, tournamentId)) return say(W.noAccess, 403, 'no_access');
  // This organization's tournament (scopeGuard passes an owner for any id; every write below is service-role).
  const { data, error } = await supabaseAdmin.from('tournaments').select('id, name, status').eq('id', tournamentId).eq('org_id', ctx.org.id).maybeSingle();
  if (error) throw error;
  if (!data) return say(SPONSORSHIPS_WORDS.say.notFound, 404, 'not_found');
  if (!tournamentSponsorsShow(ctx.org.planId)) return say(W.planLocked, 403, 'plan');
  const t = data as { id: string; name: string; status: string };
  return { ctx, tournament: { id: t.id, name: t.name, finished: isFinished(t.status as EventStatus) } };
}
