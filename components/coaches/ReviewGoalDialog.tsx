'use client';
import { useState } from 'react';
import DateInput from '@/components/shared/DateInput';
import QuestionShell, { QuestionCancel, QuestionReason } from '@/components/coaches/QuestionShell';
import SheetRemoveButton from '@/components/coaches/SheetRemoveButton';
import { GOAL_STATUS_LABELS, nextReviewSuggestion, reviewGapWords } from '@/lib/development-goal-history';
import { GOAL_STATUSES } from '@/lib/development-input';
import { formatShortDate, todayLocal } from '@/lib/measurable-format';
import { shownSnapshot, type ShownByFacts } from '@/lib/goal-shown-by';
import { KeptResultBlock, ReviewShownByBlock } from '@/components/coaches/GoalShownBy';
import type { RepDevelopmentGoalReview, RepDevelopmentGoalStatus, RepPlayerDevelopmentGoal, RepPlayerObservation } from '@/lib/types';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';

/**
 * "Review goal" (development lifecycle Phase 2, mockup screen 4; F08 + F19): a dated event on the
 * goal's history — the status is the required choice; the note, the next review date and the
 * evidence are optional. Evidence links the observations already recorded as evidence for this
 * goal — automatically, named in the hint — so a review never claims evidence the coach did not
 * record.
 *
 * Re-evaluation stage 3 (owner ruling E5, 2026-09-15): the note is "How it's going" — the word
 * "observe" belongs to the button beside this sheet, which writes a different record. A new
 * review's status pre-selects the goal's current one — the pill's fact, seen from the sheet.
 *
 * ⚠ NEXT REVIEW OPENS ON THE GOAL'S OWN DATE WHILE IT IS STILL AHEAD (owner, 2026-12-08), so saving
 * a review early does not take away a date the coach chose. A date that is today or past is the
 * review being done now, so the field starts blank — and so does an Achieved or Parked review:
 * choosing either takes the carried date out again, unless the coach changed it. A SUGGESTED date is still never pre-filled
 * (owner, 2026-09-16): `nextReviewSuggestion` (today plus the gap the last review set) is a ONE-TAP
 * offer beside the empty field — the gap is whatever a coach happened to set last time, so carrying
 * it forward silently risked saving a date they never chose.
 *
 * `editing` (owner ruling 2026-09-16 — a coach's own working record, not an audit log a mistake
 * should have to live in forever) opens this same sheet on an existing review's own facts instead
 * of a fresh one, with Remove at the footer; the host recomputes the goal's status pill from
 * whichever review is now latest, same as it always has on write.
 *
 * A goal that names a test or skill (Coach Awards and Goals Stage 1, drawing 3): a quiet block with
 * a rule at its left sits above "How it's going" and shows that test's latest result, the change and
 * the recorded count — the progress report's own two lines. A NEW review keeps that result (the
 * server works it out at save, from the same record; nothing to tick). An EXISTING review shows the
 * result IT kept, never today's — correcting an old review's note must not swap in a newer result.
 */
export default function ReviewGoalDialog({
  goal, editing, reviews, shownFacts, linkedObservations, busy, error, onSubmit, onClose, onRemove,
}: {
  goal: RepPlayerDevelopmentGoal;
  editing: RepDevelopmentGoalReview | null;
  /** The player's reviews (any goal's — filtered here) — the cadence is read from this goal's. */
  reviews: readonly RepDevelopmentGoalReview[];
  /** The goal's named test or skill as it reads now — shown, and kept, by a NEW review only. */
  shownFacts: ShownByFacts | null;
  linkedObservations: RepPlayerObservation[];
  busy: boolean;
  error: string;
  onSubmit: (v: { status: RepDevelopmentGoalStatus; reviewedOn: string; note: string; nextReviewOn: string | null; evidenceObservationIds: string[] }) => void;
  onClose: () => void;
  onRemove?: () => void;
}) {
  const today = todayLocal();
  const suggested = !editing ? nextReviewSuggestion(goal, reviews, today) : null;
  // The date a NEW review carries over from the goal while it is still ahead.
  const carried = !editing && goal.reviewOn && goal.reviewOn > today ? goal.reviewOn : '';
  const initial = {
    status: editing?.status ?? goal.status,
    reviewedOn: editing?.reviewedOn ?? today,
    note: editing?.note ?? '',
    nextReviewOn: editing ? editing.nextReviewOn ?? '' : goal.status === 'working' ? carried : '',
  };
  const [status, setStatus] = useState(initial.status);
  const [reviewedOn, setReviewedOn] = useState(initial.reviewedOn);
  const [note, setNote] = useState(initial.note);
  const [nextReviewOn, setNextReviewOn] = useState(initial.nextReviewOn);
  const gap = suggested ? reviewGapWords(today, suggested) : null;
  const chooseStatus = (next: RepDevelopmentGoalStatus) => {
    setStatus(next);
    if (carried) setNextReviewOn(on => next === 'working' ? on || carried : on === carried ? '' : on);
  };
  // A new review keeps the live result when there is one; an existing one shows its own kept copy.
  const keepsResult = editing ? !!editing.shown : !!(shownFacts && shownSnapshot(shownFacts));

  // Typed work a Cancel, an X or Escape would throw away — asked once, never on Save. A changed
  // status or date alone is not typed work: the sheet re-opens on the same facts in one tap. In
  // edit mode "typed work" is anything that differs from the review as it stood on open.
  const dirty = editing
    ? status !== initial.status || reviewedOn !== initial.reviewedOn || note !== initial.note || nextReviewOn !== initial.nextReviewOn
    : note.trim().length > 0;

  return (
    <QuestionShell open onClose={onClose} dirty={dirty} ariaLabel={editing ? 'Edit the review' : 'Review the goal'}
      title={editing ? 'Edit review' : 'Review the goal'} subtitle={goal.focusArea} busy={busy}
      footerStart={editing && onRemove ? <SheetRemoveButton label="Remove review" busy={busy} onRemove={onRemove} /> : undefined}
      footer={<>
        <QuestionCancel className={styles.btnSecondary} />
        <button type="submit" form="review-goal-form" className={styles.btnPrimary} disabled={busy}>{busy ? 'Saving…' : editing ? 'Save' : 'Save review'}</button>
      </>}>
        <form id="review-goal-form" className={`${styles.formBody} ${styles.formBodyTight}`} onSubmit={e => {
          e.preventDefault();
          onSubmit({ status, reviewedOn, note: note.trim(), nextReviewOn: nextReviewOn || null, evidenceObservationIds: linkedObservations.map(o => o.id) });
        }}>
          <div className={styles.formGrid}>
            <label className={styles.field}>
              <span className={styles.label}>Status after this review</span>
              <select className={styles.select} value={status} onChange={e => chooseStatus(e.target.value as RepDevelopmentGoalStatus)} required>
                {GOAL_STATUSES.map(s => <option key={s} value={s}>{GOAL_STATUS_LABELS[s]}</option>)}
              </select>
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Reviewed on</span>
              <DateInput className={styles.input} value={reviewedOn} onChange={v => setReviewedOn(v)} required />
            </label>
            {editing?.shown && <div className={styles.formGridFull}><KeptResultBlock shown={editing.shown} /></div>}
            {!editing && shownFacts && <div className={styles.formGridFull}><ReviewShownByBlock facts={shownFacts} /></div>}
            <label className={`${styles.field} ${styles.formGridFull}`}>
              <span className={styles.label}>How it’s going</span>
              <textarea className={styles.textarea} rows={3} maxLength={600} value={note} placeholder="What you’re seeing, and what to try next"
                onChange={e => setNote(e.target.value)} />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Next review</span>
              <DateInput className={styles.input} value={nextReviewOn} onChange={v => setNextReviewOn(v)} />
              {suggested && !nextReviewOn && (
                <span className={styles.formHint}>
                  <button type="button" className={styles.linkBtnAccent} onClick={() => setNextReviewOn(suggested)}>
                    {gap ?? 'Use the last gap'} · {formatShortDate(suggested)}
                  </button>
                  {' '}— the gap your last review set, if you want the same one.
                </span>
              )}
            </label>
          </div>
          <p className={styles.formHint}>
            {linkedObservations.length > 0
              ? `Evidence linked: ${linkedObservations.map(o => `the ${formatShortDate(o.observedOn)} observation`).join(', ')}. `
              : 'No observation is linked to this goal yet — record one from the goal and it becomes evidence. '}
            {editing ? 'This review is on the goal’s history' : 'This review is added to the goal’s history'}
            {keepsResult ? ', with the result above.' : '.'}
          </p>
          <QuestionReason className={styles.errorText}>{error}</QuestionReason>
        </form>
    </QuestionShell>
  );
}
