'use client';
/**
 * A PERSON'S DOCUMENTS (Board Ready Stage 3, Session 2; drawing tab 3, rulings 5, 6, 17, 18). The card on a person's page: one
 * line a document a type needs of them or they hold, worst status first (Missing, Expired, Due soon, Up to date), with the
 * roles that need it ("Needed for"), its dates, whether a file is Saved, and who recorded it ("Themselves" when the person did).
 * A TABLE at a desk, rows on a phone. A line opens the document's record; a Missing line opens Add a document on that type.
 * Status comes from DATES ONLY and is never a judgment of the person. The file is optional; /legal's notice sits under the
 * picker every time; opening a file asks the server, which writes the owner's Audit log first (no line, no link).
 */
import { useMemo, useState } from 'react';
import { ChevronRight, Plus, Upload } from 'lucide-react';
import { ClubRow, ClubRowList, ClubSection, RecordDelete, RepChip, SavePill, repKit, type ChipTone } from '../RepKit';
import KitDialog, { DialogCancel } from '../KitDialog';
import { AddDoor } from '../FieldRows';
import ck from '../ClubKit.module.css';
import DateInput from '@/components/shared/DateInput';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { useOrg } from '@/lib/org-context';
import { peopleSetupShows } from '@/lib/place-setup';
import { tournamentToday, formatStoredDate } from '@/lib/timezone';
import { fileSizeWords } from '@/lib/permit-words';
import { PEOPLE_WORDS as W, firstWord } from '@/lib/club-people-words';
import { STATUS_WORDS, MAX_FILE_BYTES, type DocStatus } from '@/lib/club-people-documents';
import { expiryFrom } from '@/lib/club-document-types';
import type { PersonView } from '@/lib/club-people-model';
import type { DocumentLine, DocumentView, PersonDocumentsRead } from '@/lib/club-people-documents-server';
import { peopleApi, send, usePersonDocuments } from './people-api';
import css from './People.module.css';
import PageNotice, { saidDone, saidPartly, useNotice } from '@/components/shared/PageNotice';

const D = W.docs;
const TONE: Record<DocStatus, ChipTone> = { ok: 'good', soon: 'warn', expired: 'bad', missing: 'bad' };
const ACCEPT = 'application/pdf,image/jpeg,image/png,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export const StatusChip = ({ status }: { status: DocStatus }) => <RepChip tone={TONE[status]}>{STATUS_WORDS[status]}</RepChip>;

const dayOrNever = (d: string | null) => (d ? formatStoredDate(d) : D.never);

/** Recorded by, with "Themselves" beneath the name when the person recorded it. */
function Recorder({ doc }: { doc: DocumentView }) {
  return (
    <>
      {doc.recordedBy ?? D.none}
      {doc.themselves && <span className={`${css.email} ${css.quiet}`}>{D.themselves}</span>}
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// ＋ Add a document, and Add a renewal
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function AddDocumentWindow({ slug, person, read, typeId: startType, onClose, onDone }: {
  slug: string; person: PersonView; read: PersonDocumentsRead; typeId?: string;
  onClose: () => void; onDone: (line: string) => void;
}) {
  const today = tournamentToday(new Date());
  const first = firstWord(person.name);
  // The notice names People › Setup only to someone who can open it (Club seats Stage 2C, ruling 8).
  const { userRole } = useOrg();
  const [typeId, setTypeId] = useState(startType ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [received, setReceived] = useState(today);
  const [expires, setExpires] = useState('');
  const [never, setNever] = useState(false);
  const [expiresTouched, setExpiresTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const type = read.addable.find(t => t.id === typeId) ?? null;
  const current = read.lines.find(l => l.typeId === typeId)?.doc ?? null;
  const renewing = !!current;
  // Expires fills itself from the type (and follows Received) until it is set by hand; "Never expires" for a type that never does.
  const fromType = type ? expiryFrom(received, type.lastsMonths) : null;
  const shownExpires = expiresTouched ? expires : (fromType ?? '');
  const shownNever = expiresTouched ? never : !!type && type.lastsMonths == null;
  const options = useMemo(() => read.addable.map(t => ({ id: t.id, label: t.name })), [read.addable]);

  async function submit() {
    setError(null);
    if (!typeId) { setError(D.needDocument); return; }
    if (!received) { setError(D.badReceived); return; }
    if (!shownNever && !shownExpires) { setError(D.badExpires); return; }
    if (file && file.size > MAX_FILE_BYTES) { setError(D.fileBig((file.size / (1024 * 1024)).toFixed(0))); return; }
    const body = new FormData();
    body.set('typeId', typeId);
    body.set('receivedOn', received);
    body.set('expiresOn', shownNever ? 'never' : shownExpires);
    if (file) body.set('file', file);
    setBusy(true);
    const res = await send(peopleApi(slug, `/${encodeURIComponent(person.id)}/documents`), 'POST', body);
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    onDone(renewing ? D.renewed(type?.name ?? '') : D.added(type?.name ?? ''));
  }

  const title = renewing && type ? D.renewalTitle(person.name, type.name) : D.addTitle(person.name);
  return (
    <KitDialog kind="form" size="medium" title={title} identity={renewing && current ? D.renewalSub(current.status === 'expired', current.expiresOn) : undefined}
      onClose={onClose} busy={busy} dirty={!!(file || typeId !== (startType ?? ''))}
      footer={(
        <>
          <DialogCancel />
          <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void submit()}>{renewing ? D.renewalAdd : D.submit}</button>
        </>
      )}>
      <div className={css.form}>
        {read.addable.length === 0 ? <p className={ck.hint}>{D.noTypes}</p> : (
          <>
            {!startType && (
              <div className={ck.field}>
                <span className={ck.label} id="pd-type-label">{D.document} <span className={ck.required} aria-hidden>*</span></span>
                <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy="pd-type-label" label={D.document}
                  placeholder={D.pickDocument} options={options} value={typeId} onChange={v => { setTypeId(v); setExpiresTouched(false); }} />
              </div>
            )}
            <div className={ck.field}>
              <span className={ck.label}>{D.file}</span>
              <AddDoor as="label" icon={Upload}>
                {file ? file.name : D.chooseFile}
                <input type="file" accept={ACCEPT} hidden disabled={busy} onChange={e => { setFile(e.target.files?.[0] ?? null); e.target.value = ''; }} />
              </AddDoor>
              <p className={ck.hint}>{file ? fileSizeWords(file.size) : D.fileHint}</p>
              {file && (
                <button type="button" className={css.nudgeUndo} onClick={() => setFile(null)}>{D.removeFile}</button>
              )}
              {/* /legal's notice, under the picker every time; never a tick box (the club, not us, collected the file). */}
              <p className={css.legalNotice}>{D.notice(first, read.settings.fileClock, peopleSetupShows(userRole))}</p>
            </div>
            <div className={css.pair}>
              <div className={ck.field}>
                <label className={ck.label} htmlFor="pd-received">{D.received} <span className={ck.required} aria-hidden>*</span></label>
                <DateInput id="pd-received" className={ck.input} value={received} onChange={v => setReceived(v)} />
              </div>
              <div className={ck.field}>
                <label className={ck.label} htmlFor="pd-expires">{D.expires}</label>
                <DateInput id="pd-expires" className={ck.input} value={shownNever ? '' : shownExpires} min={received || undefined} disabled={shownNever}
                  onChange={v => { setExpires(v); setExpiresTouched(true); setNever(false); }} />
                <label className={css.choice}>
                  <input type="checkbox" checked={shownNever} onChange={e => { setNever(e.target.checked); setExpiresTouched(true); if (!e.target.checked && !expires) setExpires(fromType ?? ''); }} />
                  {D.expiresNever}
                </label>
                {type && !expiresTouched && <p className={ck.hint}>{D.expiresFromType(type.lastsMonths)}</p>}
              </div>
            </div>
            {renewing && current?.hasFile && <p className={css.nudge} role="status">{D.renewalNudge(first)}</p>}
          </>
        )}
        {error && <p className={css.error} role="alert">{error}</p>}
      </div>
    </KitDialog>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// One document's record
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function DocumentRecordWindow({ slug, person, line, canOpenFiles, onClose, onChanged, onRenew, onSaid }: {
  slug: string; person: PersonView; line: DocumentLine & { doc: DocumentView }; canOpenFiles: boolean;
  onClose: () => void; onChanged: () => void; onRenew: (typeId: string) => void; onSaid: (line: string, partly?: boolean) => void;
}) {
  const doc = line.doc;
  // ⚖ A member limited to some levels changes dates and adds a renewal but never deletes a file or a document, even with Open saved
  // files on (`deletesInPeople`; Club seats Stage 3, ruling 2, owner 2026-12-21): the routes refuse it, and the doors are not drawn.
  const { limitedToTeamGroups } = useOrg();
  const [received, setReceived] = useState(doc.receivedOn);
  const [expires, setExpires] = useState(doc.expiresOn ?? '');
  const [never, setNever] = useState(doc.expiresOn == null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState<null | 'file' | 'document'>(null);
  const url = peopleApi(slug, `/documents/${encodeURIComponent(doc.id)}`);

  async function save(patch: Record<string, unknown>) {
    setBusy(true); setError(null);
    const res = await send(url, 'PATCH', patch);
    setBusy(false);
    if (!res.ok) { setError(res.error); setDirty(true); return; }
    setDirty(false);
    onChanged();
  }
  async function open() {
    setBusy(true); setError(null);
    const res = await send<{ url: string }>(`${peopleApi(slug, `/documents/${encodeURIComponent(doc.id)}/file`)}`, 'POST');
    setBusy(false);
    if (!res.ok) { setError(res.code === 'unrecorded' ? D.notRecorded : D.openFailed); return; }
    // A download link: the page stays where it is.
    window.location.assign(res.data.url);
  }
  async function remove(kind: 'file' | 'document') {
    setBusy(true);
    const res = kind === 'file' ? await send<{ failed?: number }>(url, 'POST', { action: 'delete_file' }) : await send<{ failed?: number }>(url, 'DELETE');
    setBusy(false);
    setAsking(null);
    if (!res.ok) { setError(res.error); return; }
    const failed = res.data.failed ?? 0;
    const said = kind === 'file' ? D.fileDeleted : D.documentDeleted(doc.typeName);
    if (kind === 'document') { onSaid(failed ? `${said} ${D.removalFailed(failed)}` : said, failed > 0); return; }
    onChanged();
    onSaid(failed ? `${said} ${D.removalFailed(failed)}` : said, failed > 0);
  }

  return (
    <>
      <KitDialog kind="form" size="medium" record title={doc.typeName} identity={person.name} onClose={onClose} busy={busy}
        status={<SavePill inline saving={busy} dirty={dirty} error={error} onRetry={() => setError(null)} />}>
        {/* No wrapper: the window's last child must be the delete door itself, or the dialog keeps its tall bottom reserve for the Saved pill. */}
        <>
          <div className={css.pair}>
            <div className={ck.field}>
              <label className={ck.label} htmlFor="pdr-received">{D.received}</label>
              <DateInput id="pdr-received" className={ck.input} value={received} disabled={busy}
                onChange={v => { setReceived(v); if (v) void save({ receivedOn: v }); }} />
            </div>
            <div className={ck.field}>
              <label className={ck.label} htmlFor="pdr-expires">{D.expires}</label>
              <DateInput id="pdr-expires" className={ck.input} value={never ? '' : expires} min={received || undefined} disabled={busy || never}
                onChange={v => { setExpires(v); if (v) void save({ expiresOn: v }); }} />
              <label className={css.choice}>
                <input type="checkbox" checked={never} disabled={busy}
                  onChange={e => {
                    if (e.target.checked) { setNever(true); void save({ expiresOn: null }); return; }
                    // Unticking Never gives it a day to start from (the day received), which the club then sets.
                    const day = expires || received;
                    setNever(false); setExpires(day); void save({ expiresOn: day });
                  }} />
                {D.expiresNever}
              </label>
            </div>
          </div>
          {/* The read-only facts, set off from the two dates above (the part a club edits): the status the dates give, who recorded it
              and when, and the file with its own door beside it. */}
          <dl className={`${css.facts} ${css.recordFacts}`}>
            <dt>{D.status}</dt><dd><StatusChip status={line.status} /></dd>
            <dt>{D.colRecordedBy}</dt>
            <dd>{doc.recordedBy ?? D.none}{doc.themselves && <span className={`${css.quiet} ${css.sideNote}`}>{D.themselves}</span>}</dd>
            <dt>{D.colRecordedOn}</dt><dd>{formatStoredDate(doc.recordedOn)}</dd>
            <dt>{D.file}</dt>
            <dd>
              <span className={css.fileRow}>
                {!doc.hasFile ? D.fileNone : canOpenFiles
                  ? <button type="button" className={css.nudgeUndo} disabled={busy} onClick={() => void open()}>{D.openFile}</button>
                  : D.fileKept}
                {doc.hasFile && canOpenFiles && !limitedToTeamGroups && <button type="button" className={css.fileDelete} disabled={busy} onClick={() => setAsking('file')}>{D.deleteFile}</button>}
              </span>
              {doc.hasFile && doc.fileRemoveAfter && <span className={`${css.email} ${css.quiet}`}>{D.earlierFile(doc.fileRemoveAfter)}</span>}
            </dd>
          </dl>
          <button type="button" className={`btn btn-outline ${css.startBtn}`} disabled={busy} onClick={() => onRenew(doc.typeId)}>{D.renewalAdd}</button>
          {error && <p className={css.error} role="alert">{error}</p>}
          {/* A document that holds a file takes it along, so its door shows only to someone who may open saved files. */}
          {!limitedToTeamGroups && (!doc.hasFile || canOpenFiles) && (
            <div className={css.rareDoor}>
              <RecordDelete onClick={() => setAsking('document')} disabled={busy}>{D.deleteDocument}</RecordDelete>
            </div>
          )}
        </>
      </KitDialog>
      {asking && (
        <KitDialog kind="question" raised busy={busy} onClose={() => setAsking(null)}
          title={asking === 'file' ? D.deleteFileTitle : D.deleteDocumentTitle(doc.typeName)}
          footer={(
            <>
              <DialogCancel />
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void remove(asking)}>{asking === 'file' ? D.deleteFile : D.deleteDocument}</button>
            </>
          )}>
          <p className={ck.hint}>{asking === 'file' ? D.deleteFileBody : D.deleteDocumentBody}</p>
        </KitDialog>
      )}
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// The card
// ═══════════════════════════════════════════════════════════════════════════════════════════════

export default function PersonDocuments({ person, slug }: { person: PersonView; slug: string }) {
  const isPhone = useIsPhone();
  const { data, error, reload } = usePersonDocuments(person.id);
  const [open, setOpen] = useState<null | { kind: 'add'; typeId?: string } | { kind: 'record'; typeId: string }>(null);
  const [earlierOpen, setEarlierOpen] = useState(false);
  const [said, setSaid] = useNotice();

  if (error) return <ClubSection title={D.title} even><p className={css.error} role="alert">{error}</p></ClubSection>;
  if (!data) return null;

  const recordLine = open?.kind === 'record' ? data.lines.find(l => l.typeId === open.typeId && l.doc) ?? null : null;
  const openLine = (l: DocumentLine) => (l.doc ? setOpen({ kind: 'record', typeId: l.typeId }) : setOpen({ kind: 'add', typeId: l.typeId }));

  const desk = (
    <div className={repKit.tableFrame}>
      <table className={repKit.table}>
        <thead>
          <tr>
            <th scope="col">{D.colDocument}</th>
            <th scope="col">{D.colNeededFor}</th>
            <th scope="col">{D.colStatus}</th>
            <th scope="col">{D.colReceived}</th>
            <th scope="col">{D.colExpires}</th>
            <th scope="col">{D.colFile}</th>
            <th scope="col">{D.colRecordedBy}</th>
            <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
          </tr>
        </thead>
        <tbody>
          {data.lines.map(l => (
            <tr key={l.typeId} className={repKit.rowOpens} onClick={() => openLine(l)}>
              <td>
                <button type="button" className={`${repKit.nameButton} ${repKit.nameLink}`} aria-haspopup="dialog" onClick={e => { e.stopPropagation(); openLine(l); }}>{l.typeName}</button>
              </td>
              <td>{l.neededFor.length ? <span className={css.roles}>{l.neededFor.map(n => <span key={n} className={css.roleLine}>{n}</span>)}</span> : <span className={css.quiet}>{D.none}</span>}</td>
              <td><StatusChip status={l.status} /></td>
              <td>{l.doc ? formatStoredDate(l.doc.receivedOn) : D.none}</td>
              <td>{l.doc ? dayOrNever(l.doc.expiresOn) : D.none}</td>
              <td className={l.doc?.hasFile ? undefined : css.quiet}>{l.doc ? (l.doc.hasFile ? D.fileSaved : D.fileNone) : D.none}</td>
              <td>{l.doc ? <Recorder doc={l.doc} /> : D.none}</td>
              <td className={repKit.go}><ChevronRight size={16} aria-hidden /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const phone = (
    <ClubRowList inset label={D.title}>
      {data.lines.map(l => (
        <ClubRow key={l.typeId} as="button" aria-haspopup="dialog" onClick={() => openLine(l)} chevron title={l.typeName}
          caption={l.doc ? `${D.colExpires} ${dayOrNever(l.doc.expiresOn)}` : l.neededFor.join(', ')} trail={<StatusChip status={l.status} />} />
      ))}
    </ClubRowList>
  );

  return (
    <>
      {said && <PageNotice notice={said} />}
      <ClubSection title={D.title} list={isPhone}
        actions={(
          <button type="button" className={`btn btn-outline ${ck.iconOnlyPhone}`} aria-haspopup="dialog" aria-label={D.add} onClick={() => setOpen({ kind: 'add' })}>
            <Plus size={14} aria-hidden /><span className={ck.btnWord}>{D.add}</span>
          </button>
        )}>
        {data.lines.length === 0
          ? <p className={ck.hint}>{data.addable.length === 0 ? D.noTypes : D.empty}</p>
          : isPhone ? phone : desk}
        {data.earlier.length > 0 && (
          <div className={css.earlier}>
            <button type="button" className={css.bandToggle} aria-expanded={earlierOpen} onClick={() => setEarlierOpen(o => !o)}>
              {earlierOpen ? '▾' : '▸'} {D.earlier} <span className={css.foldCount}>{data.earlier.length}</span>
            </button>
            {earlierOpen && (
              <ul className={css.earlierList}>
                {data.earlier.map(d => (
                  <li key={d.id}>
                    {d.typeName}
                    <span className={css.quiet}> {D.colReceived} {formatStoredDate(d.receivedOn)}, {D.colExpires} {dayOrNever(d.expiresOn)}{d.hasFile && d.fileRemoveAfter ? `, ${D.earlierFile(d.fileRemoveAfter).toLowerCase()}` : ''}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </ClubSection>
      {open?.kind === 'add' && (
        <AddDocumentWindow slug={slug} person={person} read={data} typeId={open.typeId} onClose={() => setOpen(null)}
          onDone={line => { setOpen(null); setSaid(saidDone(line)); void reload(); }} />
      )}
      {recordLine && recordLine.doc && (
        <DocumentRecordWindow key={recordLine.doc.id} slug={slug} person={person} line={recordLine as DocumentLine & { doc: DocumentView }}
          canOpenFiles={data.canOpenFiles} onClose={() => setOpen(null)} onChanged={() => void reload()}
          onRenew={typeId => setOpen({ kind: 'add', typeId })}
          onSaid={(line, partly) => { setOpen(null); setSaid(saidPartly(line, !!partly)); void reload(); }} />
      )}
    </>
  );
}
