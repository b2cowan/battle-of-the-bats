'use client';
import { use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { BookMarked, Check, ChevronRight, ClipboardList, Library, MoreHorizontal, Pencil, Play, Printer, Ruler, Send, Telescope } from 'lucide-react';
import { useCoaches } from '@/lib/coaches-context';
import CoachNotOnTeam from '@/components/coaches/CoachNotOnTeam';
import { useOrg } from '@/lib/org-context';
import UnsavedChangesGuard from '@/components/coaches/UnsavedChangesGuard';
import CoachEmptyState from '@/components/coaches/CoachEmptyState';
import CoachPageHeader from '@/components/coaches/CoachPageHeader';
import SaveStatusPill from '@/components/coaches/SaveStatusPill';
import {
  buildFilename, downloadPracticeSheet, fetchResolvedPdfSettings, DEFAULT_PDF_SETTINGS, type OrgPdfSettings,
} from '@/lib/export';
import { buildPracticeSheet, practicePlaceLabel } from '@/lib/practice-sheet';
import { canWriteDevelopment } from '@/lib/coach-capabilities';
import { formatInOrgZone, orgDayKey } from '@/lib/timezone';
import { formatStoredClock } from '@/lib/utils';
import { useMinuteClock } from '@/lib/use-minute-clock';
import { practiceHasPlan, practiceIsRecord, practiceLengthMinutes, practicePlanState, practiceStarted } from '@/lib/practice-state';
import { outlineSentence, practiceOutline } from '@/lib/practice-outline';
import {
  MAX_BLOCKS, computeBlockClocks, copyPracticePlanForReuse, dropUntouchedBlocks, emptyPracticePlan, groupingsFromPractices, isPracticePlanEmpty, isUntouchedNewBlock, levelsForStaffTags,
  newPracticePlanId, plainBlockStarts, planHasContent, practicePlanLevels, tagNamesById, withPlainBlocks,
  type PlainBlock, type PracticePlan,
} from '@/lib/rep-practice-plan';
import { HowItWent, NoPlanRecord, PracticeScheduleLink, PracticeWhenDoor, PracticeWhenLine } from '@/components/coaches/PracticeSheetChrome';
import QuestionShell, { QuestionCancel, QuestionReason } from '@/components/coaches/QuestionShell';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { CoachToolbarMenu, CoachToolbarMenuItem } from '@/components/coaches/CoachToolbarMenu';
import {
  MAX_TEMPLATE_NAME_LEN, MAX_TEMPLATES_PER_TEAM, templateBlocksLine, templateShapeLabel, templateToPlan,
} from '@/lib/rep-plan-templates';
import { filterTagged, libraryLimitLine, libraryNameMatch, followTagIds, followTagged, rewordBlockTags, rewordPlanTags } from '@/lib/rep-drills';
import { CoachRowList, CoachRow } from '@/components/coaches/CoachRowList';
import SaveOverQuestion, { SaveOverFootAnswers, SaveOverList, SaveOverMatchLine } from '@/components/coaches/SaveOverQuestion';
import { practicePlansHref } from '@/lib/practice-plans-address';
import { useFocusTags, useStaffTags, useEquipmentTags } from '@/components/coaches/use-focus-tags';
import { FOCUS_TAG_MANAGE, STAFF_TAG_MANAGE, EQUIPMENT_TAG_MANAGE } from '@/components/coaches/TagSearchCombobox';
import PracticePlanEditor, {
  type PracticeFocusGoal, type PracticeRosterPlayer,
} from '../_PracticePlanEditor';
import type { DrillInput, DrillReach, RepTeamDrill, TagChange } from '@/lib/rep-drills';
import type { CircuitInput, RepTeamCircuit } from '@/lib/rep-circuits';
import type { PracticeWeekScoutingBridge } from '@/lib/coach-opponent-nudge';
import type { PickablePerson, PickableTag } from '@/components/coaches/TagPicker';
import PasteListWindow from '../_PasteListWindow';
import PlainBlockTable from '../_PlainBlockTable';
import PracticeSendSheet, { type SendSheetChoice } from '../_PracticeSendSheet';
import { AUDIENCE_SENT_LABEL, joinNames, practiceDayLabel, sentToNames, type PracticeStaffPerson } from '@/lib/practice-plan-send';
import styles from '../../../../coaches.module.css';
import type { PracticePlanSentStamp, RepAttendanceStatus, RepTeamEvaluationSession, RepTeamEvent } from '@/lib/types';

type PreviousPlan = {
  eventId: string;
  name: string;
  startsAt: string;
  eventType: string;
  plan: PracticePlan | null;
};

/**
 * A past SEASON's practice offered by "Start this plan from…" — the picker's third source (P3 C2).
 *
 * ⚠ It carries `seasonName` and it is not optional design detail: this is the one source in the
 * picker whose rows are NOT from the season the coach is planning, so a row that cannot say which
 * year it came from is a row mistakable for this year's work.
 */
type PastSeasonPlan = {
  eventId: string;
  name: string;
  startsAt: string | null;
  seasonName: string | null;
  plan: PracticePlan;
};

/** A template offered by "Start this plan from…" — the other half of the one picker (Phase 3). */
type PlanTemplateOption = {
  id: string;
  name: string;
  plan: PracticePlan;
  tags: { id: string; name: string }[];
  /** When it was last saved — Save as template's list and its Replace question date it by this. */
  updatedAt: string;
};

type LoadState = {
  event: RepTeamEvent;
  plan: PracticePlan | null;
  /** "How it went" (D17) — null when nothing was written, which the UI states honestly. */
  recap: string | null;
  /** What this practice is about, in the team's shared 'focus' vocabulary. */
  planTagIds: string[];
  focusTags: PickableTag[];
  /** The 'staff'/'equipment' libraries (mig 266) — same shape and reasoning as `focusTags`. */
  staffTags: PickableTag[];
  equipmentTags: PickableTag[];
  templates: PlanTemplateOption[];
  roster: PracticeRosterPlayer[];
  goals: PracticeFocusGoal[];
  attendance: { playerId: string; status: RepAttendanceStatus }[];
  previousPlans: PreviousPlan[];
  /** Is the picker's third source worth offering? One boolean off the plan GET (P3 C2). */
  hasPastSeasonPlans: boolean;
  sessions: RepTeamEvaluationSession[];
  /** The game-week scouting bridge (Scouting book P3) — null when the week has no booked
   *  opponent with book content, which is most weeks. */
  scoutingBridge: PracticeWeekScoutingBridge | null;
  staffSuggestions: string[];
  equipmentSuggestions: string[];
  /** This team's own drills plus the club's shared set — the picker's source (Phase 2). */
  drills: RepTeamDrill[];
  /** The team's circuits (stage 4, L9) — the panel's second face, the picker's third tab. */
  circuits: RepTeamCircuit[];
  canWrite: boolean;
  canViewFocus: boolean;
  canViewAttendance: boolean;
  /** The reader's own id (mig 303) — with each staff tag's `userId`, what decides "mine" here and in the send sheet. */
  viewerUserId?: string;
  /** The season's staff as people — the pickers' first group and the send sheet's audiences. */
  staffPeople?: PracticeStaffPerson[];
  /** The last "Send to staff" (mig 303), for the toolbar's sent state — null until the first. */
  sent?: PracticePlanSentStamp | null;
};

const errorMessage = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

/** Where the coach's dock choice is remembered (L5) — this browser, every plan. */
const LIBRARY_DOCK_KEY = 'coach-practice-library-dock';
/**
 * The working column the docked pair needs, in px: the sheet at its 816 letter width + a 20px gap
 * + the 320 panel = the header's column at 1440 exactly (plan §7.2, input 5). Measured on the
 * column, never the viewport — a 1,366 laptop's column is narrower than this and keeps the sheet.
 */
const LIBRARY_DOCK_MIN_COLUMN = 1156;

/** The places a plan can start from (frame 05; "past" added by P3 C2, "outline" by Practice plans Stage 1, ruling 4). */
type CopySource = 'template' | 'previous' | 'past' | 'outline';

/**
 * ⚠ **ONE record per source, so a new one cannot arrive half-dressed.** The tab label and the
 * bargain-sentence under it used to be written in two separate places — a hand-listed row of
 * buttons and a chained ternary — which meant adding "A past season" was two edits that nothing
 * tied together, and forgetting the second would have shown the wrong promise under the right tab.
 *
 * ⚠ Every hint says the same thing in its own words, deliberately: a coach must never have to
 * guess whether copying EDITS what they copied from. It does not. The outline is the one that ADDS
 * instead of replacing, so its hint says that.
 */
const COPY_SOURCES: ReadonlyArray<{ id: CopySource; label: string; hint: string; /** What its search box looks through; absent, no box. */ search?: string }> = [
  {
    id: 'template',
    label: 'A template',
    search: 'templates',
    hint: 'This copies the template onto this practice. The template is left exactly as it is, and anything you change here stays here.',
  },
  {
    id: 'previous',
    label: 'Another practice',
    search: 'practices',
    hint: 'This copies the plan onto this practice. The practice you copy from is left exactly as it is, and anything you change here stays here.',
  },
  {
    id: 'past',
    label: 'A past season',
    search: 'practices',
    hint: 'This copies what you wrote onto this practice. The finished season is left exactly as it is, nothing is added to your templates, and the groups come across empty — last year’s players aren’t on this year’s roster.',
  },
  {
    id: 'outline',
    label: 'An outline',
    hint: 'This adds four blocks, each with a name and a length, sized to this practice. Unlike the others it replaces nothing: anything already written here stays.',
  },
];

/** A save that hasn't landed by now is reported as a failure rather than spinning for ever. */
const SAVE_TIMEOUT_MS = 15_000;

/** The editor's mutators on a RECORD (stage 6): nothing may change the plan there, so nothing does. */
const NEVER_CHANGES = () => {};
/** The editor's goal line — the first writable thing on the sheet, where focus lands after "Edit the plan". */
const PLAN_GOAL_INPUT_ID = 'practice-plan-goal';

/** "Tue, May 5, 2026" — the picker rows, where the year matters. (The sheet's own first line and
 *  the paper's date live with the sheet's chrome and the sheet builder.) */
const fmtDate = (iso: string) =>
  formatInOrgZone(iso, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const fmtTime = (iso: string) => formatInOrgZone(iso, { hour: 'numeric', minute: '2-digit', hour12: true });
/** "Tuesday" / "Sep 29" — the send's title, the word a coach uses at the field (see `practiceDayLabel`). */
const fmtWeekday = (iso: string) => formatInOrgZone(iso, { weekday: 'long' });
const fmtShortDate = (iso: string) => formatInOrgZone(iso, { month: 'short', day: 'numeric' });

/** "4:12 p.m." today; "Sep 16, 4:12 p.m." on another day — the sent state's clock, in the org's day. */
function sentWhenLabel(iso: string, nowMs: number): string {
  const sameDay = orgDayKey(iso) === orgDayKey(new Date(nowMs).toISOString());
  return sameDay ? fmtTime(iso) : `${fmtShortDate(iso)}, ${fmtTime(iso)}`;
}

export default function CoachPracticePlanPage({
  params: paramsPromise,
}: {
  params: Promise<{ orgSlug: string; teamId: string; eventId: string }>;
}) {
  const { orgSlug, teamId, eventId } = use(paramsPromise);
  const { assignments, loading: ctxLoading } = useCoaches();
  const { currentOrg } = useOrg();
  const base = `/${orgSlug}/coaches/teams/${teamId}`;

  const assignment = assignments.find(a => a.teamId === teamId);
  const canSchedule = assignment ? assignment.capabilities.schedule : true;
  const canOpenSessions = assignment ? canWriteDevelopment(assignment.capabilities) : false;

  const practiceHelpRequest = {
    module: 'coaches' as const,
    sectionIds: ['premium-practice-plans'],
    label: 'Practice plan',
    fullGuideHref: `/${orgSlug}/coaches/help#premium-practice-plans`,
  };

  const [data, setData] = useState<LoadState | null>(null);
  const [plan, setPlan] = useState<PracticePlan>(emptyPracticePlan());
  /**
   * "How it went" and what the practice is about — both live on the EVENT, not in the plan's
   * jsonb, so they are their own state and their own save path (the route's PATCH).
   *
   * ⚠ Kept out of `plan` deliberately. The plan autosaves about a second after the last keystroke;
   * folding the recap in would mean every plan edit re-sent a recap it may not have loaded.
   */
  const [recap, setRecap] = useState('');
  const [planTagIds, setPlanTagIds] = useState<string[]>([]);
  /**
   * The team's whole 'focus' vocabulary, owned here beside `drills` for the same reason: the editor
   * is a controlled component and must not fetch its own reference data.
   *
   * ⚠ Every tag the team has, NOT only the ones already on a drill — a picker built from what is on
   * screen would hide vocabulary a focus area or a template already uses, and quietly invite the
   * coach to mint a duplicate. It arrives on the plan GET, so there is no second round trip.
   */
  // ⚠ `skipFetch`: the library arrives on this page's own plan GET, so re-fetching it would be a
  // second round trip for data already in hand. The hook still owns creation and local merging,
  // which is the part that must not differ between the four surfaces that offer a tag picker.
  const { tags: focusTags, setTags: setFocusTags, createTag: createFocusTag, reload: reloadFocusTags } =
    useFocusTags(orgSlug, teamId, { skipFetch: true });
  const { tags: staffTags, setTags: setStaffTags, createTag: createStaffTag, reload: reloadStaffTags } =
    useStaffTags(orgSlug, teamId, { skipFetch: true });
  const { tags: equipmentTags, setTags: setEquipmentTags, createTag: createEquipmentTag, reload: reloadEquipmentTags } =
    useEquipmentTags(orgSlug, teamId, { skipFetch: true });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [copyOpen, setCopyOpen] = useState(false);
  /** Which source the one picker is showing (frame 05) — see COPY_SOURCES. */
  const [copySource, setCopySource] = useState<CopySource>('template');
  const [copyQuery, setCopyQuery] = useState('');
  /** "Type or paste a list" (Practice plans Stage 1, ruling 8). */
  const [pasteOpen, setPasteOpen] = useState(false);
  /**
   * The past-season rows, FETCHED ONLY WHEN THE TAB IS FIRST OPENED (P3 C2).
   *
   * ⚠ Deliberately not folded into this page's plan GET. That read walks every practice the team
   * has ever run and parses each one's jsonb; putting it on the everyday load would make opening
   * ANY practice pay for a list most coaches never ask for. `null` = never asked; `[]` = asked and
   * there is nothing, which the dialog states rather than leaving as a spinner.
   */
  const [pastPlans, setPastPlans] = useState<PastSeasonPlan[] | null>(null);
  const [pastLoading, setPastLoading] = useState(false);
  const [pastError, setPastError] = useState('');
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  /**
   * READ FIRST, EDIT ON PURPOSE (practice plans on a phone, stage 1b — owner rulings R1–R5,
   * 2026-09-23). A plan opens to READ, for the head coach and the assistants alike: "a coach writes
   * it up then sends it to assistants to review and understand what they have to do, read mode is
   * best for that action". Editing is this visit's choice — the toolbar's Edit, or ✎ on a block or
   * a station — and "Done editing" goes back. Never stored, never in the URL: every load opens to
   * read. The ONE exception is set at load: an UPCOMING plan with no block opens to write, since
   * there is nothing to read and the first thing anyone does there is write (R1). A past practice
   * (stage 6's record) opens to read even when empty — its face says so.
   *
   * ⚠ The toolbar's Edit and Done editing are ONE button whose word flips, so focus never falls to
   * <body> on the press (the old record-only door unmounted under the pointer and had to re-seat
   * focus on the goal line; this one stays where the finger is).
   */
  const [editing, setEditing] = useState(false);
  /** Whether this visit has been into editing at all — a RECORD keeps the save pill mounted after
   *  Done editing so the save it started can still say "Saved" (or fail out loud). See the pill. */
  const [editedThisVisit, setEditedThisVisit] = useState(false);
  /**
   * The plan as of the last change, readable inside the SAME event that made it: the station screen's "Done editing"
   * drops an empty station and then calls `doneEditing`, before any render.
   */
  const planRef = useRef<PracticePlan>(plan);
  useEffect(() => { planRef.current = plan; }, [plan]);
  // Read by "Send to staff" at press time — a dirty plan is saved before it goes — and by the tidy below.
  const dirtyRef = useRef(dirty);
  useEffect(() => { dirtyRef.current = dirty; }, [dirty]);
  /** The one door that writes the plan. */
  const putPlan = useCallback((body: { plan: PracticePlan | null } | { dropUntouchedBlockIds: string[] }, init: RequestInit) => fetch(
    `/api/coaches/${orgSlug}/teams/${teamId}/events/${eventId}/practice-plan`,
    { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), ...init },
  ), [orgSlug, teamId, eventId]);
  /**
   * Take the blocks nobody typed in out of the STORED plan, by name. ⚠ Never by sending this page's copy: the coach made
   * no change here, and a copy an hour old would undo what another coach wrote since (/review, 2026-12-30).
   */
  const dropStoredBlocks = useCallback((from: PracticePlan) => {
    const ids = from.blocks.filter(isUntouchedNewBlock).map(b => b.id);
    if (ids.length > 0) void putPlan({ dropUntouchedBlockIds: ids }, { keepalive: true }).catch(() => {});
  }, [putPlan]);
  /**
   * THE BLOCK NOBODY TYPED IN GOES (Practice plans Stage 1, ruling 2, 2026-12-30): when the coach presses Done editing, when
   * they leave while writing (the effect beside the autosave), and when a plan is next opened to write (here and `load`,
   * which covers a closed tab). Never while they are still editing — three blocks can be added and then filled in.
   */
  const tidyPlan = () => {
    const before = planRef.current;
    const kept = dropUntouchedBlocks(before);
    if (kept === before) return kept;
    // A change still waiting for its autosave takes the empty block out with it; otherwise the block is named to the
    // server and the plan is not sent at all (see `dropStoredBlocks`).
    if (dirtyRef.current) updatePlan(kept);
    else { planRef.current = kept; setPlan(kept); dropStoredBlocks(before); }
    return kept;
  };
  const startEditing = () => { tidyPlan(); setEditing(true); setEditedThisVisit(true); };
  /** ⚠ A plan left with no block at all is blank again, and a blank plan is one the coach is writing — it stays open. */
  const doneEditing = () => {
    if (tidyPlan().blocks.length > 0 || practiceIsRecord(data?.event?.startsAt, nowMs, data?.event?.endsAt)) setEditing(false);
  };
  /* ⚰ `useOverlayOpen(copyOpen || saveTemplateOpen || sendOpen)` STOOD HERE (nav-hide + body-scroll lock): Start this
     plan from…, Save as template and Send to staff are the one window now (One Window 2d), which registers each with
     the portal's counter itself. */
  /**
   * THE DOCKED LIBRARY (practices re-evaluation stage 4, owner ruling L5, 2026-09-16 — A).
   *
   * Two facts, kept apart on purpose. `canDock` is a WIDTH decision, made once from the WORKING
   * COLUMN — the space the page's column actually has, measured, never the viewport: from 1,156px
   * up (a 1440 display; the 220 sidebar and the main area's padding taken off) the sheet returns to
   * stage 1's 816 letter width and a 320 panel takes the rest, so the pair is exactly the header's
   * column; below it (a 1,366 laptop, a 1,280 display) the toggle is ABSENT, not disabled, and the
   * sheet stays the path. `docked` is the coach's choice — the ghost row's "a drill from your
   * library" docks it on the blank page, the toolbar's quiet Library toggle after that —
   * remembered in this browser so a coach who likes it docked finds it docked on every plan.
   * Rendered correctly with no stored value (a private window, cleared site data): undocked.
   */
  const [docked, setDocked] = useState(false);
  const [canDock, setCanDock] = useState(false);
  /* ≤640 — the CONTENT breakpoint, read live. The only thing on this page that asks is the
     toolbar (E1): the phone drawer and the desktop row are different DOM, not one row restyled, so
     the stylesheet cannot make this call. ⚠ Declared HERE, with the other hooks, because the render
     below has early returns (no-schedule access, loading, load error) and a hook after one of them
     is a hooks-order error rather than a lint opinion. */
  const isPhone = useIsPhone();
  const [panelHost, setPanelHost] = useState<HTMLElement | null>(null);
  const columnRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try { setDocked(localStorage.getItem(LIBRARY_DOCK_KEY) === 'docked'); } catch { /* no storage — undocked */ }
  }, []);
  const dock = (next: boolean) => {
    setDocked(next);
    try { localStorage.setItem(LIBRARY_DOCK_KEY, next ? 'docked' : 'sheet'); } catch { /* per-viewer convenience only */ }
  };
  useEffect(() => {
    const column = columnRef.current;
    if (!column || typeof ResizeObserver === 'undefined') return;
    // The working column is the main area's content box — the parent's, because this column
    // itself is capped by `.page`/`.pageWide` and would report its own cap, not the room it has.
    const target = column.parentElement ?? column;
    const contentWidth = () => {
      const cs = getComputedStyle(target);
      return target.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    };
    setCanDock(contentWidth() >= LIBRARY_DOCK_MIN_COLUMN);
    const ro = new ResizeObserver(entries => {
      const width = entries[0]?.contentRect.width ?? contentWidth();
      setCanDock(width >= LIBRARY_DOCK_MIN_COLUMN);
    });
    ro.observe(target);
    return () => ro.disconnect();
  }, [loading]);
  /* ⚰ "Start this plan from…"'s own dialog floor stood here: it is the one window now (One Window 2d), on its floor —
     Escape closes it and focus returns to the ghost row's link, as every other window on this page does. */
  const [pdfSettings, setPdfSettings] = useState<OrgPdfSettings | null>(null);

  // "How it went" appears once the practice has STARTED (stage 1, D7) — a plan left open on a
  // laptop through the evening grows the box at the start, not on the next reload.
  const nowMs = useMinuteClock();

  /**
   * The staff picker's "pick a person" path (mig 303): mint the team's word for them, linked. The
   * word defaults to their name; the manager renames it to "Jen" in one press if the coach prefers.
   */
  const pickStaffPerson = useCallback(
    (person: PickablePerson) => createStaffTag(person.name, { userId: person.userId }),
    [createStaffTag],
  );


  /**
   * The reader's own levels (mig 303) — by IDENTITY: their staff tag(s), matched by id at every
   * level through the one reader's walk. Never a name. The editor's marks and the strip read it.
   */
  const mineTags = useMemo(() => {
    const me = data?.viewerUserId;
    return new Set(staffTags.filter(t => t.userId != null && t.userId === me).map(t => t.id));
  }, [data?.viewerUserId, staffTags]);
  const mine = useMemo(() => levelsForStaffTags(plan, mineTags), [plan, mineTags]);

  /**
   * "You're on …" (ruling G): the reader's blocks and stations in practice order, each with the
   * block's planned clock and a jump to its row. Empty for a reader not named on this plan — and
   * then nothing renders.
   */
  const youreOn = useMemo(() => {
    if (mine.blockIds.length === 0 && mine.stationIds.length === 0) return [];
    const clocks = computeBlockClocks(plan.blocks, data?.event?.startsAt, data?.event?.endsAt);
    return practicePlanLevels(plan, mineTags).flatMap(l => {
      const time = clocks[l.index]?.startLabel ?? null;
      const href = `#block-${l.block.id}`;
      const stations = l.stations.filter(s => s.mine);
      return [
        ...(l.mine ? [{ key: l.block.id, href, time, label: l.title, detail: null as string | null }] : []),
        ...(stations.length > 0 ? [{ key: `${l.block.id}:stations`, href, time, label: l.title, detail: stations.map(s => s.label).join(' · ') }] : []),
      ];
    });
  }, [mine, mineTags, plan, data?.event?.startsAt, data?.event?.endsAt]);

  /**
   * The people (mig 303) with each one's word read off the FRESH tag library, not the first
   * GET's snapshot: a link made in "Manage staff…" reloads `staffTags` (`onStaffTagsChanged`),
   * and the sheet's "Named in this plan" and the picker's group must see it at once — the route
   * re-reads both when it sends, and the number the coach read must be the number that goes
   * (/review, 2026-09-18).
   */
  const staffPeople = useMemo<PracticeStaffPerson[]>(() => {
    const tagByUser = new Map(staffTags.filter(t => t.userId).map(t => [t.userId as string, t.id]));
    return (data?.staffPeople ?? []).map(p => ({ ...p, tagId: tagByUser.get(p.userId) ?? null }));
  }, [data?.staffPeople, staffTags]);
  /* The season's other plans, walked when they arrive and not on every keystroke: the whole season is here since Session 1C. */
  const previousWithPlans = useMemo(() => (data?.previousPlans ?? []).filter(p => planHasContent(p.plan)), [data?.previousPlans]);
  /* "From another practice…" (groups at every level, G6, 2026-09-28): every set with anyone in it
     that another practice THIS season holds, newest first — the same season's plans the copy
     picker already has, so it costs no second read. */
  const groupingsElsewhere = useMemo(() => groupingsFromPractices(
    (data?.previousPlans ?? []).map(p => ({ eventId: p.eventId, name: p.name, startsAt: p.startsAt, plan: p.plan })),
  ), [data?.previousPlans]);
  /** The picker's people: the wire shape narrowed to what the dropdown prints. */
  const staffPeopleForPicker = useMemo<PickablePerson[]>(
    () => staffPeople.map(p => ({ userId: p.userId, name: p.name, kindWord: p.kindWord, tagId: p.tagId })),
    [staffPeople],
  );
  /** The sent line's names for a hand-pick ("Just these people") — null for a group, or when one
   *  no longer resolves; the line then falls back to the count and the audience word. */
  const sentNames = useMemo(
    () => (data?.sent?.audience === 'chosen' ? sentToNames(data.sent.to, staffPeople) : null),
    [data?.sent, staffPeople],
  );

  // Team-resolved PDF settings (D4: team look → club look → defaults) — optional; the
  // sheet falls back to defaults. Cleanup-guarded so a slow response for a previous team
  // can never land as this team's branding.
  useEffect(() => {
    let cancelled = false;
    void fetchResolvedPdfSettings(`/api/coaches/${orgSlug}/teams/${teamId}/pdf-settings`)
      .then(s => { if (!cancelled) setPdfSettings(s); });
    return () => { cancelled = true; };
  }, [orgSlug, teamId]);

  // Sequence guard: a slow earlier response must not stomp a newer one.
  const loadSeqRef = useRef(0);
  const load = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/events/${eventId}/practice-plan`);
      if (!res.ok) {
        const d = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(d.error ?? 'Could not load this practice');
      }
      const body: LoadState = await res.json();
      if (seq !== loadSeqRef.current) return;
      setData(body);
      const stored = body.plan ?? emptyPracticePlan();
      const opensToWrite = !practiceIsRecord(body.event?.startsAt, Date.now(), body.event?.endsAt)
        && !practiceHasPlan({ practicePlan: stored });
      const opened = opensToWrite && body.canWrite ? dropUntouchedBlocks(stored) : stored;
      setPlan(opened);
      setRecap(body.recap ?? '');
      // A fresh load is a fresh visit: it opens to read (stage 1b, R1) — except an upcoming plan
      // with nothing in it, which opens to write. A record opens as a record (stage 6), empty or not.
      setEditing(opensToWrite);
      setPlanTagIds(body.planTagIds ?? []);
      setFocusTags(body.focusTags ?? []);
      setStaffTags(body.staffTags ?? []);
      setEquipmentTags(body.equipmentTags ?? []);
      setDirty(false);
      if (opened !== stored) dropStoredBlocks(stored);
    } catch (e: unknown) {
      if (seq !== loadSeqRef.current) return;
      setLoadError(errorMessage(e, 'Could not load this practice'));
    } finally {
      if (seq === loadSeqRef.current) setLoading(false);
    }
    // `setFocusTags`/`setStaffTags`/`setEquipmentTags` come from the shared vocabulary hook rather
    // than a local `useState`, so the linter can't see they're stable setters — they are, and
    // listing them re-runs nothing.
  }, [orgSlug, teamId, eventId, dropStoredBlocks, setFocusTags, setStaffTags, setEquipmentTags]);

  useEffect(() => {
    if (!ctxLoading && canSchedule) void Promise.resolve().then(load);
  }, [ctxLoading, canSchedule, load]);

  const planSig = JSON.stringify(plan);
  const planSigRef = useRef(planSig);
  useEffect(() => { planSigRef.current = planSig; }, [planSig]);

  const handleSave = useCallback(async (): Promise<boolean> => {
    if (!data?.canWrite) return true;
    const sigAtSave = planSigRef.current;
    setSaving(true);
    setSaveError('');
    // ⚠ BOUNDED. Without this a request that never comes back leaves the status pill saying
    // "Saving…" for ever, which a coach cannot tell apart from "my plan is not being kept".
    // A save that hasn't landed in 15s is a failure and is reported as one.
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), SAVE_TIMEOUT_MS);
    try {
      // An empty plan is stored as none.
      const res = await putPlan({ plan: isPracticePlanEmpty(plan) ? null : plan }, { signal: abort.signal });
      if (!res.ok) {
        const d = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(d.error ?? 'Could not save the plan');
      }
      await res.json().catch(() => ({}));
      // Only clear the dirty flag if nothing changed while the request was in flight.
      if (planSigRef.current === sigAtSave) setDirty(false);
      return true;
    } catch (e: unknown) {
      setSaveError(
        e instanceof DOMException && e.name === 'AbortError'
          ? 'Saving is taking too long — check your connection.'
          : errorMessage(e, 'Could not save the plan'),
      );
      return false;
    } finally {
      clearTimeout(timeout);
      setSaving(false);
    }
  }, [data?.canWrite, putPlan, plan]);

  /**
   * "Send to staff" — one POST; the route decides the recipients with the same rule the sheet
   * previewed, dispatches the bell + push (and the coach's email when ticked), and stamps the
   * practice. The stamp comes back and the toolbar's sent state reads it.
   */
  const sendToStaff = useCallback(async (choice: SendSheetChoice): Promise<{ ok: boolean; error?: string }> => {
    // The route reads the plan from the database. A keystroke inside the autosave's second, or a
    // save still in flight, would send the plan as it WAS while the sheet previewed the plan as
    // it is — so a dirty plan is saved first, and a save that fails stops the send (/review).
    if (dirtyRef.current) {
      const saved = await handleSave();
      if (!saved) return { ok: false, error: 'The plan hasn’t saved yet — try again in a moment.' };
    }
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/events/${eventId}/practice-plan/send`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(choice),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: json.error ?? 'Could not send the plan.' };
      setData(d => (d ? { ...d, sent: json.sent ?? d.sent ?? null } : d));
      return { ok: true };
    } catch (e: unknown) {
      return { ok: false, error: errorMessage(e, 'Could not send the plan.') };
    }
  }, [orgSlug, teamId, eventId, handleSave]);

  // Autosave ~0.9s after the last change — the portal's established "no Save button" posture.
  //
  // ⚠ It STOPS after a failure (`saveError`) rather than retrying forever. Every failed save
  // flips `saving` back to false, which re-triggers this effect; without the guard a coach whose
  // connection dropped would fire a doomed PUT every ~second indefinitely and watch the status
  // pill flicker. Nothing is lost — `dirty` stays true, the explicit Retry button is right
  // there, and the next keystroke clears the error and resumes autosaving.
  useEffect(() => {
    if (!dirty || saving || loading || saveError || !data?.canWrite) return;
    const t = setTimeout(() => { void handleSave(); }, 900);
    return () => clearTimeout(t);
  }, [dirty, saving, loading, saveError, data?.canWrite, planSig, handleSave]);

  /**
   * Leaving while writing (ruling 2): autosave has already stored the empty block, so it is taken out by name. Nothing
   * goes while a change is still unsaved — `UnsavedChangesGuard` owns that, and the next visit tidies.
   */
  const leavingRef = useRef<PracticePlan | null>(null);
  useEffect(() => { leavingRef.current = data?.canWrite && editing && !dirty && !saving ? plan : null; });
  useEffect(() => () => {
    const last = leavingRef.current;
    leavingRef.current = null;
    if (last) dropStoredBlocks(last);
  }, [dropStoredBlocks]);

  function updatePlan(next: PracticePlan) {
    planRef.current = next;
    dirtyRef.current = true;
    setPlan(next);
    setDirty(true);
    setSaveError('');
  }

  /**
   * A focus tag was renamed or merged from this page (Practice plans Stage 1, Session 1C, fix 4). The server has already
   * put the new word on what hasn't happened yet; this page still holds the OLD word, and its next autosave would write it
   * back. So everything held here follows at once: the open plan, and the libraries and other plans the next pick comes
   * from. A practice that has started keeps the word it was run under.
   */
  function focusTagsChanged(change?: TagChange) {
    void reloadFocusTags();
    if (!change) return;
    if (!practiceStarted(data?.event?.startsAt, nowMs)) {
      const reworded = rewordPlanTags(planRef.current, change);
      if (reworded.changed) updatePlan(reworded.plan);
    }
    setPlanTagIds(ids => followTagIds(ids, change));
    setData(d => (d ? {
      ...d,
      drills: followTagged(d.drills, change),
      circuits: followTagged(d.circuits, change).map(c => ({ ...c, block: rewordBlockTags(c.block, change).block })),
      templates: followTagged(d.templates, change).map(t => ({ ...t, plan: rewordPlanTags(t.plan, change).plan })),
      previousPlans: d.previousPlans.map(o => (o.plan && !practiceStarted(o.startsAt, nowMs) ? { ...o, plan: rewordPlanTags(o.plan, change).plan } : o)),
    } : d));
  }

  /**
   * Put named blocks after the last one: the outline and a pasted list (Practice plans Stage 1, rulings 4 and 8). ⚠ It ADDS;
   * the copy sources below replace. A block nobody typed in is dropped here rather than at Done editing, so it cannot take
   * minutes from the new ones and then go. What was pressed goes with the blank plan, so the keyboard lands on the first new block.
   */
  const focusBlockRef = useRef<string | null>(null);
  function addPlainBlocks(blocks: readonly PlainBlock[]) {
    const before = dropUntouchedBlocks(planRef.current);
    const next = withPlainBlocks(before, blocks);
    focusBlockRef.current = next.blocks[before.blocks.length]?.id ?? null;
    updatePlan(next);
    setCopyOpen(false);
    setPasteOpen(false);
  }
  useEffect(() => {
    const id = focusBlockRef.current;
    if (!id) return;
    focusBlockRef.current = null;
    // The row itself, not the grip in its gutter.
    document.getElementById(`block-${id}`)?.querySelector<HTMLElement>(':scope > button')?.focus();
  }, [plan]);

  /**
   * "Save to my drills…" (D18) — explicit promotion, never automatic.
   *
   * ⚠ It COPIES. Tonight's station is deliberately left exactly as it is: it does not become
   * drill-backed, so it does not turn read-only under the coach's hands the moment they save it.
   * The new drill joins the picker for NEXT time, which is the whole point.
   */
  async function createDrill(input: DrillInput): Promise<{ ok: boolean; error?: string; drill?: RepTeamDrill }> {
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/development/drills`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: json.error ?? 'Could not save that drill.' };
      // Fold it into the picker immediately — a coach who saves a drill and then adds a second
      // station should find it there, without a reload they have no reason to expect.
      setData(d => (d ? { ...d, drills: [...d.drills, json.drill] } : d));
      return { ok: true, drill: json.drill };
    } catch (e) {
      return { ok: false, error: errorMessage(e, 'Could not save that drill.') };
    }
  }

  /**
   * "Save to my circuits…" (stage 4, L9) — the same bargain one size up: a copy, tonight's block
   * untouched, the circuit in the panel and the picker for NEXT time. The editor has already
   * created the tick's drills through `createDrill` above and pointed the shape at them.
   */
  async function createCircuit(input: CircuitInput): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/development/circuits`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: json.error ?? 'Could not save that circuit.' };
      setData(d => (d ? { ...d, circuits: [...d.circuits, json.circuit] } : d));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: errorMessage(e, 'Could not save that circuit.') };
    }
  }

  /**
   * SAVE OVER a drill (owner rulings D1 · D3, 2026-10-02) — "Update “X”…" in Save to my drills.
   * The server saves it and re-copies it into the team's practices that haven't started, its
   * templates and its circuits; the editor follows on this plan (`followDrill`). When that walk
   * fell short the drill is still saved, so it is folded in AND the coach is told to save again.
   */
  async function updateDrill(drillId: string, input: DrillInput): Promise<{ ok: boolean; error?: string; drill?: RepTeamDrill }> {
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/development/drills/${drillId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
      });
      const json = await res.json().catch(() => ({}));
      const saved: RepTeamDrill | undefined = json.drill;
      if (saved) setData(d => (d ? { ...d, drills: d.drills.map(x => (x.id === saved.id ? saved : x)) } : d));
      if (!res.ok) return { ok: false, error: json.error ?? 'Could not update that drill.', drill: saved };
      return { ok: true, drill: saved };
    } catch (e) {
      return { ok: false, error: errorMessage(e, 'Could not update that drill.') };
    }
  }

  /** SAVE OVER a circuit (D1) — the library copy only; no placed block changes (D10). */
  async function updateCircuit(circuitId: string, input: { tagIds: string[]; block: PracticePlan['blocks'][number] }): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/development/circuits/${circuitId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: json.error ?? 'Could not update that circuit.' };
      setData(d => (d ? { ...d, circuits: d.circuits.map(c => (c.id === circuitId ? json.circuit : c)) } : d));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: errorMessage(e, 'Could not update that circuit.') };
    }
  }

  /**
   * What updating a drill would reach — the question's "Upcoming practices pick it up" (D3). This
   * practice is left out of the list: the coach is looking at it, and the editor follows it itself.
   * Null when the read fails, which the question words generically rather than blocking the save.
   */
  const loadDrillReach = useCallback(async (drillId: string): Promise<DrillReach | null> => {
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/development/drills/${drillId}`);
      if (!res.ok) return null;
      const { reach } = (await res.json()) as { reach: DrillReach };
      return { ...reach, practices: reach.practices.filter(p => p.eventId !== eventId) };
    } catch {
      return null;
    }
  }, [orgSlug, teamId, eventId]);

  /**
   * ⚠⚠ **THE PAST-SEASON ROWS ARE CACHED, AND THE CACHE BELONGS TO ONE TEAM** (`/review` 2026-08-16).
   *
   * This page does NOT unmount when only the `[teamId]` / `[eventId]` segment changes — App Router
   * re-renders the same leaf in place, which is why the main `load()` above carries `loadSeqRef`.
   * The picker's cache needs the same discipline for a worse reason: `pastPlans` is keyed on
   * nothing, so without this it survived a team switch and the "already asked" check
   * (`pastPlans === null`) then refused to re-fetch — a coach planning team B's Tuesday would have
   * been offered TEAM A's past practices, and copying one writes A's words into B's plan through
   * the 900ms autosave. Two failures had to line up, and both were present: a cache with no owner,
   * and a request with no generation.
   */
  const pastSeqRef = useRef(0);
  useEffect(() => {
    // A new team invalidates the answer AND any request still in flight for the old one.
    pastSeqRef.current += 1;
    setPastPlans(null);
    setPastLoading(false);
    setPastError('');
  }, [orgSlug, teamId]);

  /**
   * The third source's rows, fetched the first time the tab is opened for THIS team (P3 C2).
   *
   * ⚠ Re-fetches after a FAILURE but not after a success — a coach who lost the list to a dropped
   * connection can reach it by tapping the tab again, while an ordinary reopen costs nothing.
   */
  const loadPastPlans = useCallback(async () => {
    const seq = ++pastSeqRef.current;
    setPastLoading(true);
    setPastError('');
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/practice-plans/past-seasons`);
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error ?? 'Past seasons couldn’t be loaded');
      }
      const body: { practices?: PastSeasonPlan[] } = await res.json();
      // ⚠ Every write below is behind the generation check, the FAILURE included: a dead request
      // for the team the coach has left must not replace the list they are now reading, and must
      // not put an error under it either.
      if (seq !== pastSeqRef.current) return;
      setPastPlans(body.practices ?? []);
    } catch (e) {
      if (seq === pastSeqRef.current) setPastError(errorMessage(e, 'Past seasons couldn’t be loaded'));
    } finally {
      if (seq === pastSeqRef.current) setPastLoading(false);
    }
  }, [orgSlug, teamId]);

  function openCopySource(source: CopySource) {
    setCopySource(source);
    setCopyQuery('');
    // `pastPlans === null` means never asked FOR THIS TEAM — the effect above resets it on a switch.
    // An empty array is an ANSWER and is not re-asked.
    if (source === 'past' && pastPlans === null && !pastLoading) void loadPastPlans();
  }

  /**
   * Copy one practice's words onto tonight — the shared body of BOTH practice sources (P3 C2 made
   * it shared rather than growing a second copy of it).
   *
   * A COPY, always (D7). Nothing about this writes to the source practice or to a series.
   * ⚠ `copyPracticePlanForReuse` deliberately drops any `templateId`: this coach started from a
   * PRACTICE, not from a template, and claiming otherwise would inflate that template's count.
   *
   * ⚠ It also drops every player id the CURRENT roster does not hold — which is what makes a
   * past-season source safe without a single extra line. Last October's groups name last October's
   * players; none of them are on this year's roster rows, so the structure arrives and the people
   * do not, exactly as a coach would expect and exactly as the drill import already behaves.
   */
  function applyPlanCopy(source: PracticePlan) {
    if (!data) return;
    const rosterIds = new Set(data.roster.map(p => p.id));
    updatePlan(copyPracticePlanForReuse(source, rosterIds, newPracticePlanId));
    setCopyOpen(false);
  }

  function applyPrevious(previous: PreviousPlan) {
    if (!previous.plan) return;
    applyPlanCopy(previous.plan);
  }

  /**
   * Load a template onto this practice (D14) — **copy-on-load, fully editable**.
   *
   * ⚠ This is the opposite of the drill rule that lives one level down inside the very plan it
   * produces, and both are right: a template is SCAFFOLDING (of course a coach adapts a practice),
   * a drill is an IDENTITY CLAIM. `templateToPlan` preserves every station's `drillId`, so the
   * drill-backed stations inside a loaded template arrive read-only and still count — stripping
   * that would break every drill's count and nothing would fail loudly.
   */
  function applyTemplate(template: PlanTemplateOption) {
    if (!data) return;
    updatePlan(templateToPlan(template, newPracticePlanId));
    // The practice inherits what the template is ABOUT. Ids the team no longer has are dropped
    // rather than sent back and refused — a merged-away tag must not block loading a template.
    const known = new Set(focusTags.map(t => t.id));
    const inherited = template.tags.map(t => t.id).filter(id => known.has(id));
    if (inherited.length > 0) savePlanTags([...new Set([...planTagIds, ...inherited])]);
    setCopyOpen(false);
  }

  /**
   * What this practice is about, and how it went — both PATCH the event, never the plan.
   *
   * ⚠ Saved eagerly on change rather than through the plan's autosave: they are a different act on
   * a different schedule, and sharing the plan's debounce would let an editor that never loaded
   * the recap send it back as empty.
   */
  const patchPractice = useCallback(async (body: Record<string, unknown>): Promise<boolean> => {
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/events/${eventId}/practice-plan`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error ?? 'That didn’t save.');
      }
      return true;
    } catch (e) {
      setSaveError(errorMessage(e, 'That didn’t save.'));
      return false;
    }
  }, [orgSlug, teamId, eventId]);

  /**
   * ⚠ Optimistic, but it PUTS THE TAGS BACK if the save fails.
   *
   * The picker shows the new state instantly, which is right — but an earlier version never
   * reverted, so a refused save left the chip on screen looking saved until the next reload
   * quietly dropped it. That is the worst shape a failure can take: the coach is told nothing and
   * believes the opposite of the truth.
   */
  function savePlanTags(next: string[]) {
    const previous = planTagIds;
    setPlanTagIds(next);
    setSaveError('');
    void patchPractice({ tagIds: next }).then(ok => {
      if (!ok) setPlanTagIds(previous);
    });
  }

  /**
   * "How it went" — autosaved on the same rhythm as the plan, because it is a paragraph a coach
   * types and then closes the phone on. `recapDirty` is separate from the plan's `dirty` so the
   * two never clear each other's unsaved state.
   */
  const [recapDirty, setRecapDirty] = useState(false);
  const [recapSaved, setRecapSaved] = useState(false);
  useEffect(() => {
    if (!recapDirty || !data?.canWrite) return;
    const t = setTimeout(async () => {
      // Trimmed to nothing is null, so "nothing written down for this one" has one representation.
      const ok = await patchPractice({ recap: recap.trim() ? recap : null });
      if (ok) { setRecapDirty(false); setRecapSaved(true); }
    }, 900);
    return () => clearTimeout(t);
  }, [recap, recapDirty, data?.canWrite, patchPractice]);

  /**
   * "Save as template…" (frame 04) — explicit promotion, exactly like "Save to my drills…".
   *
   * ⚠ It COPIES. Tonight's plan is left exactly as it is and does NOT become template-backed, so
   * nothing about the practice changes under the coach's hands the moment they save it. Editing
   * this plan later cannot change the template, and editing the template cannot change this plan.
   *
   * ⚖ A name the team already has REPLACES that template (save-over D1, 2026-10-02): the plan's
   * shape and its tags — this practice's, which have travelled with a template since 2026-09-14 (D2)
   * — overwrite it through the template route's own PATCH. Practices already started from it keep
   * theirs: a started plan is a copy.
   */
  async function saveTemplate(name: string, replace: PlanTemplateOption | null): Promise<{ ok: boolean; error?: string }> {
    const fallback = replace ? 'Could not replace that template.' : 'Could not save that template.';
    try {
      // The practice's own tags travel with it, unasked (owner ruling 2026-09-14): the dialog
      // used to re-ask them pre-filled, which was the same question twice — the Templates room
      // is where a template's tags are edited when one should read broader than tonight.
      const res = replace
        ? await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/development/plan-templates/${replace.id}`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tagIds: planTagIds, plan }),
        })
        : await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/development/plan-templates`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, tagIds: planTagIds, plan }),
        });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: json.error ?? fallback };
      // Fold it into the picker immediately — a coach who saves one and then wonders where it
      // went should find it there, without a reload they have no reason to expect.
      const saved: PlanTemplateOption = {
        id: json.template.id, name: json.template.name, plan: json.template.plan,
        tags: json.template.tags ?? [], updatedAt: json.template.updatedAt,
      };
      setData(d => (d ? {
        ...d,
        templates: replace ? d.templates.map(t => (t.id === replace.id ? saved : t)) : [...d.templates, saved],
      } : d));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: errorMessage(e, fallback) };
    }
  }

  /**
   * "Print the sheet" — the paper (stage 5). The sheet's DATA is assembled by the one shared
   * builder (`buildPracticeSheet`) the closed-season reader prints through too (stage 6, R5); this
   * page owns only what the builder cannot know: the team's paper (`pdfSettings`), its name, and
   * the download.
   */
  async function handlePrint() {
    if (!data) return;
    const settings: OrgPdfSettings = {
      ...DEFAULT_PDF_SETTINGS,
      ...(pdfSettings && Object.keys(pdfSettings).length > 0 ? pdfSettings : {}),
    };
    await downloadPracticeSheet(
      buildFilename({ org: currentOrg?.slug ?? orgSlug, dataset: 'practice-plan', scope: data.event.name || 'practice' }, 'pdf'),
      buildPracticeSheet({
        plan, event: data.event, teamName: assignment?.teamName ?? teamId, sport: assignment?.teamSport,
        roster: data.roster, goals: data.goals, canViewFocus: data.canViewFocus,
        staffTags, equipmentTags, planTagIds, focusTags, settings,
      }),
    );
  }

  // ── Render ──
  if (ctxLoading) return <div className={styles.loadingState}>Loading…</div>;
  if (!assignment) {
    return <CoachNotOnTeam />;
  }

  const event = data?.event;
  /* ⚠ THE TITLE STAYS IN THE PAGE HEADER (stage 1 build call 1). The frame drew "← Practice plans"
     as a bare link with the title inside the sheet; the house rule is ONE page header per page
     with the back arrow in it (a fourth bare back-link is drift, and the page-actions guard
     enumerates this site). The sheet's head therefore opens on the WHEN line — the ruling's own
     home for a framing line is the card it frames. D8: the way back is Practice plans. */
  const header = (
    <CoachPageHeader
      icon={ClipboardList}
      title={event?.name || 'Practice plan'}
      helpLabel="Practice plan"
      help={practiceHelpRequest}
      backTo={{ href: `${base}/practice`, label: 'Practice plans' }}
    />
  );

  if (!canSchedule) {
    return (
      <div className={`${styles.page} ${styles.pageWide}`}>
        {header}
        <CoachEmptyState
          quiet
          icon={<ClipboardList size={22} />}
          headline="Practice plans aren't enabled for you"
          description="A practice plan lives on the practice itself — the blocks, the stations and who's where."
          blocker="Ask your head coach to give you schedule access."
        />
      </div>
    );
  }

  const canWrite = data?.canWrite ?? false;
  // ONE definition of "is there a plan here", shared with the save path — otherwise a
  // whitespace-only goal reads as a plan on screen while the save path nulls the column. A block nobody typed in is
  // stored but is nothing to read (Practice plans Stage 1, ruling 2), so it does not count here either.
  const hasPlan = !isPracticePlanEmpty({ ...plan, blocks: [] }) || planHasContent(plan);
  // The toolbar (stage 1, D5) reads the hub's definition of "has a plan" — at least one block with something in it. A
  // goal typed and nothing else is a savable row (`hasPlan` above), not something to run or print.
  const hasBlocks = practiceHasPlan({ practicePlan: plan });

  const started = practiceStarted(event?.startsAt, nowMs);
  /**
   * ── THE RECORD (practices re-evaluation stage 6, owner rulings R1 · R2, 2026-09-18) ──
   * A practice is a RECORD from the instant its run window closes — three hours after its planned
   * end, or after its start with no end — the same instant the green Run practice goes plain
   * (`practiceIsRecord`, the one boundary, read from the minute clock this page already runs).
   * Before it the page is the live editor, tonight's and the three hours after (the couch write-up
   * lands in the box under the sheet); after it the page is the record's FACE: "How it went" first
   * and writable, the sheet read-only in its own shape, the toolbar Run practice · Save as
   * template… · Print the sheet · a quiet Edit the plan for a writer. Library and Send to staff are
   * the LIVE page's and do not render on a record.
   *
   * Editing is a VISIT, not a state (stage 1b made it every plan's, not only a record's): a
   * page-level boolean, nothing stored, dropped on the next load. While editing, the page is the
   * live editor — the recap at the foot, Library and Send to staff included — and Done editing
   * goes back to reading (on a record, to the record's face).
   *
   * ⚠ TWO QUESTIONS, TWO NAMES. `reading` is "is the sheet a read face right now" (every plan,
   * until Edit); `recordMode` is "is this a past practice's FACE" — How it went first, "Goal:", no
   * sent line, no Send to staff. A live plan being read is `reading` and NOT `recordMode`.
   */
  const isPracticeRecord = practiceIsRecord(event?.startsAt, nowMs, event?.endsAt);
  const reading = !editing;
  const recordMode = isPracticeRecord && reading;
  // The pair renders only when the width allows AND the coach chose it — the blank page docks
  // through its ghost row, which sets `docked` first. Never while reading: the library is a writing tool.
  const isDocked = canWrite && canDock && docked && !reading;
  const hasPastSeasonPlans = data?.hasPastSeasonPlans ?? false;
  // Read once here so the picker below (which renders outside the `!data` guard) never has to
  // null-check the load state mid-JSX.
  const templates = data?.templates ?? [];
  /* IS THERE ANYTHING TO START FROM? One answer, two readers (Practice plans Stage 1, ruling 4, 2026-12-30): it shows "Start
     this plan from…", and its opposite shows the example outline. ⚠ Each source counts only what it can actually offer — a
     template or an earlier plan with nothing in its blocks is not a start. */
  const startableTemplates = templates.filter(t => planHasContent(t.plan));
  const hasStart = startableTemplates.length > 0 || previousWithPlans.length > 0 || hasPastSeasonPlans;
  /** The four-block outline for this practice: offered only on a blank plan, and null when the practice is too short for one. */
  const outlineLength = event ? practiceLengthMinutes(event.startsAt, event.endsAt ?? null) : null;
  const outline = event && plan.blocks.length === 0 ? practiceOutline(outlineLength) : null;
  const outlineStarts = outline && event ? plainBlockStarts(emptyPracticePlan(), outline, event.startsAt, event.endsAt) : [];
  // The toolbar's door (P4) reads the hub card's own state — blocks and the window — never a
  // second rule. `plan` is the sheet as edited (an unsaved first block counts, as it does for
  // "How it went"), and the event's start is the schedule's.
  const runState = event ? practicePlanState({ practicePlan: plan, startsAt: event.startsAt, endsAt: event.endsAt }, nowMs) : 'none';
  /** May write the SHEET now — a writer who chose Edit (or opened an empty upcoming plan). */
  const writing = canWrite && !reading;
  /** A list can be added while there is room for a block; past the ceiling the add row goes too. */
  const canPaste = writing && plan.blocks.length < MAX_BLOCKS;
  /** The toolbar's one edit door — "Edit" while reading, "Done editing" while writing (R3). */
  const editDoor = canWrite ? (reading ? 'edit' : 'done') : null;

  /**
   * ── THE TOOLBAR'S DESK ACTIONS — ONE LIST, TWO PRESENTATIONS (phone re-evaluation stage 4 · E1,
   *    owner 2026-09-22: "option A as drawn") ──
   * On a phone this screen is opened to READ the plan or to RUN it, and today four controls over
   * THREE ROWS and 148px stand between the title and the sheet (measured at 390×844 on this
   * fixture, 2026-09-22). At ≤640 the row becomes Run practice and a 44px "⋯" whose drawer holds
   * everything else — 104px back. Above 640 nothing moves: the same list renders as the same
   * buttons, in the same order, with the same classes they have always had.
   *
   * ⚠ ONE LIST, because the alternative is every label written twice. The portal's one-spelling
   * rule (owner 2026-08-24) is a BUILD GATE on customer-visible copy, and a phone branch that
   * repeats "Save as template…" beside a desktop branch is exactly how a word acquires a second
   * spelling. The GATES are the point of this array and each is load-bearing: `canWrite` for the
   * promotion, `canWrite && !isPracticeRecord && staff > 1` for Send to staff (the who-runs-it
   * build's — gated, never deleted; it does not render on a record, and this fixture has one staff
   * member, so it is absent here too; since stage 1b it renders while READING a live plan, because
   * "write it up, then send it" ends on the read face). Pinned from the other end by the vocabulary
   * guard, which reads these predicates rather than the rendering.
   *
   * ⚠ Edit / Done editing is NOT in this list (stage 1b, R3 = A): it is a VISIBLE button beside Run
   * practice at every width — the one way into writing, never a row behind "⋯".
   *
   * ⚠ Library is NOT in this list and must not join it. It is a WIDTH decision (`canDock`, from a
   * 1,156px working column up), so on a phone it does not exist at all — and a drawer row that can
   * never be reached on the only surface the drawer has is worse than no row. It also wears
   * `aria-pressed`: a toggle, not a do-this-now item, which is the other half of why.
   *
   * ⚠ Run practice stays FIRST and stays on a record, and that is not this stage's call to make.
   * The run screen stopped counting days on 2026-09-17 (the P10 no-clock ruling), so a coach may
   * walk the plan before, during or after the practice and the day decides only the button's
   * WEIGHT. §10.6 left "does the row keep Run practice once a practice has been run?" open for this
   * build; it was already answered, so it is not reopened here.
   */
  const deskActions: { key: string; testId: string; icon: ReactNode; label: string; onSelect: () => void }[] = [];
  if (canWrite) {
    deskActions.push({ key: 'template', testId: 'save-as-template', icon: <BookMarked size={14} aria-hidden />, label: 'Save as template…', onSelect: () => setSaveTemplateOpen(true) });
  }
  deskActions.push({ key: 'print', testId: 'print-the-sheet', icon: <Printer size={14} aria-hidden />, label: 'Print the sheet', onSelect: handlePrint });
  // ⚠ `data?.` here where the JSX below says `data.` — this list is built ABOVE the render's own
  // `!data ? null :` narrowing, so the optional chain is the same gate, not a looser one.
  // ONE gate for every way into the send sheet — this item and the desk sent line's "Send again".
  // They were two, and a past practice being edited offered "Send again" beside a toolbar with no
  // Send in it (owner, 2026-09-25, looking for it in ⋯).
  const canSend = canWrite && !isPracticeRecord && (data?.staffPeople?.length ?? 0) > 1;
  if (canSend) {
    deskActions.push({ key: 'send', testId: 'send-to-staff', icon: <Send size={14} aria-hidden />, label: 'Send to staff', onSelect: () => setSendOpen(true) });
  }

  /**
   * "How it went" — one block, two places (stage 6, R2 · R3): FIRST on the record, under the head;
   * at the foot on the live page once the practice has started. Writable for a writer in both
   * (the recap is the record's one live field — its autosave is its own, `recapDirty`, kept apart
   * from the plan's on purpose); read for a viewer. A called function, never a component declared
   * in the render body (the `renderPickList` idiom).
   */
  function renderHowItWent(first: boolean) {
    return (
      <HowItWent
        first={first}
        recap={recap}
        status={recapDirty ? 'saving' : recapSaved ? 'saved' : 'idle'}
        // On a record the recap is the only thing that can fail to save, and the plan's floating
        // pill is not there to say so; on the live page the pill already does.
        error={recordMode && saveError ? saveError : undefined}
        onChange={canWrite ? next => { setRecap(next); setRecapDirty(true); setRecapSaved(false); setSaveError(''); } : undefined}
      />
    );
  }

  /**
   * ── THE HEAD ON A PHONE (practice plans on a phone, stage 4 — owner rulings N1–N4 = A, 2026-09-25) ──
   * Measured before: 478px above the first block on the test practice — where the short rows still
   * fit under it — and, in a REAL week (a game with a scouting note, a plan from a template, a sentence
   * of goal and of About), the first block under the tab bar: 777px down, 858 for an assistant named
   * on the plan. Four changes, ≤640 only, decided here in JS because the DOM differs (a door, a row):
   *   N1 the sheet's head is ONE door to the schedule that also says where and when to arrive;
   *   N2 the sent line is one row that IS "Send again";
   *   N3 About waits under the plan (the editor's call), and the "Started from" banner is gone at
   *      every width (below, where it stood);
   *   N4 the scouting note is one row under the toolbar, opening the book.
   * A computer and the 641–768 band keep every piece exactly as it was.
   */
  function renderDocHead(record: boolean) {
    if (isPhone && event?.startsAt) {
      // ⚠ The arrival goes by the DATE (`isPracticeRecord`), not the face: a past practice opened
      // for editing is not a record FACE (`recordMode` is false) but is still past, and "Arrive by"
      // on it would instruct nobody (/review, 2026-09-25).
      return (
        <PracticeWhenDoor startsAt={event.startsAt} endsAt={event.endsAt} plan={plan} record={record}
          href={`${base}/schedule?event=${eventId}`} place={practicePlaceLabel(event, assignment?.teamSport)}
          arrivalTime={isPracticeRecord ? null : event.arrivalTime} />
      );
    }
    return (
      <div className={styles.ppDocHead}>
        {/* The sheet's first line (stage 1, D3) — on a record a FACT: no "Set it on the schedule ›"
            (stage 6, R2). The invitation is a WRITER's: a viewer who cannot edit the schedule is not
            asked to (the same stage found it shown to one); a record is never being written. */}
        <div className={styles.ppDocWhen}>
          <PracticeWhenLine startsAt={event?.startsAt} endsAt={event?.endsAt} plan={plan} record={record}
            scheduleHref={writing ? `${base}/schedule?event=${eventId}` : undefined} />
        </div>
        {event && <PracticeScheduleLink href={`${base}/schedule?event=${eventId}`} />}
      </div>
    );
  }

  /* N4 · the practice-week scouting bridge (Scouting book P3). ONE lead, both presentations: the desk's
     card above the toolbar ("— the book:" then the book's line, the freshest observation and "Full
     book"), and on a phone one row under the toolbar and the sent line — the "one quiet line" its
     ruling described — whose door is the book itself. Absent on a RECORD, as ever. */
  const bridge = data?.scoutingBridge && !recordMode ? data.scoutingBridge : null;
  const bookHref = bridge ? `${base}/history/opponents/${encodeURIComponent(bridge.opponentKey)}` : '';
  const bridgeLead = bridge ? (
    <>You play <strong>{bridge.opponentName}</strong>{' '}{formatInOrgZone(bridge.gameStartsAt, { weekday: 'long' })} — the book</>
  ) : null;
  /** Whether the toolbar-and-sheet stretch renders at all — the phone's scouting row lives in it when it does. */
  const sheetShown = recordMode ? hasBlocks : hasPlan || canWrite;
  const scoutRow = bridge ? (
    <Link href={bookHref} className={styles.ppScoutRow} data-testid="scouting-bridge">
      <Telescope size={14} aria-hidden />
      <span className={styles.ppScoutRowText}>{bridgeLead}</span>
      <ChevronRight size={18} aria-hidden className={styles.ppRowChevron} />
    </Link>
  ) : null;

  /* The sent state's words (mig 303's stamp) — ONE copy for the desk line and the send sheet's
     first line, so the one-spelling rule cannot be broken by a second hand-written sentence. A
     hand-pick's line NAMES them — "Sent to Jen Okafor" — so tomorrow's reader knows who has it and
     who doesn't; the count and the word only when a name no longer resolves (they left the staff). */
  const sentFacts = data?.sent ? (
    <>
      <b>Sent to {sentNames ? joinNames(sentNames) : data.sent.count ?? 0}</b>
      {!sentNames && data.sent.audience && <> ({AUDIENCE_SENT_LABEL[data.sent.audience]})</>}
      {' · '}{data.sent.email ? 'bell, push and email' : 'bell and push'}
      {' · '}<span className={styles.ppSentWhen}>{sentWhenLabel(data.sent.at, nowMs)}</span>
    </>
  ) : null;

  /** The picker's name search, shared by the two practice sources so they cannot drift. */
  const matchesQuery = (name: string) => {
    const q = copyQuery.trim().toLowerCase();
    return !q || name.toLowerCase().includes(q);
  };

  /**
   * The picker's list body — one branch per source, each with its own early return.
   *
   * ⚠ A plain FUNCTION that is called (`{renderPickList()}`), never a component rendered as
   * `<RenderPickList />`. The distinction is the one this file's own `SaveAsTemplateDialog` note
   * is about: a component declared in a render body is a new type every render and remounts its
   * subtree. A called function just returns nodes into the parent's tree, so nothing remounts and
   * the search box keeps its focus between keystrokes.
   */
  const source = COPY_SOURCES.find(s => s.id === copySource);
  function renderPickList() {
    if (copySource === 'outline') {
      return outline && <PlainBlockTable label="The outline" blocks={outline} starts={outlineStarts} />;
    }
    if (copySource === 'template') {
      if (templates.length === 0) {
        return (
          <p className={styles.formHint}>
            No templates yet — save a practice that went well as a template and next Tuesday starts from it.
          </p>
        );
      }
      // The SAME predicate the drill library and the template room use — one rule, so the three
      // lists can never drift on what the search box looks at.
      // ⚠ Only a template that HOLDS A BLOCK is offered as a start (stage 4, L4): an empty one is
      // listed on its tab reading "Nothing in it yet", one click from the editor that finishes it,
      // and never here. "Start from blank" stays where it was.
      const startable = filterTagged(startableTemplates, copyQuery, new Set());
      if (startable.length === 0) return <p className={styles.formHint}>No template with a block in it matches that.</p>;
      return startable.map(template => (
        <button key={template.id} type="button" className={styles.ppPickRow}
          onClick={() => applyTemplate(template)}>
          <span className={styles.ppPickBody}>
            <span className={styles.ppPickName}>
              {template.name}
              {template.tags.map(t => <span key={t.id} className={styles.tagRead}>{t.name}</span>)}
            </span>
            {/* The blocks' titles under the name, as the tab reads them (L3); the shape beside. */}
            <span className={styles.ppPickMeta}>{templateBlocksLine(template.plan)} · {templateShapeLabel(template.plan)}</span>
          </span>
        </button>
      ));
    }

    if (copySource === 'previous') {
      if (previousWithPlans.length === 0) {
        return <p className={styles.formHint}>No other practice this season has a plan yet.</p>;
      }
      /* TWO GROUPS (owner ruling 2026-12-31, Session 1C fix 5, in place of "only practices that have happened"): last
         Tuesday leads, newest first; a plan written ahead stays reachable under its own heading, soonest first, for the
         coach who plans the week in one sitting. The list comes newest first, so the second group is turned round. */
      const matching = previousWithPlans.filter(p => matchesQuery(p.name));
      if (matching.length === 0) return <p className={styles.formHint}>No practice matches that.</p>;
      const happened = matching.filter(p => practiceStarted(p.startsAt, nowMs));
      const toCome = matching.filter(p => !practiceStarted(p.startsAt, nowMs)).reverse();
      const row = (previous: PreviousPlan) => (
        <button key={previous.eventId} type="button" className={styles.ppPickRow}
          onClick={() => applyPrevious(previous)}>
          <span className={styles.ppPickBody}>
            <span className={styles.ppPickName}>{previous.name}</span>
            <span className={styles.ppPickMeta}>
              {fmtDate(previous.startsAt)} · {previous.plan!.blocks.length} block
              {previous.plan!.blocks.length === 1 ? '' : 's'}
            </span>
          </span>
        </button>
      );
      return (
        <>
          {happened.map(row)}
          {toCome.length > 0 && (
            <h3 className={styles.formSectionTitle} style={{ padding: '0.9rem 0.4rem 0.25rem' }}>Still to come</h3>
          )}
          {toCome.map(row)}
        </>
      );
    }

    // ── A past season: the only source that has to be fetched, so the only one with four states.
    if (pastLoading) return <p className={styles.formHint}>Looking back…</p>;
    if (pastError) {
      return (
        <p className={styles.errorText} role="alert">
          {pastError}{' '}
          <button type="button" className="btn btn-ghost"
            style={{ fontSize: '0.78rem', padding: '0.15rem 0.5rem' }}
            onClick={() => void loadPastPlans()}>
            Try again
          </button>
        </p>
      );
    }
    const past = pastPlans ?? [];
    if (past.length === 0) {
      return (
        <p className={styles.formHint}>
          Nothing from a previous season yet — the practices you plan this year will be here next year.
        </p>
      );
    }
    return past.filter(p => matchesQuery(p.name)).map(row => (
      <button key={row.eventId} type="button" className={styles.ppPickRow}
        onClick={() => applyPlanCopy(row.plan)}>
        <span className={styles.ppPickBody}>
          <span className={styles.ppPickName}>{row.name}</span>
          {/* ⚠ THE SEASON LEADS THE META LINE, ahead of the date. These are the only rows in this
              dialog that are not from the season being planned, and a row a coach could mistake
              for this year's work is the one way this source can do harm. A season whose row has
              since gone says so rather than showing a bare date that reads as recent. */}
          <span className={styles.ppPickMeta}>
            {row.seasonName ?? 'An earlier season'}
            {row.startsAt ? ` · ${fmtDate(row.startsAt)}` : ''}
            {' · '}{row.plan.blocks.length} block{row.plan.blocks.length === 1 ? '' : 's'}
          </span>
        </span>
      </button>
    ));
  }

  return (
    /* Docked (L5), the page takes the wide column so the pair — the sheet at 816 and the 320 panel —
       fills exactly what the header fills; undocked it is `.page`'s own 960, the sheet alone. */
    <div ref={columnRef} className={`${styles.page} ${styles.savePillPage}${isDocked ? ` ${styles.pageWide}` : ''}`}>
      {header}
      <UnsavedChangesGuard active={dirty} message="You have unsaved changes to this practice. Leave without saving them?" />

      {loading ? (
        <div className={styles.loadingState}>Loading practice…</div>
      ) : loadError ? (
        <p className={styles.errorText}>{loadError}</p>
      ) : !data ? null : (
        <div className={styles.ppSheetCol}>
          {/* ── The practice-week bridge (Scouting book P3, plan §4.9) ──
              One quiet line above the sheet: Saturday's intelligence while Tuesday's plan is
              being built. Read-only glance — capture and curation stay on the book's own
              surfaces. Absent when the week has no booked opponent with book content, absent
              on a RECORD (the bridge is an instrument for planning a week that is still ahead —
              stage 6, R2), and never a pop-up. */}
          {bridge && !isPhone && (
            <div className={styles.ppScoutBridge}>
              <p className={styles.ppScoutBridgeLead}>
                <Telescope size={14} aria-hidden />
                <span>{bridgeLead}:</span>
              </p>
              {bridge.summary && (
                <p className={styles.ppScoutBridgeLine}>&ldquo;{bridge.summary}&rdquo;</p>
              )}
              {bridge.latestObservation && (
                <p className={styles.ppScoutBridgeObs}>
                  {bridge.latestObservation.body}
                  {bridge.latestObservation.createdByName && (
                    <span> — {bridge.latestObservation.createdByName}</span>
                  )}
                </p>
              )}
              <Link href={bookHref} className={styles.ppScoutBridgeLink}>
                Full book
                {bridge.observationCount > 0
                  ? ` · ${bridge.observationCount} observation${bridge.observationCount === 1 ? '' : 's'}`
                  : ''} ›
              </Link>
            </div>
          )}
          {/* On a phone the row sits under the toolbar (below); with no toolbar-and-sheet stretch at all
              (a reader, no plan yet) it keeps the top, still one row. */}
          {isPhone && !sheetShown && scoutRow}

          {/* ── A RECORD WITH NO PLAN (stage 6, R2) — for the head coach AND the assistant ──
              The hub's row already says "No plan written · Open" (D3); the page it opens agrees:
              the head, the note box (writable for a writer — a coach who planned nothing and
              wrote everything afterwards produced exactly the record the shelf exists for), and
              one sentence, the reader's own. No lime, no "Plan this practice", no toolbar
              (nothing to print or run) — and never the live page's "No plan for this practice
              yet … once there is one", which promises a future a record does not have. The hub's
              definition of "no plan" (no BLOCK) decides it, so the row and the page agree. */}
          {recordMode && !hasBlocks && (
            <div className={styles.ppDoc} data-room="practice-plan" data-room-state="loaded" data-record="no-plan">
              {renderDocHead(true)}
              {renderHowItWent(true)}
              <NoPlanRecord />
            </div>
          )}

          {/* An honest empty state: what a plan is, what it unlocks, and what's blocking. */}
          {!recordMode && !hasPlan && !canWrite && (
            <CoachEmptyState
              quiet
              icon={<ClipboardList size={22} />}
              headline="No plan for this practice yet"
              description="A practice plan is the blocks of this practice — how long each runs, who's running it, and who's where."
              blocker="Writing the plan comes with Schedule: View + edit — ask your head coach. You'll be able to read and print it once there is one."
            />
          )}

          {/* One quiet line, never a gate (Practice plans Stage 1, ruling 13, 2026-12-30): it was a box headed "Add your
              roster first", over a page that can be planned without one. */}
          {!recordMode && !hasPlan && canWrite && data.roster.length === 0 && (
            <p className={styles.ppRosterLine}>
              You can plan this practice now. Add players to put them into groups.{' '}
              <Link href={`${base}/roster`}>Add players</Link>
            </p>
          )}

          {sheetShown && (
            <>
              {/* ── The toolbar — only once there is a plan (stage 1, D5) ──
                  The blank page has no toolbar and no disabled Print: its one action is the
                  first block, inside the sheet. "Start this plan from…" moved into the sheet
                  too, as the ghost row's quiet alternative. What stays up here is what a
                  written plan earns: the promotion, the paper, and the field door.
                  ⚠ "Run practice" left this page on 2026-09-14 because the builder offered it at
                  ANY date and the run screen then counted the days. It came back window-gated
                  (stage 5, P4) and is now on the toolbar on ANY day (owner, 2026-09-17, with the
                  P10 no-clock ruling — the run screen no longer counts anything, so a coach may
                  walk the plan before, during or after the practice). Always FIRST; the page's
                  one lime on the day (`practicePlanState` 'run', from the minute clock this page
                  already runs for "How it went") and a plain button otherwise — the day decides
                  the weight, never the door.
                  ⚠ THE RECORD'S TOOLBAR (stage 6, R2): Run practice (plain — never green on a past
                  day) · Save as template… (a practice that went well is the best template there
                  is) · Print the sheet · and, at the right end for a writer, a quiet "Edit the
                  plan" — a door, not the default. Library (a writing tool) and Send to staff
                  (nobody to prepare) are the LIVE page's and do not render; gated, never deleted.
                  ⚠⚠ AT ≤640 THE ROW IS Run practice AND A 44px "⋯" (phone re-evaluation stage 4 ·
                  E1, owner 2026-09-22). Everything above still holds — the same members, the same
                  gates, the same order — but they are drawn as rows in a drawer rather than as
                  buttons across three lines. The list is `deskActions`, built above with its
                  reasoning; do not add a member HERE. Measured: 148px → 44px. */}
              {/* A block still empty is nothing to run, print or save yet: only the way out of writing shows until
                  something is typed in one (Practice plans Stage 1, ruling 2). */}
              {(hasBlocks || (editDoor && plan.blocks.length > 0)) && (
                <div className={`${styles.ppToolbar} ${styles.ppToolbarFlush}`}>
                  {hasBlocks && <Link href={`${base}/practice/${eventId}/run`} className={runState === 'run' ? styles.btnPrimary : styles.btnSecondary} data-testid="run-practice">
                    <Play size={14} aria-hidden /> Run practice
                  </Link>}
                  {/* ── Edit / Done editing (stage 1b, R3 = A) — ONE button whose word flips, beside
                      Run practice at every width: the one way into writing is never behind "⋯".
                      Its neighbours' border in both states (owner, 2026-09-28): ✓ and the words say
                      the mode. On a desk it is also the ONLY Edit / Done editing — the station form
                      over the sheet carries none there. */}
                  {editDoor && (
                    <button type="button" className={`${styles.btnSecondary} ${styles.ppEditDoor}`} data-testid="edit-the-plan"
                      aria-pressed={editDoor === 'done'}
                      onClick={() => (editDoor === 'edit' ? startEditing() : doneEditing())}>
                      {editDoor === 'edit'
                        ? <><Pencil size={13} aria-hidden /> Edit</>
                        : <><Check size={14} aria-hidden /> Done editing</>}
                    </button>
                  )}
                  {/* ── ≤640: one 44px "⋯" square, and the desk work is behind it (E1) ──
                      The square is stage 3's tool-row geometry one member wide, and its panel is
                      D13's drawer rather than a card — the form the portal settled on for every
                      phone panel on 2026-09-22. `deskActions` above is the single list both
                      presentations read, so no label is written twice. */}
                  {isPhone ? (
                    hasBlocks && deskActions.length > 0 && (
                      <span className={styles.ppToolbarEnd}>
                        <CoachToolbarMenu
                          variant="glyph"
                          triggerClassName={styles.toolbarMoreBox}
                          drawerOnPhone
                          drawerTitle="Practice plan"
                          label="More for this practice plan"
                          icon={<MoreHorizontal size={18} aria-hidden />}
                        >
                          {/* The phone's "Add a block" is one row with no quiet line, so a list is pasted from here
                              (1B ask 1, 2026-12-30). A computer has the link beside "Add a block". */}
                          {canPaste && (
                            <CoachToolbarMenuItem icon={<ClipboardList size={14} aria-hidden />} label="Type or paste a list" onSelect={() => setPasteOpen(true)} />
                          )}
                          {deskActions.map(a => (
                            <CoachToolbarMenuItem key={a.key} icon={a.icon} label={a.label} onSelect={a.onSelect} />
                          ))}
                        </CoachToolbarMenu>
                      </span>
                    )
                  ) : (
                    hasBlocks && deskActions.map(a => (
                      /* Above 640 the secondaries in order, as they have always been. */
                      <button
                        key={a.key}
                        type="button"
                        className={styles.btnSecondary}
                        data-testid={a.testId}
                        onClick={a.onSelect}
                      >
                        {a.icon} {a.label}
                      </button>
                    ))
                  )}
                  {/* The docked library's quiet toggle (stage 4, L5), at the toolbar's right end — pressed
                      while docked. ABSENT below a 1,156px working column, not disabled: a 1,366 laptop
                      never sees it and keeps the sheet. On the blank page (no toolbar yet) the ghost
                      row's own words do this job. ⚠ Outside `deskActions` on purpose — a width
                      decision and an `aria-pressed` toggle, so it can neither reach the phone's
                      drawer nor pretend to be a do-this-now row (see the list's own note). */}
                  {writing && canDock && (
                    <button type="button" className={`${styles.btnSecondary} ${styles.ppToolbarEnd}`} aria-pressed={docked}
                      data-on={docked ? 'on' : undefined} data-testid="library-toggle" onClick={() => dock(!docked)}>
                      <Library size={14} aria-hidden /> Library
                    </button>
                  )}
                </div>
              )}
              {/* The sent state (mig 303's stamp) — the last send, whoever pressed it, as a fact under
                  the toolbar: who, which audience, which channels, when. Re-sending is always allowed
                  and needs no reason (ruling H deferred "changed since you sent it"). The live page's:
                  a record shows neither the line nor the button (stage 6, R2). */}
              {/* ⚠ NOT ON A PHONE (owner, 2026-09-25 — "sending to coaches should be in the ... drawer
                  with print and save, no need for the banner then wasting space"). There ⋯ → Send to
                  staff is the one door, and the last send is the send sheet's first line — read at the
                  moment of deciding whether to send again, where it answers a question. Stage 4's
                  "Sent to … · Send again ›" row (N2) went with it; a reader who can't send loses a
                  line that told them about a notification they already had. */}
              {!isPhone && !recordMode && hasBlocks && data.sent && (
                <p className={styles.ppSentLine} data-testid="sent-to-staff">
                  {/* One span: the words flow as one sentence inside the line's flex row (its no-wrap
                      date must not become a flex item of its own and wrap alone). */}
                  <span>{sentFacts}</span>
                  {canSend && (
                    <button type="button" className={styles.ppLinkBtn} onClick={() => setSendOpen(true)}>Send again</button>
                  )}
                </p>
              )}
              {/* N4 on a phone: the scouting note's one row, under the page's own buttons. */}
              {isPhone && scoutRow}

              {/* ── THE PAIR (L5): the sheet, and beside it — docked, on a wide desktop — the library
                  panel's HOST. The editor renders the panel into it through a portal, so the page
                  owns the layout and the editor owns the one drag context over both. Undocked, the
                  host is empty and the sheet fills the column as it always did. ── */}
              <div className={`${styles.ppSheetPair}${isDocked ? ` ${styles.ppSheetPairDocked}` : ''}`}>

              {/* ── THE SHEET (stage 1, D2) — the page is a document. Its first line is when and
                  how long (D3); the goal, the folds and the timeline are the editor's. */}
              <div className={styles.ppDoc} data-room="practice-plan" data-room-state="loaded" data-record={recordMode ? 'record' : undefined}>
                {renderDocHead(recordMode)}

                {/* ── "How it went" FIRST on the record (stage 6, R2) — the record's one live field,
                    before what was planned; the live page puts the same block at the foot. ── */}
                {recordMode && renderHowItWent(true)}

                {/* ── "You're on …" (COACH_PRACTICE_WHO_RUNS_IT, ruling G) — ONLY when the reader is
                    named on this plan, decided by identity (mig 303). One support-size line under the
                    where-line: each entry is their block, or their station under its block, in
                    practice order, and a jump to that row. Never an empty strip; never on paper; the
                    LIVE page's — a record has nobody to prepare (stage 6, R2). */}
                {!recordMode && youreOn.length > 0 && (
                  <div className={styles.ppYoureOn} data-testid="youre-on">
                    <span className={styles.ppYoureOnLabel}>You&rsquo;re on</span>
                    {youreOn.map(e => (
                      <a key={e.key} href={e.href} className={styles.ppYoureOnItem}>
                        {e.time && <span className={styles.ppYoureOnTime}>{e.time}</span>}
                        {e.label}
                        {e.detail && <span className={styles.ppYoureOnDetail}> › {e.detail}</span>}
                      </a>
                    ))}
                  </div>
                )}

                {/* ⚰ THE "STARTED FROM …" BANNER IS GONE, at every width (owner, 2026-09-25, on the stage 4
                    drawing: "not necessary … takes up space and they know they can edit"). Its one job
                    was "the template won't change", and that promise is made where it matters: a plan
                    starts from a template ONE way, the "Start this plan from…" picker, whose template
                    tab says so under the choice (`COPY_SOURCES`). The plan still stores its
                    `templateId`/`templateName` (the template's "Started N plans" reads them); only
                    the line went. Do not bring back a standing banner to repeat the picker. */}

                <PracticePlanEditor
                  // Keyed per practice so the editor's own state (which block is open, the folds)
                  // resets on a same-leaf event switch BY DESIGN, not by the loading branch's
                  // accident of unmounting it (/review, 2026-09-14).
                  key={eventId}
                  plan={plan}
                  // A second gate under the editor's own (/review, 2026-09-18): the editor renders no
                  // write control in read mode, and if one is ever missed, the plan still cannot
                  // change from a record — the mutator itself is a no-op there. A save already in
                  // flight when the boundary passes is not this gate's business and still lands.
                  onChange={writing ? updatePlan : NEVER_CHANGES}
                  roster={data.roster}
                  goals={data.goals}
                  canViewFocus={data.canViewFocus}
                  attendance={data.attendance}
                  canViewAttendance={data.canViewAttendance}
                  focusManage={{ ...FOCUS_TAG_MANAGE, teamId, basePath: `/api/coaches/${orgSlug}/teams/${teamId}/focus-tags` }}
                  onFocusTagsChanged={focusTagsChanged}
                  staffManage={{ ...STAFF_TAG_MANAGE, teamId, basePath: `/api/coaches/${orgSlug}/teams/${teamId}/staff-tags` }}
                  onStaffTagsChanged={reloadStaffTags}
                  equipmentManage={{ ...EQUIPMENT_TAG_MANAGE, teamId, basePath: `/api/coaches/${orgSlug}/teams/${teamId}/equipment-tags` }}
                  onEquipmentTagsChanged={reloadEquipmentTags}
                  drills={data.drills}
                  circuits={data.circuits}
                  // Every writing hook rides on `writing` — a writer on a live practice, or one who
                  // opened Edit the plan — so a record mounts the same editor with nothing to press.
                  onCreateCircuit={writing ? createCircuit : undefined}
                  onUpdateCircuit={writing ? updateCircuit : undefined}
                  onUpdateDrill={writing ? updateDrill : undefined}
                  loadDrillReach={writing ? loadDrillReach : undefined}
                  library={writing ? { canDock, docked: isDocked, onDock: dock, panelHost, circuitsHref: practicePlansHref(base, 'circuits') } : undefined}
                  // Absent for a viewer who can't write drills, which removes "Save to my drills…"
                  // entirely rather than offering a control that only exists to refuse.
                  onCreateDrill={writing ? createDrill : undefined}
                  focusTags={focusTags}
                  onCreateFocusTag={writing ? createFocusTag : undefined}
                  staffTags={staffTags}
                  onCreateStaffTag={writing ? createStaffTag : undefined}
                  staffPeople={staffPeopleForPicker}
                  onPickStaffPerson={writing ? pickStaffPerson : undefined}
                  viewerBlockIds={mine.blockIds}
                  viewerStationIds={mine.stationIds}
                  groupingsElsewhere={writing ? groupingsElsewhere : undefined}
                  equipmentTags={equipmentTags}
                  onCreateEquipmentTag={writing ? createEquipmentTag : undefined}
                  planTagIds={planTagIds}
                  onChangePlanTags={writing ? savePlanTags : NEVER_CHANGES}
                  eventStartsAt={event?.startsAt ?? ''}
                  eventEndsAt={event?.endsAt ?? null}
                  // READ for a viewer, and for everyone on a record (stage 6, R2) — the same face,
                  // one prop.
                  readOnly={!writing}
                  /* ✎ on a block and a station (stage 1b, R3): a reader who may write edits from where they are. */
                  onEdit={canWrite && reading ? startEditing : undefined}
                  onDoneEditing={canWrite && !reading && (plan.blocks.length > 0 || isPracticeRecord) ? doneEditing : undefined}
                  goalInputId={PLAN_GOAL_INPUT_ID}
                  // ⚠ ONE control, FOUR sources (frame 05; P3 C2 added the third) — never a
                  // second door. Offered on the blank page when there is anything at all to
                  // start from, which from P3 C2 includes a past season: without that clause the
                  // coach planning the first practice of a brand-new season, with no templates
                  // yet, saw no door at all — and they are precisely who the third source exists
                  // for. The editor hides it the moment a block exists (stage 1, D5).
                  onStartFrom={
                    writing && hasStart
                      ? () => {
                          setCopyOpen(true);
                          // Land on the fullest source the coach has, in order of nearness to tonight.
                          openCopySource(
                            startableTemplates.length > 0 ? 'template'
                              : previousWithPlans.length > 0 ? 'previous'
                                : 'past',
                          );
                        }
                      : undefined
                  }
                  example={writing && !hasStart && outline ? {
                    sentence: outlineSentence(outlineLength),
                    rows: outline.map((row, i) => ({ ...row, start: outlineStarts[i] })),
                    onUse: () => addPlainBlocks(outline),
                  } : undefined}
                  onPasteList={canPaste ? () => setPasteOpen(true) : undefined}
                />

                {/* ── "How it went" (D17, frame 07) at the FOOT of the live page — ABSENT until the
                    practice has started (stage 1, D7; stage 6, R3 kept the start and deleted the
                    line that used to promise it: a page states what it has, not what it will have).
                    A SECOND, SEPARATE section under the plan, on the same principle as "Recorded
                    here" below: the plan is what you INTENDED, this is what you thought afterwards.
                    On a record the same block renders FIRST, above (stage 6, R2); during an "Edit
                    the plan" visit the page is the live editor and the block is here. The block's
                    own guardrails (about the practice, never a child; D4 untouched) are on the
                    component. */}
                {!recordMode && started && renderHowItWent(false)}
              </div>
              {isDocked && <div ref={setPanelHost} className={styles.ppLibraryHost} />}
              </div>
            </>
          )}

          {/* ── "Recorded here" (§10.2) ──
              A SECOND, SEPARATE section beside the plan, deliberately: the plan is what you
              INTENDED; this is what actually got measured. It is the one thing on this screen
              allowed to say something happened, and it earns that because a coach typed real
              numbers into it. That is why it is kept apart from the plan rather than folded in. */}
          {data.sessions.length > 0 && (
            <div className={styles.ppRecorded}>
              <h2 className={styles.ppRecordedTitle}><Ruler size={15} aria-hidden /> Recorded here</h2>
              <p className={styles.formHint}>Evaluation sessions recorded at this practice — a session here takes the practice’s date.</p>
              <ul className={styles.ppRecordedList}>
                {data.sessions.map(session => {
                  const label = `${formatInOrgZone(`${session.sessionDate}T12:00:00Z`, { month: 'short', day: 'numeric', year: 'numeric' })}${session.note ? ` — ${session.note}` : ''}`;
                  // A session's page opens with the Development grant only (stage 0, D5): the
                  // link is offered to a coach who holds it; everyone else reads the line.
                  return (
                    <li key={session.id}>
                      {canOpenSessions ? <Link href={`${base}/development/sessions/${session.id}`}>{label}</Link> : label}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* The autosave word, a transient pill at the window's foot (owner 2026-09-20, revising that
          morning's title-row home — the title row is pinned nowhere, so the word scrolled away with
          the sheet's head). It appears on an edit, says "Saved" and fades; only an error stays. The
          PLAN's word: on a record nothing about the plan saves (the recap has its own line under
          its box), so the pill is the live face's (stage 6).
          ⚠⚠ NOT GATED ON `writing` (/review, 2026-09-24). Stage 1b made "Done editing" a thing a
          writer can press, but the autosave runs on regardless — an edit made a breath before the
          press still saves ~0.9s later. Gated on `writing`, the pill unmounted on the press, and a
          save that then FAILED said nothing anywhere: the autosave stops after a failure, `dirty`
          stays true, and the coach, now reading, could leave with the edit unsaved. So on a live
          plan the pill is always mounted for a writer (absent at rest, as ever); on a record it
          stays once this visit has edited the plan (so its last save can say "Saved", or fail out
          loud) — never for a recap-only visit, whose word is under its own box. */}
      {canWrite && (!recordMode || editedThisVisit || dirty || saving) && !loading && !loadError && (
        <SaveStatusPill saving={saving} dirty={dirty} error={saveError} onRetry={handleSave} />
      )}

      {pasteOpen && canPaste && event && (
        <PasteListWindow plan={dropUntouchedBlocks(plan)} startsAt={event.startsAt} endsAt={event.endsAt ?? null}
          onAdd={addPlainBlocks} onClose={() => setPasteOpen(false)} />
      )}

      {/* ── "Start this plan from…" — ONE picker, FOUR sources (frame 05; P3 C2; the outline 2026-12-30) ──
          The "another practice" half is slice 1a's control, widened rather than joined by a
          rival door: a coach reaching for last Tuesday and a coach reaching for their standard
          Tuesday are answering the same question, and two buttons would make them choose a
          filing system before they could answer it. "A past season" arrives on exactly that
          argument — a coach reaching for last October is asking the same question again, and
          before C2 the only answer was to import the practice into the template library first
          (five steps, and a library permanently grown to reuse one night). */}
      {/* ⚖ THE ONE WINDOW, A LIST PICKER (One Window 2d, call B9): a form that fills a phone; a tap outside does
          nothing, Escape and Back close it. It never asks — a pick writes, and a tab or a search is not typing. */}
      {copyOpen && (
      <QuestionShell open onClose={() => setCopyOpen(false)} wide ariaLabel="Start this plan from" title="Start this plan from…"
        footer={copySource === 'outline' && outline
          ? <button type="button" className={styles.btnPrimary} onClick={() => addPlainBlocks(outline)}>Use this outline</button>
          : undefined}>
            {/* The first three tabs are always offered; a source with nothing in it says so inside
                rather than vanishing, so the routes stay learnable. An outline is absent only for a practice too short for one. ⚠ "A past season" is offered
                even when this team has none — its empty state is the sentence that teaches a
                first-year coach the feature exists for next autumn. */}
            <div className={styles.ppSourceTabs} role="tablist" aria-label="Where to start from">
              {COPY_SOURCES.filter(s => s.id !== 'outline' || outline).map(s => (
                <button key={s.id} type="button" role="tab" className={styles.ppSourceTab}
                  aria-selected={copySource === s.id}
                  data-on={copySource === s.id ? 'on' : undefined}
                  onClick={() => openCopySource(s.id)}>
                  {s.label}
                </button>
              ))}
            </div>

            <p className={styles.formHint} style={{ padding: '0.5rem 0' }}>
              {source?.hint}
            </p>

            {source?.search && (
              <input className={styles.input} enterKeyHint="search" value={copyQuery} onChange={e => setCopyQuery(e.target.value)}
                placeholder={`Search ${source.search}…`} aria-label={`Search ${source.search}`} />
            )}

            {/* ⚠ The branch dispatch lives in `renderPickList`, one early return per source, never a ternary chain here. */}
            <div className={styles.ppPickList}>{renderPickList()}</div>
      </QuestionShell>
      )}

      {/* ── "Send to staff" — exactly ONE question: who (and whether your email goes with it) ── */}
      {sendOpen && data && event && (
        <PracticeSendSheet
          teamId={teamId}
          people={staffPeople}
          staffTags={staffTags}
          plan={plan}
          viewerUserId={data.viewerUserId ?? ''}
          lastSent={sentFacts}
          message={{
            dayLabel: practiceDayLabel(event.startsAt, nowMs, { weekday: fmtWeekday, shortDate: fmtShortDate }),
            startLabel: fmtTime(event.startsAt),
            arriveLabel: event.arrivalTime ? formatStoredClock(event.arrivalTime) : null,
          }}
          onSend={sendToStaff}
          onClose={() => setSendOpen(false)}
        />
      )}

      {/* ── "Save as template…" (frame 04) — exactly ONE question: the name ── */}
      {saveTemplateOpen && (
        <SaveAsTemplateDialog
          defaultName={event?.name ?? ''}
          templates={data?.templates ?? []}
          after={`${templateShapeLabel(plan)}${tagNamesLine(planTagIds, focusTags)} — this practice`}
          onSave={saveTemplate}
          onClose={() => setSaveTemplateOpen(false)}
        />
      )}
    </div>
  );
}

/** " · Hitting, Bunting" — tag names after a shape line, or nothing when there are none. */
function tagNamesLine(ids: readonly string[], vocabulary: readonly { id: string; name: string }[]): string {
  const names = tagNamesById(ids, vocabulary);
  return names.length ? ` · ${names.join(', ')}` : '';
}

/**
 * "Save as template…" — one optional question, mirroring "Save to my drills…" from Phase 2.
 *
 * ⚠ **An empty name is REJECTED here and never in the plan editor**, and that asymmetry is
 * deliberate: this is an explicit submit, so a nameless template is a mistake worth reporting.
 * The autosaving editor never discards a row for being empty, because a coach pressed "Add" and is
 * mid-typing. Same codebase, opposite rules — the distinguishing fact is whether a human pressed
 * a button.
 *
 * ⚖ **THE NAME DECIDES** (save-over D1, 2026-10-02 — the lineup builder's window, applied). A name
 * the team already has turns Save into "Replace “X”…", and the team's templates are listed under
 * the field, newest first; tapping one goes straight to the question. The question is a second view
 * INSIDE this window (`SaveOverQuestion`), never a pop-up, with its own Back step.
 *
 * ⚠ At MODULE level, never inside the page's render body: a component declared in a render body is
 * a new type on every render, so React remounts its subtree and this form would lose focus on
 * every keystroke.
 */
function SaveAsTemplateDialog({
  defaultName, templates, after, onSave, onClose,
}: {
  defaultName: string;
  templates: PlanTemplateOption[];
  /** This practice as the template would hold it — the question's After line. */
  after: string;
  onSave: (name: string, replace: PlanTemplateOption | null) => Promise<{ ok: boolean; error?: string }>;
  onClose: () => void;
}) {
  const [name, setName] = useState(defaultName);
  const [replacing, setReplacing] = useState<PlanTemplateOption | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  /* ⚖ THE ONE WINDOW (One Window 2d, call B3 — it asks as it moves), busy-gated: Escape closes, never mid-save; the
     name field's own autoFocus keeps the cursor. "Replace “X”?" is a LEVEL (`onBack` + `backLabel`): the head's
     "‹ Save as template" at a desk, the phone's ← and its Back gesture go up to the name — the window's own Back step,
     which stood here as a `useBackStep` of its own. */
  const backToName = () => { setReplacing(null); setError(''); };
  /* ⚠ ASKS ONLY ONCE THE NAME MOVED OFF ITS PRE-FILL (B3): the practice's own name is not typed words, so a coach who
     opened this and thought better of it closes it at once. (Tapping a template to replace sets its name: that is a
     choice made, and asks.) */
  const dirty = name.trim() !== defaultName.trim();

  const match = libraryNameMatch(templates, name);
  const atLimit = !match && templates.length >= MAX_TEMPLATES_PER_TEAM;
  const newestFirst = [...templates].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const savedOn = (t: PlanTemplateOption) => (t.updatedAt ? ` · saved ${formatInOrgZone(t.updatedAt, { month: 'short', day: 'numeric' })}` : '');
  const describe = (t: PlanTemplateOption) => `${templateShapeLabel(t.plan)}${tagNamesLine(t.tags.map(x => x.id), t.tags)}${savedOn(t)}`;

  async function run(replace: PlanTemplateOption | null) {
    if (busy || (!replace && !name.trim())) return;
    setBusy(true); setError('');
    const result = await onSave(replace ? replace.name : name.trim(), replace);
    setBusy(false);
    if (!result.ok) { setError(result.error ?? 'Could not save that template.'); return; }
    onClose();
  }
  function submit() {
    if (match) { setError(''); setReplacing(match); return; }
    if (!atLimit) void run(null);
  }

  return (
    <QuestionShell open onClose={onClose} dirty={dirty} busy={busy}
      onBack={replacing ? backToName : undefined} backLabel="Save as template" levelKey={replacing ? 'replace' : 'name'}
      ariaLabel="Save as template" title={replacing ? `Replace “${replacing.name}”?` : 'Save as template'}
      footer={replacing ? (
        <SaveOverFootAnswers confirmLabel="Replace template" busyLabel="Replacing…" busy={busy}
          onConfirm={() => void run(replacing)} onBack={backToName} />
      ) : (
        <>
          <QuestionCancel className={styles.btnGhost} />
          {match ? (
            <button type="submit" form="save-as-template" className={styles.btnDanger}>Replace “{match.name}”…</button>
          ) : (
            <button type="submit" form="save-as-template" className={styles.btnPrimary} disabled={busy || !name.trim() || atLimit}>
              {busy ? 'Saving…' : 'Save template'}
            </button>
          )}
        </>
      )}>
        {replacing ? (
          <div className={styles.ppDrillWrite}>
            {/* The window titles this level with the question ("Replace “X”?"), so the body opens on its sub line. */}
            <SaveOverQuestion
              sub="Its blocks, stations, timings, what it’s about and its tags become this practice’s."
              now={describe(replacing)} after={after}>
              <p className={styles.formHint}>Practices already started from it keep theirs.</p>
            </SaveOverQuestion>
            <QuestionReason className={styles.errorText}>{error}</QuestionReason>
          </div>
        ) : (
          <form id="save-as-template" className={styles.ppDrillWrite} onSubmit={e => { e.preventDefault(); submit(); }}>
            <label className={styles.ppField}>
              <span className={styles.ppFieldLabel}>Name</span>
              <input className={styles.input} value={name} maxLength={MAX_TEMPLATE_NAME_LEN} autoFocus
                placeholder="What would you call this practice?"
                onChange={e => { setName(e.target.value); setError(''); }} />
            </label>
            {match && <SaveOverMatchLine>You already have a template called this. Saving replaces it.</SaveOverMatchLine>}
            {atLimit && <SaveOverMatchLine>{libraryLimitLine(MAX_TEMPLATES_PER_TEAM, 'templates', 'Replace', 'Templates')}</SaveOverMatchLine>}

            {/* ⚠ Says what does NOT happen, on purpose. A coach saving a template mid-plan needs to
                know this practice is untouched and that later edits won't leak either way. */}
            <p className={styles.formHint}>
              Saves the blocks, stations, timings and what this practice is about, as they are now.{' '}
              <strong>It does not change this practice</strong>, and editing this plan later
              won&apos;t change the template. Players and staff aren&apos;t saved — the practice
              supplies those. You can change the template&apos;s name and tags on the Templates tab.
            </p>

            {/* Why the save was refused, beside its button in the foot (One Window 2b). */}
            <QuestionReason className={styles.errorText}>{error}</QuestionReason>

            {newestFirst.length > 0 && (
              <SaveOverList label="Your templates · tap one to replace it">
                <CoachRowList inset label="Your templates">
                  {newestFirst.map(t => (
                    <CoachRow key={t.id} as="button" title={t.name} door="chevron" caption={describe(t)}
                      onClick={() => { setName(t.name); setError(''); setReplacing(t); }} />
                  ))}
                </CoachRowList>
              </SaveOverList>
            )}
          </form>
        )}
    </QuestionShell>
  );
}
