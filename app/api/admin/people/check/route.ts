import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { requirePeople } from '@/lib/club-people-auth';
import { checkTeamPeople, WARN_MAX_ENTRIES, type WarnEntry } from '@/lib/club-people-warning-server';
import type { TeamRole } from '@/lib/club-people-warning';
import { isUuid } from '@/lib/utils';

/**
 * THE WARNING'S CHECK (Board Ready Stage 3, Session 3; ruling 11; drawing tab 7). POST { people: [{ key, email?, userId?, name?,
 * role }] } → { warnings }: who of the people a team window is about to add (a house-league coach row, the rep invitation, the
 * club's staff list) is short of a document their role needs. Anyone who opens People; for anyone else the People gate refuses
 * and the window shows nothing. Never the coach portal (its staff screens don't call this). Changes nothing.
 */
export const dynamic = 'force-dynamic';

const ROLES: readonly TeamRole[] = ['league_coach', 'head_coach', 'assistant_coach'];
const str = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

export const POST = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const b = (await req.json().catch(() => null) ?? {}) as { people?: unknown };
  const raw = Array.isArray(b.people) ? b.people.slice(0, WARN_MAX_ENTRIES) : [];
  const entries: WarnEntry[] = [];
  for (const r of raw as Record<string, unknown>[]) {
    const key = str(r?.key, 80);
    const role = ROLES.find(x => x === r?.role);
    const userId = typeof r?.userId === 'string' && isUuid(r.userId) ? r.userId : null;
    const email = str(r?.email, 254);
    if (!key || !role || (!userId && !email)) continue;
    entries.push({ key, role, userId, email, name: str(r?.name, 160) });
  }
  return NextResponse.json({ warnings: await checkTeamPeople(gate.ctx.org.id, entries) });
}, { route: '/api/admin/people/check' });
