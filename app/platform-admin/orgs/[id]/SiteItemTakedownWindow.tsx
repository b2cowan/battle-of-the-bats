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
import { useState, type ReactNode } from 'react';
import { DialogCancel } from '@/components/admin/kit/club/KitDialog';
import type { StaffOffHow, StaffSiteItem, StaffSiteRequest } from '@/lib/club-site-staff';
import DateInput from '@/components/shared/DateInput';
import { consoleDay } from '@/lib/console-dates';
import { tournamentToday } from '@/lib/timezone';
import { possessive } from '@/lib/utils';
import kit from '../../console.module.css';
import styles from '../../record.module.css';
import mine from './PhotoTakedownWindow.module.css';
import { Choices as PickOne, type ChoiceTag, Frame, ModeTabs, type ModeTab, TRIED, WhyField, dayWords, postStep, useDoorRead } from './StaffTakedownKit';

export type SiteItemDoorRead = { door: boolean; items: StaffSiteItem[]; requests: StaffSiteRequest[] };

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
/** The one-word state on a pick-list row. */
const TAG_WORDS: Record<StaffOffHow, string> = {
  club_took_down: 'Taken down', club_hid: 'Hidden', win_rule: 'Taken down', draft: 'Draft', staff: 'Off', deleted: 'Deleted',
};
const tagOf = (i: StaffSiteItem): ChoiceTag => (i.off ? { label: TAG_WORDS[i.off.how], tone: i.off.how === 'draft' ? 'quiet' : 'warn' } : { label: 'Live', tone: 'ok' });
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
const Choices = (p: Omit<Parameters<typeof PickOne>[0], 'radioName'>) => <PickOne radioName="siteitem" {...p} />;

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

interface ViewProps { orgId: string; orgName: string; groups: Groups; more: ReactNode; onDone: () => void; onClose: () => void }

const post = (orgId: string, body: Record<string, unknown>, failed: string) => postStep(orgId, 'site-items', body, failed);

const offTitle = (orgName: string) => `Take a News post or trophy off ${possessive(orgName)} site`;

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
  // The button is off until a post or trophy is picked and the Why is written: the foot says which, instead of leaving it pale.
  const missing = !item ? 'Pick a News post or trophy to continue.' : !reason.trim() ? 'Add a reason to continue.' : null;
  return (
    <Frame title={offTitle(orgName)}
      footNote={missing ?? (urgent ? <>The club sees it now and it comes off the site at once. {owner}</> : <>The club sees it now. The 10 days count from today. {owner}</>)}
      busy={busy} dirty={reason.trim().length > 0} onClose={onClose}
      buttons={(
        <>
          <DialogCancel className="btn btn-secondary">Cancel</DialogCancel>
          <button type="button" className={`btn ${urgent ? 'btn-danger' : 'btn-primary'}`} onClick={() => void confirm()} disabled={!ready || busy}>
            {busy ? 'Working…' : urgent ? 'Tell the club and take it off' : 'Tell the club'}
          </button>
        </>
      )}>
      {more}
      <p className={kit.caption}>{more ? '' : 'Step 1 of 2. '}Use this only when a parent or guardian asks for their child’s name to come off.</p>
      {choosable.length === 0 ? <p className={kit.caption}>Every News post and trophy already has an open request.</p> : (
        <Choices narrow items={choosable.map(i => ({
          id: i.id, name: i.name, sub: i.sub, tag: tagOf(i), group: i.kind === 'trophy' ? 'Trophies' : 'News posts',
          find: `${i.words.title} ${i.words.body ?? ''}`,
        }))} selectedId={itemId} onPick={setItemId} label="Which News post or trophy" />
      )}
      <WhyField value={reason} onChange={setReason} placeholder="What was asked, not who."
        hint="Don’t type the parent’s or child’s name, or any words from the post or trophy. Kept for good on the club’s Story." />
      <div className={mine.pairRow}>
        <label className={kit.fieldGroup}>
          <span className={kit.label}>When the parent wrote to us</span>
          <DateInput className={kit.field} value={wrote} max={today} onChange={setWrote} required />
        </label>
        <label className={`${kit.check} ${mine.pairTick}`}>
          <input type="checkbox" checked={urgent} onChange={e => setUrgent(e.target.checked)} />
          <span>This can’t wait: we were told a child’s safety is at risk.</span>
        </label>
      </div>
      {error && <p className={kit.fieldError} role="alert">{error}</p>}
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
    <Frame title={offTitle(orgName)} sub={more ? undefined : 'Step 2 of 2: take it off'}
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
      {more}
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
      {more}
      {acted.map(r => {
        const off = offOf(r);
        return (
          <div key={r.id} className={styles.sentence}>
            {acted.length > 1 && <><strong>{nameOf(r)}.</strong>{' '}</>}
            Already off the site{off.at ? ` since ${consoleDay(off.at)}` : ''}. {ACTED_WORDS[off.how]} Nothing to take off.
          </div>
        );
      })}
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
      {more}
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
  const { read, failed } = useDoorRead<SiteItemDoorRead>(orgId, 'site-items', true);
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

  // Tabs along the top, so every state this window can be in is visible from the start (a put-it-back link at the bottom
  // went unseen). Drawn only when there is more than one place to go; the current state always has its tab.
  const tabs: ModeTab<Mode>[] = [];
  if (choosable > 0 || mode === 'tell') tabs.push({ mode: 'tell', label: 'Tell the club' });
  if (pending.length > 0 || mode === 'off') tabs.push({ mode: 'off', label: 'Club told', count: pending.length });
  if (acted.length > 0 || mode === 'acted') tabs.push({ mode: 'acted', label: 'Already off the site', count: acted.length });
  if (back.length > 0 || mode === 'back') tabs.push({ mode: 'back', label: 'Put back or lift hold', count: back.length });
  const more = tabs.length > 1 ? <ModeTabs tabs={tabs} mode={mode} onPick={setPicked} /> : null;

  const props: ViewProps = { orgId, orgName, groups, more, onDone, onClose };
  if (mode === 'tell') return <TellView {...props} />;
  if (mode === 'off') return <OffView {...props} />;
  if (mode === 'acted') return <ActedView {...props} />;
  return <BackView {...props} />;
}
