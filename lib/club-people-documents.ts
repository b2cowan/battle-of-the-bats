/**
 * A PERSON'S DOCUMENTS — THE RULES, PURE (Board Ready Stage 3, Session 2; rulings 5, 6, 8, 17, 18). Everything here is a
 * function of rows already read, so the unit tests hold the rulings without a database.
 *
 *   · STATUS COMES FROM DATES ONLY (/legal finding 5): Up to date, Due soon, Expired, and Missing for a needed type the person
 *     holds none of. It can never read as a judgment of the person. A document with no expiry is Up to date for as long as it
 *     is held. A date is Expired on the day it names ("expired today", the reminder's own words), so the last good day is the
 *     day before.
 *   · A person holds ONE CURRENT document per type: the latest not renewed (`superseded_by` null). Renewing adds the next one
 *     and the earlier one stays as a dated line; its file goes 30 days later.
 *   · NEEDED FOR (ruling 18): the LIVE roles of the person that name the type, one label each. An ended role needs nothing, and
 *     a person not helping now is never Missing (/legal §2) but still shows what they hold.
 *   · A RETIRED type stops being needed; a document of it already held still shows, with its status from its dates.
 */

import { addCalendarDays, daysBetweenDateStrings } from './timezone';
import { roleMatchesKey, type NeedRole } from './club-document-types';

export type DocStatus = 'missing' | 'expired' | 'soon' | 'ok';

/** The statuses as the club reads them (words record: "Up to date", not "Valid"). */
export const STATUS_WORDS: Record<DocStatus, string> = { missing: 'Missing', expired: 'Expired', soon: 'Due soon', ok: 'Up to date' };

/** Worst first: the order a band lists them in (ruling 8: Missing, Expired, Due soon, Up to date). */
export const STATUS_ORDER: readonly DocStatus[] = ['missing', 'expired', 'soon', 'ok'];

/** A held document's status on `today` (YYYY-MM-DD, the club's day). `dueSoonDays` is the club's own window (30, 60 or 90). */
export function documentStatus(expiresOn: string | null, today: string, dueSoonDays: number): Exclude<DocStatus, 'missing'> {
  if (!expiresOn) return 'ok';
  const left = daysBetweenDateStrings(today, expiresOn);
  if (left <= 0) return 'expired';
  return left <= dueSoonDays ? 'soon' : 'ok';
}

/** The first day the document reads Due soon (its expiry minus the window), for the sweep and the "within N days" count. */
export const dueSoonStarts = (expiresOn: string, dueSoonDays: number): string => addCalendarDays(expiresOn, -dueSoonDays);

export interface TypeRule { id: string; name: string; neededBy: readonly string[]; retired: boolean; lastsMonths: number | null }
export interface RoleForNeed extends NeedRole { label: string }

/** The labels of a person's live roles that name this type, once each, in the roles' own order. Empty when none (or retired). */
export function neededFor(roles: readonly RoleForNeed[], type: Pick<TypeRule, 'neededBy' | 'retired'>): string[] {
  if (type.retired || type.neededBy.length === 0) return [];
  const out: string[] = [];
  for (const r of roles) {
    if (!r.live || !type.neededBy.some(k => roleMatchesKey(r, k))) continue;
    if (!out.includes(r.label)) out.push(r.label);
  }
  return out;
}

/** A stored document, as the rules read it. */
export interface HeldDoc {
  id: string;
  typeId: string;
  receivedOn: string;
  expiresOn: string | null;
  supersededBy: string | null;
  createdAt: string;
}

/** A stored document row (club_helper_documents' own column names), as every People read selects it. */
export interface HeldDocRow { id: string; type_id: string; received_on: string; expires_on: string | null; superseded_by: string | null; created_at: string }
/** The one mapping from a stored row to what the rules read (Session 3: the card, the tab, the sweep, the warning, your own). */
export const heldFromRow = (r: HeldDocRow): HeldDoc => ({
  id: String(r.id), typeId: String(r.type_id), receivedOn: String(r.received_on), expiresOn: r.expires_on ?? null,
  supersededBy: r.superseded_by ?? null, createdAt: String(r.created_at),
});

export interface DocLine<D extends HeldDoc = HeldDoc> {
  type: TypeRule;
  /** The roles that need it ("Head coach, House league coach"); empty when the person holds it without needing it. */
  neededFor: string[];
  status: DocStatus;
  /** The current document; null for Missing. */
  doc: D | null;
}

/**
 * The lines of a person's Documents card: one per type they hold a current document of or need, worst status first, then by
 * type name. A needed type with none held is a Missing line (never for someone not helping now).
 */
export function buildDocLines<D extends HeldDoc>(opts: {
  roles: readonly RoleForNeed[];
  live: boolean;
  types: readonly TypeRule[];
  docs: readonly D[];
  today: string;
  dueSoonDays: number;
}): { lines: DocLine<D>[]; earlier: D[] } {
  const currentOf = new Map<string, D>();
  const earlier: D[] = [];
  // The latest received (then created) not-renewed document of a type is the current one; a second not-renewed copy is an older line.
  const sorted = [...opts.docs].sort((a, b) => b.receivedOn.localeCompare(a.receivedOn) || b.createdAt.localeCompare(a.createdAt));
  for (const d of sorted) {
    if (d.supersededBy == null && !currentOf.has(d.typeId)) currentOf.set(d.typeId, d);
    else earlier.push(d);
  }
  const lines: DocLine<D>[] = [];
  for (const type of opts.types) {
    const doc = currentOf.get(type.id) ?? null;
    const nf = opts.live ? neededFor(opts.roles, type) : [];
    if (doc) lines.push({ type, neededFor: nf, status: documentStatus(doc.expiresOn, opts.today, opts.dueSoonDays), doc });
    else if (nf.length > 0) lines.push({ type, neededFor: nf, status: 'missing', doc: null });
  }
  lines.sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || a.type.name.localeCompare(b.type.name));
  return { lines, earlier };
}

/** What a renewal changes: the earlier copy's file goes 30 days after the new one is added; its dates stay. */
export const RENEWAL_FILE_DAYS = 30;

/** A typed date as stored: a real calendar day in YYYY-MM-DD, or null. */
export function readDay(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]) ? raw.trim() : null;
}

/** The size the product allows a saved file (the permit files' limit). */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** The two People settings that are a choice from a list: the one list the saved read, the save check and the Settings card all use. */
export const DUE_SOON_CHOICES = [30, 60, 90] as const;
// 'when_stopped' is stored as before and now MEANS "30 days after the last live role ended" (walk §675, call 3; no migration:
// the value is the same). The retention sweep that acts on it is Session 4's and must read it that way.
export const FILE_CLOCKS = ['when_stopped', '12_months', '36_months', 'until_deleted'] as const;
export type DueSoonDays = (typeof DUE_SOON_CHOICES)[number];
export type FileClock = (typeof FILE_CLOCKS)[number];
