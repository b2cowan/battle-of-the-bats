'use client';
import type { AwardShareLook } from '@/lib/award-share-picture';
import { asIs, QuietMiss, useFreshOnReturn, type QuietRead } from '@/lib/hooks/useFreshOnReturn';
import LoadingState from '@/components/shared/LoadingState';
import type { AwardsRosterPlayer } from '@/lib/awards-by-player';
import { use, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type { ClubSourceAskView } from '@/components/coaches/ClubSlotParts';
import type { PracticeHandBack } from '@/lib/club-hand-back-reads';
import type { PracticeOfferRow, TradeMark } from '@/lib/club-schedule-trade-words';
import { scoreSaved, toClubKind, type ClubTimeKind } from '@/lib/club-time-event';
import { PracticeOfferWindow } from '@/components/coaches/ClubGiveParts';
import { Calendar, CalendarDays, CalendarPlus, CalendarRange, List, Plus, Upload, X } from 'lucide-react';
import { EVENT_ICONS, EVENT_COLORS } from '@/components/coaches/eventTypeMark';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCoaches, useCoachSeasonPage } from '@/lib/coaches-context';
import { canOpenTournaments } from '@/lib/coach-capabilities';
import { useScheduleOpensOnToday } from '@/components/coaches/useScheduleOpensOnToday';
import CoachPageHeader from '@/components/coaches/CoachPageHeader';
import { useOrg } from '@/lib/org-context';
import { useOrgTimeZone } from '@/components/shared/OrgTimeZoneContext';
import { useOverlayOpen } from '@/lib/coaches-overlay';
import { useHelpDrawer } from '@/components/help/help-drawer-context';
import { useConfirm } from '@/components/coaches/ConfirmProvider';
import { getSportPack, DEFAULT_SPORT } from '@/lib/sports';
import { FAMILY_AVAILABILITY_COACH_WORDS } from '@/lib/family-availability-words';
import { isShort, type Headcount } from '@/lib/family-availability-rules';
import { scheduleDrawerDoors } from '@/lib/coach-schedule-doors';
import {
  downloadXLSX, generateCSV, downloadCSVBlob, downloadICSFromInstants,
  buildFilename, serializeRows, serializeHeaders,
  coachScheduleCalendarEntries, coachScheduleSheetRows,
  type ExportColumnDef,
} from '@/lib/export';
import { teamCalendarName, unmirroredOrganizerGames } from '@/lib/export/team-feed-words';
import CoachExportButton from '@/components/coaches/CoachExportButton';
import { CoachToolbarMenu, CoachToolbarMenuItem, CoachToolbarMenuSeparator } from '@/components/coaches/CoachToolbarMenu';
import { useMinuteClock } from '@/lib/use-minute-clock';
import type { ClubPickerSpelling } from '@/lib/coach-opponent-picker';
import type { CoachScheduleTournamentGame } from '@/lib/basic-coach-teams';
import {
  COACH_GAME_EVENT_TYPES, isMirroredEvent, tournamentRoadBack,
  diffSeenTimes, readSeenTimes, writeSeenTimes, acknowledgeSeen,
  findDuplicateSelfEntries, readDismissedDuplicates, dismissDuplicate,
  type MovedGame, type DuplicateGamePair,
} from '@/lib/coach-tournament-games';
import styles from '../../../coaches.module.css';
import { CoachListToolbar } from '@/components/coaches/kit';
import { gameDayConsolePath, gameDayWindow, isGameDayEvent, toGameDayEventShape, windowHolds } from '@/lib/coach-game-day';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { normalizeOpponentName, recordChip, type OpponentBookEntry } from '@/lib/coach-opponents';
import { isCalendarDate, mondayOfDay, tournamentToday, utcToZonedInputs } from '@/lib/timezone';
import { dayHeading } from '@/lib/calendar-recipe';
import { EVENT_LABELS, countedAttendanceStatus } from '@/lib/coach-schedule-vocab';
import ScheduleImportSheet from '@/components/coaches/ScheduleImportSheet';
import { GAME_EVENT_TYPES, chosenDayAfterStep, dayStr, errorMessage, fmtDate, isLineupEvent, sortDayEvents, stepScheduleCursor } from '@/lib/coach-schedule-view';
import {
  CalendarViewSwitch, PracticeOfferChip, ScheduleDateNav, ScheduleEventChip, ScheduleListView, ScheduleMonthView, ScheduleWeekView,
  type ScheduleRowDecor, type ScheduleViewData,
} from '@/components/coaches/ScheduleCalendarViews';
import ScheduleEventSheet, { deleteEventRequest } from '@/components/coaches/ScheduleEventSheet';
import { addressPageEntry, arrivedOnEvent } from '@/components/coaches/useBackStep';
import ClubEventSheet from '@/components/coaches/ClubEventSheet';
import TeamListWindow from '@/components/coaches/TeamListWindow';
import { clubEventDayRows, type TeamClubEvent } from '@/lib/club-event-team-row';
import { sheetViewFromTab, type SheetView } from '@/lib/coach-schedule-sheet';
import ScheduleEventForm, {
  addHoursLocal, DEFAULT_EVENT_HOUR, seedAddForm, seedEditForm,
  type EventForm, type ScheduleFormInit,
} from '@/components/coaches/ScheduleEventForm';
import { seriesReach, type SeriesScope } from '@/lib/coach-series-scope';
import type { MarkWords } from '@/lib/place-closures';
import type { CoachTrophyQuestion } from '@/lib/trophy-report-rules';
import type { ClubVenueOption,
  RepTeamEvent,
  RepTeamEventAttendance,
  RepTryoutSession,
  RepEventType,
  RepTeamTag,
  RepTeamPlace,
  RepTeamAwardType,
  RepPlayerAward,
} from '@/lib/types';

/**
 * THE COACH'S SCHEDULE — the season's data, the list chrome, and the doors into the three pieces
 * that draw it: the calendar views (`ScheduleCalendarViews`), one event's sheet
 * (`ScheduleEventSheet`) and the add/edit form (`ScheduleEventForm`). Those three were this file
 * until the Schedule deep dive's split (stage 1 · S6, owner ruling 2026-09-25 — "split first, a
 * pure move": at 4,211 lines and 60 state variables, any change to the sheet rewrote it inside the
 * largest route in the portal). This page keeps the events, the book, the awards, the
 * capabilities and every fetch, and hands each piece what it draws.
 */

// ── Export definition ─────────────────────────────────────────────────────────

const SCHEDULE_EXPORT_COLS: ExportColumnDef[] = [
  { label: 'Date',       key: 'date',      format: 'date' },
  { label: 'Time',       key: 'time',      format: 'text' },
  { label: 'Arrival',    key: 'arrival',   format: 'text' },
  { label: 'Event Type', key: 'eventType', format: 'text' },
  { label: 'Name',       key: 'name',      format: 'text' },
  { label: 'Opponent',   key: 'opponent',  format: 'text' },
  { label: 'Location',   key: 'location',  format: 'text' },
  { label: 'Address',    key: 'address',   format: 'text' },
  { label: 'Field',      key: 'field',     format: 'text' },
  { label: 'Uniform',    key: 'uniform',   format: 'text' },
  { label: 'Home/Away',  key: 'homeAway',  format: 'text' },
];

// ── Constants ──────────────────────────────────────────────────────────────────

// ⚠ `EVENT_COLORS` and `EVENT_ICONS` MOVED OUT on 2026-08-18, to
// `components/coaches/eventTypeMark.tsx`. The closed-season page needed the same marks for its
// Results shelf, and a second copy would have drifted on exactly the axis a coach reads fastest.

// Add-event menu order. Tournament games nest visually under Tournament so a coach sees the
// relationship (a game slot belongs to a tournament) right where they create one. Scrimmage is
// not an item: it is a box on the Game form (mig 306, owner ruling 2026-09-20).
const ADD_MENU: { type: RepEventType; nested?: boolean }[] = [
  { type: 'external_tournament' },
  { type: 'tournament_game', nested: true },
  { type: 'league_game' },
  { type: 'practice' },
  { type: 'team_event' },
];

// The event-type vocabulary (labels, name prefixes, which types take an opponent, which can
// recur, home/away) moved to `lib/coach-schedule-vocab` in Chunk C — the export writes it, the
// importer reads it back, and the recurrence writer names each game from its own opponent, so all
// three have to agree on one copy (H2 rule 4).

type ViewMode = 'list' | 'week' | 'month';

/**
 * THE VIEW MENU'S ROWS (phone re-evaluation stage 2 · C1, owner ruling 2026-09-21). At ≤640 the
 * List · Week · Month toggle is one icon-only button beside the create, wearing the CURRENT view's
 * glyph — list lines, week columns, month grid — one symbol saying where you are and that it
 * switches (the row's own left icon is already a calendar, so a fixed calendar glyph would say
 * "calendar" twice and nothing about the view). The desktop keeps the kit toolbar's toggle.
 */
const VIEW_MODES: ViewMode[] = ['list', 'week', 'month'];
const VIEW_WORD: Record<ViewMode, string> = { list: 'List', week: 'Week', month: 'Month' };
const VIEW_GLYPH: Record<ViewMode, React.ElementType> = { list: List, week: CalendarRange, month: CalendarDays };

/** The import's words in Add Event's menu (/marketing to settle — drafted in the 6c build). */
const IMPORT_WORDS = 'Import a schedule';

// ── Main page ─────────────────────────────────────────────────────────────────

export default function CoachesSchedulePage({
  params,
}: {
  params: Promise<{ orgSlug: string; teamId: string }>;
}) {
  const { orgSlug, teamId } = use(params);
  const { assignments, loading: ctxLoading } = useCoaches();
  const { currentOrg } = useOrg();
  /** The calendar FILE's clock only, as the coach's subscription reads it; this screen and its spreadsheets move in Stage 4. */
  const clubZone = useOrgTimeZone();
  // Sport vocabulary (period word, position legend, field positions the auto-fill assigns)
  // routes through this team's Sport Pack. Falls back to the default sport until the coaching
  // assignment loads (both offered sports today are diamond, so the fallback is harmless).
  const sportPack = getSportPack(assignments.find(a => a.teamId === teamId)?.teamSport ?? DEFAULT_SPORT);

  const [events, setEvents] = useState<RepTeamEvent[]>([]);
  // Deep-link: /schedule?event=<id>[&tab=attendance|scouting|lineup] opens that event's sheet (and
  // the view the tab names — see the effect below). One-shot per mount.
  const deepLinkHandledRef = useRef(false);
  const addDeepLinkHandledRef = useRef(false);
  const [tryoutSessions, setTryoutSessions] = useState<RepTryoutSession[]>([]);
  // WI-2B: the rep team's real tournament games. Batch 4 mirrors every DATED one into a real event
  // (so attendance/lineups work), so what this list still uniquely carries is the undated bracket
  // slots — plus the public game links. Anything already held as a mirrored event is filtered out
  // below so nothing renders twice.
  const [tournamentGames, setTournamentGames] = useState<CoachScheduleTournamentGame[]>([]);
  // Batch 4: mirrored games the organizer has moved since THIS DEVICE last showed them, and the
  // coach's own hand-entered games that look like a duplicate of a mirrored one.
  const [movedGames, setMovedGames] = useState<MovedGame[]>([]);
  /** Moved games the coach has opened during THIS view — their chip retires immediately rather
   *  than lingering until the next refetch. */
  const [acknowledgedMoves, setAcknowledgedMoves] = useState<Set<string>>(new Set());
  const [dismissedDupes, setDismissedDupes] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [view, setView] = useState<ViewMode>('list');
  const [cursorDate, setCursorDate] = useState(() => tournamentToday());
  /** Month on a phone (stage 2 · C2): the tapped day, whose rows sit under the grid; today at open.
   *  `navigate()` moves it with the month so the rows beneath never name a day the grid does not show. */
  const [selectedDay, setSelectedDay] = useState(() => tournamentToday());
  /** ≤640 — the event sheet renders its blocks in the phone's order (stage 2 · C3); the desktop
   *  keeps today's order. A JS decision because the ORDER is DOM order (the tab sequence must match
   *  the reading order — never CSS `order`), and the sheet only opens after mount. */
  const isPhone = useIsPhone();
  /** THE PHONE'S SCROLLER (stage 2 · C1): the calendar body between the title row and the bar.
   *  Above 640 the same element is a plain block with no travel. */
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  /** The spacer under the list that lets the last month reach the top of the scroller. */
  const tailRef = useRef<HTMLDivElement | null>(null);

  const [selectedEvent, setSelectedEvent] = useState<RepTeamEvent | null>(null);
  /** The view the sheet opens with — the deep link's `?tab=` (the room, the book) — or none. */
  const [sheetView, setSheetView] = useState<SheetView | null>(null);
  /** The event a link dropped the coach onto, until they close it (`arrivedByLink`). */
  const [arrivalEventId, setArrivalEventId] = useState<string | null>(null);
  // Mobile month view: a tapped day with >1 event opens this bottom-sheet day list (a single
  // event opens its detail directly). Desktop keeps the in-cell text chips, so this stays null.
  const [daySheet, setDaySheet] = useState<{ dateKey: string; events: RepTeamEvent[]; offers: PracticeOfferRow[] } | null>(null);
  /** The open add / edit form, seeded — null when none is open (it mounts fresh on every open). */
  const [formInit, setFormInit] = useState<ScheduleFormInit | null>(null);
  const [addTypeMenuOpen, setAddTypeMenuOpen] = useState(false);
  /** Chunk C (P1 #7) — the schedule importer. */
  const [importOpen, setImportOpen] = useState(false);
  const [importToast, setImportToast] = useState('');
  /** Each CLUB practice's schedule, by its slot (Club Tier 11a — `clubSources` on the events read): "From {schedule}",
   *  and the team that handed the slot back. */
  const [clubSources, setClubSources] = useState<Record<string, { scheduleId: string; scheduleName: string; handedBackTeamId: string | null; ask?: ClubSourceAskView | null; handBack?: PracticeHandBack | null; handedBack?: boolean; sharedWith?: string[]; holds?: boolean }>>({});
  /** Each club practice's trade state, by EVENT (Club schedules Stage 4 — `clubTrades` on the events read; only for whoever
   *  can change the schedule): the door, the open offer it is in, the "Traded with" line. */
  const [clubTrades, setClubTrades] = useState<Record<string, TradeMark>>({});
  /** Stage 5 (Ask 9 A): another team's practices offered to this one — the dashed rows — and the offer open in its window. */
  const [practiceOffers, setPracticeOffers] = useState<PracticeOfferRow[]>([]);
  const [openOffer, setOpenOffer] = useState<string | null>(null);
  /** The club closed these games' places (Club Website Stage 2, K9; `closureMarks` on the events read). */
  const [closureMarks, setClosureMarks] = useState<Record<string, MarkWords>>({});
  /** "How did you finish?" on ended outside tournaments of a club team (Club Website Stage 8B; `trophyQuestions` on the events read). */
  const [trophyQuestions, setTrophyQuestions] = useState<Record<string, CoachTrophyQuestion>>({});
  /** The club's events listed on this team (Board Ready Stage 5 Part 2 Session 3, E12; `clubEvents` on the events read), and
   *  the one whose read-only sheet is open. */
  const [clubEvents, setClubEvents] = useState<TeamClubEvent[]>([]);
  const [openClubEvent, setOpenClubEvent] = useState<TeamClubEvent | null>(null);
  // Part 5 Session 2: the team's list for a club event offered to it, opened from that event's sheet.
  const [openTeamList, setOpenTeamList] = useState<string | null>(null);
  const clubEventRows = useMemo(() => clubEvents.flatMap(e => clubEventDayRows(e)), [clubEvents]);
  /** The duplicate notice's "Remove my copy" in flight. */
  const [saving, setSaving] = useState(false);
  // Game event ids whose saved lineup disagrees with attendance (server-computed) — badges the list.
  const [mismatchIds, setMismatchIds] = useState<Set<string>>(new Set());
  // Coach Tags (Phase 1, game tags only): the team's tag library + which tags each event already
  // carries, both returned alongside the events fetch (no per-event round trip).
  const [teamTags, setTeamTags] = useState<RepTeamTag[]>([]);
  // The place book and the team's arrival habit (mig 307) ride the events read.
  const [places, setPlaces] = useState<RepTeamPlace[]>([]);
  // The club's venues (Club Tier Stage 6a, Ask 1) — the Venue field lists them above the places, in a club only.
  const [clubVenues, setClubVenues] = useState<{ inClub: boolean; venues: ClubVenueOption[] }>({ inClub: false, venues: [] });
  const [usualFacilityByVenue, setUsualFacilityByVenue] = useState<Record<string, string>>({});
  const [arrivalDefaults, setArrivalDefaults] = useState<{ game: number | null; practice: number | null }>({ game: null, practice: null });
  /** Whether a cancel / restore reaches families — the event window asks once before it tells them. Unknown is
   *  TRUE (/review 2026-10-09): an unread flag must ask, never tell families on one press. */
  const [familiesSeeSchedule, setFamiliesSeeSchedule] = useState(true);
  /** Session B (ask 8): how many connected families a change on the club's time reaches; null = closed to families. */
  const [connectedFamilies, setConnectedFamilies] = useState<number | null | undefined>(undefined);
  // Signed-in family accounts Stage 4b: who is coming, per upcoming event (counts only). Null = families can't answer on this
  // team (the guardian tier, the switch or family visibility is off): every row and window is then exactly as before.
  const [familyHeadcounts, setFamilyHeadcounts] = useState<Record<string, Headcount> | null>(null);
  const [tagsByEventId, setTagsByEventId] = useState<Record<string, string[]>>({});
  // Player Awards (Phase 2): the team's award-type library, every award given this season
  // (filtered client-side per event for the slide-over), a minimal PII-free player list for the
  // give-award picker, and per-event counts for the schedule list's trophy badge.
  const [awardTypes, setAwardTypes] = useState<RepTeamAwardType[]>([]);
  const [teamAwards, setTeamAwards] = useState<RepPlayerAward[]>([]);
  const [awardPlayers, setAwardPlayers] = useState<AwardsRosterPlayer[]>([]);
  // The award share picture's team side (Stage 4), from the same awards read.
  const [awardShareLook, setAwardShareLook] = useState<AwardShareLook | null>(null);
  const confirm = useConfirm();
  const { openHelp } = useHelpDrawer();

  const base = `/${orgSlug}/coaches/teams/${teamId}`;

  // Which SEASON is on screen — the team's LIVE one, always. `page.capabilities` are that
  // season's. ⚠ `page.canWrite()` is GONE (2026-08-18): it folded read-only into every write
  // flag, and a closed season no longer renders this screen at all.
  const page = useCoachSeasonPage(orgSlug, teamId);

  // Opponent Scouting book roll-up (one fetch, no N+1): powers the record chip on upcoming
  // game rows and the sheet's Scouting row. Non-fatal — a failed load just means no
  // chips this visit. The map is keyed by the book's normalized names AND every merged-away
  // alias (P2): an aliased spelling's events fold into the owner server-side, but the event
  // string a row renders from still normalizes to the alias — without the alias keys, the
  // chip would vanish from exactly the rows a merge was meant to unify.
  // ⚠ The archive suppression is DELETED (2026-08-18) — the book is a live-season INSTRUMENT
  // (owner ruling 2026-08-04, untouched), and this screen is no longer rendered for a season that
  // has ended, so there is no frozen season left to hide it from. The flag stays because it still
  // gates BOTH the roll-up fetch and the tab computation together, which is what stops a tab
  // opening onto a panel whose data never loads.
  const scoutingAvailable = true;
  const [bookByKey, setBookByKey] = useState<Map<string, OpponentBookEntry>>(new Map());
  // The same fetch, kept as the LIST too (Opponent Picker, 2026-09-21): the Opponent field reads the
  // book the row chips read — one endpoint, no second copy of the book on this page. `clubSpellings`
  // is the club group (D5), [] whenever the club layer is closed (decided server-side).
  const [bookEntries, setBookEntries] = useState<OpponentBookEntry[]>([]);
  const [clubSpellings, setClubSpellings] = useState<ClubPickerSpelling[]>([]);
  const loadBook = useCallback(async () => {
    // CLEAR, not just skip: a coach can flip live → archived season on this same mount
    // (?year= re-render, no remount), and a populated map would keep painting record
    // chips onto the frozen calendar.
    if (!scoutingAvailable) { setBookByKey(new Map()); setBookEntries([]); setClubSpellings([]); return; }
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/opponents`);
      if (!res.ok) return;
      const data = await res.json();
      const map = new Map<string, OpponentBookEntry>();
      const list = (data.opponents ?? []) as OpponentBookEntry[];
      for (const e of list) {
        map.set(e.key, e);
        for (const alias of e.aliasKeys ?? []) map.set(alias, e);
      }
      setBookByKey(map);
      setBookEntries(list);
      setClubSpellings(Array.isArray(data.clubSpellings) ? (data.clubSpellings as ClubPickerSpelling[]) : []);
    } catch { /* chips are a convenience, never a blocker */ }
  }, [orgSlug, teamId, scoutingAvailable]);
  useEffect(() => { loadBook(); }, [loadBook]);
  /** Record chip text for a game row: prior meetings only, upcoming games only (the trail
   *  slot is the score's once one exists). Empty map in an archive ⇒ always null there. */
  const bookRecordFor = useCallback((e: RepTeamEvent): string | null => {
    if (!COACH_GAME_EVENT_TYPES.includes(e.eventType) || !e.opponent) return null;
    if (e.teamScore != null || e.status === 'cancelled') return null;
    const entry = bookByKey.get(normalizeOpponentName(e.opponent));
    if (!entry || entry.meetings.length === 0) return null;
    const r = entry.record;
    if (r.wins + r.losses + r.ties === 0) return null;
    return recordChip(r);
  }, [bookByKey]);
  /**
   * Game-Day Mode entry (P1): a game row grows a `Game day` action inside its live window —
   * ABSENT outside the window (never disabled), absent on cancelled rows (the predicate checks
   * type + status), and absent in an archived season: the console is a live-season INSTRUMENT
   * (same ruling as the scouting book above), so a frozen calendar never offers a bench to run.
   *
   * The clock is read once a MINUTE (render stays pure — the hook snapshots it in state), so a
   * tab left open through an afternoon shows the door when the window opens rather than on the
   * next reload; the server guard, not this affordance, enforces it. It used to be a once-per-mount
   * snapshot — the gap the Overview's fix recorded for this page (2026-08-12) — and it joined the
   * minute clock when the practice-plan door below came onto the same clock (practices
   * re-evaluation stage 5, P3, 2026-09-17): one clock for both windows on this screen.
   * Memoized in two steps — the WINDOWS once per season load (the Intl timezone math when an
   * arrival time is set, one per game, never re-paid on a tick or an unrelated re-render), then
   * the doors once a minute as forty integer comparisons against the clock.
   */
  const nowMs = useMinuteClock();
  const gameDayWindowById = useMemo(() => {
    const map = new Map<string, { opensAtMs: number; closesAtMs: number }>();
    for (const e of events) {
      const shape = toGameDayEventShape(e);
      if (!isGameDayEvent(shape)) continue;
      const window = gameDayWindow(shape);
      if (window) map.set(e.id, window);
    }
    return map;
  }, [events]);
  const gameDayHrefById = useMemo(() => {
    const map = new Map<string, string>();
    for (const [id, w] of gameDayWindowById) {
      if (windowHolds(w, nowMs)) map.set(id, gameDayConsolePath(orgSlug, teamId, id));
    }
    return map;
  }, [gameDayWindowById, orgSlug, teamId, nowMs]);
  const assignment = assignments.find(a => a.teamId === teamId);
  // An assistant who reaches this page read-only must not be handed an "Add Event" button. Fails
  // CLOSED while the assignment resolves — the empty state only renders past the !assignment guard.
  /**
   * Which doors the event panel may show THIS coach on the selected event — the door rows
   * (Attendance, Lineup, Scouting), the score form, the award button, editing — computed once from
   * the grants and read by both the fetch and the panel's markup (the sheet is handed this object),
   * so a row and the read behind it can never disagree. Fails closed while capabilities load. See
   * `lib/coach-schedule-doors.ts`.
   */
  const drawerDoors = scheduleDrawerDoors(page.capabilities, {
    isGame: !!selectedEvent && GAME_EVENT_TYPES.includes(selectedEvent.eventType),
    isLineupEvent: isLineupEvent(selectedEvent),
    hasOpponent: !!selectedEvent?.opponent,
    scoutingAvailable,
  });
  // The page-level create + the panel's Edit / Cancel / Delete — ONE rule, read from the
  // doors object rather than computed a second time beside it (`/review`, 2026-09-10).
  const canAddEvents = drawerDoors.editEvent;
  // `label` is required here — this object also goes straight to openHelp() from the empty state,
  // where there is no HelpButton label to fall back to.
  const scheduleHelpRequest = {
    module: 'coaches' as const,
    sectionIds: ['recipe-premium-schedule', 'recipe-game-day-details'],
    label: 'Schedule',
    fullGuideHref: `/${orgSlug}/coaches/help#recipe-premium-schedule`,
  };

  // ⚠ THE PINNED MASTHEAD IS SERVER-RENDERED BY THE TEAM LAYOUT, AND A LAYOUT DOES NOT RE-RENDER
  // ON CLIENT NAVIGATION. That is what makes it free on every page after the first — and it is
  // also why changing the schedule here would otherwise leave the bar announcing "Game day —
  // Lions, 6:30" for a game the coach just cancelled, for the rest of their session. Every reload
  // after the initial mount means something changed, so it asks the router to re-render the
  // server layout too (client state is preserved — this is a data refresh, not a remount).
  // /review 2026-08-02.
  const router = useRouter();
  const firstLoadRef = useRef(true);

  /** `quiet`: see lib/hooks/useFreshOnReturn. Here `loading` would also unmount the list and re-open it on today. */
  const fetchEvents = useCallback(async (quiet?: QuietRead) => {
    if (!quiet) {
      setLoading(true);
      setError('');
    }
    if (firstLoadRef.current) firstLoadRef.current = false;
    else if (!quiet) router.refresh(); // on a return the team layout asks for the bar's facts itself
    try {
      const res = await (quiet ?? asIs)(fetch(`/api/coaches/${orgSlug}/teams/${teamId}/events`));
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      const nextEvents: RepTeamEvent[] = data.events ?? [];
      setEvents(nextEvents);
      setError('');
      // Batch 4: compare the mirrored games against what this device last showed the coach. A
      // reschedule keeps their lineup and attendance (those attach to the game, not its time
      // slot) — this is purely so they KNOW. First sight is recorded silently; a flagged move
      // stays up until the coach opens the game.
      const { moved, nextSeen } = diffSeenTimes(nextEvents, readSeenTimes(teamId));
      setMovedGames(moved);
      setAcknowledgedMoves(new Set());
      writeSeenTimes(teamId, nextSeen);
      setDismissedDupes(readDismissedDuplicates(teamId));
      setMismatchIds(new Set<string>(data.lineupMismatchEventIds ?? []));
      setTeamTags(data.tags ?? []);
      setTagsByEventId(data.tagsByEventId ?? {});
      setClubSources(data.clubSources ?? {});
      setClubTrades(data.clubTrades ?? {});
      setPracticeOffers(Array.isArray(data.practiceOffers) ? data.practiceOffers : []);
      setClosureMarks(data.closureMarks ?? {});
      setTrophyQuestions(data.trophyQuestions ?? {});
      setClubEvents(Array.isArray(data.clubEvents) ? data.clubEvents : []);
      setPlaces(Array.isArray(data.places) ? data.places : []);
      setClubVenues(data.clubVenues?.inClub ? { inClub: true, venues: data.clubVenues.venues ?? [] } : { inClub: false, venues: [] });
      setUsualFacilityByVenue(data.usualFacilityByVenue ?? {});
      if (data.arrivalDefaults) setArrivalDefaults({ game: data.arrivalDefaults.game ?? null, practice: data.arrivalDefaults.practice ?? null });
      setFamiliesSeeSchedule(data.familiesSeeSchedule !== false);
      setConnectedFamilies(data.connectedFamilies);
      setFamilyHeadcounts(data.familyHeadcounts ?? null);
      // Tryout sessions are projected onto the calendar as read-only markers. Non-fatal: if this
      // fails the schedule still works, tryout dates just won't show.
      // Tryout markers + real tournament games are both optional read-only overlays keyed only on
      // org/team — fetch them concurrently (one round-trip, not two) and apply each independently.
      const [tryoutRes, gamesRes] = await Promise.allSettled([
        (quiet ?? asIs)(fetch(`/api/coaches/${orgSlug}/teams/${teamId}/tryout-sessions`), { soft: true }),
        (quiet ?? asIs)(fetch(`/api/coaches/${orgSlug}/teams/${teamId}/tournament-games`), { soft: true }),
      ]);
      if (tryoutRes.status === 'fulfilled' && tryoutRes.value?.ok) {
        try { setTryoutSessions((await tryoutRes.value!.json()).sessions ?? []); } catch { /* optional */ }
      }
      if (gamesRes.status === 'fulfilled' && gamesRes.value?.ok) {
        try { setTournamentGames((await gamesRes.value!.json()).games ?? []); } catch { /* optional */ }
      }
      return nextEvents;
    } catch (e: unknown) {
      if (!(e instanceof QuietMiss)) setError(errorMessage(e, 'Failed to load events'));
    } finally {
      // A quiet read never started the loading state, so it never ends one: an ordinary read may still be on its way.
      if (!quiet) setLoading(false);
    }
  }, [orgSlug, teamId, router]);

  useFreshOnReturn(quiet => { void fetchEvents(quiet); }, { enabled: !loading, paused: saving });

  // Player Awards data — separate from fetchEvents (own endpoints), but loaded alongside it so
  // the give-award picker and the slide-over's "Awards given" section are ready without a
  // second round trip when a coach opens a game.
  const fetchAwardData = useCallback(async () => {
    try {
      const [typesRes, awardsRes] = await Promise.all([
        fetch(`/api/coaches/${orgSlug}/teams/${teamId}/award-types`),
        fetch(`/api/coaches/${orgSlug}/teams/${teamId}/awards`),
      ]);
      if (typesRes.ok) setAwardTypes((await typesRes.json()).tags ?? []);
      if (awardsRes.ok) {
        const awardsData = await awardsRes.json();
        setTeamAwards(awardsData.awards ?? []);
        setAwardPlayers(awardsData.players ?? []);
        setAwardShareLook(awardsData.share ?? null);
      }
    } catch { /* non-fatal — the schedule still works without award data */ }
  }, [orgSlug, teamId]);

  useEffect(() => {
    void Promise.resolve().then(() => fetchEvents());
    void Promise.resolve().then(fetchAwardData);
  }, [fetchEvents, fetchAwardData]);

  // ── Batch 4 derived collections ─────────────────────────────────────────────
  // Every DATED tournament game is now a real event on this calendar, so the read-only chip must
  // only render what could NOT be mirrored — an unresolved bracket slot with no start time.
  // Filtering on the mirrored ids (rather than "has a date") also keeps a game visible as a chip
  // in the window between the organizer scheduling it and the next sync landing.
  // Memoised, and declared HERE with the other hooks (above this component's early returns —
  // hooks must run in the same order every render).
  // ONE de-duplication rule for the overlay, the calendar file and the coach's calendar feed (Club Tier 6d).
  const unmirroredGames = useMemo(() => unmirroredOrganizerGames(events, tournamentGames), [events, tournamentGames]);
  const movedEventIds = useMemo(
    () => new Set(movedGames.map(m => m.eventId).filter(id => !acknowledgedMoves.has(id))),
    [movedGames, acknowledgedMoves],
  );
  // The coach's own hand-entered copies of games that now arrive automatically — derived from
  // `events` rather than mirrored into state, so the two can never fall out of step. "Keep both"
  // is remembered, and a pair drops out the moment either side stops existing.
  const duplicatePairs = useMemo(() => findDuplicateSelfEntries(events), [events]);
  // A repeating event's dates per answer, for its pencil's menu (owner ruling 2026-10-09) — worked out once per open
  // event, not on every render of the page (the minute clock re-renders it).
  const selectedReach = useMemo(
    () => (selectedEvent?.isRecurring ? seriesReach(events, selectedEvent) : null),
    [events, selectedEvent],
  );
  // The schedule chip's 🏆 badge — derived from `teamAwards` (already refetched by
  // `fetchAwardData` after every give/edit/remove) rather than the events fetch's own snapshot,
  // which only refreshes on a full reload. Two sources of the same count could disagree the
  // moment either fetch lands first; deriving from one keeps the badge honest right away.
  const awardCountByEventId = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of teamAwards) {
      if (!a.eventId) continue;
      counts[a.eventId] = (counts[a.eventId] ?? 0) + 1;
    }
    return counts;
  }, [teamAwards]);
  const liveDuplicates = useMemo(
    () => duplicatePairs.filter(p => !dismissedDupes.has(p.key)),
    [duplicatePairs, dismissedDupes],
  );

  // Open a deep-linked event once events have loaded (client-only param read — no Suspense needed).
  // Runs once; the coach can freely close or switch events afterwards.
  useEffect(() => {
    if (deepLinkHandledRef.current) return;
    if (loading || events.length === 0) return;
    deepLinkHandledRef.current = true;
    try {
      const sp = new URLSearchParams(window.location.search);
      const eventId = sp.get('event');
      if (!eventId) return;
      const ev = events.find(e => e.id === eventId);
      if (!ev) return;
      // THE ADDRESS GRAMMAR (stage 1 · E5): `?tab=attendance` opens the event WITH THE ROOM OPEN on
      // top — the Overview's four links, Insights' "Take attendance" and the next-step card stay
      // three taps from a saved answer; `?tab=scouting` opens the book's panel; `?tab=lineup` (the
      // builder's way home, §222) and no tab open the sheet itself, the Lineup row on screen one.
      // A view this coach's grants do not open is simply not opened — the sheet shows.
      const arrived = arrivedOnEvent(ev.id);
      openEvent(ev, sheetViewFromTab(sp.get('tab')));
      // Arrived by link from elsewhere, the sheet takes no Back level and this entry keeps the address.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the one-shot deep link, beside the open it goes with
      if (arrived) { setArrivalEventId(ev.id); return; }
      // ⚠ THE ADDRESS BELONGS TO THE SHEET, NOT TO THE PAGE UNDER IT. A commit from now the
      // sheet's floor puts `?event=…` on an entry of its OWN (`sheetAddress`), and gives it back
      // when the coach closes the game. This entry — the one the link, the builder's arrow or a
      // reload landed on — hands the query over now, so closing the game leaves a plain schedule
      // behind instead of an address naming a game that is no longer open (which a reload would
      // then re-open). Silent by construction: the state carries Next's internals, so its patched
      // `replaceState` passes it straight to the browser. Any OTHER param on the address is
      // untouched — `?add=practice` is read by its own effect, which runs after this one.
      // ⚠ THE ORDER IS NOT A COINCIDENCE AND DOES NOT DEPEND ON WHERE THE HOOKS SIT. Opening the
      // sheet is a state change, so its floor cannot push its entry until the NEXT commit — this
      // hand-off has always happened a full commit earlier, which is what lets the step read a
      // plain schedule as the view it must revert to when the coach closes the game.
      sp.delete('event');
      sp.delete('tab');
      const rest = sp.toString();
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${rest ? `?${rest}` : ''}`);
    } catch { /* ignore malformed params */ }
  }, [loading, events]); // eslint-disable-line react-hooks/exhaustive-deps

  // THE LIST OPENS ON TODAY, IN ITS OWN FRAME, AT EVERY WIDTH (stage 2 · C1; Club Tier 6c Ask 3 — C3): the shared hook,
  // which a team's schedule (admin) reads too. It runs on every LOAD of the list — the first, a return from Week or
  // Month, and the refetch after a save (`fetchEvents` unmounts the list behind the loading line).
  // `?day=YYYY-MM-DD` (Club Tier Stage 7d): "Games on your Schedule" on a tournament's page opens the
  // Schedule on the tournament's first day — the list scrolls there, and Week / Month move their cursor
  // to it. Read once on mount and handed off the address like `?event=`; a DAY, never a year.
  const [linkedDay, setLinkedDay] = useState<string | null>(null);
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const day = sp.get('day');
      if (!day || !isCalendarDate(day)) return;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLinkedDay(day);
      setCursorDate(day);
      setSelectedDay(day);
      sp.delete('day');
      const rest = sp.toString();
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${rest ? `?${rest}` : ''}`);
    } catch { /* ignore malformed params */ }
  }, []);
  useScheduleOpensOnToday({ scrollerRef, tailRef, active: !loading && view === 'list', trigger: `${teamId}|${view}|${loading}`, day: linkedDay });

  // `?offer={tradeId}` (Club schedules Stage 5): a "{team} offers you a practice" notice opens that offer — a give holds no
  // practice of this team's to open. Followed from the address, not read once on mount (/review 2026-11-30): a notice opened
  // while the coach is already on the Schedule changes only the query, and nothing remounts. Handed off the address after.
  const searchParams = useSearchParams();
  const offerParam = searchParams.get('offer');
  useEffect(() => {
    if (!offerParam || !/^[0-9a-f-]{36}$/i.test(offerParam)) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpenOffer(offerParam);
    try {
      const sp = new URLSearchParams(window.location.search);
      sp.delete('offer');
      const rest = sp.toString();
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${rest ? `?${rest}` : ''}`);
    } catch { /* ignore malformed params */ }
  }, [offerParam]);

  // `?add=practice` (practices re-evaluation stage 0, D6): the Practice plans empty state's button
  // opens the Add Practice FORM directly rather than landing the coach on the list two clicks short
  // of it. Its own effect, not a branch of the one above: that one waits for a non-empty events
  // list, and a fresh team — the one case this link exists for — has none. Only for a coach who
  // may add events; anyone else lands on the list as before. Runs once.
  useEffect(() => {
    if (addDeepLinkHandledRef.current) return;
    if (loading || !canAddEvents) return;
    addDeepLinkHandledRef.current = true;
    try {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('add') === 'practice') openAddForm('practice');
    } catch { /* ignore malformed params */ }
  }, [loading, canAddEvents]); // eslint-disable-line react-hooks/exhaustive-deps

  // Nav-hide + body-scroll-lock while a full-screen modal (detail or the day-list sheet) is open —
  // folded onto the shared CoachesOverlayProvider (Coach Portal Batch 1, Phase 1.2-1.6 sweep) so
  // this page's lock travels with the same lifecycle as every other sheet-owning surface instead
  // of a bespoke local effect. ⚠ NOT the add/edit form: it stands in QuestionShell, which registers
  // its own overlay — counting it here as well double-incremented the shared counter on the
  // expenses panel once, and the nav stayed hidden after the form closed.
  const anyModalOpen = !!selectedEvent || !!daySheet;
  useOverlayOpen(anyModalOpen);

  // ── Add / edit event ────────────────────────────────────────────────────────

  function openAddForm(type: RepEventType, overrides?: Partial<EventForm>) {
    setAddTypeMenuOpen(false);
    setFormInit({ form: seedAddForm(type, { cursorDate, arrivalDefaults, overrides }), editing: null });
  }

  function openEditForm(event: RepTeamEvent, scope: SeriesScope = 'one', dates: readonly string[] = [], asKind?: ClubTimeKind) {
    // The form stands where the sheet stood (a modal over a slide-over would be two overlays), so
    // it remembers the game it was opened from and returns there — Back, Cancel, Escape or Save
    // (owner, 2026-09-21: "back … brings me back to the schedule, not back to the game where I
    // came from"). The "+ Add" doors never close a sheet, so they have nothing to return to.
    // Edit is the sheet's head pencil, never inside a view (stage 1 · E2; the pencil 2026-10-09), so the
    // coach returns to the sheet itself.
    returnToEventId.current = event.id;
    setSelectedEvent(null);
    setFormInit({
      // Session B: "Make it a home game" / "Make it a practice again" open the pencil with that choice already made.
      form: asKind ? toClubKind(seedEditForm(event, tagsByEventId[event.id] ?? []), asKind, event.opponent ?? null)
        : seedEditForm(event, tagsByEventId[event.id] ?? []),
      // Batch 4: editing a mirrored tournament game opens the form in restricted mode — the
      // organizer's facts render as context, only the coach's own fields are editable.
      // A repeating event arrives with the dates its pencil's menu row named (owner ruling 2026-10-09): a This &
      // future / All edit lists them, checks each for clashes and saves them in one press.
      editing: {
        eventId: event.id, mirrored: isMirroredEvent(event), scope, scopeDates: scope === 'one' ? [] : [...dates],
        // Scheduling simplicity pass 4b (ruling 5): who a move of the team's OWN event tells (undefined = unread: say nothing).
        reached: connectedFamilies,
        // The club's practice opens the restricted form, in the club's words (Club Tier 11a).
        // Its part rides along so the read-only Where says "Field 1, side A" (Club schedules Stage 2).
        club: event.clubScheduleSlotId && clubSources[event.clubScheduleSlotId]
          ? {
            sectionMask: event.sectionMask, fieldSections: event.fieldSections,
            // Session B: what the pencil on the club's time says — whose time, who else is on it (ruling 10), who is told
            // (ask 8), what waits on it and ends with a change to a game (B5), and whether a score holds it a game (ruling 13).
            teamName: assignment?.teamName ?? '', sharedWith: clubSources[event.clubScheduleSlotId].sharedWith ?? [],
            reached: connectedFamilies ?? null, wasKind: (event.eventType === 'league_game' ? 'league_game' : 'practice') as ClubTimeKind,
            wasOpponent: event.opponent ?? null,
            hasScore: scoreSaved(event),
            past: !!event.startsAt && Date.parse(event.startsAt) < Date.now(),
            waiting: {
              offered: clubTrades[event.id]?.open?.side === 'offered',
              give: clubTrades[event.id]?.open?.kind === 'give',
              asked: clubTrades[event.id]?.open?.side === 'asked',
              handBack: !!clubSources[event.clubScheduleSlotId].ask && !clubSources[event.clubScheduleSlotId].ask?.late,
            },
          }
          : null,
      },
    });
  }

  /** The coach closed the event they arrived on: the page's own entry is the schedule's again. */
  function leaveArrival() {
    if (arrivalEventId === null) return;
    setArrivalEventId(null);
    addressPageEntry(`${base}/schedule`, true);
  }

  /** The game the open edit form returns to when it closes — see `openEditForm`. */
  const returnToEventId = useRef<string | null>(null);
  /** Back on the game the form was opened from, if it is still on the calendar. */
  function returnToEvent(list: RepTeamEvent[]) {
    const id = returnToEventId.current;
    returnToEventId.current = null;
    const ev = id ? list.find(e => e.id === id) : null;
    if (ev) openEvent(ev);
    else if (id) leaveArrival(); // the edit took the event off the list: nothing to come back to, so no arrival to keep
  }

  function closeForm(list: RepTeamEvent[]) {
    setFormInit(null);
    returnToEvent(list);
  }

  function openEvent(event: RepTeamEvent, view: SheetView | null = null) {
    setSheetView(view);
    setDaySheet(null);
    setSelectedEvent(event);
    // Opening a moved game IS the acknowledgement — the coach has now seen the new time, so this
    // device stops flagging it. The row's "Moved" chip has to clear in the same breath: writing
    // only to storage would leave it on the calendar until some unrelated action refetched.
    // The sheet reads its moved note from a snapshot taken here, so the detail line still shows this time.
    if (isMirroredEvent(event) && movedGames.some(m => m.eventId === event.id)) {
      acknowledgeSeen(teamId, event.id, event.startsAt);
      setAcknowledgedMoves(prev => new Set(prev).add(event.id));
    }
  }

  // "+N more" in a month cell (and any future day tap): a single event opens its detail
  // straight away; several — or any with an offered practice — open a day list (bottom-sheet) so the coach can pick one.
  function openDay(dateKey: string, dayEvents: RepTeamEvent[], dayOffers: PracticeOfferRow[]) {
    if (dayEvents.length === 0 && dayOffers.length === 0) return;
    if (dayEvents.length === 1 && dayOffers.length === 0) { openEvent(dayEvents[0]); return; }
    setDaySheet({ dateKey, events: dayEvents, offers: dayOffers });
  }

  /**
   * Batch 4 — remove the coach's own hand-entered copy of a game that now arrives from the
   * tournament automatically. Their copy may carry real attendance and a real lineup, so the
   * confirm counts them out loud before anything is deleted; nothing here touches the mirrored
   * game (which isn't theirs to delete anyway).
   */
  async function handleRemoveDuplicate(pair: DuplicateGamePair) {
    const own = events.find(e => e.id === pair.ownId);
    // `saving` is set BEFORE the count fetch below, not after the confirm: the counts take a round
    // trip, and an un-disabled button in that window lets a second click open a second confirm —
    // which hijacks the shared dialog's single resolver slot and leaves the first click hung.
    if (!own || saving) return;
    setSaving(true);
    // Count what goes with it, so the confirm can be specific rather than vaguely ominous.
    let attendanceCount = 0;
    let hasLineup = false;
    try {
      const [attRes, lineupRes] = await Promise.allSettled([
        fetch(`/api/coaches/${orgSlug}/teams/${teamId}/events/${pair.ownId}/attendance`),
        fetch(`/api/coaches/${orgSlug}/teams/${teamId}/events/${pair.ownId}/lineup`),
      ]);
      if (attRes.status === 'fulfilled' && attRes.value.ok) {
        const d = await attRes.value.json();
        attendanceCount = ((d.attendance ?? []) as RepTeamEventAttendance[])
          .filter(a => countedAttendanceStatus(a.status) !== 'unknown').length; // a Maybe is Not marked (ruling 2)
      }
      if (lineupRes.status === 'fulfilled' && lineupRes.value.ok) {
        const d = await lineupRes.value.json();
        hasLineup = Boolean(d.lineup);
      }
    } catch { /* the confirm just stays general — never block the action on a count */ }

    const carried = [
      attendanceCount > 0 ? `its attendance (${attendanceCount} player${attendanceCount === 1 ? '' : 's'})` : null,
      hasLineup ? 'its saved lineup' : null,
    ].filter(Boolean);
    const tail = 'The tournament’s version stays, and you can take attendance and build the lineup on that one instead.';
    const message = carried.length > 0
      ? `${carried.join(' and ')} ${carried.length > 1 ? 'go' : 'goes'} with it. ${tail}`
      : tail;

    try {
      if (!(await confirm({
        title: `Remove your copy of “${own.name}”?`,
        message,
        confirmText: 'Remove it',
        cancelText: 'Cancel',
        tone: 'danger',
      }))) return;
      await deleteEventRequest(orgSlug, teamId, pair.ownId, 'one');
      await fetchEvents();
    } catch (e: unknown) {
      // Surfaced on the page (beside the duplicate notice), not in the slide-over.
      setError(errorMessage(e, 'Could not remove the event'));
    } finally {
      setSaving(false);
    }
  }

  // ── Export ──────────────────────────────────────────────────────────────────

  // The rows and the calendar entries are written in `lib/export/schedule-calendar`, from the
  // instant in the org's zone — see its header for the day-late defect this replaced (D-1).
  function handleExportXLSX() {
    const rows = coachScheduleSheetRows(events);
    const headers = serializeHeaders(SCHEDULE_EXPORT_COLS);
    const data    = serializeRows(rows, SCHEDULE_EXPORT_COLS);
    const filename = buildFilename(
      { org: currentOrg?.slug, dataset: 'schedule', scope: assignment?.teamName },
      'xlsx',
    );
    downloadXLSX(filename, headers, data, 'Schedule');
  }

  function handleExportCSV() {
    const rows = coachScheduleSheetRows(events);
    const headers = serializeHeaders(SCHEDULE_EXPORT_COLS);
    const data    = serializeRows(rows, SCHEDULE_EXPORT_COLS);
    const filename = buildFilename(
      { org: currentOrg?.slug, dataset: 'schedule', scope: assignment?.teamName },
      'csv',
    );
    downloadCSVBlob(filename, generateCSV(headers, data));
  }

  async function handleExportICS() {
    const filename = buildFilename(
      { org: currentOrg?.slug, dataset: 'schedule', scope: assignment?.teamName },
      'ics',
    );
    // Club Tier 6d (A1/B2): the file speaks the coach's FEED words and carries what this screen shows — the tryout
    // days (fetched only for a coach who runs tryouts; the route refuses anyone else, so the list is empty for them)
    // the organizer's games the list doesn't hold yet (S6D-05: it wrote the events alone), and the club's events.
    const teamName = assignment?.teamName ?? 'Team';
    const here = `${window.location.origin}${base}`;
    await downloadICSFromInstants(
      filename,
      coachScheduleCalendarEntries(events, {
        closureMarks,
        teamName,
        sport: sportPack.id,
        tryoutDays: tryoutSessions,
        organizerGames: tournamentGames,
        clubEvents,
        timeZone: clubZone,
        linkFor: (kind, id) => (kind === 'event' ? `${here}/schedule?event=${encodeURIComponent(id)}`
          : kind === 'tryout' ? `${here}/tryouts` : `${here}/schedule`),
      }),
      teamCalendarName(teamName, currentOrg?.name),
    );
  }

  // ── Rendering ───────────────────────────────────────────────────────────────

  if (ctxLoading) return <LoadingState label="Loading the schedule…" />;
  if (!page.hasAccess) {
    return (
      <div className={styles.notAssigned}>
        <h2>Team not found</h2>
        <p>You are not assigned to this team.</p>
      </div>
    );
  }

  // The date arrows (Week / Month). ⚠ C6-01: they step the CALENDAR — a week is seven calendar days, a month keeps
  // the day and clamps it — never a device-midnight Date (which skipped a month from the 29th to the 31st and fell a
  // day short east of UTC). Both arrows keep the phone Month's chosen day on the grid the cursor now shows (C2).
  function navigate(dir: -1 | 1) {
    const next = stepScheduleCursor(view, cursorDate, dir);
    setCursorDate(next);
    setSelectedDay(chosen => chosenDayAfterStep(view, next, chosen, tournamentToday()));
  }

  const curMonth = cursorDate.slice(0, 7);
  const curWeek  = mondayOfDay(cursorDate); // the cursor is a calendar date: its Monday, never moved through a clock

  /** The date row (Week / Month) — the shared part; placed on the line above 900 px and on its own row at 900 and below. */
  const dateNav = view === 'list' ? null : <ScheduleDateNav view={view} cursor={cursorDate} onStep={navigate} />;

  /** What every event row carries, and what all three views draw from. */
  /** A club practice's source (Club Tier 11a): the schedule's name, and whether THIS team handed its slot back. */
  const clubSourceOf = (e: RepTeamEvent) => {
    const src = e.clubScheduleSlotId ? clubSources[e.clubScheduleSlotId] : undefined;
    // Stage 11d: the team's waiting ask on it — the amber pill on its row, what was asked at the practice's end. Part C: the
    // hand-back that took a cancelled one (its end: the sentence and the ways back), read from the hand-back's record.
    return src ? {
      scheduleName: src.scheduleName, handedBack: !!src.handedBack, ask: src.ask ?? null,
      handBack: src.handBack ?? null, teamName: assignment?.teamName ?? '', holds: src.holds !== false,
      // Club schedules Stage 4: the practice's trade state (the pill on its row; the door, callout and lines on its page).
      trade: clubTrades[e.id] ?? null,
    } : null;
  };
  /** "9 of 13 in", or the red "5 out, at most 8 can play" (Stage 4b, asks 7 and 8; shortened 2026-12-01). */
  const headcountFor = (e: RepTeamEvent) => {
    const c = familyHeadcounts?.[e.id];
    if (!c) return null;
    const short = isShort(c, sportPack.fieldPositions.length);
    const words = short ? FAMILY_AVAILABILITY_COACH_WORDS.rowShort(c) : FAMILY_AVAILABILITY_COACH_WORDS.rowCount(c);
    return words ? { words, short } : null;
  };
  const rowDecor: ScheduleRowDecor = {
    mismatchIds, awardCountByEventId, movedEventIds, bookRecordFor, gameDayHrefById, openEvent, clubSourceOf, headcountFor, closureMarks,
  };
  const viewData: ScheduleViewData = {
    events, tryoutSessions, unmirroredGames, sport: sportPack.id, tryoutsHref: `${base}/tryouts`, decor: rowDecor,
    clubEvents: clubEventRows, openClubEvent: setOpenClubEvent,
    practiceOffers, openPracticeOffer: setOpenOffer,
  };

  // Page-header ruling 2026-08-11: header actions, extracted so the CoachPageHeader call stays
  // scannable (same shape as the Money panels' headerActions consts).
  /**
   * House rule 2 — the export sits above what it exports: at the toolbar line's end above 640, in the
   * title row on a phone (C4).
   *
   * ⚠ ON A PHONE THE MARK IS A CALENDAR, NOT A DOWNLOAD ARROW. The two spreadsheets drop out and
   * the only survivor writes the season into the phone's own calendar rather than dropping a file
   * in a downloads folder — a download arrow would promise the wrong thing for the single most
   * useful control on this screen at 390px. The rule is unchanged (a toolbar control is icon-only
   * on a phone); the icon follows the ACTION.
   */
  /* One document in three file types, so no document picker — just the list (owner ruling
     2026-08-24: a dropdown with one option is worse than no dropdown). And no hints: a row
     is its name and its extension. "Calendar .ics" is the one that does something other than
     drop a file in Downloads, and the trigger already says so on a phone by swapping the
     download arrow for a calendar mark. ONE list for both forms of the control (the toolbar's
     line above 640, the title row at ≤640). */
  const scheduleExportChoices = [
    { id: 'xlsx', name: 'Excel', ext: '.xlsx', run: handleExportXLSX },
    { id: 'csv', name: 'CSV', ext: '.csv', run: handleExportCSV },
    { id: 'ics', name: 'Calendar', ext: '.ics', phone: 'keep' as const, run: handleExportICS },
  ];
  /**
   * ⚖ SUBSCRIBE LIVES BEHIND THIS EXPORT (Club Tier Stage 6d, B2 — design log 2026-10-11, Stage 6d ruling 1): at a desk a
   * row under the files that opens the Subscribe window in the dialog's place; on a phone the calendar mark opens the
   * Calendar menu (Subscribe on this phone · Download a copy (.ics)). Every coach who can see the schedule gets their
   * OWN link (Ask 1). The Schedule is the only caller that passes it.
   */
  const scheduleSubscribe = page.capabilities?.schedule
    ? { orgSlug, teamId, teamName: assignment?.teamName ?? 'Team' }
    : undefined;
  const scheduleExport = (
    <CoachExportButton
      label="Schedule"
      disabled={events.length === 0}
      phoneIcon={<CalendarPlus size={14} />}
      choices={scheduleExportChoices}
      subscribe={scheduleSubscribe}
    />
  );

  /**
   * ⚖ ONE TOOLBAR LINE (Club Tier Stage 6c, Ask 4 — standard §11 C4). At a desk the title row keeps only the title (and
   * its "?"); under it ONE line: the view switch, the dates (wider than 900 px — they follow the view, which sets their
   * unit), then Export and Add Event, the lime last. Three rows of controls stood above the first day before. IMPORT,
   * a door used about once a season, lives in Add Event's menu ("Import a schedule") — the 2026-10-01 rule (a rare
   * tool behind a menu), and how it reaches a phone for the first time. On a phone (≤640) the title row carries the
   * view glyph, Export (as its calendar mark — the one file a phone keeps) and the "+", in every view.
   */
  const ViewGlyph = VIEW_GLYPH[view];
  /** Add Event, with Import at its foot — ONE menu, placed in the title row on a phone and on the toolbar line above
   *  it (one instance, never two: the empty state's own "Add Event" opens it, and two menus on one open state would
   *  rise as two drawers). */
  const addEventMenu = canAddEvents ? (
    <CoachToolbarMenu
      label="Add Event"
      icon={<Plus size={15} aria-hidden />}
      variant="primary"
      /* House rule 3: the words go on a phone and the label survives as the accessible name. */
      collapseOnPhone
      /* And the chevron goes with them (stage 2 · C1, owner 2026-09-21): the lime square is the
         add door on every list in the portal; the menu is unchanged behind it. */
      bareOnPhone
      /* And on a phone the menu rises from the bar as a drawer (Sheet Frame D5, owner 2026-10-05),
         titled because the dim covers the square that opened it; ≥641 keeps the card under the button. */
      drawerOnPhone
      drawerTitle="Add event"
      /* Controlled, because the empty state's own "Add Event" opens THIS menu. */
      open={addTypeMenuOpen}
      onOpenChange={setAddTypeMenuOpen}
    >
      {ADD_MENU.map(({ type, nested }) => {
        const Icon = EVENT_ICONS[type];
        return (
          <CoachToolbarMenuItem
            key={type}
            nested={nested}
            /* The per-type colour is set on the icon itself, so it beats the shared slot's
               olive without either one having to know about the other. */
            icon={<Icon size={15} style={{ color: EVENT_COLORS[type] }} />}
            label={EVENT_LABELS[type]}
            onSelect={() => openAddForm(type)}
          />
        );
      })}
      <CoachToolbarMenuSeparator />
      <CoachToolbarMenuItem
        icon={<Upload size={15} aria-hidden />}
        label={IMPORT_WORDS}
        onSelect={() => { setAddTypeMenuOpen(false); setImportToast(''); setImportOpen(true); }}
      />
    </CoachToolbarMenu>
  ) : null;

  const scheduleHeaderActions = (
    <>
      {/* THE VIEW MENU (phone re-evaluation stage 2 · C1, owner ruling 2026-09-21): at ≤640 the
          List · Week · Month toggle is this one glyph beside the create — the CURRENT view's glyph,
          no word, no chevron — opening three radio rows. Rendered at every width and shown by the
          stylesheet at ≤640 only; the kit toolbar's toggle beneath is the ≥641 form (the server
          renders both, CSS decides). Not a create: house rule 4 is about the one create, which
          keeps its corner. Roster's List / Depth chart toggle stays a toggle — two options do not
          earn a menu.
          ⚠ A DRAWER, NOT A POPOVER (Sheet Frame D5, owner 2026-10-05): the card that hung from this
          44px square at the top of the screen rises from the bar like every other phone menu, titled
          VIEW because the dim covers the square that opened it. This trigger only renders at ≤640, so
          on a phone it is always the drawer. */}
      <span className={styles.viewMenuPhone}>
        <CoachToolbarMenu label={`Change view · ${VIEW_WORD[view]}`} icon={<ViewGlyph size={20} aria-hidden />} variant="glyph"
          drawerOnPhone drawerTitle="View">
          {VIEW_MODES.map(v => {
            const Glyph = VIEW_GLYPH[v];
            return <CoachToolbarMenuItem key={v} icon={<Glyph size={16} aria-hidden />} label={VIEW_WORD[v]} checked={view === v} onSelect={() => setView(v)} />;
          })}
        </CoachToolbarMenu>
      </span>
      {/* Export on a phone: the 44px calendar mark in the title row, in EVERY view (C13 — it used to be a row under
          the List only). The toolbar's button is the ≥641 form; both render, the stylesheet shows one. */}
      <span className={styles.schedulePhoneOnly}>{scheduleExport}</span>
      {isPhone && addEventMenu}
    </>
  );

  return (
    <div className={`${styles.page} ${styles.pageWide} ${styles.schedulePage}`} data-view={view}>
      {/* Header (page-header ruling 2026-08-11): "Schedule" — the name the nav already uses;
          "Team Calendar" said "team" (the masthead's job) and disagreed with its own menu item.
          Actions right, "?" in its fixed corner; the view switcher rides the views below. */}
      <CoachPageHeader
        icon={Calendar}
        title="Schedule"
        actions={scheduleHeaderActions}
        /* House rule 4: the one create keeps the title line's corner beside the "?" on a phone —
           and since stage 2 · C1 the view menu sits there with it, for every coach: a read-only
           assistant has no create and no import, but still switches views, so the row never
           drops (the create gates itself on `canAddEvents`; `actionsPhoneHidden` would take the
           view menu with it). */
        actionsPhoneInTitleRow
        /* The view menu and the create are the PHONE's glyphs (the toolbar below is the computer's): above 900 the row is empty. */
        actionsPhoneOnly
        helpLabel="Schedule"
        help={scheduleHelpRequest}
      />

      {/* THE TOOLBAR LINE (C4): the view switch leads; the dates follow it wider than 900 px; Export and Add Event at
          its right end, the lime last. ≥641 only — on a phone the switch is the glyph in the title row (stage 2 · C1). */}
      <CoachListToolbar actions={<><span className={styles.scheduleExportIcon}>{scheduleExport}</span>{!isPhone && addEventMenu}</>} className={styles.scheduleToolbarWide}>
        <CalendarViewSwitch views={VIEW_MODES} value={view} onChange={setView} label="Show the schedule as" />
        {view !== 'list' && <div className={styles.calNavOnLine}>{dateNav}</div>}
      </CoachListToolbar>

      {/* Batch 4 — the hand-entered duplicates. Coaches worked around the missing tools by typing
          their tournament games in themselves; now the real ones arrive automatically, those teams
          have two rows for one game and BOTH count toward the record. We name the collision and
          offer a one-tap fix — never a silent merge, because their copy may hold real attendance
          and a real lineup. "Keep both" is a genuine answer and is remembered. */}
      {!loading && liveDuplicates.length > 0 && (
        <div className={styles.dupeNotice} role="status">
          {liveDuplicates.slice(0, 1).map(pair => {
            const mirror = events.find(e => e.id === pair.mirrorId);
            const own = events.find(e => e.id === pair.ownId);
            if (!mirror || !own) return null;
            return (
              <div key={pair.key} className={styles.dupeNoticeBody}>
                <p className={styles.dupeNoticeHead}>
                  This game now comes from {mirror.name} automatically
                </p>
                <p className={styles.dupeNoticeText}>
                  You also added &ldquo;{own.name}&rdquo; yourself on {fmtDate(own.startsAt)}. Keeping both counts it twice in your record.
                  {liveDuplicates.length > 1 && ` (${liveDuplicates.length - 1} more like this.)`}
                </p>
                <div className={styles.dupeNoticeActions}>
                  <button type="button" className={styles.btnPrimary} disabled={saving} onClick={() => void handleRemoveDuplicate(pair)}>Remove my copy</button>
                  <button
                    type="button"
                    className={styles.btnGhost}
                    onClick={() => { dismissDuplicate(teamId, pair.key); setDismissedDupes(readDismissedDuplicates(teamId)); }}
                  >
                    Keep both
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* What an import just did — above the calendar it changed, not adrift at the page foot. */}
      {importToast && (
        <p className={styles.importResult} role="status">{importToast}</p>
      )}

      {loading && <LoadingState label="Loading the schedule…" />}
      {!loading && error && <p className={styles.errorText}>{error}</p>}

      {/* THE CALENDAR BODY — on a phone, THE SCROLLER (stage 2 · C1, owner ruling 2026-09-21): the
          list, Week and Month live in this box between the title row and the bar, and it is what
          scrolls; the document does not (the chat room's construction — `data-schedule-scroller`
          is what the global page-scroll lock keys on at ≤640). The month band pins at its top; it
          opens positioned on today; "+" and the view menu never move. Above 640 it is a plain
          block and the page scrolls as a document, exactly as before. */}
      <div ref={scrollerRef} className={`${styles.scheduleScroller}${view === 'list' ? ` ${styles.scheduleListFrame}` : ''}`} data-schedule-scroller>
      {/* The dates on their own row at 900 px and narrower (C4) — inside the scroller, as the phone has always had them. */}
      {view !== 'list' && <div className={styles.calNavOwnRow}>{dateNav}</div>}

      {!loading && !error && (
        view === 'list'  ? <ScheduleListView data={viewData} canAddEvents={canAddEvents} onAddEvent={() => setAddTypeMenuOpen(true)} onHelp={() => openHelp(scheduleHelpRequest)} />
        : view === 'week'  ? <ScheduleWeekView data={viewData} curWeek={curWeek} />
        : <ScheduleMonthView data={viewData} curMonth={curMonth} selectedDay={selectedDay} onSelectDay={setSelectedDay} onOpenDay={openDay} />
      )}
      {/* The spacer that lets today — or the last month — reach the top of the frame (sized by the open-on-today
          effect from the frame's own height; 60vh until it has run). */}
      {view === 'list' && <div ref={tailRef} className={styles.scheduleTail} aria-hidden />}
      </div>

      {/* ── Day list (mobile month-cell tap) ──────────────────────────────── */}
      {daySheet && (
        <div className={`${styles.modalOverlay} ${styles.daySheetOverlay}`} onPointerDown={e => { if (e.target === e.currentTarget) (() => setDaySheet(null))?.(); }}>
          <div className={styles.daySheet} onClick={e => e.stopPropagation()}>
            <div className={styles.daySheetHeader}>
              <h2 className={styles.daySheetTitle}>
                {dayHeading(daySheet.dateKey, tournamentToday())}
              </h2>
              <button className={styles.modalCloseBtn} aria-label="Close" onClick={() => setDaySheet(null)}>
                <X size={18} />
              </button>
            </div>
            <div className={styles.calEventList}>
              {/* Offers lead, as they do in the cell. */}
              {daySheet.offers.map(o => (
                <PracticeOfferChip key={`po-${o.tradeId}-${o.week}`} row={o} dayKey={daySheet.dateKey}
                  onOpen={tradeId => { setDaySheet(null); setOpenOffer(tradeId); }} />
              ))}
              {sortDayEvents(daySheet.events).map(e => (
                <ScheduleEventChip key={e.id} event={e} decor={rowDecor} dayKey={daySheet.dateKey} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Detail slide-over ─────────────────────────────────────────────── */}
      {/* E12: a club event's read-only sheet (no door; only the club changes it). */}
      {openClubEvent && (
        <ClubEventSheet event={openClubEvent} onClose={() => setOpenClubEvent(null)}
          onOpenList={openClubEvent.teamList ? () => { setOpenTeamList(openClubEvent.id); setOpenClubEvent(null); } : undefined} />
      )}
      {openTeamList && (
        <TeamListWindow orgSlug={orgSlug} teamId={teamId} eventId={openTeamList}
          onClose={() => setOpenTeamList(null)} onChanged={() => void fetchEvents()} />
      )}
      {/* Stage 5 (drawing tab 4): another team's practice offered to this one, opened from its dashed row or the notice. An
          answer reads the season again (the practice is theirs now, or gone from the list) and the page says it once. */}
      {openOffer && (
        <PracticeOfferWindow key={openOffer} orgSlug={orgSlug} teamId={teamId} tradeId={openOffer}
          onClose={refused => { setOpenOffer(null); if (refused) void fetchEvents(); }}
          onDone={text => { setOpenOffer(null); setImportToast(text); void fetchEvents(); }} />
      )}
      {/* One sheet per event: keyed on the event, so opening another starts clean — its view, the
          room's filter, a half-typed score, the award dialog. The RSVP sheet is the sheet's own sibling. */}
      {selectedEvent && (
        <ScheduleEventSheet
          key={selectedEvent.id}
          orgSlug={orgSlug}
          teamId={teamId}
          base={base}
          event={selectedEvent}
          initialView={sheetView}
          arrival={arrivalEventId === selectedEvent.id}
          isPhone={isPhone}
          nowMs={nowMs}
          sportPack={sportPack}
          capabilities={page.capabilities}
          drawerDoors={drawerDoors}
          places={places}
          teamTags={teamTags}
          tagIds={tagsByEventId[selectedEvent.id] ?? []}
          teamAwards={teamAwards}
          awardTypes={awardTypes}
          awardPlayers={awardPlayers}
          awardShareLook={awardShareLook}
          moved={movedGames.find(m => m.eventId === selectedEvent.id) ?? null}
          // Stage 7d (drawing 8): the road back to the coach's tournament page — behind the Tournaments
          // door, so a coach without it gets a plain note, never a row that leads nowhere.
          mirroredGameSource={tournamentRoadBack(
            selectedEvent.sourceTournamentGameId,
            tournamentGames,
            (() => { const a = assignments.find(x => x.teamId === teamId); return !!a && canOpenTournaments(a.capabilities); })(),
            base,
          )}
          bookEntry={selectedEvent.opponent ? bookByKey.get(normalizeOpponentName(selectedEvent.opponent)) ?? null : null}
          gameDayLive={gameDayHrefById.has(selectedEvent.id)}
          familiesSeeSchedule={familiesSeeSchedule}
          connectedFamilies={connectedFamilies}
          familyAnswersOn={familyHeadcounts !== null}
          seriesReach={selectedReach}
          clubSource={clubSourceOf(selectedEvent)}
          closureMark={closureMarks[selectedEvent.id] ?? null}
          clubName={currentOrg?.name ?? ''}
          trophyQuestion={trophyQuestions[selectedEvent.id] ?? null}
          onTrophyAnswered={q => setTrophyQuestions(cur => ({ ...cur, [selectedEvent.id]: q }))}
          onHandedBack={text => setImportToast(text)}
          onClose={() => { setSelectedEvent(null); leaveArrival(); }}
          onEdit={openEditForm}
          onAddGame={ev => {
            setSelectedEvent(null);
            leaveArrival();
            // Seed the game on the tournament's start day so it lands inside the span.
            const start = `${ev.startsAt ? dayStr(ev.startsAt) : cursorDate}T${DEFAULT_EVENT_HOUR}`;
            openAddForm('tournament_game', {
              parentEventId: ev.id,
              name: `${ev.name} – Game`,
              startsAt: start,
              endsAt: addHoursLocal(start, 2),
            });
          }}
          // Only the event still open takes the fresh record: a cancel or score that lands after the coach closed
          // the sheet must not reopen it (/review 2026-10-09 — the ✕ never waited on the save).
          onEventChanged={ev => setSelectedEvent(cur => (cur?.id === ev.id ? ev : cur))}
          onDeleted={() => { setSelectedEvent(null); leaveArrival(); }}
          refresh={fetchEvents}
          onBookChanged={() => { void loadBook(); }}
          onAwardsChanged={() => { void fetchAwardData(); }}
        />
      )}

      {/* ── Schedule import (Chunk C, P1 #7) ───────────────────────────────── */}
      {importOpen && (
        <ScheduleImportSheet
          orgSlug={orgSlug}
          teamId={teamId}
          // Resolved to the ORG'S calendar day + clock here, because that is the day the coach's
          // spreadsheet means. A raw UTC slice would put every evening game on the wrong date and
          // so match the wrong row (C0).
          existing={events.map(e => {
            const zoned = utcToZonedInputs(e.startsAt);
            return {
              id: e.id,
              eventType: e.eventType,
              day: zoned.date,
              time: zoned.time,
              opponent: e.opponent ?? null,
              name: e.name,
              location: e.location ?? null,
              isMirrored: isMirroredEvent(e),
            };
          })}
          onClose={() => setImportOpen(false)}
          onImported={({ created, updated }) => {
            setImportOpen(false);
            setImportToast(
              [created ? `${created} added` : '', updated ? `${updated} updated` : '']
                .filter(Boolean).join(' · ') || 'Schedule updated',
            );
            void fetchEvents();
          }}
        />
      )}

      {/* ── Add / edit event modal ─────────────────────────────────────────── */}
      {formInit && (
        <ScheduleEventForm
          orgSlug={orgSlug}
          teamId={teamId}
          sport={sportPack.id}
          init={formInit}
          events={events}
          places={places}
          clubVenues={clubVenues}
          usualFacilityByVenue={usualFacilityByVenue}
          teamTags={teamTags}
          onTagCreated={tag => setTeamTags(t => [...t, tag])}
          bookEntries={bookEntries}
          clubSpellings={clubSpellings}
          loadBook={loadBook}
          refresh={fetchEvents}
          onCancel={() => closeForm(events)}
          onCreated={async () => { setFormInit(null); await fetchEvents(); }}
          onUpdated={refreshed => closeForm(refreshed)}
        />
      )}
    </div>
  );
}
