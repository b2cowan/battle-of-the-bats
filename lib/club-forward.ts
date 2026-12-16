import 'server-only';
import { headers } from 'next/headers';
import { permanentRedirect } from 'next/navigation';
import { isAppShellUserAgent } from './app-shell';
import { clubHosts } from './club-host';
import { usesOwnAddress } from './club-domain';
import { isOwnHost } from './own-hosts';
import { hasSupabaseSessionCookie } from './supabase-server';
import { requestHost } from './request-host';

/**
 * THE OLD ADDRESS FORWARDS TO THE CLUB'S OWN (Club Tier Stage 4e, ruling 4 and ask 7): a visitor who opens
 * `fieldlogichq.ca/lakeshore-lynx/teams` for a club that has its own address handed out is sent, permanently, to
 * `https://www.lakeshorelynx.ca/teams`, so posters and old links keep working and search moves over.
 *
 * ⚖ Everyone EXCEPT a signed-in visitor (ask 7): a signed-in family follows teams, gets alerts and sees My team on the
 * FieldLogicHQ copy, and none of that exists on the club's own host (cookies are host-only). They stay, with all their pieces.
 * "Signed in" here is the presence of a session cookie: a public page does no session read, and an expired cookie only means
 * the visitor stays on the old address, which still works.
 * ⚖ While the club's address is broken (`not_working`), `usesOwnAddress` is false, so nothing forwards: the old address is the
 * one that works, and a forward would send every old poster to an error.
 *
 * It is a page-level call, not the proxy's: www's public pages must not start paying for the proxy, and the page is the only
 * place that knows its own path. Call it first thing in a public club page, before anything is read for the page. A club
 * without its own address costs one in-memory lookup (the host cache is read at most every few minutes per server).
 *
 * `path` is the page's path WITHOUT the club's name (`'/teams/13u-aa'`, `''` for the club's home).
 *
 * `query`: what the forward must carry. A pay page passes Stripe's return (`?paid=`, `?left=`): dropped, a payer coming back
 * saw neither "confirming your payment" nor "you left before paying" (B-5, owner 2026-11-25).
 */
export async function forwardToOwnAddress(orgSlug: string, path: string, query?: Record<string, string | undefined>): Promise<void> {
  if (!isOwnHost(await requestHost())) return; // already on the club's own address
  const club = await clubHosts.forSlug(orgSlug);
  if (!club || club === 'unavailable' || !usesOwnAddress(club.status)) return;
  if (await hasSupabaseSessionCookie()) return; // a signed-in visitor stays
  // The store app stays too (One app, Android session 3): it can only ever hold our main address (a club's address cannot be
  // verified for an app, plan §9), so a forward would throw the person out of the app into the phone's browser, a payer
  // coming back from Stripe included. Not a search or access matter: crawlers and browsers never carry the marker.
  if (isAppShellUserAgent((await headers()).get('user-agent'))) return;
  const kept = new URLSearchParams(Object.entries(query ?? {}).filter((e): e is [string, string] => typeof e[1] === 'string')).toString();
  permanentRedirect(`https://${club.host}${path || '/'}${kept ? `?${kept}` : ''}`);
}
