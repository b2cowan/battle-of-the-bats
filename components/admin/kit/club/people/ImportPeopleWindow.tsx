'use client';
/**
 * PEOPLE › ADD PEOPLE FROM A FILE (Board Ready Stage 3, Session 1; drawing tab 2's note: a spreadsheet with First name, Last
 * name, Email, Role and Team, check then add; a row with no email is held with "Needs an email"). Two steps, as the club's
 * trophy import: choose a file and Check (nothing is written), then the rows with what each will do, and "Add N people".
 * The server checks the rows again when they are added; a held row is never added. A row whose address is already in People
 * adds its role to that person's row.
 */
import { useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import { ClubRow, ClubRowList, repKit } from '../RepKit';
import ck from '../ClubKit.module.css';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';
import type { CheckedImportRow, ImportProblem } from '@/lib/club-people-import';
import { peopleApi, send } from './people-api';
import css from './People.module.css';

const problemWords = (r: CheckedImportRow): string => {
  const p = r.problem as ImportProblem;
  return p === 'no_team' ? W.import.problems.no_team(r.team) : W.import.problems[p];
};
const resultOf = (r: CheckedImportRow): string => (r.problem ? problemWords(r) : r.joins ? W.import.joins(r.joins) : W.import.ready);

export default function ImportPeopleWindow({ slug, onClose, onDone }: {
  slug: string;
  onClose: () => void;
  onDone: (line: string) => void;
}) {
  const isPhone = useIsPhone();
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<CheckedImportRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = rows?.filter(r => !r.problem) ?? [];
  const held = (rows?.length ?? 0) - ready.length;

  async function check() {
    if (!file) return;
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.append('file', file);
    const res = await send<{ rows: CheckedImportRow[] }>(peopleApi(slug, '/import'), 'POST', form);
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    setRows(res.data.rows);
  }

  async function add() {
    if (!ready.length) return;
    setBusy(true);
    setError(null);
    const res = await send<{ added: number }>(peopleApi(slug, '/import'), 'POST', {
      rows: ready.map(({ line, first, last, email, role, team, under18 }) => ({ line, first, last, email, role, team, under18: under18 === true })),
    });
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    onDone(W.import.done(res.data.added));
  }

  const step1 = (
    <div className={css.form}>
      <p className={ck.hint}>{W.import.intro}</p>
      <div className={ck.field}>
        <label className={ck.label} htmlFor="pi-file">{W.import.choose}</label>
        <input id="pi-file" className={ck.input} type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={e => { setFile(e.target.files?.[0] ?? null); setError(null); }} aria-describedby="pi-kinds" />
        <p id="pi-kinds" className={ck.hint}>{W.import.kinds}</p>
      </div>
      {error && <p className={css.error} role="alert">{error}</p>}
    </div>
  );

  // On a phone each row stacks (name; email, role and team; then what the check found): the five-column table ran 620 px
  // wide and hid the Check column behind a sideways scroll (the /ux pass at 390, 2026-12-09).
  const phoneRows = rows && (
    <ClubRowList inset label={W.import.colResult}>
      {rows.map(r => (
        <ClubRow key={r.line} title={`${[r.first, r.last].filter(Boolean).join(' ') || r.email || '—'}${r.under18 ? `, ${W.import.under18Row.toLowerCase()}` : ''}`}
          caption={<>
            {[r.email, r.role && (r.newRole && !r.problem ? `${r.role} (${W.import.newRole})` : r.role), r.team].filter(Boolean).join(', ')}
            <br /><span className={r.problem ? css.held : css.readyWord}>{resultOf(r)}</span>
          </>} />
      ))}
    </ClubRowList>
  );
  const step2 = rows && (
    <>
      {isPhone ? phoneRows : <div className={`${repKit.tableFrame} ${css.importTable}`}>
        <table className={repKit.table}>
          <thead>
            <tr>
              <th scope="col">{W.import.colName}</th>
              <th scope="col">{W.import.colEmail}</th>
              <th scope="col">{W.import.colRole}</th>
              <th scope="col">{W.import.colTeam}</th>
              <th scope="col">{W.import.colResult}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.line}>
                <td>{[r.first, r.last].filter(Boolean).join(' ') || '—'}{r.under18 && <span className={css.email}>{W.import.under18Row}</span>}</td>
                <td>{r.email || '—'}</td>
                <td>{r.role || '—'}{r.role && r.newRole && !r.problem && <span className={css.email}>{W.import.newRole}</span>}</td>
                <td>{r.team || '—'}</td>
                <td className={r.problem ? css.held : css.readyWord}>
                  {resultOf(r)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>}
      <p className={css.note}>{W.import.readyLine(ready.length, held)}</p>
      {error && <p className={css.error} role="alert">{error}</p>}
    </>
  );

  return (
    <KitDialog kind="form" size={rows ? 'wide' : 'medium'} title={W.import.title} onClose={onClose} busy={busy} dirty={!!file}
      footer={rows ? (
        <>
          <button type="button" className="btn btn-outline" disabled={busy} onClick={() => { setRows(null); setFile(null); }}>{W.import.back}</button>
          <button type="button" className="btn btn-lime" disabled={busy || ready.length === 0} onClick={() => void add()}>{W.import.add(ready.length)}</button>
        </>
      ) : (
        <>
          <DialogCancel />
          <button type="button" className="btn btn-lime" disabled={busy || !file} onClick={() => void check()}>{busy ? W.import.checking : W.import.check}</button>
        </>
      )}>
      {rows ? step2 : step1}
    </KitDialog>
  );
}
