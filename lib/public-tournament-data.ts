import {
  getDivisions,
  getVenues,
  getGames,
  getOrganizationBySlug,
  getTournamentRegistrationFields,
  getRules,
  getResources,
  getStandings,
  getTeams,
  getTournamentsByOrg,
  getAnnouncements,
} from './db';
import { publicContactEmail, readPublicContactEmail } from './public-contact-email';
import { hasPlanFeature } from './plan-features';
import { getPublicStandingsByDivision, onlyPublishedGames } from './public-games';
import { isPublicPageEnabled, isPublicBracketVisible, isPublicTournamentStatus, withInviteOnlyPages, type PublicPageKey } from './public-pages';
import { runsInviteOnlyEvents } from './invite-only-event';
import { publishedCompetitionData, publishedGameTeams } from './public-standings';
import { publicFrameGame, publicTeamsData, publicVenue, type PublicVenue } from './public-teams';
import { publicDivisions, publicNotices, publicPosts, publicTournament, type PublicNotice, type PublicTournament, type PublicTournamentOptions } from './public-tournament-shape';
import type { Division, Game, Organization, Resource, RuleSection, Team, PublicTeam, Tournament, TournamentRegistrationField } from './types';

/**
 * The sections of the public feed. The plain `schedule`, `teams` and `standings` sections are gone (the public feed
 * fix, Stage 8 §16): they carried every division, held-back teams, 0-0-0 standings rows and each game's private
 * notes, and everything still asking for them was server-side. A public reader gets the published-only `-preview`
 * family, `playoffs`, and the two pages that are public by design (`rules`, `register`). `scores` is the consumer
 * feeds' own and server-only — the HTTP route does not serve it.
 */
export type PublicTournamentSection = Extract<PublicPageKey, 'rules' | 'register'> | 'context' | 'scores' | 'standings-preview' | 'playoffs' | 'teams-preview' | 'schedule-preview';

/**
 * Strip a {@link Team} down to its public-safe fields ({@link PublicTeam}). The single
 * choke point for every public/anonymous tournament surface: `getPublicTournamentPageData`
 * feeds BOTH the public pages (server components) and the anonymous
 * `/api/public/tournament-data` endpoint, so sanitizing here closes the J6-001 leak
 * everywhere at once. Never return raw `Team` rows from this module.
 *
 * `showCoachName` gates the coach NAME per the tournament's `coachNamesShowOnPublic`
 * toggle (migration 150, default off). When false the name is stripped to `''` here —
 * at the data layer — so it never reaches the browser/JSON payload, not merely hidden in
 * the UI. The public components already guard `team.coach && …`, so an empty value hides
 * the coach line, search match, and datalist option automatically.
 */
export function toPublicTeam(t: Team, showCoachName: boolean): PublicTeam {
  return {
    id: t.id,
    tournamentId: t.tournamentId,
    divisionId: t.divisionId,
    name: t.name,
    coach: showCoachName ? t.coach : '',
    status: t.status,
    poolId: t.poolId,
    seed: t.seed ?? null,
  };
}

export type PublicTournamentPageData = {
  organization: Pick<Organization, 'id' | 'name' | 'slug' | 'logoUrl' | 'contactEmail' | 'requireScoreFinalization'>;
  /** The public shape of the event (lib/public-tournament-shape.ts) — never the internal record. */
  tournament: PublicTournament | null;
  pageEnabled: boolean;
  divisions: Division[];
  venues: PublicVenue[];
  games: Game[];
  resources: Resource[];
  rules: RuleSection[];
  /** Public-safe teams only — see {@link toPublicTeam} / J6-001. */
  teams: PublicTeam[];
  registrationFields: TournamentRegistrationField[];
  /** Pinned notices for the Schedule's game-day strip (J6-033): only while News is shown, never one aimed at a
   *  held-back division, and only the fields the strip reads — see {@link publicNotices}. Optional so manual payload
   *  constructors (e.g. admin preview) don't have to set it; consumers treat undefined as an empty list. */
  announcements?: PublicNotice[];
  standingsByDivision: Record<string, Awaited<ReturnType<typeof getStandings>>>;
  /** True while the organizer holds some division's games back (Stage 0 · D1). Only the yes/no leaves the server —
   *  it keeps a reader from calling the event finished on the divisions it can show. Set by the game sections. */
  gamesWithheld?: boolean;
  /** Stage 5 preview: a yes/no only, for the all-divisions-held-back Teams state. No hidden names or counts. */
  teamsWithheld?: boolean;
  /** Whether the org's plan includes fan push score alerts (Tournament Plus+).
   *  Optional so manual payload constructors (e.g. admin preview) don't have to
   *  set it; the resolver always populates it and consumers treat undefined as false. */
  fanAlertsEnabled?: boolean;
};

/**
 * A tournament's games as the scores feeds send them, read and gated in one place for the `scores` section and the club
 * home's read: published divisions only, a held-back opponent blanked, the public game shape (no notes, no score-entry
 * details). `gamesWithheld`: some game was left out. Three reads, in parallel.
 */
async function readScoresGames(
  tournamentId: string,
  /** The club home's all-or-nothing read: a failed read throws instead of reading as no games. */
  strict = false,
): Promise<{ games: Game[]; gamesWithheld: boolean; teams: Team[] }> {
  const [games, teams, divisions] = await Promise.all([
    getGames(tournamentId, { admin: true, strict }),
    getTeams(tournamentId, { admin: true, strict }),
    getDivisions(tournamentId, { admin: true, strict }),
  ]);
  const shown = onlyPublishedGames(games, divisions);
  // A published division's crossover game must not name a held-back opponent: this feed's consumers resolve names from
  // `teams`, which keeps every accepted team (the follow status counts them), so blank the held-back sides here.
  const publishedIds = new Set(divisions.filter(d => d.scheduleVisibility === 'published').map(d => d.id));
  // Every team of a published division, whatever its status: a withdrawn finalist is still the one who played the final.
  const openTeamIds = new Set(teams.filter(t => publishedIds.has(t.divisionId)).map(t => t.id));
  return { games: shown.map(g => publicFrameGame(publishedGameTeams(g, openTeamIds))), gamesWithheld: shown.length !== games.length, teams };
}

function isPublicStatus(tournament: Tournament) {
  return isPublicTournamentStatus(tournament.status);
}

function publicOrganization(org: Organization, tournament?: Tournament | null): PublicTournamentPageData['organization'] {
  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    logoUrl: org.logoUrl,
    contactEmail: org.contactEmail,
    requireScoreFinalization: tournament?.requireScoreFinalization ?? org.requireScoreFinalization,
  };
}

/**
 * How long the live check may remember the three slow-changing lookups that run one after another before every check: the
 * club by its slug, its tournament list, and the event's public contact (Club Website Stage 6B, owner ruling 2026-12-05:
 * "at most 5 seconds"). A tournament switched to draft, a club cancelled or a contact switched off is gone within this plus
 * one check. NOTHING else is remembered: games, teams, which divisions are published, venues and news are read fresh on
 * every check. Per server instance, and only for the HTTP live check (`remembered`): a page the server builds reads fresh,
 * so an organizer who saves a setting sees it on their public page at once.
 */
export const PUBLIC_CHECK_REMEMBER_MS = 5_000;

/**
 * One remembered lookup. The time is taken when the read STARTS, so an answer is never older than the limit; a read still
 * running is shared rather than repeated; a failed read, or an answer `keep` refuses, is dropped at once. The maps hold only
 * real clubs and tournaments (a missing club is never kept), so they stay as small as the clubs that are being checked.
 */
function rememberedLookup<T>(keep: (value: T) => boolean = () => true) {
  const held = new Map<string, { at: number; value: Promise<T> }>();
  return (key: string, read: () => Promise<T>): Promise<T> => {
    const now = Date.now();
    const hit = held.get(key);
    if (hit && now - hit.at < PUBLIC_CHECK_REMEMBER_MS) return hit.value;
    const entry = { at: now, value: read() };
    held.set(key, entry);
    const forget = () => { if (held.get(key) === entry) held.delete(key); };
    entry.value.then(value => { if (!keep(value)) forget(); }, forget);
    return entry.value;
  };
}

/** A club's public events, newest year first — what every public read picks its tournament from. */
const publicEventsByYear = (list: Tournament[]) => list.filter(isPublicStatus).sort((a, b) => b.year - a.year);

/** The serial start of every read, as a page the server builds does it: fresh each time. */
const FRESH_READS = {
  org: (slug: string) => getOrganizationBySlug(slug),
  eventList: async (orgId: string) => publicEventsByYear(await getTournamentsByOrg(orgId, { admin: true })),
  contact: (tournamentId: string, orgFallback: string | null) => publicContactEmail(tournamentId, orgFallback),
};

// `getOrganizationBySlug` answers a read error as "no club", so a missing club is never kept (it cannot become a remembered
// 404). The list and the contact are read STRICTLY here, so a failure rejects and is never kept; their answers always are.
const rememberedOrg = rememberedLookup<Organization | null>(org => !!org);
const rememberedEvents = rememberedLookup<Tournament[]>();
const rememberedContact = rememberedLookup<string | null>();

/** The same three lookups for the HTTP live check, each remembered for {@link PUBLIC_CHECK_REMEMBER_MS}. */
const REMEMBERED_READS: typeof FRESH_READS = {
  org: slug => rememberedOrg(slug, () => getOrganizationBySlug(slug)),
  eventList: orgId => rememberedEvents(orgId, async () => publicEventsByYear(await getTournamentsByOrg(orgId, { admin: true, strict: true }))),
  // A failed contact read rejects (so it is never kept) and then shows no contact: it fails closed.
  contact: (tournamentId, orgFallback) =>
    rememberedContact(`${tournamentId}\n${orgFallback ?? ''}`, () => readPublicContactEmail(tournamentId, orgFallback)).catch(() => null),
};

/** A read whose empty answer is taken for a fact (`strict`): a club or event list that failed throws. The caller has just
 *  read this club from a follow, so "no club" is a failed read too. */
const STRICT_READS: typeof FRESH_READS = {
  ...FRESH_READS,
  org: async slug => {
    const org = await getOrganizationBySlug(slug);
    if (!org) throw new Error('club not read');
    return org;
  },
  eventList: async orgId => publicEventsByYear(await getTournamentsByOrg(orgId, { admin: true, strict: true })),
};

async function getPublicContext(orgSlug: string, tournamentSlug: string | null, reads: typeof FRESH_READS) {
  const org = await reads.org(orgSlug);
  // Tournament public pages are independent of the org's public-profile setting.
  // org.isPublic gates the org home/league pages (League/Club only), NOT tournament pages —
  // Tournament Plus organizers have no org profile but their tournaments must still be public.
  if (!org || org.subscriptionStatus === 'canceled') return null;

  const tournaments = await reads.eventList(org.id);
  const tournament = tournamentSlug
    ? tournaments.find(t => t.slug === tournamentSlug) ?? null
    : tournaments.find(t => t.status === 'active') ?? tournaments[0] ?? null;

  if (tournamentSlug && !tournament) return null;

  // An invite-only event has no Registration page (R6): every public reader sees its switch off.
  return { org, tournament: tournament ? withInviteOnlyPages(tournament, runsInviteOnlyEvents(org.planId)) : null };
}

export async function getPublicTournamentPageData(
  orgSlug: string,
  tournamentSlug: string | null,
  section: PublicTournamentSection = 'context',
  /** Server-only callers: `{ look: true }` puts the event's theme and logo on `tournament`. The HTTP route never passes it. */
  load: Pick<PublicTournamentOptions, 'look'> & {
    /** Server-only callers that read the games and never send them on (the share image's champion card): keep the
     *  Teams section's games even while the Schedule page is switched off. The HTTP route never passes it. */
    keepGames?: boolean;
    /** The HTTP live check only: remember the club, its tournament list and the contact for {@link PUBLIC_CHECK_REMEMBER_MS}. */
    remembered?: boolean;
    /** Server-only, for the `scores` section of a club the caller knows exists: a failed read THROWS instead of reading as
     *  no games, so the caller can say it failed (Today's "Nothing coming up"). */
    strict?: boolean;
  } = {},
): Promise<PublicTournamentPageData | null> {
  const reads = load.strict === true ? STRICT_READS : load.remembered === true ? REMEMBERED_READS : FRESH_READS;
  const context = await getPublicContext(orgSlug, tournamentSlug, reads);
  if (!context) return null;

  const { org, tournament } = context;
  // 'scores' is the cross-tournament consumer feed (My Games) — gate it on the SCHEDULE
  // page's visibility, exactly like the 'schedule-preview' section, so a hidden schedule never
  // leaks games here either.
  const sectionKey = section === 'context' || section === 'playoffs' ? null : section === 'scores' || section === 'schedule-preview' ? 'schedule' : section === 'teams-preview' ? 'teams' : section === 'standings-preview' ? 'standings' : section;
  const pageEnabled = section === 'playoffs' ? isPublicBracketVisible(tournament) : !sectionKey || isPublicPageEnabled(tournament, sectionKey);

  // Resolve the contact email shown on public pages, honoring the per-tournament
  // `contact_show_on_public` toggle (migration 120). Override BOTH the tournament and org
  // contact fields so the components' `tournament.contactEmail ?? organization.contactEmail`
  // fallback can never leak an address the organizer chose to hide — not even when the lookup fails (it then shows none).
  const shownContactEmail = tournament
    ? await reads.contact(tournament.id, org.contactEmail ?? null)
    : (org.contactEmail ?? null);

  // The event as the public sees it: a fixed list of fields, never the record (lib/public-tournament-shape.ts).
  // The fee schedule and how-to-pay text travel only on the Register section, as far as the organizer shows them — and
  // not at all while the organizer has the Register page off (an invite-only event always does).
  const base: PublicTournamentPageData = {
    organization: { ...publicOrganization(org, tournament), contactEmail: shownContactEmail },
    tournament: tournament ? publicTournament(tournament, shownContactEmail ?? undefined, { register: section === 'register' && pageEnabled, look: load.look }) : null,
    pageEnabled,
    divisions: [],
    venues: [],
    games: [],
    resources: [],
    rules: [],
    teams: [],
    registrationFields: [],
    announcements: [],
    standingsByDivision: {},
    fanAlertsEnabled: hasPlanFeature(org.planId, 'fan_score_alerts'),
  };

  if (!tournament || !pageEnabled || section === 'context') {
    return base;
  }

  // Divisions travel without their fee schedule everywhere but a Register page that shows fees.
  const sendDivisions = (divisions: Division[], register = false) => publicDivisions(divisions, tournament.settings, register);

  // Cross-tournament consumer scores feed (Unified Home Scores tab): only games + teams are
  // read downstream, so skip the schedule-preview section's venues / divisions / announcements fetches
  // — this path is polled, so those extra round-trips would repeat every tick. Server-only: the
  // HTTP route does not serve it.
  if (section === 'scores') {
    const { games, gamesWithheld, teams } = await readScoresGames(tournament.id, load.strict === true);
    return { ...base, games, gamesWithheld, teams: teams.filter(t => t.status === 'accepted').map(t => toPublicTeam(t, tournament.coachNamesShowOnPublic === true)) };
  }

  if (section === 'schedule-preview') {
    const [games, teams, venues, divisions, announcements] = await Promise.all([
      getGames(tournament.id, { admin: true }),
      getTeams(tournament.id, { admin: true }),
      getVenues(tournament.id, { admin: true, includeFacilities: true }),
      getDivisions(tournament.id, { admin: true }),
      // Read only when the strip could show them: a hidden News page sends none.
      isPublicPageEnabled(tournament, 'news') ? getAnnouncements(tournament.id, { admin: true }) : Promise.resolve([]),
    ]);
    return publicTeamsData({
      ...base,
      games: onlyPublishedGames(games, divisions),
      teams: teams.filter(t => t.status === 'accepted').map(t => toPublicTeam(t, tournament.coachNamesShowOnPublic === true)),
      venues: venues.map(publicVenue),
      divisions: sendDivisions(divisions),
      // Judged against the full division list: a post aimed at a held-back division must not reach the strip.
      announcements: publicNotices(announcements, tournament, divisions),
    });
  }

  // The Schedule page is the games' own switch (sweep 3, finding 6). While it is off, the Teams, Standings and Playoffs
  // sections send no round-robin game: no date, time, place, pairing or score a hidden Schedule would have shown. The
  // playoff games stay, because the bracket is its own page that hiding Schedule has never hidden
  // (tests/unit/public-bracket-visibility.test.ts), and a bracket is those games.
  const scheduleShown = isPublicPageEnabled(tournament, 'schedule');
  const unlessScheduleHidden = (games: Game[]) => scheduleShown ? games : games.filter(g => g.isPlayoff);

  if (section === 'teams-preview') {
    const [teams, divisions, games] = await Promise.all([
      getTeams(tournament.id, { admin: true }),
      getDivisions(tournament.id, { admin: true }),
      getGames(tournament.id, { admin: true }),
    ]);
    // The Teams page shows a record and a place only while BOTH Standings and Schedule are on (its own rule, in
    // PublicTeams), and a "next game" line from the games alone: with either switch off there is nothing here to send.
    const recordsShown = scheduleShown && isPublicPageEnabled(tournament, 'standings');
    return publicTeamsData({
      ...base,
      teams: teams.filter(t => t.status === 'accepted').map(t => toPublicTeam(t, tournament.coachNamesShowOnPublic === true)),
      divisions: sendDivisions(divisions),
      games: scheduleShown || load.keepGames ? onlyPublishedGames(games, divisions) : [],
      standingsByDivision: recordsShown ? await getPublicStandingsByDivision(tournament, divisions, { games, teams }) : {},
    });
  }

  if (section === 'standings-preview' || section === 'playoffs') {
    const [divisions, games, teams, venues] = await Promise.all([
      getDivisions(tournament.id, { admin: true }),
      getGames(tournament.id, { admin: true }),
      getTeams(tournament.id, { admin: true }),
      getVenues(tournament.id, { admin: true, includeFacilities: true }),
    ]);
    // The new Standings and Playoffs bodies ship their games to the browser (initial data + the live feed): published
    // divisions only, and never a game's private notes or the scorekeeper's identity (Stage 8 Part 3c, found at /review).
    const published = publishedCompetitionData({
      ...base,
      divisions: sendDivisions(divisions),
      games: unlessScheduleHidden(onlyPublishedGames(games, divisions)),
      teams: teams.filter(t => t.status === 'accepted').map(t => toPublicTeam(t, tournament.coachNamesShowOnPublic === true)),
      venues: venues.map(publicVenue),
      standingsByDivision: await getPublicStandingsByDivision(tournament, divisions, { games, teams }),
    });
    return { ...published, games: published.games.map(publicFrameGame) };
  }

  if (section === 'rules') {
    const [rules, resources, divisions] = await Promise.all([
      getRules(tournament.id, { admin: true }),
      getResources(tournament.id, { admin: true }),
      getDivisions(tournament.id, { admin: true }),
    ]);
    // Only published divisions: the Rules page reads the divisions for its filter, and a held-back division's name and
    // settings must not ride along (Register still gets them all, below: a team signs up for any open division).
    // A rule section aimed at a held-back division is not sent either (the same filter as a post, judged against ALL divisions).
    return { ...base, rules: publicPosts(rules, divisions), resources, divisions: sendDivisions(divisions.filter(d => d.scheduleVisibility === 'published')) };
  }

  if (section === 'register') {
    const [divisions, registrationFields] = await Promise.all([
      getDivisions(tournament.id, { admin: true }),
      hasPlanFeature(org.planId, 'custom_registration_fields')
        ? getTournamentRegistrationFields(tournament.id)
        : Promise.resolve([]),
    ]);
    return { ...base, divisions: sendDivisions(divisions, true), registrationFields };
  }

  return base;
}

/** One of a club's tournaments with public games in a window (Club Website Stage 1, the home's one games read). */
export interface PublicTournamentDayGames {
  tournament: Pick<Tournament, 'id' | 'name' | 'slug'>;
  /** The organizer's "a submitted score waits for confirmation" setting, as the tournament's pages read it. */
  requireFinalization: boolean;
  games: Game[];
}

/**
 * A club's tournament games on [fromDay, toDay] (club days, YYYY-MM-DD), by THE tournament public rule — the `scores`
 * section's, without re-reading the club per tournament: the club not cancelled, a public status (active or completed),
 * the organizer's Schedule page on (while it is off, NO entry at all: the home would show dates, times and places, which is
 * what the organizer hid — the cross-tournament scores feed's rule), published divisions only, a held-back opponent
 * blanked, the public game shape. Like every tournament page, it never asks the club site's switch. One list read, then
 * three reads per tournament whose dates reach the window. ⚠ Every read here throws on a failure (the home's read is all or
 * nothing, Stage 1 G11), so a failed read can never look like a day with no games.
 */
export async function publicTournamentGamesBetween(
  org: Pick<Organization, 'id' | 'planId' | 'subscriptionStatus' | 'requireScoreFinalization'>,
  fromDay: string,
  toDay: string,
): Promise<PublicTournamentDayGames[]> {
  if (org.subscriptionStatus === 'canceled') return [];
  const reaching = (await getTournamentsByOrg(org.id, { admin: true, strict: true }))
    .filter(isPublicStatus)
    .filter(t => !!t.startDate && t.startDate <= toDay && (t.endDate ?? t.startDate) >= fromDay)
    .map(t => withInviteOnlyPages(t, runsInviteOnlyEvents(org.planId)))
    .filter(t => isPublicPageEnabled(t, 'schedule'));
  const out = await Promise.all(reaching.map(async tournament => {
    const { games } = await readScoresGames(tournament.id, true);
    const inWindow = games.filter(g => !!g.date && g.date >= fromDay && g.date <= toDay);
    return inWindow.length ? {
      tournament: { id: tournament.id, name: tournament.name, slug: tournament.slug },
      requireFinalization: tournament.requireScoreFinalization ?? org.requireScoreFinalization ?? true,
      games: inWindow,
    } : null;
  }));
  return out.filter((x): x is PublicTournamentDayGames => x !== null);
}
