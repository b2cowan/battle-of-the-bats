'use client';
/**
 * IMPORT PAST YEARS (Club Website Stage 8, Session 8B; T15, T16; the drawing's tab 8): paste rows from a spreadsheet, check how we
 * read them, then import. Offered on a computer only (the drawing).
 *
 * ⚖ Plain text only: the paste box takes text, never HTML, and nothing in it is run (lib/club-trophies-import.ts). The paste lives in
 *   this window only: the server reads it for the preview and again on Import, and keeps only the rows the club confirms (/legal
 *   Redraw §4). Rows still to look at are left out until they're settled.
 * ⚖ ONE name question per import, listing each flagged row with the words that matched (never a blanket "confirm all"); "Save
 *   anyway" re-sends with `allowName`, and who confirmed and when is kept on each flagged row.
 */
import { useMemo, useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import { repKit } from '../RepKit';
import ck from '../ClubKit.module.css';
import { postJson } from '../photos/club-photos-client';
import { TROPHY_FINISHES, TROPHY_LEVELS, type TrophyFinish, type TrophyLevel } from '@/lib/club-trophies-rules';
import { applyFix, isReady, type ImportFix, type ImportProblem, type ImportRow } from '@/lib/club-trophies-import';
import {
  IMPORT_PROBLEM_WORDS as P, SEVERAL_FIELD_WORDS, TROPHY_8B_WORDS as W8, TROPHY_FINISH_WORDS, TROPHY_LEVEL_WORDS, TROPHY_WORDS as W,
  finishShown, importedToast, importNameRow, importOverLimit, importPlacings, importReadyLine, importSkippedColumns, readAs, rowsPasted,
} from '@/lib/club-trophies-words';
import type { ImportPreview } from '@/lib/club-trophies-desk';
import { trophyApi } from './TrophyWindows';
import css from './Trophies.module.css';

const MAX_PASTE = 300_000;

function problemWords(p: ImportProblem): string {
  switch (p.field) {
    case 'year': return p.code === 'missing' ? P.yearMissing : P.yearBad;
    case 'team': return p.code === 'missing' ? P.teamMissing : P.tooLong(W.team);
    case 'event': return p.code === 'missing' ? P.eventMissing : P.tooLong(W.event);
    case 'where': return P.tooLong(W.where);
    case 'level': return p.code === 'missing' ? P.levelMissing : P.levelUnknown(p.seen);
    case 'finish': return p.code === 'missing' ? P.finishMissing : P.finishUnknown(p.seen);
    case 'formula': return P.formula;
  }
}

export default function ImportWindow({ orgSlug, onClose, onChanged }: {
  orgSlug: string; onClose: () => void; onChanged: (message: string) => void;
}) {
  const [text, setText] = useState('');
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [fixes, setFixes] = useState<Record<number, ImportFix>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ask, setAsk] = useState<ImportPreview['hits'] | null>(null);

  const lines = useMemo(() => text.split(/\r?\n/).filter(l => l.trim() !== '').length, [text]);
  const rows = useMemo(() => (preview ? preview.rows.map(r => applyFix(r, fixes[r.line])) : []), [preview, fixes]);
  const ready = rows.filter(isReady).length;
  const flaggedLines = new Set((preview?.hits ?? []).map(h => h.line));

  async function check() {
    setBusy(true); setError(null);
    try {
      const r = await postJson(trophyApi(orgSlug), { action: 'import_check', text });
      if (!r.ok) { setError(W.failed); return; }
      setPreview(r.data as unknown as ImportPreview);
      setFixes({});
    } catch { setError(W.failed); } finally { setBusy(false); }
  }

  async function importRows(allowName = false) {
    setBusy(true); setError(null);
    try {
      const r = await postJson(trophyApi(orgSlug), { action: 'import', text, fixes, allowName });
      if (r.ok) { setText(''); onChanged(importedToast(Number(r.data.added) || ready)); onClose(); return; }
      const data = r.data as { code?: string; hits?: ImportPreview['hits'] };
      if (data.code === 'name_ask_import' && data.hits) { setAsk(data.hits); return; }
      setAsk(null);
      setError(data.code === 'missing' ? W8.nothingToImport : W.failed);
    } catch { setError(W.failed); } finally { setBusy(false); }
  }

  const fix = (line: number, patch: ImportFix) => setFixes(cur => ({ ...cur, [line]: { ...cur[line], ...patch } }));

  if (!preview) {
    return (
      <KitDialog kind="form" size="wide" title={W8.importTitle} onClose={onClose} busy={busy} dirty={text.trim() !== ''}
        footerStart={error ? <span role="alert">{error}</span> : undefined}
        footer={(
          <>
            <DialogCancel>{W.cancel}</DialogCancel>
            <button type="button" className="btn btn-lime" disabled={busy || lines === 0} onClick={() => void check()}>{W8.importCheck}</button>
          </>
        )}>
        <div className={css.form}>
          <p className={ck.hint}>{W8.importBody}</p>
          <label className={ck.field}>
            <span className={ck.label}>{W8.importPasteLabel}</span>
            {/* A plain text box: a paste from a spreadsheet arrives as text (tabs between cells), never as HTML. */}
            <textarea className={`${ck.textarea} ${css.paste}`} value={text} maxLength={MAX_PASTE} disabled={busy} spellCheck={false}
              onChange={e => { setText(e.target.value); setError(null); }} />
            {lines > 0 && <span className={ck.hint}>{rowsPasted(lines)}</span>}
          </label>
        </div>
      </KitDialog>
    );
  }

  return (
    <>
      <KitDialog kind="form" size="xwide" title={W8.checkTitle} onClose={onClose} busy={busy} dirty
        footerStart={error ? <span role="alert">{error}</span> : <span className={ck.hint}>{importReadyLine(ready, rows.length - ready)}</span>}
        footer={(
          <>
            <button type="button" className="btn btn-outline" disabled={busy} onClick={() => { setPreview(null); setError(null); }}>{W8.back}</button>
            <button type="button" className="btn btn-lime" disabled={busy || ready === 0} onClick={() => void importRows()}>{importPlacings(ready)}</button>
          </>
        )}>
        <div className={css.form}>
          <p className={ck.hint}>{W8.keptAsTyped} {W.nameHint}</p>
          {preview.skippedColumns.length > 0 && <p className={ck.hint}>{importSkippedColumns(preview.skippedColumns)}</p>}
          {preview.overLimit && <p className={`${ck.notice} ${ck.noticeWarn}`} role="note">{importOverLimit(preview.rows.length)}</p>}
          <div className={repKit.tableFrame}>
            <table className={`${repKit.table} ${css.grid} ${css.importGrid}`}>
              <colgroup>
                <col className={css.colYear} /><col className={css.colImportTeam} /><col />
                <col className={css.colPick} /><col className={css.colPick} /><col className={css.colWhere} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">{W8.colYear}</th><th scope="col">{W.team}</th><th scope="col">{W.colEvent}</th>
                  <th scope="col">{W.colLevel}</th><th scope="col">{W.colFinish}</th><th scope="col">{W8.colWhere}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => <PreviewRow key={r.line} row={r} raw={preview.rows.find(x => x.line === r.line)!} named={flaggedLines.has(r.line)}
                  onFix={patch => fix(r.line, patch)} disabled={busy} />)}
              </tbody>
            </table>
          </div>
        </div>
      </KitDialog>
      {ask && (
        <KitDialog kind="question" raised title={W.nameAskTitle} onClose={() => setAsk(null)} busy={busy}
          footer={(
            <>
              <DialogCancel>{W.nameAskBack}</DialogCancel>
              <button type="button" className="btn btn-lime" disabled={busy} onClick={() => { void importRows(true); }}>{W.nameAskGo}</button>
            </>
          )}>
          <p>{W8.importNameLead}</p>
          <ul className={css.askList}>
            {ask.map((h, i) => <li key={i}>{importNameRow(h.line, SEVERAL_FIELD_WORDS[h.field], h.words, h.name, h.team)}</li>)}
          </ul>
        </KitDialog>
      )}
    </>
  );
}

/** One pasted row as read: its cells, how a cell was read, and what needs a look (finish and level are settled here). */
function PreviewRow({ row, raw, named, onFix, disabled }: {
  row: ImportRow; raw: ImportRow; named: boolean; onFix: (patch: ImportFix) => void; disabled: boolean;
}) {
  const levelProblem = raw.problems.find(p => p.field === 'level');
  const finishProblem = raw.problems.find(p => p.field === 'finish') as Extract<ImportProblem, { field: 'finish' }> | undefined;
  // A problem (or a name to confirm) reads stronger than a note on how a cell was read.
  const notes = [
    row.read.length ? { text: readAs(row.read.map(x => ({ seen: x.seen, as: x.field === 'level' ? TROPHY_LEVEL_WORDS[row.eventLevel!] : TROPHY_FINISH_WORDS[row.finish!] }))), problem: false } : null,
    ...row.problems.map(p => ({ text: problemWords(p), problem: true })),
    row.dateDropped ? { text: P.dateDropped(row.dateDropped), problem: false } : null,
    named ? { text: W8.importNamedNote, problem: true } : null,
  ].filter((x): x is { text: string; problem: boolean } => !!x);
  const look = row.problems.length > 0;
  return (
    <tr className={look ? css.importLook : undefined}>
      <td>{row.year ?? '—'}</td>
      <td>{row.team || '—'}</td>
      <td>
        <span className={css.eventName}>{row.event || '—'}</span>
        {notes.map((n, i) => <span key={i} className={`${css.sub}${n.problem ? ` ${css.problem}` : ''}`}>{n.text}</span>)}
      </td>
      <td>
        {levelProblem ? (
          <select className={ck.select} aria-label={`${W.eventLevel}, line ${row.line}`} disabled={disabled} value={row.eventLevel && !row.problems.some(p => p.field === 'level') ? row.eventLevel : ''}
            onChange={e => onFix({ eventLevel: e.target.value as TrophyLevel })}>
            <option value="">{W8.pickOne}</option>
            {TROPHY_LEVELS.map(l => <option key={l} value={l}>{TROPHY_LEVEL_WORDS[l]}</option>)}
          </select>
        ) : row.eventLevel ? TROPHY_LEVEL_WORDS[row.eventLevel] : '—'}
      </td>
      <td>
        {finishProblem ? (
          <select className={ck.select} aria-label={`${W.finish}, line ${row.line}`} disabled={disabled}
            value={row.finish && !row.problems.some(p => p.field === 'finish') ? (row.finish === 'other' ? 'keep' : row.finish) : ''}
            onChange={e => (e.target.value === 'keep'
              ? onFix({ finish: 'other', finishText: finishProblem.seen })
              : onFix({ finish: e.target.value as TrophyFinish }))}>
            <option value="">{W8.pickOne}</option>
            {TROPHY_FINISHES.filter(f => f !== 'other').map(f => <option key={f} value={f}>{TROPHY_FINISH_WORDS[f]}</option>)}
            {finishProblem.seen && <option value="keep">{W8.keepAsOther}: {finishProblem.seen}</option>}
          </select>
        ) : row.finish ? finishShown(row.finish, row.finishText) : '—'}
      </td>
      <td>{row.where ?? ''}</td>
    </tr>
  );
}
