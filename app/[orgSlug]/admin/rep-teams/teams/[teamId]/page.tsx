'use client';
/**
 * Rep Teams › a team — THE TEAM PAGE (Club Tier Stage 2, specimen 2; hub v15). It replaced the season
 * ("program year") page: the club now works on a TEAM and its live season, never on a year it picks.
 * The club runs what it owns here — the team's details, its seasons, its coaches — and says plainly
 * what stays the coach's.
 *
 *   header   — back to Teams; eyebrow "Rep Teams · {group}"; the title and its state chip; the two
 *              season doors (Close the season · Start next season), owner and admin only (Ask 1 (a)).
 *   cards    — Record (a report card), then Roster, Next event and Tryouts as DOOR cards. A team with
 *              no live season shows its closed-season card instead (specimen 3); a team with none, the
 *              first-season door; a team with two open, the refusal in words.
 *   sections — Coaches (each row opens the person on the Coaches page) · What the club sees (fixed
 *              copy) · Team details (AUTOSAVE, the transient word at its foot; archive lives here) ·
 *              Seasons (a closed season opens its past-season page; the live row opens nothing).
 *   states   — archived ("Bring back", with the team-cap window at the cap); a failed load keeps the
 *              back arrow and retries (J4-002).
 * The old season page redirects here, and G04's dead "Coming Soon" branch went with it.
 */
import { use, useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { AlertTriangle, Book, Building2, CalendarCheck, CalendarPlus, ExternalLink, Lock, RotateCcw } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { WHAT_THE_CLUB_SEES_3B } from '@/lib/club-money-words';
import { usePageTitle } from '@/lib/usePageTitle';
import { TabActions } from '@/components/admin/kit/club/PlaceFrame';
import { teamHeadOf, usePublishTeamHead } from '@/components/admin/kit/club/TeamFrame';
import PageNotice, { useNotice } from '@/components/admin/kit/club/PageNotice';
import KitDialog from '@/components/admin/kit/club/KitDialog';
import type { TeamCapRefusal } from '@/components/admin/kit/club/TeamCapDialog';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import { BornHeld, BornYearsBoxes } from '@/components/admin/kit/club/BornYears';
import { CoachCard, CoachDoorCard, CoachEyebrow, CoachFigure, kit } from '@/components/coaches/kit';
import { useRecordAutosave } from '@/components/coaches/useRecordAutosave';
import {
  Callout, ClubRow, ClubRowList, ClubSection, EmptyCard, LoadFailed, PageLoading, RepChip, repKit,
  SavePill, useDeferredLoad, useLatestRead,
} from '@/components/admin/kit/club/RepKit';
import type { SeasonPreflight } from '@/components/admin/kit/club/SeasonDialogs';
import { money } from '@/components/admin/kit/club/money/MoneyKit';
import { TEAM_COLOUR_EXAMPLE, nextEventLines } from '@/lib/club-board-view';
import {
  FIRST_SEASON_TITLE, closedCardLine, firstSeasonLine, reopenLink, startButton, twoOpenBody, twoOpenTitle,
} from '@/lib/club-season-words';
import { formatStoredDate } from '@/lib/timezone';
import {
  bornHint, bornShowable, checkBornYears, cutoffFor, cutoffSentence, unshowableHeld, type BornYears, type Cutoff,
} from '@/lib/born-years';
import { teamAgeGroup, type AgeGroup } from '@/lib/team-age-group';
import { TEAM_STRUCTURE_WORDS as TW } from '@/lib/team-structure-words';
import ts from '@/components/admin/kit/club/team-structure/TeamStructure.module.css';
import { liveSeasonOf } from '@/lib/season-live';
import { seasonPhrase } from '@/lib/season-phrase';
import { RENAME_WORDS } from '@/lib/team-rename-words';
import type { RenameChoices } from '@/lib/season-team-name';
import { pluralize, possessive } from '@/lib/utils';
import { OFFERED_SPORT_OPTIONS } from '@/lib/sports';
import type { ClubBoardRow } from '@/lib/club-team-board';
import type { RepProgramYear, RepTeam, RepTeamGroup } from '@/lib/types';
import { useClubTeamAccess } from '@/lib/use-club-team-access';
import NotYourLevel, { teamLoadError, type TeamLoadError } from '@/components/admin/kit/club/NotYourLevel';
import { LEVEL_LEAD_WORDS as LL } from '@/lib/level-lead-words';

const TeamCapDialog = dynamic(() => import('@/components/admin/kit/club/TeamCapDialog'));
const StartSeasonDialog = dynamic(() => import('@/components/admin/kit/club/SeasonDialogs').then(m => m.StartSeasonDialog));
const RenameTeamWindow = dynamic(() => import('@/components/admin/kit/club/RenameTeamWindow'));
const CloseSeasonDialog = dynamic(() => import('@/components/admin/kit/club/SeasonDialogs').then(m => m.CloseSeasonDialog));
const FirstSeasonDialog = dynamic(() => import('@/components/admin/kit/club/SeasonDialogs').then(m => m.FirstSeasonDialog));

interface TeamSeason {
  id: string; name: string; year: number; status: string; isLive: boolean;
  recordText: string | null; rosterCount: number;
  headCoaches: { userId: string; name: string | null }[];
}
interface TeamRead {
  team: RepTeam;
  programYears: RepProgramYear[];
  board: ClubBoardRow;
  seasons: TeamSeason[];
  /** What the team owes the club (Club Tier Stage 3a, Ask 2) — null for someone who can't open Accounting. */
  withTheClub?: WithTheClub | null;
  /** The With the club row links to the team's account (Accounting only); a level lead reads the figure, no link (2a). */
  opensAccount?: boolean;
  /** Team Structure Stage 1: the club's age list, labels and this team's sport cut-off, for "That's U11." and Label. */
  ageSetup?: TeamAgeSetup;
}
type TeamAgeSetup = { checked: boolean; list: AgeGroup[]; labels: { id: string; name: string }[]; cutoff: Cutoff };
interface WithTheClub {
  outstanding: number;
  nextDue: { dueDate: string; amount: number } | null;
  overdue: { count: number; amount: number };
  sent: { count: number; amount: number };
  requestsWaiting: number;
}
interface StaffRow { membershipId: string; userId: string; name: string | null; email: string | null; coachRole: string; kindWord: string }
interface InviteRow { id: string; email: string; coachRole: string; kindWord: string; status: string; invitedAt: string; expired: boolean }
interface CoachesRead { staff: StaffRow[]; invitations: InviteRow[] }

/** `bornFrom` / `bornTo` are the LIVE SEASON's birth years (typed text, so a half-typed value is held, not lost). */
type Details = {
  name: string; groupId: string; labelId: string; color: string; sport: string; description: string;
  bornFrom: string; bornTo: string;
};
const HEX = /^#[0-9a-fA-F]{6}$/;

function detailsOf(team: RepTeam, season: RepProgramYear | null): Details {
  return {
    name: team.name, groupId: team.groupId ?? '', labelId: team.labelId ?? '', color: team.color ?? '',
    sport: team.sport ?? '', description: team.description ?? '',
    bornFrom: season?.bornFromYear != null ? String(season.bornFromYear) : '',
    bornTo: season?.bornToYear != null ? String(season.bornToYear) : '',
  };
}
/** The team's own fields — what the team PATCH carries. The birth years go to the SEASON's PATCH. */
const teamPartSig = (d: Details) => JSON.stringify({
  groupId: d.groupId, labelId: d.labelId, color: d.color.trim(), sport: d.sport,
  description: d.description.trim(),
});
const bornPartSig = (d: Details) => JSON.stringify({ from: d.bornFrom.trim(), to: d.bornTo.trim() });
const detailsSig = (d: Details) => `${teamPartSig(d)}|${bornPartSig(d)}`;

export default function TeamPage({ params }: { params: Promise<{ orgSlug: string; teamId: string }> }) {
  const { orgSlug, teamId } = use(params);
  const { currentOrg, userRole, loading: orgLoading, canOpen } = useOrg();
  // ⚖ The one rule (Team Structure Stage 2a): the owner, an admin, or someone who runs this team's level changes it —
  // decided once the team (its level) is read, below. Archive and bring back stay the owner's and an admin's.
  const { mayChange, runsTheClub, writesSomeTeam: writesSomewhere } = useClubTeamAccess();
  const canArchive = runsTheClub;
  const q = `orgSlug=${encodeURIComponent(orgSlug)}`;
  const base = `/${orgSlug}/admin/rep-teams`;
  const teamBase = `${base}/teams/${teamId}`;

  const [read, setRead] = useState<TeamRead | null>(null);
  const [coaches, setCoaches] = useState<CoachesRead | null>(null);
  const [preflight, setPreflight] = useState<SeasonPreflight | null>(null);
  const [groups, setGroups] = useState<RepTeamGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<TeamLoadError | null>(null);
  const [notice, setNotice] = useNotice();
  const [windowOpen, setWindowOpen] = useState<'start' | 'close' | 'first' | 'archive' | null>(null);
  // The rename window (Club Website Stage 8 follow-ups, Session 5): opened from Team details, or from Start next season,
  // which comes back when the window closes. The door sets what the running season's choice starts as.
  const [renameFrom, setRenameFrom] = useState<'page' | 'start' | null>(null);
  const [busy, setBusy] = useState(false);
  const [capRefusal, setCapRefusal] = useState<TeamCapRefusal | null>(null);

  const beginRead = useLatestRead();
  const load = useCallback(async () => {
    const current = beginRead();
    setLoadError(null);
    try {
      const [teamRes, coachesRes, groupsRes, seasonsRes] = await Promise.all([
        fetch(`/api/admin/rep-teams/teams/${teamId}?${q}`, { cache: 'no-store' }),
        fetch(`/api/admin/rep-teams/teams/${teamId}/coaches?${q}`, { cache: 'no-store' }),
        fetch(`/api/admin/rep-teams/groups?${q}`, { cache: 'no-store' }),
        // The season doors' preflight is write-gated (the one rule); for someone outside the team's level it refuses, and
        // the doors stay shut.
        writesSomewhere ? fetch(`/api/admin/rep-teams/teams/${teamId}/seasons?${q}`, { cache: 'no-store' }) : Promise.resolve(null),
      ]);
      if (!teamRes.ok) {
        // Ruling ab: another level's team names itself and its level; another club's stays a plain "not found".
        const refusal = await teamLoadError(teamRes);
        if (current()) setLoadError(refusal);
        return;
      }
      const teamData = await teamRes.json() as TeamRead;
      const coachesData = coachesRes.ok ? await coachesRes.json() as CoachesRead : null;
      const groupsData = await groupsRes.json().catch(() => ({}));
      const preflightData = seasonsRes?.ok ? await seasonsRes.json() as SeasonPreflight : null;
      if (!current()) return;
      setRead(teamData);
      if (coachesData) setCoaches(coachesData);
      setGroups(Array.isArray(groupsData.groups) ? groupsData.groups : []);
      if (preflightData) setPreflight(preflightData);
    } catch {
      if (current()) setLoadError({ notFound: false });
    } finally {
      if (current()) setLoading(false);
    }
  }, [teamId, q, writesSomewhere, beginRead]);

  useDeferredLoad(!orgLoading, load);

  const team = read?.team ?? null;
  const canWrite = !!team && mayChange(team.groupId);
  usePageTitle(team?.name ?? 'Team');
  // The team's frame draws the header (Club Tier Stage 13i, A3); this page tells it what it read, so a rename, a season
  // closed or started, or an archive shows there at once.
  usePublishTeamHead(teamId, read ? teamHeadOf(read.team, read.programYears) : null);

  // ⚖ The Team page tab keeps its OWN actions (Close the season, Start next season), at its row's right end.
  const header = (actions?: React.ReactNode) => <TabActions>{actions}</TabActions>;

  if (orgLoading || loading) {
    return <PageLoading header={header()} label="Loading this team…" />;
  }

  // J4-002: a failed load says it failed, keeps the way back, and retries. Only a team that isn't the
  // club's (or is outside the person's groups) says so.
  if (loadError || !read || !team) {
    return (
      <div className={repKit.page}>
        {loadError?.notYourLevel ? (
          <NotYourLevel refusal={loadError.notYourLevel} backHref={base} />
        ) : loadError?.notFound ? (
          <LoadFailed
            title={`This team isn’t in ${currentOrg?.name ?? 'your club'}.`}
            sub="It may have been removed, or it belongs to a level you don’t manage."
          />
        ) : (
          <LoadFailed title="We couldn’t load this team." onRetry={() => { setLoading(true); void load(); }} />
        )}
      </div>
    );
  }

  const board = read.board;
  const next = board.nextEvent ? nextEventLines(board.nextEvent) : null;
  const seasons = [...read.seasons].sort((a, b) => b.year - a.year);
  const live = seasons.find(s => s.isLive && s.id === board.season?.id) ?? seasons.find(s => s.isLive) ?? null;
  const liveYear = live ? read.programYears.find(py => py.id === live.id) ?? null : null;
  const openCount = preflight?.openSeasons.length ?? seasons.filter(s => s.isLive).length;
  const lastClosed = !live ? seasons.find(s => !s.isLive) ?? null : null;
  // The season whose birth years Team details edits: the team's live season — the newest one if two are open.
  const birthSeason = liveSeasonOf(read.programYears);
  const headCoachName = board.headCoach.people[0]?.name ?? null;

  function closeRename() {
    const from = renameFrom;
    setRenameFrom(null);
    if (from === 'start') setWindowOpen('start');
  }

  /** The rename window's save: one PATCH carrying the new name and what the running season and the past will read. */
  async function saveRename(name: string, choices: RenameChoices): Promise<string | null> {
    try {
      const res = await fetch(`/api/admin/rep-teams/teams/${teamId}?${q}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, runningSeason: choices.runningKeepsOld ? 'old' : 'new', fixPast: choices.fixPast }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return typeof data.error === 'string' ? data.error : RENAME_WORDS.failed;
      await load();
      closeRename();
      setNotice({ tone: 'good', text: `The team is now ${name}.` });
      return null;
    } catch {
      return RENAME_WORDS.failed;
    }
  }

  async function reopen() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/rep-teams/teams/${teamId}/seasons?${q}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reopen' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setNotice({ tone: 'bad', text: data.error ?? 'The season could not be reopened.' }); return; }
      setNotice({ tone: 'good', text: `${data.season?.name ?? 'The season'} is live again. ${possessive(team!.name)} coaches have been told.` });
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function setArchived(isArchived: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/rep-teams/teams/${teamId}?${q}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isArchived }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && data.code === 'team_limit_reached') { setCapRefusal(data as TeamCapRefusal); return; }
      if (!res.ok) { setNotice({ tone: 'bad', text: data.error ?? 'That didn’t work. Please try again.' }); return; }
      setWindowOpen(null);
      setNotice({ tone: 'good', text: isArchived ? `${team!.name} is archived. Its seasons and history are kept.` : `${team!.name} is back on your team list.` });
      await load();
    } finally {
      setBusy(false);
    }
  }

  // The two season doors sit in the header only while a season runs; with none running, the closed-
  // season card below holds Start (the page's one lime). Two open seasons: Close is the way out.
  const seasonDoors = canWrite && !team.isArchived && live ? (
    <>
      <button type="button" className={`btn btn-outline ${ck.iconOnlyPhone}`} onClick={() => setWindowOpen('close')} aria-label="Close the season">
        <CalendarCheck size={15} aria-hidden /><span className={ck.btnWord}>Close the season</span>
      </button>
      {openCount <= 1 && preflight?.rollsFrom && (
        <button type="button" className={`btn btn-lime ${ck.iconOnlyPhone}`} onClick={() => setWindowOpen('start')} aria-label="Start next season">
          <CalendarPlus size={15} aria-hidden /><span className={ck.btnWord}>Start next season</span>
        </button>
      )}
    </>
  ) : undefined;

  return (
    <div className={`${repKit.page}${canWrite && !team.isArchived ? ` ${repKit.savePillPage}` : ''}`}>
      {header(seasonDoors)}
      {notice && <PageNotice notice={notice} />}

      {team.isArchived ? (
        <ArchivedCard
          team={team}
          canWrite={canArchive}
          busy={busy}
          limit={currentOrg && currentOrg.teamLimit < 9999 ? currentOrg.teamLimit : null}
          onBringBack={() => void setArchived(false)}
        />
      ) : (
        <>
          {openCount > 1 && preflight && (
            <Callout tone="bad" role="alert" icon={<AlertTriangle size={16} aria-hidden />}
              action={canWrite && <button type="button" className="btn btn-outline" onClick={() => setWindowOpen('close')}>Close one of them</button>}>
              <b>{twoOpenTitle(team.name, openCount)}</b>
              <span className={repKit.calloutSub}>{twoOpenBody(preflight.openSeasons.map(s => s.name))}</span>
            </Callout>
          )}

          {live ? (
            <div className={repKit.cards4}>
              <CoachCard>
                <CoachEyebrow>Record</CoachEyebrow>
                {live.recordText ? <CoachFigure>{live.recordText}</CoachFigure> : <CoachFigure words>No games yet</CoachFigure>}
                <p className={kit.sub}>League and tournament games</p>
              </CoachCard>
              <CoachDoorCard href={`${teamBase}/roster`}>
                <CoachEyebrow arrow>Roster</CoachEyebrow>
                <CoachFigure tone={board.rosterCount === 0 ? 'bad' : undefined}>{board.rosterCount ?? 0}</CoachFigure>
                <p className={kit.sub}>{board.rosterCount === 0 ? 'No players yet' : board.rosterCount === 1 ? 'player' : 'players'}</p>
              </CoachDoorCard>
              <CoachDoorCard href={`${teamBase}/schedule`}>
                <CoachEyebrow arrow>Next event</CoachEyebrow>
                {next ? (
                  <>
                    <CoachFigure className={repKit.figDay}>{next.day}</CoachFigure>
                    <p className={kit.sub}>{next.line}</p>
                  </>
                ) : <CoachFigure words>Nothing scheduled</CoachFigure>}
              </CoachDoorCard>
              <CoachDoorCard href={`${teamBase}/tryouts`}>
                <CoachEyebrow arrow>Tryouts</CoachEyebrow>
                {liveYear?.tryoutOpen ? <CoachFigure className={repKit.figDay}>Open</CoachFigure> : <CoachFigure words>Closed</CoachFigure>}
                <p className={kit.sub}>
                  {board.pendingTryouts > 0 ? `${pluralize(board.pendingTryouts, 'applicant')} waiting`
                    : liveYear?.tryoutOpen ? 'Taking sign-ups' : 'Opens on the next season'}
                </p>
              </CoachDoorCard>
            </div>
          ) : lastClosed ? (
            <CoachCard className={repKit.closedCard}>
              <CoachEyebrow>{team.name} · this season</CoachEyebrow>
              <span className={repKit.closedTitle}>{lastClosed.name} <RepChip>Closed</RepChip></span>
              <p className={kit.sub}>{closedCardLine({ teamName: team.name, seasonName: lastClosed.name, recordText: lastClosed.recordText })}</p>
              {canWrite && preflight?.rollsFrom && (
                <div className={repKit.calloutActions}>
                  <button type="button" className="btn btn-lime" onClick={() => setWindowOpen('start')}>
                    {startButton(preflight.suggested?.year ?? null)}
                  </button>
                </div>
              )}
              {canWrite && preflight?.canReopen && preflight.reopenSeason && (
                <p className={repKit.quiet}>
                  <button type="button" className={repKit.inlineLink} onClick={() => void reopen()} disabled={busy}>
                    {busy ? 'Reopening…' : reopenLink(preflight.reopenSeason.name)}
                  </button>
                </p>
              )}
            </CoachCard>
          ) : (
            <EmptyCard
              title="No season yet"
              action={canWrite ? <button type="button" className="btn btn-lime" onClick={() => setWindowOpen('first')}>{FIRST_SEASON_TITLE}</button> : undefined}
            >
              {firstSeasonLine(team.name)}
            </EmptyCard>
          )}
        </>
      )}

      <CoachesSection coaches={coaches} teamBase={teamBase} />
      {read.withTheClub && !team.isArchived && (
        <WithTheClubSection money={read.withTheClub} teamName={team.name}
          href={read.opensAccount ? `/${orgSlug}/admin/accounting/teams/${teamId}` : null} />
      )}
      {!team.isArchived && <WhatTheClubSees movesMoney={canOpen('module_accounting')} />}
      {!team.isArchived && (
        <TeamDetails
          key={`${team.id}:${birthSeason?.id ?? ''}`}
          team={team}
          season={birthSeason}
          cutoffs={currentOrg?.birthdayCutoffs}
          ageSetup={read.ageSetup ?? null}
          groups={groups}
          orgSlug={orgSlug}
          canWrite={canWrite}
          canArchive={canArchive}
          isOwner={userRole === 'owner'}
          onSaved={updated => setRead(r => (r ? { ...r, team: { ...r.team, ...updated } } : r))}
          onArchive={() => setWindowOpen('archive')}
          onRename={() => setRenameFrom('page')}
        />
      )}
      {renameFrom && (
        <RenameTeamWindow
          identity={team.name}
          hint={RENAME_WORDS.clubHint}
          current={team.name}
          maxLength={100}
          seasons={read.programYears}
          runningDefault={renameFrom === 'start' ? 'old' : 'new'}
          save={saveRename}
          onClose={closeRename}
        />
      )}
      <SeasonsSection seasons={seasons} liveId={live?.id ?? null} teamBase={teamBase} />

      {windowOpen === 'start' && preflight?.rollsFrom && (
        <StartSeasonDialog
          orgSlug={orgSlug}
          teamId={teamId}
          teamName={team.name}
          preflight={preflight}
          headCoachName={headCoachName}
          onClose={() => setWindowOpen(null)}
          onRename={() => { setWindowOpen(null); setRenameFrom('start'); }}
          onStarted={async (name, warnings) => {
            // Reload FIRST, the window still busy, so the banner never stands over last season (Stage 13 fix-now 7, F-O4-3).
            await load();
            setWindowOpen(null);
            const started = `The ${name} has started. ${possessive(team.name)} coaches have been told.`;
            // A warning keeps the notice up (a "good" one fades) so a player or a label that did not carry is read, not missed.
            setNotice(warnings.length > 0
              ? { tone: 'bad', text: `${started} ${warnings.join(' ')}` }
              : { tone: 'good', text: started });
          }}
        />
      )}
      {windowOpen === 'close' && preflight && preflight.openSeasons.length > 0 && (
        <CloseSeasonDialog
          orgSlug={orgSlug}
          teamId={teamId}
          teamName={team.name}
          preflight={preflight}
          onClose={() => setWindowOpen(null)}
          onClosed={async name => {
            await load();
            setWindowOpen(null);
            setNotice({ tone: 'good', text: `The ${name} is closed. ${possessive(team.name)} coaches have been told.` });
          }}
        />
      )}
      {windowOpen === 'first' && (
        <FirstSeasonDialog
          orgSlug={orgSlug}
          teamId={teamId}
          teamName={team.name}
          onClose={() => setWindowOpen(null)}
          onStarted={async name => {
            await load();
            setWindowOpen(null);
            setNotice({ tone: 'good', text: `The ${name} has started. Invite ${possessive(team.name)} head coach from Coaches.` });
          }}
        />
      )}
      {windowOpen === 'archive' && (
        <KitDialog
          kind="question"
          title={`Archive ${team.name}?`}
          onClose={() => setWindowOpen(null)}
          busy={busy}
          footer={
            <>
              <button type="button" className="btn btn-outline" onClick={() => setWindowOpen(null)} disabled={busy}>Keep it</button>
              <button type="button" className="btn btn-danger" onClick={() => void setArchived(true)} disabled={busy}>
                {busy ? 'Archiving…' : 'Archive team'}
              </button>
            </>
          }
        >
          <p>{team.name} leaves the club’s team list and frees its place on your plan. Its seasons and history are kept, and you can bring it back.</p>
        </KitDialog>
      )}
      {capRefusal && currentOrg && (
        <TeamCapDialog
          refusal={capRefusal}
          org={currentOrg}
          isOwner={userRole === 'owner'}
          onClose={() => setCapRefusal(null)}
          onMoved={text => { setCapRefusal(null); setNotice({ tone: 'good', text: `${text} You can bring ${team.name} back now.` }); }}
        />
      )}
    </div>
  );
}

/**
 * WITH THE CLUB (Club Tier Stage 3a, Ask 2 — specimen 5): what the team owes the club and whether a
 * request waits, for someone who can open Accounting. It opens the team's account in Accounting. The
 * team's own cash stays the coaches' (D1); its per-team figures are 3b's.
 */
function WithTheClubSection({ money: m, teamName, href }: { money: WithTheClub; teamName: string; href: string | null }) {
  const title = m.outstanding > 0
    ? `${money(m.outstanding)} outstanding${m.nextDue ? ` · next ${money(m.nextDue.amount)} on ${formatStoredDate(m.nextDue.dueDate, { withYear: false })}` : ''}`
    : 'Nothing owed to the club';
  const caption = [
    m.overdue.count > 0 ? `${money(m.overdue.amount)} overdue` : null,
    m.sent.count > 0 ? `${money(m.sent.amount)} sent, waiting for the club to confirm` : null,
    m.requestsWaiting > 0 ? `${pluralize(m.requestsWaiting, 'request')} waiting` : 'no request waiting',
  ].filter(Boolean).join(' · ');
  return (
    <ClubSection id="with-the-club" title="With the club" list>
      <ClubRowList inset label={`${teamName} with the club`}>
        {/* Someone who runs the team's level reads the figure with no way into the account, which moves money (2a). */}
        {href ? <ClubRow as="link" href={href} title={title} caption={caption} chevron />
          : <ClubRow title={title} caption={caption} />}
      </ClubRowList>
    </ClubSection>
  );
}

/** The archived team (specimen 2, second frame): hidden from the lists, history kept, one way back. */
function ArchivedCard({ team, canWrite, busy, limit, onBringBack }: {
  team: RepTeam; canWrite: boolean; busy: boolean; limit: number | null; onBringBack: () => void;
}) {
  return (
    <ClubSection title="Archived team">
      <p className={repKit.lead}>
        {team.name} is hidden from the club’s team list. Its seasons and history are kept.
        {limit != null ? ' Bringing it back uses one of your team places.' : ''}
      </p>
      {canWrite && (
        <button type="button" className="btn btn-outline" onClick={onBringBack} disabled={busy}>
          <RotateCcw size={14} aria-hidden /> {busy ? 'Bringing it back…' : `Bring back ${team.name}`}
        </button>
      )}
    </ClubSection>
  );
}

/** Coaches — a row list; each row opens that person on the team's Coaches page. Same in every season. */
function CoachesSection({ coaches, teamBase }: { coaches: CoachesRead | null; teamBase: string }) {
  const staff = coaches?.staff ?? [];
  const invites = (coaches?.invitations ?? []).filter(i => !i.expired);
  const count = staff.length;
  return (
    <ClubSection id="coaches" title="Coaches" meta={pluralize(count, 'person', 'people')} list>
      <ClubRowList inset label="Coaches">
        {invites.map(i => (
          <ClubRow
            key={i.id}
            as="link"
            href={`${teamBase}/coaches`}
            title={<>{i.email} <RepChip tone="warn">Invited</RepChip></>}
            caption={`${i.kindWord} · invited ${formatStoredDate(i.invitedAt, { withYear: false })}`}
            chevron
          />
        ))}
        {staff.map(s => (
          <ClubRow
            key={s.membershipId}
            as="link"
            href={`${teamBase}/coaches?person=${s.membershipId}`}
            title={s.name || s.email || 'A coach'}
            caption={s.kindWord}
            chevron
          />
        ))}
        {staff.length === 0 && invites.length === 0 && (
          <ClubRow
            as="link"
            href={`${teamBase}/coaches`}
            title="No coaches yet"
            caption="Invite the head coach from the team’s Coaches page."
            chevron
          />
        )}
      </ClubRowList>
    </ClubSection>
  );
}

/** The franchise contract in plain words (plan §4B) — fixed copy, the same on every team page. */
function WhatTheClubSees({ movesMoney }: { movesMoney: boolean }) {
  return (
    <ClubSection title="What the club sees">
      <div className={repKit.split3}>
        <div>
          <h3 className={repKit.splitHead}><Building2 size={14} aria-hidden className={repKit.splitOlive} />Yours to run</h3>
          <ul className={repKit.splitList}>
            <li>The team’s name, level, label and colour</li>
            <li>Its seasons: start, close, reopen</li>
            <li>Its coaches</li>
            <li>Tryout sign-ups</li>
            <li>The documents families sign</li>
            {/* For someone who can't move money, the panel promises nothing they can't do (Stage 2a, drawing note 5). */}
            {movesMoney && <li>Allocations and payment-request decisions</li>}
          </ul>
        </div>
        <div>
          <h3 className={repKit.splitHead}><Book size={14} aria-hidden className={repKit.splitBlue} />The coach’s, and you can read it</h3>
          <ul className={repKit.splitList}>
            <li>The roster</li>
            <li>The schedule and results</li>
            {movesMoney && <li>Payment requests</li>}
            <li>A closed season’s record, roster and staff</li>
            {/* What Club Tier Stage 3b (the team's cash, D1) and Ledger Parity (shared payees, D7) let the club read —
                each line says what it never includes (Ask 4c; the coach's Club tab says the same from their side). */}
            {movesMoney ? (
              <>
                <li>{WHAT_THE_CLUB_SEES_3B.cash}</li>
                <li>{WHAT_THE_CLUB_SEES_3B.sharedPayees}</li>
                <li>{WHAT_THE_CLUB_SEES_3B.familyDues}</li>
              </>
            ) : <li>{LL.owedByTheTeam}</li>}
          </ul>
        </div>
        <div>
          <h3 className={repKit.splitHead}><Lock size={14} aria-hidden className={repKit.splitDim} />The coach’s alone</h3>
          <ul className={repKit.splitList}>
            <li>Attendance</li>
            <li>Lineups</li>
            <li>Awards</li>
            <li>Player development</li>
            <li>Opponents and scouting</li>
            <li>Practice plans</li>
          </ul>
        </div>
      </div>
    </ClubSection>
  );
}

/**
 * Team details — AUTOSAVE (house rule 2026-09-24: an edit saves as you go; creating asks). The word
 * is the transient pill pinned to the window's corner (2026-09-20; moved off the section's foot
 * 2026-09-29), and a held edit says why in it. The group now actually saves (B09); the division
 * is the real home of the coach's "Division is managed by your club admin"; archive lives here,
 * never as a row action.
 */
function TeamDetails({ team, season, cutoffs, ageSetup, groups, orgSlug, canWrite, canArchive, isOwner, onSaved, onArchive, onRename }: {
  team: RepTeam;
  /** The club's age list and labels (Team Structure Stage 1); null when the read had none. */
  ageSetup: TeamAgeSetup | null;
  /** The team's live season (the newest, if two are open): the birth years belong to it. Null = no pair. */
  season: RepProgramYear | null;
  cutoffs: unknown;
  groups: RepTeamGroup[];
  orgSlug: string;
  canWrite: boolean;
  /** Archive stays the owner’s and an admin’s (Stage 2a): a level lead saves details, never archives. */
  canArchive: boolean;
  /** Settings is the owner's alone (owner ruling 2026-10-22): only the owner gets the "Change in Settings" link. */
  isOwner: boolean;
  onSaved: (team: Partial<RepTeam>) => void;
  onArchive: () => void;
  /** The Rename button: the name is changed in its own window now, never as you type. */
  onRename: () => void;
}) {
  const [form, setForm] = useState<Details>(() => detailsOf(team, season));
  const [saved, setSaved] = useState<Details>(() => detailsOf(team, season));
  const sig = detailsSig(form);

  // ── Birth years (Club Tier Stage 4c-2): the pair is the live season's, read against the sport's cut-off ──
  const thisYear = new Date().getFullYear();
  const cutoff = cutoffFor(cutoffs, form.sport);
  const bornCheck = checkBornYears(form.bornFrom, form.bornTo, cutoff, thisYear);
  const bornEdited = bornPartSig(form) !== bornPartSig(saved);
  const savedPair: BornYears = {
    from: saved.bornFrom.trim() ? Number(saved.bornFrom) : null, to: saved.bornTo.trim() ? Number(saved.bornTo) : null,
  };
  // A typed value that can't be saved is HELD with its reason (never saved, never swapped). A stored pair that the club's
  // cut-off made unshowable is held AT REST (C12b): the old years stay in the boxes; nothing was typed, so no "to save it".
  const bornHeld = season
    ? bornEdited ? (bornCheck.ok ? null : bornCheck.held)
      : bornShowable(savedPair, cutoff) ? null : unshowableHeld(cutoff, 'team')
    : null;
  const blocked = form.color.trim() && !HEX.test(form.color.trim()) ? `Use a colour code like ${TEAM_COLOUR_EXAMPLE} to save it.`
    : season && bornEdited && !bornCheck.ok ? bornCheck.held
    : null;

  // The "moved one year later" note: while the pair is the roll's and the season's first game has not started (read now,
  // from the season's own summary). It clears the moment the years are saved.
  const [carried, setCarried] = useState(season?.bornYearsCarried ?? false);
  const [gameStarted, setGameStarted] = useState<boolean | null>(null);
  useEffect(() => {
    if (!season || !season.bornYearsCarried) return;
    let cancelled = false;
    void fetch(`/api/admin/rep-teams/teams/${team.id}/program-years/${season.id}?orgSlug=${encodeURIComponent(orgSlug)}&include=firstGame`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (!cancelled && d?.summary) setGameStarted(Boolean(d.summary.firstGameStarted)); })
      .catch(() => { /* no note rather than a wrong one */ });
    return () => { cancelled = true; };
  }, [season, team.id, orgSlug]);

  const write = useCallback(async (signal: AbortSignal) => {
    const teamPart = teamPartSig(form) !== teamPartSig(saved);
    if (teamPart) {
      const body: Record<string, unknown> = {
        color: form.color.trim(), sport: form.sport,
        description: form.description.trim(),
      };
      // The label likewise: the server refuses one already used in this level and age group, by name.
      if (form.labelId !== saved.labelId) body.labelId = form.labelId || null;
      // The group is sent only when it changed: the server checks a group-limited member's scope on it.
      if (form.groupId !== saved.groupId) body.groupId = form.groupId || null;
      const res = await fetch(`/api/admin/rep-teams/teams/${team.id}?orgSlug=${encodeURIComponent(orgSlug)}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Couldn’t save');
      // The SAVED record moves; the form is never reset, so keystrokes typed during the save stay.
      const next = { ...form };
      setSaved(s => ({ ...s, groupId: next.groupId, labelId: next.labelId, color: next.color, sport: next.sport, description: next.description }));
      onSaved({
        color: next.color.trim() || null, sport: next.sport,
        description: next.description.trim() || null, groupId: next.groupId || null, labelId: next.labelId || null,
        groupName: groups.find(g => g.id === next.groupId)?.name ?? null,
      });
    }
    if (bornEdited && season) {
      const from = form.bornFrom.trim();
      const to = form.bornTo.trim();
      const res = await fetch(`/api/admin/rep-teams/teams/${team.id}/program-years/${season.id}?orgSlug=${encodeURIComponent(orgSlug)}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, signal,
        body: JSON.stringify({ bornFromYear: from ? Number(from) : null, bornToYear: to ? Number(to) : null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Couldn’t save');
      setSaved(s => ({ ...s, bornFrom: from, bornTo: to }));
      setCarried(false); // saving the years clears the carried marker on the server too
    }
  }, [form, saved, season, bornEdited, team.id, orgSlug, groups, onSaved]);

  const { saving, dirty, saveError, touch, handleSave } = useRecordAutosave({
    enabled: canWrite, loading: false, sig, blocked, write, failText: 'Couldn’t save',
  });

  const set = (patch: Partial<Details>) => { setForm(f => ({ ...f, ...patch })); touch(); };

  // Leaving inside the 0.9 s debounce (a rail link, Archive) must not drop an edit: a pending change
  // is sent on the way out, and Archive waits for it (/review — the hook's own retire path does too).
  const pending = useRef({ dirty, handleSave });
  useEffect(() => { pending.current = { dirty, handleSave }; }, [dirty, handleSave]);
  useEffect(() => () => { if (pending.current.dirty) void pending.current.handleSave(); }, []);
  const archive = async () => {
    if (dirty && !(await handleSave())) return;
    onArchive();
  };

  // "That's U11." under the birth years, or the reason there is no age group, in amber — read from the years as typed,
  // once the club's list is checked; never from the name.
  const ageLine = (() => {
    if (!ageSetup?.checked || !season || bornHeld) return null;
    const years = bornCheck.ok ? bornCheck.years : savedPair;
    const r = teamAgeGroup(ageSetup.list, years, season.year, cutoffFor(cutoffs, form.sport));
    return r.group ? { text: TW.thatsAgeGroup(r.group.name), why: false } : { text: `${r.reason}.`, why: true };
  })();

  const sports = OFFERED_SPORT_OPTIONS.some(s => s.id === form.sport)
    ? OFFERED_SPORT_OPTIONS
    : [...OFFERED_SPORT_OPTIONS, { id: form.sport, label: form.sport }];
  const publicHref = `/${orgSlug}/teams/${team.slug}`;
  const sportLabel = sports.find(s => s.id === form.sport)?.label ?? form.sport;

  return (
    <ClubSection id="details" title="Team details">
      <fieldset className={repKit.fieldset} disabled={!canWrite}>
        <div className={repKit.fieldGrid}>
          <div className={ck.field}>
            <span className={ck.label}>Name</span>
            <div className={repKit.fieldRow}>
              <span className={repKit.readonlyValue} style={{ flex: 1, minWidth: 0 }}>{team.name}</span>
              <button type="button" className="btn btn-outline" onClick={onRename}>Rename</button>
            </div>
          </div>
          <label className={ck.field}>
            <span className={ck.label}>{TW.level}</span>
            <select className={ck.select} value={form.groupId} onChange={e => set({ groupId: e.target.value })}>
              {/* A team moves only into a level the member may change (the route asks the one rule): someone who runs their
                  levels has no "No level", and `groups` already lists only their levels. */}
              {canArchive && <option value="">{TW.noLevel}</option>}
              {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </label>
          {/* Team Structure Stage 1: Division is gone on a club team (its age group is read from the birth years below);
              the label is a pick from the club's list, None first. */}
          {(ageSetup?.labels.length ?? 0) > 0 && (
            <label className={ck.field}>
              <span className={ck.label}>{TW.label}</span>
              <select className={ck.select} value={form.labelId} onChange={e => set({ labelId: e.target.value })}>
                <option value="">{TW.none}</option>
                {ageSetup!.labels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </label>
          )}
          {season && (
            <div className={ck.field} role="group" aria-labelledby="born-years-label">
              <span id="born-years-label" className={ck.label}>Birth years for the {seasonPhrase(season.name)}</span>
              <BornYearsBoxes
                from={form.bornFrom}
                to={form.bornTo}
                onFrom={v => set({ bornFrom: v })}
                onTo={v => set({ bornTo: v })}
                cutoff={cutoff}
                held={!!bornHeld}
                describedBy={bornHeld ? 'born-years-held' : undefined}
              />
              {bornHeld ? (
                <BornHeld id="born-years-held">{bornHeld}</BornHeld>
              ) : (() => {
                // Both boxes filled: the sentence would only repeat the figures just above, so it stays away.
                const shown = bornCheck.ok ? bornCheck.years : savedPair;
                return shown.from != null && shown.to != null
                  ? null
                  : <span className={ck.hint}>{bornHint(shown, cutoff)}</span>;
              })()}
              <span className={ck.hint}>
                {cutoffSentence(sportLabel, cutoff)}
                {isOwner && (
                  <>{' '}<Link href={`/${orgSlug}/admin/org/settings`} className={repKit.inlineLink}>Change in Settings</Link></>
                )}
              </span>
              {ageLine && <span className={ageLine.why ? `${ck.hint} ${ts.why}` : ck.hint}>{ageLine.text}</span>}
              {carried && gameStarted === false && (
                <span className={ck.hint}>
                  Moved one year later when the {seasonPhrase(season.name)} started. If this team keeps its players, change it back.
                </span>
              )}
            </div>
          )}
          <label className={ck.field}>
            <span className={ck.label}>Colour</span>
            <span className={repKit.fieldRow}>
              <i className={repKit.colourSwatch} style={{ background: HEX.test(form.color.trim()) ? form.color.trim() : undefined }} aria-hidden />
              <input className={ck.input} value={form.color} maxLength={7} placeholder={TEAM_COLOUR_EXAMPLE} onChange={e => set({ color: e.target.value })} />
            </span>
            <span className={ck.hint}>Shown on the team’s public page.</span>
          </label>
          <label className={ck.field}>
            <span className={ck.label}>Sport</span>
            <select className={ck.select} value={form.sport} onChange={e => set({ sport: e.target.value })}>
              {sports.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
          <div className={ck.field}>
            <span className={ck.label}>Public address</span>
            <span className={repKit.readonlyValue}>{orgSlug}/teams/{team.slug}</span>
            <span className={ck.hint}>
              <a href={publicHref} target="_blank" rel="noopener noreferrer" className={repKit.inlineLink}>
                Open the public page <ExternalLink size={12} aria-hidden />
              </a>
            </span>
          </div>
        </div>
        <label className={ck.field}>
          <span className={ck.label}>Description</span>
          <textarea className={ck.textarea} rows={2} value={form.description} onChange={e => set({ description: e.target.value })} />
        </label>
      </fieldset>
      <div className={repKit.sectionFoot}>
        {canArchive ? (
          <>
            <span>Archiving hides {team.name} from the club’s lists and frees its place on your plan. Its seasons and history are kept.</span>
            <button type="button" className="btn btn-danger" onClick={() => void archive()} disabled={saving}>Archive team</button>
          </>
        ) : canWrite ? null : (
          <span>Only the club’s owner and admins change a team’s details.</span>
        )}
      </div>
      {canWrite && <SavePill saving={saving} dirty={dirty} error={saveError || null} held={blocked} onRetry={() => void handleSave()} />}
    </ClubSection>
  );
}

/** Seasons — Live or Closed; a closed season opens its record; the live one is this page. */
function SeasonsSection({ seasons, liveId, teamBase }: { seasons: TeamSeason[]; liveId: string | null; teamBase: string }) {
  if (seasons.length === 0) return null;
  return (
    <ClubSection id="seasons" title="Seasons" meta={pluralize(seasons.length, 'season')} list>
      <ClubRowList inset label="Seasons">
        {seasons.map(s => {
          const caption = [
            s.recordText ?? (s.isLive ? 'No games yet' : null),
            pluralize(s.rosterCount, 'player'),
            s.headCoaches.map(h => h.name).filter(Boolean).join(', ') || null,
          ].filter(Boolean).join(' · ');
          const chip = s.isLive ? <RepChip tone="good">Live</RepChip> : <RepChip>Closed</RepChip>;
          return s.isLive && s.id === liveId ? (
            <ClubRow key={s.id} title={<>{s.name} {chip}</>} caption={caption} />
          ) : s.isLive ? (
            // A second open season (the old Add Program Year could make one): no record page to open.
            <ClubRow key={s.id} title={<>{s.name} {chip}</>} caption={caption} />
          ) : (
            <ClubRow key={s.id} as="link" href={`${teamBase}/history/${s.id}`} title={<>{s.name} {chip}</>} caption={caption} chevron />
          );
        })}
      </ClubRowList>
    </ClubSection>
  );
}
