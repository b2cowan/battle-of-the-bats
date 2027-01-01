'use client';
/**
 * PUBLIC SITE › TROPHY CASE, the club's side (Club Website Stage 8, Session 8A; the drawing's tab 7, 1280 and 390). The tab's
 * buttons (Tools, then the lime Add to the trophy case), the toolbar (the season and the views on the left; a search for a team or
 * event, then Level and Finish, on the right: the public page's set, T6, on the shared toolbar line — owner 2026-12-07, over the
 * drawing's row of native dropdowns), then the list in the one order (lib/club-trophies-rules.ts compareTrophies). The Skipped
 * view holds what the club skipped from To approve, each with Put it back (owner 2026-12-07).
 *
 * At a desk the list is a table (Finish · Event · Level · Team · Added); the whole row opens the trophy and
 * ends in a chevron (owner 2026-12-07, over the drawing's Edit button). On a phone each trophy is a two-line row, the second
 * line smaller. Who typed a row shows only here (/legal MUST 13).
 *
 * Session 8B (tabs 7–9): "To approve" and "Waiting on coaches" head the tab when they hold anything (TrophyInbox.tsx); Import past
 * years waits in Tools at a desk (a computer only, the drawing); a product result whose source changed carries the changed notice
 * in its row at a desk, and in its window on a phone (its choices never open the row).
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronRight, MoreHorizontal } from 'lucide-react';
import LoadingState from '@/components/shared/LoadingState';
import SearchField from '@/components/shared/SearchField';
import ViewPills from '@/components/shared/ViewPills';
import { CoachListToolbar } from '@/components/coaches/kit';
import { CoachToolbarMenu, CoachToolbarMenuItem } from '@/components/coaches/CoachToolbarMenu';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import MultiSelectDropdown from '@/components/coaches/MultiSelectDropdown';
import FilterGroup from '@/components/coaches/FilterGroup';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { TabActions } from '../PlaceFrame';
import { Callout, ClubRow, ClubRowList, LoadFailed, RepChip, repKit, useLatestRead } from '../RepKit';
import ck from '../ClubKit.module.css';
import tb from '@/components/admin/tournament/AdminToolbar.module.css';
import { filterTrophies, trophySeasons, TROPHY_FINISHES, TROPHY_LEVELS, type TrophyFilter, type TrophyListRow } from '@/lib/club-trophies-rules';
import {
  TROPHY_8B_WORDS as W8, TROPHY_FINISH_WORDS, TROPHY_LEVEL_WORDS, TROPHY_NEWS_WORDS, TROPHY_WORDS as W, addedBy, draftFailed, seasonWord,
  STAFF_TOLD_OPEN_TROPHY, staffToldTrophyBody, staffToldTrophyLead, TOURNAMENT_LINE_WORDS as TW,
} from '@/lib/club-trophies-words';
import type { TrophyApproveItem, TrophyDesk, TrophyDeskRow, TrophyPostSeed } from '@/lib/club-trophies-desk';
import { nameToTakeOutBy } from '@/lib/club-news-words';
import { day } from '../photos/club-photos-client';
import { CLUB_PHOTO_WORDS as PW } from '@/lib/club-photo-words';
import type { WaitingItem } from '@/lib/club-trophy-reports';
import { SeveralWindow, TrophyWindow, trophyApi } from './TrophyWindows';
import { ChangedNotice, FinishMark, SkippedList, ToApprove, WaitingOnCoaches, whenWon } from './TrophyInbox';
import ImportWindow from './ImportWindow';
import css from './Trophies.module.css';
import type { PictureFrame } from '@/lib/win-picture';
import PageNotice, { saidFailed, saidPartly, useNotice } from '@/components/shared/PageNotice';

type DeskRead = TrophyDesk & { thisYear: number; pictureFrame: PictureFrame };
type Opened = { kind: 'add' } | { kind: 'several' } | { kind: 'edit'; id: string } | { kind: 'import' }
  | { kind: 'approve'; item: TrophyApproveItem } | { kind: 'waiting'; w: WaitingItem } | { kind: 'post'; seed: TrophyPostSeed };
type View = 'case' | 'skipped';
/** The season and the search; Level and Finish are tick filters (empty = every one), so they sit beside it. */
type Scope = Pick<TrophyFilter, 'season' | 'q'>;

export default function TrophyCase({ orgSlug }: { orgSlug: string }) {
  const [desk, setDesk] = useState<DeskRead | null>(null);
  const [failed, setFailed] = useState(false);
  const [toast, setToast] = useNotice();
  const [open, setOpen] = useState<Opened | null>(null);
  const [filter, setFilter] = useState<Scope | null>(null);
  const [levels, setLevels] = useState<Set<string>>(() => new Set());
  const [finishes, setFinishes] = useState<Set<string>>(() => new Set());
  const [view, setView] = useState<View>('case');
  const begin = useLatestRead();
  const phone = useIsPhone();

  const load = useCallback(async () => {
    const current = begin();
    try {
      const res = await fetch(trophyApi(orgSlug), { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json() as DeskRead;
      if (!current()) return;
      setDesk(data); setFailed(false);
      // With nothing in either list the toolbar goes, so it comes back on the case, not on a Skipped view left behind.
      if (data.rows.length === 0 && data.skipped.length === 0) setView('case');
    } catch {
      if (current()) setFailed(true);
    }
  }, [orgSlug, begin]);
  useEffect(() => { void load(); }, [load]);

  // 8C-2 (T10): arriving from a News post's "Add to the trophy case" (?post=): Add opens with the post linked, its year, and its
  // team when its photos name one. The address is cleaned once read, so a refresh does not open it again (News's own pattern).
  const query = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    const post = query.get('post');
    if (!post) return;
    router.replace(pathname);
    void (async () => {
      const res = await fetch(`${trophyApi(orgSlug)}&post=${encodeURIComponent(post)}`, { cache: 'no-store' }).catch(() => null);
      if (res?.ok) setOpen({ kind: 'post', seed: await res.json() as TrophyPostSeed });
      else setToast(saidFailed(TROPHY_NEWS_WORDS.postNotOpened));
    })();
  }, [query, router, pathname, orgSlug, setToast]);

  // Dismiss on a finished tournament's line (follow-ups B1): gone for the whole club. Only the line leaves; nothing else changed.
  const [dismissing, setDismissing] = useState<string | null>(null);
  const dismissLine = useCallback(async (tournamentId: string) => {
    setDismissing(tournamentId);
    try {
      const res = await fetch(trophyApi(orgSlug), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'dismiss_line', tournamentId }),
      });
      if (!res.ok && res.status !== 409) { setToast(saidFailed(TW.dismissFailed)); return; }
      setDesk(d => (d ? { ...d, lines: d.lines.filter(l => l.tournamentId !== tournamentId) } : d));
    } catch {
      setToast(saidFailed(TW.dismissFailed));
    } finally {
      setDismissing(null);
    }
  }, [orgSlug, setToast]);

  // A trophy saved into another season moves the list there, so the club sees what it just added (an "every season" list stays).
  const changed = useCallback((message: string, year?: number) => {
    // Somebody else got to it first: nothing this press did. Saved without its News draft: theirs to write.
    setToast(message === W8.offerGone ? { tone: 'news', text: message } : saidPartly(message, [draftFailed(true), draftFailed(false)].includes(message)));
    if (year !== undefined) {
      setView('case');
      setFilter(cur => (cur?.season === 'all' ? cur : { q: cur?.q ?? '', season: year }));
    }
    void load();
  }, [load, setToast]);

  // The list opens on this season (T6), once the read says which year that is.
  const thisYear = desk?.thisYear;
  const f: Scope = useMemo(() => filter ?? { season: thisYear ?? 'all', q: '' }, [filter, thisYear]);
  const set = (patch: Partial<Scope>) => setFilter({ ...f, ...patch });
  const skippedRows = useMemo(() => (desk?.skipped ?? []).map(s => ({ ...s, id: s.key })), [desk]);
  // The picked season stays offered even once its last trophy is removed, so the picker never shows a value it doesn't hold.
  const seasons = useMemo(() => {
    const all = desk ? trophySeasons([...desk.rows, ...skippedRows], desk.thisYear) : [];
    return typeof f.season === 'number' && !all.includes(f.season) ? [...all, f.season].sort((a, b) => b - a) : all;
  }, [desk, skippedRows, f.season]);
  // One narrowing for both views: the season and the search, in the one order, then the Level and Finish ticks.
  const narrow = useCallback(<R extends TrophyListRow>(list: readonly R[]): R[] =>
    filterTrophies(list, { season: f.season, level: 'all', finish: 'all', q: f.q })
      .filter(r => (levels.size === 0 || levels.has(r.eventLevel)) && (finishes.size === 0 || finishes.has(r.finish))), [f, levels, finishes]);
  const shown = useMemo(() => narrow(desk?.rows ?? []), [desk, narrow]);
  const shownSkipped = useMemo(() => narrow(skippedRows), [skippedRows, narrow]);
  const inSeason = (list: readonly { year: number }[]) => (f.season === 'all' ? list.length : list.filter(r => r.year === f.season).length);
  const editing = open?.kind === 'edit' ? desk?.rows.find(r => r.id === open.id) ?? null : null;
  const hasList = !!desk && (desk.rows.length > 0 || desk.skipped.length > 0);
  const search = <SearchField value={f.q} onChange={q => set({ q })} label={W.search} layout={phone ? 'fill' : 'desk'} />;

  return (
    <>
      {/* The tab's own buttons stay where the Public site keeps them (Toolbar Rules, Rule 3; owner 2026-12-07): Tools, then the
          lime add. Import past years (a computer's, the drawing's tab 8) and Add several are used now and then, so they wait in Tools. */}
      <TabActions>
        <CoachToolbarMenu label={W8.tools} icon={<MoreHorizontal size={15} aria-hidden />} disabled={!desk}
          collapseOnPhone bareOnPhone drawerOnPhone drawerTitle={W8.tools}>
          {!phone && <CoachToolbarMenuItem label={W8.importPast} onSelect={() => setOpen({ kind: 'import' })} />}
          <CoachToolbarMenuItem label={W.addSeveral} onSelect={() => setOpen({ kind: 'several' })} />
        </CoachToolbarMenu>
        <button type="button" className="btn btn-lime" disabled={!desk} onClick={() => setOpen({ kind: 'add' })}>{W.add}</button>
      </TabActions>

      {/* Our staff told the club a parent asked for a name to come out of a trophy: one notice per trophy still on the site (Phase D,
          Session 3; the drawing's tab 5). Whatever the season picker says: a notice is not a list row. */}
      {desk && desk.rows.filter(r => r.told).map(r => (
        <Callout key={r.id} tone="warn" role="status"
          action={<button type="button" className="btn btn-outline" aria-haspopup="dialog"
            onClick={() => setOpen({ kind: 'edit', id: r.id })}>{STAFF_TOLD_OPEN_TROPHY}</button>}>
          <b>{staffToldTrophyLead(r.year, r.event, teamLine(r) || r.teamName)}</b>{' '}
          {staffToldTrophyBody(day(r.told!))}{' '}
          {PW.staffNoticeMistake}
        </Callout>
      ))}

      {/* Follow-ups B1 (the drawing's tab 3): one quiet line per finished tournament with public champions, for a seat that can
          link a team. Names no team and no person; Dismiss clears it for the whole club. Nothing is sent. */}
      {desk && desk.lines.map(l => (
        <Callout key={l.tournamentId} role="note"
          action={(
            <>
              <Link className="btn btn-outline btn-sm" href={`/${orgSlug}/admin/tournaments/registrations?tournamentId=${encodeURIComponent(l.tournamentId)}`}>
                {TW.openTeams}
              </Link>
              <button type="button" className="btn btn-outline btn-sm" disabled={dismissing === l.tournamentId} onClick={() => void dismissLine(l.tournamentId)}>
                {TW.dismiss}
              </button>
            </>
          )}>
          {TW.lead(l.tournamentName)}
        </Callout>
      ))}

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
        : !hasList ? <p className={ck.hint}>{W.emptyCase}</p>
        : (
          <>
            {/* The one toolbar line (Toolbar Rules, Rules 1, 2 and 6; owner 2026-12-07): which list on the left (the season, the
                olive pick, then the views with their counts in that season), find and narrow on the right (Search, then Level and
                Finish, ticks that fold into one Filter on a phone). On a phone Search takes its own row under the line. */}
            <CoachListToolbar filters={(
              <>
                {!phone && search}
                <FilterGroup>
                  <MultiSelectDropdown restQuiet label={W.levelFilter} allLabel={W.everyLevel} selected={levels} onChange={setLevels}
                    options={TROPHY_LEVELS.map(l => ({ id: l, label: TROPHY_LEVEL_WORDS[l] }))} />
                  <MultiSelectDropdown restQuiet label={W.finishFilter} allLabel={W.everyFinish} selected={finishes} onChange={setFinishes}
                    options={TROPHY_FINISHES.map(x => ({ id: x, label: TROPHY_FINISH_WORDS[x] }))} />
                </FilterGroup>
              </>
            )}>
              <SingleSelectDropdown label={W.seasonFilter} lead value={String(f.season)}
                options={[...seasons.map(y => ({ id: String(y), label: seasonWord(y) })), { id: 'all', label: W.everySeason }]}
                onChange={v => set({ season: v === 'all' ? 'all' : Number(v) })} />
              <ViewPills label={W8.views} value={view} onChange={setView} views={[
                { id: 'case', label: W8.viewCase, count: inSeason(desk.rows) },
                { id: 'skipped', label: W8.viewSkipped, count: inSeason(skippedRows) },
              ]} />
            </CoachListToolbar>
            {phone && <div className={tb.phoneSearchRow}>{search}</div>}

            {view === 'skipped' ? (
              shownSkipped.length > 0 ? <SkippedList orgSlug={orgSlug} items={shownSkipped} phone={phone} everySeason={f.season === 'all'} onDone={m => changed(m)} />
                : <p className={ck.hint}>{desk.skipped.length === 0 ? W8.noSkippedEver : inSeason(skippedRows) === 0 ? W8.noSkipped : W.noMatch}</p>
            ) : (
              <div className={css.stack}>
                {desk.rows.length === 0 ? <p className={ck.hint}>{W.emptyCase}</p>
                  : shown.length === 0 ? <p className={ck.hint}>{inSeason(desk.rows) === 0 ? W8.noneThisSeason : W.noMatch}</p>
                  : phone ? <TrophyRows rows={shown} everySeason={f.season === 'all'} onOpen={id => setOpen({ kind: 'edit', id })} />
                  : <TrophyTable rows={shown} onOpen={id => setOpen({ kind: 'edit', id })} notice={r => <ChangedNotice orgSlug={orgSlug} row={r} onDone={m => changed(m)} />} />}
                {shown.length > 0 && <p className={ck.hint}>{W.addedHereOnly}</p>}
              </div>
            )}
          </>
        )}

      {desk && open?.kind === 'add' && (
        <TrophyWindow orgSlug={orgSlug} teams={desk.teams} thisYear={desk.thisYear} newsPosts={desk.newsPosts} row={null} onClose={() => setOpen(null)} onChanged={changed} />
      )}
      {desk && editing && (
        <TrophyWindow key={editing.id} orgSlug={orgSlug} teams={desk.teams} thisYear={desk.thisYear} newsPosts={desk.newsPosts} row={editing} pictureFrame={desk.pictureFrame} onClose={() => setOpen(null)} onChanged={changed}
          top={phone && editing.changed ? <ChangedNotice orgSlug={orgSlug} row={editing} onDone={m => { setOpen(null); changed(m); }} /> : undefined} />
      )}
      {desk && open?.kind === 'approve' && (
        <TrophyWindow orgSlug={orgSlug} teams={desk.teams} thisYear={desk.thisYear} newsPosts={desk.newsPosts} row={null} seed={{ item: open.item }} onClose={() => setOpen(null)} onChanged={changed} />
      )}
      {desk && open?.kind === 'waiting' && (
        <TrophyWindow orgSlug={orgSlug} teams={desk.teams} thisYear={desk.thisYear} newsPosts={desk.newsPosts} row={null} seed={{ waiting: open.w }} onClose={() => setOpen(null)} onChanged={changed} />
      )}
      {desk && open?.kind === 'post' && (
        <TrophyWindow orgSlug={orgSlug} teams={desk.teams} thisYear={desk.thisYear} newsPosts={desk.newsPosts} row={null} seed={{ post: open.seed }}
          onClose={() => setOpen(null)} onChanged={changed} />
      )}
      {desk && open?.kind === 'import' && <ImportWindow orgSlug={orgSlug} onClose={() => setOpen(null)} onChanged={m => { setView('case'); changed(m); }} />}
      {desk && open?.kind === 'several' && (
        <SeveralWindow orgSlug={orgSlug} teams={desk.teams} thisYear={desk.thisYear} onClose={() => setOpen(null)} onChanged={changed} />
      )}
      {toast && <PageNotice notice={toast} />}
    </>
  );
}

function Finish({ r }: { r: TrophyDeskRow }) {
  return <FinishMark finish={r.finish} finishText={r.finishText} />;
}

/** The changed mark on a phone row (the notice and its choices are in the trophy's window there). */
function ChangedChip() {
  return <RepChip tone="warn">{W8.changedChip}</RepChip>;
}

/** Hidden from the site, or taken off it. */
function HiddenChip({ staff = false }: { staff?: boolean }) {
  return <RepChip tone="warn">{staff ? W.takenOffChip : W.hiddenChip}</RepChip>;
}

/** While the club's ten days run: the last day to take the name out. */
function ToldChip({ by }: { by: string }) {
  return <RepChip tone="warn">{nameToTakeOutBy(day(by))}</RepChip>;
}

/** "Typed by Alex Moreau" / "From coach Dana Ross" / "From your results" / "Imported by …": the name kept whole so a narrow column
 *  drops it to the next line rather than splitting it. Staff names, the club's side only (/legal MUST 13, Redraw §1). */
function Typed({ r }: { r: TrophyDeskRow }) {
  const { lead, by } = addedBy(r.source, r.added.by);
  return by ? <>{lead} <span className={css.keepWhole}>{by}</span></> : <>{lead}</>;
}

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
                {r.state === 'hidden' && <span className={css.nameChip}> <HiddenChip staff={r.staffHidden} /></span>}
                {r.told && <span className={css.nameChip}> <ToldChip by={r.told} /></span>}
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
    <ClubRowList label={W.tab}>
      {rows.map(r => (
        <ClubRow key={r.id} as="button" aria-haspopup="dialog" onClick={() => onOpen(r.id)} muted={r.state === 'hidden'}
          lead={<Finish r={r} />} leadOwnLine
          title={r.teamName}
          caption={everySeason ? `${r.event}, ${whenWon(r)}` : r.event}
          trail={<span className={css.trail}>{TROPHY_LEVEL_WORDS[r.eventLevel]}{r.state === 'hidden' && <HiddenChip staff={r.staffHidden} />}{r.told && <ToldChip by={r.told} />}{r.changed && <ChangedChip />}</span>} chevron />
      ))}
    </ClubRowList>
  );
}
