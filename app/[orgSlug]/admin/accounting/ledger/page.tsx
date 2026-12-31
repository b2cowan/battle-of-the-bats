'use client';
/**
 * Accounting › LEDGER (Club Tier Stage 3a, specimen 1 — Ask 6: the club's book reads EXACTLY like the
 * coach's Ledger; Ask 2 option B: the tab IS the book, the Book pill switches books).
 *
 *   top deck — what stays put whatever the filters say (owner 2026-09-02): the Book pill first (the
 *              club's books with their balances, Add ledger at its foot; opens on the General ledger),
 *              then Export, Tools and Add entry — lime, the one lime. ⚖ TOOLS (Ledger Parity D6, owner
 *              2026-10-02): a rare tool goes behind Tools, never a toolbar button — Transfer, a divider,
 *              Payees (no group headings over one item each, owner 2026-10-09); the coach's Ledger ends
 *              the same way. On a phone:
 *              the Book pill, Export, Tools (the ⋯ icon, a sheet) and Add entry as 44px icons.
 *   strip    — Type · Status · Category · Item · Date, quiet at rest (Status opens on Posted + Pending; Date
 *              on This month — the club's difference from the coach's Around today), and the book's
 *              Balance at the strip's right edge. A narrowed Type, Category or Item, or a Status without
 *              Posted, takes the Balance away (a balance over some of the entries belongs to nothing).
 *   the book — oldest first between a Starting and an Ending balance line (K-04), each naming its full
 *              date ("Starting balance · Jul 3, 2026" — D2; a row prints the day, D1); Date · What ·
 *              Category · Item · Money out · Money in · Balance · chevron in K-01 compact rows (⚖ Item:
 *              owner 2026-10-07 — since Ask 4a a club line carries the coach's whole word, so the club's
 *              book shows both halves of it, as the coach's always has); the What cell
 *              is the name, then the detail in quiet ink on the same line; no Source column; a pending
 *              line carries its chip and the balance before it, faint; the empty side of the pair blank;
 *              voids off the book until Status asks, then the void-row recipe. A card per entry on a
 *              phone — the shared kit's ONE card (K-25, D4). Every row opens its line's window; the
 *              name is its keyboard door at BODY weight (owner 2026-10-02 — the coach's look; D3).
 *
 * A team's book is NOT a Ledger book any more: the club reads a team through its account (Ask 5a), so
 * the Book pill lists the club's own books only, and a team book's old address forwards to the team.
 *
 * ⚖ PAYEES IS A WINDOW OVER THIS LEDGER (Club Tier Stage 3d, Ask 1 — Ledger Parity D8a ruled with D8): Tools › Payees
 * opens it here, and the Book, the filters and the period are there again when it closes. The retired Payees page's
 * addresses land here (proxy.ts): `?payees=1` opens the list, `?payee={id}` that payee — each read once on arrival,
 * then dropped from the address.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronRight, MoreHorizontal, Plus } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { useTournament } from '@/lib/tournament-context';
import { tournamentToday, addCalendarDays } from '@/lib/timezone';
import { resolveDateRangePreset, type DateRangeSelection } from '@/lib/coach-date-range';
import { LINE_TYPE_WORD, PROGRAM_LINE_TYPES, ledgerAskedLine, ledgerOpensAllTime, ledgerOptionCounts, type LineType } from '@/lib/club-ledger';
import { downloadCSVBlob, downloadXLSX, generateCSV, buildFilename } from '@/lib/export';
import { formulaSafe } from '@/lib/export/formula-safe';
import ExportMenu from '@/components/admin/ExportMenu';
import PageNotice, { useNotice } from '@/components/admin/kit/club/PageNotice';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import { LoadFailed, RepChip, repKit, useDeferredLoad, useLatestRead } from '@/components/admin/kit/club/RepKit';
import { CoachListToolbar, kit, ledgerKit } from '@/components/coaches/kit';
import { CoachToolbarMenu, CoachToolbarMenuItem, CoachToolbarMenuSeparator } from '@/components/coaches/CoachToolbarMenu';
import { ledgerBalanceLabel, ledgerRowDate, ledgerRowMatches, ledgerSearchWords } from '@/lib/ledger-format';
import { clubSharesPayees } from '@/lib/team-payee-scope';
import MultiSelectDropdown from '@/components/coaches/MultiSelectDropdown';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import DateRangeDropdown from '@/components/coaches/DateRangeDropdown';
import FilterGroup from '@/components/coaches/FilterGroup';
import SearchField from '@/components/shared/SearchField';
import tb from '@/components/admin/tournament/AdminToolbar.module.css';
import pill from '@/components/shared/FilterPill.module.css';
import { day, money, moneyFetch, moneyKit } from '@/components/admin/kit/club/money/MoneyKit';
import { AddEntryWindow, LineWindow, TransferWindow, useBudgetWords, type BookRef } from '@/components/admin/kit/club/money/LedgerWindows';
import AddLedgerWindow from '@/components/admin/kit/club/money/AddLedgerWindow';
import PayeesWindow from '@/components/admin/kit/club/money/PayeesWindow';
import type { BookRead, BookRowOut, LineStatus } from '@/lib/club-ledger-read';
import type { LedgerSummary } from '@/lib/types';
import LoadingState from '@/components/shared/LoadingState';

/** Lines the table draws before "Show more" — the whole window is already here; this only keeps a long one quick. */
const PAGE = 500;
const STATUS_REST: ReadonlySet<string> = new Set(['posted', 'pending']);
const STATUS_ORDER: LineStatus[] = ['posted', 'pending', 'void'];
/** "All" on Status — every line, voided ones included (Filter Counts D5, 2026-10-05). */
const STATUS_ALL: ReadonlySet<string> = new Set(STATUS_ORDER);
const STATUS_WORD: Record<LineStatus, string> = { posted: 'Posted', pending: 'Pending', void: 'Void' };
const TYPE_ORDER: LineType[] = ['expense', 'income', 'team_allocations', 'team_support', 'transfer', 'house_league_fees', 'tournament_fees', 'event_tickets', 'camp_fees', 'sponsorships'];
/** The club's book is not one season deep: its "Whole season" preset reads "All time". */
const DATE_LABELS = { season: 'All time' } as const;

type Read = BookRead & { canMove: boolean };

function seasonBoundsFor(today: string) {
  return { from: '2000-01-01', to: addCalendarDays(today, 366) };
}

export default function LedgerTab() {
  const { currentOrg, loading: orgLoading } = useOrg();
  const router = useRouter();
  const search = useSearchParams();
  const isPhone = useIsPhone();
  const slug = currentOrg?.slug ?? '';
  const shares = !!currentOrg && clubSharesPayees(currentOrg);
  const q = `orgSlug=${encodeURIComponent(slug)}`;
  const base = `/${slug}/admin/accounting`;
  const today = useMemo(() => tournamentToday(), []);
  const bounds = useMemo(() => seasonBoundsFor(today), [today]);

  const [books, setBooks] = useState<LedgerSummary[] | null>(null);
  const [booksFailed, setBooksFailed] = useState(false);
  const [types, setTypes] = useState<Set<string>>(() => new Set());
  /* ⚖ "ALL" MEANS ALL (Filter Counts D5, owner 2026-10-05). The pill's own rule is "empty = All"; this used to map
     an empty pick back to Posted + Pending, so ticking All left the voided lines hidden and All never ticked. The
     pick is kept as picked; the statuses the book reads are derived from it. */
  /* A door may arrive narrowed to a status (Stage 3c: the close question's "not cleared" row sends `?status=pending`). */
  const [pickedStatuses, setPickedStatuses] = useState<Set<string>>(() => {
    const wanted = (search.get('status') ?? '').split(',').filter(x => STATUS_ALL.has(x));
    return new Set(wanted.length ? wanted : STATUS_REST);
  });
  const statuses = pickedStatuses.size ? pickedStatuses : STATUS_ALL;
  /* ⚖ A DOOR CAN NARROW THE BOOK ON ARRIVAL (Club Tier Stage 3b): Budget vs. Actual's "behind the figure"
     panel opens "these lines in the Ledger" — `?category=&item=` (the filing) and `?from=&to=` (the year). */
  const [cats, setCats] = useState<Set<string>>(() => new Set(search.getAll('category').filter(Boolean)));
  const [items, setItems] = useState<Set<string>>(() => new Set(search.getAll('item').filter(Boolean)));
  /* The keyword search (owner 2026-11-24): words found in What (with its grey detail), Category or Item. Filtered here
     with the other narrowings, never sent to the book's read. */
  const [query, setQuery] = useState('');
  const [range, setRange] = useState<{ selection: DateRangeSelection; from: string; to: string }>(() => {
    const from = search.get('from'), to = search.get('to');
    if (from && to && /^\d{4}-\d{2}-\d{2}$/.test(from) && /^\d{4}-\d{2}-\d{2}$/.test(to)) return { selection: 'custom', from, to };
    /* ⚖ A tournament's or a season's book opens on All time from its door (13e B7, ask 13e-5 A: `bookLedgerHref`) — the
       registrations came in weeks before the event. Only a door sets it; the Ledger's own default is This month. */
    if (ledgerOpensAllTime(search)) {
      const all = resolveDateRangePreset('season', today, bounds);
      return { selection: 'season', from: all.from, to: all.to };
    }
    const r = resolveDateRangePreset('thisMonth', today, bounds);
    return { selection: 'thisMonth', from: r.from, to: r.to };
  });
  const [read, setRead] = useState<Read | null>(null);
  const [shownCount, setShownCount] = useState(PAGE);
  const [readFailed, setReadFailed] = useState(false);
  const [open, setOpen] = useState<BookRowOut | null>(null);
  const [win, setWin] = useState<'add' | 'transfer' | 'ledger' | null>(null);
  const { tournaments } = useTournament();
  const [notice, setNotice] = useNotice();
  /** The Payees window (Stage 3d): from Tools, or by the old page's address (`?payees=1`, `?payee=`) — read whenever it
   *  changes (a link followed while already here too), dropped below, and the window mounts once the address is clean
   *  (its Back step then starts from the clean Ledger — /review 2026-10-08). */
  const [payees, setPayees] = useState<{ payee: string | null } | null>(null);
  const askedPayee = search.get('payee');
  const askedList = search.get('payees') === '1';
  const askPayees = askedPayee ? `payee:${askedPayee}` : askedList ? 'list' : null;
  const [seenAskPayees, setSeenAskPayees] = useState<string | null>(null);
  if (askPayees !== seenAskPayees) {
    setSeenAskPayees(askPayees);
    if (askPayees) setPayees({ payee: askedPayee });
  }
  /** Payees renamed or merged a name the book prints: it re-reads once, when the window closes. */
  const payeesChanged = useRef(false);
  // The ask is read, then dropped from the address (the rest of it — the book, a filter — stays).
  useEffect(() => {
    if (!askPayees) return;
    const params = new URLSearchParams(search.toString());
    params.delete('payees');
    params.delete('payee');
    const qs = params.toString();
    router.replace(qs ? `${base}/ledger?${qs}` : `${base}/ledger`, { scroll: false });
  }, [askPayees, search, router, base]);

  // The club's books (never a team's), for the Book pill; the General ledger by default.
  const loadBooks = useCallback(async () => {
    if (!slug) return;
    const r = await moneyFetch<{ ledgers?: LedgerSummary[] }>(`/api/admin/accounting/ledgers?${q}`).catch(() => null);
    if (!r?.ok) { setBooksFailed(true); return; }
    setBooksFailed(false);
    setBooks(r.data.ledgers ?? []);
  }, [slug, q]);
  useDeferredLoad(!orgLoading && !!slug, loadBooks);

  const wanted = search.get('book');
  const clubBooks = useMemo(() => (books ?? []).filter(b => b.ledger.entityType !== 'team'), [books]);
  const teamBook = (books ?? []).find(b => b.ledger.id === wanted && b.ledger.entityType === 'team') ?? null;
  const book = clubBooks.find(b => b.ledger.id === wanted)
    ?? clubBooks.find(b => b.ledger.entityType === 'org' && !b.ledger.entityId)
    ?? clubBooks[0] ?? null;
  const bookId = book?.ledger.id ?? null;

  // A team's book is read through the team's account now (Ask 5a): its old address forwards there.
  useEffect(() => {
    if (teamBook?.ledger.entityId) router.replace(`${base}/teams/${teamBook.ledger.entityId}`);
  }, [teamBook, router, base]);

  const window_ = range.selection === 'season' ? { from: null, to: null } : { from: range.from, to: range.to };
  /* ⚖ THE BOOK IS READ ONCE PER BOOK AND WINDOW, AND FILTERED HERE (owner 2026-10-09: "the club's Ledger filters like
     the coach's"). The read brings every line in the window — every status, every type — so Type, Status, Category
     and Item narrow it at once, and only a new book or a new window asks again. It used to send the filters and wait:
     each tick was a round trip, and the table changed TWICE — the Balance column and lines left with the pill, the
     lines a moment later when the answer landed. */
  const beginRead = useLatestRead();
  const loadBook = useCallback(async () => {
    if (!bookId || !slug) return;
    const params = new URLSearchParams({ orgSlug: slug });
    if (window_.from) params.set('from', window_.from);
    if (window_.to) params.set('to', window_.to);
    const current = beginRead();
    const r = await moneyFetch<Read>(`/api/admin/accounting/ledgers/${bookId}/book?${params}`).catch(() => null);
    if (!current()) return;
    if (!r?.ok) { setReadFailed(true); return; }
    setReadFailed(false);
    setRead(r.data);
    setShownCount(PAGE);
  }, [bookId, slug, window_.from, window_.to, beginRead]);
  useDeferredLoad(!!bookId, loadBook);

  /* ⚖ A DOOR CAN OPEN ONE LINE (Online payments Stage 4 Session B, B4): the payment window's "In the books" sends
     `?book=&from=&to=&line=` — the book and the line's day on screen, its window opened once the lines arrive. Read once,
     then dropped from the address (the Budget tab's `?line=`), so Back and a refresh don't open it again. A line that is
     not in the read (voided since, or another book) opens nothing; the book still shows its day. */
  const askedLine = ledgerAskedLine(search);
  const [seenLine, setSeenLine] = useState<string | null>(null);
  if (askedLine && read && askedLine !== seenLine) {
    setSeenLine(askedLine);
    const asked = read.rows.find(r => r.id === askedLine);
    if (asked) setOpen(asked);
  }
  useEffect(() => {
    if (!askedLine || seenLine !== askedLine) return;
    const params = new URLSearchParams(search.toString());
    params.delete('line');
    router.replace(`${base}/ledger?${params.toString()}`, { scroll: false });
  }, [askedLine, seenLine, search, router, base]);

  /* The window, as the strip narrows it — and everything the strip offers, worked out from the same lines. */
  const view = useMemo(() => {
    const lines = read?.rows ?? [];
    const typeSet = types.size ? (types as ReadonlySet<LineType>) : null;
    const catSet = cats.size ? cats : null;
    const itemSet = items.size ? items : null;
    const statusSet = statuses as ReadonlySet<LineStatus>;
    // Every typed word must be found in the row's What, detail, Category or Item (the coach's Ledger asks the same).
    const wanted = ledgerSearchWords(query);
    const searched = wanted.length === 0 ? lines : lines.filter(r => ledgerRowMatches(
      // What the row prints: a void line shows its reason and who voided it in place of its detail.
      wanted, r.what, r.status === 'void' ? [r.voided?.reason, r.voided?.by].filter(Boolean).join(' ') : r.detail, r.category, r.item,
    ));
    const shown = searched.filter(r => statusSet.has(r.status)
      && (!typeSet || typeSet.has(r.type))
      && (!catSet || (r.category !== null && catSet.has(r.category)))
      && (!itemSet || (r.item !== null && itemSet.has(r.item))));
    /* The WINDOW's census, before any filter: the export menu's "every entry in the period", and whether house
       league fees are offered at all. Never the numbers beside the choices — those are `optionCounts`. */
    const typeCensus: Partial<Record<LineType, number>> = {};
    for (const r of lines) typeCensus[r.type] = (typeCensus[r.type] ?? 0) + 1;
    /* ⚖ THE LISTS OFFER WHAT IS IN THE DATES ON SCREEN (owner 2026-10-09, both Ledgers). Category and Item list the
       words the window's lines are filed under — not every word the book ever used (the club's book runs for years,
       and an allocation is named for its year, so that list only grew), and not every book's categories. The dates
       only: the other filters never shorten them, so a tick never reshuffles a list (Item follows Category, below,
       is the one ruled exception). A TICKED word always stays listed, outside the window too: it is a narrowing in
       force, and quietly unticking it would change a filter the treasurer set. */
    const sorted = (words: Iterable<string>) => [...new Set(words)].sort((a, b) => a.localeCompare(b));
    const categoryNames = sorted([...lines.map(r => r.category).filter((c): c is string => c !== null), ...cats]);
    /* ⚖ ITEM FOLLOWS CATEGORY (owner 2026-10-07, both Ledgers): with categories picked, the Item list offers only
       their items — one way only. */
    const itemNames = sorted([
      ...lines.filter(r => !catSet || (r.category !== null && catSet.has(r.category))).map(r => r.item).filter((i): i is string => i !== null),
      ...items,
    ]);
    return {
      shown,
      total: lines.length,
      typeCensus,
      // What ticking each Status / Type choice would list, given the other filters (Filter Counts D1 + D5).
      optionCounts: ledgerOptionCounts(searched, { status: statusSet, types: typeSet, categories: catSet, items: itemSet }),
      categoryNames,
      itemNames,
    };
  }, [read, statuses, types, cats, items, query]);

  const changed = useCallback((text: string | null) => {
    if (text) setNotice({ tone: 'good', text });
    void loadBook();
    void loadBooks();
  }, [loadBook, loadBooks, setNotice]);

  /** The budget words a line can be filed under (Ask 4a) — read when a window that files one first opens. */
  const words = useBudgetWords(q, !!read?.canMove && (open != null || win === 'add'));

  if (booksFailed) return <LoadFailed title="We couldn’t load the club’s books." onRetry={() => void loadBooks()} />;
  if (!books || teamBook) return <LoadingState label="Loading the club’s books…" />;
  if (!book) return <p className={ck.loading}>This club has no book yet.</p>;

  const refOf = (b: typeof book): BookRef => ({ id: b.ledger.id, name: b.ledger.name, kind: b.ledger.entityType, entityId: b.ledger.entityId });
  // The book on screen carries its program's own item (Stage 4 C5), read with its lines.
  const ref: BookRef = { ...refOf(book), programItemId: read?.ledger.id === book.ledger.id ? read.programItemId : null };
  const allRefs = clubBooks.map(refOf);
  const canMove = read?.canMove ?? false;
  /* ⚖ THE BALANCE SHOWS ONLY WHILE EVERY ENTRY THAT MOVES IT IS ON SCREEN (owner, §255, 2026-10-02) —
     the coach's rule, `balanceIsMeaningful`: every narrowing counts. Type, Category and Item hide entries
     that move it, so either takes the column (and the Starting / Ending lines and the strip's figure)
     away; Status takes it only once Posted is off, because a pending or void line never moves the
     balance. The date window never does: the Starting balance carries everything before it. */
  const searching = query.trim() !== '';
  const showBalance = types.size === 0 && cats.size === 0 && items.size === 0 && !searching && statuses.has('posted');
  const { optionCounts, itemNames, categoryNames } = view;
  /* The window's census decides which Types are OFFERED; the number beside each choice is what ticking it would
     list (Filter Counts D1 + D5): at the row's end, never in the name. */
  const typeOptions = TYPE_ORDER
    // A program's type (Stage 4 D26: Event tickets and Sponsorships join the two fee types) lists only with lines in the dates.
    .filter(t => !PROGRAM_LINE_TYPES.includes(t) || (view.typeCensus[t] ?? 0) > 0)
    .map(t => ({ id: t, label: LINE_TYPE_WORD[t], count: optionCounts.type[t] ?? 0 }));
  /* A picked item leaves with the book it was picked on — an item is a book's own word (an allocation's name, a
     tournament's line), and kept it would narrow the next book to nothing. Category stays: the club's categories
     are the same words on every book. */
  const pickBook = (id: string) => { setOpen(null); setItems(new Set()); router.replace(`${base}/ledger?book=${id}`); };

  const bookFoot = canMove ? (
    <button type="button" className={`${pill.multiSelectOption} ${pill.multiSelectPick}`} onClick={() => setWin('ledger')}>
      <Plus size={14} aria-hidden /> Add a ledger
    </button>
  ) : undefined;

  return (
    <>
      {notice && <PageNotice notice={notice} />}
      <CoachListToolbar>
        <div className={moneyKit.deck}>
          <SingleSelectDropdown
            lead
            shrink
            label="Book"
            options={clubBooks.map(b => ({ id: b.ledger.id, label: b.ledger.name, detail: money(b.balance) }))}
            value={book.ledger.id}
            onChange={pickBook}
            foot={bookFoot}
          />
          <div className={kit.toolbarActions}>
            <BookExport q={q} book={ref} window_={window_} rangeWords={rangeWords(range)} total={view.total} orgSlug={slug} />
            {/* ⚖ TOOLS (Ledger Parity D6, owner 2026-10-02): the rare tools behind one menu, grouped — the
                coach's Ledger has the same door. A sheet on a phone, its trigger the bare ⋯. ⚖ NO HEADINGS
                (owner 2026-10-09): a group heading earns its place only when there are two or more groups and
                one of them holds more than one item. Here each group is one item, so a divider keeps the
                grouping (this book · the club's lists) and each hint says what its item acts on. */}
            <CoachToolbarMenu label="Tools" icon={<MoreHorizontal size={15} aria-hidden />} collapseOnPhone bareOnPhone drawerOnPhone drawerTitle="Tools">
              {canMove && (
                <>
                  <CoachToolbarMenuItem label="Transfer"
                    hint="Move money to another of the club’s books" onSelect={() => setWin('transfer')} />
                  <CoachToolbarMenuSeparator />
                </>
              )}
              <CoachToolbarMenuItem label="Payees"
                hint={shares ? 'Rename, merge, or share with teams' : 'Rename a payee or merge two spellings'}
                onSelect={() => setPayees({ payee: null })} />
            </CoachToolbarMenu>
            {canMove && (
              <button type="button" className={`btn btn-lime${isPhone ? ` ${ck.iconOnlyPhone}` : ''}`} onClick={() => setWin('add')} aria-label="Add an entry">
                <Plus size={15} aria-hidden /><span className={ck.btnWord}>Add an entry</span>
              </button>
            )}
          </div>
        </div>
        <div className={moneyKit.strip}>
          {/* ⚖ ON A PHONE THE FILTERS GO BEHIND ONE FILTER BUTTON, as on the coach's Ledger (Ledger Phone Filter D5,
              owner 2026-10-02), and Balance comes up beside it. A desk keeps the pills. */}
          <FilterGroup>
            <MultiSelectDropdown restQuiet label="Type" options={typeOptions} selected={types} onChange={setTypes} allLabel="Every type" />
            <MultiSelectDropdown
              restQuiet restSelection={STATUS_REST}
              label="Status"
              options={STATUS_ORDER.map(s => ({ id: s, label: STATUS_WORD[s], count: optionCounts.status[s] ?? 0 }))}
              selected={pickedStatuses}
              onChange={setPickedStatuses}
            />
            {/* A narrowing that is ON always shows its pill (its ticked words stay listed), even with nothing else to
                offer — else a stale link's filter empties the book with no control to clear it. */}
            {categoryNames.length > 0 && (
              <MultiSelectDropdown restQuiet label="Category" options={categoryNames.map(c => ({ id: c, label: c }))}
                selected={cats} onChange={setCats} allLabel="Every category" />
            )}
            {itemNames.length > 0 && (
              <MultiSelectDropdown restQuiet label="Item" options={itemNames.map(i => ({ id: i, label: i }))}
                selected={items} onChange={setItems} allLabel="Every budget item" />
            )}
            <DateRangeDropdown
              restQuiet restSelectionId="thisMonth"
              selection={range.selection}
              from={range.from} to={range.to}
              todayKey={today}
              seasonBounds={bounds}
              labels={DATE_LABELS}
              onChange={next => {
                if (next.selection === 'custom') setRange(next);
                else { const r = resolveDateRangePreset(next.selection, today, bounds); setRange({ selection: next.selection, from: r.from, to: r.to }); }
              }}
            />
          </FilterGroup>
          {/* The search: at the strip's right end at a desk, under the Add entry button (owner 2026-12-15), with Balance
              just before it; its own full-width row under the strip on a phone (as Families, Deals). */}
          <div className={tb.stripEnd}>
            {showBalance && read && (
              <span className={moneyKit.balance}>Balance <b>{money(read.balance)}</b></span>
            )}
            <div className={tb.deskFilters}><SearchField value={query} onChange={setQuery} label="Search entries" /></div>
          </div>
        </div>
        <div className={tb.phoneSearchRow}><SearchField value={query} onChange={setQuery} label="Search entries" layout="fill" /></div>
      </CoachListToolbar>

      {readFailed ? (
        <LoadFailed title={`We couldn’t load ${book.ledger.name}.`} onRetry={() => void loadBook()} />
      ) : !read ? (
        <LoadingState label="Loading the ledger…" />
      ) : (
        <Book read={read} rows={view.shown.slice(0, shownCount)} total={view.shown.length} showBalance={showBalance} searching={searching}
          onOpen={setOpen} onMore={() => setShownCount(n => n + PAGE)} />
      )}

      {open && read && (
        <LineWindow
          // One window per line: a payment window opened from one line, whose "In the books" opens another, starts that line fresh.
          key={open.id}
          // The line as the book now reads it — an allocation opened from it may have moved its money (Stage 3d).
          row={read.rows.find(r => r.id === open.id) ?? open} book={ref} q={q} orgSlug={slug} words={words} accountingBase={base}
          canMove={canMove} fiscal={read.fiscal} onChanged={changed} onClose={() => setOpen(null)}
        />
      )}
      {payees && !askPayees && (
        <PayeesWindow q={q} initialPayee={payees.payee}
          onChanged={() => { payeesChanged.current = true; }}
          onClose={() => { setPayees(null); if (payeesChanged.current) { payeesChanged.current = false; changed(null); } }} />
      )}
      {win === 'add' && read && (
        <AddEntryWindow book={ref} q={q} orgSlug={slug} words={words} fiscal={read.fiscal} canMove={canMove}
          onClose={() => setWin(null)} onAdded={text => { setWin(null); changed(text); }} />
      )}
      {win === 'ledger' && (
        <AddLedgerWindow
          q={q}
          tournaments={tournaments.filter(t => t.status !== 'archived' && !(books ?? []).some(b => b.ledger.entityId === t.id)).map(t => ({ id: t.id, name: t.name }))}
          onClose={() => setWin(null)}
          onCreated={id => { setWin(null); void loadBooks(); pickBook(id); }}
        />
      )}
      {win === 'transfer' && (
        <TransferWindow book={ref} books={allRefs} q={q} fiscal={read?.fiscal ?? null} canMove={canMove}
          onClose={() => setWin(null)} onDone={text => { setWin(null); changed(text); }} />
      )}
    </>
  );
}

function rangeWords(range: { selection: DateRangeSelection; from: string; to: string }): string {
  if (range.selection === 'season') return 'All time';
  return range.from === range.to ? day(range.from) : `${day(range.from)} to ${day(range.to)}`;
}

/** The book: oldest first between the Starting and Ending balance lines; a card per entry on a phone. `rows` are the
 *  lines drawn so far, `total` every line the filters admit. */
function Book({ read, rows, total, showBalance, searching, onOpen, onMore }: {
  read: Read; rows: BookRowOut[]; total: number; showBalance: boolean; searching: boolean; onOpen: (r: BookRowOut) => void;
  onMore: () => void;
}) {
  const from = read.window.from;
  const to = read.window.to;
  const startLabel = ledgerBalanceLabel('Starting balance', from);
  const endLabel = ledgerBalanceLabel('Ending balance', to);
  const cols = showBalance ? 8 : 7;
  if (total === 0) {
    return (
      <>
        <div className={`${repKit.tableFrame}`}>
          <table className={`${repKit.table} ${moneyKit.register}`}>
            <tbody>
              {showBalance && <BalanceRow label={startLabel} figure={read.startingBalance} cols={cols} />}
              <tr className={moneyKit.moreRow}><td colSpan={cols}>{searching ? 'Nothing matches that search.' : 'Nothing on this book in this window.'}</td></tr>
              {showBalance && <BalanceRow label={endLabel} figure={read.endingBalance} cols={cols} end />}
            </tbody>
          </table>
        </div>
      </>
    );
  }
  return (
    <>
      {showBalance && <div className={ledgerKit.phoneBal}><span>{startLabel}</span><span>{money(read.startingBalance)}</span></div>}
      <div className={`${repKit.tableFrame} ${ledgerKit.cardsFrame}`}>
        <table className={`${repKit.table} ${moneyKit.register}`}>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">What</th>
              <th scope="col">Category</th>
              <th scope="col">Item</th>
              <th scope="col" className={repKit.num}>Money out</th>
              <th scope="col" className={repKit.num}>Money in</th>
              {showBalance && <th scope="col" className={repKit.num}>Balance</th>}
              <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
            </tr>
          </thead>
          <tbody>
            {showBalance && <BalanceRow label={startLabel} figure={read.startingBalance} cols={cols} />}
            {rows.map(r => <LineRow key={r.id} row={r} showBalance={showBalance} onOpen={onOpen} />)}
            {total > rows.length && (
              <tr className={`${moneyKit.moreRow} ${ledgerKit.deskRow}`}>
                <td colSpan={cols}>
                  Showing {rows.length} of {total} lines ·{' '}
                  <button type="button" className={repKit.inlineLink} onClick={onMore}>Show more</button>
                </td>
              </tr>
            )}
            {showBalance && <BalanceRow label={endLabel} figure={read.endingBalance} cols={cols} end />}
          </tbody>
        </table>
      </div>
      {total > rows.length && (
        <p className={`${repKit.notes} ${repKit.phoneOnly}`}>
          Showing {rows.length} of {total} lines ·{' '}
          <button type="button" className={repKit.inlineLink} onClick={onMore}>Show more</button>
        </p>
      )}
      {showBalance && <div className={`${ledgerKit.phoneBal} ${ledgerKit.phoneBalEnd}`}><span>{endLabel}</span><span>{money(read.endingBalance)}</span></div>}
      {/* ⚰ The note under the table ("Oldest at the top, as a bank statement reads…") is gone (D2): the
          dated balance lines say what it explained. */}
    </>
  );
}

function BalanceRow({ label, figure, cols, end = false }: { label: string; figure: number; cols: number; end?: boolean }) {
  return (
    <tr className={`${moneyKit.balRow} ${ledgerKit.deskRow}${end ? ` ${moneyKit.balEnd}` : ''}`}>
      <td colSpan={cols - 2} className={moneyKit.balLabel}>{label}</td>
      <td className={moneyKit.amt}>{money(figure)}</td>
      <td />
    </tr>
  );
}

/**
 * One line. The whole row opens its window; the name is the keyboard's door (standard §3.6) at BODY
 * weight — the shared kit's `ledgerKit.name`, the coach's look (owner 2026-10-02). A phone card sets it
 * bold again as the card's title.
 */
function LineRow({ row, showBalance, onOpen }: { row: BookRowOut; showBalance: boolean; onOpen: (r: BookRowOut) => void }) {
  const isVoid = row.status === 'void';
  const detail = isVoid
    ? [row.voided?.reason ? `“${row.voided.reason}”` : null, row.voided?.by].filter(Boolean).join(' · ')
    : row.detail;
  return (
    <tr
      className={`${repKit.rowOpens}${isVoid ? ` ${moneyKit.voidRow}` : ''}`}
      onClick={() => { if (window.getSelection()?.toString()) return; onOpen(row); }}
    >
      <td className={moneyKit.date} data-label="Date">{ledgerRowDate(row.date)}</td>
      <td className={ledgerKit.whatCell}>
        <button type="button" className={`${ledgerKit.name} ${moneyKit.lineName}`} onClick={e => { e.stopPropagation(); onOpen(row); }} aria-haspopup="dialog">
          {row.what}
        </button>
        {row.status === 'pending' && <span className={moneyKit.inlineChip}><RepChip>Pending</RepChip></span>}
        {isVoid && <span className={moneyKit.inlineChip}><RepChip>Void</RepChip></span>}
        {detail && <span className={ledgerKit.detail}><span className={ledgerKit.detailSep}> · </span>{detail}</span>}
      </td>
      <td className={moneyKit.cat} data-label="Category">{row.category ?? ''}</td>
      <td className={moneyKit.cat} data-label="Item">{row.item ?? ''}</td>
      <td className={moneyKit.amt} data-label={row.moneyOut != null ? 'Money out' : undefined}>{money(row.moneyOut)}</td>
      <td className={`${moneyKit.amt}${row.moneyIn != null ? ` ${moneyKit.amtIn}` : ''}`} data-label={row.moneyIn != null ? 'Money in' : undefined}>{money(row.moneyIn)}</td>
      {showBalance && (
        <td className={`${moneyKit.amt}${row.status === 'pending' ? ` ${moneyKit.unmoved}` : ''}`} data-label={row.balance != null ? 'Balance' : undefined}
          title={row.status === 'pending' ? 'Not cleared yet — the balance is the one before it' : undefined}>
          {money(row.balance)}
        </td>
      )}
      <td className={`${repKit.go} ${ledgerKit.goCell}`}><span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span></td>
    </tr>
  );
}

type ExportRead = {
  columns: { key: string; label: string }[];
  rows: Record<string, string | number | null>[];
  totals: { moneyIn: number; moneyOut: number; net: number };
};

/** The rows, then the three totals the export carries (VOID and PENDING left out of them). A line now carries a payer's
 *  name a stranger typed on a public form (a guardian's, a team's coach), so every text cell is made formula-safe before
 *  Excel opens it; amounts are numbers and pass through. */
function sheet(d: ExportRead): { headers: string[]; body: (string | number | null)[][] } {
  const headers = d.columns.map(c => c.label);
  const body = d.rows.map(row => d.columns.map(c => formulaSafe(row[c.key] ?? '')));
  const total = (label: string, n: number) => d.columns.map(c => (c.key === 'what' ? label : c.key === 'amount' ? n : ''));
  return { headers, body: [...body, [], total('Total money in', d.totals.moneyIn), total('Total money out', -d.totals.moneyOut), total('Net', d.totals.net)] };
}

/**
 * The book's Export: the WHOLE period, signed (money out negative), every status, a void marked VOID
 * and left out of the totals. The menu says it is the whole period before it runs (C14: today's wrote the loaded page);
 * the file shows its own shape (owner, §283 W7 2026-10-08: one line on the menu).
 */
function BookExport({ q, book, window_, rangeWords: words, total, orgSlug }: {
  q: string; book: BookRef; window_: { from: string | null; to: string | null }; rangeWords: string; total: number;
  orgSlug: string;
}) {
  async function fetchRows() {
    const params = new URLSearchParams(q);
    params.set('export', '1');
    if (window_.from) params.set('from', window_.from);
    if (window_.to) params.set('to', window_.to);
    const r = await moneyFetch<ExportRead>(
      `/api/admin/accounting/ledgers/${book.id}/book?${params}`);
    if (!r.ok) throw new Error('export');
    return r.data;
  }
  const filename = (ext: 'xlsx' | 'csv') => buildFilename({ org: orgSlug, dataset: book.name, scope: words }, ext);
  return (
    <ExportMenu
      formats={['xlsx', 'csv']}
      label="Export"
      disabled={total === 0}
      holds={{
        title: `Export ${book.name} · ${words}`,
        // One line (owner, §283 W7 2026-10-08): the surprise worth saying is the whole period; the file shows its own shape.
        lines: [`Every entry in the period, not just what is on screen · ${total} ${total === 1 ? 'entry' : 'entries'}`],
      }}
      onExportXLSX={async () => {
        const { headers, body } = sheet(await fetchRows());
        await downloadXLSX(filename('xlsx'), headers, body, 'Ledger');
      }}
      onExportCSV={async () => {
        const { headers, body } = sheet(await fetchRows());
        downloadCSVBlob(filename('csv'), generateCSV(headers, body));
      }}
    />
  );
}

