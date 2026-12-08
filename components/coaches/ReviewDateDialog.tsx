'use client';
import { useState } from 'react';
import DateInput from '@/components/shared/DateInput';
import QuestionShell, { QuestionCancel, QuestionReason } from '@/components/coaches/QuestionShell';
import SheetRemoveButton from '@/components/coaches/SheetRemoveButton';
import type { RepPlayerDevelopmentGoal } from '@/lib/types';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';

/**
 * "Next review" — move, set or remove a goal's date WITHOUT reviewing it (owner ruling 2026-12-08): the history is for
 * actual reviews and results, so a date change leaves no line there. Opened by tapping the date on the open goal.
 * It writes the goal's date only; "Review goal" is still how a review (and the date it names) goes on the record.
 */
export default function ReviewDateDialog({
  goal, busy, error, onSubmit, onClose,
}: {
  goal: RepPlayerDevelopmentGoal;
  busy: boolean;
  error: string;
  /** null = no date. */
  onSubmit: (reviewOn: string | null) => void;
  onClose: () => void;
}) {
  const initial = goal.reviewOn ?? '';
  const [reviewOn, setReviewOn] = useState(initial);
  const [localErr, setLocalErr] = useState('');

  return (
    <QuestionShell open onClose={onClose} dirty={reviewOn !== initial} ariaLabel="Next review" title="Next review"
      subtitle={goal.focusArea} busy={busy}
      footerStart={goal.reviewOn ? <SheetRemoveButton label="Remove date" busy={busy} onRemove={() => onSubmit(null)} /> : undefined}
      footer={<>
        <QuestionCancel className={styles.btnSecondary} />
        <button type="submit" form="review-date-form" className={styles.btnPrimary} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </>}>
      <form id="review-date-form" className={`${styles.formBody} ${styles.formBodyTight}`} onSubmit={e => {
        e.preventDefault();
        if (!reviewOn && !initial) { setLocalErr('Choose a date first.'); return; }
        setLocalErr('');
        onSubmit(reviewOn || null);
      }}>
        <label className={styles.field}>
          <span className={styles.label}>Date</span>
          <DateInput className={styles.input} value={reviewOn} onChange={v => setReviewOn(v)} />
          <span className={styles.formHint}>Changes the date only. Nothing is added to the goal’s history.</span>
        </label>
        <QuestionReason className={styles.errorText}>{localErr || error}</QuestionReason>
      </form>
    </QuestionShell>
  );
}
