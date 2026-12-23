'use client';
/**
 * ADD AN INSTRUCTOR OR HELPER, AND CHANGE ONE'S SESSIONS (Board Ready Stage 7 Session 5; drawing tab 8, C12a, C12d). One window for
 * both kinds: a person from People (or added here), Instructor or Helper, and the sessions. An instructor gets one invite email (no
 * age tick here: the account's own 18-or-older confirmation and the instructor's tick on accepting carry it, owner 2026-12-22;
 * People's Under 18 tick still keeps a young person to Helper); a helper gets nothing. A missing screening document shows People's amber line, only
 * to someone who opens People, and never stops the add. Opened from a row, the same window changes that line's sessions.
 */
import { useId, useMemo, useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import ck from '../ClubKit.module.css';
import { FormError } from '../money/MoneyKit';
import { repKit } from '../RepKit';
import { useDocumentWarnings, DocumentWarningLine } from '../people/DocumentWarning';
import { STAFF_WORDS as S, sessionsList } from '@/lib/club-camp-staff-words';
import { sessionWhenLine, sortSessions, type CampFacts } from '@/lib/club-event-camp';
import type { CampStaffKind } from '@/lib/club-camp-staff';
import { looksLikeEmail } from '@/lib/club-people-model';
import { sendCampStaffAdd, sendCampStaffSessions, type CampStaffLine, type CampStaffPerson } from './campApi';
import css from './CampSignups.module.css';

const W = S.window;

export default function CampStaffWindow({ slug, eventId, campName, facts, people, line, instructors, onClose, onDone }: {
  slug: string; eventId: string; campName: string; facts: CampFacts; people: readonly CampStaffPerson[];
  /** This reader may add an instructor or give one more sessions (owner ruling 2026-12-23: staff who may read health answers). */
  instructors: boolean;
  /** Set: change this line's sessions. Unset: add a person. */
  line?: CampStaffLine | null;
  onClose: () => void; onDone: (said: { tone: 'good' | 'bad'; text: string }) => void;
}) {
  const id = useId();
  const sessions = useMemo(() => sortSessions(facts.sessions), [facts.sessions]);
  const [kind, setKind] = useState<CampStaffKind>(line?.kind ?? (instructors ? 'instructor' : 'helper'));
  const [personId, setPersonId] = useState('');
  const [adding, setAdding] = useState(false);
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [email, setEmail] = useState('');
  const [under18, setUnder18] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(() => new Set(line?.sessionIds ?? (sessions.length === 1 ? [sessions[0].id] : [])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const person = people.find(p => p.id === personId) ?? null;
  const firstName = line ? line.first : adding ? first.trim() : person?.first ?? '';
  const isMinor = line ? line.under18 : adding ? under18 : !!person?.under18;
  const pickedNames = sessions.filter(s => picked.has(s.id)).map(s => s.name);
  // An instructor's line, for someone who may not read health answers: sessions can be taken away, never added.
  const addLocked = !!line && line.kind === 'instructor' && !instructors;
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
    // The same answer the server gives, said before Add: an adult needs a real address (a parent's, for under 18, is optional).
    if (adding && !under18 && !email.trim()) { setError(S.say.noEmail); return; }
    if (adding && email.trim() && !looksLikeEmail(email.trim())) { setError(S.say.badEmail); return; }
    setBusy(true);
    const r = await sendCampStaffAdd(slug, eventId, {
      kind, personId: adding ? null : personId, sessionIds: [...picked],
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
            <div className={ck.field}>
              <span className={ck.label} id={`${id}-person-label`}>{W.person}</span>
              {/* Our own pick-one list, never a browser <select> (the team picker standard, 2026-12-07): a club's People list is
                  long, and the browser's list hangs below the screen. This one has Type to find, a ceiling and the phone's sheet. */}
              <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy={`${id}-person-label`} findable label={W.person}
                placeholder={W.pick} value={personId}
                options={people.map(p => ({ id: p.id, label: p.email ? W.personWithEmail(p.name, p.email) : p.name }))}
                onChange={next => {
                  const p = people.find(x => x.id === next);
                  setPersonId(next);
                  // A person under 18 can only be a helper: the choice moves with the pick, as the Under 18 tick moves it.
                  if (p?.under18) setKind('helper');
                }} />
              {person && !person.hasEmail && !person.under18 && kind === 'instructor' && <span className={ck.hint}>{S.say.noOwnEmail}</span>}
              <span className={ck.hint}>
                {W.personHint}{' '}
                <button type="button" className={css.inlineDoor} onClick={() => { setAdding(true); setPersonId(''); }}>{W.addHere}</button>
              </span>
            </div>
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
                <span>{W.under18}</span>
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
              <input type="radio" name={`${id}-kind`} checked={kind === 'instructor'} disabled={isMinor || !instructors} onChange={() => setKind('instructor')} />
              <span>{W.instructor}<span className={css.tickSub}>{isMinor ? S.say.under18 : !instructors ? W.instructorHealthOnly : W.instructorHint}</span></span>
            </label>
            <label className={css.tick}>
              <input type="radio" name={`${id}-kind`} checked={kind === 'helper'} onChange={() => setKind('helper')} />
              <span>{W.helper}<span className={css.tickSub}>{W.helperHint}</span></span>
            </label>
          </fieldset>
        </>
      )}
      <fieldset className={css.ticks}>
        <legend className={ck.label}>{W.sessions}</legend>
        {sessions.map(s => (
          <label key={s.id} className={css.tick}>
            <input type="checkbox" checked={picked.has(s.id)} disabled={addLocked && !picked.has(s.id) && !line.sessionIds.includes(s.id)} onChange={() => toggle(s.id)} />
            <span>{s.name}<span className={css.tickSub}>{sessionWhenLine(s)}</span></span>
          </label>
        ))}
        {addLocked && <span className={ck.hint}>{W.sessionsLocked}</span>}
      </fieldset>
      {warning && <DocumentWarningLine w={warning} role={kind === 'instructor' ? 'camp_instructor' : 'camp_helper'} slug={slug} />}
      {!line && firstName && pickedNames.length > 0 && (
        <p className={ck.hint}>
          {kind === 'instructor' ? W.instructorNote(firstName, sessionsList(pickedNames)) : W.helperNote(firstName, sessionsList(pickedNames), isMinor)}
        </p>
      )}
    </KitDialog>
  );
}
