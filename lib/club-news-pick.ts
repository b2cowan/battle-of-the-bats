/**
 * Add from Photos, the pieces the server's page of photos and the window share (Board Ready follow-up to Club Website
 * Stage 4, Session 4B: the picker is one grid you search and narrow, not one block per game — owner 2026-12-02, drawing
 * https://claude.ai/artifact/H8xxLvGQpp7qfi85KLYR9i, asks A1–A6).
 *
 * Pure: no database, so the window can import it, the server can search by exactly the words the window draws, and the
 * finding, counting, ordering and paging can be tested.
 */
import type { PickAge } from './team-order.ts';
import { CLUB_PHOTO_WORDS, type CoachPhotoEventKind } from './club-photo-words';
import { ledgerRowMatches, ledgerSearchWords } from './ledger-format';
import { formatStoredDate } from './timezone';

/** One page of the picker. A club of 30 teams and 750 games has well over a thousand photos; they arrive 40 at a time. */
export const NEWS_PICK_PAGE = 40;

/** The Team pill's id for photos that belong to no team. */
export const NEWS_PICK_NO_TEAM = 'none';

/** A photo as the picker lists it, before its state is read. */
export interface NewsPickRow {
  id: string; teamId: string | null; team: string | null; kind: CoachPhotoEventKind; label: string; on: string; eventId: string | null;
}
/** `levelId`/`level`: its level, once the read has put the teams in the club's one order (`clubNewsPickShelf`; the team
 *  picker standard, Team Structure Stage 3b item 4). Absent from `pickPage`, which knows only names. */
export interface NewsPickTeam extends Partial<PickAge> { id: string; name: string; count: number; levelId?: string | null; level?: string | null }

/**
 * What a photo's second caption line says (A5): a game reads "Lakeside game, Nov 30", a tournament "Fall Classic, Nov 30",
 * and a photo with no game says only its date — "Dec 1", not "No game, Dec 1". It deliberately differs from the Photos tab's
 * group title (a tournament there has no date, a no-game send says "No game"); the words and the date format are shared.
 */
export function pickDetail(p: { kind: CoachPhotoEventKind; label: string; on: string }): string {
  const date = formatStoredDate(p.on, { withYear: false });
  if (p.kind === 'game') return p.label ? CLUB_PHOTO_WORDS.gameTitle(p.label, date) : date;
  if (p.kind === 'tournament') return CLUB_PHOTO_WORDS.gameTitle(p.label || 'Tournament', date);
  return date;
}

/**
 * One page of the picker from every kept photo the club has. `rows` must arrive in the order they reached the shelf, newest
 * first (the ties below keep that order). Search reads what a tile shows (its team, then its second line), by the one rule
 * the ledgers use. ⚖ Options come from the RECORDS, counts from the ROWS (Filter Counts D5): every team that has a photo is
 * offered, each counted over what Search admits, so a team never vanishes when a search empties it. `skip` is what the post
 * already holds. A game a win is for (`firstEventId`) leads, then the day on the tile, newest first.
 */
export function pickPage<R extends NewsPickRow>(rows: readonly R[], o: {
  q: string; teamIds: ReadonlySet<string>; skip: ReadonlySet<string>; firstEventId: string | null; offset: number; noTeam: string;
}): { page: R[]; total: number; teams: NewsPickTeam[] } {
  const words = ledgerSearchWords(o.q);
  // A photo whose team no longer exists reads "No team" on its tile, so it is that one option and not a second one.
  const tid = (r: R) => (r.team ? r.teamId : null) ?? NEWS_PICK_NO_TEAM;
  const open = rows.filter(r => !o.skip.has(r.id));
  const searched = words.length ? open.filter(r => ledgerRowMatches(words, r.team ?? o.noTeam, pickDetail(r))) : open;
  const narrowed = o.teamIds.size ? searched.filter(r => o.teamIds.has(tid(r))) : searched;

  const teams = new Map<string, NewsPickTeam>();
  for (const r of open) if (!teams.has(tid(r))) teams.set(tid(r), { id: tid(r), name: r.team ?? o.noTeam, count: 0 });
  for (const r of searched) teams.get(tid(r))!.count += 1;
  const teamList = [...teams.values()].sort((x, y) => Number(x.id === NEWS_PICK_NO_TEAM) - Number(y.id === NEWS_PICK_NO_TEAM)
    || x.name.localeCompare(y.name, 'en', { numeric: true }));

  const rank = (r: R) => (o.firstEventId && r.eventId === o.firstEventId ? 0 : 1);
  const sorted = [...narrowed].sort((x, y) => rank(x) - rank(y) || (x.on < y.on ? 1 : x.on > y.on ? -1 : 0));
  const offset = Math.max(0, Math.floor(o.offset));
  return { page: sorted.slice(offset, offset + NEWS_PICK_PAGE), total: sorted.length, teams: teamList };
}
