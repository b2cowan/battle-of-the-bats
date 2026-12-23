import 'server-only';
/**
 * THE INSTRUCTOR'S DOOR (owner 2026-12-22, after walk §717 E: an instructor who signed in again had nowhere to go). Today's "Your
 * places" draws one card per club where this person instructs, opening My sessions (`lib/user-contexts.ts`, kind
 * `camp_instructor`).
 *
 *   · A club gets a card while the person holds an ACCEPTED, live instructor line there, on a camp that is not cancelled, with at
 *     least one session that is not cancelled and whose access has not ended (the day after its last day). It shows before the
 *     list opens (the page then says when it opens), and a line with no session yet gives none (the page says "none" too).
 *   · The card is a DOOR on Home, never a workspace of the person's own (`isOwnWorkspace` in `lib/workspace-labels.ts`).
 *   · Its own module, kept light: `getUserAccessContexts` runs on every sign-in and page shell, so it must not pull the
 *     instructor page's roster, form and money chain (`club-camp-instructor-server.ts`) in with it.
 *   · Asks `campsOpen()` first, as every camp door does.
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { campsOpen } from './camps-open';
import { instructorCampsByOrg, windowState, type PlaceLine, type PlaceSession } from './club-camp-staff';
import { tournamentToday } from './timezone';

/** Where an instructor's sessions live. Signed in; never public, never cached. */
export const instructorPath = (orgSlug: string) => `/${encodeURIComponent(orgSlug)}/instructor`;

/** One club where this person instructs: the card Today's "Your places" draws. */
export interface InstructorPlace { orgName: string; orgSlug: string; camps: string[] }

export async function readInstructorPlaces(userId: string, now = new Date()): Promise<InstructorPlace[]> {
  if (!campsOpen()) return [];
  // A person the club ticked Under 18 is no instructor (the instructor page refuses them, `linesOf`), so their card goes too
  // (/review 2026-12-23).
  const lines = (await fetchAll<PlaceLine & { club_helpers: { under_18: boolean } | null }>((a, b) => supabaseAdmin.from('club_camp_staff')
    .select('id, org_id, club_events(name, cancelled_at), club_helpers(under_18)')
    .eq('user_id', userId).eq('kind', 'instructor').not('accepted_at', 'is', null).is('removed_at', null)
    .order('id').range(a, b))).filter(l => !l.club_helpers?.under_18);
  if (lines.length === 0) return [];
  const sessions = await fetchAllIn<PlaceSession>(lines.map(l => l.id), (ids, a, b) => supabaseAdmin.from('club_camp_staff_sessions')
    .select('staff_id, club_event_sessions(days, cancelled_at)').in('staff_id', ids).order('staff_id').order('session_id').range(a, b));
  const campsByOrg = instructorCampsByOrg(lines, sessions, tournamentToday(now));
  if (campsByOrg.size === 0) return [];
  const { data: orgs, error } = await supabaseAdmin.from('organizations').select('id, slug, name').in('id', [...campsByOrg.keys()]);
  if (error) throw error;
  return (orgs ?? []).filter(o => o.slug).map(o => ({ orgName: o.name ?? o.slug, orgSlug: o.slug, camps: campsByOrg.get(o.id) ?? [] }));
}

/** An instructor invite still waiting for this address: the card on Home and Today that opens the invite page (owner 2026-12-22,
 *  after walk §717: an instructor who signed in without the email's link had no way back to it). */
export interface PendingCampInvite { staffId: string; orgName: string; campName: string; sessions: string[]; firstDay: string | null; lastDay: string | null }

type PendingRow = {
  id: string;
  email: string | null;
  club_events: { name: string; cancelled_at: string | null; organizations: { name: string | null; slug: string | null } | null } | null;
  club_camp_staff_sessions: { club_event_sessions: { name: string; days: string[]; cancelled_at: string | null } | null }[];
};

/**
 * The live instructor invites addressed to `email`: not accepted, not removed, not expired, on a camp that is not cancelled, with a session still to come or under way.
 * The caller passes only a CONFIRMED address (the card accepts by the account's own email, as a club's coach invitation does).
 */
export async function listPendingCampInvitesForEmail(email: string, now = new Date()): Promise<PendingCampInvite[]> {
  if (!campsOpen()) return [];
  const address = email.trim().toLowerCase();
  if (!address) return [];
  const { data, error } = await supabaseAdmin.from('club_camp_staff')
    .select('id, email, club_events(name, cancelled_at, organizations(name, slug)), club_camp_staff_sessions(club_event_sessions(name, days, cancelled_at))')
    // People keeps the address as typed, so the match ignores case: ilike, with its wildcards escaped (PostgREST also reads `*`
    // as one, so it becomes the one-character `_`), then the exact address compared below (/review 2026-12-23).
    .ilike('email', address.replace(/[\\%_]/g, '\\$&').replace(/\*/g, '_')).eq('kind', 'instructor').is('accepted_at', null).is('removed_at', null)
    .gt('expires_at', now.toISOString()).order('invited_at');
  if (error) throw new Error(`Couldn't read the instructor invites: ${error.message}`);
  return ((data ?? []) as unknown as PendingRow[])
    .filter(r => (r.email ?? '').trim().toLowerCase() === address && r.club_events && !r.club_events.cancelled_at)
    .map(r => {
      const sessions = r.club_camp_staff_sessions.map(s => s.club_event_sessions)
        .filter((s): s is { name: string; days: string[]; cancelled_at: string | null } => !!s && !s.cancelled_at)
        .sort((a, b) => ([...a.days].sort()[0] ?? '').localeCompare([...b.days].sort()[0] ?? ''));
      const days = sessions.flatMap(s => s.days).sort();
      const org = r.club_events!.organizations;
      return {
        staffId: r.id, orgName: org?.name ?? org?.slug ?? '', campName: r.club_events!.name,
        sessions: sessions.map(s => s.name), firstDay: days[0] ?? null, lastDay: days[days.length - 1] ?? null,
      };
    })
    // The same rule as the accepted card: no session left to instruct, or the day after the last one gone, is not an invitation
    // worth showing (/review 2026-12-23).
    .filter(i => i.sessions.length > 0 && windowState(daysOf(i), tournamentToday(now)) !== 'after');
}

/** The days an invite's card spans: the first and last are all the window needs. */
function daysOf(i: PendingCampInvite): string[] { return [i.firstDay, i.lastDay].filter((d): d is string => !!d); }
