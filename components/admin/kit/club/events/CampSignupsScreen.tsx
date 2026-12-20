'use client';
/**
 * EVENTS › SIGN-UPS (Board Ready Stage 7 Session 3, second half; drawing BOARD_READY_STAGE7_CAMPS_S1_DRAWINGS.html tab 5; asks C5,
 * C8, C9, C22, ruled A 2026-12-17). House league's Registrations, per session: one row a child in one session.
 *
 *   the toolbar — the camp (All camps, or one) · the session · the view (To review · Accepted · Waitlist · Ended, with counts,
 *                 To review's amber count beside whichever is chosen) · Search children or guardians · + Add a sign-up;
 *                 each in the address (`?camp=` `?session=` `?view=`), so the camp page's Sign-ups button lands on its session;
 *   the list    — a table at a desk (Child · Session · Guardian · Fee; the Waitlist view Place · Child · Session · State), one
 *                 row a child on a phone; ONE action a row (Approve, Offer the spot) and the rest behind ⋯;
 *   the bulk bar — ticked rows on To review: "Approve 3 sign-ups?" asks, then each is approved in turn;
 *   the callout — "A spot is free in Week 1": a spot left, someone waiting, and the club offers by hand (the switch off).
 *
 * Who may: anyone who opens Events (the routes' one gate). The child's name opens their sign-up (the guardian, the answers; a
 * health answer only for staff who may read it). Nothing here decides a state: every press is the database's, and a refusal is
 * the server's sentence.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { MoreHorizontal, Plus } from 'lucide-react';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { usePageTitle } from '@/lib/usePageTitle';
import { kitCountText } from '@/lib/admin-kit-nav';
import { formatShortWeekdayDate, orgDayKey } from '@/lib/timezone';
import {
  CAMP_LIVE, CAMP_SIGNUP_VIEWS, CAMP_SIGNUP_WORDS as W, campFeeWords, campRowActs, campRowMatches, campViewCounts, moreTimeDay,
  nextInLine, sessionOffersByHand, sortCampRows, viewOfState,
  type CampAdminCamp, type CampAdminRow, type CampAdminSession, type CampRowAct, type CampSignupView,
} from '@/lib/club-camp-signup';
import { CoachToolbarMenu, CoachToolbarMenuHeading, CoachToolbarMenuItem } from '@/components/coaches/CoachToolbarMenu';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import { useToolbarSearch } from '@/components/admin/tournament/useToolbarSearch';
import { screenParts } from '@/components/admin/tournament/ScreenParts';
import tb from '@/components/admin/tournament/AdminToolbar.module.css';
import frame from '@/components/admin/kit/AdminKitFrame.module.css';
import ck from '../ClubKit.module.css';
import { Callout, ClubRow, ClubRowList, EmptyCard, LoadFailed, NoticePill, PageLoading, RowAction, repKit } from '../RepKit';
import ConfirmWindow from '../league/registrations/ConfirmWindow';
import rg from '../league/registrations/Registrations.module.css';
import { sendCampDecide, sendCampLink, useCampSignups } from './campApi';
import CampAddWindow from './CampAddWindow';
import CampMoveWindow from './CampMoveWindow';
import CampRecordWindow from './CampRecordWindow';
import css from './CampSignups.module.css';

const day = (d: string) => formatShortWeekdayDate(d);
const ALL = '';
const L = W.list;

const ACT_LABELS: Record<CampRowAct, string> = {
  approve: L.approve, offer: L.offerSpot, decline: L.menu.decline, move: L.menu.move, waitlist: L.menu.waitlist,
  send_link: L.menu.sendAgain, more_time: L.menu.moreTime, take_back: L.menu.takeBack,
};

type Ask = { kind: Exclude<CampRowAct, 'move' | 'send_link' | 'offer'>; row: CampAdminRow } | { kind: 'bulk'; rows: CampAdminRow[] };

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
  const [notice, setNotice] = useState<string | null>(null);
  const [rowError, setRowError] = useState<{ id: string; text: string } | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [moving, setMoving] = useState<CampAdminRow | null>(null);
  const [adding, setAdding] = useState(false);
  const [opened, setOpened] = useState<CampAdminRow | null>(null);
  const searchField = useToolbarSearch({ value: query, onChange: q => { setQuery(q); setSelected(new Set()); }, label: L.search });

  const camps = useMemo(() => data?.camps ?? [], [data]);
  // One camp: it is the camp (no "All camps" to pick). A camp in the address that is gone reads as All camps.
  const campId = camps.length === 1 ? camps[0].id : camps.some(c => c.id === campParam) ? campParam : ALL;
  const camp = camps.find(c => c.id === campId) ?? null;
  const sessionId = camp?.sessions.some(s => s.id === sessionParam) ? sessionParam : ALL;
  const campOf = useMemo(() => new Map(camps.map(c => [c.id, c])), [camps]);
  const sessionOf = useMemo(() => new Map(camps.flatMap(c => c.sessions.map(s => [s.id, s] as const))), [camps]);

  const scoped = useMemo(() => (data?.rows ?? []).filter(r => (!campId || r.eventId === campId) && (!sessionId || r.sessionId === sessionId)), [data, campId, sessionId]);
  const searching = query.trim() !== '';
  const matched = useMemo(() => scoped.filter(r => campRowMatches(r, query)), [scoped, query]);
  const counts = campViewCounts(matched);
  const rows = useMemo(() => sortCampRows(matched.filter(r => viewOfState(r.state) === view)), [matched, view]);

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
  const acts = (r: CampAdminRow) => campRowActs(r, sessionOf.get(r.sessionId), campOf.get(r.eventId)!);
  const actLabel = (a: CampRowAct): string => ACT_LABELS[a];

  async function press(r: CampAdminRow, a: CampRowAct) {
    setRowError(null);
    if (a === 'move') { setMoving(r); return; }
    if (a === 'approve' || a === 'decline' || a === 'waitlist' || a === 'more_time' || a === 'take_back') { setAsk({ kind: a, row: r }); return; }
    setBusyId(r.id);
    const res = a === 'send_link' ? await sendCampLink(slug, r.eventId, r.signup.id) : await sendCampDecide(slug, r.eventId, r.id, a);
    setBusyId(null);
    if (!res.ok) { setRowError({ id: r.id, text: res.error }); if (a !== 'send_link') void reload(); return; }
    setNotice(a === 'send_link' ? L.sent : L.saved);
    if (a !== 'send_link') await reload();
  }

  async function decide(r: CampAdminRow, a: Exclude<Ask['kind'], 'bulk'>) {
    const res = await sendCampDecide(slug, r.eventId, r.id, a);
    setAsk(null);
    if (!res.ok) setRowError({ id: r.id, text: res.error });
    else setNotice(L.saved);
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
    setNotice(failed ? W.check.wrongState : L.saved);
    await reload();
  }

  // The free spots the club offers by hand (switch off): one callout a session, in the camp and session picked.
  const freeSessions = camps.filter(c => !c.cancelled && (!campId || c.id === campId)).flatMap(c => c.sessions
    .filter(s => (!sessionId || s.id === sessionId) && sessionOffersByHand(s, c.autoAccept))
    .map(s => ({ camp: c, session: s, first: nextInLine(data.rows, s.id) })))
    .filter(x => !!x.first);

  // ── The view pill: To review's amber count rides beside whichever view is chosen (Registrations' rule).
  const reviewChip = (n: number) => <span className={frame.count}>{kitCountText(n)}</span>;
  const viewOptions = CAMP_SIGNUP_VIEWS.map(id => ({
    id, label: L.views[id],
    detail: counts[id] > 0 ? (id === 'review' ? reviewChip(counts[id]) : String(counts[id])) : undefined,
    pillMark: !searching && counts.review > 0 ? reviewChip(counts.review) : undefined,
  }));
  const selectable = view === 'review' && rows.some(r => acts(r).primary === 'approve');
  const picked = rows.filter(r => selected.has(r.id));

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
    const what = r.state === 'declined' ? L.endedWords.declined : r.state === 'withdrawn' ? L.endedWords.withdrawn
      : r.endedBy === 'club' ? L.endedWords.lapsedByClub : L.endedWords.lapsed;
    return <>{what}{r.endedAt && <span className={repKit.cellSub}>{day(orgDayKey(r.endedAt))}</span>}</>;
  };
  const fee = (r: CampAdminRow) => <>{campFeeWords(r.priceCents)}{r.earlyBird && <span className={repKit.cellSub}>{L.earlyBird}</span>}</>;
  const childCell = (r: CampAdminRow) => (
    <>
      <span className={repKit.nameCell}>
        <button type="button" className={`${repKit.nameButton} ${repKit.nameLink}`} aria-haspopup="dialog" onClick={() => setOpened(r)}>{name(r)}</button>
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
    if (isPhone) {
      return (
        <ClubRowList label={L.title}>
          {rows.map(r => (
            <ClubRow key={r.id} as="button" aria-haspopup="dialog" onClick={() => setOpened(r)} title={name(r)}
              caption={(
                <>
                  <span className={repKit.cellSub}>{view === 'waitlist' && r.waitlistPosition ? `${r.waitlistPosition}. ${sessionName(r)}` : sessionName(r)}</span>
                  <span className={repKit.cellSub}>{view === 'ended' ? endedCell(r) : r.state === 'offered' ? stateCell(r) : r.signup.name}</span>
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
                    <input type="checkbox" className={screenParts.check22} checked={allOn} aria-label={L.selected(rows.length)}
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
              <tr key={r.id} data-selected={selected.has(r.id) || undefined}>
                {selectable && (
                  <td className={rg.tickCol}>
                    {acts(r).primary === 'approve' && (
                      <label className={rg.tickTap}>
                        <input type="checkbox" className={screenParts.check22} checked={selected.has(r.id)} aria-label={name(r)}
                          onChange={() => setSelected(prev => { const n = new Set(prev); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return n; })} />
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

  return (
    <div className={`${repKit.page} ${css.screen}`} data-selecting={picked.length > 0 || undefined}>
      <div className={rg.toolbarBox} data-toolbar-fit>
        <div className={`${tb.toolbar} ${rg.toolbarWrap}`}>
          {camps.length > 1 && (
            <SingleSelectDropdown label={L.campLabel} options={campOptions} value={campId} onChange={id => go({ camp: id })} restQuiet restValue={ALL} />
          )}
          {camp && camp.sessions.length > 1 && (
            <SingleSelectDropdown label={L.cols.session} options={sessionOptions} value={sessionId} onChange={id => go({ session: id })} restQuiet restValue={ALL} />
          )}
          <SingleSelectDropdown lead label={L.viewLabel} options={viewOptions} value={view} onChange={id => go({ view: id })} />
          <span className={tb.toolbarSpacer} aria-hidden />
          <div className={tb.deskFilters}>{searchField.field}</div>
          {searchField.toggle}
          <button type="button" className={`btn btn-lime ${ck.iconOnlyPhone}`} aria-label={L.add} title={L.add} onClick={() => setAdding(true)}>
            <Plus size={14} aria-hidden /><span className={ck.btnWord}>{L.add}</span>
          </button>
        </div>
        {searchField.row}
      </div>

      {freeSessions.length > 0 && (view === 'waitlist' || view === 'review') && (
        <div className={css.callouts}>
          {freeSessions.map(({ camp: c, session: s, first }) => (
            <Callout key={s.id} tone="info" role="status"
              action={<button type="button" className="btn btn-outline" disabled={busyId === first!.id} onClick={() => void press(first!, 'offer')}>{L.offerSpot}</button>}>
              <b>{campId ? L.freeHead(s.name) : `${L.freeHead(s.name)}, ${c.name}`}</b>
              <span>{L.freeBody}</span>
            </Callout>
          ))}
        </div>
      )}

      {picked.length > 0 && (
        <div className={rg.bulkInline} role="toolbar" aria-label={L.selected(picked.length)}>
          <b className={rg.bulkCount}>{L.selected(picked.length)}</b>
          <button type="button" className="btn btn-outline" onClick={() => setAsk({ kind: 'bulk', rows: picked })}>{L.approveMany(picked.length)}</button>
          <span className={rg.bulkSpacer} aria-hidden />
          <button type="button" className={rg.bulkClear} onClick={() => setSelected(new Set())}>{L.clear}</button>
        </div>
      )}

      {rows.length === 0 ? emptyCard : <>{table}{offeredLines}</>}

      {ask && ask.kind === 'bulk' && (
        <ConfirmWindow title={W.confirm.approveMany.title(ask.rows.length)} body={W.confirm.approveMany.body}
          go={W.confirm.approveMany.go(ask.rows.length)} onClose={() => setAsk(null)} onConfirm={() => approveMany(ask.rows)} />
      )}
      {ask && ask.kind !== 'bulk' && (() => {
        const r = ask.row;
        const C = W.confirm;
        const s = sessionName(r);
        const words = ask.kind === 'approve' ? { title: C.approveOne.title(r.child.firstName, s), body: C.approveOne.body, go: C.approveOne.go }
          : ask.kind === 'decline' ? { title: C.decline.title(r.child.firstName, s), body: C.decline.body, go: C.decline.go }
          : ask.kind === 'waitlist' ? { title: C.waitlist.title(r.child.firstName), body: C.waitlist.body(r.child.firstName, s), go: C.waitlist.go }
          : ask.kind === 'more_time' ? {
            title: C.moreTime.title(r.child.firstName, day(moreTimeDay(r.offerLastDay ?? data.today, campOf.get(r.eventId)?.offerDays ?? 3,
              campOf.get(r.eventId)?.sessions.find(x => x.id === r.sessionId)?.firstDay))),
            body: C.moreTime.body, go: C.moreTime.go,
          }
          : { title: C.takeBack.title(r.child.firstName), body: C.takeBack.body(r.child.firstName, s), go: C.takeBack.go };
        return <ConfirmWindow title={words.title} body={words.body} go={words.go} onClose={() => setAsk(null)} onConfirm={() => decide(r, ask.kind)} />;
      })()}
      {moving && campOf.get(moving.eventId) && (
        <CampMoveWindow slug={slug} row={moving} camp={campOf.get(moving.eventId)!} onClose={() => setMoving(null)}
          taken={new Set(data.rows.filter(x => x.child.id === moving.child.id && CAMP_LIVE.includes(x.state)).map(x => x.sessionId))}
          onMoved={() => { setMoving(null); setNotice(L.saved); void reload(); }} />
      )}
      {adding && (
        <CampAddWindow slug={slug} camps={camps.filter(c => !c.cancelled)} camp={addCamp} onClose={() => setAdding(false)}
          onAdded={text => { setAdding(false); setNotice(text); void reload(); }} />
      )}
      {opened && (
        <CampRecordWindow slug={slug} row={opened} sessionName={sessionName(opened)} onClose={() => setOpened(null)}
          acts={[acts(opened).primary, ...acts(opened).menu].filter((a): a is CampRowAct => !!a)}
          actLabel={actLabel} onAct={a => { const r = opened; setOpened(null); void press(r, a); }} />
      )}
      {notice && <NoticePill key={notice} message={notice} onDone={() => setNotice(null)} />}
    </div>
  );
}

export type { CampAdminCamp, CampAdminSession };
