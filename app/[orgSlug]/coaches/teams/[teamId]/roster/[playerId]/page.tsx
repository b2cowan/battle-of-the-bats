'use client';
import { use, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import DateInput from '@/components/shared/DateInput';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { parseDevelopmentAddress, returnLabel } from '@/lib/development-address';
import { Users, Check, ChevronDown, ChevronRight, Pencil } from 'lucide-react';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { useIsPhoneNav } from '@/lib/hooks/useIsPhoneNav';
import { formatStoredDate } from '@/lib/timezone';
import CoachPlayerSwitchSheet, { type RosterSheetPlayer } from '@/components/coaches/CoachPlayerSwitchSheet';
import CoachPlayerSwitchMenu from '@/components/coaches/CoachPlayerSwitchMenu';
import { CoachFigureRows, CoachFigureRow } from '@/components/coaches/CoachFigureRows';
import { useCoaches, useCoachSeasonPage } from '@/lib/coaches-context';
import CoachPageHeader from '@/components/coaches/CoachPageHeader';
import CoachPageSection from '@/components/coaches/CoachPageSection';
import CoachScrollX from '@/components/coaches/CoachScrollX';
import HubTabBar from '@/components/shared/HubTabBar';
import KitDialog from '@/components/shared/KitDialog';
import PlayerDocumentsSection from '@/components/coaches/PlayerDocumentsSection';
import { healthAskTitle, healthAskLine } from '@/lib/document-state';
import PlayerGuardiansCard from '@/components/coaches/PlayerGuardiansCard';
import PlayerDevelopmentSection from '@/components/coaches/PlayerDevelopmentSection';
import PlayerNotesTab from '@/components/coaches/PlayerNotesTab';
import { awardTypeLabel } from '@/lib/rep-award-occasion';
import { canManageAwards, canViewDevelopmentGoals, canViewMeasurables, canViewPlayerDocuments, canManagePlayerDocuments } from '@/lib/coach-capabilities';
import PositionProfileEditor, { type PositionProfileValue } from '@/components/coaches/PositionProfileEditor';
import UnsavedChangesGuard from '@/components/coaches/UnsavedChangesGuard';
import SaveStatusPill from '@/components/coaches/SaveStatusPill';
import { useRecordAutosave } from '@/components/coaches/useRecordAutosave';
import { useConfirm } from '@/components/coaches/ConfirmProvider';
import { getSportPack, DEFAULT_SPORT } from '@/lib/sports';
import { playerPositionPrefs, pitcherSummary } from '@/lib/lineup-profile';
import { cleanNamePart, playerName, telHref } from '@/lib/coach-roster-name';
import { formatShortDate, formatShortInstant } from '@/lib/measurable-format';
import {
  BATS_OPTIONS, THROWS_OPTIONS, JERSEY_SIZE_OPTIONS,
  BATS_LABELS, THROWS_LABELS, JERSEY_SIZE_LABELS,
} from '@/lib/rep-roster-options';
import { moneySectionHref } from '@/lib/coach-money-links';
import { insightsSectionHref } from '@/lib/coach-insights-links';
import { formatMoney } from '@/lib/coach-register';
import { PLAYER_TABS, DEFAULT_PLAYER_TAB, playerTabHref, resolvePlayerTab, type PlayerTab } from '@/lib/coach-player-tabs';
import LoadingState from '@/components/shared/LoadingState';
import styles from '../../../../coaches.module.css';
import type { RepRosterPlayer } from '@/lib/types';
import type { CoachCapabilities } from '@/lib/coach-capabilities';
import type { RepPlayerAttendanceSummary, RepPlayerDuesSummary, RepPlayerAwardsSummary } from '@/lib/db';
import type { FairPlayRow } from '@/lib/lineup-season-analytics';
import PhoneInput from '@/components/shared/PhoneInput';
import { SHARE_PICTURES_WORDS } from '@/lib/award-share-picture';
import { displayPhone } from '@/lib/phone-format';

const ATTN_CHIP: Record<string, string> = {
  attending: styles.badgeActive,
  late:      styles.badgeCompleted,
  absent:    styles.badgeOverdue,
  unknown:   styles.badgeDraft,
};
const ATTN_LABEL: Record<string, string> = {
  attending: 'Present', late: 'Late', absent: 'Absent', unknown: '—',
  // A Maybe still standing reads as Not marked in the record (One attendance record, ruling 2).
  maybe: '—',
};

/** A stored option's label, or the raw value when the option list has moved on; '' when unset. */
const optLabel = (labels: Record<string, string>, v: string | null | undefined) => (v ? labels[v] ?? v : '');

/* ⚠ FIVE TABS, WITH AN ADDRESS (owner rulings 2026-09-13 — roster + player page review, hub
   R2-1..3, F09, F13, F19, F20). The August rework (three `useState` tabs, folds inside each) got the
   shape right and left the seams: a tab is already a grouping, and a fold inside one hid the thing
   the tab was opened for; Details was ONE accordion with nothing to fold against; Development was
   outgrowing a card on a summary tab; the tabs had no URL, so a reload lost the tab and a link from
   the roster could not name one.
   Now: Details (the record — lands first) · This season (the facts: attendance, playing time,
   awards, dues) · Skills & goals (the judgement, named for the sidebar item) · Notes (everything
   written about the player, read in one place) · Family & paperwork (who to call). Each tab is a
   flat page of sections; `?tab=` names the tab on the portal's shared tab bar; `?section=` still
   scrolls-and-flashes within it. The tab table itself lives in `lib/coach-player-tabs.ts` so the
   roster's prompts and a unit test read the same one.
   ⚖ THE TABS ARE AT THE TOP AND THE SUMMARY IS ON DETAILS (navigation Phase 5b, owner 2026-11-12 —
   reversing hub F10's "the glance card is the index on every tab" and Phase 4b R5's "its tabs sit under
   its summary and dock once scrolled past", on purpose). Since Phase 4 the strip names the player, so
   the page's own top row held only the Switch player dropdown and the tabs sat ~300px below every other
   tabbed room. Now the tabs sit in the band from rest at every width (`HubTabBar band`; the address
   reserves it, `coachBandAt`), the player's name ▾ in the top chrome is the switcher, and the summary
   shows on Details only — F10's reason survives because Details is the landing tab, so the mid-season
   answer is still the first thing a coach sees. */

/** Which tabs need a capability: Skills & goals needs goals or measurables; Notes needs Internal
 *  notes. A tab not listed here is every coach's. */
const TAB_GATE: Partial<Record<PlayerTab, (caps: CoachCapabilities) => boolean>> = {
  skills: caps => canViewDevelopmentGoals(caps) || canViewMeasurables(caps),
  notes:  caps => canViewDevelopmentGoals(caps),
};

interface EditForm {
  playerFirstName: string; playerLastName: string;
  playerDateOfBirth: string; playerNumber: string;
  positions: PositionProfileValue;
  pitcher: { isPitcher: boolean; rank: number; maxInnings: string }; // maxInnings '' = no cap
  aSquad: boolean; // P4: gold-medal starter — protected from the bench in competitive games
  guardianFirstName: string; guardianLastName: string;
  guardianEmail: string; guardianPhone: string;
  notes: string;
  medicalNotes: string; emergencyContactName: string; emergencyContactPhone: string;
  bats: string; throws: string; jerseySize: string;
  /** L4 (mig 620): "Leave out of share pictures" — in the Safety section. */
  leaveOutOfSharePictures: boolean;
}

/** This player's row of the season's playing-time roll-up, plus the season's lineup count. */
interface PlayingTime {
  fieldInnings: number; benchInnings: number; games: number; gamesWithLineup: number;
}


function playerToForm(p: RepRosterPlayer, pitcherPos: string | null): EditForm {
  return {
    playerFirstName:   cleanNamePart(p.playerFirstName),
    playerLastName:    cleanNamePart(p.playerLastName),
    playerDateOfBirth: p.playerDateOfBirth ?? '',
    playerNumber:      cleanNamePart(p.playerNumber),
    positions:         (() => { const prefs = playerPositionPrefs(p, pitcherPos); return { best: prefs.preferred, never: prefs.never }; })(),
    pitcher:           (() => { const pit = p.lineupProfile?.pitcher; return { isPitcher: !!pit, rank: pit?.rank ?? 1, maxInnings: pit?.maxInnings != null ? String(pit.maxInnings) : '' }; })(),
    aSquad:            p.lineupProfile?.aSquad ?? false,
    guardianFirstName: cleanNamePart(p.guardianFirstName),
    guardianLastName:  cleanNamePart(p.guardianLastName),
    guardianEmail:     cleanNamePart(p.guardianEmail),
    guardianPhone:     cleanNamePart(p.guardianPhone),
    notes:             cleanNamePart(p.notes),
    medicalNotes:          cleanNamePart(p.medicalNotes),
    emergencyContactName:  cleanNamePart(p.emergencyContactName),
    emergencyContactPhone: cleanNamePart(p.emergencyContactPhone),
    bats:        p.bats ?? '',
    throws:      p.throws ?? '',
    jerseySize:  p.jerseySize ?? '',
    leaveOutOfSharePictures: p.leaveOutOfSharePictures,
  };
}

/** The PATCH body — the form as the server will store it (trimmed, blanks as null). It is also the
 *  autosave's signature, so a trailing space typed mid-word is not a change worth a save. */
function formToPayload(form: EditForm, pitcherPos: string | null) {
  return {
    playerFirstName:    form.playerFirstName.trim(),
    playerLastName:     form.playerLastName.trim() || null,
    playerDateOfBirth:  form.playerDateOfBirth || null,
    playerNumber:       form.playerNumber.trim() || null,
    // Best/Never picker + Pitching section: the server derives primary/secondary + the stored profile.
    lineupProfile: {
      preferred: form.positions.best,
      never: form.positions.never,
      pitcher: pitcherPos && form.pitcher.isPitcher
        ? { rank: form.pitcher.rank, maxInnings: form.pitcher.maxInnings.trim() === '' ? null : Number(form.pitcher.maxInnings) }
        : null,
      aSquad: form.aSquad,
    },
    guardianFirstName:  form.guardianFirstName.trim() || null,
    guardianLastName:   form.guardianLastName.trim() || null,
    guardianEmail:      form.guardianEmail.trim() || null,
    guardianPhone:      form.guardianPhone.trim() || null,
    notes:              form.notes.trim() || null,
    medicalNotes:          form.medicalNotes.trim() || null,
    emergencyContactName:  form.emergencyContactName.trim() || null,
    emergencyContactPhone: form.emergencyContactPhone.trim() || null,
    bats:        form.bats || null,
    throws:      form.throws || null,
    jerseySize:  form.jerseySize || null,
    leaveOutOfSharePictures: form.leaveOutOfSharePictures,
  };
}
/** One field as it would be stored — what "has this section changed?" compares. */
const storedValue = (v: unknown) => (typeof v === 'string' ? v.trim() : JSON.stringify(v));

function ageFromDob(dob: string | null | undefined): number | null {
  if (!dob) return null;
  // Parse the YYYY-MM-DD as a LOCAL date — `new Date('2017-01-02')` is UTC midnight,
  // which shifts the day (and the birthday) back one in western-hemisphere timezones.
  const [y, m, d] = dob.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  const birth = new Date(y, m - 1, d);
  if (isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const mm = now.getMonth() - birth.getMonth();
  if (mm < 0 || (mm === 0 && now.getDate() < birth.getDate())) age--;
  return age >= 0 && age < 130 ? age : null;
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

/**
 * One label / value row of the record (hub F16). Since stage 5 (2026-09-23) this is the face a HEAD
 * COACH lands on at ≤640 too, not only a coach without roster-write — one face, widened.
 *
 * `href` makes the VALUE the tap target (stage 5 · F4: a phone number on a record row is a `tel:`
 * link, where inside a text box it was text to long-press and copy). Pass it only where the value
 * should be a door — the page passes it on a phone; above 640 the section keeps its "Email guardian ·
 * Call or text" foot line exactly as before. Never on a kept-back or empty value.
 */
function RecordRow({ label, value, kept, href }: { label: string; value: string | null | undefined; kept?: boolean; href?: string }) {
  const v = (value ?? '').trim();
  const shown = kept ? 'Kept to the head coach' : v || '—';
  return (
    <>
      <dt>{label}</dt>
      <dd data-empty={shown === v ? undefined : ''}>
        {href && shown === v ? (
          <a className={styles.recordLink} href={href}>
            {/* An email too long for its lane breaks after the @, never mid-word ("example.c / om"). */}
            {v.includes('@') ? <>{v.slice(0, v.indexOf('@') + 1)}<wbr />{v.slice(v.indexOf('@') + 1)}</> : v}<ChevronRight size={14} aria-hidden className={styles.recordLinkChevron} />
          </a>
        ) : shown}
      </dd>
    </>
  );
}

/** A section's figures as ONE LINE on a phone (F5, owner ruling 2026-09-24) — the bold number, its
 *  word after it, no boxes. What the section's header already says is never repeated here. */
function FigureLine({ figures }: { figures: { value: string | number; label: string }[] }) {
  return (
    <p className={styles.figLine}>
      {figures.map(f => (
        <span key={f.label} className={styles.figItem}><b>{f.value}</b> {f.label}</span>
      ))}
    </p>
  );
}

/* ⚠ EDIT IS A VISIT, AND IT LIVES ON THE SECTION (phone re-evaluation stage 5 · F1/F4, owner ruling
   2026-09-23). At ≤640 Details and Family & paperwork land as the RECORD; each writable section
   carries its own Edit in the section head. A page-level Edit could not say what it edits — the page
   has five tabs, two of them hold forms, and Family has two writable sections beside an upload list.
   The practice record's rule, unchanged: never stored, never in the URL, false on every load; focus
   is moved by hand to the section's first writable field. Desktop and 641–768 keep the form. */
type EditSection = 'player' | 'guardian' | 'safety';
/** The form fields each section owns — the answer to "does THIS section have unsaved changes?". */
const SECTION_FIELDS: Record<EditSection, (keyof EditForm)[]> = {
  player: ['playerFirstName', 'playerLastName', 'playerDateOfBirth', 'playerNumber', 'positions', 'pitcher', 'aSquad', 'bats', 'throws', 'jerseySize'],
  guardian: ['guardianFirstName', 'guardianLastName', 'guardianEmail', 'guardianPhone'],
  safety: ['medicalNotes', 'emergencyContactName', 'emergencyContactPhone', 'leaveOutOfSharePictures'],
};
/** Where focus lands when a section opens for editing — its first writable field's id. */
const SECTION_FIRST_FIELD: Record<EditSection, string> = { player: 'pfn', guardian: 'gfn', safety: 'medical' };
const SECTION_TITLE: Record<EditSection, string> = { player: 'Player', guardian: 'Guardian contact', safety: 'Safety' };

/** "Best 2B, SS · Never C" — both halves, because Never is a hard block in every lineup mode and the
 *  record used to print Best and silently drop it (stage 5). '' when neither is set. */
function positionsLine(best: string[], never: string[]): string {
  return [best.length ? `Best ${best.join(', ')}` : '', never.length ? `Never ${never.join(', ')}` : '']
    .filter(Boolean).join(' · ');
}

export default function PlayerDetailPage({
  params,
}: {
  params: Promise<{ orgSlug: string; teamId: string; playerId: string }>;
}) {
  const { orgSlug, teamId, playerId } = use(params);
  const router = useRouter();
  const { assignments, loading: assignmentsLoading } = useCoaches();
  // Which SEASON is on screen — the team's LIVE one, always. `page.capabilities` are that
  // season's. ⚠ `page.canWrite()` is GONE (2026-08-18): it folded read-only into every write
  // flag, and a closed season no longer renders this screen at all.
  const page = useCoachSeasonPage(orgSlug, teamId);
  const assignment = assignments.find(a => a.teamId === teamId);
  // Positions/pitching vocabulary comes from this team's sport (falls back to the default until the
  // assignment loads). The picker offers the assignable FIELD positions (not the OF catch-all / DH).
  const sportPack = getSportPack(assignment?.teamSport ?? DEFAULT_SPORT);
  const pitcherPos = sportPack.pitcherPosition; // e.g. 'P'; null when the sport has no mound

  const [player, setPlayer] = useState<RepRosterPlayer | null>(null);
  const [form, setForm] = useState<EditForm | null>(null);
  const confirm = useConfirm();
  const [attendance, setAttendance] = useState<RepPlayerAttendanceSummary | null>(null);
  const [dues, setDues] = useState<RepPlayerDuesSummary | null>(null);
  const [awards, setAwards] = useState<RepPlayerAwardsSummary | null>(null);
  /** The once-a-season "Still right for the {season}?" (Club Tier Stage 14 S4) — the server decides when to ask. */
  const [healthCheck, setHealthCheck] = useState<{ ask: boolean; lastCheckedSeasonName: string | null; seasonName: string } | null>(null);
  const [confirmingHealth, setConfirmingHealth] = useState(false);
  /** "With the Lynx 2026 · 2027" — this team's seasons only, shown for a returning child (Club Tier Stage 14 S5). */
  const [withTeam, setWithTeam] = useState<string | null>(null);
  const [healthError, setHealthError] = useState('');
  const [playingTime, setPlayingTime] = useState<PlayingTime | null>(null);
  /** The roster, for the player switcher (the computer's list, the phone's sheet) — the coach's own
   *  order, active players only. */
  const [roster, setRoster] = useState<RosterSheetPlayer[]>([]);
  const [fetching, setFetching] = useState(true);
  const [togglingStatus, setTogglingStatus] = useState(false);

  const [feedbackMsg, setFeedbackMsg] = useState('');

  function showFeedback(_type: 'success' | 'danger', msg: string) {
    setFeedbackMsg(msg);
  }

  /* ⚠ THE RECORD AUTOSAVES (owner ruling 2026-09-24, mid-§228 walk: "why don't we auto save on
     these forms like we do in other areas?"). The Save/Discard bar it replaces was inherited from
     the page's first form and never weighed; the portal's line is now CREATING asks for a Save,
     EDITING what exists saves as you go — the practice plan, the lineup builder, the library
     rooms. The shared library-room hook: ~0.9s after the last change, stop after a failure, the
     pill says which. Discard is gone with the bar — a wrong edit is changed back, as on a plan.
     The write updates the SAVED player only, never the form, so a coach typing while a save is in
     flight keeps every keystroke (the hook keeps the record dirty for the next pass). */
  // The body IS the signature — the form as it will be stored — so the write depends on strings only.
  const sig = form ? JSON.stringify(formToPayload(form, pitcherPos)) : '';
  /* ⚖ THE SAFETY MARK IS SENT ONLY WHEN THE COACH CHANGED IT (/review of Stage 4, 2026-12-09). The page autosaves the
     whole form, so a tab that loaded before the mark was set would re-send "false" with an edit to a jersey number and
     silently switch off a control that exists for a child who must not be locatable; and a database without mig 620 could
     not save ANY player edit. The tick stays in `sig` (so the autosave still knows the form changed); it leaves the BODY
     whenever it still equals what this page last loaded or saved. */
  const storedMark = player ? player.leaveOutOfSharePictures : null;
  const write = useCallback(async (signal: AbortSignal) => {
    if (!sig) return;
    const body = JSON.parse(sig) as Record<string, unknown>;
    if (storedMark !== null && body.leaveOutOfSharePictures === storedMark) delete body.leaveOutOfSharePictures;
    const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/roster/${playerId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? 'Could not save this player.');
    setPlayer(data.player);
    /* ⚠ THE SERVER CAN STORE SOMETHING OTHER THAN WHAT WAS TYPED (/review, 2026-09-24): the
       innings cap is rounded and floored at 1, so "0" saves as 1 and "2.5" as 3. Left alone, the
       form would keep showing "0" beside a saved 1 — and on a phone that section could never close,
       since it reads as holding unsaved work for ever. So when nothing was typed while the save was
       out, each field whose STORED value differs takes the server's; a field that differs only by
       trimming (a trailing space mid-word) is left exactly as the coach has it. */
    // Changing a Safety value IS this season's check (the server stamps it); the question goes.
    if (data.player?.healthConfirmedAt) setHealthCheck(h => (h ? { ...h, ask: false } : h));
    const saved = playerToForm(data.player, pitcherPos);
    setForm(f => {
      if (!f || JSON.stringify(formToPayload(f, pitcherPos)) !== sig) return f;
      let next = f;
      for (const k of Object.keys(saved) as (keyof EditForm)[]) {
        if (storedValue(f[k]) !== storedValue(saved[k])) next = { ...next, [k]: saved[k] };
      }
      return next;
    });
  }, [sig, orgSlug, teamId, playerId, pitcherPos, storedMark]);
  const { saving, dirty, saveError, touch, settle, handleSave } = useRecordAutosave({
    enabled: !!page.capabilities?.rosterWrite,
    loading: fetching, write,
    sig,
    // The server keeps the old first name when none is sent, but an EMPTY one it would store — so a
    // cleared name is held, not saved, while the coach types the new one.
    blocked: form && !form.playerFirstName.trim() ? 'Give the player a first name to save.' : null,
    failText: 'Could not save this player.',
  });
  /** Every field's onChange — change the form and mark the record for the next save. */
  const edit = (fn: (f: EditForm) => EditForm) => { setForm(f => (f ? fn(f) : f)); touch(); };

  const load = useCallback(async () => {
    setFetching(true);
    try {
      const res = await fetch(
        `/api/coaches/${orgSlug}/teams/${teamId}/roster/${playerId}`,
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to load player');
      setPlayer(data.player);
      setForm(playerToForm(data.player, pitcherPos));
      setAttendance(data.attendance ?? null);
      setDues(data.dues ?? null);
      setAwards(data.awards ?? null);
      setHealthCheck(data.healthCheck ?? null);
      setWithTeam(data.withTeam ?? null);
      setRoster(data.roster ?? []);
      settle();
    } catch (e: unknown) {
      showFeedback('danger', errorMessage(e, 'Failed to load.'));
    } finally {
      setFetching(false);
    }
  }, [orgSlug, teamId, playerId, pitcherPos, settle]);

  useEffect(() => { if (!assignmentsLoading) void Promise.resolve().then(load); }, [assignmentsLoading, load]);

  const searchParams = useSearchParams();
  const caps = assignment?.capabilities ?? null;
  const tab: PlayerTab = (() => {
    const requested = resolvePlayerTab(searchParams);
    const gate = TAB_GATE[requested];
    return !gate || (caps && gate(caps)) ? requested : DEFAULT_PLAYER_TAB;
  })();

  /* Playing time (hub Q9) is a whole-season lineup roll-up the landing tab never shows, so it is
     asked for only when This season is open — from the `lineup-analytics` route the Overview and
     the Insights report already read (one composition, `lib/team-season-analytics`), gated on
     lineups like both of them. Fail-quiet: without it the tab simply has no Playing time section. */
  useEffect(() => {
    if (assignmentsLoading || tab !== 'season' || !caps?.lineups) return;
    let cancelled = false;
    fetch(`/api/coaches/${orgSlug}/teams/${teamId}/lineup-analytics`)
      .then(r => (r.ok ? r.json() : null))
      .then(json => {
        if (cancelled || !json?.analytics) return;
        const row = (json.analytics.fairPlay as FairPlayRow[]).find(r => r.playerId === playerId);
        setPlayingTime({
          fieldInnings: row?.fieldInnings ?? 0, benchInnings: row?.benchInnings ?? 0, games: row?.games ?? 0,
          gamesWithLineup: json.analytics.gamesWithLineup ?? 0,
        });
      })
      .catch(() => { /* no section */ });
    return () => { cancelled = true; };
  }, [assignmentsLoading, tab, caps?.lineups, orgSlug, teamId, playerId]);

  // Compare against the cleaned baseline (playerToForm) — not the raw player — so a
  // legacy literal "null"/"undefined" value doesn't show a phantom "unsaved changes" on load; and
  // compare as STORED, so a trailing space the save trimmed is not a change still waiting.
  const baseline = player ? playerToForm(player, pitcherPos) : null;
  const sectionDirty = (s: EditSection) =>
    !!(baseline && form && SECTION_FIELDS[s].some(k => storedValue(form[k]) !== storedValue(baseline[k])));

  /* ≤640 — the CONTENT breakpoint, read live (`useIsPhone`). The page renders only after its own
     client fetch, so the first frame a coach sees already has the real answer; nothing here renders
     on the server. The record/form choice is a STRUCTURE decision (different DOM, different tab
     order), which is why it is JS rather than a stylesheet toggle. */
  const isPhone = useIsPhone();
  /* Which sections are open for editing — THIS VISIT ONLY (see EditSection above). Keyed to the
     player so a switch never carries an open form across to the next child, whether or not the
     page remounts. */
  const [editing, setEditing] = useState<{ playerId: string; sections: EditSection[] } | null>(null);
  /* ⚠ A SECTION HOLDING UNSAVED WORK IS OPEN, whether or not its Edit was pressed (/review,
     2026-09-23). Otherwise a coach who typed on a wider window and then crossed 640 — a tablet's
     split view, a foldable, a rotated phone — saw every section flip to the record: the SAVED
     values, under a bar still saying "Unsaved changes", with the work nowhere on screen (and the
     glance chip, which reads the form, disagreeing with the record beneath it). A section with edits
     returns to the record only once they are saved. */
  const isEditing = (s: EditSection) =>
    (!!editing && editing.playerId === playerId && editing.sections.includes(s)) || sectionDirty(s);
  /* The section's Edit button stays mounted and changes its words to Done, so it does not unmount
     under the pointer — but the form it opens is new DOM, and a keyboard or screen-reader coach
     belongs in it, so focus is moved by hand to its first writable field (the practice record's
     rule). A fresh object per open, so opening the same section twice still moves focus. */
  const [focusField, setFocusField] = useState<{ id: string } | null>(null);
  useEffect(() => {
    if (!focusField) return;
    const raf = requestAnimationFrame(() => document.getElementById(focusField.id)?.focus());
    return () => cancelAnimationFrame(raf);
  }, [focusField]);

  function openEdit(s: EditSection) {
    setEditing(e => ({ playerId, sections: [...(e && e.playerId === playerId ? e.sections : []).filter(x => x !== s), s] }));
    setFocusField({ id: SECTION_FIRST_FIELD[s] });
  }
  /* Done — leaves the visit for ONE section, and asks nothing: the record autosaves, so there is
     nothing to discard. A change still inside the debounce is saved NOW rather than 0.9s later, and
     the section stays a form until that save lands (isEditing reads sectionDirty) — the record face
     it returns to only ever shows what is saved. A save that fails leaves the form, and the pill's
     Retry, where they are. */
  function closeEdit(s: EditSection) {
    if (dirty && !saving) void handleSave();
    setEditing(e => (e ? { ...e, sections: e.sections.filter(x => x !== s) } : e));
  }

  /* ⚠ THIS IS THE DELETE, AND IT NOW SAYS SO (owner ruling 2026-08-26). There is no hard delete in
     the coach portal — taking a player off a team IS this write — and until now it was an unguarded
     ghost button sitting directly under the child's name, and another on every row of the roster
     list. The confirmation states the CONSEQUENCE rather than the state: "inactive" means nothing
     to a coach, whereas "stops appearing in lineups, attendance, dues and team emails" is the
     actual effect, and "everything recorded is kept" is the reassurance that makes it a decision
     rather than a gamble.
     ⚠ Putting someone BACK is not guarded — it restores, it does not destroy. */
  async function handleToggleStatus() {
    if (!player) return;
    const newStatus = player.status === 'active' ? 'inactive' : 'active';
    if (newStatus === 'inactive') {
      const firstName = cleanNamePart(player.playerFirstName) || 'this player';
      const ok = await confirm({
        title: `Take ${firstName} off the roster?`,
        message: 'They stop appearing in lineups, attendance, dues and team emails. '
          + 'Everything already recorded is kept, and you can put them back any time.',
        confirmText: 'Take off the roster',
        cancelText: 'Keep on the roster',
        tone: 'danger',
      });
      if (!ok) return;
    }
    // A pending edit lands first — the status write would otherwise race it on the same row.
    // A save already out is not raced by a second copy of itself (/review) — the tap simply waits it out.
    if (saving) return;
    if (dirty && !(await handleSave())) return;
    setTogglingStatus(true);
    try {
      const res = await fetch(
        `/api/coaches/${orgSlug}/teams/${teamId}/roster/${playerId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: newStatus }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to update status');
      // The SAVED player only — the form holds no status, and a keystroke typed meanwhile is kept.
      setPlayer(data.player);
      // The switcher's list is the ACTIVE roster: re-read it so the ▾ and "Off the roster" never disagree (/review 2026-11-12).
      void refreshRoster();
    } catch (e: unknown) {
      showFeedback('danger', errorMessage(e, 'Failed to update status.'));
    } finally {
      setTogglingStatus(false);
    }
  }

  /** Re-read only the switcher's roster — the page's own `load` would flash the loading frame. */
  async function refreshRoster() {
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/roster/${playerId}`);
      const data = await res.json();
      if (res.ok) setRoster(data.roster ?? []);
    } catch { /* the list keeps what it had */ }
  }

  /** "Still right for the {season}?" → Confirm: marks this season's entry checked. Nothing else is written. */
  async function confirmHealth() {
    if (confirmingHealth) return;
    setConfirmingHealth(true);
    setHealthError('');
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/roster/${playerId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmHealth: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Couldn’t confirm. Try again.');
      setPlayer(data.player);
      setHealthCheck(h => (h ? { ...h, ask: false } : h));
    } catch (e: unknown) {
      setHealthError(errorMessage(e, 'Couldn’t confirm. Try again.'));
    } finally {
      setConfirmingHealth(false);
    }
  }

  const base = `/${orgSlug}/coaches/teams/${teamId}`;
  const playerBase = `${base}/roster/${playerId}`;
  /**
   * The way back names where the coach CAME FROM when a development link brought them here
   * (Phase 1, F09: the Players tab or the Insights report, carrying its own filters) — a back
   * arrow fixed to Roster would move a coach to a page they were never on (the 2026-08-26 rule:
   * a back arrow names where it returns to, and returns there). Only a path inside this team's
   * portal survives the parse; anything else falls back to Roster.
   */
  // Parsed ONCE, here, because this page survives a tab switch and the Development section does
  // not: the section flashes the addressed row on arrival and then tells the page it has — a
  // remount (Skills → Family → Skills) must not re-run the arrival on the same address.
  const [arrival, setArrival] = useState(() => parseDevelopmentAddress(searchParams, base));
  const returnTo = arrival.returnTo;
  const backTo = returnTo && returnLabel(returnTo, base)
    ? { href: returnTo, label: returnLabel(returnTo, base)! }
    : { href: `${base}/roster`, label: 'Roster' };

  /* ⚖ THE NAME ▾ IS THE SWITCHER AT EVERY WIDTH (navigation Phase 5b, owner 2026-11-12; stage 5 · F2
     on a phone since 2026-09-23). ONE button, ONE ref, ONE open state: the header puts the name in the
     chrome the width shows (the strip above 900, the bar at 900 and below), and the same split — the
     CHROME's, `useIsPhoneNav`, not the content's 640 — decides what it opens: the switch list on a
     computer (`CoachPlayerSwitchMenu`), the roster sheet on a phone and tablet (D8: the tablet wears the
     phone's bar, so it gets the sheet and loses its last dropdown row). The open state remembers the
     ADDRESS it was opened on rather than a boolean, so picking a player (a navigation) closes it with
     no effect to write. The sheet frame and the shared menu answer their own keys (a press outside,
     Escape, the phone's Back; Tab in the list) and send focus home to the name. */
  const pathname = usePathname() ?? '';
  const phoneNav = useIsPhoneNav();
  const [switchOpenAt, setSwitchOpenAt] = useState<string | null>(null);
  const nameButtonRef = useRef<HTMLButtonElement>(null);
  const onRoster = player?.status === 'active' && roster.some(r => r.id === playerId);
  // Offered only when there is somewhere to go (a one-player roster gets no chevron, as a one-team
  // coach gets none), and never for a player who is off the list — there is no "you are here" row
  // (a coach reaches another player from an off-roster one by the arrow, through Roster).
  const canSwitch = onRoster && roster.length > 1;
  const switchOpen = canSwitch && switchOpenAt === pathname;
  const closeSwitch = () => setSwitchOpenAt(null);

  // Which tabs THIS coach has (the same gate that decided `tab` above). They need the coach's ACCESS
  // only, never the player — so they are drawn before the record arrives (below).
  const tabs = caps ? PLAYER_TABS.filter(t => { const gate = TAB_GATE[t.id]; return !gate || gate(caps); }) : [];
  const tabHref = (id: PlayerTab, section?: string) => playerTabHref(playerBase, id, { section, returnTo });
  /** A player's address ON THE TAB THE COACH IS READING (the tab rides in the address). */
  const playerHref = (id: string) => playerTabHref(`${base}/roster/${id}`, tab, { returnTo });
  /* ⚖ PICKING A PLAYER SAVES FIRST AND GOES, at every width (navigation Phase 5b, A6·3). A pending
     edit still inside the debounce is saved first, and a save that cannot land (a failure, a cleared
     first name) keeps the coach here with the pill saying so — so there is no "Leave without saving?"
     to ask (the switcher's rows carry `data-saves-first`, which the unsaved-changes guard lets
     through; every other way off a dirty page still asks). */
  async function switchTo(id: string) {
    if (!id || id === playerId) return;
    // A save already out is WAITED FOR, then the pick goes (/review 2026-11-12): `handleSave` joins the save in flight and saves
    // again only if something changed since — so there is no early return here, which closed the list and did nothing.
    if (dirty && !(await handleSave())) return;
    router.push(playerHref(id));
  }

  /* ⚖ THE TABS SIT IN THE BAND FROM THE FIRST PAINT (navigation Phase 5b, A5): the band is reserved by
     the address (`coachBandAt`), and the row is drawn as soon as the coach's access is known — never
     behind the player's own load. While access is unknown the band stays empty rather than drawing
     three tabs that become five. So when the player arrives the only things that change are the name
     (on the chrome's line, where "Player" stood) and the page body, under a band that does not move. */
  const tabBar = caps ? (
    <HubTabBar
      tabs={tabs.map(t => ({ id: t.id, label: t.label, short: t.short, href: tabHref(t.id) }))}
      activeId={tab}
      ariaLabel="Player record"
      band
    />
  ) : null;
  /** The page's frame — the same elements in the same places while loading and once loaded, so the
   *  header and the tab row are never remounted when the player arrives. */
  const frame = (header: ReactNode, body: ReactNode) => (
    <div className={styles.page}>
      <UnsavedChangesGuard active={dirty} message="You have unsaved changes to this player. Leave without saving them?" />
      {header}
      {tabBar}
      {body}
      {feedbackMsg && (
        <KitDialog
          kind="question"
          title="Error"
          onClose={() => setFeedbackMsg('')}
          openOn="panel"
          footer={<button type="button" className="btn btn-outline" onClick={() => setFeedbackMsg('')}>Close</button>}
        >
          <p>{feedbackMsg}</p>
        </KitDialog>
      )}
    </div>
  );
  // Untitled until the record arrives: the chrome says "Player" (`coachDrillBack().here`) at both widths.
  const unnamedHeader = <CoachPageHeader icon={Users} title={null} backTo={backTo} />;

  if (!assignmentsLoading && !page.hasAccess) {
    return (
      <div className={styles.notAssigned}>
        <h2>Team not found</h2>
        <p>You are not assigned to this team.</p>
      </div>
    );
  }
  if (assignmentsLoading || fetching) return frame(unnamedHeader, <LoadingState label="Loading this player…" />);
  if (!player || !form) return frame(unnamedHeader, <p className={styles.muted}>Player not found.</p>);

  // The mound is never a fielding chip — pitching is set only in the Pitching section below. The
  // chips are the field positions minus the mound.
  const pickerPositions = pitcherPos
    ? sportPack.fieldPositions.filter(p => p !== pitcherPos)
    : sportPack.fieldPositions;

  const attnKnown = attendance ? attendance.attending + attendance.absent + attendance.late : 0;
  const attnRate = attnKnown > 0 ? Math.round((attendance!.attending / attnKnown) * 100) : 0;
  const attnPct = attnKnown > 0 ? `${attnRate}%` : '—';
  const fieldShare = playingTime && playingTime.fieldInnings + playingTime.benchInnings > 0
    ? Math.round((playingTime.fieldInnings / (playingTime.fieldInnings + playingTime.benchInnings)) * 100) : 0;
  const age = ageFromDob(player.playerDateOfBirth);
  /** What is STORED — the record face reads this, never the form (see the Details record). */
  const savedPositions = playerPositionPrefs(player, pitcherPos);
  const canWriteRoster = !!page.capabilities?.rosterWrite;
  const pii = !!caps?.rosterPii;
  const firstName = cleanNamePart(player.playerFirstName);
  const firstOrThis = firstName || 'this player';
  const fullName = playerName(player);
  const guardianName = [player.guardianFirstName, player.guardianLastName].filter(Boolean).join(' ').trim();

  // Money words, once (hub F12): a negative balance is a CREDIT the team holds for the family, and
  // the balance is said the same way everywhere on the page.
  const credit = dues?.hasSchedule && dues.balance < 0 ? -dues.balance : 0;
  const balanceLabel = dues?.hasSchedule ? (credit > 0 ? `${formatMoney(credit)} credit` : formatMoney(dues.balance)) : '';

  /* THE NAME ▾ (stage 5 · F2 on a phone; every width since navigation Phase 5b): the masthead's team
     name one level down — the 16px chevron OUTSIDE the name's own span, and ONE target (the cell
     recipe, N3: never a name beside a separate chevron). The header carries it into the chrome — the
     strip on a computer, the bar on a phone and tablet, where the name WRAPS (stage 4 · E5: a name a
     coach typed is never clipped). ↓ opens it too (the shared menu's contract, the team cell's key). */
  const title = canSwitch ? (
    <button
      ref={nameButtonRef}
      type="button"
      className={styles.playerNameSwitch}
      aria-haspopup="menu"
      aria-expanded={switchOpen}
      aria-controls={switchOpen && phoneNav ? 'coach-player-sheet' : undefined}
      title="Switch player"
      onClick={() => setSwitchOpenAt(o => (o === pathname ? null : pathname))}
      onKeyDown={e => { if (e.key === 'ArrowDown' && !switchOpen) { e.preventDefault(); setSwitchOpenAt(pathname); } }}
    >
      <span>{fullName}</span>
      <ChevronDown size={16} aria-hidden className={styles.playerNameSwitchChevron} />
    </button>
  ) : fullName;
  /* ⚖ "OFF THE ROSTER" RIDES BESIDE THE NAME, IN THE CHROME (navigation Phase 5b, A1): a fact about
     the player, so it travels with the title into the strip and the bar, on every tab — the shipped
     neutral badge, not a colour (a fact, not an action). It was the summary card's one badge. */
  const offRoster = player.status !== 'active'
    ? <span className={`${styles.badge} ${styles.badgeDraft}`}>Off the roster</span>
    : undefined;
  /* The computer's switch list, carried with the title into the strip (`titleMenu`). */
  const switchMenu = canSwitch ? (
    <CoachPlayerSwitchMenu
      open={switchOpen && !phoneNav}
      anchorRef={nameButtonRef}
      players={roster}
      currentPlayerId={playerId}
      hrefFor={playerHref}
      onPick={id => { void switchTo(id); }}
      onClose={closeSwitch}
    />
  ) : undefined;

  /* The section head's Edit / Done (stage 5 · F1/F4) — a phone control for a writer only. A coach
     without roster-write sees the record with no Edit at all (nothing to edit), and keeps the
     "Only the head coach can edit" line. */
  const editAction = (s: EditSection) => {
    if (!canWriteRoster || !isPhone) return undefined;
    const on = isEditing(s);
    return (
      <button
        type="button"
        id={`edit-${s}`}
        /* ICON-ONLY (owner, 2026-09-23 — "to save space and be consistent with our app"): the
           portal's mobile-actions rule. The builder's own 44px icon square (`footerIconBtn`),
           not a fourth icon-button shape; a pencil to open, a check to finish, so the box never
           changes size under the thumb. The words live in the accessible name and the title. */
        className={`${styles.footerIconBtn} ${styles.sectionEditBtn}`}
        aria-label={on ? `Done editing ${SECTION_TITLE[s]}` : `Edit ${SECTION_TITLE[s]}`}
        title={on ? 'Done' : 'Edit'}
        onClick={() => { if (on) closeEdit(s); else openEdit(s); }}
      >
        {on ? <Check size={18} aria-hidden /> : <Pencil size={18} aria-hidden />}
      </button>
    );
  };
  /** The form, or the record? The form is a writer's — above 640 always, on a phone only while
   *  that section is being edited. */
  const showForm = (s: EditSection) => canWriteRoster && (!isPhone || isEditing(s));

  /* ⚠ THE SUMMARY'S FIGURES, ALL FROM DATA THIS PAGE HAS ALREADY FETCHED — no extra call for a summary.
     Each is a DOOR to the section it names (none to Details: it sits on Details). Read twice: as the
     tiles above 640, and as the dashboard's figure rows at 640 and below (A3; owner 2026-11-12 —
     "isn't our standard to turn these to rows on the phone like our other dashboards?": the Overview's
     B3·B5·B6 and the Insights scoreboard's A1). A row's caption is a FACT or nothing (no "Add a contact",
     no "this season", no "No dues this season" — the figure "None set" says it); the tile's foot keeps
     its words. A figure that is words takes the row's `words` form.
     The Dues figure is money and rides the money gate with its section (the route sends null to a
     coach without it) — "None set" to a coach who cannot see dues would be a lie about the family.
     ⚠ There is deliberately no "documents outstanding" figure: nothing in the product records which
     documents a team REQUIRES, and a figure that invented that number would be inventing a policy.
     Documents live on the Family & paperwork tab, where they can be counted honestly. */
  type Figure = {
    key: string; label: string; href: string; aria: string; figure: string | number;
    foot: string; caption?: string; tone?: 'danger'; words?: boolean;
  };
  const attnFoot = attendance && attendance.total > 0
    ? `${attendance.total} recorded${attendance.unknown > 0 ? ` · ${attendance.unknown} not recorded` : ''}`
    : 'Nothing recorded yet';
  const figures: Figure[] = [
    ...(dues !== null ? [{
      key: 'dues', label: 'Dues', href: tabHref('season', 'dues'), aria: 'Dues — open the Dues section',
      figure: !dues.hasSchedule ? 'None set' : dues.balance > 0 ? formatMoney(dues.balance) : 'Paid',
      foot: !dues.hasSchedule ? 'No dues this season'
        : credit > 0 ? `${formatMoney(credit)} credit held` : `${dues.paidInstallmentCount}/${dues.installmentCount} installments paid`,
      caption: !dues.hasSchedule ? undefined
        : credit > 0 ? `${formatMoney(credit)} credit held` : `${dues.paidInstallmentCount}/${dues.installmentCount} installments paid`,
      // Red means LATE, not "money still owed": a family on schedule owes a balance too, and a red figure
      // would tell the coach to chase them (owner 2026-12-09).
      tone: dues.hasSchedule && dues.balance > 0 && dues.overdue ? 'danger' as const : undefined,
      words: !dues.hasSchedule || dues.balance <= 0,
    }] : []),
    {
      key: 'attendance', label: 'Attendance', href: tabHref('season', 'attendance'), aria: 'Attendance — open the Attendance section',
      figure: attnPct,
      foot: attnFoot, caption: attnFoot, // a fact either way, so the row keeps it
      words: attnKnown === 0,
    },
    {
      key: 'family', label: 'Family', href: tabHref('family', 'guardian'), aria: 'Family — open Guardian contact',
      // Without the contact grant the details are hidden, not absent: "No contact" would tell this coach the family left no
      // phone or email, which may be false (owner ruling 2026-11-19, ADMIN_NAV_EVALUATION_PLAN leftover call 5; words /marketing).
      figure: pii ? (guardianName || 'No contact') : 'Not shared',
      foot: player.guardianEmail || displayPhone(player.guardianPhone) || (pii ? 'Add a contact' : 'Kept to the head coach'),
      caption: player.guardianEmail || displayPhone(player.guardianPhone) || (pii ? undefined : 'Kept to the head coach'),
      words: true,
    },
    {
      key: 'awards', label: 'Awards', href: tabHref('season', 'awards'), aria: 'Awards — open the Awards section',
      figure: awards?.total ?? 0, foot: 'this season',
    },
  ];

  return frame(
      /* Header (page-header ruling 2026-08-11): the player's name, nothing under the title. One level
         down the CHROME carries it (the strip on a computer, the bar on a phone) with the way back, and
         the name ▾ is the player switcher (navigation Phase 5b). "Off the roster" rides beside it on
         every tab. The jersey number chip that used to sit beside it was dropped (owner call,
         2026-09-13) — the Details tab's record row names it. No actions: the Switch player dropdown
         that was the trailing slot's only content is gone (Phase 5b, D2), so the header's own row draws
         nothing at any width, and Edit belongs on the section. */
      <CoachPageHeader
        icon={Users}
        title={title}
        titleChips={offRoster}
        titleMenu={switchMenu}
        backTo={backTo}
      />,
      <>
      {/* ⚠ THE PLAYER, BEFORE THE FORM (owner ruling 2026-08-26) — ON DETAILS ONLY since navigation
          Phase 5b (owner 2026-11-12; reversing hub F10's "the index on every tab", whose reason
          survives: Details is the landing tab, so the mid-season answer is still the first thing seen).
          ⚠ The chips line keeps ONE fact (A3): a returning child's years with THIS team. Pitching,
          positions, A-squad and age left it — the Player section directly below states each — and
          "Off the roster" moved beside the name in the chrome (A1).
          ⚠ No medical-notes warning chip (owner ruling 2026-09-23, §228 walk — reversed F15). */}
      {tab === 'details' && (
        <div className={styles.playerGlance}>
          {/* Stage 14 S5, Ask 9: never another team's, never the house league. */}
          {withTeam && (
            <div className={styles.playerGlanceChips}>
              <span className={styles.chipQuiet}>{withTeam}</span>
            </div>
          )}
          {/* Above 640 — tiles, the grid fitting its count (three across without the Dues tile). */}
          <div className={styles.playerGlanceTiles} data-count={figures.length}>
            {figures.map(f => (
              <Link key={f.key} href={f.href} className={`${styles.playerTile} ${styles.playerTileDoor}`} aria-label={f.aria}>
                <span className={styles.playerTileKey}>{f.label}</span>
                <span className={styles.playerTileValue} data-tone={f.tone}>{f.figure}</span>
                <span className={styles.playerTileFoot}>{f.foot}</span>
              </Link>
            ))}
          </div>
          {/* At 640 and below — the dashboard's figure rows (phone-only by their own stylesheet). */}
          <CoachFigureRows label={`${firstOrThis === 'this player' ? 'This player' : firstOrThis} at a glance`}>
            {figures.map(f => (
              <CoachFigureRow key={f.key} href={f.href} label={f.label} caption={f.caption}
                figure={f.figure} tone={f.tone} words={f.words} />
            ))}
          </CoachFigureRows>
        </div>
      )}

      {/* ── DETAILS: the record. The form for the head coach above 640; the RECORD for everyone
          else (F16), and on a phone for the head coach too until they press the section's Edit
          (stage 5 · F1). ── */}
      {tab === 'details' && (<>
      <CoachPageSection sectionId="player" title="Player" action={editAction('player')}>
        {showForm('player') ? (
        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="pfn">First name</label>
            <input id="pfn" className={styles.input} type="text"
              value={form.playerFirstName}
              onChange={e => edit(f => ({ ...f, playerFirstName: e.target.value }))}
              aria-describedby={form.playerFirstName.trim() ? undefined : 'pfn-hint'}
              maxLength={60} />
            {!form.playerFirstName.trim() && (
              <p id="pfn-hint" className={styles.formHint} role="alert">A player needs a first name — nothing saves until it has one.</p>
            )}
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="pln">Last name</label>
            <input id="pln" className={styles.input} type="text"
              value={form.playerLastName}
              onChange={e => edit(f => ({ ...f, playerLastName: e.target.value }))}
              maxLength={60} />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="pdob">Date of birth</label>
            <DateInput id="pdob" className={styles.input}
              value={form.playerDateOfBirth}
              onChange={v => edit(f => ({ ...f, playerDateOfBirth: v }))} />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="pnum">Jersey #</label>
            <input id="pnum" className={styles.input} type="text" inputMode="numeric"
              value={form.playerNumber}
              onChange={e => edit(f => ({ ...f, playerNumber: e.target.value }))}
              maxLength={10} />
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.label}>Positions</label>
            <PositionProfileEditor
              positions={pickerPositions}
              value={form.positions}
              onChange={next => edit(f => ({ ...f, positions: next }))} />
          </div>
          {pitcherPos && (
            <div className={`${styles.field} ${styles.formGridFull}`}>
              <label className={styles.label}>Pitching</label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, cursor: 'pointer', color: 'var(--home-ink, rgba(255,255,255,0.85))' }}>
                <input type="checkbox" checked={form.pitcher.isPitcher}
                  onChange={e => { const on = e.target.checked; edit(f => ({ ...f, pitcher: { ...f.pitcher, isPitcher: on } })); }} />
                <span>This player pitches</span>
              </label>
              {form.pitcher.isPitcher && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 10 }}>
                  <div style={{ minWidth: 150 }}>
                    <label className={styles.label} htmlFor="pitcher-rank">Pitcher rank</label>
                    <select id="pitcher-rank" className={styles.select}
                      value={form.pitcher.rank}
                      onChange={e => edit(f => ({ ...f, pitcher: { ...f.pitcher, rank: Number(e.target.value) } }))}>
                      <option value={1}>1 — Ace</option>
                      <option value={2}>2</option>
                      <option value={3}>3</option>
                      <option value={4}>4</option>
                      <option value={5}>5</option>
                    </select>
                  </div>
                  <div style={{ minWidth: 150 }}>
                    <label className={styles.label} htmlFor="pitcher-max">Max innings / game</label>
                    <input id="pitcher-max" className={styles.input} type="number" inputMode="numeric" min={1} max={20}
                      placeholder="No limit"
                      value={form.pitcher.maxInnings}
                      onChange={e => edit(f => ({ ...f, pitcher: { ...f.pitcher, maxInnings: e.target.value } }))} />
                  </div>
                </div>
              )}
              <p style={{ marginTop: 8, fontSize: 12, color: 'var(--home-dim, rgba(255,255,255,0.5))' }}>
                Guides the game-day Auto-fill: competitive games lead with your ace; balanced &amp; development games spread innings down the order. Auto-fill never exceeds the max-innings cap.
              </p>
            </div>
          )}
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.label}>A-squad</label>
            {/* Gold-medal star (P5) — same treatment as the Depth-chart board so the two surfaces match. */}
            <button type="button" aria-pressed={form.aSquad}
              onClick={() => edit(f => ({ ...f, aSquad: !f.aSquad }))}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
              <span aria-hidden style={{
                fontSize: 26, lineHeight: 1, transition: '0.12s',
                color: form.aSquad ? 'var(--gold)' : 'var(--home-dim, var(--text-tertiary))',
                textShadow: form.aSquad ? '0 0 12px rgba(var(--gold-rgb),0.4)' : 'none',
              }}>★</span>
              <span style={{ fontSize: 14, color: 'var(--home-ink, rgba(255,255,255,0.85))' }}>Gold-medal starter{form.aSquad ? '' : ' — tap to mark'}</span>
            </button>
            <p style={{ marginTop: 6, fontSize: 12, color: 'var(--home-dim, rgba(255,255,255,0.5))' }}>
              In <strong>competitive</strong> games, A-squad players get their best positions and are protected from the bench. No effect on balanced or development games.
            </p>
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="bats">Bats</label>
            <select id="bats" className={styles.select} value={form.bats}
              onChange={e => edit(f => ({ ...f, bats: e.target.value }))}>
              <option value="">—</option>
              {BATS_OPTIONS.map(o => <option key={o} value={o}>{BATS_LABELS[o]}</option>)}
            </select>
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="throws">Throws</label>
            <select id="throws" className={styles.select} value={form.throws}
              onChange={e => edit(f => ({ ...f, throws: e.target.value }))}>
              <option value="">—</option>
              {THROWS_OPTIONS.map(o => <option key={o} value={o}>{THROWS_LABELS[o]}</option>)}
            </select>
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="jersey-size">Jersey size</label>
            <select id="jersey-size" className={styles.select} value={form.jerseySize}
              onChange={e => edit(f => ({ ...f, jerseySize: e.target.value }))}>
              <option value="">—</option>
              {JERSEY_SIZE_OPTIONS.map(o => <option key={o} value={o}>{JERSEY_SIZE_LABELS[o]}</option>)}
            </select>
          </div>
          {/* ⚰ "Notes (private)" left this form on 2026-09-13 (hub Q8): it is the pinned About note at
              the top of the Notes tab — same field, same limit, same Save bar. */}
          <p className={`${styles.detailPlaceholder} ${styles.formGridFull}`} style={{ margin: 0 }}>
            Private notes about {firstOrThis} live on the <Link href={tabHref('notes', 'about')} className={styles.contactLink}>Notes</Link> tab.
          </p>
        </div>
        ) : (
        <>
          {/* ⚠ A RECORD, NOT A FORM THAT REFUSES TO SAVE (hub F16). A coach without roster-write used
              to see the same inputs as the head coach, type, get a Save bar, and be refused by the
              server — with redacted contact fields rendering as blank boxes that read as "nobody
              filled this in". Label / value rows; "—" for empty; one line for what is kept back.
              ⚠ Read from the SAVED player, never the form: on a phone this face returns after Done,
              and it must show what is stored, not what the save bar is still holding. */}
          <dl className={styles.recordList}>
            <RecordRow label="Name" value={fullName} />
            <RecordRow label="Jersey #" value={cleanNamePart(player.playerNumber)} />
            <RecordRow label="Date of birth" value={player.playerDateOfBirth ? `${formatStoredDate(player.playerDateOfBirth)}${age !== null ? ` · age ${age}` : ''}` : ''} kept={!pii} />
            <RecordRow label="Positions" value={positionsLine(savedPositions.preferred, savedPositions.never)} />
            {pitcherPos && <RecordRow label="Pitching" value={player.lineupProfile?.pitcher ? pitcherSummary(player.lineupProfile.pitcher, 'innings cap') : 'Does not pitch'} />}
            <RecordRow label="A-squad" value={player.lineupProfile?.aSquad ? '★ Yes' : 'No'} />
            <RecordRow label="Bats / throws" value={[optLabel(BATS_LABELS, player.bats), optLabel(THROWS_LABELS, player.throws)].filter(Boolean).join(' / ')} />
            <RecordRow label="Jersey size" value={optLabel(JERSEY_SIZE_LABELS, player.jerseySize)} />
          </dl>
          {!canWriteRoster && (
            <p className={styles.detailPlaceholder} style={{ marginBottom: 0 }}>Only the head coach can edit a player’s record.</p>
          )}
        </>
        )}
      </CoachPageSection>

      {/* ⚠ THE REMOVAL LIVES HERE — at the FOOT of the form, not the top of the page (owner
          ruling 2026-08-26). It is the delete: there is no hard delete in the coach portal, and an
          inactive player disappears from lineups, attendance, dues, team emails and every report.
          A destructive act belongs at the end of the thing it destroys, named for its effect, and
          behind a question. It was a ghost button under a child's name.
          ⚠ Head coach (or an assistant granted roster-write) only — the API refuses everyone else,
          and a control that always fails is worse than no control.
          ⚠ On a phone it stays at the foot of the FORM, so it appears only inside Edit (stage 5 —
          "not reopened": its place was ruled 26 August; the record face has no form to be the foot of). */}
      {showForm('player') && (
        <div className={styles.playerDangerZone}>
          <div className={styles.playerDangerCopy}>
            <p className={styles.playerDangerTitle}>
              {player.status === 'active'
                ? `Take ${firstOrThis} off the roster`
                : `Put ${firstOrThis} back on the roster`}
            </p>
            <p className={styles.detailPlaceholder} style={{ marginTop: 0 }}>
              {player.status === 'active'
                ? 'They stop appearing in lineups, attendance, dues and team emails. Everything already recorded is kept, and you can put them back any time.'
                : 'They start appearing in lineups, attendance, dues and team emails again.'}
            </p>
          </div>
          <button
            type="button"
            className={`btn btn-ghost ${player.status === 'active' ? styles.playerDangerBtn : ''}`}
            disabled={togglingStatus}
            onClick={handleToggleStatus}
          >
            {togglingStatus ? '…' : player.status === 'active' ? 'Take off the roster' : 'Add back'}
          </button>
        </div>
      )}
      </>)}

      {/* ── THIS SEASON: the record tab — what happened, in figures ───────────────────────── */}
      {tab === 'season' && (<>
      <CoachPageSection sectionId="attendance" title="Attendance"
        meta={attendance && attendance.total > 0 ? `${attnKnown > 0 ? `${attnRate}% · ` : ''}${attendance.total} recorded` : undefined}>
        {!attendance || attendance.total === 0 ? (
          <p className={styles.detailPlaceholder} style={{ margin: 0 }}>No attendance recorded yet this season.</p>
        ) : (
          <>
            {/* ⚠ F5 (owner ruling 2026-09-24, drawn on the hub's 5 · People tab): the rate and the
                recorded count are the header's own line, so they are not boxes again at any width.
                On a phone the three counts are one line of figures over a proportion bar; above 640
                they stay boxes, which fit on one row there. A zero stays — "0 late" is information. */}
            {isPhone ? (
              <>
                <FigureLine figures={[
                  { value: attendance.attending, label: 'Present' },
                  { value: attendance.late, label: 'Late' },
                  { value: attendance.absent, label: 'Absent' },
                ]} />
                {attnKnown > 0 && (
                  <div className={styles.attnSplit} role="img"
                    aria-label={`${attendance.attending} present, ${attendance.late} late, ${attendance.absent} absent`}>
                    {attendance.attending > 0 && <i data-k="in" style={{ flexGrow: attendance.attending }} />}
                    {attendance.late > 0 && <i data-k="late" style={{ flexGrow: attendance.late }} />}
                    {attendance.absent > 0 && <i data-k="out" style={{ flexGrow: attendance.absent }} />}
                  </div>
                )}
              </>
            ) : (
              <div className={styles.statBoxRow}>
                <div className={styles.statBox}><span className={styles.statBoxValue}>{attendance.attending}</span><span className={styles.statBoxLabel}>Present</span></div>
                <div className={styles.statBox}><span className={styles.statBoxValue}>{attendance.late}</span><span className={styles.statBoxLabel}>Late</span></div>
                <div className={styles.statBox}><span className={styles.statBoxValue}>{attendance.absent}</span><span className={styles.statBoxLabel}>Absent</span></div>
              </div>
            )}
            {attendance.recent.length > 0 && (
              <>
                <p className={styles.miniListLabel}>Last {attendance.recent.length} sessions</p>
                <ul className={styles.miniList}>
                  {attendance.recent.map(r => (
                    <li key={r.eventId} className={styles.miniRow}>
                      <span className={styles.miniRowMain}>{r.name}</span>
                      <span className={styles.miniRowMeta}>{formatShortInstant(r.startsAt)}</span>
                      <span className={`${styles.badge} ${ATTN_CHIP[r.status] ?? styles.badgeDraft}`}>{ATTN_LABEL[r.status] ?? r.status}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {/* Sessions marked "unknown" were invisible — the denominator says so now (F18). */}
            {attendance.unknown > 0 && (
              <p className={styles.detailPlaceholder} style={{ marginBottom: 0 }}>
                {attendance.unknown} session{attendance.unknown === 1 ? '' : 's'} not recorded — not counted in the rate.
              </p>
            )}
          </>
        )}
      </CoachPageSection>

      {/* Playing time (hub Q9): field and bench innings from the season's saved lineups — a season
          FACT, so it lives here rather than in the judgement tab. Fetched when this tab opens (see
          the effect above); lineups-gated like the Overview tile and the Insights report, absent
          when the coach cannot read lineups. Vocabulary follows the playing-time ruling: innings
          and shares, never "fair". */}
      {playingTime && (
        <CoachPageSection sectionId="playing-time" title="Playing time"
          meta={`${playingTime.fieldInnings} field · ${playingTime.benchInnings} bench`}>
          {playingTime.fieldInnings + playingTime.benchInnings === 0 ? (
            <p className={styles.detailPlaceholder} style={{ margin: 0 }}>No saved lineups yet this season.</p>
          ) : (
            /* F5: field and bench innings are the header's line; what it does not say is the share
               and the games it covers — one line on a phone, two boxes above 640. */
            isPhone ? (
              <FigureLine figures={[
                { value: `${fieldShare}%`, label: 'on the field' },
                { value: playingTime.games, label: playingTime.games === 1 ? 'game' : 'games' },
              ]} />
            ) : (
              <div className={styles.statBoxRow}>
                <div className={styles.statBox}><span className={styles.statBoxValue}>{fieldShare}%</span><span className={styles.statBoxLabel}>On the field</span></div>
                <div className={styles.statBox}><span className={styles.statBoxValue}>{playingTime.games}</span><span className={styles.statBoxLabel}>Games</span></div>
              </div>
            )
          )}
          <p className={styles.sectionFoot}>
            From the games with a saved lineup ({playingTime.gamesWithLineup} this season) · <Link href={insightsSectionHref(base, 'playing-time')} className={styles.contactLink}>Playing time report →</Link>
          </p>
        </CoachPageSection>
      )}

      {/* Awards — Award / Last given / Times (Coach Awards and Goals Stage 2, A3, owner 2026-12-06; it was
          "award ×count" with the dates left to Insights, R2-6). Three facts, three columns, newest first. The
          door keeps its words and lands on Insights › Awards narrowed to THIS player. ⚠ The door shows only
          to someone the Awards report admits — a link onto a screen that turns the reader away is the
          dead end the closed-season rule warns about. */}
      <CoachPageSection sectionId="awards" title="Awards"
        meta={awards && awards.total > 0 ? `${awards.total} this season` : undefined}>
        {!awards || awards.total === 0 ? (
          <p className={styles.detailPlaceholder} style={{ margin: 0 }}>No awards yet this season.</p>
        ) : (
          <>
            {/* Three short columns that fit a phone; the scroller is only the overflow's safety net. */}
            <CoachScrollX hint="Swipe for the count" scrollerClassName={styles.insightsTableWrap} wrapCells>
              <table className={styles.insightsTable}>
                <thead><tr><th>Award</th><th className={styles.tdShrink}>Last given</th><th className={`${styles.tdShrink} ${styles.insightsNumHead}`}>Times</th></tr></thead>
                <tbody>
                  {awards.byType.map(t => (
                    <tr key={t.awardTypeId}>
                      <td>{awardTypeLabel(t)}</td>
                      <td className={styles.tdShrink}>{formatStoredDate(t.lastAwardedAt, { withYear: false })}</td>
                      <td className={`${styles.tdShrink} ${styles.insightsNum}`}>{t.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CoachScrollX>
            {caps && canManageAwards(caps) && (
              <p className={styles.sectionFoot}>
                <Link href={insightsSectionHref(base, 'awards', { player: playerId })} className={styles.contactLink}>When each was given →</Link>
              </p>
            )}
          </>
        )}
      </CoachPageSection>

      {/* Dues — the one group here that was already read-only. It lands at the foot with Attendance
          and Awards: all of them answer "how is this player tracking?", and none is what you opened
          the profile to edit. "Manage dues →" stays the door to the surface that owns the editing,
          and renders only when there is a schedule to manage (hub F12). */}
      {dues !== null && (
      <CoachPageSection sectionId="dues" title="Dues" meta={balanceLabel || undefined}>
        {!dues.hasSchedule ? (
          <p className={styles.detailPlaceholder} style={{ margin: 0 }}>No dues set for this player this season.</p>
        ) : (
          <>
            {/* F5 · ON A PHONE THE LADDER IS A LEDGER (owner ruling 2026-09-24). It was never a set of
                figures — it is a SUM, and the boxes were already in the ladder's order because the
                order is the arithmetic. A two-column grid broke that reading at 390; a receipt keeps
                it: each line signed, a rule, the answer. The balance repeats the header here on
                purpose — a ledger without its bottom line stops being arithmetic. Same zero rule as
                the boxes: Fundraising, Other credits and Handed back show only when they happened. */}
            {isPhone ? (
              <dl className={styles.duesLedger}>
                <div>
                  <dt>Dues</dt><dd>{formatMoney(dues.ladder.dues)}</dd>
                  {dues.totalAssessed - dues.ladder.dues > 0.005 && (
                    <dd className={styles.duesLedgerNote}>
                      {formatMoney(dues.totalAssessed)} originally charged, after {formatMoney(dues.totalAssessed - dues.ladder.dues)} in adjustments &amp; forgiveness
                    </dd>
                  )}
                </div>
                {dues.ladder.fundraising > 0 && <div><dt>Fundraising</dt><dd>− {formatMoney(dues.ladder.fundraising)}</dd></div>}
                {dues.ladder.otherCredits > 0 && <div><dt>Other credits</dt><dd>− {formatMoney(dues.ladder.otherCredits)}</dd></div>}
                <div><dt>Paid</dt><dd>− {formatMoney(dues.ladder.paid)}</dd></div>
                {dues.ladder.handedBack > 0 && <div><dt>Handed back</dt><dd>+ {formatMoney(dues.ladder.handedBack)}</dd></div>}
                <div className={styles.duesLedgerTotal}>
                  <dt>Balance</dt><dd data-tone={dues.balance <= 0 ? 'good' : dues.overdue ? 'danger' : undefined}>{balanceLabel}</dd>
                </div>
              </dl>
            ) : (
            <div className={styles.statBoxRow}>
              <div className={styles.statBox}>
                <span className={styles.statBoxValue}>{formatMoney(dues.ladder.dues)}</span>
                <span className={styles.statBoxLabel}>Dues</span>
                {dues.totalAssessed - dues.ladder.dues > 0.005 && (
                  <span className={styles.detailPlaceholder}>
                    {formatMoney(dues.totalAssessed)} originally charged, after {formatMoney(dues.totalAssessed - dues.ladder.dues)} in adjustments &amp; forgiveness
                  </span>
                )}
              </div>
              {/* ⚠⚠ THE LADDER'S FIGURES, IN THE LADDER'S ORDER, SO THIS PAGE AND THE DUES TABLE
                  CANNOT DISAGREE (dues ladder, 2026-09-07). THE ORDER IS THE ARITHMETIC: Dues −
                  Fundraising − Other credits − Paid + Handed back = Balance, read left to right.
                  The zero rule is the drawer's: Fundraising, Other credits and Handed back are
                  EVENTS and hide when nothing happened; Dues, Paid and Balance always show. */}
              {dues.ladder.fundraising > 0 && (
                <div className={styles.statBox}><span className={styles.statBoxValue}>{formatMoney(dues.ladder.fundraising)}</span><span className={styles.statBoxLabel}>Fundraising</span></div>
              )}
              {dues.ladder.otherCredits > 0 && (
                <div className={styles.statBox}><span className={styles.statBoxValue}>{formatMoney(dues.ladder.otherCredits)}</span><span className={styles.statBoxLabel}>Other credits</span></div>
              )}
              <div className={styles.statBox}><span className={styles.statBoxValue}>{formatMoney(dues.ladder.paid)}</span><span className={styles.statBoxLabel}>Paid</span></div>
              {dues.ladder.handedBack > 0 && (
                <div className={styles.statBox}><span className={styles.statBoxValue}>{formatMoney(dues.ladder.handedBack)}</span><span className={styles.statBoxLabel}>Handed back</span></div>
              )}
              <div className={styles.statBox}>
                {/* One figure, one reading (F12): a negative balance is a credit, said as one. */}
                <span className={styles.statBoxValue} data-tone={dues.balance <= 0 ? 'good' : dues.overdue ? 'danger' : undefined}>{balanceLabel}</span>
                <span className={styles.statBoxLabel}>Balance</span>
              </div>
            </div>
            )}
            <p className={styles.sectionFoot}>
              {dues.paidInstallmentCount}/{dues.installmentCount} installments paid
              {dues.overdue ? ' · overdue' : dues.nextDueDate ? ` · next due ${formatShortDate(dues.nextDueDate)}` : ''}
              {' · '}
              <Link href={moneySectionHref(base, 'dues', undefined)} className={styles.contactLink}>Manage dues →</Link>
            </p>
          </>
        )}
      </CoachPageSection>
      )}

      </>)}

      {/* ── SKILLS & GOALS: the judgement tab. The Development section, wholesale, with the tab's
          full width (hub F19). Its own views (`?view=`), its own arrival, untouched. ── */}
      {tab === 'skills' && assignment && (
        <CoachPageSection sectionId="development">
          {/* key forces a fresh mount per player — no cross-player fetch races or stale drafts */}
          <PlayerDevelopmentSection
            key={playerId}
            orgSlug={orgSlug}
            teamId={teamId}
            playerId={playerId}
            playerName={fullName}
            onRoster={player.status === 'active'}
            arrival={arrival}
            onArrived={() => setArrival(a => ({ ...a, view: null, metricId: null, goalId: null, observationId: null, archive: false }))}
          />
        </CoachPageSection>
      )}

      {/* ── NOTES: everything written about the player, read in one place (hub F20) ── */}
      {tab === 'notes' && (
        <PlayerNotesTab
          key={playerId}
          orgSlug={orgSlug}
          teamId={teamId}
          playerId={playerId}
          playerFirstName={firstName}
          about={{
            value: form.notes,
            canEdit: canWriteRoster,
            onChange: v => edit(f => ({ ...f, notes: v })),
          }}
        />
      )}

      {/* ── FAMILY & PAPERWORK: who to call, and what is on file ─────────────────────────── */}
      {tab === 'family' && (<>
      {/* Owner ruling (2026-08-13): TWO sections, not one combined card and not folded into Player.
          Safety is the reason — allergies and an emergency number are what someone opens this page
          for in a hurry. Both write into the SAME form state and save through the SAME Save bar.
          ⚠ DO NOT MERGE WITH THE "Guardians" SECTION BELOW. That card is the family members who
          can log in (Chunk D). It rides the roster-PII capability and renders nothing at all while
          the guardian tier is off. These fields are the contact details on the ROSTER RECORD. */}
      {/* ⚠ STAGE 5 · F4 (accepted with the ruling, 2026-09-23): on a phone both sections land as
          the RECORD with their own Edit — the tab whose job is "who do I call?" — and the phone
          numbers become `tel:` rows a thumb can hit. Documents carries no Edit: uploading is not
          editing. Same fields, same saves, same redaction. */}
      <CoachPageSection sectionId="guardian" title="Guardian contact" action={editAction('guardian')}>
        <p className={styles.detailPlaceholder} style={{ marginTop: 0, marginBottom: '0.9rem' }}>
          The contact on this player&apos;s roster record — where dues reminders and team emails go.
        </p>
        {showForm('guardian') ? (
        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="gfn">First name</label>
            <input id="gfn" className={styles.input} type="text"
              value={form.guardianFirstName}
              onChange={e => edit(f => ({ ...f, guardianFirstName: e.target.value }))}
              maxLength={60} />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="gln">Last name</label>
            <input id="gln" className={styles.input} type="text"
              value={form.guardianLastName}
              onChange={e => edit(f => ({ ...f, guardianLastName: e.target.value }))}
              maxLength={60} />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="gem">Email</label>
            <input id="gem" className={styles.input} type="email"
              value={form.guardianEmail}
              onChange={e => edit(f => ({ ...f, guardianEmail: e.target.value }))}
              maxLength={120} />
            {form.guardianEmail.trim() && (
              <a className={styles.contactLink} href={`mailto:${form.guardianEmail.trim()}`}>Email guardian</a>
            )}
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="gph">Phone</label>
            <PhoneInput id="gph" className={styles.input}
              value={form.guardianPhone}
              onChange={v => edit(f => ({ ...f, guardianPhone: v }))}
              maxLength={20} />
            {form.guardianPhone.trim() && (
              <a className={styles.contactLink} href={telHref(form.guardianPhone)}>Call or text</a>
            )}
          </div>
        </div>
        ) : (
        <>
          {/* Phone before email on the record: the tab answers "who do I call?" (stage 5 · F4). On a
              phone the values ARE the doors; above 640 the foot line below stays the door, as before. */}
          <dl className={styles.recordList}>
            <RecordRow label="Name" value={guardianName} kept={!pii} />
            <RecordRow label="Phone" value={displayPhone(player.guardianPhone)} kept={!pii}
              href={isPhone && player.guardianPhone ? telHref(player.guardianPhone) : undefined} />
            <RecordRow label="Email" value={player.guardianEmail} kept={!pii}
              href={isPhone && player.guardianEmail ? `mailto:${player.guardianEmail}` : undefined} />
          </dl>
          {!isPhone && pii && (player.guardianEmail || player.guardianPhone) && (
            <p className={styles.sectionFoot}>
              {player.guardianEmail && <a className={styles.contactLink} href={`mailto:${player.guardianEmail}`}>Email guardian</a>}
              {player.guardianEmail && player.guardianPhone && ' · '}
              {player.guardianPhone && <a className={styles.contactLink} href={telHref(player.guardianPhone)}>Call or text</a>}
            </p>
          )}
        </>
        )}
      </CoachPageSection>

      {/* Safety — open, not folded: allergies and the emergency contact are what a coach opens it for. */}
      <CoachPageSection sectionId="safety" title="Safety" action={editAction('safety')}>
        {/* ⚖ Club Tier Stage 14 S4 (Ask 10 A): the medical note and emergency contact come back with a returning child,
            so once a season someone who may edit them says they are still right. Changing them counts. */}
        {healthCheck?.ask && canWriteRoster && pii && !(isPhone && isEditing('safety')) && (
          <div className={styles.healthAsk} role="group" aria-label={healthAskTitle(healthCheck.seasonName)}>
            <span className={styles.healthAskText}>
              <b>{healthAskTitle(healthCheck.seasonName)}</b>
              <span>{healthAskLine(healthCheck.lastCheckedSeasonName)}</span>
              {healthError && <span role="alert">{healthError}</span>}
            </span>
            <button type="button" className="btn btn-ghost" disabled={confirmingHealth} onClick={confirmHealth}>
              {confirmingHealth ? 'Confirming…' : 'Confirm'}
            </button>
          </div>
        )}
        {showForm('safety') ? (
        <div className={styles.formGrid}>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.label} htmlFor="medical">Allergies / medical notes</label>
            <textarea id="medical" className={styles.textarea} rows={3}
              value={form.medicalNotes}
              onChange={e => edit(f => ({ ...f, medicalNotes: e.target.value }))}
              placeholder="Allergies, conditions, medications — visible to coaching staff"
              maxLength={1000} />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="ecn">Emergency contact name</label>
            <input id="ecn" className={styles.input} type="text"
              value={form.emergencyContactName}
              onChange={e => edit(f => ({ ...f, emergencyContactName: e.target.value }))}
              maxLength={80} />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="ecp">Emergency contact phone</label>
            <PhoneInput id="ecp" className={styles.input}
              value={form.emergencyContactPhone}
              onChange={v => edit(f => ({ ...f, emergencyContactPhone: v }))}
              maxLength={20} />
            {form.emergencyContactPhone.trim() && (
              <a className={styles.contactLink} href={telHref(form.emergencyContactPhone)}>Call</a>
            )}
          </div>
          {/* ⚖ L4 (owner 2026-12-08; drawing "Award Share Picture" tab 7): the Pitching field's shape — a label above, a
              plain tick with its words, a small dim line under. Off by default; saved with the section. */}
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <span className={styles.label}>Share pictures</span>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, cursor: 'pointer', color: 'var(--home-ink, rgba(255,255,255,0.85))' }}>
              <input type="checkbox" checked={form.leaveOutOfSharePictures}
                onChange={e => { const on = e.target.checked; edit(f => ({ ...f, leaveOutOfSharePictures: on })); }} />
              <span>{SHARE_PICTURES_WORDS.tick}</span>
            </label>
            <p style={{ marginTop: 8, fontSize: 12, color: 'var(--home-dim, rgba(255,255,255,0.5))' }}>{SHARE_PICTURES_WORDS.help}</p>
          </div>
        </div>
        ) : (
        <dl className={styles.recordList}>
          <RecordRow label="Allergies / medical" value={player.medicalNotes} kept={!pii} />
          {/* Name and number on their OWN rows (owner, §228 walk 2026-09-24): one link carrying
              "Sam Test · (905) 555-0143" wrapped mid-number on a phone, and only the number is the
              thing a tap should call — Guardian contact's own Name / Phone shape. */}
          <RecordRow label="Emergency contact" value={player.emergencyContactName} kept={!pii} />
          <RecordRow label="Emergency phone" value={displayPhone(player.emergencyContactPhone)} kept={!pii}
            href={isPhone && player.emergencyContactPhone ? telHref(player.emergencyContactPhone) : undefined} />
          {/* Shown to EVERY coach who can open the page, never "Kept to the head coach": the award window already tells
              any award-giver this player is left out, so hiding it here would contradict it (/design 2026-12-08). */}
          <RecordRow label={SHARE_PICTURES_WORDS.label}
            value={player.leaveOutOfSharePictures ? SHARE_PICTURES_WORDS.leftOut : SHARE_PICTURES_WORDS.included} />
        </dl>
        )}
      </CoachPageSection>

      {/* This player's guardians (Chunk D Slice 2). Rides `rosterPii`. Renders nothing at all while
          the guardian tier is switched off — the card draws its own disclosure for that reason. */}
      {caps && caps.rosterPii && (
        <PlayerGuardiansCard
          orgSlug={orgSlug}
          teamId={teamId}
          playerId={playerId}
          playerFirstName={player.playerFirstName}
          rosterGuardianEmail={player.guardianEmail ?? null}
        />
      )}

      {/* Documents — a player's signed waiver / medical consent needs BOTH `documents` and
          guardian-PII clearance. The routes are the real gate (they 403 either way); this keeps the
          surface from advertising a file the coach cannot open. */}
      {caps && canViewPlayerDocuments(caps) && (
        // Draws its own section so Upload can sit in the section head (§228 walk, 2026-09-24).
        <PlayerDocumentsSection
          orgSlug={orgSlug}
          teamId={teamId}
          playerId={playerId}
          canManage={canManagePlayerDocuments(caps)}
        />
      )}
      </>)}

      {/* ⚠ THE PILL IS OUTSIDE THE TABS ON PURPOSE. The form lives on Details, Family and the Notes
          tab's About note, but the state lives on this component — a coach who edits a field and
          switches tabs within the debounce still has a save coming, and a failed one must stay in
          view wherever they are. A writer's only: nothing is ever saved for a reader. */}
      {canWriteRoster && <SaveStatusPill saving={saving} dirty={dirty} error={saveError} onRetry={handleSave} />}

      {/* THE ROSTER SHEET (stage 5 · F2) — the switcher at 900 and below (navigation Phase 5b: the chrome's split,
          so a tablet too). The portal's sheet frame, fixed at the bar's top edge (Sheet Frame step 2),
          answering its own keys and back step (step 5). Picking saves first and goes, as the computer's list. */}
      {switchOpen && phoneNav && (
        <CoachPlayerSwitchSheet
          players={roster}
          currentPlayerId={playerId}
          hrefFor={playerHref}
          onPick={id => { void switchTo(id); }}
          onClose={closeSwitch}
          opener={nameButtonRef}
        />
      )}
      </>,
  );
}
