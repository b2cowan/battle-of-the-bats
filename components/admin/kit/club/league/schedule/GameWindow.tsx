'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Ban, CalendarPlus, CalendarX2, RotateCcw } from 'lucide-react';
import KitDialog from '../../KitDialog';
import ck from '../../ClubKit.module.css';
import { NoticePill, RecordAction, RecordDelete, RepChip, repKit } from '../../RepKit';
import WhereField, { WhereLine } from '@/components/venue/WhereField';
import { AddVenueWindow } from '../../VenueLibraryWindows';
import DateInput from '@/components/shared/DateInput';
import TimeInput from '@/components/shared/TimeInput';
import { endFollowingStart } from '@/lib/date-field';
import { ADD_START_TIME, type AddDefaults } from '@/lib/league-add-defaults';
import { formatInOrgZone, orgDayKey, utcToZonedInputs } from '@/lib/timezone';
import { formatTime, formatTimeRange } from '@/lib/utils';
import { fieldNounFor } from '@/lib/sports';
import { whereWords } from '@/lib/club-calendar-view';
import { permitLine } from '@/lib/permit-words';
import { EMPTY_WHERE, clubVenueOptions, pickClubVenue, whereLibraryBody, whereOfLibraryRow, type WhereValue } from '@/lib/where-field';
import {
  GAME_WINDOW_WORDS as W, SEASON_PUBLIC_WORDS, asksScores, gameStateWords, gameWindowDoors, scoresToSave, type SeasonBooking, type SeasonGameSlot,
} from '@/lib/league-season-calendar';
import { OPEN_TIMES_WORDS as OW, openTimeRows, openTimesEmpty, type OpenTimeRow } from '@/lib/league-open-times';
import OpenTimesList, { type OpenTimePlace } from './OpenTimesList';
import { CHANGES_TO_SEND_WORDS, SCHEDULE_PUBLIC_WORDS, coachesMissedLine } from '@/lib/league-schedule-words';
import { SCORE_WORDS as SW, clubScoreLines, scoreTagChip, type GameScoreRecord } from '@/lib/league-coach-scores';
import type { ClubVenueOption, LeagueGame, LeagueTeam } from '@/lib/types';
import VenueName from '../../VenueName';
import { SeePermitDoor, useLeagueLine } from './useLeagueLine';
import s from '../time/LeagueTime.module.css';
import pt from '../time/PracticeTime.module.css';
import g from './GameWindow.module.css';

/**
 * A GAME'S WINDOW, READ FIRST (9d-2a step 4, frame b4; plan HOUSE_LEAGUE_STAGE9_PLAN.md §0h). One window for every view
 * a game opens from — List, Week, Month and Needs a new date — and for Add › A game.
 *
 * ⚖ A RECORD READS FIRST AND EDITS WHOLE (owner 2026-10-01): When · Where · Home · Away · Notes, and the pencil turns the
 * whole record into its form, ✓ in the same spot. A reader (the registrar, anyone on a finished season) gets the facts and
 * nothing else: no pencil, no doors, no foot.
 * ⚖ ✓ SAVES; NOTHING SAVES AS YOU TYPE. A change families can see is held until ✓ (the ruled exception to "edit
 * autosaves", 2026-10-09); the league's own refusal also needs the whole when and where before it can answer. On a
 * published division (9d-2b) the ✓ saves to the league's screen and the change waits in Changes to send — the form says
 * so; on a draft it says nobody is told. The save sends only what changed, so a score on a game that
 * already clashes is a record, never a move the route re-checks (its own rule, which the old form's every-field save broke).
 * ⚖ THE STATUS DROPDOWN IS GONE: a state is a door at the end of the body (`gameWindowDoors`). Postpone and Cancel ask
 * first, in the window, "Keep it" against the act — never "Cancel", which would read as the opposite. A postponed game
 * reads "Was {its date}" and offers "Give it a new date": the same form, whose ✓ puts it back on and then reads "Moved ·
 * Was {date}" (9d2·10, 9d2b·D). A cancelled game is put back on (9d2a·E). A score is the pencil's, asked once it started.
 * ⚖ DELETE BEFORE PUBLISHING, CANCEL AFTER (9d2·9, `gameWindowDoors`). On a published division Postpone and Cancel ask
 * once and offer both ways (f5): with the other changes, or this one now. Home and away read as facts on a published game.
 * ⚖ EVERY PRESS CARRIES WHAT THE WINDOW SAW (`seen`): a game changed since it opened is refused, not written over.
 * Where a game may go is the server's (`placeGame`, 9d2b·B): a league admin's move off the division's game time is said
 * once, in red under Venue with the button greyed (`useLeagueLine`, owner 2026-12-01); the save still refuses one that
 * slips past, as the form's error.
 * ⚖ WHO ENTERED THE SCORE (9e-3, COPY §8.1): a coach's score reads "Coach entered" or "Reported" with who and when
 * (and the note), and whoever runs the season has Keep {7–4} and Correct the score (owner 2026-11-03: Keep on both). The
 * pencil's ✓ with no change on such a score is a Keep too. Correct is the pencil: its save stamps "Corrected by".
 * ⚖ THE PERMIT LINE (step 7, frame i) reads in the record and lives under Where in the form, each with "See the permit",
 * which the page opens raised over this window (the window waits underneath). A reader sees neither: the season's read
 * carries no permit answer for them.
 */
type Mode = 'read' | 'edit' | 'redate' | 'postpone' | 'cancel' | 'delete';

interface Draft {
  homeTeamId: string;
  awayTeamId: string;
  date: string;
  time: string;
  endTime: string;
  where: WhereValue;
  homeScore: string;
  awayScore: string;
  notes: string;
}

function draftOf(game: LeagueGame | null, teams: readonly LeagueTeam[], venues: ClubVenueOption[], add?: AddDefaults): Draft {
  if (!game) {
    return {
      homeTeamId: teams[0]?.id ?? '', awayTeamId: teams[1]?.id ?? '', date: add?.date ?? '', time: add?.startTime ?? ADD_START_TIME, endTime: add?.endTime ?? '',
      where: EMPTY_WHERE, homeScore: '', awayScore: '', notes: '',
    };
  }
  const start = game.scheduledAt ? utcToZonedInputs(game.scheduledAt) : null;
  return {
    homeTeamId: game.homeTeamId, awayTeamId: game.awayTeamId,
    date: start?.date ?? '', time: start?.time ?? '', endTime: game.endsAt ? utcToZonedInputs(game.endsAt).time : '',
    where: whereOfLibraryRow(game, venues),
    homeScore: game.homeScore != null ? String(game.homeScore) : '', awayScore: game.awayScore != null ? String(game.awayScore) : '',
    notes: game.notes ?? '',
  };
}

/** "Thu, Jun 17, 2027 · 6:00–7:30 p.m." */
function whenWords(game: LeagueGame): string | null {
  if (!game.scheduledAt) return null;
  const start = utcToZonedInputs(game.scheduledAt);
  return `${formatInOrgZone(game.scheduledAt, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })} · ${formatTimeRange(start.time, game.endsAt ? utcToZonedInputs(game.endsAt).time : null)}`;
}

/** What the window needs to list its division's open times (the page's season read). */
export interface GameOpenTimes {
  slots: readonly SeasonGameSlot[];
  /** The season's games (a team's other games that day, and which slots are held). */
  games: readonly LeagueGame[];
  /** The season's read of the slots failed (S5·5). */
  failed: boolean;
  /** An owner or admin may type any date, time and place. */
  placeAnywhere: boolean;
  place: (venueId: string, facilityId: string | null) => OpenTimePlace;
  /** When the season was read: a slot that has begun by then is not open. */
  nowMs: number;
  /** A division's game length (Stage 8, S8·GL1), fitted to its time; null = the whole slot. The open times are cut to it,
   *  and Add game's end follows it. */
  gameMinutesOf: (divisionId: string) => number | null;
  /** Try again: the page reads the season again. */
  onRetry: () => Promise<unknown>;
  /** "+ Give U10 more time": House league's time on the division. It takes this window's place and brings it back with
   *  what was typed (`resume`) when it closes, as Practice time and Generate come back. */
  onGiveTime?: (divisionId: string, resume: GameResume) => void;
}

/** A form as it was left to give the division more time: its mode, what was typed, and what it was typed over. */
export interface GameResume { mode: 'edit' | 'redate'; draft: Draft; seed: Draft }

/** The codes of a save refused for where or when it lands (S5·1: the list opens by itself): off game time, a slot taken
 *  first (mig 570), or a booking it would share a diamond with. */
const PLACEMENT_REFUSALS: readonly string[] = ['outside_time', 'club_time', 'taken', 'clash'];

type WriteReply = { warnings?: string[]; sent?: { families: number; reached: number; failed: number; others: number; coachesMissed?: number } | null; sendFailed?: string };
/** A write's answer: what it saved, or that it failed — with the refusal's words when it was about where the game lands. */
type Wrote = { ok: true; data: WriteReply } | { ok: false; placement: string | null };

export default function GameWindow({ game, score = null, booking, divisionId, divisionName, published, teams, venues, sport, api, orgQuery, checkPath, orgSlug, canRun, opensToRedate, openTimes = null, resume = null, addDefaults, onSeePermit, onChanged, onCreated, onDeleted, onVenueAdded, onClose }: {
  /** The game, or null for Add › A game. */
  game: LeagueGame | null;
  /** What Add starts filled in with (`addBookingDefaults`); its `openOn` is also where an empty date's calendar opens. */
  addDefaults?: AddDefaults;
  /** Who entered its score (9e-3); null: no score, or a club score from before the record. */
  score?: GameScoreRecord | null;
  /** The game as the views draw it: its place's words and "Time from" (`gameSlotOf`). */
  booking: SeasonBooking | null;
  /** The division a new game goes into (an existing one keeps its own). */
  divisionId: string;
  divisionName: string;
  /** The game's division's schedule is published (9d-2b): changes wait to be sent, Delete becomes Cancel. */
  published: boolean;
  /** The game's division's teams. */
  teams: readonly LeagueTeam[];
  venues: ClubVenueOption[];
  sport: string | null | undefined;
  /** `/api/admin/house-league/seasons/{id}/schedule`, and the org's `?orgSlug=`. */
  api: string;
  orgQuery: string;
  checkPath: string;
  orgSlug: string;
  /** Runs the season (owner, admin, league admin on a live season). */
  canRun: boolean;
  /** Schedule health's "Give it a new date" lands on the new-date form itself, not on the record to click through — and,
   *  for a game that is on, on the pencil's form with the open times showing (S5·4). */
  opensToRedate?: boolean;
  /** The division's open times (Scheduling end to end Stage 5), on a plan with the club's schedule; null hides the list. */
  openTimes?: GameOpenTimes | null;
  /** Coming back from giving the division more time: the form as it was left. */
  resume?: GameResume | null;
  /** "See the permit": the page opens the permit's window over this one. */
  onSeePermit: (permitId: string) => void;
  /** A venue added from the Where list (Club seats Stage 1, ask 9): the page reads the library again. */
  onVenueAdded?: () => void;
  /** A write landed: the page reads the season again (awaited, so the window reads what was saved). */
  onChanged: () => Promise<unknown>;
  /** Add's Create: the window closes; the league's warning, if any, is the page's to say. */
  onCreated: (warning: string | null) => void;
  onDeleted: () => void;
  onClose: () => void;
}) {
  // S5·4: Schedule health's "Give it a new date" opens the new-date form on a postponed game, and the pencil's form with
  // the open times showing on a game that is on (outside the permit, or with no date).
  const [mode, setMode] = useState<Mode>(() => {
    if (resume) return resume.mode;
    if (!game) return 'edit';
    if (!opensToRedate || !canRun) return 'read';
    const d = gameWindowDoors(game.status, published);
    return d.giveDate ? 'redate' : d.pencil ? 'edit' : 'read';
  });
  /** The open times, behind their door in the pencil's form and Add game (S5·1, S5·2); always open in Give it a new date. */
  const [timesOpen, setTimesOpen] = useState(!!opensToRedate || !!resume);
  const [draft, setDraft] = useState<Draft>(() => resume?.draft ?? draftOf(game, teams, venues, addDefaults));
  const [seed, setSeed] = useState<Draft>(() => resume?.seed ?? draft);
  /** The start as it was before the box was emptied: the end still follows it (Add fills the end in, so an end left
   *  behind a new, later start would save a game running into the next day). */
  const clearedStart = useRef('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  /** The sentence that names a coach still to tell: it stays until it is closed. */
  const [stays, setStays] = useState<string | null>(null);
  const [addingVenue, setAddingVenue] = useState(false);
  // A venue added here is offered at once (the page's library re-read lands later, and a failed one must not lose it).
  const [addedVenues, setAddedVenues] = useState<ClubVenueOption[]>([]);
  const whereVenues = addedVenues.length ? [...venues.filter(v => !addedVenues.some(a => a.id === v.id)), ...addedVenues] : venues;
  /** "Has the game started?" is asked of the moment the window opened (a render stays pure). */
  const [openedAt] = useState(() => Date.now());
  /** f5: how many families the game's two teams reach, read when a published game's Postpone or Cancel is asked. */
  const [reach, setReach] = useState<number | null>(null);

  const creating = !game;
  const editing = mode === 'edit' || mode === 'redate';
  const doors = game ? gameWindowDoors(game.status, published) : null;
  const team = (id: string) => teams.find(t => t.id === id)?.name ?? '';
  const name = game ? W.title(team(game.homeTeamId) || W.home, team(game.awayTeamId) || W.away) : W.addTitle;
  const scored = !!game && asksScores(game, openedAt);
  const scores = scored ? scoresToSave(draft.homeScore, draft.awayScore) : null;
  /** Something typed that closing would lose (the window asks first). */
  const dirty = editing && JSON.stringify(draft) !== JSON.stringify(seed);
  const held = editing && scored && !scores ? W.bothScores : null;
  const scoreSays = game ? clubScoreLines(game, score, { home: team(game.homeTeamId) || W.home, away: team(game.awayTeamId) || W.away }) : null;

  // The league's line under Venue (Club Tier Stage 6a), checked only while the form is open: a postponed game given a new
  // date holds a slot again, so it is checked as one.
  // Asked only of a booking that is being placed or moved: a score or a note on a game that already shares its place is
  // recorded, not moved, so an old clash never holds the ✓ (the route skips its own re-check the same way).
  const placing = creating || mode === 'redate' || draft.date !== seed.date || draft.time !== seed.time || draft.endTime !== seed.endTime
    || JSON.stringify(draft.where) !== JSON.stringify(seed.where);
  /** Add game and the pencil's form: the open times show in Give it a new date, or once their door is pressed. */
  const timesShowing = mode === 'redate' || timesOpen;
  const { refused, placingSaid, line, checking, lineIsCurrent, opensTimes } = useLeagueLine({
    checkPath, sport, where: draft.where, venues, kind: 'game',
    occurrence: editing && placing ? { date: draft.date, startTime: draft.time, endTime: draft.endTime } : null,
    excludeGameId: game?.id ?? null, divisionId: game?.divisionId ?? divisionId,
    onSeePermit,
    // Stage 6 (drawing tab 6, note 3): the placing line's door to the division's open times, where the window has them.
    openTimesDoor: openTimes && !timesShowing ? { label: OW.door(divisionName), onOpen: () => setTimesOpen(true) } : null,
  });
  /** A re-date has to be given a date and a time: a game put back on with neither is still waiting for one. */
  const undated = mode === 'redate' && (!draft.date || !draft.time);
  /** The ✓ waits while the line is refused or still being checked, or while a started game is missing a score. */
  const blocked = refused || checking || !!held || undated;

  const asking = !!game && published && (mode === 'postpone' || mode === 'cancel');
  useEffect(() => {
    if (!asking || !game) return;
    let live = true;
    const sep = orgQuery ? '&' : '?';
    fetch(`${api}/changes${orgQuery}${sep}divisionId=${encodeURIComponent(game.divisionId)}&gameId=${encodeURIComponent(game.id)}`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (live && typeof d?.families === 'number') setReach(d.families); })
      .catch(() => {});
    return () => { live = false; };
  }, [asking, game, api, orgQuery]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => { setDraft(d => ({ ...d, [k]: v })); setError(null); };

  // ── The division's open times (Scheduling end to end Stage 5) ── the game's own division (a calendar click does not
  // change the picked one); in Add game the rows read the Home and Away picked (S5·2).
  const gameDivision = game?.divisionId ?? divisionId;
  const timeRows = useMemo(() => (openTimes ? openTimeRows({
    slots: openTimes.slots, games: openTimes.games, divisionId: gameDivision, gameId: game?.id ?? null,
    homeTeamId: draft.homeTeamId, awayTeamId: draft.awayTeamId, nowMs: openTimes.nowMs, gameMinutes: openTimes.gameMinutesOf(gameDivision),
    nameOf: (v, f) => { const p = openTimes.place(v, f); return p.field ?? p.park; },
  }) : []), [openTimes, gameDivision, game?.id, draft.homeTeamId, draft.awayTeamId]);
  const timesEmpty = useMemo(() => (openTimes ? openTimesEmpty({
    rows: timeRows, slots: openTimes.slots, games: openTimes.games, divisionId: gameDivision, gameId: game?.id ?? null, nowMs: openTimes.nowMs,
    gameMinutes: openTimes.gameMinutesOf(gameDivision),
  }) : null), [openTimes, timeRows, gameDivision, game?.id]);
  /** The row the fields hold: its day, start, end and field (any side of it). */
  const { date: pickDate, time: pickTime, endTime: pickEnd } = draft;
  const { source: pickSource, orgVenueId: pickVenue, orgVenueFacilityId: pickFacility } = draft.where;
  const pickedRow = useMemo(() => timeRows.find(r => {
    const at = utcToZonedInputs(r.startsAt);
    return at.date === pickDate && at.time === pickTime && (!r.endsAt || utcToZonedInputs(r.endsAt).time === pickEnd)
      && pickSource === 'club' && pickVenue === r.venueId && (pickFacility ?? null) === r.facilityId;
  })?.key ?? null, [timeRows, pickDate, pickTime, pickEnd, pickSource, pickVenue, pickFacility]);
  /** Picking a row fills the date, the start and end times and Where (screen G); nothing saves until ✓. */
  const pickRow = (r: OpenTimeRow) => {
    const at = utcToZonedInputs(r.startsAt);
    setDraft(d => ({
      ...d, date: at.date, time: at.time, endTime: r.endsAt ? utcToZonedInputs(r.endsAt).time : d.endTime,
      where: whereOfLibraryRow({ orgVenueId: r.venueId, orgVenueFacilityId: r.facilityId, location: null }, venues),
    }));
    setError(null);
  };
  const openForm = (next: 'edit' | 'redate') => {
    const d = draftOf(game, teams, venues);
    setDraft(d); setSeed(d); setError(null); setWarning(null); setTimesOpen(false); setMode(next);
  };

  /** One write; its error is said in the window, which stays where it was. */
  async function write(method: 'POST' | 'PATCH' | 'DELETE', body?: Record<string, unknown>, suffix = ''): Promise<Wrote> {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`${api}${game ? `/${game.id}` : ''}${suffix}${orgQuery}`, {
        method, ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
      });
      const data = await res.json().catch(() => ({}));
      // A game someone else already deleted is what Delete asked for.
      if (!res.ok && !(method === 'DELETE' && res.status === 404)) {
        const said: string = data.error ?? 'Couldn’t save. Try again.';
        setError(said);
        // S5·1: a refusal about where or when the game lands opens the division's open times, so it can be answered here;
        // a slot taken first (mig 570) reads the season again, so the list no longer offers it.
        const placement = res.status === 409 && PLACEMENT_REFUSALS.includes(data.code);
        if (placement) {
          setTimesOpen(true);
          if (data.code === 'taken') await onChanged();
        }
        // The game changed under the window (someone else saved first): read the season again so the record behind this
        // error is the new one and the next press carries what is true now — it was the same stale press every time.
        if (res.status === 409 && data.code === 'changed') { await onChanged(); setMode('read'); }
        return { ok: false, placement: placement ? said : null };
      }
      return { ok: true, data: data as WriteReply };
    } catch {
      setError('The connection dropped. Check it and try again.');
      return { ok: false, placement: null };
    } finally {
      setSaving(false);
    }
  }

  /** What the form sends: only what changed (a re-date always puts the game back on). */
  function changes(): Record<string, unknown> {
    // What the window saw (the stale press): the server refuses a game that changed since.
    const out: Record<string, unknown> = game ? { seen: { status: game.status, updatedAt: game.updatedAt } } : {};
    if (creating || draft.homeTeamId !== seed.homeTeamId || draft.awayTeamId !== seed.awayTeamId) {
      out.homeTeamId = draft.homeTeamId; out.awayTeamId = draft.awayTeamId;
    }
    if (creating || mode === 'redate' || draft.date !== seed.date || draft.time !== seed.time || draft.endTime !== seed.endTime) {
      out.scheduledDate = draft.date || undefined; out.scheduledTime = draft.time || undefined; out.endTime = draft.endTime || null;
    }
    if (creating || JSON.stringify(draft.where) !== JSON.stringify(seed.where)) Object.assign(out, whereLibraryBody(draft.where));
    if (creating || draft.notes !== seed.notes) out.notes = draft.notes.trim() || null;
    if (scores && (draft.homeScore !== seed.homeScore || draft.awayScore !== seed.awayScore)) Object.assign(out, scores);
    if (creating) { out.status = 'scheduled'; out.divisionId = divisionId; }
    if (mode === 'redate') out.status = 'scheduled';
    return out;
  }

  async function save() {
    if (blocked || saving) return;
    // ✓ on an unchanged form is Done — except a re-date, whose ✓ puts the game back on even on its old date. On a coach's
    // score nobody has looked at, Done is a Keep (9e-3: ✓ with no change marks it checked).
    if (!creating && !dirty && mode !== 'redate') {
      if (canRun && scoreSays?.tag && !(await keep())) return;
      setMode('read');
      return;
    }
    if (!(await lineIsCurrent())) return;
    const wrote = await write(creating ? 'POST' : 'PATCH', changes());
    if (!wrote.ok) return;
    const { data } = wrote;
    const first = Array.isArray(data.warnings) && data.warnings.length ? data.warnings[0] : null;
    if (creating) { onCreated(first); return; }
    // Busy until the season is read again: a second press in that gap would carry the old `seen` and be refused.
    setSaving(true);
    try { await onChanged(); } finally { setSaving(false); }
    setWarning(first);
    setMode('read');
  }

  /** Postpone, Cancel, Put it back on — with what the window saw; `sendNow` is f5's "tell families now". */
  async function act(status: 'postponed' | 'cancelled' | 'scheduled', sendNow = false) {
    if (saving) return;
    if (!game) return;
    const wrote = await write('PATCH', { status, seen: { status: game.status, updatedAt: game.updatedAt }, ...(sendNow ? { sendNow } : {}) });
    if (!wrote.ok) {
      // ⚖ S5·4: Put it back on refused for where it lands opens the new-date form with the refusal and the open times; its
      // ✓ puts the game back on at the time picked, in one change.
      if (status === 'scheduled' && wrote.placement) {
        openForm('redate');
        setError(wrote.placement);
        return;
      }
      // A question that failed goes back to the record, where its error is said.
      setMode('read');
      return;
    }
    const { data } = wrote;
    setSaving(true);
    try { await onChanged(); } finally { setSaving(false); }
    setMode('read');
    if (status === 'scheduled') setSaid(W.putBackSaid);
    else if (data.sent) {
      const { families, reached, failed, others, coachesMissed } = data.sent;
      const line = `${failed > 0 ? CHANGES_TO_SEND_WORDS.sentNowPartly(reached, families, failed, others) : W.sentNow(families, others)}${coachesMissedLine(coachesMissed ?? 0)}`;
      setSaid(line);
      setStays(coachesMissed ? line : null);
    }
    // Saved, and its send didn't go: said where it stays (an error persists; it waits in Changes to send).
    else if (data.sendFailed) setError(data.sendFailed);
  }

  /** Keep {7–4}: the coach's score, checked as it is (9e-3). True when it landed. */
  async function keep(): Promise<boolean> {
    if (!game || saving) return false;
    if (!(await write('POST', { seen: game.updatedAt }, '/keep')).ok) return false;
    setSaving(true);
    try { await onChanged(); } finally { setSaving(false); }
    setSaid(SW.keptToast);
    return true;
  }

  async function remove() {
    if (!(await write('DELETE')).ok) { setMode('read'); return; }
    onDeleted();
  }

  // ── The questions: a level inside the window, "Keep it" against the act ─────────────────────────────────────
  if (game && (mode === 'postpone' || mode === 'cancel' || mode === 'delete')) {
    const scoredGame = game.status === 'completed' && game.homeScore != null && game.awayScore != null;
    const q = mode === 'postpone' ? { title: W.postponeAsk(name), says: W.postponeSays(published), yes: W.postpone, cls: 'btn btn-lime', go: () => void act('postponed') }
      : mode === 'cancel' ? { title: W.cancelAsk(name), says: W.cancelSays, yes: W.cancel, cls: 'btn btn-danger', go: () => void act('cancelled') }
      : { title: W.deleteAsk(name), says: W.deleteSays(scoredGame), yes: W.deleteYes, cls: 'btn btn-danger', go: () => void remove() };
    // ⚖ f5 on a published division: the one question offers both — held with the rest, or this game now (and only it).
    const urgent = published && mode !== 'delete';
    const status = mode === 'postpone' ? 'postponed' as const : 'cancelled' as const;
    const where = booking ? whereWords(booking) : game.location ?? '';
    const at = game.scheduledAt
      ? [formatInOrgZone(game.scheduledAt, { weekday: 'short', month: 'short', day: 'numeric' }), formatTime(utcToZonedInputs(game.scheduledAt).time), where].filter(Boolean).join(' · ')
      : where;
    return (
      <KitDialog kind="form" size="medium" eyebrow={W.eyebrow(divisionName)} title={q.title} onClose={onClose} busy={saving}
        back={{ label: name, onBack: () => setMode('read') }} levelKey={mode}
        footer={urgent ? <>
          <button type="button" className="btn btn-outline" onClick={() => setMode('read')} disabled={saving}>{W.keep}</button>
          <button type="button" className="btn btn-outline" onClick={() => void act(status)} disabled={saving}>
            {mode === 'postpone' ? W.postponeLater : W.cancelLater}
          </button>
          <button type="button" className={q.cls} onClick={() => void act(status, true)} disabled={saving || reach == null}>
            {saving ? W.saving : mode === 'postpone' ? W.postponeNow : W.cancelNow}
          </button>
        </> : <>
          <button type="button" className="btn btn-outline" onClick={() => setMode('read')} disabled={saving}>{W.keep}</button>
          <button type="button" className={q.cls} onClick={q.go} disabled={saving}>{saving ? W.saving : q.yes}</button>
        </>}>
        {urgent && reach != null && <p>{W.urgentSays(at, team(game.homeTeamId) || W.home, team(game.awayTeamId) || W.away, reach)}</p>}
        <p>{q.says}</p>
      </KitDialog>
    );
  }

  const fact = (label: string, value: ReactNode) => <div><dt>{label}</dt><dd>{value}</dd></div>;
  // Said once (owner 2026-12-01): a placing refusal the line under Venue is already saying (Put it back on's, or a save
  // that went while the live check couldn't answer) is not repeated at the top.
  const errorLine = error && error !== placingSaid && <p className={repKit.formError} role="alert">{error}</p>;

  // ── Add › A game, and the pencil's form ─────────────────────────────────────────────────────────────────────
  if (editing) {
    const noun = fieldNounFor(sport);
    const inClub = venues.length > 0;
    const teamsFixed = published && !creating;
    const form = (
      <>
        {errorLine}
        <p className={ck.hint}>{published ? (creating ? W.addPublished : W.formPublished) : W.formDraft}</p>
        {teamsFixed && game ? (
          <>
            <dl className={s.facts}>
              {fact(W.home, team(game.homeTeamId))}
              {fact(W.away, team(game.awayTeamId))}
            </dl>
            <p className={ck.hint}>{W.teamsFixed}</p>
          </>
        ) : <div className={g.pair}>
          <label className={ck.field}>
            <span className={ck.label}>{W.homeTeam}</span>
            <select className={ck.select} value={draft.homeTeamId} onChange={e => set('homeTeamId', e.target.value)}>
              {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <label className={ck.field}>
            <span className={ck.label}>{W.awayTeam}</span>
            <select className={ck.select} value={draft.awayTeamId} onChange={e => set('awayTeamId', e.target.value)}>
              {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
        </div>}
        <div className={g.three}>
          <label className={ck.field}>
            <span className={ck.label}>{W.date}</span>
            <DateInput className={ck.input} value={draft.date} openOn={addDefaults?.openOn} onChange={v => set('date', v)} />
          </label>
          <label className={ck.field}>
            <span className={ck.label}>{W.time}</span>
            <TimeInput className={ck.input} value={draft.time} onChange={v => {
              const was = draft.time || clearedStart.current;
              clearedStart.current = v ? '' : was;
              setDraft(d => ({ ...d, time: v, endTime: v ? endFollowingStart(was, v, d.endTime) : d.endTime }));
              setError(null);
            }} />
          </label>
          <label className={ck.field}>
            <span className={ck.label}>{W.endTime}</span>
            <TimeInput className={ck.input} value={draft.endTime} onChange={v => set('endTime', v)} />
          </label>
        </div>
        {/* The Where block zeroes its own bottom margin (its lines sit 7px under the controls), so it takes the same step
            every other field here does — otherwise the permit line touches Notes. */}
        <div className={ck.field}>
        <WhereField
          idPrefix="hl-game"
          sport={sport}
          value={draft.where}
          onChange={w => set('where', w)}
          clubVenues={whereVenues}
          inClub={inClub || whereVenues.length > 0}
          // Library venues only on the club side (Club seats Stage 1, ask 16); adding one on the spot (ask 9).
          libraryOnly
          onAddVenue={() => setAddingVenue(true)}
          classes={{ field: ck.field, label: ck.label, input: ck.input, select: ck.select, hint: ck.hint }}
          line={line}
          footHint={!inClub ? (
            <p className={ck.hint}>
              <Link href={`/${orgSlug}/admin/permits/venues`}>Set up your {noun.toLowerCase()}s once</Link> to pick them from a list.
            </p>
          ) : null}
        />
        {addingVenue && (
          // org-slug-ok: the window joins `q` ("orgSlug=…") onto its endpoint.
          <AddVenueWindow q={orgQuery.replace(/^\?/, '')} raised onClose={() => setAddingVenue(false)}
            onAdded={v => {
              const option = clubVenueOptions([v])[0];
              if (option) { setAddedVenues(a => [...a.filter(x => x.id !== option.id), option]); set('where', pickClubVenue(option, null)); }
              setAddingVenue(false);
              onVenueAdded?.();
            }} />
        )}
        {/* S5·1, S5·2: open in Give it a new date; behind a text door in the pencil's form and Add game, which opens by
            itself when a save is refused. */}
        {openTimes && (timesShowing ? (
          <OpenTimesList divisionName={divisionName} rows={timeRows} empty={timesEmpty} failed={openTimes.failed}
            placeAnywhere={openTimes.placeAnywhere} picked={pickedRow} place={openTimes.place}
            teamName={team} onPick={pickRow} onRetry={openTimes.onRetry}
            onGiveTime={openTimes.onGiveTime ? () => openTimes.onGiveTime!(gameDivision, { mode: mode === 'redate' ? 'redate' : 'edit', draft, seed }) : undefined} />
        ) : opensTimes ? null : (
          <button type="button" className={`${ck.link} ${pt.door} ${g.tapDoor}`} onClick={() => setTimesOpen(true)}>{OW.door(divisionName)}</button>
        ))}
        </div>
        {scored && scoreSays?.tag === 'reported' && scoreSays.lines.map(l => <p key={l} className={ck.hint}>{l}</p>)}
        {scored && (
          <div className={g.pair}>
            <label className={ck.field}>
              <span className={ck.label}>{W.score(team(draft.homeTeamId) || W.home)}</span>
              <input type="number" min={0} inputMode="numeric" className={ck.input} value={draft.homeScore} onChange={e => set('homeScore', e.target.value)} />
            </label>
            <label className={ck.field}>
              <span className={ck.label}>{W.score(team(draft.awayTeamId) || W.away)}</span>
              <input type="number" min={0} inputMode="numeric" className={ck.input} value={draft.awayScore} onChange={e => set('awayScore', e.target.value)} />
            </label>
          </div>
        )}
        {held && <p className={ck.hint} role="status">{held}</p>}
        <label className={ck.field}>
          <span className={ck.label}>{W.notes}</span>
          <textarea className={ck.textarea} value={draft.notes} onChange={e => set('notes', e.target.value)} rows={2} />
        </label>
      </>
    );

    if (creating) {
      return (
        <KitDialog kind="form" size="medium" eyebrow={W.eyebrow(divisionName)} title={W.addTitle} onClose={onClose} busy={saving} dirty={dirty}
          footer={<>
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="button" className="btn btn-lime" onClick={() => void save()} disabled={saving || blocked}>
              {saving ? W.saving : W.create}
            </button>
          </>}>
          {form}
        </KitDialog>
      );
    }
    return (
      <KitDialog kind="form" size="medium" record eyebrow={W.eyebrow(divisionName)} title={name} onClose={onClose} busy={saving} dirty={dirty}
        levelKey={mode} edit={{ editing: true, label: W.edit, onToggle: () => void save(), disabled: saving || blocked }}>
        {form}
      </KitDialog>
    );
  }

  // ── The record, read ────────────────────────────────────────────────────────────────────────────────────────
  if (!game) return null; // unreachable: creating forces the form above
  const when = whenWords(game);
  const where = booking ? whereWords(booking) : game.location ?? '';
  // The venue's name opens its page at the game's week (Club seats Stage 1C, ruling 4); the facility words after it stay plain.
  const whereVenueId = booking?.where.venueId ?? game.orgVenueId;
  const whereVenue = booking?.where.venueName ?? venues.find(v => v.id === whereVenueId)?.name ?? '';
  // The whole venue name, never a prefix of a stored line that named a venue since renamed ("Lions" inside "Lions Park").
  const whereNode = whereVenueId && whereVenue && where.startsWith(whereVenue) && (where.length === whereVenue.length || where[whereVenue.length] === ' ')
    ? <><VenueName venueId={whereVenueId} name={whereVenue} day={booking?.day ?? (game.scheduledAt ? orgDayKey(game.scheduledAt) : null)} stopPropagation={false} />{where.slice(whereVenue.length)}</>
    : where;
  const timeFrom = canRun ? booking?.clubSchedule?.scheduleName ?? null : null;
  const state = gameStateWords(game);
  const permit = canRun ? booking?.permit ?? null : null;
  const movedFrom = game.status === 'scheduled' && game.movedFrom
    ? `${SCHEDULE_PUBLIC_WORDS.moved} · ${SCHEDULE_PUBLIC_WORDS.movedWas(formatInOrgZone(game.movedFrom, { weekday: 'short', month: 'short', day: 'numeric' }), formatTime(utcToZonedInputs(game.movedFrom).time))}`
    : null;
  return (
    <KitDialog kind="form" size="medium" record eyebrow={W.eyebrow(divisionName)} title={name} identity={state} onClose={onClose} busy={saving}
      levelKey="read" status={said ? <NoticePill inline key={said} message={said} stay={said === stays} onDone={() => setSaid(null)} /> : undefined}
      edit={canRun && doors?.pencil ? { editing: false, label: W.edit, onToggle: () => openForm('edit') } : undefined}>
      {errorLine}
      <dl className={s.facts}>
        {fact(W.when, when ? (game.status === 'postponed' ? SEASON_PUBLIC_WORDS.was(when) : movedFrom ? <>{when}<br /><span className={ck.hint}>{movedFrom}</span></> : when) : SEASON_PUBLIC_WORDS.dateToCome)}
        {where && fact(W.where, whereNode)}
        {fact(W.home, team(game.homeTeamId))}
        {fact(W.away, team(game.awayTeamId))}
        {timeFrom && fact(W.timeFrom, W.timeFromValue(timeFrom))}
        {game.notes ? fact(W.notes, game.notes) : !canRun && fact(W.notes, W.none)}
      </dl>
      {permit && <WhereLine tone="quiet" mark="clock" rest={permitLine(permit, sport)} door={<SeePermitDoor permitId={permit.permitId} onOpen={onSeePermit} />} />}
      {warning && <p className={ck.hint} role="status">{W.possibleClash(warning)}</p>}
      {scoreSays && scoreSays.lines.length > 0 && (
        <div className={g.score}>
          {scoreSays.tag && <RepChip tone={scoreTagChip(scoreSays.tag).tone}>{scoreTagChip(scoreSays.tag).label}</RepChip>}
          {scoreSays.lines.map(l => <p key={l} className={ck.hint}>{l}</p>)}
          {scoreSays.note && <p className={ck.hint}>{scoreSays.note}</p>}
          {canRun && scoreSays.keep && doors?.pencil && (
            <div className={g.scoreDoors}>
              <button type="button" className="btn btn-outline" onClick={() => void keep()} disabled={saving}>{scoreSays.keep}</button>
              <button type="button" className="btn btn-outline" onClick={() => openForm('edit')} disabled={saving}>{SW.correct}</button>
            </div>
          )}
        </div>
      )}
      {canRun && doors && (
        <div className={g.doors}>
          {doors.giveDate && <RecordAction icon={<CalendarPlus size={13} aria-hidden />} onClick={() => openForm('redate')} disabled={saving}>{W.giveDate}</RecordAction>}
          {doors.putBack && <RecordAction icon={<RotateCcw size={13} aria-hidden />} onClick={() => void act('scheduled')} disabled={saving}>{W.putBack}</RecordAction>}
          {doors.postpone && <RecordAction icon={<CalendarX2 size={13} aria-hidden />} onClick={() => setMode('postpone')} disabled={saving}>{W.postpone}</RecordAction>}
          {doors.cancel && <RecordAction icon={<Ban size={13} aria-hidden />} onClick={() => setMode('cancel')} disabled={saving}>{W.cancel}</RecordAction>}
          {doors.delete && <RecordDelete onClick={() => setMode('delete')} disabled={saving}>{W.deleteDoor}</RecordDelete>}
        </div>
      )}
    </KitDialog>
  );
}
