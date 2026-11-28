'use client';
/**
 * THE DRAFTS STEP — Generate games and Generate the rest (Scheduling, end to end, Stage 3: ruling 4 and asks S3·1, S3·9 and
 * S3·10 of 2026-11-27; drawing docs/projects/active/SCHEDULING_STAGE3_DRAWINGS.html tabs 3, 5 and 6). Laid out as the club's
 * New schedule lays out its drafts (components/admin/kit/club/schedules/NewScheduleWindow.tsx, its `sch` classes): the cards
 * down the left, the chosen draft beside them, read By team, By week or Who plays whom (the shipped white switch), and the
 * statement under it. A warning every draft has sits once above the cards, across the window (c9).
 *
 * The score on a card is the server's (it ranked by it). Its lines and By team are worked out here by the SAME functions on
 * the SAME games (Schedule health, then Stage 2's facts) with the page's practices, so they agree with it while the page's
 * read is current (a practice changed in another tab since the page read is the one way they can differ). By team leaves out Next game and
 * Against (the opening game is on the card), and a row opens nothing until the games are saved (c6).
 * On a phone the cards stack above the chosen draft and show only their score and what is amber or their own (S3·10).
 */
import { useMemo, useState } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { ViewSwitch } from '@/components/coaches/kit';
import ck from '../../ClubKit.module.css';
import { repKit } from '../../RepKit';
import sch from '../../schedules/Schedules.module.css';
import { Statement } from '../../schedules/ScheduleParts';
import bt from './ByTeam.module.css';
import g from './GenerateGames.module.css';
import { WhoPlaysWhomTable } from './ByTeamView';
import { SeePermitDoor } from './useLeagueLine';
import { BY_TEAM_WORDS, byTeamColumns } from '@/lib/league-by-team-words';
import { buildLeagueScheduleHealth, type LeagueHealthGame, type LeagueHealthPractice, type LeagueHealthRules } from '@/lib/league-schedule-health';
import { leagueDivisionFacts } from '@/lib/league-team-facts';
import { draftCardLines, draftHealthGames, noStop, restCardLines, seasonAfter, type CardLine } from '@/lib/league-generate-drafts';
import { GENERATE_WORDS as W, warningWords, type GenerateDraft, type GenerateWarning, type PlanSummary } from '@/lib/league-game-generator';
import { orgDayKey, utcToZonedInputs } from '@/lib/timezone';
import { dayWords } from '@/lib/calendar-recipe';
import { formatTimeRange } from '@/lib/utils';
import { weekdayOf } from '@/lib/permit-time';

type Lens = 'team' | 'week' | 'who';
const cls = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(' ');
/** By week shows this many weeks, then a door for the rest. */
const WEEKS_SHOWN = 2;

export default function GenerateDrafts(p: {
  divisionId: string;
  divisionName: string;
  teams: readonly { id: string; name: string }[];
  drafts: readonly GenerateDraft[];
  shared: readonly GenerateWarning[];
  /** The first card's number on this page (page × 3), for its name. */
  first: number;
  more: boolean;
  chosen: number;
  onChoose: (i: number) => void;
  onMore: () => void;
  busy: boolean;
  /** A notice above the cards (S3·9: the drafts were made again). */
  notice: { lead: string; rest: string } | null;
  /** The division's practices and the rules the drafts are scored by (the plan already the draft's games each). */
  practices: readonly LeagueHealthPractice[];
  rules: LeagueHealthRules;
  /** Generate games: the plan the drafts share. Generate the rest: the division's games, the plan, and its open slots from now
   *  (a draft leaves open what its games don't take). */
  mode: { kind: 'new'; plan: PlanSummary } | { kind: 'rest'; existing: readonly LeagueHealthGame[]; plan: number; open: number };
  place: (venueId: string, facilityId: string | null, sectionMask?: number) => string;
  onSeePermit: (permitId: string) => void;
  statement: { lead: string; rest?: string };
}) {
  const [lens, setLens] = useState<Lens>('team');
  const [allWeeks, setAllWeeks] = useState(false);
  const team = useMemo(() => {
    const m = new Map(p.teams.map(t => [t.id, t.name]));
    return (id: string) => m.get(id) ?? '';
  }, [p.teams]);
  // A place as the card says it: the slot's own name ("Diamond 2"), the page's words for any other.
  const { place: pagePlace } = p;
  const place = useMemo(() => {
    const m = new Map<string, string>();
    for (const d of p.drafts) for (const x of d.games) m.set(`${x.venueId}|${x.facilityId ?? ''}|${x.sectionMask ?? 0}`, x.place);
    return (v: string, f: string | null, s?: number) => m.get(`${v}|${f ?? ''}|${s ?? 0}`) ?? pagePlace(v, f, s);
  }, [p.drafts, pagePlace]);
  const healthTeams = useMemo(() => p.teams.map(t => ({ id: t.id, name: t.name, divisionId: p.divisionId })), [p.teams, p.divisionId]);
  const [nowMs] = useState(() => Date.now());

  // Each draft read the way the Schedule tab will read it once saved.
  const read = useMemo(() => p.drafts.map(d => {
    const games = p.mode.kind === 'rest' ? seasonAfter(p.divisionId, p.mode.existing, d.games) : draftHealthGames(p.divisionId, d.games);
    const health = buildLeagueScheduleHealth({ games, practices: p.practices, teams: healthTeams, rules: p.rules });
    const facts = leagueDivisionFacts({ games, practices: p.practices, health, nowMs }).find(f => f.divisionId === p.divisionId) ?? null;
    return { health, facts };
  }), [p.drafts, p.mode, p.divisionId, p.practices, p.rules, healthTeams, nowMs]);
  const everyHundred = p.drafts.length > 0 && p.drafts.every(d => d.score === 100);
  const lines = (i: number): CardLine[] => {
    const d = p.drafts[i];
    const { health, facts } = read[i];
    const own: CardLine[] = d.warnings.map(w => ({ text: noStop(warningWords(w, p.divisionName, team)), tone: 'amber' }));
    if (p.mode.kind === 'rest') {
      return [...restCardLines({ divisionId: p.divisionId, games: d.games, health, plan: p.mode.plan, openLeft: Math.max(0, p.mode.open - d.games.length), team, place }), ...own];
    }
    return [...draftCardLines({ divisionId: p.divisionId, games: d.games, health, facts, plan: p.mode.plan, team, place, ownLine: everyHundred }), ...own];
  };

  const chosen = p.drafts[p.chosen] ?? p.drafts[0];
  const facts = read[p.chosen]?.facts ?? read[0]?.facts ?? null;
  // By team: Stage 2's columns, without Next game and Against (c6).
  const columns = facts ? byTeamColumns(facts, team).filter(c => c.key !== 'next' && c.key !== 'against') : [];
  const startCols = columns.filter(c => c.start);
  const T = BY_TEAM_WORDS.table;
  const said = (c: (typeof columns)[number], t: NonNullable<typeof facts>['teams'][number]) => {
    const v = c.value(t);
    return c.dash && !v ? T.none : v;
  };

  // By week: the chosen draft's games (in Generate the rest, the new and moved ones) by day.
  const days = useMemo(() => {
    const out = new Map<string, GenerateDraft['games']>();
    for (const x of [...(chosen?.games ?? [])].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))) {
      const k = orgDayKey(x.scheduledAt);
      out.set(k, [...(out.get(k) ?? []), x]);
    }
    return [...out];
  }, [chosen]);
  const shownDays = allWeeks ? days : days.slice(0, WEEKS_SHOWN);
  const weekdays = new Set(days.map(([d]) => weekdayOf(d)));
  const oneWeekday = weekdays.size === 1 ? [...weekdays][0] : null;

  return (
    <div className={sch.drafts}>
      {p.notice && (
        <p className={cls(ck.notice, ck.noticeWarn, sch.draftsSpan)} role="status">
          <AlertTriangle size={14} aria-hidden /><span><b>{p.notice.lead}</b> {p.notice.rest}</span>
        </p>
      )}
      {p.shared.map(w => (
        <p key={JSON.stringify(w)} className={cls(ck.notice, ck.noticeWarn, sch.draftsSpan)}>
          <AlertTriangle size={14} aria-hidden />
          <span>
            <b>{W.sharedLead(warningWords(w, p.divisionName, team))}</b>
            {w.kind === 'permit' && w.line && <> {w.line} <SeePermitDoor permitId={w.permitId} onOpen={p.onSeePermit} /></>}
          </span>
        </p>
      ))}
      <div className={sch.cards} role="group" aria-label="Drafts">
        {p.drafts.map((d, i) => (
          <div key={d.seed} className={sch.card} data-chosen={p.chosen === i || undefined}>
            <button type="button" className={sch.cardPick} aria-pressed={p.chosen === i} aria-describedby={`draft-lines-${d.seed}`} onClick={() => p.onChoose(i)}>
              <span className={sch.cardHead}><b>{W.draftName(p.first + i)}</b><span className={sch.score}>{d.score}<small>/100</small></span></span>
            </button>
            <ul id={`draft-lines-${d.seed}`} className={sch.measures}>
              {lines(i).map(line => (
                <li key={line.text} className={line.tone === 'amber' ? sch.amber : line.tone === 'good' ? g.goodLine : undefined}>
                  {line.tone === 'good' && <Check size={13} aria-hidden className={sch.good} />}
                  {line.tone === 'amber' && <AlertTriangle size={13} aria-hidden />}
                  {line.text}
                </li>
              ))}
            </ul>
          </div>
        ))}
        {p.more && <button type="button" className={sch.door} onClick={p.onMore} disabled={p.busy}>{W.threeMore}</button>}
      </div>

      <div className={sch.chosen}>
        <div className={sch.lensLine}>
          <ViewSwitch<Lens> views={[{ id: 'team', label: W.byTeam }, { id: 'week', label: W.byWeek }, { id: 'who', label: W.whoPlaysWhom }]}
            value={lens} onChange={setLens} label={W.readDraft} />
        </div>
        {lens === 'team' && facts && (
          <>
            <div className={cls(repKit.tableFrame, repKit.deskOnly)}>
              <table className={repKit.table} aria-label={T.label(p.divisionName)}>
                <thead>
                  <tr>
                    <th scope="col" rowSpan={startCols.length ? 2 : 1} className={bt.lead}>{T.team}</th>
                    {columns.map(c => c.start
                      ? c === startCols[0] && <th key="starting" scope="colgroup" colSpan={startCols.length} className={bt.groupHead}>{T.startingAt}</th>
                      : <th key={c.key} scope="col" rowSpan={startCols.length ? 2 : 1} className={cls(c.num && repKit.num, bt.lead)}>{c.label}</th>)}
                  </tr>
                  {startCols.length > 0 && <tr>{startCols.map(c => <th key={c.key} scope="col" className={cls(repKit.num, bt.clock)}>{c.label}</th>)}</tr>}
                </thead>
                <tbody>
                  {facts.teams.map(t => (
                    <tr key={t.teamId}>
                      <td className={bt.gridName}>{t.name}</td>
                      {columns.map(c => (
                        <td key={c.key} className={cls(c.num && repKit.num, c.dash && !c.value(t) ? repKit.dim : c.off?.(t) && bt.amber)}>{said(c, t)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className={cls(bt.rows, repKit.phoneOnly)} aria-label={T.label(p.divisionName)}>
              {facts.teams.map(t => (
                <li key={t.teamId} className={g.draftRow}>
                  <span className={bt.rowHead}>{t.name}</span>
                  <dl className={bt.facts}>
                    {columns.filter(c => !c.line).map(c => <div key={c.key}><dt>{c.label}</dt><dd className={(c.off?.(t) && bt.amber) || undefined}>{said(c, t)}</dd></div>)}
                  </dl>
                </li>
              ))}
            </ul>
          </>
        )}
        {lens === 'week' && (
          <div className={g.weekList}>
            {shownDays.map(([d, list]) => (
              <section key={d}>
                <h4 className={g.weekDay}>{dayWords(d)}</h4>
                {list.map(x => (
                  <div key={x.slotId} className={g.weekGame}>
                    <span>{formatTimeRange(utcToZonedInputs(x.scheduledAt).time, utcToZonedInputs(x.endsAt).time)}</span>
                    <span><b>{team(x.homeTeamId)}</b> vs <b>{team(x.awayTeamId)}</b></span>
                    <span className={repKit.dim}>{x.place}</span>
                  </div>
                ))}
              </section>
            ))}
            {!allWeeks && days.length > WEEKS_SHOWN && (
              <button type="button" className={sch.door} onClick={() => setAllWeeks(true)}>{W.showDays(days.length - WEEKS_SHOWN, oneWeekday)}</button>
            )}
          </div>
        )}
        {lens === 'who' && facts && <WhoPlaysWhomTable facts={facts} finished={false} className={g.whoFrame} />}
        <Statement lead={p.statement.lead} rest={p.statement.rest} />
      </div>
    </div>
  );
}
