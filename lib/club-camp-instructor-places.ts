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
import { instructorCampsByOrg, type PlaceLine, type PlaceSession } from './club-camp-staff';
import { tournamentToday } from './timezone';

/** Where an instructor's sessions live. Signed in; never public, never cached. */
export const instructorPath = (orgSlug: string) => `/${encodeURIComponent(orgSlug)}/instructor`;

/** One club where this person instructs: the card Today's "Your places" draws. */
export interface InstructorPlace { orgName: string; orgSlug: string; camps: string[] }

export async function readInstructorPlaces(userId: string, now = new Date()): Promise<InstructorPlace[]> {
  if (!campsOpen()) return [];
  const lines = await fetchAll<PlaceLine>((a, b) => supabaseAdmin.from('club_camp_staff')
    .select('id, org_id, club_events(name, cancelled_at)')
    .eq('user_id', userId).eq('kind', 'instructor').not('accepted_at', 'is', null).is('removed_at', null)
    .order('id').range(a, b));
  if (lines.length === 0) return [];
  const sessions = await fetchAllIn<PlaceSession>(lines.map(l => l.id), (ids, a, b) => supabaseAdmin.from('club_camp_staff_sessions')
    .select('staff_id, club_event_sessions(days, cancelled_at)').in('staff_id', ids).order('staff_id').order('session_id').range(a, b));
  const campsByOrg = instructorCampsByOrg(lines, sessions, tournamentToday(now));
  if (campsByOrg.size === 0) return [];
  const { data: orgs, error } = await supabaseAdmin.from('organizations').select('id, slug, name').in('id', [...campsByOrg.keys()]);
  if (error) throw error;
  return (orgs ?? []).filter(o => o.slug).map(o => ({ orgName: o.name ?? o.slug, orgSlug: o.slug, camps: campsByOrg.get(o.id) ?? [] }));
}
