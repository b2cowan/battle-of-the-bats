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
import { ClubRow, ClubRowBand, ClubRowFrame, ClubRowList, ClubSection, RecordDelete, SavePill, repKit } from '../RepKit';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import { CoachListToolbar, ViewSwitch } from '@/components/coaches/kit';
import LoadingState from '@/components/shared/LoadingState';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { useOrg } from '@/lib/org-context';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';
import { CAMP_GROUPS, GROUP_COACHES, NEEDED_BY_GROUPS, SEAT_HEAD_COACH, nameKey, orderKeys, peopleNeeding, readLasts } from '@/lib/club-document-types';
import type { DocumentTypeView, DocumentTypesRead } from '@/lib/club-document-types-server';
import { peopleApi, send, useDocumentTypes } from './people-api';
import css from './People.module.css';
import PageNotice, { saidDone, useNotice } from '@/components/shared/PageNotice';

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

/**
 * The Needed by list: ONE framed list in two bands ("Roles and groups", then the club's own roles when it has any), a tick on
 * each row, what a seat or group covers beside it, and how many people it brings in at the row's end (owner 2026-12-13, the
 * Document types window redraw). Ticking Every coach says Head coaches are already included; both stay tickable, and the
 * total in the foot counts each person once.
 */
function NeededByTicks({ keys, roleNames, who, campGroups, disabled, onChange }: {
  keys: readonly string[];
  /** The club has a camp (C12d): its two groups follow the others. One already ticked always shows. */
  campGroups: boolean;
  roleNames: DocumentTypesRead['roleNames'];
  who: DocumentTypesRead['who'];
  disabled?: boolean;
  onChange: (next: string[]) => void;
}) {
  const toggle = (key: string, on: boolean) => {
    const next = on ? [...keys, key] : keys.filter(k => k !== key);
    onChange(orderKeys(next, id => roleNames.find(r => r.id === id)?.name ?? null));
  };
  const coachesTicked = keys.includes(GROUP_COACHES);
  const countOf = (key: string) => peopleNeeding(who, [key]).length;
  const tick = (key: string) => (
    <input type="checkbox" checked={keys.includes(key)} disabled={disabled} onChange={e => toggle(key, e.target.checked)} />
  );
  return (
    <fieldset className={`${ck.field} ${css.nbField}`}>
      <legend className={ck.label}>{T.neededBy}</legend>
      <div className={css.nbFrame}>
        <div className={`${css.nbBand} ${css.nbBandHead}`}><span>{T.bandSeats}</span><span aria-hidden>{T.peopleCaption}</span></div>
        {[...NEEDED_BY_GROUPS, ...CAMP_GROUPS.filter(k => campGroups || keys.includes(k))].map(k => {
          const g = T.neededByGroups[k];
          const note = k === SEAT_HEAD_COACH && coachesTicked ? T.alreadyIncluded(T.neededByGroups[GROUP_COACHES].label) : g.hint;
          return (
            <label key={k} className={css.nbRow}>
              {tick(k)}
              <span className={css.nbName}>{g.label}</span>
              <span className={css.nbNote}>{note}</span>
              <span className={css.nbCount}>{countOf(k)}</span>
            </label>
          );
        })}
        {roleNames.length > 0 && (
          <>
            <div className={css.nbBand}>{T.bandRoles}</div>
            <div className={css.nbRoles}>
              {roleNames.map(r => {
                const key = nameKey(r.id);
                const n = countOf(key);
                return (
                  <label key={key} className={`${css.nbRow} ${css.nbRoleRow}`}>
                    {tick(key)}
                    <span className={css.nbName}>{r.name}</span>
                    <span className={`${css.nbCount}${n === 0 ? ` ${css.nbCountNone}` : ''}`}>{n === 0 ? T.noOneCount : n}</span>
                  </label>
                );
              })}
              {/* An odd last role leaves its neighbour's half empty: a blank cell of its own, so the hairline above it runs on and the
                  empty half reads as an empty cell, not as the role above it grown tall (owner 2026-12-13). Hidden on a phone's one column. */}
              {roleNames.length % 2 === 1 && <span className={`${css.nbRoleRow} ${css.nbRoleEmpty}`} aria-hidden />}
            </div>
          </>
        )}
      </div>
    </fieldset>
  );
}

/** Lasts: the portal's switch, "Set time" or "Never expires", with its months beside it only while a set time is chosen. `months` is what is typed. */
function LastsField({ never, months, disabled, hint, onNever, onMonths, onCommit }: {
  never: boolean; months: string; disabled?: boolean; hint?: string;
  onNever: (never: boolean) => void; onMonths: (typed: string) => void; onCommit: () => void;
}) {
  const views = [{ id: 'set', label: T.lastsSet }, { id: 'never', label: T.lastsNever }] as const;
  return (
    <fieldset className={`${ck.field} ${css.lastsField}`} disabled={disabled}>
      <legend className={ck.label}>{T.lastsLabel}</legend>
      <div className={css.lastsRow}>
        <ViewSwitch views={views} value={never ? 'never' : 'set'} onChange={v => onNever(v === 'never')} label={T.lastsLabel} />
        {!never && (
          <span className={css.monthsInput}>
            <input className={ck.input} inputMode="numeric" maxLength={3} aria-label={T.monthsLabel} value={months}
              onChange={e => onMonths(e.target.value.replace(/\D/g, ''))} onBlur={onCommit} />
            {T.monthsAfter}
          </span>
        )}
      </div>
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
      footerStart={T.foot(willNeed)}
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
        <NeededByTicks keys={keys} roleNames={read.roleNames} who={read.who} campGroups={read.campGroups} onChange={setKeys} />
        {error && <p className={css.error} role="alert">{error}</p>}
      </div>
    </KitDialog>
  );
}

/** A type's record: it saves as it goes; a Needed by change says what it did, with Undo; Retire ends the body. */
function TypeRecordWindow({ slug, read, type, canEdit, onClose, onChanged, onSaid }: {
  slug: string; read: DocumentTypesRead; type: DocumentTypeView; canEdit: boolean;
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
  // ⚖ Document types are a club-wide setting: only the owner and admins change one (`editsDocumentTypes`; Club seats Stage 3, ruling 2,
  // owner 2026-12-21). Anyone else who opens People reads the type, with nothing to press.
  const readOnly = type.retired || !canEdit;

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
              {type.retired && <p className={ck.hint}>{T.retiredNote}</p>}
              <dl className={css.facts}>
                <dt>{T.lastsLabel}</dt><dd>{T.lasts(type.lastsMonths)}</dd>
                <dt>{T.neededBy}</dt><dd><NeededByLines type={type} roleNames={read.roleNames} /></dd>
              </dl>
              {error && <p className={css.error} role="alert">{error}</p>}
              {canEdit && (
                <div className={css.rareDoor}>
                  <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void restore()}>{T.useAgain}</button>
                </div>
              )}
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
              <NeededByTicks keys={keys} roleNames={read.roleNames} who={read.who} campGroups={read.campGroups} disabled={busy}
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
  const { userRole } = useOrg();
  const canEdit = userRole === 'owner' || userRole === 'admin';
  const [open, setOpen] = useState<null | 'add' | string>(null);
  const [retiredOpen, setRetiredOpen] = useState(false);
  const [said, setSaid] = useNotice();

  if (error) return <p className={css.error} role="alert">{error}</p>;
  if (!data) return <LoadingState label={W.loading} />;

  const live = data.types.filter(t => !t.retired);
  const retired = data.types.filter(t => t.retired);
  const opened = open && open !== 'add' ? data.types.find(t => t.id === open) ?? null : null;

  const row = (t: DocumentTypeView) => (
    <tr key={t.id} className={repKit.rowOpens} onClick={() => { if (!window.getSelection()?.toString()) setOpen(t.id); }}>
      <td>
        <button type="button" className={`${repKit.nameButton} ${repKit.nameLink}`} aria-haspopup="dialog" onClick={e => { e.stopPropagation(); setOpen(t.id); }}>{t.name}</button>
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
        actions={canEdit ? (
          <button type="button" className={`btn btn-lime ${ck.iconOnlyPhone}`} aria-haspopup="dialog" onClick={() => setOpen('add')} aria-label={T.add}>
            <Plus size={14} aria-hidden /><span className={ck.btnWord}>{T.add}</span>
          </button>
        ) : undefined} />
      {said && <PageNotice notice={said} />}
      {data.types.length === 0 ? (
        <ClubSection even>
          <p className={ck.sectionTitle}>{T.emptyTitle}</p>
          <p className={ck.hint}>{T.empty}</p>
        </ClubSection>
      ) : isPhone ? phone : desk}
      {open === 'add' && canEdit && (
        <AddTypeWindow slug={slug} read={data} onClose={() => setOpen(null)}
          onDone={line => { setOpen(null); setSaid(saidDone(line)); void reload(); }} />
      )}
      {opened && (
        <TypeRecordWindow key={opened.id + String(opened.retired)} slug={slug} read={data} type={opened} canEdit={canEdit} onClose={() => setOpen(null)} onChanged={() => void reload()}
          onSaid={line => { setOpen(null); setSaid(saidDone(line)); void reload(); }} />
      )}
    </>
  );
}
