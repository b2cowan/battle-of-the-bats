'use client';
/**
 * PUBLIC SITE › NEWS, the club's side (Club Website Stage 4, Session 4B; the Stage 4 drawing's tab 6, 1280 and 390): in order,
 * Ready to post (rep wins from the last 14 days; a row opens Post this win), On the site (newest first; Posted; By = a person
 * or "Automatic"; a held photo counted on the row), Drafts and taken down (why a post came down), then the Posts the site
 * writes row. One lime button: Write a post. The two tables share one column grid (Post · Posted · By · the door).
 *
 * Nothing here is emailed to anyone; every status lives on this screen. Photos are drawn with a plain <img> from the club's
 * own photo route, never with a name in their alt text.
 */
import { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import LoadingState from '@/components/shared/LoadingState';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { TabActions } from '../PlaceFrame';
import { ClubRow, ClubRowList, ClubSection, LoadFailed, RepChip, repKit, useLatestRead } from '../RepKit';
import ck from '../ClubKit.module.css';
import { NEWS_CLUB_WORDS as W, kindsOn, nameToTakeOutBy, sentFromGame } from '@/lib/club-news-words';
import type { DeskReady, DeskRow, NewsDesk } from '@/lib/club-news-desk';
import { day } from '../photos/club-photos-client';
import { newsApi } from './news-client';
import { InstagramToldNotices, PostWindow, PostedWindow, StaffToldNotices, SwitchesWindow, WinWindow, type Opened } from './NewsWindows';
import css from './News.module.css';
import PageNotice, { saidDone, useNotice } from '@/components/shared/PageNotice';

export type DeskRead = NewsDesk & { switches: boolean; club: string };

export default function ClubNews({ orgSlug, club, onChanged }: { orgSlug: string; club: string; onChanged: () => void }) {
  const [desk, setDesk] = useState<DeskRead | null>(null);
  const [failed, setFailed] = useState(false);
  const [toast, setToast] = useNotice();
  const [open, setOpen] = useState<Opened | null>(null);
  const [posted, setPosted] = useState<{ postId: string; headline: string } | null>(null);
  const [switches, setSwitches] = useState(false);
  const begin = useLatestRead();
  const router = useRouter();
  const pathname = usePathname();
  const query = useSearchParams();

  const load = useCallback(async () => {
    const current = begin();
    try {
      const res = await fetch(newsApi(orgSlug), { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json() as DeskRead;
      if (current()) { setDesk(data); setFailed(false); }
    } catch {
      if (current()) setFailed(true);
    }
  }, [orgSlug, begin]);
  useEffect(() => { void load(); }, [load]);

  // Arriving from a photo's window: ?post= opens that post; ?photo= opens Write a post (or Post this win) with the photo added.
  // The address is cleaned once read, so a refresh does not open it again.
  useEffect(() => {
    const post = query.get('post');
    const photo = query.get('photo');
    if (!post && !photo) return;
    router.replace(pathname);
    if (post) { setOpen({ kind: 'post', postId: post }); return; }
    void (async () => {
      const res = await fetch(newsApi(orgSlug, { photo: photo! }), { cache: 'no-store' }).catch(() => null);
      const start = res?.ok ? await res.json() as { kind: 'win'; eventId: string } | { kind: 'write' } : { kind: 'write' as const };
      setOpen(start.kind === 'win' ? { kind: 'win', eventId: start.eventId, photoIds: [photo!] } : { kind: 'write', photoIds: [photo!] });
    })();
  }, [query, router, pathname, orgSlug]);

  /** After any change: the page, and the sidebar's count. */
  const changed = useCallback((message?: string) => {
    if (message) setToast(saidDone(message));
    void load();
    onChanged();
  }, [load, onChanged, setToast]);

  const openRow = (r: DeskRow) => setOpen({ kind: 'post', postId: r.id });

  return (
    <>
      <TabActions>
        <button type="button" className="btn btn-lime" onClick={() => setOpen({ kind: 'write', photoIds: [] })}>{W.write}</button>
      </TabActions>
      <p className={`${ck.hint} ${css.intro}`}>{W.intro}</p>

      {failed && !desk ? <LoadFailed title={W.loadFailed} onRetry={() => void load()} />
        : !desk ? <LoadingState label={W.loading} />
        : (
          <div className={css.stack}>
            <InstagramToldNotices notices={desk.instagram} onOpen={postId => setOpen({ kind: 'post', postId })} />
            <StaffToldNotices rows={desk.onSite} onOpen={postId => setOpen({ kind: 'post', postId })} />
            <Ready ready={desk.ready} autoOn={desk.settings.winsAutoOn} onOpen={w => setOpen({ kind: 'win', eventId: w.eventId, photoIds: [] })} />
            <ClubSection title={W.onSite}>
              <p className={ck.hint}>{W.onSiteSub}</p>
              {desk.onSite.length === 0 ? <p className={ck.hint}>{W.onSiteEmpty}</p> : <PostTable rows={desk.onSite} head onOpen={openRow} />}
            </ClubSection>
            {desk.down.length > 0 && (
              <ClubSection title={W.downAndDrafts}>
                <PostTable rows={desk.down} head={false} onOpen={openRow} />
              </ClubSection>
            )}
            <ClubRowList label={W.writesItself}>
              <ClubRow as="button" aria-haspopup="dialog" onClick={() => setSwitches(true)} title={W.writesItself}
                caption={kindsOn(onCount(desk))} chevron />
            </ClubRowList>
          </div>
        )}

      {open && (open.kind === 'win' || open.kind === 'win_post')
        ? <WinWindow orgSlug={orgSlug} opened={open} onClose={() => setOpen(null)} onChanged={changed} />
        : open ? (
          <PostWindow orgSlug={orgSlug} club={club} opened={open} onClose={() => setOpen(null)} onChanged={changed}
            instagram={desk?.instagram ?? []}
            onWin={postId => setOpen({ kind: 'win_post', postId })}
            onPosted={p => { setOpen(null); setPosted(p); changed(); }} />
        ) : null}
      {posted && <PostedWindow orgSlug={orgSlug} {...posted} onClose={() => setPosted(null)} />}
      {switches && desk && (
        <SwitchesWindow orgSlug={orgSlug} settings={desk.settings} canChange={desk.switches}
          onClose={() => setSwitches(false)} onChanged={changed} />
      )}
      {toast && <PageNotice notice={toast} />}
    </>
  );
}

/** "2 of 3 kinds post by themselves": tryouts, spots, and wins when they post themselves. */
const onCount = (d: NewsDesk): number => Number(d.settings.tryoutsOn) + Number(d.settings.spotsOn) + Number(d.settings.winsAutoOn);

function Ready({ ready, autoOn, onOpen }: { ready: DeskReady[]; autoOn: boolean; onOpen: (w: DeskReady) => void }) {
  return (
    <ClubSection title={W.ready}>
      <p className={ck.hint}>{autoOn ? W.readySubAuto : W.readySub}</p>
      {ready.length === 0 ? <p className={ck.hint}>{autoOn ? W.readyEmptyAuto : W.readyEmpty}</p> : (
        <ClubRowList inset label={W.ready}>
          {ready.map(w => (
            <ClubRow key={w.eventId} as="button" aria-haspopup="dialog" onClick={() => onOpen(w)} title={w.headline}
              // dot-join-ok: the drawn two-item caption (tab 6, w2): the game's day, then the photos sent from it
              caption={w.sent > 0 ? `${day(w.day)} · ${sentFromGame(w.sent)}` : day(w.day)} chevron />
          ))}
        </ClubRowList>
      )}
    </ClubSection>
  );
}

/** On the site, and Drafts and taken down: one column grid at a desk (Post · Posted · By · the door); rows on a phone. */
function PostTable({ rows, head, onOpen }: { rows: DeskRow[]; head: boolean; onOpen: (r: DeskRow) => void }) {
  const phone = useIsPhone();
  if (phone) {
    return (
      <ClubRowList inset>
        {rows.map(r => (
          <ClubRow key={r.id} as="button" aria-haspopup="dialog" onClick={() => onOpen(r)} title={r.title}
            caption={r.told ? nameToTakeOutBy(day(r.told)) : r.sub ?? undefined} lead={day(r.day)} leadOwnLine trail={<span className={css.by}>{r.by}</span>} chevron />
        ))}
      </ClubRowList>
    );
  }
  return (
    <div className={repKit.tableFrame}>
      <table className={`${repKit.table} ${css.grid}`}>
        <colgroup><col /><col className={css.colPosted} /><col className={css.colBy} /><col className={css.colGo} /></colgroup>
        {head && (
          <thead>
            <tr>
              <th scope="col">Post</th>
              <th scope="col">Posted</th>
              <th scope="col">By</th>
              <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map(r => (
            <tr key={r.id} className={repKit.rowOpens} onClick={() => { if (window.getSelection()?.toString()) return; onOpen(r); }}>
              <td>
                <button type="button" className={`${repKit.nameButton} ${repKit.nameLink}`} aria-haspopup="dialog"
                  onClick={ev => { ev.stopPropagation(); onOpen(r); }}>{r.title}</button>
                {r.told && <> <RepChip tone="warn">{nameToTakeOutBy(day(r.told))}</RepChip></>}
                {r.sub && <span className={css.sub}>{r.sub}</span>}
              </td>
              <td className={css.nowrap}>{day(r.day)}</td>
              <td>{r.by}</td>
              <td className={repKit.go}><span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
