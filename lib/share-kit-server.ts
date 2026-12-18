import 'server-only';
import { NextResponse } from 'next/server';
import { getDivisionsForSeason } from './db';
import { FixedWindowRateLimiter } from './rate-limit';
import { isPublicClubSiteOpen, publicClubRefusal, type PublicClubRefusal } from './public-club-access';
import { hasModuleEntitlement } from './module-entitlements';
import { clubHosts } from './club-host';
import { canonicalAppOrigin } from './app-origin';
import { isPublicLeagueSeason } from './league-game-changes-server';
import { promotesEarlyBird, registrationState } from './league-registration-state';
import { earlyBirdOffer } from './league-price';
import { saveWords } from './house-league-season';
import { divisionSponsorsFor } from './club-sponsorships-server';
import { resolvePublicTryout } from './public-tryout';
import { readTeamTryout } from './club-tryouts';
import { sharedPlace } from './tryout-season';
import { orgDayKey, tournamentToday } from './timezone';
import { seasonOpeningPage, tryoutOpeningPage } from './opening-email-server';
import { publicTryoutHref } from './public-tryout-links';
import { resolveTheme } from './themes';
import { deriveLogoDataUrl } from './export/resolve-pdf-settings';
import { rulesQrDataUrl } from './export/rules-qr';
import { buildSharePosterDoc } from './share-kit-poster';
import {
  kitRefusal, posterDay, seasonKitWords, tryoutKitWords,
  type ShareKitAnswer, type ShareKitRefusal, type ShareKitSponsor, type ShareKitWords,
} from './share-kit';
import type { LeagueSeason, Organization, RepTeam } from './types';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE SHARE KIT, READ FROM THE PAGE THE CODE OPENS (Club Website Stage 9, Session 9C; words lib/share-kit.ts).
 *
 * The kit asks the SAME questions the public page asks, so a poster never exists for a page that would not open: the one
 * public rule (`publicClubRefusal`: the site's switch, the plan's module for that page, a standalone team's tryout page let
 * through, q2), the page's own state (`registrationState` / `readTeamTryout`), and the page's own "Email me" reader for the
 * scan line. On top: a Track P preview club gets no kit (its pages are marked previews, its files refused, as the rules PDF).
 *
 * Who may ask is the caller's question (the three routes): whoever can already change that season or those tryouts.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** The club's home and the page's exact address: its own web address while CONNECTED, else ours with the club's name. */
async function addressesFor(org: Organization, path: string): Promise<{ pageUrl: string; address: string }> {
  const host = await clubHosts.forSlug(org.slug).catch(() => 'unavailable' as const);
  const own = host && host !== 'unavailable' && host.status === 'connected' ? `https://${host.host}` : null;
  const home = own ?? `${canonicalAppOrigin().replace(/\/$/, '')}/${org.slug}`;
  // A club with no public site of its own (a standalone team, a plan without the site module) has no home to print: the
  // poster prints the page's own address instead, so the words under the code always open something.
  const hasHome = isPublicClubSiteOpen(org) && hasModuleEntitlement(org, 'module_public_site');
  const pageUrl = `${home}${path}`;
  return { pageUrl, address: (hasHome ? home : pageUrl).replace(/^https?:\/\//, '') };
}

function lookOf(org: Organization) {
  const theme = resolveTheme(org.themePreset, org.themePrimary, org.themeAccent);
  return { colour: theme.primary, accent: theme.accent, logoUrl: org.logoUrl?.trim() || null };
}

function pageRefusal(org: Organization, page: 'league' | 'teams'): ShareKitRefusal | null {
  if (org.isPreview) return 'preview';
  const r: PublicClubRefusal | null = publicClubRefusal(org, page);
  if (r === 'site-closed' || r === 'no-club') return 'offline';
  if (r === 'not-in-plan') return 'notInPlan';
  return null;
}

/** The season's own sponsors (q5 = B): the places on its age groups the schedule and standings pages show, in age-group
 *  order, each once, first three. A failed read prints no foot rather than no poster. */
async function seasonSponsors(orgId: string, divisionIds: readonly string[]): Promise<ShareKitSponsor[]> {
  const by: Awaited<ReturnType<typeof divisionSponsorsFor>> = await divisionSponsorsFor(orgId, divisionIds).catch(() => ({}));
  const out: ShareKitSponsor[] = [];
  const seen = new Set<string>();
  for (const id of divisionIds) {
    for (const s of by[id] ?? []) {
      if (seen.has(s.id)) continue;
      seen.add(s.id);
      out.push({ name: s.name, logoUrl: s.logoUrl ?? null });
    }
  }
  return out.slice(0, 3);
}

/** A house league season's kit, or why it has none. */
export async function seasonShareKit(org: Organization, season: LeagueSeason): Promise<ShareKitAnswer> {
  const identity = season.name; // read first: the public-season guard narrows `season` to never when it fails
  const refused = pageRefusal(org, 'league');
  if (refused) return kitRefusal(refused, identity);
  if (!isPublicLeagueSeason(season)) return kitRefusal('draft', identity);
  const reg = registrationState(season);
  if (reg !== 'open' && reg !== 'opensAhead') return kitRefusal('closed', season.name);
  const state = reg === 'open' ? 'open' as const : 'soon' as const;

  const today = tournamentToday();
  const divisions = await getDivisionsForSeason(season.id);
  // The page's own early-bird words, the date with its weekday (paper outlives the week it went up).
  const offer = promotesEarlyBird(season) ? earlyBirdOffer(divisions, season, today) : null;
  const [sponsors, opening, where] = await Promise.all([
    seasonSponsors(org.id, divisions.map(d => d.id)),
    state === 'soon' ? seasonOpeningPage(org.slug, season.slug).catch(() => null) : Promise.resolve(null),
    addressesFor(org, `/league/${season.slug}`),
  ]);
  return {
    ok: true,
    words: seasonKitWords({
      ...lookOf(org), ...where,
      clubName: org.name,
      state,
      season,
      earlyBird: offer ? `${saveWords(offer)} through ${posterDay(offer.until)}` : null,
      emailOffered: !!opening,
      sponsors,
    }),
  };
}

/** A team's tryout kit (its live season, as the public tryout page reads it), or why it has none. */
export async function tryoutShareKit(org: Organization, team: Pick<RepTeam, 'slug' | 'name'>): Promise<ShareKitAnswer> {
  const identity = `${team.name} tryouts`;
  const refused = pageRefusal(org, 'teams');
  if (refused) return kitRefusal(refused, identity);
  const resolved = await resolvePublicTryout(org.slug, team.slug);
  if (!resolved) return kitRefusal('notInPlan', identity);
  const today = tournamentToday();
  const { season, standing } = await readTeamTryout(resolved.team, resolved.seasons, today);
  if (!season) return kitRefusal('over', identity);
  if (standing.upcoming.length === 0) return kitRefusal(standing.heldDays.length > 0 ? 'over' : 'noDays', identity);
  const state = standing.state === 'open' ? 'open' as const : 'soon' as const;

  const [opening, where] = await Promise.all([
    state === 'soon' ? tryoutOpeningPage(org.slug, team.slug).catch(() => null) : Promise.resolve(null),
    // The page's own path as an own web address spells it (no club name): addressesFor puts the club's home in front.
    addressesFor(org, publicTryoutHref(org.slug, team.slug, { ownHost: true })),
  ]);
  const first = standing.upcoming[0];
  const last = standing.upcoming.at(-1)!;
  return {
    ok: true,
    words: tryoutKitWords({
      ...lookOf(org), ...where,
      clubName: org.name,
      state,
      teamName: resolved.team.name,
      season,
      firstDay: orgDayKey(first.startsAt),
      lastDay: orgDayKey(last.startsAt),
      place: sharedPlace(standing.upcoming),
      emailOffered: !!opening,
    }),
  };
}

// ── The three routes' one answer ────────────────────────────────────────────────────────────────

/** A file is heavier than a page: each signed-in person makes at most 20 posters a minute, and everyone 300. */
const perPerson = new FixedWindowRateLimiter(60_000, 20);
const everyone = new FixedWindowRateLimiter(60_000, 300);

/**
 * `GET …/share-kit` → the words (or the refusal and its reason) for the window; `?format=pdf` → the poster file, or a 409
 * with the reason when there is none. The caller has already decided this person may change the season or the tryouts.
 */
export async function shareKitResponse(req: Request, personId: string, read: () => Promise<ShareKitAnswer>): Promise<Response> {
  const pdf = new URL(req.url).searchParams.get('format') === 'pdf';
  if (pdf && (!perPerson.take(personId) || !everyone.take('all'))) {
    return NextResponse.json({ error: 'Too many posters at once. Try again in a minute.' }, { status: 429, headers: { 'Retry-After': '60' } });
  }
  const answer = await read();
  if (!pdf) return NextResponse.json(answer, { headers: { 'Cache-Control': 'no-store' } });
  if (!answer.ok) return NextResponse.json({ error: answer.reason, refusal: answer.refusal }, { status: 409 });
  return sharePosterResponse(answer.words);
}

// ── The poster file ─────────────────────────────────────────────────────────────────────────────

/** A logo as a PNG data URL, derived once per logo per server (sharp; jsPDF draws neither SVG nor webp). A failure is kept
 *  for a minute only, as the rules PDF keeps it. `deriveLogoDataUrl` never throws and fetches only our own storage. */
const LOGO_FAILURE_MS = 60_000;
const logoCache = new Map<string, Promise<string | null>>();
function logoDataUrl(url: string | null): Promise<string | null> {
  if (!url) return Promise.resolve(null);
  let hit = logoCache.get(url);
  if (!hit) {
    hit = deriveLogoDataUrl(url);
    logoCache.set(url, hit);
    const mine = hit;
    void mine.then(v => {
      if (v !== null) return;
      setTimeout(() => { if (logoCache.get(url) === mine) logoCache.delete(url); }, LOGO_FAILURE_MS).unref?.();
    });
    if (logoCache.size > 200) logoCache.delete(logoCache.keys().next().value!);
  }
  return hit;
}

/** The poster as a PDF response (US letter). The words were already read by the caller, behind its own gate. */
export async function sharePosterResponse(words: ShareKitWords): Promise<Response> {
  const [logo, qr, sponsorLogos, { default: jsPDF }] = await Promise.all([
    logoDataUrl(words.logoUrl),
    rulesQrDataUrl(words.pageUrl),
    Promise.all(words.sponsors.map(s => logoDataUrl(s.logoUrl))),
    import('jspdf'),
  ]);
  const doc = buildSharePosterDoc(jsPDF, words, { logoDataUrl: logo, qrDataUrl: qr, sponsorLogos });
  const bytes = doc.output('arraybuffer') as ArrayBuffer;
  const filename = `${words.fileStem}-poster.pdf`;
  return new Response(bytes, {
    status: 200,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
