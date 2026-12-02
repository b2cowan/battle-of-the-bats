'use client';
/**
 * OUR STAFF'S PHOTO TAKE-DOWN, in the console (Club Website Stage 3, Session 3E; owner rulings Q6a–Q6f; the 3E drawing's tab 4).
 * A parent wrote to FieldLogicHQ and asked for a photo on a club's website to come down. One rare door on the club's Access
 * tab opens ONE window in the record window's own structure (kit window, the change said in a sentence, a required Why, the
 * foot's sentence at the left, one main action):
 *
 *   Step 1 of 2: tell the club — a notice on the club's own Photos screen, nobody emailed; the 10 days count from now. The
 *       urgent tick tells the club AND takes the photo off at once.
 *   Step 2 of 2: take it off — only after the 10th day (told Nov 28, the club has until Dec 8, step 2 opens Dec 9). Inside the
 *       10 days the take-off button is ABSENT, not dimmed. A club that already acted has nothing to take off.
 *   Put it back — staff undo a take-off. The Story table has no per-row action for a request, so it is a mode of this window.
 *
 * ⚠ It never asks for, shows or keeps the parent's name or email: the Why says what was asked, not who. Staff see the photo
 * itself (the Data Terms allow it, to pick the right one) through the console's own photo route. Every step writes to the
 * club's Story with its reason (`photo_takedown_*`, lib/platform-story.ts).
 *
 * It does not use `RecordWindow`: that window's Why starts empty and carries no hint, and step 2's Why is prefilled ("The club
 * hasn't acted in 10 days.") and step 1's says it is kept for good. The classes and the foot's shape are the same.
 */
import { useEffect, useState, type ReactNode } from 'react';
import KitDialog, { DialogCancel } from '@/components/admin/kit/club/KitDialog';
import type { StaffDoorState, StaffPhotoFacts, StaffRequest, StaffShowingPhoto } from '@/lib/club-photos-staff';
import { placedPhotoName } from '@/lib/club-photo-words';
import DateInput from '@/components/shared/DateInput';
import { consoleDay } from '@/lib/console-dates';
import { formatStoredDate, tournamentToday } from '@/lib/timezone';
import { possessive } from '@/lib/utils';
import { errorOf, sendJson } from '../../console-fetch';
import kit from '../../console.module.css';
import styles from '../../record.module.css';
import mine from './PhotoTakedownWindow.module.css';

export type PhotoDoorRead = StaffDoorState & { door: boolean };

/** The door's state for a club (the Access tab asks whether to draw the link; the window asks again, fresh, when it opens). */
export function usePhotoDoor(orgId: string, enabled: boolean, version = 0): { read: PhotoDoorRead | null; failed: boolean } {
  const [answer, setAnswer] = useState<{ read: PhotoDoorRead | null } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void sendJson(`/api/platform-admin/orgs/${orgId}/photos`, 'GET').then(({ ok, data }) => {
      if (alive) setAnswer({ read: ok ? (data as unknown as PhotoDoorRead) : null });
    });
    return () => { alive = false; };
  }, [orgId, enabled, version]);
  return { read: answer?.read ?? null, failed: !!answer && answer.read === null };
}

// ── Words ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const nameOf = (f: StaffPhotoFacts): string => placedPhotoName(f.place, f.team);
/** "the U13 Ospreys’ team photo" / "the banner", for the middle of a sentence. */
const offWords = (f: StaffPhotoFacts): string => (f.place === 'banner' ? 'the banner'
  : f.place === 'news' ? 'the photo in its News posts'
  : `the ${possessive(f.team ?? 'Team')} team photo`);
/** Our take-off clears every place at once (mig 585): a page photo that is in a post too says so (Session 4B carry-in 4). */
const andPosts = (f: StaffPhotoFacts): string => (f.place !== 'news' && f.inPosts ? ' and out of every News post' : '');
const pageWords = (f: StaffPhotoFacts): string => (f.place === 'banner' ? 'the home page' : f.place === 'news' ? 'the News page' : 'the team page');
/** A day key ("2026-12-08") as "Dec 8"; the year only when it is not this one. */
const dayWords = (key: string): string => formatStoredDate(key, { withYear: key.slice(0, 4) !== tournamentToday().slice(0, 4) });
const ACTED_WORDS: Record<NonNullable<StaffRequest['actedHow']>, string> = {
  club_took_down: 'The club took it down.',
  deleted: 'The club deleted it.',
  coach: 'A coach took it off.',
  staff: 'Our staff took it down.',
  other: 'It came off the site.',
};

type Mode = 'tell' | 'off' | 'acted' | 'back';

// ── Pieces ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
function Thumb({ orgId, photoId }: { orgId: string; photoId: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- a club photo never goes through the image optimizer; the console's own route streams it
  return <img className={mine.thumb} src={`/api/platform-admin/orgs/${orgId}/photos/${photoId}?size=preview`} width={64} height={40} alt="" />;
}

function PhotoText({ name, sub }: { name: string; sub: string }) {
  return <span className={mine.text}><span className={mine.name}>{name}</span><span className={mine.sub}>{sub}</span></span>;
}

/** One choice (radio rows, as the record window's pick-one) or, for a single photo, a plain row. */
function PhotoChoices<T extends { id: string; facts: StaffPhotoFacts; sub: string }>({ orgId, items, selectedId, onPick, label, hint }: {
  orgId: string; items: T[]; selectedId: string; onPick: (id: string) => void; label?: string; hint?: ReactNode;
}) {
  return (
    <div className={kit.fieldGroup}>
      {label && <span className={kit.label}>{label}</span>}
      {items.length === 1 ? (
        <div className={mine.row}><Thumb orgId={orgId} photoId={items[0].facts.photoId} /><PhotoText name={nameOf(items[0].facts)} sub={items[0].sub} /></div>
      ) : (
        <div className={styles.choices} role="radiogroup" aria-label={label}>
          {items.map(it => (
            <label key={it.id} className={`${styles.choice} ${it.id === selectedId ? styles.choiceOn : ''}`}>
              <input type="radio" name="photo" checked={it.id === selectedId} onChange={() => onPick(it.id)} />
              <Thumb orgId={orgId} photoId={it.facts.photoId} />
              <PhotoText name={nameOf(it.facts)} sub={it.sub} />
            </label>
          ))}
        </div>
      )}
      {hint && <span className={kit.hint}>{hint}</span>}
    </div>
  );
}

function WhyField({ value, onChange, placeholder, hint }: { value: string; onChange: (v: string) => void; placeholder: string; hint?: string }) {
  return (
    <label className={kit.fieldGroup}>
      <span className={kit.label}>Why<span className={kit.req} aria-hidden>*</span></span>
      <textarea className={kit.textarea} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} maxLength={1000} required aria-required />
      {hint && <span className={kit.hint}>{hint}</span>}
    </label>
  );
}

/** The window itself: the record window's shell, its sub-line, body, foot sentence at the left, buttons at the right. */
function Frame({ title, sub, children, footNote, warn = false, buttons, busy = false, dirty = false, onClose }: {
  title: string; sub?: string; children: ReactNode; footNote?: ReactNode; warn?: boolean; buttons: ReactNode; busy?: boolean; dirty?: boolean; onClose: () => void;
}) {
  return (
    <KitDialog
      kind="form"
      title={title}
      onClose={onClose}
      busy={busy}
      dirty={dirty}
      footerStart={footNote ? <span className={`${styles.footNote} ${warn ? styles.soon : ''}`}>{footNote}</span> : undefined}
      footer={buttons}
    >
      <div className={styles.windowBody}>
        {sub && <p className={kit.caption}>{sub}</p>}
        {children}
      </div>
    </KitDialog>
  );
}

interface ViewProps { orgId: string; orgName: string; state: PhotoDoorRead; more: ReactNode; onDone: () => void; onClose: () => void }

async function post(orgId: string, body: Record<string, unknown>, failed: string): Promise<string | null> {
  const { ok, data } = await sendJson(`/api/platform-admin/orgs/${orgId}/photos`, 'POST', body);
  return ok ? null : errorOf(data, failed);
}

// ── Step 1 of 2: tell the club ───────────────────────────────────────────────────────────────────────────────────────────
function TellView({ orgId, orgName, state, more, onDone, onClose }: ViewProps) {
  const today = tournamentToday();
  const [photoId, setPhotoId] = useState(state.showing[0]?.photoId ?? '');
  const [wrote, setWrote] = useState(today);
  const [reason, setReason] = useState('');
  const [urgent, setUrgent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = !!photoId && !!wrote && wrote <= today && reason.trim().length > 0;
  const items = state.showing.map((p: StaffShowingPhoto) => ({
    id: p.photoId, facts: p,
    sub: `On ${pageWords(p)} since ${consoleDay(p.since)}`,
  }));

  async function confirm() {
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    const failed = await post(orgId, { step: 'tell', photoId, parentWroteOn: wrote, reason: reason.trim(), urgent }, 'The club could not be told. Nothing was changed.')
      .catch(() => 'That did not go through. Try again in a moment.');
    setBusy(false);
    if (failed) setError(failed); else onDone();
  }

  return (
    <Frame
      title={`Take a photo off ${possessive(orgName)} site`}
      sub="Step 1 of 2: tell the club"
      footNote={urgent ? 'The club sees it now and the photo comes off at once.' : 'The club sees it now. The 10 days count from today.'}
      busy={busy}
      dirty={reason.trim().length > 0}
      onClose={onClose}
      buttons={(
        <>
          <DialogCancel className="btn btn-secondary">Cancel</DialogCancel>
          <button type="button" className={`btn ${urgent ? 'btn-danger' : 'btn-primary'}`} onClick={() => void confirm()} disabled={!ready || busy}>
            {busy ? 'Working…' : urgent ? 'Tell the club and take it off' : 'Tell the club'}
          </button>
        </>
      )}
    >
      <div className={styles.sentence}>
        Puts a notice on {possessive(orgName)} Photos screen that a parent or guardian asked us to take this photo off its website.
      </div>
      <PhotoChoices orgId={orgId} items={items} selectedId={photoId} onPick={setPhotoId} label="Which photo"
        hint="Only photos on the site now. If the parent didn’t say which team’s page, ask them." />
      <label className={kit.fieldGroup}>
        <span className={kit.label}>When the parent wrote to us</span>
        <DateInput className={kit.field} value={wrote} max={today} onChange={setWrote} required />
      </label>
      <WhyField value={reason} onChange={setReason} placeholder="What was asked, not who. No names, no custody or safety detail."
        hint="Kept for good on the club’s Story." />
      <div className={kit.fieldGroup}>
        <label className={kit.check}>
          <input type="checkbox" checked={urgent} onChange={e => setUrgent(e.target.checked)} />
          <span>This can’t wait: we were told a child’s safety is at risk.</span>
        </label>
        <span className={kit.hint}>Tells the club and takes the photo off now, in one step, under the Terms (§11, “needed to protect children”).</span>
      </div>
      {error && <p className={kit.fieldError} role="alert">{error}</p>}
      {more}
    </Frame>
  );
}

// ── Step 2 of 2: take it off ─────────────────────────────────────────────────────────────────────────────────────────────
function OffOne({ orgId, orgName, request, pending, onPick, more, onDone, onClose }: Omit<ViewProps, 'state'> & {
  request: StaffRequest; pending: StaffRequest[]; onPick: (id: string) => void;
}) {
  // The prefilled reason is only offered once the 10 days are over, where the take-off button is.
  const offered = request.state === 'ready' ? 'The club hasn’t acted in 10 days.' : '';
  const [reason, setReason] = useState(offered);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = request.state === 'ready';
  const items = pending.map(r => ({
    id: r.id, facts: r,
    sub: `Still on ${pageWords(r)}. The club was told on ${consoleDay(r.toldAt)} by ${r.toldBy}.`,
  }));

  async function confirm() {
    if (!ready || busy || !reason.trim()) return;
    setBusy(true);
    setError(null);
    const failed = await post(orgId, { step: 'take_off', requestId: request.id, reason: reason.trim() }, 'The photo could not be taken off. Nothing was changed.')
      .catch(() => 'That did not go through. Try again in a moment.');
    setBusy(false);
    if (failed) setError(failed); else onDone();
  }

  return (
    <Frame
      title={`Take a photo off ${possessive(orgName)} site`}
      sub="Step 2 of 2: take it off"
      footNote={ready ? 'Shows on the club’s Story.' : `You can take it off after ${dayWords(request.deadline)}, 10 days after the club was told.`}
      warn={!ready}
      busy={busy}
      dirty={ready && reason.trim().length > 0 && reason !== offered}
      onClose={onClose}
      buttons={ready ? (
        <>
          <DialogCancel className="btn btn-secondary">Cancel</DialogCancel>
          <button type="button" className="btn btn-danger" onClick={() => void confirm()} disabled={!reason.trim() || busy}>
            {busy ? 'Working…' : 'Take it off the site'}
          </button>
        </>
      ) : <DialogCancel className="btn btn-secondary">Close</DialogCancel>}
    >
      <div className={styles.sentence}>
        Takes {offWords(request)} off {possessive(orgName)} site{andPosts(request)}. The club can keep it or delete it, but can’t put it back on the site.
      </div>
      <PhotoChoices orgId={orgId} items={items} selectedId={request.id} onPick={onPick} />
      {ready && <WhyField value={reason} onChange={setReason} placeholder="Why is it coming off?" />}
      {error && <p className={kit.fieldError} role="alert">{error}</p>}
      {more}
    </Frame>
  );
}

function OffView(props: ViewProps) {
  const pending = props.state.requests.filter(r => r.state === 'waiting' || r.state === 'ready');
  const [id, setId] = useState(pending[0]?.id ?? '');
  const request = pending.find(r => r.id === id) ?? pending[0];
  if (!request) return null;
  // keyed by the request: each one starts with its own reason
  return <OffOne key={request.id} {...props} request={request} pending={pending} onPick={setId} />;
}

// ── Already off the site ─────────────────────────────────────────────────────────────────────────────────────────────────
function ActedView({ orgName, state, more, onClose }: ViewProps) {
  const acted = state.requests.filter(r => r.state === 'club_acted');
  return (
    <Frame title={`Take a photo off ${possessive(orgName)} site`} onClose={onClose} buttons={<DialogCancel className="btn btn-secondary">Close</DialogCancel>}>
      {acted.map(r => (
        <div key={r.id} className={styles.sentence}>
          {acted.length > 1 && <><strong>{nameOf(r)}.</strong>{' '}</>}
          Already off the site since {consoleDay(r.actedAt)}. {ACTED_WORDS[r.actedHow ?? 'other']} Nothing to take off.
        </div>
      ))}
      {more}
    </Frame>
  );
}

// ── Put it back ──────────────────────────────────────────────────────────────────────────────────────────────────────────
function BackOne({ orgId, orgName, request, list, onPick, more, onDone, onClose }: Omit<ViewProps, 'state'> & {
  request: StaffRequest; list: StaffRequest[]; onPick: (id: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const items = list.map(r => ({
    id: r.id, facts: r,
    sub: `Taken off on ${consoleDay(r.takenOffAt)} by ${r.takenOffBy ?? 'our staff'}.${r.urgent ? ' It couldn’t wait.' : ''}`,
  }));

  async function confirm() {
    if (busy || !reason.trim()) return;
    setBusy(true);
    setError(null);
    const failed = await post(orgId, { step: 'put_back', requestId: request.id, reason: reason.trim() }, 'The photo could not be put back. Nothing was changed.')
      .catch(() => 'That did not go through. Try again in a moment.');
    setBusy(false);
    if (failed) setError(failed); else onDone();
  }

  return (
    <Frame
      title={`Put a photo back on ${possessive(orgName)} site`}
      footNote="Shows on the club’s Story."
      busy={busy}
      dirty={reason.trim().length > 0}
      onClose={onClose}
      buttons={(
        <>
          <DialogCancel className="btn btn-secondary">Cancel</DialogCancel>
          <button type="button" className="btn btn-primary" onClick={() => void confirm()} disabled={!reason.trim() || busy}>
            {busy ? 'Working…' : 'Put it back'}
          </button>
        </>
      )}
    >
      <div className={styles.sentence}>
        Puts {offWords(request)} back on {possessive(orgName)} site, where it was. Use this when we took it off by mistake.
      </div>
      <PhotoChoices orgId={orgId} items={items} selectedId={request.id} onPick={onPick} />
      <WhyField value={reason} onChange={setReason} placeholder="Why is it going back?" />
      {error && <p className={kit.fieldError} role="alert">{error}</p>}
      {more}
    </Frame>
  );
}

function BackView(props: ViewProps) {
  const list = props.state.requests.filter(r => r.state === 'taken_off');
  const [id, setId] = useState(list[0]?.id ?? '');
  const request = list.find(r => r.id === id) ?? list[0];
  if (!request) return null;
  return <BackOne key={request.id} {...props} request={request} list={list} onPick={setId} />;
}

// ── The window ───────────────────────────────────────────────────────────────────────────────────────────────────────────
export default function PhotoTakedownWindow({ orgId, orgName, onDone, onClose }: {
  orgId: string; orgName: string; onDone: () => void; onClose: () => void;
}) {
  const { read, failed } = usePhotoDoor(orgId, true);
  const [picked, setPicked] = useState<Mode | null>(null);

  if (!read) {
    return (
      <Frame title={`Take a photo off ${possessive(orgName)} site`} onClose={onClose} buttons={<DialogCancel className="btn btn-secondary">Close</DialogCancel>}>
        <p className={kit.caption} role={failed ? 'alert' : undefined}>
          {failed ? 'The photos could not be read just now. Close this window and try again.' : 'Reading the club’s photos…'}
        </p>
      </Frame>
    );
  }

  const pending = read.requests.filter(r => r.state === 'waiting' || r.state === 'ready');
  const acted = read.requests.filter(r => r.state === 'club_acted');
  const back = read.requests.filter(r => r.state === 'taken_off');
  const first: Mode = pending.length ? 'off' : read.showing.length ? 'tell' : acted.length ? 'acted' : 'back';
  const mode = picked ?? first;

  // Quiet side doors to the window's other states. A window that opens on one request still reaches the others.
  const doors: Array<{ mode: Mode; label: string }> = [];
  if (mode !== 'tell' && read.showing.length > 0) doors.push({ mode: 'tell', label: pending.length ? 'Tell the club about another photo' : 'Tell the club about a photo' });
  if (mode !== 'off' && pending.length > 0) doors.push({ mode: 'off', label: `Photos the club has been told about (${pending.length})` });
  if (mode !== 'acted' && acted.length > 0) doors.push({ mode: 'acted', label: `Photos already off the site (${acted.length})` });
  if (mode !== 'back' && back.length > 0) doors.push({ mode: 'back', label: `Put back a photo we took off (${back.length})` });
  const more = doors.length > 0 ? (
    <div className={mine.sideDoors}>
      {doors.map(d => <button key={d.mode} type="button" className={`${kit.door} ${kit.doorSm}`} onClick={() => setPicked(d.mode)}>{d.label}</button>)}
    </div>
  ) : null;

  const props: ViewProps = { orgId, orgName, state: read, more, onDone, onClose };
  if (mode === 'tell') return <TellView {...props} />;
  if (mode === 'off') return <OffView {...props} />;
  if (mode === 'acted') return <ActedView {...props} />;
  return <BackView {...props} />;
}
