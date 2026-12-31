'use client';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useFreshOnReturn } from '@/lib/hooks/useFreshOnReturn';
import { isAppShell } from '@/lib/app-shell';
import { planLockToast, STORE_APP_WORDS } from '@/lib/store-app-words';
import { useInStoreApp } from '@/lib/hooks/useInStoreApp';
import { useSearchParams } from 'next/navigation';
import { Plus, Pencil, X, Trophy, MapPin, Globe, Wrench } from 'lucide-react';
import { bracketGameLabel, nextManualBracketCode } from '@/lib/playoff-bracket';
import {
  orderDragReasonForChange, orderLineForChange, orderLineOfReply, orderReadWords, orderRefusalForChange, orderWordsGameOf, pickOrderProblem,
  type OrderChangeInput, type OrderField,
} from '@/lib/game-order-words';
import { findOrderProblems, orderLengthsOf, orderProblemsById } from '@/lib/game-order';
import { hasPlayoffs as resolveHasPlayoffs, hasRoundRobin as resolveHasRoundRobin } from '@/lib/tournament-phase';
import { useTournament } from '@/lib/tournament-context';
import { formatShortWeekdayDate, tournamentToday } from '@/lib/timezone';
import { CLOSE_WORDS } from '@/lib/place-closure-window';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import { hasPlanFeature, hasOrgVenueLibrary, requiresTournamentPlusCopy } from '@/lib/plan-features';
import { SCHEDULE_REFUSAL, SCHEDULE_REFUSAL_TITLE, readRefusal } from '@/lib/schedule-words';
import ExportMenu from '@/components/admin/ExportMenu';
import ScheduleGenerator from './Generator';
import PlayoffGenerator from './PlayoffGenerator';
import BracketEditor from './components/BracketEditor';
import ShiftDayModal, { type RainDelayDone } from './components/ShiftDayModal';
import { DEFAULT_HEALTH_RULES, useScheduleHealthRules } from './useScheduleHealthRules';
import PlayoffBracketView from './components/PlayoffBracketView';
import ScheduleTimeline from './components/ScheduleTimeline';
import { Game, Venue, PoolSlot } from '@/lib/types';
import { fieldNounFor } from '@/lib/sports';
import { resolveGameFieldLabel } from '@/lib/venue-label';
import { formatTime } from '@/lib/utils';
import ZeroVenuePrompt from './components/ZeroVenuePrompt';
import ResolveLocationsModal from './components/ResolveLocationsModal';
import { buildLocationResolvePlan, type LocationResolvePlan } from '@/lib/tournament-location-resolve';
import { buildEventScheduleHealth } from '@/lib/schedule-metrics';
import s from '../../admin-common.module.css';
import styles from './schedule-admin.module.css';
import { emitScorePublished, sendScoreAction } from '../results/score-actions';
import type { EditorActions } from '../results/ResultsList';
import UnsavedChangesGuard from '@/components/shared/UnsavedChangesGuard';
import HelpCallout from '@/components/help/HelpCallout';
import AddVenuesWindow from '@/components/admin/tournament/AddVenuesWindow';
import { TournamentAdminHeader } from '@/components/admin/tournament/TournamentAdminUI';
// The page's own parts (Stage 3 Part 0 split them out; none brings a stylesheet the lines above don't).
import GameWindow, { type GameLiveCheck, type GamePlaceAsk, type GameSaveReply } from './components/GameWindow';
import { clubTimeLine } from '@/lib/club-time-words';
import type { ClubTime } from '@/lib/club-time';
import { lengthOfBox, startsInUrgentLane, type GamePatch, type GameWindowForm } from '@/lib/game-window-form';
import PublishScheduleModal from './components/PublishScheduleModal';
import ResolveFacilitiesModal from './components/ResolveFacilitiesModal';
import { useScheduleData } from './useScheduleData';
import { useScheduleExport } from './useScheduleExport';
// The day (Stage 3 Part 2): its model, its words, and the shared parts it wears.
import { CalendarDays, Clock, CloudRain, EyeOff, List, MoreHorizontal, Network, Sparkles, Trash2, Upload } from 'lucide-react';
import ImportSheet from '@/components/admin/tournament/ImportSheet';
import { IMPORT_WORDS } from '@/lib/tournament-import-words';
import { hasCapability } from '@/lib/roles';
import {
  eventDays, fieldKeyOf, filtersOn, gamesByDay, matchesScheduleFilter, matchesScheduleSearch, NO_SCHEDULE_FILTER, openingDay,
  scheduleStateOf, SCHEDULE_STATES, shownConflict, stepDay, toPlayConflict, type ScheduleConflict, type ScheduleFilter, type ScheduleState, type ScheduleView,
} from '@/lib/schedule-day';
import { buildConflictMap, type ConflictInfo } from '@/lib/schedule-conflict';
import { overlapPool } from '@/lib/tournament-overlap';
import { COIN_TOSS_WORDS as CT, GAME_WINDOW_WORDS as GW, MOVE_WORDS as MW, PUBLISH_WORDS as PW, RAIN_DELAY_WORDS as RW, SCHEDULE_DAY_WORDS as W, SCHEDULE_TOOL_NAMES as T, slotWords } from '@/lib/schedule-words';
import { pendingCoinTosses, type PendingToss } from '@/lib/coin-toss';
import { playoffTeamsPutIn, roundRobinEndedBy } from '@/lib/round-robin-end';
import CoinTossRecorder from '@/components/admin/CoinTossRecorder';
import { placeOfWhere } from '@/lib/tournament-where';
import { clashLine } from '@/lib/venue-clash-words';
import { GAME_DAY_WORDS } from '@/lib/game-day-words';
import { CoachToolbarMenu, CoachToolbarMenuItem, CoachToolbarMenuSeparator } from '@/components/coaches/CoachToolbarMenu';
import KitDialog from '@/components/admin/kit/club/KitDialog';
import { Callout, ClubRow, ClubRowList, NoticePill } from '@/components/admin/kit/club/RepKit';
import repKit from '@/components/admin/kit/club/RepKit.module.css';
import { WhereLine } from '@/components/venue/WhereField';
import type { ClashLine } from '@/lib/venue-clash-words';
import type { MoveTarget } from './components/MoveSheet';
import HealthButton from '@/components/admin/tournament/HealthButton';
import ScheduleHealthWindow from './components/ScheduleHealthWindow';
import FilterMenu, { FilterLine, pickedLabels, type FilterGroupDef } from '@/components/admin/tournament/FilterMenu';
import { PlanLockedTool, tournamentPlusPanelHref } from '@/components/admin/tournament/PlanLockLine';
import { screenParts } from '@/components/admin/tournament/ScreenParts';
import tb from '@/components/admin/tournament/AdminToolbar.module.css';
import ScheduleToolbar, { ScopeNav, ViewPill, type ViewChoice } from './components/ScheduleToolbar';
import ScheduleDayList from './components/ScheduleDayList';
import { type IssueAction } from './components/ScheduleHealthPanel';
import sd from './components/ScheduleDay.module.css';
import LoadingState from '@/components/shared/LoadingState';

// The two plain windows' titles (Add / Edit Game, Resolve Temporary Facilities) in the body face, as every heading is
// (D1, owner 2026-10-19) — the kit half of what was a `kx()` patch, folded (Stage 3 Part 2; the global
// `.modal-header h3` is written at zero weight).
const modalTitleStyle: React.CSSProperties = {
  fontFamily: 'var(--font-sans, system-ui, sans-serif)', fontSize: 'var(--type-heading)', fontWeight: 700, textTransform: 'none',
  letterSpacing: 'normal', color: 'var(--text-primary)', margin: 0,
};

export default function AdminSchedulePage() {
  const { currentTournament, isLocked, loading: tournamentLoading, setCurrentTournament } = useTournament();
  const { currentOrg, userRole, userCapabilities } = useOrg();
  usePageTitle('Schedule');
  // Import games from a spreadsheet (Stage 5, E10): Data tools retired; the import lives with the games.
  const [importOpen, setImportOpen] = useState(false);
  const tournamentId = currentTournament?.id;
  const orgSlug = currentOrg?.slug;
  const {
    games, setGames, gamesLoading, teams, divisions, setDivisions, venues, setVenues, facilityLanes,
    refresh, reloadGames,
  } = useScheduleData({ tournamentId, tournamentLoading, orgSlug });
  const [editingBracket, setEditingBracket] = useState(false);
  // Back after a minute away (One app C2-A): the games are read again in place. Never under the bracket editor, which holds a draft.
  useFreshOnReturn(quiet => { void reloadGames(quiet); }, { enabled: !gamesLoading && !!tournamentId, paused: editingBracket });
  // The game window (S2): the game it shows, or Add game's empty one — one window, whichever view opened it.
  const [openGameId, setOpenGameId] = useState<string | null>(null);
  /** Putting a cancelled game back, refused by the game-order rule: the window's line beside the button (Stage 9). */
  const [reinstateRefusal, setReinstateRefusal] = useState<{ gameId: string; lead: string; rest: string } | null>(null);
  // A2: the games whose own cancel, in this visit, ended their division's round robin — the server put the playoff teams
  // in at that press. The product keeps no record of which press filled a bracket, so the line under Reinstate game
  // ("…were put in when this game was cancelled") is said only where it is known to be true.
  const [cancelEnded, setCancelEnded] = useState<ReadonlySet<string>>(() => new Set());
  const [creatingGame, setCreatingGame] = useState(false);
  // The published-game question (A36), asked over the window; its answer settles the window's ✓.
  // `kind`: the same question also guards a cancel that starts within 6 hours (owner 2026-12-11).
  const [moveAsk, setMoveAsk] = useState<{ game: Game; near: boolean; kind: 'move' | 'cancel'; answer: (move: boolean) => void } | null>(null);
  // Every move ends in a notice with Undo (A36) — the browser session's, like the location resolver's: no new data.
  const [notice, setNotice] = useState<{ key: number; message: string; action?: { label: string; onAction: () => void }; error?: boolean } | null>(null);
  const say = (message: string, action?: { label: string; onAction: () => void }) => setNotice({ key: Date.now(), message, action });
  // The games as they stand, for an Undo pressed after a re-read (its closure's copy is older).
  const gamesRef = useRef(games);
  useEffect(() => { gamesRef.current = games; }, [games]);
  // A move on the timeline that lands on another of the club's bookings: 6a's amber line, above the grid (S4).
  const [crossNote, setCrossNote] = useState<ClashLine | null>(null);
  /** A move's permit line (Club Tier Stage 10a, Ask 3): the game is now on a date off of a permit the club holds there. Quiet. */
  const [permitNote, setPermitNote] = useState<string | null>(null);
  // The rain delay's Undo after a posted message asks first (the message stays posted).
  const [rainUndoAsk, setRainUndoAsk] = useState<{ answer: (go: boolean) => void } | null>(null);
  // The view and the day (S1, A33): the schedule opens on the day — today during the event, its first day before it,
  // its last after it — every division, both stages, every state. `chosenDay` stays null until the organizer steps,
  // so the opening follows the games as they load. Nothing here is remembered between visits (1 October).
  const [view, setView] = useState<ScheduleView>('day');
  const [chosenDay, setChosenDay] = useState<string | null>(null);
  const [filter, setFilter] = useState<ScheduleFilter>(NO_SCHEDULE_FILTER);
  const [bracketDivisionId, setBracketDivisionId] = useState('');
  const [unpublishOpen, setUnpublishOpen] = useState(false);
  // "Playing now" turns to "Needs a score" by the clock: the day re-reads its states each minute.
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => { const t = window.setInterval(() => setNowMs(Date.now()), 60_000); return () => window.clearInterval(t); }, []);
  // Schedule health's window, from its header button (owner 2026-10-19). It never arrives open.
  const [healthOpen, setHealthOpen] = useState(false);
  const [resolveFacilitiesOpen, setResolveFacilitiesOpen] = useState(false);
  const [resolveLocationsOpen, setResolveLocationsOpen] = useState(false);
  const [locationBannerDismissed, setLocationBannerDismissed] = useState(false);
  const [facilityLaneSelections, setFacilityLaneSelections] = useState<Record<string, string>>({});
  const [resolvingFacilities, setResolvingFacilities] = useState(false);
  const [resolveFacilitiesError, setResolveFacilitiesError] = useState<string | null>(null);
  const [showGenerator, setShowGenerator] = useState(false);
  const [showPlayoffGenerator, setShowPlayoffGenerator] = useState(false);
  const [showShiftDay, setShowShiftDay] = useState(false);
  // When the editor is entered from a List-view playoff row, the game to open + scroll to.
  const [bracketFocusGameId, setBracketFocusGameId] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState('');
  const [addVenueOpen, setAddVenueOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'primary' | 'danger' | 'warning' | 'success' | 'info';
    confirmText?: string;
    items?: Array<{ label: string; note?: string }>;
    onConfirm?: () => void;
  }>({ isOpen: false, title: '', message: '', type: 'primary' });

  const [publishOpen, setPublishOpen] = useState(false);
  // The coin toss being recorded (S7) — opened from the bracket's note.
  const [tossOpen, setTossOpen] = useState<PendingToss | null>(null);

  // ── Schedule Health rules (organizer-defined thresholds) — the one copy the dashboard's window shares ──
  // `healthRules` is the live/draft value driving the panel preview; `savedHealthRules` the last-persisted baseline.
  const healthRulesState = useScheduleHealthRules({
    tournament: currentTournament,
    orgSlug,
    // Keep the in-memory tournament fresh so the auto-Generator seeds from the new rules.
    onSaved: saved => { if (currentTournament) setCurrentTournament({ ...currentTournament, settings: { ...currentTournament.settings, schedule_health_rules: saved } }); },
    onSaveError: message => setFeedback({ isOpen: true, title: 'Could not save rules', message, type: 'warning' }),
  });
  const {
    rules: healthRules, setRules: setHealthRules, saved: savedHealthRules, saving: savingHealthRules, dirty: healthRulesDirty,
    save: saveHealthRules, editing: rulesEditing, setEditing: setRulesEditing,
  } = healthRulesState;

  // Sport-pack surface noun for every field-picking label (never hard-coded — R "sport-neutral").
  const fieldNoun = fieldNounFor(currentTournament?.sport);
  // Org venue library exists on League/Club plans only — drives the zero-venue prompt's
  // "Import from your Venue Library" lead (owner ruling 2026-08-08).
  const hasOrgLibrary = hasOrgVenueLibrary(currentOrg?.planId);

  const canAutoGenerateSchedule = currentOrg ? hasPlanFeature(currentOrg.planId, 'auto_schedule') : false;
  // Manual playoff bracket building is available on all tournament plans; the playoff generator (its doors, and
  // the optimizer + tiered auto-split inside it) reads its OWN feature, `playoff_generator` — the one the games
  // route gates the generated bracket on. It used to read `auto_schedule` (Stage 3 defects pass, item 7; both sit
  // at Tournament Plus today, so no one's access changed).
  const canAutoBracket = currentOrg ? hasPlanFeature(currentOrg.planId, 'playoff_generator') : false;
  const canBuildPlayoffsManually = currentOrg ? hasPlanFeature(currentOrg.planId, 'playoff_manual') : false;
  const canNotify = currentOrg ? hasPlanFeature(currentOrg.planId, 'schedule_notification') : false;
  // Bulk "shift the day" (Rain delay) is a Tournament Plus automation (2026-07-07 decision).
  const canRainDelay = currentOrg ? hasPlanFeature(currentOrg.planId, 'bulk_reschedule') : false;
  const inApp = useInStoreApp();
  // B2.3: whether moving a published game actually reaches anyone's phone.
  const canAlertFollowers = currentOrg ? hasPlanFeature(currentOrg.planId, 'fan_score_alerts') : false;
  const scheduleToday = tournamentToday();
  // Rain delay lives in the Tools menu whenever the event has upcoming (still-scheduled) games.
  const hasUpcomingGames = games.some(g => g.status === 'scheduled' && !!g.date && g.date >= scheduleToday);

  // One app, Stage A2 (ruled 2026-12-14): in the store app the lock names no plan (planLockToast); `inApp` is read at the tap.
  function showScheduleUpgrade(inApp: boolean, title: string, what: string, feature: 'auto_schedule' | 'playoff_generator' | 'bulk_reschedule') {
    setFeedback({
      isOpen: true,
      ...planLockToast(inApp, what, { title, message: requiresTournamentPlusCopy(feature) }),
      type: 'warning',
    });
  }

  function openGenerator() {
    if (!resolveHasRoundRobin(currentTournament)) return; // no round robin in bracket-only events
    if (!canAutoGenerateSchedule) {
      showScheduleUpgrade(isAppShell(), 'The round-robin generator is on Tournament Plus', 'The round-robin generator', 'auto_schedule');
      return;
    }
    setShowGenerator(true);
  }

  // Free, manual bracket builder (starter round + game-by-game canvas). Available
  // on all tournament plans. Opens for a fresh/empty bracket; an existing bracket
  // is managed via Add Game / inline edit / the bracket view.
  // Enter the inline bracket editor (the single manual editing surface, on the main
  // screen). Build mode (empty division) or edit mode (loads the existing bracket).
  function enterBracketEditor(focusGameId?: string, divisionId?: string) {
    if (!canBuildPlayoffsManually || isLocked) return;
    // From an "all divisions" List view, retarget the builder to the clicked
    // game's division (the editor freezes on playoffBuilderDivision at mount).
    if (divisionId) setBracketDivisionId(divisionId);
    setView('bracket');
    setBracketFocusGameId(focusGameId);
    setEditingBracket(true);
  }

  // Plus: the full format-based auto-generator (single/double/consolation/placement
  // + crossover, + auto-schedule). Gated to Tournament Plus.
  function openAutoGenerator() {
    if (!canAutoBracket) {
      showScheduleUpgrade(isAppShell(), 'The playoff generator is on Tournament Plus', 'The playoff generator', 'playoff_generator');
      return;
    }
    setShowPlayoffGenerator(true);
  }

  // Bulk "shift the day" tool — Tournament Plus (bulk automation). Free orgs get the upgrade
  // prompt (they keep manual single-game edits + the free rain-delay banner).
  function openRainDelay() {
    if (!canRainDelay) {
      showScheduleUpgrade(isAppShell(), 'Rain delay is on Tournament Plus', 'Rain delay', 'bulk_reschedule');
      return;
    }
    setShowShiftDay(true);
  }

  // The game-day board's "Running late?" door (Tournament admin redesign G8) lands here with
  // `?tool=rain-delay` and opens the rain-delay window on arrival — once per visit (ref-guarded, as
  // Results reads `?gameId=`), after the games load so the window has days to offer. With nothing left
  // to move (or a completed event) it opens nothing; the board hides the door in both cases anyway.
  const searchParams = useSearchParams();
  const toolParam = searchParams.get('tool');
  // Close a place's door (Club Website Stage 2, K13): `&day=` and `&diamonds=` open the Rain delay on that day with the closed
  // place's diamonds picked; `&closed=` names the place for its one amber line.
  const rainOpening = useMemo(() => {
    const day = searchParams.get('day');
    if (toolParam !== 'rain-delay' || !day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
    const diamondIds = (searchParams.get('diamonds') ?? '').split(',').filter(Boolean);
    const closed = searchParams.get('closed');
    return { day, diamondIds, line: diamondIds.length && closed && currentOrg ? CLOSE_WORDS.rainDelayLine(currentOrg.name, closed, day, tournamentToday(), searchParams.get('several') === '1', fieldNoun.toLowerCase()) : null };
  }, [toolParam, searchParams, currentOrg, fieldNoun]);
  // The closure's opening is the FIRST Rain delay of the visit only; opened again from the toolbar it opens as today.
  const [rainOpeningSpent, setRainOpeningSpent] = useState(false);
  const toolOpenedRef = useRef(false);
  useEffect(() => {
    // …and after the org is known, so the plan check reads the real plan, not "no org yet".
    if (toolParam !== 'rain-delay' || toolOpenedRef.current || tournamentLoading || gamesLoading || !tournamentId || !currentOrg) return;
    toolOpenedRef.current = true;
    if (hasUpcomingGames && !isLocked) openRainDelay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolParam, tournamentLoading, gamesLoading, tournamentId, currentOrg, hasUpcomingGames, isLocked]);

  // Switching tournaments exits bracket-edit mode (the frozen editor division would
  // otherwise belong to the previous tournament).
  useEffect(() => { setEditingBracket(false); }, [tournamentId]);

  // Same reason: the locations panel holds the previous tournament's names and its own undo
  // history. Leaving it open across a switch would show one tournament's rows while addressing
  // another's id — every action would fail, for no reason the admin could see.
  useEffect(() => { setResolveLocationsOpen(false); }, [tournamentId]);

  // A switch of tournament starts on its own opening day, with nothing narrowed (A33: the schedule remembers nothing
  // between visits — the old stored filter, `flhq-schedule-{id}`, is no longer read, so it cannot hide played games).
  useEffect(() => {
    setChosenDay(null);
    setFilter(NO_SCHEDULE_FILTER);
    setBracketDivisionId('');
  }, [tournamentId]);

  // `?show=overlap|buffer` — Schedule health's "Show them" from the dashboard's window (owner 2026-10-19, A5): the
  // schedule arrives with that clash filter on, once per visit, after the games load. Declared AFTER the switch's
  // reset above, so the filter it sets is the one that stands. Only while a game still to play wears that clash — the
  // Schedule's own door's rule (walk §294): a flag the Filter can't find lands unfiltered, never on an empty list.
  const showParam = searchParams.get('show');
  const showAppliedRef = useRef(false);
  useEffect(() => {
    if (showAppliedRef.current || tournamentLoading || gamesLoading || !tournamentId) return;
    if (showParam !== 'overlap' && showParam !== 'buffer' && showParam !== 'order') return;
    showAppliedRef.current = true;
    if (scheduled.some(g => conflictsOf(g).includes(showParam))) showConflicts(showParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showParam, tournamentLoading, gamesLoading, tournamentId]);

  // The format decides the stages: a bracket-only event has no round robin; an Exhibition has no playoffs, and so no
  // Stage filter, no Bracket view and no playoff generator — each absent, never locked.
  const hasRoundRobinStage = resolveHasRoundRobin(currentTournament);
  const hasPlayoffStage = resolveHasPlayoffs(currentTournament);

  const getTeamName  = (id: string) => teams.find(t => t.id === id)?.name ?? null;
  const resolveTeam  = (id: string, placeholder?: string) => getTeamName(id) ?? placeholder ?? 'TBD';
  const getGroupName = (id: string) => divisions.find(g => g.id === id)?.name ?? '—';
  const getGameVenueKey = (g: Game) => {
    // Key by facility when present so each diamond/field is its own filter row.
    // A venue with Diamonds 1–3 then yields three accurate options instead of one
    // whose count spans every diamond under a single facility's sublabel.
    if (g.venueId) return g.venueFacilityId ? `venue:${g.venueId}:${g.venueFacilityId}` : `venue:${g.venueId}`;
    if (g.scheduleFacilityLaneId) return `lane:${g.scheduleFacilityLaneId}`;
    return `custom:${(g.location || '').trim() || '__none__'}`;
  };
  const getGameVenueDisplay = (g: Game): { name: string; sublabel?: string } => {
    if (g.venueId) {
      const venue = venues.find(v => v.id === g.venueId);
      if (!venue) return { name: g.location || 'Unknown venue' };
      if (g.venueFacilityId) {
        const facility = venue.facilities?.find(f => f.id === g.venueFacilityId);
        if (facility) return { name: venue.name, sublabel: facility.name };
      }
      return { name: venue.name };
    }
    if (g.scheduleFacilityLaneId) {
      const lane = facilityLanes.find(item => item.id === g.scheduleFacilityLaneId);
      return { name: lane?.label ?? g.scheduleFacilityLaneLabel ?? g.location ?? 'Temporary facility', sublabel: 'TBD facility' };
    }
    return { name: g.location?.trim() || 'No venue' };
  };

  // Add game's pool slots, for a division whose round robin is drawn by slot (the window asks once per division).
  const loadSlots = useCallback(async (divisionId: string): Promise<PoolSlot[]> => {
    if (!tournamentId || !divisionId) return [];
    const orgParam = orgSlug ? `&orgSlug=${encodeURIComponent(orgSlug)}` : '';
    try {
      const res = await fetch(`/api/admin/pool-slots?tournamentId=${encodeURIComponent(tournamentId)}&divisionId=${encodeURIComponent(divisionId)}${orgParam}`);
      return res.ok ? await res.json() : [];
    } catch { return []; }
  }, [tournamentId, orgSlug]);

  /** Published (S8): the divisions read published and closed (the route writes both at once), the window closes, and
   *  the notice says what happened ("Published U11 and U13 · emailed 8 teams"). */
  function handlePublishDone(ids: string[], emailed: number) {
    setDivisions(prev => prev.map(g => (ids.includes(g.id) ? { ...g, scheduleVisibility: 'published', isClosed: true } : g)));
    setPublishOpen(false);
    say(PW.done(divisions.filter(d => ids.includes(d.id)).map(d => d.name), emailed));
  }

  /** One division's games off the public schedule — Unpublish's request, and each of Unpublish all's. */
  function unpublishDivision(divisionId: string): Promise<Response> {
    const orgQuery = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
    return fetch(`/api/admin/divisions${orgQuery}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'set-visibility', data: { id: divisionId, scheduleVisibility: 'unpublished' } }),
    });
  }

  function handleUnpublish(divisionId: string) {
    const name = divisions.find(d => d.id === divisionId)?.name ?? '';
    setFeedback({
      isOpen: true,
      title: W.unpublishTitle(name),
      message: W.unpublishBody(name),
      type: 'warning',
      confirmText: W.unpublishConfirm(name),
      onConfirm: async () => {
        const res = await unpublishDivision(divisionId);
        // F71: a refusal used to be dropped AND the division shown unpublished anyway.
        if (await refusedWrite(res, SCHEDULE_REFUSAL_TITLE.unpublish, SCHEDULE_REFUSAL.divisionFallback)) return;
        setDivisions(prev => prev.map(g => g.id === divisionId ? { ...g, scheduleVisibility: 'unpublished' } : g));
      },
    });
  }

  function handleUnpublishAll() {
    const published = divisions.filter(g => g.scheduleVisibility && g.scheduleVisibility !== 'unpublished');
    if (published.length === 0) return;
    setFeedback({
      isOpen: true,
      title: W.unpublishAllTitle(published.length),
      message: W.unpublishAllBody,
      items: published.map(g => ({ label: g.name })),
      type: 'warning',
      confirmText: W.unpublishAllConfirm(published.length),
      onConfirm: async () => {
        // A dropped connection: that division is still published, the rest still count.
        const replies = await Promise.all(published.map(g => unpublishDivision(g.id).catch(() => null)));
        // F71: one request per division, so it can partly succeed. Show unpublished only what the server
        // unpublished; name the divisions still published, with the server's reason.
        const went = (r: Response | null) => !!r && r.ok;
        const done = new Set(published.filter((_, i) => went(replies[i])).map(g => g.id));
        setDivisions(prev => prev.map(g => done.has(g.id) ? { ...g, scheduleVisibility: 'unpublished' } : g));
        const refusedAt = replies.findIndex(r => !went(r));
        if (refusedAt >= 0) {
          const fallback = done.size === 0 ? SCHEDULE_REFUSAL.divisionFallback : SCHEDULE_REFUSAL.partialFallback;
          const refused = replies[refusedAt];
          setFeedback({
            isOpen: true,
            title: SCHEDULE_REFUSAL_TITLE.unpublishAll,
            message: refused ? await readRefusal(refused, fallback) : fallback,
            items: published.filter(g => !done.has(g.id)).map(g => ({ label: g.name })),
            type: 'warning',
          });
        }
      },
    });
  }

  // Add game opens the game window to create (S2), on the shown division, stage and day.
  function openAdd() {
    setOpenGameId(null);
    setCreatingGame(true);
  }

  // All schedule writes go through the service-role games API. Direct browser-client
  // writes 403 — the `authenticated` role has no INSERT/UPDATE/DELETE grant on `games`.
  /**
   * F71 (Stage 3 defects pass): a single write the server refused says why, through the page's message window — the
   * route's own reason, or our words when it has none (lib/schedule-words.ts). True when the write was refused, so
   * the caller stops.
   */
  async function refusedWrite(res: Response, title: string, fallback?: string): Promise<boolean> {
    if (res.ok) return false;
    setFeedback({ isOpen: true, title, message: await readRefusal(res, fallback), type: 'warning' });
    return true;
  }

  async function gamesApi(method: 'POST' | 'PATCH', body: Record<string, unknown>) {
    const orgQuery = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
    const res = await fetch(`/api/admin/games${orgQuery}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.error || 'The request failed. Please try again.');
    }
  }

  /**
   * The game-order rule (Stage 9, `lib/game-order.ts`): the server's own sentence when this change puts a game before
   * one it waits for (its Semifinals, its division's pool play), else null. Only a problem the change CREATES (A2).
   */
  function gameOrderProblem(change: OrderChangeInput['change'], field?: OrderField): string | null {
    return orderRefusalForChange(orderChange(change, field));
  }
  /** The rule's one-game question on the page's games: the drag's red spot, the move sheet's and the game window's lines. */
  function orderChange(change: OrderChangeInput['change'], field?: OrderField): OrderChangeInput {
    return { games, change, divisions, tournament: currentTournament, teams, field };
  }

  /**
   * Add game's bracket (A9, Stage 9): the bracket of the source picked; else the division's one bracket, so its Winner /
   * Loser slots resolve; the first hand-added game mints its own id (`mint`; advancement is scoped by it). Several
   * brackets and no pick: none, and the rule reads its sources as every game they could mean.
   */
  function addedGameBracket(form: GameWindowForm): { bracketId: string | null; bracketLabel: string | null; mint: boolean } {
    const inDivision = games.filter(g => g.isPlayoff && g.divisionId === form.divisionId && g.bracketId);
    const picked = form.bracketId ? inDivision.find(g => g.bracketId === form.bracketId) : undefined;
    if (picked) return { bracketId: picked.bracketId ?? null, bracketLabel: picked.bracketLabel ?? null, mint: false };
    const ids = Array.from(new Set(inDivision.map(g => g.bracketId)));
    if (ids.length === 1) return { bracketId: ids[0] ?? null, bracketLabel: inDivision[0].bracketLabel ?? null, mint: false };
    return { bracketId: null, bracketLabel: null, mint: ids.length === 0 };
  }
  /** Add game's form as the game-order rule reads it (the window's red line and the save's own check). */
  function addedGameChange(form: GameWindowForm, bracketId: string | null): OrderChangeInput['change'] {
    const playoff = form.stage === 'playoff';
    return {
      divisionId: form.divisionId || null, isPlayoff: playoff, bracketId, bracketCode: null,
      homePlaceholder: playoff ? form.homePlaceholder || null : null, awayPlaceholder: playoff ? form.awayPlaceholder || null : null,
      date: form.date || null, time: form.time || null, durationMinutes: lengthOfBox(form.durationMinutes),
      homeTeamId: form.homeTeamId || null, awayTeamId: form.awayTeamId || null,
    };
  }
  /** The game window's red line (tab 3): Add game's form, or an edit of a game, as the server would judge it. */
  function windowOrderLine(form: GameWindowForm, gameId: string | null, field: OrderField) {
    if (!gameId) return orderLineForChange(orderChange(addedGameChange(form, addedGameBracket(form).bracketId), field));
    const self = games.find(g => g.id === gameId);
    if (!self) return null;
    return orderLineForChange(orderChange({
      id: gameId, date: form.date || null, time: form.time || null, durationMinutes: lengthOfBox(form.durationMinutes),
      ...(self.isPlayoff ? { homePlaceholder: form.homePlaceholder || null, awayPlaceholder: form.awayPlaceholder || null } : {}),
    }, field));
  }
  /** The read view's line under When (A5): the game's earliest pair, from its own side. */
  function windowOrderRead(g: Game) {
    const pairs = orderById.get(g.id);
    return pairs?.length ? orderReadWords(pickOrderProblem(pairs, g.id), orderGameMap, g.id) : null;
  }

  /** Add game's Save — the window's create mode asks, it never autosaves (24 September). The Add window's wiring. */
  async function createGame(form: GameWindowForm) {
    const isPlayoffGame = form.stage === 'playoff';
    // A round robin drawn by slot takes slots, not teams (the division's slots decide, as the Add window did).
    const slots = isPlayoffGame ? [] : await loadSlots(form.divisionId);
    const slotMode = slots.length > 0;
    const homeSlot = slotMode ? slots.find(sl => sl.id === form.homeSlotId) : undefined;
    const awaySlot = slotMode ? slots.find(sl => sl.id === form.awaySlotId) : undefined;
    // Bracket codes are internal wiring, never typed: a hand-added playoff game gets a fresh, collision-free code.
    const code = isPlayoffGame
      ? nextManualBracketCode(games.filter(g => g.isPlayoff && g.divisionId === form.divisionId), form.homePlaceholder, form.awayPlaceholder)
      : undefined;
    const place = placeOfWhere(form.where);
    const length = parseInt(form.durationMinutes, 10);
    const data: Record<string, unknown> = {
      tournamentId: tournamentId ?? '',
      divisionId: form.divisionId,
      homeTeamId: slotMode ? null : (form.homeTeamId || null),
      awayTeamId: slotMode ? null : (form.awayTeamId || null),
      homeSlotId: homeSlot?.id,
      awaySlotId: awaySlot?.id,
      homePlaceholder: homeSlot?.displayName,
      awayPlaceholder: awaySlot?.displayName,
      date: form.date,
      time: form.time,
      durationMinutes: Number.isFinite(length) && length > 0 ? Math.min(600, length) : null,
      // A picked venue (its words are derived on the server), or typed words, or nothing.
      location: place.location ?? '',
      venueId: place.venueId ?? undefined,
      venueFacilityId: place.venueFacilityId ?? undefined,
      notes: form.notes.trim() || undefined,
      status: 'scheduled',
      bracketCode: code,
    };
    if (isPlayoffGame && code) {
      data.isPlayoff = true;
      data.homeTeamId = form.homeTeamId || null;
      data.awayTeamId = form.awayTeamId || null;
      data.homePlaceholder = form.homePlaceholder || null;
      data.awayPlaceholder = form.awayPlaceholder || null;
      const bracket = addedGameBracket(form);
      data.bracketId = bracket.bracketId ?? (bracket.mint ? crypto.randomUUID() : null);
      if (bracket.bracketLabel) data.bracketLabel = bracket.bracketLabel;
    }
    // A playoff game before what it waits for, or a pool game run past a playoff game's start (A7). The window's own
    // red line already holds Add game; this is the same judgement on the form as sent.
    const problem = gameOrderProblem(addedGameChange(form, (data.bracketId as string | null) ?? null));
    if (problem) throw new Error(problem);
    const orgQuery = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
    const res = await fetch(`/api/admin/games${orgQuery}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create', tournamentId, games: [data] }),
    });
    if (!res.ok) throw new Error(await readRefusal(res, SCHEDULE_REFUSAL.gameFallback));
    setCreatingGame(false);
    await reloadGames();
  }

  /**
   * THE GAME WINDOW'S LINES BEFORE THE SAVE (Scheduling simplicity pass, Session A, ruling 10): who is already on the club's
   * field at the typed day and time, and whether it is the club's time — asked of the generators' own before-save route,
   * which never compares the tournament's games with each other (that stays the window's own red line). A failed ask says
   * nothing: the save still answers as it did.
   */
  async function checkGamePlace(q: GamePlaceAsk): Promise<GameLiveCheck | null> {
    if (!currentTournament || !q.venueId || !q.date || !q.time) return null;
    const orgQuery = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
    const res = await fetch(`/api/admin/tournaments/${encodeURIComponent(currentTournament.id)}/club-clashes${orgQuery}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ games: [{ key: 'live', date: q.date, time: q.time, venueId: q.venueId, venueFacilityId: q.venueFacilityId, durationMinutes: q.minutes }] }),
    }).catch(() => null);
    if (!res?.ok) return null;
    const reply = await res.json().catch(() => null) as {
      findings?: Record<string, Parameters<typeof clashLine>[0]>; clubTime?: Record<string, ClubTime>; readsPermits?: boolean;
    } | null;
    if (!reply) return null;
    const venue = venues.find(v => v.id === q.venueId);
    const findings = reply.findings?.live ?? [];
    return {
      crossLine: findings.length ? clashLine(findings, {
        sport: currentTournament.sport,
        venueName: venue?.name ?? '',
        facilityName: venue?.facilities?.find(f => f.id === q.venueFacilityId)?.name ?? null,
        kinds: venue?.facilities?.map(f => f.facilityType),
      }) : null,
      // A tournament is never a booker the club gives time to: only a date off is said (booker '').
      timeLine: clubTimeLine(reply.clubTime?.live, { sport: currentTournament.sport, booker: '', noun: 'game' }),
      readsPermits: !!reply.readsPermits,
    };
  }

  /**
   * The game window's save (S2): only the fields that changed, through the games route's `update` — the same writer as
   * before, so the route's own checks and the published-game alerts (B2.3) hold. A refusal throws the route's reason,
   * which the window's save word shows with Retry; the club's amber line comes back from the reply (Club Tier 6a).
   */
  async function saveGameFields(gameId: string, patch: GamePatch, opts: { undo?: boolean } = {}): Promise<GameSaveReply> {
    const self = games.find(g => g.id === gameId);
    const reply = await writeGameFields(gameId, patch, self);
    // A change of day, start or place is a MOVE: it ends in the notice with Undo (A36), wherever it was made.
    const moved = 'date' in patch || 'time' in patch || 'venueId' in patch || 'location' in patch;
    if (self && moved && opts.undo !== false) {
      const before = placeOf(self);
      const after = {
        date: patch.date ?? self.date, time: patch.time ?? self.time,
        venueId: 'venueId' in patch ? patch.venueId ?? null : before.venueId,
        venueFacilityId: 'venueFacilityId' in patch ? patch.venueFacilityId ?? null : before.venueFacilityId,
        location: 'location' in patch ? patch.location ?? null : before.location,
      };
      const otherDay = (after.date ?? '') !== (before.date ?? '');
      const w = placeWords(after, otherDay);
      say(MW.moved(w.when, w.where), { label: MW.undo, onAction: () => { void putBack(gameId, before, after, otherDay); } });
    }
    return reply;
  }

  /** A game's place as a move's "before": its day, start and diamond (or typed words). */
  function placeOf(g: Game) {
    return {
      date: g.date ?? null, time: g.time ? g.time.slice(0, 5) : null,
      venueId: g.venueId ?? null, venueFacilityId: g.venueFacilityId ?? null,
      location: g.venueId ? null : (g.location?.trim() || null),
    };
  }
  /** "5:30 p.m." + "Diamond 3" — the day too when it changed ("Sat, Oct 10, 5:30 p.m."). Results' field words. */
  function placeWords(p: ReturnType<typeof placeOf>, otherDay: boolean) {
    const when = [otherDay && p.date ? formatShortWeekdayDate(p.date) : '', p.time ? formatTime(p.time) : ''].filter(Boolean).join(', ');
    const where = resolveGameFieldLabel({ venueId: p.venueId ?? undefined, venueFacilityId: p.venueFacilityId ?? undefined, location: p.location ?? '' }, venues);
    return { when, where };
  }
  /** Undo: the game back where it was — the same writer, so the overlap rule holds (its old place may be taken) — and
   *  only while it is still where this move left it: a second move, or another admin's, is never undone by this one. */
  async function putBack(gameId: string, before: ReturnType<typeof placeOf>, after: ReturnType<typeof placeOf>, otherDay: boolean) {
    const now = gamesRef.current.find(g => g.id === gameId);
    const here = now ? placeOf(now) : null;
    if (!here || here.date !== after.date || here.time !== (after.time ? after.time.slice(0, 5) : null)
      || (here.venueFacilityId ?? null) !== (after.venueFacilityId ?? null) || (here.venueId ?? null) !== (after.venueId ?? null)) {
      say(MW.movedSince);
      return;
    }
    try {
      await saveGameFields(gameId, {
        ...(before.date ? { date: before.date } : {}), ...(before.time ? { time: before.time } : {}),
        venueId: before.venueId, venueFacilityId: before.venueFacilityId, location: before.location,
      }, { undo: false });
      const w = placeWords(before, otherDay);
      say(MW.putBack(w.when, w.where, otherDay));
    } catch (e) {
      setFeedback({ isOpen: true, title: SCHEDULE_REFUSAL_TITLE.saveGame, message: e instanceof Error ? e.message : SCHEDULE_REFUSAL.gameFallback, type: 'warning' });
    }
  }

  /**
   * A move from the timeline: a drop (a published game asks once, A36) or the phone's sheet (its lime already said who
   * it tells). The block lands at once and goes back if the server refuses; the move ends in the notice with Undo.
   */
  async function moveGame(gameId: string, to: MoveTarget, how: 'drop' | 'sheet') {
    const g = games.find(x => x.id === gameId);
    if (!g) return;
    if (how === 'drop' && livePublished(g) && !(await askMove(g, startsInUrgentLane(to.date, to.time, Date.now())))) return;
    setCrossNote(null);
    setPermitNote(null);
    setGames(prev => prev.map(x => x.id === gameId
      ? { ...x, date: to.date, time: to.time, venueId: to.venueId ?? undefined, venueFacilityId: to.venueFacilityId ?? undefined }
      : x));
    try {
      const reply = await saveGameFields(gameId, { date: to.date, time: to.time, venueId: to.venueId, venueFacilityId: to.venueFacilityId, location: to.location });
      setCrossNote(reply.crossLine);
      setPermitNote(reply.permitLine ?? null);
    } catch (e) {
      // Refused (a second admin's change, a stale screen): the game snaps back and the move's own notice says why, in
      // its error face, until closed (Stage 9, tab 6). Nothing was written, so nobody was told.
      setGames(prev => prev.map(x => (x.id === gameId ? g : x)));
      setNotice({ key: Date.now(), message: MW.notMoved(e instanceof Error ? e.message : SCHEDULE_REFUSAL.gameFallback), error: true });
      // The copy put back was taken before any question: the schedule as it stands now replaces it.
      void reloadGames();
    }
  }
  /** The rain delay is done (posted or skipped): the notice says what changed, with Undo for the whole batch (A42). */
  function rainDelayDone(done: RainDelayDone) {
    setShowShiftDay(false);
    void reloadGames();
    if (done.moved === 0 && done.cancelled === 0) return;
    say(RW.done(done.moved, done.cancelled, done.shiftMinutes), { label: MW.undo, onAction: () => { void undoRainDelay(done); } });
  }
  async function undoRainDelay(done: RainDelayDone) {
    if (done.posted && !(await new Promise<boolean>(answer => setRainUndoAsk({ answer })))) return;
    const orgQuery = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
    const res = await fetch(`/api/admin/games${orgQuery}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'bulk-restore',
        tournamentId,
        // Back to where each game was — and only if it is still where the delay put it.
        restores: done.shifts.map(sh => ({ id: sh.id, date: sh.from.date, time: sh.from.time, at: sh.to })),
        reinstateIds: done.cancelIds,
      }),
    });
    if (await refusedWrite(res, SCHEDULE_REFUSAL_TITLE.saveGame)) { void reloadGames(); return; }
    await reloadGames();
    say(RW.undone);
  }

  /** A game whose teams are told when it moves: its division is published and it is still to play. */
  function livePublished(g: Game) {
    return g.status === 'scheduled' && divisions.find(d => d.id === g.divisionId)?.scheduleVisibility === 'published';
  }

  /** The games route's `update`, for one game: only the keys that changed. Throws the route's reason when refused. */
  async function writeGameFields(gameId: string, patch: GamePatch, self: Game | undefined): Promise<GameSaveReply> {
    if (!self) throw new Error(SCHEDULE_REFUSAL.gameFallback);
    // Every game, pool or playoff (A7): its time, its length or what it waits for.
    if ('date' in patch || 'time' in patch || 'durationMinutes' in patch || 'homePlaceholder' in patch || 'awayPlaceholder' in patch) {
      const field: OrderField = 'date' in patch || 'time' in patch ? 'when' : 'durationMinutes' in patch ? 'length' : 'sources';
      const problem = gameOrderProblem({
        id: gameId,
        ...('date' in patch ? { date: patch.date ?? null } : {}),
        ...('time' in patch ? { time: patch.time ?? null } : {}),
        ...('durationMinutes' in patch ? { durationMinutes: patch.durationMinutes ?? null } : {}),
        ...('homePlaceholder' in patch ? { homePlaceholder: patch.homePlaceholder ?? null } : {}),
        ...('awayPlaceholder' in patch ? { awayPlaceholder: patch.awayPlaceholder ?? null } : {}),
      }, field);
      if (problem) throw new Error(problem);
    }
    const orgQuery = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
    const res = await fetch(`/api/admin/games${orgQuery}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update', id: gameId, ...patch }),
    });
    if (!res.ok) {
      const reason = await readRefusal(res, SCHEDULE_REFUSAL.gameFallback);
      // The refusal can be BECAUSE the game changed (scored a moment ago): re-read, quietly.
      void reloadGames();
      throw new Error(reason);
    }
    const reply = await res.json().catch(() => ({})) as { crossProgram?: { findings?: Record<string, Parameters<typeof clashLine>[0]>; permitLines?: Record<string, string> } };
    await reloadGames();
    const findings = reply.crossProgram?.findings?.[gameId] ?? [];
    const permitLine = reply.crossProgram?.permitLines?.[gameId] || null;
    if (findings.length === 0) return { crossLine: null, permitLine };
    const venueId = 'venueId' in patch ? patch.venueId : self.venueId;
    const facilityId = 'venueFacilityId' in patch ? patch.venueFacilityId : self.venueFacilityId;
    const venue = venues.find(v => v.id === venueId);
    return {
      permitLine,
      crossLine: clashLine(findings, {
        sport: currentTournament?.sport,
        venueName: venue?.name ?? '',
        facilityName: venue?.facilities?.find(f => f.id === facilityId)?.name ?? null,
        kinds: venue?.facilities?.map(f => f.facilityType),
      }),
    };
  }

  // F71: Cancel Game and Reinstate used to drop a refusal (a final result, a completed event) without a word.
  /** `onReply`: the success reply's body (the cancel says whether a playoff slot still waits on the standings, A2). */
  async function patchGameStatus(id: string, action: 'cancel' | 'revert-to-scheduled', onReply?: (body: Record<string, unknown>) => void): Promise<boolean> {
    const orgParam = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
    const res = await fetch(`/api/admin/games${orgParam}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, id }),
    });
    // Putting a cancelled game back from its window, refused by the game-order rule (Stage 9, tab 6): the sentence is
    // the window's red line beside the button, not a message window (One Window).
    if (!res.ok && action === 'revert-to-scheduled' && openGameId === id) {
      const line = orderLineOfReply(await res.clone().json().catch(() => null));
      if (line) {
        setReinstateRefusal({ gameId: id, ...line });
        await reloadGames();
        return false;
      }
    }
    setReinstateRefusal(null);
    if (res.ok && onReply) onReply(await res.clone().json().catch(() => ({})));
    const refused = await refusedWrite(res, action === 'cancel' ? SCHEDULE_REFUSAL_TITLE.cancelGame : SCHEDULE_REFUSAL_TITLE.reinstateGame);
    await reloadGames();
    return !refused;
  }
  // Undo puts back day, time and diamond, and un-cancels (A36).
  const markScheduled = async (id: string) => {
    if (await patchGameStatus(id, 'revert-to-scheduled')) {
      setCancelEnded(prev => { if (!prev.has(id)) return prev; const next = new Set(prev); next.delete(id); return next; });
      say(MW.backOn);
    }
  };
  const markCancelled = async (id: string) => {
    const game = games.find(g => g.id === id);
    // Followers hear of a published game's cancel (Tournament Plus alerts). A game starting within 6 hours is the alerts'
    // urgent lane — the notice goes out in minutes and Undo may come too late — so that one asks first; every other
    // cancel is one press, because its notice is held 10 minutes and an Undo inside that tells nobody.
    const told = !!game && canAlertFollowers && livePublished(game);
    const soon = told && !!game && !!game.date && !!game.time && startsInUrgentLane(game.date, game.time, Date.now());
    if (game && soon && !(await askMove(game, true, 'cancel'))) return;
    // This press ends the round robin (read before it), and the server's reply says no standings slot is left waiting.
    const ends = roundRobinEndedBy([id], games).length > 0;
    let filled = false;
    if (await patchGameStatus(id, 'cancel', body => { filled = body.playoffSlotsWaiting === false; })) {
      if (ends && filled) setCancelEnded(prev => new Set(prev).add(id));
      say(told ? (soon ? MW.cancelledSoon : MW.cancelledHeld) : MW.cancelled, { label: MW.undo, onAction: () => { void markScheduled(id); } });
    }
  };

  async function toggleGeneratorLock(id: string, nextLocked: boolean) {
    const orgParam = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
    const res = await fetch(`/api/admin/games${orgParam}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update', id, generatorLocked: nextLocked }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setFeedback({
        isOpen: true,
        title: nextLocked ? SCHEDULE_REFUSAL_TITLE.keepGame : SCHEDULE_REFUSAL_TITLE.releaseGame,
        message: data.error || 'The schedule could not be updated. Confirm the latest schedule migration has been applied, then try again.',
        type: 'warning',
      });
      return;
    }
    await reloadGames();
  }

  // ── The score, from the game window (owner 2026-10-19): Results' own editor and Results' own four writes, so a score
  // entered here is the score entered there. Each write re-reads the games before the editor closes, so the window
  // reads the new result; the server advances the bracket. Revert asks first, as it does on Results. ──
  const canFinalize = !!userRole && hasCapability(userRole, userCapabilities, 'seal_tournaments');
  const scorePublished = (id: string) => emitScorePublished({
    gameId: id, orgSlug: orgSlug ?? '', tournamentSlug: currentTournament?.slug ?? '', isDraft: currentTournament?.status === 'draft',
  });
  // The write has landed: a re-read that fails is never the editor's error (the score saved; a retry would send it twice).
  const rereadAfterScore = () => reloadGames().catch(() => {});
  const scoreActions: EditorActions = {
    onSaveScore: async (id, homeScore, awayScore, playedNext, playedNextIds) => {
      await sendScoreAction(orgSlug, { action: 'submit-score', id, homeScore, awayScore, playedNext, playedNextIds });
      await rereadAfterScore();
    },
    onForfeit: async (id, winningSide) => {
      await sendScoreAction(orgSlug, { action: 'forfeit', id, winningSide });
      scorePublished(id);
      await rereadAfterScore();
    },
    onFinalize: async id => {
      await sendScoreAction(orgSlug, { action: 'finalize', id });
      scorePublished(id);
      await rereadAfterScore();
    },
    onRevert: id => {
      setFeedback({
        isOpen: true,
        title: 'Revert score?',
        message: 'This will clear the score and mark the game as scheduled. This action cannot be undone.',
        type: 'warning',
        onConfirm: async () => {
          try {
            await sendScoreAction(orgSlug, { action: 'revert-score', id });
            await rereadAfterScore();
          } catch (e) {
            setFeedback({ isOpen: true, title: 'Revert failed', message: e instanceof Error ? e.message : 'Revert failed — please try again.', type: 'danger' });
          }
        },
      });
    },
  };

  function handleDeleteRequest(id: string) {
    const game = games.find(g => g.id === id);
    const code = game?.isPlayoff ? game.bracketCode : undefined;
    // Later bracket games whose Seed/Winner/Loser slot points at THIS game's
    // winner/loser. Removing this game would orphan them, so we reset those slots
    // to TBD (cascade-clear) to keep the bracket consistent. Scoped to the same
    // bracket so split/tiered pools with shared codes don't cross-clear.
    const refsFor = (g: Game, side: 'home' | 'away') => {
      const ph = side === 'home' ? g.homePlaceholder : g.awayPlaceholder;
      return ph === `Winner ${code}` || ph === `Loser ${code}`;
    };
    const dependents = code
      ? games.filter(g =>
          g.id !== id && g.isPlayoff && g.divisionId === game!.divisionId &&
          (game!.bracketId ? g.bracketId === game!.bracketId : true) &&
          (refsFor(g, 'home') || refsFor(g, 'away')))
      : [];
    const items = dependents.flatMap(d => {
      const out: { label: string }[] = [];
      // The game and the slot in words ("Final — Away (Semifinal 1 winner) → TBD"), never the stored codes (FIN, Winner SF1).
      const name = d.bracketCode ? bracketGameLabel(d.bracketCode) : 'Game';
      if (refsFor(d, 'home')) out.push({ label: `${name} — Home (${slotWords(d.homePlaceholder)}) → TBD` });
      if (refsFor(d, 'away')) out.push({ label: `${name} — Away (${slotWords(d.awayPlaceholder)}) → TBD` });
      return out;
    });

    setFeedback({
      isOpen: true,
      // Scheduling simplicity pass 4a: the door, the question and the button say one verb (were "Remove game?" / "Confirm").
      title: dependents.length ? GW.deleteQuestion.titleWithLinked : GW.deleteQuestion.title,
      message: dependents.length
        ? 'This game feeds later bracket games. Deleting it sets those spots back to TBD so the bracket stays consistent. You can fill them in again afterward.'
        : 'This permanently deletes the game from the schedule.',
      items: dependents.length ? items : undefined,
      type: 'danger',
      confirmText: dependents.length ? 'Delete and reset' : GW.deleteQuestion.button,
      onConfirm: async () => {
        try {
          for (const d of dependents) {
            const updates: Record<string, unknown> = { action: 'update', id: d.id };
            if (refsFor(d, 'home')) { updates.homePlaceholder = null; updates.homeTeamId = null; }
            if (refsFor(d, 'away')) { updates.awayPlaceholder = null; updates.awayTeamId = null; }
            await gamesApi('PATCH', updates);
          }
          await gamesApi('POST', { action: 'delete-game', tournamentId: currentTournament?.id, gameIds: [id] });
          setOpenGameId(open => (open === id ? null : open));
          await reloadGames();
        } catch (e) {
          setFeedback({
            isOpen: true,
            title: 'Could not delete game',
            message: e instanceof Error ? e.message : 'Deleting the game failed. Please try again.',
            type: 'warning',
          });
        }
      }
    });
  }

  // Delete the whole playoff bracket for the active division (then "Build Bracket"
  // reappears so the organizer can rebuild it).
  function handleClearBracket() {
    const divId = playoffBuilderDivisionId;
    const count = games.filter(g => g.isPlayoff && g.divisionId === divId).length;
    if (!divId || count === 0) return;
    setFeedback({
      isOpen: true,
      title: 'Clear the whole bracket?',
      message: `This permanently removes all ${count} playoff game${count === 1 ? '' : 's'} for this division, including any scores already recorded — this cannot be undone. You can build a new bracket afterward.`,
      type: 'danger',
      confirmText: 'Clear bracket',
      onConfirm: async () => {
        try {
          await gamesApi('POST', { action: 'delete-division-playoff-games', divisionId: divId });
          // Clear now lives inside the bracket editor — exit it once the bracket is emptied.
          setEditingBracket(false);
          setBracketFocusGameId(undefined);
          refresh();
        } catch (e) {
          setFeedback({
            isOpen: true,
            title: 'Could not clear bracket',
            message: e instanceof Error ? e.message : 'Clearing the bracket failed. Please try again.',
            type: 'warning',
          });
        }
      },
    });
  }

  // A venue added from here re-reads the list; a game picks it in its own window (the field lists the venues).
  async function handleVenueSaved() {
    const orgParam = orgSlug ? `&orgSlug=${encodeURIComponent(orgSlug)}` : '';
    const res = await fetch(`/api/admin/venues?tournamentId=${encodeURIComponent(currentTournament!.id)}${orgParam}`);
    const updated: Venue[] = res.ok ? await res.json() : [];
    setVenues(updated);
    setAddVenueOpen(false);
  }

  const facilityLaneById = useMemo(() => new Map(facilityLanes.map(lane => [lane.id, lane])), [facilityLanes]);
  const scheduled = useMemo(() => games.map(game => {
    if (!game.scheduleFacilityLaneId || game.scheduleFacilityLaneLabel) return game;
    const lane = facilityLaneById.get(game.scheduleFacilityLaneId);
    return lane ? { ...game, scheduleFacilityLaneLabel: lane.label } : game;
  }), [games, facilityLaneById]);

  // ── The day, the Filter and Search (S1, A33) ────────────────────────────────────────────────────────────────
  const today = scheduleToday;
  const days = useMemo(() => eventDays(scheduled, currentTournament), [scheduled, currentTournament]);
  const day = chosenDay && days.includes(chosenDay) ? chosenDay : openingDay(days, today);
  const shownView: ScheduleView = view === 'bracket' && !hasPlayoffStage ? 'day' : view;
  const stateById = useMemo(
    () => new Map(scheduled.map(g => [g.id, scheduleStateOf(g, divisions, currentTournament, nowMs, today)] as const)),
    [scheduled, divisions, currentTournament, nowMs, today],
  );
  const stateOf = useCallback((g: Game): ScheduleState => stateById.get(g.id) ?? 'scheduled', [stateById]);
  // The clash check, once for every view (walk §294, ruled 2026-10-12), kept to games still to play — a played game's
  // gap no longer matters: the Timeline's colours, a row's chip and the Filter's Conflicts group all read this one map,
  // so "Show them" never opens on a flag the Filter cannot find. It flags BOTH games of a tight pair.
  const conflictMap = useMemo(() => {
    if (!currentTournament) return new Map<string, ConflictInfo>();
    const all = buildConflictMap(overlapPool(scheduled, teams), divisions, currentTournament);
    return new Map([...all].filter(([id, info]) => toPlayConflict(stateById.get(id) ?? 'scheduled', info.kind)));
  }, [scheduled, teams, divisions, currentTournament, stateById]);
  // The game-order rule (Stage 9, tab 1): every pair out of order on open, BOTH games of each (A5), kept to games still to
  // play like a clash. Nothing is locked (A2): the chip says it, the organizer moves either game.
  const orderGames = useMemo(() => scheduled.map(g => orderWordsGameOf(g, divisions, teams)), [scheduled, divisions, teams]);
  const orderLengths = useMemo(() => orderLengthsOf(divisions, currentTournament), [divisions, currentTournament]);
  // The rule runs on the games alone; the minute-by-minute `stateById` only decides which pairs still count.
  const orderAll = useMemo(() => orderProblemsById(findOrderProblems(orderGames, orderLengths)), [orderGames, orderLengths]);
  const orderById = useMemo(
    () => new Map([...orderAll].filter(([id]) => toPlayConflict(stateById.get(id) ?? 'scheduled', 'order'))),
    [orderAll, stateById],
  );
  const orderGameMap = useMemo(() => new Map(orderGames.map(g => [g.id, g])), [orderGames]);
  /** Every conflict a game has (the Filter finds it under each, A12) and the one its chip says (`shownConflict`). */
  const conflictsOf = useCallback((g: Game): ScheduleConflict[] => {
    const out: ScheduleConflict[] = [];
    const clash = conflictMap.get(g.id)?.kind;
    if (clash) out.push(clash);
    if (orderById.has(g.id)) out.push('order');
    return out;
  }, [conflictMap, orderById]);
  const conflictOf = useCallback((g: Game) => shownConflict(conflictsOf(g)), [conflictsOf]);
  const searched = scheduled.filter(g => matchesScheduleSearch(
    resolveTeam(g.homeTeamId, g.homePlaceholder), resolveTeam(g.awayTeamId, g.awayPlaceholder), search));
  const filtered = searched.filter(g => matchesScheduleFilter(g, stateOf(g), filter, conflictsOf(g)));
  // The Bracket view's Filter (owner 2026-10-19): the arrows are its division and every game in it is a playoff, so a
  // Division or Stage pick made in another view rests here — out of the menu and the line, never emptying the bracket
  // — and is back in Day or All games. What still narrows a bracket (Conflicts, Status, the field) or a Search lists
  // the games it matches, and the view says so.
  const bracketFilter: ScheduleFilter = { ...filter, divisions: [], stages: [] };
  const bracketMatched = searched.filter(g => matchesScheduleFilter(g, stateOf(g), bracketFilter, conflictsOf(g)));
  const filteredIds = new Set(filtered.map(g => g.id));
  const dayGames = filtered.filter(g => g.date === day);
  // Bracket view's export reads the Filter that view shows, never a resting Division or Stage pick it cannot see.
  const exportGames = shownView === 'day' || shownView === 'timeline' ? dayGames : shownView === 'bracket' ? bracketMatched : filtered;

  // The per-division features (the bracket, Add game's division, the generators' defaults, temporary lanes) read ONE
  // division when the Bracket view or the Filter names one; otherwise every division.
  const bracketDivision = divisions.find(d => d.id === bracketDivisionId)
    ?? divisions.find(d => scheduled.some(g => g.isPlayoff && g.divisionId === d.id))
    ?? divisions[0];
  const filterGroup = shownView === 'bracket' ? (bracketDivision?.id ?? 'all') : filter.divisions.length === 1 ? filter.divisions[0] : 'all';
  const selectedDivisionIds = filterGroup === 'all' ? new Set(divisions.map(d => d.id)) : new Set([filterGroup]);
  // Add game's stage: a playoff game from the Bracket view (or in a bracket-only event), a round-robin game elsewhere.
  const viewMode: 'pool' | 'playoff' = shownView === 'bracket' || !hasRoundRobinStage ? 'playoff' : 'pool';
  const divisionGames = scheduled.filter(g => selectedDivisionIds.has(g.divisionId));
  // A bracket reads every one of its games, whatever the Filter (S6: a played semifinal no longer reads "No bracket").
  const bracketGames = bracketDivision ? scheduled.filter(g => g.isPlayoff && g.divisionId === bracketDivision.id) : [];
  const bracketFocus = filtersOn(bracketFilter) > 0 || search.trim() !== '' ? new Set(bracketMatched.map(g => g.id)) : null;
  // A coin toss still owed (S7): the standings engine's own flags, read by the one reading Results and the dashboard use.
  const tosses = useMemo(
    () => pendingCoinTosses({ divisions, teams, games: scheduled, settings: currentTournament?.settings }),
    [divisions, teams, scheduled, currentTournament?.settings],
  );
  const unresolvedLaneGameCounts = divisionGames.reduce((map, game) => {
    if (game.scheduleFacilityLaneId && !game.venueId && !game.venueFacilityId) {
      map.set(game.scheduleFacilityLaneId, (map.get(game.scheduleFacilityLaneId) ?? 0) + 1);
    }
    return map;
  }, new Map<string, number>());
  const unresolvedFacilityLanes = facilityLanes
    .filter(lane => selectedDivisionIds.has(lane.divisionId) && !lane.resolvedVenueId && unresolvedLaneGameCounts.has(lane.id))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
  // Phase 3 — hand-typed field names awaiting review. Tournament-wide (not division-scoped), so
  // resolving a name never leaves a puzzling remainder behind the division filter.
  //
  // Derived here rather than fetched: the review model is a pure function of games + venues, both
  // of which this page already loads on every refresh, so asking the server for it would re-read
  // the same two tables on every schedule action for a panel most tournaments never open.
  const locationPlan: LocationResolvePlan | null = useMemo(() => {
    if (games.length === 0) return null;
    return buildLocationResolvePlan(games, {
      venues: venues.map(venue => ({ id: venue.id, name: venue.name })),
      facilities: venues.flatMap(venue =>
        (venue.facilities ?? []).map(facility => ({ id: facility.id, venueId: venue.id, name: facility.name })),
      ),
    });
  }, [games, venues]);

  // Phase 3 — "leave as typed text" is a legitimate answer, but nothing in the database can
  // remember it (Phases 1-3 are migration-free by design), so an organizer who deliberately
  // keeps their typed names would be nagged forever. Dismissal is keyed to the EXACT set of
  // names, so a newly typed one raises the banner again rather than hiding behind the old
  // decision. Browser-scoped and deliberately so — this is a nudge, not a record.
  const locationTokenSignature = useMemo(
    () => (locationPlan?.typedGroups ?? []).map(group => group.token).sort().join('|'),
    [locationPlan],
  );
  const locationDismissKey = tournamentId ? `flhq.locresolve.dismissed.${tournamentId}` : null;
  useEffect(() => {
    if (!locationDismissKey || !locationTokenSignature) {
      setLocationBannerDismissed(false);
      return;
    }
    try {
      setLocationBannerDismissed(window.localStorage.getItem(locationDismissKey) === locationTokenSignature);
    } catch {
      setLocationBannerDismissed(false);
    }
  }, [locationDismissKey, locationTokenSignature]);
  const dismissLocationBanner = useCallback(() => {
    setLocationBannerDismissed(true);
    if (!locationDismissKey) return;
    try { window.localStorage.setItem(locationDismissKey, locationTokenSignature); } catch { /* private mode */ }
  }, [locationDismissKey, locationTokenSignature]);

  // Schedule health across EVERY division (S1 — it scored one division at a time), for its one row at the day's foot.
  const healthMetrics = useMemo(() => {
    if (!currentTournament || scheduled.length === 0) return null;
    // THE event's health — the dashboard reads the same call, so the two show one number.
    return buildEventScheduleHealth({
      games: scheduled,
      teams,
      divisions,
      tournament: currentTournament,
      // Draft rules drive the live preview as the organizer adjusts them.
      rules: healthRules,
    });
  }, [currentTournament, scheduled, teams, divisions, healthRules]);

  function clearScheduleFilters() {
    setSearch('');
    setFilter(NO_SCHEDULE_FILTER);
  }

  function openResolveFacilities() {
    setResolveFacilitiesError(null);
    setFacilityLaneSelections(Object.fromEntries(unresolvedFacilityLanes.map(lane => [
      lane.id,
      lane.resolvedVenueFacilityId
        ? `facility:${lane.resolvedVenueFacilityId}`
        : lane.resolvedVenueId
          ? `venue:${lane.resolvedVenueId}`
          : '',
    ])));
    setResolveFacilitiesOpen(true);
  }

  function parseFacilitySelection(value: string): { venueId: string | null; venueFacilityId: string | null } {
    if (!value) return { venueId: null, venueFacilityId: null };
    const [kind, id] = value.split(':');
    if (kind === 'facility') {
      const venue = venues.find(item => item.facilities?.some(facility => facility.id === id));
      return { venueId: venue?.id ?? null, venueFacilityId: id };
    }
    return { venueId: id, venueFacilityId: null };
  }

  async function resolveTemporaryFacilities() {
    setResolveFacilitiesError(null);
    const mappings = unresolvedFacilityLanes.map(lane => ({
      laneId: lane.id,
      ...parseFacilitySelection(facilityLaneSelections[lane.id] ?? ''),
    }));
    if (mappings.some(mapping => !mapping.venueId)) {
      setResolveFacilitiesError('Select a venue or facility for every temporary facility.');
      return;
    }

    setResolvingFacilities(true);
    try {
      const orgQuery = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
      // The lanes belong to divisions and the route resolves one division per request; the page shows every division
      // now (S1), so the mappings go division by division and the full re-read below brings back every lane.
      const byDivision = new Map<string, typeof mappings>();
      for (const mapping of mappings) {
        const divisionId = unresolvedFacilityLanes.find(lane => lane.id === mapping.laneId)?.divisionId ?? '';
        byDivision.set(divisionId, [...(byDivision.get(divisionId) ?? []), mapping]);
      }
      for (const [divisionId, list] of byDivision) {
        const res = await fetch(`/api/admin/schedule-facility-lanes${orgQuery}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'resolve', tournamentId, divisionId, mappings: list }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to resolve temporary facilities');
      }
      setResolveFacilitiesOpen(false);
      await refresh();
    } catch (error) {
      setResolveFacilitiesError(error instanceof Error ? error.message : 'Failed to resolve temporary facilities');
    } finally {
      setResolvingFacilities(false);
    }
  }

  const activeDivision = divisions.find(g => g.id === filterGroup);
  // Default each generator to the selected division (if exactly one), otherwise to
  // the first division that still lacks that stage's schedule (round robin vs playoffs).
  const firstWithoutRoundRobin = divisions.find(d => !games.some(g => !g.isPlayoff && g.divisionId === d.id));
  const firstWithoutPlayoffs = divisions.find(d => !games.some(g => g.isPlayoff && g.divisionId === d.id));
  const roundRobinDefaultDivisionId = (filterGroup !== 'all' ? filterGroup : (firstWithoutRoundRobin?.id ?? divisions[0]?.id ?? ''));
  const playoffDefaultDivisionId = (filterGroup !== 'all' ? filterGroup : (firstWithoutPlayoffs?.id ?? divisions[0]?.id ?? ''));
  // The division the manual bracket builder targets (selected division, else the first without a bracket).
  const playoffBuilderDivisionId = playoffDefaultDivisionId;
  const playoffBuilderDivision = divisions.find(d => d.id === playoffBuilderDivisionId) ?? null;
  // The bracket editor's games (stable between renders, so its order memos hold): the division's playoff games, and its pool play.
  const bracketEditorGames = useMemo(() => games.filter(g => g.isPlayoff && g.divisionId === playoffBuilderDivisionId), [games, playoffBuilderDivisionId]);
  const bracketEditorPoolGames = useMemo(() => games.filter(g => !g.isPlayoff && g.divisionId === playoffBuilderDivisionId), [games, playoffBuilderDivisionId]);

  const { handleExportXLSX, handleExportCSV, handleExportPDF, handleExportBracketPDF } = useScheduleExport({
    currentOrg, currentTournament, orgSlug, layout: shownView === 'bracket' ? 'bracket' : 'list', filtered: exportGames,
    divisionGames, activeDivision, teams,
    getGroupName, resolveTeam, getGameVenueDisplay,
  });

  // ── The toolbar's parts (S1) ─────────────────────────────────────────────────────────────────────────────────
  // The sport's surfaces, plural, for the Timeline's line ("Diamonds across the day").
  const fieldPlural = `${fieldNoun}s`;
  const viewChoices: ViewChoice<ScheduleView>[] = [
    { key: 'day', label: W.views.day.label, hint: W.views.day.hint, icon: <CalendarDays size={15} aria-hidden /> },
    { key: 'all', label: W.views.all.label, hint: W.views.all.hint, icon: <List size={15} aria-hidden /> },
    { key: 'timeline', label: W.views.timeline.label, hint: W.views.timeline.hint(fieldPlural), icon: <Clock size={15} aria-hidden /> },
    // Bracket only where the event has playoffs (an Exhibition has none — absent, never locked).
    ...(hasPlayoffStage ? [{
      key: 'bracket' as const, label: W.views.bracket.label, hint: W.views.bracket.hint, icon: <Network size={15} aria-hidden />,
      waiting: { count: tosses.length, words: CT.pending(tosses.length) },
    }] : []),
  ];
  function chooseView(next: ScheduleView) {
    setView(next);
    // Re-choosing Bracket from inside it keeps the arrows' division.
    if (next !== 'bracket' || shownView === 'bracket') return;
    // A Filter naming one division opens that division's bracket (owner 2026-10-19).
    if (filter.divisions.length === 1) setBracketDivisionId(filter.divisions[0]);
    else if (!bracketDivisionId && bracketDivision) setBracketDivisionId(bracketDivision.id);
  }

  // Schedule health's "Show them" on a clash (walk §294): the Filter's Conflicts row ticked ALONE — every other group and
  // the search cleared, or a Division left on could open an empty list — and the panel closes. Health counts the whole
  // event, so a day that holds none moves to the first that does; the Bracket (one division's) hands over to All games.
  // The door is there only while a game still to play is one, and not while rules are changed but unsaved: it closes the
  // window, and an unsaved draft must be asked about, never dropped or left steering the score (/review 2026-10-19).
  function showConflicts(kind: ScheduleConflict) {
    setFilter({ ...NO_SCHEDULE_FILTER, conflicts: [kind] });
    setSearch('');
    closeHealth();
    if (shownView === 'bracket') { setView('all'); return; }
    if (shownView === 'all') return;
    if (scheduled.some(g => g.date === day && conflictsOf(g).includes(kind))) return;
    const first = days.find(d => scheduled.some(g => g.date === d && conflictsOf(g).includes(kind)));
    if (first) setChosenDay(first);
  }
  const healthIssueAction: IssueAction = ({ conflictKind: kind }) =>
    kind && !healthRulesDirty && scheduled.some(g => conflictsOf(g).includes(kind)) ? { label: W.showThem, onClick: () => showConflicts(kind) } : null;
  // Closing Schedule health's window drops an unsaved draft of the rules (the window asked first) and folds the editor.
  function closeHealth() {
    setHealthOpen(false);
    healthRulesState.close();
  }

  // The day's row (its arrows step through the event's days) — or, in the Bracket view, the division's (S6: a
  // bracket is one division's; scope and view each in their own place).
  const dayDivisionNames = divisions
    .filter(d => scheduled.some(g => g.date === day && g.divisionId === d.id))
    .map(d => d.name);
  const dayTotal = scheduled.filter(g => g.date === day).length;
  // Every division can open its bracket (an empty one is where the organizer builds it).
  const playoffDivisions = hasPlayoffStage ? divisions : [];
  function scopeNav(placement: 'inline' | 'row') {
    if (shownView === 'all') return undefined;
    if (shownView === 'bracket') {
      if (!bracketDivision) return undefined;
      const ids = playoffDivisions.map(d => d.id);
      const at = ids.indexOf(bracketDivision.id);
      return (
        <ScopeNav
          placement={placement}
          label={bracketDivision.name}
          choices={playoffDivisions.map(d => ({ key: d.id, label: d.name }))}
          value={bracketDivision.id}
          onChoose={id => setBracketDivisionId(id)}
          prev={at > 0 ? ids[at - 1] : null}
          next={at >= 0 && at < ids.length - 1 ? ids[at + 1] : null}
          prevLabel={W.previousDivision}
          nextLabel={W.nextDivision}
          menuTitle={W.chooseDivision}
        />
      );
    }
    // A day row still says how many games the day has, so a filter never hides the day's size (S1).
    return (
      <ScopeNav
        placement={placement}
        label={W.dayLabel(day, today)}
        caption={W.dayCaption(dayTotal, dayDivisionNames)}
        choices={days.map(d => ({ key: d, label: W.dayLabel(d, today) }))}
        value={day}
        onChoose={setChosenDay}
        prev={stepDay(days, day, -1)}
        next={stepDay(days, day, 1)}
        prevLabel={W.previousDay}
        nextLabel={W.nextDay}
        menuTitle={W.chooseDay}
      />
    );
  }

  // The Filter: Division · Stage · Status · the sport's field, several choices each, counted over what the view reads.
  const countBase = shownView === 'day' || shownView === 'timeline' ? searched.filter(g => g.date === day)
    : shownView === 'bracket' ? searched.filter(g => g.isPlayoff && g.divisionId === bracketDivision?.id)
    : searched;
  const inBracket = shownView === 'bracket';
  const countBy = (pick: (g: Game) => string) => countBase.reduce((m, g) => m.set(pick(g), (m.get(pick(g)) ?? 0) + 1), new Map<string, number>());
  const divisionCounts = countBy(g => g.divisionId);
  const stageCounts = countBy(g => (g.isPlayoff ? 'playoff' : 'pool'));
  const stateCounts = countBy(g => stateOf(g));
  const fieldCounts = countBy(g => fieldKeyOf(g));
  // A game counts under every kind it has (A12: a double-booked game out of order is under both rows).
  const conflictCounts = countBase.reduce((m, g) => {
    for (const k of conflictsOf(g)) m.set(k, (m.get(k) ?? 0) + 1);
    return m;
  }, new Map<string, number>());
  // Conflicts: a row per kind on the view — absent on a clean view, as Field is with one diamond. A kind still ticked
  // keeps its row (at 0) so it can be unticked after the last such game is fixed.
  const conflictKinds = (['buffer', 'overlap', 'order'] as const).filter(k => (conflictCounts.get(k) ?? 0) > 0 || filter.conflicts.includes(k));
  const fieldLabels = new Map<string, string>();
  for (const g of scheduled) {
    const key = fieldKeyOf(g);
    if (fieldLabels.has(key)) continue;
    // Results' field words ("Maple Field 2"), so a venue and its diamond of one name read once.
    fieldLabels.set(key, resolveGameFieldLabel(g, venues) || g.location?.trim() || getGameVenueDisplay(g).name);
  }
  const toggle = <K extends keyof ScheduleFilter>(group: K, key: string) => setFilter(prev => {
    const list = prev[group] as readonly string[];
    return { ...prev, [group]: list.includes(key) ? list.filter(k => k !== key) : [...list, key] };
  });
  const filterGroups: FilterGroupDef[] = [
    {
      // First, the one you open the menu to find (§294).
      key: 'conflicts', label: W.groups.conflicts, selected: filter.conflicts, onToggle: k => toggle('conflicts', k),
      options: conflictKinds.map(k => ({ key: k, label: W.conflicts[k], count: conflictCounts.get(k) ?? 0 })),
    },
    {
      key: 'division', label: W.groups.division, selected: filter.divisions, onToggle: k => toggle('divisions', k),
      options: divisions.length > 1 && !inBracket ? divisions.map(d => ({ key: d.id, label: d.name, count: divisionCounts.get(d.id) ?? 0 })) : [],
    },
    {
      key: 'stage', label: W.groups.stage, selected: filter.stages, onToggle: k => toggle('stages', k),
      options: hasRoundRobinStage && hasPlayoffStage && !inBracket
        ? (['pool', 'playoff'] as const).map(st => ({ key: st, label: W.stages[st], count: stageCounts.get(st) ?? 0 }))
        : [],
    },
    {
      key: 'status', label: W.groups.status, selected: filter.states, onToggle: k => toggle('states', k),
      options: SCHEDULE_STATES.map(st => ({ key: st, label: W.states[st], count: stateCounts.get(st) ?? 0 })),
    },
    {
      key: 'field', label: fieldNoun, selected: filter.fields, onToggle: k => toggle('fields', k),
      options: fieldLabels.size > 1
        ? Array.from(fieldLabels.entries()).sort((a, b) => a[1].localeCompare(b[1])).map(([key, label]) => ({ key, label, count: fieldCounts.get(key) ?? 0 }))
        : [],
    },
  ];

  // A row, a timeline block or (Part 7) a bracket card opens ITS game (S2) — read-only in a locked event.
  function openGame(g: Game) {
    setCreatingGame(false);
    setOpenGameId(g.id);
  }

  // ── The game window's world: the game, its steps through what the view shows, and the question it asks ──
  const windowGame = openGameId ? scheduled.find(g => g.id === openGameId) ?? null : null;
  const stepOrder = gamesByDay(shownView === 'all' ? filtered : shownView === 'bracket' ? bracketGames : dayGames).flatMap(b => b.games);
  const stepAt = windowGame ? stepOrder.findIndex(g => g.id === windowGame.id) : -1;
  const stepScope = shownView === 'all' ? W.views.all.label : shownView === 'bracket' ? (bracketDivision?.name ?? '') : W.dayLabel(day, today);
  const stepName = (g: Game) => GW.vs(
    getTeamName(g.awayTeamId ?? '') ?? (slotWords(g.awayPlaceholder) || 'TBD'),
    getTeamName(g.homeTeamId ?? '') ?? (slotWords(g.homePlaceholder) || 'TBD'),
  );
  const stepTo = (g: Game | undefined) => (g ? { name: stepName(g), onStep: () => setOpenGameId(g.id) } : null);
  const gameSteps = stepAt >= 0 ? {
    prev: stepTo(stepOrder[stepAt - 1]),
    next: stepTo(stepOrder[stepAt + 1]),
    position: GW.position(stepAt + 1, stepOrder.length),
    positionWide: GW.positionWide(GW.position(stepAt + 1, stepOrder.length), stepScope),
  } : undefined;
  // One question at a time, and it never hangs: a second question answers the first "no".
  const moveAskRef = useRef<{ game: Game; near: boolean; kind: 'move' | 'cancel'; answer: (move: boolean) => void } | null>(null);
  const askMove = useCallback((game: Game, near: boolean, kind: 'move' | 'cancel' = 'move') => new Promise<boolean>(answer => {
    moveAskRef.current?.answer(false);
    const ask = { game, near, kind, answer };
    moveAskRef.current = ask;
    setMoveAsk(ask);
  }), []);
  const answerMove = (move: boolean) => { moveAskRef.current?.answer(move); moveAskRef.current = null; setMoveAsk(null); };
  // The game went away under the question (another admin deleted it): that is a "no".
  useEffect(() => {
    if (moveAsk && !games.some(g => g.id === moveAsk.game.id)) answerMove(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [games, moveAsk]);

  // ── Tools: its tools by name, then its two acts (A34 as amended; A44: a plan lock in words, never a bare padlock) ──
  const tPlusHref = currentOrg ? tournamentPlusPanelHref(currentOrg) : '#';
  const lockedTool = (name: string) => <PlanLockedTool name={name} href={tPlusHref} plan={W.lockedPlan} />;
  const unpublishedDivisions = divisions.filter(d => (d.scheduleVisibility ?? 'unpublished') === 'unpublished');
  const publishedDivisions = divisions.filter(d => d.scheduleVisibility && d.scheduleVisibility !== 'unpublished');
  const showGenerators = !isLocked;
  const showRainDelay = hasUpcomingGames && !isLocked;
  const showPublish = !isLocked && unpublishedDivisions.length > 0;
  const unpublishedWithGames = unpublishedDivisions.filter(d => scheduled.some(g => g.divisionId === d.id));
  const showUnpublish = !isLocked && publishedDivisions.length > 0;
  const showClearBracket = shownView === 'bracket' && !isLocked && canBuildPlayoffsManually && bracketGames.length > 0;
  // The import: the roles Data tools allowed, never on a locked (completed) event; Tournament Plus, its lock in words.
  const showImport = !isLocked && Boolean(userRole && (
    hasCapability(userRole, userCapabilities, 'manage_schedule_structure')
    || hasCapability(userRole, userCapabilities, 'update_schedule')
    || hasCapability(userRole, userCapabilities, 'create_tournaments')));
  const canImport = currentOrg ? hasPlanFeature(currentOrg.planId, 'bulk_data_imports') : false;
  const hasOtherTools = (showGenerators && (hasRoundRobinStage || hasPlayoffStage)) || showRainDelay || showPublish || showUnpublish || showClearBracket;
  const hasTools = hasOtherTools || showImport;
  const toolsMenu = hasTools ? (
    <CoachToolbarMenu
      label={W.tools}
      icon={<MoreHorizontal size={18} className={tb.toolsGlyph} aria-hidden />}
      collapseOnPhone
      bareOnPhone
      drawerOnPhone
      drawerTitle={W.tools}
      triggerClassName={tb.tool}
    >
      {showGenerators && hasRoundRobinStage && (canAutoGenerateSchedule
        ? <CoachToolbarMenuItem icon={<Sparkles size={16} aria-hidden />} label={T.roundRobin} hint={W.toolHints.roundRobin} onSelect={openGenerator} />
        : lockedTool(T.roundRobin))}
      {showGenerators && hasPlayoffStage && (canAutoBracket
        ? <CoachToolbarMenuItem icon={<Trophy size={16} aria-hidden />} label={T.playoffs} hint={W.toolHints.playoffs} onSelect={openAutoGenerator} />
        : lockedTool(T.playoffs))}
      {showClearBracket && (
        <CoachToolbarMenuItem icon={<Trash2 size={16} aria-hidden />} label={T.clearBracket} onSelect={handleClearBracket} />
      )}
      {(showRainDelay || showPublish || showUnpublish) && showGenerators && <CoachToolbarMenuSeparator />}
      {showRainDelay && (canRainDelay
        ? <CoachToolbarMenuItem icon={<CloudRain size={16} aria-hidden />} label={T.rainDelay} hint={W.toolHints.rainDelay} onSelect={openRainDelay} />
        : lockedTool(T.rainDelay))}
      {showPublish && (
        <CoachToolbarMenuItem icon={<Globe size={16} aria-hidden />} label={T.publish} hint={W.toolHints.publish}
          onSelect={() => setPublishOpen(true)} />
      )}
      {showUnpublish && (
        <CoachToolbarMenuItem icon={<EyeOff size={16} aria-hidden />} label={T.unpublish} hint={W.toolHints.unpublish}
          onSelect={() => (publishedDivisions.length === 1 ? handleUnpublish(publishedDivisions[0].id) : setUnpublishOpen(true))} />
      )}
      {showImport && hasOtherTools && <CoachToolbarMenuSeparator />}
      {showImport && (canImport
        ? <CoachToolbarMenuItem icon={<Upload size={16} aria-hidden />} label={IMPORT_WORDS.door('games')} hint={IMPORT_WORDS.doorHint}
            onSelect={() => setImportOpen(true)} />
        : lockedTool(IMPORT_WORDS.door('games')))}
    </CoachToolbarMenu>
  ) : null;

  // No games yet: how to make them, by format and plan (/marketing 2026-10-09 — the tools by their names).
  const noGamesYet = !hasRoundRobinStage
    ? (canAutoBracket ? W.noGamesYet.playoffsOnly : inApp ? STORE_APP_WORDS.noGamesPlayoffsOnly : W.noGamesYet.playoffsOnlyLocked)
    : !hasPlayoffStage
      ? (canAutoGenerateSchedule ? W.noGamesYet.noPlayoffs : inApp ? STORE_APP_WORDS.noGamesNoPlayoffs : W.noGamesYet.noPlayoffsLocked)
      : canAutoGenerateSchedule ? W.noGamesYet.both : inApp ? STORE_APP_WORDS.noGamesBoth : W.noGamesYet.bothLocked;



  // The bracket editor itself, not the wait before it: the header's "Best on a computer" shows with it.
  const bracketEditorOpen = editingBracket && !tournamentLoading && !gamesLoading && !!currentTournament && !!playoffBuilderDivision;

  return (
    <div className={`${s.page} ${s.pageFill}`}>
      {/* Same-tab flips (The Flip) can now navigate away from unsaved Schedule Health rule edits that
          the old new-tab "View Site" behavior accidentally protected — warn before leaving them. */}
      <UnsavedChangesGuard
        active={healthRulesDirty}
        message="You have unsaved changes to the Schedule Health rules. Leave without saving them?"
      />
      <TournamentAdminHeader
        title={W.title}
        locked={isLocked}
        bestOnAComputer={bracketEditorOpen}
        actions={(
          <>
            {/* Schedule health — the header's first action, across every division (owner 2026-10-19, A1). Hidden
                while a bracket is being edited, as its row was. */}
            {healthMetrics && !editingBracket && (
              <HealthButton
                score={healthMetrics.timedGames > 0 ? healthMetrics.healthScore : null}
                tone={healthMetrics.healthTone}
                issues={healthMetrics.issues.length}
                title={GAME_DAY_WORDS.healthTitle}
                label={W.healthButtonLabel(healthMetrics.timedGames > 0 ? healthMetrics.healthScore : null, healthMetrics.issues.length)}
                onOpen={() => setHealthOpen(true)}
              />
            )}
            <ExportMenu
              formats={['xlsx', 'csv', 'pdf']}
              onExportXLSX={handleExportXLSX}
              onExportCSV={handleExportCSV}
              onExportPDF={handleExportPDF}
              pdfLabel={shownView === 'bracket' ? 'Bracket PDF' : 'PDF report'}
              onExportSecondaryPDF={shownView === 'bracket' ? () => handleExportBracketPDF(true) : undefined}
              secondaryPdfLabel="Blank bracket PDF"
              secondaryPdfHint="Empty bracket to print and fill in by hand"
              planId={currentOrg?.planId}
              disabled={shownView === 'bracket' ? bracketGames.length === 0 : exportGames.length === 0}
              // PDFs on a plan without them: the Tools-menu lock, no sentence under it (specimen 8, the free tournament tier).
              planLock={currentOrg && !hasPlanFeature(currentOrg.planId, 'pdf_exports') ? { href: tPlusHref, rows: 'pdf' } : undefined}
            />
            {/* Add game: the screen's one lime (A12) in every view — Publish moved into Tools (S8). */}
            {!isLocked && (
              <button
                className={`btn btn-lime btn-data ${screenParts.headerButton}`}
                onClick={openAdd}
                disabled={!currentTournament}
                aria-label={W.addGame}
                title={W.addGame}
              >
                <Plus size={15} aria-hidden />
                <span className={screenParts.headerButtonLabel}>{W.addGame}</span>
              </button>
            )}
          </>
        )}
      />

      {/* ── One toolbar line in every view and at every width (S1, 1 October) ── */}
      {!editingBracket && (
        <ScheduleToolbar
          viewPill={<ViewPill view={shownView} choices={viewChoices} onView={chooseView} menuTitle={W.view} />}
          scopeInline={scopeNav('inline')}
          scopeRow={scopeNav('row')}
          search={search}
          onSearch={setSearch}
          searchLabel={W.search}
          filter={(
            <FilterMenu
              groups={filterGroups}
              label={W.filter}
              onLabel={W.filtersOn}
              resetLabel={W.resetFilters}
              onReset={() => setFilter(NO_SCHEDULE_FILTER)}
              align="end"
            />
          )}
          filterLine={<FilterLine picks={pickedLabels(filterGroups)} label={W.filter} />}
          tools={toolsMenu}
        />
      )}

      {currentTournament && !gamesLoading && games.length === 0 && !editingBracket && (
        <HelpCallout variant="info" title="No games scheduled yet" keepTextOnPhone body={noGamesYet} />
      )}
      {/* The games import is Tools' row only (E10 ruled it there) — an empty schedule gets no second door. */}

      {/* Before publishing: the note at the top of the day (and All games, the Timeline) says who can't see the games
          yet, with the one action (S8). Gone once every division is published; the Bracket view keeps its own notes. */}
      {showPublish && !gamesLoading && !editingBracket && shownView !== 'bracket' && unpublishedWithGames.length > 0 && (
        <Callout role="note" icon={<Globe size={16} aria-hidden />}
          action={<button type="button" className="btn btn-outline" onClick={() => setPublishOpen(true)}>{PW.noteAction}</button>}>
          <b>{PW.noteTitle}</b>
          <span className={repKit.calloutSub}>{PW.noteBody(unpublishedWithGames.map(d => d.name))}</span>
        </Callout>
      )}

      {unresolvedFacilityLanes.length > 0 && (
        <div className={styles.facilityResolveBanner}>
          <div className={styles.facilityResolveCopy}>
            <Wrench size={14} />
            <div>
              <strong>{unresolvedFacilityLanes.length} temporary {unresolvedFacilityLanes.length === 1 ? 'facility' : 'facilities'} unresolved</strong>
              <span>{divisionGames.filter(g => g.scheduleFacilityLaneId && !g.venueId && !g.venueFacilityId).length} games are still using TBD facilities.</span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-data"
            onClick={venues.length === 0 ? () => setAddVenueOpen(true) : openResolveFacilities}
            disabled={isLocked}
          >
            <MapPin size={13} />
            {venues.length === 0 ? 'Add venue' : 'Resolve'}
          </button>
        </div>
      )}

      {/* Phase 3 — field names typed by hand, tournament-wide. Same shape as the banner above
          on purpose: both are a small pile of work with a button on it. */}
      {/* Hidden while a reload is in flight: during a tournament switch the id has already changed
          while games still describe the previous one, and a dismissal taken in that window would
          file the old tournament's names under the new tournament's key. */}
      {locationPlan && locationPlan.typedGroups.length > 0 && !locationBannerDismissed && !gamesLoading && (
        <div className={styles.facilityResolveBanner}>
          <div className={styles.facilityResolveCopy}>
            <MapPin size={14} />
            <div>
              <strong>
                {locationPlan.typedGroups.length} {locationPlan.typedGroups.length === 1 ? 'location' : 'locations'} typed by hand
              </strong>
              <span>
                {locationPlan.typedGameCount} {locationPlan.typedGameCount === 1 ? 'game names' : 'games name'} a{' '}
                {fieldNoun.toLowerCase()} as text, so {locationPlan.typedGameCount === 1 ? "it isn't" : "they aren't"} checked
                against your real {fieldNoun.toLowerCase()}s.
              </span>
            </div>
          </div>
          <div className={styles.locationResolveActions}>
            <button
              type="button"
              className="btn btn-outline btn-data"
              onClick={() => setResolveLocationsOpen(true)}
              disabled={isLocked}
            >
              <MapPin size={13} /> Review
            </button>
            <button
              type="button"
              className={styles.locationResolveDismiss}
              onClick={dismissLocationBanner}
              aria-label="Hide this notice"
              title="Hide this notice until a new location is typed"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      {tournamentLoading || gamesLoading ? (
        <LoadingState label="Loading the schedule…" />
      ) : bracketEditorOpen ? (
        <BracketEditor
          division={playoffBuilderDivision}
          tournamentId={currentTournament.id}
          tournament={currentTournament}
          orgSlug={orgSlug ?? ''}
          existingGames={bracketEditorGames}
          poolGames={bracketEditorPoolGames}
          canAutoGenerate={canAutoBracket}
          focusGameId={bracketFocusGameId}
          minRestMinutes={healthRules.minRestMinutes}
          onUseAutoGenerator={() => { setEditingBracket(false); setBracketFocusGameId(undefined); openAutoGenerator(); }}
          onDone={(saved) => { setEditingBracket(false); setBracketFocusGameId(undefined); if (saved) refresh(); }}
          onClear={handleClearBracket}
        />
      ) : shownView === 'timeline' ? (
        <>
        {(crossNote || permitNote) && (
          <div className={sd.crossNote}>
            {crossNote && <WhereLine tone={crossNote.tone} lead={crossNote.lead} rest={crossNote.rest} />}
            {permitNote && <WhereLine tone="quiet" mark="clock" rest={permitNote} />}
          </div>
        )}
        <ScheduleTimeline
          games={scheduled}
          conflictMap={conflictMap}
          conflictOf={conflictOf}
          orderDropReason={(g, to) => orderDragReasonForChange(orderChange({ id: g.id, ...to }))}
          orderMoveLine={(g, to) => orderLineForChange(orderChange({ id: g.id, ...to }))}
          stateOf={stateOf}
          venues={venues}
          divisions={divisions}
          teams={teams}
          tournament={currentTournament}
          selection={null}
          stage="all"
          day={day}
          focus={filtersOn(filter) > 0 || search.trim() !== '' ? (g => filteredIds.has(g.id)) : undefined}
          eventDays={days}
          today={today}
          tellsFor={g => canAlertFollowers && livePublished(g)}
          onMove={isLocked ? undefined : moveGame}
          onOpen={openGame}
          onCreateVenue={() => setAddVenueOpen(true)}
          zeroVenuePrompt={
            <ZeroVenuePrompt
              orgSlug={orgSlug ?? ''}
              hasOrgLibrary={hasOrgLibrary}
              onCreateVenue={() => setAddVenueOpen(true)}
            />
          }
        />
        </>
      ) : shownView === 'bracket' ? (
        <PlayoffBracketView
          games={bracketGames}
          divisionGames={bracketDivision ? scheduled.filter(g => g.divisionId === bracketDivision.id) : []}
          teams={teams}
          divisions={divisions}
          division={bracketDivision}
          venues={venues}
          stateOf={stateOf}
          conflictOf={conflictOf}
          fromRoundRobin={hasRoundRobinStage}
          tosses={tosses.filter(t => t.divisionId === bracketDivision?.id)}
          onRecordToss={setTossOpen}
          canEdit={canBuildPlayoffsManually && !isLocked}
          editLabel={bracketGames.length > 0 ? T.editBracket : T.buildBracket}
          onEditBracket={() => enterBracketEditor()}
          onOpen={openGame}
          focus={bracketFocus}
          onClearFocus={clearScheduleFilters}
        />
      ) : (
        <ScheduleDayList
          mode={shownView === 'all' ? 'all' : 'day'}
          games={shownView === 'all' ? filtered : dayGames}
          stateOf={stateOf}
          conflictOf={conflictOf}
          teams={teams}
          divisions={divisions}
          venues={venues}
          onOpen={openGame}
          label={shownView === 'all' ? W.views.all.label : W.dayLabel(day, today)}
          empty={games.length === 0 ? null : (
            <div className={sd.list}>
              <ClubRowList>
                <ClubRow
                  title={(filtersOn(filter) > 0 || search !== '') ? W.noGamesMatch : shownView === 'all' ? W.noGamesMatch : W.noGamesOnDay(day)}
                  actions={(filtersOn(filter) > 0 || search !== '') ? (
                    <button type="button" className="btn btn-outline btn-data" onClick={clearScheduleFilters}>{W.clearFilter}</button>
                  ) : undefined}
                />
              </ClubRowList>
            </div>
          )}
        />
      )}

      {/* Schedule health's window — the header button opens it (owner 2026-10-19, A2). Closing drops an unsaved
          draft of the rules: the window asked first (`dirty`). */}
      {healthOpen && healthMetrics && (
        <ScheduleHealthWindow
          eyebrow={currentTournament?.name}
          divisionCount={new Set(scheduled.map(g => g.divisionId)).size}
          timedGames={healthMetrics.timedGames}
          dirty={healthRulesDirty}
          onClose={closeHealth}
          busy={savingHealthRules}
          metrics={healthMetrics}
          showTeamTable
          // Saving the rules is a tournament-settings write (create_tournaments): staff see their effect, not an editor
          // the server refuses (/review 2026-10-19).
          showRulesEditor={!isLocked && !!userRole && hasCapability(userRole, userCapabilities, 'create_tournaments')}
          editing={rulesEditing}
          rules={healthRules}
          rulesDirty={healthRulesDirty}
          savingRules={savingHealthRules}
          onRuleChange={patch => setHealthRules(prev => ({ ...prev, ...patch }))}
          onSaveRules={saveHealthRules}
          onResetRules={() => setHealthRules(savedHealthRules)}
          onRestoreDefaultRules={() => setHealthRules(DEFAULT_HEALTH_RULES)}
          rulesToggle={{ label: W.adjustRules, onToggle: () => setRulesEditing(e => !e) }}
          issueAction={healthIssueAction}
        />
      )}

      {resolveFacilitiesOpen && (
        <ResolveFacilitiesModal
          setResolveFacilitiesOpen={setResolveFacilitiesOpen} modalTitleStyle={modalTitleStyle}
          unresolvedFacilityLanes={unresolvedFacilityLanes} unresolvedLaneGameCounts={unresolvedLaneGameCounts}
          facilityLaneSelections={facilityLaneSelections} setFacilityLaneSelections={setFacilityLaneSelections}
          venues={venues} resolveFacilitiesError={resolveFacilitiesError} resolvingFacilities={resolvingFacilities}
          resolveTemporaryFacilities={resolveTemporaryFacilities}
        />
      )}

      {resolveLocationsOpen && locationPlan && (
        <ResolveLocationsModal
          plan={locationPlan}
          venues={venues}
          noun={fieldNoun}
          orgSlug={orgSlug ?? ''}
          tournamentId={tournamentId ?? ''}
          onClose={() => setResolveLocationsOpen(false)}
          onGamesChanged={refresh}
          onCreateVenue={() => { setResolveLocationsOpen(false); setAddVenueOpen(true); }}
        />
      )}

      {(windowGame || creatingGame) && currentTournament && (
        <GameWindow
          game={creatingGame ? null : windowGame}
          ctx={{
            tournament: currentTournament, divisions, teams, venues, games: scheduled, days, today, nowMs,
            orgSlug: orgSlug ?? '',
            scoreActions,
            canFinalize,
            canAlertFollowers,
            canBuildBracket: canBuildPlayoffsManually,
            hasRoundRobinStage,
            hasPlayoffStage,
          }}
          canWrite={!isLocked}
          steps={creatingGame ? undefined : gameSteps}
          onSave={saveGameFields}
          checkPlace={checkGamePlace}
          onCreate={createGame}
          onClose={() => { setOpenGameId(null); setCreatingGame(false); }}
          onCancelGame={g => { void markCancelled(g.id); }}
          onReinstate={g => { void markScheduled(g.id); }}
          onToggleKeep={(g, keep) => { void toggleGeneratorLock(g.id, keep); }}
          onDelete={g => handleDeleteRequest(g.id)}
          onEditBracket={g => { setOpenGameId(null); enterBracketEditor(g.id, g.divisionId); }}
          loadSlots={loadSlots}
          createDefaults={{
            divisionId: (filterGroup !== 'all' ? filterGroup : '') || (divisions[0]?.id ?? ''),
            stage: viewMode,
            date: shownView === 'all' ? '' : day,
          }}
          askMove={askMove}
          notice={notice}
          onNoticeDone={() => setNotice(null)}
          orderLine={windowOrderLine}
          orderRead={windowOrderRead}
          reinstateRefusal={windowGame && reinstateRefusal?.gameId === windowGame.id && windowGame.status === 'cancelled' ? reinstateRefusal : null}
          outOfOrder={!!windowGame && conflictOf(windowGame) === 'order'}
          playoffTeamsPutIn={!!windowGame && cancelEnded.has(windowGame.id) && playoffTeamsPutIn(windowGame.divisionId, scheduled)}
        />
      )}

      {notice && !windowGame && !creatingGame && (
        <NoticePill key={notice.key} message={notice.message} action={notice.action} error={notice.error} onDone={() => setNotice(null)} />
      )}

      {/* A published game's move asks once (A36) — over the window, at its ✓. */}
      {moveAsk && (
        <KitDialog
          kind="question"
          title={moveAsk.kind === 'cancel' ? GW.cancelNear.title : GW.move.title}
          onClose={() => answerMove(false)}
          footer={(
            <>
              <button type="button" className="btn btn-outline" onClick={() => answerMove(false)}>{moveAsk.kind === 'cancel' ? GW.cancelNear.stay : GW.move.stay}</button>
              <button type="button" className="btn btn-lime" onClick={() => answerMove(true)}>{moveAsk.kind === 'cancel' ? GW.cancelNear.go : GW.move.go}</button>
            </>
          )}
        >
          <p>
            {moveAsk.kind === 'cancel'
              ? GW.cancelNear.body(
                getTeamName(moveAsk.game.awayTeamId ?? '') ?? (slotWords(moveAsk.game.awayPlaceholder) || 'TBD'),
                getTeamName(moveAsk.game.homeTeamId ?? '') ?? (slotWords(moveAsk.game.homePlaceholder) || 'TBD'),
              )
              : !canAlertFollowers
              ? (inApp ? STORE_APP_WORDS.moveNoAlerts : GW.move.noAlertsBody)
              : (moveAsk.near ? GW.move.nearBody : GW.move.farBody)(
                getTeamName(moveAsk.game.awayTeamId ?? '') ?? (slotWords(moveAsk.game.awayPlaceholder) || 'TBD'),
                getTeamName(moveAsk.game.homeTeamId ?? '') ?? (slotWords(moveAsk.game.homePlaceholder) || 'TBD'),
              )}
          </p>
        </KitDialog>
      )}

      {showGenerator && currentTournament && canAutoGenerateSchedule && (
        <ScheduleGenerator
          tournament={currentTournament}
          orgSlug={orgSlug ?? ''}
          planId={currentOrg?.planId ?? null}
          divisions={divisions}
          defaultDivisionId={roundRobinDefaultDivisionId}
          teams={teams}
          venues={venues}
          existingGames={games}
          onStale={() => { void reloadGames(); }}
          onCancel={() => setShowGenerator(false)}
          onComplete={() => {
            setShowGenerator(false);
            refresh();
          }}
        />
      )}

      {/* The Playoff generator (Stage 3 addendum, A61): the round robin's two-step window. It opens only on a plan with
          `playoff_generator` — its door is the Tools row's upgrade otherwise — so it carries no lock of its own (F103). */}
      {showPlayoffGenerator && currentTournament && canAutoBracket && divisions.length > 0 && (
        <PlayoffGenerator
          tournament={currentTournament}
          orgSlug={orgSlug ?? ''}
          planId={currentOrg?.planId ?? null}
          divisions={divisions}
          defaultDivisionId={playoffDefaultDivisionId}
          teams={teams}
          venues={venues}
          existingGames={games}
          tossOwedDivisionIds={new Set(tosses.map(t => t.divisionId))}
          onStale={() => { void reloadGames(); }}
          onCancel={() => setShowPlayoffGenerator(false)}
          onComplete={() => {
            setShowPlayoffGenerator(false);
            refresh();
          }}
        />
      )}

      {/* The one Add a venue window (Stage 5, E5): the club's library or "your venues", and a new venue with its count. */}
      {importOpen && currentTournament && orgSlug && (
        <ImportSheet
          kind="games"
          tournament={{ id: currentTournament.id, name: currentTournament.name }}
          orgSlug={orgSlug}
          fieldWord={`${fieldNoun.toLowerCase()}s`}
          onClose={() => setImportOpen(false)}
          onImported={() => { void refresh(); }}
        />
      )}

      {addVenueOpen && currentTournament && (
        <AddVenuesWindow
          orgSlug={orgSlug ?? ''}
          planId={currentOrg?.planId}
          tournament={{ id: currentTournament.id, name: currentTournament.name, sport: currentTournament.sport ?? null }}
          here={venues.map(v => ({ name: v.name, sourceOrgVenueId: v.sourceOrgVenueId ?? null }))}
          onClose={() => setAddVenueOpen(false)}
          onAdded={handleVenueSaved}
        />
      )}

      {publishOpen && currentTournament && (
        <PublishScheduleModal
          divisions={divisions}
          games={scheduled}
          teams={teams}
          tournament={currentTournament}
          canNotify={canNotify}
          canAlertFollowers={canAlertFollowers}
          planId={currentOrg?.planId ?? null}
          orgSlug={currentOrg?.slug ?? ''}
          onClose={() => setPublishOpen(false)}
          onPublished={handlePublishDone}
        />
      )}

      {tossOpen && (
        <CoinTossRecorder
          orgSlug={currentOrg?.slug ?? ''}
          toss={tossOpen}
          onClose={() => setTossOpen(null)}
          onRecorded={() => { setTossOpen(null); say(CT.saved(tossOpen.divisionName)); void refresh(); }}
        />
      )}

      {showShiftDay && tournamentId && currentTournament && (
        <ShiftDayModal
          tournament={currentTournament!}
          orgSlug={currentOrg?.slug ?? ''}
          planId={currentOrg?.planId ?? null}
          games={games}
          teams={teams}
          divisions={divisions}
          venues={venues}
          fieldNoun={fieldNoun}
          getVenueKey={getGameVenueKey}
          getVenueLabel={getGameVenueDisplay}
          canPushFans={currentOrg?.planId ? hasPlanFeature(currentOrg.planId, 'fan_score_alerts') : false}
          onClose={() => { setShowShiftDay(false); setRainOpeningSpent(true); }}
          onApplied={() => { void reloadGames(); }}
          onFinished={d => { setRainOpeningSpent(true); rainDelayDone(d); }}
          opening={rainOpeningSpent ? null : rainOpening}
        />
      )}

      {rainUndoAsk && (
        <KitDialog
          kind="question"
          title={RW.undoAsk.title}
          onClose={() => { rainUndoAsk.answer(false); setRainUndoAsk(null); }}
          footer={(
            <>
              <button type="button" className="btn btn-outline" onClick={() => { rainUndoAsk.answer(false); setRainUndoAsk(null); }}>{RW.undoAsk.keep}</button>
              <button type="button" className="btn btn-lime" onClick={() => { rainUndoAsk.answer(true); setRainUndoAsk(null); }}>{RW.undoAsk.go}</button>
            </>
          )}
        >
          <p>{RW.undoAsk.body}</p>
        </KitDialog>
      )}

      {unpublishOpen && (
        <KitDialog kind="question" title={W.unpublishWindowTitle} onClose={() => setUnpublishOpen(false)}
          footer={publishedDivisions.length > 1 ? (
            <button type="button" className="btn btn-outline" onClick={() => { setUnpublishOpen(false); handleUnpublishAll(); }}>
              {W.unpublishAllConfirm(publishedDivisions.length)}
            </button>
          ) : undefined}>
          <ClubRowList label={W.unpublishWindowTitle}>
            {publishedDivisions.map(d => (
              <ClubRow key={d.id} as="button" title={d.name} chevron onClick={() => { setUnpublishOpen(false); handleUnpublish(d.id); }} />
            ))}
          </ClubRowList>
        </KitDialog>
      )}

      {feedback.isOpen && (
        <KitDialog
          kind="question"
          title={feedback.title}
          onClose={() => setFeedback(f => ({ ...f, isOpen: false, onConfirm: undefined }))}
          openOn="panel"
          footer={feedback.onConfirm ? (
            <>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setFeedback(f => ({ ...f, isOpen: false, onConfirm: undefined }))}
              >
                Cancel
              </button>
              <button
                type="button"
                className={feedback.type === 'danger' ? 'btn btn-danger' : 'btn btn-lime'}
                onClick={() => {
                  const fn = feedback.onConfirm;
                  setFeedback(f => ({ ...f, isOpen: false, onConfirm: undefined }));
                  fn?.();
                }}
              >
                {feedback.confirmText ?? 'Confirm'}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setFeedback(f => ({ ...f, isOpen: false, onConfirm: undefined }))}
            >
              Close
            </button>
          )}
        >
          <p>{feedback.message}</p>
          {feedback.items && feedback.items.length > 0 && (
            <ul style={{
              margin: '0.65rem 0 0', padding: '0.5rem 0.65rem', listStyle: 'none',
              maxHeight: '11rem', overflowY: 'auto',
              background: 'var(--bg-inset)',
              border: '1px solid var(--border-color)',
              borderRadius: 6, display: 'flex', flexDirection: 'column', gap: '0.35rem',
            }}>
              {feedback.items.map((it, i) => (
                <li key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.6rem', fontSize: 'var(--type-support)', lineHeight: 1.35 }}>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{it.label}</span>
                  {it.note && <span style={{ color: 'var(--text-secondary)', flexShrink: 0 }}>{it.note}</span>}
                </li>
              ))}
            </ul>
          )}
        </KitDialog>
      )}
    </div>
  );
}

