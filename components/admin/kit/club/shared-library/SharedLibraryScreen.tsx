'use client';
/**
 * REP TEAMS › TAGS, AWARDS AND DRILLS (Club seats Stage 5, Session 5B; ask 6 and name 9, owner 2026-12-30; was "Shared
 * library", four cards with four Adds and three icons on every row). One list in four groups, one Add, a row that opens its
 * window, and what is retired folded at the foot with Restore.
 *
 * ⚖ WHO: everyone with Rep teams reads the list; the owner and admins change it. Anyone else sees no Add and no Restore, and
 * their rows open nothing (the routes refuse them too).
 * ⚖ "Share opponent books" moved to Setup (ask 3).
 */
import { useCallback, useState } from 'react';
import { Plus } from 'lucide-react';
import { CoachToolbarMenu, CoachToolbarMenuItem } from '@/components/coaches/CoachToolbarMenu';
import { CoachListToolbar } from '@/components/coaches/kit';
import { useOrg } from '@/lib/org-context';
import { useClubTeamAccess } from '@/lib/use-club-team-access';
import { usePageTitle } from '@/lib/usePageTitle';
import { jsonInit, moneyFetch } from '@/lib/money-fetch';
import { SHARED_LIBRARY_TITLE } from '@/lib/rep-teams-titles';
import { SHARED_GROUPS, SHARED_LIBRARY_WORDS as W, type SharedGroup, type SharedKind } from '@/lib/shared-library-words';
import { ClubRow, ClubRowBand, ClubRowFrame, ClubRowList, LoadFailed, PageLoading, repKit, useDeferredLoad, useLatestRead } from '../RepKit';
import PageNotice, { useNotice } from '../PageNotice';
import { AddItemWindow, ItemWindow, itemTitle, sendShared, type SharedItem } from './ItemWindows';
import css from './SharedLibrary.module.css';

type Row = { id: string; name: string; emoji?: string | null; isActive?: boolean };
type Lists = Record<SharedKind, SharedItem[]>;

/** The four lists together, or null when any of them didn't load: half a list would read as the whole of it. */
async function readLists(orgQuery: string): Promise<Lists | null> {
  try {
    const parts = await Promise.all(SHARED_GROUPS.map(async g => {
      const kind = g.path === 'shared-tags' ? `&kind=${g.kind}` : '';
      const r = await moneyFetch<Record<string, Row[] | undefined>>(`/api/admin/rep-teams/${g.path}${orgQuery}${kind}`);
      const rows = r.data[g.listKey];
      if (!r.ok || !rows) throw new Error();
      return [g.kind, rows.map(x => ({ id: x.id, name: x.name, emoji: x.emoji ?? null, retired: x.isActive === false }))] as const;
    }));
    return Object.fromEntries(parts) as Lists;
  } catch {
    return null;
  }
}

export default function SharedLibraryScreen() {
  const { currentOrg } = useOrg();
  // dot-join-ok: the browser tab names the tab, then its place (a title, not a list of facts)
  usePageTitle(`${SHARED_LIBRARY_TITLE} · Rep teams`);
  const slug = currentOrg?.slug ?? '';
  const orgQuery = `?orgSlug=${encodeURIComponent(slug)}`;
  const { runsTheClub: canWrite } = useClubTeamAccess();
  const [lists, setLists] = useState<Lists | null>(null);
  const [failed, setFailed] = useState(false);
  const [adding, setAdding] = useState<SharedGroup | null>(null);
  const [open, setOpen] = useState<{ group: SharedGroup; id: string } | null>(null);
  const [retiredOpen, setRetiredOpen] = useState(true);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [notice, setNotice] = useNotice();
  const beginRead = useLatestRead();

  const load = useCallback(async () => {
    const newest = beginRead();
    const next = await readLists(orgQuery);
    if (!newest()) return;
    // A later read that fails keeps the list on screen: what was just saved is on it or about to be.
    if (next) { setLists(next); setFailed(false); } else setFailed(true);
  }, [beginRead, orgQuery]);
  useDeferredLoad(!!slug, load);

  if (!lists) return failed ? <LoadFailed title={W.loadFailed} onRetry={() => { setFailed(false); void load(); }} /> : <PageLoading label={W.loading} />;

  const done = (line: string) => { setAdding(null); setOpen(null); setNotice({ tone: 'good', text: line }); void load(); };
  async function restore(group: SharedGroup, item: SharedItem) {
    setRestoring(item.id);
    const refused = await sendShared(`${group.path}/${encodeURIComponent(item.id)}${orgQuery}`, jsonInit('PATCH', { isActive: true }));
    setRestoring(null);
    if (refused) setNotice({ tone: 'bad', text: refused });
    else done(W.restored(item.name));
  }

  const retired = SHARED_GROUPS.flatMap(group => lists[group.kind].filter(i => i.retired).map(item => ({ group, item })));
  const liveOf = (g: SharedGroup) => lists[g.kind].filter(i => !i.retired);
  const opened = open ? liveOf(open.group).find(i => i.id === open.id) : undefined;

  return (
    <>
      {notice && <PageNotice notice={notice} />}
      <CoachListToolbar lede={W.lede} actions={canWrite ? (
        <CoachToolbarMenu label={W.add} icon={<Plus size={15} aria-hidden />} variant="primary" drawerOnPhone drawerTitle={W.add} collapseOnPhone bareOnPhone>
          {SHARED_GROUPS.map(g => <CoachToolbarMenuItem key={g.kind} label={g.one} onSelect={() => setAdding(g)} />)}
        </CoachToolbarMenu>
      ) : undefined} />
      <ClubRowFrame>
        {SHARED_GROUPS.map(g => {
          const rows = liveOf(g);
          return (
            <ClubRowList key={g.kind} inset label={g.band}>
              <ClubRowBand>
                <span className={css.band}>
                  <span>{g.band} <span className={repKit.rowBandCount}>{rows.length}</span></span>
                  <span className={css.use}>{g.use}</span>
                </span>
              </ClubRowBand>
              {rows.length === 0 && <ClubRow title={<span className={css.none}>{W.none}</span>} />}
              {rows.map(i => (canWrite
                ? <ClubRow key={i.id} as="button" aria-haspopup="dialog" chevron title={itemTitle(i)} onClick={() => setOpen({ group: g, id: i.id })} />
                : <ClubRow key={i.id} title={itemTitle(i)} />))}
            </ClubRowList>
          );
        })}
        {retired.length > 0 && (
          <ClubRowList inset label={W.retiredBand}>
            <ClubRowBand>
              <button type="button" className={css.fold} aria-expanded={retiredOpen} onClick={() => setRetiredOpen(o => !o)}>
                <span aria-hidden>{retiredOpen ? '▾' : '▸'}</span> {W.retiredBand} <span className={repKit.rowBandCount}>{retired.length}</span>
              </button>
            </ClubRowBand>
            {retiredOpen && retired.map(({ group, item }) => (
              <ClubRow key={item.id} title={itemTitle(item)} caption={group.one}
                beside={canWrite ? (
                  <button type="button" className="btn btn-outline" disabled={restoring !== null} aria-label={`${W.restore} ${item.name}`}
                    onClick={() => void restore(group, item)}>{W.restore}</button>
                ) : undefined} />
            ))}
          </ClubRowList>
        )}
      </ClubRowFrame>
      {adding && <AddItemWindow group={adding} orgQuery={orgQuery} onClose={() => setAdding(null)} onDone={done} />}
      {open && opened && canWrite && (
        <ItemWindow key={opened.id} group={open.group} item={opened} others={liveOf(open.group).filter(i => i.id !== opened.id)} orgQuery={orgQuery}
          onClose={() => setOpen(null)} onChanged={() => void load()} onDone={done} />
      )}
    </>
  );
}
