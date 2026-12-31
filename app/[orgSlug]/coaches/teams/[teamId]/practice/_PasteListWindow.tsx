'use client';
import { useMemo, useState } from 'react';
import QuestionShell, { QuestionCancel } from '@/components/coaches/QuestionShell';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { pasteSummary, readPracticeList } from '@/lib/practice-list-reader';
import { practiceLengthMinutes, practicePlanFit } from '@/lib/practice-state';
import { plainBlockStarts, withPlainBlocks, type PlainBlock, type PracticePlan } from '@/lib/rep-practice-plan';
import { pluralize } from '@/lib/utils';
import PlainBlockTable from './_PlainBlockTable';
import styles from '../../../coaches.module.css';

/** Lines shown before the list of what was left out is counted instead: a whole document can be pasted by mistake. */
const NOT_ADDED_SHOWN = 10;

/** Enough of a line to know it by, in the note that says where it went. The block itself gets all of it. */
const brief = (line: string) => (line.length > 60 ? `${line.slice(0, 60).trimEnd()}…` : line);

/**
 * "TYPE OR PASTE A LIST" (Practice plans Stage 1, rulings 8 to 10, owner 2026-12-30) — the coach's own lines on the left, the
 * blocks they make on the right, changing as they type.
 *
 * ⚠ What is shown is what is added: both come from ONE reading (`readPracticeList`), so the preview can never promise a
 * block the button does not add. Nothing is written until the button; the page adds the blocks and its autosave stores them.
 */
export default function PasteListWindow({ plan, startsAt, endsAt, onAdd, onClose }: {
  plan: PracticePlan;
  startsAt: string;
  endsAt: string | null;
  onAdd: (blocks: readonly PlainBlock[]) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState('');
  const isPhone = useIsPhone();
  const length = practiceLengthMinutes(startsAt, endsAt);

  const { blocks, notAdded, starts, summary } = useMemo(() => {
    const reading = readPracticeList({ text, plan, lengthMinutes: length });
    return {
      ...reading,
      starts: plainBlockStarts(plan, reading.blocks, startsAt, endsAt),
      summary: reading.blocks.length > 0
        ? pasteSummary(reading.blocks.length, plan.blocks.length, practicePlanFit(withPlainBlocks(plan, reading.blocks), length))
        : '',
    };
  }, [text, plan, length, startsAt, endsAt]);

  return (
    <QuestionShell open onClose={onClose} widest dirty={text.trim() !== ''} ariaLabel="Type or paste a list" title="Type or paste a list"
      footerStart={<p className={styles.formHint} aria-live="polite">{summary}</p>}
      footer={<>
        <QuestionCancel className={styles.btnGhost} />
        <button type="button" className={styles.btnPrimary} disabled={blocks.length === 0} onClick={() => onAdd(blocks)}>
          {blocks.length > 0 ? `Add ${pluralize(blocks.length, 'block')}` : 'Add blocks'}
        </button>
      </>}>
      <div className={styles.ppPaste}>
        <label className={styles.ppField}>
          <span className={styles.ppFieldLabel}>One line for each part of the practice</span>
          {/* ⚠ No maxLength: a browser cuts a long paste without a word. What does not fit is listed instead. */}
          <textarea className={`${styles.textarea} ${styles.ppPasteBox}`} value={text} onChange={e => setText(e.target.value)}
            autoFocus={!isPhone} spellCheck={false} />
          <span className={styles.formHint}>Put the minutes at the end of a line. Lines with no minutes share the time that is left.</span>
        </label>
        <div className={styles.ppField}>
          <span className={styles.ppFieldLabel}>What will be added</span>
          {blocks.length > 0
            ? <PlainBlockTable label="What will be added" blocks={blocks} starts={starts} />
            : <p className={styles.formHint}>Your blocks show here as you type.</p>}
          {blocks.map((block, i) => block.description && (
            <p key={i} className={styles.formHint}>
              {block.description.split('\n').map(line => `“${brief(line)}”`).join(', ')} goes under “{brief(block.title)}” as its text.
            </p>
          ))}
          {notAdded.length > 0 && (
            <div className={styles.ppPasteLeft} role="status">
              <strong>Not added:</strong>
              <ul>
                {notAdded.slice(0, NOT_ADDED_SHOWN).map((line, i) => <li key={i}>{line}</li>)}
                {notAdded.length > NOT_ADDED_SHOWN && <li>and {notAdded.length - NOT_ADDED_SHOWN} more</li>}
              </ul>
            </div>
          )}
        </div>
      </div>
    </QuestionShell>
  );
}
