'use client';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import KitDialog, { DialogCancel } from '@/components/shared/KitDialog';
import own from './ShareKitWindow.module.css';
import { SHARE_KIT_CREDIT, SHARE_KIT_WORDS as W, type ShareKitAnswer, type ShareKitWords } from '@/lib/share-kit';
import { generateKitPictureBlob, kitPictureFileName, KIT_PICTURE } from '@/lib/share-kit-picture';
import { loadPictureLogo, pictureLook } from '@/lib/share-picture-look';
import { shareScoreImage } from '@/lib/share-card';
import { deliverFile } from '@/lib/export/deliver-file';

/**
 * "Poster and picture" (Club Website Stage 9, Session 9C; drawing tab 3). ONE window for its three doors — the house league
 * season's header, the club admin's tryout Sign-ups, the coach's Tryouts › Set up — each passing its own signed-in address.
 *
 *   left   the letter poster, previewed from the same words the server prints, and Download poster (the one lime button)
 *   right  the portrait picture, made HERE in this browser (the preview IS the picture that goes), and Save picture
 *   under  which sponsors are at the poster's foot, and "download again for the new words"
 *
 * Refused (a preview club, an offline site, a closed season, tryouts with no days…): both greyed, the reason said plainly,
 * never an upgrade prompt (q2). Nothing is stored and FieldLogicHQ posts nothing: the admin saves and posts it themselves.
 */
export default function ShareKitWindow({ api, onClose }: {
  /** The door's `share-kit` address, with its own query (`?orgSlug=…` on the admin's). */
  api: string;
  onClose: () => void;
}) {
  const [answer, setAnswer] = useState<ShareKitAnswer | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState<'poster' | 'picture' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let off = false;
    fetch(api)
      .then(async res => {
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json() as ShareKitAnswer;
        if (!off) setAnswer(data);
      })
      .catch(() => { if (!off) setLoadFailed(true); });
    return () => { off = true; };
  }, [api]);

  const words = answer?.ok ? answer.words : null;
  const picture = useKitPicture(words);
  const identity = answer ? (answer.ok ? answer.words.identity : answer.identity) : null;

  async function downloadPoster() {
    if (!words || busy) return;
    setBusy('poster');
    setError(null);
    try {
      const res = await fetch(`${api}${api.includes('?') ? '&' : '?'}format=pdf`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(data.error || W.downloadFailed);
      }
      await deliverFile(await res.blob(), `${words.fileStem}-poster.pdf`);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : W.downloadFailed);
    } finally {
      setBusy(null);
    }
  }

  async function savePicture() {
    if (!words || !picture.png || busy) return;
    setBusy('picture');
    try {
      await shareScoreImage(picture.png.blob, kitPictureFileName(words), `${words.headline} · ${words.identity}`);
    } finally {
      setBusy(null);
    }
  }

  const refused = answer && !answer.ok ? answer.reason : null;
  return (
    <KitDialog
      kind="form"
      size="wide"
      openOn="panel"
      title={W.title}
      identity={words ? W.sub(words.identity, words.state) : identity}
      onClose={onClose}
      busy={busy === 'poster'}
      footer={<DialogCancel>{W.close}</DialogCancel>}
    >
      {loadFailed ? (
        <p className={own.reason} role="alert">{W.loadFailed}</p>
      ) : !answer ? (
        <p className={own.waiting} role="status">{W.loading}</p>
      ) : (
        <>
          {refused && <p className={own.reason} role="alert">{refused}</p>}
          <div className={own.panes}>
            <section className={own.pane} aria-labelledby="kit-poster-head">
              <h3 id="kit-poster-head" className={own.paneHead}>{W.posterHead}</h3>
              <div className={`${own.posterFrame}${words ? '' : ` ${own.greyed}`}`}>
                {words ? <PosterPreview words={words} /> : <div className={own.blank} aria-hidden />}
              </div>
              <button type="button" className="btn btn-lime" disabled={!words || !!busy} onClick={() => void downloadPoster()}>
                {busy === 'poster' ? W.downloading : W.download}
              </button>
            </section>
            <section className={own.pane} aria-labelledby="kit-picture-head">
              <h3 id="kit-picture-head" className={own.paneHead}>{W.pictureHead}</h3>
              <div className={`${own.pictureFrame}${words ? '' : ` ${own.greyed}`}`}>
                {words && picture.png ? (
                  // eslint-disable-next-line @next/next/no-img-element -- a picture made in this browser (blob:), not a served asset
                  <img className={own.picture} src={picture.png.url} width={KIT_PICTURE.width} height={KIT_PICTURE.height}
                    alt={`${words.headline}, ${words.identity}, ${words.clubName}`} />
                ) : words ? (
                  <p className={own.waiting} role="status">{picture.failed ? W.failed : W.making}</p>
                ) : <div className={own.blank} aria-hidden />}
              </div>
              <button type="button" className="btn btn-outline" disabled={!words || !picture.png || !!busy} onClick={() => void savePicture()}>
                {W.save}
              </button>
            </section>
          </div>
          {error && <p className={own.reason} role="alert">{error}</p>}
          {words && (
            <div className={own.notes}>
              <p>{words.kind === 'season' ? W.sponsorsSeason(words.sponsors.length) : W.sponsorsTryout}</p>
              <p>{W.again}</p>
            </div>
          )}
        </>
      )}
    </KitDialog>
  );
}

/** The portrait picture, made once per words in this browser; its blob address is let go when the window closes. */
function useKitPicture(words: ShareKitWords | null) {
  const [png, setPng] = useState<{ blob: Blob; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const look = useMemo(() => (words ? pictureLook(words.colour) : null), [words]);
  useEffect(() => {
    if (!words || !look) return;
    let off = false;
    let made: string | null = null;
    (async () => {
      try {
        const logo = await loadPictureLogo(words.logoUrl);
        const blob = await generateKitPictureBlob(words, look, logo);
        if (off) return;
        made = URL.createObjectURL(blob);
        setPng({ blob, url: made });
      } catch {
        if (!off) setFailed(true);
      }
    })();
    return () => { off = true; if (made) URL.revokeObjectURL(made); };
  }, [words, look]);
  return { png, failed };
}

/** The poster at a third of its size, from the words the server prints: band, body, the code, the foot. */
function PosterPreview({ words }: { words: ShareKitWords }) {
  const look = pictureLook(words.colour);
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    import('qrcode')
      .then(q => q.toDataURL(words.pageUrl, { errorCorrectionLevel: 'M', margin: 0, width: 216 }))
      .then(url => { if (!off) setQr(url); })
      .catch(() => { /* the preview shows the square without the pattern */ });
    return () => { off = true; };
  }, [words.pageUrl]);
  const style = { '--kit-colour': look.colour, '--kit-ink': look.ink, '--kit-accent': words.accent } as CSSProperties;
  return (
    <div className={own.poster} style={style} aria-label={`Poster: ${words.headline}`} role="img">
      <div className={own.band}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the club's own logo, previewed at a small size */}
        {words.logoUrl && <img className={own.bandLogo} src={words.logoUrl} alt="" />}
        <span className={own.bandName}>{words.clubName}</span>
      </div>
      <div className={own.body}>
        <p className={own.kicker}>{words.kicker}</p>
        <p className={own.headline}>{words.headline}</p>
        <dl className={own.facts}>
          {words.facts.map(f => (
            <div key={f.label} className={own.fact}><dt>{f.label}</dt><dd>{f.value}</dd></div>
          ))}
        </dl>
      </div>
      <div className={own.code}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a code made in this browser (data:) */}
        {qr ? <img className={own.qr} src={qr} alt="" /> : <span className={own.qr} aria-hidden />}
        <div className={own.codeWords}>
          <p className={own.scan}>{words.scanLine}</p>
          <p className={own.orGoTo}>{W.orGoTo}</p>
          <p className={own.address}>{words.address}</p>
        </div>
      </div>
      <div className={`${own.foot}${words.sponsors.length ? ` ${own.footSponsors}` : ''}`}>
        {words.sponsors.length > 0 && (
          <>
            <p className={own.footHead}>{W.sponsorsHead}</p>
            <div className={own.tiles}>
              {words.sponsors.map(s => (
                <span key={s.name} className={own.tile}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a sponsor's own logo, previewed small */}
                  {s.logoUrl ? <img src={s.logoUrl} alt={s.name} /> : s.name}
                </span>
              ))}
            </div>
          </>
        )}
        <p className={own.credit}>{SHARE_KIT_CREDIT}</p>
      </div>
    </div>
  );
}
