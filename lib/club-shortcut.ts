import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { getOrganizationBySlug, getTournamentsByOrg } from './db';
import { orgLinks } from './org-links';
import { orgTimeZone, tournamentToday } from './timezone';
import { shortcutEnded } from './club-site-home';

/**
 * THE SHORTCUT ADDRESSES (Club Tier Stage 4a; Ask 9 ruled 2026-10-19) — `/{org}/teams`, `/news`, `/results`, `/rules`,
 * `/schedule`, `/standings`, `/register`. They began as short links into the club's running tournament, and printed
 * links and QR codes still rely on them, so they keep forwarding there. With no tournament running they used to go
 * SILENTLY to the club home (and `/teams` showed a tournament's visiting teams as "the club's teams", S4-07); now they
 * are the club's "not found" — the refusal when its site is closed, "not found" inside the club when it is open.
 * Since Club Website Stage 4C `/news` is the club's News page wherever the plan carries the public site (N4), and the
 * forward stops once the tournament's last day has passed (`shortcutEnded`, owner 2026-12-02).
 *
 * Tournament pages are not gated by the site switch (BUSINESS_DECISIONS 2026-07-22), so the forward does not ask the
 * club rule; the "not found" face reads the club's site state itself (`app/[orgSlug]/not-found.tsx`). `/teams` follows
 * this rule until Stage 4b makes it the club's Teams page.
 */
export type ClubShortcut = 'teams' | 'news' | 'results' | 'rules' | 'schedule' | 'standings' | 'register';

/** The whole page for one shortcut address: `export default clubShortcutPage('news');`. */
export function clubShortcutPage(shortcut: ClubShortcut) {
  return async function ClubShortcutPage({ params }: { params: Promise<{ orgSlug: string }> }) {
    return forwardClubShortcut((await params).orgSlug, shortcut);
  };
}

export async function forwardClubShortcut(orgSlug: string, shortcut: ClubShortcut): Promise<never> {
  // `/results` goes straight to the tournament's Results & Standings page (its own /results address only forwards there).
  await forwardToRunningTournament(orgSlug, shortcut === 'results' ? 'standings' : shortcut);
  notFound();
}

/**
 * Redirect to `path` inside the club's running tournament, if one runs; otherwise return and let the caller decide.
 * ⚖ "Running" is the organizer's mark AND not past its last day (owner 2026-12-02, Club Website Stage 4C): a printed schedule
 * QR code still works before day one and during the event, but a tournament left marked running after it ended no longer
 * catches the club's short addresses. (`/news` is the club's own page and reads dates only, N4.)
 */
export async function forwardToRunningTournament(orgSlug: string, path: string): Promise<void> {
  const org = await getOrganizationBySlug(orgSlug);
  // The first one marked running that has not ended: an old one left marked running must not hide a tournament running now.
  const today = tournamentToday(undefined, orgTimeZone(org));
  const active = org ? (await getTournamentsByOrg(org.id)).find(t => t.status === 'active' && !shortcutEnded(t, today)) ?? null : null;
  if (!active?.slug) return;
  // Spelled for the address the visitor is on (a club's own address has no club name in its paths).
  redirect((await orgLinks(orgSlug))(`/${active.slug}/${path}`));
}
