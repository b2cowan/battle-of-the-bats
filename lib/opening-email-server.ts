import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { getClubSeason } from './club-page-meta';
import { clubContactAndMailingAddress } from './club-email-context';
import { resolvePublicClub } from './public-club-page';
import { resolvePublicTryout } from './public-tryout';
import { readTeamTryout } from './club-tryouts';
import { isPublicLeagueSeason } from './league-game-changes-server';
import { registrationState } from './league-registration-state';
import { isTeamWorkspaceOrg } from './team-workspace-kind';
import { tournamentToday } from './timezone';
import {
  OPENING_EMAIL_WORDS_VERSION,
  openingEmailConsent,
  openingEmailOffered,
  tryoutSeasonLabel,
  type OpeningEmailClub,
  type OpeningEmailKind,
} from './opening-email';
import { openingEmailOn } from './opening-email-switch';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * "EMAIL ME WHEN IT OPENS" — THE SERVER'S SIDE (Club Website Stage 9, Session 9A; mig 656; /legal MUSTs 1–6, 8, 10, 11).
 *
 * The sign-up is resolved from the SAME public readers the page uses (`resolvePublicClub` / `resolvePublicTryout`), so the
 * route takes a sign-up exactly when the page shows the button: the club's public gate (its plan's modules), the coming
 * state, both identity facts and the policy switch (`openingEmailOffered`). The words kept are rebuilt here from those
 * reads, never taken from the visitor.
 *
 * Nothing here returns an address. The admin reads a COUNT (q4); no function lists the rows.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const SIGNUPS = 'club_opening_email_signups';
const STOPS = 'club_opening_email_stops';

/** A page a visitor may sign up on, with the exact words they were shown. */
export type OpeningEmailPage = {
  orgId: string;
  kind: OpeningEmailKind;
  seasonId: string | null;
  programYearId: string | null;
  words: string;
  /** The page's path on the platform address, as the record keeps it. */
  page: string;
};

/** The club as the words name it, from one read of its public-site row (never `organizations.contact_email`). */
async function clubForWords(org: { id: string; name: string }): Promise<OpeningEmailClub> {
  const { contact, mailingAddress } = await clubContactAndMailingAddress(org.id);
  return { name: org.name, contact, mailingAddress };
}

/** A house league season page that offers "Email me" now, or null. */
export async function seasonOpeningPage(orgSlug: string, seasonSlug: string): Promise<OpeningEmailPage | null> {
  const org = await resolvePublicClub(orgSlug, 'league');
  if (!org) return null;
  const season = await getClubSeason(org.id, seasonSlug);
  if (!season || !isPublicLeagueSeason(season)) return null;
  const club = await clubForWords(org);
  const coming = registrationState(season) === 'opensAhead';
  if (!openingEmailOffered({ switchOn: openingEmailOn(), club, coming })) return null;
  const words = openingEmailConsent(club, { kind: 'season', seasonName: season.name });
  if (!words) return null;
  return { orgId: org.id, kind: 'season', seasonId: season.id, programYearId: null, words, page: `/${org.slug}/league/${season.slug}` };
}

/** A club team's tryout page that offers "Email me" now, or null. Never a standalone coach's team (q9). */
export async function tryoutOpeningPage(orgSlug: string, teamSlug: string): Promise<OpeningEmailPage | null> {
  const resolved = await resolvePublicTryout(orgSlug, teamSlug);
  if (!resolved || isTeamWorkspaceOrg(resolved.org)) return null;
  const { org, team, seasons } = resolved;
  const { season, standing } = await readTeamTryout(team, seasons, tournamentToday());
  if (!season) return null;
  const club = await clubForWords(org);
  if (!openingEmailOffered({ switchOn: openingEmailOn(), club, coming: standing.state === 'notOpenYet' })) return null;
  const words = openingEmailConsent(club, { kind: 'tryout', teamName: team.name, seasonLabel: tryoutSeasonLabel(season) });
  if (!words) return null;
  return { orgId: org.id, kind: 'tryout', seasonId: null, programYearId: season.id, words, page: `/${org.slug}/teams/${team.slug}/tryouts` };
}

/** Is this address on the club's stop list? Fails closed: a failed read counts as stopped, so nothing is kept or sent. */
async function isStopped(orgId: string, email: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from(STOPS).select('email').eq('org_id', orgId).eq('email', email).maybeSingle();
  if (error) { console.error('[opening-email] stop read failed:', error.message); return true; }
  return !!data;
}

/**
 * Keep the yes (MUST 4). A repeat for the same target is a no-op (the unique index), and an address on the club's stop list
 * is kept from this list (MUST 8): nothing is written. The caller answers the same either way (MUST 5).
 */
export async function keepOpeningEmailSignup(page: OpeningEmailPage, email: string): Promise<void> {
  if (await isStopped(page.orgId, email)) return;
  const { error } = await supabaseAdmin.from(SIGNUPS).insert({
    org_id: page.orgId,
    kind: page.kind,
    season_id: page.seasonId,
    program_year_id: page.programYearId,
    email,
    words_version: OPENING_EMAIL_WORDS_VERSION,
    words_shown: page.words,
    page: page.page,
  });
  // 23505 = already waiting for this target: the same answer, nothing new kept.
  if (error && error.code !== '23505') throw new Error(`opening email sign-up failed: ${error.message}`);
}

/**
 * Take an address off the club's list (MUST 10): the parent's own "Take my address off" (`visitor`) or the club's "Remove an
 * address" (`club`). The stop is written FIRST, so a failure part-way still keeps the address from the list; then every
 * waiting row for it at this club goes (a row being sent right now, or already sent, stays: a sent row is the proof of the
 * yes). Same result whether or not it was waiting.
 */
export async function stopOpeningEmailAddress(orgId: string, email: string, source: 'visitor' | 'club'): Promise<void> {
  const { error: stopError } = await supabaseAdmin.from(STOPS).insert({ org_id: orgId, email, source });
  if (stopError && stopError.code !== '23505') throw new Error(`opening email stop failed: ${stopError.message}`);
  const { error } = await supabaseAdmin.from(SIGNUPS).delete()
    .eq('org_id', orgId).eq('email', email).is('claimed_at', null).is('sent_at', null);
  if (error) throw new Error(`opening email take-off failed: ${error.message}`);
}

/** The admin's two figures (q4): how many wait, and — once it went (Session 9B) — how many it went to and when. */
export type OpeningEmailCounts = { waiting: number; sent: { count: number; at: string } | null };

export async function openingEmailCounts(orgId: string, target: { seasonId: string } | { programYearId: string }): Promise<OpeningEmailCounts> {
  const column = 'seasonId' in target ? 'season_id' : 'program_year_id';
  const id = 'seasonId' in target ? target.seasonId : target.programYearId;
  const base = () => supabaseAdmin.from(SIGNUPS).select('id', { count: 'exact', head: true }).eq('org_id', orgId).eq(column, id);
  const [waiting, sent, last] = await Promise.all([
    base().is('sent_at', null),
    base().not('sent_at', 'is', null),
    supabaseAdmin.from(SIGNUPS).select('sent_at').eq('org_id', orgId).eq(column, id).not('sent_at', 'is', null)
      .order('sent_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  for (const r of [waiting, sent, last]) if (r.error) throw new Error(`opening email count failed: ${r.error.message}`);
  const sentCount = sent.count ?? 0;
  const at = (last.data as { sent_at: string } | null)?.sent_at ?? null;
  return { waiting: waiting.count ?? 0, sent: sentCount > 0 && at ? { count: sentCount, at } : null };
}
