'use client';
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import KitDialog, { DialogCancel } from '@/components/shared/KitDialog';
import ViewSwitch from '@/components/coaches/kit/ViewSwitch';
import own from './ShareKitWindow.module.css';
import {
  SHARE_KIT_WORDS as W, kitPictureFileName, kitPosterFileName, type ShareKitReply, type ShareKitWords,
} from '@/lib/share-kit';
import {
  OWN_LINE_MAX, ownLineOf, posterChoicesQuery, posterGaveSentence, type PosterChoices, type PosterChoicesOffer,
} from '@/lib/share-kit-choices';
import { generateKitPictureBlob, KIT_PICTURE } from '@/lib/share-kit-picture';
import { hexOf as colour, JSPDF_LINE_HEIGHT, JSPDF_MIDDLE_DROP, PT, type PosterText, type SharePosterPlan } from '@/lib/share-kit-plan';
import { loadPictureLogo, pictureLook } from '@/lib/share-picture-look';
import { shareScoreImage } from '@/lib/share-card';
import { deliverFile } from '@/lib/export/deliver-file';

/**
 * "Poster and picture" (Club Website Stage 9, Session 9C; drawing tab 3). ONE window for its three doors — the house league
 * season's header, the club admin's tryout Sign-ups, the coach's Tryouts › Set up — each passing its own signed-in address.
 *
 * THE SHIPPED WINDOW (a tryout's, and any refusal): the letter poster on the left, drawn from the printed file's own layout,
 * with Download poster; the portrait picture on the right, made HERE in this browser, with Save picture; under them, which
 * sponsors are at the foot and "download again for the new words". Unchanged by the poster choices (build finding 6).
 *
 * A HOUSE LEAGUE SEASON'S WINDOW (poster choices session 9E, owner rulings 2026-12-18; drawing
 * CLUB_WEBSITE_POSTER_CHOICES_DRAWINGS.html tab 3): the coach's Preview development handout's pattern, set straight into the
 * window (no card inside the dialog). A Poster · Picture switch at the top governs the whole window; the choices on the left,
 * the paper on the right; every tick and keystroke redraws the poster from the server's ONE layout, and the download carries
 * the same choices (build finding 1). The choices are kept with the season, saved a moment after the last change. On
 * Picture the choices grey out ("These choices change the poster only"). On a phone the window opens on Picture, with "See the
 * poster ↓" and "↑ Back to the choices" (the handout's jumps).
 *
 * Refused (a preview club, an offline site, a closed season, tryouts with no days…): both greyed, the reason said plainly,
 * never an upgrade prompt (q2). FieldLogicHQ posts nothing: the admin saves and posts it themselves.
 */
export default function ShareKitWindow({ api, onClose }: {
  /** The door's `share-kit` address, with its own query (`?orgSlug=…` on the admin's). */
  api: string;
  onClose: () => void;
}) {
  const [answer, setAnswer] = useState<ShareKitReply | null>(null);
  // The picture is made once, from the first answer: the choices change the poster only (ask 7).
  const [pictureWords, setPictureWords] = useState<ShareKitWords | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState<'poster' | 'picture' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [choices, setChoices] = useState<PosterChoices | null>(null);
  /** The choices (as an address) whose save last failed: the note shows while they are still the ones on screen. */
  const [failedSave, setFailedSave] = useState<string | null>(null);
  // On a phone the window opens on the picture: it is what gets posted from there (the shipped phone order).
  const [view, setView] = useState<'poster' | 'picture'>(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(max-width: 640px)').matches ? 'picture' : 'poster');
  /** The choices the shown poster was drawn with (as an address), so a change redraws once and a stale answer is dropped. */
  const drawn = useRef('');
  /** The choices (as an address) the season holds, so a save goes only when they differ, and closing saves what is left. */
  const saved = useRef('');
  /** The latest choices, for the save on close. */
  const latest = useRef<PosterChoices | null>(null);
  /** Saves run one after another, so a slow earlier save can never land over a later one. */
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const sep = api.includes('?') ? '&' : '?';

  useEffect(() => {
    let off = false;
    fetch(api)
      .then(async res => {
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json() as ShareKitReply;
        if (off) return;
        setAnswer(data);
        if (data.ok) setPictureWords(data.words);
        if (data.ok && data.choices) {
          drawn.current = saved.current = posterChoicesQuery(data.choices);
          setChoices(data.choices);
        }
      })
      .catch(() => { if (!off) setLoadFailed(true); });
    return () => { off = true; };
  }, [api]);

  // A change of choices: redraw the poster (a short pause, so typing redraws once), then keep them with the season.
  useEffect(() => {
    if (!choices) return;
    latest.current = choices;
    const q = posterChoicesQuery(choices);
    let off = false;
    const redraw = q === drawn.current ? undefined : setTimeout(() => {
      fetch(`${api}${sep}${q}`)
        .then(async res => {
          if (!res.ok) throw new Error(String(res.status));
          const data = await res.json() as ShareKitReply;
          if (off) return;
          drawn.current = q;
          setAnswer(data);
        })
        .catch(() => { /* the poster shown stays; the download still carries these choices */ });
    }, 250);
    const save = q === saved.current ? undefined : setTimeout(() => {
      saving.current = saving.current.then(() => putChoices(api, choices))
        .then(ok => { if (ok) saved.current = q; else setFailedSave(q); });
    }, 700);
    return () => { off = true; clearTimeout(redraw); clearTimeout(save); };
  }, [api, sep, choices]);

  // Closing the window inside the save's pause still keeps the last change.
  useEffect(() => () => {
    const last = latest.current;
    if (last && posterChoicesQuery(last) !== saved.current) {
      void saving.current.then(() => putChoices(api, last, true));
    }
  }, [api]);

  const words = answer?.ok ? answer.words : null;
  const poster = answer?.ok ? answer.poster : null;
  const offer = answer?.ok ? answer.offer ?? null : null;
  const picture = useKitPicture(pictureWords);
  const identity = answer ? (answer.ok ? answer.words.identity : answer.identity) : null;

  async function downloadPoster() {
    if (!words || busy) return;
    setBusy('poster');
    setError(null);
    try {
      // The choices as ticked travel with the download (build finding 1): it prints what the preview shows.
      const res = await fetch(`${api}${sep}${choices ? `${posterChoicesQuery(choices)}&` : ''}format=pdf`);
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
    if (!pictureWords || !picture.png || busy) return;
    setBusy('picture');
    try {
      // dot-join-ok: the share sheet's title line, two items (as shipped)
      await shareScoreImage(picture.png.blob, kitPictureFileName(pictureWords), `${pictureWords.headline} · ${pictureWords.identity}`);
    } finally {
      setBusy(null);
    }
  }

  const posterPane = (
    <>
      <div className={`${own.posterFrame}${words ? '' : ` ${own.greyed}`}`}>
        {words && poster ? <PosterPreview words={words} plan={poster} /> : <div className={own.blank} aria-hidden />}
      </div>
      <button type="button" className="btn btn-lime" disabled={!words || !!busy} onClick={() => void downloadPoster()}>
        {busy === 'poster' ? W.downloading : W.download}
      </button>
    </>
  );
  const picturePane = (
    <>
      <div className={`${own.pictureFrame}${words ? '' : ` ${own.greyed}`}`}>
        {pictureWords && picture.png ? (
          // eslint-disable-next-line @next/next/no-img-element -- a picture made in this browser (blob:), not a served asset
          <img className={own.picture} src={picture.png.url} width={KIT_PICTURE.width} height={KIT_PICTURE.height}
            alt={`${pictureWords.headline}, ${pictureWords.identity}, ${pictureWords.clubName}`} />
        ) : words ? (
          <p className={own.waiting} role="status">{picture.failed ? W.failed : W.making}</p>
        ) : <div className={own.blank} aria-hidden />}
      </div>
      <button type="button" className="btn btn-outline" disabled={!words || !picture.png || !!busy} onClick={() => void savePicture()}>
        {W.save}
      </button>
    </>
  );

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
      ) : words && offer && choices ? (
        <>
          <div className={own.switchRow}>
            <ViewSwitch label={W.show} value={view} onChange={setView} fill
              views={[{ id: 'poster', label: W.viewPoster }, { id: 'picture', label: W.viewPicture }]} />
          </div>
          <div className={own.work} data-view={view}>
            <PosterChoicesColumn offer={offer} choices={choices} onChange={setChoices} off={view === 'picture'} />
            <section id="kit-paper" className={own.paper} aria-label={view === 'poster' ? W.posterHead : W.pictureHead}>
              {view === 'poster' ? (
                <>
                  {posterPane}
                  <GaveWay plan={poster} summary={words.divisions?.summary ?? ''} />
                  <a href="#kit-choices" className={`${own.jump} ${own.jumpBack}`} onClick={jumpTo('kit-choices')}>{W.backToChoices}</a>
                </>
              ) : (
                <>
                  {picturePane}
                  <p className={own.paperNote}>{W.pictureNote}</p>
                </>
              )}
            </section>
          </div>
          {error && <p className={own.reason} role="alert">{error}</p>}
          {failedSave !== null && failedSave === posterChoicesQuery(choices) && <p className={own.reason} role="alert">{W.saveFailed}</p>}
        </>
      ) : (
        <>
          {refused && <p className={own.reason} role="alert">{refused}</p>}
          <div className={own.panes}>
            <section className={own.pane} aria-labelledby="kit-poster-head">
              <h3 id="kit-poster-head" className={own.paneHead}>{W.posterHead}</h3>
              {posterPane}
            </section>
            <section className={`${own.pane} ${own.picturePane}`} aria-labelledby="kit-picture-head">
              <h3 id="kit-picture-head" className={own.paneHead}>{W.pictureHead}</h3>
              {picturePane}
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

/** The handout's phone jumps: scroll the window to the other half without touching the page's address. */
function jumpTo(id: string) {
  return (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ block: 'start' });
  };
}

/**
 * The choices (the coach's Preview development handout's column, set straight into the window). Only what the season page
 * shows has a row (build finding 2); the early bird and the sponsors keep a grey row when there are none, as the handout
 * shows an empty section.
 */
function PosterChoicesColumn({ offer, choices, onChange, off }: {
  offer: PosterChoicesOffer;
  choices: PosterChoices;
  onChange: (c: PosterChoices) => void;
  /** On Picture: greyed, and said why. */
  off: boolean;
}) {
  const tick = (key: Exclude<keyof PosterChoices, 'ownLine'>, label: string, meta: ReactNode, clamp = false) => (
    <label className={own.choice}>
      <input type="checkbox" checked={choices[key]} onChange={e => onChange({ ...choices, [key]: e.target.checked })} />
      <span className={own.choiceText}>{label}<span className={`${own.choiceMeta}${clamp ? ` ${own.clamp}` : ''}`}>{meta}</span></span>
    </label>
  );
  const ghost = (line: string) => (
    <p className={own.ghostLine}><span className={own.ghostBox} aria-hidden />{line}</p>
  );
  return (
    <section id="kit-choices" className={`${own.choose}${off ? ` ${own.chooseOff}` : ''}`} aria-labelledby="kit-choose-head">
      <div>
        <div className={own.chooseHead}>
          <h3 id="kit-choose-head" className={own.chooseTitle}>{W.chooseTitle}</h3>
          <a href="#kit-paper" className={own.jump} onClick={jumpTo('kit-paper')}>{W.seePoster}</a>
        </div>
        {off && <p className={own.offNote}>{W.posterOnly}</p>}
        <p className={own.chooseSub}>{W.chooseSub(offer.always)}</p>
      </div>
      <fieldset className={own.group} disabled={off}>
        <legend>{W.fromPage}</legend>
        {offer.price && tick('price', W.price, offer.price)}
        {offer.dates && tick('dates', W.dates, offer.dates)}
        {offer.divisions && tick('divisions', W.divisions, offer.divisions)}
        {offer.description && tick('description', W.description, offer.description, true)}
        {offer.earlyBird ? tick('earlyBird', W.earlyBird, offer.earlyBird) : ghost(W.noEarlyBird)}
      </fieldset>
      <div className={own.ownLine}>
        <label htmlFor="kit-own-line" className={own.ownLabel}>{W.ownLabel}</label>
        {/* The club's own words: printed as typed, never checked, filtered or refused (owner 2026-12-18). One line on paper,
            so Enter adds nothing. */}
        <textarea id="kit-own-line" rows={2} maxLength={OWN_LINE_MAX} disabled={off} placeholder={W.ownPlaceholder}
          value={choices.ownLine}
          onChange={e => onChange({ ...choices, ownLine: ownLineOf(e.target.value) })}
          onKeyDown={e => { if (e.key === 'Enter') e.preventDefault(); }}
          aria-describedby="kit-own-count" />
        <div className={own.count} id="kit-own-count">
          <span>{W.ownHint}</span><span>{choices.ownLine.length} / {OWN_LINE_MAX}</span>
        </div>
      </div>
      <fieldset className={own.group} disabled={off}>
        <legend>{W.atFoot}</legend>
        {offer.sponsors.length > 0 ? tick('sponsors', W.sponsors, W.sponsorsMeta(offer.sponsors)) : ghost(W.noSponsors)}
      </fieldset>
      <p className={own.boundary}>{W.boundary}</p>
    </section>
  );
}

/** Under the preview: what gave way to fit everything, in one sentence (ask 2), and a warning tone once a floor is crossed. */
function GaveWay({ plan, summary }: { plan: SharePosterPlan | null; summary: string }) {
  const sentence = posterGaveSentence(plan?.gave, summary);
  return (
    <p className={`${own.paperNote}${plan?.gave?.belowFloor ? ` ${own.paperWarn}` : ''}`} role="status" aria-live="polite">
      {sentence}
    </p>
  );
}

/** Keep the choices with the season: true when saved. `closing` lets the save finish after the window has gone. */
function putChoices(api: string, choices: PosterChoices, closing = false): Promise<boolean> {
  return fetch(api, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(choices), keepalive: closing,
  }).then(res => res.ok, () => false);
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
