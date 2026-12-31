'use client';

import { useState } from 'react';
import kit from '@/components/public/ClubKit.module.css';
import formKit from '@/components/public/ClubForm.module.css';
import styles from './register.module.css';
import { PhotoQuestionField, type PhotoPick } from '@/components/public/PhotoQuestionCard';
import { PHOTO_YOUR_SIGNUP as P, campPhotoSavedLine, photoSavedLine } from '@/lib/club-photo-words';
import { YOUR_SIGNUP_FORM_WORDS as Y } from '@/lib/club-form-family-words';
import { clubDay } from '@/lib/league-registration-state';
import type { YourSignupPhotos as PhotosView } from '@/lib/club-photo-answers';

/** What the server read (`yourSignupPhotos` in the answers module), one child. */
type Child = PhotosView['children'][number];

/**
 * YOUR SIGN-UP'S PHOTOS BLOCK (Club Website Stage 3, Session 3C; drawing tab 4). One row per child still on the sign-up:
 * "Yes · you answered Nov 27" with Change, or "No answer yet, so it counts as No" with Answer — a family who signed up
 * before the question existed answers here, and we send them nothing (W5). It stays changeable after the teams are made,
 * when every other answer locks, for as long as the page works (P4). The editor shows the same fixed words
 * again (c2); Save needs a pick, so a stored answer is changed, never cleared (a No counts the same as a blank), and an
 * unchanged pick saves nothing (a club-recorded written answer is never re-stamped as the family's).
 * A camp's Your sign-up shows the same block (Board Ready Stage 7, owner 2026-12-30): `photos.about` says which words, `send` where a
 * pick goes (the row's child and answer are added to its body).
 */
type Send = { url: string; body: Record<string, string> };

export default function YourSignupPhotos({ photos, send, club }: { photos: PhotosView; send: Send; club: string }) {
  // What this page saved, laid over what the server read: a refresh from the page's other editors (a child declined,
  // say) still shows, and a saved answer still stands until the next read carries it.
  const [saved, setSaved] = useState<Record<string, Child>>({});
  const children = photos.children.map(c => saved[c.child] ?? c);
  return (
    <div>
      <p style={{ margin: '0 0 0.5rem', fontWeight: 600, color: 'var(--club-text)' }}>{P.heading}</p>
      <ul className={kit.list} style={{ listStyle: 'none', margin: 0, padding: 0 }} aria-label={P.heading}>
        {children.map((c, i) => (
          <PhotoRow key={c.child} first={i === 0} c={c} about={photos.about} email={photos.email} send={send} club={club}
            onSaved={next => setSaved(s => ({ ...s, [c.child]: next }))} />
        ))}
      </ul>
      <p className={styles.fitDim}>{'camp' in photos.about ? P.windowCamp : P.window}</p>
    </div>
  );
}

function PhotoRow({ first, c, about, email, send, club, onSaved }: {
  first: boolean; c: Child; about: PhotosView['about']; email: string; send: Send; club: string; onSaved: (c: Child) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [pick, setPick] = useState<PhotoPick>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const line = c.answer && c.on
    ? (c.by === 'club' ? P.recorded(c.answer, clubDay(c.on)) : P.answered(c.answer, clubDay(c.on)))
    : P.blank;
  const start = () => { setPick(c.answer); setFailed(null); setJustSaved(false); setEditing(true); };
  const save = async () => {
    if (!pick) { setFailed(P.pickOne); return; }
    setSaving(true);
    setFailed(null);
    try {
      const res = await fetch(send.url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...send.body, child: c.child, answer: pick }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setFailed(typeof data.error === 'string' ? data.error : P.failed); return; }
      onSaved({ ...c, answer: data.answer, by: 'family', on: data.on });
      setEditing(false);
      setJustSaved(true);
    } catch { setFailed(P.failed); } finally { setSaving(false); }
  };

  return (
    <li style={{ padding: '12px 16px', borderTop: first ? 0 : '1px solid var(--club-line)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', minHeight: '32px' }}>
        <div>
          <strong style={{ color: 'var(--club-text)' }}>{c.name}</strong>
          <p className={styles.fitDim} style={{ marginTop: 0 }}>{line}</p>
        </div>
        {!editing && <button type="button" className={styles.linkButton} onClick={start}>{c.answer ? Y.change : P.answer}</button>}
      </div>
      {justSaved && c.answer && !editing && <p className={styles.fitDim} role="status">{'camp' in about ? campPhotoSavedLine(club, c.name, about.camp, c.answer, email) : photoSavedLine(club, c.name, about.season, c.answer, email)}</p>}
      {editing && (
        <div className={styles.clubBlock}>
          <PhotoQuestionField club={club} name={`ys-photo-${c.child}`} bodyUnder clearable={false}
            q={{ key: c.child, value: pick, door: 'camp' in about ? { kind: 'camp', child: c.name, camp: about.camp } : { kind: 'season', child: c.name, season: about.season } }}
            onChange={v => { setPick(v); setFailed(null); }} />
          {failed && <div className={formKit.globalError} role="alert">{failed}</div>}
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <button type="button" className={`${kit.btn} ${kit.btnPrimary}`} disabled={saving || !pick || pick === c.answer} onClick={save}>{saving ? Y.saving : Y.save}</button>
            <button type="button" className={styles.linkButton} onClick={() => setEditing(false)}>{Y.cancel}</button>
          </div>
        </div>
      )}
    </li>
  );
}
