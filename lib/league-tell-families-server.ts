import 'server-only';
import { getLeagueSeasons } from './db';
import { clubWindowKinds, memberPlaceFacts } from './club-communications-place';
import { canHouseLeague } from './house-league-access';
import { clubWallClock, registrationState, takesSignups } from './league-registration-state';
import { emailedSince, registrationOpenedInstant, showsTellFamilies, type TellFamilies, type TellFamiliesCardFacts } from './league-tell-families';
import { planCarriesModule } from './module-entitlements';
import { clubOwnerName } from './not-yours-server';
import { isPublicClubSiteOpen } from './public-club-access';
import { supabaseAdmin } from './supabase-admin';
import { orgDayKey, orgTimeZone } from './timezone';
import type { AuthContextWithRole } from './api-auth';
import type { LeagueSeason } from './types';

/**
 * TELL FAMILIES IT'S OPEN — the reads (⚖ Club seats Stage 4, ruling 10; the rules and words are lib/league-tell-families.ts).
 * Both read one date from the family log and nothing else: no subject, no count, no name (legal MUST 12).
 */

/** When the latest email to EVERY family went out (one that reached nobody isn't one), or null. Throws on a failed read. */
async function latestEveryFamilyEmail(orgId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.from('family_email_sends').select('sent_at')
    .eq('org_id', orgId).eq('audience_kind', 'every').is('season_id', null).gt('reached_count', 0)
    .order('sent_at', { ascending: false }).limit(1);
  if (error) throw error;
  return data?.[0]?.sent_at ?? null;
}

/** The season Overview's card, or null while registration isn't open. The caller has asked the house league gate. */
export async function readTellFamilies(ctx: AuthContextWithRole, season: LeagueSeason): Promise<TellFamilies | null> {
  const { org } = ctx;
  const zone = orgTimeZone(org);
  const nowWall = clubWallClock(undefined, zone);
  if (!showsTellFamilies(season, nowWall)) return null;
  const [sentAt, ownerName] = await Promise.all([latestEveryFamilyEmail(org.id), clubOwnerName(org.id)]);
  return {
    siteOn: isPublicClubSiteOpen(org),
    opensOn: registrationState(season, nowWall) === 'opensAhead' ? season.registrationOpenAt!.slice(0, 10) : null,
    emailedOn: emailedSince(sentAt, registrationOpenedInstant(season, zone)) ? orgDayKey(sentAt!, zone) : null,
    canEmail: clubWindowKinds(memberPlaceFacts(ctx, org)) !== null,
    ownerName,
  };
}

/** Who gets the Overview card: someone who may email every family by the Website and announcements switch and can't open a
 *  season, whose own card would tell them (ruling 10). */
export const tellsFamiliesFromOverview = (ctx: AuthContextWithRole): boolean =>
  planCarriesModule(ctx.org, 'module_house_league') && !canHouseLeague(ctx, ctx.org, 'read') && clubWindowKinds(memberPlaceFacts(ctx, ctx.org)) === 'every';

/** The seasons taking sign-ups now that no every-family email has followed, or null when there are none. Public facts only (legal MUST 13). */
export async function readTellFamiliesCard(org: AuthContextWithRole['org']): Promise<TellFamiliesCardFacts | null> {
  // The site off: families can't sign up, so there is nothing to tell them (and the switch is the owner's).
  if (!isPublicClubSiteOpen(org)) return null;
  const zone = orgTimeZone(org);
  const nowWall = clubWallClock(undefined, zone);
  const open = (await getLeagueSeasons(org.id, { strict: true })).filter(s => takesSignups(s, nowWall));
  if (open.length === 0) return null;
  const sentAt = await latestEveryFamilyEmail(org.id);
  const seasons = open.filter(s => !emailedSince(sentAt, registrationOpenedInstant(s, zone)))
    .map(s => ({ name: s.name, closesOn: s.registrationCloseAt?.slice(0, 10) ?? null }));
  return seasons.length ? { seasons, ownerName: await clubOwnerName(org.id) } : null;
}
