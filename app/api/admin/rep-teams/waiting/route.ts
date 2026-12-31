import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { resolveClubRepTeams } from '@/lib/club-team-route';
import { readRepTeamsWaiting } from '@/lib/rep-teams-waiting';

/**
 * GET — the "Waiting on you" band at the top of Rep teams › Teams (Club seats Stage 5B, ask 3): coach invites and asks to
 * bring a team in, only what THIS person can answer (lib/rep-teams-waiting.ts). Anyone who opens Rep teams may ask; someone
 * who can answer nothing is told nothing waits. No email address is ever in the answer.
 */
export const GET = withObservability(async (req: Request) => {
  const g = await resolveClubRepTeams(req, { write: false });
  if ('error' in g) return g.error;
  return NextResponse.json(await readRepTeamsWaiting(g.ctx));
}, { route: '/api/admin/rep-teams/waiting' });
