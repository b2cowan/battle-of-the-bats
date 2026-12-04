'use client';
/**
 * Rep Teams › Teams — THE FRANCHISE HEALTH BOARD (Club Tier Stage 2, specimen 1; hub v15, Ask 5 as
 * drawn). One row per team, one rule per number (B08), and the one thing only the club can fix — a
 * team with no head coach, a live season with nobody on it — in red, in its own row (J4-006, J4-008,
 * J4-035). It replaced a grid of cards whose roster added up every season a team ever had.
 *
 * Built to the Coaches Portal benchmark (plan §6 "Across every stage — formatting"):
 *   · Add team is the toolbar's last control (lime), with the team-cap window (Stage 1b; 13i);
 *   · the toolbar: a lede that is a count, never a verdict; Levels and age groups, Rename team URLs and the
 *     level filter (with No level — B06, fixed in Stage 0) pinned right. The five door tiles are gone:
 *     the rail carries every one of them;
 *   · the table: display-face uppercase headings in secondary ink (NOT the admin restyle's S2-06
 *     override), figures right with their headings, groups as band rows, the NAME is the link, the
 *     whole row opens (owner 2026-09-29) and ONE chevron closes it — no links or buttons in cells
 *     (owner ruling 2026-09-28);
 *   · at ≤ 640 the table becomes white cards with a corner chevron (it does not fit a phone);
 *   · the Upcoming bills panel LEFT this page (Club Tier Stage 3a, Ask 2): its lanes are Accounting ›
 *     Allocations › Coming due and Accounting › Payment requests. A team's money with the club is on its
 *     own page ("With the club").
 *   · ⚖ THE MONEY COLUMN (Club Tier Stage 3b, specimen 4 — the slot Stage 2 left): Outstanding, what the team
 *     owes the club, under the word the summary's teams table uses for the same figure; a late payment is a
 *     red caption, the one thing in it only the club can chase. Shown only to someone who can open
 *     Accounting (as the team page's "With the club" is). The team's own cash is NOT here — the board is the
 *     president's "is every team in order?" scan; the cash lives on the summary and the team's account.
 * ⚠ Departure, told at build time: an "Archived" choice joins the group filter. The drawing shows no
 * way to reach an archived team, and its page is where "Bring back" lives (specimen 2).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, Layers, Link2, Plus, Users } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import PageNotice, { useNotice } from '@/components/admin/kit/club/PageNotice';
import { CoachListToolbar } from '@/components/coaches/kit';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import {
  ClubRow, ClubRowBand, ClubRowList, EmptyCard, LoadFailed, PageLoading, RepChip, repKit,
  useDeferredLoad, useLatestRead,
} from '@/components/admin/kit/club/RepKit';
import {
  boardBands, boardLede, boardPhoneLine, boardSeasonCell, documentsText, headCoachCell, isEmptyLiveRoster,
  nextEventLines,
} from '@/lib/club-board-view';
import type { ClubBoardRow } from '@/lib/club-team-board';
import type { RepTeam, RepTeamGroup } from '@/lib/types';
import { fmt as fmtMoney } from '@/lib/coach-money-summary';
import { CARRIED_WORDS } from '@/lib/club-money-words';
import type { CarriedIn } from '@/lib/club-team-needs';
import cr from '@/components/admin/kit/club/money/ClubReport.module.css';
import ts from '@/components/admin/kit/club/team-structure/TeamStructure.module.css';
import type { AgeSetup } from '@/components/admin/kit/club/team-structure/ageSetup';
import type { AgeGroupDraft } from '@/lib/team-age-group';
import { TEAM_STRUCTURE_WORDS as TW } from '@/lib/team-structure-words';
import { LEVEL_LEAD_WORDS as LL } from '@/lib/level-lead-words';
import { useClubTeamAccess } from '@/lib/use-club-team-access';
import LevelOrientation from '@/components/admin/kit/club/LevelOrientation';

/** "Check your age groups" opens by itself ONCE in this browser for an owner or admin (gate drawing tab 1, note 1). */
const checkSeenKey = (orgId: string) => `fl-age-groups-check-seen:${orgId}`;

const boardLate = cr.lateCaption;

const AddTeamDialog = dynamic(() => import('@/components/admin/kit/club/AddTeamDialog'));
const CheckAgeGroupsWindow = dynamic(() => import('@/components/admin/kit/club/team-structure/CheckAgeGroupsWindow'));
const LevelsAgeGroupsWindow = dynamic(() => import('@/components/admin/kit/club/team-structure/LevelsAgeGroupsWindow'));

/** `age` (Team Structure Stage 1): null until the club checks its age list; then the age group, or null with its reason. */
interface BoardTeam { team: RepTeam; board: ClubBoardRow; age?: { group: string | null; reason: string | null } | null }
/** The filter's special values beside a group id. */
const ALL = '';
const UNGROUPED = 'none';
const ARCHIVED = 'archived';

/** What a team owes the club, from Accounting's own read (3a's definitions). */
interface TeamMoney { teamId: string; outstanding: number; overdue: { count: number; amount: number }; carried?: CarriedIn | null }

export default function RepTeamsBoardPage() {
  const { currentOrg, user, userRole, loading: orgLoading, canOpen } = useOrg();
  usePageTitle('Rep teams');
  const orgSlug = currentOrg?.slug ?? '';
  const base = `/${orgSlug}/admin/rep-teams`;
  // The club-wide doors (Levels and age groups, Add team, Check your age groups): the owner and admins only. A team's own
  // doors are on its page, by the one rule (Team Structure Stage 2a).
  const canWrite = userRole === 'owner' || userRole === 'admin';
  const { limited, runsLevels } = useClubTeamAccess();

  const [teams, setTeams] = useState<BoardTeam[]>([]);
  const [groups, setGroups] = useState<RepTeamGroup[]>([]);
  const [filter, setFilter] = useState<string>(ALL);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  /** Levels and age groups: closed, or open (with the draft "Change the list" handed it). */
  const [levelsOpen, setLevelsOpen] = useState<{ draft: AgeGroupDraft[] | null } | null>(null);
  const [checkOpen, setCheckOpen] = useState(false);
  const [ageChecked, setAgeChecked] = useState(true);
  const [setup, setSetup] = useState<AgeSetup | null>(null);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useNotice();
  // The club's one figure per team: Accounting, or someone who runs their levels (ruling j; the money read answers for
  // their levels only). Read only — the cell links nowhere.
  const seesMoney = canOpen('module_accounting') || runsLevels;
  const [money, setMoney] = useState<Map<string, TeamMoney> | null>(null);

  const beginRead = useLatestRead();
  /**
   * The club's age list, labels and every team's birth years (Team Structure Stage 1): what the two windows and Add team
   * read. Read while the club is unchecked, and when one of them opens; never on every board load. Fails soft (null).
   */
  const loadSetup = useCallback(async (): Promise<AgeSetup | null> => {
    if (!orgSlug || !canWrite) return null;
    const res = await fetch(`/api/admin/rep-teams/age-groups?orgSlug=${encodeURIComponent(orgSlug)}`, { cache: 'no-store' }).catch(() => null);
    const data = res?.ok ? (await res.json().catch(() => null)) as AgeSetup | null : null;
    // A failed read keeps what the windows already hold (an open window, and its unsaved draft list, never vanish).
    if (data) setSetup(data);
    return data;
  }, [orgSlug, canWrite]);
  /** Open a window that needs the age setup once it is read; a failed read says so and opens nothing. */
  const withSetup = (open: () => void) => () => {
    void loadSetup().then(d => {
      if (d) open();
      else setNotice({ tone: 'bad', text: 'We couldn’t load your levels and age groups. Please try again.' });
    });
  };

  const load = useCallback(async () => {
    if (!orgSlug) return;
    const current = beginRead();
    setLoadError(null);
    try {
      const q = `orgSlug=${encodeURIComponent(orgSlug)}`;
      // Every team, archived ones included: the group counts (a group holding an archived team can't
      // be deleted) and the Archived filter read the same list the board draws from.
      const [teamsRes, groupsRes, moneyRes] = await Promise.all([
        fetch(`/api/admin/rep-teams/teams?archived=true&${q}`, { cache: 'no-store' }),
        fetch(`/api/admin/rep-teams/groups?${q}`, { cache: 'no-store' }),
        // The money column's read: only for someone who can open Accounting (it fails soft — the column hides).
        seesMoney ? fetch(`/api/admin/accounting/teams?carried=1&${q}`, { cache: 'no-store' }).catch(() => null) : Promise.resolve(null),
      ]);
      const teamsData = await teamsRes.json().catch(() => ({}));
      if (!teamsRes.ok) throw new Error(teamsData.error ?? 'The teams could not be loaded.');
      const groupsData = await groupsRes.json().catch(() => ({}));
      if (!current()) return;
      setTeams(((teamsData.teams ?? []) as BoardTeam[]).filter(t => t.board));
      setGroups(Array.isArray(groupsData.groups) ? groupsData.groups : []);
      setAgeChecked(teamsData.ageGroupsChecked !== false);
      // While unchecked, the quiet line and the check window need the club's age setup at once (Team Structure Stage 1).
      if (canWrite && teamsData.ageGroupsChecked === false) void loadSetup();
      const moneyData = moneyRes?.ok ? await moneyRes.json().catch(() => null) : null;
      setMoney(Array.isArray(moneyData?.teams) ? new Map((moneyData.teams as TeamMoney[]).map(t => [t.teamId, t])) : null);
    } catch (e) {
      if (current()) setLoadError(e instanceof Error ? e.message : 'The teams could not be loaded.');
    } finally {
      if (current()) setLoading(false);
    }
  }, [orgSlug, beginRead, seesMoney, canWrite, loadSetup]);

  useDeferredLoad(!orgLoading && !!orgSlug, load);

  // The check opens by itself once in this browser, the first time an owner or admin finds the list unchecked; × leaves
  // the quiet line, and it never reopens by itself. A browser that can't remember simply doesn't open it.
  const orgId = currentOrg?.id ?? '';
  useEffect(() => {
    if (!canWrite || ageChecked || !setup || !orgId) return;
    try {
      if (localStorage.getItem(checkSeenKey(orgId))) return;
      localStorage.setItem(checkSeenKey(orgId), '1');
      setCheckOpen(true);
    } catch { /* no storage: the quiet line is the door */ }
  }, [canWrite, ageChecked, setup, orgId]);

  const active = useMemo(() => teams.filter(t => !t.team.isArchived), [teams]);
  const shown = useMemo(() => {
    if (filter === ARCHIVED) return teams.filter(t => t.team.isArchived);
    if (filter === UNGROUPED) return active.filter(t => !t.team.groupId);
    if (filter) return active.filter(t => t.team.groupId === filter);
    return active;
  }, [teams, active, filter]);
  // Each level's teams, archived ones included: a level holding any team can't be deleted (the server counts archived
  // teams too), and Levels and age groups says so with the count.
  const levelTeamCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of teams) if (t.team.groupId) m.set(t.team.groupId, (m.get(t.team.groupId) ?? 0) + 1);
    return m;
  }, [teams]);
  const viewerId = user?.id ?? null;
  const bands = useMemo(
    () => boardBands(
      shown.map(t => ({ ...t, groupId: t.team.groupId, view: rowView(t.board, viewerId) })),
      groups.map(g => ({ id: g.id, name: g.name })),
      // Once the list is checked, a team whose age can't be read lists under "Age not set" at the end of its level.
      ageChecked ? (r: BoardTeam) => !!r.age && r.age.group == null : undefined,
    ),
    [shown, groups, viewerId, ageChecked],
  );

  const limit = currentOrg && currentOrg.teamLimit < 9999 ? currentOrg.teamLimit : null;
  // Someone limited to some levels reads their own count, never the plan's (tab 3 note 2): "10 teams in Select · 2027 season".
  const lede = limited
    ? LL.teamCount(active.length, groups.map(g => g.name), sharedSeason(active))
    : boardLede({ teams: active.length, groups: groups.length, used: active.length, limit });
  const hasArchived = teams.some(t => t.team.isArchived);

  // ⚖ No header of its own: Rep teams' frame draws the title and the tab row (Club Tier Stage 13i, A2). Add team is the Teams
  // tab's toolbar's LAST control (2026-09-30: a create belongs to its tab's toolbar, at the right end).
  if (orgLoading || loading) return <PageLoading label="Loading your teams…" />;

  return (
    <div className={repKit.page}>
      {notice && <PageNotice notice={notice} />}
      {!loading && !loadError && <LevelOrientation levels={groups.map(g => g.name)} />}
      {loadError && <LoadFailed title="We couldn’t load your teams." onRetry={() => { setLoading(true); void load(); }} />}

      {/* Team Structure Stage 1: one quiet line, for an owner or admin, until the club checks its age list. */}
      {!loadError && canWrite && !ageChecked && setup && (
        <p className={ts.checkLine}>
          <span className={repKit.deskOnly}>{TW.checkLine} </span>
          <button type="button" className={ck.link} onClick={() => setCheckOpen(true)}>{TW.checkLink}</button>
        </p>
      )}

      {!loadError && (
        <CoachListToolbar
          lede={lede}
          actions={
            <>
              {/* Icon-only on a phone (the mobile admin rule); the label stays for a reader. */}
              {canWrite && (
                <button type="button" className={`btn btn-outline ${ck.iconOnlyPhone}`} onClick={withSetup(() => setLevelsOpen({ draft: null }))}
                  aria-haspopup="dialog" aria-label={TW.levelsButton}>
                  <Layers size={14} aria-hidden /><span className={ck.btnWord}>{TW.levelsButton}</span>
                </button>
              )}
              {canWrite && (
                <Link href={`${base}/rename-slugs`} className={`btn btn-ghost ${ck.iconOnlyPhone}`} aria-label="Rename team URLs">
                  <Link2 size={14} aria-hidden /><span className={ck.btnWord}>Rename team URLs</span>
                </Link>
              )}
              {/* Someone limited to one level has no level pill; with two, it lists only theirs, never No level (tab 3 note 2). */}
              {(limited ? groups.length > 1 || hasArchived : groups.length > 0 || hasArchived) && (
                <select
                  className={`${ck.select} ${ck.toolbarSelect}`}
                  value={filter}
                  onChange={e => setFilter(e.target.value)}
                  aria-label="Show teams in"
                  style={{ width: 'auto' }}
                >
                  <option value={ALL}>{TW.allLevels}</option>
                  {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                  {groups.length > 0 && !limited && <option value={UNGROUPED}>{TW.noLevel}</option>}
                  {hasArchived && <option value={ARCHIVED}>Archived</option>}
                </select>
              )}
              {canWrite && (
                <button type="button" className={`btn btn-lime ${ck.iconOnlyPhone}`} onClick={withSetup(() => setAdding(true))} aria-label="Add team">
                  <Plus size={15} aria-hidden /><span className={ck.btnWord}>Add team</span>
                </button>
              )}
            </>
          }
        />
      )}

      {checkOpen && canWrite && setup && (
        <CheckAgeGroupsWindow
          orgSlug={orgSlug}
          setup={setup}
          onClose={() => setCheckOpen(false)}
          onChecked={async () => {
            setCheckOpen(false);
            setNotice({ tone: 'good', text: TW.checked });
            await load();
          }}
          onChangeList={draft => { setCheckOpen(false); setLevelsOpen({ draft }); }}
        />
      )}
      {levelsOpen && canWrite && setup && (
        <LevelsAgeGroupsWindow
          orgSlug={orgSlug}
          setup={setup}
          initialDraft={levelsOpen.draft}
          levelTeamCounts={levelTeamCounts}
          canChangeCutoff={userRole === 'owner'}
          // Each save refreshes the window only; the board reads again once, when the window closes.
          onReload={async () => {
            const next = await loadSetup();
            if (next && filter && filter !== UNGROUPED && filter !== ARCHIVED && !next.levels.some(l => l.id === filter)) setFilter(ALL);
          }}
          onClose={() => { setLevelsOpen(null); void load(); }}
        />
      )}

      {/* A level with no teams: an empty list and no Add team (tab 6, edges). */}
      {!loadError && active.length === 0 && filter === ALL && limited && (
        <p className={repKit.notes}>{LL.noTeamsInLevels(groups.map(g => g.name))}</p>
      )}

      {!loadError && active.length === 0 && filter === ALL && !limited && (
        <EmptyCard
          icon={<Users size={20} aria-hidden />}
          title="Add your first team"
          action={canWrite ? <button type="button" className="btn btn-lime" onClick={withSetup(() => setAdding(true))}>Add team</button> : undefined}
        >
          Each rep team gets its own Coaches Portal. The club names its coaches, starts and closes its seasons, and reads how every team is doing here.
        </EmptyCard>
      )}

      {!loadError && shown.length === 0 && filter !== ALL && (
        <p className={repKit.notes}>No teams here. Choose another level to see them.</p>
      )}

      {!loadError && shown.length > 0 && (
        <>
          <div className={`${repKit.tableFrame} ${repKit.deskOnly}`}>
            <table className={repKit.table}>
              <thead>
                <tr>
                  <th scope="col">Team</th>
                  <th scope="col">Season</th>
                  <th scope="col">Head coach</th>
                  <th scope="col" className={repKit.num}>Roster</th>
                  <th scope="col">Next event</th>
                  <th scope="col" className={repKit.num}>Documents</th>
                  {money && <th scope="col" className={repKit.num}>Outstanding</th>}
                  <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
                </tr>
              </thead>
              <tbody>
                {bands.map(band => (
                  <BandRows key={band.key} label={band.label} rows={band.rows} base={base} money={money} />
                ))}
              </tbody>
            </table>
          </div>

          <div className={repKit.phoneOnly}>
            <ClubRowList label="Teams">
              {bands.map(band => (
                <PhoneBand key={band.key} label={band.label} rows={band.rows} base={base} money={money} />
              ))}
            </ClubRowList>
          </div>
        </>
      )}

      {adding && currentOrg && (
        <AddTeamDialog
          orgSlug={orgSlug}
          org={currentOrg}
          isOwner={userRole === 'owner'}
          groups={groups}
          setup={setup}
          defaultGroupId={filter && filter !== UNGROUPED && filter !== ARCHIVED ? filter : null}
          onClose={() => setAdding(false)}
          onCreated={async team => {
            setAdding(false);
            setNotice({
              tone: team.seasonError ? 'bad' : 'good',
              // The message no longer tells the club to start the first season when Add team started it (ruling 4).
              text: team.seasonStarted && team.seasonName ? TW.addedWithSeason(team.name, team.seasonName)
                : team.seasonError ? TW.addedSeasonFailed(team.name)
                : TW.addedNoSeason(team.name),
              link: team.id ? { href: `${base}/teams/${team.id}`, label: `Open ${team.name}` } : undefined,
            });
            await load();
          }}
        />
      )}
    </div>
  );
}

/** A row's cells, derived once for both the table and the phone's cards. */
function rowView(board: ClubBoardRow, viewerId: string | null) {
  return {
    season: boardSeasonCell(board.season),
    coach: headCoachCell(board, viewerId),
    next: board.nextEvent ? nextEventLines(board.nextEvent) : null,
    docs: documentsText(board),
    noPlayers: isEmptyLiveRoster(board),
  };
}

type Row = BoardTeam & { groupId: string | null; view: ReturnType<typeof rowView> };

/** One band of the desktop table: its band row (when the club has groups), then its teams. The whole
 *  row opens the team (standard §3.6, owner 2026-09-29): the name stays the real link — the keyboard's,
 *  a reader's, a new tab's — and the row is the pointer shortcut on top of it; a click that ends a text
 *  selection is a copy gesture, not a door. */
function BandRows({ label, rows, base, money }: { label: string; rows: Row[]; base: string; money: Map<string, TeamMoney> | null }) {
  const router = useRouter();
  return (
    <>
      {label && (
        <tr className={repKit.band}>
          <td colSpan={money ? 8 : 7}>{label}</td>
        </tr>
      )}
      {rows.map(({ team, board, age, view: { season, coach, next, docs, noPlayers } }) => {
        const href = `${base}/teams/${team.id}`;
        return (
          <tr key={team.id} className={repKit.rowOpens} onClick={() => { if (window.getSelection()?.toString()) return; router.push(href); }}>
            <td>
              <span className={repKit.nameCell}>
                {team.color && <i className={repKit.swatch} style={{ background: team.color }} aria-hidden />}
                <Link href={href} className={repKit.nameLink} onClick={e => { e.stopPropagation(); if (window.getSelection()?.toString()) e.preventDefault(); }}>{team.name}</Link>
                {team.isArchived && <RepChip>Archived</RepChip>}
              </span>
              {/* Team Structure Stage 1: until the club checks its age list, today's Division (nobody loses anything); once
                  checked, the age group READ from the team's birth years, and a team with none says why, in amber. */}
              {!age && team.division && <span className={repKit.cellSub}>{team.division}</span>}
              {age?.group && <span className={repKit.cellSub}>{age.group}</span>}
              {age && !age.group && age.reason && <span className={`${repKit.cellSub} ${ts.why}`}>{age.reason}</span>}
            </td>
            <td>
              {season ? (
                <>
                  <RepChip tone={season.tone}>{season.chip}</RepChip>
                  <span className={repKit.cellSub}>{season.caption}</span>
                </>
              ) : <span className={repKit.dim}>No season yet</span>}
            </td>
            <td>
              {coach.kind === 'people' && (
                <>{coach.names.join(', ')}{coach.you && <> <RepChip>You</RepChip></>}</>
              )}
              {coach.kind === 'invited' && (
                <><RepChip tone="warn">Invited</RepChip><span className={repKit.cellSub}>{coach.email}</span></>
              )}
              {coach.kind === 'none' && !team.isArchived && <RepChip tone="bad">No head coach</RepChip>}
              {coach.kind === 'none' && team.isArchived && <span className={repKit.dim}>—</span>}
            </td>
            <td className={repKit.num}>
              {noPlayers ? <RepChip tone="bad">No players</RepChip>
                : board.rosterCount == null ? <span className={repKit.dim}>—</span>
                : board.rosterCount}
            </td>
            <td>
              {next ? <>{next.day}<span className={repKit.cellSub}>{next.line}</span></> : <span className={repKit.dim}>—</span>}
            </td>
            <td className={`${repKit.num}${docs ? '' : ` ${repKit.dim}`}`}>{docs ?? '—'}</td>
            {money && <OutstandingCell m={money.get(team.id) ?? null} />}
            <td className={repKit.go}>
              {/* The row's mark, not a second door: the row is the pointer's target, the name the keyboard's. */}
              <span className={repKit.goLink} aria-hidden>
                <ChevronRight size={16} />
              </span>
            </td>
          </tr>
        );
      })}
    </>
  );
}

/** What the team owes the club; a late payment is a red caption under it (the summary's word, "Outstanding"). The figure
 *  is every year; what of it is from an earlier year is said under it, never taken out (13e B5, ask 13e-7 A) —
 *  Accounting › Teams shows the year's figure with the earlier year as its own line, so the two now say the same thing. */
function OutstandingCell({ m }: { m: TeamMoney | null }) {
  if (!m || m.outstanding <= 0.005) return <td className={`${repKit.num} ${repKit.dim}`}>{m ? '$0.00' : '—'}</td>;
  return (
    <td className={repKit.num}>
      {fmtMoney(m.outstanding)}
      {m.overdue.amount > 0.005 && <span className={`${repKit.cellSub} ${boardLate}`}>{fmtMoney(m.overdue.amount)} overdue</span>}
      {m.carried && <span className={`${repKit.cellSub} ${repKit.dim}`}>{CARRIED_WORDS.includes(m.carried)}</span>}
    </td>
  );
}

/** The phone card's money line (Stage 2a, ruling f): overdue in red when any, otherwise what's owing; nothing when square. */
function moneyLine(m: TeamMoney | null) {
  if (!m || m.outstanding <= 0.005) return null;
  return m.overdue.amount > 0.005
    ? <span className={boardLate}>{fmtMoney(m.overdue.amount)} {LL.overdue}</span>
    : <span>{fmtMoney(m.outstanding)} {LL.owing}</span>;
}

/** "2027 season" when every team with a season is in the same year; null when they differ (Stage 2a count line). */
function sharedSeason(rows: BoardTeam[]): string | null {
  const years = new Set(rows.map(r => r.board.season?.year).filter((y): y is number => typeof y === 'number'));
  return years.size === 1 ? `${[...years][0]} season` : null;
}

/** One band as the phone's white cards: name + the one state chip, one quiet line, a corner chevron. */
function PhoneBand({ label, rows, base, money }: { label: string; rows: Row[]; base: string; money: Map<string, TeamMoney> | null }) {
  return (
    <>
      {label && <ClubRowBand>{label}</ClubRowBand>}
      {rows.map(({ team, board, age, view: { season, coach, next, noPlayers } }) => {
        // The ONE state chip a card carries: what only the club can fix comes first.
        const chip = team.isArchived ? <RepChip>Archived</RepChip>
          : coach.kind === 'none' ? <RepChip tone="bad">No head coach</RepChip>
          : noPlayers ? <RepChip tone="bad">No players</RepChip>
          : coach.kind === 'invited' ? <RepChip tone="warn">Invited</RepChip>
          : season ? <RepChip tone={season.tone}>{season.chip}</RepChip> : null;
        const who = coach.kind === 'people' ? (coach.you ? 'You' : coach.names.join(', ')) : null;
        const line = boardPhoneLine({
          coach: who,
          roster: board.rosterCount,
          nextDay: next?.day ?? null,
        });
        // Ruling f (Stage 0): with the club's figure, the card says what's overdue in red when any, otherwise what's owing.
        const owed = money ? moneyLine(money.get(team.id) ?? null) : null;
        return (
          <ClubRow
            key={team.id}
            as="link"
            href={`${base}/teams/${team.id}`}
            title={<>{team.name} {chip}</>}
            caption={age && !age.group && age.reason
              ? <>{line}<span className={ts.why}>{age.reason}</span>{owed}</>
              : owed ? <>{line}{owed}</> : line || undefined}
            chevron
          />
        );
      })}
    </>
  );
}
