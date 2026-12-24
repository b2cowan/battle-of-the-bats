import 'server-only';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { effectiveOrgFacts, effectiveStatuses } from '@/lib/entitlement-grants';
import type { DoorRow } from '@/lib/free-time';
import { getSportPack } from '@/lib/sports';
import { provinceName, isProvinceCode } from '@/lib/canadian-provinces';
import { orgTimeZone, tournamentToday } from '@/lib/timezone';
import { isOrgHomeRealDestination } from '@/lib/module-entitlements';
import type { Organization } from '@/lib/types';
import { clubTeamsAddress, publicClubRefusal, type PublicClubAccessOrg } from '@/lib/public-club-access';
import { readSearchableEventAddresses } from '@/lib/club-events-server';
import { readTryoutsForClubs } from '@/lib/club-tryouts';
import { clubSitemapPaths } from '@/lib/club-share';
import { isListedTryout } from '@/lib/tryout-season';

// Shared data layer for the public tournament discovery directory (/discover).
// Called by BOTH the public API route (client-driven filtering/pagination) and the
// server-rendered /discover page (SEO / first paint). server-only so the service-role
// client can never be bundled into the browser.

export const DIRECTORY_PAGE_SIZE = 24;
export const DIRECTORY_MAX_LIMIT = 48;
const SCAN_CEILING = 2000;

// Unified public search (Home search bar → /api/public/search). Min query length before we
// run a scan (a 1-char query is expensive and useless), and the per-type instant-result cap.
export const SEARCH_MIN_CHARS = 2;
export const SEARCH_RESULT_LIMIT = 8;

export type Timeframe = 'upcoming' | 'live' | 'completed';

export interface DirectoryItem {
  id: string;
  tournamentName: string;
  tournamentSlug: string;
  orgName: string;
  orgSlug: string;
  logoUrl: string | null;
  sport: string;
  sportLabel: string;
  startDate: string | null;
  endDate: string | null;
  status: string;
  timeframe: Timeframe;
  province: string | null;
  provinceName: string | null;
  divisionCount: number;
  teamCount: number;
  href: string;
}

export interface DirectoryFacets {
  sports: { id: string; label: string }[];
  provinces: { code: string; name: string }[];
}

export interface DirectoryResult {
  items: DirectoryItem[];
  total: number;
  hasMore: boolean;
  capped: boolean;
  facets: DirectoryFacets;
}

export interface DirectoryParams {
  q?: string;
  sport?: string;
  province?: string;
  timeframe?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  offset?: number;
}

// ── Unified search result shapes (Home: Tournaments / Organizations / Teams) ────
export interface OrgDirectoryResult {
  id: string;
  orgName: string;
  orgSlug: string;
  logoUrl: string | null;
  href: string;
}

export interface TeamDirectoryResult {
  id: string;
  teamName: string;
  tournamentName: string;
  tournamentSlug: string;
  orgName: string;
  orgSlug: string;
  logoUrl: string | null;
  href: string;
}

export type SearchEntityType = 'tournament' | 'org' | 'team';

export interface DirectorySearchResults {
  q: string;
  // `total` = full JS-match count for that type; `items` is capped at SEARCH_RESULT_LIMIT.
  // A `total` above `items.length` means the type was capped (surfaced in the UI, not hidden).
  tournaments: { items: DirectoryItem[]; total: number };
  organizations: { items: OrgDirectoryResult[]; total: number };
  teams: { items: TeamDirectoryResult[]; total: number };
}

/** Derive the fan-facing timeframe from db status + dates (YYYY-MM-DD strings sort lexically). */
export function computeTimeframe(status: string, startDate: string | null, endDate: string | null, today: string): Timeframe {
  if (status === 'completed') return 'completed';
  if (endDate && endDate < today) return 'completed';
  if (!startDate) return 'upcoming';        // undated → treat as upcoming
  if (startDate > today) return 'upcoming';
  if (!endDate || endDate >= today) return 'live';
  return 'completed';
}

/** Ids of orgs never listed: the canceled (their public pages are blocked, never link to them) and the preview clubs
 *  (Track P, T1: a preview is never in /discover, the scores page, search or a sitemap, whatever its tournament's
 *  listing switch says). Cancelled as the door reads it: a billing-status grant keeps a stored-cancelled club open while
 *  it runs (lib/entitlement-grants.ts). Throws on a failed read, so a list never runs without the previews left out. */
async function getUnlistedOrgIds(): Promise<string[]> {
  const [{ data, error }, { data: previews, error: previewError }] = await Promise.all([
    supabaseAdmin
      .from('organizations')
      .select('id, subscription_status')
      .eq('subscription_status', 'canceled'),
    supabaseAdmin.from('organizations').select('id').eq('is_preview', true),
  ]);
  if (error) throw error;
  if (previewError) throw previewError;
  const statusById = await effectiveStatuses(data ?? []);
  const canceled = (data ?? []).filter(o => statusById.get(o.id) === 'canceled').map(o => o.id);
  return [...canceled, ...((previews ?? []) as { id: string }[]).map(o => o.id)];
}

// Minimal fluent shape used to apply the shared filter — kept separate from the (deeply generic)
// supabase builder type so composing it never triggers TS's deep-instantiation guard.
interface ListedTournamentFilter {
  eq(column: string, value: string | boolean): ListedTournamentFilter;
  in(column: string, values: readonly string[]): ListedTournamentFilter;
  not(column: string, operator: string, value: string): ListedTournamentFilter;
}

/**
 * The single definition of "a publicly-listed tournament row": opted into the directory, in a
 * public status, and not owned by a canceled org. Every directory/search/sitemap query composes
 * this so the visibility rule can never drift between them. The unconstrained `T` preserves each
 * caller's own `.select()` row typing; the internal cast just borrows the fluent filter methods.
 */
function scopeListedTournaments<T>(query: T, canceledIds: string[]): T {
  let q = query as unknown as ListedTournamentFilter;
  q = q.eq('list_in_directory', true).in('status', ['active', 'completed']);
  if (canceledIds.length) q = q.not('org_id', 'in', `(${canceledIds.join(',')})`);
  return q as unknown as T;
}

export async function getDirectoryListings(
  params: DirectoryParams,
  // Search reuses this for its tournament channel but throws the facets away — let it skip that scan.
  opts: { includeFacets?: boolean } = {},
): Promise<DirectoryResult> {
  const includeFacets = opts.includeFacets ?? true;
  const limit  = Math.min(Math.max(params.limit ?? DIRECTORY_PAGE_SIZE, 1), DIRECTORY_MAX_LIMIT);
  const offset = Math.max(params.offset ?? 0, 0);

  const q = (params.q ?? '').trim().toLowerCase().slice(0, 80);
  const sportParam = (params.sport ?? '').trim().toLowerCase();
  const provinceParam = (params.province ?? '').trim().toUpperCase();
  const tfParam = (params.timeframe ?? 'current').trim().toLowerCase();
  const dateFrom = (params.dateFrom ?? '').trim();
  const dateTo   = (params.dateTo ?? '').trim();

  // The day each tournament's CLUB is on (not UTC), so timeframe bucketing doesn't roll over mid-evening in that club's
  // own zone: worked out once per zone below, from each club's own row.
  const todayInZone = new Map<string, string>();
  const todayOf = (zone: string) => {
    let day = todayInZone.get(zone);
    if (day === undefined) { day = tournamentToday(undefined, zone); todayInZone.set(zone, day); }
    return day;
  };

  const canceledIds = await getUnlistedOrgIds();

  // ── Facets (stable dropdown options): every opted-in + public tournament's sport/province,
  //    independent of the current sport/province/text/timeframe selection. Skipped for search. ──
  let facetRows: { sport: string; directory_province: string | null }[] = [];
  if (includeFacets) {
    const facetQuery = scopeListedTournaments(
      supabaseAdmin.from('tournaments').select('sport, directory_province'),
      canceledIds,
    );
    const { data, error: facetErr } = await facetQuery.limit(SCAN_CEILING);
    if (facetErr) throw facetErr;
    facetRows = data ?? [];
  }

  const sportIds = Array.from(new Set(facetRows.map(r => getSportPack(r.sport).id)));
  const sportFacets = sportIds
    .map(id => ({ id, label: getSportPack(id).label }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const provinceCodes = Array.from(
    new Set(facetRows.map(r => r.directory_province).filter((c): c is string => isProvinceCode(c))),
  );
  const provinceFacets = provinceCodes
    .map(code => ({ code, name: provinceName(code) ?? code }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const facets: DirectoryFacets = { sports: sportFacets, provinces: provinceFacets };

  // ── Hard-filtered fetch (SQL): opted-in + public + not-canceled, plus sport/province/date-range. ──
  let query = scopeListedTournaments(
    supabaseAdmin
      .from('tournaments')
      .select('id, name, slug, sport, status, start_date, end_date, directory_province, org_id, logo_url'),
    canceledIds,
  );
  if (sportParam) query = query.eq('sport', sportParam);
  if (provinceParam && isProvinceCode(provinceParam)) query = query.eq('directory_province', provinceParam);
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) query = query.gte('start_date', dateFrom);
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateTo))   query = query.lte('start_date', dateTo);

  const { data: rows, error: tErr } = await query.limit(SCAN_CEILING);
  if (tErr) throw tErr;

  const hardRows = rows ?? [];
  // No silent caps: surface + log when the scan ceiling is hit so missing rows aren't invisible.
  const capped = hardRows.length >= SCAN_CEILING || facetRows.length >= SCAN_CEILING;
  if (capped) console.warn(`[directory] scan ceiling ${SCAN_CEILING} reached — directory results may be incomplete.`);
  if (hardRows.length === 0) {
    return { items: [], total: 0, hasMore: false, capped, facets };
  }

  // Resolve org display info (and confirm the org is live — drops any row whose org vanished).
  const orgIds = Array.from(new Set(hardRows.map(r => r.org_id)));
  const { data: orgRows, error: orgErr } = await supabaseAdmin
    .from('organizations')
    .select('id, name, slug, logo_url, time_zone')
    .in('id', orgIds);
  if (orgErr) throw orgErr;
  const orgMap = new Map((orgRows ?? []).map(o => [o.id, o]));

  // Enrich + JS filters (text search + timeframe) — keeps user text out of any SQL filter string.
  const tfFilter: Timeframe | 'all' | 'current' =
    tfParam === 'upcoming' || tfParam === 'live' || tfParam === 'completed' ? tfParam
    : tfParam === 'all' ? 'all'
    : 'current'; // default → upcoming + live (handled below)

  let enriched = hardRows
    .map(r => {
      const org = orgMap.get(r.org_id);
      if (!org) return null; // org missing → would be a dead link
      const timeframe = computeTimeframe(r.status, r.start_date, r.end_date, todayOf(orgTimeZone({ timeZone: org.time_zone as string | null })));
      return {
        id: r.id,
        tournamentName: r.name as string,
        tournamentSlug: r.slug as string,
        orgName: org.name as string,
        orgSlug: org.slug as string,
        // Prefer the tournament's own event logo (matches the rest of the app, where
        // tournaments.logo_url overrides the org logo); fall back to the org logo, then
        // the client renders a lettered monogram when both are null.
        logoUrl: ((r.logo_url ?? org.logo_url) ?? null) as string | null,
        sport: getSportPack(r.sport).id,
        sportLabel: getSportPack(r.sport).label,
        startDate: r.start_date as string | null,
        endDate: r.end_date as string | null,
        status: r.status as string,
        timeframe,
        province: (r.directory_province ?? null) as string | null,
        provinceName: provinceName(r.directory_province),
        href: `/${org.slug}/${r.slug}`,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (q) {
    enriched = enriched.filter(
      t => t.tournamentName.toLowerCase().includes(q) || t.orgName.toLowerCase().includes(q),
    );
  }
  if (tfFilter === 'current') {
    enriched = enriched.filter(t => t.timeframe !== 'completed');
  } else if (tfFilter !== 'all') {
    enriched = enriched.filter(t => t.timeframe === tfFilter);
  }

  // Sort: completed view = most-recent first; everything else = soonest first.
  const completedView = tfFilter === 'completed';
  enriched.sort((a, b) => {
    const av = a.startDate ?? (completedView ? '0000-00-00' : '9999-12-31');
    const bv = b.startDate ?? (completedView ? '0000-00-00' : '9999-12-31');
    return completedView ? bv.localeCompare(av) : av.localeCompare(bv);
  });

  const total = enriched.length;
  const page = enriched.slice(offset, offset + limit);
  const hasMore = offset + limit < total;

  // Division/team counts only for the page in view (bounds the count queries to `limit` rows).
  const pageIds = page.map(t => t.id);
  let divisionCount: Record<string, number> = {};
  let teamCount: Record<string, number> = {};
  if (pageIds.length) {
    const [{ data: divRows, error: dErr }, { data: teamRows, error: teErr }] = await Promise.all([
      supabaseAdmin.from('divisions').select('tournament_id').in('tournament_id', pageIds),
      supabaseAdmin.from('teams').select('tournament_id').in('tournament_id', pageIds).eq('status', 'accepted'),
    ]);
    if (dErr) throw dErr;
    if (teErr) throw teErr;
    divisionCount = (divRows ?? []).reduce<Record<string, number>>((m, r) => { m[r.tournament_id] = (m[r.tournament_id] ?? 0) + 1; return m; }, {});
    teamCount = (teamRows ?? []).reduce<Record<string, number>>((m, r) => { m[r.tournament_id] = (m[r.tournament_id] ?? 0) + 1; return m; }, {});
  }

  const items: DirectoryItem[] = page.map(t => ({
    ...t,
    divisionCount: divisionCount[t.id] ?? 0,
    teamCount: teamCount[t.id] ?? 0,
  }));

  return { items, total, hasMore, capped, facets };
}

/**
 * Every opted-in, publicly-visible, non-canceled tournament URL — for the sitemap.
 * Lean (no filters/pagination/counts): just enough to enumerate crawlable pages.
 */
export async function getDirectorySitemapEntries(): Promise<{ href: string; lastModified?: string }[]> {
  const canceledIds = await getUnlistedOrgIds();

  const query = scopeListedTournaments(
    supabaseAdmin.from('tournaments').select('slug, org_id, created_at'),
    canceledIds,
  );
  const { data: rows, error } = await query.limit(SCAN_CEILING);
  if (error) throw error;
  const tournaments = rows ?? [];
  if (!tournaments.length) return [];

  const orgIds = Array.from(new Set(tournaments.map(r => r.org_id)));
  const { data: orgRows, error: orgErr } = await supabaseAdmin
    .from('organizations')
    .select('id, slug')
    .in('id', orgIds);
  if (orgErr) throw orgErr;
  const orgSlug = new Map((orgRows ?? []).map(o => [o.id, o.slug]));

  const out: { href: string; lastModified?: string }[] = [];
  for (const t of tournaments) {
    const slug = orgSlug.get(t.org_id);
    if (!slug) continue; // org vanished → skip (would be a dead URL)
    out.push({
      href: `/${slug}/${t.slug}`,
      ...(t.created_at ? { lastModified: String(t.created_at) } : {}),
    });
  }
  return out;
}


// ────────────────────────────────────────────────────────────────────────────────
// Unified public search — Organizations & Teams
//
// Both mirror getDirectoryListings' posture: a SQL hard-filter narrows to publicly-
// reachable rows, then the user's text is matched in JS (never interpolated into a SQL
// filter string — the project-wide "keep user text out of SQL" rule). Anonymous/public:
// no auth, no PII (org/team NAME + event only — never coach email, roster, or contacts).
// ────────────────────────────────────────────────────────────────────────────────

/** Case-insensitive substring, then prefix-matches-first ranking helper. */
// Match a row when the needle is a substring of ANY of its `fields` (each matched independently
// so a query can never bridge two fields across a join char); rank prefix-matches on the first
// field ahead of the rest, then alphabetically. Lowercases each field once.
function rankByNeedle<T>(rows: T[], fields: (r: T) => string[], needle: string): T[] {
  return rows
    .map(r => ({ r, fs: fields(r).map(f => f.toLowerCase()) }))
    .filter(x => x.fs.some(f => f.includes(needle)))
    .sort((a, b) => {
      const ap = a.fs[0].startsWith(needle) ? 0 : 1;
      const bp = b.fs[0].startsWith(needle) ? 0 : 1;
      return ap - bp || a.fs[0].localeCompare(b.fs[0]);
    })
    .map(x => x.r);
}

/**
 * THE org-follow / org-search eligibility predicate, applied in ONE place so the "is this a
 * real, publicly-reachable org?" rule can never drift between Home search (searchOrgsForDirectory),
 * a Phase-6 org follow write (resolveFollowableOrgBySlug), and the followed-org resolver
 * (resolveFollowableOrgsByIds). Reuses the existing organizations.is_discoverable flag
 * (owner-settled 2026-07-18 — the fan-visibility gate is the SAME switch as the coach→org link
 * picker) plus is_public + isNormalLinkableOrg's exclusions (team-workspace shadow orgs, the
 * `team` plan, canceled subs). A row that survives this always resolves to a live `/{orgSlug}`.
 */
// Minimal fluent shape used to apply the shared filter — kept separate from the (deeply generic)
// supabase builder type so composing it never triggers TS's deep-instantiation guard. Mirrors the
// ListedTournamentFilter convention above.
interface FollowableOrgFilter {
  eq(column: string, value: string | boolean): FollowableOrgFilter;
  neq(column: string, value: string): FollowableOrgFilter;
}

/** The predicate itself, applied to any column selection — so the "real, publicly-reachable org"
 *  rule is stated ONCE while callers pick the columns they need (search wants display fields, the
 *  Stage E.4 sitemap wants entitlement fields). */
function scopeFollowableOrgs<T>(query: T): T {
  let q = query as unknown as FollowableOrgFilter;
  q = q
    .eq('is_discoverable', true)
    .eq('is_public', true)
    .neq('account_kind', 'team_workspace')
    .neq('plan_id', 'team')
    .neq('subscription_status', 'canceled')
    // A preview club (Track P, T1) is never followable, searchable or in a sitemap, whatever is stored.
    .eq('is_preview', false);
  return q as unknown as T;
}

function followableOrgQuery() {
  return scopeFollowableOrgs(
    supabaseAdmin.from('organizations').select('id, name, slug, logo_url'),
  );
}

/**
 * Every org whose PUBLIC HOME PAGE is worth crawling (Nav Unification Stage E.4).
 *
 * Org pages were absent from the sitemap entirely, so a club's own hub — the page their families
 * are sent to — was unfindable in search while their event pages were indexed.
 *
 * TWO gates, and both matter:
 *  • the org must be publicly reachable at all (the shared follow/search eligibility predicate, so
 *    a searchable org and a crawlable org are the same set);
 *  • `/{orgSlug}` must be a REAL destination — `isOrgHomeRealDestination`, the ONE statement of
 *    that rule (lib/module-entitlements), shared with the event chrome's org link. Without it the
 *    sitemap would hand crawlers a page that redirects into a lone event (a loop) or renders the
 *    platform "hasn't set up their public site yet" placeholder. Never restate the rule here.
 */
export async function getOrgSitemapEntries(): Promise<{ href: string }[]> {
  const { data: orgRows, error } = await scopeFollowableOrgs(
    supabaseAdmin
      .from('organizations')
      .select('id, slug, is_public, plan_id, subscription_status, enabled_addons'),
  ).limit(SCAN_CEILING);
  if (error) throw error;
  const orgs = orgRows ?? [];
  if (orgs.length >= SCAN_CEILING) {
    console.warn(`[sitemap] org scan hit the ${SCAN_CEILING} ceiling — some org pages omitted`);
  }
  if (!orgs.length) return [];

  // `is_public` rides along because isOrgHomeRealDestination now owns that half of the rule
  // (2026-08-01, audit D1) instead of each caller re-stating it. Behaviour here is UNCHANGED:
  // scopeFollowableOrgs already filters `.eq('is_public', true)`, so every row reaching this
  // point answers `true` — the field is threaded so the shared predicate can be the one that
  // says so, not so this file starts filtering differently.
  // The door's answer (free time included): a club on free Club time has its Club pages crawled while it runs.
  const factsById = await effectiveOrgFacts(orgs as DoorRow[]);
  const entitlementOf = (o: (typeof orgs)[number]) => {
    const f = factsById.get(o.id)!;
    return {
      isPublic: o.is_public === true,
      planId: f.planId,
      subscriptionStatus: f.subscriptionStatus,
      enabledAddons: f.enabledAddons,
    };
  };

  // Drop rows whose entitlements can't be resolved at all, ONCE, before either pass below. The
  // lookup indexes PLAN_CONFIG by the row's plan_id, so a single row carrying an unrecognized plan
  // would otherwise throw and cost EVERY org its sitemap entry — the caller's fail-quiet wrapper
  // can only drop the whole batch. One bad row should cost one URL.
  const usable = orgs.filter(o => {
    try {
      isOrgHomeRealDestination(entitlementOf(o), 0);
      return true;
    } catch {
      console.warn(`[sitemap] skipped org ${o.slug} — entitlements could not be resolved`);
      return false;
    }
  });

  // An org owning the public-site module is a real destination REGARDLESS of event count, so its
  // answer needs no count at all. Splitting first means the count query only carries the orgs whose
  // answer actually depends on it — which on the paid tiers is the minority — keeping the `.in()`
  // filter (a URL-encoded id list) far below any practical length limit.
  const needsCount = usable.filter(o => !isOrgHomeRealDestination(entitlementOf(o), 0));

  const activeByOrg = new Map<string, number>();
  if (needsCount.length) {
    const { data: activeRows, error: countErr } = await supabaseAdmin
      .from('tournaments')
      .select('org_id')
      .eq('status', 'active')
      .in('org_id', needsCount.map(o => o.id))
      .limit(SCAN_CEILING);
    if (countErr) throw countErr;
    const rows = activeRows ?? [];
    // A truncated count would UNDERCOUNT and silently drop a real destination from the sitemap, so
    // say so rather than shipping a quietly incomplete file (matches this file's other scans).
    if (rows.length >= SCAN_CEILING) {
      console.warn(`[sitemap] active-tournament scan hit the ${SCAN_CEILING} ceiling — org counts may undercount`);
    }
    for (const row of rows) {
      activeByOrg.set(row.org_id, (activeByOrg.get(row.org_id) ?? 0) + 1);
    }
  }

  return usable
    .filter(o => isOrgHomeRealDestination(entitlementOf(o), activeByOrg.get(o.id) ?? 0))
    .map(o => ({ href: `/${o.slug}` }));
}

/**
 * A club's own pages beyond its home (Club Tier Stage 4b-2b, Ask 7A, F02): its Teams page and each listed team, each open
 * tryout, and its Tryouts page while it has a tryout to show — for every org the home scan would list whose plan carries
 * the Teams page (`clubTeamsAddress`, the page's own question). The clubs' tryouts are read in batches, never one set of
 * reads per club, and decided by the same rule the Tryouts page uses, so the sitemap and the pages cannot disagree.
 */
export async function getClubPageSitemapEntries(): Promise<{ href: string }[]> {
  const { data: orgRows, error } = await scopeFollowableOrgs(
    supabaseAdmin
      .from('organizations')
      .select('id, slug, is_public, plan_id, subscription_status, enabled_addons, account_kind, time_zone'),
  ).limit(SCAN_CEILING);
  if (error) throw error;
  const factsById = await effectiveOrgFacts((orgRows ?? []) as DoorRow[]);
  const accessOf = (o: NonNullable<typeof orgRows>[number]): PublicClubAccessOrg => {
    const f = factsById.get(o.id)!;
    return {
      isPublic: o.is_public === true,
      planId: f.planId,
      subscriptionStatus: f.subscriptionStatus,
      enabledAddons: f.enabledAddons,
      accountKind: o.account_kind,
    } as PublicClubAccessOrg;
  };
  const asks = (o: NonNullable<typeof orgRows>[number], rule: (a: PublicClubAccessOrg) => boolean) => {
    try { return rule(accessOf(o)); } catch { return false; }
  };
  const clubs = (orgRows ?? []).filter(o => asks(o, a => clubTeamsAddress(a) === 'teams-page'));
  // Board Ready Stage 5 Part 3 ruling 4: each coming Everyone event's page, for every club whose page rule opens its events
  // (the plan's Events, the hold included) — the event page's own question, so the sitemap and the page cannot disagree.
  const eventClubs = (orgRows ?? []).filter(o => asks(o, a => publicClubRefusal(a, 'events') === null));
  if (!clubs.length && !eventClubs.length) return [];
  // Each club's own day: the clubs are grouped by zone, and each group is asked with ITS day.
  const zoneOf = (o: (typeof clubs)[number]) => orgTimeZone({ timeZone: o.time_zone as string | null });
  const zoneDays = new Map<string, string>();
  const todayOfZone = (zone: string) => {
    let day = zoneDays.get(zone);
    if (day === undefined) { day = tournamentToday(undefined, zone); zoneDays.set(zone, day); }
    return day;
  };
  const byZone = (list: typeof clubs) => {
    const groups = new Map<string, string[]>();
    for (const o of list) { const z = zoneOf(o); const ids = groups.get(z); if (ids) ids.push(o.id); else groups.set(z, [o.id]); }
    return groups;
  };
  const mergedByZone = async <V>(list: typeof clubs, read: (ids: string[], today: string, timeZone: string) => Promise<Map<string, V>>) => {
    const merged = new Map<string, V>();
    for (const part of await Promise.all([...byZone(list)].map(([zone, ids]) => read(ids, todayOfZone(zone), zone)))) {
      for (const [id, v] of part) merged.set(id, v);
    }
    return merged;
  };
  // Independent of the teams read below: started first, awaited with the tryouts.
  // A failed events read lists no events and never takes the club's other pages out of the sitemap with it.
  const eventsRead = mergedByZone(eventClubs, readSearchableEventAddresses).catch(() => new Map<string, string[]>());

  // In slices (an `.in()` list is a URL), each read to its end (the database answers at most 1000 rows at a time).
  const teamRows: { org_id: string; slug: string; name: string }[] = [];
  for (let i = 0; i < clubs.length; i += 100) {
    const ids = clubs.slice(i, i + 100).map(o => o.id);
    for (let from = 0; ; from += 1000) {
      const { data, error: teamErr } = await supabaseAdmin
        .from('rep_teams')
        .select('org_id, slug, name')
        .in('org_id', ids)
        .eq('is_archived', false)
        .order('id')
        .range(from, from + 999);
      if (teamErr) throw teamErr;
      teamRows.push(...(data ?? []));
      if ((data ?? []).length < 1000) break;
    }
  }

  const [tryoutsByClub, eventsByClub] = await Promise.all([mergedByZone(clubs, readTryoutsForClubs), eventsRead]);
  const teamsByClub = new Map<string, { slug: string; name: string }[]>();
  for (const t of teamRows) teamsByClub.set(t.org_id, [...(teamsByClub.get(t.org_id) ?? []), t]);
  // Each read holds only the clubs it was asked for, so one pass over both lists asks each its own.
  const listed = new Map([...clubs, ...eventClubs].map(o => [o.id, o]));
  return [...listed.values()].flatMap(o => {
    const tryouts = tryoutsByClub.get(o.id) ?? [];
    return clubSitemapPaths({
      orgSlug: o.slug,
      teamSlugs: (teamsByClub.get(o.id) ?? []).sort((a, b) => a.name.localeCompare(b.name, 'en-CA', { numeric: true })).map(t => t.slug),
      openTryoutSlugs: tryouts.filter(t => t.standing.state === 'open').map(t => t.slug),
      tryoutsPage: tryouts.some(t => isListedTryout(t.standing, todayOfZone(zoneOf(o)))),
      eventSlugs: eventsByClub.get(o.id) ?? [],
    });
  }).map(href => ({ href }));
}

/** In-memory mirror of followableOrgQuery's predicate — for a server component that ALREADY
 *  loaded the org (the `/{orgSlug}` page) and just needs to decide whether to render the hero
 *  Follow button, without a second query. Kept in step with followableOrgQuery above. */
export function isFollowableOrg(
  org: Pick<Organization, 'isDiscoverable' | 'isPublic' | 'accountKind' | 'planId' | 'subscriptionStatus'>,
): boolean {
  return org.isDiscoverable === true
    && org.isPublic === true
    && org.accountKind !== 'team_workspace'
    && org.planId !== 'team'
    && org.subscriptionStatus !== 'canceled';
}

/** One followable org resolved from its slug, or null when the org fails the eligibility
 *  predicate above — the Phase-6 gate before recording an org follow (a follow must never
 *  point at a dead `/{orgSlug}`). Mirrors teamBelongsToTournament's role for team follows. */
export async function resolveFollowableOrgBySlug(slug: string): Promise<OrgDirectoryResult | null> {
  const clean = (slug ?? '').trim().toLowerCase();
  if (!clean) return null;
  const { data, error } = await followableOrgQuery().eq('slug', clean).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { id: data.id, orgName: data.name, orgSlug: data.slug, logoUrl: data.logo_url ?? null, href: `/${data.slug}` };
}

/** Resolve a set of org ids to their followable display info, dropping any that no longer
 *  pass the eligibility predicate (canceled / made private / became a team workspace) — the
 *  clean-drop posture getFollowedTeamsForUser uses, so a stale org follow never renders a dead card. */
export async function resolveFollowableOrgsByIds(ids: string[]): Promise<Map<string, OrgDirectoryResult>> {
  const out = new Map<string, OrgDirectoryResult>();
  if (ids.length === 0) return out;
  const { data, error } = await followableOrgQuery().in('id', ids);
  if (error) throw error;
  for (const o of data ?? []) {
    out.set(o.id, { id: o.id, orgName: o.name, orgSlug: o.slug, logoUrl: o.logo_url ?? null, href: `/${o.slug}` });
  }
  return out;
}

/** Rollup-input shape for followed orgs (id + display info) — what the Home/Scores org rollups need. */
export interface FollowableOrgInput { orgSlug: string; orgId: string; orgName: string; logoUrl: string | null; }

/** Resolve a set of org SLUGS (a device's org follows) to rollup inputs, dropping any that fail the
 *  eligibility predicate. The one place device org slugs → rollup inputs, shared by the Scores feed
 *  and the /entities device endpoint (was copy-pasted in both). */
export async function resolveFollowableOrgsBySlugs(slugs: string[]): Promise<FollowableOrgInput[]> {
  const resolved = await Promise.all(slugs.map(s => resolveFollowableOrgBySlug(s).catch(() => null)));
  return resolved
    .filter((o): o is NonNullable<typeof o> => o !== null)
    .map(o => ({ orgSlug: o.orgSlug, orgId: o.id, orgName: o.orgName, logoUrl: o.logoUrl }));
}

/**
 * Organizations matching `q`, scoped to real, publicly-reachable orgs so no result is a
 * dead link — the exact eligibility predicate (followableOrgQuery) a Phase-6 org follow uses,
 * so a followable org and a searchable org are guaranteed to be the same set.
 */
export async function searchOrgsForDirectory(
  q: string,
  limit = SEARCH_RESULT_LIMIT,
): Promise<{ items: OrgDirectoryResult[]; total: number }> {
  const needle = (q ?? '').trim().toLowerCase().slice(0, 80);
  if (needle.length < SEARCH_MIN_CHARS) return { items: [], total: 0 };

  const { data, error } = await followableOrgQuery().limit(SCAN_CEILING);
  if (error) throw error;

  const rows = data ?? [];
  if (rows.length >= SCAN_CEILING) {
    console.warn(`[search:orgs] scan ceiling ${SCAN_CEILING} reached — org search may be incomplete.`);
  }

  const matched = rankByNeedle(rows, o => [o.name, o.slug], needle)
    .map(o => ({
      id: o.id as string,
      orgName: o.name as string,
      orgSlug: o.slug as string,
      logoUrl: (o.logo_url ?? null) as string | null,
      href: `/${o.slug}`,
    }));

  return { items: matched.slice(0, limit), total: matched.length };
}

/**
 * Teams matching `q`, scoped STRICTLY to accepted teams inside directory-listed, public,
 * non-canceled tournaments (mirrors getDirectoryListings' hard filter). A team in an
 * unlisted/private event is never searchable — the privacy posture that keeps rosters out
 * of public search. Each result presents as "team in {tournament}" and deep-links to that
 * tournament's public team page.
 */
export async function searchTeamsForDirectory(
  q: string,
  limit = SEARCH_RESULT_LIMIT,
): Promise<{ items: TeamDirectoryResult[]; total: number }> {
  const needle = (q ?? '').trim().toLowerCase().slice(0, 80);
  if (needle.length < SEARCH_MIN_CHARS) return { items: [], total: 0 };

  // 1) The directory-listed tournaments that scope the team search (same gate as Browse).
  const canceledIds = await getUnlistedOrgIds();
  const tq = scopeListedTournaments(
    supabaseAdmin.from('tournaments').select('id, name, slug, org_id, logo_url'),
    canceledIds,
  );
  const { data: tRows, error: tErr } = await tq.limit(SCAN_CEILING);
  if (tErr) throw tErr;
  const listed = tRows ?? [];
  if (!listed.length) return { items: [], total: 0 };

  // 2+3) Resolve org context AND fetch accepted teams in parallel — the teams query is scoped by
  // the listed tournament ids (known from step 1), and any team whose org vanished is dropped by the
  // tournamentCtx lookup below, so the org resolution isn't a prerequisite for the teams fetch.
  const orgIds = Array.from(new Set(listed.map(t => t.org_id)));
  const listedIds = listed.map(t => t.id);
  const [orgRes, teamRes] = await Promise.all([
    supabaseAdmin.from('organizations').select('id, name, slug, logo_url').in('id', orgIds),
    supabaseAdmin.from('teams').select('id, name, tournament_id').in('tournament_id', listedIds).eq('status', 'accepted').limit(SCAN_CEILING),
  ]);
  if (orgRes.error) throw orgRes.error;
  if (teamRes.error) throw teamRes.error;
  const orgMap = new Map((orgRes.data ?? []).map(o => [o.id, o]));

  const tournamentCtx = new Map<
    string,
    { name: string; slug: string; orgName: string; orgSlug: string; logoUrl: string | null }
  >();
  for (const t of listed) {
    const org = orgMap.get(t.org_id);
    if (!org) continue; // org vanished → its team pages would be dead links, so drop it
    tournamentCtx.set(t.id, {
      name: t.name as string,
      slug: t.slug as string,
      orgName: org.name as string,
      orgSlug: org.slug as string,
      logoUrl: ((t.logo_url ?? org.logo_url) ?? null) as string | null,
    });
  }

  const teams = teamRes.data ?? [];
  if (teams.length >= SCAN_CEILING) {
    console.warn(`[search:teams] scan ceiling ${SCAN_CEILING} reached — team search may be incomplete.`);
  }

  const matched = rankByNeedle(teams, t => [t.name as string], needle)
    .map(t => {
      const ctx = tournamentCtx.get(t.tournament_id);
      if (!ctx) return null;
      return {
        id: t.id as string,
        teamName: t.name as string,
        tournamentName: ctx.name,
        tournamentSlug: ctx.slug,
        orgName: ctx.orgName,
        orgSlug: ctx.orgSlug,
        logoUrl: ctx.logoUrl,
        href: `/${ctx.orgSlug}/${ctx.slug}/teams/${t.id}`,
      };
    })
    .filter((x): x is TeamDirectoryResult => x !== null);

  return { items: matched.slice(0, limit), total: matched.length };
}

/** Parse the `types=` param (comma list) → the set of entity types to search; default = all three. */
function parseSearchTypes(raw?: string): Set<SearchEntityType> {
  const all: SearchEntityType[] = ['tournament', 'org', 'team'];
  if (!raw) return new Set(all);
  const wanted = raw.split(',').map(s => s.trim().toLowerCase());
  const picked = all.filter(t => wanted.includes(t));
  return new Set(picked.length ? picked : all);
}

/**
 * The unified public search — one call fans out to all requested entity types on a single
 * lifecycle. Returns empty for a sub-threshold query so the client and server agree on when
 * a scan is worth running. Tournaments reuse getDirectoryListings verbatim (timeframe 'all'
 * so a completed event is still findable by name).
 */
export async function searchDirectory(params: {
  q: string;
  types?: string;
}): Promise<DirectorySearchResults> {
  const q = (params.q ?? '').trim().slice(0, 80);
  const empty: DirectorySearchResults = {
    q,
    tournaments: { items: [], total: 0 },
    organizations: { items: [], total: 0 },
    teams: { items: [], total: 0 },
  };
  if (q.length < SEARCH_MIN_CHARS) return empty;

  const types = parseSearchTypes(params.types);

  const [tournaments, organizations, teams] = await Promise.all([
    types.has('tournament')
      ? getDirectoryListings({ q, timeframe: 'all', limit: SEARCH_RESULT_LIMIT }, { includeFacets: false }).then(r => ({
          items: r.items,
          total: r.total,
        }))
      : Promise.resolve({ items: [] as DirectoryItem[], total: 0 }),
    types.has('org') ? searchOrgsForDirectory(q, SEARCH_RESULT_LIMIT) : Promise.resolve({ items: [], total: 0 }),
    types.has('team') ? searchTeamsForDirectory(q, SEARCH_RESULT_LIMIT) : Promise.resolve({ items: [], total: 0 }),
  ]);

  return { q, tournaments, organizations, teams };
}
