'use client';
/**
 * PEOPLE › ONE PERSON (Board Ready Stage 3, Session 1; drawing tabs 3, 8 and 9, rulings 15 and 16). A record page: the bar
 * names it ("← People │ name", the address beside it). The Roles card lists every role with its Team, Season and Where (the
 * words record's "Where", not "From"): a member's title first with the seat quiet beside it; a seat's Where is the place it
 * lives (Members, Rep teams, House league), and it ends there; a role the club added says who added it and opens its own
 * window, where it is changed or ended. "＋ Add a role" adds one of the club's own roles. A person with no live role reads
 * "Not helping now since …" and their roles show when each ended.
 * Session 2: the Documents card (with "Needed for") sits under Roles; "What the club holds about …" and Delete follow.
 */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, FileText, Plus } from 'lucide-react';
import { useHandNamedPlace } from '@/components/admin/AdminBarPlace';
import { usePageTitle } from '@/lib/usePageTitle';
import { ClubRow, ClubRowList, ClubSection, NoticePill, RecordDelete, repKit } from '../RepKit';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import LoadingState from '@/components/shared/LoadingState';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { formatStoredDate } from '@/lib/timezone';
import { PEOPLE_WORDS as W, firstWord } from '@/lib/club-people-words';
import { REMINDER_SIDE as RS } from '@/lib/club-people-reminder-words';
import SwitchRow from '../sponsorships/SwitchRow';
import type { RoleView } from '@/lib/club-people-model';
import { peopleApi, send, usePerson } from './people-api';
import AddPersonWindow from './AddPersonWindow';
import RoleWindow from './RoleWindow';
import PersonDocuments from './PersonDocuments';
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

/**
 * "Under 18" (mig 670, /legal H1): the person is never matched by email and has no sign-in. Ticked, their old address becomes the
 * parent's; unticked (they turned 18) it asks for their own address first. A refusal says why (an account, a seat).
 */
function PersonUnder18({ slug, personId, initial, parentEmail, onChanged, onRefused }: {
  slug: string; personId: string; initial: boolean; parentEmail: string | null; onChanged: (line: string) => void; onRefused: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const [own, setOwn] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save(next: boolean, email?: string) {
    setBusy(true);
    setError(null);
    const r = await send<{ under18: boolean }>(peopleApi(slug, `/${encodeURIComponent(personId)}`), 'PATCH', { under18: next, ...(email ? { email } : {}) });
    setBusy(false);
    if (!r.ok) { setError(r.error); onRefused(); return; } // the page is read again, so what it shows is what is stored
    setAsking(false);
    onChanged(next ? W.person.markedUnder18 : W.person.unmarkedUnder18);
  }
  return (
    <ClubSection even>
      <SwitchRow id="person-under18" name={W.person.under18Label} hint={W.person.under18Hint} on={initial} disabled={busy}
        onChange={v => { if (v) void save(true); else setAsking(true); }} />
      {initial && parentEmail && <p className={ck.hint}>{W.person.parentEmailLine(parentEmail)}</p>}
      {initial && <p className={ck.hint}>{W.person.noReminders}</p>}
      {asking && initial && (
        <div className={ck.field}>
          <label className={ck.label} htmlFor="person-own-email">{W.person.ownEmail}</label>
          <input id="person-own-email" className={ck.input} type="email" inputMode="email" autoComplete="off" maxLength={254} value={own} onChange={e => setOwn(e.target.value)} aria-describedby="person-own-email-hint" />
          <p id="person-own-email-hint" className={ck.hint}>{W.person.ownEmailHint}</p>
          <button type="button" className="btn btn-lime" disabled={busy || !own.trim()} onClick={() => void save(false, own.trim())}>{W.person.saveOwnEmail}</button>{' '}
          <button type="button" className="btn btn-outline" disabled={busy} onClick={() => { setAsking(false); setOwn(''); setError(null); }}>{W.person.cancelOwnEmail}</button>
        </div>
      )}
      {error && <p className={css.error} role="alert">{error}</p>}
    </ClubSection>
  );
}

/** "Send {name} reminders" (Session 3, ruling 10; tab 3): the person's own switch, saved the moment it is pressed. */
function PersonReminders({ slug, personId, first, initial, onSaid }: {
  slug: string; personId: string; first: string; initial: boolean; onSaid: (text: string) => void;
}) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function change(next: boolean) {
    setBusy(true);
    setError(null);
    setOn(next);
    const r = await send<{ remindersOn: boolean }>(peopleApi(slug, `/${encodeURIComponent(personId)}`), 'PATCH', { remindersOn: next });
    setBusy(false);
    if (!r.ok) { setOn(!next); setError(r.error || RS.switchFailed); return; }
    onSaid(RS.switchSaved);
  }
  return (
    <ClubSection even>
      <SwitchRow id="person-reminders" name={RS.switchLabel(first)} hint={RS.switchHint(first)} on={on} disabled={busy} onChange={v => void change(v)} />
      {error && <p className={css.error} role="alert">{error}</p>}
    </ClubSection>
  );
}

export default function PersonScreen({ personId }: { personId: string }) {
  const isPhone = useIsPhone();
  const router = useRouter();
  const { slug, data, error, reload } = usePerson(personId);
  const [deleting, setDeleting] = useState<null | { busy: boolean; error: string | null; left: number }>(null);
  const [open, setOpen] = useState<null | { kind: 'add' } | { kind: 'role'; role: RoleView }>(null);
  const [said, setSaid] = useState<string | null>(null);
  const p = data?.person ?? null;

  useHandNamedPlace(p ? { title: p.name, detail: p.under18 ? W.person.under18Label : p.email } : null);
  // dot-join-ok: the browser tab's "record · place" title, the house form (the deal page's).
  usePageTitle(p ? `${p.name} · ${W.place}` : null);

  if (error) return <p className={css.error} role="alert">{error}</p>;
  if (!data || !p) return <LoadingState label={W.loading} />;

  const allEnded = !p.live;
  // An Ended column of its own whenever any role has ended, so the date is a fact in a column, not a line under "Where".
  const anyEnded = p.roles.some(r => !r.live);
  // ⚖ A member limited to some levels (`data.scoped`) adds, changes and ends no role, marks no one Under 18 and deletes no one
  // (Club seats Stage 3, ruling 2, owner 2026-12-21): the routes refuse each, and the doors are not drawn.
  const scoped = !!data.scoped;
  const openRole = (r: RoleView) => (r.source === 'club' && !scoped ? () => setOpen({ kind: 'role', role: r }) : undefined);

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
      {said && <NoticePill buzz message={said} onDone={() => setSaid(null)} />}
      {/* A phone's bar cuts the address short; the page says it whole (the /ux pass at 390). */}
      {isPhone && (p.email || p.parentEmail) && <p className={`${ck.hint} ${css.email}`}>{p.email || W.person.parentEmailLine(p.parentEmail!)}</p>}
      {allEnded && p.notHelpingSince && <p className={css.notHelping}>{W.person.notHelpingSince(p.notHelpingSince)}</p>}
      <ClubSection title={W.person.roles} list={isPhone}
        actions={scoped ? undefined : (
          <button type="button" className={`btn btn-outline ${ck.iconOnlyPhone}`} aria-haspopup="dialog" aria-label={W.person.addRole} onClick={() => setOpen({ kind: 'add' })}>
            <Plus size={14} aria-hidden /><span className={ck.btnWord}>{W.person.addRole}</span>
          </button>
        )}>
        {p.roles.length === 0 ? <p className={ck.hint}>{W.person.noRoles}</p> : isPhone ? phone : desk}
      </ClubSection>
      <PersonDocuments person={p} slug={slug} />
      {/* Only a person the club typed in alone can be marked: one with an account, or from a member, team or invitation, is matched by an address. */}
      {!scoped && (p.under18 || (!p.userId && p.roles.every(r => r.source === 'club'))) && (
        <PersonUnder18 key={`${p.id}:${p.under18}`} slug={slug} personId={p.id} initial={p.under18} parentEmail={p.parentEmail}
          onChanged={line => { setSaid(line); void reload(); }} onRefused={() => void reload()} />
      )}
      {!p.under18 && <PersonReminders key={`${p.id}:${p.remindersOn}`} slug={slug} personId={p.id} first={firstWord(p.name)} initial={p.remindersOn} onSaid={setSaid} />}
      <ClubSection title={W.person.held(p.name)}>
        <p className={`${ck.hint} ${ck.noteAbove}`}>{W.person.heldHint}</p>
        <a className={`btn btn-outline ${css.startBtn}`} href={peopleApi(slug, `/${encodeURIComponent(p.id)}/held`)} target="_blank" rel="noopener">
          <FileText size={14} aria-hidden /> {W.person.held(p.name)}
        </a>
        {/* Deleting a person deletes their saved files, so the door shows only to someone who may open them (§675 call 5). */}
        {data.canDelete && (
          <div className={css.rareDoor}>
            <RecordDelete onClick={() => setDeleting({ busy: false, error: null, left: 0 })}>{W.person.deleteDoor}</RecordDelete>
          </div>
        )}
      </ClubSection>
      {deleting && (
        <KitDialog kind="question" raised busy={deleting.busy} onClose={() => (deleting.left > 0 ? router.push(`/${slug}/admin/people`) : setDeleting(null))}
          title={W.person.deleteTitle(p.name)}
          footer={deleting.left > 0 ? (
            <button type="button" className="btn btn-lime" onClick={() => router.push(`/${slug}/admin/people`)}>{W.person.done}</button>
          ) : (
            <>
              <DialogCancel />
              <button type="button" className="btn btn-danger" disabled={deleting.busy} onClick={async () => {
                setDeleting({ busy: true, error: null, left: 0 });
                const r = await send<{ failed: number }>(peopleApi(slug, `/${encodeURIComponent(p.id)}`), 'DELETE');
                if (!r.ok) { setDeleting({ busy: false, error: r.error, left: 0 }); return; }
                if (r.data.failed > 0) { setDeleting({ busy: false, error: null, left: r.data.failed }); return; }
                router.push(`/${slug}/admin/people`);
              }}>{W.person.deleteButton}</button>
            </>
          )}>
          {deleting.left > 0
            ? <p className={css.error} role="alert">{W.person.deleted(p.name)} {W.person.removalLeft(deleting.left)}</p>
            : <p className={ck.hint}>{W.person.deleteBody(p.name)}</p>}
          {deleting.error && <p className={css.error} role="alert">{deleting.error}</p>}
        </KitDialog>
      )}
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
