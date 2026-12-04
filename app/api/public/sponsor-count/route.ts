import { withObservability, captureError } from '@/lib/observability';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { getOrganizationBySlug } from '@/lib/db';
import { resolvePublicClub } from '@/lib/public-club-page';
import type { PublicClubPage } from '@/lib/public-club-access';
import { tournamentSponsorsShow } from '@/lib/club-sponsorships';
import { isRobotAgent, parseSponsorNote, SPONSOR_NOTE_MAX_CHARS, type SponsorCountSurface } from '@/lib/club-sponsor-counting';

/**
 * POST /api/public/sponsor-count — ONE SPONSOR NOTE (Club Website Enhancements Stage 5, Session 5A; plan §7 "Stage 5 asks
 * S1–S18, RULED 2026-12-03"). A public page that shows a sponsor sends a note when it opens, when the sponsor area is first
 * seen, and when a sponsor's link is pressed (5B); `club_sponsor_count` (mig 591) adds one to the tally.
 *
 * ⚖ NOTHING ABOUT A VISITOR (/legal SPONSOR_VISIT_COUNTING.md; the privacy sentence in 5B rests on this):
 *   · it reads no cookie and no address header — the club comes from the note (the page's own slug), never a session;
 *   · it reads the browser type only to drop a robot or a link preview, and keeps nothing about it; the only other
 *     header it reads is the body's declared size, to refuse an oversized one unread;
 *   · it writes no log line about the request, and an error report for a failed write carries the route alone;
 *   · it never uses the no-login link limiter (lib/no-login-token.ts keys on a hash of the visitor's address).
 * Guarded by tests/unit/club-sponsor-counting-guard.test.ts.
 *
 * ALWAYS 204, whatever happens — a bad body, an unknown club, a page the club does not show, a database error — so a
 * note can never tell a sender anything, and a failed note changes nothing for the visitor. The write is AWAITED before
 * the answer: Next's after() drops on Amplify, so nothing here runs once the response has gone.
 *
 * "Which page shows sponsors" is each page's own door: home, About and a division's line ask the public club rule
 * (`resolvePublicClub`, the same door the pages use); a tournament's strip asks the tournament page's (a club not
 * cancelled) and the plan's tournament gate (`tournamentSponsorsShow`), handed to the function so the plan table keeps
 * one home. The function checks the target belongs to the club and that each sponsor it credits shows there now.
 */

const DONE = () => new Response(null, { status: 204 });

/** The most bytes a note can take (four per character, the widest a character encodes to). */
const SPONSOR_NOTE_MAX_BYTES = SPONSOR_NOTE_MAX_CHARS * 4;

/** The public club page each surface is part of (lib/public-club-access.ts). */
const CLUB_PAGE: Record<Exclude<SponsorCountSurface, 'tournament'>, PublicClubPage> = { home: 'home', about: 'about', division: 'league', event: 'events' };

export const POST = withObservability(async (req: Request) => {
  try {
    if (isRobotAgent(req.headers.get('user-agent'))) return DONE();
    // A note is a few hundred characters: a body declared bigger is refused before it is read (/review 2026-12-03).
    if (Number(req.headers.get('content-length')) > SPONSOR_NOTE_MAX_BYTES) return DONE();
    const note = parseSponsorNote(await req.text());
    if (!note) return DONE();
    const org = note.surface === 'tournament'
      ? await getOrganizationBySlug(note.org).then(o => (o && o.subscriptionStatus !== 'canceled' ? o : null))
      : await resolvePublicClub(note.org, CLUB_PAGE[note.surface]);
    if (!org) return DONE();
    const { error } = await supabaseAdmin.rpc('club_sponsor_count', {
      p_org: org.id, p_surface: note.surface, p_target: note.target, p_kind: note.kind, p_sponsor: note.sponsor,
      p_tournaments_show: tournamentSponsorsShow(org.planId),
    });
    if (error) throw error;
  } catch (err) {
    // The route alone: nothing about the request or the visitor goes into the report.
    await captureError(err, { route: '/api/public/sponsor-count', method: 'POST', severity: 'warning', source: 'server' });
  }
  return DONE();
}, { route: '/api/public/sponsor-count' });

/** Every other method answers 405 with no body (Next does so for a method a route leaves out; OPTIONS it would answer
 *  204, so it is said here). */
export const OPTIONS = () => new Response(null, { status: 405 });
