import 'server-only';
import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, type AuthContextWithRole } from './api-auth';
import { opensEvents } from './club-events-place';
import { EVENTS_WORDS as W } from './club-events-words';

/**
 * EVENTS — THE GATE EVERY ROUTE ASKS (Board Ready Stage 5, Part 1). The place's layout asks the same pure answer
 * (`opensEvents`), so a hidden row never decides anything a route would not. Every route sets `requireOrgSlug` (the J3-012
 * fail-closed rule for every admin route).
 */
export async function requireEvents(req: Request): Promise<{ ctx: AuthContextWithRole } | { failure: Response }> {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { failure: unauthorized() };
  if (!opensEvents({ role: ctx.role, capabilities: ctx.capabilities }, ctx.org)) {
    return { failure: NextResponse.json({ error: W.say.noPlace, code: 'no_place' }, { status: 403 }) };
  }
  return { ctx };
}
