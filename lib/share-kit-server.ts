import 'server-only';
import { NextResponse } from 'next/server';
import { getDivisionsForSeason } from './db';
import { FixedWindowRateLimiter } from './rate-limit';
import { isPublicClubSiteOpen, publicClubRefusal } from './public-club-access';
import { hasModuleEntitlement } from './module-entitlements';
import { clubHomeOrigin } from './club-host';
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
import { cachedLogoDataUrl } from './export/resolve-pdf-settings';
import { rulesQrDataUrl } from './export/rules-qr';
import { buildSharePosterDoc, planSharePoster, type PosterLogos } from './share-kit-poster';
import {
  kitPosterFileName, kitRefusal, posterDay, seasonKitWords, tryoutKitWords,
  type ShareKitAnswer, type ShareKitRefusal, type ShareKitReply, type ShareKitSponsor, type ShareKitWords,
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
  const home = await clubHomeOrigin(org.slug, canonicalAppOrigin());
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
  const r = publicClubRefusal(org, page);
  if (r === 'site-closed' || r === 'no-club') return 'offline';
  if (r === 'not-in-plan') return 'notInPlan';
  return null;
}

/** The season's own sponsors (q5 = B): the places on its age groups the schedule and standings pages show, in age-group
 *  order, each once (the words keep the first three). A failed read prints no foot rather than no poster. */
async function seasonSponsors(orgId: string, divisionIds: readonly string[]): Promise<ShareKitSponsor[]> {
  const by = await divisionSponsorsFor(orgId, divisionIds).catch(() => ({} as Awaited<ReturnType<typeof divisionSponsorsFor>>));
  const once = new Map(divisionIds.flatMap(id => by[id] ?? []).map(s => [s.id, s] as const));
  return [...once.values()].map(s => ({ name: s.name, logoUrl: s.logoUrl ?? null }));
}

/** Does the page's own "Email me" reader offer it right now? Only asked while the page is not open yet. */
function emailOfferedOn(state: 'open' | 'soon', read: () => Promise<unknown>): Promise<boolean> {
  return state === 'soon' ? read().then(Boolean, () => false) : Promise.resolve(false);
}

/** A house league season's kit, or why it has none. */
export async function seasonShareKit(org: Organization, season: LeagueSeason): Promise<ShareKitAnswer> {
  const identity = season.name; // read first: the public-season guard narrows `season` to never when it fails
  const refused = pageRefusal(org, 'league');
  if (refused) return kitRefusal(refused, identity);
  if (!isPublicLeagueSeason(season)) return kitRefusal('draft', identity);
  const reg = registrationState(season);
  if (reg !== 'open' && reg !== 'opensAhead') return kitRefusal('closed', identity);
  const state = reg === 'open' ? 'open' as const : 'soon' as const;

  const today = tournamentToday();
  const [divisions, emailOffered, where] = await Promise.all([
    getDivisionsForSeason(season.id),
    emailOfferedOn(state, () => seasonOpeningPage(org.slug, season.slug)),
    addressesFor(org, `/league/${season.slug}`),
  ]);
  // The page's own early-bird words, the date with its weekday (paper outlives the week it went up).
  const offer = promotesEarlyBird(season) ? earlyBirdOffer(divisions, season, today) : null;
  const sponsors = await seasonSponsors(org.id, divisions.map(d => d.id));
  return {
    ok: true,
    words: seasonKitWords({
      ...lookOf(org), ...where,
      clubName: org.name,
      state,
      season,
      earlyBird: offer ? `${saveWords(offer)} through ${posterDay(offer.until)}` : null,
      emailOffered,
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
  if (!season) return kitRefusal('noSeason', identity);
  if (standing.upcoming.length === 0) return kitRefusal(standing.heldDays.length > 0 ? 'over' : 'noDays', identity);
  const state = standing.state === 'open' ? 'open' as const : 'soon' as const;

  const [emailOffered, where] = await Promise.all([
    emailOfferedOn(state, () => tryoutOpeningPage(org.slug, team.slug)),
    // The page's own path as an own web address spells it (no club name): addressesFor puts the club's home in front.
    addressesFor(org, publicTryoutHref(org.slug, team.slug, { ownHost: true })),
  ]);
  return {
    ok: true,
    words: tryoutKitWords({
      ...lookOf(org), ...where,
      clubName: org.name,
      state,
      teamName: resolved.team.name,
      season,
      days: standing.upcoming.map(d => orgDayKey(d.startsAt)),
      place: sharedPlace(standing.upcoming),
      emailOffered,
    }),
  };
}

// ── The three routes' one answer ────────────────────────────────────────────────────────────────

/** A file is heavier than a page: each signed-in person makes at most 20 posters a minute, and everyone 300. */
const perPerson = new FixedWindowRateLimiter(60_000, 20);
const everyone = new FixedWindowRateLimiter(60_000, 300);

/**
 * `GET …/share-kit` → the words (or the refusal and its reason) for the window, with the poster's own layout so the window's
 * preview draws exactly what prints; `?format=pdf` → the poster file, or a 409 with the reason when there is none. The
 * caller has already decided this person may change the season or the tryouts.
 */
export async function shareKitResponse(req: Request, personId: string, read: () => Promise<ShareKitAnswer>): Promise<Response> {
  const pdf = new URL(req.url).searchParams.get('format') === 'pdf';
  if (pdf && (!perPerson.take(personId) || !everyone.take('all'))) {
    return NextResponse.json({ error: 'Too many posters at once. Try again in a minute.' }, { status: 429, headers: { 'Retry-After': '60' } });
  }
  if (!pdf) {
    // jsPDF (to measure the poster's words) loads while the page is read. The logos are fetched as the PDF fetches them
    // (cached), so a logo that won't print shows in the preview as the tile or the name the printed poster has.
    const jspdf = import('jspdf');
    jspdf.catch(() => { /* awaited below only when there are words; a refusal never needs it */ });
    const answer = await read();
    if (!answer.ok) return NextResponse.json(answer satisfies ShareKitReply, { headers: { 'Cache-Control': 'no-store' } });
    // A preview that cannot be drawn leaves its frame blank; the words, the picture and the download still come.
    const poster = await Promise.all([jspdf, posterLogos(answer.words)])
      .then(([{ default: jsPDF }, logos]) => planSharePoster(jsPDF, answer.words, logos))
      .catch(() => null);
    const body: ShareKitReply = { ...answer, poster };
    return NextResponse.json(body, { headers: { 'Cache-Control': 'no-store' } });
  }
  const answer = await read();
  if (!answer.ok) return NextResponse.json({ error: answer.reason, refusal: answer.refusal }, { status: 409 });
  return sharePosterResponse(answer.words);
}

/** The logos the poster draws, fetched once (cached) for the preview and the file alike. */
async function posterLogos(words: ShareKitWords): Promise<PosterLogos> {
  const [logoDataUrl, sponsorLogos] = await Promise.all([
    words.logoUrl ? cachedLogoDataUrl(words.logoUrl) : null,
    Promise.all(words.sponsors.map(s => (s.logoUrl ? cachedLogoDataUrl(s.logoUrl) : null))),
  ]);
  return { logoDataUrl, sponsorLogos };
}

// ── The poster file ─────────────────────────────────────────────────────────────────────────────

/** The poster as a PDF response (US letter). The words were already read by the caller, behind its own gate. */
async function sharePosterResponse(words: ShareKitWords): Promise<Response> {
  const [logos, qr, { default: jsPDF }] = await Promise.all([posterLogos(words), rulesQrDataUrl(words.pageUrl), import('jspdf')]);
  // A poster that says "scan" over a blank square is worse than none: say so and let them try again.
  if (!qr) return NextResponse.json({ error: 'The scan code could not be made for this page’s address, so there is no poster to download.' }, { status: 503 });
  const doc = buildSharePosterDoc(jsPDF, words, { ...logos, qrDataUrl: qr });
  const bytes = doc.output('arraybuffer') as ArrayBuffer;
  return new Response(bytes, {
    status: 200,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${kitPosterFileName(words)}"`,
    },
  });
}
