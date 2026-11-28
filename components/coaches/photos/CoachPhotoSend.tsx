'use client';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import QuestionShell, { QuestionCancel } from '@/components/coaches/QuestionShell';
import {
  COACH_PHOTO_WORDS as W, PHOTO_NO_GAME, PHOTO_SEND_MAX, PHOTO_SEND_MAX_BYTES, PHOTO_SENDER_TICK, photoEventDate,
} from '@/lib/club-photo-words';
import type { PhotoFromOption } from '@/lib/club-photos-coach';
import { forgetTeamPhotoShelf } from './useTeamPhotoShelf';
import coach from '@/app/[orgSlug]/coaches/coaches.module.css';
import css from './CoachPhotos.module.css';

/**
 * THE COACH'S SEND (Club Website Stage 3, Session 3D; drawing tab 5, tab 10's states). Three doors open it — the team's
 * Photos page, a game's "On this event" row, a tournament record's header — and every one opens STRAIGHT INTO THE PHONE'S
 * PHOTOS (the hidden picker, tapped from the door's own press), then the window with the picks and the event filled in:
 * tap, pick, tick, send.
 *
 * One photo per request (the server's request limit, and what makes "Sending 3 of 4…" true); a part failure keeps what
 * arrived and "Try again" sends only the rest; a full shelf keeps the picks (S4). The browser draws each photo at the web
 * size the club keeps before it goes (5–8 times fewer bytes over a field's signal), when it can read it; the server re-saves
 * every photo anyway (no location data, one web size, an iPhone photo read). Nothing is emailed and nothing is public:
 * "Sending publishes nothing".
 */

/** `key` is the photo's own id, sent with it and kept across Try again: one that arrived but whose answer was lost is
 *  answered "sent" again by the server, never stored twice. */
type Item = { key: string; file: File; url: string; status: 'ready' | 'unreadable' };
type Outcome = { kind: 'part'; ok: number } | { kind: 'full' } | { kind: 'error'; text: string } | null;

const NO_GAME_OPTION: PhotoFromOption = { value: 'none', kind: 'none', label: PHOTO_NO_GAME, opponent: null, on: null, endOn: null };
/** The long side the club keeps (lib/club-photos.ts PHOTO_BOX): drawing larger in the browser only sends bytes it drops. */
const SEND_EDGE = 2560;

/** The photo drawn at the club's web size (the phone's turn applied by the browser), or the file itself when this browser
 *  can't read it (a HEIC on a computer: the server reads it), when it is already that small, or when the copy isn't smaller. */
async function fitForSending(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, SEND_EDGE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= PHOTO_SEND_MAX_BYTES) { bitmap.close(); return file; }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.88));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

/** "vs Whitecliff · Wed, Nov 25" / "Fall Classic · Nov 14–15" / "No game", for the From list. */
function fromText(o: PhotoFromOption): string {
  if (o.kind === 'none') return PHOTO_NO_GAME;
  // dot-join-ok: one choice in a select, two items at most, as tab 5 draws it ("vs Whitecliff · Wed, Nov 25").
  return [o.kind === 'game' && o.opponent ? `vs ${o.opponent}` : o.label, photoEventDate(o.kind, o.on, o.endOn)].filter(Boolean).join(' · ');
}

/** The window's sub-line: "U13 Ospreys, Wed, Nov 25". */
function fromSub(team: string, o: PhotoFromOption | undefined): string {
  const date = o && o.kind !== 'none' ? photoEventDate(o.kind, o.on, o.endOn) : null;
  return date ? `${team}, ${date}` : team;
}

export function useCoachPhotoSend({
  orgSlug, teamId, teamName, club, opened, onSent, raised = false,
}: {
  orgSlug: string;
  teamId: string;
  teamName: string;
  club: string;
  /** The door the window opens from: a game's id, or a tournament entry's id. */
  opened?: { game?: string; trip?: string };
  onSent?: () => void;
  /** Opened from inside another window (a game's sheet): the send window stands over it. */
  raised?: boolean;
}): { pick: () => void; element: ReactNode } {
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [options, setOptions] = useState<PhotoFromOption[] | null>(null);
  const [from, setFrom] = useState('none');
  const [ticked, setTicked] = useState(false);
  const [sending, setSending] = useState<{ at: number; of: number } | null>(null);
  const [outcome, setOutcome] = useState<Outcome>(null);
  /** Photos that reached the club in this window, across every Try again. */
  const [arrived, setArrived] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const base = `/api/coaches/${orgSlug}/teams/${teamId}/photos`;

  const pick = useCallback(() => inputRef.current?.click(), []);

  // The From list, read when the window opens; the door's own game or tournament comes back picked.
  useEffect(() => {
    if (!open || options) return;
    const q = new URLSearchParams();
    if (opened?.game) q.set('game', opened.game);
    if (opened?.trip) q.set('trip', opened.trip);
    let live = true;
    void fetch(`${base}/from${q.size ? `?${q}` : ''}`)
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((data: { options: PhotoFromOption[]; picked: string } | null) => {
        if (!live) return;
        setOptions(data?.options ?? [NO_GAME_OPTION]);
        if (data) setFrom(data.picked);
      });
    return () => { live = false; };
  }, [open, options, base, opened?.game, opened?.trip]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  function addFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    const picked = [...list];
    const next: string[] = [];
    const images = picked.filter(f => !f.type.startsWith('video/'));
    if (images.length < picked.length) next.push(W.video);
    const room = Math.max(0, PHOTO_SEND_MAX - items.length);
    if (images.length > room) next.push(W.tooMany);
    const added = images.slice(0, room).map(file => ({ key: crypto.randomUUID(), file, url: URL.createObjectURL(file), status: 'ready' as const }));
    setItems([...items, ...added]);
    setNotes(next);
    setOutcome(null);
    setOpen(true);
  }

  function removeItem(key: string) {
    setItems(current => {
      const gone = current.find(i => i.key === key);
      if (gone) URL.revokeObjectURL(gone.url);
      return current.filter(i => i.key !== key);
    });
  }

  /** Back to nothing picked: on Cancel, and after a send that all arrived. */
  function reset() {
    for (const i of items) URL.revokeObjectURL(i.url);
    setItems([]); setNotes([]); setOutcome(null); setArrived(0); setTicked(false); setOpen(false); setOptions(null); setFrom('none');
  }

  const ready = items.filter(i => i.status === 'ready');
  const unreadableItems = items.filter(i => i.status === 'unreadable');

  async function send() {
    if (!ticked || ready.length === 0 || sending) return;
    const batch = ready;
    const sent = new Set<string>();
    const unreadable = new Set<string>();
    let stop: Outcome = null;
    for (let i = 0; i < batch.length && !stop; i += 1) {
      setSending({ at: i + 1, of: batch.length });
      const body = new FormData();
      body.append('file', await fitForSending(batch[i].file), 'photo');
      body.append('from', from);
      body.append('tick', 'yes');
      body.append('remaining', String(batch.length - i));
      body.append('key', batch[i].key);
      try {
        const res = await fetch(base, { method: 'POST', body });
        if (res.ok) { sent.add(batch[i].key); continue; }
        const data = await res.json().catch(() => ({})) as { code?: string; error?: string };
        if (data.code === 'unreadable' || data.code === 'video') unreadable.add(batch[i].key);
        else if (data.code === 'full') stop = { kind: 'full' };
        // Anything else the server refuses (signed out, the season closed, sending turned off, the game gone) will refuse
        // every photo after it too: stop and say why, rather than sending the rest into the same answer.
        else if (res.status === 401) stop = { kind: 'error', text: W.signedOut };
        else if (res.status < 500) stop = { kind: 'error', text: res.status === 403 && data.error ? data.error : W.closed };
      } catch {
        // A dropped signal: the photo stays picked, and Try again sends it (the server answers "sent" if it had arrived).
      }
    }
    setSending(null);
    const total = arrived + sent.size;
    if (sent.size > 0) { forgetTeamPhotoShelf(orgSlug, teamId); onSent?.(); }
    const failed = batch.length - sent.size - unreadable.size;
    if (!stop && failed === 0 && unreadable.size === 0) {
      setToast(W.sent(total, club));
      reset();
      return;
    }
    setArrived(total);
    // What arrived leaves the window; what can't be read stays, marked, and is not sent again.
    for (const i of items) if (sent.has(i.key)) URL.revokeObjectURL(i.url);
    setItems(current => current
      .filter(i => !sent.has(i.key))
      .map(i => (unreadable.has(i.key) ? { ...i, status: 'unreadable' as const } : i)));
    setNotes([]);
    setOutcome(stop ?? (failed > 0 ? { kind: 'part', ok: total } : null));
  }

  const option = options?.find(o => o.value === from);
  const title = W.windowTitle(option && option.kind !== 'none' ? option.label : null);

  const element = (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={e => { addFiles(e.target.files); e.target.value = ''; }}
      />
      <QuestionShell
        open={open}
        onClose={() => { if (!sending) reset(); }}
        busy={!!sending}
        raised={raised}
        ariaLabel={title}
        eyebrow={W.windowEyebrow}
        title={title}
        subtitle={fromSub(teamName, option)}
        footerStart={<span className={css.footHint}>{W.footHint(club)}</span>}
        footer={(
          <>
            <QuestionCancel className={coach.btnSecondary}>{W.cancel}</QuestionCancel>
            <button type="button" className={coach.btnPrimary} onClick={() => { void send(); }} disabled={!!sending || !ticked || ready.length === 0}>
              {outcome?.kind === 'part' || outcome?.kind === 'full' ? W.tryAgain : W.send(ready.length)}
            </button>
          </>
        )}
      >
        {sending ? (
          <div className={css.sending} role="status" aria-live="polite">
            <p className={css.sendingLine}>{W.sending(sending.at, sending.of)}</p>
            <div className={css.bar} aria-hidden><span style={{ width: `${Math.round(((sending.at - 1) / sending.of) * 100)}%` }} /></div>
            <p className={coach.formHint}>{W.sendingHint}</p>
          </div>
        ) : (
          <>
            {outcome?.kind === 'part' && (
              <div className={css.callout} role="alert">
                {/* The photos still picked are the ones that didn't arrive. */}
                <p>{W.partFailed(outcome.ok, outcome.ok + ready.length)}</p>
                <p className={coach.formHint}>{W.tryAgainHint(ready.length, outcome.ok)}</p>
              </div>
            )}
            {outcome?.kind === 'full' && <div className={css.callout} role="alert"><p>{W.full(club)}</p></div>}
            {outcome?.kind === 'error' && <div className={css.callout} role="alert"><p>{outcome.text}</p></div>}
            {unreadableItems.map(i => (
              <div key={i.key} className={css.callout} role="alert"><p>{W.unreadable(i.file.name || 'This photo')}</p></div>
            ))}
            <ul className={css.thumbs}>
              {items.map(i => (
                <li key={i.key} className={css.thumb} data-unreadable={i.status === 'unreadable' || undefined}>
                  {/* A picked file shown from the phone itself; nothing is uploaded until Send. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={i.url} alt="" decoding="async" onError={e => { (e.currentTarget as HTMLImageElement).style.visibility = 'hidden'; }} />
                  {i.status === 'unreadable' && <span className={css.thumbName}>{i.file.name}</span>}
                  <button type="button" className={css.thumbRemove} aria-label={W.remove} onClick={() => removeItem(i.key)}>
                    <X size={16} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            {items.length < PHOTO_SEND_MAX && (
              <button type="button" className={`${coach.btnSecondary} ${css.addMore}`} onClick={pick}>{W.addMore}</button>
            )}
            <p className={coach.formHint}>{W.addHint}</p>
            {notes.map(n => <p key={n} className={coach.formHint} role="status">{n}</p>)}
            <div className={`${coach.field} ${css.from}`}>
              <label className={coach.label} htmlFor={`photo-from-${teamId}`}>{W.fromLabel}</label>
              <select id={`photo-from-${teamId}`} className={coach.input} value={from} onChange={e => setFrom(e.target.value)} disabled={!options}>
                {(options ?? [NO_GAME_OPTION]).map(o => <option key={o.value} value={o.value}>{fromText(o)}</option>)}
              </select>
              <p className={coach.formHint}>{W.fromHint}</p>
            </div>
            <label className={`${coach.formCheck} ${css.tick}`}>
              <input type="checkbox" checked={ticked} onChange={e => setTicked(e.target.checked)} />
              <span>{PHOTO_SENDER_TICK}</span>
            </label>
          </>
        )}
      </QuestionShell>
      {toast && <div className={css.toast} role="status" aria-live="polite">{toast}</div>}
    </>
  );

  return { pick, element };
}
