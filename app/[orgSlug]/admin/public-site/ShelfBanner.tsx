'use client';
/* eslint-disable @next/next/no-img-element -- club photos never go through the image optimizer (it would keep a copy) */
/**
 * THE BANNER FROM PHOTOS — the Look row's banner field while the photo switch is on (Club Website Stage 3 Pass 2, tab 8;
 * A9 B, F2, /legal MUST-FIX 5). The banner is a photo on the club's shelf filed under no team; it shows on computers and
 * phones, served only through the photo route.
 *
 *   Choose from Photos  the chooser: only photos under no team, a computer and a phone preview of the plain centre crop.
 *   Upload a photo      the picture goes into Photos under no team with the "nobody can be recognized" tick, then is the banner.
 *   Remove              the banner comes down; a photo from Photos stays there.
 *
 * An old banner (uploaded before photos existed, straight to public storage) shows here until the club chooses one from
 * Photos or removes it (owner 2026-11-30), and either retires it. With the switch off, LookPanel draws today's field instead.
 */
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { ImageIcon, Library } from 'lucide-react';
import KitDialog, { DialogCancel } from '@/components/shared/KitDialog';
import { Callout } from '@/components/admin/kit/club/RepKit';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import { fitForSending } from '@/lib/club-photo-send';
import { formatStoredDate } from '@/lib/timezone';
import type { ClubBannerState } from '@/lib/club-photos-club';
import { PHOTO_NO_ONE_RECOGNIZABLE } from '@/lib/club-photo-words';
import { PUBLIC_SITE_WORDS as W } from '@/lib/public-site-words';
import styles from './public-site.module.css';

/** The route's answer: which banner field the club has. With the switch on, `canChoose` is News and Photos (4A). */
type BannerState = { shelf: false } | ({ shelf: true; canChoose: boolean } & ClubBannerState);
type ShelfState = Extract<BannerState, { shelf: true }>;

export interface BannerRead { state: BannerState | null; failed: boolean; reload: () => void }

/** One read of the banner for the whole page: the Look row draws it and the row's summary names it. */
export function useShelfBanner(orgSlug: string, enabled: boolean): BannerRead {
  const [state, setState] = useState<BannerState | null>(null);
  const [failed, setFailed] = useState(false);
  /** Bumped after each change: the state is read again. */
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!enabled || !orgSlug) return;
    let live = true;
    fetch(`/api/admin/org-hero-banner?orgSlug=${encodeURIComponent(orgSlug)}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: BannerState) => { if (live) { setState(d); setFailed(false); } })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [orgSlug, enabled, version]);
  const reload = useCallback(() => setVersion(v => v + 1), []);
  return { state, failed, reload };
}

/** The small copy of one banner choice, through the editor's own door (the route checks it is one the banner may use). */
const thumb = (query: string, id: string) => `/api/admin/org-hero-banner${query}&photo=${encodeURIComponent(id)}`;

export default function ShelfBanner({ orgSlug, state, reload, oldBannerUrl, run, onChanged, busy, setBusy }: {
  orgSlug: string;
  state: ShelfState;
  reload: () => void;
  /** The banner uploaded before photos existed, still on the club's home until replaced or removed. */
  oldBannerUrl: string | null;
  run: (task: () => Promise<void>, failed: string) => void;
  onChanged: () => Promise<void>;
  /** The Look row's one-at-a-time flag, shared with the logo. */
  busy: boolean;
  setBusy: (on: boolean) => void;
}) {
  const query = `?orgSlug=${encodeURIComponent(orgSlug)}`;
  const [refusal, setRefusal] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [upload, setUpload] = useState<{ file: File; url: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  /** One banner change through the editor's queue, then the org and the chooser read again. */
  const change = (init: RequestInit, then?: () => void) => run(async () => {
    setRefusal(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/org-hero-banner${query}`, init);
      const data = await res.json().catch(() => ({})) as { error?: string };
      if (!res.ok) { setRefusal(data.error ?? W.lookFailed); throw new Error(data.error ?? W.lookFailed); }
      then?.();
      reload();
      await onChanged();
    } finally {
      setBusy(false);
    }
  }, W.lookFailed);

  const pickFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) setUpload({ file, url: URL.createObjectURL(file) });
  };
  const closeUpload = () => { if (upload) URL.revokeObjectURL(upload.url); setUpload(null); };

  const current = state.current;
  const tile = current ? thumb(query, current) : oldBannerUrl;
  return (
    <>
      {tile && <div className={styles.bannerWide}><img src={tile} alt="" /></div>}
      <div className={styles.imageRow}>
        <div className={styles.imageButtons}>
          {state.canChoose && (
            <>
              <button type="button" className="btn btn-outline btn-data" onClick={() => setChoosing(true)} disabled={busy}>
                <Library size={14} aria-hidden /> {W.chooseFromPhotos}
              </button>
              <button type="button" className="btn btn-outline btn-data" onClick={() => input.current?.click()} disabled={busy}>
                <ImageIcon size={14} aria-hidden /> {W.uploadBanner}
              </button>
            </>
          )}
          {tile && <button type="button" className="btn btn-ghost btn-data" onClick={() => change({ method: 'DELETE' })} disabled={busy}>{W.removeImage}</button>}
        </div>
      </div>
      {refusal && !choosing && !upload
        ? <p className={styles.fieldError} role="alert">{refusal}</p>
        : <p className={ck.hint}>{state.canChoose ? W.bannerHintShelf : W.bannerNeedsPhotos}</p>}
      <input ref={input} type="file" accept="image/*,.heic,.heif" hidden onChange={pickFile} />

      {choosing && (
        <BannerChooser query={query} state={state} busy={busy} refusal={refusal}
          onClose={() => { setChoosing(false); setRefusal(null); }}
          onUse={id => change({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ photoId: id }) },
            () => setChoosing(false))} />
      )}
      {upload && (
        <BannerUpload url={upload.url} busy={busy} refusal={refusal} onClose={() => { closeUpload(); setRefusal(null); }}
          onUpload={async () => {
            setBusy(true); // before the resize: a second tap, or a close, must wait from the first one
            const body = new FormData();
            body.append('file', await fitForSending(upload.file), upload.file.name || 'banner.jpg');
            body.append('key', crypto.randomUUID());
            body.append('tick', 'yes');
            change({ method: 'POST', body }, closeUpload);
          }} />
      )}
    </>
  );
}

/** "How it will look": the same picture in the computer's strip and the phone's band, a plain centre crop (no face detection). */
function CropPreview({ src }: { src: string }) {
  return (
    <div className={styles.bannerPreviews}>
      <figure className={styles.bannerPreview}>
        <span className={styles.bannerPreviewDesk}><img src={src} alt="" /></span>
        <figcaption className={ck.hint}>{W.bannerOnComputer}</figcaption>
      </figure>
      <figure className={styles.bannerPreview}>
        <span className={styles.bannerPreviewPhone}><img src={src} alt="" /></span>
        <figcaption className={ck.hint}>{W.bannerOnPhone}</figcaption>
      </figure>
    </div>
  );
}

function BannerChooser({ query, state, busy, refusal, onClose, onUse }: {
  query: string; state: ShelfState; busy: boolean; refusal: string | null; onClose: () => void; onUse: (id: string) => void;
}) {
  const [picked, setPicked] = useState<string | null>(state.current ?? state.choices[0]?.id ?? null);
  const choices = state.choices;
  return (
    <KitDialog kind="form" title={W.bannerChooserTitle} onClose={onClose} busy={busy}
      footerStart={refusal ? <span role="alert">{refusal}</span> : undefined}
      footer={(
        <>
          <DialogCancel>{W.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy || !picked || picked === state.current}
            onClick={() => picked && onUse(picked)}>{W.useThisPhoto}</button>
        </>
      )}>
      <p className={ck.hint}>{W.bannerChooserLine}</p>
      {choices.length === 0 && <Callout tone="olive">{W.bannerChooserEmpty}</Callout>}
      {choices.length > 0 && (
        <div className={styles.bannerChoices} role="radiogroup" aria-label={W.bannerChooserTitle}>
          {choices.map(c => (
            <button key={c.id} type="button" role="radio" aria-checked={picked === c.id} className={styles.bannerChoice}
              disabled={busy} onClick={() => setPicked(c.id)}>
              <img src={thumb(query, c.id)} alt="" loading="lazy" decoding="async" />
              {/* dot-join-ok: the drawn two-item caption (tab 8): what it was, then the day */}
              <span>{[c.label, formatStoredDate(c.on, { withYear: false })].filter(Boolean).join(' · ')}</span>
            </button>
          ))}
        </div>
      )}
      {picked && (
        <>
          <span className={ck.label}>{W.bannerHowItLooks}</span>
          <CropPreview src={thumb(query, picked)} />
        </>
      )}
    </KitDialog>
  );
}

function BannerUpload({ url, busy, refusal, onClose, onUpload }: {
  url: string; busy: boolean; refusal: string | null; onClose: () => void; onUpload: () => void;
}) {
  const [tick, setTick] = useState(false);
  return (
    <KitDialog kind="form" title={W.bannerUploadTitle} onClose={onClose} busy={busy} dirty
      footerStart={refusal ? <span role="alert">{refusal}</span> : undefined}
      footer={(
        <>
          <DialogCancel>{W.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy || !tick} onClick={onUpload}>{W.bannerUploadButton}</button>
        </>
      )}>
      <span className={ck.label}>{W.bannerHowItLooks}</span>
      <CropPreview src={url} />
      <label className={styles.bannerTick}>
        <input type="checkbox" checked={tick} disabled={busy} onChange={e => setTick(e.target.checked)} />
        <span>{PHOTO_NO_ONE_RECOGNIZABLE}</span>
      </label>
    </KitDialog>
  );
}
