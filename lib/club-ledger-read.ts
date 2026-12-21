import 'server-only';
import { loadFiscalSetting } from './club-fiscal-year-server';
import { closedThrough, withoutClosings, type FiscalSetting } from './club-fiscal-year';
import { supabaseAdmin } from './supabase-admin';
import { getClubOwnedLedgers, getLedgerById, resolvePersonNamer } from './db';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { mayBeOnline, onlinePaymentsOfLines, type LineOnlinePayment } from './online-payment-of-line';
import { CLOSED_YEAR_REFUND_WORDS, LEDGER_ONLINE_WORDS } from './hand-refund-words';
import { formatStoredDate } from './timezone';
import { bookInScope } from './club-team-route';
import { bookWindow, isMoneyIn, type BookLineFacts } from './club-money-figures';
import { howItCame, installmentLineWords, requestLineWords } from './club-money-words';
import { paymentMethodWord } from './house-league-money-words';
import {
  NOT_FILED_ID, SOURCE_MODULE, findLoopRecord, isSourcedLine, isTransfer, ledgerCategory, ledgerFiling,
  lineCategoryWord, lineType, type ExportableLine, type Filing, type FilingFacts, type LedgerFiling, type LedgerKind, type LineStatus, type LineType,
} from './club-ledger';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ONE CLUB BOOK, READ WHOLE (Club Tier Stage 3a, C14 and Ask 6 — the Ledger tab's read).
 *
 *   · every row walked for the balances (no 1,000-row cap — C14), oldest first;
 *   · a date window, with a Starting balance (everything before it) so the running balance is true
 *     from the first row, and an Ending balance;
 *   · the Balance ALL-TIME — one scope, so the Overview and the Ledger never print two balances;
 *   · every line IN THE WINDOW comes back — every status, every type — each worded from its source where it has
 *     one, who recorded it, and what may be done with it on the ledger (the line window's door);
 *   · ⚖ NO FILTER IS APPLIED HERE (owner 2026-10-09, "the club's Ledger filters like the coach's"): Type, Status,
 *     Category and Item narrow the window on the screen, at once, and their lists and counts are worked out there
 *     from these rows. Only a new book or a new window reads again. It used to filter and page here, so every tick
 *     was a round trip, and the table changed twice — its balance with the pills, its lines when the answer landed.
 *
 * The balances need every line of the book; the words need only the window's. So the walk is whole, and the
 * lookups behind the words (sources, partners, payees, names) run for the window alone, together.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export type { LineStatus };

interface BookLine extends BookLineFacts, FilingFacts {
  description: string;
  sourceModule: string | null;
  sourceEntityId: string | null;
  linkedEntryId: string | null;
  paymentMethod: string | null;
  payeeId: string | null;
  payeePayer: string | null;
  notes: string | null;
  createdBy: string | null;
  voidReason: string | null;
  voidedBy: string | null;
  voidedAt: string | null;
  /** The day a pending line from a closed fiscal year was written, kept when it cleared (mig 318). */
  writtenOn: string | null;
  /** The day a hand refund was really sent, when that day fell in a closed fiscal year and the line went in on the day it
   *  was written (mig 647; Online payments Stage 4, C3). */
  sentOn: string | null;
}

export interface BookRowOut {
  id: string;
  date: string;
  what: string;
  detail: string | null;
  /** The category the line is FILED under (Club Tier Stage 3b, C14 — `filedCategory`): its budget word's
   *  category, the loop's own ("From the teams", "Team support"), "Not filed", or none (a transfer). */
  category: string | null;
  /** The ITEM the line is filed under — the Ledger's Item column (`ledgerItem`): its word's item, the allocation a
   *  received installment belongs to, a request's own item. Null when not filed, a transfer, a house-league fee. */
  item: string | null;
  /** The whole word, for the line window's "Filed under" (Ask 4a): a typed line's word, or the word a loop
   *  line files itself under (`byItsSource`, read-only). Null on a transfer and on a line not filed yet. */
  filedUnder: Filing | null;
  /** The free-text category a line typed before 3b carries — kept, shown as history, never a filing. */
  legacyCategory: string | null;
  type: LineType;
  moneyOut: number | null;
  moneyIn: number | null;
  /** Posted balance after the line; a pending line shows the balance before it; a void line none. */
  balance: number | null;
  status: LineStatus;
  /** Where the line came from, for its window's one door. */
  source:
    | { kind: 'allocation'; allocationId: string | null; splitId: string | null; installmentId: string | null; teamId: string | null }
    | { kind: 'request'; requestId: string | null; teamId: string | null }
    | { kind: 'league_fee'; registrationId: string | null }
    | { kind: 'sponsorship_deal'; dealId: string | null }
    /** Board Ready Stage 5 Part 4 (mig 578): a paid event sign-up marked received on Who's coming. */
    | { kind: 'club_event'; paymentId: string | null }
    /** Board Ready Stage 7 Session 4 (mig 668): a camp sign-up's payment, refund or reversal; the id is the camp's money record. */
    | { kind: 'club_camp'; recordId: string | null }
    | { kind: 'transfer'; partnerLedgerId: string | null; partnerLedgerName: string | null }
    | { kind: 'hand' };
  /** What the ledger lets you do with it: edit + void a hand line, void both halves of a club
   *  transfer, nothing for a line from a source or on a team's book. */
  can: { edit: boolean; void: 'line' | 'both_halves' | null };
  /** Dated in the club's CLOSED fiscal years, on a book the club owns (Stage 3c, Ask 8d): no edit, void, undo or
   *  reverse is offered (`can` is empty) — to change it, reopen the year. */
  locked: boolean;
  /** A PENDING line in a closed year: the one change allowed — it clears, posted and dated the day it clears in the
   *  open year (call 2). The window's one action on a locked line. */
  clears: boolean;
  /** The day it was written, when a closed year's pending line cleared (shown beside its date). */
  writtenOn: string | null;
  /** A hand refund sent in a closed fiscal year and booked on a later day: the day it was sent ("Sent {day}", C3). */
  sentOn: string | null;
  /** The online payment that wrote this line, for its window's door back to the payment and the search's receipt number
   *  (Online payments Stage 4, C2). Null on every other line. */
  onlinePayment: LineOnlinePayment | null;
  recordedBy: string | null;
  recordedAt: string;
  voided: null | { reason: string | null; by: string | null; at: string | null };
  description: string;
  notes: string | null;
  paymentMethod: string | null;
  payeeId: string | null;
  payeeName: string | null;
}

export interface BookRead {
  ledger: { id: string; name: string; kind: LedgerKind; entityId: string | null };
  /** The club's books are closed through this day (its newest closed fiscal year's last day), or null — a line on
   *  or before it is `locked` (Stage 3c). Null on a team's book (the coaches', never locked for the club's year). */
  closedThrough: string | null;
  /** The club's fiscal years as the screen needs them (Stage 3c): its first month and its rows, without who closed
   *  them or the closings — so every window answers "is this day locked, in which year, can it be reopened" with the
   *  one rule (`lockedIn`), never a fetch per date. Null on a team's book. */
  fiscal: FiscalSetting | null;
  /** The item a tournament's or a season's own money files itself under (a tournament's "Entry fees", a season's fee word),
   *  by its stable key, never its name (Online payments Stage 4, C5: Add an entry says once that those payments are already
   *  in this book). Null on every other book, and before the program has written its first line. */
  programItemId: string | null;
  balance: number;
  startingBalance: number;
  endingBalance: number;
  window: { from: string | null; to: string | null };
  /** Every line in the window, oldest first — every status and type; the screen filters them (owner 2026-10-09). */
  rows: BookRowOut[];
}

/** The columns a line's FILING reads — its word, its source, and a transfer's other half's book kind. */
const FILING_SELECT = 'entry_type, category, source_module, budget_category_id, budget_item_id, budget_categories ( name ), budget_items ( name ), partner:linked_entry_id ( accounting_ledgers ( entity_type ) )';

function filingFacts(r: Record<string, any>): FilingFacts {
  return {
    entryType: r.entry_type, category: r.category ?? null, sourceModule: r.source_module ?? null,
    budgetCategoryId: r.budget_category_id ?? null, budgetCategoryName: r.budget_categories?.name ?? null,
    budgetItemId: r.budget_item_id ?? null, budgetItemName: r.budget_items?.name ?? null,
    partnerKind: r.partner?.accounting_ledgers?.entity_type ?? null,
  };
}

function mapLine(r: Record<string, any>): BookLine {
  return {
    ...filingFacts(r),
    id: r.id, entryDate: r.entry_date, createdAt: r.created_at, amount: Number(r.amount),
    status: r.status, description: r.description,
    sourceEntityId: r.source_entity_id ?? null,
    linkedEntryId: r.linked_entry_id ?? null, paymentMethod: r.payment_method ?? null,
    payeeId: r.payee_id ?? null, payeePayer: r.payee_payer ?? null, notes: r.notes ?? null,
    createdBy: r.created_by ?? null, voidReason: r.void_reason ?? null, voidedBy: r.voided_by ?? null,
    voidedAt: r.voided_at ?? null,
    writtenOn: r.written_on ?? null,
    sentOn: r.sent_on ?? null,
  };
}

/**
 * The Category filter's list (Club Tier Stage 3b, C14): the categories the club's lines are FILED under —
 * the budget's categories (the club's own and the product's), the loop's own, and "Not filed" — across
 * its non-team books, never a team's words. Every row, not the first 1,000.
 */
export async function clubCategories(orgId: string): Promise<string[]> {
  const ledgers = await getClubOwnedLedgers(orgId);
  const kindOf = new Map(ledgers.map(l => [l.id, l.entityType as LedgerKind] as const));
  const rows = await fetchAllIn<Record<string, any>>(ledgers.map(l => l.id), (c, a, b) =>
    supabaseAdmin.from('accounting_entries').select(`ledger_id, ${FILING_SELECT}`)
      .in('ledger_id', c).order('id').range(a, b));
  const words = new Set<string>();
  for (const r of rows) {
    // The same rule the column reads (`ledgerCategory`), so every category a row shows can be filtered on.
    const w = ledgerCategory(filingFacts(r), kindOf.get(r.ledger_id)!);
    if (w) words.add(w);
  }
  return [...words].sort((x, y) => x.localeCompare(y));
}

const INST_SELECT = 'id, split_id, installment_number, accounting_entry_id, paid_method, paid_reference, rep_allocation_splits ( id, team_id, allocation_id, rep_cost_allocations ( description ) )';
const REQ_SELECT = 'id, team_id, description, accounting_entry_id';

/**
 * The installments behind some lines, keyed the two ways `findLoopRecord` traces a loop line: by its source (3a
 * on) and by either half's link (a line written before 3a). One read for the book's filing and the page's words.
 */
async function installmentsFor(orgId: string, lines: readonly BookLine[]) {
  const linkIds = [...new Set(lines.flatMap(l => [l.id, l.linkedEntryId]).filter((v): v is string => !!v))];
  const sourceIds = lines.filter(l => l.sourceModule === SOURCE_MODULE.installment && l.sourceEntityId).map(l => l.sourceEntityId!);
  const [byLink, bySource] = await Promise.all([
    fetchAllIn<Record<string, any>>(linkIds, (c, a, b) =>
      supabaseAdmin.from('rep_allocation_installments').select(INST_SELECT).eq('org_id', orgId).in('accounting_entry_id', c).order('id').range(a, b)),
    fetchAllIn<Record<string, any>>(sourceIds, (c, a, b) =>
      supabaseAdmin.from('rep_allocation_installments').select(INST_SELECT).eq('org_id', orgId).in('id', c).order('id').range(a, b)),
  ]);
  const rows = [...byLink, ...bySource];
  return {
    rows,
    byEntry: new Map(byLink.map(i => [i.accounting_entry_id as string, i] as const)),
    byId: new Map(rows.map(i => [i.id as string, i] as const)),
  };
}

type AllocationOf = ReadonlyMap<string, { id: string; description: string }>;

/**
 * The allocation each received installment on the book belongs to — the item it files under ("From the teams ›
 * Diamond fees 2026"). Read for the WHOLE book, not the page: the Item filter narrows every row and its list is
 * every item on the book. The trace is the page's own (`findLoopRecord`: the source, else either half's link),
 * and the line's filing reads this one map, so a line can never file one way in the column and another in the
 * filter.
 */
async function allocationsOf(orgId: string, lines: readonly BookLine[]): Promise<AllocationOf> {
  const loop = lines.filter(l => lineType(l) === 'team_allocations');
  const out = new Map<string, { id: string; description: string }>();
  if (loop.length === 0) return out;
  const inst = await installmentsFor(orgId, loop);
  for (const l of loop) {
    const split = findLoopRecord(l, SOURCE_MODULE.installment, inst.byId, inst.byEntry)?.rep_allocation_splits;
    if (split?.allocation_id) out.set(l.id, { id: split.allocation_id, description: split.rep_cost_allocations?.description ?? 'Club allocation' });
  }
  return out;
}

/** Everything the page's words need, read together for the page's lines only. */
async function lookupsFor(orgId: string, page: readonly BookLine[]) {
  const linkIds = [...new Set(page.flatMap(l => [l.id, l.linkedEntryId]).filter((v): v is string => !!v))];
  const partnerIds = [...new Set(page.map(l => l.linkedEntryId).filter((v): v is string => !!v))];
  const sourced = (module: string) => page.filter(l => l.sourceModule === module && l.sourceEntityId).map(l => l.sourceEntityId!);

  const [partners, inst, reqByLink, reqById, payees, teams, nameOf, online] = await Promise.all([
    fetchAllIn<{ id: string; ledger_id: string }>(partnerIds, (c, a, b) =>
      supabaseAdmin.from('accounting_entries').select('id, ledger_id').in('id', c).order('id').range(a, b)),
    installmentsFor(orgId, page),
    fetchAllIn<Record<string, any>>(linkIds, (c, a, b) =>
      supabaseAdmin.from('rep_team_payment_requests').select(REQ_SELECT).eq('org_id', orgId).in('accounting_entry_id', c).order('id').range(a, b)),
    fetchAllIn<Record<string, any>>(sourced(SOURCE_MODULE.request), (c, a, b) =>
      supabaseAdmin.from('rep_team_payment_requests').select(REQ_SELECT).eq('org_id', orgId).in('id', c).order('id').range(a, b)),
    fetchAllIn<{ id: string; name: string }>(page.map(l => l.payeeId).filter((v): v is string => !!v), (c, a, b) =>
      supabaseAdmin.from('org_payees').select('id, name').eq('org_id', orgId).in('id', c).order('id').range(a, b)),
    fetchAll<{ id: string; name: string }>((a, b) =>
      supabaseAdmin.from('rep_teams').select('id, name').eq('org_id', orgId).order('id').range(a, b)),
    resolvePersonNamer(orgId, page.flatMap(l => [l.createdBy, l.voidedBy])),
    // Stage 4 C2: the online payment behind a line, asked only of the lines a payment's sources write.
    onlinePaymentsOfLines(orgId, page.filter(l => mayBeOnline(l.sourceModule)).map(l => l.id)),
  ]);

  const splitIds = [...new Set(inst.rows.map(i => i.split_id as string))];
  const [ledgers, splitInstallments] = await Promise.all([
    fetchAllIn<{ id: string; name: string; entity_type: string; entity_id: string | null }>([...new Set(partners.map(p => p.ledger_id))], (c, a, b) =>
      supabaseAdmin.from('accounting_ledgers').select('id, name, entity_type, entity_id').eq('org_id', orgId).in('id', c).order('id').range(a, b)),
    fetchAllIn<{ split_id: string }>(splitIds, (c, a, b) =>
      supabaseAdmin.from('rep_allocation_installments').select('split_id').in('split_id', c).order('id').range(a, b)),
  ]);

  const countBySplit = new Map<string, number>();
  for (const r of splitInstallments) countBySplit.set(r.split_id, (countBySplit.get(r.split_id) ?? 0) + 1);
  const partnerLedger = new Map(partners.map(p => [p.id, p.ledger_id]));
  const ledgerById = new Map(ledgers.map(l => [l.id, l]));
  const reqByEntry = new Map(reqByLink.map(r => [r.accounting_entry_id as string, r] as const));
  const reqByIdMap = new Map([...reqByLink, ...reqById].map(r => [r.id as string, r] as const));

  return {
    teamName: new Map(teams.map(t => [t.id, t.name])),
    payeeName: new Map(payees.map(p => [p.id, p.name])),
    nameOf,
    countBySplit,
    onlineOf: (l: BookLine): LineOnlinePayment | null => online.get(l.id) ?? null,
    partnerOf: (l: BookLine) => {
      const id = l.linkedEntryId ? partnerLedger.get(l.linkedEntryId) ?? null : null;
      return id ? ledgerById.get(id) ?? null : null;
    },
    /** The installment / request a line belongs to (`findLoopRecord`: by its source, else either half's link — pre-3a). */
    installmentOf: (l: BookLine) => findLoopRecord(l, SOURCE_MODULE.installment, inst.byId, inst.byEntry) ?? null,
    requestOf: (l: BookLine) => findLoopRecord(l, SOURCE_MODULE.request, reqByIdMap, reqByEntry) ?? null,
  };
}

type Lookups = Awaited<ReturnType<typeof lookupsFor>>;

/** How a line was paid, as the ledger reads it: a stored key ("online_card", "etransfer") in the product's own words
 *  ("Online, card", "E-transfer"); a typed phrase ("Cheque 214") is already words and passes through. */
function storedHow(method: string | null): string | null {
  return method ? paymentMethodWord(method) : null;
}

/** One line, worded, with what may be done with it. */
function shapeLine(
  l: BookLine,
  balance: number | null,
  book: { kind: LedgerKind; entityId: string | null; orgName: string; closedThrough: string | null },
  x: Lookups,
  filed: LedgerFiling,
): BookRowOut {
  const type = lineType(l);
  const partner = x.partnerOf(l);
  const partnerTeam = partner?.entity_type === 'team' && partner.entity_id ? x.teamName.get(partner.entity_id) ?? null : null;
  const ownTeam = book.kind === 'team' && book.entityId ? x.teamName.get(book.entityId) ?? null : null;
  const inst = x.installmentOf(l);
  const req = x.requestOf(l);
  const moneyIn = isMoneyIn(l);
  const payeeName = l.payeeId ? x.payeeName.get(l.payeeId) ?? null : l.payeePayer;

  let what = l.description;
  let detail: string | null = null;
  let source: BookRowOut['source'] = { kind: 'hand' };
  if (type === 'team_allocations') {
    const split = inst?.rep_allocation_splits;
    const team = (split?.team_id ? x.teamName.get(split.team_id) : null) ?? partnerTeam ?? ownTeam;
    if (inst && team) {
      const words = installmentLineWords({
        teamName: team, orgName: book.orgName, allocation: split?.rep_cost_allocations?.description ?? 'Club allocation',
        number: inst.installment_number, of: x.countBySplit.get(inst.split_id) ?? 1,
      });
      what = book.kind === 'team' ? words.team : words.club;
    } else if (team && book.kind !== 'team') {
      what = `Allocation received · ${team}`;
    }
    detail = howItCame(inst?.paid_method ?? null, inst?.paid_reference ?? null) ?? storedHow(l.paymentMethod);
    source = { kind: 'allocation', allocationId: split?.allocation_id ?? null, splitId: inst?.split_id ?? null, installmentId: inst?.id ?? null, teamId: split?.team_id ?? null };
  } else if (type === 'team_support') {
    const team = (req?.team_id ? x.teamName.get(req.team_id) : null) ?? partnerTeam;
    if (team && book.kind !== 'team') {
      what = requestLineWords({
        teamName: team, orgName: book.orgName, description: req?.description ?? l.description,
        requestType: moneyIn ? 'payment_to_org' : 'charge_to_org',
      }).club;
    }
    detail = [storedHow(l.paymentMethod), 'request'].filter(Boolean).join(' · ');
    source = { kind: 'request', requestId: req?.id ?? null, teamId: req?.team_id ?? null };
  } else if (type === 'house_league_fees') {
    // Who paid and how it came — a card or bank payment stamps the guardian's name when it lands (online-payment-landing).
    detail = [payeeName, storedHow(l.paymentMethod)].filter(Boolean).join(' · ') || null;
    source = { kind: 'league_fee', registrationId: l.sourceEntityId };
  } else if (l.sourceModule === SOURCE_MODULE.sponsorshipDeal) {
    // A sponsor's payment (Part 3a): "Cheque 004417", and its invoice ("Invoice 2027-014 · from Sponsorships", round 1 tab 7).
    detail = [storedHow(l.paymentMethod), l.notes ? `${l.notes} · from Sponsorships` : 'from Sponsorships'].filter(Boolean).join(' · ');
    source = { kind: 'sponsorship_deal', dealId: l.sourceEntityId };
  } else if (l.sourceModule === SOURCE_MODULE.clubEvent || l.sourceModule === SOURCE_MODULE.clubEventTeamBill) {
    // A paid event sign-up marked received (Part 4): how it came and its reference ("E-transfer abc", "Reference AB12CD34").
    // A team's bill for event tickets confirmed received (Part 5, mig 629) is the same record: its one line in the team's book
    // links to the bill too (part 2b, /review 2a (b)), never a hand line.
    // dot-join-ok: the line's quiet caption, two items at most (the table standard's own exception).
    detail = [storedHow(l.paymentMethod), l.notes].filter(Boolean).join(' · ') || null;
    source = { kind: 'club_event', paymentId: l.sourceEntityId };
  } else if (l.sourceModule === SOURCE_MODULE.clubCamp) {
    // A camp sign-up's payment, refund or reversal: how it came and its reference ("E-transfer · Reference AB12CD34").
    // dot-join-ok: the line's quiet caption, two items at most (the table standard's own exception).
    detail = [storedHow(l.paymentMethod), l.notes].filter(Boolean).join(' · ') || null;
    source = { kind: 'club_camp', recordId: l.sourceEntityId };
  } else if (type === 'transfer') {
    const other = partner?.name ?? 'another book';
    what = moneyIn ? `From ${other}` : `To ${other}`;
    detail = [l.description, 'transfer'].filter(Boolean).join(' · ');
    source = { kind: 'transfer', partnerLedgerId: partner?.id ?? null, partnerLedgerName: partner?.name ?? null };
  } else {
    detail = [payeeName, storedHow(l.paymentMethod)].filter(Boolean).join(' · ') || null;
  }

  /* Online payments Stage 4: the payment's receipt number (C2, drawing tab 5: "Online, card · receipt 1041") and, for a hand
     refund sent in a closed fiscal year, the day it was sent (C3, "Sent Aug 28, 2026") close the caption. What the row prints
     is what the search finds (`ledgerRowMatches`), so a receipt number finds its lines with no second search rule. */
  const online = x.onlineOf(l);
  const tail = [
    online ? LEDGER_ONLINE_WORDS.searchText(online.receiptNo) : null,
    l.sentOn ? CLOSED_YEAR_REFUND_WORDS.caption(formatStoredDate(l.sentOn)) : null,
  ].filter(Boolean);
  // dot-join-ok: the line's quiet caption; the receipt and the sent day are short facts after it (drawing tab 5).
  if (tail.length) detail = [detail, ...tail].filter(Boolean).join(' · ');

  /* ⚖ WHAT THE LINE IS FILED UNDER (Ask 4a) — the one rule, read once by `readBook` (`ledgerFiling`): its own word,
     or for a loop line the word it files itself under by its source, read-only. A team's book is the coaches' (D1):
     nothing on it is the club's to file. "Not filed" is a null here (the window offers the picker). */
  const filedUnder = filed.filing && filed.filing.categoryId !== NOT_FILED_ID ? filed.filing : null;

  // ⚖ THE LOCK (Stage 3c): a line on a club-owned book dated in a closed fiscal year offers nothing but, if it is
  // pending, its clearing (a team's book is the coaches' and never locked for the club's year).
  const locked = book.kind !== 'team' && book.closedThrough !== null && l.entryDate <= book.closedThrough;
  const fixed = book.kind === 'team' || l.status === 'void' || locked || isSourcedLine(l, !!inst || !!req);
  const can: BookRowOut['can'] = fixed
    ? { edit: false, void: null }
    : isTransfer(l)
      ? { edit: false, void: partner?.entity_type !== 'team' ? 'both_halves' : null }
      : { edit: true, void: 'line' };

  return {
    id: l.id, date: l.entryDate, what, detail, category: filed.category, item: filed.item, filedUnder,
    // In words: a system key (a tournament refund's marker, mig 646, on the rare line written with no item) never shows raw.
    legacyCategory: filed.filing?.categoryId === NOT_FILED_ID && !isTransfer(l) ? lineCategoryWord(l) : null,
    // The Type filter's answer knows the book (Stage 4 D26: a tournament's or a season's online money takes its program's type);
    // `type` above only picks how the line is worded, by its source.
    type: lineType(l, book.kind),
    moneyOut: moneyIn ? null : l.amount, moneyIn: moneyIn ? l.amount : null,
    balance, status: l.status, source, can,
    locked, clears: locked && l.status === 'pending' && !isSourcedLine(l, !!inst || !!req), writtenOn: l.writtenOn,
    sentOn: l.sentOn, onlinePayment: online,
    recordedBy: x.nameOf(l.createdBy), recordedAt: l.createdAt,
    voided: l.status === 'void' ? { reason: l.voidReason, by: x.nameOf(l.voidedBy), at: l.voidedAt } : null,
    description: l.description, notes: l.notes, paymentMethod: l.paymentMethod, payeeId: l.payeeId, payeeName,
  };
}

/** The item a tournament's or a season's own writers file under (mig 342 `tournament_fee_book_settings`, mig 371
 *  `league_season_fee_words`), or null. */
async function programItemOf(kind: LedgerKind, entityId: string | null): Promise<string | null> {
  if (!entityId || (kind !== 'tournament' && kind !== 'league_season')) return null;
  // A tournament whose fee money doesn't post to its book (no club plan or add-on, or a free event) has no copy to warn of.
  if (kind === 'tournament') {
    const on = await supabaseAdmin.rpc('tournament_fee_book_on', { p_tournament: entityId });
    if (on.error) throw on.error;
    if (on.data !== true) return null;
  }
  const { data, error } = kind === 'tournament'
    ? await supabaseAdmin.from('tournament_fee_book_settings').select('item_id').eq('tournament_id', entityId).maybeSingle()
    : await supabaseAdmin.from('league_season_fee_words').select('item_id').eq('season_id', entityId).maybeSingle();
  if (error) throw error;
  return (data?.item_id as string | null) ?? null;
}

export async function readBook(
  orgId: string,
  orgName: string,
  ledgerId: string,
  opts: {
    from?: string | null; to?: string | null;
    /** The reader's teams (`teamIdsInScope`): a team book outside them reads as not found (B11). */
    scope?: Set<string> | null;
  } = {},
): Promise<BookRead | null> {
  const ledger = await getLedgerById(ledgerId, orgId);
  if (!ledger || !bookInScope(ledger, opts.scope ?? null)) return null;
  const kind = ledger.entityType as LedgerKind;

  const lines = fetchAll<Record<string, any>>((a, b) =>
    supabaseAdmin.from('accounting_entries').select(`*, ${FILING_SELECT}`).eq('ledger_id', ledgerId)
      .order('entry_date').order('created_at').order('id').range(a, b)).then(rows => rows.map(mapLine));
  const [all, allocationOf, setting, programItemId] = await Promise.all([
    lines,
    kind === 'team' ? Promise.resolve(new Map() as AllocationOf) : lines.then(ls => allocationsOf(orgId, ls)),
    kind === 'team' ? Promise.resolve(null) : loadFiscalSetting(orgId),
    programItemOf(kind, ledger.entityId),
  ]);
  const through = setting ? closedThrough(setting) : null;

  // Every line filed ONCE (`ledgerFiling`): the Category and Item columns, both filters, the items list and the line
  // window all read this, so none of them can file a line differently from another.
  const filed = new Map(all.map(l => [l.id, ledgerFiling(l, kind, () => allocationOf.get(l.id) ?? null)] as const));

  const win = bookWindow(all, { from: opts.from ?? null, to: opts.to ?? null });
  const lookups = await lookupsFor(orgId, win.rows.map(r => r.line));
  const book = { kind, entityId: ledger.entityId, orgName, closedThrough: through };

  return {
    ledger: { id: ledger.id, name: ledger.name, kind, entityId: ledger.entityId },
    closedThrough: through,
    programItemId,
    fiscal: setting ? withoutClosings(setting) : null,
    balance: win.balance,
    startingBalance: win.startingBalance,
    endingBalance: win.endingBalance,
    window: { from: opts.from ?? null, to: opts.to ?? null },
    rows: win.rows.map(r => shapeLine(r.line, r.balance, book, lookups, filed.get(r.line.id)!)),
  };
}

/** Every line in the window, for the export (all statuses, all types): the whole period, not a page. */
export async function readBookForExport(
  orgId: string, orgName: string, ledgerId: string,
  window: { from?: string | null; to?: string | null; scope?: Set<string> | null },
): Promise<{ book: BookRead; lines: ExportableLine[] } | null> {
  const book = await readBook(orgId, orgName, ledgerId, window);
  if (!book) return null;
  const lines: ExportableLine[] = book.rows.map(r => ({
    date: r.date, what: r.what, detail: r.detail, category: r.category, item: r.item, type: r.type,
    moneyIn: r.moneyIn, moneyOut: r.moneyOut, status: r.status, recordedBy: r.recordedBy, voidReason: r.voided?.reason ?? null,
  }));
  return { book, lines };
}
