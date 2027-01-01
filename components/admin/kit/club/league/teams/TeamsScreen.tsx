'use client';
/**
 * A HOUSE-LEAGUE SEASON'S TEAMS & DRAFT, ON THE CLUB KIT (Club Tier Stage 9c, Part 3; copy HOUSE_LEAGUE_STAGE9C_COPY.md
 * §1-8; drawings HOUSE_LEAGUE_STAGE9C_DRAWINGS.html a-i). The 1,074-line old-look page, with its Draft mode and Randomize
 * (both retired, 9c·5), rebuilt once:
 *
 *   the head      — none of its own (13i): the season's frame names the page; a sub line counts what is published;
 *   the divisions — a picker (13i; the old tabs' accepted count is not shown there); 9c·6: each division is drafted and published on its own;
 *   the division  — its state pill (click: what is left), Run the draft / Draft again / Publish teams (absent until they
 *                   can be pressed), Tools ⋯ (Export; Take all players off teams, before publishing);
 *   the steps     — Teams · Ratings · Draft · Publish, each a line that says where it stands;
 *   the board     — Not on a team and the team cards (TeamsBoard); a phone has a list and a team's view;
 *   the windows   — Rate · the draft · a team and its coaches · Create teams · Publish · Move to… and, after publishing, Review and email.
 *
 * WHO MAY (the one gate): `run` drags, moves, locks, drafts, publishes and edits teams; `seeRatings` / `rate` are the
 * runners' alone (9c·2a): the registrar reads the board with no rating, average, lock, "Moved by you" or button (copy §13).
 */
import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Check, ChevronUp, MoreHorizontal, Plus } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import BestOnAComputer from '@/components/shared/BestOnAComputer';
import { useHouseLeagueAccess, useSeasonAccess } from '@/components/admin/kit/useHouseLeagueSeasons';
import ck from '../../ClubKit.module.css';
import { Callout, EmptyCard, LoadFailed, PageLoading, repKit, useDeferredLoad, useLatestRead } from '../../RepKit';
import { NotYours } from '../../NotYours';
import { moneyFetch } from '../../money/MoneyKit';
import DivisionPicker from '@/components/admin/tournament/DivisionPicker';
import tb from '@/components/admin/tournament/AdminToolbar.module.css';
import { CoachToolbarMenu, CoachToolbarMenuItem } from '@/components/coaches/CoachToolbarMenu';
import { dayOf } from './api';
import { divisionState, stateWords } from '@/lib/house-league-teams-words';
import { TEAMS_WORDS as W } from '@/lib/house-league-teams-screen-words';
import ConfirmWindow from '../registrations/ConfirmWindow';
import { send, teamsRoutes, type BoardPlayer, type BoardRead } from './api';
import { draftRefusal } from '@/lib/house-league-teams-words';
import TeamsBoard, { type PlayerMenuItem } from './TeamsBoard';
import RateWindow from './RateWindow';
import DraftWindow from './DraftWindow';
import TeamWindow, { CreateTeamsWindow } from './TeamWindow';
import PublishWindow, { type PublishOutcome } from './PublishWindow';
import { MoveSheet } from './MoveWindow';
import TeamChangesBanner from './TeamChangesBanner';
import TeamChangesWindow, { type TellResult } from './TeamChangesWindow';
import { TC_BANNER, TC_PICKER, TC_PILL, TC_SKIP } from '@/lib/house-league-team-changes-words';
import { formatTime } from '@/lib/utils';
import { utcToZonedInputs } from '@/lib/timezone';
import { exportTeamsXlsx } from './teamsExport';
import KeepApartWindow from './KeepApartWindow';
import css from './Teams.module.css';
import PageNotice, { saidDone, saidFailed, useNotice } from '@/components/shared/PageNotice';

type Act =
  | { kind: 'rate' }
  | { kind: 'draft'; again: boolean }
  | { kind: 'publish' }
  | { kind: 'create' }
  | { kind: 'team'; teamId: string; how?: 'edit' | 'coach' | 'delete' }
  | { kind: 'move'; playerId: string }
  | { kind: 'apart'; playerId: string }
  | { kind: 'tell' }
  | { kind: 'skipAll' }
  | { kind: 'clear' };

interface SeasonLite { id: string; name: string; status: string }

type StepKey = 'teams' | 'ratings' | 'draft' | 'publish';

/**
 * A12: a closed steps drawer stays closed for this person on this division until they open it again — browser storage,
 * one key a division. Every read and write is wrapped: a private window, blocked storage or a thrown accessor means the
 * drawer is open, which loses nothing.
 */
const stepsKey = (divisionId: string) => `fieldlogic:teams-steps-closed:${divisionId}`;
function readStepsClosed(divisionId: string): boolean {
  try { return typeof window !== 'undefined' && window.localStorage.getItem(stepsKey(divisionId)) === '1'; } catch { return false; }
}
function writeStepsClosed(divisionId: string, closed: boolean) {
  try {
    if (closed) window.localStorage.setItem(stepsKey(divisionId), '1');
    else window.localStorage.removeItem(stepsKey(divisionId));
  } catch { /* the drawer still folds for this visit */ }
}

export default function TeamsScreen() {
  const { currentOrg, loading: orgLoading } = useOrg();
  const { seasonId } = useParams<{ seasonId: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const isPhone = useIsPhone();
  const orgSlug = currentOrg?.slug ?? '';
  const orgQuery = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
  const routes = useMemo(() => teamsRoutes(seasonId, orgQuery), [seasonId, orgQuery]);
  const base = `/${orgSlug}/admin/house-league/seasons/${seasonId}`;
  const asked = search.get('d');

  const [season, setSeason] = useState<SeasonLite | null>(null);
  const [read, setRead] = useState<BoardRead | null>(null);
  const [ratings, setRatings] = useState<Map<string, number>>(new Map());
  const [failed, setFailed] = useState(false);
  const [act, setAct] = useState<Act | null>(null);
  const [notice, setNotice] = useNotice();
  const [whyOpen, setWhyOpen] = useState(false);
  const [lastPublish, setLastPublish] = useState<PublishOutcome | null>(null);
  const [resending, setResending] = useState(false);
  // Families together (A7): on by default, and the last choice holds for the visit so Draft again honours it.
  const [together, setTogether] = useState(true);
  // Friends together (Board Ready Stage 1 Part 3, A9): the same — on by default, held for the visit.
  const [keepFriends, setKeepFriends] = useState(true);
  // This visit's presses of Hide/Show steps, a division each; a division not pressed yet reads what the browser kept.
  const [stepsPressed, setStepsPressed] = useState<Record<string, boolean>>({});
  const stepsClosedFor = (divisionId: string) => stepsPressed[divisionId] ?? readStepsClosed(divisionId);
  const setStepsClosed = (divisionId: string, closed: boolean) => {
    setStepsPressed(prev => ({ ...prev, [divisionId]: closed }));
    writeStepsClosed(divisionId, closed);
  };

  const gate = useHouseLeagueAccess();
  const access = useSeasonAccess(season);
  const beginRead = useLatestRead();

  const load = useCallback(async (withSeason = true) => {
    if (!orgSlug || !seasonId) return;
    const current = beginRead();
    const [seasonRes, boardRes] = await Promise.all([
      withSeason ? moneyFetch<{ season?: SeasonLite }>(routes.season).catch(() => null) : null,
      moneyFetch<BoardRead>(routes.board(asked)).catch(() => null),
    ]);
    if (!current()) return;
    if (!boardRes?.ok || (withSeason && !seasonRes?.data.season)) { setFailed(true); return; }
    if (withSeason && seasonRes?.data.season) {
      const s = seasonRes.data.season;
      setSeason({ id: s.id, name: s.name, status: s.status });
    }
    setRead(boardRes.data);
    setRatings(new Map(Object.entries(boardRes.data.ratings ?? {})));
    setFailed(false);
  }, [orgSlug, seasonId, routes, asked, beginRead]);
  useDeferredLoad(!orgLoading && !!orgSlug && !!gate?.read, load);
  const reload = useCallback(() => { void load(false); }, [load]);

  const board = read?.board ?? null;
  const rights = { run: !!access?.run, seeRatings: !!access?.seeRatings && !!read?.ratings, rate: !!access?.rate };
  const published = !!board?.division.publishedAt;
  const teamName = useCallback((id: string | null) => board?.teams.find(t => t.id === id)?.name ?? W.pool.title, [board]);

  // No header of its own: the season's frame names the page (Club Tier Stage 13i, A4).
  if (orgLoading || !gate) return <PageLoading label={W.loading} />;
  if (!gate.read) return <NotYours page="houseLeague" />;
  if (!read && !failed) return <PageLoading label={W.loading} />;
  if (failed || !read || !season) {
    return <div className={repKit.page}><LoadFailed title={W.failed} onRetry={() => { setFailed(false); void load(); }} /></div>;
  }
  const tabs = read.tabs;
  const sub = <p className={css.headSub}>{W.sub(season.name, tabs.length, tabs.filter(t => t.publishedAt).length)}</p>;
  if (!board || tabs.length === 0) {
    return <div className={repKit.page}>{sub}<EmptyCard title={W.noDivisions.title}>{W.noDivisions.body}</EmptyCard></div>;
  }

  // ── Derived ──────────────────────────────────────────────────────────────────────────────────
  const division = board.division;
  const players = board.players;
  const placed = players.filter(p => p.teamId);
  const familyCount = new Set(placed.map(p => p.guardianEmail).filter(Boolean)).size;
  // A lock is "stay put", not a deal: a player who is only locked doesn't make the division Drafted (divisionState).
  // A real draft records where it dealt every player, locked ones included (draftTeamId), so once it has run, locking
  // everyone can't send the division back to Not drafted.
  const dealt = placed.filter(p => !p.locked || p.draftTeamId);
  const state = divisionState({ teams: board.teams.length, placed: dealt.length, publishedAt: division.publishedAt });
  const day = division.publishedAt ? dayOf(division.publishedAt) : '';
  const words = stateWords(state, { day, familyCount });
  const rated = players.filter(p => ratings.has(p.id)).length;
  const moves = players.filter(p => !published && p.draftTeamId && p.teamId !== p.draftTeamId);
  const tab = tabs.find(t => t.id === division.id);
  const registrationsHref = `${base}/registrations?tab=review`;
  const canRun = rights.run && !published && board.teams.length > 0 && players.length > 0;
  const canPublish = rights.run && !published && placed.length > 0;
  const findPlayer = (id: string) => players.find(p => p.id === id) ?? null;

  // ── The presses ──────────────────────────────────────────────────────────────────────────────
  // A move saves at once and emails nobody, before and after publishing (TC·1); the family is told from the banner.
  async function place(player: BoardPlayer, teamId: string | null) {
    const r = await send(routes.placement, 'POST', { action: 'place', registrationId: player.id, teamId });
    if (!r.ok) setNotice(saidFailed(r.error));
    setAct(null);
    reload();
  }
  // Review and email landed (TC·8): the screen's notice says what happened; a failed email shows in "Send the {n} again".
  function told(r: TellResult) {
    const time = formatTime(utcToZonedInputs(r.at).time);
    setNotice(saidDone(r.sent > 0 && r.skipped > 0 ? TC_PILL.mixed(r.sent, r.skipped, time) : r.sent > 0 ? TC_PILL.emailed(r.sent, time) : TC_PILL.skipped(r.skipped)));
    setAct(null);
    reload();
  }
  async function skipAll() {
    const r = await send<{ skippedFamilies: number; at: string }>(routes.teamChanges(), 'POST', { divisionId: division.id, skipAll: true, count: board!.untold.families });
    if (!r.ok) { setNotice(saidFailed(r.error)); setAct(null); reload(); return; }
    told({ sent: 0, skipped: r.data.skippedFamilies, at: r.data.at });
  }
  async function lock(player: BoardPlayer, locked: boolean) {
    const r = await send(routes.placement, 'POST', { action: 'lock', registrationId: player.id, locked });
    if (!r.ok) setNotice(saidFailed(r.error));
    setAct(null);
    reload();
  }
  // "Keep apart from a friend…" and its undo (tab 5): the next draft reads them; nothing moves now.
  async function keepApart(player: BoardPlayer, friendId: string, apart: boolean): Promise<string | null> {
    const r = await send(routes.draft, 'POST', { action: apart ? 'keepApart' : 'keepTogether', divisionId: division.id, a: player.id, b: friendId });
    reload();
    return r.ok ? null : r.error;
  }
  function onMenu(player: BoardPlayer, key: PlayerMenuItem['key']) {
    if (key === 'apart') { setAct({ kind: 'apart', playerId: player.id }); return; }
    if (key.startsWith('together:')) {
      void keepApart(player, key.slice('together:'.length), false).then(error => { if (error) setNotice(saidFailed(error)); });
      return;
    }
    if (key === 'move') setAct({ kind: 'move', playerId: player.id });
    else if (key === 'lock') void lock(player, true);
    else if (key === 'unlock') void lock(player, false);
    else if (key === 'putBack' && player.draftTeamId) void place(player, player.draftTeamId);
  }
  async function resend() {
    setResending(true);
    const r = await send<{ outcome: { failed: number } }>(routes.publish, 'POST', { action: 'resend', divisionId: division.id });
    setResending(false);
    if (!r.ok) setNotice(saidFailed(r.error));
    reload();
  }
  async function clearAll() {
    const r = await send(routes.draft, 'POST', { action: 'clear', divisionId: division.id, fingerprint: board!.fingerprint });
    if (!r.ok) setNotice(saidFailed(r.error));
    setAct(null);
    reload();
  }

  // ── The head of the division ─────────────────────────────────────────────────────────────────
  const pillTone = state === 'published' ? css.pillDone : state === 'drafted' ? css.pillDrafted : css.pillPlain;
  const buttons = (
    <div className={css.divActions}>
      {state === 'notDrafted' && canRun && (
        <button type="button" className="btn btn-lime" onClick={() => setAct({ kind: 'draft', again: false })}>{isPhone ? W.button.runPhone : W.button.run}</button>
      )}
      {state === 'drafted' && canRun && (
        <button type="button" className="btn btn-outline" onClick={() => setAct({ kind: 'draft', again: true })}>{W.button.again}</button>
      )}
      {state === 'drafted' && canPublish && (
        <button type="button" className="btn btn-lime" onClick={() => setAct({ kind: 'publish' })}>{W.button.publish}</button>
      )}
      <CoachToolbarMenu
        label={W.tools}
        icon={<MoreHorizontal size={18} className={tb.toolsGlyph} aria-hidden />}
        collapseOnPhone
        bareOnPhone
        drawerOnPhone
        drawerTitle={W.tools}
        triggerClassName={tb.tool}
      >
        <CoachToolbarMenuItem label={W.export} onSelect={() => void exportTeamsXlsx(board, ratings, rights.seeRatings, orgSlug)} />
        {rights.run && !published && placed.length > 0 && (
          <CoachToolbarMenuItem label={W.clear.menu} onSelect={() => setAct({ kind: 'clear' })} />
        )}
      </CoachToolbarMenu>
    </div>
  );

  // ── The steps ────────────────────────────────────────────────────────────────────────────────
  const teamNames = board.teams.map(t => t.name);
  const noCoach = board.teams.filter(t => t.coaches.length === 0).map(t => t.name);
  const steps: { key: StepKey; done: boolean; title: string; line: string; button?: React.ReactNode }[] = [
    {
      key: 'teams', done: board.teams.length > 0, title: W.stepTitle.teams,
      line: board.teams.length ? W.step.teams(teamNames, noCoach) : W.step.teamsNone,
      button: rights.run && !published ? (
        <button type="button" className={board.teams.length ? 'btn btn-outline' : 'btn btn-lime'} onClick={() => setAct({ kind: 'create' })}>
          <Plus size={14} aria-hidden />{board.teams.length ? W.button.addTeams : W.button.createTeams}
        </button>
      ) : undefined,
    },
    ...(rights.seeRatings ? [{
      key: 'ratings' as const, done: players.length > 0 && rated === players.length, title: W.stepTitle.ratings,
      line: players.length === 0 ? W.step.ratingsEmpty(tab?.capacity ?? null) : rated === 0 ? W.step.ratingsNone : W.step.ratings(rated, players.length),
      button: rights.rate && players.length > 0 && !published ? (
        <button type="button" className="btn btn-outline" onClick={() => setAct({ kind: 'rate' })}>{isPhone ? W.button.ratePhone : W.button.rate}</button>
      ) : undefined,
    }] : []),
    {
      key: 'draft', done: dealt.length > 0, title: W.stepTitle.draft,
      line: board.teams.length === 0 ? draftRefusal('noTeams', { division: division.name }) : W.step.draft(players.length, board.teams.length),
    },
    { key: 'publish', done: published, title: W.stepTitle.publish, line: published ? words.says : W.step.publish(familyCount) },
  ];
  const outLine = W.notDrafted(board.notDrafted.review.length, board.notDrafted.waitlisted);
  // The drawer's closed line: how many steps are done, and the first one that isn't. Ratings is never "next" once the
  // draft has run (rating is optional: an unrated player counts as a 3), so a drafted division points at Publish.
  const doneCount = steps.filter(s => s.done).length;
  const nextStep = steps.find(s => !s.done && !(s.key === 'ratings' && (placed.length > 0 || players.length === 0))) ?? null;
  // Only a button that lives nowhere else: Create teams and Rate players. Run the draft and Publish sit in the head.
  const nextButton = nextStep && (nextStep.key === 'teams' || nextStep.key === 'ratings') ? nextStep.button : null;
  const stepsClosed = stepsClosedFor(division.id);

  // ── The result after publishing (copy §7.2) ──────────────────────────────────────────────────
  const invitedNow = lastPublish?.invited ?? board.teams.flatMap(t => t.coaches
    .filter(c => c.invitedAt && division.publishedAt && new Date(c.invitedAt).getTime() === new Date(division.publishedAt).getTime())
    .map(c => ({ name: c.name, team: t.name })));
  // The families the Publish emails reached: this press's own answer, or after a reload the rows written at Publish that went.
  const emailed = lastPublish ? lastPublish.outcome.sent + lastPublish.outcome.skipped : board.emails.atPublishSent;
  const unsent = board.emails.unsent;

  const playerFor = act?.kind === 'move' ? findPlayer(act.playerId) : null;
  const apartFor = act?.kind === 'apart' ? findPlayer(act.playerId) : null;
  // The friends a split can still take: the confirmed links not kept apart, between children on this board.
  const apartFriends = apartFor && read.friends
    ? read.friends.links.filter(l => !l.apart && (l.a === apartFor.id || l.b === apartFor.id)).flatMap(l => {
      const other = findPlayer(l.a === apartFor.id ? l.b : l.a);
      return other ? [{ id: other.id, name: `${other.firstName} ${other.lastName}`, where: teamName(other.teamId) }] : [];
    })
    : [];
  const teamFor = act?.kind === 'team' ? board.teams.find(t => t.id === act.teamId) ?? null : null;

  return (
    <div className={`${repKit.page} ${repKit.moneyFrame} ${css.screen}`}>
      <BestOnAComputer />
      {sub}
      {/* ⚖ THE DIVISION IS THE TOOLBAR'S SCOPE, NOT A SECOND TAB ROW (Club Tier Stage 13i, owner 2026-11-06, Settle 2): the
          season's own tab row sits above, so the division is picked with the pick-one box Registrations uses, at the
          toolbar's left. Each division keeps its own address (`?d=`), so Back and a bookmark land on it. */}
      <div className={tb.toolbar}>
        <DivisionPicker
          divisions={tabs.map(t => ({ id: t.id, name: t.name, waiting: rights.run ? t.untold : 0 }))}
          value={division.id}
          onChange={id => router.push(`${base}/teams?d=${id}`, { scroll: false })}
          words={TC_PICKER}
        />
      </div>

      <section className={css.panel} aria-labelledby="division-name">
        <div className={css.divHead}>
          <h2 id="division-name" className={css.divTitle}>{division.name}</h2>
          <button type="button" className={`${css.pill} ${pillTone}`} aria-expanded={whyOpen} onClick={() => setWhyOpen(v => !v)}>
            {state === 'drafted' && <span className={css.pillDot} aria-hidden />}{words.pill}
          </button>
          <span className={css.spacer} />
          {buttons}
        </div>
        {whyOpen && <p className={css.why} role="status">{words.says}</p>}

        {published && (
          <>
            <Callout tone="info" role="status">
              <b>{emailed > 0 || invitedNow.length > 0 ? W.publish.done(day, emailed, invitedNow) : W.publish.doneQuiet(day)}</b>
            </Callout>
            {unsent > 0 && rights.run && (
              <Callout tone="warn" role="alert" action={
                <button type="button" className="btn btn-outline" disabled={resending} onClick={() => void resend()}>{W.publish.sendAgain(unsent)}</button>
              }>
                <b>{W.publish.failed(unsent, Math.max(board.emails.atPublish, unsent))}</b>
              </Callout>
            )}
            {/* TC·2: the families not yet told sit directly under the published notice, with the two plain choices. */}
            <TeamChangesBanner families={board.untold.families} children={board.untold.children} canRun={rights.run}
              onReview={() => setAct({ kind: 'tell' })} onSkip={() => setAct({ kind: 'skipAll' })} />
            {rights.run && <p className={css.quiet}>{TC_BANNER.quiet}</p>}
          </>
        )}

        {/* The steps are the way TO a published division. Once it is published every button is gone and each line repeats the cards or the notice above, so the board takes the room (owner 2026-10-26). */}
        {!published && (
          <div className={css.drawer}>
            {/* The drawer (owner, round 3; A12): Hide steps folds it to one line that keeps the progress, the next step and
                that step's own button when it lives nowhere else (Run the draft and Publish teams sit in the head). */}
            <div className={css.drawerHead}>
              <span className={css.drawerTitle}>{W.drawer.steps}</span>
              <span className={css.drawerProgress}>{W.drawer.done(doneCount, steps.length)}</span>
              {stepsClosed && nextStep && <span className={css.drawerNext}>· {W.drawer.next(W.drawer.nextPhrase[nextStep.key])}</span>}
              <span className={css.spacer} />
              {stepsClosed && nextButton}
              <button type="button" className={css.drawerToggle} aria-expanded={!stepsClosed} aria-controls={stepsClosed ? undefined : 'teams-steps'}
                onClick={() => setStepsClosed(division.id, !stepsClosed)}>
                {stepsClosed ? W.drawer.show : W.drawer.hide}
                <ChevronUp size={16} aria-hidden className={stepsClosed ? css.drawerFlip : undefined} />
              </button>
            </div>
            {!stepsClosed && (
              <ol id="teams-steps" className={css.steps}>
                {steps.map((s, i) => (
                  <li key={s.key} className={css.step}>
                    <span className={`${css.stepMark}${s.done ? ` ${css.stepDone}` : ''}`} aria-hidden>{s.done ? <Check size={14} /> : i + 1}</span>
                    <div className={css.stepText}>
                      <span className={css.stepTitle}>{s.title}</span>
                      <span className={css.stepLine}>{s.line}</span>
                    </div>
                    {s.button}
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
        {outLine && (
          <p className={css.quiet}>{outLine} {board.notDrafted.review.length > 0 && <Link href={registrationsHref} className={ck.link}>{W.reviewLink}</Link>}</p>
        )}

        {/* A10: the averages and sizes live on each card's head now; this line keeps only the moves by hand. */}
        {rights.seeRatings && moves.length > 0 && (
          <p className={css.balance}><span>{W.balance.moved} <b>{moves.length}</b></span></p>
        )}

        {board.teams.length > 0 && (
          <TeamsBoard
            key={division.id}
            teams={board.teams}
            players={players}
            ratings={ratings}
            notes={read.notes ?? null}
            answers={read.answers ?? null}
            friends={read.friends ?? null}
            divisionName={division.name}
            paymentsHref={`${base}/registrations?tab=active`}
            left={board.left}
            published={published}
            rights={rights}
            isPhone={isPhone}
            teamName={teamName}
            onDrop={(id, teamId) => { const p = findPlayer(id); if (p) void place(p, teamId); }}
            onMenu={onMenu}
            onOpenTeam={(teamId, how) => setAct({ kind: 'team', teamId, how })}
          />
        )}
      </section>

      {act?.kind === 'rate' && (
        <RateWindow division={division.name} players={players} ratings={ratings} routes={routes} isPhone={isPhone}
          onRated={(ids, rating) => setRatings(prev => {
            const next = new Map(prev);
            for (const id of ids) { if (rating == null) next.delete(id); else next.set(id, rating); }
            return next;
          })}
          onClose={() => { setAct(null); reload(); }} />
      )}
      {act?.kind === 'draft' && (
        <DraftWindow board={board} ratings={ratings} again={act.again} together={together} onTogether={setTogether}
          friends={read.friends ?? null} keepFriends={keepFriends} onKeepFriends={setKeepFriends} friendsHref={`${base}/registrations?tab=friends`}
          routes={routes} registrationsHref={registrationsHref}
          onDone={() => { setAct(null); reload(); }} onClose={() => { setAct(null); reload(); }} />
      )}
      {act?.kind === 'publish' && (
        <PublishWindow board={board} season={season.name} routes={routes} registrationsHref={registrationsHref}
          onDone={result => { setLastPublish(result); setAct(null); reload(); }}
          onClose={() => { setAct(null); reload(); }} />
      )}
      {act?.kind === 'create' && (
        <CreateTeamsWindow divisionId={division.id} divisionName={division.name} existing={board.teams.map(t => t.name)} routes={routes}
          onDone={() => { setAct(null); reload(); }} onClose={() => setAct(null)} />
      )}
      {act?.kind === 'team' && teamFor && rights.run && (
        <TeamWindow team={teamFor} divisionName={division.name} published={published}
          playerCount={players.filter(p => p.teamId === teamFor.id).length} routes={routes} blankCoach={act.how === 'coach'} startDeleting={act.how === 'delete' && rights.run}
          onChanged={reload} onClose={() => setAct(null)} />
      )}
      {act?.kind === 'move' && playerFor && (
        <MoveSheet player={playerFor} teams={board.teams} players={players} ratings={ratings} seeRatings={rights.seeRatings}
          divisionName={division.name} published={published}
          onPick={teamId => void place(playerFor, teamId)} onLock={locked => void lock(playerFor, locked)} onClose={() => setAct(null)} />
      )}
      {apartFor && rights.run && apartFriends.length > 0 && (
        <KeepApartWindow first={apartFor.firstName} friends={apartFriends} onClose={() => setAct(null)}
          onSave={async friendId => { const error = await keepApart(apartFor, friendId, true); if (!error) setAct(null); return error; }} />
      )}
      {act?.kind === 'tell' && rights.run && (
        <TeamChangesWindow divisionId={division.id} divisionName={division.name} seasonName={season.name} routes={routes} isPhone={isPhone}
          onDone={told} onClose={() => { setAct(null); reload(); }} />
      )}
      {act?.kind === 'skipAll' && rights.run && (
        <ConfirmWindow title={TC_SKIP.title(board.untold.families)} body={TC_SKIP.body} go={TC_SKIP.confirm}
          onClose={() => setAct(null)} onConfirm={skipAll} />
      )}
      {act?.kind === 'clear' && (
        <ConfirmWindow title={W.clear.title(division.name)} body={W.clear.body(placed.length, division.name)} go={W.clear.button}
          onClose={() => setAct(null)} onConfirm={clearAll} />
      )}
      {notice && <PageNotice notice={notice} />}
    </div>
  );
}
