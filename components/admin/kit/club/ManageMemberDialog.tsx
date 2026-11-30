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
import { ChevronRight, KeyRound, Mail, PauseCircle, RotateCcw } from 'lucide-react';
import { whatTheyCanOpen, describeAccessChange, familiesBarredFor, roleLabel, type ProgramAccess } from '@/lib/member-access';
import { ROLE_DEFAULTS, type Capability } from '@/lib/roles';
import type { Organization, OrgRole } from '@/lib/types';
import { formatInOrgZone, formatStoredDate } from '@/lib/timezone';
import { TWO_STEP_FRESH_CODE } from '@/lib/code-again';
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
import { PLACE } from '@/lib/club-group-email-words';
import { CLUB_PHOTO_WORDS } from '@/lib/club-photo-words';
import { useSitePhotos } from './ClubBriefProvider';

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
  const [groupIds, setGroupIds] = useState<string[]>(() => [...member.repGroupIds]);
  const [saving, setSaving] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  // A refusal from an action asked in its own question window shows INSIDE that window (never behind it, where a tall
  // Manage window leaves it scrolled out of sight): the question stays open so the person can read it and try again.
  const [askRefusal, setAskRefusal] = useState<Refusal | null>(null);
  const noticeRef = useRef<HTMLDivElement | null>(null);
  const [ask, setAsk] = useState<Ask>(null);
  const [acting, setActing] = useState(false);
  const [impact, setImpact] = useState<RemoveImpact | null>(null);
  const [impactFailed, setImpactFailed] = useState(false);
  const [twoStep, setTwoStep] = useState<TwoStepLine | null>(null);

  // The saved answer and the draft's answer, from the ONE computation the gates use.
  const saved = useMemo(() => new Map(member.access.map(a => [a.module, a.canOpen])), [member.access]);
  const draftAccess: ProgramAccess[] = useMemo(
    () => whatTheyCanOpen({ role, capabilities: Object.keys(caps).length ? caps : null }, org),
    [role, caps, org],
  );
  const draftOpens = (cap: Capability) => draftAccess.find(a => a.module === cap)?.canOpen ?? false;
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
  const canChangeAccess = viewerIsOwner && !targetIsOwner;
  const canScopeGroups = (viewerRole === 'owner' || viewerRole === 'admin') && !targetIsOwner && repGroups.length > 0;
  const canScopeTournaments = canManage && !targetIsOwner && tournaments.length > 0;

  // A volunteer's access is their job (P1): "Helping with", for anyone who may invite.
  const isVolunteer = role === 'official' && !targetIsOwner;
  const canChangeJob = isVolunteer && canManage && !isSelf;

  const roleChanged = role !== member.role;
  const titleChanged = title.trim() !== (member.title ?? '');
  const nameChanged = displayName.trim() !== (member.displayName ?? '');
  const capsChanged = !isVolunteer && canChangeAccess && !sameCaps(member.capabilities, caps);
  const jobChanged = canChangeJob && job !== null && job !== volunteerJobOf(member.capabilities);
  // The access this save writes — the owner's program table, or a volunteer's job; undefined when neither moved.
  const nextCaps = capsChanged
    ? (Object.keys(caps).length ? caps : null)
    : jobChanged && job ? withVolunteerJob(member.capabilities, job) : undefined;
  const groupsChanged = canScopeGroups && !sameSet(groupIds, member.repGroupIds);
  const assignmentsChanged = canScopeTournaments && !sameSet(assignments, member.assignedTournamentIds);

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
  const roleGives = (cap: Capability) => role === 'owner' || ROLE_DEFAULTS[role]?.has(cap) === true;
  const capOn = (cap: Capability) => (cap in caps ? caps[cap] : roleGives(cap));
  const setCap = (cap: Capability, on: boolean) => {
    setCaps(prev => {
      const next = { ...prev };
      if (on === roleGives(cap)) delete next[cap];
      else next[cap] = on;
      return next;
    });
  };

  async function save() {
    setRefusal(null);
    const body: Record<string, unknown> = {};
    if (canChangeRole && roleChanged) body.role = role;
    if (titleChanged) body.title = title.trim() || null;
    if (nameChanged) body.displayName = displayName.trim() || null;
    if (nextCaps !== undefined) body.capabilities = nextCaps;
    if (groupsChanged) body.repGroupIds = groupIds;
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
          setRefusal({ text: d.error ?? 'The changes didn’t save. Try again.', seat: d.code === 'seat_limit_reached' });
          return;
        }
      }
      if (assignmentsChanged) {
        const res = await fetch(`/api/admin/members/${member.id}/assignments${orgQuery}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tournamentIds: assignments }),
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
      const d = await res.json().catch(() => ({})) as { error?: string; existingAccount?: boolean };
      if (!res.ok) { refuse({ text: d.error ?? 'The invite didn’t go out. Try again.' }); return; }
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
  const doors = (suspendDoor || reinstateDoor || resendDoor || resetTwoStepDoor || removeDoor) && (
    <div className={styles.recordEnd}>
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
            <button type="button" className="btn btn-lime" onClick={() => void save()} disabled={saving || acting}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </>
        )}
      >
        {refusal && <div ref={noticeRef}><PageNotice notice={refusalNotice(refusal, billingHref)} /></div>}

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
                    <th scope="col">For {who}</th>
                  </tr>
                </thead>
                <tbody>
                  {draftAccess.map(a => {
                    // ⚖ Families is never given to a member limited to some teams (Ask 12): the server refuses it; the row
                    // says why, where it is (Club Tier Stage 5b).
                    const familiesBarred = a.module === 'module_families' && familiesBarredFor(role, groupIds.length > 0);
                    // Board Ready Stage 6: Sponsorships the same way (the server refuses it too).
                    const sponsorshipsBarred = a.module === 'module_sponsorships' && familiesBarredFor(role, groupIds.length > 0);
                    const photosOnly = a.module === 'module_public_site' && photosOn && !draftOpens('module_public_site') && capOn('news_photos');
                    const sentence = familiesBarred ? FAMILIES_LIMITED_ROW : sponsorshipsBarred ? SPONSORSHIPS_WORDS.limitedRow
                      : photosOnly ? CLUB_PHOTO_WORDS.memberPhotosOnly(first)
                      // The Communications switch says what it covers, always, so turning it off never surprises (tab 4, ask 5).
                      : consequence(a.module, saved.get(a.module) ?? false, a.canOpen, first, noun) ?? (a.module === 'module_communications' ? PLACE.switchLine : null);
                    const fold = a.module === 'module_tournaments' && (canChangeAccess || canScopeTournaments) && a.canOpen ? 'tournaments'
                      : a.module === 'module_rep_teams' && canScopeGroups && a.canOpen ? 'rep-teams'
                      : a.module === 'module_members' && canChangeAccess ? 'members'
                      : a.module === 'module_public_site' && canChangeAccess && photosOn ? 'public-site' : null;
                    return (
                      <AccessRow
                        key={a.module}
                        access={a}
                        who={who}
                        // Barred: no "On" to offer (absent beats disabled) — unless it is on now, so it can be turned off.
                        editable={canChangeAccess && (!familiesBarred || a.canOpen)}
                        onChange={on => setCap(a.module, on)}
                        sentence={sentence}
                        fold={fold}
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
                                <p className={ck.hint}>
                                  {assignments.length === 0
                                    ? 'Every tournament. Tick some to limit them to those.'
                                    : `Only ${assignments.length} tournament${assignments.length === 1 ? '' : 's'}.`}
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
                          </>
                        )}
                        {fold === 'rep-teams' && (
                          <div className={styles.foldList}>
                            <p className={ck.hint}>
                              {groupIds.length === 0 ? 'Every team group. Tick some to limit them to those.' : `Only ${groupIds.length} group${groupIds.length === 1 ? '' : 's'}.`}
                            </p>
                            {repGroups.map(g => (
                              <label key={g.id} className={styles.checkRow}>
                                <input
                                  type="checkbox"
                                  checked={groupIds.includes(g.id)}
                                  onChange={() => setGroupIds(prev => (prev.includes(g.id) ? prev.filter(id => id !== g.id) : [...prev, g.id]))}
                                />
                                <span>{g.name}</span>
                              </label>
                            ))}
                          </div>
                        )}
                        {fold === 'public-site' && (
                          <div className={styles.foldList}>
                            <label className={styles.foldRow}>
                              <span>
                                {CLUB_PHOTO_WORDS.memberRow}
                                <span className={ck.hint}>{CLUB_PHOTO_WORDS.memberRowLine}</span>
                                {capOn('news_photos') !== roleGives('news_photos') && <span className={styles.changedLine}>Changed for {who}</span>}
                              </span>
                              <OnOffSelect className={`${ck.select} ${styles.foldSelect}`} on={capOn('news_photos')} onChange={on => setCap('news_photos', on)} label={CLUB_PHOTO_WORDS.memberRow} />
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
                <a href="/account/security">Open Sign-in &amp; security</a>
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
  children,
}: {
  access: ProgramAccess;
  who: string;
  editable: boolean;
  onChange: (on: boolean) => void;
  sentence: string | null;
  fold: string | null;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  // The draft's own answer: the role's, unless this member is set otherwise (`override` is null when they match).
  const on = access.override === null ? access.roleDefault : access.override === 'on';
  // A read-only row shows the gate's answer; when something besides this member's setting closes it (the plan, the
  // Families limit), "Changed for" would contradict the "Off" beside it — so it marks only an answer it explains.
  const changed = access.override !== null && (editable || access.canOpen === on);
  return (
    <>
      <tr>
        <td className={ck.cellTitle}>
          {fold ? (
            <button type="button" className={styles.foldToggle} aria-expanded={open} onClick={() => setOpen(o => !o)}>
              {access.label}
              <ChevronRight size={14} className={`${styles.foldChevron}${open ? ` ${styles.foldChevronOpen}` : ''}`} aria-hidden />
            </button>
          ) : access.label}
          {changed && <span className={styles.changedLine}>Changed for {who}</span>}
        </td>
        <td>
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
