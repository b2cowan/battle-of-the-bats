'use client';
/**
 * RECORD WHAT A CAMP CHILD'S GUARDIAN WROTE ABOUT PHOTOS (owner 2026-12-30, answer 2). The rep teams' "Record a written answer" window
 * (ClubPhotoAnswers.tsx) for a camp: who gave it and the date are required, neither answer is picked to start, and the tick says the club
 * keeps the writing. Anyone who opens Events records a No; a Yes needs an owner or admin (the server refuses it too). It opens in the
 * sign-up window's place.
 */
import { useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import { FormError } from '../money/MoneyKit';
import WrittenFromFields from '../photos/WrittenFromFields';
import { useOrg } from '@/lib/org-context';
import { orgTimeZone, tournamentToday } from '@/lib/timezone';
import { CAMP_PHOTO_WORDS as C, CLUB_PHOTO_WORDS as W } from '@/lib/club-photo-words';
import type { CampPhotoLine } from '@/lib/club-camp-signup';
import { sendCampPhoto } from './campApi';
import CampPhotoSaid from './CampPhotoSaid';
import css from './CampSignups.module.css';

export default function CampPhotoRecordWindow({ slug, eventId, signupId, campName, child, photo, mayYes, onClose, onDone }: {
  slug: string; eventId: string; signupId: string; campName: string;
  child: { id: string; firstName: string; lastName: string }; photo: CampPhotoLine;
  /** This reader may record a Yes. */
  mayYes: boolean;
  onClose: () => void; onDone: (said: string) => void;
}) {
  const { currentOrg } = useOrg();
  const first = child.firstName;
  const change = photo.answer !== null;
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [on, setOn] = useState(tournamentToday(undefined, orgTimeZone(currentOrg)));
  const [tick, setTick] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const missing = [...(answer ? [] : [W.missingAnswer]), ...(name.trim() ? [] : [W.missingName])];
  const ready = missing.length === 0 && tick;

  async function save() {
    if (!ready || !answer) return;
    setBusy(true); setError(null);
    const r = await sendCampPhoto(slug, eventId, signupId, { child: child.id, answer, name, email, on, tick: true });
    setBusy(false);
    if (r.ok) onDone(C.recorded(first, answer)); else setError(r.error);
  }

  return (
    <KitDialog kind="form" title={change ? W.changeTitle : W.recordTitle} identity={C.sub(`${first} ${child.lastName}`, campName)} onClose={onClose} busy={busy}
      dirty={!!answer || !!name || !!email || tick}
      footerStart={missing.length > 0 ? <span>{W.missing(missing)}</span> : undefined}
      footer={(
        <>
          <DialogCancel>{W.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy || !ready} onClick={() => void save()}>{change ? W.recordChange : W.record}</button>
        </>
      )}>
      <FormError>{error}</FormError>
      <div className={ck.field}>
        <span className={ck.label}>{C.onFile}</span>
        <CampPhotoSaid photo={photo} />
      </div>
      <p className={ck.hint}>{change ? W.changeUse(first) : W.recordUse}</p>
      <fieldset className={`${css.ticks} ${css.choices}`}>
        <legend className={ck.label}>{change ? W.newAnswer : C.answerFor}</legend>
        <label className={`${css.tick} ${mayYes ? '' : css.tickOff}`}>
          <input type="radio" name="camp-photo-answer" disabled={!mayYes} checked={answer === 'yes'} onChange={() => setAnswer('yes')} />
          <span>{W.yesLine(currentOrg?.name ?? '', first)}{!mayYes && <span className={css.tickSub}>{C.yesNeedsAdmin}</span>}</span>
        </label>
        <label className={css.tick}>
          <input type="radio" name="camp-photo-answer" checked={answer === 'no'} onChange={() => setAnswer('no')} />
          <span>{W.noLine}</span>
        </label>
      </fieldset>
      <WrittenFromFields idPrefix="camp-photo" emailHint={W.emailHint} name={name} onName={setName} email={email} onEmail={setEmail} on={on} onDate={setOn} />
      <label className={css.tick}>
        <input type="checkbox" checked={tick} onChange={e => setTick(e.target.checked)} />
        <span>{change ? W.changeTick(first) : W.recordTick(first)}<span className={css.tickSub}>{C.tickSmall}</span></span>
      </label>
    </KitDialog>
  );
}
