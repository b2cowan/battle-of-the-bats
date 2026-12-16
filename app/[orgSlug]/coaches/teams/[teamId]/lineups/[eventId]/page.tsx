'use client';
import { use, useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import type { Notice } from '@/components/shared/PageNotice';
import { useSearchParams } from 'next/navigation';
import { rescueFocusTo, useDismissable } from '@/lib/overlay-hooks';
import { useBackStep } from '@/components/coaches/useBackStep';
import { SheetLabel } from '@/components/coaches/SheetFrame';
import LineupDrawer from '@/components/coaches/LineupDrawer';
import { useIsPhoneNav } from '@/lib/hooks/useIsPhoneNav';
import { ListOrdered, CalendarDays, Undo2, Redo2, MoreHorizontal } from 'lucide-react';
import { useCoaches } from '@/lib/coaches-context';
import CoachNotOnTeam from '@/components/coaches/CoachNotOnTeam';
import CoachPageHeader from '@/components/coaches/CoachPageHeader';
import { useOrg } from '@/lib/org-context';
import { useConfirm } from '@/components/coaches/ConfirmProvider';
import UnsavedChangesGuard from '@/components/coaches/UnsavedChangesGuard';
import SaveStatusPill from '@/components/coaches/SaveStatusPill';
import { getSportPack, DEFAULT_SPORT } from '@/lib/sports';
import { normalizeRulesOverride } from '@/lib/lineup-caps';
import type { PositionPolicy } from '@/lib/lineup-generator';
import {
  downloadLineupPoster, downloadBattingOrderCard, buildPositionLegend, buildFilename,
  fetchResolvedPdfSettings, DEFAULT_PDF_SETTINGS, type OrgPdfSettings, type LineupPosterPlayer, type LineupPosterOrientation,
} from '@/lib/export';
import { playerName, isCallUp } from '@/lib/coach-roster-name';
import { formatInOrgZone } from '@/lib/timezone';
import {
  LINEUP_POSITIONS, buildLineupRows, renumberBattingOrder, sortLineupRows, type LineupPlayerRow,
} from '@/lib/lineup-grid';
import { analyzeLineup } from '@/lib/lineup-analysis';
import { gameHasStarted } from '@/lib/coach-game-day';
import { safeReturnPath, returnLabel } from '@/lib/development-address';
import { SCRIMMAGE_LABEL } from '@/lib/coach-schedule-vocab';
import { sideWord } from '@/lib/coach-tournament-games';
import { useMinuteClock } from '@/lib/use-minute-clock';
import CallUpSheet, { type CallUpPoolRow } from '@/components/coaches/CallUpSheet';
import { CoachToolbarMenu, CoachToolbarMenuItem } from '@/components/coaches/CoachToolbarMenu';
import LineupCopyFrom, { type LineupCopyPick } from '@/components/coaches/LineupCopyFrom';
import LineupSaveTemplate from '@/components/coaches/LineupSaveTemplate';
import { copyLineup, type LineupCopySource, type LineupCopyWhat } from '@/lib/lineup-copy';
import LineupEditor from '../_LineupEditor';
import { familyEventOpen, lineupFamilyOuts, lineupTagWord, type LineupFamilyAnswer } from '@/lib/family-availability-rules';
import styles from '../../../../coaches.module.css';
import type {
  LineupSettings, LineupRulesOverride,
  RepAttendanceStatus, RepLineupMode, RepRosterPlayer, RepTeamEvent, RepTeamEventAttendance,
  RepTeamLineup, RepTeamLineupEntry, RepTeamLineupTemplate, RepProgramYear,
} from '@/lib/types';

// ⚠ Both format in the ORG's zone (corrected 2026-08-16), matching the Lineups hub next door.
// These were bare `toLocaleDateString` / `toLocaleTimeString` calls — the reader's clock, not the
// field's — which is precisely what `lib/timezone.ts` was written to stop. `startsAt` is a stored
// instant, so a coach reading this from another province was told the wrong start time, and the
// same string is stamped onto the printed lineup poster and the batting-order card.
function fmtDate(iso: string) {
  return formatInOrgZone(iso, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}
function fmtTime(iso: string) {
  return formatInOrgZone(iso, { hour: 'numeric', minute: '2-digit' });
}
// The meta line's date in two parts — the day and the year — so a phone can drop the year (stage
// 3 · D4: the Schedule's rows never carry it and the season has one; at 360 it was what wrapped
// "View on schedule" onto a 44px line of its own). Joined, the two read exactly as `fmtDate`.
function fmtDay(iso: string) {
  return formatInOrgZone(iso, { weekday: 'short', month: 'short', day: 'numeric' });
}
function fmtYear(iso: string) {
  return formatInOrgZone(iso, { year: 'numeric' });
}
function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}
// A saved per-game rules override as the Setup panel's three fields — read on load and by a copy.
function gameRulesFrom(ro: LineupRulesOverride | null | undefined) {
  return {
    maxPos: ro?.maxInningsPerPosition != null ? String(ro.maxInningsPerPosition) : '',
    pitcher: ro?.pitcherMaxInnings != null ? String(ro.pitcherMaxInnings) : '',
    minPlay: ro?.minInningsPerPlayer != null ? String(ro.minInningsPerPlayer) : '',
  };
}
// "Emma Ross" · "Emma Ross and Kai Lee" · "Emma Ross, Kai Lee and Ava Brennan" — for the copy's notice.
function joinNames(names: string[]) {
  return names.length <= 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

// The poster's turn is a PER-DEVICE preference, not a per-lineup fact: a clipboard coach picks
// portrait once and never sees landscape again unless they ask (owner decision D1, 2026-09-19).
// First-time default is portrait (D2) — most coaches carry a clipboard, and the taller rows are
// the better pen sheet at seven or nine innings. Same store as the library sort order: local to
// the browser, read once on mount, and the sheet still prints if storage is unavailable.
const POSTER_ORIENTATION_KEY = 'flhq-coach-poster-orientation';
function readPosterOrientation(): LineupPosterOrientation {
  try { return localStorage.getItem(POSTER_ORIENTATION_KEY) === 'landscape' ? 'landscape' : 'portrait'; } catch { return 'portrait'; }
}

export default function CoachLineupBuilderPage({
  params: paramsPromise,
}: {
  params: Promise<{ orgSlug: string; teamId: string; eventId: string }>;
}) {
  const { orgSlug, teamId, eventId } = use(paramsPromise);
  const searchParams = useSearchParams();
  const { assignments, loading: ctxLoading } = useCoaches();
  const { currentOrg } = useOrg();
  const confirm = useConfirm();
  const base = `/${orgSlug}/coaches/teams/${teamId}`;

  const assignment = assignments.find(a => a.teamId === teamId);
  const sportPack = getSportPack(assignment?.teamSport ?? DEFAULT_SPORT);
  const canLineups = assignment ? assignment.capabilities.lineups : true;
  const lineupHelpRequest = {
    module: 'coaches' as const,
    sectionIds: ['premium-lineups'],
    fullGuideHref: `/${orgSlug}/coaches/help#premium-lineups`,
  };

  const [event, setEvent] = useState<RepTeamEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [lineupMode, setLineupMode] = useState<RepLineupMode>('everyone_bats');
  const [lineupInningCount, setLineupInningCount] = useState(sportPack.defaultPeriodCount);
  const [lineupNotes, setLineupNotes] = useState('');
  const [lineupRows, setLineupRows] = useState<LineupPlayerRow[]>([]);
  const [lineupPdfOpen, setLineupPdfOpen] = useState(false);
  // The "Print with open roles?" question is up over the Print drawer: a tap on it is not a tap off the drawer.
  const [printAsking, setPrintAsking] = useState(false);
  const [pdfIncludeNotes, setPdfIncludeNotes] = useState(false);
  const [posterOrientation, setPosterOrientation] = useState<LineupPosterOrientation>('portrait');
  // Read after mount — storage is a per-viewer convenience the server cannot see, so the first
  // client render must match the server's; the remembered turn arrives one commit later, long
  // before the Print menu can open. Once per mount, cannot cascade — the library sort's shape.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPosterOrientation(readPosterOrientation());
  }, []);
  function choosePosterOrientation(next: LineupPosterOrientation) {
    setPosterOrientation(next);
    try { localStorage.setItem(POSTER_ORIENTATION_KEY, next); } catch { /* no storage — this print still uses the choice */ }
  }
  // The Tools menu's three panels (owner rulings 2026-10-02): Copy from, Save as template, and Print
  // (`lineupPdfOpen`, above). One open at a time; the menu itself is CoachToolbarMenu's own state.
  const [copyOpen, setCopyOpen] = useState(false);
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);
  const [templates, setTemplates] = useState<RepTeamLineupTemplate[]>([]);
  // The page notice band; it stays until the coach's next change (markLineupDirty), not on a timer.
  const [lineupNotice, setLineupNotice] = useState<Notice | null>(null);
  const [lineupSeasonCaps, setLineupSeasonCaps] = useState<LineupSettings | null>(null);
  const [gameRules, setGameRules] = useState({ maxPos: '', pitcher: '', minPlay: '' });
  const [lineupLoading, setLineupLoading] = useState(false);
  const [lineupSaving, setLineupSaving] = useState(false);
  const [lineupDirty, setLineupDirty] = useState(false);
  const [lineupError, setLineupError] = useState('');
  const [pdfSettings, setPdfSettings] = useState<OrgPdfSettings | null>(null);
  // Persisted Draft/Ready (mig 304, Phase 2 D1) — the honest badge shown outside the builder.
  // Before game time every ordinary save resets this to 'draft' server-side; markLineupDirty()
  // mirrors that locally the instant an edit happens, so the UI never shows "Ready" for the ~900ms
  // until autosave lands. At or after game time (D11d) neither side resets it: the edit is the
  // game, not a reopened plan — the same clock the server reads (`gameHasStarted`), read here to
  // the minute so a tab left open through first pitch changes its mind at the right moment.
  const [lineupStatus, setLineupStatus] = useState<'draft' | 'ready'>('draft');
  const [lineupReadyAt, setLineupReadyAt] = useState<string | null>(null);
  /* Signed-in family accounts Stage 4b (Part 6, ask 13): when the lineup was last saved, and the family's answer per rostered
     player (null = nothing about answers exists here: the builder is exactly as before). "Said Out after you saved" compares the two. */
  const [lineupSavedAt, setLineupSavedAt] = useState<string | null>(null);
  const [familyAnswers, setFamilyAnswers] = useState<LineupFamilyAnswer[] | null>(null);
  const [markingReady, setMarkingReady] = useState(false);
  const [readyError, setReadyError] = useState('');
  const nowMs = useMinuteClock();
  const gameStarted = !!event && gameHasStarted(event, nowMs);
  // ⚠ THE LINE ABOVE THE GRID ENDS ON THE COACH'S NEXT EDIT, NOT ON THE NEXT SAVE (Copy from,
  // 2026-10-02). Every edit passes through here. The save path used to clear it instead, and the
  // save that an action's OWN edit triggers landed ~1s later — so "Copied the order and positions
  // from …" (and the call-up it names) vanished before it could be read. An action that posts a line
  // does so after its edit, so its line survives; the coach's next change takes it away.
  function markLineupDirty() {
    setLineupNotice(null);
    setLineupDirty(true);
    if (!gameStarted) setLineupStatus('draft');
  }

  // Attendance is loaded READ-ONLY here (edited on the Schedule) — used only to flag lineup ↔
  // attendance mismatches. The lineup and attendance are independent: neither auto-changes the other.
  const [attendanceRows, setAttendanceRows] = useState<{ player: RepRosterPlayer; status: RepAttendanceStatus; note: string }[]>([]);

  /* ── Call-ups on this game (mig 309) ──────────────────────────────────────────────────────────
     `callUps` is only ever the players linked to THIS game. The saved pool is fetched on demand
     when the sheet opens and lives nowhere else — owner ruling R3, 2026-09-22: three saved call-ups
     show as nothing until the coach asks. */
  const [callUps, setCallUps] = useState<RepRosterPlayer[]>([]);
  const [callUpSheetOpen, setCallUpSheetOpen] = useState(false);
  const [callUpPool, setCallUpPool] = useState<CallUpPoolRow[]>([]);
  /* Two flags, not one: `loading` is the sheet fetching its saved list when it opens, `saving` is
     the coach's own add. Merged, the submit button read "Adding…" for the first second every time
     the sheet opened — a control describing an action nobody had started (owner, on first look). */
  const [callUpLoading, setCallUpLoading] = useState(false);
  const [callUpSaving, setCallUpSaving] = useState(false);
  const [callUpError, setCallUpError] = useState('');

  // ── Undo/redo — snapshots of the editable lineup state (notes excluded on purpose). ──
  // `rules` rides a step ONLY when the action changed the game's rules — Copy from's "Order and
  // positions" brings the source's override across, so its one Undo must take that back too. Every
  // other step leaves the rules out, exactly as before: undoing a position never reverts a rules edit.
  type LineupSnap = { rows: LineupPlayerRow[]; mode: RepLineupMode; innings: number; rules?: typeof gameRules };
  const [lineupHistory, setLineupHistory] = useState<{ undo: LineupSnap[]; redo: LineupSnap[] }>({ undo: [], redo: [] });
  const lineupSnap = (withRules = false): LineupSnap => ({ rows: lineupRows, mode: lineupMode, innings: lineupInningCount, ...(withRules ? { rules: gameRules } : {}) });
  function pushLineupUndo(withRules = false) {
    setLineupHistory(h => ({ undo: [...h.undo, lineupSnap(withRules)].slice(-60), redo: [] }));
  }
  function applyLineupSnap(s: LineupSnap) {
    setLineupRows(s.rows);
    setLineupMode(s.mode);
    setLineupInningCount(s.innings);
    if (s.rules) setGameRules(s.rules);
    markLineupDirty();
  }
  function undoLineup() {
    if (lineupHistory.undo.length === 0) return;
    const prev = lineupHistory.undo[lineupHistory.undo.length - 1];
    const cur = lineupSnap(!!prev.rules);
    applyLineupSnap(prev);
    setLineupHistory(h => ({ undo: h.undo.slice(0, -1), redo: [...h.redo, cur] }));
  }
  function redoLineup() {
    if (lineupHistory.redo.length === 0) return;
    const next = lineupHistory.redo[lineupHistory.redo.length - 1];
    const cur = lineupSnap(!!next.rules);
    applyLineupSnap(next);
    setLineupHistory(h => ({ undo: [...h.undo, cur], redo: h.redo.slice(0, -1) }));
  }

  const buildGameRulesOverride = (): LineupRulesOverride | null => normalizeRulesOverride({
    maxInningsPerPosition: gameRules.maxPos,
    pitcherMaxInnings: gameRules.pitcher,
    minInningsPerPlayer: gameRules.minPlay,
  });
  const lineupSig = () => JSON.stringify({ m: lineupMode, i: lineupInningCount, n: lineupNotes, g: gameRules, r: lineupRows.map(r => [r.player.id, r.battingOrder, r.starter, r.inningPositions]) });
  const lineupSigRef = useRef('');
  useEffect(() => { lineupSigRef.current = lineupSig(); }, [lineupRows, lineupMode, lineupInningCount, lineupNotes, gameRules]); // eslint-disable-line react-hooks/exhaustive-deps

  // Team-resolved PDF settings (D4: team accent/branding win over the club's) — optional;
  // poster falls back to defaults. Cleanup-guarded so a slow response for a previous team
  // can never land as this team's branding.
  useEffect(() => {
    let cancelled = false;
    void fetchResolvedPdfSettings(`/api/coaches/${orgSlug}/teams/${teamId}/pdf-settings`)
      .then(s => { if (!cancelled) setPdfSettings(s); });
    return () => { cancelled = true; };
  }, [orgSlug, teamId]);

  // Saved lineup templates (team + active-program-year scoped, not per event).
  const reloadTemplates = useCallback(async () => {
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/lineup-templates`);
      if (!res.ok) return;
      const data = await res.json();
      setTemplates(data.templates ?? []);
    } catch { /* non-blocking — templates are optional */ }
  }, [orgSlug, teamId]);
  useEffect(() => { if (canLineups) void Promise.resolve().then(reloadTemplates); }, [canLineups, reloadTemplates]);

  // Load the game + its lineup. Sequence guard: a slow earlier response must not stomp a newer one.
  const loadSeqRef = useRef(0);
  const load = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    const isStale = () => seq !== loadSeqRef.current;
    setLoading(true);
    setLineupLoading(true);
    setLoadError('');
    setLineupError('');
    setLineupDirty(false);
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/events/${eventId}/lineup`);
      if (!res.ok) {
        const d = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(d.error ?? 'Could not load this lineup');
      }
      const data: {
        event?: RepTeamEvent;
        players?: RepRosterPlayer[];
        callUps?: RepRosterPlayer[];
        attendance?: RepTeamEventAttendance[];
        lineup?: RepTeamLineup | null;
        entries?: RepTeamLineupEntry[];
        programYear?: RepProgramYear | null;
        familyAnswers?: LineupFamilyAnswer[];
      } = await res.json();
      if (isStale()) return;

      setEvent(data.event ?? null);
      const players = data.players ?? [];
      /* Call-ups on THIS game (mig 309) — never the saved pool, which lives behind the sheet. A game
         nobody has been called up to gets `[]` however many the team has. */
      const gameCallUps = data.callUps ?? [];
      setCallUps(gameCallUps);
      const attendanceByPlayer = new Map((data.attendance ?? []).map(row => [row.playerId, row]));
      /* ⚠ Attendance rows are the ROSTER's, not the roster plus call-ups. `attendanceRows` is what
         feeds the editor's `roster` prop and therefore "Not in the lineup", and a call-up in there
         would be indistinguishable from one of your own players in exactly the list this feature
         exists to keep clean. Call-ups reach the editor through its own `callUps` prop. */
      setAttendanceRows(players.map(player => {
        const existing = attendanceByPlayer.get(player.id);
        return { player, status: existing?.status ?? 'unknown', note: existing?.note ?? '' };
      }));

      const mode = data.lineup?.lineupMode ?? 'everyone_bats';
      const entries = data.entries ?? [];
      /* Rows come from the SAVED lineup (independent of attendance). A brand-new lineup (no entries
         yet) seeds from the whole active roster as a starting point the coach trims/fills.
         ⚠⚠ THE LOOKUP MUST INCLUDE CALL-UPS. It is built from `players` alone before mig 309, and
         a saved lineup's call-up entries would then resolve to `undefined` and be silently filtered
         out — the borrowed player would vanish from a lineup that had been saved with them in it,
         leaving a hole in the batting order and a card that no longer matched the game.
         ⚠ The SEED (a brand-new lineup) stays the active roster only: seeding from call-ups would
         put a borrowed player in the order before anyone asked for them. */
      const rosterById = new Map([...players, ...gameCallUps].map(p => [p.id, p]));
      const seedPlayers = entries.length > 0
        ? entries.map(e => rosterById.get(e.playerId)).filter((p): p is RepRosterPlayer => !!p)
        : players;
      setLineupMode(mode);
      setLineupInningCount(data.lineup?.inningCount ?? sportPack.defaultPeriodCount);
      setLineupNotes(data.lineup?.notes ?? '');
      setLineupSeasonCaps(data.programYear?.lineupSettings ?? null);
      setGameRules(gameRulesFrom(data.lineup?.rulesOverride));
      setLineupRows(renumberBattingOrder(sortLineupRows(buildLineupRows(seedPlayers, entries, mode)), mode));
      setLineupHistory({ undo: [], redo: [] });
      setLineupStatus(data.lineup?.status ?? 'draft');
      setLineupReadyAt(data.lineup?.readyAt ?? null);
      setLineupSavedAt(data.lineup?.updatedAt ?? null);
      setFamilyAnswers(data.familyAnswers ?? null);
      setReadyError('');
    } catch (e: unknown) {
      if (isStale()) return;
      setLoadError(errorMessage(e, 'Could not load this lineup'));
    } finally {
      if (!isStale()) { setLoading(false); setLineupLoading(false); }
    }
  }, [orgSlug, teamId, eventId, sportPack.defaultPeriodCount]);

  useEffect(() => {
    if (!ctxLoading && canLineups) void Promise.resolve().then(load);
  }, [ctxLoading, canLineups, load]);

  /* THE TOOLS MENU'S THREE PANELS — Copy from, Print, Save as template. Wherever the bar shows (≤900)
     each is the portal's sheet frame (Sheet Frame step 5): Copy from and Print in the MENU layer, on the
     bar; Save as template in the FORM layer, over it. The frame answers their outside tap, Escape and the
     phone's Back, and hands focus home to Tools however they close (`opener`). Above 900 they are
     anchored popovers hung off the ONE Tools wrap, and this page answers them: one dismiss boundary for
     all three, and a back step each (below). */
  const toolsRef = useRef<HTMLDivElement>(null);
  function closeToolPanels() { setCopyOpen(false); setSaveTemplateOpen(false); setLineupPdfOpen(false); }
  /* ⚠ AND THEN WHERE? — back to TOOLS, the button that opened all three (Sheet Frame step 2, 2026-10-05).
     A popover's Escape restores whatever held focus when it OPENED — the Tools menu's item, which
     unmounted in the same commit — so focus fell to `<body>`. `rescueFocusTo` yields to anything that took
     focus on its own. On a phone the frame hands focus home through `opener`. The Tools menu lends its
     button through `triggerRef`. */
  const toolsTriggerRef = useRef<HTMLButtonElement>(null);
  function escapeToolPanels() { closeToolPanels(); rescueFocusTo(toolsTriggerRef); }
  /* ⚠ BACK CLOSES THE PANEL, IT DOES NOT LEAVE THE PAGE (owner, 2026-09-22 — “when I hit back it brings
     me to the lineup list and not the lineup I am editing”). One level each, so Back — the gesture or
     the button — goes up ONE level to the page behind, and the panel's own exits consume it. On a phone
     the frame stands it; this page, for the popovers above 900. The bar's breakpoint, not the content
     one: the bar shows to 900, and so do the sheets. */
  const isPhoneNav = useIsPhoneNav();
  const toolPanelOpen = (copyOpen || saveTemplateOpen || lineupPdfOpen) && !isPhoneNav;
  useDismissable(toolPanelOpen && !printAsking, toolsRef, closeToolPanels, escapeToolPanels);
  useBackStep(copyOpen && !isPhoneNav, () => setCopyOpen(false));
  useBackStep(saveTemplateOpen && !isPhoneNav, () => setSaveTemplateOpen(false));
  useBackStep(lineupPdfOpen && !isPhoneNav, () => setLineupPdfOpen(false));
  /* PRINT IS A DIALOG THAT NAMES ITSELF (Sheet Frame step 2, D2): the keyboard lands on its first choice
     when it opens, as the Filter sheet's does — a panel announced as a dialog that never takes focus is
     never announced at all. Not modal: it is a menu-layer sheet, the bar stays live beneath it (D1). */
  const printRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (lineupPdfOpen) printRef.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }, [lineupPdfOpen]);

  // Auto-save the lineup ~0.9s after the last change (debounced) — no Save button.
  useEffect(() => {
    if (!lineupDirty || lineupSaving || !event || lineupLoading || lineupRows.length === 0) return;
    const t = setTimeout(() => { void handleLineupSave(); }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineupDirty, lineupSaving, lineupRows, lineupNotes, lineupMode, lineupInningCount, gameRules]);

  // ── Save as template (Tools › Save as template…) ──
  /* ⚠ CALL-UPS ARE LEFT OUT (D15, 2026-10-02). A template is the season's shape, and the server only
     lets one hold the team's own active roster — so a lineup with a call-up in it used to be refused
     whole ("Templates can only include active roster players") and nothing was saved. The order is
     renumbered without them, so a template never carries a gap where a borrowed player batted. */
  const templateRows = sortLineupRows(lineupRows).filter(row => !isCallUp(row.player));
  function lineupTemplatePayload() {
    let slot = 0;
    return templateRows.map(row => {
      const bats = lineupMode !== 'nine_player' || row.starter;
      return {
        playerId: row.player.id,
        battingOrder: bats ? ++slot : null,
        starter: lineupMode === 'nine_player' ? row.starter : true,
        inningPositions: row.inningPositions,
      };
    });
  }
  /** Saves a new template, or replaces one the team already has (D13). Throws with the message the
   *  window shows; on success the window closes and the line above the grid says what happened. */
  async function saveTemplate(name: string, replace: RepTeamLineupTemplate | null) {
    const shape = { lineupMode, inningCount: lineupInningCount, entries: lineupTemplatePayload() };
    const res = replace
      ? await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/lineup-templates/${replace.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(shape),
      })
      : await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/lineup-templates`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, ...shape }),
      });
    if (!res.ok) {
      const d = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(d.error ?? (replace ? 'Could not replace the template' : 'Could not save the template'));
    }
    await reloadTemplates();
    setLineupNotice({ tone: 'good', text: replace ? `Replaced “${replace.name}” with this lineup.` : `Saved “${name}” as a template.` });
    setSaveTemplateOpen(false);
  }
  /**
   * COPY FROM — put another game's lineup, or a template, onto this game (owner rulings 2026-10-02;
   * docs/projects/active/COACH_LINEUP_COPY_FROM_GAME_PLAN.md). The panel finds the source and asks
   * "Batting order" or "Order and positions"; this does the copy. The rules — who comes across, in
   * what order, with which positions — are `copyLineup`'s, shared by both sources and unit-tested.
   *
   * ⚠⚠ A COPIED CALL-UP IS LINKED TO THIS GAME *BEFORE* THE ROWS LAND (D5). A call-up belongs to one
   * game, and the server refuses a lineup row for a player who is neither rostered nor called up to
   * it. Rows landing first would hand the autosave a PUT it cannot win — the refused-save loop
   * `removeCallUpFromGame` documents. Undo afterwards puts the lineup back and leaves the call-up on
   * the game, out of the order, where the existing remove control takes them off.
   *
   * ⚠ This replaced "Start from template?" — a confirm mounted outside the drawer, whose "Keep current"
   * also read as a tap outside and closed the drawer (Mobile plan §13.6 #5). The panel's question is
   * the confirmation now, and one Undo reverses the copy.
   */
  /* ⚠ ONE COPY AT A TIME (/review, 2026-10-02). Reopening Tools mid-copy closes the panel but not the
     copy, so a second one could start while the first was still linking a call-up — and each read the
     same snapshot of this game's call-ups. A second answer while one is under way is refused, and the
     panel says so. */
  const copyingRef = useRef(false);
  async function copyIntoLineup(pick: LineupCopyPick, what: LineupCopyWhat) {
    if (copyingRef.current) throw new Error('Another copy is still finishing. Try again in a moment.');
    copyingRef.current = true;
    try {
      await copyNow(pick, what);
    } finally {
      copyingRef.current = false;
    }
  }
  async function copyNow(pick: LineupCopyPick, what: LineupCopyWhat) {
    const roster = attendanceRows.map(r => r.player);
    let gameCallUps = callUps;
    const broughtUp: RepRosterPlayer[] = [];
    const leftOut: RepRosterPlayer[] = [];
    if (pick.kind === 'game') {
      const inSource = new Set(pick.entries.map(e => e.playerId));
      const rosterIds = new Set(roster.map(p => p.id));
      const needed = pick.callUps.filter(p => inSource.has(p.id) && !rosterIds.has(p.id) && !gameCallUps.some(c => c.id === p.id));
      if (needed.length > 0) {
        // A call-up sheet GET still in flight read the list BEFORE these links — drop its answer.
        callUpSeq.current += 1;
        // Linked together: each add is one insert for one player, and its own response says whether
        // that player is on the game now — read per player, never one response's list as the truth.
        const linked = await Promise.all(needed.map(async p => {
          try {
            const res = await fetch(callUpsBase, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ playerId: p.id }) });
            const d: { callUps?: RepRosterPlayer[] } = await res.json().catch(() => ({}));
            return res.ok ? d.callUps ?? [] : null;
          } catch {
            return null;
          }
        }));
        needed.forEach((p, i) => {
          const row = linked[i]?.find(c => c.id === p.id);
          if (row) broughtUp.push(row); else leftOut.push(p);
        });
        gameCallUps = [...gameCallUps, ...broughtUp];
        // Merged INTO the list as it is now, never set from the snapshot this copy started with — a
        // call-up taken off the game meanwhile must stay off.
        setCallUps(list => [...list, ...broughtUp.filter(b => !list.some(c => c.id === b.id))]);
      }
    }

    const source: LineupCopySource = pick.kind === 'game'
      ? { lineupMode: pick.lineupMode, inningCount: pick.inningCount, entries: pick.entries }
      : { lineupMode: pick.template.lineupMode, inningCount: pick.template.inningCount, entries: pick.template.entries };
    const admissible = new Map([...roster, ...gameCallUps].map(p => [p.id, p]));
    const copyArgs = { currentMode: lineupMode, currentInnings: lineupInningCount, source, what, admissible };
    const plan = copyLineup({ current: lineupRows, ...copyArgs });

    const bringsRules = what === 'everything' && pick.kind === 'game';
    pushLineupUndo(bringsRules);
    setLineupMode(plan.lineupMode);
    setLineupInningCount(plan.inningCount);
    // Mapped again from the rows as they are NOW — the links above were awaited.
    setLineupRows(rows => copyLineup({ current: rows, ...copyArgs }).rows);
    if (bringsRules) setGameRules(gameRulesFrom(pick.rulesOverride));
    markLineupDirty();

    // What happened, and nothing more — the page saves by itself, so there is no "save when ready".
    const leftOutIds = new Set(leftOut.map(p => p.id));
    const departed = plan.skippedPlayerIds.filter(id => !leftOutIds.has(id)).length;
    const from = pick.kind === 'game' ? `${pick.label} (${pick.dayLabel})` : `“${pick.template.name}”`;
    setLineupNotice({ tone: 'good', text: [
      what === 'everything' ? `Copied the order and positions from ${from}.` : `Copied the batting order from ${from}.`,
      broughtUp.length ? `${joinNames(broughtUp.map(playerName))} ${broughtUp.length === 1 ? 'is' : 'are'} called up for this game too.` : '',
      leftOut.length ? `${joinNames(leftOut.map(playerName))} couldn’t be called up for this game and ${leftOut.length === 1 ? 'was' : 'were'} left out.` : '',
      departed ? `${departed} ${departed === 1 ? 'player is' : 'players are'} no longer on the team and ${departed === 1 ? 'was' : 'were'} left out.` : '',
    ].filter(Boolean).join(' ') });
    setCopyOpen(false);
  }

  // Reconcile actions for the attendance-mismatch banner — lineup-side only, dedup in the updater.
  function addPlayersToLineup(ids: string[]) {
    pushLineupUndo();
    setLineupRows(rows => {
      const present = new Set(rows.map(r => r.player.id));
      const added: LineupPlayerRow[] = ids
        .filter(id => !present.has(id))
        .map(id => attendanceRows.find(r => r.player.id === id)?.player)
        .filter((p): p is RepRosterPlayer => !!p)
        .map(p => ({ player: p, battingOrder: '', starter: lineupMode === 'everyone_bats', inningPositions: {}, notes: '' }));
      return added.length === 0 ? rows : renumberBattingOrder([...rows, ...added], lineupMode);
    });
    markLineupDirty();
  }
  function removePlayersFromLineup(ids: string[]) {
    const idSet = new Set(ids);
    if (!lineupRows.some(r => idSet.has(r.player.id))) return;
    pushLineupUndo();
    setLineupRows(rows => renumberBattingOrder(rows.filter(r => !idSet.has(r.player.id)), lineupMode));
    markLineupDirty();
  }

  /* ── Call-ups (mig 309) ──────────────────────────────────────────────────────────────────────
     The sheet's data is fetched when it OPENS, not with the page: it is the one thing on this
     screen a coach may never touch, and loading a pool nobody asked for on every lineup is the
     same instinct that put the pool on the page in the first place. */
  const callUpsBase = `/api/coaches/${orgSlug}/teams/${teamId}/events/${eventId}/call-ups`;

  /**
   * ⚠⚠ **SEQUENCE-GUARDED, like `load()` a few hundred lines up — and it was not, which is how a
   * removed call-up came back.** This writes the page's authoritative `callUps`, so a response that
   * arrives after something newer has changed it must be dropped. Without the guard: open the sheet
   * on slow field wifi, dismiss it, take a call-up off the game (the DELETE succeeds and the state
   * updates) — then the stale GET resolves and re-writes the list it read BEFORE the unlink,
   * putting that player back in the Call-ups group of a game they are no longer on. Adding them
   * from there produced a lineup the server would refuse to save.
   *
   * The same guard covers a double-open (the trigger toggles): two GETs, the older winning both the
   * pool and the list while its `finally` cleared the loading flag under the newer one.
   * Found by `/review`.
   */
  const callUpSeq = useRef(0);

  async function openCallUpSheet() {
    const seq = ++callUpSeq.current;
    setCallUpSheetOpen(true);
    setCallUpError('');
    setCallUpLoading(true);
    // Cleared, so a failed open can never render the PREVIOUS open's list as if it were current —
    // a stale pool with live Add buttons is worse than an empty one with an error above it.
    setCallUpPool([]);
    try {
      const res = await fetch(callUpsBase);
      const d = await res.json().catch(() => ({}));
      if (seq !== callUpSeq.current) return;
      if (!res.ok) throw new Error(d.error ?? 'Could not load your call-ups');
      setCallUpPool(d.pool ?? []);
      setCallUps(d.callUps ?? []);
    } catch (e: unknown) {
      if (seq !== callUpSeq.current) return;
      setCallUpError(errorMessage(e, 'Could not load your call-ups'));
    } finally {
      if (seq === callUpSeq.current) setCallUpLoading(false);
    }
  }

  /**
   * Call someone up — an existing name or a new one, one request either way.
   *
   * ⚠ **CALLING SOMEONE UP ALSO PUTS THEM IN THE LINEUP, because that is why you did it.** Landing
   * them in a "Call-ups" holding pen with a second Add to press would make the common path two taps
   * for no reason. Taking them back out of the order is the coach's next move if they change their
   * mind, and they stay on the game until removed from it explicitly.
   */
  async function submitCallUp(body: Record<string, unknown>) {
    setCallUpSaving(true);
    setCallUpError('');
    try {
      const res = await fetch(callUpsBase, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error ?? 'Could not call up that player');
      setCallUpSheetOpen(false);

      /* ⚠ The rows come back WITH the response, so there is no second request. This used to re-fetch
         the whole lineup endpoint to recover a row the POST already had in hand — re-running auth,
         the team, the working year, the event, the entire roster, attendance, the lineup, its entries
         and the same call-up read again: roughly ten queries and tens of KB, for one player. */
      const fresh: RepRosterPlayer[] = d.callUps ?? [];
      setCallUps(fresh);

      /* ⚠ If the row is not in the response the add did NOT take, as far as this screen can tell —
         another device may have taken them off the game between the link and the read. Say so and
         keep the sheet open, rather than closing silently on a player the coach believes is in the
         order. Found by `/review`. */
      const added = fresh.find(p => p.id === d.playerId);
      if (!added) {
        setCallUpSheetOpen(true);
        setCallUpError('That player is no longer on this game — try again.');
        return;
      }
      if (added) {
        pushLineupUndo();
        setLineupRows(rows => rows.some(r => r.player.id === added.id)
          ? rows
          : renumberBattingOrder(
            [...rows, { player: added, battingOrder: '', starter: lineupMode === 'everyone_bats', inningPositions: {}, notes: '' }],
            lineupMode,
          ));
        markLineupDirty();
      }
    } catch (e: unknown) {
      setCallUpError(errorMessage(e, 'Could not call up that player'));
    } finally {
      setCallUpSaving(false);
    }
  }

  /**
   * Take a call-up off this game entirely.
   *
   * ⚠ The server clears their lineup row too — a stranded entry would hold a batting slot and a
   * fielding position for a player no list on this screen can show. This mirrors that locally so
   * the screen matches without a reload, and pushes an undo step first so it is recoverable.
   */
  async function removeCallUpFromGame(playerId: string) {
    setCallUpError('');
    /* ⚠ Invalidate any sheet-open GET still in flight — its list was read BEFORE this unlink and
       would put the player straight back into the Call-ups group. */
    callUpSeq.current += 1;
    /**
     * ⚠⚠ **WAIT FOR THE SAVE CHAIN.** This handler is the only thing on this page that writes the
     * SAVED lineup from outside `saveChainRef` — the server clears the player's entry inside the
     * DELETE. This page's hard-won rule is that every lineup write is serialised, because two
     * writes have no server-side ordering: a debounced PUT already in flight could otherwise land
     * after the server's removal and restore the entry for a player who is no longer called up —
     * a row no list on this screen can show, still holding a batting slot and still printing.
     */
    await saveChainRef.current.catch(() => false);
    try {
      const res = await fetch(`${callUpsBase}?playerId=${encodeURIComponent(playerId)}`, { method: 'DELETE' });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error ?? 'Could not take that call-up off this game');
      }
      /**
       * ⚠⚠ **THE HISTORY IS CLEARED, NOT PUSHED TO — AND THE OLD `pushLineupUndo()` HERE COULD TRAP
       * A COACH ON THIS PAGE.** Every snapshot in the stack may hold a row for a player who is no
       * longer admissible to this lineup. Pressing Undo restored that row and marked the lineup
       * dirty; the autosave then PUT it, the server correctly refused it (they are neither on the
       * roster nor called up to this game), and the save-failed state re-triggered the same PUT —
       * forever, roughly once a second, with the unsaved-changes guard blocking navigation. Redo or
       * a reload was the only way out. Two `/review` lenses found it independently.
       *
       * The push was also a guaranteed no-op: this control only renders for a call-up already OUT
       * of the order, so the filter below removes nothing and the snapshot equalled current state —
       * costing the coach two Undo presses to reach their real last edit.
       *
       * Clearing is the honest answer. Taking someone off a game is a SERVER-side act that undo
       * cannot reverse, so offering an undo step for it was a promise the button could not keep.
       */
      setLineupRows(rows => renumberBattingOrder(rows.filter(r => r.player.id !== playerId), lineupMode));
      setLineupHistory({ undo: [], redo: [] });
      setCallUps(list => list.filter(p => p.id !== playerId));
    } catch (e: unknown) {
      setLineupNotice({ tone: 'bad', text: errorMessage(e, 'Could not take that call-up off this game') });
    }
  }

  /**
   * ⚠ Every lineup PUT from this page goes through ONE promise chain (the Game-Day console's own
   * guard, `/review` 2026-08-04; found missing HERE by `/review` 2026-09-20 on D11): two PUTs have
   * no server-side ordering, and Mark ready used to fire its own save while the debounced autosave
   * could still be in flight — the earlier PUT then landed AFTER the PATCH and reset the row the
   * coach had just marked to Draft, in front of them. Chained, the mark waits for every save that
   * was already going, and the newest body always writes last.
   */
  const saveChainRef = useRef<Promise<boolean>>(Promise.resolve(true));
  function handleLineupSave(): Promise<boolean> {
    const run = () => saveLineupNow();
    const next = saveChainRef.current.then(run, run);
    saveChainRef.current = next;
    return next;
  }
  async function saveLineupNow(): Promise<boolean> {
    if (!event) return true;
    const sigAtSave = lineupSig();
    setLineupSaving(true);
    setLineupError('');
    try {
      const rows = lineupRows.map(row => ({
        playerId: row.player.id,
        battingOrder: lineupMode === 'nine_player' && !row.starter ? null : row.battingOrder,
        starter: lineupMode === 'nine_player' ? row.starter : true,
        inningPositions: row.inningPositions,
        notes: row.notes ?? '',
      }));
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/events/${event.id}/lineup`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lineupMode, inningCount: lineupInningCount, notes: lineupNotes, rulesOverride: buildGameRulesOverride(), entries: rows }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(d.error ?? 'Lineup save failed');
      }
      const saved: { lineup?: { status?: 'draft' | 'ready'; readyAt?: string | null; updatedAt?: string } } = await res.json().catch(() => ({}));
      // The lineup WAS saved, whatever the grid has done since: a family's Out before this moment is no longer "after you saved".
      if (saved.lineup?.updatedAt) setLineupSavedAt(saved.lineup.updatedAt);
      // Both write-backs are signature-guarded: an edit made while this PUT was in flight has its
      // own save coming, and THAT response is the one that speaks for the grid as it is now.
      if (lineupSigRef.current === sigAtSave) {
        setLineupDirty(false);
        // The server decides what a save does to Ready (reset before game time, kept after) —
        // take its word so the strip never shows a status the row does not hold.
        if (saved.lineup?.status) { setLineupStatus(saved.lineup.status); setLineupReadyAt(saved.lineup.readyAt ?? null); }
      }
      return true;
    } catch (e: unknown) {
      setLineupError(errorMessage(e, 'Lineup save failed'));
      return false;
    } finally {
      setLineupSaving(false);
    }
  }

  // A dirty grid is saved first — marking ready must check the lineup as it IS, not as it was
  // before the coach's last few taps (same reasoning as the practice plan's "Send to staff").
  // Either way the mark waits for the save chain, so a PUT that was already in flight can never
  // land after the PATCH and quietly undo it.
  async function handleMarkReady() {
    if (markingReady) return;
    setMarkingReady(true);
    setReadyError('');
    try {
      const saved = lineupDirty ? await handleLineupSave() : await saveChainRef.current.catch(() => false);
      if (!saved) { setReadyError('Save the lineup before marking it ready.'); return; }
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/events/${eventId}/lineup`, { method: 'PATCH' });
      const d: { error?: string; lineup?: { status?: 'draft' | 'ready'; readyAt?: string | null } } = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error ?? 'Could not mark this lineup ready');
      // The row as the server now holds it — the same trust the save path gives its response.
      setLineupStatus(d.lineup?.status ?? 'ready');
      setLineupReadyAt(d.lineup?.readyAt ?? new Date().toISOString());
    } catch (e: unknown) {
      setReadyError(errorMessage(e, 'Could not mark this lineup ready'));
    } finally {
      setMarkingReady(false);
    }
  }

  function buildPosterOptions() {
    if (!event || lineupRows.length === 0) return null;
    const settings: OrgPdfSettings = { ...DEFAULT_PDF_SETTINGS, ...(pdfSettings && Object.keys(pdfSettings).length > 0 ? pdfSettings : {}) };
    const players: LineupPosterPlayer[] = sortLineupRows(lineupRows).map(row => {
      const isSub = lineupMode === 'nine_player' && !row.starter;
      return {
        battingOrder: isSub ? '' : row.battingOrder,
        number: row.player.playerNumber ? String(row.player.playerNumber) : '',
        name: playerName(row.player),
        isSub,
        // mig 309 — the printed sheet says who is borrowed, in words that survive a photocopier.
        isCallUp: isCallUp(row.player),
        inningPositions: row.inningPositions,
      };
    });
    return {
      teamName: assignment?.teamName ?? teamId,
      opponent: event.opponent,
      homeAway: event.homeAway,
      dateLabel: event.startsAt ? `${fmtDate(event.startsAt)} · ${fmtTime(event.startsAt)}` : '',
      eventName: event.name,
      inningCount: lineupInningCount,
      players,
      legend: buildPositionLegend(LINEUP_POSITIONS.filter(p => p && p !== 'Bench')),
      orientation: posterOrientation,
      orderLabel: sportPack.orderLabel,
      includeNotes: pdfIncludeNotes,
      notes: lineupNotes,
      // The whole resolved identity — crest, club name, footer, date stamp — not just the
      // accent. This screen always fetched all of it; the poster and card simply had nowhere
      // to put it, which is why they were the only paper in the product with no crest on it.
      settings,
    };
  }
  // Print preflight (plan §5.5): a still-open lineup can still be printed, but the coach is told
  // exactly which roles are open first rather than discovering blank boxes at the field. Only the
  // dugout poster shows field positions — the batting-order card is unaffected by an open role, so
  // it prints without this check.
  async function confirmPrintIfOpen(): Promise<boolean> {
    const printAnalysis = analyzeLineup(
      lineupRows.map(r => ({ playerId: r.player.id, inningPositions: r.inningPositions })),
      lineupInningCount, sportPack.fieldPositions,
    );
    if (!printAnalysis.hasConflicts && printAnalysis.missingFieldPositions.length === 0) return true;
    return confirm({
      title: 'Print with open roles?',
      message: printAnalysis.hasConflicts
        ? 'This lineup still has a position clash — the poster will print exactly what’s in the grid.'
        : `${printAnalysis.missingFieldPositions.length} ${sportPack.periodLabel.toLowerCase()}${printAnalysis.missingFieldPositions.length === 1 ? '' : 's'} still ${printAnalysis.missingFieldPositions.length === 1 ? 'has' : 'have'} an open role: ${printAnalysis.missingFieldPositions.map(m => `${sportPack.periodLabel} ${m.inning} (${m.positions.join(', ')})`).join(' · ')}. The poster will print those cells blank.`,
      confirmText: 'Print anyway', cancelText: 'Keep working', tone: 'warning',
    });
  }
  async function handleLineupPoster() {
    const opts = buildPosterOptions();
    if (!opts || !event) return;
    setPrintAsking(true);
    let go: boolean;
    try { go = await confirmPrintIfOpen(); } finally { setPrintAsking(false); }
    if (!go) return;
    setLineupPdfOpen(false);
    await downloadLineupPoster(buildFilename({ org: currentOrg?.slug ?? orgSlug, dataset: 'lineup', scope: event.name || opts.teamName }, 'pdf'), opts);
  }
  async function handleBattingCard() {
    const opts = buildPosterOptions();
    if (!opts || !event) return;
    setLineupPdfOpen(false);
    await downloadBattingOrderCard(buildFilename({ org: currentOrg?.slug ?? orgSlug, dataset: 'batting-order', scope: event.name || opts.teamName }, 'pdf'), opts);
  }

  // ── Render ──
  if (ctxLoading) return <div className={styles.loadingState}>Loading…</div>;
  if (!assignment) {
    return <CoachNotOnTeam />;
  }

  const gameTitle = event
    ? (event.opponent ? `${sideWord(event.homeAway)} ${event.opponent}` : event.name || 'Game')
    : 'Lineup';
  // A scrimmage says so under the title — its game kind reads the same as any other Game now, so the
  // word is how a coach knows the auto-fill opened on Development for a reason.
  const gameMeta = event && event.startsAt
    ? <>{fmtDay(event.startsAt)}<span className={styles.lineupMetaYear}>, {fmtYear(event.startsAt)}</span> · {fmtTime(event.startsAt)}{event.isScrimmage ? ` · ${SCRIMMAGE_LABEL}` : ''}</>
    : null;
  // THE WAY BACK (stage 3 · D3, owner 2026-09-21: "back from the lineup must lead to the game, not
  // to Lineups"): the arrow returns to the door the builder was opened from — the game on the
  // Schedule (its sheet open on Lineup), the game-day console, the Overview — through the portal's
  // `return` convention (the player page's way back to Skills & goals): the address carries it,
  // `safeReturnPath` drops anything outside this team's portal, `returnLabel` names it by where
  // it goes. A foreign or missing address falls back to All lineups, which is what the room's
  // rows send. Save, Mark ready and the autosave never navigate.
  const returnTo = safeReturnPath(searchParams.get('return'), base);
  const returnName = returnTo ? returnLabel(returnTo, base) : null;
  const backTo = returnTo && returnName ? { href: returnTo, label: returnName } : { href: `${base}/lineups`, label: 'All lineups' };
  // The box first, then the kind: a scrimmage (a Game with "This is a scrimmage" ticked) opens on
  // Development, a tournament game on Competitive, any other game on Balanced.
  const defaultPolicy: PositionPolicy = event?.isScrimmage ? 'development'
    : event?.eventType === 'tournament_game' ? 'competitive' : 'balanced';

  // Page-header ruling 2026-08-11: the meta row is BODY content — it renders below the header
  // block, not inside it — and the builder gains the help "?" its practice-plan twin already had.
  const header = (
    <>
      <CoachPageHeader
        icon={ListOrdered}
        title={gameTitle}
        helpLabel="Lineup builder"
        help={lineupHelpRequest}
        backTo={backTo}
      />
      <div className={styles.pageSummaryStrip}>
        <span className={styles.lineupMetaText}>{gameMeta ?? 'Set the batting order and field positions for this game.'}</span>
        {event && (
          <Link href={`${base}/schedule?event=${eventId}`} className={styles.lineupOnScheduleLink}>
            <CalendarDays size={12} aria-hidden /> View on schedule
          </Link>
        )}
      </div>
    </>
  );

  if (!canLineups) {
    return (
      <div className={`${styles.page} ${styles.pageWide}`}>
        {header}
        <div className={styles.emptyState}>
          <ListOrdered size={28} style={{ opacity: 0.3, margin: '0 auto 0.75rem', display: 'block' }} />
          <p className={styles.emptyStateTitle}>Lineups aren&apos;t enabled for you</p>
          <p className={styles.emptyStateSub}>Ask your head coach to grant lineup access.</p>
        </div>
      </div>
    );
  }

  const lineupRowIds = new Set(lineupRows.map(r => r.player.id));
  const comingNotInLineup = attendanceRows.filter(r => (r.status === 'attending' || r.status === 'late') && !lineupRowIds.has(r.player.id));

  // Families say if they're coming (Stage 4b, Part 6; ask 13; one record): the pool's Out / Maybe words read the status itself, and
  // a lineup player whose Out a FAMILY set is worded as the family's — by the one rule the event window also reads — so the book's
  // "marked Out but still in the lineup" below leaves those players out.
  const familyView = (() => {
    if (!familyAnswers) return undefined;
    const said = new Map(familyAnswers.map(a => [a.playerId, a]));
    const players = attendanceRows.map(r => ({ playerId: r.player.id, status: r.status, family: said.get(r.player.id) ?? null }));
    const byId = new Map(attendanceRows.map(r => [r.player.id, r.player]));
    const tagWords = new Map<string, 'out' | 'maybe'>();
    for (const p of players) {
      const w = lineupTagWord(p.status);
      if (w) tagWords.set(p.playerId, w);
    }
    const outs = lineupFamilyOuts(players, lineupRowIds, lineupSavedAt, !!event && familyEventOpen(event, nowMs))
      .map(o => ({ player: byId.get(o.playerId)!, afterSave: o.afterSave }));
    return { tagWords, outs, onTakeOut: removePlayersFromLineup };
  })();
  const familyOutIds = new Set(familyView?.outs.map(o => o.player.id) ?? []);
  const outButInLineup = attendanceRows.filter(r => r.status === 'absent' && lineupRowIds.has(r.player.id) && !familyOutIds.has(r.player.id));

  // ⚠ THE ATTENDANCE RAIL WAS REMOVED HERE (owner, 2026-08-13) — it showed an In / Out / No-reply
  // headcount beside the grid. What still reports attendance on this page is the editor's status
  // strip and the Lineup check behind it (the mismatch strip that stood here went into that check
  // on 2026-09-18), and it reports the two states that need a DECISION: marked in but unplaced,
  // and placed but marked Out. A player who is Out and also not in the lineup needs nothing done,
  // which is why counting them earned less than the 300px it cost. Attendance is still edited on
  // the Schedule; this page has only ever read it.

  // UNDO · REDO — the page's half of the tool row. The EDITOR composes the row (stage 3 · D2, owner
  // 2026-09-22): Call up, these two, its own Clear, then Tools (`controlsTrailing`). Tools, not header
  // actions — they act on the grid and the page creates nothing, so the page-actions guard's
  // `actions: null` stays true. (Undo/Redo once lived in a bar docked to the viewport; that bar is
  // retired — "a docked bar is only earned by real content", 2026-09-14.)
  const lineupTools = (
    <>
      <button type="button" className={styles.footerIconBtn} aria-label="Undo" title="Undo" disabled={lineupHistory.undo.length === 0} onClick={undoLineup}><Undo2 size={18} /></button>
      <button type="button" className={styles.footerIconBtn} aria-label="Redo" title="Redo" disabled={lineupHistory.redo.length === 0} onClick={redoLineup}><Redo2 size={18} /></button>
    </>
  );

  /* ⋯ TOOLS — what takes a lineup IN or OUT (owner ruling D11, 2026-10-02): Copy from, Print and Save
     as template. What changes the grid while you build — Call up, Undo, Redo, Clear — stays on screen.
     It is the portal's own toolbar menu, the club Ledger's Tools: a worded trigger on the desktop and
     a bare ⋯ on a phone opening a sheet. Picking an item closes the menu and opens that item's panel
     here, hung off the same wrap, so one dismiss boundary covers all three.
     ⚠ It is also what fits the phone. The row was six 44px squares (304px); a seventh would not fit
     a 360px phone's 328px. Five is 252px.
     ⚠ Print… is one tap deeper than its old square — the accepted cost of the split.
     ⚠ THE LAYERS (2026-09-23 ruling): Copy from and Print are MENUS — you tap and they act — so the
     bar stays live beneath them. Save as template holds a name field, a FORM, so it covers the bar. */
  /* PRINT'S BODY, worn by both shells. Titled PRINT at every width (Sheet Frame step 2, D2): on a phone the
     dim covers Tools, and on a computer Tools is not what this panel is — Copy from and Save as template
     beside it already say what they are. The label sits in the body, where it always sat (14px in; the
     frame's own label sits at its 8px inset). */
  const printBody = (
    <>
      <SheetLabel>Print</SheetLabel>
      {/* ONE document with a turn, not two documents (owner D1, 2026-09-19): the row prints,
          the switch beneath it picks the sheet's orientation and remembers it on this device.
          The portal's own segmented control (segChoice) as a pair of pressed/unpressed toggle
          buttons — two Tab stops that read their state, no arrow-key contract. It sits BESIDE
          the row's button rather than inside it — a button cannot hold buttons. */}
      <div className={styles.lineupPdfPoster}>
        <button type="button" className={styles.lineupPdfItem} onClick={handleLineupPoster}>
          <strong>Dugout poster</strong>
          <span>Positions by {sportPack.periodLabel.toLowerCase()} — blank cells to pen in at the field</span>
        </button>
        <div className={`${styles.segChoice} ${styles.lineupPdfOrient}`} role="group" aria-label="Poster orientation">
          <button type="button" aria-pressed={posterOrientation === 'landscape'} className={`${styles.segBtn} ${posterOrientation === 'landscape' ? styles.segBtnActive : ''}`} onClick={() => choosePosterOrientation('landscape')}>Landscape · wall</button>
          <button type="button" aria-pressed={posterOrientation === 'portrait'} className={`${styles.segBtn} ${posterOrientation === 'portrait' ? styles.segBtnActive : ''}`} onClick={() => choosePosterOrientation('portrait')}>Portrait · clipboard</button>
        </div>
        {/* The notes go on the POSTER, so their checkbox sits in the poster's group with its turn —
            it used to close the panel under the Batting order card, which it does nothing to. */}
        {lineupNotes.trim() && (
          <label className={styles.lineupPdfNotesToggle}>
            <input type="checkbox" checked={pdfIncludeNotes} onChange={e => setPdfIncludeNotes(e.target.checked)} />
            <span>Print lineup notes on the poster</span>
          </label>
        )}
      </div>
      <button type="button" className={styles.lineupPdfItem} onClick={handleBattingCard}>
        <strong>{sportPack.orderLabel} card</strong>
        <span>Large-type order for the scorekeeper or dugout</span>
      </button>
    </>
  );
  const toolsControl = (
    <div className={styles.lineupAutoWrap} ref={toolsRef}>
      <CoachToolbarMenu label="Tools" icon={<MoreHorizontal size={16} aria-hidden />} collapseOnPhone bareOnPhone drawerOnPhone drawerTitle="Tools"
        triggerRef={toolsTriggerRef} triggerClassName={styles.lineupToolsTrigger} onOpenChange={open => { if (open) closeToolPanels(); }}>
        <CoachToolbarMenuItem label="Copy from…" hint="A previous game’s lineup or a saved template" onSelect={() => setCopyOpen(true)} />
        <CoachToolbarMenuItem label="Print…" hint={`Dugout poster or ${sportPack.orderLabel.toLowerCase()} card`}
          disabled={lineupRows.length === 0} onSelect={() => setLineupPdfOpen(true)} />
        <CoachToolbarMenuItem label="Save as template…" hint="Keep this lineup to reuse on any game"
          disabled={lineupRows.length === 0} onSelect={() => setSaveTemplateOpen(true)} />
      </CoachToolbarMenu>
      {copyOpen && event && (
        <LineupCopyFrom
          orgSlug={orgSlug}
          teamId={teamId}
          event={event}
          sportPack={sportPack}
          templates={templates}
          hasPositions={lineupRows.some(r => Object.values(r.inningPositions).some(Boolean))}
          onCopy={copyIntoLineup}
          onClose={() => setCopyOpen(false)}
          opener={toolsTriggerRef}
        />
      )}
      {/* Print: on a phone the frame's MENU layer (step 5) — the bar stays live; above 900 a popover. */}
      {lineupPdfOpen && (
        <LineupDrawer label="Print" ref={printRef} windowOver={printAsking} onClose={() => setLineupPdfOpen(false)} opener={toolsTriggerRef}>{printBody}</LineupDrawer>
      )}
      {saveTemplateOpen && (
        /* A FORM — a name and a Save — so on a phone it covers the bottom nav (owner ruling 2026-09-23; the
           frame's form layer since step 5). Making a template is a CREATE, so it asks (edit autosaves,
           create asks, 2026-09-24); replacing one asks twice, inside the window (D13–D14). Deleting,
           renaming and editing templates live in the Lineups room's Templates tab. */
        <LineupSaveTemplate
          templates={templates}
          sportPack={sportPack}
          shape={{ lineupMode, inningCount: lineupInningCount, players: templateRows.length }}
          hasCallUps={templateRows.length < lineupRows.length}
          onSave={saveTemplate}
          onClose={() => setSaveTemplateOpen(false)}
          opener={toolsTriggerRef}
        />
      )}
    </div>
  );

  return (
    // .savePillPage reserves room for the floating SaveStatusPill so it never overlaps the
    // grid's last row or the notes field while the word is up.
    <div className={`${styles.page} ${styles.pageWide} ${lineupRows.length > 0 ? styles.savePillPage : ''}`}>
      {header}
      <UnsavedChangesGuard active={lineupDirty} message="You have unsaved changes to this lineup. Leave without saving them?" />

      {loading ? (
        <div className={styles.loadingState}>Loading lineup…</div>
      ) : loadError ? (
        <p className={styles.errorText}>{loadError}</p>
      ) : (
        <>
          <LineupEditor
            roster={attendanceRows.map(r => r.player)}
            rows={lineupRows}
            onRowsChange={updater => { setLineupRows(updater); markLineupDirty(); }}
            lineupMode={lineupMode}
            onLineupModeChange={m => { setLineupMode(m); markLineupDirty(); }}
            inningCount={lineupInningCount}
            onInningCountChange={n => { setLineupInningCount(n); markLineupDirty(); }}
            sportPack={sportPack}
            seasonCaps={lineupSeasonCaps}
            gameRules={gameRules}
            onGameRulesChange={g => { setGameRules(g); markLineupDirty(); }}
            defaultPolicy={defaultPolicy}
            addLabel="Add to lineup"
            notInHeading="Not in the lineup"
            onBeforeMutate={pushLineupUndo}
            onNotice={setLineupNotice}
            notice={lineupNotice}
            controlsExtra={lineupTools}
            controlsTrailing={toolsControl}
            attendance={{
              comingNotInLineup: comingNotInLineup.map(r => r.player),
              outButInLineup: outButInLineup.map(r => r.player),
              onAddComing: () => addPlayersToLineup(comingNotInLineup.map(r => r.player.id)),
              onRemoveOut: () => removePlayersFromLineup(outButInLineup.map(r => r.player.id)),
            }}
            family={familyView}
            callUps={{
              players: callUps,
              sheetOpen: callUpSheetOpen,
              busy: callUpSaving,
              onCallUp: () => { if (callUpSheetOpen) setCallUpSheetOpen(false); else void openCallUpSheet(); },
              onCloseSheet: () => setCallUpSheetOpen(false),
              onRemoveCallUp: id => void removeCallUpFromGame(id),
              sheet: (
                <CallUpSheet
                  pool={callUpPool}
                  /* Derived, not stored. `linkedIds` was a second copy of `callUps` — written and
                     filtered in lockstep with it on adjacent lines, which is the tell that it was
                     one piece of state wearing two names. */
                  linkedIds={callUps.map(p => p.id)}
                  loading={callUpLoading}
                  saving={callUpSaving}
                  error={callUpError}
                  onPick={id => void submitCallUp({ playerId: id })}
                  onCreate={fields => void submitCallUp(fields)}
                  onClose={() => setCallUpSheetOpen(false)}
                />
              ),
            }}
            readyState={{
              status: lineupStatus,
              readyAtLabel: lineupReadyAt ? formatInOrgZone(lineupReadyAt, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : null,
              onMarkReady: handleMarkReady,
              marking: markingReady,
              error: readyError || undefined,
              gameStarted,
            }}
            notesSlot={lineupRows.length > 0 ? (
              <textarea className={styles.textarea} rows={2} value={lineupNotes}
                onChange={e => { setLineupNotes(e.target.value); markLineupDirty(); }}
                placeholder="Lineup notes (opponent scouting, reminders) — can be printed on the dugout poster" maxLength={1000} style={{ marginTop: '1rem' }} />
            ) : null}
          />

          {/* The autosave word, a transient pill at the window's foot (owner 2026-09-20, revising
              that morning's title-row home: the title row is pinned nowhere, so the word scrolled
              away exactly when a coach deep in the grid wanted it). It appears on an edit, says
              "Saved" and fades; only an error stays. */}
          {lineupRows.length > 0 && (
            <SaveStatusPill saving={lineupSaving} dirty={lineupDirty} error={lineupError} onRetry={handleLineupSave} />
          )}
        </>
      )}
    </div>
  );
}
