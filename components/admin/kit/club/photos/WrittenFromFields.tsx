'use client';
/**
 * WHERE A WRITTEN ANSWER CAME FROM — the three fields both written-record windows ask (a player's on Answers, and the written No
 * for a player not listed): who gave it, their email if they wrote by email, and the date. One copy, so a change to what the
 * club must record is made once. Each window keeps its own email hint and its own tick.
 */
import DateInput from '@/components/shared/DateInput';
import { tournamentToday } from '@/lib/timezone';
import { CLUB_PHOTO_WORDS as W } from '@/lib/club-photo-words';
import ck from '../ClubKit.module.css';

/** The refusal's line, from the route's code. */
export const writtenError = (code: unknown): string =>
  (code === 'bad_email' ? W.emailBad : code === 'bad_date' ? W.dateBad : W.failed);

export default function WrittenFromFields({ idPrefix, emailHint, name, onName, email, onEmail, on, onDate }: {
  /** Distinct per window: the fields' ids. */
  idPrefix: string; emailHint: string;
  name: string; onName: (v: string) => void; email: string; onEmail: (v: string) => void; on: string; onDate: (v: string) => void;
}) {
  return (
    <>
      <div className={ck.field}>
        <label className={ck.label} htmlFor={`${idPrefix}-who`}>{W.whoGave}</label>
        <input id={`${idPrefix}-who`} className={ck.input} value={name} maxLength={200} placeholder={W.whoGavePlaceholder} onChange={e => onName(e.target.value)} />
        <p className={ck.hint}>{W.whoGaveHint}</p>
      </div>
      <div className={ck.field}>
        <label className={ck.label} htmlFor={`${idPrefix}-email`}>{W.email}</label>
        <input id={`${idPrefix}-email`} className={ck.input} type="email" inputMode="email" value={email} maxLength={320} placeholder="name@example.com" onChange={e => onEmail(e.target.value)} />
        <p className={ck.hint}>{emailHint}</p>
      </div>
      <div className={ck.field}>
        <span className={ck.label} id={`${idPrefix}-on-label`}>{W.dateLabel}</span>
        <DateInput className={ck.input} value={on} max={tournamentToday()} aria-labelledby={`${idPrefix}-on-label`} onChange={v => onDate(v || tournamentToday())} />
      </div>
    </>
  );
}
