'use client';
/**
 * PEOPLE › DOCUMENT TYPES (Board Ready Stage 3, Session 2; drawing tab 4, rulings 4 and 5). The documents the club keeps for the
 * people who help, in its own words: a TABLE at a desk (Document, Lasts, Needed by one line per group, On file, one chevron
 * column), one row per type on a phone. A row opens the type's record window, which saves as it goes; "Retire this type" ends
 * its body. A retired type is a folded band at the foot (kept, no longer needed). The one lime "＋ Add a document type" leads
 * the toolbar. No suggested list: the club types whatever it calls the thing.
 */
import { Fragment, useMemo, useState } from 'react';
import { ChevronRight, Plus } from 'lucide-react';
import { ClubRow, ClubRowBand, ClubRowFrame, ClubRowList, ClubSection, NoticePill, RecordDelete, SavePill, repKit } from '../RepKit';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import { CoachListToolbar } from '@/components/coaches/kit';
import LoadingState from '@/components/shared/LoadingState';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';
import { NEEDED_BY_GROUPS, nameKey, orderKeys, peopleNeeding, readLasts } from '@/lib/club-document-types';
import type { DocumentTypeView, DocumentTypesRead } from '@/lib/club-document-types-server';
import { peopleApi, send, useDocumentTypes } from './people-api';
import css from './People.module.css';

const T = W.types;

/** One Needed by key as the club reads it: a group or seat by its words, a club role by its name. */
function keyLabel(key: string, roleNames: DocumentTypesRead['roleNames']): string {
  const g = T.neededByGroups[key];
  if (g) return g.label;
  const id = key.startsWith('name:') ? key.slice(5) : key;
  return roleNames.find(r => r.id === id)?.name ?? key;
}

/** The Needed by column: one line per group. */
function NeededByLines({ type, roleNames }: { type: DocumentTypeView; roleNames: DocumentTypesRead['roleNames'] }) {
  if (type.neededBy.length === 0) return <span className={css.quiet}>{T.nobody}</span>;
  return (
    <span className={css.roles}>
      {type.neededBy.map(k => <span key={k} className={css.roleLine}>{keyLabel(k, roleNames)}</span>)}
    </span>
  );
}

/** The Needed by ticks: the groups as the drawing offers them (a hint under the ones that need one), then the club's own roles. */
function NeededByTicks({ keys, roleNames, disabled, onChange }: {
  keys: readonly string[];
  roleNames: DocumentTypesRead['roleNames'];
  disabled?: boolean;
  onChange: (next: string[]) => void;
}) {
  const all = [
    ...NEEDED_BY_GROUPS.map(k => ({ key: k as string, label: T.neededByGroups[k].label, hint: T.neededByGroups[k].hint })),
    ...roleNames.map(r => ({ key: nameKey(r.id), label: r.name, hint: '' })),
  ];
  const toggle = (key: string, on: boolean) => {
    const next = on ? [...keys, key] : keys.filter(k => k !== key);
    onChange(orderKeys(next, id => roleNames.find(r => r.id === id)?.name ?? null));
  };
  return (
    <fieldset className={`${ck.field} ${css.choices}`}>
      <legend className={ck.label}>{T.neededBy}</legend>
      {all.map(o => (
        <label key={o.key} className={css.choice}>
          <input type="checkbox" checked={keys.includes(o.key)} disabled={disabled} onChange={e => toggle(o.key, e.target.checked)} />
          <span>
            {o.label}
            {o.hint && <span className={`${ck.hint} ${css.tickHint}`}>{o.hint}</span>}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/** Lasts: "A set time after it's received" with its months, or "Never expires". `months` is what is typed. */
function LastsField({ never, months, disabled, hint, onNever, onMonths, onCommit }: {
  never: boolean; months: string; disabled?: boolean; hint?: string;
  onNever: (never: boolean) => void; onMonths: (typed: string) => void; onCommit: () => void;
}) {
  return (
    <fieldset className={`${ck.field} ${css.choices}`}>
      <legend className={ck.label}>{T.lastsLabel}</legend>
      <label className={css.choice}>
        <input type="radio" name="dt-lasts" checked={!never} disabled={disabled} onChange={() => onNever(false)} />
        <span className={css.monthsLine}>
          {T.lastsSet}
          <span className={css.monthsInput}>
            <input className={ck.input} inputMode="numeric" maxLength={3} aria-label={T.monthsLabel} value={months} disabled={disabled || never}
              onFocus={() => onNever(false)} onChange={e => onMonths(e.target.value.replace(/\D/g, ''))} onBlur={onCommit} />
            {T.months}
          </span>
        </span>
      </label>
      <label className={css.choice}>
        <input type="radio" name="dt-lasts" checked={never} disabled={disabled} onChange={() => onNever(true)} />
        {T.lastsNever}
      </label>
      {hint && <p className={ck.hint}>{hint}</p>}
    </fieldset>
  );
}

const monthsOf = (t: DocumentTypeView | null) => (t?.lastsMonths != null ? String(t.lastsMonths) : '');

/** ＋ Add a document type: Name, Lasts, Needed by; the foot says what the type does before it is added. */
function AddTypeWindow({ slug, read, onClose, onDone }: {
  slug: string; read: DocumentTypesRead; onClose: () => void; onDone: (line: string) => void;
}) {
  const [name, setName] = useState('');
  const [never, setNever] = useState(false);
  const [months, setMonths] = useState('');
  const [keys, setKeys] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const willNeed = useMemo(() => peopleNeeding(read.who, keys).length, [read.who, keys]);

  async function submit() {
    setError(null);
    if (!name.trim()) { setError(T.needName); return; }
    let lasts: number | null = null;
    if (!never) {
      const l = readLasts(months);
      if (!l.ok) { setError(T.badLasts); return; }
      lasts = l.months;
    }
    setBusy(true);
    const res = await send(peopleApi(slug, '/document-types'), 'POST', { name, lastsMonths: lasts, neededBy: keys });
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    onDone(T.added(name.trim()));
  }

  return (
    <KitDialog kind="form" size="medium" title={T.addTitle} onClose={onClose} busy={busy} dirty={!!(name || months || keys.length || never)}
      footer={(
        <>
          <DialogCancel />
          <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void submit()}>{T.submit}</button>
        </>
      )}>
      <div className={css.form}>
        <div className={ck.field}>
          <label className={ck.label} htmlFor="dt-name">{T.name} <span className={ck.required} aria-hidden>*</span></label>
          <input id="dt-name" className={ck.input} maxLength={80} autoComplete="off" value={name} onChange={e => setName(e.target.value)} required />
        </div>
        <LastsField never={never} months={months} onNever={setNever} onMonths={setMonths} onCommit={() => {}} />
        <NeededByTicks keys={keys} roleNames={read.roleNames} onChange={setKeys} />
        <p className={ck.hint} role="status">{T.foot(willNeed)}</p>
        {error && <p className={css.error} role="alert">{error}</p>}
      </div>
    </KitDialog>
  );
}

/** A type's record: it saves as it goes; a Needed by change says what it did, with Undo; Retire ends the body. */
function TypeRecordWindow({ slug, read, type, onClose, onChanged, onSaid }: {
  slug: string; read: DocumentTypesRead; type: DocumentTypeView;
  onClose: () => void; onChanged: () => void; onSaid: (line: string) => void;
}) {
  const [name, setName] = useState(type.name);
  const [never, setNever] = useState(type.lastsMonths == null);
  const [months, setMonths] = useState(monthsOf(type));
  const [keys, setKeys] = useState<string[]>(type.neededBy);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nudge, setNudge] = useState<{ before: string[]; line: string } | null>(null);
  const [retiring, setRetiring] = useState(false);
  const url = peopleApi(slug, `/document-types/${encodeURIComponent(type.id)}`);
  const readOnly = type.retired;

  async function save(patch: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    const res = await send<{ before?: string[]; newlyNeed?: number; newlyMissing?: number }>(url, 'PATCH', patch);
    setBusy(false);
    if (!res.ok) { setError(res.error); setDirty(true); return; }
    setDirty(false);
    const d = res.data;
    // Said at once, with Undo, because a change to Needed by can make people Missing (ruling 5).
    setNudge(d.before && d.newlyNeed ? { before: d.before, line: T.nudge(d.newlyNeed, d.newlyMissing ?? 0) } : null);
    onChanged();
  }

  const commitName = () => {
    if (name.trim() === type.name) return;
    if (!name.trim()) { setError(T.needName); setDirty(true); return; }
    void save({ name });
  };
  const commitMonths = () => {
    if (never) return;
    const l = readLasts(months);
    if (!l.ok) { setError(T.badLasts); setDirty(true); return; }
    if (l.months !== type.lastsMonths) void save({ lastsMonths: l.months });
  };
  async function undo() {
    if (!nudge) return;
    const before = nudge.before;
    setKeys(before);
    setNudge(null);
    await save({ neededBy: before });
    setNudge(null);
  }
  async function retire() {
    setBusy(true);
    const res = await send(url, 'POST', { action: 'retire' });
    setBusy(false);
    if (!res.ok) { setRetiring(false); setError(res.error); return; }
    onSaid(T.retired(type.name));
  }
  async function restore() {
    setBusy(true);
    const res = await send(url, 'POST', { action: 'use' });
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    onSaid(T.usedAgain(type.name));
  }

  return (
    <>
      <KitDialog kind="form" size="medium" record title={type.name} identity={T.onFile(type.onFile)} onClose={onClose} busy={busy}
        status={readOnly ? undefined : <SavePill inline saving={busy} dirty={dirty} error={error} onRetry={() => setError(null)} />}>
        <div className={css.form}>
          {readOnly ? (
            <>
              <p className={ck.hint}>{T.retiredNote}</p>
              <dl className={css.facts}>
                <dt>{T.lastsLabel}</dt><dd>{T.lasts(type.lastsMonths)}</dd>
                <dt>{T.neededBy}</dt><dd><NeededByLines type={type} roleNames={read.roleNames} /></dd>
              </dl>
              {error && <p className={css.error} role="alert">{error}</p>}
              <div className={css.rareDoor}>
                <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void restore()}>{T.useAgain}</button>
              </div>
            </>
          ) : (
            <>
              <div className={ck.field}>
                <label className={ck.label} htmlFor="dt-rec-name">{T.name}</label>
                <input id="dt-rec-name" className={ck.input} maxLength={80} autoComplete="off" value={name} disabled={busy}
                  onChange={e => { setName(e.target.value); setDirty(true); }} onBlur={commitName} />
              </div>
              <LastsField never={never} months={months} disabled={busy} hint={T.lastsHint(type.onFile)}
                onNever={v => { setNever(v); if (v) void save({ lastsMonths: null }); }}
                onMonths={v => { setMonths(v); setDirty(true); }} onCommit={commitMonths} />
              <NeededByTicks keys={keys} roleNames={read.roleNames} disabled={busy}
                onChange={next => { setKeys(next); void save({ neededBy: next }); }} />
              {nudge && (
                <p className={css.nudge} role="status">
                  {nudge.line} <button type="button" className={css.nudgeUndo} onClick={() => void undo()}>{T.undo}</button>
                </p>
              )}
              {error && <p className={css.error} role="alert">{error}</p>}
              {/* ⚖ A record's rare door ENDS the body, alone in its own block (owner, 2026-10-09). */}
              <div className={css.rareDoor}>
                <RecordDelete onClick={() => setRetiring(true)} disabled={busy}>{T.retire}</RecordDelete>
              </div>
            </>
          )}
        </div>
      </KitDialog>
      {retiring && (
        <KitDialog kind="question" raised busy={busy} onClose={() => setRetiring(false)} title={T.retireTitle(type.name)}
          footer={(
            <>
              <DialogCancel />
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void retire()}>{T.retire}</button>
            </>
          )}>
          <p className={ck.hint}>{T.retireBody(type.onFile)}</p>
        </KitDialog>
      )}
    </>
  );
}

export default function DocumentTypes() {
  const isPhone = useIsPhone();
  const { slug, data, error, reload } = useDocumentTypes();
  const [open, setOpen] = useState<null | 'add' | string>(null);
  const [retiredOpen, setRetiredOpen] = useState(false);
  const [said, setSaid] = useState<string | null>(null);

  if (error) return <p className={css.error} role="alert">{error}</p>;
  if (!data) return <LoadingState label={W.loading} />;

  const live = data.types.filter(t => !t.retired);
  const retired = data.types.filter(t => t.retired);
  const opened = open && open !== 'add' ? data.types.find(t => t.id === open) ?? null : null;

  const row = (t: DocumentTypeView) => (
    <tr key={t.id} className={repKit.rowOpens} onClick={() => { if (!window.getSelection()?.toString()) setOpen(t.id); }}>
      <td>
        <button type="button" className={repKit.nameLink} aria-haspopup="dialog" onClick={e => { e.stopPropagation(); setOpen(t.id); }}>{t.name}</button>
      </td>
      <td className={t.retired ? css.ended : undefined}>{W.types.lasts(t.lastsMonths)}</td>
      <td className={t.retired ? css.ended : undefined}><NeededByLines type={t} roleNames={data.roleNames} /></td>
      <td className={`${repKit.num} ${t.retired ? css.ended : ''}`}>{t.onFile}</td>
      <td className={repKit.go}><ChevronRight size={16} aria-hidden /></td>
    </tr>
  );

  const retiredButton = (
    <button type="button" className={css.bandToggle} aria-expanded={retiredOpen} onClick={() => setRetiredOpen(o => !o)}>
      {retiredOpen ? '▾' : '▸'} {T.retiredBand} <span className={css.foldCount}>{retired.length}</span>
    </button>
  );

  const desk = (
    <div className={repKit.tableFrame}>
      <table className={repKit.table}>
        <thead>
          <tr>
            <th scope="col">{T.colName}</th>
            <th scope="col">{T.colLasts}</th>
            <th scope="col">{T.colNeededBy}</th>
            <th scope="col" className={repKit.num}>{T.colOnFile}</th>
            <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
          </tr>
        </thead>
        <tbody>
          {live.map(row)}
          {retired.length > 0 && (
            <Fragment>
              <tr className={repKit.band}><td colSpan={5}>{retiredButton}</td></tr>
              {retiredOpen && retired.map(row)}
            </Fragment>
          )}
        </tbody>
      </table>
    </div>
  );

  // A phone: one row a type, its length under the name, the count of files held on the right.
  const phoneRow = (t: DocumentTypeView, muted = false) => (
    <ClubRow key={t.id} as="button" aria-haspopup="dialog" onClick={() => setOpen(t.id)} chevron title={t.name}
      caption={W.types.lasts(t.lastsMonths)} trail={<span className={css.quiet}>{W.types.onFile(t.onFile)}</span>} muted={muted} />
  );
  const phone = (
    <ClubRowFrame>
      {live.length > 0 && <ClubRowList inset label={W.tabs['document-types']}>{live.map(t => phoneRow(t))}</ClubRowList>}
      {retired.length > 0 && (
        <ClubRowList inset label={T.retiredBand}>
          <ClubRowBand>{retiredButton}</ClubRowBand>
          {retiredOpen && retired.map(t => phoneRow(t, true))}
        </ClubRowList>
      )}
    </ClubRowFrame>
  );

  return (
    <>
      <CoachListToolbar
        actions={(
          <button type="button" className={`btn btn-lime ${ck.iconOnlyPhone}`} aria-haspopup="dialog" onClick={() => setOpen('add')} aria-label={T.add}>
            <Plus size={14} aria-hidden /><span className={ck.btnWord}>{T.add}</span>
          </button>
        )} />
      {said && <NoticePill message={said} onDone={() => setSaid(null)} />}
      {data.types.length === 0 ? (
        <ClubSection even>
          <p className={ck.sectionTitle}>{T.emptyTitle}</p>
          <p className={ck.hint}>{T.empty}</p>
        </ClubSection>
      ) : isPhone ? phone : desk}
      {open === 'add' && (
        <AddTypeWindow slug={slug} read={data} onClose={() => setOpen(null)}
          onDone={line => { setOpen(null); setSaid(line); void reload(); }} />
      )}
      {opened && (
        <TypeRecordWindow key={opened.id + String(opened.retired)} slug={slug} read={data} type={opened} onClose={() => setOpen(null)} onChanged={() => void reload()}
          onSaid={line => { setOpen(null); setSaid(line); void reload(); }} />
      )}
    </>
  );
}
