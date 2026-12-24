'use client';
/**
 * MEMBERS on the kit (Club Tier Stage 1, screens session; ratified specimen 5, club hub v8). Rendered
 * by the Members page (its old page went with Admin Design Continuity Part B, area 2), which tournament
 * Settings → Members re-exports.
 *
 *   The board first — the people who run the organization — with "What they can open", computed by
 *   the one access computation (`whatTheyCanOpen`), never typed, and a chip per change from the
 *   role's defaults (J10-024). Volunteers and coaching staff are their own collapsed sections
 *   (Ask 6; S1-03 — coaching staff are managed on each team's staff page). The Role Guide is
 *   rewritten from the role defaults (J10-004 / A13).
 *
 *   Invite / Manage / Resend / Remove render only for someone who can manage members (J10-012);
 *   a treasurer reads the board. Suspend asks first (J10-018). Manage has ONE Save (J10-021).
 *
 * ⚠ Deliberately not as drawn (flagged at build time): Resend and Remove live in Manage's footer
 * (the drawing's rows show only Manage); the coaching-staff count has no "across N teams" (the
 * members read does not carry a coach's teams); the Role Guide is open, below the lists, as drawn.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ScrollText, UserPlus, ChevronRight, AlertTriangle } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import type { AccessAsksCard } from '@/lib/access-asks';
import { usePageTitle } from '@/lib/usePageTitle';
import { hasCapability, countsAsSeat } from '@/lib/roles';
import { PLAN_CONFIG } from '@/lib/plan-config';
import { hasModuleEntitlement, planCarriesModule, isClubPlan } from '@/lib/module-entitlements';
import { roleLabel, membersLabel, runsEveryLevelGrant, TOURNAMENT_LIMIT_WORDS, familiesBarredFor } from '@/lib/member-access';
import { getBillingHref, isTournamentTier } from '@/lib/billing-urls';
import { isTeamWorkspaceOrg } from '@/lib/team-workspace-kind';
import { formatStoredDate, orgDayKey, tournamentToday } from '@/lib/timezone';
import {
  downloadXLSX, generateCSV, downloadCSVBlob, buildFilename, serializeRows, serializeHeaders, type ExportColumnDef,
} from '@/lib/export';
// ⚖ Inside Organization (Club Tier Stage 13i, A5) the place names this tab, so only its actions remain (TabPageHeader).
import { TabPageHeader } from '@/components/admin/kit/club/PlaceFrame';
import ExportMenu from '@/components/admin/ExportMenu';
import { kit } from '@/components/coaches/kit';

import { accessSummary, accessShort, overrideChips } from './member-summary';
import {
  boardOrder, memberName, twoStepIsWaiting, twoStepWords,
  type KitMember, type AssignableRoleOption, type TournamentOption, type RepGroupOption,
} from './members-types';
import InviteMemberDialog from './InviteMemberDialog';
import type { InviteChoiceKey } from '@/lib/invite-choices';
import PageNotice, { useNotice } from './PageNotice';
import ManageMemberDialog from './ManageMemberDialog';
import MakeCoOwnerDialog, { coOwnerCandidates } from './MakeCoOwnerDialog';
import StepDownDialog from './StepDownDialog';
import { STEP_DOWN_NOTICE_KEY, stepDownNoticeText, takeStepDownNotice, type StepDownNotice } from '@/lib/owner-step-down';
import RoleGuide from './RoleGuide';
import ck from './ClubKit.module.css';
import styles from './Members.module.css';
import LoadingState from '@/components/shared/LoadingState';
import { NotYours } from './NotYours';
import { LEVEL_LEAD_WORDS } from '@/lib/level-lead-words';

const EXPORT_COLS: ExportColumnDef[] = [
  { label: 'Display Name', key: 'displayName', format: 'text' },
  { label: 'Email',        key: 'email',        format: 'text' },
  { label: 'Role',         key: 'roleLabel',    format: 'text' },
  { label: 'Status',       key: 'statusLabel',  format: 'text' },
  { label: 'Last Sign In', key: 'lastSignIn',   format: 'text' },
  { label: 'Invited',      key: 'invitedAt',    format: 'text' },
];
/** Board Ready two-step, Part 4: the export gains the column only where the screen shows it (owners and admins). */
const EXPORT_TWO_STEP_COL: ExportColumnDef = { label: 'Two-Step', key: 'twoStep', format: 'text' };
const STATUS_WORD = { invited: 'Invited', active: 'Active', suspended: 'Suspended' } as const;
/** An invitation 30 days past its last send (P2c): it can't be accepted until Resend sends it again. */
const LAPSED_WORD = 'Invitation ran out';

/** "Today" or "Sep 24" — the org's calendar day, never the reader's. */
function dayLabel(iso: string | null): string {
  if (!iso) return '—';
  return orgDayKey(iso) === tournamentToday() ? 'Today' : formatStoredDate(iso, { withYear: false });
}

export default function MembersKit() {
  const { currentOrg, userRole, userCapabilities, user, loading, canOpen, limitedToTeamGroups } = useOrg();
  const pageTitle = membersLabel(currentOrg);
  usePageTitle(pageTitle);
  const slug = currentOrg?.slug ?? '';
  const orgQuery = slug ? `?orgSlug=${encodeURIComponent(slug)}` : '';

  // The ONE gate the hub and the rail ask too (role + plan — `canOpenModule`), never a rebuild of it.
  const canSee = canOpen('module_members');
  const canManage = !!userRole && hasCapability(userRole, userCapabilities, 'manage_members');
  const isOwner = userRole === 'owner';

  const [members, setMembers] = useState<KitMember[]>([]);
  const [listState, setListState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [roles, setRoles] = useState<AssignableRoleOption[] | null>(null);
  const [rolesFailed, setRolesFailed] = useState(false);
  const [tournaments, setTournaments] = useState<TournamentOption[]>([]);
  const [repGroups, setRepGroups] = useState<RepGroupOption[]>([]);
  /** Club seats 3B: whether the levels read has answered, for the invite's "Which level?" (a failed read is not "no levels"). */
  const [repGroupsState, setRepGroupsState] = useState<'loading' | 'ready' | 'failed'>('loading');
  /** Club seats 3B: the invite's choices this organization hands out, and whether the club has a house league season. */
  const [choices, setChoices] = useState<InviteChoiceKey[] | null>(null);
  const [seasonExists, setSeasonExists] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  /** The role the invite opens on — the volunteer role when the Staff kit's door sent them (Stage 6, A26). */
  const [inviteRole, setInviteRole] = useState<'official' | null>(null);
  const [manageId, setManageId] = useState<string | null>(null);
  /** The co-owner window (Close my account S3 A, drawing 6c), opened from a person's Manage window with them chosen. */
  const [coOwnerFor, setCoOwnerFor] = useState<string | null>(null);
  /** Step down as owner (Club seats Stage 3, H1), opened from the owner's own Manage window. */
  const [stepDownOpen, setStepDownOpen] = useState(false);
  const [notice, setNotice] = useNotice();

  // After Become an Admin the page reloads (the sidebar loses Plan & billing and the Audit log); the drawing's notice rides
  // across in this tab's session storage, read once.
  useEffect(() => {
    const after = takeStepDownNotice('admin');
    if (after) setNotice({ tone: 'good', text: stepDownNoticeText(after) });
  }, [setNotice]);

  // A door that lands here with the invite open — once per visit (ref-guarded, as the schedule reads `?tool=`):
  //   `?invite=volunteer` — the Staff kit's "Invite a volunteer", with the volunteer role chosen.
  // The setup checklist's "Staff your board" is NOT one: it lands on the list, so a first-time owner can read what each
  // role can open before inviting anyone (owner, 2026-11-08; it used to open the window with no role chosen).
  // A reader who cannot manage members lands on the list, as before.
  const inviteParam = useSearchParams().get('invite');
  const inviteDoorRef = useRef(false);
  // Only where the plan hands the role out (none on the free plan, R7 of the free tournament tier): the list decides.
  const volunteersOffered = Boolean(roles?.some(r => r.role === 'official'));
  useEffect(() => {
    const volunteer = inviteParam === 'volunteer' && volunteersOffered;
    if (inviteDoorRef.current || !canManage || !volunteer) return;
    inviteDoorRef.current = true;
    setInviteRole('official');
    setInviteOpen(true);
  }, [inviteParam, canManage, volunteersOffered]);

  // Club seats Stage 4 (ruling 4): the open asks for access, for someone who answers them (the server decides; anyone else gets
  // nothing). A door from the Overview card or the bell — `?manage={memberId}&ask={access}` — opens that person's Manage window
  // once per door (ref-guarded, as the invite door). The window shows the ask's line and Leave it only while the ask still waits: opened
  // after someone else answered it, it shows nothing.
  const [asks, setAsks] = useState<AccessAsksCard['asks']>([]);
  const loadAsks = useCallback(async () => {
    if (!orgQuery || !canManage) return; // someone who doesn't answer asks keeps the empty list
    const res = await fetch(`/api/admin/access-asks${orgQuery}&view=open`, { cache: 'no-store' }).catch(() => null);
    const data = res?.ok ? await res.json().catch(() => null) as { asks?: AccessAsksCard['asks'] } | null : null;
    setAsks(data?.asks ?? []);
  }, [orgQuery, canManage]);
  useEffect(() => { void loadAsks(); }, [loadAsks]);
  const search = useSearchParams();
  const manageParam = search.get('manage');
  // Each door opens once: the last one handled is remembered, so a second ask's notice clicked while The board is already
  // open (a new ?manage= on the same page) opens that person's window too, and a re-render never reopens a closed one.
  const manageDoorRef = useRef<string | null>(null);
  useEffect(() => {
    if (!canManage || !manageParam || manageDoorRef.current === manageParam) return;
    manageDoorRef.current = manageParam;
    setManageId(manageParam);
  }, [manageParam, canManage]);

  const loadMembers = useCallback(async () => {
    if (!orgQuery) return;
    try {
      const res = await fetch(`/api/admin/members${orgQuery}`, { cache: 'no-store' });
      if (!res.ok) throw new Error();
      setMembers(await res.json());
      setListState('ready');
    } catch {
      setListState(prev => (prev === 'ready' ? prev : 'error'));
    }
  }, [orgQuery]);

  const loadRoles = useCallback(async () => {
    if (!orgQuery || !canManage) return;
    setRolesFailed(false);
    try {
      const res = await fetch(`/api/admin/members/roles${orgQuery}`);
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { roles: AssignableRoleOption[]; choices?: InviteChoiceKey[]; seasonExists?: boolean };
      setRoles(data.roles);
      setChoices(data.choices ?? []);
      setSeasonExists(data.seasonExists === true);
    } catch {
      setRolesFailed(true);
    }
  }, [orgQuery, canManage]);

  // The levels for Manage and the invite's "Which level?" (3B). Read again whenever the invite opens after a failed read
  // (3B /review): the window's words for a failed read say to open it again, so opening it again must try again.
  const loadLevels = useCallback(() => {
    if (!orgQuery || !canManage || !currentOrg || !hasModuleEntitlement(currentOrg, 'module_rep_teams')) return;
    setRepGroupsState('loading');
    fetch(`/api/admin/rep-teams/groups${orgQuery}${orgQuery ? '&' : '?'}counts=1`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (!d) { setRepGroupsState('failed'); return; }
        setRepGroups(((d.groups ?? []) as { id: string; name: string; teamCount?: number }[]).map(g => ({ id: g.id, name: g.name, teamCount: g.teamCount })));
        setRepGroupsState('ready');
      })
      .catch(() => setRepGroupsState('failed'));
  }, [orgQuery, canManage, currentOrg]);
  const openInvite = () => {
    if (repGroupsState === 'failed') loadLevels();
    setInviteOpen(true);
  };

  useEffect(() => {
    if (!currentOrg || !canSee) return;
    void loadMembers();
    void loadRoles();
    if (canManage) {
      // Manage's Tournaments › access list and Rep Teams › groups (optional; a failed read hides them).
      fetch(`/api/admin/tournaments${orgQuery}`)
        .then(r => (r.ok ? r.json() : []))
        .then((rows: { id: string; name: string; year: number | null }[]) => setTournaments(rows.map(r => ({ id: r.id, name: r.name, year: r.year ?? null }))))
        .catch(() => {});
      loadLevels();
    }
  }, [currentOrg, canSee, canManage, orgQuery, loadMembers, loadRoles, loadLevels]);

  if (loading || !currentOrg || !userRole) return <LoadingState label={`Loading ${pageTitle.toLowerCase()}…`} />;

  // ⚖ Ask 6 = A (Club Tier Stage 13a, F-NAV-8): the ONE "not yours" screen.
  // Club seats Stage 4, ruling 5: a member limited to some teams is never given it (Team Structure ruling aa) — the closed wall.
  if (!canSee) return <NotYours page={familiesBarredFor(userRole, limitedToTeamGroups) ? 'membersLimited' : 'members'} title={pageTitle} />;

  const planCfg = PLAN_CONFIG[currentOrg.planId];
  const tournamentTier = isTournamentTier(currentOrg.planId);
  const noun = isClubPlan(currentOrg.planId) ? 'club' : currentOrg.planId === 'league' ? 'league' : 'organization';
  const billingHref = getBillingHref(currentOrg);
  const auditHref = tournamentTier
    ? `/${slug}/admin/tournaments/settings/members/audit`
    : `/${slug}/admin/org/members/audit`;

  const board = members.filter(m => m.section === 'board').sort(boardOrder);
  const scorekeepers = members.filter(m => m.section === 'scorekeepers').sort(boardOrder);
  const coaching = members.filter(m => m.section === 'coaching_staff').sort(boardOrder);

  // Seats: shown only where the limit is real (Tournament); unlimited plans drop the banner (specimen 5).
  const seatLimited = planCfg.seatLimit < 9999;
  // A run-out invitation holds no seat (P2c), as the server's count says.
  const seatCount = members.filter(m => !m.lapsed && countsAsSeat(m.role, planCfg)).length;
  const atSeatLimit = seatLimited && seatCount >= planCfg.seatLimit;

  const manageTarget = manageId ? members.find(m => m.id === manageId) ?? null : null;
  const canManageRow = (m: KitMember) => {
    const isSelf = m.userId === user?.id;
    if (m.section === 'coaching_staff') return false; // S1-03: the team's staff page, never here
    if (m.role === 'owner') return isSelf;            // an owner edits their own name and title only
    return canManage && !isSelf;
  };

  // Board Ready two-step, Part 4 (ask 6): the server sends the state only to the club's owners and admins, so the column,
  // the phone line, the coaching-staff words and the export column follow what came back, never a guess from the role.
  const twoStepShown = members.some(m => m.twoStep !== undefined);
  const exportCols = twoStepShown
    ? [...EXPORT_COLS.slice(0, 4), EXPORT_TWO_STEP_COL, ...EXPORT_COLS.slice(4)]
    : EXPORT_COLS;

  function exportRows() {
    return members.map(m => ({
      displayName: m.displayName ?? '',
      email: m.email,
      roleLabel: roleLabel(m.role),
      statusLabel: m.lapsed ? LAPSED_WORD : STATUS_WORD[m.status],
      twoStep: m.twoStep ? twoStepWords(m.twoStep) : '—',
      lastSignIn: m.lastSignIn ? formatStoredDate(m.lastSignIn) : '—',
      invitedAt: formatStoredDate(m.invitedAt),
    }));
  }
  const handleExportXLSX = () => downloadXLSX(
    buildFilename({ org: slug, dataset: 'members' }, 'xlsx'),
    serializeHeaders(exportCols), serializeRows(exportRows(), exportCols), 'Members');
  const handleExportCSV = () => downloadCSVBlob(
    buildFilename({ org: slug, dataset: 'members' }, 'csv'),
    generateCSV(serializeHeaders(exportCols), serializeRows(exportRows(), exportCols)));

  /** The Two-step cell: plain On / Off, the amber chip for a required seat not set up, "—" for an invitation. */
  const twoStepCell = (m: KitMember) => {
    if (!m.twoStep) return <span className={ck.cellSub}>—</span>;
    return twoStepIsWaiting(m.twoStep)
      ? <span className={`${ck.chip} ${ck.chipWarn}`}>{twoStepWords(m.twoStep)}</span>
      : twoStepWords(m.twoStep);
  };

  /** The phone row's and the coaching-staff row's words: "Two-step on", "Two-step not set up · 9 days". */
  const twoStepPhrase = (m: KitMember) => {
    if (!m.twoStep) return null;
    const words = twoStepWords(m.twoStep);
    const text = `Two-step ${words.charAt(0).toLowerCase()}${words.slice(1)}`;
    return twoStepIsWaiting(m.twoStep) ? <span className={styles.twoStepWaiting}>{text}</span> : text;
  };

  const personCell = (m: KitMember) => {
    const isSelf = m.userId === user?.id;
    const name = memberName(m);
    // P2b: a coach invited to the board is still coaching here while the invitation waits.
    const second = [m.displayName ? m.email : null, m.title, m.coachInvite ? 'Coaches here' : null].filter(Boolean).join(' · ');
    return (
      <>
        <span className={styles.person}>
          <span className={ck.cellTitle}>{name}</span>
          {isSelf && <span className={ck.chip}>You</span>}
        </span>
        {second && <span className={ck.cellSub}>{second}</span>}
      </>
    );
  };

  /** "Runs Select" / "Sees Select" for a member limited to some levels (Stage 2a); null otherwise. */
  const levelLine = (m: KitMember): string | null => {
    const names = m.repGroupNames ?? [];
    // ⚖ Club seats Stage 3, ruling 11: no level limit, "Run the teams" under Every level (the access key, not the row).
    if (!(m.limitedToLevels ?? m.repGroupIds.length > 0) && !m.repGroupIds.length
      && runsEveryLevelGrant(m.role, m.capabilities)) return LEVEL_LEAD_WORDS.runsEveryLevel;
    if (!m.repGroupIds.length || !names.length) return null;
    return m.runsRepGroups ? LEVEL_LEAD_WORDS.runsLevels(names) : LEVEL_LEAD_WORDS.seesLevels(names);
  };

  const canOpenCell = (m: KitMember) => (
    <span className={styles.opens}>
      <span>{accessSummary(m.role, m.access, m.capabilities)}</span>
      {overrideChips(m.access).map(c => (
        <span key={c.key} className={`${ck.chip} ${c.tone === 'on' ? ck.chipGood : ck.chipWarn}`}>{c.text}</span>
      ))}
      {/* Team Structure Stage 2a (tab 4 note 5): who runs or sees which levels, on its own line — never a dotted cell. */}
      {levelLine(m) && <span className={ck.cellSub}>{levelLine(m)}</span>}
      {/* mig 665: limited to NO tournament (their last one deleted, or set up before any): said, so the club can tick one. */}
      {m.limitedToTournaments && m.assignedTournamentIds.length === 0
        && m.access.some(a => a.module === 'module_tournaments' && a.canOpen)
        && <span className={ck.cellSub}>{TOURNAMENT_LIMIT_WORDS.none}</span>}
    </span>
  );

  const statusCell = (m: KitMember) => {
    if (m.lapsed) return <span className={`${ck.chip} ${ck.chipWarn}`}>{LAPSED_WORD}</span>;
    if (m.status === 'invited') return `Invited ${dayLabel(m.invitedAt)}`;
    if (m.status === 'suspended') return <span className={`${ck.chip} ${ck.chipWarn}`}>Suspended</span>;
    return 'Active';
  };

  /** The desktop table and the phone row list — one set of rows, two layouts (CSS picks). */
  const renderRows = (rows: KitMember[], caption: string) => (
    <>
      <div className={`${ck.tableFrame} ${styles.desk}`}>
        <table className={ck.table}>
          <caption className={styles.srOnly}>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Person</th>
              <th scope="col">Role</th>
              <th scope="col">What they can open</th>
              <th scope="col">Status</th>
              {twoStepShown && <th scope="col">Two-step</th>}
              <th scope="col">Last sign-in</th>
              <th scope="col"><span className={styles.srOnly}>Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(m => (
              <tr
                key={m.id}
                className={[m.status === 'suspended' ? ck.rowMuted : '', canManageRow(m) ? ck.rowOpens : ''].filter(Boolean).join(' ') || undefined}
                onClick={canManageRow(m) ? e => {
                  if ((e.target as HTMLElement).closest('button, a')) return;
                  if (window.getSelection()?.toString()) return;
                  setManageId(m.id);
                } : undefined}
              >
                <td>{personCell(m)}</td>
                <td>{roleLabel(m.role)}</td>
                <td>{canOpenCell(m)}</td>
                <td>{statusCell(m)}</td>
                {twoStepShown && <td>{twoStepCell(m)}</td>}
                <td>{m.status === 'invited' ? '—' : dayLabel(m.lastSignIn)}</td>
                <td className={ck.actions}>
                  {canManageRow(m) && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setManageId(m.id)}>
                      Manage
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={`${ck.list} ${styles.phone}`} aria-label={caption}>
        {rows.map(m => {
          const isSelf = m.userId === user?.id;
          const line = m.status === 'invited'
            ? `${roleLabel(m.role)} · ${m.lapsed ? LAPSED_WORD.toLowerCase() : `invited ${dayLabel(m.invitedAt)}`}${m.coachInvite ? ' · coaches here' : ''}`
            : `${roleLabel(m.role)} · ${accessShort(m.role, m.access, m.capabilities)}${overrideChips(m.access).map(c => ` ${c.text}`).join('')}`;
          const levels = m.status === 'invited' ? null : levelLine(m);
          const twoStep = m.status === 'invited' ? null : twoStepPhrase(m);
          const body = (
            <>
              <span className={ck.rowMain}>
                <span className={ck.rowTitle}>
                  {memberName(m)}
                  {isSelf && <span className={ck.chip}>You</span>}
                  {m.status === 'suspended' && <span className={`${ck.chip} ${ck.chipWarn}`}>Suspended</span>}
                </span>
                <span className={ck.rowSub}>{line}{twoStep && <> · {twoStep}</>}</span>
                {levels && <span className={ck.rowSub}>{levels}</span>}
              </span>
              {canManageRow(m) && <ChevronRight size={16} className={ck.rowEnd} aria-hidden />}
            </>
          );
          return canManageRow(m)
            ? <button key={m.id} type="button" className={ck.row} onClick={() => setManageId(m.id)} aria-label={`Manage ${memberName(m)}`}>{body}</button>
            : <div key={m.id} className={ck.row}>{body}</div>;
        })}
      </div>
    </>
  );

  return (
    <div className={ck.pageWide}>
      <TabPageHeader
        eyebrow={tournamentTier ? 'Tournament settings' : 'Organization'}
        title={pageTitle}
        actions={
          <>
            {/* Club tiers reach the audit log through the Organization tab row; only the tournament tiers still need this door. */}
            {isOwner && tournamentTier && (
              <Link href={auditHref} className={`btn btn-outline ${ck.iconOnlyPhone}`} aria-label="Audit log">
                <ScrollText size={15} aria-hidden /> <span className={ck.btnWord}>Audit log</span>
              </Link>
            )}
            <ExportMenu
              formats={['xlsx', 'csv']}
              onExportXLSX={handleExportXLSX}
              onExportCSV={handleExportCSV}
              disabled={members.length === 0}
              planId={currentOrg.planId}
            />
            {canManage && (
              <button
                type="button"
                className={`btn btn-lime ${ck.iconOnlyPhone}`}
                onClick={openInvite}
                aria-label="Invite"
                id="members-invite-btn"
              >
                <UserPlus size={15} aria-hidden /> <span className={ck.btnWord}>Invite</span>
              </button>
            )}
          </>
        }
      />

      {notice && <PageNotice notice={notice} />}

      {/* Club seats Stage 2, ruling 2 (owner 2026-12-19): a club's people page is "The board", and says what it holds. */}
      {!tournamentTier && !isTeamWorkspaceOrg(currentOrg) && (
        <p className={ck.lede}>Everyone who can sign in to run {currentOrg.name}, and what each can open.</p>
      )}

      {seatLimited && (
        <p className={ck.lede}>
          <span className={ck.strong}>{seatCount} of {planCfg.seatLimit}</span> staff seats used
          {planCfg.officialsFreeSeats && scorekeepers.length > 0 ? ` · ${scorekeepers.length} volunteer${scorekeepers.length === 1 ? '' : 's'}, free on this plan` : ''}.
          {atSeatLimit && isOwner && <> <Link href={billingHref} className={ck.link} data-store-hidden="">Upgrade to add more</Link></>}
        </p>
      )}

      {listState === 'error' ? (
        <div className={`${ck.notice} ${ck.noticeBad}`} role="alert">
          <AlertTriangle size={15} aria-hidden />
          <div className={ck.noticeBody}>
            The member list didn’t load.{' '}
            <button type="button" className={ck.link} onClick={() => { setListState('loading'); void loadMembers(); }}>Try again</button>
          </div>
        </div>
      ) : listState === 'loading' ? (
        <LoadingState label={`Loading ${pageTitle.toLowerCase()}…`} />
      ) : (
        <>
          <section className={ck.section} aria-labelledby="members-board">
            <div className={ck.sectionHead}>
              <span id="members-board" className={kit.eye}>The board · {board.length} {board.length === 1 ? 'person' : 'people'}</span>
            </div>
            {board.length <= 1 && scorekeepers.length === 0 && canManage && (
              <p className={ck.lede}>
                Nobody else is on the board yet.{' '}
                <button type="button" className={ck.link} onClick={openInvite}>Invite someone</button>{' '}
                so the work isn’t all yours.
              </p>
            )}
            {renderRows(board, 'The board')}
          </section>

          {scorekeepers.length > 0 && (
            <details className={ck.collapse}>
              <summary className={ck.collapseHead}>
                <span>
                  Volunteers · {scorekeepers.length}
                  <span className={ck.collapseNote}>
                    People who score games or check teams in on game day.{planCfg.officialsFreeSeats ? ' Free on your plan.' : ''}
                  </span>
                </span>
                <ChevronRight size={16} className={ck.collapseChevron} aria-hidden />
              </summary>
              <div className={`${ck.collapseBody} ${styles.collapseRows}`}>{renderRows(scorekeepers, 'Volunteers')}</div>
            </details>
          )}

          {coaching.length > 0 && (
            <details className={ck.collapse}>
              <summary className={ck.collapseHead}>
                <span>
                  Coaching staff · {coaching.length}
                  <span className={ck.collapseNote}>Coaches are added and removed on each team’s staff page.</span>
                </span>
                <ChevronRight size={16} className={ck.collapseChevron} aria-hidden />
              </summary>
              <div className={ck.collapseBody}>
                <div className={ck.list} aria-label="Coaching staff">
                  {coaching.map(m => (
                    <div key={m.id} className={ck.row}>
                      <span className={ck.rowMain}>
                        <span className={ck.rowTitle}>{memberName(m)}</span>
                        <span className={ck.rowSub}>
                          {m.displayName ? `${m.email} · ` : ''}Managed on the team’s staff page
                          {/* Tab 6: a coach with it on adds nothing; off, or not set up where the club requires it, says so. */}
                          {m.twoStep && m.twoStep.state !== 'on' && <> · {twoStepPhrase(m)}</>}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
                {planCarriesModule(currentOrg, 'module_rep_teams') && (
                  <p className={`${ck.lede} ${styles.collapseFoot}`}>
                    <Link href={`/${slug}/admin/rep-teams`} className={ck.link}>View by team</Link>
                  </p>
                )}
              </div>
            </details>
          )}

          <RoleGuide
            org={currentOrg}
            choices={choices}
          />
        </>
      )}

      {inviteOpen && (
        <InviteMemberDialog
          placeName={pageTitle}
          org={currentOrg}
          orgName={currentOrg.name}
          orgQuery={orgQuery}
          noun={noun}
          choices={choices}
          seasonExists={seasonExists}
          levels={repGroupsState === 'ready' ? { state: 'ready', levels: repGroups } : { state: repGroupsState }}
          rolesFailed={rolesFailed}
          onRetryRoles={() => void loadRoles()}
          initialRole={inviteRole}
          billingHref={isOwner ? billingHref : null}
          onClose={() => { setInviteOpen(false); setInviteRole(null); }}
          onInvited={(text) => {
            setInviteOpen(false);
            setInviteRole(null);
            setNotice({ tone: 'good', text });
            void loadMembers();
          }}
        />
      )}

      {manageTarget && (
        <ManageMemberDialog
          member={manageTarget}
          org={currentOrg}
          orgQuery={orgQuery}
          noun={noun}
          viewerRole={userRole}
          isSelf={manageTarget.userId === user?.id}
          canManage={canManage}
          roles={roles}
          tournaments={tournaments}
          repGroups={repGroups}
          billingHref={isOwner ? billingHref : null}
          onMakeCoOwner={isOwner && !isTeamWorkspaceOrg(currentOrg) ? () => setCoOwnerFor(manageTarget.id) : undefined}
          onStepDown={isOwner && !isTeamWorkspaceOrg(currentOrg) && manageTarget.userId === user?.id ? () => setStepDownOpen(true) : undefined}
          coOwnerNames={board.filter(m => m.role === 'owner' && m.status === 'active' && m.userId !== user?.id).map(memberName)}
          asks={asks.filter(a => a.memberId === manageTarget.id)}
          onAskLeft={async () => { setManageId(null); await loadAsks(); }}
          onClose={() => setManageId(null)}
          onChanged={async (text, closeDialog) => {
            if (closeDialog) setManageId(null);
            if (text) setNotice({ tone: 'good', text });
            await Promise.all([loadMembers(), loadAsks()]);
          }}
        />
      )}

      {stepDownOpen && (
        <StepDownDialog
          orgName={currentOrg.name}
          orgQuery={orgQuery}
          billingHref={billingHref}
          raised={!!manageTarget}
          onClose={() => setStepDownOpen(false)}
          onMakeCoOwner={() => { setStepDownOpen(false); setCoOwnerFor(''); }}
          onInvite={() => { setStepDownOpen(false); setManageId(null); openInvite(); }}
          onSteppedDown={(then, owners) => {
            const after: StepDownNotice = { then, club: currentOrg.name, owners, at: Date.now() };
            try { window.sessionStorage.setItem(STEP_DOWN_NOTICE_KEY, JSON.stringify(after)); } catch { /* the notice is a courtesy */ }
            // A full load, never a soft refresh: who they are in this club changed (the sidebar, every gate's answer).
            if (then === 'admin') window.location.reload();
            else window.location.assign('/today');
          }}
        />
      )}

      {coOwnerFor !== null && (
        <MakeCoOwnerDialog
          orgName={currentOrg.name}
          orgQuery={orgQuery}
          admins={coOwnerCandidates(members, user?.id)}
          initialMemberId={coOwnerFor}
          raised={!!manageTarget}
          onClose={() => setCoOwnerFor(null)}
          onDone={async text => {
            setCoOwnerFor(null);
            setManageId(null);
            setNotice({ tone: 'good', text });
            await loadMembers();
          }}
        />
      )}
    </div>
  );
}
