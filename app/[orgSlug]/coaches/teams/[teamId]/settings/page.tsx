'use client';
import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Archive, Settings } from 'lucide-react';
import { ageOrDivision } from '@/lib/team-order';
import StartNextSeasonModal from '@/components/coaches/StartNextSeasonModal';
import CoachPageHeader from '@/components/coaches/CoachPageHeader';
import TeamTagShelf from '@/components/coaches/TeamTagShelf';
import CoachCollapseSection from '@/components/coaches/CoachCollapseSection';
import TeamDocumentsLookCard from '@/components/coaches/TeamDocumentsLookCard';
import TeamPlanCoverageCard from '@/components/coaches/TeamPlanCoverageCard';
import DuesReminderPreviewModal from '@/components/coaches/DuesReminderPreviewModal';
import DuesMoneySettingRows from '@/components/coaches/DuesMoneySettingRows';
import { canViewMoney, canWriteMoney, canConfigureTeam, type CoachCapabilities } from '@/lib/coach-capabilities';
import { patchAccountingSetting, fetchAccountingSettings } from '@/lib/coach-accounting-settings';
import {
  CREDIT_MODE_SENTENCES, normalizeCreditApplicationMode, type CreditApplicationMode,
} from '@/lib/dues-credits';
import type { LineupSettings } from '@/lib/types';
import type { ScheduleVisibility } from '@/lib/family-access';
import { ARRIVAL_PRESET_MINUTES, arrivalPresetLabel } from '@/lib/coach-arrival';
import LoadingState from '@/components/shared/LoadingState';
import { usePlanGating } from '@/lib/use-plan-gating';
import { isPlanOpen } from '@/lib/plan-config';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import { FamilyAnswersSettingRow, type FamilyAnswersSettingData } from '@/components/coaches/FamilyAnswersSettingRow';
import ClubSiteOffNotice from '@/components/coaches/ClubSiteOffNotice';
import CoachPublicPageDoor, { VISIBILITY_LABEL } from '@/components/coaches/CoachPublicPageDoor';
import type { CoachNamesPolicy } from '@/lib/coach-names-policy';
import { useOrg } from '@/lib/org-context';
import RenameTeamWindow from '@/components/admin/kit/club/RenameTeamWindow';
import type { RenameChoices } from '@/lib/season-team-name';
import { NAME_MAX } from '@/lib/workspace-identity';
import WebAddressWindow from '@/app/[orgSlug]/admin/tournaments/settings/WebAddressWindow';
import BirthdayCutoffWindow from '@/components/coaches/BirthdayCutoffWindow';
import { TEAM_ORGANIZATION_WORDS as OW } from '@/lib/workspace-identity-words';
import { WEB_ADDRESS_WORDS } from '@/lib/web-address-words';
import { cutoffWords, type Cutoff } from '@/lib/born-years';
import { sportLabel } from '@/lib/sports';

interface SettingsData {
  planCoverage: { clubName: string } | null;
  /** Team settings › Organization's rows (Settings in both workspaces Session 2): a standalone workspace's name, web
   *  address and birthday date. Null for a club's team. `canChange` is the workspace owner (A3). */
  organization: {
    canChange: boolean;
    workspaceName: string;
    webAddress: string;
    birthday: { sport: string; cutoff: Cutoff };
    /** The team's seasons, names only, for the rename window (Club Website Stage 8 follow-ups, Session 5). */
    seasons?: { name: string; year: number; status: string; teamName: string | null }[];
  } | null;
  team: { id: string; name: string; division: string | null; sport: string };
  /** A CLUB team's age group (Team Structure Stage 1, tab 5), read server-side from its birth years; null on a standalone
   *  team, which keeps its typed division. `name` null = "Age not set". */
  ageGroup: { name: string | null; seasonYear: number | null; born: string | null } | null;
  season: { id: string; name: string; year: number; status: string; lineupSettings: LineupSettings | null };
  nextYearDefault: number;
  scope: {
    isStandalone: boolean;
    isHeadCoach: boolean;
    canManageSeasons: boolean;
    canEditDivision: boolean;
  };
  /** Club Shared Book. `showSwitch` false ⇒ the whole section is absent — either the club is
   *  not on the Club plan, or its admin has not turned sharing on. Never a locked tease. */
  clubBook: { showSwitch: boolean; sharing: boolean; canEdit: boolean };
  /** Who outside the staff sees games and practices. Null ⇒ not a premium team ⇒ the row is
   *  absent (never locked), exactly like `clubBook`. Moved here from the Roster page's retired
   *  "Team family access" card (2026-09-12). */
  scheduleVisibility: { value: ScheduleVisibility; canEdit: boolean } | null;
  /** "Families say if they're coming" (Signed-in family accounts Stage 4b). Null ⇒ the row does not exist (no family layer, the
   *  guardian tier off, or no live season). Shown only where Schedule visibility is shown. */
  familyAnswers: FamilyAnswersSettingData | null;
  /** The club's public site is off, so the team's public page opens for no one (Club Tier Stage 4a, S4-08). */
  clubSiteOff: boolean;
  /** "Your team's public page" + the caller's OWN name switch (Club Tier 4c-2 Part B). Null ⇒ no public team page in
   *  the plan ⇒ both absent. Served to every coach: each decides about their own name. */
  publicPage: {
    path: string; showMyName: boolean;
    /** The club's choice (mig 352) and what it means for this coach — computed on the server. */
    namesPolicy: CoachNamesPolicy; ownSwitchApplies: boolean; listedByClub: boolean;
  } | null;
  /** The team's arrival habit (mig 307): minutes before a game / a practice a new event starts at. */
  arrivalDefaults: { game: number | null; practice: number | null; canEdit: boolean };
  /** Null when this coach has no money access — the server omits the figures entirely. */
  money: {
    autoRemindersEnabled: boolean; creditApplication: string; defaultPlayerCreditPercent?: number;
    /** What the team was holding when this season started (mig 262). Null = nothing carried. */
    openingBalance?: number | null;
    /** The season it was carried from — the provenance line, absent on a hand-set figure. */
    openingBalanceFrom?: string | null;
  } | null;
  capabilities?: CoachCapabilities;
}

/** The season's opening balance, in the settings row's own voice. */
function fmtMoney(n: number): string {
  return `$${n.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft', active: 'Active', completed: 'Completed', archived: 'Archived',
};

// The three words on the control live with the door (VISIBILITY_LABEL): one table for the control and its sentence.

/** One sentence per setting, stating what it DOES rather than restating its name. Each names
 *  the consequence a coach can actually observe: the family schedule, the public team page. */
const VISIBILITY_HELP: Record<ScheduleVisibility, string> = {
  staff: 'Only your coaching staff can see games and practices. Connected families see a quiet “not available” message until you switch back.',
  families: 'Your coaching staff and connected families can see games and practices. The public sees nothing.',
  public_link: 'Connected families see games and practices. Anyone who visits your team’s public page sees games and tournaments only — practices and team events are never public.',
};

export default function TeamSettingsPage({
  params,
}: {
  params: Promise<{ orgSlug: string; teamId: string }>;
}) {
  const { orgSlug, teamId } = use(params);
  const base = `/${orgSlug}/coaches/teams/${teamId}`;
  // The "Join a club" row promises everything comes with the team, so it shows only while Club is open for sale (owner
  // ruling (c), 2026-11-19); not yet read counts as closed. A request that already exists still reaches the coach by
  // the Overview banner and the bell.
  const clubOpen = isPlanOpen(usePlanGating() ?? {}, 'club');
  const router = useRouter();
  const { refresh: refreshOrg } = useOrg();
  // Organization's three windows (Settings in both workspaces Session 2).
  const [orgWindow, setOrgWindow] = useState<'name' | 'address' | 'birthday' | null>(null);

  const [data, setData] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [division, setDivision] = useState('');
  const [savingDivision, setSavingDivision] = useState(false);
  const [divisionMsg, setDivisionMsg] = useState('');
  const [divisionError, setDivisionError] = useState('');

  // P3 lineup-rules caps (strings for the number inputs; '' = that rule is off).
  const [caps, setCaps] = useState({ maxPos: '', pitcher: '', minPlay: '' });
  const [savingCaps, setSavingCaps] = useState(false);
  const [capsMsg, setCapsMsg] = useState('');
  const [capsError, setCapsError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);

  // Club Shared Book — the head coach's switch.
  const [savingShare, setSavingShare] = useState(false);
  const [shareError, setShareError] = useState('');
  const [savingVisibility, setSavingVisibility] = useState(false);
  const [visibilityError, setVisibilityError] = useState('');
  const [savingArrival, setSavingArrival] = useState<'game' | 'practice' | null>(null);
  const [arrivalError, setArrivalError] = useState('');
  const [arrivalMsg, setArrivalMsg] = useState('');

  /**
   * The arrival habit (mig 307, Arrival & Places D2) — optimistic like the visibility switch: the
   * dropdown is the answer to the question the coach just asked; a failure re-reads the server.
   */
  async function changeArrivalDefault(kind: 'game' | 'practice', raw: string) {
    const next = raw === '' ? null : Number(raw);
    setSavingArrival(kind);
    setArrivalError('');
    setArrivalMsg('');
    setData(prev => prev ? { ...prev, arrivalDefaults: { ...prev.arrivalDefaults, [kind]: next } } : prev);
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ arrivalDefaults: { [kind]: next } }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? 'Could not save the arrival default.');
      const saved = json.arrivalDefaults as { game: number | null; practice: number | null } | undefined;
      if (saved) setData(prev => prev ? { ...prev, arrivalDefaults: { ...prev.arrivalDefaults, ...saved } } : prev);
      setArrivalMsg('Saved');
    } catch (e) {
      setArrivalError(e instanceof Error ? e.message : 'Could not save the arrival default.');
      await load();
    } finally {
      setSavingArrival(null);
    }
  }

  /**
   * Money group. These two settings used to live at the bottom of the dues page, where a
   * coach met them every time they came to chase a payment — a set-once decision charging
   * rent on a daily screen. The dues page keeps a read-only line stating what they are;
   * this is where they change (owner call 2026-08-14).
   *
   * The VALUES arrive with the team payload (the route already holds them; a second request
   * would re-resolve the same auth, team and season to read two fields). The WRITE goes to the
   * money route through the shared helper, so this screen and the dues page cannot drift on
   * what a save does.
   */
  const [autoReminders, setAutoReminders] = useState<boolean | null>(null);
  const [autoRemindersSaving, setAutoRemindersSaving] = useState(false);
  const [creditMode, setCreditMode] = useState<CreditApplicationMode | null>(null);
  const [creditModeSaving, setCreditModeSaving] = useState(false);
  const [moneyError, setMoneyError] = useState('');
  const [reminderPreviewOpen, setReminderPreviewOpen] = useState(false);
  /** The team's standard split. A DRAFT + a saved value, because this is a typed field rather
   *  than a switch: it saves when the coach leaves it, and a rejected save must put the real
   *  number back rather than leave a typo on screen looking authoritative. */
  const [defaultCredit, setDefaultCredit] = useState(0);
  const [defaultCreditDraft, setDefaultCreditDraft] = useState('0');
  const [defaultCreditSaving, setDefaultCreditSaving] = useState(false);
  /* ⚠ NULL IS A STATE, NOT A MISSING NUMBER (mig 262). A season that carried nothing reads null and
     the row says so in words; a season carried at exactly zero reads 0 and shows a figure. */
  const [opening, setOpening] = useState<number | null>(null);
  const [openingFrom, setOpeningFrom] = useState<string | null>(null);
  const [openingDraft, setOpeningDraft] = useState('');
  const [openingEditing, setOpeningEditing] = useState(false);
  const [openingSaving, setOpeningSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}`);
      if (!res.ok) throw new Error('Settings could not be loaded');
      const json: SettingsData = await res.json();
      setData(json);
      setDivision(json.team.division ?? '');
      const ls = json.season.lineupSettings;
      setCaps({
        maxPos: ls?.maxInningsPerPosition != null ? String(ls.maxInningsPerPosition) : '',
        pitcher: ls?.pitcherMaxInningsDefault != null ? String(ls.pitcherMaxInningsDefault) : '',
        minPlay: ls?.minInningsPerPlayer != null ? String(ls.minInningsPerPlayer) : '',
      });

      // Absent for a coach without money access — the group simply doesn't render.
      if (json.money) {
        setAutoReminders(json.money.autoRemindersEnabled ?? true);
        // Normalize at the fetch boundary (mirror of the server's mapper) so everything below
        // trusts the state as a real mode.
        setCreditMode(normalizeCreditApplicationMode(json.money.creditApplication));
        const pct = Number(json.money.defaultPlayerCreditPercent ?? 0);
        setDefaultCredit(pct);
        setDefaultCreditDraft(String(pct));
        const carried = json.money.openingBalance ?? null;
        setOpening(carried);
        setOpeningFrom(json.money.openingBalanceFrom ?? null);
        setOpeningDraft(carried === null ? '' : String(carried));
      }
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Settings could not be loaded');
    } finally {
      setLoading(false);
    }
  }, [orgSlug, teamId]);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  async function saveDivision(e: React.FormEvent) {
    e.preventDefault();
    setSavingDivision(true);
    setDivisionMsg('');
    setDivisionError('');
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ division: division.trim() || null }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDivisionError(json.error ?? 'Could not save the division.');
        return;
      }
      setDivision(json.division ?? '');
      setData(prev => prev ? { ...prev, team: { ...prev.team, division: json.division ?? null } } : prev);
      setDivisionMsg('Saved');
    } catch {
      setDivisionError('Could not save the division.');
    } finally {
      setSavingDivision(false);
    }
  }

  async function saveCaps(e: React.FormEvent) {
    e.preventDefault();
    setSavingCaps(true);
    setCapsMsg('');
    setCapsError('');
    const num = (s: string) => (s.trim() === '' ? null : Number(s));
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lineupSettings: {
            maxInningsPerPosition: num(caps.maxPos),
            pitcherMaxInningsDefault: num(caps.pitcher),
            minInningsPerPlayer: num(caps.minPlay),
          },
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) { setCapsError(json.error ?? 'Could not save.'); return; }
      const ls: LineupSettings | null = json.lineupSettings ?? null;
      setCaps({
        maxPos: ls?.maxInningsPerPosition != null ? String(ls.maxInningsPerPosition) : '',
        pitcher: ls?.pitcherMaxInningsDefault != null ? String(ls.pitcherMaxInningsDefault) : '',
        minPlay: ls?.minInningsPerPlayer != null ? String(ls.minInningsPerPlayer) : '',
      });
      setData(prev => prev ? { ...prev, season: { ...prev.season, lineupSettings: ls } } : prev);
      setCapsMsg('Saved');
    } catch {
      setCapsError('Could not save.');
    } finally {
      setSavingCaps(false);
    }
  }

  async function changeVisibility(next: ScheduleVisibility) {
    const current = data?.scheduleVisibility?.value;
    if (!current || next === current) return;
    setSavingVisibility(true);
    setVisibilityError('');
    // Optimistic, like the club-book switch: the control is the answer to the question the coach
    // just asked. A failure re-reads the server's answer rather than assuming the old value.
    setData(prev => prev?.scheduleVisibility ? { ...prev, scheduleVisibility: { ...prev.scheduleVisibility, value: next } } : prev);
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scheduleVisibility: next }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? 'Could not change who can see the schedule.');
      // The server's word, not the optimistic guess — same discipline as the club-book switch.
      const saved = json.scheduleVisibility as ScheduleVisibility | undefined;
      if (saved) setData(prev => prev?.scheduleVisibility ? { ...prev, scheduleVisibility: { ...prev.scheduleVisibility, value: saved } } : prev);
    } catch (e) {
      setVisibilityError(e instanceof Error ? e.message : 'Could not change who can see the schedule.');
      await load();
    } finally {
      setSavingVisibility(false);
    }
  }

  /** The caller's own "Show my name on the team's public page". On a failure, re-read the server's answer for THIS
   *  switch only (the club-book switch's reason: a committed write whose response was lost must not read as off) —
   *  never `load()`, which shows the page's loading state and would unmount the door with its Retry pill. */
  async function saveShowMyName(next: boolean): Promise<void> {
    const url = `/api/coaches/${orgSlug}/teams/${teamId}`;
    try {
      const res = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ showMyName: next }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? 'Couldn’t save');
      const saved = json.showMyName === true;
      setData(prev => prev?.publicPage ? { ...prev, publicPage: { ...prev.publicPage, showMyName: saved } } : prev);
    } catch (e) {
      const fresh = await fetch(url).then(r => (r.ok ? r.json() : null)).catch(() => null) as Pick<SettingsData, 'publicPage'> | null;
      if (fresh?.publicPage) setData(prev => (prev ? { ...prev, publicPage: fresh.publicPage } : prev));
      throw e;
    }
  }


  async function toggleClubBookSharing(next: boolean) {
    setSavingShare(true);
    setShareError('');
    // Optimistic: the switch is the answer to a question the coach just asked. A failure
    // reverts it and says so — sharing state must never LOOK on while it is off.
    setData(prev => prev ? { ...prev, clubBook: { ...prev.clubBook, sharing: next } } : prev);
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shareClubBook: next }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? 'Could not change sharing.');
      setData(prev => prev ? { ...prev, clubBook: { ...prev.clubBook, sharing: json.shareClubBook === true } } : prev);
    } catch (e) {
      setShareError(e instanceof Error ? e.message : 'Could not change sharing.');
      // ⚠ Re-read the SERVER's answer rather than assuming the pre-toggle value. A request that
      // committed but whose response was lost would otherwise leave this switch reading "Not
      // sharing" while the club could in fact read this team's notes — of the two ways to be
      // wrong, that is the one that matters, so the recovery asks rather than guesses.
      await load();
    } finally {
      setSavingShare(false);
    }
  }

  /**
   * Both money settings save on change — a choice has nothing left to type.
   *
   * Optimistic: the description under each row restates the choice, so a control that visibly
   * snapped back until the request landed would read as the product rejecting the coach's answer.
   *
   * ⚠ On failure it RE-READS THE SERVER rather than reverting to a captured value. Chaining a
   * local `previous` is unsound the moment two saves overlap and both fail — the second revert
   * restores the first save's optimistic value, and the switch ends up disagreeing with the
   * database (the full trace is on `fetchAccountingSettings`). Of the two ways to be wrong,
   * "reminders look off while the schedule still emails families" is the one that matters.
   */
  async function resyncMoneySettings() {
    const fresh = await fetchAccountingSettings(orgSlug, teamId);
    if (!fresh) return; // offline — keep the screen as-is and let the error stand
    setAutoReminders(fresh.autoRemindersEnabled);
    setCreditMode(fresh.creditApplication);
    // The typed field resyncs too: a failure in one of the switches must not leave a stale
    // number beside them, and the draft follows so the input shows what the server actually has.
    setDefaultCredit(fresh.defaultPlayerCreditPercent);
    setDefaultCreditDraft(String(fresh.defaultPlayerCreditPercent));
    setOpening(fresh.openingBalance);
    setOpeningFrom(fresh.openingBalanceFrom);
    setOpeningDraft(fresh.openingBalance === null ? '' : String(fresh.openingBalance));
  }

  /**
   * Save what the team was holding when this season started.
   *
   * ⚠⚠ THIS ONE CHANGES CASH ON HAND, which is why it is a form with a Save rather than a
   * save-on-blur field like the credit split beside it: a treasurer tabbing through the Money group
   * must not silently move the figure the register, the report and the Money hub all start from.
   * ⚠ AN EMPTY FIELD CLEARS IT — back to a season that carried nothing, no opening line anywhere.
   * ⚠ AND THE PROVENANCE GOES WITH THE EDIT (the server drops it): once the coach has changed the
   * number, "Carried from …" is a sentence vouching for a figure nobody carried.
   */
  async function saveOpening() {
    const raw = openingDraft.trim().replace(/[$,]/g, '');
    const next = raw === '' ? null : Number(raw);
    if (next !== null && !Number.isFinite(next)) {
      setMoneyError('Enter the money the team was holding when this season started, or leave it empty.');
      return;
    }
    setOpeningSaving(true);
    setMoneyError('');
    try {
      await patchAccountingSetting(orgSlug, teamId, { openingBalance: next });
      setOpening(next);
      setOpeningFrom(null);
      setOpeningDraft(next === null ? '' : String(next));
      setOpeningEditing(false);
    } catch (e) {
      setMoneyError(e instanceof Error ? e.message : 'Could not save that setting.');
      await resyncMoneySettings();
    } finally {
      setOpeningSaving(false);
    }
  }

  async function toggleAutoReminders(enabled: boolean) {
    setAutoReminders(enabled);
    setAutoRemindersSaving(true);
    setMoneyError('');
    try {
      await patchAccountingSetting(orgSlug, teamId, { autoRemindersEnabled: enabled });
    } catch (e) {
      setMoneyError(e instanceof Error ? e.message : 'Could not save that setting.');
      await resyncMoneySettings();
    } finally {
      setAutoRemindersSaving(false);
    }
  }

  async function saveCreditMode(mode: CreditApplicationMode) {
    setCreditMode(mode);
    setCreditModeSaving(true);
    setMoneyError('');
    try {
      await patchAccountingSetting(orgSlug, teamId, { creditApplication: mode });
    } catch (e) {
      setMoneyError(e instanceof Error ? e.message : 'Could not save that setting.');
      await resyncMoneySettings();
    } finally {
      setCreditModeSaving(false);
    }
  }

  /**
   * Save the team's standard split when the coach leaves the field.
   *
   * ⚠ A REJECTED SAVE PUTS THE REAL NUMBER BACK. Unlike the two switches beside it this is free
   * text, so a refused value would otherwise sit on screen looking like the setting — and the
   * next form would pre-fill from something the server never accepted. Nothing is sent when the
   * value has not actually changed, so tabbing through the field is silent.
   */
  async function saveDefaultCredit() {
    const pct = Number(defaultCreditDraft);
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
      setMoneyError('Default player credit must be between 0 and 100.');
      setDefaultCreditDraft(String(defaultCredit));
      return;
    }
    if (pct === defaultCredit) { setMoneyError(''); return; }
    setDefaultCreditSaving(true);
    setMoneyError('');
    try {
      await patchAccountingSetting(orgSlug, teamId, { defaultPlayerCreditPercent: pct });
      setDefaultCredit(pct);
      setDefaultCreditDraft(String(pct));
    } catch (e) {
      setMoneyError(e instanceof Error ? e.message : 'Could not save that setting.');
      setDefaultCreditDraft(String(defaultCredit));
    } finally {
      setDefaultCreditSaving(false);
    }
  }

  /** Team name (A5): the team and the workspace are renamed together on the server; the page adopts the new name, and the
   *  sidebar's team list and the organization's name are read again. */
  async function saveTeamName(name: string, choices: RenameChoices): Promise<string | null> {
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, runningSeason: choices.runningKeepsOld ? 'old' : 'new', fixPast: choices.fixPast }),
      });
      const json = await res.json().catch(() => ({})) as { name?: string; workspaceName?: string | null; error?: string };
      if (!res.ok) return res.status === 400 && json.error ? json.error : OW.nameWindow.failed;
      const saved = json.name ?? name;
      setData(prev => prev ? {
        ...prev,
        team: { ...prev.team, name: saved },
        organization: prev.organization
          ? { ...prev.organization, workspaceName: json.workspaceName ?? prev.organization.workspaceName }
          : prev.organization,
      } : prev);
      setOrgWindow(null);
      void refreshOrg();
      router.refresh();
      return null;
    } catch {
      return OW.nameWindow.failed;
    }
  }

  if (loading) return <LoadingState label="Loading team settings…" />;
  if (loadError || !data) {
    return (
      <div className={styles.notAssigned}>
        <h2>Settings unavailable</h2>
        <p>{loadError || 'This team could not be loaded.'}</p>
      </div>
    );
  }

  const { team, season, nextYearDefault, scope } = data;
  const capabilities = data.capabilities;

  /**
   * ⚠ Two DIFFERENT doors open this page, and they must not be conflated.
   *
   * The five original groups belong to whoever could already reach Settings (head coach, or an
   * assistant who manages the schedule). The Money group belongs to money access — which is a
   * separate grant, and the reason the nav now lets a money coach in at all. Rendering the
   * originals for a money-only coach would hand a team treasurer the lineup rules and the
   * organization link, which is a widening nobody asked for.
   */
  // Fail-open while capabilities are still absent — every route enforces server-side regardless.
  const showTeamGroups = !capabilities || canConfigureTeam(capabilities);
  // The one "age group or Division" decision (Team Structure Stage 3b, ruling an): the route sends `ageGroup` only for a club
  // team whose club checked its age list. Age group (or none) → the read-only section; otherwise the Division form.
  const shownAge = data ? ageOrDivision(!!data.ageGroup, data.ageGroup ? { group: data.ageGroup.name } : null, data.team.division) : null;
  const ageSection = shownAge?.kind === 'age' || shownAge?.kind === 'notSet';
  const hasMoneyAccess = !capabilities || canViewMoney(capabilities);
  const moneyCanWrite = !capabilities || canWriteMoney(capabilities);
  // Kept as two inline checks at the render site rather than folded in here, so the compiler
  // narrows the two nullable settings for the rows below instead of taking them on trust.
  const showMoney = hasMoneyAccess && autoReminders !== null && creditMode !== null;
  // Sharing's two TEAM-WIDE rows belong to whoever configures the team; the door and the name switch, to every coach
  // (Club Tier 4c-2 Part B). Decided once, so the section's gate, its summary and its rows cannot disagree.
  const visibilityRow = showTeamGroups ? data.scheduleVisibility : null;
  const bookRow = showTeamGroups && data.clubBook.showSwitch;

  // ── Collapsed-header value summaries ───────────────────────────────────────────
  // Each group states what it is currently SET TO, so the CLOSED page answers more than the old
  // open one did. Keep them terse — the meta slot sits beside the group name.
  //
  // ⚠ EVERY ONE OF THESE READS THE SAVED VALUE, never a form draft. The lineup caps were built
  // from `caps` — the same state the number inputs are bound to — so typing "5" into a rule and
  // walking away without saving left the header announcing "5 at a position" for a rule that was
  // never persisted. A summary whose whole job is to say what is set must not report what was
  // merely typed. (Division already did this correctly, reading `team.division` rather than the
  // `division` input; the Depth Chart's caps bar reads the saved settings for the same reason.)
  const savedCaps = season.lineupSettings;
  const capBits = [
    savedCaps?.maxInningsPerPosition != null ? `${savedCaps.maxInningsPerPosition} at a position` : null,
    savedCaps?.pitcherMaxInningsDefault != null ? `${savedCaps.pitcherMaxInningsDefault} pitching` : null,
    savedCaps?.minInningsPerPlayer != null ? `${savedCaps.minInningsPerPlayer} minimum` : null,
  ].filter(Boolean);
  const lineupSummary = capBits.length ? capBits.join(' · ') : 'No rules set';
  // The closed header states the group's condition (the 2026-08-14 ruling). The third clause is
  // conditional: a team that has never set a standard split has nothing to say about one, and
  // "0% to players" on every team that ignores the field would be noise pretending to be a fact.
  const moneySummary = autoReminders !== null && creditMode !== null
    ? [
        autoReminders ? 'Reminders on' : 'Reminders off',
        CREDIT_MODE_SENTENCES[creditMode].toLowerCase(),
        ...(defaultCredit > 0 ? [`${defaultCredit}% to players by default`] : []),
      ].join(' · ')
    : '';

  return (
    <div className={styles.page}>
      {/* Page-header ruling 2026-08-11: the team-name line retires into the masthead that already
          carries it; the page gains the section icon its siblings all have.
          Chunk B (P1 #17): the one door of the five that had NO guide to open. Rather than point
          a "?" at the help hub — a table of contents where the coach expected an answer about
          this screen — the guide was written in the same unit of work. */}
      <CoachPageHeader
        icon={Settings}
        title="Team settings"
        helpLabel="Team settings"
        help={{ module: 'coaches', sectionIds: ['premium-team-settings'], fullGuideHref: `/${orgSlug}/coaches/help#premium-team-settings` }}
      />

      <div className={styles.settingsStack}>
        <TeamPlanCoverageCard clubName={data.planCoverage?.clubName ?? null} />

        {/* ── Team ─────────────────────────────────────────────────────────── */}
        {/* A CLUB team (Team Structure Stage 1, gate drawing tab 5): the age group the club's list gives the team, read-only,
            with the birth years behind it. The club sets it through the team's birth years; the coach has nothing to type. */}
        {showTeamGroups && ageSection && data.ageGroup && (
          <CoachCollapseSection
            sectionId="team"
            title="Team"
            defaultOpen={false}
            meta={data.ageGroup.name ?? 'Age not set'}
          >
            <p className={styles.settingWho}>Your club sets the age group from the team’s birth years.</p>
            <div className={styles.settingRows}>
              <div className={styles.settingRow}>
                <div className={styles.settingRowMain}>
                  <span className={styles.settingRowLabel}>Age group</span>
                  {data.ageGroup.seasonYear != null && (
                    <span className={styles.settingRowDesc}>For the {data.ageGroup.seasonYear} season</span>
                  )}
                </div>
                <div className={styles.settingRowCtl}>
                  <span className={styles.settingRowLabel}>{data.ageGroup.name ?? 'Age not set'}</span>
                  {data.ageGroup.born && <span className={styles.settingRowDesc}>{data.ageGroup.born}</span>}
                </div>
              </div>
            </div>
          </CoachCollapseSection>
        )}
        {showTeamGroups && !ageSection && (
          <CoachCollapseSection
            sectionId="team"
            title="Team"
            defaultOpen={false}
            meta={team.division || 'No division set'}
          >
            <p className={styles.settingWho}>
              {scope.canEditDivision
                ? 'Head coach only.'
                : scope.isStandalone
                  ? 'Only the head coach can change the division.'
                  : 'Division is managed by your club admin.'}
            </p>
            <form onSubmit={saveDivision} className={styles.settingRows}>
              <div className={styles.settingRow}>
                <div className={styles.settingRowMain}>
                  <span className={styles.settingRowLabel}>Division</span>
                  <span className={styles.settingRowDesc}>
                    A short label for your competitive level, e.g. &ldquo;U13 Tier 1&rdquo;.
                  </span>
                </div>
                <div className={styles.settingRowCtl}>
                  {scope.canEditDivision ? (
                    <>
                      <input
                        className={styles.input}
                        aria-label="Division"
                        value={division}
                        maxLength={30}
                        placeholder="e.g. U13 Tier 1"
                        style={{ width: 'auto', minWidth: 180, minHeight: 44 }}
                        onChange={e => { setDivision(e.target.value); setDivisionMsg(''); }}
                      />
                      <button type="submit" className={styles.btnPrimary} disabled={savingDivision} style={{ whiteSpace: 'nowrap' }}>
                        {savingDivision ? 'Saving...' : 'Save'}
                      </button>
                      {divisionMsg && <span className={styles.settingRowSaved}>{divisionMsg}</span>}
                    </>
                  ) : (
                    <span className={styles.settingRowDesc}>
                      {team.division || 'No division set'}
                    </span>
                  )}
                </div>
              </div>
              {divisionError && (
                <div className={styles.settingRow}>
                  <p className={styles.errorText} style={{ margin: 0 }}>{divisionError}</p>
                </div>
              )}
            </form>
          </CoachCollapseSection>
        )}

        {/* ── How your documents look ──────────────────────────────────────
            The team layer of document branding (PDF Export Quality decisions 7–8; approved
            mockup 2026-08-22 is the spec). Self-contained: fetches its own data, renders
            NOTHING on plans without PDF customization — absent, never a locked tease. */}
        {showTeamGroups && (
          <TeamDocumentsLookCard
            orgSlug={orgSlug}
            teamId={teamId}
            teamName={team.name}
            seasonName={season.name}
          />
        )}

        {/* ── Season ───────────────────────────────────────────────────────── */}
        {showTeamGroups && (
          <CoachCollapseSection
            sectionId="season"
            title="Season"
            defaultOpen={false}
            meta={`${season.name} · ${STATUS_LABEL[season.status] ?? season.status}`}
          >
            <p className={styles.settingWho}>
              {scope.canManageSeasons
                ? 'Head coach only. Starting a season cannot be undone.'
                : scope.isStandalone
                  ? 'Only the head coach can start a new season.'
                  : 'Your club admin manages seasons for this team.'}
            </p>
            <div className={styles.settingRows}>
              {scope.canManageSeasons && (
                <div className={styles.settingRow}>
                  <div className={styles.settingRowMain}>
                    <span className={styles.settingRowLabel}>Start next season</span>
                    <span className={styles.settingRowDesc}>
                      {/* Stage 14a: the window ASKS who comes — the roster no longer carries by itself. */}
                      Asks whether the same players are moving up or a new group is starting; the schedule
                      starts fresh; and {season.name} closes into one page — its wrap-up, results, roster, awards,
                      practices and money.
                    </span>
                  </div>
                  <div className={styles.settingRowCtl}>
                    <button type="button" className={styles.btnPrimary} onClick={() => setModalOpen(true)}>
                      Start next season
                    </button>
                  </div>
                </div>
              )}
              <div className={styles.settingRow}>
                <div className={styles.settingRowMain}>
                  <span className={styles.settingRowLabel}>Past seasons</span>
                  <span className={styles.settingRowDesc}>
                    Every result and money record from the seasons this team has finished.
                  </span>
                </div>
                <div className={styles.settingRowCtl}>
                  {/* 44px floor — this and "Save rules" below were both already under it and
                      baselined as accepted debt. The page was rebuilt around them in this change
                      and the floor is being enforced on its new controls, so they are fixed here
                      rather than carried forward into two more baseline entries. */}
                  <Link
                    href={`${base}/history`}
                    className={styles.btnSecondary}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', minHeight: 44 }}
                  >
                    <Archive size={15} /> Season Review
                  </Link>
                </div>
              </div>
            </div>
          </CoachCollapseSection>
        )}

        {/* ── Game day ─────────────────────────────────────────────────────── */}
        {showTeamGroups && (
          <CoachCollapseSection
            sectionId="lineup-rules"
            title="Game day"
            defaultOpen={false}
            meta={lineupSummary}
          >
            <p className={styles.settingWho}>
              Season defaults the game-day Auto-fill follows. Leave a field blank to turn that rule
              off — you can override any of these for a single game in the Auto-fill menu.
            </p>
            <form onSubmit={saveCaps} className={styles.settingRows}>
              {[
                { key: 'maxPos' as const, label: 'Max innings at one position',
                  hint: 'Forces rotation so more players get a turn at each spot.' },
                { key: 'pitcher' as const, label: 'Pitching innings cap',
                  hint: 'Default arm-care limit per pitcher. A player’s own pitcher cap still applies (stricter wins).' },
                { key: 'minPlay' as const, label: 'Minimum innings per player',
                  hint: 'Everyone gets at least this many innings on the field.' },
              ].map(f => (
                <div key={f.key} className={styles.settingRow}>
                  <div className={styles.settingRowMain}>
                    <label className={styles.settingRowLabel} htmlFor={`cap-${f.key}`}>{f.label}</label>
                    <span className={styles.settingRowDesc}>{f.hint}</span>
                  </div>
                  <div className={styles.settingRowCtl}>
                    <input
                      id={`cap-${f.key}`}
                      className={styles.input}
                      type="number"
                      min={1}
                      max={12}
                      placeholder="Off"
                      style={{ width: 100, minHeight: 44 }}
                      value={caps[f.key]}
                      onChange={e => { setCaps(c => ({ ...c, [f.key]: e.target.value })); setCapsMsg(''); }}
                    />
                  </div>
                </div>
              ))}
              <div className={styles.settingRow}>
                <div className={styles.settingRowMain}>
                  <span className={styles.settingRowDesc}>Changes apply to every game from now on.</span>
                </div>
                <div className={styles.settingRowCtl}>
                  {capsMsg && <span className={styles.settingRowSaved}>{capsMsg}</span>}
                  {capsError && <span className={styles.errorText}>{capsError}</span>}
                  <button type="submit" className={styles.btnPrimary} disabled={savingCaps} style={{ whiteSpace: 'nowrap', minHeight: 44 }}>
                    {savingCaps ? 'Saving...' : 'Save rules'}
                  </button>
                </div>
              </div>
            </form>
          </CoachCollapseSection>
        )}

        {/* ── Schedule: the arrival habit (mig 307) — set once, every new game / practice starts there ── */}
        {showTeamGroups && data.arrivalDefaults && (
          <CoachCollapseSection
            sectionId="schedule"
            title="Schedule"
            defaultOpen={false}
            meta={[
              data.arrivalDefaults.game ? `Games: ${arrivalPresetLabel(data.arrivalDefaults.game)}` : null,
              data.arrivalDefaults.practice ? `Practices: ${arrivalPresetLabel(data.arrivalDefaults.practice)}` : null,
            ].filter(Boolean).join(' · ') || 'No arrival default'}
          >
            <p className={styles.settingWho}>
              When the team is expected before a game or a practice. Every new one starts here — change it on any
              event, and nothing already on the calendar moves.
            </p>
            <div className={styles.settingRows}>
              {([
                { key: 'game' as const, label: 'Arrive before a game', hint: 'Games and tournament games. Blank asks nothing.' },
                { key: 'practice' as const, label: 'Arrive before a practice', hint: 'Blank asks nothing.' },
              ]).map(row => (
                <div key={row.key} className={styles.settingRow}>
                  <div className={styles.settingRowMain}>
                    <label className={styles.settingRowLabel} htmlFor={`arrival-${row.key}`}>{row.label}</label>
                    <span className={styles.settingRowDesc}>{row.hint}</span>
                  </div>
                  <div className={styles.settingRowCtl}>
                    <select
                      id={`arrival-${row.key}`}
                      className={styles.select}
                      style={{ minWidth: 190, minHeight: 44 }}
                      value={data.arrivalDefaults[row.key] ?? ''}
                      disabled={!data.arrivalDefaults.canEdit || savingArrival === row.key}
                      onChange={e => void changeArrivalDefault(row.key, e.target.value)}
                    >
                      <option value="">None</option>
                      {ARRIVAL_PRESET_MINUTES.map(m => <option key={m} value={m}>{arrivalPresetLabel(m)}</option>)}
                    </select>
                  </div>
                </div>
              ))}
              {(arrivalMsg || arrivalError) && (
                <div className={styles.settingRow}>
                  <div className={styles.settingRowMain}>
                    {arrivalMsg && <span className={styles.settingRowSaved} role="status">{arrivalMsg}</span>}
                    {arrivalError && <span className={styles.errorText} role="alert">{arrivalError}</span>}
                  </div>
                </div>
              )}
            </div>
          </CoachCollapseSection>
        )}

        {/* ── Money (the two dues settings, moved off the dues page) ────────── */}
        {showMoney && (
          <CoachCollapseSection
            sectionId="money"
            title="Money"
            defaultOpen={false}
            meta={moneySummary}
          >
            <p className={styles.settingWho}>
              How dues behave for this season. {moneyCanWrite
                ? 'Set once — the dues page states what you chose.'
                : 'You have view-only access to team finances.'}
            </p>
            <div className={styles.settingRows}>
              <DuesMoneySettingRows
                autoReminders={autoReminders}
                creditMode={creditMode}
                canWrite={moneyCanWrite}
                remindersSaving={autoRemindersSaving}
                creditModeSaving={creditModeSaving}
                onToggleReminders={enabled => void toggleAutoReminders(enabled)}
                onChangeCreditMode={mode => void saveCreditMode(mode)}
                onPreviewReminder={() => setReminderPreviewOpen(true)}
                creditNote="Changing this re-figures what every family owes next."
              />

              {/* ⚠ HERE AND NOT IN THE SHARED ROWS. The two rows above are DUES settings and also
                  render inline on Player dues before any dues exist; this one is about
                  fundraising, and would be a non-sequitur on that screen. It lives in the Money
                  group because that is where a treasurer sets the team's money habits once.

                  ⚠ AND IT ONLY PRE-FILLS. It seeds the new-fundraiser and new-sponsor forms and
                  reaches nothing that already exists — the same rule each logged entry follows by
                  snapshotting its own rate. A setting that quietly revalued past credits would
                  change what families were told they owed. */}
              <div className={styles.settingRow}>
                <div className={styles.settingRowMain}>
                  <span className={styles.settingRowLabel}>Default player credit</span>
                  <span className={styles.settingRowDesc}>
                    {defaultCredit > 0
                      ? `Players keep ${defaultCredit}% of what they raise or bring in. Fills in on every new fundraiser and sponsor — you can change it on any one of them.`
                      : 'Nothing is credited back by default — set a share here and it fills in on every new fundraiser and sponsor.'}
                  </span>
                </div>
                <div className={styles.settingRowCtl}>
                  {moneyCanWrite ? (
                    <span className={styles.unitField} style={{ maxWidth: 140 }}>
                      <input
                        className={styles.input}
                        type="number"
                        min={0}
                        max={100}
                        step="0.01"
                        aria-label="Default player credit percent"
                        value={defaultCreditDraft}
                        disabled={defaultCreditSaving}
                        style={{ minHeight: 44, textAlign: 'right' }}
                        onChange={e => setDefaultCreditDraft(e.target.value)}
                        onBlur={() => void saveDefaultCredit()}
                      />
                      <span className={styles.unitPick}>
                        <span className={`${styles.unitBtn} ${styles.unitBtnOn}`} aria-hidden>%</span>
                      </span>
                    </span>
                  ) : (
                    <span className={styles.settingRowDesc}>{defaultCredit}%</span>
                  )}
                </div>
              </div>

              {/* ── The season's opening balance (mig 262, owner ruling 2026-08-23) ──────────
                  ⚠⚠ DELIBERATELY BESIDE THE DUES SETTINGS AND DELIBERATELY QUIET. This is the
                  established home for money facts a coach sets once and shouldn't trip over daily,
                  and the register's own "Opening balance" line links here — so the one place a
                  curious coach meets the number is one tap from the place that explains and
                  corrects it. It is NOT on the money hub, and it is not a step in any flow: the
                  figure is born at Start next season and this is only the correction path. */}
              <div className={styles.settingRow}>
                <div className={styles.settingRowMain}>
                  <span className={styles.settingRowLabel}>Season opening balance</span>
                  <span className={styles.settingRowDesc}>
                    {opening === null
                      ? 'Nothing was carried into this season — its books start at zero. Set a figure here if the team already had money when the season started.'
                      : <>
                          {openingFrom
                            ? <>Carried from the <strong>{openingFrom}</strong> when this one was started. </>
                            : <>Money the team was already holding when this season started. </>}
                          Changing it changes <strong>Cash on hand</strong> and every running balance —
                          edit only to correct the handoff.
                        </>}
                  </span>
                </div>
                <div className={styles.settingRowCtl}>
                  {!moneyCanWrite ? (
                    <span className={styles.settingRowDesc}>
                      {opening === null ? 'None carried' : fmtMoney(opening)}
                    </span>
                  ) : openingEditing ? (
                    <span style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
                      <input
                        className={styles.input}
                        type="text"
                        inputMode="decimal"
                        aria-label="Season opening balance"
                        placeholder="0.00"
                        value={openingDraft}
                        disabled={openingSaving}
                        style={{ minHeight: 44, maxWidth: 120, textAlign: 'right' }}
                        onChange={e => setOpeningDraft(e.target.value)}
                      />
                      <button
                        type="button"
                        className={styles.btnPrimary}
                        style={{ minHeight: 44 }}
                        disabled={openingSaving}
                        onClick={() => void saveOpening()}
                      >
                        {openingSaving ? 'Saving...' : 'Save'}
                      </button>
                    </span>
                  ) : (
                    <span style={{ display: 'inline-flex', gap: '0.6rem', alignItems: 'center' }}>
                      {/* The same weight the read-only branch above uses — one row, one voice. */}
                      <span className={styles.settingRowDesc}>
                        {opening === null ? 'None carried' : fmtMoney(opening)}
                      </span>
                      <button
                        type="button"
                        className={styles.btnSecondary}
                        style={{ minHeight: 44 }}
                        onClick={() => setOpeningEditing(true)}
                      >
                        Edit
                      </button>
                    </span>
                  )}
                </div>
              </div>

              {moneyError && (
                <div className={styles.settingRow}>
                  <p className={styles.errorText} style={{ margin: 0 }}>{moneyError}</p>
                </div>
              )}
            </div>
          </CoachCollapseSection>
        )}


        {/* ── Tags — the central shelf for every tag library (One Tag Idiom Q1) ── */}
        <TeamTagShelf orgSlug={orgSlug} teamId={teamId} />
        {/* ── Sharing — Schedule visibility + the Club Shared Book ─────────── */}
        {/* Two settings about what leaves the team. Schedule visibility arrived 2026-09-12 from the
            Roster page's retired "Team family access" card (the family link went; the setting
            stayed, because it still governs the family schedule and the public team page). The
            section shows when EITHER row is available and each row hides on its own rule —
            absent, never locked, so a coach is never offered a control that does nothing. The
            summary names the visibility first: it is the one a coach changes more than once. */}
        {/* Club Tier 4c-2 Part B: the section also shows for EVERY coach when the team has a public page — the door
            and the coach's own name switch. The two team-wide rows below still need `showTeamGroups`. */}
        {(visibilityRow || bookRow || data.publicPage) && (
          <CoachCollapseSection
            sectionId="club-book"
            title="Sharing"
            defaultOpen={false}
            meta={[
              visibilityRow ? `Schedule: ${VISIBILITY_LABEL[visibilityRow.value]}` : null,
              bookRow ? (data.clubBook.sharing ? 'Book shared with the club' : 'Book not shared') : null,
            ].filter(Boolean).join(' · ')}
          >
            <p className={styles.settingWho}>
              Who outside your staff can see what. Each setting is yours alone — nothing is shared
              by surprise.
            </p>
            <div className={styles.settingRows}>
              {visibilityRow && (
                <div className={styles.settingRow}>
                  <div className={styles.settingRowMain}>
                    <span className={styles.settingRowLabel}>Schedule visibility</span>
                    <span className={styles.settingRowDesc}>
                      {VISIBILITY_HELP[visibilityRow.value]}
                    </span>
                  </div>
                  <div className={`${styles.settingRowCtl} ${styles.settingRowCtlWide}`}>
                    {visibilityRow.canEdit ? (
                      <div className={styles.segChoice} role="group" aria-label="Who can see games and practices">
                        {(['staff', 'families', 'public_link'] as ScheduleVisibility[]).map(v => (
                          <button
                            key={v}
                            type="button"
                            aria-pressed={visibilityRow?.value === v}
                            className={`${styles.segBtn}${visibilityRow?.value === v ? ' ' + styles.segBtnActive : ''}`}
                            onClick={() => changeVisibility(v)}
                            disabled={savingVisibility}
                          >
                            {VISIBILITY_LABEL[v]}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span className={styles.settingRowDesc}>
                        {VISIBILITY_LABEL[visibilityRow.value]} — only coaches who manage the
                        schedule can change it.
                      </span>
                    )}
                  </div>
                </div>
              )}
              {visibilityRow && data.familyAnswers && (
                <FamilyAnswersSettingRow
                  orgSlug={orgSlug}
                  teamId={teamId}
                  data={data.familyAnswers}
                  scheduleStaffOnly={visibilityRow.value === 'staff'}
                  onSaved={value => setData(prev => prev?.familyAnswers ? { ...prev, familyAnswers: { ...prev.familyAnswers, value } } : prev)}
                />
              )}
              {/* The site-off notice moved INTO the door (4c-2 Part B); it stays here only where no door exists. */}
              {visibilityRow && data.clubSiteOff && !data.publicPage && (
                <div className={styles.settingRow}><ClubSiteOffNotice /></div>
              )}
              {visibilityError && (
                <div className={styles.settingRow}>
                  <p className={styles.errorText} style={{ margin: 0 }} role="alert">{visibilityError}</p>
                </div>
              )}
              {data.publicPage && (
                <CoachPublicPageDoor
                  path={data.publicPage.path}
                  siteOff={data.clubSiteOff}
                  visibility={data.scheduleVisibility?.value ?? null}
                  canChangeVisibility={!!data.scheduleVisibility?.canEdit}
                  showMyName={data.publicPage.showMyName}
                  namesPolicy={data.publicPage.namesPolicy}
                  ownSwitchApplies={data.publicPage.ownSwitchApplies}
                  listedByClub={data.publicPage.listedByClub}
                  onSaveName={saveShowMyName}
                />
              )}
              {bookRow && (
              <div className={styles.settingRow}>
                <div className={styles.settingRowMain}>
                  <span className={styles.settingRowLabel}>Share our book with the club</span>
                  <span className={styles.settingRowDesc}>
                    Your book line and observations become readable by your club&apos;s other sharing
                    teams, labelled with your team and each writer&apos;s name — they can never edit or
                    remove anything in it, and sharing stops at your club&apos;s walls. You&apos;ll see
                    their shared books while you share yours. Stop sharing any time — your book
                    disappears from their pages immediately.
                  </span>
                </div>
                <div className={styles.settingRowCtl}>
                  {data.clubBook.canEdit ? (
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', minHeight: 44 }}>
                      <input
                        type="checkbox"
                        checked={data.clubBook.sharing}
                        disabled={savingShare}
                        onChange={e => toggleClubBookSharing(e.target.checked)}
                      />
                      <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                        {data.clubBook.sharing ? 'Sharing' : 'Not sharing'}
                      </span>
                    </label>
                  ) : (
                    <span className={styles.settingRowDesc}>
                      {data.clubBook.sharing ? 'Sharing with the club' : 'Not sharing'} — only coaches
                      with notes access can change it.
                    </span>
                  )}
                </div>
              </div>
              )}
              {shareError && (
                <div className={styles.settingRow}>
                  <p className={styles.errorText} style={{ margin: 0 }}>{shareError}</p>
                </div>
              )}
            </div>
          </CoachCollapseSection>
        )}

        {/* ── Organization ─────────────────────────────────────────────────── */}
        {/* Head coach only: linking to a club and transferring ownership are the head coach's
            (the link page and its API both say so), so this door is not offered to an assistant
            who holds schedule editing — a door onto a wall (`/review`, 2026-09-10). Fails open
            while capabilities load, like `showTeamGroups`. */}
        {/* Settings in both workspaces Session 2 (A3/A5/A6, C4): the team's name, the web address and the birthday date
            join it — the OWNER's to change, read by a head coach who is not the owner ("Owner only"). Only Join a club,
            and the who line's sentence about it, wait on Club being on sale (ruling (c), 2026-11-19). */}
        {showTeamGroups && scope.isStandalone && (!capabilities || capabilities.isHeadCoach) && (data.organization || clubOpen) && (
          <CoachCollapseSection
            sectionId="organization"
            title={OW.title}
            defaultOpen={false}
            meta={OW.meta(team.name)}
          >
            <p className={styles.settingWho}>
              {data.organization ? OW.who : ''}{data.organization && clubOpen ? ' ' : ''}{clubOpen ? OW.whoClub : ''}
            </p>
            <div className={styles.settingRows}>
              {data.organization && (() => {
                const o = data.organization;
                const ownerDoor = (label: string, which: 'name' | 'address' | 'birthday') => o.canChange
                  ? (
                    <button type="button" className={styles.btnSecondary} onClick={() => setOrgWindow(which)} aria-haspopup="dialog">
                      {label}
                    </button>
                  )
                  : <span className={styles.settingRowDesc}>{OW.ownerOnly}</span>;
                return (
                  <>
                    <div className={styles.settingRow}>
                      <div className={styles.settingRowMain}>
                        <span className={styles.settingRowLabel}>{OW.teamName.label}</span>
                        <span className={styles.settingRowDesc}>{OW.teamName.line(team.name)}</span>
                      </div>
                      <div className={styles.settingRowCtl}>{ownerDoor(OW.teamName.action, 'name')}</div>
                    </div>
                    <div className={styles.settingRow}>
                      <div className={styles.settingRowMain}>
                        <span className={styles.settingRowLabel}>{OW.webAddress.label}</span>
                        <span className={styles.settingRowDesc}>{WEB_ADDRESS_WORDS.teamDoorLine(o.webAddress)}</span>
                      </div>
                      <div className={styles.settingRowCtl}>{ownerDoor(OW.webAddress.action, 'address')}</div>
                    </div>
                    <div className={styles.settingRow}>
                      <div className={styles.settingRowMain}>
                        <span className={styles.settingRowLabel}>{OW.birthday.label}</span>
                        <span className={styles.settingRowDesc}>
                          {OW.birthday.line(sportLabel(o.birthday.sport), cutoffWords(o.birthday.cutoff))}
                        </span>
                      </div>
                      <div className={styles.settingRowCtl}>{ownerDoor(OW.birthday.action, 'birthday')}</div>
                    </div>
                  </>
                );
              })()}
              {clubOpen && (
              <div className={styles.settingRow}>
                <div className={styles.settingRowMain}>
                  <span className={styles.settingRowLabel}>Join a club</span>
                  <span className={styles.settingRowDesc}>
                    If your club runs on FieldLogicHQ, it can bring this team in. Everything the team
                    built comes with it.
                  </span>
                </div>
                <div className={styles.settingRowCtl}>
                  <Link href={`/${orgSlug}/coaches/link-org`} className={styles.btnSecondary}>
                    Join a club
                  </Link>
                </div>
              </div>
              )}
            </div>
          </CoachCollapseSection>
        )}

        {/* A coach who can reach Settings always has at least one group — but a grant change
            mid-session could empty it, and an empty page must still say why. */}
        {!showTeamGroups && !showMoney && !data.publicPage && (
          <p className={styles.muted}>There are no settings you can change for this team.</p>
        )}
      </div>

      {orgWindow === 'name' && data.organization?.canChange && (
        <RenameTeamWindow
          identity={OW.nameWindow.identity(team.name)}
          hint={OW.nameWindow.hint}
          current={team.name}
          maxLength={NAME_MAX}
          seasons={data.organization.seasons ?? []}
          runningDefault="new"
          save={saveTeamName}
          onClose={() => setOrgWindow(null)}
        />
      )}
      {orgWindow === 'address' && data.organization?.canChange && (
        <WebAddressWindow
          orgName={team.name}
          current={data.organization.webAddress}
          audience="team"
          destination={slug => `/${slug}/coaches/teams/${teamId}/settings?section=organization`}
          onClose={() => setOrgWindow(null)}
        />
      )}
      {orgWindow === 'birthday' && data.organization?.canChange && (
        <BirthdayCutoffWindow
          orgSlug={orgSlug}
          sport={data.organization.birthday.sport}
          sportName={sportLabel(data.organization.birthday.sport)}
          current={data.organization.birthday.cutoff}
          onSaved={cutoff => {
            setData(prev => prev?.organization
              ? { ...prev, organization: { ...prev.organization, birthday: { ...prev.organization.birthday, cutoff } } }
              : prev);
            setOrgWindow(null);
            void refreshOrg();
          }}
          onClose={() => setOrgWindow(null)}
        />
      )}

      {reminderPreviewOpen && (
        <DuesReminderPreviewModal teamName={team.name} onClose={() => setReminderPreviewOpen(false)} />
      )}

      {modalOpen && (
        <StartNextSeasonModal
          orgSlug={orgSlug}
          teamId={teamId}
          currentSeasonName={season.name}
          defaultNextYear={nextYearDefault}
          onClose={() => setModalOpen(false)}
          onDone={() => { window.location.assign(base); }}
        />
      )}
    </div>
  );
}
