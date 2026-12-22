'use client';
/**
 * ADD A PERSON, AND ＋ ADD A ROLE (Board Ready Stage 3, Session 1; drawing tabs 2 and 9, rulings 4 and 16).
 *
 *   · Add a person: First name, Last name, Email (with the words record's hint), Role, Where. When the address is already in
 *     People, the window says whose it is and the role is added to that person's row ("Add the role to Jordan").
 *   · Add a role for {name}: Role, Where. Opened from a person's page.
 *
 * Role is the club's own list with "＋ New role" (a name the club types). Where is a house league, one of its teams, or a rep
 * team, or not a team. A house-league place asks how the role ends: with the season (the default there) or when the club ends
 * it. Where is the club's team picker (our dropdown, Type to find, rep teams under their levels). A create window: it asks
 * before it saves.
 */
import { useMemo, useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';
import { looksLikeEmail, minorKey, normEmail, roleLine, type PersonView } from '@/lib/club-people-model';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import { peopleApi, send, whereChoices, type PeopleRead } from './people-api';
import css from './People.module.css';

const NEW = '__new';

/** The person an address already belongs to: their own address, or one joined into their row. */
function personWithEmail(people: readonly PersonView[], email: string): PersonView | null {
  const e = normEmail(email);
  if (!e) return null;
  return people.find(p => p.email === e || p.joined.some(j => j.email === e)) ?? null;
}

/** "VP of rep and assistant coach on 13U AA" — the drawing's sentence of a person's live roles. */
function rolesSentence(p: PersonView): string {
  const parts = p.roles.filter(r => r.live).map(r => {
    const l = roleLine(r);
    const main = r.title ?? l.main;
    return r.team && !r.title ? `${main.charAt(0).toLowerCase()}${main.slice(1)} on ${r.team}` : main;
  });
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

export default function AddPersonWindow({ slug, read, person, onClose, onDone }: {
  slug: string;
  read: PeopleRead;
  /** Set: "Add a role for {name}". Absent: "Add a person". */
  person?: PersonView;
  onClose: () => void;
  onDone: (personId: string, line: string) => void;
}) {
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [email, setEmail] = useState('');
  const [under18, setUnder18] = useState(false);
  const startRole = read.roleNames.length ? '' : NEW;
  const [roleId, setRoleId] = useState(startRole);
  const [newRole, setNewRole] = useState('');
  const [where, setWhere] = useState('');
  const [endsWithSeason, setEndsWithSeason] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const existing = useMemo(() => (person || under18 ? null : personWithEmail(read.people, email)), [person, under18, read.people, email]);
  // A person under 18 is the same person only by name AND the same parent address; said before the club presses Add.
  const existingTeen = useMemo(() => {
    const k = person || !under18 ? null : minorKey(first, last, email);
    return k ? read.people.find(p => p.under18 && minorKey(p.first, p.last, p.parentEmail) === k) ?? null : null;
  }, [person, under18, first, last, email, read.people]);
  const already = existing ?? existingTeen;
  const place = read.where.find(w => w.value === where) ?? null;
  const leaguePlace = !!place && place.kind !== 'rteam';
  const whereOptions = useMemo(() => whereChoices(read.where), [read.where]);
  // The club's own roles, then "＋ New role" last under a line (a different kind of choice from the ones before it).
  const roleOptions = useMemo(() => [
    ...read.roleNames.map(r => ({ id: r.id, label: r.name })),
    { id: NEW, label: W.add.newRole, apart: true },
  ], [read.roleNames]);

  async function submit() {
    setError(null);
    if (!person && !existing) {
      if (!first.trim() || !last.trim()) { setError(W.add.needName); return; }
      // A person under 18 may have no address; one typed is a parent's.
      if (!under18 && !email.trim()) { setError(W.add.needEmail); return; }
      if (email.trim() && !looksLikeEmail(email)) { setError(W.add.badEmail); return; }
    }
    if (!roleId || (roleId === NEW && !newRole.trim())) { setError(W.add.needRole); return; }
    const role = roleId === NEW ? { newRoleName: newRole.trim() } : { roleNameId: roleId };
    const body = { ...role, where: where || null, endsWithSeason: leaguePlace ? endsWithSeason : false };
    setBusy(true);
    const res = person
      ? await send<{ roleId: string }>(peopleApi(slug, `/${encodeURIComponent(person.id)}`), 'POST', body)
      : await send<{ personId: string; joined: boolean }>(peopleApi(slug), 'POST', { ...body, first, last, email, under18 });
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    if (person) { onDone(person.id, W.add.roleAdded(person.name)); return; }
    const out = res.data as { personId: string; joined: boolean };
    const name = out.joined && already ? already.name : `${first.trim()} ${last.trim()}`;
    onDone(out.personId, out.joined ? W.add.roleAdded(name) : W.add.added(name));
  }

  // The role the window opens on is not an edit (a club with no roles yet opens on "＋ New role").
  const dirty = !!(first || last || email || newRole || where) || under18 || roleId !== startRole;
  const title = person ? W.addRole.title(person.name) : W.add.title;
  const button = person ? W.addRole.submit : already ? W.add.addToRow(already.name) : W.add.submit;

  return (
    <KitDialog kind="form" size="medium" title={title} onClose={onClose} busy={busy} dirty={dirty}
      footer={(
        <>
          <DialogCancel />
          <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void submit()}>{button}</button>
        </>
      )}>
      <div className={css.form}>
        {!person && (
          <div className={ck.field}>
            <label className={css.choice}>
              <input type="checkbox" checked={under18} onChange={e => setUnder18(e.target.checked)} aria-describedby="pp-under18-hint" />
              {W.add.under18}
            </label>
            <p id="pp-under18-hint" className={ck.hint}>{W.add.under18Hint}</p>
          </div>
        )}
        {!person && (
          <div className={ck.field}>
            <label className={ck.label} htmlFor="pp-email">{under18 ? W.add.parentEmail : W.add.email} {!under18 && <span className={ck.required} aria-hidden>*</span>}</label>
            <input id="pp-email" className={ck.input} type="email" inputMode="email" autoComplete="off" maxLength={254} value={email}
              onChange={e => setEmail(e.target.value)} required={!under18} aria-describedby="pp-email-hint" />
            <p id="pp-email-hint" className={ck.hint}>{under18 ? W.add.parentEmailHint : W.add.emailHint}</p>
          </div>
        )}
        {already && (
          <p className={css.already} role="status">{W.add.already(already.name, rolesSentence(already))}</p>
        )}
        {!person && !existing && (
          <div className={css.pair}>
            <div className={ck.field}>
              <label className={ck.label} htmlFor="pp-first">{W.add.first} <span className={ck.required} aria-hidden>*</span></label>
              <input id="pp-first" className={ck.input} maxLength={80} autoComplete="off" value={first} onChange={e => setFirst(e.target.value)} required />
            </div>
            <div className={ck.field}>
              <label className={ck.label} htmlFor="pp-last">{W.add.last} <span className={ck.required} aria-hidden>*</span></label>
              <input id="pp-last" className={ck.input} maxLength={80} autoComplete="off" value={last} onChange={e => setLast(e.target.value)} required />
            </div>
          </div>
        )}
        <div className={css.pair}>
          <div className={ck.field}>
            <span className={ck.label} id="pp-role-label">{W.add.role} <span className={ck.required} aria-hidden>*</span></span>
            <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy="pp-role-label" label={W.add.role}
              placeholder={W.add.pickRole} options={roleOptions} value={roleId} onChange={setRoleId} />
          </div>
          {/* The new role's name sits beside its select, not below Where (the /ux pass at 390). */}
          {roleId === NEW && (
            <div className={ck.field}>
              <label className={ck.label} htmlFor="pp-new-role">{W.add.newRoleName} <span className={ck.required} aria-hidden>*</span></label>
              <input id="pp-new-role" className={ck.input} maxLength={60} autoComplete="off" value={newRole} onChange={e => setNewRole(e.target.value)} required />
            </div>
          )}
        </div>
        <div className={ck.field}>
          <span className={ck.label} id="pp-where-label">{W.add.where}</span>
          <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy="pp-where-label" findable label={W.add.where}
            options={whereOptions} value={where} onChange={setWhere} />
        </div>
        {leaguePlace && place?.seasonName && (
          <fieldset className={`${ck.field} ${css.choices}`}>
            <legend className={ck.label}>{W.add.ends}</legend>
            <label className={css.choice}>
              <input type="radio" name="pp-ends" checked={endsWithSeason} onChange={() => setEndsWithSeason(true)} />
              {W.add.endsWithSeason(place.seasonName)}
            </label>
            <label className={css.choice}>
              <input type="radio" name="pp-ends" checked={!endsWithSeason} onChange={() => setEndsWithSeason(false)} />
              {W.add.endsWhenEnded}
            </label>
          </fieldset>
        )}
        {error && <p className={css.error} role="alert">{error}</p>}
      </div>
    </KitDialog>
  );
}
