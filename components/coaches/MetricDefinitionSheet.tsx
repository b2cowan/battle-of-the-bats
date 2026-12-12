'use client';
import { useState, useEffect, useMemo, useRef } from 'react';
import QuestionShell, { QuestionCancel, QuestionReason } from '@/components/coaches/QuestionShell';
import { useConfirm } from '@/components/coaches/ConfirmProvider';
import SheetRemoveButton from '@/components/coaches/SheetRemoveButton';
import MultiSelectDropdown from '@/components/coaches/MultiSelectDropdown';
import { audienceLabel, effectiveAudience, isForPlayer, type AudienceOption } from '@/lib/test-audience';
import { joinWithAnd, pluralize } from '@/lib/utils';
import {
  KIND_LABELS, AIM_LABELS, HEADLINE_LABELS, MEASURABLE_AIMS, MEASURABLE_KINDS, UNIT_FIXED_MESSAGE,
  headlineOptionsFor, defaultHeadlineFor, aimSentence, previewChange,
} from '@/lib/measurable-definition';
import { describeHeadline, sessionHeadline } from '@/lib/measurable-series';
import { formatValue } from '@/lib/measurable-format';
import {
  MAX_TYPE_NAME_LEN, MAX_UNIT_LEN, MAX_METHOD_LEN, MAX_DESCRIPTORS, MAX_DESCRIPTOR_LEN,
} from '@/lib/development-input';
import shared from '@/app/[orgSlug]/coaches/coaches.module.css';
import css from './MetricDefinitionSheet.module.css';
import type { MeasurableAim, MeasurableHeadline, MeasurableKind, RepTeamMeasurableType } from '@/lib/types';

/**
 * ═══ DEFINE A METRIC — one sheet for a test and a skill (development lifecycle Phase 1, mockup
 * screen 2; re-evaluation stage 1, owner rulings 2026-09-14) ═══
 *
 * A SHEET over the screen it was opened from, not a page (stage 1): a metric is one record on the
 * Metrics list, and the portal opens a record over its list the way a player's dues open over the
 * dues table. It opens from the Metrics tab, from the Overview's getting-started card, from the
 * session grid's "+ New test…", from the player's Record-a-result form ("+ New test…") and from
 * the player's Record-an-observation form ("+ New skill…") — the SAME definition from every door,
 * so a test defined at the fence is a whole test, never the name-and-unit shortcut that used to
 * leave "method not recorded" in every report. Save or cancel lands the coach back where they
 * were; the host re-reads its data on `onSaved`.
 *
 * ⚠ A RECORD SHEET'S DOOR FIXES THE KIND (`kind`, owner ruling 2026-09-28). A result can only be
 * of a test and an observation only of a skill, so from those two doors Kind reads as a fact and
 * the title names it ("Define a skill"): a door that answers a question does not ask it. Left a
 * choice, a coach could define a skill from "+ New test…" and be handed back a result sheet whose
 * Test select cannot hold it. The Metrics tab, the getting-started card and the session planner
 * (where either kind can join the plan) pass nothing and keep the choice.
 *
 * One column of fields. The consequence of a choice is shown WHERE IT IS MADE: a live one-line
 * read-back under the unit and aim ("Reads back as 8.05 seconds · best attempt · lower is the
 * aim"), and a Preview button that opens the full example — what a result reads like and how the
 * reports describe a change — in a modal over the sheet (owner, 2026-09-14). The preview tells
 * the reports' truth (B4): arithmetic in the unit, dated, the aim stated; never "faster",
 * "stronger" or "better".
 *
 * ⚠ THE RULE FOR LATER is enforced by the server and SHOWN here (owner, 2026-09-15): a rename, a
 * new aim, a new headline and a new method all keep the series — the method is the coach's
 * optional note on how the test is run, never required and never a fork. The UNIT is fixed once a
 * result exists: the field reads as its value with one line under it ("retire this test and start
 * a new one"), and a coach who wants a new unit defines a new test — nothing links the two. (This
 * replaced the successor flow, which retired the old definition and started a linked one under its
 * name; the join then had to be explained on every row it touched.) Retire and Restore live in the
 * footer; DELETE is offered only while nothing points at the definition — a test defined by
 * mistake is simply gone, one with records is retired.
 *
 * ⚠ NO ATTEMPTS FIELD (re-evaluation stage 2, C1, 2026-09-15): how many times a test is run is a
 * fact about the SESSION, set per test on the session sheet ("× 2 attempts"). The definition keeps
 * the HEADLINE — best · average · last — because that is how a result is READ, not how many were
 * run. The stored column is never written from here.
 *
 * ⚠ THE DOOR IS THE GRANT (stage 0, D5): every host offers this sheet only to a coach who holds
 * the Development grant, so there is no read-only face for a LIVE metric. A RETIRED metric's sheet
 * reads as a record (owner, 2026-09-14): every field shown, only the name editable (a retired
 * "60-yd sprint" beside a live one needs to be able to say "60-yd sprint (hand-timed)"), and
 * Restore in the footer. The sheet is mounted PER OPEN (the host keys it by what it edits), so its
 * state never leaks from one definition to the next.
 */

type Draft = {
  kind: MeasurableKind;
  name: string;
  unit: string;
  aim: MeasurableAim;
  rangeFrom: string;
  rangeTo: string;
  method: string;
  headline: MeasurableHeadline;
  descriptors: string;
  /** "Who is it for?" — position codes joined by commas, in field order; empty = everyone. */
  forPositions: string;
};

/** The sport's positions, and each active player with the ones they count for. */
export type MetricSheetAudience = { positions: AudienceOption[]; players: { name: string; positions: string[] }[] };
type Audience = MetricSheetAudience;
/** Whether a result exists (fixes the unit) and whether ANY record does (no Delete) — the two things the sheet reads on opening. */
export type MetricSheetFlags = { hasReadings: boolean; hasRecords: boolean };

/** The preview's example session runs three attempts — enough to show how a headline is read. */
const PREVIEW_ATTEMPTS = 3;

const EMPTY: Draft = {
  kind: 'test', name: '', unit: '', aim: 'lower', rangeFrom: '', rangeTo: '', method: '',
  headline: 'best', descriptors: '', forPositions: '',
};

/** A new definition's starting draft — of the fixed kind when the door fixed one. */
const blankDraft = (kind: MeasurableKind | null): Draft => (kind ? { ...EMPTY, kind } : EMPTY);

function draftFrom(t: RepTeamMeasurableType): Draft {
  return {
    kind: t.kind,
    name: t.name,
    unit: t.unit ?? '',
    aim: t.aim,
    rangeFrom: t.rangeFrom == null ? '' : String(t.rangeFrom),
    rangeTo: t.rangeTo == null ? '' : String(t.rangeTo),
    method: t.method ?? '',
    headline: t.headline,
    descriptors: t.descriptors.join('\n'),
    forPositions: t.forPositions.join(','),
  };
}

/** The body a create and a patch both take — the reader supplies the rest. */
function bodyFrom(d: Draft): Record<string, unknown> {
  const num = (s: string) => (s.trim() === '' ? null : Number(s));
  const isTest = d.kind === 'test';
  return {
    kind: d.kind,
    name: d.name,
    unit: isTest ? d.unit : null,
    aim: isTest ? d.aim : 'record',
    rangeFrom: isTest && d.aim === 'range' ? num(d.rangeFrom) : null,
    rangeTo: isTest && d.aim === 'range' ? num(d.rangeTo) : null,
    method: isTest ? d.method : null,
    headline: isTest ? d.headline : 'last',
    descriptors: isTest ? [] : d.descriptors.split('\n').map(s => s.trim()).filter(Boolean),
    forPositions: d.forPositions ? d.forPositions.split(',') : [],
  };
}

/** The line under "Who is it for?": who the choice covers today, so an empty one shows before it is saved. */
function audienceHint(chosen: string[], audience: Audience, isTest: boolean): string {
  if (chosen.length === 0) {
    return isTest ? 'Counts as missing for any player without a result.' : 'Every player is counted on Coverage and Team progress.';
  }
  const matched = audience.players.filter(p => isForPlayer(chosen, p.positions)).map(p => p.name).filter(Boolean);
  if (matched.length === 0) {
    const tail = isTest ? 'so it won’t show as missing for anyone' : 'so no one is counted for it';
    return `No one on this season’s roster plays ${chosen.length === 1 ? 'that position' : 'those positions'} yet, ${tail}. Set Best positions and pitching on each player’s page.`;
  }
  const who = matched.length > 3 ? pluralize(matched.length, 'player') : joinWithAnd(matched);
  return isTest
    ? `Counts as missing only for ${who}. You can still record it for anyone.`
    : `Counts only ${who} on Coverage and Team progress. You can still record it for anyone.`;
}

/** Sample attempts for the preview — a sprint's, or the band's neighbours for a range test. */
function sampleAttempts(d: Draft): number[] {
  if (d.aim === 'range') {
    const from = Number(d.rangeFrom), to = Number(d.rangeTo);
    if (Number.isFinite(from) && Number.isFinite(to) && from < to) {
      const mid = (from + to) / 2;
      const step = Math.max((to - from) / 2, 0.5);
      return [Number((from - step / 2).toFixed(1)), Number(mid.toFixed(1)), Number((to + step / 2).toFixed(1))].slice(0, PREVIEW_ATTEMPTS);
    }
  }
  return [8.12, 8.05, 8.2, 8.16, 8.09].slice(0, PREVIEW_ATTEMPTS);
}

export default function MetricDefinitionSheet({ orgSlug, teamId, typeId, initial = null, initialAudience = null, initialFlags = null, kind = null, onClose, onSaved }: {
  orgSlug: string;
  teamId: string;
  /** Null = defining a new metric. */
  typeId: string | null;
  /**
   * Fixes the kind of a NEW definition — the door that opened the sheet can only use one (see the
   * header's note). Kind reads as a fact and the title names it. Ignored when editing: an existing
   * definition's kind is already fixed.
   */
  kind?: MeasurableKind | null;
  /**
   * The record as the host already holds it (the Metrics tab opens a row it is looking at), so
   * the sheet paints at once instead of behind a loading frame; the read still runs, for
   * `hasReadings` and to catch a stale row. Omit it from a host that has no copy.
   */
  initial?: RepTeamMeasurableType | null;
  /**
   * What the host already read about the team — the sport's positions with the roster, and (for an
   * edit) whether this definition has results/records. Given, the sheet opens COMPLETE: "Who is it
   * for?" is there and the unit is already locked or open, instead of both settling a moment after
   * the sheet appears. The sheet still reads both itself, to catch anything that moved since.
   * Omit them from a host that has not read them — the sheet then waits for its own read, as before.
   */
  initialAudience?: MetricSheetAudience | null;
  initialFlags?: MetricSheetFlags | null;
  /** The host closes the sheet (after the discard guard has had its say). */
  onClose: () => void;
  /**
   * A definition was created, edited, retired or restored — the host re-reads what it shows and
   * closes the sheet. A DELETED one hands over the record as it was, so the host can re-read the
   * same way (it is gone from the list it re-reads).
   */
  onSaved: (type: RepTeamMeasurableType) => void;
}) {
  const confirm = useConfirm();
  const apiBase = `/api/coaches/${orgSlug}/teams/${teamId}/development/measurable-types`;

  const [current, setCurrent] = useState<RepTeamMeasurableType | null>(initial);
  const [hasReadings, setHasReadings] = useState(initialFlags?.hasReadings ?? false);
  // Until the read answers, nothing is known to point at it — so Delete is not drawn until it does.
  const [hasRecords, setHasRecords] = useState(initialFlags?.hasRecords ?? true);
  const [loading, setLoading] = useState(typeId !== null && !initial);
  const isNew = typeId === null;
  // A door that fixes the kind starts from a blank of THAT kind, and dirtiness is measured against
  // the same blank — otherwise the fixed kind alone reads as typed work and Cancel asks to discard.
  const fixedKind = isNew ? kind : null;
  const [draft, setDraft] = useState<Draft>(initial ? draftFrom(initial) : blankDraft(fixedKind));
  // What the host's copy said at mount — so the read can tell a field the coach TYPED from one
  // that merely differs because the host's copy was behind the server (another coach's edit).
  const seed = useRef<Draft | null>(initial ? draftFrom(initial) : null);
  // What the record says now — derived from `current`, never a second copy to keep in step.
  const baseline = useMemo(() => (current ? draftFrom(current) : blankDraft(fixedKind)), [current, fixedKind]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  // Null until read, and on a failed read: the field is then not drawn, and a save leaves the setting as it was.
  const [audience, setAudience] = useState<Audience | null>(initialAudience);

  useEffect(() => {
    let cancelled = false;
    fetch(`${apiBase}?audience=1`)
      .then(res => (res.ok ? res.json() : null))
      .then(json => { if (!cancelled && Array.isArray(json?.positions)) setAudience(json as Audience); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [apiBase]);

  useEffect(() => {
    if (!typeId) return;
    let cancelled = false;
    fetch(`${apiBase}/${typeId}`)
      .then(async res => ({ ok: res.ok, json: await res.json().catch(() => null) }))
      .then(({ ok, json }) => {
        if (cancelled) return;
        if (!ok || !json?.type) throw new Error(json?.error ?? 'Could not load this metric — try again.');
        setCurrent(json.type);
        setHasReadings(!!json.hasReadings);
        setHasRecords(!!json.hasRecords);
        // Reconcile against the host's seed: an untouched field takes the server's value (a stale
        // host copy must not read as "dirty", nor be SENT), a typed one is kept — except the UNIT
        // on a test with results, which is fixed: a keystroke made in the window before this read
        // answered would otherwise survive under the locked field and go out with the patch.
        const fresh = draftFrom(json.type);
        const was = seed.current;
        setDraft(d => {
          const next = was ? (Object.fromEntries((Object.keys(fresh) as (keyof Draft)[]).map(k => [k, d[k] === was[k] ? fresh[k] : d[k]])) as Draft) : fresh;
          return json.hasReadings ? { ...next, unit: fresh.unit } : next;
        });
        setLoading(false);
      })
      .catch(e => { if (!cancelled) { setError(e instanceof Error ? e.message : 'Could not load this metric — try again.'); setLoading(false); } });
    return () => { cancelled = true; };
  }, [apiBase, typeId]);

  // Typed work to lose: the shell asks before ×, Cancel, Escape or the phone's Back throws it away, and guards a link or
  // a reload (One Window Stage 2a).
  const dirty = (Object.keys(draft) as (keyof Draft)[]).some(k => draft[k] !== baseline[k]);

  const isTest = draft.kind === 'test';
  const headlineOptions = headlineOptionsFor(draft.aim);

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft(d => {
      const next = { ...d, [key]: value };
      // Moving between aims re-points a headline the new aim does not admit onto the ruled default.
      if (key === 'aim' && !headlineOptionsFor(next.aim).includes(next.headline)) next.headline = defaultHeadlineFor(next.aim);
      return next;
    });
  }

  // ── the read-back and the preview ─────────────────────────────────────────
  const preview = useMemo(() => {
    const previewDef = {
      aim: draft.aim, headline: draft.headline,
      rangeFrom: draft.aim === 'range' && draft.rangeFrom.trim() !== '' ? Number(draft.rangeFrom) : null,
      rangeTo: draft.aim === 'range' && draft.rangeTo.trim() !== '' ? Number(draft.rangeTo) : null,
    };
    const attempts = sampleAttempts(draft);
    const headline = sessionHeadline(attempts, previewDef);
    return { attempts, headline, line: describeHeadline(attempts, previewDef), def: previewDef };
    // Only the fields the preview reads — a keystroke in Name or Method must not recompute it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.aim, draft.headline, draft.rangeFrom, draft.rangeTo]);
  const unitWord = draft.unit.trim() || 'unit';
  const headlineFigure = preview.headline == null
    ? '—'
    : draft.aim === 'range' && draft.headline === 'in_range'
      ? `${preview.headline} of ${preview.attempts.length} in range`
      : `${formatValue(preview.headline)} ${unitWord}`;
  const readBackAim = aimSentence({ aim: draft.aim, unit: draft.unit.trim() || null, rangeFrom: preview.def.rangeFrom, rangeTo: preview.def.rangeTo });
  const change = previewChange(draft.aim);

  // ── writes ────────────────────────────────────────────────────────────────
  async function save() {
    if (busy) return;
    setError('');
    if (!draft.name.trim()) { setError('Give the metric a name.'); return; }
    if (isTest && !draft.unit.trim()) { setError('A test needs a unit — seconds, mph, inches.'); return; }
    setBusy(true);
    try {
      const body = bodyFrom(draft);
      if (isNew) {
        const res = await fetch(apiBase, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.type) throw new Error(json?.error ?? 'Could not save the definition — try again.');
        onSaved(json.type);
        return;
      }
      // An existing definition: send only what changed, so an untouched field is never "changed".
      const patch: Record<string, unknown> = {};
      const savedBody = bodyFrom(baseline);
      for (const [k, v] of Object.entries(body)) {
        if (k === 'kind') continue;
        if (JSON.stringify(v) !== JSON.stringify(savedBody[k])) patch[k] = v;
      }
      if (Object.keys(patch).length === 0) { onClose(); return; }
      const res = await fetch(`${apiBase}/${typeId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.type) throw new Error(json?.error ?? 'Could not save the definition — try again.');
      onSaved(json.type);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the definition — try again.');
    } finally {
      setBusy(false);
    }
  }

  async function setActive(isActive: boolean) {
    if (busy || !typeId) return;
    if (!isActive) {
      const ok = await confirm({
        title: `Retire “${baseline.name}”?`,
        message: 'It leaves new sessions and the pickers. Every saved result stays visible in the session and player history it belongs to, marked retired. You can restore it any time.',
        confirmText: 'Retire', cancelText: 'Cancel', tone: 'warning',
      });
      if (!ok) return;
    }
    setBusy(true); setError('');
    try {
      const res = await fetch(`${apiBase}/${typeId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isActive }) });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.type) throw new Error(json?.error ?? 'Could not update the definition — try again.');
      onSaved(json.type);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update the definition — try again.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy || !typeId || !current) return;
    const ok = await confirm({
      title: `Delete “${baseline.name}”?`,
      message: 'No result, observation or session mark uses it, so no record is lost. A goal shown by it stops showing it, and a session that planned it drops it from its plan.',
      confirmText: 'Delete', cancelText: 'Cancel', tone: 'danger',
    });
    if (!ok) return;
    setBusy(true); setError('');
    try {
      const res = await fetch(`${apiBase}/${typeId}`, { method: 'DELETE' });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error ?? 'Could not delete the definition — try again.');
      onSaved(current);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete the definition — try again.');
    } finally {
      setBusy(false);
    }
  }

  // ── render ────────────────────────────────────────────────────────────────
  // A fixed kind names itself: "Define a skill" / "Define a test".
  const newTitle = fixedKind ? `Define a ${KIND_LABELS[fixedKind].toLowerCase()}` : 'Define a metric';
  const title = isNew ? newTitle : (current?.name ?? 'Metric');
  const retired = current ? !current.isActive : false;
  // The unit is the measurement: fixed once a result exists (a live test reads it as its value).
  const unitFixed = !isNew && hasReadings;
  // ONE decision for the whole form: on a retired metric a field with a `locked` text reads as
  // that VALUE, not its control, and carries no help — the record of what its results were taken
  // under. A field without one (the name) stays a control. The label keeps its `htmlFor` so the
  // pair still reads as one to a screen reader.
  const field = (label: string, id: string, control: React.ReactNode, opts: { help?: string; locked?: string; multiline?: boolean } = {}) => (
    <div className={shared.field}>
      <label className={shared.label} htmlFor={id}>{label}</label>
      {retired && opts.locked !== undefined
        ? <p id={id} className={opts.multiline ? `${css.value} ${css.valueText}` : css.value}>{opts.locked || '—'}</p>
        : control}
      {!retired && opts.help && <p className={css.help}>{opts.help}</p>}
    </div>
  );

  // "Who is it for?" — offered only for a sport that has positions.
  const positions = audience?.positions ?? [];
  const chosenPositions = effectiveAudience(draft.forPositions.split(','), positions);

  // The form is on screen (not loading, not "Metric not found"): only then does the foot have anything to act on.
  const formShown = !loading && (isNew || !!current);

  return (
    <>
      <QuestionShell
        open
        onClose={onClose}
        dirty={dirty}
        ariaLabel={isNew ? newTitle : `Edit ${title}`}
        title={title}
        subtitle={retired ? 'Retired. Its saved results stay where they were recorded.' : undefined}
        busy={busy}
        leaveGuard={{ message: 'You have unsaved changes to this definition. Leave without saving them?' }}
        footerStart={formShown ? (
          <>
            {/* Delete leads the foot's left, where Remove sits in the portal's other record windows. */}
            {!isNew && !hasRecords && (
              <SheetRemoveButton label="Delete" busy={busy} onRemove={() => { void remove(); }} />
            )}
            <button type="button" className={shared.btnGhost} disabled={busy} onClick={() => setPreviewOpen(true)}>Preview</button>
            {!isNew && !retired && (
              <button type="button" className={shared.btnGhost} disabled={busy} onClick={() => void setActive(false)}>Retire</button>
            )}
            {!isNew && retired && (
              <button type="button" className={shared.btnGhost} disabled={busy} onClick={() => void setActive(true)}>Restore</button>
            )}
          </>
        ) : undefined}
        footer={formShown ? (
          <>
            <QuestionCancel className={shared.btnSecondary} />
            <button type="submit" form="metric-definition-form" className={shared.btnPrimary} disabled={busy || (!isNew && !dirty)}>
              {busy ? 'Saving…' : isNew ? 'Save definition' : 'Save changes'}
            </button>
          </>
        ) : undefined}
      >
        {loading ? (
          <div className={shared.formBody}><p className={shared.loadingState}>Loading this metric…</p></div>
        ) : !isNew && !current ? (
          <div className={shared.formBody}><p className={shared.errorText} role="alert">{error || 'Metric not found.'}</p></div>
        ) : (
          <form id="metric-definition-form" className={`${shared.formBody} ${css.form}`} onSubmit={e => { e.preventDefault(); void save(); }}>
            {field('Kind of metric', 'metric-kind',
              isNew && !fixedKind
                ? (
                  <select id="metric-kind" className={shared.select} value={draft.kind} onChange={e => set('kind', e.target.value as MeasurableKind)}>
                    {MEASURABLE_KINDS.map(k => <option key={k} value={k}>{KIND_LABELS[k]}</option>)}
                  </select>
                )
                : <p className={css.value}>{KIND_LABELS[draft.kind]}</p>,
              { help: isTest ? 'Record a number using the same method each time.' : 'Describe what you saw, in your own words — never a score.' },
            )}

            {field('Name', 'metric-name',
              <input id="metric-name" className={shared.input} type="text" value={draft.name} maxLength={MAX_TYPE_NAME_LEN} required
                onChange={e => set('name', e.target.value)} placeholder={isTest ? 'e.g. 60-yd sprint' : 'e.g. Sets feet before throwing'} />,
            )}

            {audience && positions.length > 0 && (
              <div className={shared.field}>
                <span className={shared.label} id="metric-for-label">Who is it for?</span>
                {retired
                  ? <p className={css.value}>{audienceLabel(chosenPositions, positions)}</p>
                  : (
                    <>
                      <MultiSelectDropdown
                        face="field" fieldClassName={shared.select} labelledBy="metric-for-label" describedBy="metric-for-hint"
                        label="Who is it for?" allLabel="Everyone" allCount={audience.players.length}
                        options={positions.map(o => ({ id: o.code, label: o.label, count: audience.players.filter(p => p.positions.includes(o.code)).length }))}
                        selected={new Set(chosenPositions)}
                        onChange={next => set('forPositions', effectiveAudience([...next], positions).join(','))}
                      />
                      <p className={css.help} id="metric-for-hint">{audienceHint(chosenPositions, audience, isTest)}</p>
                    </>
                  )}
              </div>
            )}

            {isTest && (
              <>
                <div className={css.pair}>
                  {field('Unit', 'metric-unit',
                    unitFixed
                      ? <p id="metric-unit" className={css.value}>{draft.unit}</p>
                      : <input id="metric-unit" className={shared.input} type="text" value={draft.unit} maxLength={MAX_UNIT_LEN} required
                          onChange={e => set('unit', e.target.value)} placeholder="seconds" />,
                    { locked: draft.unit, help: unitFixed ? UNIT_FIXED_MESSAGE : undefined },
                  )}
                  {field('What is the aim?', 'metric-aim',
                    <select id="metric-aim" className={shared.select} value={draft.aim} onChange={e => set('aim', e.target.value as MeasurableAim)}>
                      {MEASURABLE_AIMS.map(a => <option key={a} value={a}>{AIM_LABELS[a]}</option>)}
                    </select>,
                    { locked: AIM_LABELS[draft.aim] },
                  )}
                </div>
                {draft.aim === 'range' && (
                  <>
                    <div className={css.pair}>
                      {field('From', 'metric-range-from',
                        <input id="metric-range-from" className={shared.input} type="text" inputMode="decimal" value={draft.rangeFrom}
                          onChange={e => set('rangeFrom', e.target.value)} placeholder="62" />,
                        { locked: draft.rangeFrom },
                      )}
                      {field('To', 'metric-range-to',
                        <input id="metric-range-to" className={shared.input} type="text" inputMode="decimal" value={draft.rangeTo}
                          onChange={e => set('rangeTo', e.target.value)} placeholder="68" />,
                        { locked: draft.rangeTo },
                      )}
                    </div>
                    {!retired && <p className={css.help}>A range test has no “best” attempt. Its headline is how many attempts landed in the range, or the average.</p>}
                  </>
                )}
                {draft.aim === 'record' && !retired && (
                  <p className={css.help}>Record only claims no direction — the reports will never say “faster” or “better” about this test.</p>
                )}

                {/* How a result is READ when a session ran the test more than once — the count itself is
                    the session's fact ("What are we running? · × 2 attempts"), set when the session starts. */}
                {field('Headline result', 'metric-headline',
                  <select id="metric-headline" className={shared.select} value={draft.headline} onChange={e => set('headline', e.target.value as MeasurableHeadline)}>
                    {headlineOptions.map(h => <option key={h} value={h}>{HEADLINE_LABELS[h]}</option>)}
                  </select>,
                  { locked: HEADLINE_LABELS[draft.headline], help: 'What a row leads with when a session ran this test more than once. Every attempt is kept; the average and the spread are always behind it. How many attempts is set on each session.' },
                )}

                {/* The consequence, where the change is made: one live line under the four fields it depends on. */}
                <p className={css.readLine} aria-live="polite">
                  Reads back as <strong>{headlineFigure}</strong>
                  {draft.aim !== 'range' ? ` · ${HEADLINE_LABELS[draft.headline].toLowerCase()}` : ''}
                  {` · ${readBackAim}`}
                </p>

                {/* One word for it everywhere — the label, the row, the preview (owner, 2026-09-14: a row said
                    "method not recorded" and nothing on the sheet said "method"). Optional, and never a fork. */}
                {field('Method', 'metric-method',
                  <textarea id="metric-method" className={shared.textarea} rows={4} value={draft.method} maxLength={MAX_METHOD_LEN}
                    onChange={e => set('method', e.target.value)}
                    placeholder="Standing start on the same marked 60-yd course. Two timed attempts after warm-up. Use the same timing method." />,
                  { locked: draft.method, multiline: true, help: 'How do you run the test? Optional — a note for whoever runs it next, so results are taken the same way.' },
                )}
              </>
            )}

            {!isTest && (
              field('Descriptors to choose from', 'metric-descriptors',
                <textarea id="metric-descriptors" className={shared.textarea} rows={4} value={draft.descriptors}
                  onChange={e => set('descriptors', e.target.value)}
                  placeholder={'With support — coach guides the setup\nWith a reminder — one verbal cue\nIndependently — without a cue'} />,
                { locked: draft.descriptors, multiline: true, help: `One per line, in your order — up to ${MAX_DESCRIPTORS}, each ${MAX_DESCRIPTOR_LEN} characters or fewer. “Not observed” stays separate; it is an evidence state, never the lowest rung.` },
              )
            )}

            {retired ? (
              <p className={css.rule}>
                <strong>A retired metric is a record.</strong> Its saved results were taken under this definition, so only the name can change here — restore it to change anything else.
              </p>
            ) : isTest && (
              <p className={css.rule}>
                <strong>Changing a definition later.</strong> Rename, a new aim, a new headline or a new method keeps the series. The unit is fixed once a result exists — to measure in a new unit, retire this test and start a new one.
              </p>
            )}

            <QuestionReason className={shared.errorText}>{error}</QuestionReason>
          </form>
        )}
      </QuestionShell>

      {/* The full example, over the sheet: what a result reads like, and how the reports describe a change. */}
      <QuestionShell open={previewOpen} onClose={() => setPreviewOpen(false)} ariaLabel="What a result of this metric reads like" title="What the coach records" subtitle={draft.name.trim() || (isTest ? 'Your test' : 'Your skill')}
        footer={<button type="button" className={shared.btnSecondary} onClick={() => setPreviewOpen(false)}>Close</button>}>
        <div className={`${shared.formBody} ${css.preview}`}>
          {isTest ? (
            <>
              <p className={css.big}>
                {preview.headline == null ? '—' : formatValue(preview.headline)}
                <small>{draft.aim === 'range' && draft.headline === 'in_range' ? `of ${preview.attempts.length} in range` : unitWord}</small>
              </p>
              <p className={css.meta}>{preview.line}</p>
              <p className={css.meta}>An example session · entered by you</p>
              <div className={css.previewRule} />
              <p className={css.previewHead}>How the result reads back</p>
              {draft.aim === 'range' ? (
                <p className={css.readBack}>
                  {readBackAim}<br />
                  <strong>“moved into the range”</strong> — never faster, slower or better.
                </p>
              ) : draft.aim === 'record' ? (
                <p className={css.readBack}>Two dated numbers in {unitWord} — <strong>no direction claimed</strong>.</p>
              ) : change ? (
                <p className={css.readBack}>
                  {formatValue(change.from)} → {formatValue(change.to)} {unitWord}<br />
                  <strong>{formatValue(change.delta)} {unitWord} {change.word}</strong> since the earlier date.
                </p>
              ) : null}
              <p className={css.hint}>The reports say what changed, in the unit, and state the aim — never “faster”, “stronger” or “better”.</p>
            </>
          ) : (
            <>
              <span className={css.tag}>Observation</span>
              <div className={css.previewRule} />
              <p className={css.previewHead}>{draft.descriptors.split('\n').map(s => s.trim()).filter(Boolean)[0] ?? 'What you saw'}</p>
              <p className={css.readBack}>A description of one observation, in a stated setting — never an overall grade.</p>
              <p className={css.meta}>An example date · entered by you · in a session</p>
            </>
          )}
        </div>
      </QuestionShell>
    </>
  );
}
