'use client';
/**
 * Rep Teams › Teams — THE FRANCHISE HEALTH BOARD (Club Tier Stage 2, specimen 1; hub v15, Ask 5 as drawn), in THE ONE ORDER
 * since Team Structure Stage 3b (gate drawing tab 3; plan §7 rulings ag, ah, c, e, f, aj, ak, ao; build calls 3b-1..3).
 *
 *   order   — levels in the club's order, then age groups youngest first, then labels, then the name ("U9" before "U17"),
 *             read on the SERVER (`readTeamPlaces`, the route returns the rows in it); the bands come from the same pure
 *             rule (`bandTeams`), so the screen can't disagree with the server.
 *   desk    — one row per team: the age group said ONCE in a spanning cell (with its birth years), the row the team's
 *             colour and LABEL (its full name when it has no label, or the label repeats), coach, roster, Record, next
 *             event, Outstanding. The season is said once above the list; a row whose season differs carries a chip
 *             ("No live season" included, ruling b); Documents only as a chip when something waits. The level band says
 *             who runs it ("Run by Chris Navarro, VP of Rep", ruling ao — never on a lead's own band).
 *   phone   — the same bands, a short age line, then a row per team: label, coach, players and the next day, and the
 *             money at the end — overdue in red when any, otherwise owing (ruling f). Nothing folds or pages (ruling ak).
 *   pill    — the Level pill (`LevelPill`): narrows to any number of levels, remembered per club, person and screen on
 *             this device.
 *   ⚖ BEFORE THE CLUB CHECKS ITS AGE GROUPS (ruling ah, build call 3b-1): the same row shape; no Age column, no age line,
 *             no label as the team, and today's Division under the name — level, then name.
 *
 * Kept from before: the whole row opens (the name is the real link; owner 2026-09-29), one chevron, the money column only
 * for someone who can open Accounting or runs their levels, the "Archived" choice as the way back to Bring back.
 */
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { asIs, QuietMiss, useFreshOnReturn, type QuietRead } from '@/lib/hooks/useFreshOnReturn';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, Layers, Plus, Users } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import PageNotice, { useNotice } from '@/components/admin/kit/club/PageNotice';
import { CoachListToolbar } from '@/components/coaches/kit';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import {
  ClubRow, ClubRowBand, ClubRowList, EmptyCard, LoadFailed, PageLoading, RepChip, repKit,
  useDeferredLoad, useLatestRead,
} from '@/components/admin/kit/club/RepKit';
import LevelPill, { levelChoiceName, useLevelFilter } from '@/components/admin/kit/club/LevelPill';
import tl from '@/components/admin/kit/club/TeamList.module.css';
import { AgeCell, AgeLine, TeamTitle, bandCaption, owedTrail } from '@/components/admin/kit/club/TeamList';
import {
  boardLede, boardPhoneLine, boardSeasonCell, headCoachCell, isEmptyLiveRoster, nextEventLines,
} from '@/lib/club-board-view';
import type { ClubBoardRow, ClubBoardSeason } from '@/lib/club-team-board';
import type { RepTeam, RepTeamGroup } from '@/lib/types';
import { fmt as fmtMoney } from '@/lib/coach-money-summary';
import { CARRIED_WORDS } from '@/lib/club-money-words';
import { keepDatesTogether } from '@/lib/utils';
import type { CarriedIn } from '@/lib/club-team-needs';
import cr from '@/components/admin/kit/club/money/ClubReport.module.css';
import ts from '@/components/admin/kit/club/team-structure/TeamStructure.module.css';
import type { AgeSetup } from '@/components/admin/kit/club/team-structure/ageSetup';
import type { AgeGroupDraft } from '@/lib/team-age-group';
import { TEAM_STRUCTURE_WORDS as TW } from '@/lib/team-structure-words';
import { TEAM_LIST_WORDS as TL, type RunByPerson } from '@/lib/team-list-words';
import { LEVEL_LEAD_WORDS as LL } from '@/lib/level-lead-words';
import { useClubTeamAccess } from '@/lib/use-club-team-access';
import { REP_TEAMS_WORDS as RW } from '@/lib/rep-teams-words';
import { TEAM_STAFF_FILTER } from '@/lib/club-people-model';
import type { RepTeamsWaiting } from '@/lib/rep-teams-waiting';
import { usePeopleLink } from '@/components/admin/kit/useAdminKitNav';
import { CoachToolbarMenu, CoachToolbarMenuItem } from '@/components/coaches/CoachToolbarMenu';
import { usePlanGating } from '@/lib/use-plan-gating';
import { isPlanOpen } from '@/lib/plan-config';
import {
  LEVEL_ARCHIVED, ageOrDivision, bandTeams, soleLevel,
  type BandRow, type LevelBand, type PlaceLevel, type TeamPlace,
} from '@/lib/team-order';
import LevelOrientation from '@/components/admin/kit/club/LevelOrientation';

/** "Check your age groups" opens by itself ONCE in this browser for an owner or admin (gate drawing tab 1, note 1). */
const checkSeenKey = (orgId: string) => `fl-age-groups-check-seen:${orgId}`;

const boardLate = cr.lateCaption;

const AddTeamDialog = dynamic(() => import('@/components/admin/kit/club/AddTeamDialog'));
const CheckAgeGroupsWindow = dynamic(() => import('@/components/admin/kit/club/team-structure/CheckAgeGroupsWindow'));
const LevelsAgeGroupsWindow = dynamic(() => import('@/components/admin/kit/club/team-structure/LevelsAgeGroupsWindow'));

/** One team as the route returns it, in the one order. `age`: null until the club checks (Stage 1, kept for its readers). */
interface BoardTeam {
  team: RepTeam; board: ClubBoardRow; place: TeamPlace;
  age?: { group: string | null; reason: string | null } | null;
}

/** What a team owes the club, from Accounting's own read (3a's definitions). */
interface TeamMoney { teamId: string; outstanding: number; overdue: { count: number; amount: number }; carried?: CarriedIn | null }

const placeOf = (t: BoardTeam) => t.place;
const archivedOf = (t: BoardTeam) => t.team.isArchived;

export default function RepTeamsBoardPage() {
  const { currentOrg, user, userRole, loading: orgLoading, canOpen } = useOrg();
  usePageTitle('Rep teams');
  const orgSlug = currentOrg?.slug ?? '';
  const base = `/${orgSlug}/admin/rep-teams`;
  // The club-wide doors (Levels and age groups, Check your age groups, Bring in a coach's team): the owner and admins only. A team's own
  // doors are on its page, by the one rule (Team Structure Stage 2a).
  const canWrite = userRole === 'owner' || userRole === 'admin';
  const { limited, runsLevels, runsEvery, writesSomeTeam, startsTeams: canStartTeam } = useClubTeamAccess();
  // ⚖ Starting a new team is also for whoever runs every level (Club seats Stage 5, ask 5, owner 2026-12-30); bringing in a
  // coach's team stays the owner's and an admin's, so only they get the menu of two (`canWrite`).
  const peopleLink = usePeopleLink();
  const clubOpen = isPlanOpen(usePlanGating() ?? {}, 'club');

  const [teams, setTeams] = useState<BoardTeam[]>([]);
  /** The levels as Add team and Levels and age groups read them (the groups route). */
  const [groups, setGroups] = useState<RepTeamGroup[]>([]);
  /** The levels the list may band and the pill may offer (the route's, narrowed to a lead's own). */
  const [levels, setLevels] = useState<PlaceLevel[]>([]);
  /** The order ran its age and label steps (checked, and the age read answered). */
  const [ordered, setOrdered] = useState(false);
  const [seasonYear, setSeasonYear] = useState<number | null>(null);
  const [runBy, setRunBy] = useState<Record<string, RunByPerson[]>>({});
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
  // their levels only). Read only — the cell links nowhere. Club Seats Stage 3A: someone who runs every level reads it too.
  const seesMoney = canOpen('module_accounting') || runsLevels || runsEvery;
  const [money, setMoney] = useState<Map<string, TeamMoney> | null>(null);
  /** "Waiting on you" (Club seats Stage 5B, ask 3): null while unread, 'failed' when the read failed. */
  const [waiting, setWaiting] = useState<RepTeamsWaiting | 'failed' | null>(null);

  const beginRead = useLatestRead();
  /**
   * The club's age list, labels and every team's birth years (Team Structure Stage 1): what the two windows and Add team
   * read. Read while the club is unchecked, and when one of them opens; never on every board load. Fails soft (null).
   */
  const loadSetup = useCallback(async (): Promise<AgeSetup | null> => {
    if (!orgSlug || !canStartTeam) return null;
    const res = await fetch(`/api/admin/rep-teams/age-groups?orgSlug=${encodeURIComponent(orgSlug)}`, { cache: 'no-store' }).catch(() => null);
    const data = res?.ok ? (await res.json().catch(() => null)) as AgeSetup | null : null;
    // A failed read keeps what the windows already hold (an open window, and its unsaved draft list, never vanish).
    if (data) setSetup(data);
    return data;
  }, [orgSlug, canStartTeam]);
  /** Open a window that needs the age setup once it is read; a failed read says so and opens nothing. */
  const withSetup = (open: () => void) => () => {
    void loadSetup().then(d => {
      if (d) open();
      else setNotice({ tone: 'bad', text: 'We couldn’t load your levels and age groups. Please try again.' });
    });
  };

  /** `quiet`: see lib/hooks/useFreshOnReturn. */
  const load = useCallback(async (quiet?: QuietRead) => {
    if (!orgSlug) return;
    const take = quiet ?? asIs;
    const current = quiet ? () => true : beginRead();
    if (!quiet) setLoadError(null);
    const q = `orgSlug=${encodeURIComponent(orgSlug)}`;
    // The band's rows, on their own so they never hold up the list: only for someone who answers invites or a coach's ask.
    if (writesSomeTeam) {
      void take(fetch(`/api/admin/rep-teams/waiting?${q}`, { cache: 'no-store' }).catch(() => null), { soft: true }).then(async res => {
        const rows = res?.ok ? await res.json().catch(() => null) as RepTeamsWaiting | null : null;
        if (current() && (rows || !quiet)) setWaiting(rows ?? 'failed');
      }).catch(() => {}); // a quiet read dropped for a touch: the band stays as it was
    }
    try {
      // Every team, archived ones included: the level counts (a level holding an archived team can't be deleted) and the
      // Archived choice read the same list the board draws from.
      const [teamsRes, groupsRes, moneyRes] = await Promise.all([
        take(fetch(`/api/admin/rep-teams/teams?archived=true&${q}`, { cache: 'no-store' })),
        take(fetch(`/api/admin/rep-teams/groups?${q}`, { cache: 'no-store' })),
        // The money column's read: only for someone who can open Accounting (it fails soft — the column hides).
        seesMoney ? take(fetch(`/api/admin/accounting/teams?carried=1&${q}`, { cache: 'no-store' }).catch(() => null), { soft: true }) : Promise.resolve(null),
      ]);
      const teamsData = await teamsRes.json().catch(() => ({}));
      if (!teamsRes.ok) throw new Error(teamsData.error ?? 'The teams could not be loaded.');
      const groupsData = await groupsRes.json().catch(() => ({}));
      if (!current()) return;
      // In the route's order: the one order, read on the server.
      setTeams(((teamsData.teams ?? []) as BoardTeam[]).filter(t => t.board && t.place));
      setGroups(Array.isArray(groupsData.groups) ? groupsData.groups : []);
      setLevels(Array.isArray(teamsData.levels) ? teamsData.levels : []);
      setOrdered(teamsData.ordered === true);
      setSeasonYear(typeof teamsData.seasonYear === 'number' ? teamsData.seasonYear : null);
      setRunBy(teamsData.runBy && typeof teamsData.runBy === 'object' ? teamsData.runBy : {});
      setAgeChecked(teamsData.ageGroupsChecked !== false);
      // While unchecked, the quiet line and the check window need the club's age setup at once (Team Structure Stage 1).
      if (canWrite && teamsData.ageGroupsChecked === false) void loadSetup();
      if (quiet && !moneyRes?.ok) return; // the column it had stays (a lost signal included)
      const moneyData = moneyRes?.ok ? await moneyRes.json().catch(() => null) : null;
      setMoney(Array.isArray(moneyData?.teams) ? new Map((moneyData.teams as TeamMoney[]).map(t => [t.teamId, t])) : null);
    } catch (e) {
      if (current() && !(e instanceof QuietMiss)) setLoadError(e instanceof Error ? e.message : 'The teams could not be loaded.');
    } finally {
      if (current() && !quiet) setLoading(false);
    }
  }, [orgSlug, beginRead, seesMoney, canWrite, writesSomeTeam, loadSetup]);

  useDeferredLoad(!orgLoading && !!orgSlug, load);
  useFreshOnReturn(quiet => { void load(quiet); }, { enabled: !loading && !loadError });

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

  const { choices, value: filter, change: setFilter, shown, counts, allCount } = useLevelFilter('rep-teams', orgId, user?.id, {
    rows: teams, placeOf, isArchived: archivedOf, levels, ready: !loading && !loadError,
  });
  const active = useMemo(() => teams.filter(t => !t.team.isArchived), [teams]);
  // Each level's teams, archived ones included: a level holding any team can't be deleted (the server counts archived
  // teams too), and Levels and age groups says so with the count.
  const levelTeamCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of teams) if (t.team.groupId) m.set(t.team.groupId, (m.get(t.team.groupId) ?? 0) + 1);
    return m;
  }, [teams]);
  const viewerId = user?.id ?? null;
  const bands = useMemo(
    () => bandTeams(shown, placeOf, { checked: ordered, clubHasLevels: levels.length > 0 }),
    [shown, ordered, levels],
  );

  const limit = currentOrg && currentOrg.teamLimit < 9999 ? currentOrg.teamLimit : null;
  // The count line: narrowed by the pill ("Select, 10 of 20 teams"); a lead reads their own count, never the plan's.
  const narrowed = filter.size > 0;
  const countLine = filter.has(LEVEL_ARCHIVED) ? TL.archivedCount(shown.length)
    : narrowed ? TL.narrowed(choices.filter(c => filter.has(c.value)).map(levelChoiceName), shown.length, active.length)
    : limited ? LL.teamCount(active.length, levels.map(l => l.name))
    : boardLede({ teams: active.length, groups: levels.length, used: active.length, limit });
  const lede = (
    <>
      {seasonYear != null && <span className={tl.season}>{TL.season(seasonYear)}</span>}<span className={tl.count}>{countLine}</span>
      {/* Who coaches across the teams: People already holds it (ask 3), for whoever opens People. */}
      {peopleLink && active.length > 0 && <>{' '}<Link href={`${peopleLink.href}?role=${TEAM_STAFF_FILTER}`} className={`${ck.link} ${tl.staffLink}`}>{RW.allStaffLink}</Link></>}
    </>
  );

  // ⚖ No header of its own: Rep teams' frame draws the title and the tab row (Club Tier Stage 13i, A2). Add a team is the Teams
  // tab's toolbar's LAST control (2026-09-30: a create belongs to its tab's toolbar, at the right end).
  if (orgLoading || loading) return <PageLoading label="Loading your teams…" />;

  // The band's rows, a coach's invite first: each opens the page that answers it. Never an email address.
  const waitingRows = waiting && waiting !== 'failed' ? [
    ...waiting.invites.map(i => ({ key: i.id, href: `${base}/teams/${i.teamId}/coaches`, team: i.team, says: RW.inviteWaits(i.staffKind) })),
    ...waiting.moves.map(m => ({ key: m.id, href: `${base}/bring-in`, team: m.team ?? RW.aTeam, says: RW.moveWaits(m.coach) })),
  ] : [];
  const startTeam = withSetup(() => setAdding(true));
  const addTeam = (door: 'toolbar' | 'empty') => !canStartTeam ? undefined : canWrite ? (
    <CoachToolbarMenu label={RW.add} icon={<Plus size={15} aria-hidden />} variant="primary" drawerOnPhone drawerTitle={RW.add}
      collapseOnPhone={door === 'toolbar'} bareOnPhone={door === 'toolbar'} panelMinWidth={300}>
      <CoachToolbarMenuItem label={RW.startNew} hint={RW.startNewSub} onSelect={startTeam} />
      <CoachToolbarMenuItem label={RW.bringIn} hint={RW.bringInSub(clubOpen)} href={`${base}/bring-in`} />
    </CoachToolbarMenu>
  ) : (
    // One choice: its window straight away, no menu (ask 5).
    <button type="button" className={`btn btn-lime${door === 'toolbar' ? ` ${ck.iconOnlyPhone}` : ''}`} onClick={startTeam} aria-haspopup="dialog" aria-label={RW.add}>
      <Plus size={15} aria-hidden /><span className={door === 'toolbar' ? ck.btnWord : undefined}>{RW.add}</span>
    </button>
  );

  const rowCtx: RowCtx = { base, money, viewerId, ordered, seasonYear };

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
          filters={<LevelPill choices={choices} value={filter} onChange={setFilter} counts={counts} allCount={allCount} />}
          actions={
            <>
              {/* Icon-only on a phone (the mobile admin rule); the label stays for a reader. */}
              {canWrite && (
                <button type="button" className={`btn btn-outline ${ck.iconOnlyPhone}`} onClick={withSetup(() => setLevelsOpen({ draft: null }))}
                  aria-haspopup="dialog" aria-label={TW.levelsButton}>
                  <Layers size={14} aria-hidden /><span className={ck.btnWord}>{TW.levelsButton}</span>
                </button>
              )}
              {addTeam('toolbar')}
            </>
          }
        />
      )}

      {!loadError && waitingRows.length > 0 && (
        <div className={tl.waiting}>
          <ClubRowList label={RW.waiting}>
            <ClubRowBand count={waitingRows.length}>{RW.waiting}</ClubRowBand>
            {waitingRows.map(r => <ClubRow key={r.key} as="link" href={r.href} chevron title={r.team} caption={r.says} />)}
          </ClubRowList>
        </div>
      )}
      {!loadError && waiting === 'failed' && <p className={repKit.notes} role="status">{RW.waitingFailed}</p>}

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
          // Each save refreshes the window only; the board reads again once, when the window closes (a level that went
          // leaves the pill then, and the pill reads All levels without a word).
          onReload={async () => { await loadSetup(); }}
          onClose={() => { setLevelsOpen(null); void load(); }}
        />
      )}

      {/* A level with no teams: an empty list and no Add a team (tab 6, edges). */}
      {!loadError && active.length === 0 && !narrowed && limited && (
        <p className={repKit.notes}>{LL.noTeamsInLevels(levels.map(l => l.name))}</p>
      )}

      {!loadError && active.length === 0 && !narrowed && !limited && (
        <EmptyCard
          icon={<Users size={20} aria-hidden />}
          title="Add your first team"
          action={addTeam('empty')}
        >
          Each rep team gets its own Coaches Portal. The club names its coaches, starts and closes its seasons, and reads how every team is doing here.
        </EmptyCard>
      )}

      {!loadError && shown.length === 0 && narrowed && (
        <p className={repKit.notes}>No teams here. Choose another level to see them.</p>
      )}

      {!loadError && shown.length > 0 && (
        <>
          <div className={`${repKit.tableFrame} ${repKit.deskOnly}`}>
            <table className={repKit.table}>
              <thead>
                <tr>
                  {ordered && <th scope="col">{TL.thAgeGroup}</th>}
                  <th scope="col">{TL.thTeam}</th>
                  <th scope="col">{TL.thHeadCoach}</th>
                  <th scope="col" className={repKit.num}>{TL.thRoster}</th>
                  <th scope="col">{TL.thRecord}</th>
                  <th scope="col">{TL.thNextEvent}</th>
                  {money && <th scope="col" className={repKit.num}>{TL.thOutstanding}</th>}
                  <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
                </tr>
              </thead>
              <tbody>
                {bands.map(band => (
                  <BandRows key={band.key} band={band} runBy={runByOf(band, runBy)} ctx={rowCtx} />
                ))}
              </tbody>
            </table>
          </div>

          <div className={repKit.phoneOnly}>
            <ClubRowList label="Teams">
              {bands.map(band => (
                <PhoneBand key={band.key} band={band} runBy={runByOf(band, runBy)} ctx={rowCtx} />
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
          // Add team starts in the pill's level when exactly one is ticked (ruling aj; 2026-12-07).
          defaultGroupId={soleLevel(filter)}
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

type RowCtx = { base: string; money: Map<string, TeamMoney> | null; viewerId: string | null; ordered: boolean; seasonYear: number | null };

/** "Run by …" for a level band (ruling ao); the route sends none for a lead's own levels. */
function runByOf(band: LevelBand<BoardTeam>, runBy: Record<string, RunByPerson[]>): string | null {
  return band.level ? TL.runBy(runBy[band.level.id] ?? []) : null;
}

/** The chip a row carries when its season differs from the one said above the list (ruling e; ruling b's "No live season"). */
function seasonChipOf(season: ClubBoardSeason | null, seasonYear: number | null): string | null {
  if (!season) return TL.noSeasonYet;
  if (!season.isLive) return TL.noLiveSeason;
  return seasonYear != null && season.year !== seasonYear ? TL.season(season.year) : null;
}

/** Documents, only when something waits (ruling e): short on the row, said in full on hover and to a screen reader. */
function ToSignChip({ n }: { n: number }) {
  return (
    <RepChip tone="warn" title={TL.toSignFull(n)}>
      <span aria-hidden>{TL.toSign(n)}</span><span className={repKit.srOnly}>{TL.toSignFull(n)}</span>
    </RepChip>
  );
}

/** What one row says, for the table and the phone alike. */
function rowFacts(r: BandRow<BoardTeam>, ctx: RowCtx) {
  const { team, board, place, age } = r.item;
  const shown = ageOrDivision(ctx.ordered, age, team.division);
  return {
    href: `${ctx.base}/teams/${team.id}`,
    title: r.title,
    /** The full name, spoken, when the row shows the label (find-in-page loses it; a reader never does — ask ak). */
    spoken: r.title !== team.name ? team.name : undefined,
    coach: headCoachCell(board, ctx.viewerId),
    // The clock never splits across lines ("1:00" over "p.m."); an opponent's name still wraps.
    next: board.nextEvent ? (n => ({ ...n, line: keepDatesTogether(n.line) }))(nextEventLines(board.nextEvent)) : null,
    record: board.season ? boardSeasonCell(board.season)?.caption ?? null : null,
    noPlayers: isEmptyLiveRoster(board),
    seasonChip: team.isArchived ? null : seasonChipOf(board.season, ctx.seasonYear),
    toSign: board.documents && board.documents.signed < board.documents.of ? board.documents.of - board.documents.signed : 0,
    // Under the name: the team's own birth years (age group known), the reason (Age not set), or today's Division.
    sub: shown.kind === 'age' ? { text: place.born, why: false }
      : shown.kind === 'notSet' ? { text: shown.reason, why: true }
      : shown.kind === 'division' ? { text: shown.text, why: false }
      : null,
  };
}

/** One level band of the desktop table: its band row (with Run by), then each age group's teams, the age said once. The
 *  whole row opens the team (standard §3.6, owner 2026-09-29): the name stays the real link — the keyboard's, a reader's, a
 *  new tab's — and the row is the pointer shortcut on top of it; a click that ends a text selection is a copy gesture. */
function BandRows({ band, runBy, ctx }: { band: LevelBand<BoardTeam>; runBy: string | null; ctx: RowCtx }) {
  const router = useRouter();
  const label = bandCaption(band);
  const cols = (ctx.ordered ? 1 : 0) + 6 + (ctx.money ? 1 : 0);
  return (
    <>
      {label && (
        <tr className={repKit.band}>
          <td colSpan={cols}>{label}{runBy && <span className={tl.runBy}>{runBy}</span>}</td>
        </tr>
      )}
      {band.ages.map(age => age.rows.map((r, i) => {
        const f = rowFacts(r, ctx);
        const { team, board } = r.item;
        return (
          <tr key={team.id} className={repKit.rowOpens} onClick={() => { if (window.getSelection()?.toString()) return; router.push(f.href); }}>
            {ctx.ordered && i === 0 && <AgeCell age={age} />}
            <td>
              {/* The name is one piece (swatch + name) that never gives way to its chips: they sit beside it when they
                  fit and drop beneath it together when they don't (owner 2026-12-07, "14U" over "AA"). */}
              <span className={tl.nameRow}>
                <span className={tl.nameWhole}>
                  {team.color && <i className={repKit.swatch} style={{ background: team.color }} aria-hidden />}
                  <Link href={f.href} className={repKit.nameLink} aria-label={f.spoken}
                    onClick={e => { e.stopPropagation(); if (window.getSelection()?.toString()) e.preventDefault(); }}>{f.title}</Link>
                </span>
                {(team.isArchived || f.seasonChip || f.toSign > 0) && (
                  <span className={tl.chips}>
                    {team.isArchived && <RepChip>{TL.archived}</RepChip>}
                    {f.seasonChip && <RepChip>{f.seasonChip}</RepChip>}
                    {f.toSign > 0 && <ToSignChip n={f.toSign} />}
                  </span>
                )}
              </span>
              {f.sub?.text && <span className={`${repKit.cellSub}${f.sub.why ? ` ${ts.why}` : ''}`}>{f.sub.text}</span>}
            </td>
            <td>
              {f.coach.kind === 'people' && (
                <>{f.coach.names.join(', ')}{f.coach.you && <> <RepChip>You</RepChip></>}</>
              )}
              {f.coach.kind === 'invited' && (
                <><RepChip tone="warn">Invited</RepChip><span className={repKit.cellSub}>{f.coach.email}</span></>
              )}
              {f.coach.kind === 'none' && !team.isArchived && <RepChip tone="bad">No head coach</RepChip>}
              {f.coach.kind === 'none' && team.isArchived && <span className={repKit.dim}>—</span>}
            </td>
            <td className={repKit.num}>
              {f.noPlayers ? <RepChip tone="bad">No players</RepChip>
                : board.rosterCount == null ? <span className={repKit.dim}>—</span>
                : board.rosterCount}
            </td>
            <td>{f.record ?? <span className={repKit.dim}>—</span>}</td>
            <td>
              {f.next ? <>{f.next.day}<span className={repKit.cellSub}>{f.next.line}</span></> : <span className={repKit.dim}>—</span>}
            </td>
            {ctx.money && <OutstandingCell m={ctx.money.get(team.id) ?? null} />}
            <td className={repKit.go}>
              {/* The row's mark, not a second door: the row is the pointer's target, the name the keyboard's. */}
              <span className={repKit.goLink} aria-hidden>
                <ChevronRight size={16} />
              </span>
            </td>
          </tr>
        );
      }))}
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
      {m.carried && <span className={`${repKit.cellSub} ${repKit.dim} ${tl.oneLine}`}>{CARRIED_WORDS.includes(m.carried)}</span>}
    </td>
  );
}

/** One level band on a phone: the band (with Run by under it), a short age line per age group, then a row per team. */
function PhoneBand({ band, runBy, ctx }: { band: LevelBand<BoardTeam>; runBy: string | null; ctx: RowCtx }) {
  const label = bandCaption(band);
  return (
    <>
      {label && <ClubRowBand>{label}{runBy && <span className={tl.bandRunBy}>{runBy}</span>}</ClubRowBand>}
      {band.ages.map(age => (
        <Fragment key={age.key}>
          {ctx.ordered && <AgeLine age={age} />}
          {age.rows.map(r => {
            const f = rowFacts(r, ctx);
            const { team, board } = r.item;
            // The ONE chip beside the name: what only the club can fix comes first.
            const chip = team.isArchived ? <RepChip>{TL.archived}</RepChip>
              : f.noPlayers ? <RepChip tone="bad">No players</RepChip>
              : f.seasonChip ? <RepChip>{f.seasonChip}</RepChip>
              : f.toSign > 0 ? <ToSignChip n={f.toSign} /> : null;
            const who = f.coach.kind === 'people' ? (f.coach.you ? 'You' : f.coach.names.join(', '))
              : f.coach.kind === 'invited' ? <RepChip tone="warn">Invited</RepChip>
              : team.isArchived ? null : <RepChip tone="bad">No head coach</RepChip>;
            const line = boardPhoneLine({ coach: null, roster: board.rosterCount, nextDay: f.next?.day ?? null });
            const owed = ctx.money?.get(team.id);
            return (
              <ClubRow
                key={team.id}
                as="link"
                href={f.href}
                title={(
                  <>
                    {team.color && <i className={repKit.swatch} style={{ background: team.color }} aria-hidden />}{' '}
                    <TeamTitle title={f.title} fullName={team.name} /> {chip}
                  </>
                )}
                caption={(
                  <>
                    {who && <span className={repKit.cellSub}>{who}</span>}
                    {line && <span className={repKit.cellSub}>{line}</span>}
                    {f.sub?.text && <span className={`${repKit.cellSub}${f.sub.why ? ` ${ts.why}` : ''}`}>{f.sub.text}</span>}
                  </>
                )}
                trail={owed ? owedTrail(owed.overdue.amount, owed.outstanding, fmtMoney) : undefined}
                chevron
              />
            );
          })}
        </Fragment>
      ))}
    </>
  );
}
