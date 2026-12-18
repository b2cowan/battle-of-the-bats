'use client';
import { useEffect, useState } from 'react';
import KitDialog, { DialogCancel } from '@/components/shared/KitDialog';
import own from './ShareKitWindow.module.css';
import {
  SHARE_KIT_WORDS as W, kitPictureFileName, kitPosterFileName, type ShareKitReply, type ShareKitWords,
} from '@/lib/share-kit';
import { generateKitPictureBlob, KIT_PICTURE } from '@/lib/share-kit-picture';
import { hexOf as colour, JSPDF_LINE_HEIGHT, JSPDF_MIDDLE_DROP, PT, type PosterText, type SharePosterPlan } from '@/lib/share-kit-plan';
import { loadPictureLogo, pictureLook } from '@/lib/share-picture-look';
import { shareScoreImage } from '@/lib/share-card';
import { deliverFile } from '@/lib/export/deliver-file';

/**
 * "Poster and picture" (Club Website Stage 9, Session 9C; drawing tab 3). ONE window for its three doors — the house league
 * season's header, the club admin's tryout Sign-ups, the coach's Tryouts › Set up — each passing its own signed-in address.
 *
 *   left   the letter poster, drawn from the printed file's own layout (sent with the words), and Download poster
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
  const [answer, setAnswer] = useState<ShareKitReply | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState<'poster' | 'picture' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let off = false;
    fetch(api)
      .then(async res => {
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json() as ShareKitReply;
        if (!off) setAnswer(data);
      })
      .catch(() => { if (!off) setLoadFailed(true); });
    return () => { off = true; };
  }, [api]);

  const words = answer?.ok ? answer.words : null;
  const poster = answer?.ok ? answer.poster : null;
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
      await deliverFile(await res.blob(), kitPosterFileName(words));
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
                {words && poster ? <PosterPreview words={words} plan={poster} /> : <div className={own.blank} aria-hidden />}
              </div>
              <button type="button" className="btn btn-lime" disabled={!words || !!busy} onClick={() => void downloadPoster()}>
                {busy === 'poster' ? W.downloading : W.download}
              </button>
            </section>
            <section className={`${own.pane} ${own.picturePane}`} aria-labelledby="kit-picture-head">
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
  useEffect(() => {
    if (!words) return;
    let off = false;
    let made: string | null = null;
    (async () => {
      try {
        const logo = await loadPictureLogo(words.logoUrl);
        const blob = await generateKitPictureBlob(words, pictureLook(words.colour), logo);
        if (off) return;
        made = URL.createObjectURL(blob);
        setPng({ blob, url: made });
      } catch {
        if (!off) setFailed(true);
      }
    })();
    return () => { off = true; if (made) URL.revokeObjectURL(made); };
  }, [words]);
  return { png, failed };
}

/**
 * The poster in small, drawn from the printed file's own plan (lib/share-kit-poster.ts): every line where the PDF puts it,
 * at the size the PDF prints it (owner ruling 2026-12-18, poster choices ask 1). Never give this preview its own layout.
 */
function PosterPreview({ words, plan }: { words: ShareKitWords; plan: SharePosterPlan }) {
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    import('qrcode')
      .then(q => q.toDataURL(words.pageUrl, { errorCorrectionLevel: 'M', margin: 0, width: 216 }))
      .then(url => { if (!off) setQr(url); })
      .catch(() => { /* the preview shows the square without the pattern */ });
    return () => { off = true; };
  }, [words.pageUrl]);
  return (
    <svg className={own.posterPlan} viewBox={`0 0 ${plan.width} ${plan.height}`} role="img" aria-label={`Poster: ${words.headline}`}
      fontFamily="Helvetica, Arial, sans-serif">
      <rect width={plan.width} height={plan.height} fill="#fff" /> {/* token-exempt: printed paper in the poster preview, white in every theme like the PDF */}
      {plan.marks.map((m, i) => {
        if (m.kind === 'rect') {
          return <rect key={i} x={m.x} y={m.y} width={m.w} height={m.h} rx={m.radius} fill={colour(m.fill)}
            stroke={m.outline && colour(m.outline.color)} strokeWidth={m.outline?.width} />;
        }
        if (m.kind === 'line') return <line key={i} x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} stroke={colour(m.stroke)} strokeWidth={m.width} />;
        if (m.kind === 'text') return <PlanText key={i} t={m} />;
        if (m.role === 'qr') {
          return qr ? <image key={i} href={qr} x={m.x} y={m.y} width={m.w} height={m.h} />
            : <rect key={i} x={m.x} y={m.y} width={m.w} height={m.h} fill="#eee" />; // token-exempt: printed paper in the poster preview
        }
        // A logo the printed poster can't draw is in the plan as no tile (the club's) or as the name (a sponsor's).
        const url = m.role === 'sponsor' ? (m.logo ? words.sponsors[m.index]?.logoUrl : null) : words.logoUrl;
        if (url) return <image key={i} href={url} x={m.x} y={m.y} width={m.w} height={m.h} preserveAspectRatio="xMidYMid meet" />;
        return m.role === 'sponsor' ? <PlanText key={i} t={m.fallback} /> : null;
      })}
    </svg>
  );
}

/** One of the plan's text calls: jsPDF stacks a list of lines itself, 1.15 × the size apart, so the preview does too; a
 *  `middle` text's baseline is moved down by jsPDF's own rule, never the browser's font metrics. */
function PlanText({ t }: { t: PosterText }) {
  const lines = Array.isArray(t.text) ? t.text : [t.text];
  const size = t.size * PT;
  return (
    <text x={t.x} y={t.middle ? t.y + size * JSPDF_MIDDLE_DROP : t.y} fontSize={size} fontWeight={t.bold ? 700 : 400} fill={colour(t.color)}
      textAnchor={t.align === 'center' ? 'middle' : undefined}>
      {lines.map((line, i) => <tspan key={i} x={t.x} dy={i === 0 ? 0 : size * JSPDF_LINE_HEIGHT}>{line}</tspan>)}
    </text>
  );
}
