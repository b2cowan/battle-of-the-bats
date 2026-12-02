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
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import KitDialog, { DialogCancel } from '../KitDialog';
import { Callout, RecordDelete } from '../RepKit';
import ck from '../ClubKit.module.css';
import SwitchRow from '../sponsorships/SwitchRow';
import { useCopyToClipboard } from '@/lib/hooks/useCopyToClipboard';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { publicHref, useClubPublicOrigin } from '@/lib/use-club-public-origin';
import { NEWS_HEADLINE_MAX, NEWS_PHOTOS_MAX, cleanNewsLink } from '@/lib/club-news-rules';
import {
  LINK_REFUSED, NAME_ASK_ANON, NAME_ASK_BACK, NAME_ASK_POST, NAME_ASK_TITLE, NAME_REFUSED_ANON_REST, NAME_REFUSED_PUT_BACK,
  NEWS_CLUB_WORDS as W, NEWS_NAME_HINT, NEWS_WIN_LINE_HINT, OWN_POST_SMALL, addPhotosButton, autoHint, autoTakeDownHint, downSince,
  draftSince, headlineCount, nameAskBody, nameRefusedRest, ownPostTick, photosWaitLine, pickWaitingFromGame, pickWaits, postedBody,
  upSince,
} from '@/lib/club-news-words';
import type { DeskPhoto, DeskPost, NameHit } from '@/lib/club-news-desk';
import type { NewsPickGroup, NewsPickPhoto, ClubPhotoTeam } from '@/lib/club-photos-club';
import type { NewsSettings } from '@/lib/club-news-server';
import { day, groupTitle, photoImg, photosApi, postJson } from '../photos/club-photos-client';
import { UploadPhotos } from '../photos/ClubPhotoWindows';
import { newsApi } from './news-client';
import css from './News.module.css';

/** What a window opens on. */
export type Opened =
  | { kind: 'write'; photoIds: string[] }
  | { kind: 'post'; postId: string }
  | { kind: 'win'; eventId: string; photoIds: string[] }
  | { kind: 'win_post'; postId: string };

type Refusal = { code: string; hit?: NameHit };
type Photo = Pick<DeskPhoto, 'id' | 'state' | 'waiting'>;

/** The refusal's words: the player named only when the server named them (a seat that can read that roster). */
const refusedRest = (hit: NameHit | undefined): string => (hit?.name && hit.team ? nameRefusedRest(hit.name, hit.team) : NAME_REFUSED_ANON_REST);
const askText = (hit: NameHit | undefined): string => (hit?.name && hit.team ? nameAskBody(hit.name, hit.team) : NAME_ASK_ANON);

/** w11: "This post names a player." and why, above the fields; Post stays dimmed, Save as a draft still works. */
function NameCallout({ hit }: { hit: NameHit | undefined }) {
  return <Callout tone="warn" role="alert"><b>{W.namesAPlayer}</b><span className={css.small}>{refusedRest(hit)}</span></Callout>;
}

function Thumb({ orgSlug, id }: { orgSlug: string; id: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a club photo never goes through the image optimizer
  return <img className={css.thumb} src={photoImg(orgSlug, id)} alt="" loading="lazy" decoding="async" />;
}

const caption = (p: Pick<NewsPickPhoto, 'state' | 'waiting'>): string => (p.state === 'can_show' ? W.canShow
  : p.state === 'waits' ? pickWaits(p.waiting) : p.state === 'told' ? W.pickTold : W.pickRefused);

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

type PickRead = { groups: NewsPickGroup[]; waitingFromGame: number; noEmail: boolean };

function usePick(orgSlug: string, eventId: string | null) {
  const [pick, setPick] = useState<PickRead | null>(null);
  const [failed, setFailed] = useState(false);
  const [reads, setReads] = useState(0);
  useEffect(() => {
    let live = true;
    fetch(newsApi(orgSlug, { pick: '1', ...(eventId ? { event: eventId } : {}) }), { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: PickRead) => { if (live) { setPick(d); setFailed(false); } })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [orgSlug, eventId, reads]);
  const reload = useCallback(() => setReads(r => r + 1), []);
  const stateOf = useCallback((id: string): Photo => {
    for (const g of pick?.groups ?? []) { const p = g.photos.find(x => x.id === id); if (p) return p; }
    return { id, state: 'can_show', waiting: 0 };
  }, [pick]);
  return { pick, failed, reload, stateOf };
}

/** The level's body: the shelf by team and event, a tick on each photo that may go in (refused and told ones can't). */
function PickBody({ orgSlug, pick, failed, chosen, ticked, setTicked, onUpload }: {
  orgSlug: string; pick: PickRead | null; failed: boolean; chosen: readonly string[];
  ticked: ReadonlySet<string>; setTicked: (s: Set<string>) => void; onUpload: () => void;
}) {
  const room = NEWS_PHOTOS_MAX - chosen.length;
  return (
    <div className={css.pick}>
      <button type="button" className="btn btn-outline" onClick={onUpload}>{W.upload}</button>
      {failed && <Callout tone="bad" role="alert">{W.photosFailed}</Callout>}
      {pick?.groups.map(g => (
        <section key={g.key} className={css.band}>
          <h3 className={css.bandHead}><span>{g.team ?? W.noTeam}</span><span className={css.bandWhat}>{groupTitle(g)}</span></h3>
          <ul className={css.pickGrid}>
            {g.photos.filter(p => !chosen.includes(p.id)).map(p => {
              const can = p.state === 'can_show' || p.state === 'waits';
              const on = ticked.has(p.id);
              return (
                <li key={p.id}>
                  <label className={`${css.pickTile}${can ? '' : ` ${css.pickTileOff}`}`}>
                    <Thumb orgSlug={orgSlug} id={p.id} />
                    <input type="checkbox" className={css.pickTick} checked={on} disabled={!can || (!on && ticked.size >= room)}
                      onChange={e => { const s = new Set(ticked); if (e.target.checked) s.add(p.id); else s.delete(p.id); setTicked(s); }} />
                    <span className={css.cap}>{caption(p)}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {pick && pick.groups.length === 0 && <p className={ck.hint}>{W.pickEmpty}</p>}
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

export function PostWindow({ orgSlug, club, opened, onClose, onChanged, onPosted, onWin }: {
  orgSlug: string; club: string; opened: Extract<Opened, { kind: 'write' | 'post' }>;
  onClose: () => void; onChanged: (message?: string) => void;
  onPosted: (p: { postId: string; headline: string }) => void; onWin: (postId: string) => void;
}) {
  const phone = useIsPhone();
  const postId = opened.kind === 'post' ? opened.postId : null;
  const [post, setPost] = useState<DeskPost | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [headline, setHeadline] = useState('');
  const [details, setDetails] = useState('');
  const [link, setLink] = useState('');
  const [ownPost, setOwnPost] = useState(false);
  const [photoIds, setPhotoIds] = useState<string[]>(opened.kind === 'write' ? opened.photoIds : []);
  const [dirty, setDirty] = useState(false);
  const [level, setLevel] = useState<'form' | 'pick'>('form');
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [uploading, setUploading] = useState(false);
  const [ask, setAsk] = useState<null | 'name' | 'keep' | 'delete'>(null);
  const [refused, setRefused] = useState<{ hit: NameHit | undefined; words: string } | null>(null);
  const [askHit, setAskHit] = useState<NameHit | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { pick, failed: pickFailed, reload: reloadPick, stateOf } = usePick(orgSlug, null);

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
        setOwnPost(d.ownPost); setPhotoIds(d.photos.map(p => p.id));
      })
      .catch(() => { if (live) setLoadFailed(true); });
    return () => { live = false; };
  }, [orgSlug, postId]);

  const photos: Photo[] = photoIds.map(id => post?.photos.find(p => p.id === id) ?? stateOf(id));
  const linkCheck = link.trim() ? cleanNewsLink(link) : null;
  const linkBad = !!linkCheck && !linkCheck.ok;
  const words = `${headline}\u0000${details}`;
  const nameBlocks = !!refused && refused.words === words && photoIds.length > 0;
  const edit = (f: () => void) => { f(); setDirty(true); setError(null); };

  const isNew = !postId;
  const isDraft = isNew || post?.state === 'draft';
  const isUp = post?.state === 'on_site';
  const isDown = post?.state === 'taken_down';
  const auto = post?.kind === 'tryouts' || post?.kind === 'spots';
  const editable = !auto && (isDraft || isUp);

  async function send(action: 'draft' | 'post' | 'save', allowName = false) {
    setBusy(true); setError(null);
    try {
      const r = await postJson(newsApi(orgSlug), {
        action, ...(postId ? { postId } : {}), headline, details, link, ownPost: !!link.trim() && ownPost, photoIds, allowName,
      });
      const code = (r.data as Refusal).code;
      if (r.ok) {
        setDirty(false);
        if (action === 'post') { onPosted({ postId: String(r.data.postId), headline: headline.trim() }); return; }
        onChanged(action === 'draft' ? W.savedDraftToast : W.savedToast);
        onClose();
        return;
      }
      if (code === 'name_refused') { setRefused({ hit: (r.data as Refusal).hit, words }); return; }
      if (code === 'name_ask') { setAskHit((r.data as Refusal).hit); setAsk('name'); return; }
      setError(code === 'link' ? LINK_REFUSED : code === 'gone' ? W.gone : W.failed);
    } catch { setError(W.failed); } finally { setBusy(false); }
  }

  async function act(action: 'take_down' | 'put_back' | 'delete') {
    setBusy(true); setError(null);
    try {
      const r = await postJson(newsApi(orgSlug), { action, postId });
      if (r.ok) {
        onChanged(action === 'take_down' ? W.takenDownToast : action === 'delete' ? W.deletedToast : W.putBackToast);
        onClose();
        return;
      }
      const code = (r.data as Refusal).code;
      setAsk(null);
      setError(code === 'told' ? W.deleteTold : code === 'name_refused' ? NAME_REFUSED_PUT_BACK : code === 'not_a_win' ? W.stillNotAWin : code === 'gone' ? W.gone : W.failed);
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
      onClick={() => { setPhotoIds(ids => [...ids, ...ticked].slice(0, NEWS_PHOTOS_MAX)); setTicked(new Set()); setDirty(true); setLevel('form'); }}>
      {addPhotosButton(ticked.size)}
    </button>
  ) : !post && postId ? undefined
    : editable && isDraft ? (
      <>
        <button type="button" className="btn btn-outline" disabled={busy || !headline.trim()} onClick={() => void send('draft')}>{W.saveDraft}</button>
        <button type="button" className="btn btn-lime" disabled={busy || !headline.trim() || linkBad || nameBlocks} onClick={() => void send('post')}>{W.post}</button>
      </>
    ) : editable && isUp ? (
      <button type="button" className="btn btn-lime" disabled={busy || !headline.trim() || linkBad || nameBlocks} onClick={() => void send('save')}>{W.saveChanges}</button>
    ) : isDown && post?.canPutBack ? (
      <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void act('put_back')}>{W.putBack}</button>
    ) : (
      <>{!phone && <DialogCancel>{W.done}</DialogCancel>}</>
    );

  return (
    <>
      <KitDialog kind="form" title={title} onClose={close} busy={busy} levelKey={level}
        back={level === 'pick' ? { label: isNew ? W.write : W.headline, onBack: () => { setTicked(new Set()); setLevel('form'); } } : undefined}
        footerStart={error ? <span role="alert">{error}</span> : undefined}
        footer={foot}>
        {loadFailed && <Callout tone="bad" role="alert">{W.loadFailed}</Callout>}
        {level === 'pick' ? (
          <PickBody orgSlug={orgSlug} pick={pick} failed={pickFailed} chosen={photoIds} ticked={ticked} setTicked={setTicked}
            onUpload={() => setUploading(true)} />
        ) : (postId && !post) ? null : (
          <div className={css.form}>
            {nameBlocks && <NameCallout hit={refused?.hit} />}
            {hint && <p className={ck.hint}>{hint}</p>}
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
                    aria-invalid={nameBlocks && refused?.hit?.field === 'headline'}
                    onChange={e => edit(() => setHeadline(e.target.value))} />
                  <span className={ck.hint}>{headlineCount(headline.length, NEWS_HEADLINE_MAX)}</span>
                  {nameBlocks && refused?.hit?.field === 'headline' && <span className={css.error}>{W.nameInField}</span>}
                </label>
                <label className={ck.field}>
                  <span className={ck.label}>{W.details} <span className={css.optional}>{W.optional}</span></span>
                  <textarea className={ck.textarea} value={details} placeholder={W.detailsPlaceholder} disabled={busy}
                    aria-invalid={nameBlocks && refused?.hit?.field === 'details'}
                    onChange={e => edit(() => setDetails(e.target.value))} />
                  {nameBlocks && refused?.hit?.field === 'details' && <span className={css.error}>{W.nameInField}</span>}
                </label>
                <p className={ck.hint}>{NEWS_NAME_HINT}</p>
                <div className={ck.field}>
                  <span className={ck.label}>{W.photos} <span className={css.optional}>{W.optional}</span></span>
                  <WaitCallout photos={photos} />
                  <PhotoStrip orgSlug={orgSlug} photos={photos} disabled={busy}
                    onRemove={id => edit(() => setPhotoIds(ids => ids.filter(x => x !== id)))} />
                  {photoIds.length < NEWS_PHOTOS_MAX && (
                    <button type="button" className={`btn btn-outline ${css.addButton}`} disabled={busy} onClick={() => { reloadPick(); setLevel('pick'); }}>{W.addFromPhotos}</button>
                  )}
                  {photoIds.length > 0 && <span className={ck.hint}>{W.photosStay}</span>}
                </div>
                <label className={ck.field}>
                  <span className={ck.label}>{W.linkLabel} <span className={css.optional}>{W.optional}</span></span>
                  <input className={ck.input} value={link} placeholder={W.linkPlaceholder} inputMode="url" disabled={busy} aria-invalid={linkBad}
                    onChange={e => edit(() => setLink(e.target.value))} />
                  {linkBad && <span className={css.error}>{LINK_REFUSED}</span>}
                </label>
                {link.trim() && (
                  <label className={css.tickRow}>
                    <input type="checkbox" checked={ownPost} disabled={busy} onChange={e => edit(() => setOwnPost(e.target.checked))} />
                    <span><span>{ownPostTick(club)}</span><span className={css.small}>{OWN_POST_SMALL}</span></span>
                  </label>
                )}
              </>
            ) : post ? (
              <>
                <span className={ck.label}>{W.headline}</span>
                <div className={css.locked}>{post.headline}</div>
                {post.details && <p>{post.details}</p>}
                <PhotoStrip orgSlug={orgSlug} photos={post.photos} />
              </>
            ) : null}

            {post && isUp && (
              <div className={css.rareDoor}>
                <button type="button" className={`btn btn-outline ${css.danger}`} disabled={busy} onClick={() => void act('take_down')}>{W.takeDown}</button>
                {auto && <p className={ck.hint}>{autoTakeDownHint(post.kind as 'tryouts' | 'spots')}</p>}
              </div>
            )}
            {post && isDown && post.canDelete && (
              <div className={css.rareDoor}>
                <RecordDelete onClick={() => setAsk('delete')} disabled={busy}>{W.delete}</RecordDelete>
                <p className={ck.hint}>{W.deleteHint}</p>
              </div>
            )}
          </div>
        )}
      </KitDialog>

      {uploading && <UploadOver orgSlug={orgSlug} onClose={() => setUploading(false)} onDone={() => { setUploading(false); reloadPick(); }} />}
      {ask === 'name' && (
        <KitDialog kind="question" raised title={NAME_ASK_TITLE} onClose={() => setAsk(null)} busy={busy}
          footer={(
            <>
              <DialogCancel>{NAME_ASK_BACK}</DialogCancel>
              <button type="button" className="btn btn-lime" disabled={busy}
                onClick={() => { setAsk(null); void send(isUp ? 'save' : 'post', true); }}>{NAME_ASK_POST}</button>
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
  const [loadFailed, setLoadFailed] = useState(false);
  const [ownLine, setOwnLine] = useState('');
  const [photoIds, setPhotoIds] = useState<string[]>(opened.kind === 'win' ? opened.photoIds : []);
  const [level, setLevel] = useState<'form' | 'pick'>('form');
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [uploading, setUploading] = useState(false);
  const [askHit, setAskHit] = useState<NameHit | undefined | null>(null);
  const [refused, setRefused] = useState<{ hit: NameHit | undefined; line: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { pick, failed: pickFailed, reload: reloadPick, stateOf } = usePick(orgSlug, eventId ?? post?.eventId ?? null);

  useEffect(() => {
    let live = true;
    const q: Record<string, string> = eventId ? { win: eventId } : { post: postId! };
    fetch(newsApi(orgSlug, q), { cache: 'no-store' }).then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(d => {
        if (!live) return;
        if (eventId) setWin(d);
        else { const p = d as DeskPost; setPost(p); setWin({ headline: p.headline, line: p.line }); setOwnLine(p.ownLine ?? ''); setPhotoIds(p.photos.map(x => x.id)); }
      })
      .catch(() => { if (live) setLoadFailed(true); });
    return () => { live = false; };
  }, [orgSlug, eventId, postId]);

  // The photos sent from this game, offered first, ticked on the window itself (w12).
  const gameId = eventId ?? post?.eventId ?? null;
  const game = useMemo(() => pick?.groups.find(g => g.eventId === gameId) ?? null, [pick, gameId]);
  const others = photoIds.filter(id => !game?.photos.some(p => p.id === id));
  const photos: Photo[] = photoIds.map(id => post?.photos.find(p => p.id === id) ?? stateOf(id));
  const nameBlocks = !!refused && refused.line === ownLine && photoIds.length > 0;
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
      if (code === 'name_refused') { setRefused({ hit: (r.data as Refusal).hit, line: ownLine }); return; }
      if (code === 'name_ask') { setAskHit((r.data as Refusal).hit); return; }
      setError(code === 'not_a_win' ? W.notAWin : code === 'gone' ? W.gone : W.failed);
    } catch { setError(W.failed); } finally { setBusy(false); }
  }
  async function act(body: Record<string, unknown>, done: string) {
    setBusy(true); setError(null);
    try {
      const r = await postJson(newsApi(orgSlug), body);
      if (r.ok) { onChanged(r.data.to === 'ready' ? W.backToReadyToast : done); onClose(); return; }
      const code = (r.data as Refusal).code;
      setError(code === 'not_a_win' ? W.stillNotAWin : code === 'name_refused' ? NAME_REFUSED_PUT_BACK : code === 'gone' ? W.gone : W.failed);
    } catch { setError(W.failed); } finally { setBusy(false); }
  }

  const toggle = (id: string, on: boolean) => setPhotoIds(ids => (on ? [...ids, id].slice(0, NEWS_PHOTOS_MAX) : ids.filter(x => x !== id)));
  const since = post?.since;
  const foot = level === 'pick' ? (
    <button type="button" className="btn btn-lime" disabled={ticked.size === 0}
      onClick={() => { setPhotoIds(ids => [...ids, ...ticked].slice(0, NEWS_PHOTOS_MAX)); setTicked(new Set()); setLevel('form'); }}>
      {addPhotosButton(ticked.size)}
    </button>
  ) : !win ? undefined
    : !post ? (
      <>
        <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void act({ action: 'skip_win', eventId }, W.skippedToast)}>{W.skipWin}</button>
        <button type="button" className="btn btn-lime" disabled={busy || nameBlocks} onClick={() => void send()}>{W.post}</button>
      </>
    ) : isUp ? (
      <button type="button" className="btn btn-lime" disabled={busy || nameBlocks} onClick={() => void send()}>{W.saveChanges}</button>
    ) : post.canPutBack ? (
      <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void act({ action: 'put_back', postId: post.id }, W.putBackToast)}>{W.putBack}</button>
    ) : <>{!phone && <DialogCancel>{W.done}</DialogCancel>}</>;

  return (
    <>
      <KitDialog kind="form" title={level === 'pick' ? W.addPhotos : post ? (win?.headline ?? W.postWin) : W.postWin} onClose={onClose} busy={busy}
        levelKey={level} back={level === 'pick' ? { label: W.postWin, onBack: () => { setTicked(new Set()); setLevel('form'); } } : undefined}
        footerStart={error ? <span role="alert">{error}</span> : undefined} footer={foot}>
        {loadFailed && <Callout tone="bad" role="alert">{W.loadFailed}</Callout>}
        {level === 'pick' ? (
          <PickBody orgSlug={orgSlug} pick={pick} failed={pickFailed} chosen={photoIds} ticked={ticked} setTicked={setTicked}
            onUpload={() => setUploading(true)} />
        ) : win && (
          <div className={css.form}>
            {nameBlocks && <NameCallout hit={refused?.hit} />}
            {post && <p className={ck.hint}>{isDown ? (post.why ?? downSince(day(since?.on), since?.by ?? null)) : upSince(day(since?.on), since?.by ?? null)}</p>}
            <span className={ck.label}>{W.winHeadlineLabel}</span>
            <div className={css.locked}>{win.headline}</div>
            <p className={ck.hint}>{W.winLocked}</p>
            {isUp ? (
              <>
                <label className={ck.field}>
                  <span className={ck.label}>{W.addLine} <span className={css.optional}>{W.optional}</span></span>
                  <input className={ck.input} value={ownLine} placeholder={W.ownLinePlaceholder} maxLength={140} disabled={busy}
                    aria-invalid={nameBlocks} onChange={e => { setOwnLine(e.target.value); setError(null); }} />
                  {nameBlocks && <span className={css.error}>{W.nameInField}</span>}
                </label>
                <p className={ck.hint}>{NEWS_WIN_LINE_HINT}</p>
                <div className={ck.field}>
                  <span className={ck.label}>{W.sentFromGameLabel}</span>
                  <WaitCallout photos={photos} />
                  {game && game.photos.length > 0 && (
                    <ul className={css.pickGrid}>
                      {game.photos.map(p => {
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
                  {pick && pick.waitingFromGame > 0 && <p className={ck.hint}>{pickWaitingFromGame(pick.waitingFromGame)}</p>}
                  <PhotoStrip orgSlug={orgSlug} photos={photos.filter(p => others.includes(p.id))} disabled={busy}
                    onRemove={id => setPhotoIds(ids => ids.filter(x => x !== id))} />
                  {photoIds.length < NEWS_PHOTOS_MAX && (
                    <button type="button" className={`btn btn-outline ${css.addButton}`} disabled={busy} onClick={() => { reloadPick(); setLevel('pick'); }}>{W.addFromPhotos}</button>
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
            {post && post.state === 'on_site' && (
              <div className={css.rareDoor}>
                <button type="button" className={`btn btn-outline ${css.danger}`} disabled={busy}
                  onClick={() => void act({ action: 'take_down', postId: post.id }, W.takenDownToast)}>{W.takeDown}</button>
              </div>
            )}
          </div>
        )}
      </KitDialog>
      {uploading && <UploadOver orgSlug={orgSlug} onClose={() => setUploading(false)} onDone={() => { setUploading(false); reloadPick(); }} />}
      {askHit !== null && (
        <KitDialog kind="question" raised title={NAME_ASK_TITLE} onClose={() => setAskHit(null)} busy={busy}
          footer={(
            <>
              <DialogCancel>{NAME_ASK_BACK}</DialogCancel>
              <button type="button" className="btn btn-lime" disabled={busy} onClick={() => { setAskHit(null); void send(true); }}>{NAME_ASK_POST}</button>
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
