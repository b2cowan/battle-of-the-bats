import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  getPublicTournamentPageData,
  type PublicTournamentSection,
} from '@/lib/public-tournament-data';
import { withObservability } from '@/lib/observability';

export const dynamic = 'force-dynamic';

// Only the published-only sections are public. The plain schedule / teams / standings sections (every division, held-back
// names, game notes) and the consumer feeds' 'scores' are server-side only — see PublicTournamentSection.
const VALID_SECTIONS = new Set<PublicTournamentSection>([
  'context',
  'schedule-preview',
  'standings-preview',
  'playoffs',
  'teams-preview',
  'rules',
  'register',
]);

// No answer is held anywhere, success or failure: a held answer is a delayed answer (Club Website Stage 6 build rule), and
// the tag below must never let a cache answer "unchanged" on this route's behalf.
const NEVER_HELD = { 'Cache-Control': 'no-store' } as const;

const refuse = (status: number, error: string) => NextResponse.json({ error }, { status, headers: NEVER_HELD });

/**
 * The summary a page holds (Club Website Stage 6B, owner 2026-12-05): a fingerprint of the EXACT bytes a stranger receives.
 * Because it is taken over the public answer itself, a held-back division's game, a hidden team or a private note cannot
 * move it (none of them is in the bytes), and every visible change does — a score, a reschedule, a cancel, a deleted game,
 * a bracket slot filled, a division published or unpublished, a team renamed or withdrawn, news, a field renamed.
 */
function answerTag(body: string): string {
  return `"${createHash('sha1').update(body).digest('base64url')}"`;
}

/** Whether the page already holds this answer. The weak/strong prefix is ignored (an edge may weaken a tag); `*` never matches. */
function pageHolds(ifNoneMatch: string | null, tag: string): boolean {
  if (!ifNoneMatch) return false;
  return ifNoneMatch.split(',').some(held => held.trim().replace(/^W\//, '') === tag);
}

export const GET = withObservability(async (req: Request) => {
  try {
    const { searchParams } = new URL(req.url);
    const orgSlug = searchParams.get('orgSlug')?.trim();
    const tournamentSlug = searchParams.get('tournamentSlug')?.trim() ?? null;
    const sectionParam = searchParams.get('section')?.trim() ?? 'context';

    if (!orgSlug) {
      return refuse(400, 'Missing organization.');
    }
    if (!VALID_SECTIONS.has(sectionParam as PublicTournamentSection)) {
      return refuse(400, 'Invalid public page section.');
    }

    // The live check: the club, its tournament list and the contact may be remembered for a few seconds (see the feed).
    const data = await getPublicTournamentPageData(
      orgSlug,
      tournamentSlug,
      sectionParam as PublicTournamentSection,
      { remembered: true },
    );

    if (!data) {
      return refuse(404, 'Public tournament not found.');
    }

    // Unchanged since the page's last answer: say so, with no body. Changed: the whole answer, in this same request.
    const body = JSON.stringify(data);
    const tag = answerTag(body);
    const headers = { ...NEVER_HELD, ETag: tag };
    if (pageHolds(req.headers.get('if-none-match'), tag)) return new Response(null, { status: 304, headers });
    return new Response(body, { status: 200, headers: { ...headers, 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('Public tournament data API error:', error);
    return refuse(500, 'Unable to load public tournament data.');
  }
}, { route: '/api/public/tournament-data' });
