'use client';
/**
 * PEOPLE › PEOPLE (Board Ready Stage 3, Session 1; drawing tab 2, rulings 1 and 15). Everyone who helps run the club, filled
 * by itself from the seats the club already has, plus the people it adds. A TABLE at a desk (Name with the address under it,
 * Role with each live role on its own line: a member's title first and the seat quiet beside it, else the role and its team),
 * the name the link, one chevron column. "Not helping now" is a folded band at the foot. On a phone: one row per person.
 * The Status column comes with documents (Session 2): with no document types yet it could only ever say "None needed".
 * Toolbar: the Role pill leads; Search; Tools (Add people from a file); the one lime "＋ Add a person".
 */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronRight, MoreHorizontal, Plus } from 'lucide-react';
import { ClubRow, ClubRowBand, ClubRowFrame, ClubRowList, ClubSection, repKit } from '../RepKit';
import ck from '../ClubKit.module.css';
import tb from '@/components/admin/tournament/AdminToolbar.module.css';
import { CoachListToolbar } from '@/components/coaches/kit';
import { CoachToolbarMenu, CoachToolbarMenuItem } from '@/components/coaches/CoachToolbarMenu';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import LoadingState from '@/components/shared/LoadingState';
import SearchField from '@/components/shared/SearchField';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { useOrg } from '@/lib/org-context';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';
import { TEAM_STAFF_FILTER, isTeamStaff, roleFilterOptions, roleLine, type PersonView } from '@/lib/club-people-model';
import { useClubBrief } from '../ClubBriefProvider';
import { usePeople } from './people-api';
import AddPersonWindow from './AddPersonWindow';
import ImportPeopleWindow from './ImportPeopleWindow';
import css from './People.module.css';
import PageNotice, { saidDone, useNotice } from '@/components/shared/PageNotice';

const EVERYONE = '__everyone';
/** Not a role label, so no title a club types can be mistaken for it. */
const ALL_TEAM_STAFF = '__team_staff';

/** The Role column: one line per live role (ruling 15), an invited seat said so. */
export function RoleLines({ person }: { person: PersonView }) {
  const live = person.roles.filter(r => r.live);
  const shown = live.length ? live : person.roles.slice(0, 1);
  return (
    <span className={css.roles}>
      {shown.map(r => {
        const l = roleLine(r);
        return (
          <span key={r.id} className={css.roleLine}>
            {l.main}{l.quiet && <span className={css.quiet}> {l.quiet}</span>}
            {r.invited && <span className={css.quiet}> ({W.list.invited})</span>}
          </span>
        );
      })}
    </span>
  );
}

/** One line for a phone row's caption: the first live role. */
const firstRole = (p: PersonView) => {
  const r = p.roles.find(x => x.live) ?? p.roles[0];
  if (!r) return '';
  const l = roleLine(r);
  return [l.main, l.quiet].filter(Boolean).join(', ') + (r.invited ? ` (${W.list.invited})` : '');
};

export default function PeopleList() {
  const isPhone = useIsPhone();
  const router = useRouter();
  const { slug, data, error, reload } = usePeople();
  const { brief, reload: reloadBrief } = useClubBrief();
  // ⚖ A member limited to some levels reads their levels' coaches and adds no one, imports no file (Club seats Stage 3, ruling 2,
  // owner 2026-12-21): the routes refuse both, and the buttons are not drawn.
  const { limitedToTeamGroups } = useOrg();
  const [query, setQuery] = useState('');
  const wantsTeamStaff = useSearchParams().get('role') === TEAM_STAFF_FILTER;
  const [role, setRole] = useState(wantsTeamStaff ? ALL_TEAM_STAFF : EVERYONE);
  const [notHelpingOpen, setNotHelpingOpen] = useState(false);
  const [open, setOpen] = useState<null | 'add' | 'import'>(null);
  const [said, setSaid] = useNotice();

  // The rail and the Duplicates tab wear the brief's count, read from what People held; this read synced the seats first,
  // so when it finds a different number the brief reads again rather than the two places disagreeing.
  const synced = useRef<number | null>(null);
  const briefCount = brief?.counts.peopleDuplicates;
  useEffect(() => {
    const n = data?.duplicates;
    if (n == null || briefCount == null || n === briefCount || synced.current === n) return;
    synced.current = n;
    reloadBrief();
  }, [data, briefCount, reloadBrief]);

  const { live, notHelping, roles, anyTeamStaff } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = data?.people ?? [];
    const match = (p: PersonView) => (!q || p.name.toLowerCase().includes(q) || p.email.includes(q) || (p.parentEmail ?? '').includes(q)
      || p.roles.some(r => r.label.toLowerCase().includes(q) || (r.title ?? '').toLowerCase().includes(q) || (r.team ?? '').toLowerCase().includes(q)))
      && (role === EVERYONE || (role === ALL_TEAM_STAFF && isTeamStaff(p)) || p.roles.some(r => r.live && r.label === role));
    return {
      live: all.filter(p => p.live && match(p)),
      notHelping: all.filter(p => !p.live && match(p)),
      roles: roleFilterOptions(all),
      anyTeamStaff: all.some(isTeamStaff),
    };
  }, [data, query, role]);

  if (error) return <p className={css.error} role="alert">{error}</p>;
  if (!data) return <LoadingState label={W.loading} />;

  const base = `/${slug}/admin/people`;
  const hrefOf = (p: PersonView) => `${base}/${encodeURIComponent(p.id)}`;
  const roleOptions = [{ id: EVERYONE, label: W.list.everyone },
    ...(anyTeamStaff || role === ALL_TEAM_STAFF ? [{ id: ALL_TEAM_STAFF, label: W.list.allTeamStaff }] : []), ...roles.map(r => ({ id: r, label: r }))];
  const foldButton = (
    <button type="button" className={css.bandToggle} aria-expanded={notHelpingOpen} onClick={() => setNotHelpingOpen(o => !o)}>
      {notHelpingOpen ? '▾' : '▸'} {W.list.notHelping} <span className={css.foldCount}>{notHelping.length}</span>
    </button>
  );

  const deskRow = (p: PersonView) => (
    <tr key={p.id} className={repKit.rowOpens} onClick={() => { if (window.getSelection()?.toString()) return; router.push(hrefOf(p)); }}>
      <td>
        <Link href={hrefOf(p)} className={repKit.nameLink} onClick={e => e.stopPropagation()}>{p.name}</Link>
        <span className={css.email}>{p.under18 ? W.person.under18Label : p.email}</span>
      </td>
      <td className={p.live ? undefined : css.ended}><RoleLines person={p} /></td>
      <td className={repKit.go}><ChevronRight size={16} aria-hidden /></td>
    </tr>
  );

  const desk = (
    <div className={repKit.tableFrame}>
      <table className={repKit.table}>
        <thead>
          <tr>
            <th scope="col">{W.list.colName}</th>
            <th scope="col">{W.list.colRole}</th>
            <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
          </tr>
        </thead>
        <tbody>
          {live.map(deskRow)}
          {notHelping.length > 0 && (
            <Fragment>
              <tr className={repKit.band}><td colSpan={3}>{foldButton}</td></tr>
              {notHelpingOpen && notHelping.map(deskRow)}
            </Fragment>
          )}
        </tbody>
      </table>
    </div>
  );

  const phone = (
    <ClubRowFrame>
      {live.length > 0 && (
        <ClubRowList inset label={W.place}>
          {live.map(p => <ClubRow key={p.id} as="link" href={hrefOf(p)} chevron title={p.name} caption={firstRole(p)} />)}
        </ClubRowList>
      )}
      {notHelping.length > 0 && (
        <ClubRowList inset label={W.list.notHelping}>
          <ClubRowBand>{foldButton}</ClubRowBand>
          {notHelpingOpen && notHelping.map(p => <ClubRow key={p.id} as="link" href={hrefOf(p)} chevron title={p.name} caption={firstRole(p)} muted />)}
        </ClubRowList>
      )}
    </ClubRowFrame>
  );

  const nobody = data.people.length === 0;
  const none = live.length === 0 && notHelping.length === 0;

  return (
    <>
      <CoachListToolbar
        filters={isPhone ? undefined : <SearchField value={query} onChange={setQuery} label={W.list.search} />}
        actions={limitedToTeamGroups ? undefined : (
          <>
            <CoachToolbarMenu label={W.list.tools} icon={<MoreHorizontal size={15} aria-hidden />} collapseOnPhone bareOnPhone drawerOnPhone drawerTitle={W.list.tools}>
              <CoachToolbarMenuItem label={W.list.importDoor} onSelect={() => setOpen('import')} />
            </CoachToolbarMenu>
            <button type="button" className={`btn btn-lime ${ck.iconOnlyPhone}`} aria-haspopup="dialog" onClick={() => setOpen('add')} aria-label={W.list.add}>
              <Plus size={14} aria-hidden /><span className={ck.btnWord}>{W.list.add}</span>
            </button>
          </>
        )}>
        <SingleSelectDropdown label={W.list.roleFilter} options={roleOptions} value={role} onChange={setRole} lead />
      </CoachListToolbar>
      {isPhone && (
        <div className={tb.phoneSearchRow}>
          <SearchField value={query} onChange={setQuery} label={W.list.search} layout="fill" />
        </div>
      )}
      {said && <PageNotice notice={said} />}
      {nobody ? (
        <ClubSection even><p className={ck.hint}>{W.list.empty}</p></ClubSection>
      ) : none ? (
        <ClubSection even><p className={ck.hint}>{W.list.noneFound}</p></ClubSection>
      ) : isPhone ? phone : desk}
      {open === 'add' && !limitedToTeamGroups && (
        <AddPersonWindow slug={slug} read={data} onClose={() => setOpen(null)}
          onDone={(personId, line) => { setOpen(null); setSaid(saidDone(line)); void reload(); router.push(`${base}/${encodeURIComponent(personId)}`); }} />
      )}
      {open === 'import' && !limitedToTeamGroups && (
        <ImportPeopleWindow slug={slug} onClose={() => setOpen(null)}
          onDone={line => { setOpen(null); setSaid(saidDone(line)); void reload(); }} />
      )}
    </>
  );
}
