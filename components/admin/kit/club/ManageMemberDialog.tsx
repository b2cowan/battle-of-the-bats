'use client';
/**
 * Manage member — the kit's form (Club Tier Stage 1, specimen 5, "one save, and a question before
 * suspending").
 *
 *   · ONE Save for role, title, display name and access together (J10-021) — one PATCH, plus the
 *     tournament-access list when it changed (its own route). The mid-dialog "Save Overrides" is gone.
 *   · "What Sam can open": one row per program the plan carries, from the one access computation
 *     (`whatTheyCanOpen`), On or Off, a row that differs from the role marked "Changed for Sam"
 *     (owner, 2026-10-19 — it was Role default / Turn on / Turn off beside an "As a …" column, which
 *     did not fit a phone), and a consequence sentence the moment a change would open or close a
 *     program (J10-023). The fourteen tournament verbs fold under "Tournaments ›".
 *   · Plan & billing and organization settings are NOT offered (J10-022) — they stay with the owner.
 *   · Suspend asks first, in a question on top of the form (J10-018), and says what is kept.
 *
 * Only an OWNER changes access overrides or suspends (the member route's rule); a board member who
 * can manage members sees the access rows read-only — never a control the server would refuse.
 *
 * A VOLUNTEER is the exception (Tournament admin redesign Stage 6, P1 + P2, owner 2026-10-07): in
 * place of the program table — every row of which is "No" for a volunteer, whom the admin sends to
 * their job — Manage shows the invite's own "Helping with", and whoever may invite may change it.
 * It writes only a volunteer's two job keys (`withVolunteerJob`); a volunteer always keeps one job.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ChevronRight, Crown, KeyRound, Mail, PauseCircle, RotateCcw, UserMinus } from 'lucide-react';
import { STEP_DOWN_WORDS, namesText } from '@/lib/owner-step-down';
import {
  whatTheyCanOpen, describeAccessChange, programBarredFor, roleLabel, GROUP_UNSCOPED_ROLES, LIMIT_BARRED_CAPS, type ProgramAccess,
  TOURNAMENT_LIMIT_WORDS as TW, SEAT_SWITCHES, switchBarredForRole, writesWithoutASeat,
} from '@/lib/member-access';
import { FIELDS_SWITCH_BARRED_ROLES } from '@/lib/club-switches';
import { LEVEL_LEAD_WORDS as LL } from '@/lib/level-lead-words';
import { CLUB_SEATS_WORDS as CS } from '@/lib/club-seats-words';
import { ROLE_DEFAULTS, type Capability } from '@/lib/roles';
import type { Organization, OrgRole } from '@/lib/types';
import { formatInOrgZone, formatStoredDate } from '@/lib/timezone';
import { TWO_STEP_EMAIL_CODE, TWO_STEP_FRESH_CODE } from '@/lib/code-again';
import { CO_OWNER_WORDS } from '@/lib/co-owner';
import { FIELDLOGICHQ_CONTACT_EMAIL } from '@/lib/fieldlogichq-contact';
import KitDialog from './KitDialog';
import PageNotice, { refusalNotice } from './PageNotice';
import { RecordAction, RecordDelete } from './RepKit';
import { RolePicker, HelpingWithField } from './InviteMemberDialog';
import { volunteerJobOf, withVolunteerJob, type VolunteerJob } from '@/lib/volunteer-jobs';
import { HELPING_WITH } from '@/lib/volunteer-words';
import { consequence } from './member-summary';
import {
  memberFirstName, memberName, type KitMember, type AssignableRoleOption, type TournamentOption, type RepGroupOption,
} from './members-types';
import ck from './ClubKit.module.css';
import styles from './Members.module.css';
import LoadingState from '@/components/shared/LoadingState';
import { possessive } from '@/lib/utils';
import { FAMILIES_LIMITED_ROW } from '@/lib/families-words';
import { SPONSORSHIPS_WORDS } from '@/lib/club-sponsorships-words';
import { PEOPLE_WORDS } from '@/lib/club-people-words';
import { PLACE } from '@/lib/club-group-email-words';
import { CLUB_PHOTO_WORDS } from '@/lib/club-photo-words';
import { useSitePhotos } from './ClubBriefProvider';
import { ACCESS_ASK_WORDS as AW, firstWord, type AccessAsksCard, type AskableAccess } from '@/lib/access-asks';

/** Why a program a limited member never has is off, on its row (`LIMIT_BARRED_PROGRAMS`, lib/member-access.ts). */
// Its order is the rows' order under Rep teams for a limited member (Stage 2 tab 4).
const BARRED_ROW: Partial<Record<Capability, string>> = {
  module_accounting: LL.accountingLimitedRow,
  module_members: LL.membersLimitedRow,
  module_sponsorships: SPONSORSHIPS_WORDS.limitedRow,
  module_families: FAMILIES_LIMITED_ROW,
};
// ⚖ Club seats Stage 3, ruling 3 (owner 2026-12-21): the two switches say why too, but stay where they are in the list (the
// drawing's Manage tab), not with the programs moved up under Rep teams. People is no longer barred (ruling 2).
const SWITCH_LIMITED_ROW: Partial<Record<Capability, string>> = {
  fields_permits: `${CS.limitedBar} ${CS.fieldsLimitedLine}`,
  website_announcements: `${CS.limitedBar} ${CS.websiteLimitedLine}`,
};
const SWITCH_CAPTION: Partial<Record<Capability, string>> = {
  fields_permits: CS.fieldsRow,
  website_announcements: CS.websiteRow,
};
const isSwitch = (module: Capability) => (SEAT_SWITCHES as readonly string[]).includes(module);

/** The tournament fine-grained controls, folded under "Tournaments ›" (specimen 5). */
const TOURNAMENT_CONTROLS: { cap: Capability; label: string }[] = [
  { cap: 'create_tournaments', label: 'Create and delete tournaments' },
  { cap: 'manage_registrations', label: 'Manage registrations' },
  { cap: 'manage_schedule_structure', label: 'Manage the schedule and brackets' },
  { cap: 'update_schedule', label: 'Update game times and venues' },
  { cap: 'submit_scores', label: 'Submit scores' },
  { cap: 'check_in_teams', label: 'Check teams in at the gate' },
  { cap: 'manage_contacts', label: 'Manage contacts and venues' },
  { cap: 'post_announcements', label: 'Post announcements' },
  { cap: 'post_rules', label: 'Post and edit rules documents' },
  { cap: 'send_communications', label: 'Send email communications' },
  { cap: 'seal_tournaments', label: 'Seal (archive) tournaments' },
  // Public tournament pages §7a ruling 1: the same control decides a tournament's sponsors too (the key is unchanged).
  { cap: 'manage_branding', label: 'Manage tournament branding and sponsors' },
];

type Refusal = { text: string; seat?: boolean };
type Ask = 'suspend' | 'remove' | 'resetTwoStep' | null;
/** Two-step sign-in (Board Ready, Part 3): on / off and since when, and which door (lib/two-step-club-reset.ts). */
type TwoStepLine = { on: boolean; since: string | null; door: 'none' | 'support' | 'own_first' | 'club' };
/** `accountKept`: the server's one answer (lib/member-account-keep.ts) — the same one Remove acts on, never re-decided here. */
type RemoveImpact = {
  tournamentCount: number; divisionCount: number; otherOrgCount: number; coachingAssignmentCount: number; basicCoachTeamCount: number;
  familyLinkCount: number; accountKept: boolean;
};

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
const sameCaps = (a: Record<string, boolean> | null, b: Record<string, boolean>) => {
  const x = a ?? {};
  const keys = new Set([...Object.keys(x), ...Object.keys(b)]);
  for (const k of keys) if (x[k] !== b[k]) return false;
  return true;
};

export default function ManageMemberDialog({
  member,
  org,
  orgQuery,
  noun,
  viewerRole,
  isSelf,
  canManage,
  roles,
  tournaments,
  repGroups,
  billingHref,
  onMakeCoOwner,
  onStepDown,
  coOwnerNames = [],
  asks = [],
  onAskLeft,
  onClose,
  onChanged,
}: {
  member: KitMember;
  org: Organization;
  orgQuery: string;
  noun: string;
  viewerRole: OrgRole;
  isSelf: boolean;
  canManage: boolean;
  roles: AssignableRoleOption[] | null;
  tournaments: TournamentOption[];
  repGroups: RepGroupOption[];
  billingHref: string | null;
  /** An owner viewing an active admin: opens the co-owner window (drawing 6c) with this person chosen (Close my account S3 A). */
  onMakeCoOwner?: () => void;
  /** An owner on their OWN row (Club seats Stage 3, H1): opens Step down as owner. Absent on a coach team's organization. */
  onStepDown?: () => void;
  /** The club's other active owners, for the owner's own Role line ("Owner, with Jordan Lee"). */
  coOwnerNames?: string[];
  /** Club seats Stage 4 (ruling 4): this person's asks for access that still wait (the server's list; empty when none or when the
   *  viewer doesn't answer asks). Each shows a line at the top, marks its row, and offers Leave it. */
  asks?: AccessAsksCard['asks'];
  /** After Leave it: close and reload the asks. */
  onAskLeft?: () => Promise<void> | void;
  onClose: () => void;
  /** Reload the list; `notice` for the page; `close` when the form's work is done. */
  onChanged: (notice: string | null, close: boolean) => Promise<void> | void;
}) {
  const viewerIsOwner = viewerRole === 'owner';
  const targetIsOwner = member.role === 'owner';
  const name = memberName(member);
  const first = memberFirstName(member);

  const [role, setRole] = useState<OrgRole>(member.role);
  const [title, setTitle] = useState(member.title ?? '');
  const [displayName, setDisplayName] = useState(member.displayName ?? '');
  const [caps, setCaps] = useState<Record<string, boolean>>(() => ({ ...(member.capabilities ?? {}) }));
  const [job, setJob] = useState<VolunteerJob | null>(() => volunteerJobOf(member.capabilities));
  const [assignments, setAssignments] = useState<string[]>(() => [...member.assignedTournamentIds]);
  // ⚖ Every tournament / Only the ones ticked is its own choice (owner ruling 2026-12-18, mig 665): limited is the fact the
  // club set, possibly with NO tournament left (its last one deleted), and Only with nothing ticked saves as none.
  const wasTournamentLimited = member.limitedToTournaments ?? member.assignedTournamentIds.length > 0;
  const [onlyTicked, setOnlyTicked] = useState(wasTournamentLimited);
  const [groupIds, setGroupIds] = useState<string[]>(() => [...member.repGroupIds]);
  // Team Structure Stage 2a (tab 4): "Only these levels" is its own choice, so it can be picked before a level is ticked
  // (saving it with none ticked is refused in words); and Run the teams or Look only, one choice covering every level ticked.
  // Team Structure Stage 3a: limited is the fact the club set (possibly with NO levels left), not "has levels". A member
  // limited to none opens on "Only some levels" with nothing ticked — never on All levels, which they do not have.
  const wasLimited = member.limitedToLevels ?? member.repGroupIds.length > 0;
  const [onlySome, setOnlySome] = useState(wasLimited);
  const [runs, setRuns] = useState(member.runsRepGroups === true);
  const [saving, setSaving] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  // A refusal from an action asked in its own question window shows INSIDE that window (never behind it, where a tall
  // Manage window leaves it scrolled out of sight): the question stays open so the person can read it and try again.
  const [askRefusal, setAskRefusal] = useState<Refusal | null>(null);
  const noticeRef = useRef<HTMLDivElement | null>(null);
  const [ask, setAsk] = useState<Ask>(null);
  const [acting, setActing] = useState(false);
  // Club seats Stage 4 (ruling 4): Leave it — the ask hides for everyone and nobody is told (the server's DELETE).
  const askedFor = new Set(asks.map(a => a.access));
  const askFirst = first === 'They' ? firstWord(asks[0]?.name ?? member.displayName ?? '') : first;
  const [leaveFailed, setLeaveFailed] = useState(false);
  async function leaveAsks() {
    setActing(true);
    setLeaveFailed(false);
    const results = await Promise.all(asks.map(a => fetch(`/api/admin/access-asks${orgQuery}`, {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ memberId: member.id, access: a.access }),
    }).then(r => r.ok, () => false)));
    setActing(false);
    if (results.some(ok => !ok)) { setLeaveFailed(true); return; }
    await onAskLeft?.();
  }
  const [impact, setImpact] = useState<RemoveImpact | null>(null);
  const [impactFailed, setImpactFailed] = useState(false);
  const [twoStep, setTwoStep] = useState<TwoStepLine | null>(null);

  // The saved answer and the draft's answer, from the ONE computation the gates use.
  const saved = useMemo(() => new Map(member.access.map(a => [a.module, a.canOpen])), [member.access]);
  // News and Photos (Club Website Stage 3, 3E; tab 7): folded under Public site while the club's photos are on — the brief
  // carries the Photos count exactly then (the photo switch is the server's).
  const photosOn = useSitePhotos();

  // ⚖ A club's coach with a board role waiting (trust close-out 13 P2b): the row is their coaching, which the member routes
  // never edit (S1-03), so the window is the invitation's alone: what was offered, Resend, Cancel. To change the role, the
  // club cancels and invites again (the coach's yes is to the role they were shown).
  const coachInvite = member.coachInvite === true;
  // An owner's name and title are the owner's to edit (the route refuses anyone below owner — W2 fix E).
  const nameLocked = targetIsOwner && !viewerIsOwner;
  const canChangeRole = canManage && !targetIsOwner && !isSelf;
  // ⚖ Whoever manages members changes what someone opens, even programs they don't open themselves (owner ruling 2026-12-19,
  // "everything in Manage"); below the owner, never on their own row (the route refuses it).
  const canChangeAccess = canManage && !targetIsOwner && !isSelf;
  // ⚖ A limit only for a role it can narrow (Stage 2a): an owner, admin or treasurer opens every level, so the fold is absent
  // for them (the server refuses a limit sent for them, and a role change into one clears it).
  const draftNeverLimited = GROUP_UNSCOPED_ROLES.includes(role);
  // A member limited to NO levels (Stage 3a) keeps the choice even in a club with no levels left, so Every level can free them.
  const canScopeGroups = canManage && !targetIsOwner && !isSelf
    && (repGroups.length > 0 || (wasLimited && member.repGroupIds.length === 0)) && !draftNeverLimited;
  // A club with no tournaments yet can still set someone up as limited (owner ruling 2026-12-18).
  const canScopeTournaments = canManage && !targetIsOwner && !isSelf;

  // A volunteer's access is their job (P1): "Helping with", for anyone who may invite.
  const isVolunteer = role === 'official' && !targetIsOwner;
  const canChangeJob = isVolunteer && canManage && !isSelf;

  const roleChanged = role !== member.role;
  const titleChanged = title.trim() !== (member.title ?? '');
  const nameChanged = displayName.trim() !== (member.displayName ?? '');
  const draftLimit = onlySome ? groupIds : [];
  // A member limited to NO levels reads as limited until All levels is chosen (Stage 3a); otherwise from the first level ticked.
  const limitedToNone = wasLimited && member.repGroupIds.length === 0;
  const draftLimited = canScopeGroups
    ? draftLimit.length > 0 || (limitedToNone && onlySome)
    : wasLimited && !draftNeverLimited;
  // Choosing All levels for a member limited to none sends `[]` too: the change is the choice, not the list.
  const groupsChanged = canScopeGroups && (!sameSet(draftLimit, member.repGroupIds) || (limitedToNone && !onlySome));
  const runsChanged = canScopeGroups && draftLimit.length > 0 && runs !== (member.runsRepGroups === true);
  // Limited to none and left that way is no change (nothing about levels is sent), so their other changes still save.
  const pickALevel = canScopeGroups && onlySome && groupIds.length === 0 && !limitedToNone;
  const tickedNames = repGroups.filter(g => groupIds.includes(g.id)).map(g => g.name);
  // Saving a limit on someone who holds a program a limited member never has says what turns off (tab 4 note 3): the owner's
  // draft reads them Off from the first level ticked (derived, never written into `caps`, so unticking every level brings
  // them back); the server refuses the pair otherwise.
  // Read from the DRAFT role and access before the bar, so a role change in the same save is counted.
  const turnsOffAccess = draftLimited
    ? whatTheyCanOpen({ role, capabilities: Object.keys(caps).length ? caps : null }, org)
      .filter(a => a.canOpen && programBarredFor(a.module, role, true))
    : [];
  const turnsOff = turnsOffAccess.map(a => a.label);
  const draftCaps = useMemo(() => {
    if (!canChangeAccess) return caps;
    const next = { ...caps };
    if (draftLimited) {
      for (const m of LIMIT_BARRED_CAPS) {
        if (ROLE_DEFAULTS[role]?.has(m) === true) next[m] = false;
        else delete next[m];
      }
    }
    // ⚖ Club seats Stage 3 (owner 2026-12-21, 3A): "Run the teams" under Every level means no limit, and only for a role a
    // limit can narrow: choosing Only these levels (the limited Run choice takes over) or such a role clears it in the draft.
    // Fields and permits is never a league admin's or registrar's. The server clears both in the same write, so the draft
    // says the same before Save.
    if (draftLimited || draftNeverLimited) delete next.runs_every_level;
    if ((FIELDS_SWITCH_BARRED_ROLES as readonly string[]).includes(role)) delete next.fields_permits;
    return next;
  }, [caps, draftLimited, draftNeverLimited, canChangeAccess, role]);
  // The saved answer and the draft's answer, from the ONE computation the gates use.
  const draftAccess: ProgramAccess[] = useMemo(
    () => whatTheyCanOpen({ role, capabilities: Object.keys(draftCaps).length ? draftCaps : null }, org, { limited: draftLimited }),
    [role, draftCaps, org, draftLimited],
  );
  const draftOpens = (cap: Capability) => draftAccess.find(a => a.module === cap)?.canOpen ?? false;
  // Team Structure Stage 2 tab 4: for a member limited to some levels, the programs they can never have sit together
  // straight after Rep teams (BARRED_ROW's order), next to the choice that closes them. Everyone else keeps program order.
  const accessRows: ProgramAccess[] = (() => {
    if (!draftLimited) return draftAccess;
    const isBarred = (a: ProgramAccess) => programBarredFor(a.module, role, true) && !isSwitch(a.module);
    const order = Object.keys(BARRED_ROW);
    const rank = (a: ProgramAccess) => (order.indexOf(a.module) + order.length + 1) % (order.length + 1);
    const barred = draftAccess.filter(isBarred).sort((x, y) => rank(x) - rank(y));
    const rest = draftAccess.filter(a => !isBarred(a));
    const at = rest.findIndex(a => a.module === 'module_rep_teams');
    return at < 0 ? draftAccess : [...rest.slice(0, at + 1), ...barred, ...rest.slice(at + 1)];
  })();
  const capsChanged = !isVolunteer && canChangeAccess && !sameCaps(member.capabilities, draftCaps);
  const jobChanged = canChangeJob && job !== null && job !== volunteerJobOf(member.capabilities);
  // The access this save writes — the program table, or a volunteer's job; undefined when neither moved.
  const roleGives = (cap: Capability) => role === 'owner' || ROLE_DEFAULTS[role]?.has(cap) === true;
  const capOn = (cap: Capability) => (cap in caps ? caps[cap] : roleGives(cap));
  // ⚖ Run the teams under Every level (Club seats Stage 3, ruling 11): the access key, never the limited row's choice.
  const runsEvery = caps.runs_every_level === true && !draftLimited;
  const nextCaps = capsChanged
    ? (Object.keys(draftCaps).length ? draftCaps : null)
    : jobChanged && job ? withVolunteerJob(member.capabilities, job) : undefined;
  const assignmentsChanged = canScopeTournaments
    && (onlyTicked !== wasTournamentLimited || (onlyTicked && !sameSet(assignments, member.assignedTournamentIds)));

  // Two-step sign-in (Board Ready, Part 3; drawings tab 6): owners and admins see on / off and the reset door. Read once,
  // when the window opens; never for an invite (no account has joined yet).
  const seesTwoStep = (viewerRole === 'owner' || viewerRole === 'admin') && member.status !== 'invited' && Boolean(member.userId);
  useEffect(() => {
    if (!seesTwoStep) return;
    let stale = false;
    fetch(`/api/admin/members/${member.id}/two-step${orgQuery}`)
      .then(r => (r.ok ? r.json() : null))
      .then((d: TwoStepLine | null) => { if (!stale) setTwoStep(d); })
      .catch(() => { if (!stale) setTwoStep(null); });
    return () => { stale = true; };
  }, [seesTwoStep, member.id, orgQuery]);

  // The removal warning names what the person keeps and loses (J4-036), read when the question opens.
  useEffect(() => {
    // A coach's waiting board role (P2b) withdraws the offer only: nothing of theirs is lost, so there is nothing to read.
    if (ask !== 'remove' || coachInvite) return;
    let stale = false;
    setImpact(null);
    setImpactFailed(false);
    fetch(`/api/admin/members/${member.id}${orgQuery}`)
      .then(r => (r.ok ? r.json() : Promise.reject(new Error())))
      .then(d => { if (!stale) setImpact(d as RemoveImpact); })
      .catch(() => { if (!stale) setImpactFailed(true); });
    return () => { stale = true; };
  }, [ask, coachInvite, member.id, orgQuery]);

  // ⚖ On / Off, with the rows that differ from the role marked (owner, 2026-10-19 — the three-way "Role default /
  // Turn on / Turn off" and its "As a …" column did not fit a phone and made the reader add two columns). Picking what
  // the role gives clears the override, so the row follows the role again; anything else is stored as an override.
  const who = first === 'They' ? 'them' : first;
  const setCap = (cap: Capability, on: boolean) => {
    setCaps(prev => {
      const next = { ...prev };
      if (on === roleGives(cap)) delete next[cap];
      else next[cap] = on;
      return next;
    });
  };

  async function save() {
    if (pickALevel) { setRefusal({ text: LL.pickALevel }); return; }
    setRefusal(null);
    const body: Record<string, unknown> = {};
    if (canChangeRole && roleChanged) body.role = role;
    if (titleChanged) body.title = title.trim() || null;
    if (nameChanged) body.displayName = displayName.trim() || null;
    if (nextCaps !== undefined) body.capabilities = nextCaps;
    if (groupsChanged) body.repGroupIds = draftLimit;
    if (groupsChanged || runsChanged) body.runsRepGroups = draftLimit.length > 0 && runs;
    if (Object.keys(body).length === 0 && !assignmentsChanged) { onClose(); return; }

    setSaving(true);
    try {
      if (Object.keys(body).length > 0) {
        const res = await fetch(`/api/admin/members/${member.id}${orgQuery}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          const d = await res.json().catch(() => ({})) as { error?: string; code?: string };
          // The code window asked for their code (the app's, or the one we emailed) and they closed it: nothing changed.
          if (res.status === 401 && (d.code === TWO_STEP_FRESH_CODE || d.code === TWO_STEP_EMAIL_CODE)) {
            setRefusal({ text: 'Nothing changed. Making someone an Admin needs your code.' });
            return;
          }
          setRefusal({ text: d.error ?? 'The changes didn’t save. Try again.', seat: d.code === 'seat_limit_reached' });
          return;
        }
      }
      if (assignmentsChanged) {
        const res = await fetch(`/api/admin/members/${member.id}/assignments${orgQuery}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ limited: onlyTicked, tournamentIds: onlyTicked ? assignments : [] }),
        });
        if (!res.ok) {
          const d = await res.json().catch(() => ({})) as { error?: string };
          await onChanged(null, false);
          setRefusal({ text: `Everything else is saved, but the tournament list didn’t: ${d.error ?? 'try again'}.` });
          return;
        }
      }
      // Promise the email only when the server sends one: it mails what changed about the PROGRAMS the
      // person can open (`describeAccessChange`), so a change to a tournament control alone sends nothing.
      const emailed = member.status === 'active' && describeAccessChange(
        { role: member.role, capabilities: member.capabilities },
        { role: canChangeRole ? role : member.role, capabilities: nextCaps !== undefined ? nextCaps : member.capabilities },
        org,
        // The same limited-before/after the server reads, so a level lead's Communications switch counts (walk §628 A1).
        { limited: { before: wasLimited && !GROUP_UNSCOPED_ROLES.includes(member.role), after: draftLimited } },
      ).length > 0;
      await onChanged(`${possessive(name)} changes are saved.${emailed ? ` We’ve emailed ${first === 'They' ? 'them' : first} what changed.` : ''}`, true);
    } catch {
      setRefusal({ text: 'The changes didn’t save. Check your connection and try again.' });
    } finally {
      setSaving(false);
    }
  }

  const closeAsk = () => { setAsk(null); setAskRefusal(null); };

  /** Where a refusal shows: inside the question that was asked, else at the top of the window (scrolled into view). */
  function refuse(r: Refusal) {
    if (ask) setAskRefusal(r);
    else setRefusal(r);
  }

  // A refusal at the top of a tall window may be scrolled out of sight: bring it into view once it is drawn.
  useEffect(() => {
    if (refusal) noticeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [refusal]);

  async function setStatus(status: 'active' | 'suspended') {
    setActing(true);
    setRefusal(null);
    setAskRefusal(null);
    try {
      const res = await fetch(`/api/admin/members/${member.id}${orgQuery}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const d = await res.json().catch(() => ({})) as { error?: string };
      if (!res.ok) { refuse({ text: d.error ?? 'That didn’t go through. Try again.' }); return; }
      // The action is done: the window closes and the page says so (no Save / Cancel left behind to misread).
      setAsk(null);
      await onChanged(
        status === 'suspended'
          ? `${name} is suspended. We’ve emailed ${first === 'They' ? 'them' : first} to say their access is paused.`
          : `${name} is reinstated.`,
        true,
      );
    } catch {
      refuse({ text: 'Could not reach the server. Nothing changed. Try again.' });
    } finally {
      setActing(false);
    }
  }

  async function remove() {
    setActing(true);
    setAskRefusal(null);
    try {
      const res = await fetch(`/api/admin/members/${member.id}${orgQuery}`, { method: 'DELETE' });
      const d = await res.json().catch(() => ({})) as { error?: string };
      if (!res.ok) { refuse({ text: d.error ?? (member.status === 'invited' ? 'The invitation wasn’t cancelled. Try again.' : 'They weren’t removed. Try again.') }); return; }
      await onChanged(member.status === 'invited' ? `${possessive(name)} invitation was cancelled.` : `${name} was removed from the ${noun}.`, true);
    } catch {
      refuse({ text: 'Could not reach the server. Nothing changed. Try again.' });
    } finally {
      setActing(false);
    }
  }

  async function resetTwoStep() {
    setActing(true);
    setRefusal(null);
    setAskRefusal(null);
    try {
      const res = await fetch(`/api/admin/members/${member.id}/two-step${orgQuery}`, { method: 'POST' });
      const d = await res.json().catch(() => ({})) as { error?: string; code?: string };
      // The one window asked for the viewer's code and they said no: nothing changed.
      if (res.status === 401 && d.code === TWO_STEP_FRESH_CODE) { refuse({ text: 'Nothing changed. Resetting someone’s two-step sign-in needs your code.' }); return; }
      if (!res.ok) { refuse({ text: d.error ?? 'It wasn’t reset. Try again.' }); return; }
      setTwoStep({ on: false, since: null, door: 'none' });
      setAsk(null);
      const them = first === 'They' ? 'them' : first;
      await onChanged(`${possessive(name)} two-step sign-in was reset, and ${first === 'They' ? 'they were' : `${first} was`} signed out everywhere. We’ve emailed ${them}.`, true);
    } catch {
      refuse({ text: 'Could not reach the server. Nothing changed. Try again.' });
    } finally {
      setActing(false);
    }
  }

  async function resend() {
    setActing(true);
    setRefusal(null);
    try {
      const res = await fetch(`/api/admin/members/${member.id}/reinvite${orgQuery}`, { method: 'POST' });
      const d = await res.json().catch(() => ({})) as { error?: string; code?: string; existingAccount?: boolean };
      // `seat`: the store app swaps the server's "upgrade" sentence for plain words (refusalNotice).
      if (!res.ok) { refuse({ text: d.error ?? 'The invite didn’t go out. Try again.', seat: d.code === 'seat_limit_reached' }); return; }
      // The resend refreshes the invitation's date, which the list shows — read it again, and close with the page's notice.
      // Someone who already has an account accepts from Home when they sign in (trust close-out 13). Either way the
      // invitation stays open 30 days from this resend (P2c), which revives one that had run out.
      await onChanged(d.existingAccount
        ? `Invite resent to ${member.email}. They already have an account, so they’ll find it on their Home page when they sign in. It stays open for 30 days.`
        : `Invite resent to ${member.email}. The setup link expires in 24 hours, so ask them to accept it today.`, true);
    } catch {
      refuse({ text: 'Could not reach the server. Nothing changed. Try again.' });
    } finally {
      setActing(false);
    }
  }

  // ── The identity line: not a page header, so it keeps its second line (hub v8) ─────────────────
  const since = member.acceptedAt ? formatInOrgZone(member.acceptedAt, { month: 'long', year: 'numeric' }) : null;
  // An invitation's state. P2c: 30 days after it was last sent it has run out; Resend opens it for another 30.
  const invitedWords = member.lapsed
    ? `invitation ran out, Resend to send it again${coachInvite ? ' · still coaching here' : ''}`
    : coachInvite ? 'invited, still coaching here' : 'invited, not yet joined';
  const identity = [
    member.displayName ? member.email : null,
    member.status === 'invited'
      ? `${roleLabel(member.role)} · ${invitedWords}`
      : since ? `${roleLabel(member.role)} since ${since}` : roleLabel(member.role),
    member.status === 'suspended' ? 'suspended' : null,
  ].filter(Boolean).join(' · ');

  const currentNotOffered = roles && !roles.some(r => r.role === member.role) && !targetIsOwner;

  // ⚖ The member's rare doors END THE BODY at every width (owner, 2026-10-19, amending the 10-09 rare-door entry's
  // carve-out): on a phone the foot's two ends stacked into two pinned rows. Suspend and Reinstate can be undone,
  // so they are RecordAction's ink; Remove is RecordDelete's red. Each still asks first where it did.
  const suspendDoor = viewerIsOwner && !targetIsOwner && member.status === 'active';
  const reinstateDoor = viewerIsOwner && !targetIsOwner && member.status === 'suspended';
  // A pending row is an invitation, not a membership: its red door withdraws the invitation (trust close-out 13).
  const pending = member.status === 'invited';
  const resendDoor = canManage && pending;
  const removeDoor = canManage && !targetIsOwner && !isSelf;
  // A reset can be redone by setting it up again, so it is RecordAction's ink (tab 6); the rule is the server's.
  const resetTwoStepDoor = twoStep?.door === 'club';
  // Only an owner, only for an active admin (the route's rule, lib/co-owner.ts): ruling 1 of Close my account.
  const coOwnerDoor = !!onMakeCoOwner && viewerIsOwner && member.role === 'admin' && member.status === 'active' && !isSelf;
  // ⚖ Club seats Stage 3, H1: the owner's own row carries Step down as owner…, shown even to the only owner (it opens the
  // window that says why, with the way out). The rule is the server's (app/api/admin/members/step-down).
  const stepDownDoor = !!onStepDown && viewerIsOwner && targetIsOwner && isSelf;
  const doors = (stepDownDoor || coOwnerDoor || suspendDoor || reinstateDoor || resendDoor || resetTwoStepDoor || removeDoor) && (
    <div className={styles.recordEnd}>
      {stepDownDoor && (
        <RecordAction icon={<UserMinus size={13} aria-hidden />} onClick={() => onStepDown?.()} disabled={saving || acting}>
          {STEP_DOWN_WORDS.door}
        </RecordAction>
      )}
      {coOwnerDoor && (
        <RecordAction icon={<Crown size={13} aria-hidden />} onClick={() => onMakeCoOwner?.()} disabled={saving || acting}>
          {CO_OWNER_WORDS.door}
        </RecordAction>
      )}
      {suspendDoor && (
        <RecordAction icon={<PauseCircle size={13} aria-hidden />} onClick={() => setAsk('suspend')} disabled={saving || acting}>
          Suspend…
        </RecordAction>
      )}
      {reinstateDoor && (
        <RecordAction icon={<RotateCcw size={13} aria-hidden />} onClick={() => void setStatus('active')} disabled={saving || acting}>
          {acting ? 'Reinstating…' : 'Reinstate'}
        </RecordAction>
      )}
      {resendDoor && (
        <RecordAction icon={<Mail size={13} aria-hidden />} onClick={() => void resend()} disabled={saving || acting}>
          Resend invite
        </RecordAction>
      )}
      {resetTwoStepDoor && (
        <RecordAction icon={<KeyRound size={13} aria-hidden />} onClick={() => setAsk('resetTwoStep')} disabled={saving || acting}>
          Reset two-step sign-in…
        </RecordAction>
      )}
      {removeDoor && (
        <RecordDelete onClick={() => setAsk('remove')} disabled={saving || acting}>
          {pending ? 'Cancel invitation…' : 'Remove…'}
        </RecordDelete>
      )}
    </div>
  );

  return (
    <>
      <KitDialog
        kind="form"
        size="medium"
        title={`Manage ${name}`}
        identity={identity}
        onClose={onClose}
        busy={saving || acting}
        footer={coachInvite ? (
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={acting}>Close</button>
        ) : (
          <>
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving || acting}>Cancel</button>
            {asks.length > 0 && canChangeAccess && (
              <button type="button" className="btn btn-outline" onClick={() => void leaveAsks()} disabled={saving || acting}>{AW.manage.leave}</button>
            )}
            <button type="button" className="btn btn-lime" onClick={() => void save()} disabled={saving || acting}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </>
        )}
      >
        {refusal && <div ref={noticeRef}><PageNotice notice={refusalNotice(refusal, billingHref)} /></div>}
        {asks.length > 0 && canChangeAccess && (
          <div className={styles.askBlock} data-access-ask-line>
            {asks.map(a => <p key={a.access} className={styles.askLine}>{AW.manage.line(askFirst, a.label, a.askedAt)}</p>)}
            <p className={ck.hint}>{AW.manage.hint(askFirst)}</p>
            {leaveFailed && <p className={styles.askFailed} role="alert">{AW.manage.leaveFailed}</p>}
          </div>
        )}

        {coachInvite ? (
          <div className={ck.field}>
            <span className={ck.label}>Role offered</span>
            <p className={styles.readValue}>{roleLabel(member.role)}</p>
            <p className={ck.hint}>
              {first === 'They' ? 'They coach' : `${first} coaches`} here, so the role becomes {first === 'They' ? 'theirs' : possessive(first)} only
              when {first === 'They' ? 'they accept' : `${first} accepts`} it. Coaching stays as it is either way. To offer a different role, cancel
              this invitation and invite {who} again.
            </p>
          </div>
        ) : targetIsOwner && stepDownDoor ? (
          // The owner's own row (the drawing's step 1): the role, read only, with the club's other owners; the door that
          // changes it is Step down as owner…, at the foot.
          <div className={ck.field}>
            <span className={ck.label}>Role</span>
            <p className={styles.readValue}>{coOwnerNames.length > 0 ? `Owner, with ${namesText(coOwnerNames)}` : 'Owner'}</p>
          </div>
        ) : targetIsOwner ? (
          <p className={ck.hint}>Ownership can’t be changed here. Contact support if the organization’s owner needs to change.</p>
        ) : (
          <div className={ck.field}>
            <label className={ck.label} htmlFor="kit-manage-role">Role</label>
            {canChangeRole && roles ? (
              <RolePicker
                id="kit-manage-role"
                roles={roles}
                noun={noun}
                value={role}
                onChange={setRole}
                extra={currentNotOffered ? { role: member.role, label: `${roleLabel(member.role)} (current)` } : undefined}
              />
            ) : (
              <p className={styles.readValue}>{roleLabel(member.role)}</p>
            )}
            {canChangeRole && roles && roleChanged && (
              <p className={ck.hint}>{roles.find(r => r.role === role)?.opens}</p>
            )}
          </div>
        )}

        {!coachInvite && (<>
          <div className={styles.twoFields}>
            <div className={ck.field}>
              <label className={ck.label} htmlFor="kit-manage-title">Title</label>
              <input id="kit-manage-title" className={ck.input} value={title} maxLength={80} onChange={e => setTitle(e.target.value)} placeholder="e.g. Vice-president" disabled={nameLocked} />
              <p className={ck.hint}>{nameLocked ? 'Only an owner can change an owner’s title.' : 'Shown under their name on this list.'}</p>
            </div>
            <div className={ck.field}>
              <label className={ck.label} htmlFor="kit-manage-name">Display name</label>
              <input id="kit-manage-name" className={ck.input} value={displayName} maxLength={60} onChange={e => setDisplayName(e.target.value)} disabled={nameLocked} />
              <p className={ck.hint}>{nameLocked ? 'Only an owner can change an owner’s name.' : 'Shown instead of their email.'}</p>
            </div>
          </div>

          {isVolunteer && (canChangeJob ? (
            <HelpingWithField id="kit-manage-purpose" value={job} onChange={setJob} />
          ) : (
            <div className={ck.field}>
              <span className={ck.label}>{HELPING_WITH.label}</span>
              <p className={styles.readValue}>{job ? HELPING_WITH.option[job] : '—'}</p>
            </div>
          ))}

          {!targetIsOwner && !isVolunteer && (
            <div className={styles.accessBlock}>
              <h3 className={styles.accessTitle}>What {first === 'They' ? 'they' : first} can open</h3>
              <p className={ck.hint}>Each program starts the way every {roleLabel(role).toLowerCase()} has it.</p>
              <table className={`${ck.table} ${styles.accessTable}`}>
                <thead>
                  <tr>
                    <th scope="col">Program</th>
                    <th scope="col" className={styles.valueCell}>For {who}</th>
                  </tr>
                </thead>
                <tbody>
                  {accessRows.map(a => {
                    // ⚖ The programs never given to a member limited to some teams (`LIMIT_BARRED_PROGRAMS`): Families (Ask 12),
                    // Sponsorships (Board Ready Stage 6), Accounting and Members (Team Structure Stage 2a, ruling aa). The server
                    // refuses each; the row says why, where it is, and offers no "On".
                    // ⚖ Club seats Stage 3, rulings 3 and 13 (owner 2026-12-21): the two switches are barred for a member limited to
                    // some levels (the list above), and Fields and permits for a league admin or registrar.
                    const leagueBarred = switchBarredForRole(role, a.module);
                    const barred = leagueBarred || programBarredFor(a.module, role, draftLimited);
                    const peopleLimited = a.module === 'module_people' && draftLimited && a.canOpen;
                    const commsWithoutSeat = a.module === 'module_communications' && !draftLimited && a.canOpen
                      && writesWithoutASeat({ role, capabilities: Object.keys(draftCaps).length ? draftCaps : null }, false);
                    const photosOnly = a.module === 'module_public_site' && photosOn && !draftOpens('module_public_site') && capOn('news_photos');
                    // ⚖ Team Structure Stage 2b, call 1: a member limited to some levels writes group email only when they RUN
                    // their levels AND hold this switch. Look only: why, and no "On" (unless it is on now, so it can go off).
                    const commsLimited = a.module === 'module_communications' && draftLimited;
                    const commsLookOnly = commsLimited && !runs;
                    const sentence = leagueBarred ? CS.fieldsLeagueBar
                      : barred ? BARRED_ROW[a.module] ?? SWITCH_LIMITED_ROW[a.module] ?? null
                      : isSwitch(a.module) ? SWITCH_CAPTION[a.module] ?? null
                      : peopleLimited ? CS.peopleLimitedRow(tickedNames.length ? tickedNames : member.repGroupNames ?? [])
                      : commsWithoutSeat ? (draftOpens('website_announcements') ? CS.commsWebsiteRow : CS.commsRunsEveryRow)
                      : commsLookOnly ? LL.commsLookOnlyRow
                      : commsLimited ? LL.commsLeadRow
                      : photosOnly ? CLUB_PHOTO_WORDS.memberPhotosOnly(first)
                      // The Communications switch says what it covers, always, so turning it off never surprises (tab 4, ask 5).
                      : consequence(a.module, saved.get(a.module) ?? false, a.canOpen, first, noun) ?? (a.module === 'module_communications' ? PLACE.switchLine : null);
                    const fold = a.module === 'module_tournaments' && (canChangeAccess || canScopeTournaments) && a.canOpen ? 'tournaments'
                      : a.module === 'module_rep_teams' && canScopeGroups && a.canOpen ? 'rep-teams'
                      : a.module === 'module_members' && canChangeAccess ? 'members'
                      : a.module === 'module_public_site' && canChangeAccess && photosOn ? 'public-site'
                      // Board Ready Stage 3, ruling 2: "Open saved files" folds under People (drawing tab 1).
                      : a.module === 'module_people' && canChangeAccess && !barred ? 'people' : null;
                    return (
                      <AccessRow
                        key={a.module}
                        access={a}
                        who={who}
                        // Barred: no "On" to offer (absent beats disabled) — unless it is on now, so it can be turned off.
                        editable={canChangeAccess && (!barred || a.canOpen) && (!commsLookOnly || a.canOpen)}
                        // An owner, admin or treasurer opens every level: no fold, no picker, one quiet line (tab 4 note 4).
                        note={a.module === 'module_rep_teams' && a.canOpen && draftNeverLimited && !targetIsOwner
                          ? LL.everyLevelForRole(roleLabel(role)) : null}
                        initiallyOpen={fold === 'rep-teams'}
                        onChange={on => {
                          setCap(a.module, on);
                          // ⚖ Turning Website and announcements on opens Public site and Communications for them (drawing, Manage tab).
                          if (on && a.module === 'website_announcements') {
                            setCap('module_public_site', true);
                            setCap('module_communications', true);
                          }
                        }}
                        sentence={sentence}
                        fold={fold}
                        marked={askedFor.has(a.module as AskableAccess)}
                      >
                        {fold === 'tournaments' && (
                          <>
                            {canChangeAccess && draftOpens('module_tournaments') && (
                              <div className={styles.foldList}>
                                {TOURNAMENT_CONTROLS.map(c => (
                                  <label key={c.cap} className={styles.foldRow}>
                                    <span>
                                      {c.label}
                                      {capOn(c.cap) !== roleGives(c.cap) && <span className={styles.changedLine}>Changed for {who}</span>}
                                    </span>
                                    <OnOffSelect className={`${ck.select} ${styles.foldSelect}`} on={capOn(c.cap)} onChange={on => setCap(c.cap, on)} label={c.label} />
                                  </label>
                                ))}
                              </div>
                            )}
                            {canScopeTournaments && draftOpens('module_tournaments') && (
                              <div className={styles.foldList}>
                                <div role="radiogroup" aria-label={`Tournaments for ${who}`} className={styles.choiceList}>
                                  <label className={styles.choiceRow}>
                                    <input type="radio" name="tournament-scope" checked={!onlyTicked} onChange={() => setOnlyTicked(false)} />
                                    <span>{TW.every}</span>
                                  </label>
                                  <label className={styles.choiceRow}>
                                    <input type="radio" name="tournament-scope" checked={onlyTicked} onChange={() => setOnlyTicked(true)} />
                                    <span>{TW.onlyTicked}</span>
                                  </label>
                                </div>
                                {onlyTicked && (
                                  <div className={styles.levelTicks}>
                                    <p className={ck.hint}>
                                      {tournaments.length === 0 ? TW.noneToTick
                                        : assignments.length === 0 ? TW.noneHint
                                        : TW.only(assignments.length)}
                                    </p>
                                    {tournaments.map(t => (
                                      <label key={t.id} className={styles.checkRow}>
                                        <input
                                          type="checkbox"
                                          checked={assignments.includes(t.id)}
                                          onChange={() => setAssignments(prev => (prev.includes(t.id) ? prev.filter(id => id !== t.id) : [...prev, t.id]))}
                                        />
                                        <span>{t.name}{t.year ? ` ${t.year}` : ''}</span>
                                      </label>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                        )}
                        {fold === 'rep-teams' && (
                          <div className={`${styles.foldList} ${styles.levelFold}`}>
                            {/* Team Structure Stage 2a (tab 4): which levels, then Run the teams or Look only. */}
                            <div role="radiogroup" aria-label={`Levels for ${who}`} className={styles.choiceList}>
                              <label className={styles.choiceRow}>
                                <input type="radio" name="level-scope" checked={!onlySome} onChange={() => setOnlySome(false)} />
                                <span>{LL.everyLevel}</span>
                              </label>
                              <label className={styles.choiceRow}>
                                <input type="radio" name="level-scope" checked={onlySome} onChange={() => setOnlySome(true)} />
                                <span>{LL.onlyTheseLevels}</span>
                              </label>
                            </div>
                            {!onlySome && !draftNeverLimited && (
                              <div className={styles.choiceGroup}>
                                <span className={styles.choiceHead} aria-hidden>{CS.everyLevelCan(first)}</span>
                                <div role="radiogroup" aria-label={CS.everyLevelCan(first)} className={styles.choiceList}>
                                  <label className={styles.choiceRow}>
                                    <input type="radio" name="every-level-run" checked={runsEvery} onChange={() => setCap('runs_every_level', true)} />
                                    <span><b>{LL.runTeams}</b><span className={ck.hint}>{LL.runTeamsLine}</span></span>
                                  </label>
                                  <label className={styles.choiceRow}>
                                    <input type="radio" name="every-level-run" checked={!runsEvery} onChange={() => setCap('runs_every_level', false)} />
                                    <span><b>{LL.lookOnly}</b><span className={ck.hint}>{CS.everyLevelLookOnlyLine}</span></span>
                                  </label>
                                </div>
                              </div>
                            )}
                            {onlySome && (
                              <div className={styles.levelTicks}>
                                {repGroups.map(g => (
                                  <label key={g.id} className={styles.checkRow}>
                                    <input
                                      type="checkbox"
                                      checked={groupIds.includes(g.id)}
                                      onChange={() => setGroupIds(prev => (prev.includes(g.id) ? prev.filter(id => id !== g.id) : [...prev, g.id]))}
                                    />
                                    <span>
                                      {g.name}
                                      {g.teamCount !== undefined && <span className={styles.levelCount}> {LL.levelTeams(g.teamCount)}</span>}
                                    </span>
                                  </label>
                                ))}
                                {pickALevel && <p className={ck.hint}>{LL.pickALevel}</p>}
                              </div>
                            )}
                            {onlySome && (
                              <div className={styles.choiceGroup}>
                                <span className={styles.choiceHead} aria-hidden>{LL.inLevelsCan(first, tickedNames)}</span>
                                <div role="radiogroup" aria-label={LL.inLevelsCan(first, tickedNames)} className={styles.choiceList}>
                                  <label className={styles.choiceRow}>
                                    <input type="radio" name="level-run" checked={runs} onChange={() => setRuns(true)} />
                                    <span><b>{LL.runTeams}</b><span className={ck.hint}>{LL.runTeamsLine}</span></span>
                                  </label>
                                  <label className={styles.choiceRow}>
                                    <input type="radio" name="level-run" checked={!runs} onChange={() => setRuns(false)} />
                                    <span><b>{LL.lookOnly}</b><span className={ck.hint}>{LL.lookOnlyLine(tickedNames)}</span></span>
                                  </label>
                                </div>
                              </div>
                            )}
                            {turnsOff.length > 0 && (
                              <p className={ck.hint}>{LL.limitTurnsOff(turnsOff)}</p>
                            )}
                          </div>
                        )}
                        {fold === 'public-site' && (
                          <div className={styles.foldList}>
                            <label className={styles.foldRow}>
                              <span>
                                {CLUB_PHOTO_WORDS.memberRow}
                                <span className={`${ck.hint} ${styles.foldNote}`}>{CLUB_PHOTO_WORDS.memberRowLine}</span>
                                {capOn('news_photos') !== roleGives('news_photos') && <span className={styles.changedLine}>Changed for {who}</span>}
                              </span>
                              <OnOffSelect className={`${ck.select} ${styles.foldSelect}`} on={capOn('news_photos')} onChange={on => setCap('news_photos', on)} label={CLUB_PHOTO_WORDS.memberRow} />
                            </label>
                          </div>
                        )}
                        {fold === 'people' && draftOpens('module_people') && (
                          <div className={styles.foldList}>
                            <label className={styles.foldRow}>
                              <span>
                                {PEOPLE_WORDS.member.filesRow}
                                <span className={`${ck.hint} ${styles.foldNote}`}>{CS.filesLine}</span>
                                {capOn('people_files') !== roleGives('people_files') && <span className={styles.changedLine}>Changed for {who}</span>}
                              </span>
                              <OnOffSelect className={`${ck.select} ${styles.foldSelect}`} on={capOn('people_files')} onChange={on => setCap('people_files', on)} label={PEOPLE_WORDS.member.filesRow} />
                            </label>
                          </div>
                        )}
                        {fold === 'members' && draftOpens('module_members') && (
                          <div className={styles.foldList}>
                            <label className={styles.foldRow}>
                              <span>
                                Invite and manage members
                                {capOn('manage_members') !== roleGives('manage_members') && <span className={styles.changedLine}>Changed for {who}</span>}
                              </span>
                              <OnOffSelect className={`${ck.select} ${styles.foldSelect}`} on={capOn('manage_members')} onChange={on => setCap('manage_members', on)} label="Invite and manage members" />
                            </label>
                          </div>
                        )}
                      </AccessRow>
                    );
                  })}
                </tbody>
              </table>
              <p className={ck.hint}>Plan &amp; billing and organization settings stay with the owner; they can’t be handed out here.</p>
            </div>
          )}
        </>)}

        {twoStep && (
          <div className={`${ck.field} ${styles.twoStepField}`}>
            <span className={ck.label}>Two-step sign-in</span>
            <p className={styles.readValue}>{twoStep.on ? (twoStep.since ? `On since ${formatStoredDate(twoStep.since)}` : 'On') : 'Off'}</p>
            {twoStep.door === 'own_first' && (
              <p className={ck.hint}>
                To reset it, turn on two-step sign-in for your own account first.{' '}
                <Link href="/account/security">Open Sign-in &amp; security</Link>
              </p>
            )}
            {twoStep.door === 'support' && (
              <p className={ck.hint}>
                Only FieldLogicHQ support can reset this one. {first === 'They' ? 'They email' : `${first} emails`} {FIELDLOGICHQ_CONTACT_EMAIL} from
                {' '}the address they sign in with.
              </p>
            )}
          </div>
        )}

        {doors}
      </KitDialog>

      {ask === 'resetTwoStep' && (
        <KitDialog
          kind="question"
          title={`Reset ${possessive(first === 'They' ? name : first)} two-step sign-in?`}
          onClose={closeAsk}
          busy={acting}
          footer={
            <>
              <button type="button" className="btn btn-outline" onClick={closeAsk} disabled={acting}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={() => void resetTwoStep()} disabled={acting} data-autofocus="" id="kit-manage-reset-two-step">
                {acting ? 'Resetting…' : 'Reset two-step'}
              </button>
            </>
          }
        >
          <p>
            {possessive(first === 'They' ? name : first)} authenticator app and backup codes stop working, and {first === 'They' ? 'they are' : `${first} is`} signed
            out everywhere. Next time {first === 'They' ? 'they sign' : `${first} signs`} in with their password, they set up two-step sign-in again.
          </p>
          <p>We’ll email {first === 'They' ? 'them' : first} to say you did this. It’s recorded in the audit log.</p>
          {askRefusal && <PageNotice notice={refusalNotice(askRefusal, billingHref)} />}
        </KitDialog>
      )}

      {ask === 'suspend' && (
        <KitDialog
          kind="question"
          title={`Suspend ${name}?`}
          onClose={closeAsk}
          busy={acting}
          footer={
            <>
              <button type="button" className="btn btn-outline" onClick={closeAsk} disabled={acting}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={() => void setStatus('suspended')} disabled={acting} data-autofocus="">
                {acting ? 'Suspending…' : `Suspend ${first === 'They' ? 'them' : first}`}
              </button>
            </>
          }
        >
          <p>
            {first === 'They' ? 'They' : first} won’t be able to sign in to {org.name} until you reinstate them. Their role
            and access are kept. We’ll email {first === 'They' ? 'them' : first} to say their access is paused.
          </p>
          {askRefusal && <PageNotice notice={refusalNotice(askRefusal, billingHref)} />}
        </KitDialog>
      )}

      {ask === 'remove' && (
        <KitDialog
          kind="question"
          title={pending ? `Cancel ${possessive(name)} invitation?` : `Remove ${name}?`}
          onClose={closeAsk}
          busy={acting}
          footer={
            <>
              <button type="button" className="btn btn-outline" onClick={closeAsk} disabled={acting}>{pending ? 'Keep it' : 'Cancel'}</button>
              <button type="button" className="btn btn-danger" onClick={() => void remove()} disabled={acting || (!impact && !coachInvite)} data-autofocus="">
                {pending ? (acting ? 'Cancelling…' : 'Cancel invitation') : (acting ? 'Removing…' : 'Remove')}
              </button>
            </>
          }
        >
          {coachInvite ? (
            // P2b: only the waiting role is withdrawn. Their coaching and their account are not touched, and no email goes.
            <p>
              {first === 'They' ? 'They won’t' : `${first} won’t`} get the {roleLabel(member.role).toLowerCase()} role, and we won’t email
              {' '}{who}. {first === 'They' ? 'Their' : possessive(first)} coaching stays as it is.
            </p>
          ) : !impact ? (
            impactFailed
              ? <p role="alert">We couldn’t check what removing them changes. Close this and try again.</p>
              : <LoadingState inline label="Loading what this changes…" />
          ) : pending ? (
            // Trust close-out 13: a withdrawn invitation. They never joined, so nothing of the club's is lost and no email goes.
            <p>
              {first === 'They' ? 'They' : first} won’t be able to join {org.name} with it, and we won’t email them.
              {impact.accountKept ? ' Their FieldLogicHQ account isn’t affected.' : ' The account this invitation set up for them is deleted too.'}
            </p>
          ) : (
            <>
              {/* J4-036 / F-A5-10: removal keeps the account whenever the person is anywhere else — another org, a free
                  Coaches Portal, or a family connection (a parent still signs in to see their child). */}
              {impact.accountKept ? (
                <p>
                  This removes {first === 'They' ? 'them' : first} from {org.name}. Their account is kept
                  {impact.otherOrgCount > 0 ? `, along with their ${impact.otherOrgCount} other organization${impact.otherOrgCount === 1 ? '' : 's'}` : ''}.
                  {impact.familyLinkCount > 0 ? ' They can still sign in to see their family.' : ''}
                </p>
              ) : (
                <p>This permanently deletes their account. They would need a new invitation to come back.</p>
              )}
              {impact.coachingAssignmentCount > 0 && (
                // Coaching goes only with the account: a kept account keeps its team staff places (review 2026-11-30).
                <p>
                  They hold {impact.coachingAssignmentCount} coaching assignment{impact.coachingAssignmentCount === 1 ? '' : 's'}
                  {impact.accountKept
                    ? '. Removing them here doesn’t end coaching. To end it on one of your teams, take them off that team’s staff in Rep teams.'
                    : `, which ${impact.coachingAssignmentCount === 1 ? 'is' : 'are'} lost.`}
                </p>
              )}
              {(impact.tournamentCount > 0 || impact.divisionCount > 0) && (
                <p>
                  They are the contact for
                  {impact.tournamentCount > 0 ? ` ${impact.tournamentCount} tournament${impact.tournamentCount === 1 ? '' : 's'}` : ''}
                  {impact.tournamentCount > 0 && impact.divisionCount > 0 ? ' and' : ''}
                  {impact.divisionCount > 0 ? ` ${impact.divisionCount} division${impact.divisionCount === 1 ? '' : 's'}` : ''}; those go back to the tournament’s default contact.
                </p>
              )}
            </>
          )}
          {askRefusal && <PageNotice notice={refusalNotice(askRefusal, billingHref)} />}
        </KitDialog>
      )}
    </>
  );
}

/** On or Off — the access table's one choice (owner, 2026-10-19). */
function OnOffSelect({ on, onChange, label, className }: {
  on: boolean;
  onChange: (on: boolean) => void;
  label: string;
  className: string;
}) {
  return (
    <select className={className} value={on ? 'on' : 'off'} onChange={e => onChange(e.target.value === 'on')} aria-label={label}>
      <option value="on">On</option>
      <option value="off">Off</option>
    </select>
  );
}

/** One program row: On or Off for this member, marked when it differs from the role, the consequence, and an
 *  optional fold. */
function AccessRow({
  access,
  who,
  editable,
  onChange,
  sentence,
  fold,
  note = null,
  initiallyOpen = false,
  marked = false,
  children,
}: {
  access: ProgramAccess;
  who: string;
  editable: boolean;
  onChange: (on: boolean) => void;
  sentence: string | null;
  fold: string | null;
  /** A quiet line under the program's name (not a warning): "Admins open every level." (Stage 2a). */
  note?: string | null;
  /** The fold starts open (Stage 2a tab 4 note 1: the levels show without a tap). */
  initiallyOpen?: boolean;
  /** Club seats Stage 4: the row a waiting ask is for (drawing: "the page marked"). */
  marked?: boolean;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  // The draft's own answer: the role's, unless this member is set otherwise (`override` is null when they match).
  const on = access.override === null ? access.roleDefault : access.override === 'on';
  // A read-only row shows the gate's answer; when something besides this member's setting closes it (the plan, the
  // Families limit), "Changed for" would contradict the "Off" beside it — so it marks only an answer it explains.
  const changed = access.override !== null && (editable || access.canOpen === on);
  return (
    <>
      <tr className={marked ? styles.askedRow : undefined} data-asked={marked || undefined}>
        <td className={ck.cellTitle}>
          {fold ? (
            <button type="button" className={styles.foldToggle} aria-expanded={open} onClick={() => setOpen(o => !o)}>
              {access.label}
              <ChevronRight size={14} className={`${styles.foldChevron}${open ? ` ${styles.foldChevronOpen}` : ''}`} aria-hidden />
            </button>
          ) : access.label}
          {changed && <span className={styles.changedLine}>Changed for {who}</span>}
          {note && <span className={`${ck.hint} ${styles.rowNote}`}>{note}</span>}
        </td>
        <td className={styles.valueCell}>
          {editable ? (
            <OnOffSelect className={`${ck.select} ${styles.accessSelect}`} on={on} onChange={onChange} label={`${access.label} for ${who}`} />
          ) : (
            <span>{access.canOpen ? 'On' : 'Off'}</span>
          )}
        </td>
      </tr>
      {sentence && (
        <tr className={styles.sentenceRow}>
          <td colSpan={2}>{sentence}</td>
        </tr>
      )}
      {fold && open && (
        <tr className={styles.foldRowWrap}>
          <td colSpan={2}>{children}</td>
        </tr>
      )}
    </>
  );
}
