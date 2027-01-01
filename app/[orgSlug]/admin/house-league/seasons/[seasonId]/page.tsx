'use client';
/**
 * A HOUSE-LEAGUE SEASON'S OWN PAGE — its Overview (Club Tier Stage 9a, Part 4; owner 9a·4, 9a·6, Q16, S1·b; frames B, C, D;
 * words HOUSE_LEAGUE_STAGE9A_COPY.md §3–§5).
 *
 *   the header — the season's name, dates · sport, what is happening (the pill), View season page;
 *   one next step — a getting-ready season leads with its checklist and "Open registration" (absent until the three steps
 *     are done); a closed one with "Start season"; Close / Reopen registration sit on the Registration block;
 *   the figures band — Players · To review · Waitlist · Teams, one joined band (the money figure is 9b-2's, not built);
 *   Divisions — Born in · Players · Price · Early bird; "+ Add age groups" asks in its window, a division's pencil flips
 *     its whole record in place (9b-1, Part 2; the checklist's five lines are lib/house-league-season.ts seasonChecklist,
 *     the same function the server refuses Open registration with);
 *   Season and Registration — each reads first and edits whole;
 *   the rare door — Complete (and on a finished season Reopen) ends the body, a sentence and a link. A shell that
 *   has not opened registration and has nothing real attached ends with "Delete the season…" instead (owner 2026-10-25).
 * EVERY STATUS CHANGE ASKS (SeasonStatusWindow). A finished season (completed, or archived before Archive was retired in
 * 9f·4 — it reads exactly as a completed one) reads in place, every write
 * control absent, through the one gate (Q16): `houseLeagueAccess(…, season)` says `run: false` and the page renders from
 * it. The registrar reads it all with no pencils and no doors (frame C).
 */
import { useCallback, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Check, ExternalLink, ImageIcon, Minus } from 'lucide-react';
import ShareKitWindow from '@/components/shared/ShareKitWindow';
import { SHARE_KIT_WORDS as KIT } from '@/lib/share-kit';
import { useOrg } from '@/lib/org-context';
import { hasOrgVenueLibrary } from '@/lib/plan-features';
import { friendRequestsOn } from '@/lib/league-friends';
import { Callout, ClubSection, EmptyCard, LoadFailed, PageLoading, RepChip, repKit, useDeferredLoad } from '@/components/admin/kit/club/RepKit';
import { NotYours } from '@/components/admin/kit/club/NotYours';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import SeasonStatusWindow from '@/components/admin/kit/club/league/SeasonStatusWindow';
import SchedulesBlock from '@/components/admin/kit/club/league/SchedulesBlock';
import type { DivisionScheduleSummary } from '@/lib/league-team-facts';
import DeleteSeasonWindow from '@/components/admin/kit/club/league/DeleteSeasonWindow';
import DivisionsBlock, { type SeasonDivision } from '@/components/admin/kit/club/league/DivisionsBlock';
import AddAgeGroupsWindow from '@/components/admin/kit/club/league/AddAgeGroupsWindow';
import { RegistrationBlock, SeasonBlock } from '@/components/admin/kit/club/league/SeasonRecordBlocks';
import s from '@/components/admin/kit/club/league/LeagueSeason.module.css';
import { announceSeasonsChanged, useHouseLeagueAccess } from '@/components/admin/kit/useHouseLeagueSeasons';
import TellFamiliesCard from '@/components/admin/kit/club/league/TellFamiliesCard';
import type { TellFamilies } from '@/lib/league-tell-families';
import LeagueMorning from '@/components/admin/kit/club/league/LeagueMorning';
import { checklistFoot, checklistLeft, isPastItsEnd, seasonChecklist, seasonDates } from '@/lib/house-league-season';
import { registrationState } from '@/lib/league-registration-state';
import { seasonCharges } from '@/lib/league-price';
import { DELETE_DOOR, START_DOOR, movesFrom, rareDoor, type StatusMove } from '@/lib/house-league-status-words';
import { START_FROM_WORDS as SF, markedLines, readStartedFrom, startedLine } from '@/lib/house-league-start-from';
import type { FormFacts } from '@/lib/club-form';
import { isFinishedLeagueSeason } from '@/lib/house-league-access';
import CreateLeagueSeasonDialog from '@/components/admin/kit/club/CreateLeagueSeasonDialog';
import { JAN_1, type Cutoff } from '@/lib/born-years';
import { sportLabel } from '@/lib/sports';
import { pluralize } from '@/lib/utils';
import type { LeagueSeason } from '@/lib/types';
import Link from 'next/link';
import AskForTime from '@/components/admin/kit/club/league/time/AskForTime';
import { formatLeagueMoney, type SeasonMoney } from '@/lib/league-money';
import { TILE_WORDS } from '@/lib/house-league-money-words';

interface SeasonDetail {
  /** Board Ready Stage 4: the season as read, with what its sign-up form holds folded in, so the checklist's waiver step and
   *  its "From {season}" mark follow the form (the waiver became one of its documents). */
  season: LeagueSeason & { formDocuments?: number | null; formPrint?: string | null };
  /** A shell the season may still be deleted from: not yet open, nothing real attached (decided by the server). */
  deletable?: boolean;
  /** A finished season's Reopen facts (9f-1): the newer seasons it leaves alone, and the free plan's holder that blocks it. */
  reopen?: { newer: string[] };
  birthdayCutoff?: Cutoff;
  divisions: SeasonDivision[];
  summary: {
    activeRegistrationCount: number;
    waitlistCount: number;
    pendingReviewCount: number;
    /** When the longest-waiting registration came in (null when none waits) — the league roles' "oldest Oct 25". */
    oldestPendingAt?: string | null;
    unplacedCount: number;
    unpaidFeeCount: number;
  };
  /** The season's money band (9b-2, lib/league-money.ts seasonMoney): the Owed · Still owing tiles. */
  money?: SeasonMoney;
  /** Has the club given this season any of its time (9f-2 mk.noTime), and has any of it been divided into a division's
   *  games or practices (Stage 13 fix-now 4)? Null where the club's schedule does not exist. */
  clubTime?: { given: boolean; divided: boolean; askedAt?: string | null } | null;
  /** The Schedules table's rows by division (Scheduling end to end Stage 2); absent while getting ready, null on a failed read. */
  schedules?: Record<string, DivisionScheduleSummary> | null;
  /** Board Ready Stage 4: what the season's sign-up form holds (null when it didn't read). */
  form?: FormFacts | null;
  /** Scheduling end to end Stage 6 (S6·12): the season's own time the Complete window says it ends (absent: none). */
  ownTimeEnds?: { venueName: string; practices: number }[];
  /** Club seats Session 4C: "Tell families it's open", present only while registration is open. */
  tellFamilies?: TellFamilies;
}

export default function SeasonOverviewPage() {
  const { currentOrg, loading: orgLoading } = useOrg();
  const { seasonId } = useParams<{ seasonId: string }>();
  const orgSlug = currentOrg?.slug ?? '';
  const router = useRouter();

  const [detail, setDetail] = useState<SeasonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState<'missing' | 'error' | null>(null);
  const [move, setMove] = useState<StatusMove | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [adding, setAdding] = useState(false);
  const [openRegistration, setOpenRegistration] = useState(0);
  const [startingNext, setStartingNext] = useState(false);
  const [kitOpen, setKitOpen] = useState(false);

  const access = useHouseLeagueAccess(detail?.season ?? null);

  const load = useCallback(async () => {
    if (!orgSlug || !seasonId) return;
    try {
      // `schedules=1`: the Overview alone asks for the Schedules table's rows (every other season tab reads this too).
      const res = await fetch(`/api/admin/house-league/seasons/${seasonId}?orgSlug=${encodeURIComponent(orgSlug)}&schedules=1`);
      const data = await res.json().catch(() => ({}));
      if (res.status === 404) { setFailed('missing'); return; }
      if (!res.ok) throw new Error(data.error ?? 'load failed');
      setFailed(null);
      const form = (data.form ?? null) as FormFacts | null;
      setDetail({ ...data, season: { ...data.season, formDocuments: form ? form.documents.length : null, formPrint: form?.print ?? null } });
    } catch {
      setFailed('error');
    } finally {
      setLoading(false);
    }
  }, [orgSlug, seasonId]);
  useDeferredLoad(!!currentOrg && !!seasonId, load);

  // A change here re-reads the page AND the season frame (the rail's pill, the phone header's).
  const changed = useCallback(() => { void load(); announceSeasonsChanged(); }, [load]);

  const season = detail?.season;
  // ⚖ The season's frame names the season (Club Tier Stage 13i, A4: "← Seasons", its name and switch, the status pill),
  // so the Overview tab keeps only its own action, View season page — on the dates line, not a row of its own.
  // Club Website Stage 9, Session 9C (drawing tab 3): "Poster and picture" beside it, exactly its button — outline, an icon,
  // icon-only on a phone, absent while the season is a draft — for whoever can change the season.
  // While "Tell families it's open" shows, its rows hold both, and they step aside here (Club seats Stage 4, ruling 10).
  const tell = detail?.tellFamilies;
  const seasonPage = season && season.status !== 'draft' && orgSlug && !tell ? (
    <span className={s.subActions}>
      <a
        href={`/${orgSlug}/league/${season.slug}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`btn btn-outline ${ck.iconOnlyPhone}`}
        aria-label="View season page"
      >
        <ExternalLink size={14} aria-hidden /><span className={ck.btnWord}>View season page</span>
      </a>
      {access?.run ? (
        <button
          type="button"
          className={`btn btn-outline ${ck.iconOnlyPhone}`}
          aria-label={KIT.button}
          onClick={() => setKitOpen(true)}
        >
          <ImageIcon size={14} aria-hidden /><span className={ck.btnWord}>{KIT.button}</span>
        </button>
      ) : null}
    </span>
  ) : null;

  if (orgLoading || loading) return <PageLoading label="Loading the season…" />;
  if (access && !access.read) {
    return <NotYours page="houseLeague" />;
  }
  if (failed === 'missing') return <div className={repKit.page}><EmptyCard title="We couldn’t find this season." /></div>;
  if (failed || !detail || !season) {
    return <div className={repKit.page}><LoadFailed title="We couldn’t load the season." onRetry={() => { setLoading(true); void load(); }} /></div>;
  }

  const { divisions, summary } = detail;
  const canRun = !!access?.run;
  const canMove = !!access?.changeStatus;
  const cutoff = detail.birthdayCutoff ?? JAN_1;
  const sport = sportLabel(season.sport);
  const dates = seasonDates(season);
  const spotCount = divisions.length > 0 && divisions.every(d => d.capacity != null && d.capacity > 0)
    ? divisions.reduce((n, d) => n + (d.capacity ?? 0), 0) : null;
  const form = detail.form ?? null;
  const steps = seasonChecklist(season, divisions);
  const foot = checklistFoot(steps);
  const charges = seasonCharges(divisions, season);
  // The checklist's "Set dates" / "Add instructions" open the Registration block where the answer is typed.
  const editRegistration = () => {
    setOpenRegistration(n => n + 1);
    document.getElementById('registration-block')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const stepDoor: Record<string, { label: string; onClick: () => void } | undefined> = {
    ageGroups: { label: 'Add age groups', onClick: () => setAdding(true) },
    dates: { label: 'Set dates', onClick: editRegistration },
    pay: { label: 'Add instructions', onClick: editRegistration },
  };
  // The dates run the form (9b-1 Part 4): a season its close date closed offers Start season and Reopen until….
  const regState = registrationState(season);
  const moves = movesFrom(season.status, regState);
  const facts = {
    seasonName: season.name,
    seasonStartDate: season.seasonStartDate,
    seasonEndDate: season.seasonEndDate,
    registrationOpenAt: season.registrationOpenAt,
    registrationCloseAt: season.registrationCloseAt,
    autoApproveUnderCapacity: season.autoApproveUnderCapacity,
    pendingReviewCount: summary.pendingReviewCount,
    waitlistCount: summary.waitlistCount,
    unpaidFeeCount: summary.unpaidFeeCount,
    reopen: detail.reopen,
    friendRequests: friendRequestsOn(currentOrg?.planId, season.friendRequestsMax),
    formRemoves: !!detail.form?.removesOnClock,
    ownTimeEnds: detail.ownTimeEnds,
  };
  const teams = divisions.reduce((n, d) => n + d.teamCount, 0);

  // Close / Reopen registration sit on the Registration block (9a·4); the others are the next step or the rare door.
  const regDoor = canMove && (moves.includes('close') || moves.includes('reopenRegistration')) ? (
    <button type="button" className="btn btn-outline" onClick={() => setMove(moves.includes('close') ? 'close' : 'reopenRegistration')}>
      {moves.includes('close') ? 'Close registration' : 'Reopen until…'}
    </button>
  ) : undefined;
  const pastItsEnd = canMove && moves.includes('complete') && isPastItsEnd(season);
  // Once Complete has its own Next step card above, the door at the end of the page would only repeat it.
  const rare = canMove ? (['complete', 'reopen'] as const).filter(m => moves.includes(m) && !(m === 'complete' && pastItsEnd)) : [];
  // Start next season (9f-2, 9f·8): every season but a getting-ready one, for whoever moves a season. It sits after Complete
  // and before Reopen (copy §12).
  const startDoor = canMove && season.status !== 'draft' && !!currentOrg;
  // A season started from another (mig 432): its line and marks while it is getting ready, for the people who run it.
  const startedFrom = season.status === 'draft' && canRun ? readStartedFrom(season.startedFrom) : null;
  const marks = startedFrom ? markedLines(startedFrom, season, divisions) : new Set<string>();
  const markFor = (key: string) => {
    if (!startedFrom || !marks.has(key)) return null;
    // Every highlight opens something: "Moved 52 weeks" opens the registration dates; "From …" opens the season it came from.
    if (key === 'dates') {
      return startedFrom.shiftDays == null ? null
        : <button type="button" className={s.stepMark} onClick={editRegistration}><RepChip>{SF.markMoved(startedFrom.shiftDays)}</RepChip></button>;
    }
    return <Link href={`/${orgSlug}/admin/house-league/seasons/${startedFrom.sourceId}`} className={s.stepMark}><RepChip>{SF.markFrom(startedFrom.sourceName)}</RepChip></Link>;
  };
  // The club's time (copy §11 mk.noTime; Stage 13 fix-now 4, F-O3-7), for the people who run a live season — who are the
  // people who divide it (House league's time saves on `run`). Three states: none given (where the club's schedule exists,
  // placing a game anywhere is exactly the owner's and the admin's, the people who give time; a league admin is told to
  // ask, never sent to Schedules, which they can't open); given but not divided (the door to House league's time);
  // divided (no line).
  const clubTime = canRun && !isFinishedLeagueSeason(season) ? detail.clubTime ?? null : null;
  const showNoTime = !!clubTime && !clubTime.given;
  const showUndivided = !!clubTime && clubTime.given && !clubTime.divided;

  // The league admin's and the registrar's own This morning (Stage 13b, A3; F-NAV-6): what waits for THEM in this season, above
  // the season's band. Nobody else gets it (the owner and the admin have the club's), and a getting-ready or finished season has none.
  // (The block reads the person's role itself: this page decides its controls through the access gate, never a role list.)
  const morningInput = {
    seasonStatus: season.status, seasonId: season.id, summary, divisions, base: `/${orgSlug}/admin`,
    money: charges && detail.money && access?.readMoney ? { owing: detail.money.owing, owingPlayers: detail.money.owingPlayers } : null,
  };
  // Schedules (Scheduling end to end Stage 2): hidden while getting ready; first, under the figures, once registration has
  // closed or a division's schedule is published.
  const schedules = season.status !== 'draft' && orgSlug
    ? <SchedulesBlock seasonId={season.id} orgSlug={orgSlug} divisions={divisions} summary={detail.schedules ?? null}
        finished={isFinishedLeagueSeason(season)} onRetry={() => void load()} /> : null;
  // Registration has closed: by its status, or by its close date passing while the status still says open.
  // A published division counts too: families are reading it. A failed summary read can't say, so registration alone decides.
  const anyPublished = Object.values(detail.schedules ?? {}).some(r => r.publishing);
  const schedulesFirst = season.status !== 'draft'
    && (season.status !== 'registration_open' || regState === 'closedByDate' || anyPublished);

  return (
    <div className={repKit.page}>
      <p className={s.sub}>
        <span>{[dates ?? 'Dates not set', sport].join(' · ')}</span>
        {seasonPage}
      </p>
      {kitOpen && (
        <ShareKitWindow
          api={`/api/admin/house-league/seasons/${season.id}/share-kit?orgSlug=${encodeURIComponent(orgSlug)}`}
          onClose={() => setKitOpen(false)}
        />
      )}
      {startedFrom && (
        <p className={s.startedLine}>
          <span className={s.deskOnly}>{startedLine(startedFrom, false)}</span>
          <span className={s.phoneOnly}>{startedLine(startedFrom, true)}</span>
        </p>
      )}

      {tell && (
        <TellFamiliesCard
          tell={tell} seasonName={season.name} pageHref={`/${orgSlug}/league/${season.slug}`} orgSlug={orgSlug}
          canPoster={canRun} onPoster={() => setKitOpen(true)} onChanged={() => void load()}
        />
      )}

      {/* The next step: a getting-ready season's checklist, with Open registration once it is done (9a·4). */}
      {season.status === 'draft' && (
        <ClubSection
          title="Before you open registration"
          actions={canMove && checklistLeft(steps).length === 0
            ? <button type="button" className="btn btn-lime" onClick={() => setMove('open')}>Open registration</button>
            : undefined}
        >
          <ul className={s.checklist}>
            {steps.map(st => {
              const door = canRun && !st.done ? stepDoor[st.key] : undefined;
              return (
                <li key={st.key} className={`${s.step}${st.done ? '' : ` ${s.stepOpen}`}`}>
                  <span
                    className={`${s.tick}${st.done ? ` ${s.tickDone}` : ''}${!st.done && st.optional ? ` ${s.tickOptional}` : ''}`}
                    role="img"
                    aria-label={st.done ? 'Done' : st.optional ? 'Optional' : 'Not done'}
                  >
                    {st.done ? <Check size={13} aria-hidden /> : st.optional ? <Minus size={13} aria-hidden /> : null}
                  </span>
                  <span className={s.stepText}>
                    <span className={s.stepTitle}>{st.title}</span>
                    <span className={s.stepLine}>
                      {st.line}
                      {/* mk.ageLine (desk only): the birth years that moved, while the line is as it arrived. */}
                      {st.key === 'ageGroups' && startedFrom && marks.has('ageGroups') && startedFrom.bornShift > 0 && (
                        <span className={s.deskOnly}> · {SF.ageLineMoved(startedFrom.bornShift)}</span>
                      )}
                    </span>
                  </span>
                  {markFor(st.key)}
                  {door && <button type="button" className="btn btn-outline" onClick={door.onClick}>{door.label}</button>}
                </li>
              );
            })}
          </ul>
          {foot && <p className={s.emptyLine}>{foot}</p>}
        </ClubSection>
      )}
      {/* Stage 13d (A3, A6; drawing tab 3 note 1, tab 7 note 1): the league admin's "Ask for time" replaces "Ask an owner or an
          admin…", on a live or getting-ready season — beside the sentence on a desk, full width under it on a phone (never
          hidden with the second sentence). An owner or an admin gives time, so they keep their sentence and no button. */}
      {/* Owner 2026-11-27: a notice, not a loose line — the kit's callout (white card, coloured edge), its button at the card's
          right end level with the words and under them on a phone (§294). Both lines (owner's give, league admin's ask) alike. */}
      {showNoTime && (
        !access?.askForTime
          // Scheduling end to end Stage 6 (ruling 12, S6·9): the owner's door opens the season's own House league's time on
          // its short form ("Give house league time"), on a phone too — no longer New schedule in Schedules.
          ? <Callout role="note" action={<Link href={`/${orgSlug}/admin/house-league/seasons/${seasonId}/schedule?time=1&add=1`} className="btn btn-outline btn-sm">{SF.giveTimeDoor}</Link>}>{SF.noTimeOwner}</Callout>
          : <Callout role="note" action={<AskForTime
              /* org-slug-ok: the control adds `orgQuery` to its one call */
              api={`/api/admin/house-league/seasons/${seasonId}`} orgQuery={`?orgSlug=${encodeURIComponent(orgSlug)}`}
              askedAt={clubTime?.askedAt ?? null} />}>{SF.noTime}</Callout>
      )}
      {showUndivided && (
        <Callout role="note" action={<Link href={`/${orgSlug}/admin/house-league/seasons/${seasonId}/schedule?time=1`} className={ck.link}>{SF.timeNotDividedDoor}</Link>}>
          {SF.timeNotDivided}
        </Callout>
      )}
      {moves.includes('start') && canMove && (
        <ClubSection
          title="Next step"
          actions={<button type="button" className="btn btn-lime" onClick={() => setMove('start')}>Start season</button>}
        >
          <p className={s.emptyLine}>Registration is closed. Start the season when its teams and schedule are ready.</p>
        </ClubSection>
      )}

      {/* A season past its last day: completing it IS the next step, so it sits up here with the others, not down in the rare door. */}
      {pastItsEnd && (
        <ClubSection
          title="Next step"
          actions={<button type="button" className="btn btn-lime" onClick={() => setMove('complete')}>Complete the season</button>}
        >
          <p className={s.emptyLine}>{rareDoor('complete', season).sentence} Complete it when the games are done. It moves to Past seasons, and nobody is emailed.</p>
        </ClubSection>
      )}

      <LeagueMorning input={morningInput} />

      {season.status !== 'draft' && (
        <div className={s.band} role="group" aria-label="This season">
          <div className={s.tile}>
            <span className={s.tileLabel}>Players</span>
            <span className={s.tileValue}>{summary.activeRegistrationCount}</span>
            {spotCount != null && <span className={s.tileHint}>of {pluralize(spotCount, 'spot')}</span>}
          </div>
          <div className={s.tile}>
            <span className={s.tileLabel}>To review</span>
            <span className={`${s.tileValue}${summary.pendingReviewCount ? ` ${s.amber}` : ''}`}>{summary.pendingReviewCount}</span>
            <span className={s.tileHint}>Registrations</span>
          </div>
          <div className={s.tile}>
            <span className={s.tileLabel}>Waitlist</span>
            <span className={s.tileValue}>{summary.waitlistCount}</span>
          </div>
          <div className={s.tile}>
            <span className={s.tileLabel}>Teams</span>
            <span className={s.tileValue}>{teams}</span>
            {summary.unplacedCount > 0 && <span className={s.tileHint}>{pluralize(summary.unplacedCount, 'player')} unplaced</span>}
          </div>
          {/* The two money tiles 9b-1 left out (copy §11): each opens the Money page; absent on a free season. */}
          {charges && detail.money && access?.readMoney && (
            <>
              <Link
                href={`/${orgSlug}/admin/house-league/seasons/${season.id}/money`}
                className={`${s.tile} ${s.tileLink}`}
                aria-label={TILE_WORDS.aria(TILE_WORDS.owed, formatLeagueMoney(detail.money.owed), detail.money.owedPlayers)}
              >
                <span className={s.tileLabel}>{TILE_WORDS.owed}</span>
                <span className={s.tileValue}>{formatLeagueMoney(detail.money.owed)}</span>
                <span className={s.tileHint}>{pluralize(detail.money.owedPlayers, 'player')}</span>
              </Link>
              <Link
                // 13e: the Still owing figure opens Money on Still owing (its own address), as This morning's tile does.
                href={`/${orgSlug}/admin/house-league/seasons/${season.id}/money?tab=owing`}
                className={`${s.tile} ${s.tileLink}`}
                aria-label={TILE_WORDS.aria(TILE_WORDS.owing, formatLeagueMoney(detail.money.owing), detail.money.owingPlayers)}
              >
                <span className={s.tileLabel}>{TILE_WORDS.owing}</span>
                <span className={`${s.tileValue}${detail.money.owing > 0 ? ` ${s.amber}` : ''}`}>{formatLeagueMoney(detail.money.owing)}</span>
                <span className={s.tileHint}>{pluralize(detail.money.owingPlayers, 'player')}</span>
              </Link>
            </>
          )}
        </div>
      )}

      {/* ⚖ SCHEDULES (Scheduling end to end Stage 2, ruling 9; S2·8 as amended by the owner 2026-11-27): every division's
          schedule. Hidden while the season is getting ready; under Divisions while registration is open and every schedule
          is still a draft; straight under the figures from the day registration closes (the weeks the schedules are built)
          or from the first published division (families are reading it), whichever comes first. Saved drafts alone don't
          move it, so early planning doesn't push the sign-up settings down. */}
      {schedulesFirst && schedules}

      {/* The season, then how it takes registrations, then the divisions inside it — the order a coach sets it up. */}
      <SeasonBlock season={season} canEdit={canRun} orgSlug={orgSlug} onSaved={changed} />
      <RegistrationBlock season={season} canEdit={canRun} orgSlug={orgSlug} onSaved={changed} door={regDoor} charges={charges} openSignal={openRegistration} friendsPlan={hasOrgVenueLibrary(currentOrg?.planId)}
        form={form} formHref={`/${orgSlug}/admin/house-league/seasons/${season.id}/form`} />

      <DivisionsBlock
        season={season}
        divisions={divisions}
        cutoff={cutoff}
        canEdit={canRun}
        orgSlug={orgSlug}
        onChanged={changed}
        onAdd={() => setAdding(true)}
      />
      {!schedulesFirst && schedules}

      {/* The rare doors end the body (a sentence and a link that asks), never a pinned row. */}
      {/* In order: Complete, Start next season, Reopen (copy §12: Start next season comes before Reopen). */}
      {[
        ...(rare.includes('complete') ? [{ key: 'complete', ...rareDoor('complete', season), open: () => setMove('complete') }] : []),
        ...(startDoor ? [{ key: 'start', ...START_DOOR, open: () => setStartingNext(true) }] : []),
        ...(rare.includes('reopen') ? [{ key: 'reopen', ...rareDoor('reopen', season), open: () => setMove('reopen') }] : []),
      ].map(door => (
        <p key={door.key} className={s.rareDoor}>
          {door.sentence}{' '}
          <button type="button" className={repKit.inlineLink} onClick={door.open}>{door.link}</button>
        </p>
      ))}

      {canRun && detail.deletable && (
        <p className={s.rareDoor}>
          {DELETE_DOOR.sentence}{' '}
          <button type="button" className={repKit.inlineLink} onClick={() => setDeleting(true)}>{DELETE_DOOR.link}</button>
        </p>
      )}

      {deleting && (
        <DeleteSeasonWindow
          seasonId={season.id}
          seasonName={season.name}
          orgSlug={orgSlug}
          onClose={() => setDeleting(false)}
          // ⚠ Leave with the window STILL OPEN (KitDialog's header): the page unmounts and takes it along.
          onDeleted={() => { announceSeasonsChanged(); router.push(`/${orgSlug}/admin/house-league`); }}
        />
      )}
      {move && (
        <SeasonStatusWindow
          move={move}
          seasonId={season.id}
          orgSlug={orgSlug}
          facts={facts}
          status={season.status}
          onClose={() => setMove(null)}
          onDone={() => { setMove(null); changed(); }}
        />
      )}
      {adding && canRun && (
        <AddAgeGroupsWindow
          orgSlug={orgSlug}
          seasonId={season.id}
          seasonName={season.name}
          sport={sport}
          cutoff={cutoff}
          hasEarlyDate={!!season.earlyBirdUntil}
          existing={divisions.map(d => ({ name: d.name, born: { from: d.bornFromYear, to: d.bornToYear } }))}
          // Size and price start from the season: the last division's size, the season's price or the last division's.
          defaultSize={divisions.length ? divisions[divisions.length - 1].capacity : null}
          defaultPrice={season.registrationFee ?? (divisions.length ? divisions[divisions.length - 1].price : null)}
          onClose={() => setAdding(false)}
          onAdded={() => { setAdding(false); changed(); }}
        />
      )}
      {startingNext && (
        <CreateLeagueSeasonDialog
          orgSlug={orgSlug}
          startFromId={season.id}
          onClose={() => setStartingNext(false)}
          // ⚠ Navigate with the window STILL OPEN (the house-league home's reason): the page unmounts and takes it along.
          onCreated={made => { announceSeasonsChanged(); router.push(`/${orgSlug}/admin/house-league/seasons/${made.id}`); }}
        />
      )}
    </div>
  );
}
