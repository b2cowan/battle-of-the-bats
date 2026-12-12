'use client';
/**
 * PEOPLE › ONE PERSON (Board Ready Stage 3, Session 1; drawing tabs 3, 8 and 9, rulings 15 and 16). A record page: the bar
 * names it ("← People │ name", the address beside it). The Roles card lists every role with its Team, Season and Where (the
 * words record's "Where", not "From"): a member's title first with the seat quiet beside it; a seat's Where is the place it
 * lives (Members, Rep teams, House league), and it ends there; a role the club added says who added it and opens its own
 * window, where it is changed or ended. "＋ Add a role" adds one of the club's own roles. A person with no live role reads
 * "Not helping now since …" and their roles show when each ended.
 * Session 2 adds the Documents card (with "Needed for"), "What the club holds about …" and Delete.
 */
import { useState } from 'react';
import { ChevronRight, Plus } from 'lucide-react';
import { useHandNamedPlace } from '@/components/admin/AdminBarPlace';
import { usePageTitle } from '@/lib/usePageTitle';
import { ClubRow, ClubRowList, ClubSection, NoticePill, repKit } from '../RepKit';
import ck from '../ClubKit.module.css';
import LoadingState from '@/components/shared/LoadingState';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { formatStoredDate } from '@/lib/timezone';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';
import type { RoleView } from '@/lib/club-people-model';
import { usePerson } from './people-api';
import AddPersonWindow from './AddPersonWindow';
import RoleWindow from './RoleWindow';
import css from './People.module.css';

const WHERE_WORD = (r: RoleView) => (r.where === 'member' ? W.where.member : r.where === 'rep' ? W.where.rep
  : r.where === 'league' ? W.where.league : W.where.addedBy(r.addedBy));
// "Current" is only what a live role with no season attached is; an ended role never reads "Current".
const SEASON_WORD = (r: RoleView) => r.season ?? (r.live ? W.current : '—');
/** A role's own cell: a member's title, the seat quiet beside it (ruling 15); an invited seat said so. */
function RoleCell({ r }: { r: RoleView }) {
  return (
    <>
      {r.title ?? r.label}
      {r.title && r.title.trim().toLowerCase() !== r.label.trim().toLowerCase() && <span className={css.quiet}> {r.label}</span>}
      {r.invited && <span className={css.quiet}> ({W.list.invited})</span>}
    </>
  );
}

export default function PersonScreen({ personId }: { personId: string }) {
  const isPhone = useIsPhone();
  const { slug, data, error, reload } = usePerson(personId);
  const [open, setOpen] = useState<null | { kind: 'add' } | { kind: 'role'; role: RoleView }>(null);
  const [said, setSaid] = useState<string | null>(null);
  const p = data?.person ?? null;

  useHandNamedPlace(p ? { title: p.name, detail: p.email } : null);
  // dot-join-ok: the browser tab's "record · place" title, the house form (the deal page's).
  usePageTitle(p ? `${p.name} · ${W.place}` : null);

  if (error) return <p className={css.error} role="alert">{error}</p>;
  if (!data || !p) return <LoadingState label={W.loading} />;

  const allEnded = !p.live;
  // An Ended column of its own whenever any role has ended, so the date is a fact in a column, not a line under "Where".
  const anyEnded = p.roles.some(r => !r.live);
  const openRole = (r: RoleView) => (r.source === 'club' ? () => setOpen({ kind: 'role', role: r }) : undefined);

  const desk = (
    <div className={repKit.tableFrame}>
      <table className={repKit.table}>
        <thead>
          <tr>
            <th scope="col">{W.person.colRole}</th>
            <th scope="col">{W.person.colTeam}</th>
            <th scope="col">{W.person.colSeason}</th>
            <th scope="col">{W.person.colWhere}</th>
            {anyEnded && <th scope="col">{W.person.colEnded}</th>}
            <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
          </tr>
        </thead>
        <tbody>
          {p.roles.map(r => {
            const onOpen = openRole(r);
            return (
              <tr key={r.id} className={`${onOpen ? repKit.rowOpens : ''} ${r.live ? '' : css.ended}`} onClick={onOpen}>
                <td>
                  {onOpen
                    ? <button type="button" className={repKit.nameButton} onClick={e => { e.stopPropagation(); onOpen(); }}><RoleCell r={r} /></button>
                    : <RoleCell r={r} />}
                </td>
                <td>{r.team ?? '—'}</td>
                <td>{SEASON_WORD(r)}</td>
                <td>{WHERE_WORD(r)}</td>
                {anyEnded && <td>{r.live ? '—' : formatStoredDate(r.endedAt)}</td>}
                <td className={repKit.go}>{onOpen && <ChevronRight size={16} aria-hidden />}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  const phone = (
    <ClubRowList inset label={W.person.roles}>
      {p.roles.map(r => {
        const onOpen = openRole(r);
        // The desk's Where column on a phone too: a seat's row opens nothing, and "Members" or "Rep teams" says where it is
        // changed (the /ux pass at 390).
        const caption = [r.team, r.live ? WHERE_WORD(r) : W.roleRecord.ended(r.endedAt!)].filter(Boolean).join(', ');
        return onOpen
          ? <ClubRow key={r.id} as="button" onClick={onOpen} chevron title={<RoleCell r={r} />} caption={caption || undefined} muted={!r.live} />
          : <ClubRow key={r.id} title={<RoleCell r={r} />} caption={caption || undefined} muted={!r.live} />;
      })}
    </ClubRowList>
  );

  return (
    <>
      {said && <NoticePill message={said} onDone={() => setSaid(null)} />}
      {/* A phone's bar cuts the address short; the page says it whole (the /ux pass at 390). */}
      {isPhone && p.email && <p className={`${ck.hint} ${css.email}`}>{p.email}</p>}
      {allEnded && p.notHelpingSince && <p className={css.notHelping}>{W.person.notHelpingSince(p.notHelpingSince)}</p>}
      <ClubSection title={W.person.roles} list={isPhone}
        actions={(
          <button type="button" className={`btn btn-outline ${ck.iconOnlyPhone}`} aria-haspopup="dialog" aria-label={W.person.addRole} onClick={() => setOpen({ kind: 'add' })}>
            <Plus size={14} aria-hidden /><span className={ck.btnWord}>{W.person.addRole}</span>
          </button>
        )}>
        {p.roles.length === 0 ? <p className={ck.hint}>{W.person.noRoles}</p> : isPhone ? phone : desk}
      </ClubSection>
      {open?.kind === 'add' && (
        <AddPersonWindow slug={slug} read={data} person={p} onClose={() => setOpen(null)}
          onDone={(_, line) => { setOpen(null); setSaid(line); void reload(); }} />
      )}
      {open?.kind === 'role' && (
        <RoleWindow slug={slug} read={data} person={p} role={open.role} onClose={() => setOpen(null)}
          onChanged={() => void reload()} onEnded={line => { setOpen(null); setSaid(line); void reload(); }} />
      )}
    </>
  );
}
