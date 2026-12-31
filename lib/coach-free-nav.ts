import {
  COACHES_HELP_PATH,
  COACHES_HOME_PATH,
  COACHES_NOTIFICATIONS_PATH,
  COACHES_TEAM_PATH,
  COACHES_TEAMS_PATH,
  COACHES_TOURNAMENTS_PATH,
} from './coaches-portal-routes';
import { COACH_TEAM_TOOLS, coachTeamToolSub } from './coach-team-tools';
import type { HelpRequest } from '@/components/help/help-drawer-context';

/**
 * Where the free Coaches Portal's navigation points and what it lights — ONE set of rules for the
 * computer's left menu and the phone's team bar (Free coach header parity, the phone step, owner
 * 2026-10-15), so the two can never light different sections on the same page. Pure: no React, no
 * fetch, unit-tested in tests/unit/coach-free-bar-guard.test.ts.
 */

/** The slice of a team's context the navigation reads. */
export type FreeNavTeam = {
  id: string;
  activatedFeatures: readonly string[];
  registrationIds: readonly string[];
};

const TEAM_RE = /^\/coaches\/team\/([^/]+)/;
const RECORD_RE = /^\/coaches\/tournaments\/([^/]+)/;
/** A team's own page: its Overview, or one section. */
const TEAM_PAGE_RE = /^\/coaches\/team\/[^/]+(?:\/([^/]+))?$/;
const trimPath = (pathname: string) => (pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname);

/** The entry a tournament-record page shows (`/coaches/tournaments/{regId}`), or null. */
export function freeRecordId(pathname: string): string | null {
  return pathname.match(RECORD_RE)?.[1] ?? null;
}

/** Does the ADDRESS name a team — a team page, or a team's tournament record? */
export function pathNamesFreeTeam(pathname: string): boolean {
  return TEAM_RE.test(pathname) || RECORD_RE.test(pathname);
}

/**
 * The team a page belongs to — the shell's header and left menu show it:
 *   /coaches/team/{id}[/section]  → that team;
 *   /coaches/tournaments/{regId}  → the team whose entries include regId;
 *   anywhere else                 → nobody's, UNLESS the coach has exactly one team, which then
 *                                   owns every page of the portal.
 */
export function resolveCurrentFreeTeam<T extends FreeNavTeam>(pathname: string, teams: readonly T[]): T | null {
  const teamId = pathname.match(TEAM_RE)?.[1];
  const regId = freeRecordId(pathname);
  let team: T | null = null;
  if (teamId) team = teams.find(t => t.id === teamId) ?? null;
  else if (regId) team = teams.find(t => t.registrationIds.includes(regId)) ?? null;
  if (!team && teams.length === 1) team = teams[0];
  return team;
}

/**
 * The team the PHONE BAR points at, or null for the fan app's bar (owner, 2026-10-15, B3): the team
 * bar shows wherever the page has a team, and on Notifications, which is More's own page — there it
 * points at the team the coach last opened (on this device), else their first. Everywhere else
 * without a team (the portal's front page for a coach with several teams or none, the all-tournaments
 * list reached from it) wears the fan app's bar: Home · Scores · Chat · Account.
 */
export function resolveFreeBarTeam<T extends FreeNavTeam>(
  pathname: string,
  teams: readonly T[],
  rememberedTeamId: string | null,
): T | null {
  const team = resolveCurrentFreeTeam(pathname, teams);
  if (team) return team;
  // Help wears the team bar too (One app C1-C, P5, 2026-12-19): on a phone it opens in place, in this portal's frame.
  if (pathname !== COACHES_NOTIFICATIONS_PATH && pathname !== COACHES_HELP_PATH) return null;
  return teams.find(t => t.id === rememberedTeamId) ?? teams[0] ?? null;
}

/**
 * Is a team section the page the coach is on? `sub` is the section's suffix under the team's address
 * ('' for Overview, '/tournaments', '/chat', '/roster', '/explore', …).
 */
export function freeSectionActive(pathname: string, team: FreeNavTeam, sub: string): boolean {
  const base = `${COACHES_TEAM_PATH}/${team.id}`;
  if (sub === '') return pathname === base;
  if (sub === '/tournaments') {
    // Tournaments owns the whole tournament surface (owner call 2026-07-25 — it used to be claimed
    // by Overview, which read as a mis-highlight): the team-scoped list, the account-wide records
    // hub, and a record page for an entry that belongs to THIS team (not just any record — that
    // would wrongly light up for another team's).
    if (pathname.startsWith(`${base}${sub}`)) return true;
    if (pathname === COACHES_TOURNAMENTS_PATH) return true;
    const reg = freeRecordId(pathname);
    return Boolean(reg && team.registrationIds.includes(reg));
  }
  return pathname.startsWith(`${base}${sub}`);
}

/**
 * THE FREE PORTAL'S PHONE BAR NAMES THE PAGE (One app C1-C, owner ruling E1, 2026-12-19: "the free coach portal takes the paid
 * portal's header — the name in the bar, the team under it"). ONE map from the address to the page's name, in the pages' own words
 * (the headings the bar replaces at phone width — `data-bar-named`), so the bar and the page can never name two things. One level
 * down — only the tournament record — it also names the page's way back: the team's Tournaments list (the account-wide list for a
 * coach whose entry has no free team of its own). Back is an arrow only; `label` is its spoken name.
 *
 * `record` marks the one page whose name is a typed name (a tournament's): the shell swaps the stand-in `name` for it, and the
 * bar lets it wrap. Null = an address this map does not know (the shell then falls back to the team's name). The Help guide is
 * not here: it draws its own focused page.
 *
 * `recordTeamId` is the free team whose entries include this record (the shell finds it from the team context); null sends the
 * arrow to the account-wide list, as the record page's own old "← Tournaments" did (app/coaches/tournaments/[teamId]/page.tsx).
 */
export type FreeCoachBar = {
  name: string;
  back: { href: string; label: string } | null;
  record: boolean;
};

const FREE_SECTION_NAMES: Record<string, string> = {
  '': 'Overview',
  tournaments: 'Tournaments',
  chat: 'Chat',
  explore: 'Explore',
  ...Object.fromEntries(COACH_TEAM_TOOLS.map(t => [t.key, t.label])),
};

export function freeCoachBarAt(pathname: string, recordTeamId: string | null = null): FreeCoachBar | null {
  const path = trimPath(pathname);
  if (path === COACHES_HOME_PATH) return { name: 'Your Coaches Portal', back: null, record: false };
  if (path === COACHES_TEAMS_PATH) return { name: 'Team workspaces', back: null, record: false };
  if (path === COACHES_NOTIFICATIONS_PATH) return { name: 'Notifications', back: null, record: false };
  if (path === COACHES_TOURNAMENTS_PATH) return { name: 'Tournaments', back: null, record: false };
  const recordId = path.match(RECORD_RE)?.[1];
  if (recordId && path === `${COACHES_TOURNAMENTS_PATH}/${recordId}`) {
    return {
      name: 'Tournament',
      back: {
        href: recordTeamId ? `${COACHES_TEAM_PATH}/${recordTeamId}/tournaments` : COACHES_TOURNAMENTS_PATH,
        label: 'Tournaments',
      },
      record: true,
    };
  }
  const section = path.match(TEAM_PAGE_RE);
  if (section) {
    const key = section[1] ?? '';
    if (Object.hasOwn(FREE_SECTION_NAMES, key)) return { name: FREE_SECTION_NAMES[key], back: null, record: false };
  }
  return null;
}

/**
 * THE FREE PORTAL'S PAGE HELP — one table, read by the phone bar's "?" (its last control on every page, as in every other workspace:
 * Staff on a phone S1-E, owner 2026-12-30) and by each page's own "?" on a computer, so the two can never open different topics.
 * Keys are the bar's own: a team page's address word ('' is its Overview), then the account-wide pages. A page a computer draws no
 * "?" on (Explore, the front page, Team workspaces, all tournaments) has its topic here for the phone.
 */
const topic = (sectionId: string, more: Partial<HelpRequest> = {}): HelpRequest => ({
  module: 'coaches', sectionIds: [sectionId], fullGuideHref: `${COACHES_HELP_PATH}#${sectionId}`, ...more,
});
/** "Getting around" says what the front page is and where each thing sits; also where the bell is on each screen. */
const GETTING_AROUND = topic('overview', { subtopicId: 'overview-getting-around' });

export const FREE_PAGE_HELP = {
  '': topic('overview'),
  tournaments: topic('tournaments'),
  // Both kinds of room, as the page's own "?" offers once a room is there (`CoachChatView`).
  chat: { ...topic('recipe-tournament-chat'), sectionIds: ['recipe-tournament-chat', 'recipe-staff-room'] },
  explore: topic('explore'),
  roster: topic('recipe-add-player'),
  schedule: topic('recipe-build-coach-schedule'),
  fees: topic('recipe-track-dues'),
  announcements: topic('recipe-announcements'),
  [COACHES_HOME_PATH]: GETTING_AROUND,
  [COACHES_TEAMS_PATH]: GETTING_AROUND,
  [COACHES_TOURNAMENTS_PATH]: topic('tournaments'),
  // The free guide has no bell tour to open; the full guide opens on the free bell's own question.
  [COACHES_NOTIFICATIONS_PATH]: { ...GETTING_AROUND, fullGuideHref: `${COACHES_HELP_PATH}#faq-coach-free-bell` },
} satisfies Record<string, HelpRequest>;

/** The bar's "?" on this page, labelled with the page's name; null on an address the bar's map does not know. */
export function freeCoachHelpAt(pathname: string): HelpRequest | null {
  const path = trimPath(pathname);
  const bar = freeCoachBarAt(path);
  if (!bar) return null;
  const section = path.match(TEAM_PAGE_RE);
  const key = bar.record ? COACHES_TOURNAMENTS_PATH : section ? section[1] ?? '' : path;
  const help = (FREE_PAGE_HELP as Record<string, HelpRequest>)[key];
  return help ? { ...help, label: bar.record ? 'Tournaments' : bar.name } : null;
}

/** The team's turned-on tools, in the tools' own order (Roster · Schedule · Fees · Announcements). */
export function freeTeamTools(team: FreeNavTeam) {
  return COACH_TEAM_TOOLS.filter(t => team.activatedFeatures.includes(t.key));
}

/** More is lit on every page it leads to: Notifications, a turned-on tool, and Explore. */
export function freeMoreActive(pathname: string, team: FreeNavTeam): boolean {
  if (pathname === COACHES_NOTIFICATIONS_PATH) return true;
  // Help's phone door is the sheet's Help row (One app C1-C, P5).
  if (pathname === COACHES_HELP_PATH) return true;
  if (freeSectionActive(pathname, team, '/explore')) return true;
  return freeTeamTools(team).some(t => freeSectionActive(pathname, team, coachTeamToolSub(t.key)));
}
