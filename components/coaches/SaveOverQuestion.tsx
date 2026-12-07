'use client';
import type { ReactNode } from 'react';
import shared from '@/app/[orgSlug]/coaches/coaches.module.css';
import styles from './SaveOverQuestion.module.css';

type Answers = {
  confirmLabel: string;
  busyLabel: string;
  busy: boolean;
  onConfirm: () => void;
  /** "Keep it" — back to the form, as the window bar's Back does. */
  onBack: () => void;
};

/**
 * SAVE OVER — the "are you sure" every library save asks before it overwrites one you have: the
 * lineup builder's Save as template (D13–D15) and the practice page's Save as template, Save to my
 * drills and Save to my circuits (COACH_PRACTICE_SAVE_OVER_PLAN.md, D1, 2026-10-02).
 *
 * ⚖ A SECOND VIEW INSIDE THE WINDOW, NEVER A POP-UP. A confirm dialog opened from a window is what
 * used to close the lineup's old Templates drawer behind it (Mobile plan §13.6 #5). The caller swaps
 * its form for this, owns the Back step (`useBackStep`) and supplies the window around it.
 *
 * ⚖ BACK LIVES IN THE WINDOW'S BAR, NOT HERE (owner, 2026-10-02 — both drawings put it there): the
 * bar turns into "‹ Save as template" (the portal's labelled back) while this view is up, so the
 * question sits straight under it. "Keep it" goes back the same way.
 *
 * ⚖ It NAMES what changes — Now / After — because overwriting is the one thing here no Undo takes
 * back; the confirm is the portal's red button and "Keep it" returns to the form.
 *
 * ⚖ IN A WINDOW THE TWO ANSWERS ARE ITS FOOT (owner, 2026-12-07 — the window standard): pass
 * `SaveOverFootAnswers` as the window's `footer` and the refusal to its reason slot. The lineup's
 * drawer has no window foot, so it passes `drawerAnswers` and they follow the question.
 *
 * Renders a FRAGMENT: its pieces become items of the caller's own column, so each window keeps its
 * own rhythm (the lineup's tight 0.45rem, the practice dialogs' 0.7rem).
 */
/** A window's foot for the question: Keep it, then the red act. ⚠ Keyed, so the browser never reuses the form's own
 *  button (a held Enter would answer), and `detail > 1` is ignored: the red act stands where "Replace “X”…" stood. */
export function SaveOverFootAnswers({ confirmLabel, busyLabel, busy, onConfirm, onBack }: Answers) {
  return (
    <>
      <button key="save-over-keep" type="button" className={shared.btnGhost} disabled={busy} onClick={onBack}>Keep it</button>
      <button key="save-over-confirm" type="button" className={shared.btnDanger} disabled={busy}
        onClick={e => { if (e.detail <= 1) onConfirm(); }}>
        {busy ? busyLabel : confirmLabel}
      </button>
    </>
  );
}

export default function SaveOverQuestion({
  question, sub, now, after, children, warning = 'This can’t be undone.', drawerAnswers,
}: {
  /** The question in the body's first line — absent where the window itself titles this view with it (the one
   *  window's level: "‹ Save to my drills" over "Update “Cone weave”?", One Window 2d), so it is never said twice. */
  question?: string;
  /** What the saved one takes from this one, in a line. */
  sub: string;
  now: ReactNode;
  after: ReactNode;
  /** Anything the question must also say — what else the save reaches, or what it does not. */
  children?: ReactNode;
  warning?: string;
  /** The lineup drawer only: the answers and the refusal under the question (a window uses its foot). */
  drawerAnswers?: Answers & { error?: string };
}) {
  return (
    <>
      <div className={styles.question}>
        {question && <strong>{question}</strong>}
        <span>{sub}</span>
      </div>
      <dl className={styles.facts}>
        <dt>Now</dt><dd>{now}</dd>
        <dt>After</dt><dd>{after}</dd>
      </dl>
      {children}
      <p className={styles.warn}>{warning}</p>
      {drawerAnswers && (
        <>
          <div className={styles.actions}>
            <button type="button" className={shared.btnDanger} disabled={drawerAnswers.busy} onClick={drawerAnswers.onConfirm}>
              {drawerAnswers.busy ? drawerAnswers.busyLabel : drawerAnswers.confirmLabel}
            </button>
            <button type="button" className={shared.btnSecondary} disabled={drawerAnswers.busy} onClick={drawerAnswers.onBack}>Keep it</button>
          </div>
          {drawerAnswers.error && <p className={shared.errorText} role="alert">{drawerAnswers.error}</p>}
        </>
      )}
    </>
  );
}

/**
 * "Your templates · tap one to replace it" — the head and the scrolling well under a save window's
 * field. The rows are the caller's (`CoachRowList inset`); `bleedClassName` takes the well out to the
 * window's own edges, which differ by window.
 */
export function SaveOverList({ label, bleedClassName, children }: { label: string; bleedClassName?: string; children: ReactNode }) {
  return (
    <>
      <p className={styles.listHead}>{label}</p>
      <div className={`${styles.list}${bleedClassName ? ` ${bleedClassName}` : ''}`}>{children}</div>
    </>
  );
}

/** "You already have a … called this. Saving replaces it." — the line under a name that matches. */
export function SaveOverMatchLine({ children }: { children: ReactNode }) {
  return <p className={styles.warn}>{children}</p>;
}
