import { isCalendarDate } from './timezone';
import {
  TROPHY_FINISHES, TROPHY_LEVELS, TROPHY_MAX, cleanText, readYear, type TrophyFinish, type TrophyLevel,
} from './club-trophies-rules';

/**
 * IMPORT PAST YEARS, READING THE PASTE (Club Website Stage 8, Session 8B; T15, T16; the drawing's tab 8, "Import past years").
 * Pure: the server reads the paste with it, the tests read the same rules. The words live in lib/club-trophies-words.ts.
 *
 * ⚖ Plain text only (/legal, Redraw §4). A cell is text, never HTML, and never run: a cell that still holds a spreadsheet formula
 *   ("=SUM(…)") is a row to look at, not a value. The paste itself is never kept: the preview is built from it in one request and
 *   only the rows the club then confirms are stored (lib/club-trophies-desk.ts importTrophies).
 * ⚖ No "players" column is read (MUST 2). A column we don't know (a player, an MVP, notes) is left out, and the preview says so.
 * ⚖ A team is kept AS TYPED (the trophy is a saved copy of that year's name). One of the club's teams with exactly that name is
 *   linked, never renamed: the drawing's "U15 Rep" read as "Milton Bats U15 Rep" is NOT built (guessing a team is a wrong row).
 */

/** The columns the import reads, in the drawing's order when the paste has no header row. The day it was won is optional. */
export const IMPORT_COLUMNS = ['year', 'team', 'event', 'level', 'finish', 'where', 'date'] as const;
export type ImportColumn = (typeof IMPORT_COLUMNS)[number];

/** One paste: at most this many rows, and this many characters (a club's whole history is a few hundred rows). */
export const IMPORT_MAX_ROWS = 1000;
export const IMPORT_MAX_CHARS = 300_000;

/** A header cell, as the club's spreadsheet may name each column. */
const HEADER_WORDS: Record<ImportColumn, readonly string[]> = {
  year: ['year', 'season', 'yr'],
  team: ['team', 'team name', 'teams'],
  event: ['event', 'tournament', 'competition', 'event name', 'championship'],
  level: ['level', 'event level', 'type', 'category'],
  finish: ['finish', 'result', 'place', 'placing', 'medal', 'position'],
  where: ['where', 'location', 'city', 'venue', 'place held', 'host'],
  date: ['date', 'date won', 'day', 'won on', 'when'],
};

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

/** The six levels, as a spreadsheet may say them. */
const LEVEL_WORDS: Array<[TrophyLevel, readonly string[]]> = [
  ['national', ['national', 'nationals', 'nat', 'canadian', 'canadians', 'canada']],
  ['regional', ['regional', 'regionals', 'reg', 'region', 'eastern canada', 'eastern', 'western', 'atlantic']],
  ['provincial', ['provincial', 'provincials', 'prov', 'provs', 'province', 'ofsaa']],
  ['league', ['league', 'lg', 'league final', 'league finals', 'league championship', 'playoffs', 'league playoffs']],
  ['tournament', ['tournament', 'tournaments', 'tourney', 'tourn', 'tour', 'invitational', 'classic', 'cup']],
  ['house_league', ['house league', 'house', 'hl', 'houseleague', 'rec', 'recreational']],
];

/** The three finishes, as a spreadsheet may say them. "Finalist" is not one of them (it can mean first or second). */
const FINISH_WORDS: Array<[Exclude<TrophyFinish, 'other'>, readonly string[]]> = [
  ['champions', ['champions', 'champion', 'champs', 'champ', 'gold', '1st', 'first', '1', 'winner', 'winners', 'won', 'win', '1st place', 'first place']],
  ['second', ['second', '2nd', '2', 'silver', 'runner up', 'runners up', 'runnerup', '2nd place', 'second place']],
  ['third', ['third', '3rd', '3', 'bronze', '3rd place', 'third place']],
];

export const readImportLevel = (raw: string): TrophyLevel | null => {
  const f = fold(raw);
  return f ? LEVEL_WORDS.find(([, words]) => words.includes(f))?.[0] ?? null : null;
};
export const readImportFinish = (raw: string): Exclude<TrophyFinish, 'other'> | null => {
  const f = fold(raw);
  return f ? FINISH_WORDS.find(([, words]) => words.includes(f))?.[0] ?? null : null;
};

/** A day the paste may hold: 2019-06-14, or Jun 14, 2019 / June 14 2019 / 14 June 2019. Anything else is not read (a
 *  6/7/2019 could be either month, so it is never guessed). */
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export function readImportDate(raw: string): string | null {
  const s = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return isCalendarDate(s) ? s : null;
  const f = fold(s);
  const m = f.match(/^([a-z]+) (\d{1,2}) (\d{4})$/) ?? f.match(/^(\d{1,2}) ([a-z]+) (\d{4})$/);
  if (!m) return null;
  const [word, day] = /^\d/.test(m[1]) ? [m[2], m[1]] : [m[1], m[2]];
  const month = MONTHS.indexOf(word.slice(0, 3)) + 1;
  if (month === 0 || (word.length > 3 && !['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'sept'].includes(word))) return null;
  const iso = `${m[3]}-${String(month).padStart(2, '0')}-${day.padStart(2, '0')}`;
  return isCalendarDate(iso) ? iso : null;
}

/** Why a row can't go in as it stands. `finish` and `level` the club can settle in the preview; the rest need the spreadsheet. */
export type ImportProblem =
  | { field: 'year'; code: 'missing' | 'bad' }
  | { field: 'team' | 'event'; code: 'missing' | 'too_long' }
  | { field: 'where'; code: 'too_long' }
  | { field: 'level'; code: 'missing' | 'unknown'; seen: string }
  | { field: 'finish'; code: 'missing' | 'unknown'; seen: string }
  | { field: 'formula' };

/** One pasted row as read. `line` is its line in the paste (1 = the first), so the preview can point at it. */
export type ImportRow = {
  line: number;
  year: number | null;
  team: string;
  event: string;
  eventLevel: TrophyLevel | null;
  finish: TrophyFinish | null;
  finishText: string | null;
  where: string | null;
  wonOn: string | null;
  /** How a cell was read when it was not said in our words ("Prov" read as Provincial). */
  read: Array<{ field: 'level' | 'finish'; seen: string }>;
  /** A day the paste gave that was not read, or that does not fit the year: the row goes in without one. */
  dateDropped: string | null;
  problems: ImportProblem[];
};

export type ImportRead = {
  /** The columns found, in paste order; null where a column was left out (not one we read). */
  columns: Array<ImportColumn | null>;
  /** Header cells we did not read, said once ("Players", "Notes"). */
  skippedColumns: string[];
  hadHeader: boolean;
  rows: ImportRow[];
  /** True when the paste held more rows than one import takes; the rest are not read (and the preview says so). */
  overLimit: boolean;
};

/** Split the paste into cells: tabs (a spreadsheet's copy), or commas when no line holds a tab. A quoted cell keeps its commas.
 *  Each keeps its line in the paste (a blank line is skipped but still counted), so "Line 12" is the club's own line 12. */
function splitCells(text: string): Array<{ line: number; cells: string[] }> {
  const lines = text.replace(/\r\n?/g, '\n').split('\n').map((l, i) => ({ line: i + 1, l })).filter(x => x.l.trim() !== '');
  const tabs = lines.some(x => x.l.includes('\t'));
  return lines.map(x => ({ line: x.line, cells: tabs ? x.l.split('\t') : splitCsvLine(x.l) }));
}
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell.trim() === '') { quoted = true; cell = ''; }
    else if (c === ',') { out.push(cell); cell = ''; }
    else cell += c;
  }
  out.push(cell);
  return out;
}

/** A header row: at least two of its cells name a column we read, and none of them is a year. */
function headerColumns(cells: string[]): Array<ImportColumn | null> | null {
  const cols = cells.map(c => {
    const f = fold(c);
    return (Object.keys(HEADER_WORDS) as ImportColumn[]).find(k => HEADER_WORDS[k].includes(f)) ?? null;
  });
  const known = cols.filter(Boolean).length;
  if (known < 2 || cells.some(c => /^\s*\d{4}\s*$/.test(c))) return null;
  // A column named twice keeps its first place; the second is left out.
  return cols.map((c, i) => (c && cols.indexOf(c) === i ? c : null));
}

const asCell = (v: string) => v.replace(/\p{Cc}/gu, ' ').replace(/\s+/g, ' ').trim();
const looksLikeFormula = (v: string) => /^[=]/.test(v);

/** Read one row's cells, by the columns found. */
function readRow(line: number, cells: string[], columns: Array<ImportColumn | null>, thisYear: number, today: string | null): ImportRow {
  const cell = (k: ImportColumn): string => { const i = columns.indexOf(k); return i >= 0 ? asCell(cells[i] ?? '') : ''; };
  const problems: ImportProblem[] = [];
  const read: ImportRow['read'] = [];
  if (columns.some((c, i) => c && looksLikeFormula(asCell(cells[i] ?? '')))) problems.push({ field: 'formula' });

  const yearRaw = cell('year');
  const year = readYear(yearRaw, thisYear);
  if (year === null) problems.push({ field: 'year', code: yearRaw ? 'bad' : 'missing' });

  const text = (k: 'team' | 'event', max: number): string => {
    const v = cleanText(cell(k), max);
    if (v === null) { problems.push({ field: k, code: 'missing' }); return ''; }
    if (v === 'too_long') { problems.push({ field: k, code: 'too_long' }); return cell(k).slice(0, max); }
    return v;
  };
  const team = text('team', TROPHY_MAX.team);
  const event = text('event', TROPHY_MAX.event);

  const levelRaw = cell('level');
  const eventLevel = readImportLevel(levelRaw);
  if (!eventLevel) problems.push({ field: 'level', code: levelRaw ? 'unknown' : 'missing', seen: levelRaw });
  else if (fold(levelRaw) !== fold(eventLevel.replace('_', ' '))) read.push({ field: 'level', seen: levelRaw });

  const finishRaw = cell('finish');
  const finish = readImportFinish(finishRaw);
  if (!finish) problems.push({ field: 'finish', code: finishRaw ? 'unknown' : 'missing', seen: finishRaw });
  else if (fold(finishRaw) !== finish) read.push({ field: 'finish', seen: finishRaw });

  const whereV = cleanText(cell('where'), TROPHY_MAX.where);
  if (whereV === 'too_long') problems.push({ field: 'where', code: 'too_long' });
  const where = whereV === 'too_long' ? null : whereV;

  // The day is optional: one that can't be read, or doesn't fit the year (mig 611: a calendar year either side), is dropped and
  // said, never an error (build prompt "The day it was won": a row without one is not an error).
  const dateRaw = cell('date');
  let wonOn: string | null = null;
  let dateDropped: string | null = null;
  if (dateRaw) {
    const d = readImportDate(dateRaw);
    // Never after today either (the window's own rule: a trophy is never dated in the future).
    if (d && year !== null && Math.abs(Number(d.slice(0, 4)) - year) <= 1 && (!today || d <= today)) wonOn = d;
    else dateDropped = dateRaw;
  }

  return { line, year, team, event, eventLevel, finish, finishText: null, where, wonOn, read, dateDropped, problems };
}

/**
 * Read a paste. The first line is a header when it names our columns (then any order works, and an unknown column such as
 * "Players" is left out); otherwise the drawing's order is assumed: year, team, event, level, finish, where, date.
 */
export function readImport(text: string, thisYear: number, today: string | null = null): ImportRead {
  const lines = splitCells(text.slice(0, IMPORT_MAX_CHARS));
  const header = lines.length ? headerColumns(lines[0].cells) : null;
  const columns: Array<ImportColumn | null> = header ?? [...IMPORT_COLUMNS];
  const skippedColumns = header ? lines[0].cells.map(asCell).filter((c, i) => c !== '' && header[i] === null) : [];
  const body = header ? lines.slice(1) : lines;
  const rows = body.slice(0, IMPORT_MAX_ROWS).map(x => readRow(x.line, x.cells, columns, thisYear, today));
  return { columns, skippedColumns, hadHeader: !!header, rows, overLimit: body.length > IMPORT_MAX_ROWS };
}

/** What the club settled in the preview for a row whose finish or level we didn't know. */
export type ImportFix = { finish?: TrophyFinish; finishText?: string; eventLevel?: TrophyLevel };

/** A row with the club's fixes applied: ready when nothing is left to look at. Another finish keeps the paste's own words. */
export function applyFix(row: ImportRow, fix: ImportFix | undefined): ImportRow {
  if (!fix) return row;
  // The club's fixes arrive from the browser: only one of our own levels and finishes is taken (review 2026-12-07).
  if (fix.eventLevel && !(TROPHY_LEVELS as readonly string[]).includes(fix.eventLevel)) fix = { ...fix, eventLevel: undefined };
  if (fix.finish && !(TROPHY_FINISHES as readonly string[]).includes(fix.finish)) fix = { ...fix, finish: undefined };
  let { finish, finishText, eventLevel, problems } = row;
  if (fix.eventLevel && problems.some(p => p.field === 'level')) {
    eventLevel = fix.eventLevel;
    problems = problems.filter(p => p.field !== 'level');
  }
  const finishProblem = problems.find(p => p.field === 'finish') as Extract<ImportProblem, { field: 'finish' }> | undefined;
  if (fix.finish && finishProblem) {
    if (fix.finish === 'other') {
      const words = cleanText(fix.finishText ?? finishProblem.seen, TROPHY_MAX.finishText);
      if (words && words !== 'too_long') { finish = 'other'; finishText = words; problems = problems.filter(p => p.field !== 'finish'); }
    } else {
      finish = fix.finish; finishText = null;
      problems = problems.filter(p => p.field !== 'finish');
    }
  }
  return { ...row, finish, finishText, eventLevel, problems };
}

export const isReady = (r: ImportRow): r is ImportRow & { year: number; eventLevel: TrophyLevel; finish: TrophyFinish } =>
  r.problems.length === 0 && r.year !== null && r.eventLevel !== null && r.finish !== null;
