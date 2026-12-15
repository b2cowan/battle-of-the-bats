'use client';
/**
 * THE GAME WINDOW — Tournament admin redesign Stage 3, S2 (A35, A36), ruled 2026-10-09. A game opens THAT game.
 *
 * Before: a game had three ways in and none of them was the game — the row folded open into an edit form (a played
 * game's row did nothing), a separate Add Game window added, and an Edit Game window existed that nothing opened; the
 * score lived on another page (F74). Now ONE window — the kit's form window (KitDialog): full screen with ← on a
 * phone, 640 at a desk — opened from a row of the day, a timeline block or a bracket card, and from Add game to create.
 *
 *   READS FIRST: when and where (day, start, length by THE chain, the venue and its diamond); the score, whose ONE door
 *   opens Results' own editor in its place (one score editor in the product — owner 2026-10-19: in the window, never
 *   a trip to Results); the bracket slots it sits in, or its pool and Keep; who sees it. ONE PENCIL turns the whole
 *   game into its form and ✓ turns it back (owner, 1 October).
 *
 *   SAVING (24 September; S2): an unpublished game saves as it is edited. A PUBLISHED game holds a change to when or
 *   where until ✓, which asks once — its teams are told (the coaches portal keeps that save for the same reason). Its
 *   other fields save as they are edited. A red line holds the value: the tournament's own overlap is refused under
 *   the diamond before anything saves (A37), and ✓ stays in the form until it is fixed. A club booking is 6a's amber
 *   line, read from the save's own reply (`crossProgram`) — it warns, never refuses.
 *
 *   Venue + Diamond is the club's ONE field (Club Tier 6a, Ask 13), worn as built: the tournament's venues are its
 *   program venues, typed words its typed row (`lib/tournament-where.ts`).
 *
 * The window holds no data of its own beyond the form: the page reads, writes and decides who may.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Info } from 'lucide-react';
import KitDialog from '@/components/admin/kit/club/KitDialog';
import TimeInput from '@/components/shared/TimeInput';
import { Callout, NoticePill, RecordDelete, RepChip, SavePill } from '@/components/admin/kit/club/RepKit';
import { CheckChoice, RecordSection, screenParts } from '@/components/admin/tournament/ScreenParts';
import WhereField, { WhereLine } from '@/components/venue/WhereField';
import { useRecordAutosave } from '@/components/coaches/useRecordAutosave';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import type { Division, Game, PoolSlot, Team, Tournament, Venue } from '@/lib/types';
import { resolveGameTiming } from '@/lib/schedule-conflict';
import { bracketGameLabel, buildPlaceholderOptions, descendantBracketCodes } from '@/lib/playoff-bracket';
import { placeOfWhere, samePlace, tournamentSourceLine, tournamentVenueOptions } from '@/lib/tournament-where';
import { ClubTimeLine } from '@/components/venue/ClubTimeLine';
import type { ClubTimeLine as ClubTimeLineWords } from '@/lib/club-time-words';
import type { WhereValue } from '@/lib/where-field';
import {
  changesOf, emptyGameForm, formOfGame, lengthOfBox, startsInUrgentLane, whenWhereChanged, type GamePatch, type GameWindowForm,
} from '@/lib/game-window-form';
import { scheduleStateOf, type ScheduleState } from '@/lib/schedule-day';
import { sourceSide } from '@/lib/game-order';
import { lastPoolGameLine } from '@/lib/round-robin-end';
import type { OrderField, OrderWords } from '@/lib/game-order-words';
import { GAME_WINDOW_WORDS as G, SCHEDULE_DAY_WORDS as W, slotWords } from '@/lib/schedule-words';
import { scoreSubmissionSummary } from '@/lib/tournament-score-audit';
import type { ClashLine } from '@/lib/venue-clash-words';
import { formatShortWeekdayDate } from '@/lib/timezone';
import { STORE_APP_WORDS } from '@/lib/store-app-words';
import { useInStoreApp } from '@/lib/hooks/useInStoreApp';
import { formatTime } from '@/lib/utils';
import { fieldNounFor } from '@/lib/sports';
import { GameTeams, ScoreEditor, bandFor, feedNotesFor, type EditorActions } from '../../results/ResultsList';
import { useOverlapLine } from './useOverlapLine';
import gw from './GameWindow.module.css';

/** A save's reply: the club's amber line for this game, when it lands on another program's booking. */
/** The save's reply: the club's amber line (6a) and, its own field, the permit's quiet line (Club Tier Stage 10a, Ask 3 —
 *  the game is on a date off of a permit the club holds at that venue). Both come back from the games route's `crossProgram`. */
export type GameSaveReply = { crossLine: ClashLine | null; permitLine?: string | null };
/** What the window asks before the save (Scheduling simplicity pass, ruling 10): the form's day, start, place and length. */
export type GamePlaceAsk = { date: string; time: string; venueId: string | null; venueFacilityId: string | null; minutes: number };
/** Its answer: who is on the club's field then, and the club's-time line (a date off only). */
export type GameLiveCheck = { crossLine: ClashLine | null; timeLine: ClubTimeLineWords | null; readsPermits: boolean };

// ── The window ───────────────────────────────────────────────────────────────────────────────────────────────

export type GameStep = { name: string; onStep: () => void } | null;

export interface GameWindowContext {
  tournament: Tournament | null;
  divisions: Division[];
  teams: Team[];
  venues: Venue[];
  games: Game[];
  /** The event's days, for the Day dropdown. */
  days: string[];
  today: string;
  nowMs: number;
  orgSlug: string;
  /** The score editor's four writes (Results' own), and whether this person may finalize or change a final score. */
  scoreActions: EditorActions;
  canFinalize: boolean;
  canAlertFollowers: boolean;
  canBuildBracket: boolean;
  hasRoundRobinStage: boolean;
  hasPlayoffStage: boolean;
}

export default function GameWindow({
  game, ctx, canWrite, steps, onSave, checkPlace, onCreate, onClose, onCancelGame, onReinstate, onToggleKeep, onDelete,
  onEditBracket, loadSlots, createDefaults, askMove, notice, onNoticeDone, orderLine, orderRead, outOfOrder, reinstateRefusal,
  playoffTeamsPutIn,
}: {
  /** The game to read and edit, or null to create one (Add game). */
  game: Game | null;
  ctx: GameWindowContext;
  canWrite: boolean;
  steps?: { prev: GameStep; next: GameStep; position: string; positionWide: string };
  onSave: (gameId: string, patch: GamePatch) => Promise<GameSaveReply>;
  /** The lines before the save, asked as the form's day, start, place or length changes (absent = after the save only). */
  checkPlace?: (q: GamePlaceAsk) => Promise<GameLiveCheck | null>;
  onCreate: (form: GameWindowForm) => Promise<void>;
  onClose: () => void;
  onCancelGame: (g: Game) => void;
  onReinstate: (g: Game) => void;
  onToggleKeep: (g: Game, keep: boolean) => void;
  onDelete: (g: Game) => void;
  onEditBracket: (g: Game) => void;
  /** A division's pool slots (Add game's slot-based round robin). */
  loadSlots: (divisionId: string) => Promise<PoolSlot[]>;
  createDefaults: { divisionId: string; stage: 'pool' | 'playoff'; date: string };
  /** The published-game question (A36): resolves true to move. The page owns the window it asks in. */
  askMove: (g: Game, startsWithinHours: boolean) => Promise<boolean>;
  /** The page's notice after a move or a cancel (with Undo), shown in the window's corner while it is open. */
  notice?: { key: number; message: string; action?: { label: string; onAction: () => void } } | null;
  onNoticeDone?: () => void;
  /** The game-order rule on this form (Stage 9, tab 3): the red line, the field it goes under, and the save pill's
   *  held words, when the form's day, start, length or sides would put a game before one it waits for. The page
   *  judges it (`lib/game-order-words.ts`), the same judgement the server makes. `gameId` null = Add game. */
  orderLine?: (form: GameWindowForm, gameId: string | null, field: OrderField) => (OrderWords & { pill: string }) | null;
  /** The read view's line under When: what is out of order, from this game's own side (A5). */
  orderRead?: (g: Game) => OrderWords | null;
  /** The game wears "Out of order" (its subtitle carries the chip, as its row does). */
  outOfOrder?: boolean;
  /** Putting this cancelled game back was refused by the game-order rule: the line beside the button (tab 6). */
  reinstateRefusal?: OrderWords | null;
  /** This game's own cancel ended its round robin and a playoff game it filled is still to play (A2): the quiet line
   *  under Put it back. The page knows which press did it; the window only says it. */
  playoffTeamsPutIn?: boolean;
}) {
  const inApp = useInStoreApp();
  const creating = game === null;
  const noun = fieldNounFor(ctx.tournament?.sport);
  const venueOptions = useMemo(() => tournamentVenueOptions(ctx.venues), [ctx.venues]);

  // ── The form, re-seeded when the window steps to another game (or the game is re-read with nothing unsaved) ──
  const seed = useCallback(
    () => (game ? formOfGame(game, ctx.venues) : emptyGameForm(createDefaults.divisionId, createDefaults.stage, createDefaults.date)),
    [game, ctx.venues, createDefaults.divisionId, createDefaults.stage, createDefaults.date],
  );
  const [formFor, setFormFor] = useState<string>(game?.id ?? 'new');
  const [serverSig, setServerSig] = useState(() => JSON.stringify(seed()));
  const [form, setForm] = useState<GameWindowForm>(seed);
  const [saved, setSaved] = useState<GameWindowForm>(seed);
  const [editing, setEditing] = useState(creating);
  const [crossLine, setCrossLine] = useState<GameSaveReply['crossLine']>(null);
  const [permitNote, setPermitNote] = useState<string | null>(null);
  const [leaveError, setLeaveError] = useState('');
  const [creatingBusy, setCreatingBusy] = useState(false);
  const formRef = useRef(form);
  const savedRef = useRef(saved);
  const forRef = useRef(formFor);
  useEffect(() => { formRef.current = form; savedRef.current = saved; forRef.current = formFor; });

  const division = ctx.divisions.find(d => d.id === form.divisionId) ?? null;
  const published = !creating && division?.scheduleVisibility === 'published' && game?.status === 'scheduled';
  const isPlayoff = creating ? form.stage === 'playoff' : !!game?.isPlayoff;

  // ── The tournament's own overlap (A37), checked as the form changes — the rule every writer and the server read.
  // Refused on a known diamond; two matching TYPED names only warn (the field says a typed place isn't checked). ──
  // Read first, a game still to play says why its row wears "Tight turnover" or "Double-booked" (walk §294): the same
  // check on the SAVED time and place, in the read view's words.
  const state: ScheduleState | null = game ? scheduleStateOf(game, ctx.divisions, ctx.tournament, ctx.nowMs, ctx.today) : null;
  // A1: a played game whose team no longer matches the result that fed it says so, quietly, under its score.
  const feedNote = game?.isPlayoff ? feedNotesFor(ctx.games).get(game.id) : undefined;
  const checked = editing ? form : saved;
  const { refused: overlaps, line: overlapLine } = useOverlapLine({
    active: editing || (!creating && state === 'scheduled'), editing,
    id: game?.id ?? '__new__', status: game?.status ?? 'scheduled', date: checked.date, time: checked.time, where: checked.where,
    divisionId: checked.divisionId || null, durationMinutes: lengthOfBox(checked.durationMinutes),
    games: ctx.games, teams: ctx.teams, divisions: ctx.divisions, tournament: ctx.tournament, noun,
  });
  const movePending = !creating && whenWhereChanged(form, saved);
  // It holds only what THIS edit places — a new game, or a change of day, start, place or length — as the server
  // does. A game already sharing its diamond from before the rule still shows the red line (it is true) but never
  // traps ✓ while only its notes or teams change.
  const overlapRefused = overlaps && (creating || movePending || form.durationMinutes !== saved.durationMinutes);
  // The game-order rule (Stage 9, tab 3): judged on what this edit changes, the line under the field that is wrong
  // (day and start, length, or the sides); only a problem the edit CREATES (A2), as the server judges it.
  const sidesChanged = isPlayoff && (form.homePlaceholder !== saved.homePlaceholder || form.awayPlaceholder !== saved.awayPlaceholder);
  const orderField: OrderField | null = creating ? 'when'
    : form.date !== saved.date || form.time !== saved.time ? 'when'
      : form.durationMinutes !== saved.durationMinutes ? 'length'
        : sidesChanged ? 'sources' : null;
  const order = editing && canWrite && orderField && orderLine ? orderLine(form, game?.id ?? null, orderField) : null;
  // A red line holds what it speaks of. Out of order holds everything that places the game: day, start, place,
  // length and the sides, so nothing half-saves past the rule.
  const orderHeld = !!order;
  const refused = overlapRefused || orderHeld;
  // Day, start and place wait: for ✓'s question on a published game, and while the overlap refuses them.
  const holdWhenWhere = published || refused;

  // ── F107 (walk §294, 2026-10-12): a time box changes its value a part at a time — the hour, then the minutes, then
  // a.m. / p.m. — so a pause while typing "0800P" saved a half-typed 8:15 p.m. as a real move, then 8:00 p.m. as a
  // second; the notice's Undo put the game back at 8:15 p.m., never where it was. While the Start box has the focus
  // the day, start and place wait (the form still shows the overlap line as you type); leaving the box saves the one
  // move, and ✓, ×, Previous · Next send a held one through settleMove as before. ──
  const typingStart = useRef(false);

  // ── Autosave (an unpublished game; a published game's other fields) — ONE save at a time, Teams' record's chain ──
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const write = useCallback(() => {
    const id = game?.id;
    const run = chain.current.catch(() => {}).then(async () => {
      if (!id || forRef.current !== id) return;
      const f = formRef.current;
      const s = savedRef.current;
      const hold = holdWhenWhere || typingStart.current;
      // A refused overlap holds the length as well as the day, start and place: the server would refuse it too.
      const patch = changesOf(f, s, { whenWhere: !hold, playoff: isPlayoff, length: !refused, sources: !orderHeld });
      if (Object.keys(patch).length === 0) return;
      const reply = await onSave(id, patch);
      if (forRef.current !== id) return;
      // The SAVED game moves by what was sent; held fields keep their saved values.
      const next: GameWindowForm = {
        ...f,
        ...(hold ? { date: s.date, time: s.time, where: s.where } : {}),
        ...(refused ? { durationMinutes: s.durationMinutes } : {}),
        ...(orderHeld && isPlayoff ? {
          homeTeamId: s.homeTeamId, awayTeamId: s.awayTeamId, homePlaceholder: s.homePlaceholder, awayPlaceholder: s.awayPlaceholder,
        } : {}),
      };
      savedRef.current = next;
      setSaved(next);
      if ('date' in patch || 'venueId' in patch || 'time' in patch) { setCrossLine(reply.crossLine); setPermitNote(reply.permitLine ?? null); }
      setLeaveError('');
    });
    chain.current = run;
    return run;
  }, [game?.id, holdWhenWhere, refused, orderHeld, isPlayoff, onSave]);
  const sig = JSON.stringify(form);
  const { saving, dirty, saveError, touch, settle, handleSave } = useRecordAutosave({
    enabled: canWrite && !creating, loading: false, sig, blocked: null, write, failText: 'Couldn’t save',
  });

  const incoming = JSON.stringify(seed());
  const id = game?.id ?? 'new';
  if (id !== formFor || (!creating && incoming !== serverSig && !dirty && !saving && !movePending)) {
    // Stepped to another game, or this one was re-read with nothing unsaved: start from the server, reading.
    if (id !== formFor) { setEditing(creating); setCrossLine(null); setPermitNote(null); }
    setFormFor(id);
    setServerSig(incoming);
    setForm(seed());
    setSaved(seed());
    setLeaveError('');
    settle();
  }

  const set = (patch: Partial<GameWindowForm>) => { setForm(f => ({ ...f, ...patch })); setLeaveError(''); touch(); };

  /** Send what is unsaved (never a held move), then go. A failed save stays put, its reason in the save word. */
  const flushThen = async (go: () => void) => {
    if (!canWrite || creating) { go(); return; }
    try { await write(); setLeaveError(''); go(); } catch (e) { setLeaveError(e instanceof Error ? e.message : 'Couldn’t save'); }
  };

  /** A held move of a published game: ask once (A36), then send it — or put the saved day, start and place back. */
  const settleMove = async (): Promise<boolean> => {
    if (!game || !movePending) return true;
    if (refused) return false;
    const yes = published ? await askMove(game, startsInUrgentLane(form.date, form.time, Date.now())) : true;
    if (!yes) {
      const s = savedRef.current;
      setForm(f => ({ ...f, date: s.date, time: s.time, where: s.where }));
      return true;
    }
    try {
      // Through the window's one-save-at-a-time chain, after any autosave already sent (never beside it).
      const run = chain.current.catch(() => {}).then(async () => {
        const f = formRef.current;
        const patch = changesOf(f, savedRef.current, { whenWhere: true, playoff: isPlayoff });
        // ✓ or × straight from the Start box: its blur's save already sent the move (F107) — never send it twice,
        // nor an empty update.
        const reply = Object.keys(patch).length > 0 ? await onSave(game.id, patch) : null;
        const next = { ...f };
        savedRef.current = next;
        setSaved(next);
        if (reply) {
          setCrossLine(reply.crossLine);
          setPermitNote(reply.permitLine ?? null);
        }
      });
      chain.current = run;
      await run;
      return true;
    } catch (e) {
      setLeaveError(e instanceof Error ? e.message : 'Couldn’t save');
      return false;
    }
  };

  const toggleEdit = () => {
    if (!editing) { setEditing(true); return; }
    if (refused) return; // the red line holds the value: ✓ stays in the form until it is fixed (1 October)
    void flushThen(async () => {
      if (!(await settleMove())) return;
      if (JSON.stringify(formRef.current) !== JSON.stringify(savedRef.current) && !published) return;
      setEditing(false);
    });
  };
  const leave = (go: () => void) => {
    void flushThen(async () => {
      if (movePending && !refused && !(await settleMove())) return;
      go();
    });
  };

  // ── Create (Add game): Save asks, it never autosaves (24 September) ──
  const [slots, setSlots] = useState<PoolSlot[] | null>(null);
  const slotsFor = useRef('');
  useEffect(() => {
    if (!creating || form.stage !== 'pool' || !form.divisionId || slotsFor.current === form.divisionId) return;
    slotsFor.current = form.divisionId;
    let live = true;
    loadSlots(form.divisionId).then(list => { if (live) setSlots(list); }).catch(() => { if (live) setSlots([]); });
    return () => { live = false; };
  }, [creating, form.stage, form.divisionId, loadSlots]);
  const create = async () => {
    if (refused || creatingBusy || !form.divisionId) return;
    setCreatingBusy(true);
    setLeaveError('');
    try { await onCreate(formRef.current); } catch (e) { setLeaveError(e instanceof Error ? e.message : 'Couldn’t save'); } finally { setCreatingBusy(false); }
  };

  // ── What the window says ──
  const teamName = (tid?: string | null, ph?: string | null) => (tid && ctx.teams.find(t => t.id === tid)?.name) || slotWords(ph) || 'TBD';
  const divisionName = division?.name ?? '';
  const round = game?.isPlayoff && game.bracketCode ? bracketGameLabel(game.bracketCode) : W.stages.pool;
  const title = creating ? G.addGame : G.vs(teamName(game!.awayTeamId, game!.awayPlaceholder), teamName(game!.homeTeamId, game!.homePlaceholder));
  const chip = state && state !== 'final' && state !== 'scheduled' ? W.states[state] : null;
  const identity = creating ? undefined : (
    <span className={gw.head}>
      <span>{[divisionName, round].filter(Boolean).join(' · ')}</span>
      {chip && <RepChip tone={state === 'pendingReview' ? 'warn' : state === 'playingNow' ? 'good' : 'neutral'}>{chip}</RepChip>}
      {!chip && outOfOrder && !editing && <RepChip tone="bad">{W.conflicts.order}</RepChip>}
      {editing && !creating && <span>· editing</span>}
    </span>
  );

  // The length the game plays for, by THE chain (A39), and where the number comes from (said once, in the form).
  const timing = resolveGameTiming(division, ctx.tournament, lengthOfBox(saved.durationMinutes));
  const inheritedLen = resolveGameTiming(division, ctx.tournament, null).durationMinutes;
  const inheritedBy = typeof division?.settings?.game_duration_minutes === 'number' && division.settings.game_duration_minutes > 0 ? 'division' : 'event';
  const placeWords = (w: WhereValue) => {
    // A venue and its diamond of one name read once (Results' rule: 'Maple Field 1', never twice).
    if (w.source === 'club') return [w.location, w.fieldNumber !== w.location ? w.fieldNumber : ''].filter(Boolean).join(' · ');
    return w.location.trim() || G.noPlace;
  };

  // ── The lines under the field: the tournament's own refusal (red), a short gap (busy), the club's booking (amber) ──
  // The tournament's own line while editing; the club's amber line (from the last save's reply) while the place stands.
  // Read first, a game still to play shows both: its turnover or double-booking (walk §294), and the club's lines.
  // ⚖ Asked BEFORE the save (Scheduling simplicity pass, Session A, ruling 10): while the form is open, the club's lines are
  // the form's own — its day, start, place and length — read a moment after each change. An unpublished game autosaves
  // and a published one's move waits for its question, so this is what is said before either reaches the club.
  const { venueId: askVenue, venueFacilityId: askFacility } = placeOfWhere(form.where);
  const askMinutes = resolveGameTiming(division, ctx.tournament, lengthOfBox(form.durationMinutes)).durationMinutes;
  const asking = !!(editing && canWrite && checkPlace && askVenue && form.date && form.time);
  const askSig = asking ? [form.date, form.time, askVenue, askFacility ?? '', askMinutes].join('|') : '';
  const [live, setLive] = useState<{ sig: string; check: GameLiveCheck } | null>(null);
  // The page hands down a new `checkPlace` on every render (its minute clock, each autosave); read through a ref so only
  // a new ask re-asks, never a re-render (/review 2026-12-07).
  const checkPlaceRef = useRef(checkPlace);
  useEffect(() => { checkPlaceRef.current = checkPlace; }, [checkPlace]);
  useEffect(() => {
    const checkPlace = checkPlaceRef.current;
    if (!asking || !checkPlace || !askVenue) return;
    let on = true;
    const t = window.setTimeout(() => {
      void checkPlace({ date: form.date, time: form.time, venueId: askVenue, venueFacilityId: askFacility, minutes: askMinutes })
        .then(check => { if (on && check) setLive({ sig: askSig, check }); })
        .catch(() => {});
    }, 350);
    return () => { on = false; window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `askSig` is the ask: its five values, joined
  }, [askSig]);
  const liveNow = live && live.sig === askSig ? live.check : null;
  const liveLines: ReactNode = liveNow && (liveNow.crossLine || liveNow.timeLine) ? (
    <>
      {liveNow.crossLine && <WhereLine tone={liveNow.crossLine.tone} lead={liveNow.crossLine.lead} rest={liveNow.crossLine.rest} />}
      <ClubTimeLine line={liveNow.timeLine} permitHref={liveNow.readsPermits && ctx.orgSlug ? `/${ctx.orgSlug}/admin/permits` : null} />
    </>
  ) : null;
  // Until the live ask answers (or if it can't), the last save's lines stand while the place does, rather than a blank.
  const clubLines: ReactNode = liveNow ? liveLines : (crossLine || permitNote) && samePlace(form.where, saved.where) ? (
    <>
      {crossLine && <WhereLine tone={crossLine.tone} lead={crossLine.lead} rest={crossLine.rest} />}
      {permitNote && <WhereLine tone="quiet" mark="clock" rest={permitNote} />}
    </>
  ) : null;
  const line: ReactNode = editing ? (overlapLine ?? clubLines) : <>{overlapLine}{clubLines}</>;

  const playedOrWaiting = !!game && ['completed', 'submitted', 'forfeit'].includes(game.status);
  // A2 (option C): the one game whose cancel or delete ends its round robin says so under the doors row.
  const lastLine = canWrite ? lastPoolGameLine(game, {
    games: ctx.games, divisions: ctx.divisions, teams: ctx.teams, settings: ctx.tournament?.settings, canAlertFollowers: ctx.canAlertFollowers,
  }) : null;

  // ── The score, edited in place (owner 2026-10-19): Results' own editor opens in the Score section. It is tied to the
  // game AS READ — its score and state — so a save, a revert, another admin's finalize or a step to another game closes
  // it, and the window reads the new result. The pencil waits while it is open: one editor at a time. ──
  const scoreBand = game ? bandFor(game, ctx.divisions, ctx.tournament, ctx.nowMs, ctx.today) : null;
  const scoreSig = game ? [game.id, game.status, game.homeScore, game.awayScore].join(':') : '';
  const [scoringSig, setScoringSig] = useState<string | null>(null);
  // Forgotten the moment the game moves on (React's reset-while-rendering): a step to the next game and back, or a
  // revert followed by the same score finalized again, never reopens an editor nobody asked for (/review 2026-10-19).
  if (scoringSig !== null && scoringSig !== scoreSig) setScoringSig(null);
  const scoring = !!scoreBand && scoringSig === scoreSig;
  // A typed score is words typed: ×, Escape and the phone's Back ask before they drop it (One Window Q7).
  const [scoreEdited, setScoreEdited] = useState(false);

  // ── Read first ──
  // Out of order on open (Stage 9, A5): the line under When, in this game's own words. Shown, never locked (A2).
  const orderSaid = game && !editing && game.status === 'scheduled' ? orderRead?.(game) ?? null : null;
  const whenFact = <div><dt>{G.facts.when}</dt><dd>{saved.date ? `${formatShortWeekdayDate(saved.date)}${saved.time ? ` · ${formatTime(saved.time)}` : ''}` : G.noDate}</dd></div>;
  const restFacts = (
    <>
      <div><dt>{G.facts.length}</dt><dd>{G.minutes(timing.durationMinutes)}</dd></div>
      <div><dt>{G.facts.where}</dt><dd>{placeWords(saved.where)}</dd></div>
    </>
  );
  const readBody = game && (
    <>
      <RecordSection title={G.sections.whenWhere}>
        {orderSaid ? (
          <>
            <dl className={gw.facts}>{whenFact}</dl>
            <WhereLine tone="refuse" lead={orderSaid.lead} rest={orderSaid.rest} />
            <dl className={gw.facts}>{restFacts}</dl>
          </>
        ) : (
          <dl className={gw.facts}>{whenFact}{restFacts}</dl>
        )}
        {line && !editing && line}
      </RecordSection>

      <RecordSection title={G.sections.score}>
        {scoring && scoreBand ? (
          <ScoreEditor
            inWindow
            ctx={{ teams: ctx.teams, divisions: ctx.divisions, venues: ctx.venues, today: ctx.today }}
            g={game}
            band={scoreBand}
            canFinalize={ctx.canFinalize}
            actions={ctx.scoreActions}
            onClose={() => setScoringSig(null)}
            onEditedChange={setScoreEdited}
          />
        ) : state === 'cancelled' ? (
          <p className={gw.whoText}>{W.states.cancelled}</p>
        ) : state === 'final' || state === 'forfeit' || state === 'pendingReview' ? (
          <>
            {state !== 'final' && <RepChip tone={state === 'pendingReview' ? 'warn' : 'neutral'}>{W.states[state]}</RepChip>}
            <div className={gw.scoreTeams}><GameTeams teams={ctx.teams} g={game} scored /></div>
            {feedNote && <p className={gw.audit}>{feedNote}</p>}
            {state === 'pendingReview' && (
              <p className={gw.audit}>{scoreSubmissionSummary({ source: game.scoreSubmissionSource, email: game.scoreSubmittedByEmail, submittedAt: game.scoreSubmittedAt })}</p>
            )}
          </>
        ) : (
          <dl className={gw.facts}>
            <div>
              <dt>{game.time ? (state === 'scheduled' ? G.score.startsAt(formatTime(game.time)) : G.score.startedAt(formatTime(game.time))) : G.noDate}</dt>
              <dd>{state === 'scheduled' ? G.score.notPlayed : G.score.notScored}</dd>
            </div>
          </dl>
        )}
        {state !== 'cancelled' && scoreBand && !scoring && (
          <button type="button" className={gw.door} onClick={() => leave(() => setScoringSig(scoreSig))}>
            {state === 'final' || state === 'forfeit' ? G.doors.edit : state === 'pendingReview' ? G.doors.review : G.doors.enter}
            <span aria-hidden>›</span>
          </button>
        )}
      </RecordSection>

      {game.isPlayoff ? (
        <RecordSection title={G.sections.bracket}>
          <dl className={gw.facts}>
            {[game.awayPlaceholder, game.homePlaceholder].map((ph, i) => {
              const tid = i === 0 ? game.awayTeamId : game.homeTeamId;
              const named = tid ? ctx.teams.find(t => t.id === tid)?.name : null;
              return ph ? <div key={i}><dt>{slotWords(ph)}</dt><dd>{named ?? G.undecided}</dd></div> : null;
            })}
          </dl>
          {canWrite && ctx.canBuildBracket && (
            <button type="button" className={gw.door} onClick={() => leave(() => onEditBracket(game))}>
              {G.doors.bracket}<span aria-hidden>›</span>
            </button>
          )}
        </RecordSection>
      ) : game.status === 'scheduled' && canWrite ? (
        <RecordSection title={G.sections.roundRobin}>
          <CheckChoice checked={!!game.generatorLocked} onChange={keep => onToggleKeep(game, keep)} title={G.keep} caption={G.keepCaption} />
        </RecordSection>
      ) : null}

      <RecordSection title={G.sections.whoSees}>
        <p className={gw.whoText}>
          {division?.scheduleVisibility !== 'published' ? G.whoSees.unpublished(divisionName)
            // A played game is never announced; a cancelled one only when it is put back on.
            : playedOrWaiting ? G.whoSees.played(divisionName)
              : !ctx.canAlertFollowers ? (inApp ? STORE_APP_WORDS.publishedNoAlerts : G.whoSees.publishedNoAlerts)(divisionName)
                : game.status === 'cancelled' ? G.whoSees.cancelledAlerts(divisionName)
                  : G.whoSees.publishedAlerts(divisionName)}
        </p>
      </RecordSection>

      {/* How the game leaves the schedule, one row ending the body: Cancel (or Put it back) beside Delete — two doors to
          one question never sit in two sections (owner, 2026-10-12, §294; the venue's Archive beside Delete). */}
      {canWrite && (
        <RecordSection>
          {/* data-record-doors: the read body can hold no long held reason, so the save pill rides on this line at a desk
              (KitDialog.module.css) rather than reserving ~60px of nothing under it (owner, 2026-10-19). */}
          <div className={gw.actions} data-record-doors="">
            {game.status === 'scheduled' && <button type="button" className={`${screenParts.plainButton} ${gw.amber}`} onClick={() => leave(() => onCancelGame(game))}>{G.cancelGame}</button>}
            {game.status === 'cancelled' && <button type="button" className={screenParts.plainButton} onClick={() => leave(() => onReinstate(game))}>{G.reinstateGame}</button>}
            <RecordDelete onClick={() => leave(() => onDelete(game))}>{G.deleteGame}</RecordDelete>
          </div>
          {(reinstateRefusal || lastLine || (playoffTeamsPutIn && game.status === 'cancelled')) && (
            <div className={gw.exitNotes}>
              {reinstateRefusal && <WhereLine tone="refuse" lead={reinstateRefusal.lead} rest={reinstateRefusal.rest} />}
              {lastLine && <WhereLine tone="quiet" mark="info" lead={G.lastPoolGame.lead} rest={G.lastPoolGame.rest(divisionName, lastLine.tell)} />}
              {playoffTeamsPutIn && game.status === 'cancelled' && <WhereLine tone="quiet" mark="info" rest={G.playoffTeamsPutIn(divisionName)} />}
            </div>
          )}
        </RecordSection>
      )}
    </>
  );

  // ── The form the pencil opens (and Add game's) ──
  // The game-order line sits under the field that is wrong (tab 3), and that field's border wears the refusal's red.
  const orderUnder = (f: OrderField) => (order && orderField === f ? true : undefined);
  const orderLineUnder = (f: OrderField) => (order && orderField === f ? <WhereLine tone="refuse" lead={order.lead} rest={order.rest} /> : null);
  const dayChoices = Array.from(new Set([...ctx.days, ...(form.date ? [form.date] : [])])).sort();
  const divisionTeams = ctx.teams.filter(t => t.divisionId === form.divisionId);
  const field = (label: string, control: ReactNode, wide = false) => (
    <label className={ck.field} style={wide ? { gridColumn: '1 / -1' } : undefined}>
      <span className={ck.label}>{label}</span>
      {control}
    </label>
  );

  // A playoff side: a seed, a winner or loser of an earlier game, or a known team (the Add window's rule, kept).
  const playoffSide = (isHome: boolean) => {
    const pDiv = ctx.divisions.find(d => d.id === form.divisionId);
    const seedCount = pDiv?.playoffConfig?.teamsQualifying || divisionTeams.length || 8;
    const groupId = game?.bracketId ?? null;
    const groupGames = ctx.games.filter(x => x.isPlayoff && x.divisionId === form.divisionId && (!groupId || x.bracketId === groupId));
    const blocked = game?.bracketCode
      ? descendantBracketCodes(game.bracketCode, groupGames.map(x => ({ code: x.bracketCode || '', refs: [x.homePlaceholder, x.awayPlaceholder] })))
      : new Set<string>();
    const teamId = isHome ? form.homeTeamId : form.awayTeamId;
    const ph = isHome ? form.homePlaceholder : form.awayPlaceholder;
    const otherPh = isHome ? form.awayPlaceholder : form.homePlaceholder;
    // A9 (Stage 9): Add game in a division with several brackets names each earlier game by its bracket ("Gold ·
    // Semifinal 1 winner") and the new game joins the bracket picked; once one side waits on a bracket, the other side
    // offers that bracket's games only. A game being edited already sits in its own bracket, so its list is that one.
    const bracketIds = creating ? Array.from(new Set(groupGames.map(x => x.bracketId).filter((b): b is string => !!b))) : [];
    const named = bracketIds.length > 1;
    const otherWaits = !!sourceSide(otherPh) && !!form.bracketId;
    const groups = named
      ? bracketIds.filter(b => !otherWaits || b === form.bracketId).map((b, i) => ({
          id: b, label: groupGames.find(x => x.bracketId === b && x.bracketLabel)?.bracketLabel?.trim() || G.fields.bracketN(i + 1),
        }))
      : [{ id: '', label: '' }];
    const inGroup = (b: string) => groupGames.filter(x => !b || x.bracketId === b);
    const seedOpts = buildPlaceholderOptions(seedCount, []).seeds;
    const sourceOpts = groups.map(grp => {
      const codes = inGroup(grp.id).filter(x => x.bracketCode && x.id !== game?.id && !blocked.has(x.bracketCode)).map(x => x.bracketCode as string);
      const assigned = new Set(inGroup(grp.id).filter(x => x.id !== game?.id).flatMap(x => [x.homePlaceholder, x.awayPlaceholder]).filter((x): x is string => !!x));
      const mine = !grp.id || grp.id === form.bracketId;
      const avail = (s: string) => (mine && s === ph) || (!assigned.has(s) && !(mine && s === otherPh));
      const opts = buildPlaceholderOptions(seedCount, codes);
      const say = (s: string) => (grp.label ? `${grp.label} · ${slotWords(s)}` : slotWords(s));
      const val = (s: string) => `ph:${s}${grp.id ? `@${grp.id}` : ''}`;
      return { winners: opts.winners.filter(avail).map(s => ({ s, label: say(s), value: val(s) })), losers: opts.losers.filter(avail).map(s => ({ s, label: say(s), value: val(s) })) };
    });
    const winners = sourceOpts.flatMap(o => o.winners);
    const losers = sourceOpts.flatMap(o => o.losers);
    const seedsTaken = new Set(groupGames.filter(x => x.id !== game?.id).flatMap(x => [x.homePlaceholder, x.awayPlaceholder]).filter((x): x is string => !!x));
    const seeds = seedOpts.filter(s => s === ph || (!seedsTaken.has(s) && s !== otherPh));
    const value = teamId ? `team:${teamId}` : ph ? `ph:${ph}${named && sourceSide(ph) && form.bracketId ? `@${form.bracketId}` : ''}` : '';
    const onPick = (v: string) => {
      const tid = v.startsWith('team:') ? v.slice(5) : '';
      const [p, picked] = v.startsWith('ph:') ? v.slice(3).split('@') : ['', undefined];
      // The bracket follows the source picked; a seed or a team leaves it to the other side's pick.
      const bracketId = picked ?? (sourceSide(otherPh) ? form.bracketId : undefined);
      set({ ...(isHome ? { homeTeamId: tid, homePlaceholder: p } : { awayTeamId: tid, awayPlaceholder: p }), ...(creating ? { bracketId } : {}) });
    };
    return (
      <select className={ck.select} value={value} disabled={playedOrWaiting} onChange={e => onPick(e.target.value)} aria-invalid={orderUnder('sources')}>
        <option value="">{G.fields.choose}</option>
        {seeds.length > 0 && <optgroup label={G.fields.seeds}>{seeds.map(s => <option key={s} value={`ph:${s}`}>{slotWords(s)}</option>)}</optgroup>}
        {winners.length > 0 && <optgroup label={G.fields.winners}>{winners.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>}
        {losers.length > 0 && <optgroup label={G.fields.losers}>{losers.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>}
        {divisionTeams.length > 0 && <optgroup label={G.fields.teams}>{divisionTeams.map(t => <option key={t.id} value={`team:${t.id}`}>{t.name}</option>)}</optgroup>}
      </select>
    );
  };
  const teamSelect = (isHome: boolean) => (
    <select className={ck.select} value={isHome ? form.homeTeamId : form.awayTeamId} disabled={playedOrWaiting}
      onChange={e => set(isHome ? { homeTeamId: e.target.value } : { awayTeamId: e.target.value })}>
      <option value="">{G.fields.choose}</option>
      {divisionTeams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
    </select>
  );
  const slotSelect = (isHome: boolean) => (
    <select className={ck.select} value={isHome ? form.homeSlotId : form.awaySlotId}
      onChange={e => set(isHome ? { homeSlotId: e.target.value } : { awaySlotId: e.target.value })}>
      <option value="">{G.fields.choose}</option>
      {(slots ?? []).map(s => <option key={s.id} value={s.id}>{s.displayName}</option>)}
    </select>
  );
  const slotGame = !!game && !game.isPlayoff && (!!game.homeSlotId || !!game.awaySlotId);
  const sides = isPlayoff
    ? <div className={gw.pair}>{field(G.fields.away, playoffSide(false))}{field(G.fields.home, playoffSide(true))}</div>
    : slotGame
      ? <dl className={gw.facts}><div><dt>{G.fields.away}</dt><dd>{teamName(game!.awayTeamId, game!.awayPlaceholder)}</dd></div><div><dt>{G.fields.home}</dt><dd>{teamName(game!.homeTeamId, game!.homePlaceholder)}</dd></div></dl>
      : creating && (slots?.length ?? 0) > 0
        ? <div className={gw.pair}>{field(G.fields.awaySlot, slotSelect(false))}{field(G.fields.homeSlot, slotSelect(true))}</div>
        : <div className={gw.pair}>{field(G.fields.away, teamSelect(false))}{field(G.fields.home, teamSelect(true))}</div>;

  const formBody = (
    <div className={gw.form}>
      {published && (
        <div className={gw.note}>
          <Callout flush icon={<Info size={16} aria-hidden />}>
            {ctx.canAlertFollowers ? G.editingNote.alerts(divisionName) : G.editingNote.noAlerts(divisionName)}
          </Callout>
        </div>
      )}
      {creating && (
        <div className={gw.pair}>
          {field(G.fields.division, (
            <select className={ck.select} value={form.divisionId} onChange={e => { slotsFor.current = ''; setSlots(null); set({ divisionId: e.target.value, homeTeamId: '', awayTeamId: '', homeSlotId: '', awaySlotId: '', homePlaceholder: '', awayPlaceholder: '' }); }}>
              <option value="">{G.fields.choose}</option>
              {ctx.divisions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          ))}
          {ctx.hasRoundRobinStage && ctx.hasPlayoffStage && field(G.fields.stage, (
            <select className={ck.select} value={form.stage} onChange={e => set({ stage: e.target.value as 'pool' | 'playoff', homeTeamId: '', awayTeamId: '', homePlaceholder: '', awayPlaceholder: '' })}>
              <option value="pool">{W.stages.pool}</option>
              <option value="playoff">{W.stages.playoff}</option>
            </select>
          ))}
        </div>
      )}
      <div className={gw.pair}>
        {field(G.fields.day, (
          <select className={ck.select} value={form.date} onChange={e => set({ date: e.target.value })} aria-invalid={orderUnder('when')}>
            {!form.date && <option value="">{G.noDate}</option>}
            {dayChoices.map(d => <option key={d} value={d}>{W.dayLabel(d, ctx.today)}</option>)}
          </select>
        ))}
        {field(G.fields.start, (
          // F107: the start waits while it is being typed; leaving the box saves it as one move.
          <TimeInput className={ck.input} value={form.time} onChange={v => set({ time: v })} aria-invalid={orderUnder('when')}
            onFocus={() => { typingStart.current = true; }}
            onBlur={() => { typingStart.current = false; touch(); }} />
        ))}
      </div>
      {orderLineUnder('when')}
      {field(G.fields.length, (
        <input className={ck.input} type="number" inputMode="numeric" min={5} max={600} step={5}
          placeholder={G.inheritedLength(inheritedBy, divisionName, inheritedLen)} aria-invalid={orderUnder('length')}
          value={form.durationMinutes} onChange={e => set({ durationMinutes: e.target.value })} />
      ))}
      {orderLineUnder('length')}
      {sides}
      {orderLineUnder('sources')}
      <div className={gw.where}>
        <WhereField
          idPrefix={`game-${game?.id ?? 'new'}`}
          sport={ctx.tournament?.sport}
          value={form.where}
          onChange={where => set({ where })}
          clubVenues={venueOptions}
          inClub={venueOptions.length > 0}
          clubGroupLabel={G.venueGroup}
          sourceLine={tournamentSourceLine(form.where, ctx.venues, G.venueSource)}
          classes={{ field: ck.field, label: ck.label, input: ck.input, select: ck.select, hint: ck.label }}
          line={line}
        />
      </div>
      {field(G.fields.notes, (
        <input className={ck.input} placeholder={G.fields.notesPlaceholder} value={form.notes} onChange={e => set({ notes: e.target.value })} />
      ))}
    </div>
  );

  // The save word: transient. A refused value says why it has not saved (red, as a held field does); a published
  // game's move waiting for ✓ is plain "Unsaved changes" — the note above the form already says ✓ asks first.
  // A12: a value both double-booked and out of order says the overlap (the server's own order); both lines show.
  const heldWords = overlapRefused ? G.held.refused(noun.toLowerCase()) : order ? order.pill : null;

  if (creating) {
    return (
      <KitDialog
        kind="form"
        size="medium"
        title={G.addGame}
        onClose={onClose}
        busy={creatingBusy}
        footer={(
          <>
            <button type="button" className={screenParts.plainButton} onClick={onClose} disabled={creatingBusy}>{G.cancel}</button>
            <button type="button" className="btn btn-lime" onClick={() => void create()} disabled={creatingBusy || refused || !form.divisionId}>
              {G.addGame}
            </button>
          </>
        )}
      >
        {formBody}
        {/* The server's refusal of a stale form (another admin's change): the same red line, at the foot (tab 3). */}
        {leaveError && <WhereLine tone="refuse" rest={leaveError} />}
      </KitDialog>
    );
  }

  return (
    <KitDialog
      kind="form"
      size="medium"
      title={title}
      ariaLabel={title}
      identity={identity}
      status={canWrite ? (
        // The page's notice ("Moved to 5:30 p.m. · Diamond 3 · Undo") takes the corner once the save word is at rest.
        notice && !(saving || dirty || movePending || heldWords || leaveError || saveError)
          ? <NoticePill inline key={notice.key} message={notice.message} action={notice.action} onDone={onNoticeDone ?? (() => {})} />
          : <SavePill inline saving={saving} dirty={dirty || movePending || !!heldWords} error={leaveError || saveError || null}
              held={heldWords} onRetry={() => void handleSave()} />
      ) : undefined}
      edit={canWrite && !scoring ? { editing, onToggle: toggleEdit, label: G.editGame } : undefined}
      dirty={scoring && scoreEdited}
      onClose={() => leave(onClose)}
      steps={steps ? {
        prev: steps.prev ? { name: steps.prev.name, onStep: () => leave(steps.prev!.onStep) } : null,
        next: steps.next ? { name: steps.next.name, onStep: () => leave(steps.next!.onStep) } : null,
        position: steps.position,
        positionWide: steps.positionWide,
        noun: G.noun,
      } : undefined}
    >
      {editing ? formBody : readBody}
    </KitDialog>
  );
}
