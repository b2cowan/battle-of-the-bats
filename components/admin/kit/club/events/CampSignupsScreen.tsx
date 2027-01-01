'use client';
/**
 * EVENTS › SIGN-UPS (Board Ready Stage 7 Session 3, second half; drawing BOARD_READY_STAGE7_CAMPS_S1_DRAWINGS.html tab 5; asks C5,
 * C8, C9, C22, ruled A 2026-12-17). House league's Registrations, per session: one row a child in one session.
 *
 *   the toolbar — the camp (All camps, or one) · the view (To review · Accepted · Waitlist · Ended, with counts, To
 *                 review's amber count beside whichever is chosen) on the left; Search children or guardians · the session ·
 *                 + Add a sign-up on the right. Each pick is in the address (`?camp=` `?session=` `?view=`), so the camp
 *                 page's Sign-ups button lands on its session;
 *   the list    — a table at a desk (Child · Session · Guardian · Fee; the Waitlist view Place · Child · Session · State), one
 *                 row a child on a phone; ONE action a row (Approve, Offer the spot) and the rest behind ⋯;
 *   the bulk bar — ticked rows on To review (the house league's BulkBar): "Approve 3 sign-ups?" asks, then each is approved in turn;
 *   the callout — "A spot is free in Week 1": a spot left, someone waiting, and the club offers by hand (the switch off).
 *
 * Who may: anyone who opens Events (the routes' one gate). The child's name opens their sign-up (the guardian, the answers; a
 * health answer only for staff who may read it). Session 4: the Fee column says what is paid and owed, Mark received and Refund are the
 * row's presses, and a notice's link (`?signup=`) opens its sign-up. Nothing here decides a state: every press is the database's, and a refusal is
 * the server's sentence.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { MoreHorizontal, Plus } from 'lucide-react';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { rowDoor } from '@/lib/row-door';
import { usePageTitle } from '@/lib/usePageTitle';
import { kitCountText } from '@/lib/admin-kit-nav';
import { formatShortWeekdayDate, orgDayKey } from '@/lib/timezone';
import {
  CAMP_LIVE, CAMP_SIGNUP_VIEWS, CAMP_SIGNUP_WORDS as W, campDeclineAll, campDeclineAllShows, campFeeWords, campRowActs, campRowMatches, campViewCounts, campWaitingCount, moreTimeDay,
  nextInLine, sessionOffersByHand, sortCampRows, viewOfState, withDeclineAll,
  type CampAdminCamp, type CampAdminRow, type CampAdminSession, type CampRowAct, type CampSignupView,
} from '@/lib/club-camp-signup';
import { CoachToolbarMenu, CoachToolbarMenuHeading, CoachToolbarMenuItem } from '@/components/coaches/CoachToolbarMenu';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import DivisionPicker from '@/components/admin/tournament/DivisionPicker';
import { useToolbarSearch } from '@/components/admin/tournament/useToolbarSearch';
import { screenParts } from '@/components/admin/tournament/ScreenParts';
import tb from '@/components/admin/tournament/AdminToolbar.module.css';
import frame from '@/components/admin/kit/AdminKitFrame.module.css';
import ck from '../ClubKit.module.css';
import { Callout, ClubRow, ClubRowList, EmptyCard, LoadFailed, PageLoading, RepChip, RowAction, repKit } from '../RepKit';
import { QuietCount } from '../money/MoneyKit';
import { useClubBrief } from '../ClubBriefProvider';
import ConfirmWindow from '../league/registrations/ConfirmWindow';
import BulkBar from '../league/registrations/BulkBar';
import { REGS_WORDS } from '@/lib/house-league-money-words';
import rg from '../league/registrations/Registrations.module.css';
import { sendCampDecide, sendCampDeclineAll, sendCampLink, useCampSignups } from './campApi';
import CampAddWindow from './CampAddWindow';
import CampMoveWindow from './CampMoveWindow';
import CampRecordWindow from './CampRecordWindow';
import CampTellTick from './CampTellTick';
import { CampReceiveWindow, CampRefundWindow } from './CampMoneyWindows';
import { CAMP_MONEY_WORDS as MW } from '@/lib/club-camp-money-words';
import { campPaidState } from '@/lib/club-camp-money';
import css from './CampSignups.module.css';
import PageNotice, { saidDone, saidFailed, saidPartly, useNotice } from '@/components/shared/PageNotice';

const day = (d: string) => formatShortWeekdayDate(d);
const ALL = '';
const L = W.list;

const ACT_LABELS: Record<CampRowAct, string> = {
  approve: L.approve, offer: L.offerSpot, decline: L.menu.decline, move: L.menu.move, waitlist: L.menu.waitlist,
  send_link: L.menu.sendAgain, more_time: L.menu.moreTime, take_back: L.menu.takeBack, take_off: L.menu.takeOff,
  received: MW.list.markReceived, refund: MW.list.refund, answer: MW.record.answer,
  decline_all: L.menu.declineAll,
};

type Ask = { kind: Exclude<CampRowAct, 'move' | 'send_link' | 'offer' | 'received' | 'refund' | 'answer'>; row: CampAdminRow } | { kind: 'bulk'; rows: CampAdminRow[] };

export default function CampSignupsScreen() {
  const isPhone = useIsPhone();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const { slug, data, error, reload } = useCampSignups();
  usePageTitle(L.title);

  const campParam = search.get('camp') ?? ALL;
  const sessionParam = search.get('session') ?? ALL;
  const view = (CAMP_SIGNUP_VIEWS as readonly string[]).includes(search.get('view') ?? '') ? search.get('view') as CampSignupView : 'review';
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useNotice();
  const [rowError, setRowError] = useState<{ id: string; text: string } | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  /** "Email the family" on Put on the waitlist and Decline the whole sign-up: ticked each time the question opens. */
  const [tell, setTell] = useState(true);
  const [moving, setMoving] = useState<CampAdminRow | null>(null);
  const [adding, setAdding] = useState(false);
  const [opened, setOpened] = useState<CampAdminRow | null>(null);
  const [paying, setPaying] = useState<{ act: 'received' | 'refund' | 'answer'; row: CampAdminRow } | null>(null);
  const searchField = useToolbarSearch({ value: query, onChange: q => { setQuery(q); setSelected(new Set()); }, label: L.search });

  const camps = useMemo(() => data?.camps ?? [], [data]);
  // The tab and the sidebar wear the brief's count; when this list finds a different number (a press here, a family signing
  // up) the brief reads again, once per number, rather than the two places disagreeing (People's rule).
  const { brief, reload: reloadBrief } = useClubBrief();
  const briefCount = brief?.counts.campSignups;
  const synced = useRef<number | null>(null);
  useEffect(() => {
    if (!data || briefCount == null) return;
    const n = campWaitingCount(data.camps, data.rows);
    if (n === briefCount) { synced.current = null; return; }
    if (synced.current === n) return;
    synced.current = n;
    reloadBrief();
  }, [data, briefCount, reloadBrief]);
  // One camp: it is the camp (no "All camps" to pick). A camp in the address that is gone reads as All camps.
  const campId = camps.length === 1 ? camps[0].id : camps.some(c => c.id === campParam) ? campParam : ALL;
  const camp = camps.find(c => c.id === campId) ?? null;
  const sessionId = camp?.sessions.some(s => s.id === sessionParam) ? sessionParam : ALL;
  const campOf = useMemo(() => new Map(camps.map(c => [c.id, c])), [camps]);
  const sessionOf = useMemo(() => new Map(camps.flatMap(c => c.sessions.map(s => [s.id, s] as const))), [camps]);

  const scoped = useMemo(() => (data?.rows ?? []).filter(r => (!campId || r.eventId === campId) && (!sessionId || r.sessionId === sessionId)), [data, campId, sessionId]);
  // Each sign-up's rows, for "Decline the whole sign-up": every row's menu asks.
  const rowsOf = useMemo(() => {
    const m = new Map<string, CampAdminRow[]>();
    for (const r of data?.rows ?? []) { const own = m.get(r.signup.id); if (own) own.push(r); else m.set(r.signup.id, [r]); }
    return m;
  }, [data]);
  const searching = query.trim() !== '';
  const matched = useMemo(() => scoped.filter(r => campRowMatches(r, query)), [scoped, query]);
  const counts = campViewCounts(matched);
  const rows = useMemo(() => sortCampRows(matched.filter(r => viewOfState(r.state) === view)), [matched, view]);

  // A notice's link names its sign-up: it opens once, on the row that needs the club first, and leaves the address.
  const signupParam = search.get('signup');
  const linked = useRef<string | null>(null);
  useEffect(() => {
    if (!data || !signupParam || linked.current === signupParam) return;
    linked.current = signupParam;
    const own = data.rows.filter(r => r.signup.id === signupParam);
    const row = own.find(r => r.money?.asks) ?? own.find(r => (r.money?.giveBackCents ?? 0) > 0) ?? own.find(r => CAMP_LIVE.includes(r.state)) ?? own[0];
    const p = new URLSearchParams(search.toString());
    p.delete('signup');
    if (row) p.set('view', viewOfState(row.state));
    router.replace(`${pathname}${p.toString() ? `?${p}` : ''}`, { scroll: false });
    if (row) requestAnimationFrame(() => setOpened(row));
  }, [data, signupParam, search, router, pathname]);

  const go = (patch: Partial<Record<'camp' | 'session' | 'view', string>>) => {
    const p = new URLSearchParams(search.toString());
    for (const [k, v] of Object.entries(patch)) { if (v) p.set(k, v); else p.delete(k); }
    if ('camp' in patch) p.delete('session');
    setSelected(new Set());
    router.push(`${pathname}${p.toString() ? `?${p}` : ''}`, { scroll: false });
  };

  if (error && !data) return <LoadFailed title={error} onRetry={() => void reload()} />;
  if (!data) return <PageLoading label={L.loading} />;
  if (camps.length === 0) return <EmptyCard title={L.empty.noCamps} />;

  const sessionName = (r: Pick<CampAdminRow, 'sessionId'>) => sessionOf.get(r.sessionId)?.name ?? '';
  const name = (r: CampAdminRow) => `${r.child.firstName} ${r.child.lastName}`;
  /** The whole sign-up this row is part of: who a decline takes off, and who stays. */
  const wholeOf = (r: CampAdminRow) => campDeclineAll(rowsOf.get(r.signup.id) ?? [], campOf.get(r.eventId)!.sessions, campOf.get(r.eventId)!);
  const acts = (r: CampAdminRow) => {
    const own = campRowActs(r, sessionOf.get(r.sessionId), campOf.get(r.eventId)!);
    return CAMP_LIVE.includes(r.state) && campDeclineAllShows(wholeOf(r)) ? { ...own, menu: withDeclineAll(own.menu) } : own;
  };
  const actLabel = (a: CampRowAct): string => ACT_LABELS[a];

  async function press(r: CampAdminRow, a: CampRowAct) {
    setRowError(null);
    if (a === 'move') { setMoving(r); return; }
    if (a === 'received' || a === 'refund' || a === 'answer') { setPaying({ act: a, row: r }); return; }
    if (a !== 'offer' && a !== 'send_link') { setTell(true); setAsk({ kind: a, row: r }); return; }
    setBusyId(r.id);
    const res = a === 'send_link' ? await sendCampLink(slug, r.eventId, r.signup.id) : await sendCampDecide(slug, r.eventId, r.id, a);
    setBusyId(null);
    if (!res.ok) { setRowError({ id: r.id, text: res.error }); if (a !== 'send_link') void reload(); return; }
    setNotice(saidDone(a === 'send_link' ? L.sent : L.saved));
    if (a !== 'send_link') await reload();
  }

  async function decide(r: CampAdminRow, a: Exclude<Ask['kind'], 'bulk'>) {
    const res = a === 'decline_all' ? await sendCampDeclineAll(slug, r.eventId, r.signup.id, wholeOf(r).off.map(x => x.id), tell)
      : await sendCampDecide(slug, r.eventId, r.id, a, a === 'waitlist' && tell);
    setAsk(null);
    if (!res.ok) setRowError({ id: r.id, text: res.error });
    else setNotice(saidPartly(res.told === false ? L.savedNotTold : L.saved, res.told === false));
    await reload();
  }

  async function approveMany(list: CampAdminRow[]) {
    let failed = 0;
    for (const r of list) {
      const res = await sendCampDecide(slug, r.eventId, r.id, 'approve');
      if (!res.ok) failed += 1;
    }
    setAsk(null);
    setSelected(new Set());
    setNotice(failed ? saidFailed(W.check.wrongState) : saidDone(L.saved));
    await reload();
  }

  // The free spots the club offers by hand (switch off): one callout a session, in the camp and session picked.
  // Requests to answer, refunds to send and money to give back, over the list in every view: they are the club's, whichever view is open.
  const asking = new Set(scoped.filter(r => r.money?.asks).map(r => r.signup.id)), sending = new Map(scoped.flatMap(r => (r.money?.toSend ? [[r.signup.id, r.money.toSend] as const] : [])));
  const giving = new Set(scoped.filter(r => (r.money?.giveBackCents ?? 0) > 0).map(r => r.signup.id));
  const firstOf = (test: (r: CampAdminRow) => boolean) => scoped.find(test);
  const moneyCallouts = [
    ...(asking.size ? [{ key: 'asks', head: MW.list.askHead(asking.size), body: MW.list.askBody, row: firstOf(r => !!r.money?.asks)! }] : []),
    ...(sending.size ? [{ key: 'sends', head: MW.list.byHandHead([...sending.values()].reduce((a, b) => a + b, 0)), body: MW.list.byHandBody, row: firstOf(r => !!r.money?.toSend)! }] : []),
    ...(giving.size ? [{ key: 'back', head: MW.list.giveBackHead(giving.size), body: MW.list.giveBackBody, row: firstOf(r => (r.money?.giveBackCents ?? 0) > 0)! }] : []),
  ];

  const freeSessions = camps.filter(c => !c.cancelled && (!campId || c.id === campId)).flatMap(c => c.sessions
    .filter(s => (!sessionId || s.id === sessionId) && sessionOffersByHand(s, c.autoAccept))
    .map(s => ({ camp: c, session: s, first: nextInLine(data.rows, s.id) })))
    .filter(x => !!x.first);

  // ── The view pill names the view; what waits is on the Sign-ups tab and the sidebar (owner 2026-12-21), amber in the list.
  const reviewChip = (n: number) => <span className={frame.count}>{kitCountText(n)}</span>;
  // Amber is only what the club can act on (`campWaitingCount`, the sidebar's rule); rows of a cancelled session or an ended camp count quietly.
  const waitingShown = campWaitingCount(camps, matched);
  const viewOptions = CAMP_SIGNUP_VIEWS.map(id => ({
    id, label: L.views[id],
    detail: id === 'review' && waitingShown > 0 ? reviewChip(waitingShown) : counts[id] > 0 ? <QuietCount n={counts[id]} /> : undefined,
  }));
  const selectable = view === 'review' && rows.some(r => acts(r).primary === 'approve');
  const picked = rows.filter(r => selected.has(r.id));
  const toggle = (id: string) => setSelected(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const menu = (r: CampAdminRow, items: CampRowAct[]) => items.length === 0 ? null : (
    <CoachToolbarMenu variant="glyph" label={W.record.open(r.child.firstName)} icon={<MoreHorizontal size={18} aria-hidden />}
      drawerOnPhone drawerTitle={name(r)} panelMinWidth={280} triggerClassName={rg.moreTrigger}>
      {isPhone && <CoachToolbarMenuHeading>{sessionName(r)}</CoachToolbarMenuHeading>}
      {items.map(a => <CoachToolbarMenuItem key={a} label={actLabel(a)} onSelect={() => void press(r, a)} />)}
    </CoachToolbarMenu>
  );
  const primary = (r: CampAdminRow) => {
    const a = acts(r).primary;
    return a ? <RowAction disabled={busyId === r.id} onClick={() => void press(r, a)}>{actLabel(a)}</RowAction> : null;
  };
  const childSub = (r: CampAdminRow) => r.state === 'waitlist' && r.waitlistSince ? L.waitingSince(r.child.age, orgDayKey(r.waitlistSince))
    : r.child.byHand ? L.byHand(r.child.age) : L.childLine(r.child.age, r.signedUpOn);
  const stateCell = (r: CampAdminRow): ReactNode => r.state === 'offered' && r.offerLastDay ? L.offeredUntil(day(r.offerLastDay))
    : r.state === 'waitlist' ? <span className={repKit.dim}>—</span> : null;
  const endedCell = (r: CampAdminRow) => {
    const what = r.state === 'declined' ? (r.takenOff ? L.endedWords.takenOff : L.endedWords.declined) : r.state === 'withdrawn' ? L.endedWords.withdrawn
      : r.endedBy === 'club' ? L.endedWords.lapsedByClub : L.endedWords.lapsed;
    return <>{what}{r.endedAt && <span className={repKit.cellSub}>{day(orgDayKey(r.endedAt))}</span>}</>;
  };
  // The Fee column (C10, C21): the price, and once a child is accepted what is paid and what is owed. Late is a line, never a charge.
  const feeLines = (r: CampAdminRow): { main: string; subs: string[] } => {
    const m = r.money, ML = MW.list;
    const early = r.earlyBird ? [L.earlyBird] : [];
    if (!m) return { main: campFeeWords(r.priceCents), subs: early };
    if (m.giveBackCents > 0 && r.state !== 'accepted') return { main: campFeeWords(r.priceCents), subs: [ML.giveBack(m.giveBackCents)] };
    if (r.state !== 'accepted') return { main: campFeeWords(r.priceCents), subs: early };
    const state = campPaidState(m);
    const owed = m.lateSince ? ML.late(m.owedCents, m.lateSince) : ML.owed(m.owedCents);
    return {
      main: state === 'part' ? ML.paidOf(m.heldCents, m.priceCents) : campFeeWords(r.priceCents),
      subs: [
        ...early, ...(state === 'paid' ? [ML.paid] : state === 'clearing' ? [ML.clearing] : state === 'free' ? [] : [owed]),
        ...(state === 'part' && m.clearingCents > 0 ? [ML.clearing] : []), ...(m.paying ? [ML.paying] : []), ...(m.giveBackCents > 0 ? [ML.giveBack(m.giveBackCents)] : []),
      ],
    };
  };
  const fee = (r: CampAdminRow) => { const f = feeLines(r); return <>{f.main}{f.subs.map(t => <span key={t} className={repKit.cellSub}>{t}</span>)}</>; };
  const asksChip = (r: CampAdminRow) => r.money?.asks ? <RepChip tone="warn">{MW.list.asksOff}</RepChip> : null;
  const childCell = (r: CampAdminRow) => (
    <>
      <span className={repKit.nameCell}>
        <button type="button" className={`${repKit.nameButton} ${repKit.nameLink}`} aria-haspopup="dialog" onClick={() => setOpened(r)}>{name(r)}</button>
        {asksChip(r)}
      </span>
      <span className={repKit.cellSub}>{childSub(r)}</span>
      {rowError?.id === r.id && <span className={rg.rowNote} role="status">{rowError.text}</span>}
    </>
  );
  const sessionCell = (r: CampAdminRow) => (
    <>{sessionName(r)}{!campId && <span className={repKit.cellSub}>{campOf.get(r.eventId)?.name}</span>}</>
  );

  const offeredLines = view === 'waitlist' ? rows.filter(r => r.state === 'offered' && r.offerLastDay).map(r => {
    const next = nextInLine(data.rows, r.sessionId);
    return next ? <p key={r.id} className={css.lineUnder}>{L.nextInLine(r.child.firstName, day(r.offerLastDay!), name(next))}</p> : null;
  }) : [];

  const table = (() => {
    // To review on a phone takes house league's row — tick · the child · ⋯, the action under — so a club can approve several.
    if (isPhone && view === 'review') {
      return (
        <ClubRowList label={L.title}>
          {rows.map(r => (
            <li key={r.id} className={`${repKit.rowItem} ${rg.pRow}`} data-row-list-row data-selected={selected.has(r.id) || undefined}>
              {acts(r).primary === 'approve' && (
                <label className={rg.pTick}>
                  <input type="checkbox" className={screenParts.check22} checked={selected.has(r.id)} aria-label={REGS_WORDS.selectRow(name(r))} onChange={() => toggle(r.id)} />
                </label>
              )}
              <button type="button" className={rg.pMain} aria-haspopup="dialog" onClick={() => setOpened(r)}>
                <span className={rg.pName}>{name(r)}</span>
                <span className={rg.pDetail}>{sessionName(r)}</span>
                <span className={rg.pSub}>{r.signup.name}</span>
                {rowError?.id === r.id && <span className={rg.rowNote} role="status">{rowError.text}</span>}
              </button>
              <span className={rg.pMore}>{menu(r, acts(r).menu)}</span>
              {acts(r).primary && <span className={rg.pLow}>{primary(r)}</span>}
            </li>
          ))}
        </ClubRowList>
      );
    }
    if (isPhone) {
      return (
        <ClubRowList label={L.title}>
          {rows.map(r => (
            <ClubRow key={r.id} as="button" aria-haspopup="dialog" onClick={() => setOpened(r)} title={name(r)}
              caption={(
                <>
                  <span className={repKit.cellSub}>{view === 'waitlist' && r.waitlistPosition ? `${r.waitlistPosition}. ${sessionName(r)}` : sessionName(r)}</span>
                  <span className={repKit.cellSub}>{view === 'ended' ? endedCell(r) : r.state === 'offered' ? stateCell(r) : r.signup.name}</span>
                  {/* A phone has no Fee column: the money is its own line on a row that owes, is owed or asks. */}
                  {r.money && (view === 'accepted' || r.money.giveBackCents > 0) && <span className={repKit.cellSub}>{[feeLines(r).main, ...feeLines(r).subs].join(', ')}</span>}
                  {asksChip(r)}
                  {rowError?.id === r.id && <span className={rg.rowNote} role="status">{rowError.text}</span>}
                </>
              )}
              actions={<span className={rg.actions}>{primary(r)}{menu(r, acts(r).menu)}</span>} />
          ))}
        </ClubRowList>
      );
    }
    const allOn = selectable && rows.length > 0 && rows.every(r => selected.has(r.id));
    return (
      <div className={repKit.tableFrame}>
        <table className={repKit.table}>
          <thead>
            <tr>
              {selectable && (
                <th scope="col" className={rg.tickCol}>
                  <label className={rg.tickTap}>
                    <input type="checkbox" className={screenParts.check22} checked={allOn} aria-label={REGS_WORDS.selectAll}
                      onChange={() => setSelected(allOn ? new Set() : new Set(rows.filter(r => acts(r).primary === 'approve').map(r => r.id)))} />
                  </label>
                </th>
              )}
              {view === 'waitlist' && <th scope="col" className={css.placeCol}>{L.cols.place}</th>}
              <th scope="col">{L.cols.child}</th>
              <th scope="col">{L.cols.session}</th>
              {view === 'waitlist' ? <th scope="col">{L.cols.state}</th> : <th scope="col">{L.cols.guardian}</th>}
              {view === 'ended' ? <th scope="col">{L.cols.ended}</th> : view !== 'waitlist' && <th scope="col">{L.cols.fee}</th>}
              <th scope="col"><span className={repKit.srOnly}>{L.cols.state}</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id} className={repKit.rowOpens} onClick={rowDoor(() => setOpened(r))} data-selected={selected.has(r.id) || undefined}>
                {selectable && (
                  <td className={rg.tickCol}>
                    {acts(r).primary === 'approve' && (
                      <label className={rg.tickTap}>
                        <input type="checkbox" className={screenParts.check22} checked={selected.has(r.id)} aria-label={name(r)}
                          onChange={() => toggle(r.id)} />
                      </label>
                    )}
                  </td>
                )}
                {view === 'waitlist' && <td className={css.placeCol}>{r.waitlistPosition ?? <span className={repKit.dim}>—</span>}</td>}
                <td>{childCell(r)}</td>
                <td>{sessionCell(r)}</td>
                {view === 'waitlist' ? <td>{stateCell(r)}</td> : (
                  <td>{r.signup.name}<span className={repKit.cellSub}>{r.signup.email}</span></td>
                )}
                {view === 'ended' ? <td>{endedCell(r)}</td> : view !== 'waitlist' && <td>{fee(r)}</td>}
                <td className={rg.actionsCol}>
                  <span className={rg.actions}>{primary(r)}{menu(r, acts(r).menu)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  })();

  const emptyCard = searching ? <EmptyCard title={L.empty.search} /> : <EmptyCard title={L.empty[view]} />;
  const campOptions = [
    ...(camps.length > 1 ? [{ id: ALL, label: L.allCamps }] : []),
    ...camps.map(c => ({ id: c.id, label: c.name })),
  ];
  const sessionOptions = camp ? [{ id: ALL, label: L.allSessions }, ...camp.sessions.map(s => ({ id: s.id, label: s.name }))] : [];
  const addCamp = camp ?? (camps.length === 1 ? camps[0] : null);
  // The camp picker's amber counts: each camp's sign-ups waiting for review, so work in another camp stays in sight.
  const toReview = (id: string) => campWaitingCount(camps.filter(c => c.id === id), data.rows);

  return (
    <div className={`${repKit.page} ${css.screen}`} data-selecting={picked.length > 0 || undefined}>
      <div className={rg.toolbarBox} data-toolbar-fit>
        <div className={`${tb.toolbar} ${rg.toolbarWrap}`}>
          {/* The camp picks WHICH list (rounded, left, Registrations' division picker); the session narrows it, so it
              sits after Search (Toolbar Rules, owner 2026-10-17; this screen brought into line 2026-12-21). */}
          {camps.length > 1 && (
            <DivisionPicker label={L.campLabel}
              divisions={campOptions.map(o => ({ id: o.id, name: o.label, waiting: o.id ? toReview(o.id) : 0 }))}
              value={campId} onChange={id => go({ camp: id })}
              words={{ waiting: L.campToReview, waitingElsewhere: L.campElsewhere }} />
          )}
          <SingleSelectDropdown lead label={L.viewLabel} options={viewOptions} value={view} onChange={id => go({ view: id })} />
          <span className={tb.toolbarSpacer} aria-hidden />
          <div className={tb.deskFilters}>{searchField.field}</div>
          {searchField.toggle}
          {camp && camp.sessions.length > 1 && (
            <SingleSelectDropdown label={L.cols.session} options={sessionOptions} value={sessionId} onChange={id => go({ session: id })} restQuiet restValue={ALL} />
          )}
          <button type="button" className={`btn btn-lime ${ck.iconOnlyPhone}`} aria-label={L.add} title={L.add} onClick={() => setAdding(true)}>
            <Plus size={14} aria-hidden /><span className={ck.btnWord}>{L.add}</span>
          </button>
        </div>
        {searchField.row}
      </div>

      {moneyCallouts.length > 0 && (
        <div className={css.callouts}>
          {moneyCallouts.map(c => (
            <Callout key={c.key} tone="warn" role="status" action={<button type="button" className="btn btn-outline" onClick={() => setOpened(c.row)}>{MW.list.open}</button>}>
              <b>{c.head}</b>
              <span className={repKit.calloutSub}>{c.body}</span>
            </Callout>
          ))}
        </div>
      )}
      {freeSessions.length > 0 && (view === 'waitlist' || view === 'review') && (
        <div className={css.callouts}>
          {freeSessions.map(({ camp: c, session: s, first }) => (
            <Callout key={s.id} tone="info" role="status"
              action={<button type="button" className="btn btn-outline" disabled={busyId === first!.id} onClick={() => void press(first!, 'offer')}>{L.offerSpot}</button>}>
              <b>{campId ? L.freeHead(s.name) : `${L.freeHead(s.name)}, ${c.name}`}</b>
              <span className={repKit.calloutSub}>{L.freeBody}</span>
            </Callout>
          ))}
        </div>
      )}

      {rows.length === 0 ? emptyCard : <>{table}{offeredLines}</>}

      {picked.length > 0 && (
        <BulkBar count={picked.length} isPhone={isPhone} label={L.barAria} onClear={() => setSelected(new Set())}
          actions={[{ key: 'approve', label: L.approveMany(picked.length), onAct: () => setAsk({ kind: 'bulk', rows: picked }) }]} />
      )}

      {ask && ask.kind === 'bulk' && (
        <ConfirmWindow title={W.confirm.approveMany.title(ask.rows.length)} body={W.confirm.approveMany.body}
          go={W.confirm.approveMany.go(ask.rows.length)} onClose={() => setAsk(null)} onConfirm={() => approveMany(ask.rows)} />
      )}
      {ask && ask.kind === 'decline_all' && (() => {
        const r = ask.row, D = W.confirm.declineAll, whole = wholeOf(r);
        return (
          <ConfirmWindow title={D.title(r.signup.name)} body={D.body(whole.fee)} go={D.go(whole.off.length)} onClose={() => setAsk(null)} onConfirm={() => decide(r, 'decline_all')}>
            <p className={css.whoHead}>{D.off}</p>
            <ul className={css.whoList}>{whole.off.map(x => <li key={x.id}>{name(x)}<span className={css.tickSub}>{sessionName(x)}</span></li>)}</ul>
            {whole.stay.length > 0 && (
              <>
                <p className={css.whoHead}>{D.stays}</p>
                <ul className={css.whoList}>{whole.stay.map(({ row: x, why }) => (
                  <li key={x.id}>{name(x)}<span className={css.tickSub}>{sessionName(x)}</span><span className={css.tickSub}>{D.why[why]}</span></li>
                ))}</ul>
              </>
            )}
            <CampTellTick on={tell} onChange={setTell} hint={D.tellHint} />
          </ConfirmWindow>
        );
      })()}
      {ask && ask.kind !== 'bulk' && ask.kind !== 'decline_all' && (() => {
        const r = ask.row;
        const C = W.confirm;
        const s = sessionName(r);
        const words = ask.kind === 'approve' ? { title: C.approveOne.title(r.child.firstName, s), body: r.money ? C.approveOne.bodyPriced : C.approveOne.body, go: C.approveOne.go }
          : ask.kind === 'decline' ? { title: C.decline.title(r.child.firstName, s), body: sessionOf.get(r.sessionId)?.started ? C.decline.bodyStarted : C.decline.body, go: C.decline.go }
          : ask.kind === 'waitlist' ? { title: C.waitlist.title(r.child.firstName), body: C.waitlist.body(r.child.firstName, s), go: C.waitlist.go }
          : ask.kind === 'more_time' ? {
            title: C.moreTime.title(r.child.firstName, day(moreTimeDay(r.offerLastDay ?? data.today, campOf.get(r.eventId)?.offerDays ?? 3,
              campOf.get(r.eventId)?.sessions.find(x => x.id === r.sessionId)?.firstDay))),
            body: C.moreTime.body, go: C.moreTime.go,
          }
          : ask.kind === 'take_off' ? { title: C.takeOff.title(r.child.firstName, s), body: C.takeOff.body(r.child.firstName), go: C.takeOff.go }
          : { title: C.takeBack.title(r.child.firstName), body: C.takeBack.body(r.child.firstName, s), go: C.takeBack.go };
        return <ConfirmWindow title={words.title} body={words.body} go={words.go} onClose={() => setAsk(null)} onConfirm={() => decide(r, ask.kind)}>
          {ask.kind === 'waitlist' && <CampTellTick on={tell} onChange={setTell} />}
        </ConfirmWindow>;
      })()}
      {moving && campOf.get(moving.eventId) && (
        <CampMoveWindow slug={slug} row={data.rows.find(x => x.id === moving.id) ?? moving} camp={campOf.get(moving.eventId)!} onClose={() => setMoving(null)} onRefused={() => void reload()}
          taken={new Set(data.rows.filter(x => x.child.id === moving.child.id && CAMP_LIVE.includes(x.state)).map(x => x.sessionId))}
          onMoved={(said, notTold) => { setMoving(null); setNotice(saidPartly(said, !!notTold)); void reload(); }} />
      )}
      {adding && (
        <CampAddWindow slug={slug} camps={camps.filter(c => !c.cancelled)} camp={addCamp} onClose={() => setAdding(false)}
          onAdded={(text, notSent) => { setAdding(false); setNotice(saidPartly(text, !!notSent)); void reload(); }} />
      )}
      {opened && (
        <CampRecordWindow slug={slug} row={opened} campName={campOf.get(opened.eventId)?.name ?? ''} sessionName={sessionName(opened)} onClose={() => setOpened(null)}
          acts={acts(opened)}
          actLabel={actLabel} onAct={a => { const r = opened; setOpened(null); void press(r, a); }}
          onSaid={said => { setNotice(saidDone(said)); void reload(); }} />
      )}
      {paying && (paying.act === 'received'
        ? <CampReceiveWindow slug={slug} eventId={paying.row.eventId} signupId={paying.row.signup.id} name={paying.row.signup.name} onClose={() => setPaying(null)}
          onDone={said => { setPaying(null); setNotice(saidDone(said)); void reload(); }} />
        : <CampRefundWindow slug={slug} eventId={paying.row.eventId} signupId={paying.row.signup.id} name={paying.row.signup.name} row={paying.row.id} answer={paying.act === 'answer'}
          onClose={() => setPaying(null)} onDone={said => { setPaying(null); setNotice(saidDone(said)); void reload(); }} />)}
      {notice && <PageNotice notice={notice} />}
    </div>
  );
}

export type { CampAdminCamp, CampAdminSession };
