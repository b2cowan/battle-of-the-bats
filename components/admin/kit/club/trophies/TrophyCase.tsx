'use client';
/**
 * PUBLIC SITE › TROPHY CASE, the club's side (Club Website Stage 8, Session 8A; the drawing's tab 7, 1280 and 390). The tab's
 * buttons (Add several, then the lime Add to the trophy case), the filters (season, event level, finish, and a search for a
 * team or event: the public page's set, T6), then the list in the one order (lib/club-trophies-rules.ts compareTrophies).
 *
 * At a desk the list is a table (Finish · Event · Level · Team, as named that year · Added); the whole row opens the trophy and
 * ends in a chevron (owner 2026-12-07, over the drawing's Edit button). On a phone each trophy is a two-line row, the second
 * line smaller. Who typed a row shows only here (/legal MUST 13).
 *
 * Session 8B (tabs 7–9): "To approve" and "Waiting on coaches" head the tab when they hold anything (TrophyInbox.tsx); Import past
 * years joins the tab's buttons at a desk (a computer only, the drawing); a product result whose source changed carries the
 * changed notice in its row at a desk, and in its window on a phone (its choices never open the row).
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import LoadingState from '@/components/shared/LoadingState';
import { formatStoredDate } from '@/lib/timezone';
import SearchField from '@/components/shared/SearchField';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { TabActions } from '../PlaceFrame';
import { ClubRow, ClubRowList, LoadFailed, NoticePill, repKit, useLatestRead } from '../RepKit';
import ck from '../ClubKit.module.css';
import { filterTrophies, trophySeasons, TROPHY_FINISHES, TROPHY_LEVELS, type TrophyFilter, type TrophyFinish, type TrophyLevel } from '@/lib/club-trophies-rules';
import {
  TROPHY_8B_WORDS as W8, TROPHY_FINISH_WORDS, TROPHY_LEVEL_WORDS, TROPHY_WORDS as W, addedBy, seasonWord, showingOf,
} from '@/lib/club-trophies-words';
import type { TrophyApproveItem, TrophyDesk, TrophyDeskRow } from '@/lib/club-trophies-desk';
import type { WaitingItem } from '@/lib/club-trophy-reports';
import { SeveralWindow, TrophyWindow, trophyApi } from './TrophyWindows';
import { ChangedNotice, FinishMark, ToApprove, WaitingOnCoaches } from './TrophyInbox';
import ImportWindow from './ImportWindow';
import css from './Trophies.module.css';

type DeskRead = TrophyDesk & { thisYear: number };
type Opened = { kind: 'add' } | { kind: 'several' } | { kind: 'edit'; id: string } | { kind: 'import' }
  | { kind: 'approve'; item: TrophyApproveItem } | { kind: 'waiting'; w: WaitingItem };

export default function TrophyCase({ orgSlug }: { orgSlug: string }) {
  const [desk, setDesk] = useState<DeskRead | null>(null);
  const [failed, setFailed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [open, setOpen] = useState<Opened | null>(null);
  const [filter, setFilter] = useState<TrophyFilter | null>(null);
  const begin = useLatestRead();
  const phone = useIsPhone();

  const load = useCallback(async () => {
    const current = begin();
    try {
      const res = await fetch(trophyApi(orgSlug), { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json() as DeskRead;
      if (current()) { setDesk(data); setFailed(false); }
    } catch {
      if (current()) setFailed(true);
    }
  }, [orgSlug, begin]);
  useEffect(() => { void load(); }, [load]);

  // A trophy saved into another season moves the list there, so the club sees what it just added (an "every season" list stays).
  const changed = useCallback((message: string, year?: number) => {
    setToast(message);
    if (year !== undefined) setFilter(cur => (cur?.season === 'all' ? cur : { ...(cur ?? { level: 'all', finish: 'all', q: '' }), season: year }));
    void load();
  }, [load]);

  // The list opens on this season (T6), once the read says which year that is.
  const thisYear = desk?.thisYear;
  const f: TrophyFilter = useMemo(() => filter ?? { season: thisYear ?? 'all', level: 'all', finish: 'all', q: '' }, [filter, thisYear]);
  const set = (patch: Partial<TrophyFilter>) => setFilter({ ...f, ...patch });
  // The picked season stays offered even once its last trophy is removed, so the picker never shows a value it doesn't hold.
  const seasons = useMemo(() => {
    const all = desk ? trophySeasons(desk.rows, desk.thisYear) : [];
    return typeof f.season === 'number' && !all.includes(f.season) ? [...all, f.season].sort((a, b) => b - a) : all;
  }, [desk, f.season]);
  const shown = useMemo(() => (desk ? filterTrophies(desk.rows, f) : []), [desk, f]);
  const inSeason = useMemo(() => (!desk ? 0 : f.season === 'all' ? desk.rows.length : desk.rows.filter(r => r.year === f.season).length), [desk, f.season]);
  const editing = open?.kind === 'edit' ? desk?.rows.find(r => r.id === open.id) ?? null : null;

  return (
    <>
      <TabActions>
        {/* Import past years is a computer's (the drawing's tab 8). */}
        {!phone && <button type="button" className="btn btn-outline" disabled={!desk} onClick={() => setOpen({ kind: 'import' })}>{W8.importPast}</button>}
        <button type="button" className="btn btn-outline" disabled={!desk} onClick={() => setOpen({ kind: 'several' })}>{W.addSeveral}</button>
        <button type="button" className="btn btn-lime" disabled={!desk} onClick={() => setOpen({ kind: 'add' })}>{W.add}</button>
      </TabActions>

      {desk && desk.toApprove.length > 0 && (
        <ToApprove orgSlug={orgSlug} items={desk.toApprove} phone={phone} onDone={m => changed(m)}
          onEdit={item => setOpen({ kind: 'approve', item })} />
      )}
      {desk && desk.waiting.length > 0 && (
        <WaitingOnCoaches orgSlug={orgSlug} items={desk.waiting} phone={phone} onDone={m => changed(m)}
          onAddYourself={w => setOpen({ kind: 'waiting', w })} />
      )}

      {failed && !desk ? <LoadFailed title={W.loadFailed} onRetry={() => void load()} />
        : !desk ? <LoadingState label={W.loading} />
        : desk.rows.length === 0 ? <p className={ck.hint}>{W.emptyCase}</p>
        : (
          <div className={css.stack}>
            <div className={css.filters}>
              <select className={`${ck.select} ${ck.toolbarSelect}`} aria-label={W.seasonFilter} value={String(f.season)}
                onChange={e => set({ season: e.target.value === 'all' ? 'all' : Number(e.target.value) })}>
                {seasons.map(y => <option key={y} value={String(y)}>{seasonWord(y)}</option>)}
                <option value="all">{W.everySeason}</option>
              </select>
              <select className={`${ck.select} ${ck.toolbarSelect}`} aria-label={W.levelFilter} value={f.level}
                onChange={e => set({ level: e.target.value as TrophyLevel | 'all' })}>
                <option value="all">{W.everyLevel}</option>
                {TROPHY_LEVELS.map(l => <option key={l} value={l}>{TROPHY_LEVEL_WORDS[l]}</option>)}
              </select>
              <select className={`${ck.select} ${ck.toolbarSelect}`} aria-label={W.finishFilter} value={f.finish}
                onChange={e => set({ finish: e.target.value as TrophyFinish | 'all' })}>
                <option value="all">{W.everyFinish}</option>
                {TROPHY_FINISHES.map(x => <option key={x} value={x}>{TROPHY_FINISH_WORDS[x]}</option>)}
              </select>
              <SearchField value={f.q} onChange={q => set({ q })} label={W.search} layout={phone ? 'fill' : 'desk'} />
            </div>

            {shown.length === 0 ? <p className={ck.hint}>{W.noMatch}</p>
              : phone ? <TrophyRows rows={shown} everySeason={f.season === 'all'} onOpen={id => setOpen({ kind: 'edit', id })} />
              : <TrophyTable rows={shown} onOpen={id => setOpen({ kind: 'edit', id })} notice={r => <ChangedNotice orgSlug={orgSlug} row={r} onDone={m => changed(m)} />} />}
            <p className={ck.hint}>{showingOf(shown.length, inSeason)} {W.addedHereOnly}</p>
          </div>
        )}

      {desk && open?.kind === 'add' && (
        <TrophyWindow orgSlug={orgSlug} teams={desk.teams} thisYear={desk.thisYear} row={null} onClose={() => setOpen(null)} onChanged={changed} />
      )}
      {desk && editing && (
        <TrophyWindow key={editing.id} orgSlug={orgSlug} teams={desk.teams} thisYear={desk.thisYear} row={editing} onClose={() => setOpen(null)} onChanged={changed}
          top={phone && editing.changed ? <ChangedNotice orgSlug={orgSlug} row={editing} onDone={m => { setOpen(null); changed(m); }} /> : undefined} />
      )}
      {desk && open?.kind === 'approve' && (
        <TrophyWindow orgSlug={orgSlug} teams={desk.teams} thisYear={desk.thisYear} row={null} seed={{ item: open.item }} onClose={() => setOpen(null)} onChanged={changed} />
      )}
      {desk && open?.kind === 'waiting' && (
        <TrophyWindow orgSlug={orgSlug} teams={desk.teams} thisYear={desk.thisYear} row={null} seed={{ waiting: open.w }} onClose={() => setOpen(null)} onChanged={changed} />
      )}
      {desk && open?.kind === 'import' && <ImportWindow orgSlug={orgSlug} onClose={() => setOpen(null)} onChanged={m => changed(m)} />}
      {desk && open?.kind === 'several' && (
        <SeveralWindow orgSlug={orgSlug} teams={desk.teams} thisYear={desk.thisYear} onClose={() => setOpen(null)} onChanged={changed} />
      )}
      {toast && <NoticePill message={toast} onDone={() => setToast(null)} />}
    </>
  );
}

function Finish({ r }: { r: TrophyDeskRow }) {
  return <FinishMark finish={r.finish} finishText={r.finishText} />;
}

/** The changed mark on a phone row (the notice and its choices are in the trophy's window there). */
function ChangedChip() {
  return <span className={`${ck.chip} ${ck.chipWarn} ${css.hiddenChip}`}>{W8.changedChip}</span>;
}

/** A status word, not a token: the kit's chip without its data face (/design 2026-12-06). */
function HiddenChip() {
  return <span className={`${ck.chip} ${ck.chipWarn} ${css.hiddenChip}`}>{W.hiddenChip}</span>;
}

/** "Typed by Alex Moreau" / "From coach Dana Ross" / "From your results" / "Imported by …": the name kept whole so a narrow column
 *  drops it to the next line rather than splitting it. Staff names, the club's side only (/legal MUST 13, Redraw §1). */
function Typed({ r }: { r: TrophyDeskRow }) {
  const { lead, by } = addedBy(r.source, r.added.by);
  return by ? <>{lead} <span className={css.keepWhole}>{by}</span></> : <>{lead}</>;
}

/** The day it was won when the club said it, else the year alone. A day outside the season's year says its own year. */
const whenWon = (r: TrophyDeskRow) => (r.wonOn ? formatStoredDate(r.wonOn) : String(r.year));

const teamLine = (r: TrophyDeskRow) => [r.ageGroup, r.teamLevel].filter(Boolean).join(' ');

function TrophyTable({ rows, onOpen, notice }: { rows: TrophyDeskRow[]; onOpen: (id: string) => void; notice: (r: TrophyDeskRow) => ReactNode }) {
  return (
    <div className={repKit.tableFrame}>
      <table className={`${repKit.table} ${css.grid}`}>
        <colgroup>
          <col className={css.colFinish} /><col /><col className={css.colLevel} /><col className={css.colTeam} /><col className={css.colAdded} /><col className={css.colGo} />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">{W.colFinish}</th>
            <th scope="col">{W.colEvent}</th>
            <th scope="col">{W.colLevel}</th>
            <th scope="col">{W.colTeam}</th>
            <th scope="col">{W.colAdded}</th>
            <th scope="col" className={repKit.go}><span className={repKit.srOnly}>{W.open}</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.id} className={`${repKit.rowOpens}${r.state === 'hidden' ? ` ${css.rowHidden}` : ''}`}
              onClick={() => { if (window.getSelection()?.toString()) return; onOpen(r.id); }}>
              <td><Finish r={r} /></td>
              <td>
                <button type="button" className={`${repKit.nameButton} ${repKit.nameLink} ${css.eventName}`} aria-haspopup="dialog"
                  onClick={ev => { ev.stopPropagation(); onOpen(r.id); }}>{r.event}</button>
                {r.state === 'hidden' && <> <HiddenChip /></>}
                <span className={css.sub}>{whenWon(r)}{r.where ? `, ${r.where}` : ''}</span>
                {r.changed && notice(r)}
              </td>
              <td>{TROPHY_LEVEL_WORDS[r.eventLevel]}</td>
              <td>
                <span>{r.teamName}</span>
                {teamLine(r) && <span className={css.sub}>{teamLine(r)}</span>}
              </td>
              <td>
                <span className={css.added}><Typed r={r} /></span>
              </td>
              <td className={repKit.go}><span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A phone row: the team, then the finish on its own line, then the event (with its year only when every season shows). The level
 *  and a Hidden chip sit at the end, so no line carries more than two facts (/design 2026-12-06). */
function TrophyRows({ rows, onOpen, everySeason }: { rows: TrophyDeskRow[]; onOpen: (id: string) => void; everySeason: boolean }) {
  return (
    <ClubRowList inset label={W.tab}>
      {rows.map(r => (
        <ClubRow key={r.id} as="button" aria-haspopup="dialog" onClick={() => onOpen(r.id)} muted={r.state === 'hidden'}
          lead={<Finish r={r} />} leadOwnLine
          title={r.teamName}
          caption={everySeason ? `${r.event}, ${whenWon(r)}` : r.event}
          trail={<span className={css.trail}>{TROPHY_LEVEL_WORDS[r.eventLevel]}{r.state === 'hidden' && <HiddenChip />}{r.changed && <ChangedChip />}</span>} chevron />
      ))}
    </ClubRowList>
  );
}
