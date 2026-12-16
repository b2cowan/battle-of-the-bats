'use client';
/**
 * A TEAM'S RECORD (Tournament admin redesign Stage 2, T3 — F45; ruled 2026-09-30 as drawn, hub v16).
 * The whole row opens it in the admin kit's FORM window: full screen with ← on a phone (the phone's
 * Back closes it; a form covers the nav), a window at a desk. In order:
 *
 *   the name as a PLAIN title, one status chip + where it sits, the transient "Saved";
 *   a DECISION first for a team that needs one (waiting, or waitlisted): Accept is the record's one lime;
 *   PAYMENT first for an accepted team — facts, not narration — with Check-in's own "Mark paid · $475";
 *   the TEAM — name, coach, email, each said ONCE, saving as you go (edit autosaves, 2026-09-24);
 *   Placement (seed, pool); admin notes; registration answers; the Registration block (Reject, and what it frees);
 *   Delete ENDS the body, alone, red, asking first; the foot names the team before and after it in the
 *   list it was opened from, with the position (the 2026-09-30 decision; KitDialog `steps`).
 *
 * ON AN INVITE-ONLY EVENT (the free plan, a Premium coach's event — the free tournament tier, M8, 2026-10-16) the host
 * added every team: no Registration section (removing the team undoes it), no Payment section, no status chip (the
 * head says where it sits), "Added", and "Resend the invitation". One that took registrations before its organization
 * left Tournament Plus (R2, `carried`) keeps its chips and its Decision for a team still waiting (M10), and its
 * recorded payments read-only with "Record payments" as the plan's lock.
 *
 * Nothing new is offered: every action here existed in today's fold. The questions (Accept, Reject,
 * Delete…) are the page's, opened as the kit's question window ON TOP of this one.
 *
 * ⚠ READ FIRST, EDITED WHOLE — THE STANDARD (owner, 2026-10-01: the practice plan's format, "it goes
 * from full read only to full editing"). The record opens to read; the head's pencil (KitDialog `edit`)
 * turns every section into its fields at once and ✓ in the same spot turns them back. Until then the
 * name had its own editor in the title, the coach and the email were said twice (a read "Coach" block
 * above a "Team details" form), and seed, payment and notes were always fields. A per-section pencil
 * was tried the same day and rejected: a split record. The registration date is the Team section's,
 * said once.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import KitDialog from '@/components/admin/kit/club/KitDialog';
import { Eraser } from 'lucide-react';
import { Callout, RecordAction, RecordDelete, RepChip, RowAction, SavePill } from '@/components/admin/kit/club/RepKit';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import PlanLockLine from '@/components/admin/tournament/PlanLockLine';
import { RecordSection, screenParts } from '@/components/admin/tournament/ScreenParts';
import { useRecordAutosave } from '@/components/coaches/useRecordAutosave';
import { formatStoredDate } from '@/lib/timezone';
import { REGISTRATION_FILE_WORDS } from '@/lib/registration-answers';
import { CLEAR_DETAILS_WORDS as CW, TEAM_RECORD_WORDS as W, TEAM_STATUS_CHIP, TEAMS_LOCK_PLAN, TEAMS_WORDS } from '@/lib/registration-words';
import { formatPoolName } from '@/lib/utils';
import type { EventPayments } from '@/lib/invite-only-event';
import { INVITE_TEAM_WORDS, LOCK_WORDS } from '@/lib/invite-only-words';
import { paymentLine, type FeeSchedule, type PoolInfo, type PoolSlot, type TeamRecord } from '@/lib/tournament-teams';
import styles from '../teams-admin.module.css';
import TeamPayments from './TeamPayments';
import { OVER_WORDS, money } from '@/lib/online-payment-words';

/** What the record's autosave may send. The paid figures are not here: a payment is recorded (TeamPayments), never typed. */
export type TeamRecordUpdates = Partial<{
  name: string; coach: string; email: string; seed: number | null;
  adminNotes: string; poolId: string;
}>;

type Form = { name: string; coach: string; email: string; seed: string; adminNotes: string; poolId: string };

function formOf(t: TeamRecord): Form {
  return {
    name: t.name ?? '',
    coach: t.coach ?? '',
    email: t.email ?? '',
    seed: typeof t.seed === 'number' ? String(t.seed) : '',
    adminNotes: t.adminNotes ?? '',
    poolId: t.poolId ?? '',
  };
}

const seedOf = (v: string): number | null => { const n = parseInt(v, 10); return Number.isInteger(n) && n > 0 && n <= 999 ? n : null; };
/** Empty, or a whole address (the Add team form's own test). The email is the team's sign-in key. */
const emailOk = (v: string) => !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** What changed between the saved record and the form — the only fields the save sends. An empty
 *  name and half an email are never sent (the save word says why). */
function changes(form: Form, saved: Form): TeamRecordUpdates {
  const u: TeamRecordUpdates = {};
  if (form.name.trim() && form.name.trim() !== saved.name.trim()) u.name = form.name.trim();
  if (form.coach.trim() !== saved.coach.trim()) u.coach = form.coach.trim();
  if (emailOk(form.email) && form.email.trim() !== saved.email.trim()) u.email = form.email.trim();
  if (seedOf(form.seed) !== seedOf(saved.seed)) u.seed = seedOf(form.seed);
  if (form.adminNotes !== saved.adminNotes) u.adminNotes = form.adminNotes;
  if (form.poolId !== saved.poolId) u.poolId = form.poolId;
  return u;
}

export interface TeamRecordProps {
  team: TeamRecord;
  divisionName: string;
  /** The spot the team holds, if any. */
  slot: PoolSlot | null;
  poolName: string | null;
  fee: FeeSchedule;
  /** How the event's payments read (`eventPayments`): `none` — no Payment section at all ("Not tracked here", an
   *  invite-only event); `read` — the figures, no Mark paid, "Record payments" as the plan's lock (R2); `edit` — today's. */
  payments: EventPayments;
  /** An invite-only event (see the head of this file): `clean` — nobody ever registered; `carried` — it took
   *  registrations before its organization left Tournament Plus (R2). Undefined on an open event. */
  invite?: 'clean' | 'carried';
  today: string;
  /** The payments list reads and writes through the event's payments route (`?orgSlug=…` as the page builds it). */
  tournamentId: string;
  orgQuery: string;
  /** The page re-reads its teams after a payment is recorded, changed or removed. */
  onPaymentsChanged: () => Promise<void>;
  /** 12d-1: the paid-twice item's link: open the refund window, set, on this online payment. */
  autoRefundId?: string | null;
  /** 12d-1: Mark paid closed an open pay page (words §2.1 `payOpen.doneToast`), said in the payments list. */
  payDoneSaid?: string | null;
  /** False while the event is locked (completed): read-only, the plain name, no actions. */
  canWrite: boolean;
  /** The private admin notes belong to whoever manages registrations; the server sends them no one else. */
  showNotes: boolean;
  /** Seed feeds only the playoff bracket's "By seed number" — absent for an Exhibition. */
  showSeed: boolean;
  /** A division with pools and no slots: the in-row pool picker moved here (T6). */
  poolChoices: PoolInfo[] | null;
  /** The division plays on pool slots. */
  slotDivision: boolean;
  /** Slots filled / slots in all (a slot division), for the full-division sentence. */
  slotFill: { filled: number; total: number } | null;
  /** A spot is open in the division right now. */
  openSpot: boolean;
  /** Promote / Place — Tournament Plus (`waitlist_automation`). */
  canPlace: boolean;
  planHref: string;
  isOwnTeam: boolean;
  isClubOwnTeam: boolean;
  /** League/Club organizations: the Team section's "Rep team" line (T7) — the linked team's NAME while
   *  reading, today's rep-team picker (`control`, which saves on its own) while editing. */
  repLink: { name: string | null; control: ReactNode; closePicker: () => void } | null;
  /** Follow-ups B1: a FINISHED tournament (`canWrite` false) in a club with rep teams — the pencil opens only Rep team (a late
   *  link). `waitingHref`: once linked, the team's championship is under To approve; the trophy case's address, for a seat that
   *  opens it, else null. Null on a running tournament. */
  lateLink?: { waitingHref: string | null } | null;
  prev: TeamRecord | null;
  next: TeamRecord | null;
  position: string;
  positionWide: string;
  busy: boolean;
  onStep: (teamId: string) => void;
  onClose: () => void;
  onSave: (teamId: string, updates: TeamRecordUpdates, signal?: AbortSignal) => Promise<void>;
  onAccept: (team: TeamRecord) => void;
  onReject: (team: TeamRecord) => void;
  onPromote: (team: TeamRecord) => void;
  onMarkPaid: (team: TeamRecord) => void;
  onMarkUnpaid: (team: TeamRecord) => void;
  onResend: (team: TeamRecord) => void;
  onDelete: (team: TeamRecord) => void;
  /** Online payments Stage 3 Session B2, P2: the route said this team's personal details may be cleared by this person (an
   *  owner or an unlimited admin; a team that can't be deleted; never Our team; not yet cleared). Shown on a finished
   *  tournament too, where every other write is closed. */
  clearDoor: boolean;
  onClear: (team: TeamRecord) => void;
}

/** The fields the server holds — when the team is re-read (a Mark paid, another screen) and the form
 *  holds nothing unsaved, the form takes the new values. */
const serverSigOf = (t: TeamRecord) => JSON.stringify(formOf(t));

export default function TeamRecordWindow(props: TeamRecordProps) {
  const { team, canWrite } = props;

  // ── The record's one form, re-seeded when the window steps to another team or the team is re-read ──
  const [formTeam, setFormTeam] = useState(team.id);
  const [serverSig, setServerSig] = useState(() => serverSigOf(team));
  const [form, setForm] = useState<Form>(() => formOf(team));
  const [saved, setSaved] = useState<Form>(() => formOf(team));
  const [leaveError, setLeaveError] = useState('');
  // A Record or change form is open in the payments list: closing the window over it asks first (KitDialog `dirty`).
  const [paymentFormOpen, setPaymentFormOpen] = useState(false);
  // 12d-1: what an online payment brought in past what the team owed, still standing (the payments list reports it).
  const [payOver, setPayOver] = useState<{ extraCents: number; whole: boolean; open: () => void } | null>(null);
  // Which team the head's pencil turned into its form (the read / edit mode — see toggleEdit below).
  // Declared here so the re-seed can clear it: the window stays mounted as it steps through the list.
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const formRef = useRef(form);
  const savedRef = useRef(saved);
  // Whose form this is, as last drawn — a save that lands after a step must not re-base the next team.
  const formTeamRef = useRef(formTeam);
  // The page hands a new onSave each render; the autosave reads the latest through a ref so its timer
  // is not restarted by every re-render of the list behind the window.
  const onSaveRef = useRef(props.onSave);
  useEffect(() => { formRef.current = form; savedRef.current = saved; formTeamRef.current = formTeam; onSaveRef.current = props.onSave; });

  const nameEmpty = !form.name.trim();
  const held = nameEmpty ? W.nameHeld : !emailOk(form.email) ? W.emailHeld : null;
  const sig = JSON.stringify(form);

  /** ONE save at a time. The autosave and a leave or an action queue behind whichever save is in
   *  flight, so each sends only what the one before it did not — two saves of one field can never land
   *  out of order, and a leave never re-sends what the autosave is already sending (/review 2026-09-30). */
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const write = useCallback((signal?: AbortSignal) => {
    const id = team.id;
    const run = chain.current.catch(() => {}).then(async () => {
      if (formTeamRef.current !== id) return;
      const f = formRef.current;
      const u = changes(f, savedRef.current);
      if (Object.keys(u).length > 0) await onSaveRef.current(id, u, signal);
      if (formTeamRef.current !== id) return;
      // The SAVED record moves (a held name or email stays as it was); the form is never reset, so
      // keystrokes typed during the save stay.
      const s = savedRef.current;
      const next = { ...f, name: f.name.trim() ? f.name : s.name, email: emailOk(f.email) ? f.email : s.email };
      savedRef.current = next;
      setSaved(next);
      // A save that lands answers an earlier failed leave or ✓ — so a background retry that succeeds
      // never leaves "Couldn’t save · Retry" standing over a record that is saved (/review 2026-10-01).
      setLeaveError('');
    });
    chain.current = run;
    return run;
  }, [team.id]);
  const { saving, dirty, saveError, touch, settle, handleSave } = useRecordAutosave({
    enabled: canWrite, loading: false, sig, blocked: held,
    write, failText: 'Couldn’t save',
  });

  const incoming = serverSigOf(team);
  if (team.id !== formTeam || (incoming !== serverSig && !dirty && !saving)) {
    // Stepped to another team, or this one was re-read with nothing unsaved: start from the server.
    // A step also ends any edit, so stepping BACK opens the team to read, not in its old form
    // (/review 2026-10-01: the id match had silently resumed it).
    if (team.id !== formTeam) setEditingTeamId(null);
    setFormTeam(team.id);
    setServerSig(incoming);
    setForm(formOf(team));
    setSaved(formOf(team));
    setLeaveError('');
    settle();
  }

  const set = (patch: Partial<Form>) => { setForm(f => ({ ...f, ...patch })); setLeaveError(''); touch(); };

  // ── READ FIRST, EDIT ON PURPOSE (owner, 2026-10-01 — the practice plan's format, now the standard:
  //    "it goes from full read only to full editing"). The record opens to read, every section; the
  //    head's pencil turns the WHOLE record into its form and ✓, in the same spot, turns it back.
  //    Actions (Accept, Mark paid, Resend, Delete…) are not edits and work in both. Stepping to another
  //    team opens that one to read (the id no longer matches). ✓ sends what is unsaved first, and stays
  //    in the form — the save word saying why — while a name or an email is held or the save fails. ──
  // ⚖ Follow-ups B1 (the drawing's tab 3): a FINISHED tournament's record still reads only, but its pencil comes back and opens
  //   the Rep team line alone (a late link). `formEditing` is the whole form; `editing` is the pencil being down.
  const linkOnly = !canWrite && !!props.repLink && !!props.lateLink;
  const editing = (canWrite || linkOnly) && editingTeamId === team.id;
  const formEditing = editing && canWrite;
  // Opening moves focus to the record's first field, the team's name (the portal's rule): a fresh tick per open. Held
  // by its own ref, not found inside a wrapper: the sections must be the window body's own children, so a body that
  // ends with Delete alone lets the save pill ride on that line instead of keeping ~60px empty under it (the kit's
  // rule of 2026-10-12; owner 2026-10-13, "too much space down here").
  const nameRef = useRef<HTMLInputElement>(null);
  const [focusTick, setFocusTick] = useState(0);
  useEffect(() => {
    if (focusTick) nameRef.current?.focus();
  }, [focusTick]);
  // The rep-team picker's popover is the PAGE's state and lives in the edit form only: whenever the
  // record is not being edited (✓, a step, a fresh open) it is closed, so the next edit never opens
  // with it already up (/review 2026-10-01).
  const closeRepPickerRef = useRef(props.repLink?.closePicker);
  useEffect(() => { closeRepPickerRef.current = props.repLink?.closePicker; });
  useEffect(() => { if (!editing) closeRepPickerRef.current?.(); }, [editing]);
  const toggleEdit = () => {
    // The late link has no form to save: the pencil only shows or hides the Rep team control.
    if (linkOnly) { setEditingTeamId(editing ? null : team.id); return; }
    if (!editing) { setEditingTeamId(team.id); setFocusTick(n => n + 1); return; }
    if (held) return;
    void flushThen(() => {
      // Typed after ✓ while the save ran: that is still editing — the autosave sends it, and the
      // form stays up rather than reading back a value a keystroke short (/review 2026-10-01).
      if (JSON.stringify(formRef.current) !== JSON.stringify(savedRef.current)) return;
      setEditingTeamId(null);
    });
  };

  /** Leaving (Back, ✕, Previous, Next) and every action here (Accept, Mark paid…) send what is unsaved
   *  first — an empty name or half an email keeps the saved one — and stay put, with the reason in the
   *  save word, if that save fails. So a Mark paid can never be undone by a figure typed a moment
   *  before it. It skips the autosave's HOLD on purpose: that holds every field while the name is empty
   *  (right while typing), which would trap an organizer who cleared the name and then stepped away. */
  const flushThen = async (go: () => void) => {
    if (!canWrite) { go(); return; }
    const f = formRef.current;
    try {
      await write();
      setLeaveError('');
      // Nothing typed since, and nothing held: the autosave has nothing left to send (and its last
      // failure, if any, is answered).
      if (formRef.current === f && f.name.trim() && emailOk(f.email)) settle();
      go();
    } catch (e) {
      setLeaveError(e instanceof Error ? e.message : 'Couldn’t save');
    }
  };

  const t = team;
  const chip = TEAM_STATUS_CHIP[t.status];
  // A clean invite-only event: every team is in, so a status would always say the same thing (M8).
  const added = props.invite === 'clean';
  const placed = props.slot != null;
  // Where it sits. A waiting team's registration date is the Team section's, said once (2026-10-01).
  const where = t.status === 'pending'
    ? [props.divisionName]
    : [props.slot?.displayName, props.poolName, props.divisionName].filter(Boolean) as string[];
  const identity = (
    <span className={styles.recordIdentity}>
      {!added && <RepChip tone={chip.tone}>{chip.label}</RepChip>}
      {props.isOwnTeam && <RepChip>{W.yourTeam}</RepChip>}
      {props.isClubOwnTeam && <RepChip>Our team</RepChip>}
      <span>{where.join(' · ')}</span>
    </span>
  );

  // P2 (mig 640): a team whose personal details were cleared reads "Cleared" where each value was — never "Email not
  // provided", which would say the team never gave one — and one line under the facts says when and by whom. A value typed
  // since (a running tournament's edit) reads as itself.
  const cleared = !!t.contact_cleared_at;
  // What an empty value reads: "Cleared" on a cleared team, else the field's own empty word.
  const blank = (empty: ReactNode): ReactNode => (cleared ? <span className={styles.clearQuiet}>{CW.cleared}</span> : empty);
  // Reading shows what is SAVED — never a held name or half an email still sitting in the form.
  const teamFacts = (
    <>
      <div><dt>{W.nameLabel}</dt><dd>{saved.name.trim() || '—'}</dd></div>
      <div><dt>{W.coachField}</dt><dd>{saved.coach.trim() || blank('—')}</dd></div>
      <div><dt>{W.emailField}</dt><dd>{saved.email.trim() ? <a href={`mailto:${saved.email.trim()}`}>{saved.email.trim()}</a> : blank(W.noEmail)}</dd></div>
    </>
  );
  // The coach-email override, only where it is a second address (coach-facing emails go there).
  const coachEmail = t.coach_email?.trim() && t.coach_email.trim().toLowerCase() !== saved.email.trim().toLowerCase()
    ? t.coach_email.trim() : null;
  // The Team section's facts that are never typed in: in both modes, after the name, coach and email.
  // The rep team is a picker that saves on its own — a control, so it is the edit form's; reading
  // shows the linked team's name.
  const teamFixedFacts = (
    <>
      <div><dt>{added ? INVITE_TEAM_WORDS.added : W.registered}</dt><dd>{formatStoredDate(t.registered_at)}</dd></div>
      {coachEmail && <div><dt>{W.coachEmail}</dt><dd><a href={`mailto:${coachEmail}`}>{coachEmail}</a></dd></div>}
      {props.repLink && <div><dt>{W.repTeam}</dt><dd>{editing ? props.repLink.control : (props.repLink.name ?? '—')}</dd></div>}
    </>
  );
  const savedPoolName = props.poolChoices?.find(p => p.id === saved.poolId)?.name;

  const line = paymentLine(t, props.fee, props.today);

  // ── The decision / registration sentence, true in every case it can be read ──
  let sentence: string | null = null;
  if (t.status === 'pending') {
    if (placed) sentence = W.holdsSpot(t.name, props.slot!.displayName);
    else if (props.slotDivision && props.openSpot) sentence = W.placesInNext(t.name);
    else if (props.slotDivision && props.slotFill) sentence = W.fullNeedsSpot(props.divisionName, props.slotFill.filled, props.slotFill.total, t.name);
  } else if (t.status === 'waitlist') {
    sentence = W.onWaitlist(t.waitlistPosition ?? null) + (props.openSpot && !placed ? ` ${W.spotOpenNow}` : '');
  } else if (t.status === 'accepted') {
    sentence = placed ? W.acceptedFrees(props.slot!.displayName) : props.slotDivision ? W.acceptedNeedsSpot : W.accepted;
  } else {
    sentence = W.rejected;
  }
  const needsSpot = t.status === 'accepted' && props.slotDivision && !placed;
  const waitlistedOut = t.status === 'waitlist' && !placed;
  // Promote (a waitlisted team) / Place (an accepted team that needs a spot): only with a spot open,
  // only on Tournament Plus — the Tournament plan sees the plan's lock line (owner P1).
  const placeAction = props.openSpot && (waitlistedOut || needsSpot)
    ? (props.canPlace
      ? <RowAction onClick={() => void flushThen(() => props.onPromote(t))} disabled={props.busy}>{waitlistedOut ? TEAMS_WORDS.promote : TEAMS_WORDS.place}</RowAction>
      : <PlanLockLine href={props.planHref} plan={TEAMS_LOCK_PLAN}>{waitlistedOut ? W.lockPromote : W.lockPlace}</PlanLockLine>)
    : null;
  const decides = t.status === 'pending' || t.status === 'waitlist';

  const decisionBlock = canWrite && decides && (
    <RecordSection title={W.decision}>
      {sentence && <p className={screenParts.recordText}>{sentence}</p>}
      <div className={screenParts.recordActions}>
        <button type="button" className="btn btn-lime" onClick={() => void flushThen(() => props.onAccept(t))} disabled={props.busy}>{TEAMS_WORDS.accept}</button>
        <button type="button" className={screenParts.plainButton} onClick={() => void flushThen(() => props.onReject(t))} disabled={props.busy}>{W.reject}</button>
      </div>
      {placeAction && <div className={styles.recordPlace}>{placeAction}</div>}
    </RecordSection>
  );

  // Not on an invite-only event: an added team is undone by removing it, and nothing re-admits a declined one (M8).
  const registrationBlock = canWrite && !decides && !props.invite && (
    <RecordSection title={W.registration}>
      {sentence && <p className={screenParts.recordText}>{sentence}</p>}
      {placeAction && <div className={styles.recordPlace}>{placeAction}</div>}
      <div className={screenParts.recordActions}>
        {t.status === 'rejected'
          ? <button type="button" className={screenParts.plainButton} onClick={() => void flushThen(() => props.onAccept(t))} disabled={props.busy}>{TEAMS_WORDS.accept}</button>
          : <button type="button" className={screenParts.plainButton} onClick={() => void flushThen(() => props.onReject(t))} disabled={props.busy}>{W.reject}</button>}
      </div>
    </RecordSection>
  );

  // With no fee amount nothing is owed: an unmarked team reads nothing here (never an amber "Unpaid", owner
  // 2026-10-13) and offers Mark paid; one marked paid by hand reads "Paid".
  const markedPaid = t.paymentStatus === 'paid';
  const recordsPayments = props.payments === 'edit';
  // 12c Part 6: a team declined or withdrawn while its bank debit clears still opens its payments, to answer what happens
  // when it clears (words §3.3, ask 7).
  const clearingNow = (t.clearingAmount ?? 0) > 0;
  // O0-4 R1 (Online payments Stage 1): a payment that couldn't go on the record (to refund, or refunded since) opens the
  // section too, for a team no longer accepted — the very case that makes one. Such a team reads only that group: no
  // summary, no Mark paid, no Still due.
  const unrecordedHere = (t.unrecordedCount ?? 0) > 0 && !props.isClubOwnTeam;
  const liveMoney = t.status === 'accepted' || clearingNow;
  // A FINISHED tournament (owner ruling 2026-12-15, Stage 4 follow-up walk call 1): a rain-out is refunded after the event, so
  // any team with a typed-in payment on its record opens its payments for Refund… alone, whatever its status and whether or
  // not a fee was set. The list shows the pencil only on a typed-in payment with money left; a payment refunded in full stays
  // listed, so the section (and its "saved" line) does not vanish with the last of the money. Online money opens nothing here.
  const finishedRefundDoor = !canWrite && recordsPayments && !props.isClubOwnTeam && !!t.hasHandPayment;
  const paymentBlock = props.payments !== 'none' && (liveMoney || unrecordedHere || finishedRefundDoor) && (props.isClubOwnTeam || line || markedPaid || (canWrite && recordsPayments) || unrecordedHere || finishedRefundDoor) && (
    <RecordSection title={W.payment}>
      {/* The summary on the left, Mark paid on the right: the same edge the Record buttons below sit on. */}
      {liveMoney && <div className={styles.payHead}>
        {props.isClubOwnTeam ? <p className={`${screenParts.recordText} ${styles.payHeadText}`}>No fee</p> : line ? (
          <p className={`${screenParts.recordText} ${styles.payHeadText}`}>
            <span className={line.owes ? styles.owes : undefined}>{line.lead}</span>
            {/* 12d-1 (words §2.2): an online payment past what was owed replaces "over the fee" with its pill, which opens
                the refund window set to the extra. A hand-recorded overage keeps "over the fee". */}
            {(line.over && payOver ? [] : line.rest).map(r => <span key={r}> · {r}</span>)}
            {line.over && payOver && (
              <span className={styles.payOverPill}>
                <button type="button" className={styles.payOverButton} onClick={payOver.open} disabled={props.busy}>
                  <RepChip tone="warn">{payOver.whole ? OVER_WORDS.pillTwice(money(payOver.extraCents / 100)) : OVER_WORDS.pillMore(money(payOver.extraCents / 100))}</RepChip>
                </button>
              </span>
            )}
          </p>
        ) : markedPaid ? (
          <p className={`${screenParts.recordText} ${styles.payHeadText}`}>{TEAMS_WORDS.paid}</p>
        ) : null}
        {/* Online payments Stage 3 Session B (ruled Ask 5): with a fee schedule the Still owing rows below record each
            payment ("Mark received", with its date and how), so the head's one-press "Mark paid · $475" is gone. A team with
            no fee schedule keeps Mark paid and Mark unpaid here; check-in's one-tap Mark paid is its own. */}
        {!props.isClubOwnTeam && canWrite && recordsPayments && !clearingNow && !line && (
          t.paymentStatus !== 'paid'
            ? <RowAction onClick={() => void flushThen(() => props.onMarkPaid(t))} disabled={props.busy}>{W.markPaid(null)}</RowAction>
            : <button type="button" className={screenParts.plainButton} onClick={() => void flushThen(() => props.onMarkUnpaid(t))} disabled={props.busy}>{W.markUnpaid}</button>
        )}
      </div>}
      {/* The payments themselves (mig 345): what was received, with its date, and what is still due. Recording is an
          action, so it works reading or editing; one component per team, so stepping to another team starts it afresh. */}
      {!props.isClubOwnTeam && (line || unrecordedHere || finishedRefundDoor) && (
        <TeamPayments
          key={t.id}
          teamId={t.id}
          tournamentId={props.tournamentId}
          orgQuery={props.orgQuery}
          fee={props.fee}
          today={props.today}
          canRecord={canWrite && recordsPayments && liveMoney}
          refundOnly={finishedRefundDoor}
          paidTotal={t.totalPaid}
          onChanged={props.onPaymentsChanged}
          busy={props.busy}
          onFormOpen={setPaymentFormOpen}
          teamName={t.name}
          contactEmail={t.coach_email?.trim() || saved.email.trim()}
          autoRefundId={props.autoRefundId ?? null}
          onOver={setPayOver}
          doneSaid={props.payDoneSaid ?? null}
        />
      )}
      {/* R2: what was recorded stays readable; recording more is Tournament Plus. */}
      {props.payments === 'read' && <PlanLockLine href={props.planHref} plan={TEAMS_LOCK_PLAN}>{LOCK_WORDS.recordPayments}</PlanLockLine>}
    </RecordSection>
  );

  return (
    <KitDialog
      kind="form"
      size="medium"
      title={saved.name.trim() || t.name}
      ariaLabel={saved.name.trim() || t.name}
      identity={identity}
      status={canWrite ? (
        <SavePill inline saving={saving} dirty={dirty} error={leaveError || saveError || null}
          held={held} onRetry={() => void handleSave()} />
      ) : undefined}
      edit={canWrite || linkOnly ? { editing, onToggle: toggleEdit, label: W.editTeam } : undefined}
      dirty={paymentFormOpen}
      onClose={() => void flushThen(props.onClose)}
      steps={{
        prev: props.prev ? { name: props.prev.name, onStep: () => void flushThen(() => props.onStep(props.prev!.id)) } : null,
        next: props.next ? { name: props.next.name, onStep: () => void flushThen(() => props.onStep(props.next!.id)) } : null,
        position: props.position,
        positionWide: props.positionWide,
        noun: W.noun,
      }}
    >
      <>
        {decisionBlock}
        {paymentBlock}

        <RecordSection title={W.team}>
          {formEditing ? (
            <>
              <div className={`${styles.recordFields} ${styles.recordFieldsLead}`}>
                <label className={`${ck.field} ${styles.recordFieldWide}`}>
                  <span className={ck.label}>{W.nameLabel}</span>
                  <input ref={nameRef} className={ck.input} value={form.name} maxLength={200} onChange={e => set({ name: e.target.value })} />
                </label>
                <label className={ck.field}>
                  <span className={ck.label}>{W.coachField}</span>
                  <input className={ck.input} value={form.coach} onChange={e => set({ coach: e.target.value })} />
                </label>
                <label className={ck.field}>
                  <span className={ck.label}>{W.emailField}</span>
                  <input className={ck.input} type="email" value={form.email} onChange={e => set({ email: e.target.value })} placeholder="coach@example.com" />
                </label>
              </div>
              <dl className={styles.recordFacts}>{teamFixedFacts}</dl>
            </>
          ) : (
            <dl className={styles.recordFacts}>{teamFacts}{teamFixedFacts}</dl>
          )}
          {cleared && <p className={styles.clearedLine}>{CW.clearedLine(formatStoredDate(t.contact_cleared_at!, { withYear: true }), t.contact_cleared_by_name?.trim() || null)}</p>}
          {/* Follow-ups B1: once linked, the team's own result waits in the trophy case (only for a seat that opens it). */}
          {props.lateLink?.waitingHref && (
            <Callout role="status" flush
              action={<Link className="btn btn-outline btn-sm" href={props.lateLink.waitingHref}>{W.openTrophyCase}</Link>}>
              {W.championshipWaiting}
            </Callout>
          )}
          {canWrite && t.email?.trim() && (
            <div className={screenParts.recordActions}>
              <button type="button" className={screenParts.plainButton} onClick={() => void flushThen(() => props.onResend(t))} disabled={props.busy}>{props.invite ? INVITE_TEAM_WORDS.resendInvitation : W.resendAccess}</button>
            </div>
          )}
        </RecordSection>

        {(props.showSeed || props.poolChoices) && (
          <RecordSection title={W.placement}>
            {formEditing ? (
              <div className={`${styles.recordFields} ${styles.recordFieldsLead}`}>
                {props.showSeed && (
                  <label className={ck.field}>
                    <span className={ck.label}>{W.seedField}</span>
                    <input className={ck.input} type="number" min="1" max="999" step="1" inputMode="numeric" placeholder={W.seedPlaceholder}
                      value={form.seed} onChange={e => set({ seed: e.target.value })} />
                    <span className={ck.hint}>{W.seedHint}</span>
                  </label>
                )}
                {props.poolChoices && (
                  <label className={ck.field}>
                    <span className={ck.label}>{W.poolField}</span>
                    <select className={ck.select} value={form.poolId} onChange={e => set({ poolId: e.target.value })}>
                      <option value="">{TEAMS_WORDS.noPoolYet}</option>
                      {props.poolChoices.map(p => <option key={p.id} value={p.id}>{formatPoolName(p.name)}</option>)}
                    </select>
                  </label>
                )}
              </div>
            ) : (
              <dl className={styles.recordFacts}>
                {props.showSeed && <div><dt>{W.seedField}</dt><dd>{seedOf(saved.seed) ?? W.seedPlaceholder}</dd></div>}
                {props.poolChoices && <div><dt>{W.poolField}</dt><dd>{savedPoolName ? formatPoolName(savedPoolName) : TEAMS_WORDS.noPoolYet}</dd></div>}
              </dl>
            )}
          </RecordSection>
        )}

        {props.showNotes && <RecordSection title={W.notes}>
          {formEditing ? (
            <textarea className={ck.textarea} aria-label={W.notes} placeholder={W.notesPlaceholder}
              value={form.adminNotes} onChange={e => set({ adminNotes: e.target.value })} />
          ) : (
            <p className={styles.recordNotes} data-empty={!saved.adminNotes.trim() || undefined}>
              {saved.adminNotes.trim() || W.notesEmpty}
            </p>
          )}
        </RecordSection>}

        {t.customAnswers && t.customAnswers.length > 0 && (() => {
          // F1: an archived question's answer stays with the team, under "No longer asked". F2: a file answer is its name,
          // opened through the signed-link route (a one-hour download link, after the answers' own access check).
          const fileHref = (fieldId: string) => {
            const org = props.orgQuery ? props.orgQuery.replace(/^\?/, '&') : '';
            return `/api/admin/tournaments/${encodeURIComponent(props.tournamentId)}/registrations/${encodeURIComponent(t.id)}/file?fieldId=${encodeURIComponent(fieldId)}${org}`;
          };
          const fact = (a: NonNullable<typeof t.customAnswers>[number]) => (
            <div key={a.fieldId}>
              <dt>{a.label}</dt>
              <dd>{a.file
                ? <a href={fileHref(a.fieldId)} target="_blank" rel="noopener noreferrer">{a.value}</a>
                : a.value || blank('—')}</dd>
            </div>
          );
          const asked = t.customAnswers.filter(a => !a.archived);
          const archived = t.customAnswers.filter(a => a.archived);
          return (
            <RecordSection title={W.answers}>
              {asked.length > 0 && <dl className={styles.recordFacts}>{asked.map(fact)}</dl>}
              {archived.length > 0 && <>
                <h4 className={styles.answersSub}>{REGISTRATION_FILE_WORDS.noLongerAsked}</h4>
                <dl className={styles.recordFacts}>{archived.map(fact)}</dl>
              </>}
            </RecordSection>
          );
        })()}

        {registrationBlock}

        {/* P2: the rare door that is not a delete, above Delete in a section of its own with its caption (Delete keeps its own,
            last; on a finished tournament there is no Delete, and no save pill either, so no reserve sits under this one). */}
        {props.clearDoor && !cleared && (
          <RecordSection>
            <RecordAction icon={<Eraser size={13} aria-hidden />} onClick={() => void flushThen(() => props.onClear(t))} disabled={props.busy}>{CW.door}</RecordAction>
            <p className={styles.clearCaption}>{CW.doorCaption}</p>
          </RecordSection>
        )}

        {canWrite && (
          <RecordSection>
            <RecordDelete onClick={() => void flushThen(() => props.onDelete(t))} disabled={props.busy}>{W.deleteTeam}</RecordDelete>
          </RecordSection>
        )}
      </>
    </KitDialog>
  );
}
