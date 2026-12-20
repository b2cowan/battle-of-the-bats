'use client';
/**
 * ONE CAMP SIGN-UP, OPENED (Board Ready Stage 7 Session 3, second half; the child's name on Sign-ups; not drawn: house league's
 * record window, read only). The guardian (name, email, phone, the guardian line's tick), each child on the sign-up ("10 this
 * year"), and the answers to the club's questions. A health answer only for staff who may read it: the server leaves it out
 * otherwise, and the window says so. The row's own presses sit in the foot.
 */
import { useEffect, useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import { LoadFailed, PageLoading, RepChip } from '../RepKit';
import { formatStoredDate } from '@/lib/timezone';
import { CAMP_SIGNUP_WORDS as W, type CampAdminRow, type CampRecord, type CampRecordAnswer, type CampRowAct } from '@/lib/club-camp-signup';
import { readCampRecordOnce } from './campApi';
import css from './CampSignups.module.css';

export default function CampRecordWindow({ slug, row, sessionName, acts, actLabel, onAct, onClose }: {
  slug: string; row: CampAdminRow; sessionName: string;
  acts: readonly CampRowAct[]; actLabel: (a: CampRowAct) => string; onAct: (a: CampRowAct) => void; onClose: () => void;
}) {
  const R = W.record;
  const [read, setRead] = useState<{ record: CampRecord; health: boolean } | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    void readCampRecordOnce(slug, row.eventId, row.signup.id).then(r => {
      if (!live) return;
      if (r) setRead(r); else setFailed(true);
    });
    return () => { live = false; };
  }, [slug, row.eventId, row.signup.id, tries]);

  const answers = (list: readonly CampRecordAnswer[]) => list.length === 0 ? <p className={ck.hint}>{R.noAnswers}</p> : (
    <ul className={css.answers}>
      {list.map((a, i) => (
        <li key={i}>
          <span className={css.answerQ}>{a.label} {a.health && <RepChip tone="info">{R.health}</RepChip>}</span>
          <span className={css.answerA}>{a.text}</span>
        </li>
      ))}
    </ul>
  );
  const r = read?.record;
  return (
    <KitDialog kind="form" size="medium" record title={`${row.child.firstName} ${row.child.lastName}`} eyebrow={sessionName} onClose={onClose}
      footer={(
        <>
          <DialogCancel>{R.close}</DialogCancel>
          {acts.map(a => <button key={a} type="button" className="btn btn-outline" onClick={() => onAct(a)}>{actLabel(a)}</button>)}
        </>
      )}>
      {failed && !r && <LoadFailed title={R.loadFailed} onRetry={() => { setFailed(false); setTries(n => n + 1); }} />}
      {!failed && !r && <PageLoading label={R.loading} />}
      {r && (
        <>
          <h3 className={css.formSection}>{R.guardian}</h3>
          <dl className={css.facts}>
            <dt>{R.guardian}</dt><dd>{r.name}</dd>
            <dt>{R.email}</dt><dd>{r.email}</dd>
            <dt>{R.phone}</dt><dd>{r.phone ?? R.noPhone}</dd>
            <dt>{R.reference}</dt><dd>{r.ref}</dd>
            <dt>{R.guardianLine}</dt><dd>{r.guardianAt ? R.guardianTicked(formatStoredDate(r.guardianAt)) : R.byHand}</dd>
          </dl>
          {r.children.map(c => (
            <div key={c.id}>
              <h3 className={css.formSection}>{`${c.firstName} ${c.lastName}`}</h3>
              <p className={ck.hint}>{c.byHand ? W.list.byHand(c.age) : c.age}</p>
              {c.withdrawn ? <p className={ck.hint}>{R.withdrawn}</p> : answers(c.answers)}
            </div>
          ))}
          {r.once.length > 0 && (
            <>
              <h3 className={css.formSection}>{R.once}</h3>
              {answers(r.once)}
            </>
          )}
          {!read!.health && <p className={ck.hint}>{R.healthHidden}</p>}
        </>
      )}
    </KitDialog>
  );
}
