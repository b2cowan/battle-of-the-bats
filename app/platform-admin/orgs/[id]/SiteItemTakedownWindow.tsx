'use client';
/**
 * OUR STAFF TAKE A NEWS POST OR A TROPHY OFF A CLUB'S SITE (Club Website Stage 8 follow-ups, Phase D, Session 2; T17, D1, D2;
 * drawing tab 5). A parent or guardian wrote to FieldLogicHQ and asked for their child's name to come off. The photo and
 * Instagram windows' shape and code (PhotoTakedownWindow.tsx, InstagramSwitchWindow.tsx): the staff console asks for a sign-in
 * code, so these were drawn from that code, not captured.
 *
 *   Step 1 of 2: tell the club — the club is told in the product; the 10 days count from now. The urgent tick tells the club
 *       AND takes it off at once. The window reminds staff to email the club's owner by hand (D2): the product sends nothing.
 *   Step 2 of 2: take it off — only after the 10th day; inside the 10 days the button is ABSENT, not dimmed. The whole post or
 *       trophy comes off; we never rewrite a club's words.
 *   Already off the site — the club acted first. Our hold stays (owner 2026-12-09, Q1): only our staff lift it.
 *   Put it back — staff only, on a recorded reason (D1). An item we took off goes back where it was; one we never took off is
 *       released and the club decides (Q2).
 *
 * ⚠ It never asks for, shows or keeps the parent's name or the child's name, and never keeps the words: staff read them here
 * live, to check them. Every step writes to the club's Story (`site_item_*`).
 */
import { useEffect, useState, type ReactNode } from 'react';
import KitDialog, { DialogCancel } from '@/components/admin/kit/club/KitDialog';
import type { StaffOffHow, StaffSiteItem, StaffSiteRequest } from '@/lib/club-site-staff';
import DateInput from '@/components/shared/DateInput';
import { consoleDay } from '@/lib/console-dates';
import { formatStoredDate, tournamentToday } from '@/lib/timezone';
import { possessive } from '@/lib/utils';
import { errorOf, sendJson } from '../../console-fetch';
import kit from '../../console.module.css';
import styles from '../../record.module.css';
import mine from './PhotoTakedownWindow.module.css';

export type SiteItemDoorRead = { door: boolean; items: StaffSiteItem[]; requests: StaffSiteRequest[] };

/** The door's state for a club (the Access tab asks whether to draw the link; the window asks again, fresh, when it opens). */
export function useSiteItemDoor(orgId: string, enabled: boolean, version = 0): { read: SiteItemDoorRead | null; failed: boolean } {
  const [answer, setAnswer] = useState<{ read: SiteItemDoorRead | null } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void sendJson(`/api/platform-admin/orgs/${orgId}/site-items`, 'GET').then(({ ok, data }) => {
      if (alive) setAnswer({ read: ok ? (data as unknown as SiteItemDoorRead) : null });
    });
    return () => { alive = false; };
  }, [orgId, enabled, version]);
  return { read: answer?.read ?? null, failed: !!answer && answer.read === null };
}

/** A day key ("2026-12-19"), not an instant: `consoleDay` would read it as UTC midnight and shift it a day before the year test. */
const dayWords = (key: string): string => formatStoredDate(key, { withYear: key.slice(0, 4) !== tournamentToday().slice(0, 4) });
const thing =(r: StaffSiteRequest): string => (r.kind === 'trophy' ? 'trophy' : 'post');
const nameOf = (r: StaffSiteRequest): string => r.item?.name ?? (r.kind === 'trophy' ? 'A trophy the club removed' : 'A News post the club deleted');
const ACTED_WORDS: Record<StaffOffHow, string> = {
  club_took_down: 'The club took it down.',
  club_hid: 'The club hid it.',
  win_rule: 'The site took it down: the game is not a win on a public schedule now.',
  draft: 'It is a draft.',
  staff: 'Our staff took it off.',
  deleted: 'The club deleted it.',
};
const offOf = (r: StaffSiteRequest) => r.item?.off ?? { how: 'deleted' as const, at: null };

type Mode = 'tell' | 'off' | 'acted' | 'back';

/** The window's four lists, worked out once: what can still be told about, and the open requests by where they stand. */
function groupsOf(read: SiteItemDoorRead) {
  const held = new Set(read.requests.map(r => r.itemId).filter(Boolean));
  return {
    choosable: read.items.filter(i => !held.has(i.id)),
    pending: read.requests.filter(r => r.state === 'waiting' || r.state === 'ready'),
    acted: read.requests.filter(r => r.state === 'club_acted'),
    back: read.requests.filter(r => r.state === 'taken_off' || r.state === 'club_acted'),
  };
}
type Groups = ReturnType<typeof groupsOf>;

// ── Pieces ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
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
              <input type="radio" name="siteitem" checked={it.id === selectedId} onChange={() => onPick(it.id)} />
              <span className={mine.text}><span className={mine.name}>{it.name}</span><span className={mine.sub}>{it.sub}</span></span>
            </label>
          ))}
        </div>
      )}
      {hint && <span className={kit.hint}>{hint}</span>}
    </div>
  );
}

/** What the post or trophy says today, read live (never kept). */
function Words({ item }: { item: StaffSiteItem | null }) {
  if (!item) return null;
  return (
    <div className={mine.row}>
      <span className={mine.text}>
        <span className={mine.name}>{item.words.title}</span>
        {item.words.body && <span className={mine.sub}>{item.words.body}</span>}
      </span>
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

interface ViewProps { orgId: string; orgName: string; groups: Groups; more: ReactNode; onDone: () => void; onClose: () => void }

async function post(orgId: string, body: Record<string, unknown>, failed: string): Promise<string | null> {
  const { ok, data } = await sendJson(`/api/platform-admin/orgs/${orgId}/site-items`, 'POST', body);
  return ok ? null : errorOf(data, failed);
}

const offTitle = (orgName: string) => `Take a News post or trophy off ${possessive(orgName)} site`;
const TRIED = 'That did not go through. Try again in a moment.';

// ── Step 1: tell the club ────────────────────────────────────────────────────────────────────────────────────────────────
function TellView({ orgId, orgName, groups: { choosable }, more, onDone, onClose }: ViewProps) {
  const today = tournamentToday();
  const [itemId, setItemId] = useState(choosable[0]?.id ?? '');
  const [wrote, setWrote] = useState(today);
  const [reason, setReason] = useState('');
  const [urgent, setUrgent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const item = choosable.find(i => i.id === itemId);
  const ready = !!item && !!wrote && wrote <= today && reason.trim().length > 0;

  async function confirm() {
    if (!ready || busy || !item) return;
    setBusy(true);
    setError(null);
    const failed = await post(orgId, { step: 'tell', kind: item.kind, itemId: item.id, parentWroteOn: wrote, reason: reason.trim(), urgent },
      'The club could not be told. Nothing was changed.').catch(() => TRIED);
    setBusy(false);
    if (failed) setError(failed); else onDone();
  }

  const owner = <strong>Email the club’s owner too.</strong>;
  return (
    <Frame title={offTitle(orgName)} sub="Step 1 of 2: tell the club"
      footNote={urgent ? <>The club sees it now and it comes off the site at once. {owner}</> : <>The club sees it now. The 10 days count from today. {owner}</>}
      busy={busy} dirty={reason.trim().length > 0} onClose={onClose}
      buttons={(
        <>
          <DialogCancel className="btn btn-secondary">Cancel</DialogCancel>
          <button type="button" className={`btn ${urgent ? 'btn-danger' : 'btn-primary'}`} onClick={() => void confirm()} disabled={!ready || busy}>
            {busy ? 'Working…' : urgent ? 'Tell the club and take it off' : 'Tell the club'}
          </button>
        </>
      )}>
      <div className={styles.sentence}>Use this only when a parent or guardian asks for their child’s name to come off.</div>
      {choosable.length === 0 ? <p className={kit.caption}>Every News post and trophy already has an open request.</p> : (
        <Choices items={choosable.map(i => ({ id: i.id, name: i.name, sub: i.sub }))} selectedId={itemId} onPick={setItemId}
          label="Which News post or trophy" hint="Drafts, taken-down posts and hidden trophies are listed below these." />
      )}
      <label className={kit.fieldGroup}>
        <span className={kit.label}>When the parent wrote to us</span>
        <DateInput className={kit.field} value={wrote} max={today} onChange={setWrote} required />
      </label>
      <WhyField value={reason} onChange={setReason} placeholder="What was asked, not who."
        hint="Don’t type the parent’s name, the child’s name or any words from the post or trophy. Kept for good on the club’s Story." />
      <div className={kit.fieldGroup}>
        <label className={kit.check}>
          <input type="checkbox" checked={urgent} onChange={e => setUrgent(e.target.checked)} />
          <span>This can’t wait: we were told a child’s safety is at risk.</span>
        </label>
        <span className={kit.hint}>Tells the club and takes it off now, in one step.</span>
      </div>
      {error && <p className={kit.fieldError} role="alert">{error}</p>}
      {more}
    </Frame>
  );
}

// ── Step 2: take it off ──────────────────────────────────────────────────────────────────────────────────────────────────
function OffOne({ orgId, orgName, request, pending, onPick, more, onDone, onClose }: Omit<ViewProps, 'groups'> & {
  request: StaffSiteRequest; pending: StaffSiteRequest[]; onPick: (id: string) => void;
}) {
  const open = request.state === 'ready';
  const offered = open ? 'The club hasn’t acted in 10 days.' : '';
  const [reason, setReason] = useState(offered);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (!open || busy || !reason.trim()) return;
    setBusy(true);
    setError(null);
    const failed = await post(orgId, { step: 'take_off', requestId: request.id, reason: reason.trim() }, 'It could not be taken off. Nothing was changed.')
      .catch(() => TRIED);
    setBusy(false);
    if (failed) setError(failed); else onDone();
  }

  return (
    <Frame title={offTitle(orgName)} sub="Step 2 of 2: take it off"
      footNote={open ? 'Shows on the club’s Story.' : `You can take it off after ${dayWords(request.deadline)}, 10 days after the club was told.`}
      warn={!open} busy={busy} dirty={open && reason.trim().length > 0 && reason !== offered} onClose={onClose}
      buttons={open ? (
        <>
          <DialogCancel className="btn btn-secondary">Cancel</DialogCancel>
          <button type="button" className="btn btn-danger" onClick={() => void confirm()} disabled={!reason.trim() || busy}>
            {busy ? 'Working…' : 'Take it off the site'}
          </button>
        </>
      ) : <DialogCancel className="btn btn-secondary">Close</DialogCancel>}>
      {pending.length > 1 && (
        <Choices items={pending.map(r => ({ id: r.id, name: nameOf(r), sub: `The club was told on ${consoleDay(r.toldAt)} by ${r.toldBy}.` }))}
          selectedId={request.id} onPick={onPick} />
      )}
      <div className={styles.sentence}>
        {open
          ? `The whole ${thing(request)} comes off the club’s website. Copies saved or shared elsewhere can’t be recalled.`
          : `The club was told on ${consoleDay(request.toldAt)}. This is what the ${thing(request)} says today:`}
      </div>
      <Words item={request.item} />
      {open && <WhyField value={reason} onChange={setReason} placeholder="Why is it coming off?" />}
      {error && <p className={kit.fieldError} role="alert">{error}</p>}
      {more}
    </Frame>
  );
}

function OffView(props: ViewProps) {
  const { pending } = props.groups;
  const [id, setId] = useState(pending[0]?.id ?? '');
  const request = pending.find(r => r.id === id) ?? pending[0];
  if (!request) return null;
  // keyed by the request: each one starts with its own reason
  return <OffOne key={request.id} {...props} request={request} pending={pending} onPick={setId} />;
}

// ── Already off the site ─────────────────────────────────────────────────────────────────────────────────────────────────
function ActedView({ orgName, groups: { acted }, more, onClose }: ViewProps) {
  return (
    <Frame title={offTitle(orgName)} onClose={onClose} buttons={<DialogCancel className="btn btn-secondary">Close</DialogCancel>}>
      {acted.map(r => {
        const off = offOf(r);
        return (
          <div key={r.id} className={styles.sentence}>
            {acted.length > 1 && <><strong>{nameOf(r)}.</strong>{' '}</>}
            Already off the site{off.at ? ` since ${consoleDay(off.at)}` : ''}. {ACTED_WORDS[off.how]} Nothing to take off.
          </div>
        );
      })}
      {more}
    </Frame>
  );
}

// ── Put it back, or lift our hold ────────────────────────────────────────────────────────────────────────────────────────
function BackOne({ orgId, orgName, request, list, onPick, more, onDone, onClose }: Omit<ViewProps, 'groups'> & {
  request: StaffSiteRequest; list: StaffSiteRequest[]; onPick: (id: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ours = request.state === 'taken_off';
  const what = request.kind === 'trophy' ? 'trophy' : 'News post';
  const off = offOf(request);

  async function confirm() {
    if (busy || !reason.trim()) return;
    setBusy(true);
    setError(null);
    const failed = await post(orgId, { step: 'put_back', requestId: request.id, reason: reason.trim() }, 'Nothing was changed. Try again.')
      .catch(() => TRIED);
    setBusy(false);
    if (failed) setError(failed); else onDone();
  }

  return (
    <Frame title={ours ? `Put a ${what} back on ${possessive(orgName)} site` : `Lift our hold on a ${what} on ${possessive(orgName)} site`}
      footNote="Shows on the club’s Story." busy={busy} dirty={reason.trim().length > 0} onClose={onClose}
      buttons={(
        <>
          <DialogCancel className="btn btn-secondary">Cancel</DialogCancel>
          <button type="button" className="btn btn-primary" onClick={() => void confirm()} disabled={!reason.trim() || busy}>
            {busy ? 'Working…' : ours ? 'Put it back' : 'Lift our hold'}
          </button>
        </>
      )}>
      {list.length > 1 && (
        <Choices items={list.map(r => ({
          id: r.id, name: nameOf(r),
          sub: r.state === 'taken_off'
            ? `Taken off on ${consoleDay(r.takenOffAt)} by ${r.takenOffBy ?? 'our staff'}.${r.urgent ? ' It couldn’t wait.' : ''}`
            : `Off the site without us. ${ACTED_WORDS[offOf(r).how]}`,
        }))} selectedId={request.id} onPick={onPick} />
      )}
      <div className={styles.sentence}>
        {ours
          ? 'Puts it back on the club’s site, where it was. Check the name is gone from every part first.'
          : request.item
            ? `We never took this off. ${ACTED_WORDS[off.how]} Lifting our hold lets the club put it back up itself. Check the name is gone from every part first.`
            : `${ACTED_WORDS.deleted} Lifting our hold closes the request.`}
      </div>
      <Words item={request.item} />
      {ours && request.takenOffAt && <p className={kit.caption}>Taken off on {consoleDay(request.takenOffAt)}.</p>}
      <WhyField value={reason} onChange={setReason} placeholder="Why is it going back?" />
      {error && <p className={kit.fieldError} role="alert">{error}</p>}
      {more}
    </Frame>
  );
}

function BackView(props: ViewProps) {
  const list = props.groups.back;
  const [id, setId] = useState(list[0]?.id ?? '');
  const request = list.find(r => r.id === id) ?? list[0];
  if (!request) return null;
  return <BackOne key={request.id} {...props} request={request} list={list} onPick={setId} />;
}

// ── The window ───────────────────────────────────────────────────────────────────────────────────────────────────────────
export default function SiteItemTakedownWindow({ orgId, orgName, onDone, onClose }: {
  orgId: string; orgName: string; onDone: () => void; onClose: () => void;
}) {
  const { read, failed } = useSiteItemDoor(orgId, true);
  const [picked, setPicked] = useState<Mode | null>(null);

  if (!read) {
    return (
      <Frame title={offTitle(orgName)} onClose={onClose} buttons={<DialogCancel className="btn btn-secondary">Close</DialogCancel>}>
        <p className={kit.caption} role={failed ? 'alert' : undefined}>
          {failed ? 'The club’s News posts and trophies could not be read just now. Close this window and try again.' : 'Reading the club’s News posts and trophies…'}
        </p>
      </Frame>
    );
  }

  const groups = groupsOf(read);
  const { pending, acted, back } = groups;
  const choosable = groups.choosable.length;
  const first: Mode = pending.length ? 'off' : choosable ? 'tell' : acted.length ? 'acted' : 'back';
  const mode = picked ?? first;

  // Quiet side doors to the window's other states. A window that opens on one request still reaches the others.
  const doors: Array<{ mode: Mode; label: string }> = [];
  if (mode !== 'tell' && choosable > 0) doors.push({ mode: 'tell', label: pending.length ? 'Tell the club about another one' : 'Tell the club about a News post or trophy' });
  if (mode !== 'off' && pending.length > 0) doors.push({ mode: 'off', label: `The club has been told about (${pending.length})` });
  if (mode !== 'acted' && acted.length > 0) doors.push({ mode: 'acted', label: `Already off the site (${acted.length})` });
  if (mode !== 'back' && back.length > 0) doors.push({ mode: 'back', label: `Put back, or lift our hold (${back.length})` });
  const more = doors.length > 0 ? (
    <div className={mine.sideDoors}>
      {doors.map(d => <button key={d.mode} type="button" className={`${kit.door} ${kit.doorSm}`} onClick={() => setPicked(d.mode)}>{d.label}</button>)}
    </div>
  ) : null;

  const props: ViewProps = { orgId, orgName, groups, more, onDone, onClose };
  if (mode === 'tell') return <TellView {...props} />;
  if (mode === 'off') return <OffView {...props} />;
  if (mode === 'acted') return <ActedView {...props} />;
  return <BackView {...props} />;
}
