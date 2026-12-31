'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import BestOnAComputer from '@/components/shared/BestOnAComputer';
import KitDialog, { DialogCancel } from '../../KitDialog';
import ck from '../../ClubKit.module.css';
import { repKit } from '../../RepKit';
import LoadingState from '@/components/shared/LoadingState';
import { permitAfterSave } from '@/lib/permit-words';
import { formatStoredDate } from '@/lib/timezone';
import { LEAGUE_TIME_WORDS, rowChanges, type LeagueTime, type LeagueTimeRow } from '@/lib/league-time';
import {
  GENERATE_WORDS as W, WEEK_LIMITS, fittingGameMinutes, gameLengthFacts, openingGameMinutes, questionLines,
  type BiggerNeeds, type GameLengthRow, type GenerateDraftsReply, type GeneratePlanReply, type GenerateSaveReply, type PlanChoice, type WeekLimit,
} from '@/lib/league-game-generator';
import { DRAFTS_A_PAGE, draftRules } from '@/lib/league-generate-drafts';
import type { LeagueHealthPractice, LeagueHealthRules } from '@/lib/league-schedule-health';
import type { LeagueTeam } from '@/lib/types';
import s from '../time/LeagueTime.module.css';
import g from './GenerateGames.module.css';
import AskForTime from '../time/AskForTime';
import GenerateDrafts from './GenerateDrafts';
import GameLengthField from './GameLengthField';
import { OWN_TIME_WORDS } from '@/lib/league-own-time';

/**
 * GENERATE GAMES (House League Stage 9d-2a; Scheduling, end to end, Stage 3 — rulings 3 and 4, asks S3·1 to S3·10 of
 * 2026-11-27, drawing docs/projects/active/SCHEDULING_STAGE3_DRAWINGS.html). Three steps, one window:
 *   1 · WHEN AND WHERE is the division's game time, read from House league's time — never typed here. A division with none
 *       is given some of house league's time not given yet (k3); with nothing to give, who can give it is named (k4).
 *   2 · HOW MANY, AND WHEN (tabs 1, 2): games each (only what fits, S3·4; even numbers on an odd division, S3·5), the first
 *       week, and at most how many games a week. The lines under them are the server's plan for the choice. It opens on
 *       the division's plan when it has one, else on all the time holds (S3·3).
 *   3 · CHOOSE A DRAFT (tab 3): three drafts that differ, scored, in the 1,024px window (steps 1 and 2 stay at 640px);
 *       "Three more drafts". The save writes the draft chosen: its key goes to the server, which makes it again and
 *       refuses when it differs; the window then makes the drafts again and says so (S3·9). Saving goes into the division's
 *       draft and makes its games each the division's plan (S3·3).
 * Only divisions with no games are offered (9d2·11). A plan without the club's schedule never opens this window (9d2a·B).
 * STAGE 8 (S8·GL1 to GL7): step 1 has EACH GAME under the game time, opening on the division's saved length (or "The whole
 * slot"); its counts are game slots (room for one game) at that length, and steps 2 and 3 are worked out from the time cut to
 * it. Going back and changing it reopens step 2 on the planner's new opening. The length is saved with the chosen draft.
 */
type Level = 'time' | 'questions' | 'drafts';

export interface GenerateDivision { id: string; name: string; teams: readonly LeagueTeam[]; /** Its saved game length (S8·GL3). */ gameMinutes?: number | null }

/** The division's rows of a kind of use, or house league's rows not given yet, with their schedule's dates. */
export function rowsOf(time: LeagueTime, pick: (row: LeagueTimeRow) => boolean) {
  return time.sources.flatMap(source => source.stretches.flatMap(stretch => stretch.rows
    .filter(pick)
    .map(row => ({ key: `${source.scheduleId}|${stretch.key}|${row.key}`, row, dates: source.dates }))));
}
/** A POST's answer, read once: whether it was ok, and its body (the reply, or the server's `error` and `code`) when it had one. */
export async function readReply<T>(r: Response | null) {
  const data = (r ? await r.json().catch(() => null) : null) as (T & { error?: string; code?: string }) | null;
  return { ok: !!r?.ok, data };
}
/** One call to the generate route for a division (Generate games, Generate the rest, Start over); null when it never answered. */
export function postGenerate(api: string, orgQuery: string, divisionId: string | undefined, body: Record<string, unknown>) {
  return fetch(`${api}/schedule/generate${orgQuery}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ divisionId, ...body }),
  }).catch(() => null);
}
/** S3·4's line: what the bigger choice needs, in the reason the time doesn't hold it. */
const needsWords = (n: BiggerNeeds, division: string, have: number) =>
  (n.why === 'crowded' ? W.needsCrowded(n.kind, n.slots, n.fit)
    : n.why === 'weeks' ? W.needsWeeks(n.kind, n.limit, division, n.fit) : W.needs(n.kind, n.slots, division, have));
const slotCount = (row: LeagueTimeRow) => row.parts.reduce((n, p) => n + p.slotIds.length, 0);
/** Step 1's rows as Each game counts them (S8·GL7): each part one slot a week, its clock and its slots in all. */
export const lengthRows = (rows: readonly { key: string; row: LeagueTimeRow }[]): GameLengthRow[] =>
  rows.map(({ key, row }) => ({ key, parts: row.parts.map(p => ({ start: p.start, end: p.end, slots: p.slotIds.length })) }));
const limitValue = (l: WeekLimit) => (l == null ? 'none' : String(l));

export default function GenerateGamesWindow({
  seasonName, divisions, divisionId: first, choice: firstChoice, time, api, orgQuery, givesTime, canAsk, practices, rules, place,
  onTimeChanged, onOpenTime, onAddTime, onSeePermit, onSaved, onClose,
}: {
  seasonName: string;
  /** The divisions Generate can take: two teams or more, no games yet. */
  divisions: readonly GenerateDivision[];
  divisionId: string;
  /** The questions it opens on (back from House league's time); absent = the server's opening choice. */
  choice?: Partial<PlanChoice>;
  /** House league's time as the page read it; null while it reads. */
  time: LeagueTime | null;
  /** `/api/admin/house-league/seasons/{id}`, and the org's `?orgSlug=`. */
  api: string;
  orgQuery: string;
  /** An owner or an admin, who gives house league the club's time (k4's words); false for a league admin. */
  givesTime: boolean;
  canAsk: boolean;
  /** The season's practices and rules, as the page's Schedule health reads them: the drafts are read by the same. */
  practices: readonly LeagueHealthPractice[];
  rules: LeagueHealthRules;
  place: (venueId: string, facilityId: string | null, sectionMask?: number) => string;
  onTimeChanged: () => Promise<unknown>;
  /** A door to House league's time on this division's game time; the page opens Generate again when it closes. */
  onOpenTime: (divisionId: string, choice: Partial<PlanChoice>) => void;
  /** Stage 6 (S6·9, owner 2026-11-30 "fix both now"): nothing to give opens House league's time on its add form — "Give
   *  house league time" for an owner or an admin, "Add your own time" for a league admin — on a phone too, and Generate
   *  opens again when it closes. Null where the plan has no club scheduler (no own time to add). */
  onAddTime: ((divisionId: string, choice: Partial<PlanChoice>) => void) | null;
  onSeePermit: (permitId: string) => void;
  /** `divisionId` is the division just generated: the page picks it, so its games are what is on screen after the save. */
  onSaved: (said: string, permit: { title: string; sentence: string } | null, divisionId: string) => void;
  onClose: () => void;
}) {
  const [divisionId, setDivisionId] = useState(first);
  const [level, setLevel] = useState<Level>('time');
  const [choice, setChoice] = useState<Partial<PlanChoice>>(firstChoice ?? {});
  const [typed, setTyped] = useState<string | null>(null);
  const [plan, setPlan] = useState<GeneratePlanReply | null>(null);
  const [planFailed, setPlanFailed] = useState(false);
  const [drafts, setDrafts] = useState<GenerateDraftsReply | null>(null);
  const [chosen, setChosen] = useState(0);
  const [making, setMaking] = useState(false);
  const [draftsFailed, setDraftsFailed] = useState(false);
  const [remade, setRemade] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const asked = useRef(0);
  /** The questions as they stand, for a call made after the render that saw them (the typed number's timer). */
  const choiceNow = useRef<Partial<PlanChoice>>(firstChoice ?? {});
  const [reading, setReading] = useState(false);

  const division = divisions.find(d => d.id === divisionId) ?? divisions[0];
  const name = division?.name ?? '';
  const post = useCallback((body: Record<string, unknown>) => postGenerate(api, orgQuery, division?.id, body), [api, orgQuery, division?.id]);
  const wire = (c: Partial<PlanChoice>) => ({
    gamesEach: c.gamesEach, firstWeek: c.firstWeek, weekLimit: c.weekLimit === null ? 'none' : c.weekLimit,
    // Each game as picked (null = the whole slot); untouched is left out of the request, and the server cuts to the saved length.
    gameMinutes: c.gameMinutes,
  });

  const gameRows = useMemo(() => (time && division ? rowsOf(time, r => r.use?.divisionId === division.id && r.use.kind === 'games') : []), [time, division]);
  const openRows = useMemo(() => (time ? rowsOf(time, r => !r.use) : []), [time]);
  const otherHolds = !!time && !!division && rowsOf(time, r => !!r.use && r.use.divisionId !== division.id).length > 0;
  // Each game (S8·GL3, GL4): the length picked, else the division's saved one while some slot is longer than it.
  const lengthOf = useMemo(() => lengthRows(gameRows), [gameRows]);
  const longest = useMemo(() => gameLengthFacts(lengthOf, null).longest, [lengthOf]);
  const opening = openingGameMinutes(division?.gameMinutes ?? null, longest);
  const minutes = choice.gameMinutes !== undefined ? fittingGameMinutes(choice.gameMinutes, longest) : opening.minutes;
  const facts = useMemo(() => gameLengthFacts(lengthOf, minutes), [lengthOf, minutes]);
  // The drafts' inputs held steady across renders, so each card's health and facts are worked out once per page of drafts.
  const draftTeams = useMemo(() => division?.teams.map(t => ({ id: t.id, name: t.name })) ?? [], [division]);
  const draftPractices = useMemo(() => practices.filter(x => x.divisionId === division?.id), [practices, division?.id]);
  const draftRulesNow = useMemo(() => draftRules(rules, division?.id ?? '', drafts?.choice.gamesEach ?? null), [rules, division?.id, drafts]);
  const draftMode = useMemo(() => (drafts ? { kind: 'new' as const, plan: drafts.plan } : null), [drafts]);

  /** Step 2's read for the questions as they stand (the latest answer wins; `reading` while it is out). */
  const loadPlan = useCallback(async (c: Partial<PlanChoice>) => {
    const mine = ++asked.current;
    setPlanFailed(false);
    setError(null);
    setReading(true);
    const { ok, data } = await readReply<GeneratePlanReply>(await post({ step: 'plan', ...wire(c) }));
    if (mine !== asked.current) return;
    setReading(false);
    if (ok && data) {
      setPlan(data);
      // The reply says the length it cut to; the questions keep only what was PICKED, so an untouched field stays the
      // division's saved length (its "no longer fits" line, and a length that fits again after more time, are not lost).
      const next: Partial<PlanChoice> = { ...data.choice, gameMinutes: c.gameMinutes };
      setChoice(next);
      choiceNow.current = next;
      // A number no choice offers (the division's plan, or one typed) shows in Another number's field; a number being typed
      // is left alone (its own read follows).
      setTyped(t => t ?? (data.choices.some(x => x.gamesEach === data.choice.gamesEach) ? null : String(data.choice.gamesEach)));
    } else {
      if (data?.error) setError(data.error);
      setPlanFailed(true);
    }
  }, [post]);
  const toQuestions = (fresh = false) => {
    setError(null);
    setLevel('questions');
    if (fresh || !plan) { setPlan(null); void loadPlan(choiceNow.current); }
  };
  /** Each game changed: step 2 is worked out again from the time cut to it, opening on the planner's opening (a games each
   *  the new time cannot hold is not kept). */
  const pickLength = (m: number | null) => {
    // A step 2 read still out answers the length left behind (Next, then Back at once): dropped, as on a division change.
    asked.current += 1;
    setReading(false);
    setPlanFailed(false);
    const c: Partial<PlanChoice> = { ...choiceNow.current, gameMinutes: m, gamesEach: undefined };
    choiceNow.current = c;
    setChoice(c);
    setTyped(null);
    setPlan(null);
    setDrafts(null);
  };
  /** One question changed: merged into the questions as they stand NOW (a timer's call never undoes a newer change). */
  const ask = (next: Partial<PlanChoice>) => {
    const c = { ...choiceNow.current, ...next };
    choiceNow.current = c;
    setChoice(c);
    void loadPlan(c);
  };
  // Another number: read once the typing stops; leaving step 2 drops a read not yet asked.
  useEffect(() => {
    if (typed == null || level !== 'questions') return;
    const n = Number(typed);
    if (!Number.isInteger(n) || n < 1 || n === choiceNow.current.gamesEach) return;
    const t = setTimeout(() => ask({ gamesEach: n }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reads on the typed number and the step only
  }, [typed, level]);

  if (!division) {
    return (
      <KitDialog kind="form" title={W.titleTime} onClose={onClose}
        footer={<button type="button" className="btn btn-lime" onClick={onClose}>{W.close}</button>}>
        <p>{W.noneLeft}</p>
      </KitDialog>
    );
  }

  const pickDivision = (id: string) => {
    setDivisionId(id);
    // A read still out for the division left behind is dropped (its answer is another division's), and so is its state.
    asked.current += 1;
    choiceNow.current = {};
    setPlan(null); setDrafts(null); setPicked(new Set()); setError(null); setChoice({}); setTyped(null);
    setReading(false); setPlanFailed(false); setDraftsFailed(false); setRemade(false);
  };
  const errorLine = error && <p className={repKit.formError} role="alert">{error}</p>;

  /** k3's Next: the rows ticked become this division's game time (House league's time's own write), then step 2. */
  async function giveAndGoOn() {
    if (!time) return;
    const changes = openRows.filter(r => picked.has(r.key)).flatMap(r => rowChanges(r.row, { divisionId: division.id, kind: 'games' }));
    setBusy(true);
    setError(null);
    const { ok, data } = await readReply<unknown>(await fetch(`${api}/time${orgQuery}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ changes }),
    }).catch(() => null));
    await onTimeChanged();
    setBusy(false);
    if (!ok) { setError(data?.error ?? LEAGUE_TIME_WORDS.giveFailed); return; }
    setPicked(new Set());
    toQuestions(true);
  }

  async function makeDrafts(page: number, again = false) {
    if (!plan) return;
    setMaking(true);
    setDraftsFailed(false);
    setError(null);
    const { ok, data } = await readReply<GenerateDraftsReply>(await post({ step: 'drafts', ...wire({ ...plan.choice, gameMinutes: choiceNow.current.gameMinutes }), page }));
    setMaking(false);
    if (!ok || !data) {
      if (data?.error) setError(data.error);
      setDraftsFailed(true);
      return;
    }
    // S3·9: the choice no longer fits at all — back to step 2, which says why.
    if (data.plan.block || !data.drafts.length) { setRemade(false); toQuestions(true); return; }
    setDrafts(data);
    setChosen(0);
    setRemade(again);
    setLevel('drafts');
  }

  async function save() {
    const d = drafts?.drafts[chosen];
    if (!drafts || !d) return;
    setBusy(true);
    setError(null);
    const { ok, data } = await readReply<GenerateSaveReply>(await post({ step: 'save', ...wire({ ...drafts.choice, gameMinutes: choiceNow.current.gameMinutes }), seed: d.seed, fingerprint: d.fingerprint }));
    setBusy(false);
    if (ok && data) {
      onSaved(W.saved(data.saved), permitAfterSave(data.permitLines, 'game'), division.id);
      return;
    }
    // S3·9: the time changed under the drafts — make them again on the time the division has now, nothing saved.
    if (data?.code === 'changed' || data?.code === 'blocked') { void makeDrafts(0, true); return; }
    setError(data?.error ?? W.failed);
  }

  const back = (to: Level) => <button type="button" className="btn btn-outline" onClick={() => { setError(null); setLevel(to); }} disabled={busy || making}>{W.back}</button>;
  const cancel = <DialogCancel>{W.cancel}</DialogCancel>;
  const divisionLine = (
    <div className={g.division}>
      {divisions.length > 1 && level === 'time' ? (
        <label className={ck.field}>
          <span className={ck.label}>{W.division}</span>
          <select className={ck.select} value={division.id} onChange={e => pickDivision(e.target.value)} disabled={busy}>
            {divisions.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
      ) : <span className={ck.rowTitle}>{name}</span>}
      <span className={g.figure}>{W.teams(division.teams.length)}</span>
    </div>
  );

  let eyebrow = W.eyebrow(seasonName, 1);
  let title: string = W.titleTime;
  let body: React.ReactNode;
  let footer: React.ReactNode;
  let footerStart: React.ReactNode = null;

  if (level === 'time') {
    if (!time) {
      body = <>{divisionLine}<LoadingState inline label="Loading house league’s time…" /></>;
      footer = cancel;
    } else if (gameRows.length) {
      // c1: the division's game time, as House league's time gave it, counted in game slots at Each game's length.
      const dates = [...new Set(gameRows.map(r => r.dates))].join('; ');
      body = <>
        {errorLine}
        {divisionLine}
        <h3 className={s.stretchTitle}>{W.gameTime(name)}</h3>
        <div className={ck.list}>
          {gameRows.map(({ key, row }) => (
            <div key={key} className={ck.row}>
              <div className={ck.rowMain}>
                <span className={s.detail}>{row.detail}</span>
                <span className={s.hoursUnder}>{W.gamesAWeek(facts.aWeek.get(key) ?? 0)}</span>
              </div>
              <span className={s.hours}>{W.gamesAWeek(facts.aWeek.get(key) ?? 0)}</span>
            </div>
          ))}
        </div>
        <p className={`${ck.hint} ${ck.tableNote}`}>{W.slotsInAll(dates, facts.inAll)}</p>
        <GameLengthField id="generate-each-game" value={minutes} facts={facts}
          noLongerFits={choice.gameMinutes === undefined ? opening.noLongerFits : null} onChange={pickLength} />
        <div className={s.more}>
          <button type="button" className={s.lineDoor} onClick={() => onOpenTime(division.id, choice)}>{W.changeIt}</button>
        </div>
      </>;
      footerStart = <span>{W.nothingSavedYet}</span>;
      footer = <>{cancel}<button type="button" className="btn btn-lime" onClick={() => toQuestions()}>{W.next}</button></>;
    } else if (openRows.length) {
      // k3: none yet — give it some of house league's time not given yet, a row at a time.
      body = <>
        {errorLine}
        {divisionLine}
        <p className={s.emptyNote}>{W.noTime(name)}</p>
        <fieldset className={s.choices}>
          <legend className={s.stretchTitle}>{W.notGiven}</legend>
          {openRows.map(({ key, row }) => (
            <label key={key} className={s.choice}>
              <input type="checkbox" checked={picked.has(key)} disabled={busy}
                onChange={() => setPicked(p => { const n = new Set(p); if (n.has(key)) n.delete(key); else n.add(key); return n; })} />
              <span className={ck.rowMain}><span>{row.detail}</span></span>
              <span className={g.figure}>{W.slots(slotCount(row))}</span>
            </label>
          ))}
        </fieldset>
        <p className={`${ck.hint} ${ck.tableNote}`}>
          {W.notOffered}
          <button type="button" className={s.lineDoor} onClick={() => onOpenTime(division.id, choice)}>{W.divideFirst}</button>.
        </p>
      </>;
      footerStart = <span>{W.givenFoot(name)}</span>;
      footer = <>{cancel}<button type="button" className="btn btn-lime" disabled={busy || picked.size === 0} onClick={() => void giveAndGoOn()}>{busy ? W.giving : W.giveTime(name)}</button></>;
    } else {
      // k4: nothing to give. An owner or an admin gives house league more; a league admin is told who can. Stage 6: the
      // lime door opens House league's time on its add form, for both (the old door went to the club's Schedules).
      const noneGiven = time.sources.length === 0;
      const addDoor = givesTime ? (noneGiven ? LEAGUE_TIME_WORDS.giveSome : LEAGUE_TIME_WORDS.giveMore) : OWN_TIME_WORDS.door;
      body = <>
        {divisionLine}
        <div className={s.empty}>
          {givesTime
            ? <><p className={s.emptyNote}>{noneGiven ? LEAGUE_TIME_WORDS.noneGivenClub : LEAGUE_TIME_WORDS.noneLeftClub}</p>
                {onAddTime && <p className={ck.hint}>{noneGiven ? LEAGUE_TIME_WORDS.noneGivenClubHint : W.noneLeftClubHint}</p>}</>
            : <p className={s.emptyNote}>{noneGiven ? LEAGUE_TIME_WORDS.noneGivenLeagueAdmin : W.noneLeftLeagueAdmin}</p>}
          {canAsk && noneGiven && <AskForTime api={api} orgQuery={orgQuery} askedAt={time.askedAt ?? null} />}
          {!givesTime && otherHolds && (
            <button type="button" className={s.lineDoor} onClick={() => onOpenTime(division.id, choice)}>{W.takeBack}</button>
          )}
        </div>
      </>;
      footerStart = <span>{givesTime ? LEAGUE_TIME_WORDS.nothingSaved : W.nothingSaved}</span>;
      footer = onAddTime
        ? <><button type="button" className="btn btn-outline" onClick={onClose}>{W.close}</button>
            <button type="button" className="btn btn-lime" onClick={() => onAddTime(division.id, choice)}>{addDoor}</button></>
        : <button type="button" className="btn btn-lime" onClick={onClose}>{W.close}</button>;
    }
  } else if (level === 'questions') {
    // Tabs 1 and 2: the three questions, and what the choice holds.
    eyebrow = W.eyebrow(seasonName, 2);
    title = W.titleQuestions;
    const p = plan?.plan ?? null;
    const another = typed != null;
    // The lines under the questions are not yet the answer to them: a read is out, or a typed number has no read yet.
    const settling = reading || (another && Number(typed) !== plan?.choice.gamesEach);
    const block = p?.block ?? null;
    // More time is the way on: too few slots, two games in a day, or an odd number with no even one that fits either side.
    const needsTime = !!block && (block.kind === 'short' || block.kind === 'crowded' || (block.kind === 'odd' && !block.below && !block.above));
    const giveDoor = <button type="button" className={s.lineDoor} onClick={() => onOpenTime(division.id, choice)}>{W.giveMoreTime(name)}</button>;
    body = <>
      {errorLine}
      {divisionLine}
      {!plan && !planFailed && <LoadingState inline label="Loading the choices…" />}
      {plan && (
        <fieldset className={g.each}>
          <legend className={ck.label}>{W.eachTeamPlays}</legend>
          {plan.choices.map(c => (
            <label key={c.gamesEach} className={g.eachRow}>
              <input type="radio" name="generate-games-each" checked={!another && (choice.gamesEach ?? plan.choice.gamesEach) === c.gamesEach}
                onChange={() => { setTyped(null); ask({ gamesEach: c.gamesEach }); }} />
              <span className={g.eachGames}>{W.choiceGames(c)}</span>
              <span className={g.eachWhy}>{W.choiceWhy(c)}</span>
            </label>
          ))}
          {/* Another number's field sits in its own row, always there: typing in it picks the row. */}
          <div className={g.eachRow}>
            <label className={g.eachAnother}>
              <input type="radio" name="generate-games-each" checked={another}
                onChange={() => setTyped(String(choice.gamesEach ?? plan.choice.gamesEach))} />
              <span>{W.another}</span>
            </label>
            <input className={`${ck.input} ${g.eachNumber}`} type="number" inputMode="numeric" min={1} max={99} aria-label={W.gamesEachField}
              value={typed ?? ''} onChange={e => setTyped(e.target.value)} />
          </div>
        </fieldset>
      )}
      {plan && (
        <div className={g.questions}>
          <label className={ck.field}>
            <span className={ck.label}>{W.firstGames}</span>
            <select className={ck.select} value={plan.choice.firstWeek ?? plan.weeks[0]?.monday ?? ''}
              onChange={e => ask({ firstWeek: e.target.value === plan.weeks[0]?.monday ? null : e.target.value })}>
              {plan.weeks.map(w => <option key={w.monday} value={w.monday}>{W.weekOf(w.day)}</option>)}
            </select>
          </label>
          <label className={ck.field}>
            <span className={ck.label}>{W.inAWeek}</span>
            <select className={ck.select} value={limitValue(plan.choice.weekLimit)}
              onChange={e => ask({ weekLimit: e.target.value === 'none' ? null : (Number(e.target.value) as 1 | 2) })}>
              {WEEK_LIMITS.map(l => <option key={limitValue(l)} value={limitValue(l)}>{W.limit(l)}</option>)}
            </select>
          </label>
        </div>
      )}
      {p && !block && (
        <div className={g.hints}>
          {questionLines(p, division.teams.length).map(h => <p key={h} className={ck.hint}>{h}</p>)}
          {plan?.needs && <p className={ck.hint}>{needsWords(plan.needs, name, p.slotCount)} {giveDoor}</p>}
        </div>
      )}
      {block && (
        <div className={`${ck.notice} ${ck.noticeWarn}`} role="status">
          <AlertTriangle size={14} aria-hidden />
          <span>
            <b>{block.kind === 'short' ? W.blockShort(block.needed, name, block.have, block.lastDay ? formatStoredDate(block.lastDay, { withYear: false }) : null)
              : block.kind === 'odd' ? W.blockOdd(block.teams)
                : block.kind === 'weeks' ? W.blockWeeks(block.limit, name, block.most)
                  : block.kind === 'crowded' ? W.blockCrowded(block.placed, block.needed)
                    : block.kind === 'teams' ? W.blockTeams(name) : W.blockNone}</b>
            {' '}{needsTime ? W.shortHint(name, plan?.most ?? 0)
              : block.kind === 'odd' ? W.oddHint(block.below, block.above)
                : block.kind === 'weeks' ? W.weeksHint : null}
          </span>
        </div>
      )}
      {(planFailed || draftsFailed) && <p className={ck.hint} role="status">{W.draftsFailed}</p>}
    </>;
    footerStart = <span>{block ? W.nothingSaved : W.nothingSavedYet}</span>;
    // One lime: Generate drafts, or Give more time when the choice needs more time; none when nothing can go ahead (b5).
    const lime = planFailed
      ? <button type="button" className="btn btn-lime" onClick={() => void loadPlan(choice)}>{W.tryAgain}</button>
      : needsTime
        ? <button type="button" className="btn btn-lime" onClick={() => onOpenTime(division.id, choice)}>{W.giveMoreTime(name)}</button>
        : block ? null
          : <button type="button" className="btn btn-lime" onClick={() => void makeDrafts(0)} disabled={making || !plan || settling}>
              {making ? W.makingDrafts : draftsFailed ? W.tryAgain : W.generateDrafts}
            </button>;
    footer = <>{back('time')}{lime}</>;
  } else if (drafts && draftMode) {
    // Tab 3: the drafts, in the whole window.
    eyebrow = W.eyebrow(seasonName, 3);
    title = W.titleDrafts;
    const d = drafts.drafts[chosen] ?? drafts.drafts[0];
    const n = d?.games.length ?? 0;
    body = <>
      {errorLine}
      {/* "Three more drafts", or the remake after a refused save, didn't finish: said here, where the drafts are. */}
      {draftsFailed && !error && <p className={repKit.formError} role="alert">{W.draftsFailed}</p>}
      <GenerateDrafts
        divisionId={division.id} divisionName={name} teams={draftTeams}
        drafts={drafts.drafts} shared={drafts.shared} first={drafts.page * DRAFTS_A_PAGE} more={drafts.more}
        chosen={chosen} onChoose={setChosen} onMore={() => void makeDrafts(drafts.page + 1)} busy={busy || making}
        notice={remade ? { lead: W.changedLead(name), rest: W.changedRest(name) } : null}
        practices={draftPractices} rules={draftRulesNow}
        mode={draftMode} place={place} onSeePermit={onSeePermit}
        statement={{ lead: W.saveLead(n, name), rest: W.saveRest(drafts.choice.gamesEach, name, drafts.choice.gameMinutes ?? null) }}
      />
    </>;
    footer = <>{back('questions')}<button type="button" className="btn btn-lime" onClick={() => void save()} disabled={busy || making || !d}>{busy ? W.saving : W.save(n)}</button></>;
  }

  return (
    <KitDialog kind="form" size={level === 'drafts' ? 'xwide' : 'medium'} eyebrow={eyebrow} title={title} onClose={onClose} busy={busy || making}
      levelKey={`${level}:${division.id}`} footer={footer} footerStart={footerStart}>
      {(level === 'time' ? time : level === 'drafts' || plan) && <BestOnAComputer />}
      {body}
    </KitDialog>
  );
}
