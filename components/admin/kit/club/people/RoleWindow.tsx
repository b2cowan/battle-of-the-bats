'use client';
/**
 * A ROLE THE CLUB ADDED (Board Ready Stage 3, Session 1; drawing tab 3, "Sam Liu's Bench helper", ruling 4: each ended from
 * its own small window). A record window: the role, by whom and when it was added; Role and Where change as they are picked
 * (saves as it goes); a house-league place says how it ends; "End this role" asks once, then ends it (the role stays on the
 * person's page as ended). An ended role reads only.
 */
import { useMemo, useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import { SavePill } from '../RepKit';
import ck from '../ClubKit.module.css';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';
import { formatStoredDate } from '@/lib/timezone';
import type { PersonView, RoleView } from '@/lib/club-people-model';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import { peopleApi, send, whereChoices, type PeopleRead } from './people-api';
import css from './People.module.css';

const NEW = '__new';

/** The Where choice a role sits on now ('' = not a team). */
function whereOf(r: RoleView): string {
  if (r.repTeamId) return `rteam:${r.repTeamId}`;
  if (r.leagueTeamId) return `lteam:${r.leagueTeamId}`;
  if (r.leagueSeasonId) return `league:${r.leagueSeasonId}`;
  return '';
}

export default function RoleWindow({ slug, read, person, role, onClose, onChanged, onEnded }: {
  slug: string;
  read: PeopleRead;
  person: PersonView;
  role: RoleView;
  onClose: () => void;
  onChanged: () => void;
  onEnded: (line: string) => void;
}) {
  const [roleId, setRoleId] = useState(role.roleNameId ?? '');
  const [newRole, setNewRole] = useState('');
  const [where, setWhere] = useState(whereOf(role));
  const [endsWithSeason, setEndsWithSeason] = useState(role.endsWithSeason);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);
  const place = read.where.find(w => w.value === where) ?? null;
  const leaguePlace = !!place && place.kind !== 'rteam';
  // A place that is no longer offered (a finished season's team) stays as it was, named by its saved words.
  const keptLabel = where && !place ? role.team ?? '' : null;
  const whereOptions = useMemo(() => whereChoices(read.where, keptLabel == null ? null : { value: where, label: keptLabel }), [read.where, where, keptLabel]);

  async function save(patch: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    const res = await send(peopleApi(slug, `/roles/${encodeURIComponent(role.id)}`), 'PATCH', patch);
    setBusy(false);
    if (!res.ok) { setError(res.error); setDirty(true); return; }
    setDirty(false);
    onChanged();
  }

  async function end() {
    setBusy(true);
    const res = await send(peopleApi(slug, `/roles/${encodeURIComponent(role.id)}`), 'POST', { action: 'end' });
    setBusy(false);
    if (!res.ok) { setEnding(false); setError(res.error); return; }
    onEnded(W.roleRecord.endDone(role.label));
  }

  const sub = <p className={ck.hint}>{W.roleRecord.sub(person.name, role.addedBy, role.startedAt)}</p>;

  const editable = role.live;
  const body = editable ? (
    <div className={css.form}>
      {sub}
      <div className={css.pair}>
        <div className={ck.field}>
          <label className={ck.label} htmlFor="pr-role">{W.add.role}</label>
          <select id="pr-role" className={ck.select} value={roleId} disabled={busy}
            onChange={e => { setRoleId(e.target.value); if (e.target.value !== NEW) void save({ roleNameId: e.target.value }); }}>
            {read.roleNames.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            <option value={NEW}>{W.add.newRole}</option>
          </select>
        </div>
        {roleId === NEW && (
          <div className={ck.field}>
            <label className={ck.label} htmlFor="pr-new">{W.add.newRoleName}</label>
            <input id="pr-new" className={ck.input} maxLength={60} value={newRole} onChange={e => setNewRole(e.target.value)}
              onBlur={() => { if (newRole.trim()) void save({ newRoleName: newRole.trim() }); }} />
          </div>
        )}
      </div>
      <div className={ck.field}>
        <span className={ck.label} id="pr-where-label">{W.add.where}</span>
        <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy="pr-where-label" findable label={W.add.where}
          disabled={busy} options={whereOptions} value={where}
          onChange={v => { setWhere(v); setEndsWithSeason(true); void save({ where: v || null, endsWithSeason: true }); }} />
      </div>
      {leaguePlace && place?.seasonName && (
        <fieldset className={`${ck.field} ${css.choices}`}>
          <legend className={ck.label}>{W.add.ends}</legend>
          <label className={css.choice}>
            <input type="radio" name="pr-ends" checked={endsWithSeason} disabled={busy}
              onChange={() => { setEndsWithSeason(true); void save({ endsWithSeason: true }); }} />
            {W.add.endsWithSeason(place.seasonName)}
          </label>
          <label className={css.choice}>
            <input type="radio" name="pr-ends" checked={!endsWithSeason} disabled={busy}
              onChange={() => { setEndsWithSeason(false); void save({ endsWithSeason: false }); }} />
            {W.add.endsWhenEnded}
          </label>
        </fieldset>
      )}
      {error && <p className={css.error} role="alert">{error}</p>}
      <div className={css.rareDoor}>
        <button type="button" className={css.dangerLink} onClick={() => setEnding(true)}>{W.roleRecord.end}</button>
      </div>
    </div>
  ) : (
    <>
      {sub}
      <dl className={css.facts}>
        <dt>{W.person.colTeam}</dt><dd>{role.team ?? '—'}</dd>
        <dt>{W.person.colSeason}</dt><dd>{role.season ?? W.current}</dd>
        <dt>{W.person.colEnded}</dt><dd>{formatStoredDate(role.endedAt!)}</dd>
      </dl>
    </>
  );

  return (
    <>
      <KitDialog kind="form" size="medium" record title={role.label} onClose={onClose} busy={busy}
        status={editable ? <SavePill inline saving={busy} dirty={dirty} error={error} onRetry={() => setError(null)} /> : undefined}>
        {body}
      </KitDialog>
      {ending && (
        <KitDialog kind="question" raised busy={busy} onClose={() => setEnding(false)} title={W.roleRecord.endTitle(role.label)}
          footer={(
            <>
              <DialogCancel />
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void end()}>{W.roleRecord.end}</button>
            </>
          )}>
          <p className={ck.hint}>{W.roleRecord.endBody(person.name, role.label)}</p>
        </KitDialog>
      )}
    </>
  );
}
