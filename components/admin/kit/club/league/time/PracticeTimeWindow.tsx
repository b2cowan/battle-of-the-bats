'use client';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { AlertTriangle, Check, Pencil, Trash2 } from 'lucide-react';
import KitDialog, { DialogReason } from '../../KitDialog';
import ck from '../../ClubKit.module.css';
import { RecordAction, repKit, useDeferredLoad } from '../../RepKit';
import LoadingState from '@/components/shared/LoadingState';
import { hoursAWeek, partsShapes, placesWords } from '@/lib/league-time';
import {
  planPractices, splitFieldsOf, PRACTICE_MINUTES, PRACTICES_A_WEEK, TEAMS_AT_ONCE, PRACTICE_TIME_WORDS as W,
  type PracticeSettings, type PracticeTimeRead,
} from '@/lib/league-practice-time';
import { joinWithAnd } from '@/lib/utils';
import { practiceFigures } from '@/lib/league-practice-figures';
import PracticeFiguresTable from './PracticeFiguresTable';
import { handOutAgainCounts, predictHandOut, PRACTICE_TELL_WORDS as TW } from '@/lib/league-practice-tell';
import {
  partnersKey, practiceRuleProblems, ruleIsHere, teamLabel, MAX_PRACTICE_RULES, PRACTICE_RULE_WORDS as RW,
} from '@/lib/league-practice-rules';
import type { PracticeRule } from '@/lib/league-practice-time';
import { PickField } from '../../PermitWindows';
import sch from '../../schedules/Schedules.module.css';
import s from './LeagueTime.module.css';
import p from './PracticeTime.module.css';

/** A rule as the window edits it: a key for React and the open row, and `shown` when this window shows it — it named
 *  one of this division's teams when the window took the rules, or it was added here. Fixed for the draft's life, so a
 *  rule never vanishes mid-edit when its last team of this division is unticked (it is held instead: /review 2026-11-27). */
type RuleDraft = PracticeRule & { key: string; shown?: true };
/** A rule with its teams named: the others are half-filled, never planned or sent. */
const isWhole = (x: Pick<PracticeRule, 'teamIds'>) => x.teamIds.length >= 2;
let ruleSeq = 0;
const newRuleKey = () => `r${++ruleSeq}`;

/**
 * PRACTICE TIME (Club Tier Stage 11b Part 4, frame h1; words HOUSE_LEAGUE_STAGE9D2_11B_COPY.md "Practice time (h1)"). A
 * division's practice time, from house league's time, handed to its teams: each practice's length and teams at once are
 * two dropdowns, and the result line answers as they change — the window plans with the same pure planner the server
 * plans with again (lib/league-practice-time.ts). The lime hands them out; families aren't emailed by it — the page opens
 * the Tell step next (House League 9d-3, PracticeTellWindow), where nothing goes until Send is pressed.
 * ⚖ HAND OUT AGAIN (9d3·6): when any team's families were already told, the lime first asks, with how many of those
 * teams the hand-out changes — the planner's rows against what they were told, before anything is written.
 *
 * ⚖ "+ Give U12 more time" is House league's time opened on U12 practice time's piece — the page mounts that window and
 * brings this one back after it (`onGiveMore`), never a second copy of its logic.
 * ⚖ The owner, an admin and a league admin on a live season reach it (Tools › Practice time); a registrar never does.
 * ⚖ A hand-out says what it saw (its slots and teams): when either changed underneath, the server refuses `changed` and
 * the window reads again, so the practices written are the ones the lime counted.
 * ⚖ TEAMS AT THE SAME TIME (Club schedules Stage 3, round 2 Ask 6 A, tab 7): the season's rules under "Hand it to the
 * teams", any division's teams; each rule shown in every division it names; a line per rule in the result; refused on
 * entry by the same function the server asks (lib/league-practice-rules.ts). Saved by Hand out, with the practices
 * (owner 2026-11-27): Cancel drops what was added. The rules of other divisions ride along unchanged.
 * ⚖ THE LAYOUT (owner 2026-11-28, "build all 5"): two halves with a divider; the door to more time sits on the first
 * half's heading; the second half reads settings (the dropdowns, then the rules) and then the answer. A good answer is a
 * plain line with a check; only a short one is boxed, in amber.
 * ⚖ EACH TEAM'S PRACTICES (Scheduling, end to end, Stage 4, ruling 7; S4·1–S4·3, owner 2026-11-29): under the answer, a row
 * a team (PracticeFiguresTable), read off the same plan the lime hands out, so it changes with every setting and rule.
 */
export default function PracticeTimeWindow({ orgSlug, seasonId, seasonName, divisionId, divisionName, onClose, onGiveMore, onHandedOut }: {
  orgSlug: string;
  seasonId: string;
  seasonName: string;
  divisionId: string;
  divisionName: string;
  onClose: () => void;
  /** Opens House league's time on this division's practice time; this window comes back when it closes. */
  onGiveMore: () => void;
  /** The practices landed: the page reads its practices again. */
  onHandedOut: () => void;
}) {
  const [read, setRead] = useState<PracticeTimeRead | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [settings, setSettings] = useState<PracticeSettings | null>(null);
  const [again, setAgain] = useState<{ told: number; change: number; same: number } | null>(null);
  /** The season's same-time rules as this window holds them (saved by Hand out; Cancel drops them). */
  const [rules, setRules] = useState<RuleDraft[]>([]);
  /** The stored version the drafts were taken from. A hand-out sends THIS, never the latest read's: a `changed` reload
   *  keeps the drafts, so sending the reload's version would save them over a list another hand-out saved since (/review
   *  2026-11-27). A newer save is refused `rules_changed` and the window takes the saved rules. */
  const [rulesVersion, setRulesVersion] = useState(0);
  const [openRule, setOpenRule] = useState<string | null>(null);
  const url = `/api/admin/house-league/seasons/${seasonId}/practice-time?orgSlug=${encodeURIComponent(orgSlug)}`;

  const load = useCallback(async (freshRules: boolean) => {
    const r = await fetch(`${url}&divisionId=${encodeURIComponent(divisionId)}`, { cache: 'no-store' }).catch(() => null);
    const data = r ? await r.json().catch(() => null) : null;
    if (!r?.ok || !data) { setFailed((data as { error?: string } | null)?.error ?? W.loadFailed); return null; }
    const next = data as PracticeTimeRead;
    setRead(next);
    // The stored rules replace the window's only on the first read and when another hand-out saved them meanwhile.
    if (freshRules) {
      setRules(next.rules.list.map(x => ({
        key: newRuleKey(), teamIds: x.teamIds, when: x.when, ...(ruleIsHere(x, divisionId, next.rules.teams) ? { shown: true as const } : {}),
      })));
      setRulesVersion(next.rules.version);
      setOpenRule(null);
    }
    return next;
  }, [url, divisionId]);

  useDeferredLoad(true, useCallback(async () => {
    const data = await load(true);
    if (data) setSettings(data.settings);
  }, [load]));

  const ruleTeams = read?.rules.teams;
  const labels = useMemo(() => new Map((ruleTeams ?? []).map(t => [t.id, teamLabel(t)])), [ruleTeams]);
  const labelOf = useCallback((id: string) => labels.get(id) ?? '', [labels]);
  /** The Teams list: this division's teams first, then every other division's, each named with its division (note 2). */
  const teamOptions = useMemo(() => (ruleTeams ?? [])
    .map(t => ({ id: t.id, label: labels.get(t.id) ?? '', here: t.divisionId === divisionId, division: t.divisionName }))
    .sort((a, b) => Number(b.here) - Number(a.here) || a.division.localeCompare(b.division, 'en-CA', { numeric: true })
      || a.label.localeCompare(b.label, 'en-CA', { numeric: true })), [ruleTeams, labels, divisionId]);
  const whole = useMemo(() => rules.filter(isWhole), [rules]);
  /** Each whole rule's refusal: named none of this division's teams, or the shared ones. */
  const held = useMemo(() => {
    if (!read || !settings) return new Map<string, string>();
    const out = new Map<string, string>();
    const problems = practiceRuleProblems({
      rules: whole, teams: read.rules.teams, divisionId, mine: { slots: read.slots, settings }, others: read.rules.others,
    });
    whole.forEach((x, i) => {
      if (!ruleIsHere(x, divisionId, read.rules.teams)) out.set(x.key, RW.notHere(divisionName));
      else if (problems[i]) out.set(x.key, problems[i]!.open ?? problems[i]!.short);
    });
    return out;
  }, [read, settings, whole, divisionId, divisionName]);
  /** The rules this window shows: those naming one of its teams, and those added here (round 2 tab 7, note 1). */
  const shownRules = useMemo(() => rules.filter(x => x.shown), [rules]);
  /** The rules the plan reads: whole and not refused — by content, so an edit that changes none of them (a half-filled
   *  rule's first team, a refused rule's When) doesn't plan the division again. */
  const planKey = JSON.stringify(whole.filter(x => !held.has(x.key)).map(x => [x.when, x.teamIds]));
  const planRules = useMemo(() => (JSON.parse(planKey) as [PracticeRule['when'], string[]][]).map(([when, teamIds]) => ({ when, teamIds })), [planKey]);

  const plan = useMemo(() => (read && settings
    ? planPractices({ slots: read.slots, teams: read.teams, settings, rules: planRules, partners: read.rules.partners })
    : null), [read, settings, planRules]);
  /** Scheduling, end to end, Stage 4: each team's practices, read off the plan's rows (lib/league-practice-figures.ts). */
  const figures = useMemo(() => (read && plan ? practiceFigures({ rows: plan.rows, slots: read.slots, teams: read.teams }) : null), [read, plan]);

  /** The lime: straight to the hand-out, or — a told team in the division — the question first (copy section B). */
  function askOrHandOut() {
    if (!read || !settings || !plan) return;
    // A rule that can't be saved stops the hand-out, as a half-filled rule stops Generate in New schedule.
    const stuck = shownRules.find(x => !isWhole(x) || held.has(x.key));
    if (stuck) { setFailed(RW.fixFirst); setOpenRule(stuck.key); return; }
    const told = new Map(Object.entries(read.told?.snapshot ?? {}).map(([t, snapshot]) => [t, { snapshot }]));
    if (told.size > 0) {
      const nowMs = Date.now();
      const predicted = predictHandOut({
        current: new Map(Object.entries(read.told?.current ?? {})), rows: plan.rows, slots: read.slots, slotIds: plan.slotIds, nowMs,
      });
      setAgain(handOutAgainCounts({ predicted, told, nowMs }));
      return;
    }
    void handOut();
  }

  async function handOut() {
    if (!read || !settings) return;
    setAgain(null);
    setBusy(true);
    setFailed(null);
    // Every whole rule of the season — those of other divisions unchanged — is saved with the practices.
    const sent = whole.map(x => ({ teamIds: x.teamIds, when: x.when }));
    const r = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        divisionId, settings, rules: sent,
        saw: {
          slotIds: read.slots.map(x => x.id), teamIds: read.teams.map(t => t.id),
          rulesVersion, partners: partnersKey(read.rules.partners, sent), partnersFrom: read.rules.partnersFrom,
        },
      }),
    }).catch(() => null);
    const data = (r ? await r.json().catch(() => null) : null) as { error?: string; code?: string } | null;
    if (r?.ok) { setBusy(false); onHandedOut(); return; }
    setFailed(data?.error ?? W.saveFailed);
    // The time or the teams moved underneath (or the floors refused a plan made on them): read again, keep the settings
    // and the rules — unless another hand-out saved the rules meanwhile, when the window takes the saved ones. The window
    // stays busy until the read lands, so nothing is edited or sent on the read it is replacing.
    if (data?.code === 'changed' || data?.code === 'slot_full' || data?.code === 'team_twice') await load(false);
    if (data?.code === 'rules_changed') await load(true);
    setBusy(false);
  }

  const rows = useMemo(() => {
    if (!read) return [];
    return partsShapes(read.slots.map(x => ({ weekday: x.weekday, start: x.start, end: x.end, place: x.place, field: x.field }))).map(shape => {
      const venues = [...new Set(read.slots.filter(x => shape.places.includes(x.place) && shape.days.includes(x.weekday)).map(x => x.venue ?? ''))].filter(Boolean);
      const isVenue = venues.length === shape.places.length && venues.every(v => shape.places.includes(v));
      // A split field's parts fold the way New schedule's box says them: "Field 1 in two sides, Field 3" (round 2 tab 6).
      // dot-join-ok: the shipped row's second line, venue · fields (two items, a quiet caption; 2E changed only the fields' words)
      return { ...shape, where: isVenue ? placesWords(shape) : `${joinWithAnd(venues)} · ${placesWords(shape)}` };
    });
  }, [read]);
  const splitFields = useMemo(() => (read ? splitFieldsOf(read.slots) : []), [read]);

  const empty = !!read && read.slots.length === 0;
  const noTeams = !!read && !empty && read.teams.length === 0;
  const count = plan?.practicesAWeek ?? 0;

  // Stage 3 (note 4): a line per rule in the result the window already has, worked out as the settings change.
  const ruleNotes = plan?.kept.map(k => <span key={`rule-${k.index}`}>{RW.kept(k, labelOf, divisionName).join(' ')}</span>) ?? null;
  let result: ReactNode = null;
  if (plan && !empty && !noTeams) {
    if (!plan.seatsAWeek) {
      result = <div className={`${ck.notice} ${ck.noticeWarn} ${p.result}`}><b>{W.tooLong(divisionName)}</b></div>;
    } else if (plan.goWithout) {
      result = (
        <div className={`${ck.notice} ${ck.noticeWarn} ${p.result}`}>
          <b>{W.shortLead(plan.practicesAWeek, read!.teams.length)}</b>
          <span>{W.shortTurns(plan.goWithout)}</span>
          {ruleNotes}
        </div>
      );
    } else {
      // The time holds fewer than the pick: the line says so, in amber.
      const fewer = settings && plan.perTeam < settings.practicesAWeek;
      const lines = (
        <>
          <b>{W.everyTeam(plan.perTeam)}{plan.openAWeek > 0 && <span className={p.desk}> {W.open(plan.openAWeek)}</span>}</b>
          {fewer && <span>{W.notRoomFor(settings.practicesAWeek)}</span>}
          {plan.openAWeek > 0 && <span className={p.phone}>{W.open(plan.openAWeek)}</span>}
          {plan.turns && <span className={p.desk}>{W.turns}</span>}
          {ruleNotes}
        </>
      );
      result = fewer
        ? <div className={`${ck.notice} ${ck.noticeWarn} ${p.result}`}>{lines}</div>
        : <div className={p.good}><Check size={16} aria-hidden /><div className={p.goodLines}>{lines}</div></div>;
    }
  }

  if (again) {
    return (
      <KitDialog kind="question" title={TW.againTitle(count)} onClose={() => setAgain(null)} busy={busy}
        footerStart={<span>{TW.againNobody}</span>}
        footer={<>
          <button type="button" className="btn btn-outline" onClick={() => setAgain(null)} disabled={busy}>{TW.keep}</button>
          <button type="button" className="btn btn-lime" onClick={() => void handOut()} disabled={busy}>{TW.again}</button>
        </>}>
        <p className={ck.hint}>{TW.againTold(again.told)}</p>
        <p className={ck.hint}><b>{TW.againChange(again.change, again.same)}</b></p>
        <p className={ck.hint}>{TW.againNext}</p>
      </KitDialog>
    );
  }

  const minutes = settings ? [...new Set([...PRACTICE_MINUTES, settings.practiceMinutes])].sort((a, b) => a - b) : [...PRACTICE_MINUTES];

  const patchRule = (key: string, patch: Partial<RuleDraft>) => {
    setFailed(null);
    setRules(list => list.map(x => (x.key === key ? { ...x, ...patch } : x)));
  };
  function addRule() {
    const key = newRuleKey();
    setRules(list => [...list, { key, teamIds: [], when: 'same', shown: true }]);
    setOpenRule(key);
  }
  function removeRule(key: string) {
    setFailed(null);
    setRules(list => list.filter(x => x.key !== key));
    setOpenRule(null);
  }
  /** A rule: its sentence and a pencil; opened, its two fields, ✓ in the pencil's spot, and Remove this rule (New
   *  schedule's rule row, the same classes). Nothing is saved until Hand out. */
  const ruleRow = (x: RuleDraft) => {
    const sentence = RW.sentence(joinWithAnd(x.teamIds.map(labelOf)), x.when);
    const problem = held.get(x.key);
    if (openRule !== x.key) {
      const unfinished = !isWhole(x);
      const said = unfinished ? `${RW.title}: ${RW.unfinished}` : problem ? `${RW.title}: ${problem}` : sentence;
      return (
        <div key={x.key} className={sch.ruleLine}>
          <span className={unfinished || problem ? sch.ruleUnfinished : sch.ruleSentence}>{said}</span>
          <button type="button" className={sch.rulePencil} aria-label={RW.edit(said)} onClick={() => setOpenRule(x.key)} disabled={busy}>
            <Pencil size={15} aria-hidden />
          </button>
        </div>
      );
    }
    const id = (f: string) => `pt-${x.key}-${f}`;
    return (
      <div key={x.key} className={sch.ruleOpen} role="group" aria-labelledby={id('title')}>
        <div className={sch.ruleLine}>
          <span id={id('title')} className={sch.ruleTitle}>{RW.title}</span>
          <button type="button" className={sch.rulePencil} aria-label={RW.done} onClick={() => setOpenRule(null)}>
            <Check size={16} aria-hidden />
          </button>
        </div>
        <div className={sch.ruleFields}>
          <PickField id={id('teams')} label={RW.teams} required options={teamOptions} selected={x.teamIds} placeholder={RW.chooseTeams}
            onChange={ids => patchRule(x.key, { teamIds: ids })} disabled={busy} />
          <label className={ck.field} htmlFor={id('when')}>
            <span className={ck.label}>{RW.when}</span>
            <select id={id('when')} className={ck.select} value={x.when} disabled={busy}
              onChange={e => patchRule(x.key, { when: e.target.value as RuleDraft['when'] })}>
              <option value="same">{RW.same}</option>
              <option value="never">{RW.never}</option>
            </select>
          </label>
        </div>
        {problem ? (
          <p className={`${sch.ruleHint} ${sch.ruleHintWarn}`} role="status"><AlertTriangle size={14} aria-hidden /><span>{problem}</span></p>
        ) : <p className={sch.ruleHint}>{x.when === 'never' ? RW.neverHint : RW.sameHint}</p>}
        <div className={sch.ruleEnd}>
          <RecordAction icon={<Trash2 size={13} aria-hidden />} onClick={() => removeRule(x.key)}>{RW.remove}</RecordAction>
        </div>
      </div>
    );
  };

  return (
    <KitDialog kind="form" size="medium" eyebrow={W.eyebrow(seasonName, divisionName)} title={W.title} onClose={onClose} busy={busy}
      footerStart={count > 0 ? <span>{W.foot}</span> : null}
      footer={<>
        <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>{count > 0 ? W.cancel : W.close}</button>
        {count > 0 && (
          <button type="button" className="btn btn-lime" onClick={askOrHandOut} disabled={busy}>
            <span className={p.desk}>{W.handOut}</span><span className={p.phone}>{W.handOutPhone}</span>
          </button>
        )}
      </>}>
      {failed && (read
        ? <DialogReason className={repKit.formError}>{failed}</DialogReason>
        : <p className={`${ck.notice} ${ck.noticeBad}`} role="alert">{failed}</p>)}
      {!read && !failed && <LoadingState inline label={W.loading} />}
      {empty && (
        <div className={s.empty}>
          <p className={s.emptyNote}>{W.empty(divisionName)}</p>
          <button type="button" className={`${ck.link} ${p.door}`} onClick={onGiveMore}>{W.emptyDoor}</button>
        </div>
      )}
      {read && !empty && (
        <>
          <section className={p.section}>
            <div className={p.headRow}>
              <h3 className={p.head}>{W.timeHead(divisionName)}</h3>
              <button type="button" className={`${ck.link} ${p.headDoor}`} onClick={onGiveMore} disabled={busy}>{W.giveMore(divisionName)}</button>
            </div>
            <div className={ck.list}>
              {rows.map(r => (
                <div key={`${r.when}|${r.where}`} className={ck.row}>
                  <div className={ck.rowMain}>
                    <span className={ck.rowTitle}>{r.when}</span>
                    <span className={s.detail}>{r.where}</span>
                    <span className={s.hoursUnder}>{hoursAWeek(r.minutesAWeek)}</span>
                  </div>
                  <span className={s.hours}>{hoursAWeek(r.minutesAWeek)}</span>
                </div>
              ))}
            </div>
          </section>
          <section className={p.section}>
            <h3 className={p.head}>{W.handHead}</h3>
            {noTeams ? <p className={ck.hint}>{W.noTeams(divisionName)}</p> : settings && (
              <>
                <div className={p.grid2}>
                  <label className={ck.field}>
                    <span className={ck.label}>{W.eachPractice}</span>
                    <select className={ck.select} value={settings.practiceMinutes} disabled={busy}
                      onChange={e => setSettings({ ...settings, practiceMinutes: Number(e.target.value) })}>
                      {minutes.map(m => <option key={m} value={m}>{W.minutes(m)}</option>)}
                    </select>
                  </label>
                  <label className={ck.field}>
                    <span className={ck.label}>{W.teamsAtOnce}</span>
                    <select className={ck.select} value={settings.teamsAtOnce} disabled={busy}
                      onChange={e => setSettings({ ...settings, teamsAtOnce: Number(e.target.value) })}>
                      {TEAMS_AT_ONCE.map(n => <option key={n} value={n}>{W.perFacility(n)}</option>)}
                    </select>
                  </label>
                  <label className={ck.field}>
                    <span className={ck.label}>{W.practicesAWeek}</span>
                    <select className={ck.select} value={settings.practicesAWeek} disabled={busy}
                      onChange={e => setSettings({ ...settings, practicesAWeek: Number(e.target.value) })}>
                      {PRACTICES_A_WEEK.map(n => <option key={n} value={n}>{W.aWeek(n)}</option>)}
                    </select>
                  </label>
                </div>
                {splitFields.length > 0 && <p className={ck.hint}>{W.partsHoldOne(splitFields)}</p>}
                {/* Teams at the same time: a setting like the dropdowns, so the rules and their door come before the answer. */}
                {shownRules.length > 0 && <div className={sch.ruleList}>{shownRules.map(ruleRow)}</div>}
                {rules.length < MAX_PRACTICE_RULES && (
                  <button type="button" className={`${ck.link} ${p.door}`} disabled={busy} onClick={addRule}>{RW.add}</button>
                )}
                <div className={p.answer} aria-live="polite">{result}</div>
                {plan && plan.tooShort > 0 && plan.seatsAWeek > 0 && <p className={ck.hint}>{W.tooShort(plan.tooShort)}</p>}
                {/* Stage 4: what each team gets, outside the announced block; only while the lime would hand something out. */}
                {count > 0 && figures && <PracticeFiguresTable figures={figures} />}
              </>
            )}
          </section>
        </>
      )}
    </KitDialog>
  );
}
