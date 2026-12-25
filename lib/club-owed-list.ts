import { owedToTheClub } from './club-band-view';
import { fmt } from './coach-money-summary';
import { pluralize } from './utils';

/**
 * ACCOUNTING › OWED TO THE CLUB (⚖ Club seats Stage 4, rulings 8 and 9, owner 2026-12-23; drawing tab "Who owes the club").
 * The one list behind the "Owed to the club" tile, for the treasurer and the owner alike: a row per rep team that owes and a
 * row per live house league season that owes, largest first, each opening where the detail already lives.
 *
 * ⚖ TOTALS ONLY (legal MUST 10): no player, no family, no payer. The rows are the tile's own two reads taken apart, and the
 * total is the tile's own sum (`owedToTheClub`), so the tile, the band and the rows agree to the cent.
 * ⚖ TODAY'S FIGURE, WHATEVER YEAR THE OTHER TABS ARE ON: the tile never depends on the fiscal year, so this page has no Year
 * pill (the drawing showed one; it would have changed nothing, or made the rows disagree with the tile).
 *
 * Pure and client-safe. The read is app/api/admin/accounting/owed/route.ts.
 */
export interface OwedRow {
  kind: 'team' | 'season';
  id: string;
  name: string;
  owed: number;
  /** A team's overdue part (0 when nothing is late); always 0 for a season (house league has no due dates to be late by). */
  overdue: number;
  /** A season's players still owing; 0 for a team. */
  players: number;
}

export interface OwedList {
  /** Null = the reader can't read the teams' half, or the club runs no rep teams. */
  teams: { amount: number; overdue: number; count: number } | null;
  /** Null = no house league money to read. */
  league: { amount: number; players: number; seasons: number } | null;
  /** House league's half broke: the page says its part is missing, as the tile does. */
  leagueFailed: boolean;
  total: number;
  rows: OwedRow[];
}

const OWES = 0.005;
const sum = (xs: readonly number[]) => xs.reduce((n, x) => n + Math.round(x * 100), 0) / 100;

export function buildOwedList(p: {
  teams: readonly { teamId: string; teamName: string; outstanding: number; overdue: { amount: number } }[] | null;
  league: { amount: number; players: number; seasons: readonly { id: string; name: string; owing: number; players: number }[] } | null;
  leagueFailed?: boolean;
}): OwedList {
  const teamRows: OwedRow[] = (p.teams ?? []).filter(t => t.outstanding > OWES)
    .map(t => ({ kind: 'team', id: t.teamId, name: t.teamName, owed: t.outstanding, overdue: t.overdue.amount, players: 0 }));
  const seasonRows: OwedRow[] = (p.league?.seasons ?? []).filter(s => s.owing > OWES)
    .map(s => ({ kind: 'season', id: s.id, name: s.name, owed: s.owing, overdue: 0, players: s.players }));
  const teams = p.teams && { amount: sum(teamRows.map(r => r.owed)), overdue: sum(teamRows.map(r => r.overdue)), count: teamRows.length };
  const league = p.league && { amount: p.league.amount, players: p.league.players, seasons: seasonRows.length };
  return {
    teams, league, leagueFailed: !!p.leagueFailed,
    total: owedToTheClub({ ...(teams ? { teams } : {}), ...(league ? { league } : {}) }).total,
    rows: [...teamRows, ...seasonRows].sort((a, b) => b.owed - a.owed || a.name.localeCompare(b.name)),
  };
}

/** Where a row opens: the team's account, or the season's Money page on Still owing (read-only for a treasurer, as today). */
export function owedRowHref(adminBase: string, row: Pick<OwedRow, 'kind' | 'id'>): string {
  return row.kind === 'team'
    ? `${adminBase}/accounting/teams/${row.id}`
    : `${adminBase}/house-league/seasons/${row.id}/money?tab=owing`;
}

export const owedListHref = (adminBase: string) => `${adminBase}/accounting/owed`;

/** The words (/marketing pass 2026-12-23, the plan's §11). */
export const OWED_LIST_WORDS = {
  title: 'Owed to the club',
  loading: 'Loading what’s owed…',
  failed: 'We couldn’t load what’s owed to the club.',
  /** The amount is drawn bold before it. */
  sentence: 'owed to the club.',
  band: 'Owed to the club today',
  teams: 'Owed by the teams',
  teamsCaption: (n: number) => pluralize(n, 'team'),
  league: 'House league still owing',
  leagueShort: 'House league',
  leagueCaption: (players: number, seasons: number) => `${pluralize(players, 'player')}, ${pluralize(seasons, 'live season')}`,
  overdue: 'Overdue (teams)',
  overdueDoor: 'See what’s coming due',
  col: { who: 'Who owes', program: 'Program', detail: 'Detail', owed: 'Owed', open: 'Open' },
  program: (kind: OwedRow['kind']) => (kind === 'team' ? 'Rep team' : 'House league'),
  detail: (row: OwedRow) => (row.kind === 'season'
    ? pluralize(row.players, 'player')
    : row.overdue > OWES ? `${fmt(row.overdue)} overdue` : ''),
  empty: { title: 'Nothing is owed to the club right now.', body: 'A team or a live house league season shows here while it owes.' },
  foot: 'Largest first. Live seasons only: a finished season’s money is read on its own Money page.',
  total: 'Total',
} as const;

/** The list as a file: the screen's rows in the screen's order, then the total. */
export function owedListExport(list: OwedList): { headers: string[]; rows: (string | number)[][] } {
  const c = OWED_LIST_WORDS.col;
  return {
    headers: [c.who, c.program, c.detail, c.owed],
    rows: [
      ...list.rows.map(r => [r.name, OWED_LIST_WORDS.program(r.kind), OWED_LIST_WORDS.detail(r), r.owed]),
      [OWED_LIST_WORDS.total, '', '', list.total],
    ],
  };
}
