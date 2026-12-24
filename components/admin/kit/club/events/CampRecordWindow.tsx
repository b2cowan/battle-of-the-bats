'use client';
/**
 * ONE CAMP SIGN-UP, OPENED (Board Ready Stage 7 Session 3, second half; the child's name on Sign-ups; not drawn: house league's
 * record window, read only). The guardian (name, email, phone, the guardian line's tick), each child on the sign-up ("10 this
 * year"), and the answers to the club's questions, a file answer opening as a one-hour download. A health answer only for staff
 * who may read it: the server leaves it out otherwise, and the window says so.
 *
 * THE FOOT HOLDS THE DECISION, "MORE" THE REST (owner 2026-12-21: six equal buttons in two rows was clutter). At the right the
 * row's next step (lime) with Decline beside it, or an offer's two answers; at the left the rarer presses, in a More menu when
 * there are two or more. No Close (the × and ← close). Where only a rare press is left (a session started or cancelled) it ends
 * the body instead of taking a foot row of its own.
 *
 * Session 4: the sign-up's money sits under the guardian (CampMoneyBlock), read by itself. Undo and Mark refunded open in this
 * window's place; Mark received, Refund and the answer to a request are the row's presses, in the foot.
 */
import { Fragment, useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import { CoachToolbarMenu, CoachToolbarMenuItem } from '@/components/coaches/CoachToolbarMenu';
import KitDialog from '../KitDialog';
import ck from '../ClubKit.module.css';
import { LoadFailed, PageLoading, RecordAction, repKit } from '../RepKit';
import { formatStoredDate } from '@/lib/timezone';
import { CAMP_SIGNUP_WORDS as W, type CampAdminRow, type CampRecord, type CampRecordAnswer, type CampRowAct } from '@/lib/club-camp-signup';
import { openCampAnswerFile, readCampRecordOnce, useCampMoney } from './campApi';
import CampMoneyBlock from './CampMoneyBlock';
import { CampMarkRefunded, CampUndoReceived } from './CampMoneyWindows';
import type { CampClubPayment, CampClubRefundPart } from '@/lib/club-camp-money';
import { STAFF_FORM_WORDS as FW } from '@/lib/club-form-staff-words';
import { sizeLine } from '@/lib/club-form-signup';
import css from './CampSignups.module.css';
import { displayPhone } from '@/lib/phone-format';
import { STAFF_WORDS as SW } from '@/lib/club-camp-staff-words';

/** The presses shown as buttons at the foot's right, in this order, ahead of the row's own next step. */
const BESIDE: readonly CampRowAct[] = ['decline', 'take_back', 'more_time'];

/** A file answer: the file's name opens it. */
function FileAnswer({ file, open }: { file: NonNullable<CampRecordAnswer['file']>; open: (fileId: string) => Promise<void> }) {
  const [opening, setOpening] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <>
      <span className={css.fileLine}>
        <button type="button" className={`${ck.link} ${css.file}`} disabled={opening} aria-label={FW.fileOpenName(file.name)}
          onClick={async () => { setOpening(true); setFailed(false); try { await open(file.id); } catch { setFailed(true); } setOpening(false); }}>
          {opening ? FW.fileOpening : `${file.name} ↗`}
        </button>
        <span className={css.fileSize}>{sizeLine(file.size)}</span>
      </span>
      {failed && <span className={repKit.formError} role="alert">{FW.fileFailed}</span>}
    </>
  );
}

export default function CampRecordWindow({ slug, row, sessionName, acts, actLabel, onAct, onClose, onMoney }: {
  slug: string; row: CampAdminRow; sessionName: string;
  acts: { primary: CampRowAct | null; menu: readonly CampRowAct[] };
  actLabel: (a: CampRowAct) => string; onAct: (a: CampRowAct) => void; onClose: () => void;
  /** A press on this sign-up's money saved: the list says it and reads again. */
  onMoney: (said: string) => void;
}) {
  const R = W.record;
  const [read, setRead] = useState<{ record: CampRecord; health: boolean } | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const paid = useCampMoney(slug, row.eventId, row.signup.id);
  const [undoing, setUndoing] = useState<CampClubPayment | null>(null);
  const [marking, setMarking] = useState<CampClubRefundPart | null>(null);
  useEffect(() => {
    let live = true;
    void readCampRecordOnce(slug, row.eventId, row.signup.id).then(r => {
      if (!live) return;
      if (r) setRead(r); else setFailed(true);
    });
    return () => { live = false; };
  }, [slug, row.eventId, row.signup.id, tries]);

  const openFile = (fileId: string) => openCampAnswerFile(slug, row.eventId, row.signup.id, fileId);
  // The question in the left column, the answer in the right, as the guardian's facts above (owner 2026-12-22: a chip on each
  // health answer and the question over its answer was clutter).
  const answers = (list: readonly CampRecordAnswer[]) => list.length === 0 ? <p className={ck.hint}>{R.noAnswers}</p> : (
    <dl className={`${css.facts} ${css.answerFacts}`}>
      {list.map((a, i) => (
        <div key={i} className={css.factPair}>
          <dt>{a.label}</dt>
          <dd className={css.answerA}>{a.file ? <FileAnswer file={a.file} open={openFile} /> : a.text}</dd>
        </div>
      ))}
    </dl>
  );
  const r = read?.record;
  // The link's one-hour life and the audit log are said once, and only when there is a file to open.
  const hasFile = !!r && [...r.once, ...r.children.filter(c => !c.cleared).flatMap(c => c.answers)].some(a => a.file);
  const shown = [...BESIDE.filter(a => acts.menu.includes(a)), ...(acts.primary ? [acts.primary] : [])];
  const rest = acts.menu.filter(a => !shown.includes(a));
  const press = (a: CampRowAct, lime = false) => (
    <button key={a} type="button" className={`btn ${lime ? 'btn-lime' : 'btn-outline'}`} onClick={() => onAct(a)}>{actLabel(a)}</button>
  );
  const done = (said: string) => { setUndoing(null); setMarking(null); void paid.reload(); onMoney(said); };
  if (undoing) return <CampUndoReceived slug={slug} eventId={row.eventId} signupId={row.signup.id} payment={undoing} onClose={() => setUndoing(null)} onDone={done} />;
  if (marking && paid.read?.money) {
    return <CampMarkRefunded slug={slug} eventId={row.eventId} signupId={row.signup.id} camp={paid.read.money.camp} part={marking} taxable={paid.read.money.taxable}
      onClose={() => setMarking(null)} onDone={done} />;
  }
  return (
    <KitDialog kind="form" size="medium" record title={`${row.child.firstName} ${row.child.lastName}`} eyebrow={sessionName} onClose={onClose}
      footer={shown.length > 0 ? <>{shown.map(a => press(a, a === acts.primary))}</> : undefined}
      footerStart={shown.length === 0 || rest.length === 0 ? undefined : rest.length === 1 ? press(rest[0]) : (
        <CoachToolbarMenu label={R.more} drawerOnPhone drawerTitle={`${row.child.firstName} ${row.child.lastName}`} overWindow
          align="start" panelMinWidth={260} plainTrigger triggerClassName="btn btn-outline">
          {rest.map(a => <CoachToolbarMenuItem key={a} label={actLabel(a)} onSelect={() => onAct(a)} />)}
        </CoachToolbarMenu>
      )}>
      {failed && !r && <LoadFailed title={R.loadFailed} onRetry={() => { setFailed(false); setTries(n => n + 1); }} />}
      {!failed && !r && <PageLoading label={R.loading} />}
      {r && (
        <>
          <h3 className={css.formSection}>{R.guardian}</h3>
          <dl className={css.facts}>
            <dt>{R.guardian}</dt><dd>{r.name}</dd>
            <dt>{R.email}</dt><dd>{r.email}</dd>
            <dt>{R.phone}</dt><dd>{displayPhone(r.phone) ?? (r.phoneCleared ? R.phoneCleared : R.noPhone)}</dd>
            <dt>{R.reference}</dt><dd>{r.ref}</dd>
            <dt>{R.guardianLine}</dt><dd>{r.guardianAt ? R.guardianTicked(formatStoredDate(r.guardianAt)) : R.byHand}</dd>
          </dl>
          <CampMoneyBlock slug={slug} eventId={row.eventId} read={paid.read} failed={paid.failed} onRetry={() => void paid.reload()}
            onAnswer={() => onAct('answer')} onUndo={setUndoing} onMark={setMarking} />
          {r.children.map(c => (
            <div key={c.id}>
              <h3 className={`${css.formSection} ${css.childSection}`}>{`${c.firstName} ${c.lastName}`}</h3>
              <p className={ck.hint}>{c.byHand ? W.list.byHand(c.age) : c.age}</p>
              {c.cleared ? <p className={ck.hint}>{R.answersCleared}</p> : answers(c.answers)}
              {/* /legal S3 A3 (Session 5 second half): each document's tick, in house league's record words; a tick is never editable. */}
              {!c.cleared && c.documents.length > 0 && (
                <>
                  <p className={css.docsHead}>{FW.documentsHead}</p>
                  <dl className={`${css.facts} ${css.answerFacts}`}>
                    {c.documents.map(d => (
                      <div key={d.documentId} className={css.factPair}>
                        <dt>{d.name}</dt>
                        <dd className={css.answerA}>{d.state === 'again' || d.state === 'none' ? <><b>{FW.needsNewTick}</b><br /></> : null}{FW.tickLines(d).map((line, i) => <Fragment key={line}>{i > 0 && <br />}{line}</Fragment>)}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
            </div>
          ))}
          {r.once.length > 0 && (
            <>
              <h3 className={css.formSection}>{R.once}</h3>
              {answers(r.once)}
            </>
          )}
          {r.healthUnrecorded ? <p className={repKit.formError} role="alert">{SW.record.unrecorded}</p>
            : !read!.health && <p className={ck.hint}>{R.healthHidden}</p>}
          {hasFile && <p className={ck.hint}>{FW.fileNote}</p>}
        </>
      )}
      {/* Outside the read: the press is the row's, so it stands while the sign-up loads or fails to. */}
      {shown.length === 0 && rest.length > 0 && (
        <div className={css.endPresses}>
          {rest.map(a => <RecordAction key={a} icon={<Mail size={13} aria-hidden />} onClick={() => onAct(a)}>{actLabel(a)}</RecordAction>)}
        </div>
      )}
    </KitDialog>
  );
}
