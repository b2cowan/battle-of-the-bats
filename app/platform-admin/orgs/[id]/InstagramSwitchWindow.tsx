'use client';
/**
 * OUR STAFF'S STEP FOR AN INSTAGRAM POST A CLUB SHOWS (Club Website Stage 4 add-on; owner call 9, 2026-12-04; /legal addendum
 * (b), MUST 14). A parent wrote to FieldLogicHQ and asked for an Instagram post shown on a club's news post to come down. The
 * photo take-down's shape and the record window's structure (PhotoTakedownWindow.tsx, which this sits beside rather than inside:
 * that window is built around a photo's thumbnail and its places, and an Instagram post has neither):
 *
 *   Step 1 of 2: tell the club — a notice on the club's News tab and in the post's window, nobody emailed; the 10 days count
 *       from now. The urgent tick tells the club AND switches it off at once.
 *   Step 2 of 2: switch it off — only after the 10th day; inside the 10 days the button is ABSENT, not dimmed. Our page then
 *       shows only the plain link; nothing is sent to Meta and nothing comes off Instagram. STICKY: re-ticking, editing,
 *       re-saving, or the same link in a new post does nothing. A club that already acted can still be switched off (it makes
 *       it stick).
 *   Switch it back on — staff only, on a recorded reason.
 *
 * ⚠ It never asks for, shows or keeps the parent's name or email. Every step writes to the club's Story (`news_instagram_*`).
 */
import { useEffect, useState, type ReactNode } from 'react';
import KitDialog, { DialogCancel } from '@/components/admin/kit/club/KitDialog';
import type { StaffInstagramPost, StaffInstagramRequest } from '@/lib/club-news-instagram-server';
import DateInput from '@/components/shared/DateInput';
import { consoleDay } from '@/lib/console-dates';
import { formatStoredDate, tournamentToday } from '@/lib/timezone';
import { possessive } from '@/lib/utils';
import { errorOf, sendJson } from '../../console-fetch';
import kit from '../../console.module.css';
import styles from '../../record.module.css';
import mine from './PhotoTakedownWindow.module.css';

export type InstagramDoorRead = { door: boolean; posts: StaffInstagramPost[]; requests: StaffInstagramRequest[] };

/** The door's state for a club (the Access tab asks whether to draw the link; the window asks again, fresh, when it opens). */
export function useInstagramDoor(orgId: string, enabled: boolean, version = 0): { read: InstagramDoorRead | null; failed: boolean } {
  const [answer, setAnswer] = useState<{ read: InstagramDoorRead | null } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void sendJson(`/api/platform-admin/orgs/${orgId}/instagram`, 'GET').then(({ ok, data }) => {
      if (alive) setAnswer({ read: ok ? (data as unknown as InstagramDoorRead) : null });
    });
    return () => { alive = false; };
  }, [orgId, enabled, version]);
  return { read: answer?.read ?? null, failed: !!answer && answer.read === null };
}

const dayWords = (key: string): string => formatStoredDate(key, { withYear: key.slice(0, 4) !== tournamentToday().slice(0, 4) });
const postName = (headline: string | null, code: string): string => (headline ? `“${headline}”` : `Instagram post ${code}`);
type Mode = 'tell' | 'off' | 'back';

function Choices({ items, selectedId, onPick, label, hint }: {
  items: { id: string; name: string; sub: string }[]; selectedId: string; onPick: (id: string) => void; label?: string; hint?: ReactNode;
}) {
  return (
    <div className={kit.fieldGroup}>
      {label && <span className={kit.label}>{label}</span>}
      {items.length === 1 ? (
        <div className={mine.row}><span className={mine.text}><span className={mine.name}>{items[0].name}</span><span className={mine.sub}>{items[0].sub}</span></span></div>
      ) : (
        <div className={styles.choices} role="radiogroup" aria-label={label}>
          {items.map(it => (
            <label key={it.id} className={`${styles.choice} ${it.id === selectedId ? styles.choiceOn : ''}`}>
              <input type="radio" name="igpost" checked={it.id === selectedId} onChange={() => onPick(it.id)} />
              <span className={mine.text}><span className={mine.name}>{it.name}</span><span className={mine.sub}>{it.sub}</span></span>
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

function Frame({ title, sub, children, footNote, warn = false, buttons, busy = false, dirty = false, onClose }: {
  title: string; sub?: string; children: ReactNode; footNote?: ReactNode; warn?: boolean; buttons: ReactNode; busy?: boolean; dirty?: boolean; onClose: () => void;
}) {
  return (
    <KitDialog kind="form" title={title} onClose={onClose} busy={busy} dirty={dirty}
      footerStart={footNote ? <span className={`${styles.footNote} ${warn ? styles.soon : ''}`}>{footNote}</span> : undefined}
      footer={buttons}>
      <div className={styles.windowBody}>
        {sub && <p className={kit.caption}>{sub}</p>}
        {children}
      </div>
    </KitDialog>
  );
}

interface ViewProps { orgId: string; orgName: string; state: InstagramDoorRead; more: ReactNode; onDone: () => void; onClose: () => void }

async function post(orgId: string, body: Record<string, unknown>, failed: string): Promise<string | null> {
  const { ok, data } = await sendJson(`/api/platform-admin/orgs/${orgId}/instagram`, 'POST', body);
  return ok ? null : errorOf(data, failed);
}

const offTitle = (orgName: string) => `Switch off an Instagram post on ${possessive(orgName)} site`;

function TellView({ orgId, orgName, state, more, onDone, onClose }: ViewProps) {
  const today = tournamentToday();
  const told = new Set(state.requests.map(r => r.code));
  const choosable = state.posts.filter(p => !told.has(p.code));
  const [postId, setPostId] = useState(choosable[0]?.postId ?? '');
  const [wrote, setWrote] = useState(today);
  const [reason, setReason] = useState('');
  const [urgent, setUrgent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = !!postId && !!wrote && wrote <= today && reason.trim().length > 0;
  const items = choosable.map(p => ({
    id: p.postId, name: postName(p.headline, p.code),
    sub: p.showsBox ? `Shows Instagram post ${p.code} behind a tap` : `Links to Instagram post ${p.code}; its box isn’t offered now`,
  }));

  async function confirm() {
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    const failed = await post(orgId, { step: 'tell', postId, parentWroteOn: wrote, reason: reason.trim(), urgent }, 'The club could not be told. Nothing was changed.')
      .catch(() => 'That did not go through. Try again in a moment.');
    setBusy(false);
    if (failed) setError(failed); else onDone();
  }

  return (
    <Frame title={offTitle(orgName)} sub="Step 1 of 2: tell the club"
      footNote={urgent ? 'The club sees it now and the Instagram post is switched off at once.' : 'The club sees it now. The 10 days count from today.'}
      busy={busy} dirty={reason.trim().length > 0} onClose={onClose}
      buttons={(
        <>
          <DialogCancel className="btn btn-secondary">Cancel</DialogCancel>
          <button type="button" className={`btn ${urgent ? 'btn-danger' : 'btn-primary'}`} onClick={() => void confirm()} disabled={!ready || busy}>
            {busy ? 'Working…' : urgent ? 'Tell the club and switch it off' : 'Tell the club'}
          </button>
        </>
      )}>
      <div className={styles.sentence}>
        Puts a notice on {possessive(orgName)} News tab that a parent or guardian asked us to stop a news post from showing its Instagram post.
      </div>
      {items.length === 0 ? <p className={kit.caption}>Every news post with an Instagram post already has an open request.</p> : (
        <Choices items={items} selectedId={postId} onPick={setPostId} label="Which news post" hint="Only news posts on the site now." />
      )}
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
        <span className={kit.hint}>Tells the club and switches it off now, in one step, under the Terms (§11, “needed to protect children”).</span>
      </div>
      {error && <p className={kit.fieldError} role="alert">{error}</p>}
      {more}
    </Frame>
  );
}

function OffOne({ orgId, orgName, request, pending, onPick, more, onDone, onClose }: Omit<ViewProps, 'state'> & {
  request: StaffInstagramRequest; pending: StaffInstagramRequest[]; onPick: (id: string) => void;
}) {
  const open = request.state !== 'waiting';
  const offered = request.state === 'ready' ? 'The club hasn’t acted in 10 days.' : '';
  const [reason, setReason] = useState(offered);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const items = pending.map(r => ({
    id: r.id, name: postName(r.headline, r.code),
    sub: `${r.state === 'club_acted' ? 'Not showing its box now (the club acted; it could show again if the club ticks it back).' : 'Still showing.'} The club was told on ${consoleDay(r.toldAt)} by ${r.toldBy}.`,
  }));

  async function confirm() {
    if (!open || busy || !reason.trim()) return;
    setBusy(true);
    setError(null);
    const failed = await post(orgId, { step: 'switch_off', requestId: request.id, reason: reason.trim() }, 'It could not be switched off. Nothing was changed.')
      .catch(() => 'That did not go through. Try again in a moment.');
    setBusy(false);
    if (failed) setError(failed); else onDone();
  }

  return (
    <Frame title={offTitle(orgName)} sub="Step 2 of 2: switch it off"
      footNote={open ? 'Shows on the club’s Story.' : `You can switch it off after ${dayWords(request.deadline)}, 10 days after the club was told.`}
      warn={!open} busy={busy} dirty={open && reason.trim().length > 0 && reason !== offered} onClose={onClose}
      buttons={open ? (
        <>
          <DialogCancel className="btn btn-secondary">Cancel</DialogCancel>
          <button type="button" className="btn btn-danger" onClick={() => void confirm()} disabled={!reason.trim() || busy}>
            {busy ? 'Working…' : 'Switch it off'}
          </button>
        </>
      ) : <DialogCancel className="btn btn-secondary">Close</DialogCancel>}>
      <div className={styles.sentence}>
        Stops every news post of {possessive(orgName)} from showing Instagram post {request.code}; the plain link may stay. Only our
        staff can switch it back on. Nothing comes off Instagram.
      </div>
      <Choices items={items} selectedId={request.id} onPick={onPick} />
      {open && <WhyField value={reason} onChange={setReason} placeholder="Why is it being switched off?" />}
      {error && <p className={kit.fieldError} role="alert">{error}</p>}
      {more}
    </Frame>
  );
}

function OffView(props: ViewProps) {
  const pending = props.state.requests.filter(r => r.state !== 'switched_off');
  const [id, setId] = useState(pending[0]?.id ?? '');
  const request = pending.find(r => r.id === id) ?? pending[0];
  if (!request) return null;
  return <OffOne key={request.id} {...props} request={request} pending={pending} onPick={setId} />;
}

function BackOne({ orgId, orgName, request, list, onPick, more, onDone, onClose }: Omit<ViewProps, 'state'> & {
  request: StaffInstagramRequest; list: StaffInstagramRequest[]; onPick: (id: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const items = list.map(r => ({
    id: r.id, name: postName(r.headline, r.code),
    sub: `Switched off on ${consoleDay(r.takenOffAt)} by ${r.takenOffBy ?? 'our staff'}.${r.urgent ? ' It couldn’t wait.' : ''}`,
  }));

  async function confirm() {
    if (busy || !reason.trim()) return;
    setBusy(true);
    setError(null);
    const failed = await post(orgId, { step: 'switch_on', requestId: request.id, reason: reason.trim() }, 'It could not be switched back on. Nothing was changed.')
      .catch(() => 'That did not go through. Try again in a moment.');
    setBusy(false);
    if (failed) setError(failed); else onDone();
  }

  return (
    <Frame title={`Switch an Instagram post back on for ${possessive(orgName)} site`} footNote="Shows on the club’s Story."
      busy={busy} dirty={reason.trim().length > 0} onClose={onClose}
      buttons={(
        <>
          <DialogCancel className="btn btn-secondary">Cancel</DialogCancel>
          <button type="button" className="btn btn-primary" onClick={() => void confirm()} disabled={!reason.trim() || busy}>
            {busy ? 'Working…' : 'Switch it back on'}
          </button>
        </>
      )}>
      <div className={styles.sentence}>
        Lets {possessive(orgName)} news posts show Instagram post {request.code} again, where both of the club’s boxes are ticked.
        Use this when the family withdrew the request, or the post changed on Instagram so the child is not in it.
      </div>
      <Choices items={items} selectedId={request.id} onPick={onPick} />
      <WhyField value={reason} onChange={setReason} placeholder="Why is it switched back on?" />
      {error && <p className={kit.fieldError} role="alert">{error}</p>}
      {more}
    </Frame>
  );
}

function BackView(props: ViewProps) {
  const list = props.state.requests.filter(r => r.state === 'switched_off');
  const [id, setId] = useState(list[0]?.id ?? '');
  const request = list.find(r => r.id === id) ?? list[0];
  if (!request) return null;
  return <BackOne key={request.id} {...props} request={request} list={list} onPick={setId} />;
}

export default function InstagramSwitchWindow({ orgId, orgName, onDone, onClose }: {
  orgId: string; orgName: string; onDone: () => void; onClose: () => void;
}) {
  const { read, failed } = useInstagramDoor(orgId, true);
  const [picked, setPicked] = useState<Mode | null>(null);

  if (!read) {
    return (
      <Frame title={offTitle(orgName)} onClose={onClose} buttons={<DialogCancel className="btn btn-secondary">Close</DialogCancel>}>
        <p className={kit.caption} role={failed ? 'alert' : undefined}>
          {failed ? 'The club’s news posts could not be read just now. Close this window and try again.' : 'Reading the club’s news posts…'}
        </p>
      </Frame>
    );
  }

  const pending = read.requests.filter(r => r.state !== 'switched_off');
  const back = read.requests.filter(r => r.state === 'switched_off');
  const first: Mode = pending.length ? 'off' : read.posts.length ? 'tell' : 'back';
  const mode = picked ?? first;
  const doors: Array<{ mode: Mode; label: string }> = [];
  if (mode !== 'tell' && read.posts.length > 0) doors.push({ mode: 'tell', label: pending.length ? 'Tell the club about another Instagram post' : 'Tell the club about an Instagram post' });
  if (mode !== 'off' && pending.length > 0) doors.push({ mode: 'off', label: `Instagram posts the club has been told about (${pending.length})` });
  if (mode !== 'back' && back.length > 0) doors.push({ mode: 'back', label: `Switch back on an Instagram post we switched off (${back.length})` });
  const more = doors.length > 0 ? (
    <div className={mine.sideDoors}>
      {doors.map(d => <button key={d.mode} type="button" className={`${kit.door} ${kit.doorSm}`} onClick={() => setPicked(d.mode)}>{d.label}</button>)}
    </div>
  ) : null;

  const props: ViewProps = { orgId, orgName, state: read, more, onDone, onClose };
  if (mode === 'tell') return <TellView {...props} />;
  if (mode === 'off') return <OffView {...props} />;
  return <BackView {...props} />;
}
