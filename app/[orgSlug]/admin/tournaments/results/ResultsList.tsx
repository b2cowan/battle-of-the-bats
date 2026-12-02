'use client';
/**
 * RESULTS' LIST — Tournament admin redesign Stage 1 (G4 · G5, F09's tie), built to hub v5
 * (https://claude.ai/artifact/HQoRuEsKd7i6cAvCrMNzgM, Stage 1 tab), ruled 2026-09-29.
 *
 * One frame of banded lists, the game-day board's form: To finalize · Needs a score · Playing now
 * ("Needs you"), then Scheduled · Final on "All games" (owner 2026-09-29: the same bands, every state).
 * The band is the state, so a row never repeats it; only a result the score can't say wears a chip
 * (Tie, Forfeit). Each row is ONE button that opens its score editor in place, inside the frame,
 * outlined while open (the 22px pencil and the bare tick are gone). A To finalize row carries one
 * worded Finalize beside its chevron — olive on white (A12); the lime is the editor's.
 *
 * Replaces the game list's scoring mode (`schedule/components/GameList.tsx` mode="scoring", deleted
 * with it) — the schedule keeps the planning list.
 *
 * At a desk the rows read down columns (Sidebar Strip Stage 3, Ask 16: `GameTable` — the bands, Finalize, the
 * green score and the editor in place all kept); a phone, or a list too narrow for the columns, keeps the stacked row.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import type { Division, Game, Team, Tournament, Venue } from '@/lib/types';
import { ClubRow, ClubRowBand, ClubRowFrame, ClubRowList, RepChip, RowAction } from '@/components/admin/kit/club/RepKit';
import { GAME_DAY_LIST, GAME_DAY_WORDS, GAME_STATE_WORD, PENDING_FORFEIT, gameWhen, theGame } from '@/lib/game-day-words';
import { resolveGameTiming } from '@/lib/schedule-conflict';
import { gameWindowState } from '@/lib/game-live-state';
import { bracketGameLabel, bracketRoundLabel } from '@/lib/playoff-bracket';
import { feedMismatches, type PlayedNextAnswer } from '@/lib/playoff-feeds';
import type { PlayedNextGame } from '@/lib/tournament-scoring-service';
import { PlayedNextQuestion } from './score-actions';
import { resolveGameFieldLabel } from '@/lib/venue-label';
import { slotWords } from '@/lib/schedule-words';
import { scoreSubmissionSummary } from '@/lib/tournament-score-audit';
import type { BracketSide } from '@/lib/bracket-reading';
import GameTable, { useGameTableFits, type GameTableRow } from './GameTable';
import styles from './results-admin.module.css';

export type ResultsBand = 'toFinalize' | 'needsScore' | 'playingNow' | 'scheduled' | 'final';
/** "Needs you": the games an organizer can act on now. */
export const NEEDS_YOU_BANDS: readonly ResultsBand[] = ['toFinalize', 'needsScore', 'playingNow'];
export const ALL_BANDS: readonly ResultsBand[] = ['toFinalize', 'needsScore', 'playingNow', 'scheduled', 'final'];
const BAND_LABEL: Record<ResultsBand, string> = {
  toFinalize: GAME_DAY_LIST.toFinalize,
  needsScore: GAME_DAY_LIST.needsScore,
  playingNow: GAME_DAY_LIST.playingNow,
  scheduled: GAME_DAY_LIST.scheduled,
  final: GAME_DAY_LIST.final,
};

/**
 * The band a game sits in now; null = cancelled (never listed, as before). The play-window test is
 * the dashboard's shared classifier (`lib/game-live-state`) in the org's zone, so Results and the
 * board agree about what is overdue, live or still to come.
 */
export function bandFor(
  g: Game,
  divisions: Division[],
  tournament: Tournament | null | undefined,
  nowMs: number,
  today: string,
): ResultsBand | null {
  if (g.status === 'submitted') return 'toFinalize';
  if (g.status === 'completed' || g.status === 'forfeit') return 'final';
  if (g.status !== 'scheduled') return null;
  const { durationMinutes } = resolveGameTiming(divisions.find(d => d.id === g.divisionId), tournament, g.durationMinutes);
  const w = gameWindowState({ date: g.date, time: g.time, durationMinutes, nowMs, today });
  return w === 'live' ? 'playingNow' : w === 'overdue' ? 'needsScore' : 'scheduled';
}

/** The one word for a game's state (G5) — what the export's Status column says. */
export function gameStateWord(g: Game, band: ResultsBand | null): string {
  if (g.status === 'cancelled') return 'Cancelled';
  if (band === 'toFinalize') return g.scoreSubmissionSource === 'forfeit' ? PENDING_FORFEIT : GAME_STATE_WORD.pendingReview;
  if (band === 'final') return g.status === 'forfeit' ? GAME_STATE_WORD.forfeit : GAME_STATE_WORD.final;
  if (band === 'needsScore') return GAME_STATE_WORD.needsScore;
  return GAME_DAY_LIST.scheduled;
}

type Ctx = {
  teams: Team[];
  divisions: Division[];
  venues: Venue[];
  today: string;
};

/** The team's name, or while it is still a slot the admin's one slot wording ("Quarterfinal 2 winner", "Seed 1"). */
function teamName(ctx: Pick<Ctx, 'teams'>, id: string | undefined, placeholder?: string) {
  return (id && ctx.teams.find(t => t.id === id)?.name) || slotWords(placeholder) || placeholder || 'TBD';
}
const isKnown = (ctx: Pick<Ctx, 'teams'>, id?: string) => !!id && ctx.teams.some(t => t.id === id);
const isNoShow = (ctx: Pick<Ctx, 'teams'>, id?: string) => !!id && ctx.teams.find(t => t.id === id)?.checkInStatus === 'no_show';

/** "Maple Field 2 · U13 Boys · Semifinal" — where, which division, which round. The schedule's day reads it too. */
export function gameWhereLine(ctx: Pick<Ctx, 'venues' | 'divisions'>, g: Game) {
  const field = resolveGameFieldLabel(g, ctx.venues) || g.location || '';
  const division = ctx.divisions.find(d => d.id === g.divisionId)?.name ?? '';
  const round = g.isPlayoff ? bracketRoundLabel(g.bracketCode) : '';
  return [field, division, round].filter(Boolean).join(' · ');
}
const whereLine = gameWhereLine;

/** A team's name, with the No-show tag the check-in board set. A slot still waiting on its team reads grey italic,
 *  as on the bracket and the Timeline, so it never reads as a team (owner, 2026-10-19). */
function TeamName({ ctx, id, placeholder }: { ctx: Pick<Ctx, 'teams'>; id?: string; placeholder?: string }) {
  return (
    <span className={styles.teamName} data-slot={!isKnown(ctx, id) || undefined}>
      {isNoShow(ctx, id) && <span className={styles.noShowTag}>No-show</span>}
      {teamName(ctx, id, placeholder)}
    </span>
  );
}

/**
 * A game's two teams, each with its score at the right (the stacked game row, §245) — Results' row title, and the
 * schedule's day's (Tournament admin redesign Stage 3, S1: "The row is Results' row"). One recipe, owned here.
 * `scored`: the caller's word that the numbers are a result (played, waiting or forfeited) — a scheduled game's
 * stored zeros are not a score.
 *
 * `sides`: a bracket game read the bracket's way (lib/bracket-reading.ts, S6) — the home side (the higher seed) on top as
 * the public bracket draws it, each team with the slot it came from after its name, the winner in plain ink, bold, with
 * a check. Results' own rows keep the winner's green score (the
 * exception register's question, A38), so the two marks are never mixed on one row.
 */
export function GameTeams({ teams, g, scored, sides }: {
  /** A saved game, or a generator draft's game not yet saved (no id — the round-robin generator's list, §294). */
  teams: Team[]; g: Omit<Game, 'id'>; scored: boolean; sides?: { away: BracketSide; home: BracketSide };
}) {
  if (sides) {
    return (
      <span className={styles.teams}>
        <BracketTeam side={sides.home} />
        <span className={styles.teamScore}>{sides.home.score ?? ''}</span>
        <BracketTeam side={sides.away} />
        <span className={styles.teamScore}>{sides.away.score ?? ''}</span>
      </span>
    );
  }
  const has = scored && g.homeScore != null && g.awayScore != null;
  const tie = has && g.status !== 'forfeit' && g.homeScore === g.awayScore;
  const awayWon = has && !tie && (g.awayScore ?? 0) > (g.homeScore ?? 0);
  const homeWon = has && !tie && (g.homeScore ?? 0) > (g.awayScore ?? 0);
  const ctx = { teams };
  return (
    <span className={styles.teams}>
      <TeamName ctx={ctx} id={g.awayTeamId} placeholder={g.awayPlaceholder} />
      <span className={styles.teamScore} data-won={awayWon || undefined}>{has ? g.awayScore : ''}</span>
      <TeamName ctx={ctx} id={g.homeTeamId} placeholder={g.homePlaceholder} />
      <span className={styles.teamScore} data-won={homeWon || undefined}>{has ? g.homeScore : ''}</span>
    </span>
  );
}

/** A bracket side: the team (or its slot while it is one), bold with a check once it has won, its slot after it. */
function BracketTeam({ side }: { side: BracketSide }) {
  return (
    <span className={`${styles.teamName} ${styles.bracketTeam}`} data-won={side.won || undefined} data-slot={!side.known || undefined}>
      <span>{side.name}</span>
      {side.won && <Check size={14} className={styles.wonCheck} aria-label="won" />}
      {side.slot && <span className={styles.teamSlot}>{side.slot}</span>}
    </span>
  );
}

/**
 * A1 (owner 2026-12-01): each played game whose team no longer matches the decided result that feeds it → its quiet
 * note, "Played before Semifinal 1 was changed." Organizer screens only (Results, the game window, the admin bracket);
 * worked out from ALL the event's games (`lib/playoff-feeds.ts`), so pass the unfiltered list.
 */
export function feedNotesFor(games: readonly Game[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const [id, sources] of feedMismatches(games)) {
    out.set(id, sources.map(s => GAME_DAY_WORDS.playedNext.note(theGame(s.bracketCode ? bracketGameLabel(s.bracketCode) : bracketRoundLabel(null)))).join(' '));
  }
  return out;
}

/** The numbers are a result on Results only once a score is in: waiting to be finalized, or final. */
const resultScored = (g: Game, band: ResultsBand) => (band === 'toFinalize' || band === 'final') && g.homeScore != null && g.awayScore != null;
/** Only a result the score can't say wears a word: a forfeit, a tie. The band says the rest. */
function resultChip(g: Game, band: ResultsBand): string | null {
  const tie = resultScored(g, band) && g.status !== 'forfeit' && g.homeScore === g.awayScore;
  return g.status === 'forfeit' || g.scoreSubmissionSource === 'forfeit' ? GAME_STATE_WORD.forfeit : tie ? GAME_STATE_WORD.tie : null;
}
function FinalizeAction({ id, onFinalize, finalizing }: { id: string; onFinalize: (id: string) => void; finalizing: boolean }) {
  return (
    <RowAction onClick={() => onFinalize(id)} disabled={finalizing} icon={<Check size={14} aria-hidden />}>
      {GAME_DAY_WORDS.finalize}
    </RowAction>
  );
}

function ResultRow({ ctx, g, band, canFinalize, onOpen, onFinalize, finalizing, note }: {
  ctx: Ctx;
  g: Game;
  band: ResultsBand;
  canFinalize: boolean;
  onOpen: (id: string) => void;
  onFinalize: (id: string) => void;
  finalizing: boolean;
  /** A1's quiet note, after the field line. */
  note?: string;
}) {
  const scored = resultScored(g, band);
  const chip = resultChip(g, band);
  const when = gameWhen(g.date, g.time, ctx.today);
  const where = whereLine(ctx, g);
  return (
    <ClubRow
      as="button"
      onClick={() => onOpen(g.id)}
      lead={when || undefined}
      captionFirst
      title={<GameTeams teams={ctx.teams} g={g} scored={scored} />}
      caption={note ? <>{where}<span className={styles.feedNote}>{note}</span></> : where || undefined}
      trail={chip ? <RepChip>{chip}</RepChip> : undefined}
      chevron
      beside={band === 'toFinalize' && canFinalize ? <FinalizeAction id={g.id} onFinalize={onFinalize} finalizing={finalizing} /> : undefined}
    />
  );
}

/**
 * A1's step in the score editor (owner 2026-12-01, option B; drawn https://claude.ai/artifact/YUTP9SauCAnUPovRjoDzFf
 * tab 3): the lead in the editor's prompt face, the played games this result reaches as the list draws a game, and
 * "Who played …?" as a plain radio list (the league Move window's pattern). Nothing preselected.
 */
function PlayedNextStep({ ctx, g, played, winnerName, answer, onAnswer }: {
  ctx: Ctx; g: Game; played: PlayedNextGame[]; winnerName: string;
  answer: PlayedNextAnswer | null; onAnswer: (a: PlayedNextAnswer) => void;
}) {
  // The Save button that asked has gone: the question takes the focus, so a keyboard or screen reader lands on it.
  const firstChoice = useRef<HTMLInputElement>(null);
  useEffect(() => { firstChoice.current?.focus({ preventScroll: true }); }, [played]);
  const W = GAME_DAY_WORDS.playedNext;
  // The question names the first game the winner went on to (the Final, before the 3rd Place game); the list shows each
  // game once, that one first, then the rest in the order the change reaches them (later rounds after it).
  const asked = played.find(p => p.kind === 'winner') ?? played[0];
  const games = [asked, ...played.filter(p => p.id !== asked.id)].filter((p, i, all) => all.findIndex(q => q.id === p.id) === i);
  const nameOf = (code: string | null) => theGame(code ? bracketGameLabel(code) : bracketRoundLabel(code));
  const source = nameOf(g.bracketCode ?? null);
  const askedName = nameOf(asked.bracketCode);
  const own = (asked.side === 'home' ? asked.homeScore : asked.awayScore) ?? 0;
  const other = (asked.side === 'home' ? asked.awayScore : asked.homeScore) ?? 0;
  const result = asked.status === 'forfeit' ? (own > other ? 'won' : 'lost') : own === other ? 'tied' : own > other ? 'won' : 'lost';
  const count = games.length;
  const group = `played-next-${g.id}`;
  return (
    <div className={styles.playedStep} role="group" aria-labelledby={`${group}-lead`}>
      <p id={`${group}-lead`} className={styles.editorPrompt} aria-live="polite">{W.lead(winnerName, source, count)}</p>
      <div className={styles.playedList}>
        {games.map(pg => (
          <div key={pg.id} className={styles.playedGame}>
            <span className={styles.playedRound}>{pg.bracketCode ? bracketGameLabel(pg.bracketCode) : bracketRoundLabel(null)}</span>
            <GameTeams
              teams={ctx.teams}
              g={{ ...g, homeTeamId: pg.homeTeamId ?? '', awayTeamId: pg.awayTeamId ?? '', homeScore: pg.homeScore ?? undefined, awayScore: pg.awayScore ?? undefined, status: pg.status as Game['status'], homePlaceholder: undefined, awayPlaceholder: undefined }}
              scored
            />
          </div>
        ))}
      </div>
      <fieldset className={styles.choices}>
        <legend className={styles.choicesLegend}>{W.question(askedName)}</legend>
        <label className={styles.choice}>
          <input ref={firstChoice} type="radio" name={group} checked={answer === 'keep'} onChange={() => onAnswer('keep')} />
          <span>
            <span className={styles.choiceName}>{teamName(ctx, asked.current)}</span>
            <span className={styles.choiceHint}>{W.keep(count, source)}</span>
          </span>
        </label>
        <label className={styles.choice}>
          <input type="radio" name={group} checked={answer === 'move'} onChange={() => onAnswer('move')} />
          <span>
            <span className={styles.choiceName}>{teamName(ctx, asked.expected)}</span>
            <span className={styles.choiceHint}>{W.move(count, teamName(ctx, asked.expected), W.outcome(result, askedName, own, other, asked.status === 'forfeit'))}</span>
          </span>
        </label>
      </fieldset>
    </div>
  );
}

export type EditorActions = {
  /** `playedNext`: the organizer's answer once the editor has asked who played a game this result reaches (A1). */
  onSaveScore: (id: string, home: number, away: number, playedNext?: PlayedNextAnswer, playedNextIds?: string[]) => Promise<void>;
  onForfeit: (id: string, winningSide: 'home' | 'away') => Promise<void>;
  onFinalize: (id: string) => Promise<void>;
  onRevert: (id: string) => void;
};

/**
 * The score editor, open in its row's place inside the frame (G4): 44px steppers either side of a
 * 52px numeral box (the scorekeeper's lesson — steppers must leave the numeral room), a Tie line
 * while the scores are level, and today's actions. The lime is ONE: Save score — or, on a score a
 * scorekeeper submitted and the organizer hasn't changed, Finalize (the board's two taps: the row,
 * then Finalize). Forfeit keeps its red (§245).
 *
 * The schedule's game window opens this same editor in its Score section (`inWindow`, owner 2026-10-19): one score
 * editor in the product, now reached without leaving the schedule.
 */
export function ScoreEditor({ ctx, g, band, canFinalize, actions, onClose, inTable = false, inWindow = false, onEditedChange }: {
  ctx: Ctx; g: Game; band: ResultsBand; canFinalize: boolean; actions: EditorActions; onClose: () => void;
  /** Open inside the desk's game table (`GameTable` wraps it in its row): the names and the actions keep their own
   *  width rather than running the whole row wide. */
  inTable?: boolean;
  /** Open in the game window's Score section: no row outline (the window is the frame) and no when line (the window's
   *  When and where already says it). */
  inWindow?: boolean;
  /** Told whether a score has been typed, so a window can ask before closing loses it (One Window Q7). */
  onEditedChange?: (edited: boolean) => void;
}) {
  const initialAway = g.awayScore != null ? String(g.awayScore) : '';
  const initialHome = g.homeScore != null ? String(g.homeScore) : '';
  const [away, setAway] = useState(initialAway);
  const [home, setHome] = useState(initialHome);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forfeitMode, setForfeitMode] = useState(false);
  // A1 (owner 2026-12-01): the played games this result reaches, once the route has asked; then the organizer's answer.
  const [asking, setAsking] = useState<PlayedNextGame[] | null>(null);
  const [answer, setAnswer] = useState<PlayedNextAnswer | null>(null);
  const firstInput = useRef<HTMLInputElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { (firstInput.current ?? closeButton.current)?.focus({ preventScroll: true }); }, []);

  // A final result is the finalizer's to change (owner 2026-10-07; the games route refuses anyone else).
  // Without that power the editor reads the result rather than offering controls the server would refuse.
  const locked = band === 'final' && !canFinalize;

  const hasScore = g.status === 'completed' || g.status === 'submitted';
  const canForfeit = !!g.homeTeamId && !!g.awayTeamId && g.status === 'scheduled';
  const edited = away !== initialAway || home !== initialHome;
  // An open "Who played …?" counts as unsaved work too, so a window asks before closing loses it.
  useEffect(() => { onEditedChange?.(edited || !!asking); }, [edited, asking, onEditedChange]);
  // A pending forfeit too: Finalize promotes it to a forfeit, where Save score would record the nominal
  // margin as a played result (and lose the forfeit — its chip, and its exclusion from the tie-breakers).
  const finalizeFirst = band === 'toFinalize' && !edited && canFinalize;
  // Without Finalize, an UNCHANGED waiting score has nothing to save: re-saving it would re-stamp the
  // scorekeeper's name on the audit line as this person's, and on a pending forfeit record the nominal
  // margin as a played result (the hazard above). Save wakes once the score is actually corrected.
  const nothingToSave = band === 'toFinalize' && !edited && !canFinalize;
  const level = away !== '' && home !== '' && Number(away) === Number(home);
  const audit = hasScore ? scoreSubmissionSummary({ source: g.scoreSubmissionSource, email: g.scoreSubmittedByEmail, submittedAt: g.scoreSubmittedAt }) : '';
  const awayName = teamName(ctx, g.awayTeamId, g.awayPlaceholder);
  const homeName = teamName(ctx, g.homeTeamId, g.homePlaceholder);

  async function run(work: () => Promise<void>, fallback: string) {
    setBusy(true);
    setError(null);
    try {
      await work();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : fallback);
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (away === '' || home === '') { setError('Both scores are required.'); return; }
    setBusy(true);
    setError(null);
    try {
      // The answer travels with the games it was given about: a "move" whose games have changed since is asked again.
      await actions.onSaveScore(
        g.id, Number(home), Number(away),
        asking ? answer ?? undefined : undefined,
        asking ? [...new Set(asking.map(p => p.id))] : undefined,
      );
      onClose();
    } catch (err) {
      // The result reaches a game already played: ask who played it, in place (the Forfeit step's pattern). Asked a
      // second time, the server's sentence says why (the games changed while the organizer was choosing).
      if (err instanceof PlayedNextQuestion) {
        if (asking) setError(err.message);
        setAsking(err.playedNext);
        setAnswer(null);
      } else {
        setError(err instanceof Error ? err.message : 'Save failed — please try again.');
      }
    } finally {
      setBusy(false);
    }
  }
  function bump(side: 'away' | 'home', delta: number) {
    const set = side === 'away' ? setAway : setHome;
    set(prev => String(Math.max(0, (parseInt(prev, 10) || 0) + delta)));
  }
  function stepper(side: 'away' | 'home', value: string, name: string) {
    const set = side === 'away' ? setAway : setHome;
    return (
      <span className={styles.stepper}>
        <button type="button" className={styles.stepBtn} onClick={() => bump(side, -1)} aria-label={`One less for ${name}`}><Minus size={18} aria-hidden /></button>
        <input
          ref={side === 'away' ? firstInput : undefined}
          className={styles.stepValue}
          type="text"
          inputMode="numeric"
          value={value}
          placeholder="0"
          aria-label={`${name} score`}
          onChange={e => { const v = e.target.value; if (v === '' || /^\d+$/.test(v)) set(v); }}
        />
        <button type="button" className={styles.stepBtn} onClick={() => bump(side, 1)} aria-label={`One more for ${name}`}><Plus size={18} aria-hidden /></button>
      </span>
    );
  }
  function teamLine(side: 'away' | 'home', id: string | undefined, placeholder: string | undefined, value: string, name: string, otherName: string) {
    return (
      <div className={styles.editorTeam}>
        <TeamName ctx={ctx} id={id} placeholder={placeholder} />
        {forfeitMode ? (
          <button
            type="button"
            className={`btn btn-ghost ${styles.editorBtn} ${styles.editorDanger}`}
            disabled={busy}
            title={`${name} forfeited — ${otherName} advances`}
            onClick={() => void run(() => actions.onForfeit(g.id, side === 'away' ? 'home' : 'away'), 'Forfeit failed — please try again.')}
          >
            Forfeited
          </button>
        ) : locked || asking ? (
          <span className={styles.teamScore}>{value}</span>
        ) : stepper(side, value, name)}
      </div>
    );
  }

  const when = [gameWhen(g.date, g.time, ctx.today), whereLine(ctx, g)].filter(Boolean).join(' · ');
  const Shell = inTable || inWindow ? 'div' : 'li';
  return (
    <Shell className={`${styles.editor}${inTable ? ` ${styles.editorWide}` : ''}${inWindow ? ` ${styles.editorInWindow}` : ''}`} data-game-id={g.id} data-row-list-row={inWindow ? undefined : ''}>
      {when && !inWindow && <div className={styles.editorWhen}>{when}</div>}
      {teamLine('away', g.awayTeamId, g.awayPlaceholder, away, awayName, homeName)}
      {teamLine('home', g.homeTeamId, g.homePlaceholder, home, homeName, awayName)}
      {level && !forfeitMode && !locked && !asking && (
        <p className={styles.editorTie}>
          <RepChip>{GAME_STATE_WORD.tie}</RepChip> {g.isPlayoff ? GAME_DAY_WORDS.tiePlayoff : GAME_DAY_WORDS.tiePool}
        </p>
      )}
      {asking ? (
        <>
          <PlayedNextStep
            ctx={ctx}
            g={g}
            played={asking}
            winnerName={Number(home) > Number(away) ? homeName : awayName}
            answer={answer}
            onAnswer={setAnswer}
          />
          <div className={styles.editorActions}>
            <button type="button" className={`btn btn-lime ${styles.editorBtn} ${styles.editorPrimary}`} disabled={busy || !answer} onClick={() => void save()}>
              {busy ? 'Saving…' : GAME_DAY_WORDS.saveScore}
            </button>
            <button
              type="button"
              className={`btn btn-ghost ${styles.editorBtn}`}
              disabled={busy}
              onClick={() => {
                setAsking(null);
                setAnswer(null);
                setError(null);
                // Back to the score the organizer typed: the steppers return, and the focus with them.
                requestAnimationFrame(() => firstInput.current?.focus({ preventScroll: true }));
              }}
            >
              {GAME_DAY_WORDS.playedNext.back}
            </button>
          </div>
        </>
      ) : locked ? (
        <div className={styles.editorActions}>
          {/* A forfeit's numbers are a nominal margin, not a score played — name it, as its row does. */}
          {g.status === 'forfeit' && <RepChip>{GAME_STATE_WORD.forfeit}</RepChip>}
          <span className={styles.editorPrompt}>{GAME_DAY_WORDS.finalLocked}</span>
          <button ref={closeButton} type="button" className={`btn btn-ghost ${styles.editorBtn}`} onClick={onClose}>Close</button>
        </div>
      ) : forfeitMode ? (
        <div className={styles.editorActions}>
          <span className={styles.editorPrompt}>Tap the team that forfeited</span>
          <button type="button" className={`btn btn-ghost ${styles.editorBtn}`} onClick={() => setForfeitMode(false)}>Cancel</button>
        </div>
      ) : (
        <div className={styles.editorActions}>
          {finalizeFirst ? (
            <button
              type="button"
              className={`btn btn-lime ${styles.editorBtn} ${styles.editorPrimary}`}
              disabled={busy}
              onClick={() => void run(() => actions.onFinalize(g.id), 'Finalize failed — please try again.')}
            >
              <Check size={15} aria-hidden /> {GAME_DAY_WORDS.finalize}
            </button>
          ) : (
            <button type="button" className={`btn btn-lime ${styles.editorBtn} ${styles.editorPrimary}`} disabled={busy || nothingToSave} onClick={() => void save()}>
              {busy ? 'Saving…' : GAME_DAY_WORDS.saveScore}
            </button>
          )}
          {canForfeit && (
            <button type="button" className={`btn btn-ghost ${styles.editorBtn} ${styles.editorDanger}`} disabled={busy} onClick={() => setForfeitMode(true)}>
              {GAME_DAY_WORDS.forfeit}
            </button>
          )}
          {hasScore && (
            <button type="button" className={`btn btn-ghost ${styles.editorBtn} ${styles.editorDanger}`} disabled={busy} onClick={() => actions.onRevert(g.id)}>
              {GAME_DAY_WORDS.revertScore}
            </button>
          )}
          <button type="button" className={`btn btn-ghost ${styles.editorBtn}`} disabled={busy} onClick={onClose}>
            {GAME_DAY_WORDS.discard}
          </button>
        </div>
      )}
      {audit && <p className={styles.editorAudit}>{audit}</p>}
      {error && <p className={styles.editorError} role="alert">{error}</p>}
    </Shell>
  );
}

export default function ResultsList({
  games, bands, bandOf, teams, divisions, venues, today, openGameId, onOpen, finalizingId, canFinalize, actions, empty, feedNotes,
}: {
  /** A1's quiet notes by game id (`feedNotesFor` over the event's whole list). */
  feedNotes?: ReadonlyMap<string, string>;
  /** Already narrowed by division, stage and search. */
  games: Game[];
  /** The lens: which bands show, in order. */
  bands: readonly ResultsBand[];
  /** Each game's band — judged once per read by the page (`bandFor`), not again here. */
  bandOf: (g: Game) => ResultsBand | null;
  teams: Team[];
  divisions: Division[];
  venues: Venue[];
  today: string;
  openGameId: string | null;
  onOpen: (id: string | null) => void;
  finalizingId: string | null;
  /** Holds `seal_tournaments`: finalizes a pending score, and changes a final one. */
  canFinalize: boolean;
  actions: EditorActions & { onRowFinalize: (id: string) => void };
  /** What to say when no band has a game. */
  empty: ReactNode;
}) {
  const ctx: Ctx = { teams, divisions, venues, today };
  const { ref, fits } = useGameTableFits(openGameId != null);
  const byBand = new Map<ResultsBand, Game[]>();
  for (const g of games) {
    const band = bandOf(g);
    if (!band || !bands.includes(band)) continue;
    const list = byBand.get(band) ?? [];
    list.push(g);
    byBand.set(band, list);
  }
  const start = (g: Game) => `${g.date || '9999'} ${g.time || '99:99'}`;
  for (const [band, list] of byBand) {
    // Oldest first — except Final, where the newest result is the one being checked.
    list.sort((a, b) => (band === 'final' ? start(b).localeCompare(start(a)) : start(a).localeCompare(start(b))));
  }
  const shown = bands.filter(b => (byBand.get(b)?.length ?? 0) > 0);
  if (shown.length === 0) return <>{empty}</>;

  const editor = (g: Game, band: ResultsBand, inTable: boolean) => (
    <ScoreEditor key={g.id} ctx={ctx} g={g} band={band} canFinalize={canFinalize} actions={actions} onClose={() => onOpen(null)} inTable={inTable} />
  );
  const tableRow = (g: Game, band: ResultsBand): GameTableRow => {
    const chip = resultChip(g, band);
    const finalize = band === 'toFinalize' && canFinalize;
    const note = feedNotes?.get(g.id);
    return {
      g,
      game: note ? (
        <>
          <GameTeams teams={teams} g={g} scored={resultScored(g, band)} />
          <span className={styles.feedNote}>{note}</span>
        </>
      ) : <GameTeams teams={teams} g={g} scored={resultScored(g, band)} />,
      status: chip || finalize ? (
        <>
          {chip && <RepChip>{chip}</RepChip>}
          {finalize && <FinalizeAction id={g.id} onFinalize={actions.onRowFinalize} finalizing={finalizingId === g.id} />}
        </>
      ) : undefined,
      onOpen: () => onOpen(g.id),
      editor: g.id === openGameId ? editor(g, band, true) : undefined,
    };
  };

  return (
    <div ref={ref}>
      {fits ? (
        <GameTable
          kind="results"
          label={GAME_DAY_WORDS.resultsTable}
          teams={teams}
          divisions={divisions}
          venues={venues}
          today={today}
          groups={shown.map(band => {
            const list = byBand.get(band)!;
            return { key: band, band: { name: BAND_LABEL[band], count: list.length }, rows: list.map(g => tableRow(g, band)) };
          })}
        />
      ) : (
        <ClubRowFrame>
          {shown.map(band => {
            const list = byBand.get(band)!;
            return (
              <ClubRowList key={band} inset label={BAND_LABEL[band]}>
                <ClubRowBand count={list.length}>{BAND_LABEL[band]}</ClubRowBand>
                {list.map(g => g.id === openGameId ? editor(g, band, false) : (
                  <ResultRow
                    key={g.id}
                    ctx={ctx}
                    g={g}
                    band={band}
                    canFinalize={canFinalize}
                    onOpen={onOpen}
                    onFinalize={actions.onRowFinalize}
                    finalizing={finalizingId === g.id}
                    note={feedNotes?.get(g.id)}
                  />
                ))}
              </ClubRowList>
            );
          })}
        </ClubRowFrame>
      )}
    </div>
  );
}
