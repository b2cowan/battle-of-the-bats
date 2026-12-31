'use client';

/**
 * Shared gate / team check-in board. Used by the admin Check-in page and the
 * gate-volunteer surface. Takes orgSlug + tournamentId by prop (no admin
 * contexts) so it works inside or outside the admin shell.
 *
 * Tournament admin redesign Stage 1 · G7 (hub v5, ruled 2026-09-29) — the organizer's board and the
 * gate volunteer's are THIS board, so every change here reaches the gate:
 *   · the filter is the arrival buckets (All · Not arrived · Checked in · No-show — single choice, All
 *     first and the default). On a phone they are the gate's own bucket bar, count over word: inline at
 *     the top of the organizer's board, pinned at the bottom of the gate's (owner Option C, 2026-08-07).
 *     Above 640 they are the one view pill, organizer and gate alike (Toolbar Rules Rule 6, census C1,
 *     2026-10-18) — the board switches that on, never the bar, which the Scorekeeper also wears. The
 *     three count tiles and the 24px segmented filter are gone — the counts ARE the scoreboard;
 *   · payment is not a bucket, and has no count of its own (the "N of M teams still owe" line under the bar
 *     was removed, owner 2026-10-17: the rows already say it): each row says what it owes ("Owes $475"
 *     amber — money owed; "Paid" plain). A team with no fee owes nothing and
 *     says nothing; an event that doesn't track payments ("Not tracked here", owner 2026-10-13) has no
 *     payment on the board at all — no column, no Payment in the team's sheet;
 *   · a row carries ONE worded Check in (olive on white, A12) beside its chevron (A11 Option 1), or a
 *     worded Undo once the team is in or a no-show; the row opens the team's sheet, where No-show now
 *     lives (twin person icons one mis-tap apart were F11). The sheet is unchanged; its big Check in is
 *     the screen's one lime;
 *   · a phone draws one frame with the divisions as band rows; a desk draws a table (Team · Roster ·
 *     Payment) with the divisions as band rows;
 *   · the toolbar is the tournament admin's one line (2026-10-17, as Results): the bucket bar as the lens, then
 *     the shared Search field and Filter (the division, ticks) at the right — on the gate too;
 *   · it stays current by itself (G6): every 30 s while visible, never while a team's sheet is open or
 *     an action is in flight;
 *   · it says only what the club has (One app C7-A, 2026-12-30). Check in, No-show and Undo paint at once (there is a line of
 *     people) and are put back ON THE PHONE when they fail; anything to do with money or a roster waits for the reply. A press
 *     gives up after ten seconds, and its line sits beside the button that was pressed.
 */

import { useState, useEffect, useCallback, useMemo, useRef, memo } from 'react';
import { usePathname } from 'next/navigation';
import { UserCheck, UserX, RotateCcw, Plus, Trash2, Check, ChevronRight } from 'lucide-react';
import BottomSheet from '@/components/admin/BottomSheet';
import { DayOfFilterBar, DayOfFilterButton } from '@/components/volunteer/DayOfBottomBars';
import { ClubRow, ClubRowBand, ClubRowFrame, ClubRowList, RepChip, RowAction, repKit } from '@/components/admin/kit/club/RepKit';
import { GAME_DAY_WORDS } from '@/lib/game-day-words';
import { SCHEDULE_DAY_WORDS as SW } from '@/lib/schedule-words';
import FilterMenu, { FilterLine, pickedLabels, type FilterGroupDef } from '@/components/admin/tournament/FilterMenu';
import tb from '@/components/admin/tournament/AdminToolbar.module.css';
import { useToolbarSearch } from '@/components/admin/tournament/useToolbarSearch';
import { TEAM_RECORD_WORDS } from '@/lib/registration-words';
import { formatTime } from '@/lib/utils';
import { formatInOrgZone } from '@/lib/timezone';
import { useVisiblePoll } from '@/lib/hooks/useVisiblePoll';
import styles from './CheckInBoard.module.css';
import LoadingState from '@/components/shared/LoadingState';
import ViewPills from '@/components/shared/ViewPills';
import { buzzDone } from '@/lib/app-buzz';
import { sendSave } from '@/lib/volunteer-save';
import { gateMissed, type GateAct } from '@/lib/volunteer-words';

const FETCH: RequestInit = { credentials: 'same-origin' };

type RosterPlayer = { id?: string; name: string; jerseyNumber: string | null; dateOfBirth: string | null; position: string | null };
/** A new row in the roster editor. It gets its id as it is typed, so the same save arriving twice (a second press, or the browser
 *  sending again by itself when a connection drops) adds the player once. */
const blankPlayer = (): RosterPlayer => ({ id: globalThis.crypto?.randomUUID?.(), name: '', jerseyNumber: '', dateOfBirth: '', position: '' });
type CheckInStatus = 'not_arrived' | 'checked_in' | 'no_show';
type CheckInTeam = {
  id: string;
  name: string;
  divisionId: string;
  paymentStatus: 'pending' | 'paid';
  depositPaid: number | null;
  totalPaid: number | null;
  checkInStatus: CheckInStatus;
  checkedInAt: string | null;
  checkedInByName: string | null;
  rosterSubmittedAt: string | null;
  rosterConfirmedAt: string | null;
  paymentCollectedAt: string | null;
  checkInNotes: string | null;
  /** What the team still owes against its fee (the Teams screen's figure); null with no fee. */
  owed: number | null;
  /** The club's own team: it owes no entry fee, so the board shows "No fee" and no Mark paid. */
  ourTeam?: boolean;
  roster: RosterPlayer[];
};
type DivInfo = { id: string; name: string };

function formatMoney(v: number) {
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(v);
}
/** "9:58 a.m." — an instant's clock in the org's zone, in the house spelling (it used to print the
 *  device's own "9:58 AM", in the device's zone). */
function timeOf(iso: string | null) {
  if (!iso) return '';
  return formatTime(formatInOrgZone(iso, { hour: 'numeric', minute: '2-digit' }));
}

/** The clock on "Paid at …" only for a payment collected TODAY. A payment recorded for an earlier day carries a noon stamp
 *  (mig 345), which would read as if it were taken at the gate at 12:00 p.m. */
function paidTime(iso: string | null): string | null {
  if (!iso) return null;
  const day = (v: string) => formatInOrgZone(v, { year: 'numeric', month: '2-digit', day: '2-digit' });
  return day(iso) === day(new Date().toISOString()) ? timeOf(iso) : null;
}

const STATUS_META: Record<CheckInStatus, { label: string }> = {
  not_arrived: { label: 'Not arrived' },
  checked_in: { label: 'Checked in' },
  no_show: { label: 'No-show' },
};

/** The presses that show at once and are put back if they fail; every other one waits for the club's answer. */
const PAINTS_FIRST: ReadonlySet<GateAct> = new Set<GateAct>(['check_in', 'no_show', 'undo']);

/** A press that did not go through: which button, on which team, and the line that says so (`line` beside the button in the
 *  team's sheet, `banner` above the list). */
type GateMiss = { act: GateAct; teamId: string; line: string; banner: string };
type GateReply = { error?: string; refused?: boolean; paymentIds?: string[]; arrival?: Pick<CheckInTeam, 'checkInStatus' | 'checkedInAt' | 'checkedInByName'> };

/** What an action changes on its team (mirrors the server write). */
function patchFor(act: GateAct, now: string, extra?: Record<string, unknown>): Partial<CheckInTeam> {
  switch (act) {
    case 'check_in': return { checkInStatus: 'checked_in', checkedInAt: now };
    case 'no_show': return { checkInStatus: 'no_show', checkedInAt: null };
    case 'undo': return { checkInStatus: 'not_arrived', checkedInAt: null, checkedInByName: null };
    case 'mark_paid': return { paymentStatus: 'paid', paymentCollectedAt: now };
    case 'unmark_paid': {
      // J8-016: optimistic restore of what the caller captured. The undo removes the payment the board's own press
      // recorded, so what the team owes returns to what it owed before that press.
      const prior = extra?.prior as Partial<CheckInTeam> | undefined;
      return {
        paymentStatus: prior?.paymentStatus === 'paid' ? 'paid' : 'pending',
        paymentCollectedAt: typeof prior?.paymentCollectedAt === 'string' ? prior.paymentCollectedAt : null,
        ...(prior && 'owed' in prior ? { owed: prior.owed ?? null } : {}),
      };
    }
    case 'confirm_roster': return { rosterConfirmedAt: now };
    case 'save_gate_roster': {
      const players = (extra?.players as Array<{ id?: string; name?: string; jerseyNumber?: string; dateOfBirth?: string; position?: string }> | undefined) ?? [];
      const roster: RosterPlayer[] = players
        // The id stays, or a second save would remove a coach's player and add them back as the gate's.
        .map(p => ({ id: p.id, name: (p.name ?? '').trim(), jerseyNumber: p.jerseyNumber || null, dateOfBirth: p.dateOfBirth || null, position: p.position || null }))
        .filter(p => p.name.length > 0);
      return { roster, rosterSubmittedAt: now, rosterConfirmedAt: now };
    }
    default: return {};
  }
}

/** Is the team already where a press asked for it to be? Then a line saying "no answer yet" has had its answer. */
function reached(act: GateAct, team: CheckInTeam | undefined): boolean {
  switch (act) {
    case 'check_in': return team?.checkInStatus === 'checked_in';
    case 'no_show': return team?.checkInStatus === 'no_show';
    case 'undo': return team?.checkInStatus === 'not_arrived';
    case 'mark_paid': return team?.paymentStatus === 'paid';
    case 'unmark_paid': return !!team && team.paymentStatus !== 'paid';
    case 'confirm_roster': return !!team?.rosterConfirmedAt;
    default: return false; // a roster: the names in the editor are the only ones that know
  }
}

/** The team's roster fact, as the row says it. */
function rosterFact(team: CheckInTeam) {
  return team.rosterConfirmedAt ? `Roster ✓ ${team.roster.length}` : team.roster.length > 0 ? `Roster · ${team.roster.length}` : 'No roster';
}

/** A team that owes: not marked paid, with a fee it hasn't covered. */
const owes = (team: CheckInTeam) => team.paymentStatus !== 'paid' && (team.owed ?? 0) > 0;

/** The team's payment fact: what it owes in the amber of money owed, or a plain "Paid" — and nothing for a team
 *  with no fee that nobody marked paid (no amber "Unpaid" where nothing is owed, owner 2026-10-13). */
function paymentFact(team: CheckInTeam) {
  if (team.ourTeam) return <span>No fee</span>;
  if (team.paymentStatus === 'paid' || team.owed === 0) return <span>Paid</span>;
  if (owes(team)) return <span className={styles.owes}>{`Owes ${formatMoney(team.owed!)}`}</span>;
  return null;
}

/** Where the team is: in at a time, or a no-show; nothing while it has not arrived. The chip keeps its
 *  capitals ("IN") and the time sits beside it in the caption's ink — never inside a capitals style, where
 *  "8:59 a.m." read "8:59 A.M." (F61, Stage 6 — the clock ruling has no carve-out). */
function ArrivalChip({ team }: { team: CheckInTeam }) {
  if (team.checkInStatus === 'checked_in') {
    if (!team.checkedInAt) return <span className={styles.inChip}>{STATUS_META.checked_in.label}</span>;
    return (
      <span className={styles.arrival}>
        <span className={styles.inChip}>{GAME_DAY_WORDS.arrived}</span>
        <span className={styles.inTime}>{timeOf(team.checkedInAt)}</span>
      </span>
    );
  }
  if (team.checkInStatus === 'no_show') return <RepChip tone="bad">{STATUS_META.no_show.label}</RepChip>;
  return null;
}

/** The row's one worded action: Check in while the team has not arrived, Undo once it has (or no-showed). */
function ArrivalAction({ team, disabled, onCheckIn, onUndo }: {
  team: CheckInTeam;
  disabled: boolean;
  onCheckIn: (id: string) => void;
  onUndo: (id: string) => void;
}) {
  return team.checkInStatus === 'not_arrived' ? (
    <RowAction onClick={e => { e.stopPropagation(); onCheckIn(team.id); }} disabled={disabled} icon={<Check size={14} aria-hidden />}>
      {GAME_DAY_WORDS.checkIn}
    </RowAction>
  ) : (
    <RowAction
      quiet
      onClick={e => { e.stopPropagation(); onUndo(team.id); }}
      disabled={disabled}
      aria-label={`${GAME_DAY_WORDS.undo} — reset ${team.name} to not arrived`}
    >
      {GAME_DAY_WORDS.undo}
    </RowAction>
  );
}

type RowProps = {
  team: CheckInTeam;
  /** False where the event doesn't track payments: the row says nothing about money. */
  tracksPayments: boolean;
  locked: boolean;
  busy: boolean;
  onOpen: (id: string) => void;
  onCheckIn: (id: string) => void;
  onUndo: (id: string) => void;
};

/** A phone row (the frame's): the name, its facts, the action beside the chevron. Memoized: re-renders
 *  only when its own team object changes (the optimistic update gives only the acted-on team a new
 *  reference). */
const PhoneRow = memo(function PhoneRow({ team, tracksPayments, locked, busy, onOpen, onCheckIn, onUndo }: RowProps) {
  const arrived = team.checkInStatus !== 'not_arrived';
  const pay = tracksPayments ? paymentFact(team) : null;
  return (
    <ClubRow
      as="button"
      onClick={() => onOpen(team.id)}
      aria-haspopup="dialog"
      title={team.name}
      caption={
        <span className={styles.facts}>
          {arrived && <><ArrivalChip team={team} /><span aria-hidden> · </span></>}
          {rosterFact(team)}{pay && <> · {pay}</>}
        </span>
      }
      chevron
      beside={<ArrivalAction team={team} disabled={locked || busy} onCheckIn={onCheckIn} onUndo={onUndo} />}
    />
  );
});

/** A desk row (the table's): the name opens the team's sheet, as does the whole row. */
const DeskRow = memo(function DeskRow({ team, tracksPayments, locked, busy, onOpen, onCheckIn, onUndo }: RowProps) {
  return (
    <tr className={repKit.rowOpens} onClick={() => onOpen(team.id)}>
      <td>
        <button type="button" className={`${repKit.nameButton} ${repKit.nameLink} ${styles.deskName}`} aria-haspopup="dialog" onClick={e => { e.stopPropagation(); onOpen(team.id); }}>
          {team.name}
        </button>
      </td>
      <td className={repKit.dim}>{rosterFact(team)}</td>
      {tracksPayments && <td>{paymentFact(team) ?? <span className={repKit.dim}>—</span>}</td>}
      <td className={styles.actionCell}>
        <span className={styles.actionCellInner}>
          <ArrivalChip team={team} />
          <ArrivalAction team={team} disabled={locked || busy} onCheckIn={onCheckIn} onUndo={onUndo} />
        </span>
      </td>
      <td className={repKit.go}><span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span></td>
    </tr>
  );
});

export default function CheckInBoard({ orgSlug, tournamentId, locked, pinnedFilters = false }: {
  orgSlug: string;
  tournamentId: string;
  locked: boolean;
  /**
   * Host opt-in: the arrival bar rides the day-of shell's pinned bottom bar (phone only — above 640px
   * both boards draw the view pill in the toolbar instead). The gate volunteer's shell passes it; the
   * organizer's board, which carries the admin's own bottom nav, draws the bar inline at the top instead.
   */
  pinnedFilters?: boolean;
}) {
  const [teams, setTeams] = useState<CheckInTeam[]>([]);
  const [tracksPayments, setTracksPayments] = useState(true);
  const [divisions, setDivisions] = useState<DivInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // One per team: at a busy gate a second team's press must not take the first one's line away before it is read.
  const [misses, setMisses] = useState<ReadonlyMap<string, GateMiss>>(() => new Map());
  // WI-3: true when the last failure was a 401 (session lapsed) — drives a "sign back in" link
  // instead of a generic "Action failed." dead end. Works from both mount routes (gate + admin).
  const [authLost, setAuthLost] = useState(false);
  const [search, setSearch] = useState('');
  const searchField = useToolbarSearch({ value: search, onChange: setSearch, label: SW.search });
  const [divisionFilter, setDivisionFilter] = useState<string[]>([]); // empty = every division
  // Another event (the gate's picker, the admin's switcher) starts on every division: the old event's ticks would
  // hide every team, with no Filter to clear them when the new event has one division (/review 2026-10-17). Reset
  // while rendering — React's pattern for state that follows a prop.
  const [divisionsFor, setDivisionsFor] = useState(tournamentId);
  if (divisionsFor !== tournamentId) {
    setDivisionsFor(tournamentId);
    setDivisionFilter([]);
  }
  const [statusFilter, setStatusFilter] = useState<'all' | CheckInStatus>('all');
  const [sheetId, setSheetId] = useState<string | null>(null);
  // Every team with a press still out: a second team's quick answer must not free the first one's buttons.
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(() => new Set());

  const orgParam = orgSlug ? `&orgSlug=${encodeURIComponent(orgSlug)}` : '';

  const pathname = usePathname();
  // next= returns the volunteer to the same check-in surface after re-auth (works from the gate
  // route and the admin route alike, since it reads the live pathname).
  const signInHref = `/auth/login?next=${encodeURIComponent(pathname || `/${orgSlug}/check-in`)}`;

  // WI-3: one place to raise the session-lapsed banner (load + action both hit it on a 401).
  const markAuthLost = useCallback(() => {
    setAuthLost(true);
    setMisses(new Map());
    setError('Signed out — sign back in to continue check-in.');
  }, []);

  // Only the newest read may paint: a refresh already in flight when a volunteer taps Check in (`action`
  // bumps this) or overtaken by a newer read would otherwise put the team back to "not arrived".
  const loadSeqRef = useRef(0);
  /** Reads started, apart from presses: one that began during a press may predate what the press changed. */
  const readsRef = useRef(0);
  /** The tournament whose divisions are on screen — a refresh skips them once they are. */
  const divisionsForRef = useRef<string | null>(null);
  /** Presses that got no answer, as `action:team`: they may have landed, so a retry with no signal can't say they didn't. */
  const unansweredRef = useRef(new Map<string, { act: GateAct; teamId: string }>());
  const loadBoard = useCallback(async (silent = false) => {
    if (!tournamentId) return;
    const seq = ++loadSeqRef.current;
    readsRef.current++;
    const current = () => seq === loadSeqRef.current;
    if (!silent) setLoading(true);
    // A silent revert-reload after an action failure must NOT wipe the failure message that's
    // already on screen — only a fresh (non-silent) load starts clean.
    if (!silent) { setError(null); setMisses(new Map()); setAuthLost(false); }
    try {
      const tid = encodeURIComponent(tournamentId);
      // The divisions don't change on game day: once they are on screen, a silent read (the refresh, a
      // revert) takes the board only.
      const withDivisions = !silent || divisionsForRef.current !== tournamentId;
      const [boardRes, divRes] = await Promise.all([
        fetch(`/api/admin/check-in?tournamentId=${tid}${orgParam}`, FETCH),
        withDivisions ? fetch(`/api/admin/divisions?tournamentId=${tid}${orgParam}`, FETCH) : null,
      ]);
      if (boardRes.status === 401) {
        markAuthLost();
        return;
      }
      if (!boardRes.ok) throw new Error((await boardRes.json().catch(() => ({})))?.error || 'Could not load check-in.');
      const board = await boardRes.json();
      const divs = divRes?.ok ? await divRes.json() : [];
      if (!current()) return;
      const read: CheckInTeam[] = board.teams ?? [];
      setTeams(read);
      // The board now shows what landed: a press left without an answer has one once its team is where it asked for it to be.
      const landed = (act: GateAct, teamId: string) => reached(act, read.find(t => t.id === teamId));
      for (const [key, p] of unansweredRef.current) if (landed(p.act, p.teamId)) unansweredRef.current.delete(key);
      setMisses(prev => new Map([...prev].filter(([, m]) => !landed(m.act, m.teamId))));
      setTracksPayments(board.tracksPayments !== false);
      if (divRes) {
        divisionsForRef.current = tournamentId;
        setDivisions((Array.isArray(divs) ? divs : []).map((d: { id: string; name: string }) => ({ id: d.id, name: d.name })));
      }
    } catch (e) {
      // A failed background refresh keeps the board as it is; the next tick tries again.
      if (!silent && current()) setError(e instanceof Error ? e.message : 'Could not load check-in.');
    } finally {
      // The read that paints ends the loading line (a silent one too, when it overtook the first read).
      if (current()) setLoading(false);
    }
  }, [tournamentId, orgParam, markAuthLost]);

  useEffect(() => { void loadBoard(); }, [loadBoard]);
  // What an answer arriving later reads: the board on screen now, never the one that was there at the press.
  const nowRef = useRef({ teams, loadBoard, tournamentId });
  useEffect(() => { nowRef.current = { teams, loadBoard, tournamentId }; });

  // G6 · game day stays current: a second gate volunteer's check-in reaches this board within 30 s,
  // with no reload — while the page is visible, and never while a team's sheet is open or an action
  // is in flight (a refresh would move the team the volunteer has in hand).
  useVisiblePoll(() => { void loadBoard(true); }, {
    enabled: Boolean(tournamentId),
    paused: sheetId !== null || busyIds.size > 0,
  });

  const divMap = useMemo(() => new Map(divisions.map(d => [d.id, d])), [divisions]);

  // One press (One app C7-A). Only the changed team gets a new object, so memoized rows for every other team skip
  // re-rendering — and that object is how a failed press knows nothing newer has painted the team: it puts the team back
  // only while the one it painted is still there. Undefined = it did not go through (the line says why).
  const action = useCallback(async (act: GateAct, teamId: string, extra?: Record<string, unknown>): Promise<{ paymentIds?: string[] } | undefined> => {
    const before = nowRef.current.teams.find(t => t.id === teamId);
    if (!tournamentId || !before) return undefined;
    const key = `${act}:${teamId}`;
    const patch = patchFor(act, new Date().toISOString(), extra);
    loadSeqRef.current++; // a read already in flight predates this change — it must not paint over it
    const reads = readsRef.current;
    setBusyIds(prev => new Set(prev).add(teamId));
    setMisses(prev => { const next = new Map(prev); next.delete(teamId); return next; });
    const painted = PAINTS_FIRST.has(act) ? { ...before, ...patch } : null;
    if (painted) setTeams(prev => prev.map(t => (t.id === teamId ? painted : t)));

    const sent = await sendSave<GateReply>(`/api/admin/check-in?tournamentId=${encodeURIComponent(tournamentId)}${orgParam}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
      body: JSON.stringify({ action: act, teamId, ...extra }),
    });
    setBusyIds(prev => { const next = new Set(prev); next.delete(teamId); return next; });
    // Another event is on screen now: this answer has nothing to paint there.
    if (nowRef.current.tournamentId !== tournamentId) return undefined;

    const answer = 'answer' in sent ? sent.answer : null;
    if (answer?.ok) {
      const { arrival, paymentIds } = answer.body;
      unansweredRef.current.delete(key);
      // A read started since may predate this change: read once more. Otherwise the answer is all the board needs.
      if (readsRef.current !== reads) void nowRef.current.loadBoard(true);
      setTeams(prev => prev.map(t => (t.id === teamId ? { ...t, ...patch, ...arrival } : t)));
      // A press that worked proves the session recovered: any "signed out" or failure line goes.
      setError(null);
      setAuthLost(false);
      buzzDone(); // the store app's light buzz: it took effect (One app C2-C)
      return { paymentIds };
    }

    if (painted) setTeams(prev => prev.map(t => (t === painted ? before : t)));
    const missed = (line: string, banner: string) => setMisses(prev => new Map(prev).set(teamId, { act, teamId, line, banner }));
    if (answer?.status === 401) markAuthLost(); // WI-3: recoverable — the sign-in link
    else if (answer && (answer.status < 500 || answer.body.refused) && answer.body.error) {
      missed(answer.body.error, answer.body.error);
    } else {
      // No answer, or a failure that may have come after the write: never said as "not done".
      const why = 'miss' in sent ? sent.miss : 'noAnswer';
      const after = unansweredRef.current.has(key);
      if (why === 'noAnswer') unansweredRef.current.set(key, { act, teamId });
      missed(gateMissed(why, act, { after }), gateMissed(why, act, { team: before.name, after }));
    }
    void nowRef.current.loadBoard(true); // and the club's own answer, when there is a signal (the line stays)
    return undefined;
  }, [tournamentId, orgParam, markAuthLost]);

  const openTeam = useCallback((id: string) => setSheetId(id), []);
  const quickCheckIn = useCallback((id: string) => { void action('check_in', id); }, [action]);
  const quickUndo = useCallback((id: string) => { void action('undo', id); }, [action]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teams.filter(t =>
      (divisionFilter.length === 0 || divisionFilter.includes(t.divisionId)) &&
      (statusFilter === 'all' || t.checkInStatus === statusFilter) &&
      (!q || t.name.toLowerCase().includes(q)),
    );
  }, [teams, search, divisionFilter, statusFilter]);

  const grouped = useMemo(() => {
    const m = new Map<string, CheckInTeam[]>();
    for (const t of filtered) {
      const list = m.get(t.divisionId) ?? [];
      list.push(t); m.set(t.divisionId, list);
    }
    return Array.from(m.entries()).sort((a, b) => (divMap.get(a[0])?.name ?? '').localeCompare(divMap.get(b[0])?.name ?? ''));
  }, [filtered, divMap]);

  // Every team's arrival in one division, whatever the filter — the band's "2 of 6 in".
  const inByDivision = useMemo(() => {
    const m = new Map<string, { in: number; total: number }>();
    for (const t of teams) {
      const c = m.get(t.divisionId) ?? { in: 0, total: 0 };
      c.total++;
      if (t.checkInStatus === 'checked_in') c.in++;
      m.set(t.divisionId, c);
    }
    return m;
  }, [teams]);

  const sheetTeam = sheetId ? teams.find(t => t.id === sheetId) ?? null : null;
  /** The open sheet says its own team's line beside the button. */
  const missedElsewhere = [...misses.values()].filter(m => m.teamId !== sheetId);

  // The arrival buckets, each with how many teams it holds — the phone's bar leads on the count, because it is
  // where the numbers live (the count tiles are gone). Built once for both faces (the phone's bar, the desk's pills).
  const arrivalViews = (['all', 'not_arrived', 'checked_in', 'no_show'] as const).map(id => ({
    id,
    label: id === 'all' ? 'All' : STATUS_META[id].label,
    count: id === 'all' ? teams.length : teams.filter(t => t.checkInStatus === id).length,
  }));
  const bandCount = (divId: string) => {
    const c = inByDivision.get(divId);
    return c ? `${c.in} of ${c.total} in` : '';
  };
  const rowProps = (t: CheckInTeam): RowProps => ({
    team: t,
    tracksPayments,
    locked,
    busy: busyIds.has(t.id),
    onOpen: openTeam,
    onCheckIn: quickCheckIn,
    onUndo: quickUndo,
  });

  // The Filter: the division, ticks (several at once), counted over what the bucket and search leave.
  const divisionCounts = new Map<string, number>();
  const query = search.trim().toLowerCase();
  for (const t of teams) {
    if ((statusFilter === 'all' || t.checkInStatus === statusFilter) && (!query || t.name.toLowerCase().includes(query))) {
      divisionCounts.set(t.divisionId, (divisionCounts.get(t.divisionId) ?? 0) + 1);
    }
  }
  const filterGroups: FilterGroupDef[] = [{
    key: 'division', label: SW.groups.division, selected: divisionFilter,
    onToggle: k => setDivisionFilter(prev => (prev.includes(k) ? prev.filter(x => x !== k) : [...prev, k])),
    options: divisions.length > 1 ? divisions.map(d => ({ key: d.id, label: d.name, count: divisionCounts.get(d.id) ?? 0 })) : [],
  }];
  const hasFilter = filterGroups.some(g => g.options.length > 0);

  return (
    <>
      {/* The tournament admin's one toolbar line (2026-10-17, as Results): the buckets hold the left as the lens;
          Search and Filter (the division) sit on the right — the shared field and menu, so the three game-day
          screens' search is one size. A desk draws the buckets as the one view pill (Rule 6); a phone draws the
          day-of bar instead, on its own row (four buckets and two squares do not fit 360) with the squares the
          next, at the right — on the gate's phone the bar is pinned to the foot. The board decides which face shows
          (`phoneBar`, the toolbar's own `deskFilters`); the bar never does, since the Scorekeeper wears it too. */}
      <div className={`${tb.toolbar} ${styles.toolbar}`}>
        <DayOfFilterBar label="Arrival filter" inline={!pinnedFilters} className={styles.phoneBar}>
          {arrivalViews.map(v => (
            <DayOfFilterButton
              key={v.id}
              label={v.label}
              count={v.count}
              active={statusFilter === v.id}
              onClick={() => setStatusFilter(v.id)}
            />
          ))}
        </DayOfFilterBar>
        <div className={tb.deskFilters}>
          <ViewPills label="Arrival filter" views={arrivalViews} value={statusFilter} onChange={setStatusFilter} />
        </div>
        <span className={styles.spacer} aria-hidden />
        <div className={tb.deskFilters}>{searchField.field}</div>
        {searchField.toggle}
        {hasFilter && (
          <FilterMenu
            groups={filterGroups}
            label={SW.filter}
            onLabel={SW.filtersOn}
            resetLabel={SW.resetFilters}
            onReset={() => setDivisionFilter([])}
            align="end"
          />
        )}
      </div>
      {searchField.row}
      <FilterLine picks={pickedLabels(filterGroups)} label={SW.filter} />

      {(error || missedElsewhere.length > 0) && (
        <div className={styles.errorBanner} role="alert">
          <div>{error ?? missedElsewhere.map(m => <div key={m.teamId}>{m.banner}</div>)}</div>
          {authLost && <a href={signInHref} className={styles.errorAction}>Sign in</a>}
        </div>
      )}
      {loading && <LoadingState label="Loading check-in…" />}

      {!loading && filtered.length === 0 && (
        <div className={styles.empty}>
          {teams.length === 0 ? 'No teams to check in yet. Teams appear here once an admin accepts their registration.' : 'No teams match these filters.'}
        </div>
      )}

      {!loading && grouped.length > 0 && (
        <>
          {/* Phone: one frame, the divisions as band rows, the action beside each chevron. */}
          <div className={repKit.phoneOnly}>
            <ClubRowFrame>
              {grouped.map(([divId, divTeams]) => (
                <ClubRowList key={divId} inset label={divMap.get(divId)?.name ?? 'Division'}>
                  <ClubRowBand count={bandCount(divId)}>{divMap.get(divId)?.name ?? 'Division'}</ClubRowBand>
                  {divTeams.map(t => <PhoneRow key={t.id} {...rowProps(t)} />)}
                </ClubRowList>
              ))}
            </ClubRowFrame>
          </div>
          {/* Desk: a table (a gate reads roster and payment down the column), the divisions as band rows. */}
          <div className={`${repKit.deskOnly} ${repKit.tableFrame}`}>
            <table className={repKit.table}>
              <thead>
                <tr>
                  <th scope="col">Team</th>
                  <th scope="col">Roster</th>
                  {tracksPayments && <th scope="col">Payment</th>}
                  <th scope="col"><span className="sr-only">Arrival</span></th>
                  <th scope="col" className={repKit.go}><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {grouped.map(([divId, divTeams]) => [
                  <tr key={`band-${divId}`} className={repKit.band}>
                    <td colSpan={tracksPayments ? 5 : 4}>
                      {divMap.get(divId)?.name ?? 'Division'} <span className={repKit.rowBandCount}>{bandCount(divId)}</span>
                    </td>
                  </tr>,
                  ...divTeams.map(t => <DeskRow key={t.id} {...rowProps(t)} />),
                ])}
              </tbody>
            </table>
          </div>
        </>
      )}

      {sheetTeam && (
        <CheckInSheet
          team={sheetTeam}
          tracksPayments={tracksPayments}
          divisionName={divMap.get(sheetTeam.divisionId)?.name ?? ''}
          locked={locked}
          busy={busyIds.has(sheetTeam.id)}
          miss={misses.get(sheetTeam.id) ?? null}
          signedOut={authLost ? { line: error ?? '', href: signInHref } : null}
          onAction={action}
          onClose={() => setSheetId(null)}
        />
      )}
    </>
  );
}

// ── detail / roster sheet ───────────────────────────────────────────────────
function CheckInSheet({ team, tracksPayments, divisionName, locked, busy, miss, signedOut, onAction, onClose }: {
  team: CheckInTeam;
  /** False where the event doesn't track payments: the sheet has no Payment section. */
  tracksPayments: boolean;
  divisionName: string;
  locked: boolean;
  busy: boolean;
  /** The last press on this team, when it did not go through: its line sits beside the button. */
  miss: GateMiss | null;
  /** The session ended: said in here too, with the way back in (the board's own line is behind the sheet). */
  signedOut: { line: string; href: string } | null;
  onAction: (act: GateAct, teamId: string, extra?: Record<string, unknown>) => Promise<{ paymentIds?: string[] } | undefined>;
  onClose: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [rows, setRows] = useState<RosterPlayer[]>(() => team.roster.length > 0 ? team.roster : []);
  // J8-016: capture the team's payment state the moment "Mark paid" is tapped, and keep the id of the payment that press
  // recorded, so "Un-pay" removes exactly that payment and restores what the team owed (even after a refetch).
  const [paidSnapshot, setPaidSnapshot] = useState<Partial<CheckInTeam> | null>(null);
  const [paidIds, setPaidIds] = useState<string[]>([]);
  // The press that waits for the club's answer says so on its own button.
  const [pressed, setPressed] = useState<GateAct | null>(null);
  const press = (act: GateAct, extra?: Record<string, unknown>) => { setPressed(act); return onAction(act, team.id, extra); };
  const saving = (act: GateAct) => busy && pressed === act;

  async function handleMarkPaid() {
    setPaidSnapshot({
      paymentStatus: team.paymentStatus,
      paymentCollectedAt: team.paymentCollectedAt,
      owed: team.owed,
    });
    const result = await press('mark_paid');
    // A second press records nothing and returns no id: the first press's id is the one the undo needs.
    if (result?.paymentIds?.length) setPaidIds(result.paymentIds);
  }
  function handleUnmarkPaid() {
    void press('unmark_paid', { prior: paidSnapshot ?? {}, paymentIds: paidIds });
  }

  function setRow(i: number, patch: Partial<RosterPlayer>) {
    setRows(prev => prev.map((r, idx) => idx === i ? { ...r, ...patch } : r));
  }
  function addRow() { setRows(prev => [...prev, blankPlayer()]); }
  function removeRow(i: number) { setRows(prev => prev.filter((_, idx) => idx !== i)); }

  async function saveRoster() {
    // J8-010: send each row's id so the server updates existing players in place (preserving coach
    // provenance) and deletes only removed rows, instead of wiping + re-inserting the whole roster.
    const saved = await press('save_gate_roster', { players: rows.map(r => ({ id: r.id, name: r.name, jerseyNumber: r.jerseyNumber, dateOfBirth: r.dateOfBirth, position: r.position })) });
    // Only once the club has it: a save that failed keeps the editor open with every name typed (One app C7-A).
    if (saved) setEditing(false);
  }

  /** The line for a press that didn't go through, beside the buttons it could have been. */
  const missLine = (...acts: GateAct[]) => (miss && acts.includes(miss.act)
    ? <p className={styles.missLine} role="alert">{miss.line}</p>
    : null);

  // The record head's one context line (Stage 6 V3, A29): the division and where the team is, in the
  // buckets' own words — the status said once (its eyebrow and a "CHECKED IN" chip said it twice).
  const where = team.checkInStatus === 'checked_in'
    ? GAME_DAY_WORDS.checkedInAt(team.checkedInAt ? timeOf(team.checkedInAt) : null, team.checkedInByName)
    : STATUS_META[team.checkInStatus].label;

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={team.name}
      subtitle={GAME_DAY_WORDS.sheetContext(divisionName, where)}
      footer={
        <>
        {missLine('check_in', 'no_show', 'undo')}
        {signedOut && (
          <p className={styles.missLine} role="alert">{signedOut.line} <a href={signedOut.href}>Sign in</a></p>
        )}
        <div className={styles.sheetFooter}>
          {team.checkInStatus === 'not_arrived' ? (
            <>
              <button type="button" className={styles.noShowBtn} disabled={locked || busy} onClick={() => onAction('no_show', team.id)}>
                <UserX size={16} aria-hidden /> No-show
              </button>
              <button type="button" className={styles.bigCheckIn} disabled={locked || busy} onClick={() => onAction('check_in', team.id)}>
                <UserCheck size={18} aria-hidden /> Check in
              </button>
            </>
          ) : (
            <button type="button" className={styles.undoBtn} disabled={locked || busy} onClick={() => onAction('undo', team.id)}>
              <RotateCcw size={15} aria-hidden /> Reset to not arrived
            </button>
          )}
        </div>
        </>
      }
    >
      {/* Payment: what is owed in the amber of money owed, then the action as the white button at 44px
          (it was an amber-tinted 35px box). Mark unpaid is J8-016's reversal, in the Teams record's word. */}
      {tracksPayments && <div className={styles.sheetSection}>
        <span className={styles.sheetLabel}>Payment</span>
        {team.ourTeam ? (
          <div className={styles.sheetLine}>{paymentFact(team)}</div>
        ) : team.paymentStatus === 'paid' ? (
          <div className={styles.sheetLine}>
            <span><Check size={15} aria-hidden className={styles.paidMark} /> {GAME_DAY_WORDS.paidAt(paidTime(team.paymentCollectedAt))}</span>
            <button type="button" className={`btn btn-outline ${styles.sheetAction}`} disabled={locked || busy} onClick={handleUnmarkPaid}>
              {saving('unmark_paid') ? 'Saving…' : TEAM_RECORD_WORDS.markUnpaid}
            </button>
          </div>
        ) : (
          <div className={styles.sheetLine}>
            {paymentFact(team)}
            {/* A fee its payments already cover reads "Paid" — there is nothing left to mark. */}
            {team.owed !== 0 && (
              <button type="button" className={`btn btn-outline ${styles.sheetAction}`} disabled={locked || busy} onClick={handleMarkPaid}>
                {saving('mark_paid') ? 'Saving…' : TEAM_RECORD_WORDS.markPaid(owes(team) ? formatMoney(team.owed!) : null)}
              </button>
            )}
          </div>
        )}
        {missLine('mark_paid', 'unmark_paid')}
      </div>}

      <div className={styles.sheetSection}>
        <span className={styles.sheetLabel}>Roster</span>

        {!editing && team.roster.length > 0 && (
          <>
            <ul className={styles.rosterList}>
              {team.roster.map((p, i) => (
                <li key={p.id ?? i} className={styles.rosterItem}>
                  <span className={styles.rosterNum}>{p.jerseyNumber || '—'}</span>
                  <span className={styles.rosterName}>{p.name}</span>
                  {p.dateOfBirth && <span className={styles.rosterDob}>{p.dateOfBirth}</span>}
                </li>
              ))}
            </ul>
            <div className={styles.rosterActions}>
              {!team.rosterConfirmedAt && (
                <button type="button" className={styles.confirmBtn} disabled={locked || busy} onClick={() => press('confirm_roster')}>
                  <Check size={15} aria-hidden /> {saving('confirm_roster') ? 'Saving…' : 'Confirm roster'}
                </button>
              )}
              {team.rosterConfirmedAt && <span className={styles.rosterConfirmed}><Check size={14} aria-hidden /> Confirmed</span>}
              <button type="button" className={styles.editRosterBtn} disabled={locked} onClick={() => { setRows(team.roster); setEditing(true); }}>Edit</button>
            </div>
            {missLine('confirm_roster')}
          </>
        )}

        {/* J8-011: a real button (no tinted panel — they are retired), the white action at 44px. */}
        {!editing && team.roster.length === 0 && (
          <div className={styles.sheetLine}>
            <span>{GAME_DAY_WORDS.noRosterYet}</span>
            <button type="button" className={`btn btn-outline ${styles.sheetAction}`} disabled={locked} onClick={() => { setRows([blankPlayer()]); setEditing(true); }}>
              <Plus size={15} aria-hidden /> {GAME_DAY_WORDS.addRoster}
            </button>
          </div>
        )}

        {editing && (
          <div className={styles.rosterEditor}>
            {rows.map((r, i) => (
              <div key={i} className={styles.editRow}>
                <input className={styles.numInput} inputMode="numeric" placeholder="#" value={r.jerseyNumber ?? ''} onChange={e => setRow(i, { jerseyNumber: e.target.value })} />
                <input className={styles.nameInput} placeholder="Player name" value={r.name} onChange={e => setRow(i, { name: e.target.value })} />
                <button type="button" className={styles.removeRow} onClick={() => removeRow(i)} aria-label="Remove player"><Trash2 size={14} /></button>
              </div>
            ))}
            <button type="button" className={styles.addRowBtn} onClick={addRow}><Plus size={14} aria-hidden /> Add player</button>
            {missLine('save_gate_roster')}
            <div className={styles.editorActions}>
              <button type="button" className={styles.cancelEdit} disabled={busy} onClick={() => setEditing(false)}>Cancel</button>
              <button type="button" className={styles.saveRoster} disabled={busy} onClick={saveRoster}>{saving('save_gate_roster') ? 'Saving…' : 'Save roster'}</button>
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
