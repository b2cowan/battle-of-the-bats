'use client';
/**
 * PEOPLE › DOCUMENTS (Board Ready Stage 3, Session 2; drawing tab 3, ruling 8 and 13). The club's list for chasing: who is
 * Missing a document, whose has Expired, whose is Due soon, and who is Up to date (folded, last). A TABLE at a desk (Person,
 * Document, Status, Expires, Received, Role, one chevron column), banded by status; the Status pill leads the toolbar and
 * shows each band's count. One row per person per document: the row opens that person. On a phone: one row per person and
 * document. Export (xlsx / csv) is the one tool: it carries names, document names, status and dates, never a file or an
 * address, and its line is on the Audit log BEFORE the file is made. Anyone who opens People may read the list.
 *
 * Session 3 (item 2): "Email everyone who needs a document" opens the colleague window on People's own Who rows; under the
 * list, when it was last sent, by whom and to how many (every People opener sees THAT it went; its words stay in
 * Communications). With reminders on and no club contact, the amber line says reminders aren't going out.
 */
import { Fragment, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { ClubRow, ClubRowBand, ClubRowFrame, ClubRowList, ClubSection, repKit } from '../RepKit';
import ck from '../ClubKit.module.css';
import tb from '@/components/admin/tournament/AdminToolbar.module.css';
import { CoachListToolbar } from '@/components/coaches/kit';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import ExportMenu from '@/components/admin/ExportMenu';
import LoadingState from '@/components/shared/LoadingState';
import SearchField from '@/components/shared/SearchField';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { useOrg } from '@/lib/org-context';
import { formatStoredDate } from '@/lib/timezone';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';
import { STATUS_ORDER, STATUS_WORDS, type DocStatus } from '@/lib/club-people-documents';
import { nameKey } from '@/lib/club-document-types';
import type { DocumentsTabRow } from '@/lib/club-people-documents-server';
import {
  downloadXLSX, generateCSV, downloadCSVBlob, buildFilename, serializeRows, serializeHeaders, type ExportColumnDef,
} from '@/lib/export';
import { formulaSafeRow } from '@/lib/export/formula-safe';
import { peopleApi, send, useDocumentsTab } from './people-api';
import { StatusChip } from './PersonDocuments';
import NoContactLine from './NoContactLine';
import EmailColleaguesWindow from '../communications/EmailColleaguesWindow';
import { PEOPLE_MAIL } from '@/lib/club-people-reminder-words';
import { inThisYear } from '@/lib/families-words';
import css from './People.module.css';
import PageNotice, { saidDone, saidFailed, useNotice } from '@/components/shared/PageNotice';

const B = W.board;
const EVERYTHING = '__everything';

const EXPORT_COLS: ExportColumnDef[] = [
  { label: B.colPerson, key: 'person', format: 'text' },
  { label: B.colDocument, key: 'typeName', format: 'text' },
  { label: B.colStatus, key: 'statusWord', format: 'text' },
  { label: B.colExpires, key: 'expires', format: 'text' },
  { label: B.colReceived, key: 'received', format: 'text' },
  { label: B.colRole, key: 'role', format: 'text' },
];

const expiresWord = (r: DocumentsTabRow) => (r.status === 'missing' ? W.docs.none : r.expiresOn ? formatStoredDate(r.expiresOn) : W.docs.never);
const receivedWord = (r: DocumentsTabRow) => (r.receivedOn ? formatStoredDate(r.receivedOn) : W.docs.none);

export default function PeopleDocumentsBoard() {
  const isPhone = useIsPhone();
  const router = useRouter();
  const { currentOrg } = useOrg();
  const { slug, data, error, reload } = useDocumentsTab();
  const [writing, setWriting] = useState(false);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState(EVERYTHING);
  const [group, setGroup] = useState(EVERYTHING);
  const [upOpen, setUpOpen] = useState(false);
  const [said, setSaid] = useNotice();

  const { counts, shown, inGroup, groupOptions } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = data?.rows ?? [];
    // The Group pill narrows first, so the Status counts say how the chosen group stands (Board: 3 Missing).
    const inGroup = group === EVERYTHING ? all : all.filter(r => r.groups.includes(group));
    const counts: Record<DocStatus, number> = { missing: 0, expired: 0, soon: 0, ok: 0 };
    for (const r of inGroup) counts[r.status]++;
    const shown = inGroup.filter(r => (status === EVERYTHING || r.status === status)
      && (!q || r.person.toLowerCase().includes(q) || r.typeName.toLowerCase().includes(q) || r.role.toLowerCase().includes(q)));
    // Only a group someone in the club is in (and has a line for) is offered, in Needed by's own order, the club's roles last.
    const present = new Set(all.flatMap(r => r.groups));
    const roleNames = data?.roleNames ?? [];
    const groupOptions = [
      { id: EVERYTHING, label: W.list.everyone },
      ...Object.entries(W.types.neededByGroups).filter(([k]) => present.has(k)).map(([k, g]) => ({ id: k, label: g.label })),
      ...roleNames.filter(r => present.has(nameKey(r.id))).map(r => ({ id: nameKey(r.id), label: r.name })),
    ];
    return { counts, shown, inGroup, groupOptions };
  }, [data, query, status, group]);

  if (error) return <p className={css.error} role="alert">{error}</p>;
  if (!data) return <LoadingState label={W.loading} />;

  const base = `/${slug}/admin/people`;
  const hrefOf = (r: DocumentsTabRow) => `${base}/${encodeURIComponent(r.personId)}`;
  const statusOptions = [
    { id: EVERYTHING, label: `${W.list.everyone} (${inGroup.length})` },
    ...STATUS_ORDER.map(s => ({ id: s, label: `${STATUS_WORDS[s]} (${counts[s]})` })),
  ];
  // Picking Up to date opens its band: a filter that showed a closed fold would look empty.
  const upShown = upOpen || status === 'ok';

  const exportRows = () => shown.map(r => ({ ...r, statusWord: STATUS_WORDS[r.status], expires: expiresWord(r), received: receivedWord(r) }));
  /** The Audit log line first; no line, no file. */
  const logged = async (make: () => void) => {
    const r = await send(peopleApi(slug, '/documents/export'), 'POST', { rows: shown.length });
    if (!r.ok) { setSaid(saidFailed(r.error || B.exportFailed)); return; }
    make();
  };
  const exportXLSX = () => logged(() => downloadXLSX(
    buildFilename({ org: slug, dataset: B.exportFile }, 'xlsx'), serializeHeaders(EXPORT_COLS), serializeRows(exportRows(), EXPORT_COLS), W.docs.title));
  const exportCSV = () => logged(() => downloadCSVBlob(
    buildFilename({ org: slug, dataset: B.exportFile }, 'csv'), generateCSV(formulaSafeRow(serializeHeaders(EXPORT_COLS)), serializeRows(exportRows(), EXPORT_COLS).map(formulaSafeRow))));

  const deskRow = (r: DocumentsTabRow) => (
    <tr key={r.key} className={repKit.rowOpens} onClick={() => { if (window.getSelection()?.toString()) return; router.push(hrefOf(r)); }}>
      <td><Link href={hrefOf(r)} className={repKit.nameLink} onClick={e => e.stopPropagation()}>{r.person}</Link>{r.nobodyToRemind && <span className={css.email}>{W.person.nobodyToRemind}</span>}</td>
      <td>{r.typeName}</td>
      <td><StatusChip status={r.status} /></td>
      <td>{expiresWord(r)}</td>
      <td>{receivedWord(r)}</td>
      <td>{r.role || W.docs.none}</td>
      <td className={repKit.go}><ChevronRight size={16} aria-hidden /></td>
    </tr>
  );
  const bandRow = (s: DocStatus, n: number) => (
    <tr key={`band-${s}`} className={repKit.band}>
      <td colSpan={7}>
        {s === 'ok' ? (
          <button type="button" className={css.bandToggle} aria-expanded={upShown} onClick={() => setUpOpen(o => !o)}>
            {upShown ? '▾' : '▸'} {STATUS_WORDS[s]} <span className={css.foldCount}>{n}</span>
          </button>
        ) : <>{STATUS_WORDS[s]} <span className={css.foldCount}>{n}</span></>}
      </td>
    </tr>
  );
  const inBand = (s: DocStatus) => shown.filter(r => r.status === s);

  const desk = (
    <div className={repKit.tableFrame}>
      <table className={repKit.table}>
        <thead>
          <tr>
            <th scope="col">{B.colPerson}</th>
            <th scope="col">{B.colDocument}</th>
            <th scope="col">{B.colStatus}</th>
            <th scope="col">{B.colExpires}</th>
            <th scope="col">{B.colReceived}</th>
            <th scope="col">{B.colRole}</th>
            <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
          </tr>
        </thead>
        <tbody>
          {STATUS_ORDER.map(s => {
            const rows = inBand(s);
            if (rows.length === 0) return null;
            return (
              <Fragment key={s}>
                {bandRow(s, rows.length)}
                {(s !== 'ok' || upShown) && rows.map(deskRow)}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  const phoneCaption = (r: DocumentsTabRow) => `${STATUS_WORDS[r.status]}${r.status === 'missing' ? '' : `, ${r.expiresOn ? `expires ${formatStoredDate(r.expiresOn)}` : W.docs.never.toLowerCase()}`}${r.nobodyToRemind ? `, ${W.person.nobodyToRemind.toLowerCase()}` : ''}`;
  const phone = (
    <ClubRowFrame>
      {STATUS_ORDER.map(s => {
        const rows = inBand(s);
        if (rows.length === 0) return null;
        return (
          <ClubRowList key={s} inset label={STATUS_WORDS[s]}>
            {s === 'ok' && (
              <ClubRowBand>
                <button type="button" className={css.bandToggle} aria-expanded={upShown} onClick={() => setUpOpen(o => !o)}>
                  {upShown ? '▾' : '▸'} {STATUS_WORDS[s]} <span className={css.foldCount}>{rows.length}</span>
                </button>
              </ClubRowBand>
            )}
            {(s !== 'ok' || upShown) && rows.map(r => (
              <ClubRow key={r.key} as="link" href={hrefOf(r)} chevron title={`${r.person}, ${r.typeName}`} caption={phoneCaption(r)} muted={s === 'ok'} />
            ))}
          </ClubRowList>
        );
      })}
    </ClubRowFrame>
  );

  const nothing = data.rows.length === 0;
  // The door is offered while anyone needs something a role of theirs asks for (whatever the pills show); the window counts live.
  const needsAny = data.rows.some(r => r.needed && r.status !== 'ok');
  const last = data.lastSent ?? null;
  const none = shown.length === 0;
  const allClear = !nothing && counts.missing + counts.expired + counts.soon === 0 && status === EVERYTHING && !query.trim();

  return (
    <>
      <CoachListToolbar
        filters={(
          <>
            {!isPhone && <SearchField value={query} onChange={setQuery} label={B.search} />}
            {groupOptions.length > 2 && (
              <SingleSelectDropdown label={B.group} options={groupOptions} value={group} onChange={setGroup} restQuiet restValue={EVERYTHING} />
            )}
          </>
        )}
        actions={(
          <>
            {needsAny && data.communicationsOn !== false && (
              <button type="button" className="btn btn-outline" onClick={() => setWriting(true)}>{PEOPLE_MAIL.door}</button>
            )}
            <ExportMenu formats={['xlsx', 'csv']} onExportXLSX={exportXLSX} onExportCSV={exportCSV} disabled={shown.length === 0} planId={currentOrg?.planId} />
          </>
        )}>
        <SingleSelectDropdown label={B.colStatus} options={statusOptions} value={status} onChange={setStatus} lead />
      </CoachListToolbar>
      {isPhone && (
        <div className={tb.phoneSearchRow}>
          <SearchField value={query} onChange={setQuery} label={B.search} layout="fill" />
        </div>
      )}
      {/* Last sent sits under the door, where someone deciding whether to send again looks (the 390 pass). */}
      {last && (
        <p className={ck.hint}>{PEOPLE_MAIL.lastSent(formatStoredDate(last.at, { withYear: !inThisYear(last.at) }), last.by ?? PEOPLE_MAIL.noName, last.reached)}</p>
      )}
      {/* Walk §675 call 1: with Communications off the door is gone and this line says why. */}
      {needsAny && data.communicationsOn === false && <p className={ck.hint}>{PEOPLE_MAIL.commsOff}</p>}
      {said && <PageNotice notice={said} />}
      {data.remindersOn && data.hasContact === false && <NoContactLine slug={slug} />}
      {allClear && <ClubSection even><p className={ck.hint}>{B.allClear}</p></ClubSection>}
      {nothing ? (
        <ClubSection even><p className={ck.hint}>{data.hasTypes ? B.allClear : B.noRows}</p></ClubSection>
      ) : none ? (
        <ClubSection even><p className={ck.hint}>{B.noneFound}</p></ClubSection>
      ) : isPhone ? phone : desk}
      {!nothing && <p className={`${ck.hint} ${ck.tableNote}`}>{B.dueNote(data.dueSoonDays)}</p>}
      {writing && (
        <EmailColleaguesWindow kind="people" q={`orgSlug=${encodeURIComponent(slug)}`} slug={slug} eyebrow={W.place}
          onClose={() => setWriting(false)}
          onSent={text => { setWriting(false); setSaid(saidDone(text)); void reload(); }} />
      )}
    </>
  );
}
