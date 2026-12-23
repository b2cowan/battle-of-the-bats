'use client';
/**
 * A CAMP PAGE'S "INSTRUCTORS AND HELPERS" (Board Ready Stage 7 Session 5; drawing tab 8, C12a, C12b, C19). Who is on the camp,
 * as what, in which sessions, and whether an instructor has signed in. Add opens the one window; a row's Change sessions opens it
 * on that line; Remove asks first (an instructor stops seeing the children at once, and their own account is left alone, C23 as
 * ruled 2026-12-21). C19: until the camp starts, a line counts the children whose health answer no instructor may see, with the
 * door to the questions. Reads nothing while camps are held (the server answers 404, and the part is not drawn).
 */
import { useState } from 'react';
import Link from 'next/link';
import KitDialog, { DialogCancel } from '../KitDialog';
import { Callout, ClubRow, ClubRowList, ClubSection, RepChip, RowAction, type ChipTone } from '../RepKit';
import { STAFF_WORDS as S, sessionsList } from '@/lib/club-camp-staff-words';
import type { CampFacts } from '@/lib/club-event-camp';
import type { StaffLineState } from '@/lib/club-camp-staff';
import { sendCampStaffRemove, sendCampStaffInviteAgain, useCampStaff, type CampStaffLine } from './campApi';
import CampStaffWindow from './CampStaffWindow';
import ev from './Events.module.css';

const P = S.part;
const TONE: Record<StaffLineState, ChipTone> = { helper: 'neutral', invited: 'info', invite_failed: 'bad', expired: 'warn', accepted: 'good' };

export default function CampStaffPart({ slug, eventId, campName, facts, cancelled, onSaid }: {
  slug: string; eventId: string; campName: string; facts: CampFacts; cancelled: boolean;
  onSaid: (tone: 'good' | 'bad', text: string) => void;
}) {
  const { read, reload } = useCampStaff(slug, eventId);
  const [opened, setOpened] = useState<{ line: CampStaffLine | null } | null>(null);
  const [removing, setRemoving] = useState<CampStaffLine | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!read) return null;
  const nameOf = new Map(facts.sessions.map(s => [s.id, s.name]));

  async function inviteAgain(line: CampStaffLine) {
    if (busy) return;
    setBusy(true);
    const r = await sendCampStaffInviteAgain(slug, eventId, line.id);
    setBusy(false);
    if (!r.ok) { onSaid('bad', r.error); return; }
    onSaid(r.value.mailed ? 'good' : 'bad', r.value.mailed ? P.sent(line.first) : S.window.addedNoMail(line.first));
    void reload();
  }

  async function remove() {
    if (!removing || busy) return;
    setBusy(true); setError(null);
    const r = await sendCampStaffRemove(slug, eventId, removing.id);
    setBusy(false);
    if (!r.ok) { setError(r.error); return; }
    onSaid('good', P.removed(removing.name));
    setRemoving(null);
    void reload();
  }

  return (
    <>
      <ClubSection title={P.heading}
        door={!cancelled ? <button type="button" className="btn btn-outline" onClick={() => setOpened({ line: null })}>{P.add}</button> : undefined}>
        {read.hiddenHealth != null && read.hiddenHealth > 0 && (
          <Callout tone="warn" role="status" action={<Link className="btn btn-outline" href={`/${slug}/admin/events/${eventId}/questions`}>{P.editQuestions}</Link>}>
            <b>{P.hiddenHealth(read.hiddenHealth)}</b>
          </Callout>
        )}
        {read.lines.length === 0 ? <p className={ev.rowLine}>{P.empty}</p> : (
          <ClubRowList inset label={P.heading}>
            {read.lines.map(l => (
              // The row opens its sessions (Change sessions); beside it only Send the invite again and Remove, so a phone's one
              // line of worded doors fits at 361.
              <ClubRow key={l.id} title={l.name} as="button" aria-haspopup="dialog" chevron aria-label={`${l.name}, ${P.change}`}
                onClick={() => setOpened({ line: l })}
                caption={(
                  <>
                    <span className={ev.rowLine}>{P.role[l.kind]}</span>
                    <span className={ev.rowLine}>{sessionsList(l.sessionIds.map(id => nameOf.get(id) ?? '').filter(Boolean))}</span>
                  </>
                )}
                trail={<RepChip tone={TONE[l.state]}>{P.state[l.state]}</RepChip>}
                actions={(
                  <>
                    {read.instructors && (l.state === 'invited' || l.state === 'invite_failed' || l.state === 'expired') && (
                      <RowAction disabled={busy} onClick={() => void inviteAgain(l)}>{P.sendAgain}</RowAction>
                    )}
                    <RowAction quiet onClick={() => { setError(null); setRemoving(l); }}>{P.remove}</RowAction>
                  </>
                )} />
            ))}
          </ClubRowList>
        )}
      </ClubSection>
      {opened && (
        <CampStaffWindow slug={slug} eventId={eventId} campName={campName} facts={facts} people={read.people} line={opened.line} instructors={read.instructors}
          onClose={() => setOpened(null)}
          onDone={said => { setOpened(null); onSaid(said.tone, said.text); void reload(); }} />
      )}
      {removing && (
        <KitDialog kind="question" busy={busy} onClose={() => { setRemoving(null); setError(null); }}
          title={P.removeTitle(removing.name, campName)}
          footer={(
            <>
              <DialogCancel>{S.window.cancel}</DialogCancel>
              <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void remove()}>{P.remove}</button>
            </>
          )}>
          <p className={ev.askBody}>{removing.kind === 'instructor' ? P.removeInstructor(removing.first) : P.removeHelper(removing.first)}</p>
          {error && <p className={ev.fieldError} role="alert">{error}</p>}
        </KitDialog>
      )}
    </>
  );
}
