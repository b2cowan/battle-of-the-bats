'use client';
/**
 * A CLUB QUESTION, AS A RECORD — and "Add a question" (Board Ready Stage 4 Part 1; drawing tabs 2 and 7; rulings 1, 5, 7,
 * 9, 12). The tournament question window's shape (QuestionRecord): it reads first, the pencil turns the whole record into
 * its form and back, edits save as you go (the pill in the head), Previous / Next step through the list. Archive ends the
 * body (answers kept under "No longer asked"); Delete shows only while nobody has answered.
 *
 * Seven types; Help text; "Asked" (each child / once per sign-up); Required (never for a file); Health or medical (its
 * answers stay out of lists, the board, emails and the plain exports — a suggestion when the words look medical, never a
 * block); Show on the draft board (never for health). Once anyone has answered, Type and Asked are locked and say why.
 */
import { useCallback, useRef, useState } from 'react';
import { Archive } from 'lucide-react';
import KitDialog from '@/components/admin/kit/club/KitDialog';
import { RecordAction, RecordDelete, SavePill, repKit } from '@/components/admin/kit/club/RepKit';
import { jsonInit } from '@/lib/money-fetch';
import { readRefusal } from '@/lib/schedule-words';
import { FormError, TextField } from '@/components/admin/kit/club/money/MoneyKit';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import { RecordSection, screenParts } from '@/components/admin/tournament/ScreenParts';
import { useRecordAutosave } from '@/components/coaches/useRecordAutosave';
import { useRecordWindow } from '@/components/admin/tournament/useRecordWindow';
import {
  FORM_LIMITS, asksForTyping, canBeRequired, canDeleteQuestion, hasChoices, isAnswered, linesToChoices, looksLikeHealth, offeredChoices,
  SEASON_FORM_SHAPE, type FormQuestion, type FormShape, type QuestionAsked, type QuestionType,
} from '@/lib/club-form';
import { FORM_WORDS as W, QUESTION_TYPE_WORDS, askedLabelFor, askedWordsFor, typeLabel } from '@/lib/club-form-words';
import f from './SignupForm.module.css';
import SwitchRow from '@/components/admin/kit/club/sponsorships/SwitchRow';
import { STAFF_WORDS as SW } from '@/lib/club-camp-staff-words';

type Draft = {
  label: string; helpText: string; type: QuestionType; asked: QuestionAsked; choicesText: string;
  required: boolean; health: boolean; onBoard: boolean;
  /** "An instructor may see this answer" (camp forms only, C20). */
  instructorSees: boolean;
};

const draftOf = (q: FormQuestion | null): Draft => ({
  label: q?.label ?? '',
  helpText: q?.helpText ?? '',
  type: q?.type ?? 'short_answer',
  asked: q?.asked ?? 'per_subject',
  choicesText: q ? offeredChoices(q).map(c => c.label).join('\n') : '',
  required: q?.required ?? false,
  health: q?.health ?? false,
  onBoard: q?.onBoard ?? false,
  instructorSees: q?.instructorSees ?? false,
});

const bodyOf = (d: Draft, q: FormQuestion | null) => ({
  label: d.label.trim(),
  helpText: d.helpText.trim(),
  type: d.type,
  asked: d.asked,
  // Each line keeps its choice's id where it can, so a renamed choice renames its answers (lib/club-form.ts).
  choices: hasChoices(d.type) ? linesToChoices(d.choicesText, q ? offeredChoices(q) : []) : [],
  required: canBeRequired(d.type) && d.required,
  health: d.health,
  onBoard: !d.health && d.onBoard,
  // Sent always; the server keeps it only on a form whose shape has the switch (a camp's, lib/club-form.ts).
  instructorSees: d.instructorSees,
});

/** The kit's settings switch row, shared (Board Ready Stage 6 made the sponsorship screens its second user). */
const Switch = SwitchRow;

export default function QuestionWindow({
  question, apiBase, orgQuery, canEdit, counts, prev, next, position, onStep, onClose, onChanged, shape = SEASON_FORM_SHAPE,
}: {
  /** null = Add a question (the same window, asking). */
  question: FormQuestion | null;
  /** `/api/admin/house-league/seasons/{id}/form/questions` */
  apiBase: string;
  orgQuery: string;
  canEdit: boolean;
  /** Sign-ups so far: the Add window's foot names who will read "Not asked". */
  counts: { children: number; signups: number };
  prev: { id: string; name: string } | null;
  next: { id: string; name: string } | null;
  position: string;
  onStep: (id: string) => void;
  onClose: () => void;
  onChanged: () => Promise<boolean>;
  /** What the form's editor offers (Board Ready Stage 6, ask 8): the sponsorship form has no Asked, no Health, no board. */
  shape?: FormShape;
}) {
  const creating = question === null;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => draftOf(question));
  const [seededFor, setSeededFor] = useState(question?.id ?? 'new');
  const changed = useRef(false);
  const answered = !!question && isAnswered(question);

  const held = !draft.label.trim() ? W.questionHeld
    : hasChoices(draft.type) && linesToChoices(draft.choicesText, []).length === 0 ? W.choicesHeld
      : null;

  const write = useCallback(async (signal: AbortSignal) => {
    if (!question) return;
    const res = await fetch(`${apiBase}/${encodeURIComponent(question.id)}${orgQuery}`, { ...jsonInit('PATCH', bodyOf(draft, question)), signal });
    if (!res.ok) throw new Error(await readRefusal(res, W.saveFailed));
    changed.current = true;
    // A choice saved now gets its id on the server: re-read so the next save names it (the draft's text is kept).
    if (hasChoices(draft.type)) await onChanged();
  }, [question, apiBase, orgQuery, draft, onChanged]);
  const { saving, dirty, saveError, touch, settle, handleSave } = useRecordAutosave({
    enabled: canEdit && editing && !creating, loading: false, sig: JSON.stringify(draft), blocked: editing ? held : null, write, failText: W.saveFailed,
  });
  const { resetRefused, leave, toggleEdit } = useRecordWindow({
    editing, setEditing, dirty, held, handleSave, settle, onChanged,
    consumeChanged: () => { const was = changed.current; changed.current = false; return was; },
    onAfterSave: reread => { if (reread) setSeededFor(''); },
  });
  // Whether instructors may already read this question's answers, as THIS window has left it: the saved value at first, off
  // once the club turns the switch off (that autosaves; the `question` prop is only re-read on leave), on once they confirm.
  const [sharedOk, setSharedOk] = useState(() => !!question?.instructorSees);
  const [confirmInstructor, setConfirmInstructor] = useState(false);
  if (seededFor !== (question?.id ?? 'new')) {
    setSeededFor(question?.id ?? 'new');
    setEditing(false);
    setDraft(draftOf(question));
    setSharedOk(!!question?.instructorSees);
    setConfirmInstructor(false);
    resetRefused();
  }
  const change = (patch: Partial<Draft>) => { setDraft(d => ({ ...d, ...patch })); if (!creating) touch(); resetRefused(); };
  // A camp question marked health starts with "An instructor may see this answer" on (owner 2026-12-22). Not on an answered
  // question the instructor can't yet read (that turn-on goes through the switch's confirm, never as a side effect), and not
  // on a File question: the instructor's list never shows a file, so the form must not tell families it does.
  const readsAsNew = !answered || sharedOk;
  const markHealth = (on: boolean) => change({
    health: on, onBoard: on ? false : draft.onBoard,
    ...(on && shape.instructorSwitch && readsAsNew && draft.type !== 'file' ? { instructorSees: true } : {}),
  });
  // Turning the instructor switch on for answers already given asks first (owner ruling 2026-12-22; the lock came out).
  const setInstructor = (on: boolean) => {
    if (on && !readsAsNew) { setConfirmInstructor(true); return; }
    if (!on) setSharedOk(false);
    change({ instructorSees: on });
  };
  const confirmShare = () => { setConfirmInstructor(false); setSharedOk(true); change({ instructorSees: true }); };

  // ── Add a question ──
  const [busy, setBusy] = useState(false);
  const [createError, setCreateError] = useState('');
  async function create() {
    if (busy) return;
    if (held) { setCreateError(held); return; }
    setBusy(true);
    setCreateError('');
    try {
      const res = await fetch(`${apiBase}${orgQuery}`, jsonInit('POST', bodyOf(draft, null)));
      if (!res.ok) { setCreateError(await readRefusal(res, W.addFailed)); return; }
      await onChanged();
      onClose();
    } catch {
      setCreateError(W.addFailed);
    } finally {
      setBusy(false);
    }
  }

  // ── Archive / Delete: each asks first ──
  const [asking, setAsking] = useState<'archive' | 'delete' | null>(null);
  const [askError, setAskError] = useState('');
  async function doEnd() {
    if (!question || !asking) return;
    setBusy(true);
    setAskError('');
    try {
      const url = `${apiBase}/${encodeURIComponent(question.id)}${orgQuery}`;
      const res = asking === 'delete'
        ? await fetch(url, { method: 'DELETE' })
        : await fetch(url, jsonInit('PATCH', { archived: true }));
      if (!res.ok) { setAskError(await readRefusal(res, asking === 'delete' ? W.deleteFailed : W.archiveFailed)); return; }
      setAsking(null);
      await onChanged();
      onClose();
    } catch {
      setAskError(asking === 'delete' ? W.deleteFailed : W.archiveFailed);
    } finally {
      setBusy(false);
    }
  }

  const missed = !shape.perSubject ? 0 : draft.asked === 'once' ? counts.signups : counts.children;
  const suggestHealth = shape.healthSwitch && !draft.health && looksLikeHealth(draft.label, draft.helpText);

  const fields = (
    <>
      <TextField id="cq-label" label={W.question} required value={draft.label} maxLength={FORM_LIMITS.label} onChange={v => change({ label: v })} />
      <TextField id="cq-help" label={W.helpText} value={draft.helpText} maxLength={FORM_LIMITS.help} hint={W.helpHint} onChange={v => change({ helpText: v })} />
      <div className={f.two}>
        {answered ? (
          <>
            <div className={ck.field}><span className={ck.label}>{W.type}</span><span className={repKit.readonlyValue}>{typeLabel(question!.type)}</span></div>
            {shape.perSubject && <div className={ck.field}><span className={ck.label}>{W.asked}</span><span className={repKit.readonlyValue}>{askedLabelFor(question!.asked, shape.subject)}</span></div>}
          </>
        ) : (
          <>
            <label className={ck.field} htmlFor="cq-type">
              <span className={ck.label}>{W.type}</span>
              <select id="cq-type" className={ck.select} value={draft.type}
                onChange={e => { const type = e.target.value as QuestionType; change({ type, required: canBeRequired(type) && draft.required }); }}>
                {QUESTION_TYPE_WORDS.filter(t => shape.files !== false || t.value !== 'file').map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </label>
            {shape.perSubject && (
              <label className={ck.field} htmlFor="cq-asked">
                <span className={ck.label}>{W.asked}</span>
                <select id="cq-asked" className={ck.select} value={draft.asked} onChange={e => change({ asked: e.target.value as QuestionAsked })}>
                  {askedWordsFor(shape.subject).map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
                </select>
              </label>
            )}
          </>
        )}
      </div>
      {answered && <p className={ck.hint}>{W.lockedWhy(question!.answers, question!.asked, shape.subject)}</p>}
      {asksForTyping(draft.type) && <p className={ck.hint}>{W.healthCard}</p>}
      {hasChoices(draft.type) && (
        <label className={ck.field} htmlFor="cq-choices">
          <span className={ck.label}>{W.choices}<span className={ck.required} aria-hidden>*</span></span>
          <textarea id="cq-choices" className={ck.textarea} rows={5} value={draft.choicesText} onChange={e => change({ choicesText: e.target.value })} />
          <p className={ck.hint}>{W.choicesHint}</p>
        </label>
      )}
      <div>
        <Switch id="cq-required" name={W.required} hint={canBeRequired(draft.type) ? W.requiredHint : W.requiredFile}
          on={canBeRequired(draft.type) && draft.required} disabled={!canBeRequired(draft.type)} onChange={v => change({ required: v })} />
        {shape.healthSwitch && (
          <Switch id="cq-health" name={W.health} hint={W.healthHint} on={draft.health} onChange={markHealth} />
        )}
        {shape.instructorSwitch && (
          <Switch id="cq-instructor" name={SW.question.instructor} on={draft.instructorSees}
            hint={SW.question.instructorHint} onChange={setInstructor} />
        )}
        {shape.boardSwitch && (
          <Switch id="cq-board" name={W.board} hint={W.boardHint} on={!draft.health && draft.onBoard} disabled={draft.health}
            onChange={v => change({ onBoard: v })} />
        )}
      </div>
      {shape.healthSwitch && draft.health ? (
        <p className={f.nudge}>{shape.subject === 'person' ? W.healthOnEvent : W.healthOn}</p>
      ) : suggestHealth ? (
        <div className={`${f.nudge} ${f.nudgeRow}`}>
          <span>{W.healthAsk}</span>
          <button type="button" className="btn btn-outline" onClick={() => markHealth(true)}>{W.healthTurnOn}</button>
        </div>
      ) : null}
    </>
  );

  if (creating) {
    return (
      <KitDialog
        kind="form"
        title={W.addQuestion}
        onClose={() => { if (!busy) onClose(); }}
        busy={busy}
        footerStart={missed > 0 ? <span className={repKit.footNote}>{W.notAskedFoot(missed)}</span> : undefined}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>{W.cancel}</button>
            <button type="button" className="btn btn-lime" onClick={() => void create()} disabled={busy}>{busy ? W.adding : W.addQuestionAction}</button>
          </>
        )}
      >
        <FormError>{createError}</FormError>
        {fields}
      </KitDialog>
    );
  }

  const q = question!;
  const offered = offeredChoices(q);
  const retired = q.choices.filter(c => !c.offered);
  const ask = asking === 'delete' ? W.deleteAsk(q.label) : shape.subject === 'person' ? W.archiveAskEvent(q.label) : W.archiveAsk(q.label);
  return (
    <>
      <KitDialog
        kind="form"
        size="medium"
        title={editing ? (draft.label.trim() || q.label) : q.label}
        ariaLabel={q.label}
        // dot-join-ok: the window's quiet line: the kind of answer and who is asked (two items)
        identity={shape.perSubject ? `${typeLabel(q.type)} · ${askedLabelFor(q.asked, shape.subject).toLowerCase()}` : typeLabel(q.type)}
        status={editing ? <SavePill inline saving={saving} dirty={dirty} error={saveError || null} held={held} onRetry={() => void handleSave()} /> : undefined}
        edit={canEdit && !q.archivedAt ? { editing, onToggle: () => void toggleEdit(), label: W.edit(q.label) } : undefined}
        onClose={() => void leave(onClose)}
        busy={busy}
        steps={position ? {
          prev: prev ? { name: prev.name, onStep: () => void leave(() => onStep(prev.id)) } : null,
          next: next ? { name: next.name, onStep: () => void leave(() => onStep(next.id)) } : null,
          position,
          positionWide: position,
          noun: W.noun,
        } : undefined}
        levelKey={q.id}
      >
        {editing ? fields : (
          <dl className={screenParts.recordFacts}>
            <div><dt>{W.type}</dt><dd>{typeLabel(q.type)}</dd></div>
            {hasChoices(q.type) && (
              <div><dt>{W.choices}</dt><dd>{offered.map(c => c.label).join(' · ')}
                {retired.length > 0 && <span className={ck.hint} style={{ display: 'block' }}>{W.retiredChoices(retired.map(c => c.label))}</span>}
              </dd></div>
            )}
            {q.helpText && <div><dt>{W.helpText}</dt><dd>{q.helpText}</dd></div>}
            {shape.perSubject && <div><dt>{W.asked}</dt><dd>{askedLabelFor(q.asked, shape.subject)}</dd></div>}
            <div><dt>{W.required}</dt><dd>{q.required ? W.yes : W.no}</dd></div>
            {q.health && <div><dt>{W.health}</dt><dd>{W.yes}</dd></div>}
            {shape.instructorSwitch && <div><dt>{SW.question.instructor}</dt><dd>{q.instructorSees ? W.yes : W.no}</dd></div>}
            {shape.boardSwitch && <div><dt>{W.boardFact}</dt><dd>{q.onBoard ? W.shown : W.notShown}</dd></div>}
            <div><dt>{W.answers}</dt><dd>{q.answers > 0 ? (shape.perSubject ? W.answersCount(q.answers, q.asked, shape.subject) : W.answersCountBusiness(q.answers)) : W.answersNone}</dd></div>
          </dl>
        )}
        {canEdit && !q.archivedAt && (
          <RecordSection>
            <div className={f.doors}>
              <RecordAction icon={<Archive size={13} aria-hidden />} onClick={() => void leave(() => { setAskError(''); setAsking('archive'); })} disabled={busy}>
                {W.archive}
              </RecordAction>
              {canDeleteQuestion(q) && (
                <RecordDelete onClick={() => void leave(() => { setAskError(''); setAsking('delete'); })} disabled={busy}>
                  {W.delete}
                </RecordDelete>
              )}
            </div>
            <p className={ck.hint}>{canDeleteQuestion(q) ? W.deleteNote : shape.subject === 'person' ? W.archiveNoteEvent : W.archiveNote}</p>
          </RecordSection>
        )}
      </KitDialog>

      {asking && (
        <KitDialog
          kind="question"
          title={ask.title}
          onClose={() => { if (!busy) setAsking(null); }}
          busy={busy}
          footer={(
            <>
              <button type="button" className="btn btn-outline" onClick={() => setAsking(null)} disabled={busy}>{W.keep}</button>
              <button type="button" className="btn btn-danger" onClick={() => void doEnd()} disabled={busy}>{ask.action}</button>
            </>
          )}
        >
          <p>{ask.body}</p>
          {askError && <p className={screenParts.recordBefore} role="alert">{askError}</p>}
        </KitDialog>
      )}

      {confirmInstructor && (
        <KitDialog
          kind="question"
          title={SW.question.confirmTitle}
          onClose={() => setConfirmInstructor(false)}
          footer={(
            <>
              <button type="button" className="btn btn-outline" onClick={() => setConfirmInstructor(false)}>{W.cancel}</button>
              <button type="button" className="btn btn-lime" onClick={confirmShare}>
                {SW.question.confirmAction}
              </button>
            </>
          )}
        >
          <p>{SW.question.confirmBody(SW.question.confirmCount(q.answers, q.asked === 'once'))}</p>
        </KitDialog>
      )}
    </>
  );
}
