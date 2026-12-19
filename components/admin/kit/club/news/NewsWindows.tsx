'use client';
/**
 * The club's News windows (Club Website Stage 4, Session 4B; the Stage 4 drawing's tabs 6–7, 9): the post window (Write a post,
 * a draft, a post that is up, a post that is down, an automatic post), its second level Add from Photos (inside the same
 * window), Post this win, Posts the site writes, and the question windows (Posted, "Post it with a player's name?", "Keep this
 * as a draft?", "Delete this post?").
 *
 * The admin kit's form window: full screen with ← on a phone, no Cancel in a phone foot; 520 at a desk (the drawing's 560 is
 * not a kit width — said out loud, Session 4B). Take it down is one press, no question (w15). Delete asks once more (w19).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import KitDialog, { DialogCancel } from '../KitDialog';
import { Callout, RecordDelete } from '../RepKit';
import SearchField from '@/components/shared/SearchField';
import MultiSelectDropdown from '@/components/coaches/MultiSelectDropdown';
import ck from '../ClubKit.module.css';
import SwitchRow from '../sponsorships/SwitchRow';
import { useCopyToClipboard } from '@/lib/hooks/useCopyToClipboard';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { publicHref, useClubPublicOrigin } from '@/lib/use-club-public-origin';
import { NEWS_HEADLINE_MAX, NEWS_PHOTOS_MAX, cleanNewsLink, instagramFrameSrc, instagramPostOf } from '@/lib/club-news-rules';
import {
  INSTAGRAM_WORDS as IW, NOBODY_SAID_NO, OWN_POST_SMALL_INSTAGRAM, instagramToldBody, instagramToldLead,
  LINK_REFUSED, NAME_ASK_ANON, NAME_ASK_BACK, NAME_ASK_POST, NAME_ASK_TITLE, nameAskAnonPhotos,
  NEWS_CLUB_WORDS as W, NEWS_NAME_HINT, NEWS_WIN_LINE_HINT, OWN_POST_SMALL, addPhotosButton, autoHint, autoTakeDownHint, downSince,
  draftSince, headlineCount, nameAskBody, namesPlayerConfirmed, ownPostTick, photosWaitLine, pickChosen, pickShowMore, pickWaitingFromGame, pickWaits, postedBody,
  STAFF_TOLD_OPEN_POST, staffToldBody, staffToldLead, upSince,
} from '@/lib/club-news-words';
import type { DeskPhoto, DeskPost, DeskRow, NameHit } from '@/lib/club-news-desk';
import type { LinkedTrophy } from '@/lib/club-trophies-desk';
import { TROPHY_NEWS_WORDS as TNW, linkedTrophyLine } from '@/lib/club-trophies-words';
import type { InstagramStaffNotice } from '@/lib/club-news-instagram';
import { CLUB_PHOTO_WORDS as PW } from '@/lib/club-photo-words';
import InstagramPreview from './InstagramPreview';
import WinPictureBlock from '../WinPictureBlock';
import { WIN_PICTURE_WORDS as WPW, type WinPictureAnswer } from '@/lib/win-picture';
import type { NewsPickItem, NewsPickPage, ClubPhotoTeam } from '@/lib/club-photos-club';
import { NEWS_PICK_NO_TEAM, pickDetail } from '@/lib/club-news-pick';
import { TEAM_STRUCTURE_WORDS as TW } from '@/lib/team-structure-words';
import { pickAgeChoice } from '@/lib/team-order';
import type { NewsSettings } from '@/lib/club-news-server';
import { day, photoImg, photosApi, postJson } from '../photos/club-photos-client';
import { UploadPhotos } from '../photos/ClubPhotoWindows';
import { newsApi } from './news-client';
import css from './News.module.css';

/** What a window opens on. */
export type Opened =
  | { kind: 'write'; photoIds: string[] }
  | { kind: 'post'; postId: string }
  | { kind: 'win'; eventId: string; photoIds: string[] }
  | { kind: 'win_post'; postId: string };

type Refusal = { code: string; hit?: NameHit; photos?: number };
type Photo = Pick<DeskPhoto, 'id' | 'state' | 'waiting'>;

/** "Post it with a player's name?" — asked once, never refused, photos or not (owner ruling 2026-12-02). The player is named
 *  only when the server named them (a seat that can read that roster); with photos the words say a name sits beside them. */
const askText = (r: Refusal | null | undefined): string => {
  const photos = r?.photos ?? 0;
  return r?.hit?.name && r.hit.team ? nameAskBody(r.hit.name, r.hit.team, photos) : photos > 0 ? nameAskAnonPhotos(photos) : NAME_ASK_ANON;
};

/** A refused save, post, put back or delete, in the club's words (each code comes from one action only). */
const refusedWords = (code: string | undefined): string =>
  code === 'link' ? LINK_REFUSED
    : code === 'told' ? W.deleteTold
      : code === 'held' ? W.heldRefused
        : code === 'not_a_win' ? W.stillNotAWin
          : code === 'gone' ? W.gone
            : W.failed;

/** The Team filter's choices (the team picker standard, Team Structure Stage 3b item 4): the read's one order under level
 *  headings when the club has levels, each with its count; "No team" last, under none. */
function newsTeamOptions(teams: NewsPickPage['teams']) {
  const headed = teams.some(t => t.levelId);
  return teams.map(t => {
    const group = headed && t.id !== NEWS_PICK_NO_TEAM ? t.level ?? TW.noLevel : null;
    return { id: t.id, label: t.name, count: t.count, ...(group != null ? { group } : {}), ...pickAgeChoice(t.name, t, group) };
  });
}

const openButton = (label: string, onClick: () => void) => (
  <button type="button" className="btn btn-outline" aria-haspopup="dialog" onClick={onClick}>{label}</button>
);

/** Our staff told the club that a parent asked for an Instagram post to stop showing (call 9; the photo notice's shape). Only
 *  told ones the club has not acted on; a switched-off one is said in the post's window (MUST 14). */
export function InstagramToldNotices({ notices, onOpen }: {
  notices: readonly (InstagramStaffNotice & { headline?: string | null })[];
  /** The News tab passes this so a notice opens its post; a post's own window does not (it is already there). */
  onOpen?: (postId: string) => void;
}) {
  return (
    <>
      {notices.filter(n => n.state === 'told').map(n => (
        <Callout key={n.code} tone="warn" role="status"
          action={onOpen && n.postId ? openButton(STAFF_TOLD_OPEN_POST, () => onOpen(n.postId!)) : undefined}>
          <b>{instagramToldLead(n.headline ?? null)}</b>{' '}
          {instagramToldBody(day(n.deadline))}
          <span className={css.small}>{PW.staffNoticeMistake}</span>
        </Callout>
      ))}
    </>
  );
}

/** Our staff told the club a parent asked for a child's name to come out of a News post (Phase D, Session 3; the drawing's tab 5):
 *  one notice per post that is still up and told. Nothing is emailed; this is where the club reads it. */
export function StaffToldNotices({ rows, onOpen }: {
  rows: readonly Pick<DeskRow, 'id' | 'day' | 'told'>[];
  /** The News tab passes this so a notice opens its post; a post's own window does not (it is already there). */
  onOpen?: (postId: string) => void;
}) {
  return (
    <>
      {rows.filter(r => r.told).map(r => (
        <Callout key={r.id} tone="warn" role="status"
          action={onOpen ? openButton(STAFF_TOLD_OPEN_POST, () => onOpen(r.id)) : undefined}>
          <b>{staffToldLead(day(r.day))}</b>{' '}
          {staffToldBody(day(r.told!))}
          <span className={css.small}>{PW.staffNoticeMistake}</span>
        </Callout>
      ))}
    </>
  );
}

/** The quiet line under "On the site since…": who confirmed that the post names a player, and the day. Nothing when none did. */
function NamesConfirmedLine({ post }: { post: Pick<DeskPost, 'namesConfirmed'> | null | undefined }) {
  const c = post?.namesConfirmed;
  return c ? <p className={ck.hint}>{namesPlayerConfirmed(day(c.on), c.by)}</p> : null;
}

function Thumb({ orgSlug, id }: { orgSlug: string; id: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a club photo never goes through the image optimizer
  return <img className={css.thumb} src={photoImg(orgSlug, id)} alt="" loading="lazy" decoding="async" />;
}

const caption = (p: Pick<NewsPickItem, 'state' | 'waiting'>): string => (p.state === 'can_show' ? W.canShow
  : p.state === 'waits' ? pickWaits(p.waiting) : p.state === 'told' ? W.pickTold : W.pickRefused);

/** The picker's foot, left: "2 of 6 chosen". A phone's foot keeps to one row of buttons, so it speaks there only at the limit. */
const pickFoot = (chosen: number, room: number, phone: boolean) => (phone && chosen < room ? undefined : <span>{pickChosen(chosen, room)}</span>);

/** The chosen photos, each with what it is and an ✕ (44 px tap); held ones counted before Post (c1). */
function PhotoStrip({ orgSlug, photos, onRemove, disabled }: {
  orgSlug: string; photos: readonly Photo[]; onRemove?: (id: string) => void; disabled?: boolean;
}) {
  if (photos.length === 0) return null;
  return (
    <ul className={css.strip}>
      {photos.map(p => (
        <li key={p.id} className={css.stripItem}>
          <Thumb orgSlug={orgSlug} id={p.id} />
          <span className={css.cap}>{p.state === 'can_show' ? W.canShow : W.held}</span>
          {onRemove && (
            <button type="button" className={css.remove} aria-label={W.removePhoto} disabled={disabled} onClick={() => onRemove(p.id)}>
              <X size={14} aria-hidden />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/** "1 of 3 photos can't show yet." before Post (c1). */
function WaitCallout({ photos }: { photos: readonly Photo[] }) {
  const held = photos.filter(p => p.state !== 'can_show').length;
  if (held === 0) return null;
  return <Callout tone="warn"><b>{photosWaitLine(held, photos.length)}</b><span className={css.small}>{W.photosWaitBody}</span></Callout>;
}

// ── Add from Photos: the second level (w7, w8) ─────────────────────────────────────────────────────────────────────────

/**
 * The picker's read: one grid of the club's kept photos, found by Search and narrowed by team, 40 to a page (owner 2026-12-02,
 * asks A1–A6). The server does the finding and the paging; this keeps what has arrived, and every photo it has ever seen
 * (`seen`), so a photo chosen and then searched away, or already in the post, still knows its state.
 */
function usePick(orgSlug: string, eventId: string | null, held: readonly string[]) {
  const [photos, setPhotos] = useState<NewsPickItem[]>([]);
  /** How many photos match, null until a read lands (and again after one fails, so a stale grid is never shown as current). */
  const [total, setTotal] = useState<number | null>(null);
  const [teams, setTeams] = useState<NewsPickPage['teams']>([]);
  const [game, setGame] = useState<NewsPickItem[]>([]);
  const [waitingFromGame, setWaitingFromGame] = useState(0);
  const [failed, setFailed] = useState(false);
  /** The read that last landed: what was asked for, so "still reading" is known without a flag to keep in step. */
  const [readKey, setReadKey] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const [q, setQ] = useState('');
  const [sentQ, setSentQ] = useState('');
  const [teamSet, setTeamSet] = useState<ReadonlySet<string>>(new Set());
  /** The photos the post already holds, left out of the list and read for their state: handed over when the window opens, when
   *  the picker opens and after an upload, never watched, so ticking a photo on Post this win's own list does not start the
   *  whole picker over. */
  const [skipKey, setSkipKey] = useState(held.join(','));
  const [reads, setReads] = useState(0);
  const seen = useRef(new Map<string, Photo>());
  const moreAbort = useRef<AbortController | null>(null);
  const teamKey = [...teamSet].sort().join(',');

  useEffect(() => {
    const t = setTimeout(() => setSentQ(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const ask = useCallback((offset: number) => newsApi(orgSlug, {
    pick: '1', ...(eventId ? { event: eventId } : {}), ...(sentQ ? { q: sentQ } : {}), ...(teamKey ? { team: teamKey } : {}),
    ...(skipKey ? { skip: skipKey } : {}), ...(offset ? { offset: String(offset) } : {}),
  }), [orgSlug, eventId, sentQ, teamKey, skipKey]);
  const wanted = `${ask(0)}#${reads}`;
  const remember = (rows: readonly Photo[]) => { for (const r of rows) seen.current.set(r.id, r); };

  useEffect(() => {
    const abort = new AbortController();
    fetch(ask(0), { cache: 'no-store', signal: abort.signal })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: NewsPickPage) => {
        remember(d.photos); remember(d.game); remember(d.known);
        setPhotos(d.photos); setTotal(d.total); setTeams(d.teams); setGame(d.game); setWaitingFromGame(d.waitingFromGame);
        setFailed(false); setMoreFailed(false); setReadKey(`${ask(0)}#${reads}`);
      })
      .catch(() => { if (!abort.signal.aborted) { setPhotos([]); setTotal(null); setFailed(true); setReadKey(`${ask(0)}#${reads}`); } });
    return () => { abort.abort(); moreAbort.current?.abort(); moreAbort.current = null; setLoadingMore(false); };
  }, [ask, reads]);

  const more = useCallback(() => {
    const abort = new AbortController();
    moreAbort.current = abort;
    setLoadingMore(true); setMoreFailed(false);
    fetch(ask(photos.length), { cache: 'no-store', signal: abort.signal })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: NewsPickPage) => {
        remember(d.photos);
        setPhotos(cur => { const have = new Set(cur.map(c => c.id)); return [...cur, ...d.photos.filter(n => !have.has(n.id))]; });
        setTotal(d.total); setTeams(d.teams);
      })
      .catch(() => { if (!abort.signal.aborted) setMoreFailed(true); })
      .finally(() => { if (moreAbort.current === abort) { moreAbort.current = null; setLoadingMore(false); } });
  }, [ask, photos.length]);

  /** Nothing searched, no team. */
  const clear = useCallback(() => { setQ(''); setSentQ(''); setTeamSet(new Set()); }, []);
  /** Read it again with the filters as they are (after an upload), leaving out what the post now holds. */
  const reload = useCallback((skip: readonly string[]) => { setSkipKey(skip.join(',')); setReads(r => r + 1); }, []);
  /** Opening the picker starts clean, and never shows the last read: it may still list what the post now holds. */
  const reset = useCallback((skip: readonly string[]) => { clear(); setPhotos([]); setTotal(null); reload(skip); }, [clear, reload]);
  const stateOf = useCallback((id: string): Photo => seen.current.get(id) ?? { id, state: 'can_show', waiting: 0 }, []);
  const reading = readKey !== wanted;
  return {
    photos, total, teams, game, waitingFromGame, failed, reading, loadingMore, moreFailed, q, setQ, teamSet, setTeamSet,
    /** Whether the list on screen is narrowed, by what was last sent (not by what is being typed). */
    narrowed: sentQ !== '' || teamSet.size > 0, more, clear, reload, reset, stateOf,
  };
}
type PickRead = ReturnType<typeof usePick>;

/**
 * The level's body (A1–A4): Search and the Team pill, then one grid of photos newest first, each tile naming its own team and
 * game. A photo that can show says nothing about it; only an exception speaks. Ticks live in the window, so they survive a
 * search, a team and Show more; the foot says how many are chosen.
 */
function PickBody({ orgSlug, p, room, ticked, setTicked, onUpload }: {
  orgSlug: string; p: PickRead; room: number; ticked: ReadonlySet<string>; setTicked: (s: Set<string>) => void; onUpload: () => void;
}) {
  const phone = useIsPhone();
  const full = ticked.size >= room;
  return (
    <div className={css.pick}>
      <div className={css.pickTools}>
        <SearchField value={p.q} onChange={p.setQ} label={W.pickSearch} layout={phone ? 'fill' : 'desk'} />
        {p.teams.length > 0 && (
          <MultiSelectDropdown label={W.pickTeam} allLabel={W.pickAllTeams} restQuiet selected={p.teamSet} onChange={p.setTeamSet}
            findable headCount={TW.levelTeamCount} options={newsTeamOptions(p.teams)} />
        )}
        <span className={css.pickSpacer} aria-hidden />
        <button type="button" className="btn btn-outline" onClick={onUpload}>{W.upload}</button>
      </div>
      {p.failed && <Callout tone="bad" role="alert">{W.photosFailed}</Callout>}
      {p.photos.length > 0 && (
        <ul className={css.pickGrid} aria-busy={p.loadingMore}>
          {p.photos.map(ph => {
            const can = ph.state === 'can_show' || ph.state === 'waits';
            const on = ticked.has(ph.id);
            return (
              <li key={ph.id}>
                <label className={`${css.pickTile}${can && (on || !full) ? '' : ` ${css.pickTileOff}`}`}>
                  <Thumb orgSlug={orgSlug} id={ph.id} />
                  <input type="checkbox" className={css.pickTick} checked={on} disabled={!can || (!on && full)}
                    onChange={e => { const s = new Set(ticked); if (e.target.checked) s.add(ph.id); else s.delete(ph.id); setTicked(s); }} />
                  <span className={css.pickCap}>
                    <b>{ph.team ?? W.noTeam}</b>
                    {pickDetail(ph)}
                    {ph.state !== 'can_show' && <span className={ph.state === 'waits' ? css.pickHeld : css.pickNo}>{caption(ph)}</span>}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
      {p.total !== null && p.photos.length < p.total && (
        <div className={css.pickMore}>
          <button type="button" className="btn btn-outline" disabled={p.loadingMore || p.reading} onClick={p.more}>{pickShowMore(p.photos.length, p.total)}</button>
        </div>
      )}
      {p.moreFailed && <Callout tone="bad" role="alert">{W.pickMoreFailed}</Callout>}
      {!p.reading && p.total === 0 && (p.narrowed ? (
        <div className={css.pickNone}>
          <p>{W.pickNone}</p>
          <button type="button" className="btn btn-outline" onClick={p.clear}>{W.pickClear}</button>
        </div>
      ) : <p className={ck.hint}>{W.pickEmpty}</p>)}
    </div>
  );
}

/** Upload photos, raised over the post window: the shelf's own upload (Stage 3), filed under a team or no team. */
function UploadOver({ orgSlug, onClose, onDone }: { orgSlug: string; onClose: () => void; onDone: () => void }) {
  const [inbox, setInbox] = useState<{ teams: ClubPhotoTeam[]; kept: number; limit: number } | null>(null);
  useEffect(() => {
    let live = true;
    fetch(photosApi(orgSlug), { cache: 'no-store' }).then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(d => { if (live) setInbox(d); }).catch(() => { if (live) onClose(); });
    return () => { live = false; };
  }, [orgSlug, onClose]);
  if (!inbox) return null;
  return <UploadPhotos raised orgSlug={orgSlug} teams={inbox.teams} full={inbox.kept >= inbox.limit} limit={inbox.limit} onClose={onClose} onChanged={onDone} />;
}

// ── The post window ───────────────────────────────────────────────────────────────────────────────────────────────

export function PostWindow({ orgSlug, club, opened, onClose, onChanged, onPosted, onWin, instagram = [] }: {
  orgSlug: string; club: string; opened: Extract<Opened, { kind: 'write' | 'post' }>;
  onClose: () => void; onChanged: (message?: string) => void;
  onPosted: (p: { postId: string; headline: string }) => void; onWin: (postId: string) => void;
  /** Our staff's step for the club's Instagram posts (the News page's read): a pasted link our staff switched off says so. */
  instagram?: readonly InstagramStaffNotice[];
}) {
  const phone = useIsPhone();
  const postId = opened.kind === 'post' ? opened.postId : null;
  // 8C-2 (T10): `trophies` is the News route's: the trophies linked to a club post, for a seat that keeps the trophy case.
  const [post, setPost] = useState<(DeskPost & { trophies?: LinkedTrophy[] | null }) | null>(null);
  const router = useRouter();
  const [loadFailed, setLoadFailed] = useState(false);
  /** Bumped by Edit it (Q-C): the window reads the post again, now a draft. */
  const [loadKey, setLoadKey] = useState(0);
  const [headline, setHeadline] = useState('');
  const [details, setDetails] = useState('');
  const [link, setLink] = useState('');
  const [ownPost, setOwnPost] = useState(false);
  const [nobodySaidNo, setNobodySaidNo] = useState(false);
  const [photoIds, setPhotoIds] = useState<string[]>(opened.kind === 'write' ? opened.photoIds : []);
  const [dirty, setDirty] = useState(false);
  const [level, setLevel] = useState<'form' | 'pick'>('form');
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [uploading, setUploading] = useState(false);
  const [ask, setAsk] = useState<null | 'name' | 'keep' | 'delete'>(null);
  const [askHit, setAskHit] = useState<Refusal | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pick = usePick(orgSlug, null, photoIds);
  // The post's public page (same address the "Posted" window gives), kept in the window so it isn't a one-time link.
  const siteOrigin = useClubPublicOrigin(orgSlug);
  const { reload: reloadPick, reset: openPick, stateOf } = pick;
  const room = NEWS_PHOTOS_MAX - photoIds.length;

  // The parent hands a new arrow every render; the load must not start over (and wipe what is being typed) each time.
  const onWinRef = useRef(onWin);
  useEffect(() => { onWinRef.current = onWin; });
  useEffect(() => {
    if (!postId) return;
    let live = true;
    fetch(newsApi(orgSlug, { post: postId }), { cache: 'no-store' }).then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: DeskPost) => {
        if (!live) return;
        if (d.kind === 'win') { onWinRef.current(d.id); return; }
        setPost(d); setHeadline(d.kind === 'club' ? d.headline : ''); setDetails(d.details ?? ''); setLink(d.link ?? '');
        setOwnPost(d.ownPost); setNobodySaidNo(d.nobodySaidNo); setPhotoIds(d.photos.map(p => p.id));
      })
      .catch(() => { if (live) setLoadFailed(true); });
    return () => { live = false; };
  }, [orgSlug, postId, loadKey]);

  const photos: Photo[] = photoIds.map(id => post?.photos.find(p => p.id === id) ?? stateOf(id));
  const linkCheck = link.trim() ? cleanNewsLink(link) : null;
  const linkBad = !!linkCheck && !linkCheck.ok;
  // The Instagram post in place (Stage 4 add-on): an Instagram link brings "Check how it looks" and the second box; a Facebook
  // link stays a plain link with one quiet line (call 6). A post our staff switched off stays off (MUST 14, sticky by code).
  const igPost = instagramPostOf(link);
  const igStaff = igPost
    ? (post?.instagramStaff?.code === igPost.code ? post.instagramStaff : instagram.find(n => n.code === igPost.code) ?? null)
    : null;
  /** A different Instagram post pasted: both boxes clear, so a tick given for one post is never recorded for another (MUST 8,
   *  12; /review 2026-12-04). Pure edits of the same post's link keep them. */
  const igKey = (raw: string) => { const p = instagramPostOf(raw); return p ? `${p.kind}/${p.code}` : null; };
  const changeLink = (next: string) => {
    if (igKey(next) !== igKey(link)) { setOwnPost(false); setNobodySaidNo(false); }
    setLink(next);
  };
  const igOff = igStaff?.state === 'switched_off';
  const edit = (f: () => void) => { f(); setDirty(true); setError(null); };

  const isNew = !postId;
  const isDraft = isNew || post?.state === 'draft';
  const isUp = post?.state === 'on_site';
  const isDown = post?.state === 'taken_down';
  const auto = post?.kind === 'tryouts' || post?.kind === 'spots';
  // Our staff took it down (D1): the words stay the club's to edit or delete, never to put back up. Told: the ten days run.
  const staffDown = !auto && post?.staff?.state === 'down';
  const staffTold = post?.staff?.state === 'told' ? post.staff : null;
  const editable = !auto && (isDraft || isUp || staffDown);

  async function send(action: 'draft' | 'post' | 'save', allowName = false) {
    setBusy(true); setError(null);
    try {
      const r = await postJson(newsApi(orgSlug), {
        action, ...(postId ? { postId } : {}), headline, details, link: staffDown ? '' : link, ownPost: !staffDown && !!link.trim() && ownPost,
        nobodySaidNo: !!igPost && nobodySaidNo, photoIds, allowName,
      });
      const code = (r.data as Refusal).code;
      if (r.ok) {
        setDirty(false);
        if (action === 'post') { onPosted({ postId: String(r.data.postId), headline: headline.trim() }); return; }
        onChanged(action === 'draft' ? W.savedDraftToast : W.savedToast);
        onClose();
        return;
      }
      if (code === 'name_ask') { setAskHit(r.data as Refusal); setAsk('name'); return; }
      setError(refusedWords(code));
    } catch { setError(W.failed); } finally { setBusy(false); }
  }

  async function act(action: 'take_down' | 'put_back' | 'delete', allowName = false) {
    setBusy(true); setError(null);
    try {
      const r = await postJson(newsApi(orgSlug), { action, postId, ...(action === 'put_back' ? { allowName } : {}) });
      if (r.ok) {
        onChanged(action === 'take_down' ? W.takenDownToast : action === 'delete' ? W.deletedToast : W.putBackToast);
        onClose();
        return;
      }
      const code = (r.data as Refusal).code;
      // Put it back asks the same name question as Post (the 2026-12-02 policies: asked before the post goes up).
      if (code === 'name_ask') { setAskHit(r.data as Refusal); setAsk('name'); return; }
      setAsk(null);
      setError(refusedWords(code));
    } catch { setError(W.failed); } finally { setBusy(false); }
  }

  /** Edit it (owner 2026-12-02, Q-C; mig 587): a club post the club took down reopens as a draft, with the photos that came off
   *  with it, and this window reads it again to edit. Nothing shows in public until Post. */
  async function reopen() {
    setBusy(true); setError(null);
    try {
      const r = await postJson(newsApi(orgSlug), { action: 'reopen', postId });
      if (r.ok) { onChanged(W.reopenedToast); setLoadKey(k => k + 1); return; }
      setError((r.data as Refusal).code === 'gone' ? W.gone : W.failed);
    } catch { setError(W.failed); } finally { setBusy(false); }
  }

  /** Closing with typing in it asks "Keep this as a draft?" (w17); a post that is up just closes (its changes aren't saved). */
  const close = () => { if (dirty && isDraft && headline.trim()) setAsk('keep'); else onClose(); };

  const title = level === 'pick' ? W.addPhotos : isNew ? W.write : (post?.headline ?? W.write);
  const since = post?.since;
  const hint = !post ? null
    : auto ? (isUp ? autoHint(post.kind as 'tryouts' | 'spots') : post.why ?? downSince(day(since?.on), since?.by ?? null))
    : isUp ? upSince(day(since?.on), since?.by ?? null)
    : isDown ? (post.why ?? downSince(day(since?.on), since?.by ?? null))
    : draftSince(day(since?.on), since?.by ?? null);

  const foot = level === 'pick' ? (
    <button type="button" className="btn btn-lime" disabled={ticked.size === 0}
      onClick={() => { setPhotoIds(ids => [...new Set([...ids, ...ticked])].slice(0, NEWS_PHOTOS_MAX)); setTicked(new Set()); setDirty(true); setLevel('form'); }}>
      {addPhotosButton(ticked.size)}
    </button>
  ) : !post && postId ? undefined
    : editable && isDraft ? (
      <>
        <button type="button" className="btn btn-outline" disabled={busy || !headline.trim()} onClick={() => void send('draft')}>{W.saveDraft}</button>
        {/* A draft our staff hold never goes up by the club's hand (mig 623): no Post. */}
        {!post?.held && <button type="button" className="btn btn-lime" disabled={busy || !headline.trim() || linkBad} onClick={() => void send('post')}>{W.post}</button>}
      </>
    ) : post && isUp ? (
      <>
        <button type="button" className={`btn btn-outline ${css.danger}`} disabled={busy} onClick={() => void act('take_down')}>{W.takeDown}</button>
        {editable
          ? <button type="button" className="btn btn-lime" disabled={busy || !headline.trim() || linkBad} onClick={() => void send('save')}>{W.saveChanges}</button>
          : !phone && <DialogCancel>{W.done}</DialogCancel>}
      </>
    ) : staffDown ? (
      <>
        <button type="button" className="btn btn-lime" disabled={busy || !headline.trim()} onClick={() => void send('save')}>{W.saveChanges}</button>
      </>
    ) : isDown && post?.canPutBack ? (
      <>
        {post.canReopen && <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void reopen()}>{W.editIt}</button>}
        <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void act('put_back')}>{W.putBack}</button>
      </>
    ) : isDown && post?.canReopen ? (
      <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void reopen()}>{W.editIt}</button>
    ) : (
      <>{!phone && <DialogCancel>{W.done}</DialogCancel>}</>
    );

  return (
    <>
      <KitDialog kind="form" title={title} onClose={close} busy={busy} levelKey={level}
        back={level === 'pick' ? { label: isNew ? W.write : W.headline, onBack: () => { setTicked(new Set()); setLevel('form'); } } : undefined}
        footerStart={level === 'pick' ? pickFoot(ticked.size, room, phone) : error ? <span role="alert">{error}</span>
          // Call 6: beside Post, where a tall Instagram box can't push it out of sight. An error wins the slot.
          : editable && !staffDown && igPost && !igOff && !(ownPost && nobodySaidNo) ? <span className={css.footQuiet}>{IW.tickBoth}</span> : undefined}
        footer={foot}>
        {loadFailed && <Callout tone="bad" role="alert">{W.loadFailed}</Callout>}
        {level === 'pick' ? (
          <PickBody orgSlug={orgSlug} p={pick} room={room} ticked={ticked} setTicked={setTicked}
            onUpload={() => setUploading(true)} />
        ) : (postId && !post) ? null : (
          <div className={css.form}>
            {hint && <p className={ck.hint}>{hint}</p>}
            {staffDown && <Callout tone="warn" role="status">{W.takenDownNotice}</Callout>}
            {post?.held && !staffDown && !staffTold && !isUp && <Callout tone="warn" role="status">{W.heldRefused}</Callout>}
            {staffTold && (
              <StaffToldNotices rows={[{ id: post!.id, day: post!.since?.on ?? '', told: staffTold.deadline }]} />
            )}
            {postId && isUp && siteOrigin && (
              <p className={ck.hint}>
                <a href={publicHref(siteOrigin, orgSlug, `/news/${postId}`)} target="_blank" rel="noopener noreferrer">{W.viewOnSite} ↗</a>
              </p>
            )}
            <NamesConfirmedLine post={post} />
            {/* 8C-2 (T10; tab 5): the trophies this post is the story of, and Add to the trophy case (a seat that keeps the case). */}
            {post?.trophies && (
              <div className={ck.field}>
                {post.trophies.map(t => <p key={t.id} className={ck.hint}>{linkedTrophyLine(t)}</p>)}
                <button type="button" className={`btn btn-outline ${css.addButton}`} disabled={busy || dirty}
                  onClick={() => router.push(`/${orgSlug}/admin/public-site/trophy-case?post=${post.id}`)}>{TNW.addToCase}</button>
                {dirty && <span className={ck.hint}>{TNW.addToCaseHint}</span>}
              </div>
            )}
            {auto && post ? (
              <>
                <span className={ck.label}>{W.whatFamiliesSee}</span>
                <div className={css.locked}>{post.headline}</div>
                {post.line && <p className={ck.hint}>{post.line}</p>}
              </>
            ) : editable ? (
              <>
                <label className={ck.field}>
                  <span className={ck.label}>{W.headline}</span>
                  <input className={ck.input} value={headline} maxLength={NEWS_HEADLINE_MAX} disabled={busy}
                    onChange={e => edit(() => setHeadline(e.target.value))} />
                  <span className={ck.hint}>{headlineCount(headline.length, NEWS_HEADLINE_MAX)}</span>
                </label>
                <label className={ck.field}>
                  <span className={ck.label}>{W.details} <span className={css.optional}>{W.optional}</span></span>
                  <textarea className={ck.textarea} value={details} placeholder={W.detailsPlaceholder} disabled={busy}
                    onChange={e => edit(() => setDetails(e.target.value))} />
                </label>
                <p className={ck.hint}>{NEWS_NAME_HINT}</p>
                {!staffDown && (<>
                <div className={ck.field}>
                  <span className={ck.label}>{W.photos} <span className={css.optional}>{W.optional}</span></span>
                  <WaitCallout photos={photos} />
                  <PhotoStrip orgSlug={orgSlug} photos={photos} disabled={busy}
                    onRemove={id => edit(() => setPhotoIds(ids => ids.filter(x => x !== id)))} />
                  {photoIds.length < NEWS_PHOTOS_MAX && (
                    <button type="button" className={`btn btn-outline ${css.addButton}`} disabled={busy} onClick={() => { openPick(photoIds); setLevel('pick'); }}>{W.addFromPhotos}</button>
                  )}
                  {photoIds.length > 0 && <span className={ck.hint}>{W.photosStay}</span>}
                </div>
                <label className={ck.field}>
                  <span className={ck.label}>{W.linkLabel} <span className={css.optional}>{W.optional}</span></span>
                  <input className={ck.input} value={link} placeholder={W.linkPlaceholder} inputMode="url" disabled={busy} aria-invalid={linkBad}
                    onChange={e => edit(() => changeLink(e.target.value))} />
                  {linkBad && <span className={css.error}>{LINK_REFUSED}</span>}
                </label>
                {/* Look first, then confirm (tab 4): the preview, the shipped tick, the second box. Keyed by the link, so
                    editing the link puts the preview back to its button; closing the window removes it. */}
                {igPost && !igOff && <InstagramPreview key={`${igPost.kind}/${igPost.code}`} src={instagramFrameSrc(igPost)} />}
                {link.trim() && (
                  <label className={css.tickRow}>
                    <input type="checkbox" checked={ownPost} disabled={busy} onChange={e => edit(() => setOwnPost(e.target.checked))} />
                    <span><span>{ownPostTick(club)}</span><span className={css.small}>{igPost ? OWN_POST_SMALL_INSTAGRAM : OWN_POST_SMALL}</span></span>
                  </label>
                )}
                {igPost && (
                  <label className={css.tickRow}>
                    <input type="checkbox" checked={nobodySaidNo} disabled={busy} onChange={e => edit(() => setNobodySaidNo(e.target.checked))} />
                    <span>{NOBODY_SAID_NO}</span>
                  </label>
                )}
                {igOff && <Callout tone="warn" role="status">{IW.switchedOff}</Callout>}
                {igStaff?.state === 'told' && <InstagramToldNotices notices={[{ ...igStaff, headline: post?.headline ?? null }]} />}
                {linkCheck?.ok && linkCheck.network === 'facebook' && <p className={ck.hint}>{IW.facebookLine}</p>}
                </>)}
              </>
            ) : post ? (
              <>
                <span className={ck.label}>{W.headline}</span>
                <div className={css.locked}>{post.headline}</div>
                {post.details && <p>{post.details}</p>}
                <PhotoStrip orgSlug={orgSlug} photos={post.photos} />
              </>
            ) : null}

            {post && isUp && auto && <p className={ck.hint}>{autoTakeDownHint(post.kind as 'tryouts' | 'spots')}</p>}
            {post && isDown && post.canDelete && (
              <div className={css.rareDoor}>
                <RecordDelete onClick={() => setAsk('delete')} disabled={busy}>{W.delete}</RecordDelete>
                <p className={ck.hint}>{W.deleteHint}</p>
              </div>
            )}
          </div>
        )}
      </KitDialog>

      {uploading && <UploadOver orgSlug={orgSlug} onClose={() => setUploading(false)} onDone={() => { setUploading(false); reloadPick(photoIds); }} />}
      {ask === 'name' && (
        <KitDialog kind="question" raised title={NAME_ASK_TITLE} onClose={() => setAsk(null)} busy={busy}
          footer={(
            <>
              <DialogCancel>{NAME_ASK_BACK}</DialogCancel>
              <button type="button" className="btn btn-lime" disabled={busy}
                onClick={() => { setAsk(null); void (isDown && !staffDown ? act('put_back', true) : send(isUp || staffDown ? 'save' : 'post', true)); }}>{staffDown ? W.saveAnyway : NAME_ASK_POST}</button>
            </>
          )}>
          <p>{askText(askHit)}</p>
        </KitDialog>
      )}
      {ask === 'keep' && (
        <KitDialog kind="question" raised title={W.keepDraft} onClose={() => setAsk(null)} busy={busy}
          footer={(
            <>
              <button type="button" className="btn btn-outline" disabled={busy} onClick={() => { setAsk(null); onClose(); }}>{W.keepDraftNo}</button>
              <button type="button" className="btn btn-lime" disabled={busy} onClick={() => { setAsk(null); void send('draft'); }}>{W.keepDraftYes}</button>
            </>
          )}>
          <p>{W.keepDraftBody}</p>
        </KitDialog>
      )}
      {ask === 'delete' && (
        <KitDialog kind="question" raised title={W.deleteTitle} onClose={() => setAsk(null)} busy={busy}
          footer={(
            <>
              <DialogCancel>{W.cancel}</DialogCancel>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void act('delete')}>{W.delete}</button>
            </>
          )}>
          <p>{W.deleteBody}</p>
        </KitDialog>
      )}
    </>
  );
}

// ── Post this win (w12, w13), and a posted win's window ──────────────────────────────────────────────────────────────

export function WinWindow({ orgSlug, opened, onClose, onChanged }: {
  orgSlug: string; opened: Extract<Opened, { kind: 'win' | 'win_post' }>;
  onClose: () => void; onChanged: (message?: string) => void;
}) {
  const phone = useIsPhone();
  const eventId = opened.kind === 'win' ? opened.eventId : null;
  const postId = opened.kind === 'win_post' ? opened.postId : null;
  const [win, setWin] = useState<{ headline: string; line: string | null } | null>(null);
  const [post, setPost] = useState<DeskPost | null>(null);
  /** Stage 9, Session 9D: the win picture's words, or why it has none (both reads carry it). */
  const [picture, setPicture] = useState<WinPictureAnswer | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [ownLine, setOwnLine] = useState('');
  const [photoIds, setPhotoIds] = useState<string[]>(opened.kind === 'win' ? opened.photoIds : []);
  const [level, setLevel] = useState<'form' | 'pick'>('form');
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [uploading, setUploading] = useState(false);
  const [askHit, setAskHit] = useState<Refusal | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pick = usePick(orgSlug, eventId ?? post?.eventId ?? null, photoIds);
  const { reload: reloadPick, reset: openPick, stateOf } = pick;
  const room = NEWS_PHOTOS_MAX - photoIds.length;

  useEffect(() => {
    let live = true;
    const q: Record<string, string> = eventId ? { win: eventId } : { post: postId! };
    fetch(newsApi(orgSlug, q), { cache: 'no-store' }).then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(d => {
        if (!live) return;
        setPicture((d as { picture?: WinPictureAnswer | null }).picture ?? null);
        if (eventId) setWin(d);
        else { const p = d as DeskPost; setPost(p); setWin({ headline: p.headline, line: p.line }); setOwnLine(p.ownLine ?? ''); setPhotoIds(p.photos.map(x => x.id)); }
      })
      .catch(() => { if (live) setLoadFailed(true); });
    return () => { live = false; };
  }, [orgSlug, eventId, postId]);

  // The photos sent from this game, offered first, ticked on the window itself (w12).
  const gameId = eventId ?? post?.eventId ?? null;
  const game = gameId ? pick.game : [];
  const others = photoIds.filter(id => !game.some(p => p.id === id));
  const photos: Photo[] = photoIds.map(id => post?.photos.find(p => p.id === id) ?? stateOf(id));
  const isUp = !post || post.state === 'on_site';
  const isDown = post?.state === 'taken_down';

  async function send(allowName = false) {
    setBusy(true); setError(null);
    try {
      const r = await postJson(newsApi(orgSlug), post
        ? { action: 'save_win', postId: post.id, ownLine, photoIds, allowName }
        : { action: 'post_win', eventId, ownLine, photoIds, allowName });
      const code = (r.data as Refusal).code;
      if (r.ok) { onChanged(post ? W.savedToast : W.winPostedToast); onClose(); return; }
      if (code === 'name_ask') { setAskHit(r.data as Refusal); return; }
      setError(code === 'not_a_win' ? W.notAWin : code === 'gone' ? W.gone : W.failed);
    } catch { setError(W.failed); } finally { setBusy(false); }
  }
  /** A win our staff hold: its own line can be cleared (never reworded); the site's headline is not the club's. */
  async function clearLine() {
    setBusy(true); setError(null);
    try {
      const r = await postJson(newsApi(orgSlug), { action: 'save_win', postId: post!.id, ownLine: '', photoIds: post!.photos.map(p => p.id), allowName: false });
      if (r.ok) { onChanged(W.savedToast); onClose(); return; }
      setError(refusedWords((r.data as Refusal).code));
    } catch { setError(W.failed); } finally { setBusy(false); }
  }
  async function act(body: Record<string, unknown>, done: string) {
    setBusy(true); setError(null);
    try {
      const r = await postJson(newsApi(orgSlug), body);
      if (r.ok) { onChanged(r.data.to === 'ready' ? W.backToReadyToast : done); onClose(); return; }
      const code = (r.data as Refusal).code;
      // Put it back asks the same name question as Post (the 2026-12-02 policies: asked before the post goes up).
      if (code === 'name_ask') { setAskHit(r.data as Refusal); return; }
      setError(refusedWords(code));
    } catch { setError(W.failed); } finally { setBusy(false); }
  }

  const toggle = (id: string, on: boolean) => setPhotoIds(ids => (on ? [...ids, id].slice(0, NEWS_PHOTOS_MAX) : ids.filter(x => x !== id)));
  const since = post?.since;
  const foot = level === 'pick' ? (
    <button type="button" className="btn btn-lime" disabled={ticked.size === 0}
      onClick={() => { setPhotoIds(ids => [...new Set([...ids, ...ticked])].slice(0, NEWS_PHOTOS_MAX)); setTicked(new Set()); setLevel('form'); }}>
      {addPhotosButton(ticked.size)}
    </button>
  ) : !win ? undefined
    : !post ? (
      <>
        <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void act({ action: 'skip_win', eventId }, W.skippedToast)}>{W.skipWin}</button>
        <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void send()}>{W.post}</button>
      </>
    ) : isUp ? (
      <>
        <button type="button" className={`btn btn-outline ${css.danger}`} disabled={busy}
          onClick={() => void act({ action: 'take_down', postId: post.id }, W.takenDownToast)}>{W.takeDown}</button>
        <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void send()}>{W.saveChanges}</button>
      </>
    ) : post.staff?.state === 'down' && post.ownLine ? (
      <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void clearLine()}>{W.clearLine}</button>
    ) : post.canPutBack ? (
      <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void act({ action: 'put_back', postId: post.id }, W.putBackToast)}>{W.putBack}</button>
    ) : <>{!phone && <DialogCancel>{W.done}</DialogCancel>}</>;

  return (
    <>
      <KitDialog kind="form" title={level === 'pick' ? W.addPhotos : post ? (win?.headline ?? W.postWin) : W.postWin} onClose={onClose} busy={busy}
        levelKey={level} back={level === 'pick' ? { label: W.postWin, onBack: () => { setTicked(new Set()); setLevel('form'); } } : undefined}
        footerStart={level === 'pick' ? pickFoot(ticked.size, room, phone) : error ? <span role="alert">{error}</span> : undefined} footer={foot}>
        {loadFailed && <Callout tone="bad" role="alert">{W.loadFailed}</Callout>}
        {level === 'pick' ? (
          <PickBody orgSlug={orgSlug} p={pick} room={room} ticked={ticked} setTicked={setTicked}
            onUpload={() => setUploading(true)} />
        ) : win && (
          <div className={css.form}>
            {post && <p className={ck.hint}>{isDown ? (post.why ?? downSince(day(since?.on), since?.by ?? null)) : upSince(day(since?.on), since?.by ?? null)}</p>}
            {post?.staff?.state === 'down' && <Callout tone="warn" role="status">{post.ownLine ? W.heldWinNotice : W.heldWinNoticeNoLine}</Callout>}
            {post?.staff?.state === 'told' && <StaffToldNotices rows={[{ id: post.id, day: post.since?.on ?? '', told: post.staff.deadline }]} />}
            <NamesConfirmedLine post={post} />
            <span className={ck.label}>{W.winHeadlineLabel}</span>
            <div className={css.locked}>{win.headline}</div>
            <p className={ck.hint}>{W.winLocked}</p>
            {isUp ? (
              <>
                <label className={ck.field}>
                  <span className={ck.label}>{W.addLine} <span className={css.optional}>{W.optional}</span></span>
                  <input className={ck.input} value={ownLine} placeholder={W.ownLinePlaceholder} maxLength={140} disabled={busy}
                    onChange={e => { setOwnLine(e.target.value); setError(null); }} />
                </label>
                <p className={ck.hint}>{NEWS_WIN_LINE_HINT}</p>
                <div className={ck.field}>
                  <span className={ck.label}>{W.sentFromGameLabel}</span>
                  <WaitCallout photos={photos} />
                  {game.length > 0 && (
                    <ul className={css.pickGrid}>
                      {game.map(p => {
                        const can = p.state === 'can_show' || p.state === 'waits';
                        const on = photoIds.includes(p.id);
                        return (
                          <li key={p.id}>
                            <label className={`${css.pickTile}${can ? '' : ` ${css.pickTileOff}`}`}>
                              <Thumb orgSlug={orgSlug} id={p.id} />
                              <input type="checkbox" className={css.pickTick} checked={on} disabled={busy || !can || (!on && photoIds.length >= NEWS_PHOTOS_MAX)}
                                onChange={e => toggle(p.id, e.target.checked)} />
                              <span className={css.cap}>{p.state === 'can_show' ? W.canShow : W.held}</span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {pick.waitingFromGame > 0 && <p className={ck.hint}>{pickWaitingFromGame(pick.waitingFromGame)}</p>}
                  <PhotoStrip orgSlug={orgSlug} photos={photos.filter(p => others.includes(p.id))} disabled={busy}
                    onRemove={id => setPhotoIds(ids => ids.filter(x => x !== id))} />
                  {photoIds.length < NEWS_PHOTOS_MAX && (
                    <button type="button" className={`btn btn-outline ${css.addButton}`} disabled={busy} onClick={() => { openPick(photoIds); setLevel('pick'); }}>{W.addFromPhotos}</button>
                  )}
                  {photoIds.length > 0 && <span className={ck.hint}>{W.photosStay}</span>}
                </div>
              </>
            ) : post && (
              <>
                {post.ownLine && <p>{post.ownLine}</p>}
                <PhotoStrip orgSlug={orgSlug} photos={post.photos} />
              </>
            )}
            {/* The window's last block, before or after posting (drawing tab 5): never a photo, never the club's own line. */}
            {picture && <WinPictureBlock answer={picture} note={WPW.winNote} />}
          </div>
        )}
      </KitDialog>
      {uploading && <UploadOver orgSlug={orgSlug} onClose={() => setUploading(false)} onDone={() => { setUploading(false); reloadPick(photoIds); }} />}
      {askHit !== null && (
        <KitDialog kind="question" raised title={NAME_ASK_TITLE} onClose={() => setAskHit(null)} busy={busy}
          footer={(
            <>
              <DialogCancel>{NAME_ASK_BACK}</DialogCancel>
              <button type="button" className="btn btn-lime" disabled={busy} onClick={() => {
                setAskHit(null);
                void (isDown && post ? act({ action: 'put_back', postId: post.id, allowName: true }, W.putBackToast) : send(true));
              }}>{NAME_ASK_POST}</button>
            </>
          )}>
          <p>{askText(askHit)}</p>
        </KitDialog>
      )}
    </>
  );
}

// ── Posted (w17) ────────────────────────────────────────────────────────────────────────────────────────────────────

export function PostedWindow({ orgSlug, postId, headline, onClose }: { orgSlug: string; postId: string; headline: string; onClose: () => void }) {
  const { copied, copy } = useCopyToClipboard();
  // The post's own public address, on the club's own web address when it has one (its page is Session 4C's; Pass 1 and Pass 2
  // ship together, owner 2026-12-01).
  const origin = useClubPublicOrigin(orgSlug);
  const href = origin ? publicHref(origin, orgSlug, `/news/${postId}`) : '';
  return (
    <KitDialog kind="question" title={W.posted} onClose={onClose}
      footerStart={copied ? <span role="status">{W.linkCopied}</span> : undefined}
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={() => { void copy(href); }}>{W.copyLink}</button>
          <a className="btn btn-lime" href={href} target="_blank" rel="noopener noreferrer">{W.viewIt}</a>
        </>
      )}>
      <p>{postedBody(headline)}</p>
      <p className={ck.hint}>{W.postedHint}</p>
    </KitDialog>
  );
}

// ── Posts the site writes (tab 7: owners and admins change them; a holder reads them) ─────────────────────────────────

export function SwitchesWindow({ orgSlug, settings, canChange, onClose, onChanged }: {
  orgSlug: string; settings: NewsSettings; canChange: boolean; onClose: () => void; onChanged: (message?: string) => void;
}) {
  const [next, setNext] = useState({ tryoutsOn: settings.tryoutsOn, spotsOn: settings.spotsOn, winsAutoOn: settings.winsAutoOn });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = next.tryoutsOn !== settings.tryoutsOn || next.spotsOn !== settings.spotsOn || next.winsAutoOn !== settings.winsAutoOn;
  async function save() {
    setBusy(true); setError(null);
    try {
      const r = await postJson(newsApi(orgSlug), { action: 'settings', ...next });
      if (r.ok) { onChanged(W.settingsSavedToast); onClose(); return; }
      setError(W.failed);
    } catch { setError(W.failed); } finally { setBusy(false); }
  }
  return (
    <KitDialog kind="form" title={W.writesItself} onClose={onClose} busy={busy} dirty={canChange && dirty}
      footerStart={error ? <span role="alert">{error}</span> : undefined}
      footer={canChange ? (
        <>
          <DialogCancel>{W.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy || !dirty} onClick={() => void save()}>{W.save}</button>
        </>
      ) : <DialogCancel>{W.close}</DialogCancel>}>
      <p>{W.writesItselfSub}</p>
      {canChange ? (
        <div className={css.switches}>
          <div className={css.winRow}>
            <span className={ck.label}>{W.winRowName}</span>
            <p className={ck.hint}>{W.winRowSub}</p>
            <label className={css.tickRow}>
              <input type="checkbox" checked={next.winsAutoOn} disabled={busy} onChange={e => setNext(n => ({ ...n, winsAutoOn: e.target.checked }))} />
              <span>{W.winsItself}</span>
            </label>
          </div>
          <SwitchRow id="news-tryouts" name={W.tryoutsRowName} hint={W.tryoutsRowSub} on={next.tryoutsOn} disabled={busy}
            onChange={v => setNext(n => ({ ...n, tryoutsOn: v }))} />
          <SwitchRow id="news-spots" name={W.spotsRowName} hint={W.spotsRowSub} on={next.spotsOn} disabled={busy}
            onChange={v => setNext(n => ({ ...n, spotsOn: v }))} />
        </div>
      ) : (
        <dl className={css.readOnly}>
          <dt>{W.winRowName}</dt><dd>{settings.winsAutoOn ? W.winRowSubOn : W.winRowSubHolder}</dd>
          <dt>{W.tryoutsRowName}</dt><dd>{settings.tryoutsOn ? W.on : W.off}</dd>
          <dt>{W.spotsRowName}</dt><dd>{settings.spotsOn ? W.on : W.off}</dd>
        </dl>
      )}
      {!canChange && <p className={ck.hint}>{W.holderReadOnly}</p>}
    </KitDialog>
  );
}
