'use client';
/**
 * ADD AN INSTRUCTOR OR HELPER, AND CHANGE ONE'S SESSIONS (Board Ready Stage 7 Session 5; drawing tab 8, C12a, C12d). One window for
 * both kinds: a person from People (or added here), Instructor or Helper, and the sessions. An instructor needs the club's
 * "18 or older" tick and gets one invite email; a helper gets nothing. A missing screening document shows People's amber line, only
 * to someone who opens People, and never stops the add. Opened from a row, the same window changes that line's sessions.
 */
import { useId, useMemo, useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import { FormError } from '../money/MoneyKit';
import { repKit } from '../RepKit';
import { useDocumentWarnings, DocumentWarningLine } from '../people/DocumentWarning';
import { STAFF_WORDS as S, sessionsList } from '@/lib/club-camp-staff-words';
import { sessionWhenLine, sortSessions, type CampFacts } from '@/lib/club-event-camp';
import type { CampStaffKind } from '@/lib/club-camp-staff';
import { sendCampStaffAdd, sendCampStaffSessions, type CampStaffLine, type CampStaffPerson } from './campApi';
import css from './CampSignups.module.css';

const W = S.window;

export default function CampStaffWindow({ slug, eventId, campName, facts, people, line, onClose, onDone }: {
  slug: string; eventId: string; campName: string; facts: CampFacts; people: readonly CampStaffPerson[];
  /** Set: change this line's sessions. Unset: add a person. */
  line?: CampStaffLine | null;
  onClose: () => void; onDone: (said: { tone: 'good' | 'bad'; text: string }) => void;
}) {
  const id = useId();
  const sessions = useMemo(() => sortSessions(facts.sessions), [facts.sessions]);
  const [kind, setKind] = useState<CampStaffKind>(line?.kind ?? 'instructor');
  const [personId, setPersonId] = useState('');
  const [adding, setAdding] = useState(false);
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [email, setEmail] = useState('');
  const [under18, setUnder18] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(() => new Set(line?.sessionIds ?? (sessions.length === 1 ? [sessions[0].id] : [])));
  const [ageTicked, setAgeTicked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const person = people.find(p => p.id === personId) ?? null;
  const firstName = line ? line.first : adding ? first.trim() : person?.first ?? '';
  const isMinor = line ? line.under18 : adding ? under18 : !!person?.under18;
  const pickedNames = sessions.filter(s => picked.has(s.id)).map(s => s.name);
  // People's amber line (only for someone who opens People): asked about the picked person, or a typed adult's address.
  const warnings = useDocumentWarnings(line ? [] : [{
    key: 'w', role: kind === 'instructor' ? 'camp_instructor' : 'camp_helper',
    personId: adding ? null : personId || null, email: adding && !under18 ? email : null,
    name: adding ? `${first} ${last}`.trim() || null : person?.name ?? null,
  }]);
  const warning = warnings.get('w');

  function toggle(sid: string) {
    setPicked(prev => {
      const next = new Set(prev);
      if (next.has(sid)) next.delete(sid); else next.add(sid);
      return next;
    });
  }

  async function go() {
    if (busy) return;
    setError('');
    if (picked.size === 0) { setError(S.say.noSessions); return; }
    if (line) {
      setBusy(true);
      const r = await sendCampStaffSessions(slug, eventId, line.id, [...picked]);
      setBusy(false);
      if (!r.ok) { setError(r.error); return; }
      onDone({ tone: 'good', text: S.part.saved });
      return;
    }
    if (!adding && !personId) { setError(S.say.noPerson); return; }
    if (adding && (!first.trim() || !last.trim())) { setError(S.say.noName); return; }
    if (kind === 'instructor' && isMinor) { setError(S.say.under18); return; }
    if (kind === 'instructor' && !ageTicked) { setError(S.say.noAge(firstName || W.person)); return; }
    setBusy(true);
    const r = await sendCampStaffAdd(slug, eventId, {
      kind, personId: adding ? null : personId, sessionIds: [...picked], ageTicked: kind === 'instructor' && ageTicked,
      add: adding ? { first: first.trim(), last: last.trim(), email: email.trim(), under18 } : null,
    });
    setBusy(false);
    if (!r.ok) { setError(r.error); return; }
    const name = firstName || W.person;
    onDone(r.value.mailed === false ? { tone: 'bad', text: W.addedNoMail(name) } : { tone: 'good', text: W.added(name, kind === 'instructor') });
  }

  const goWord = line ? W.save : kind === 'instructor' ? W.addInstructor : W.addHelper;
  return (
    <KitDialog kind="form" size="medium" eyebrow={campName} title={line ? W.changeTitle(line.name) : W.title} onClose={onClose} busy={busy}
      footer={(
        <>
          <DialogCancel>{W.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void go()}>{goWord}</button>
        </>
      )}>
      <FormError>{error}</FormError>
      {!line && (
        <>
          {!adding ? (
            <label className={ck.field} htmlFor={`${id}-person`}>
              <span className={ck.label}>{W.person}</span>
              <select id={`${id}-person`} className={ck.select} value={personId} onChange={e => {
                const p = people.find(x => x.id === e.target.value);
                setPersonId(e.target.value); setAgeTicked(false);
                // A person under 18 can only be a helper: the choice moves with the pick, as the Under 18 tick moves it.
                if (p?.under18) setKind('helper');
              }}>
                <option value="">{W.pick}</option>
                {people.map(p => <option key={p.id} value={p.id}>{p.email ? W.personWithEmail(p.name, p.email) : p.name}</option>)}
              </select>
              {person && !person.hasEmail && !person.under18 && kind === 'instructor' && <span className={ck.hint}>{S.say.noOwnEmail}</span>}
              <span className={ck.hint}>
                {W.personHint}{' '}
                <button type="button" className={css.inlineDoor} onClick={() => { setAdding(true); setPersonId(''); setAgeTicked(false); }}>{W.addHere}</button>
              </span>
            </label>
          ) : (
            <fieldset className={css.addPerson}>
              <legend className={ck.label}>{W.person}</legend>
              <label className={ck.field} htmlFor={`${id}-first`}>
                <span className={ck.label}>{W.first}</span>
                <input id={`${id}-first`} className={ck.input} value={first} autoComplete="off" onChange={e => setFirst(e.target.value)} />
              </label>
              <label className={ck.field} htmlFor={`${id}-last`}>
                <span className={ck.label}>{W.last}</span>
                <input id={`${id}-last`} className={ck.input} value={last} autoComplete="off" onChange={e => setLast(e.target.value)} />
              </label>
              <label className={css.tick}>
                <input type="checkbox" checked={under18} onChange={e => { setUnder18(e.target.checked); if (e.target.checked) setKind('helper'); }} />
                <span>{W.under18}<span className={css.tickSub}>{W.under18Hint}</span></span>
              </label>
              <label className={ck.field} htmlFor={`${id}-email`}>
                <span className={ck.label}>{under18 ? W.parentEmail : W.email}</span>
                <input id={`${id}-email`} className={ck.input} type="email" inputMode="email" autoComplete="off" value={email} onChange={e => setEmail(e.target.value)} />
              </label>
              <button type="button" className={css.inlineDoor} onClick={() => { setAdding(false); setFirst(''); setLast(''); setEmail(''); setUnder18(false); }}>{W.pickInstead}</button>
            </fieldset>
          )}
          <fieldset className={css.ticks}>
            <legend className={repKit.srOnly}>{W.kind}</legend>
            <label className={css.tick}>
              <input type="radio" name={`${id}-kind`} checked={kind === 'instructor'} disabled={isMinor} onChange={() => setKind('instructor')} />
              <span>{W.instructor}<span className={css.tickSub}>{isMinor ? S.say.under18 : W.instructorHint}</span></span>
            </label>
            <label className={css.tick}>
              <input type="radio" name={`${id}-kind`} checked={kind === 'helper'} onChange={() => { setKind('helper'); setAgeTicked(false); }} />
              <span>{W.helper}<span className={css.tickSub}>{W.helperHint}</span></span>
            </label>
          </fieldset>
        </>
      )}
      <fieldset className={css.ticks}>
        <legend className={ck.label}>{W.sessions}</legend>
        {sessions.map(s => (
          <label key={s.id} className={css.tick}>
            <input type="checkbox" checked={picked.has(s.id)} onChange={() => toggle(s.id)} />
            <span>{s.name}<span className={css.tickSub}>{sessionWhenLine(s)}</span></span>
          </label>
        ))}
      </fieldset>
      {warning && <DocumentWarningLine w={warning} role={kind === 'instructor' ? 'camp_instructor' : 'camp_helper'} slug={slug} />}
      {!line && kind === 'instructor' && (
        <label className={css.tick}>
          <input type="checkbox" checked={ageTicked} onChange={e => setAgeTicked(e.target.checked)} />
          <span>{W.ageTick(firstName || W.thisPerson)}</span>
        </label>
      )}
      {!line && firstName && pickedNames.length > 0 && (
        <p className={ck.hint}>
          {kind === 'instructor' ? W.instructorNote(firstName, sessionsList(pickedNames)) : W.helperNote(firstName, sessionsList(pickedNames), isMinor)}
        </p>
      )}
    </KitDialog>
  );
}
