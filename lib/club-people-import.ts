/**
 * PEOPLE — ADD PEOPLE FROM A FILE, THE CHECK (Board Ready Stage 3, Session 1; drawing tab 2's note: "a spreadsheet with First
 * name, Last name, Email, Role and Team … check, then add. A row with no email is held at the check with 'Needs an email'").
 * PURE: the route reads the file (lib/import/*), this says what each row will do, and the add re-checks the same way before
 * writing. A held row is never added; nothing is guessed.
 *
 *   · Email is the fact a row is filed under (ruling 1): an address already in People adds the role to that person's row.
 *   · Role is the club's own role name; a name the club doesn't have yet is made, as "＋ New role" makes it.
 *   · Team is optional. It names a rep team, a house-league team, or "House league"; a name that matches none is held.
 */
import { getCell } from './import/tabular';
import type { ParsedImportFile } from './import/types';
import { looksLikeEmail, minorKey, normEmail } from './club-people-model';

export const PEOPLE_IMPORT_MAX_ROWS = 500;

/** `under18`: the row's "Under 18" cell says yes; its email is then a parent's (optional) and never matches anyone (mig 670). */
export interface ImportInputRow { line: number; first: string; last: string; email: string; role: string; team: string; under18?: boolean }
export type ImportProblem = 'no_email' | 'bad_email' | 'no_name' | 'no_role' | 'no_team' | 'twice';
export interface CheckedImportRow extends ImportInputRow {
  problem: ImportProblem | null;
  /** The person whose row the role joins, when the address is already in People. */
  joins: string | null;
  /** The role name is new to the club. */
  newRole: boolean;
  /** The "Where" choice the team names ('' = no team). */
  where: string;
}

const HEADERS = {
  first: ['first name', 'first', 'given name', 'firstname'],
  last: ['last name', 'last', 'surname', 'family name', 'lastname'],
  email: ['email', 'email address', 'e-mail'],
  role: ['role', 'job', 'position'],
  team: ['team', 'where'],
  under18: ['under 18', 'under18', 'under-18', 'minor', 'youth'],
};

// A marked row is read as under 18 unless the cell plainly says no: a club's own spelling ("✔", "Youth", "yes (16)") must never
// turn a teen into an adult row that is matched by an address.
const NO = new Set(['no', 'n', 'false', '0', '-', '–', '—', 'none', 'n/a', 'na']);
const isMarked = (cell: string): boolean => { const t = cell.trim().toLowerCase(); return t !== '' && !NO.has(t); };

export function rowsFromParsed(file: ParsedImportFile): ImportInputRow[] {
  return file.rows.map(r => ({
    line: r.rowNumber,
    first: getCell(r, HEADERS.first).value.trim(),
    last: getCell(r, HEADERS.last).value.trim(),
    email: getCell(r, HEADERS.email).value.trim(),
    role: getCell(r, HEADERS.role).value.trim().replace(/\s+/g, ' '),
    team: getCell(r, HEADERS.team).value.trim(),
    under18: isMarked(getCell(r, HEADERS.under18).value),
  })).filter(r => r.first || r.last || r.email || r.role || r.team);
}

export interface ImportCheckContext {
  /** Every address already in People → that person's name. */
  people: ReadonlyMap<string, string>;
  roleNames: readonly string[];
  /** People under 18 already in People, by `minorKey` (name and parent address) → that person's name. */
  minors?: ReadonlyMap<string, string>;
  /** The "Where" choices (value, label). */
  where: readonly { value: string; label: string; kind: string }[];
}

const fold = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

export function checkImportRows(rows: readonly ImportInputRow[], ctx: ImportCheckContext): CheckedImportRow[] {
  const roles = new Set(ctx.roleNames.map(fold));
  const seen = new Set<string>();
  return rows.map(r => {
    const email = normEmail(r.email);
    if (r.under18) return checkUnder18Row(r, email, ctx, roles, seen);
    const joins = email ? ctx.people.get(email) ?? null : null;
    const teamKey = fold(r.team);
    // One match or none: a name two places share (a rep and a house-league team, two running seasons) is held, never guessed.
    const named = ctx.where.filter(w => fold(w.label) === teamKey);
    const leagues = teamKey === 'house league' && !named.length ? ctx.where.filter(w => w.kind === 'league') : [];
    const matches = named.length ? named : leagues;
    const place = teamKey && matches.length === 1 ? matches[0] : undefined;
    let problem: ImportProblem | null = null;
    if (!r.email) problem = 'no_email';
    else if (!email || !looksLikeEmail(email)) problem = 'bad_email';
    else if (seen.has(email)) problem = 'twice';
    else if (!joins && (!r.first || !r.last)) problem = 'no_name';
    else if (!r.role) problem = 'no_role';
    else if (teamKey && !place) problem = 'no_team';
    if (email && !problem) seen.add(email);
    return {
      ...r, email: email ?? r.email, problem, joins, newRole: !!r.role && !roles.has(fold(r.role)), where: place?.value ?? '',
    };
  });
}

/**
 * A row marked Under 18: the email is a parent's and optional, it never matches anyone, and the same name with the same parent
 * address is the same person: a second FILE adds the role to the teen already in People, and a second ROW in one file is held as
 * "Already earlier in the file", as an adult's is. With no parent address there is nothing to say two rows are one person, so
 * each is its own.
 */
function checkUnder18Row(r: ImportInputRow, email: string | null, ctx: ImportCheckContext, roles: ReadonlySet<string>, seen: Set<string>): CheckedImportRow {
  const teamKey = fold(r.team);
  const named = ctx.where.filter(w => fold(w.label) === teamKey);
  const leagues = teamKey === 'house league' && !named.length ? ctx.where.filter(w => w.kind === 'league') : [];
  const matches = named.length ? named : leagues;
  const place = teamKey && matches.length === 1 ? matches[0] : undefined;
  const key = minorKey(r.first, r.last, email);
  const joins = key ? ctx.minors?.get(key) ?? null : null;
  let problem: ImportProblem | null = null;
  if (r.email && (!email || !looksLikeEmail(email))) problem = 'bad_email';
  else if (!r.first || !r.last) problem = 'no_name';
  else if (!r.role) problem = 'no_role';
  else if (key && seen.has(key)) problem = 'twice';
  else if (teamKey && !place) problem = 'no_team';
  if (key && !problem) seen.add(key);
  return { ...r, email: email ?? r.email, problem, joins, newRole: !!r.role && !roles.has(fold(r.role)), where: place?.value ?? '' };
}
