'use client';
/**
 * RECORD A FEE RETURNED BY HAND: the door in each "returned our fee but has no credit record" row (Board Ready Stage 5 Part 4
 * Session 6). Super admin only: the page draws it for no other role and the route refuses them (`fee_record`). Two steps, as the
 * Stripe replay does: the door READS Stripe and the window shows the figure (a refusal is Close alone, nothing was changed), then
 * the confirm window asks why and records exactly the figure shown; the server refuses if Stripe moved in between. Every word is
 * `lib/our-fee-record.ts`'s.
 */
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import RecordWindow from '../../RecordWindow';
import { sendJson } from '../../console-fetch';
import { formatStoredDate } from '@/lib/timezone';
import { FEE_HAND as W, FEE_HAND_REASON_MAX, feeReturnWords, type FeeReturnKind } from '@/lib/our-fee-record';
import kit from '../../console.module.css';
import styles from './fees.module.css';

type Stage =
  | { kind: 'ask'; cents: number; sentence: string }
  | { kind: 'answer'; result: FeeReturnKind | 'refused'; title: string; sentence: string };

// What this press wrote (a change-log line was added), and what leaves the row's state different from the page's (read the list again).
const WROTE: FeeReturnKind[] = ['recorded', 'recorded_no_fee', 'recorded_kept', 'recorded_no_credit', 'recorded_unchecked'];
const CHANGED: FeeReturnKind[] = [...WROTE, 'already'];
const URL_BASE = '/api/platform-admin/online-payments/fees/record-return';

export default function RecordFeeReturnDoor({ refundId, paymentId, refundedOn, note }: {
  refundId: string; paymentId: string; refundedOn: string | null; note: string | null;
}) {
  const router = useRouter();
  const [stage, setStage] = useState<Stage | null>(null);
  const [opening, setOpening] = useState(false);
  // A look-up that finishes after the window was closed is dropped, never shown.
  const generation = useRef(0);
  // A press whose answer was lost may still have written: the page reads again when the window closes, so the row's state is true.
  const maybeWrote = useRef(false);
  const changed = stage?.kind === 'answer' && CHANGED.includes(stage.result as FeeReturnKind);
  const wrote = stage?.kind === 'answer' && WROTE.includes(stage.result as FeeReturnKind);
  // Anything that changed a record reads the list again once the window closes (the row leaves it); a refusal changes nothing.
  const close = () => { generation.current += 1; setStage(null); if (changed || maybeWrote.current) router.refresh(); maybeWrote.current = false; };

  async function open() {
    if (opening) return;
    setOpening(true);
    const mine = ++generation.current;
    const { ok, data } = await sendJson(`${URL_BASE}?refund=${encodeURIComponent(refundId)}`, 'GET');
    setOpening(false);
    if (mine !== generation.current) return;
    if (ok && data.kind === 'ready' && typeof data.cents === 'number' && typeof data.sentence === 'string') {
      setStage({ kind: 'ask', cents: data.cents, sentence: data.sentence });
    } else if (ok && typeof data.title === 'string' && typeof data.sentence === 'string') {
      setStage({ kind: 'answer', result: data.kind as FeeReturnKind, title: data.title, sentence: data.sentence });
    } else {
      // A lost look-up is never "Stripe shows none": it says it could not read.
      const w = feeReturnWords('unread');
      setStage({ kind: 'answer', result: 'refused', title: w.title, sentence: w.sentence });
    }
  }

  const ask = stage?.kind === 'ask' ? stage : null;
  const answer = stage?.kind === 'answer' ? stage : null;

  return (
    <>
      <button type="button" className={`${kit.door} ${kit.doorSm} ${styles.door}`} onClick={() => void open()} disabled={opening} aria-label={W.doorLabel(paymentId)}>
        {opening ? W.opening : W.door}
      </button>
      {stage && (
        <RecordWindow
          title={W.title}
          sentence={ask?.sentence ?? ''}
          confirmLabel={W.confirm}
          whyPlaceholder={W.whyPlaceholder}
          whyMax={FEE_HAND_REASON_MAX}
          footNote={W.foot}
          answer={answer ? {
            title: answer.title,
            body: <p className={styles.answerSentence}>{answer.sentence}</p>,
            footNote: wrote ? W.foot : undefined,
            main: changed ? { label: W.done, onClick: close } : undefined,
            closeLabel: changed ? undefined : W.close,
          } : null}
          onClose={close}
          onConfirm={async reason => {
            if (!ask) return null;
            maybeWrote.current = true;
            const { ok, data } = await sendJson(URL_BASE, 'POST', { refundId, reason, expectCents: ask.cents });
            if (ok && typeof data.kind === 'string' && typeof data.title === 'string' && typeof data.sentence === 'string') {
              setStage({ kind: 'answer', result: data.kind as FeeReturnKind, title: data.title, sentence: data.sentence });
              return null;
            }
            // A refusal the server gave (a blank reason) is its sentence; a lost answer may have followed a write, never "nothing happened".
            return typeof data.error === 'string' ? data.error : W.noAnswer;
          }}
        >
          <dl className={styles.facts}>
            <dt className={kit.eye}>{W.facts.payment}</dt>
            <dd>{paymentId}</dd>
            <dt className={kit.eye}>{W.facts.refunded}</dt>
            <dd>{refundedOn ? formatStoredDate(refundedOn) : ''}</dd>
            {note && <><dt className={kit.eye}>{W.facts.note}</dt><dd>{note}</dd></>}
          </dl>
        </RecordWindow>
      )}
    </>
  );
}
