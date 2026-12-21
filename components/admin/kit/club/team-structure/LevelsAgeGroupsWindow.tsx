'use client';
/**
 * LEVELS AND AGE GROUPS (Team Structure Stage 1, gate drawing tab 3) — one window replacing the Team groups panel. It holds
 * the club's levels (today's team groups, renamed: same records, same order, same rule), its one age list, and its
 * optional labels (Purple, White). Every row is a door to a small form inside this window (its `back` level); a form for
 * a saved row saves as you type and the shared Saved pill says so. Levels and labels reorder by the portal's grip
 * (ReorderList: drag, or tap for Move up / Move down); age groups are in age order, so they have no grip.
 *
 * ⚖ While the club's list is UNCHECKED (ruling r) the age groups are a DRAFT held here, started from the proposal or from
 * "Change the list" in Check your age groups. Nothing is stored until "Use this list", which stores the list and the
 * checked mark in one call (the check route). Every row's refusal names what blocks it. No "Run by" (Stage 2).
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { settingsWindowHref } from '@/lib/admin-kit-nav';
import { Plus } from 'lucide-react';
import { arrayMove } from '@dnd-kit/sortable';
import KitDialog, { DialogReason } from '../KitDialog';
import { ClubRow, ClubRowList, RecordDelete, SavePill, repKit } from '../RepKit';
import ck from '../ClubKit.module.css';
import { RecordSection } from '@/components/admin/tournament/ScreenParts';
import { ReorderList, ReorderRow } from '@/components/admin/tournament/ReorderList';
import { useSaveQueue } from '@/components/admin/tournament/useSaveQueue';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { cutoffFor, cutoffSentence } from '@/lib/born-years';
import { sportLabel } from '@/lib/sports';
import { pluralize } from '@/lib/utils';
import { jsonInit, moneyFetch, refusalText } from '@/lib/money-fetch';
import {
  agesWords, byAge, checkAgeGroupInput, cleanLabelName, proposeAgeGroups, type AgeGroup, type AgeGroupDraft,
} from '@/lib/team-age-group';
import { TEAM_STRUCTURE_WORDS as W } from '@/lib/team-structure-words';
import { bornLines, clubSports, countTeams, teamSpans, withKeys, type AgeSetup } from './ageSetup';
import s from './TeamStructure.module.css';

type Kind = 'level' | 'age' | 'label';
type Place = { kind: 'top' } | { kind: Kind; id: string | null };
type Named = { id: string; name: string; displayOrder: number };

const LEVEL_NAME_MAX = 50;

export default function LevelsAgeGroupsWindow({
  orgSlug, setup, initialDraft, levelTeamCounts, canChangeCutoff, onReload, onClose,
}: {
  orgSlug: string;
  setup: AgeSetup;
  /** From "Change the list": the proposal to edit before it is stored. */
  initialDraft?: AgeGroupDraft[] | null;
  /** Each level's teams, archived ones included (a level holding any can't be deleted). */
  levelTeamCounts: Map<string, number>;
  /** The birthday rule is the owner's (Settings); only an owner gets the link. */
  canChangeCutoff: boolean;
  onReload: () => Promise<void>;
  onClose: () => void;
}) {
  const phone = useIsPhone();
  const api = (path: string) => `/api/admin/rep-teams/${path}?orgSlug=${encodeURIComponent(orgSlug)}`;
  const queue = useSaveQueue();
  const [place, setPlace] = useState<Place>({ kind: 'top' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<{ kind: Kind; id: string; name: string } | null>(null);
  // A new row's form is added by the window's foot: the form says when it can be (`onReady`), Add submits it by id.
  const addFormId = useId();
  const [addReady, setAddReady] = useState(false);

  // The draft list while unchecked: from "Change the list", else the proposal from the teams' own birth years.
  const [draft, setDraft] = useState<AgeGroup[]>(() => {
    if (setup.checked) return [];
    if (initialDraft) return withKeys(initialDraft);
    const spans = teamSpans(setup);
    return withKeys(spans.length > 0 ? proposeAgeGroups(spans, 'two') : []);
  });
  const ages = setup.checked ? setup.list : byAge(draft);
  const counts = useMemo(() => countTeams(setup, ages), [setup, ages]);

  // The grip lists move at once; the server's order follows.
  const [levels, setLevels] = useState<Named[]>(setup.levels);
  const [labels, setLabels] = useState<Named[]>(setup.labels);
  // A reload hands new rows: take them (adjusted during render, not in an effect).
  const [seen, setSeen] = useState(setup);
  if (seen !== setup) { setSeen(setup); setLevels(setup.levels); setLabels(setup.labels); }
  const labelCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of setup.teams) if (t.labelId) m.set(t.labelId, (m.get(t.labelId) ?? 0) + 1);
    return m;
  }, [setup.teams]);

  const send = moneyFetch;
  const json = jsonInit;

  function reorder(kind: 'level' | 'label', from: number, to: number) {
    const rows = kind === 'level' ? levels : labels;
    const next = arrayMove(rows, from, to);
    (kind === 'level' ? setLevels : setLabels)(next);
    void queue.run(async () => {
      const r = await send(api(kind === 'level' ? 'groups' : 'labels'), json('PUT', { order: next.map(x => x.id) }));
      if (!r.ok) throw new Error(refusalText(r.data, ''));
      await onReload();
    }, 'The order could not be saved.');
  }

  async function saveDraftList() {
    setBusy(true);
    setError('');
    try {
      const r = await send(api('age-groups/check'), json('POST', {
        list: draft.map(({ name, youngestAge, oldestAge }) => ({ name, youngestAge, oldestAge })), from: 'levels-window',
      }));
      if (!r.ok) { setError(refusalText(r.data, 'The list could not be saved.')); return; }
      await onReload();
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!asking) return;
    setBusy(true);
    setError('');
    try {
      if (asking.kind === 'age' && !setup.checked) {
        setDraft(d => d.filter(g => g.id !== asking.id));
      } else {
        const path = asking.kind === 'level' ? `groups/${asking.id}` : asking.kind === 'age' ? `age-groups/${asking.id}` : `labels/${asking.id}`;
        const r = await send(api(path), { method: 'DELETE' });
        if (!r.ok) { setError(refusalText(r.data, 'It could not be deleted.')); return; }
        await onReload();
      }
      setPlace({ kind: 'top' });
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusy(false);
      setAsking(null);
    }
  }

  const cutoffNote = clubSports(setup).map(sp => cutoffSentence(sportLabel(sp), cutoffFor(setup.cutoffs, sp))).join(' ')
    || cutoffSentence(sportLabel(null), cutoffFor(setup.cutoffs, null));
  // The birthdays window, open on arrival (Club seats Stage 2C: Settings is rows that open windows, so no anchor lands).
  const settingsHref = settingsWindowHref(`/${orgSlug}/admin`, 'birthdays');

  // ── The top: three sections ──────────────────────────────────────────────────────────────────────────────────────
  const firstView = (
    <>
      <section className={s.section} aria-labelledby="levels-head">
        <h3 id="levels-head" className={s.sectionHead}>{W.levelsHead}</h3>
        <p className={ck.hint}>{W.levelsNote}</p>
        <ClubRowList inset label={W.levelsHead}>
          {levels.length === 0 && <ClubRow title={<span className={repKit.dim}>{W.noLevels}</span>} />}
          <ReorderList ids={levels.map(l => l.id)} names={levels.map(l => l.name)} onMove={(a, b) => reorder('level', a, b)}
            disabled={queue.saving} overWindow={phone}>
            {levels.map(l => (
              <ReorderRow key={l.id} id={l.id}>
                {({ handle, itemRef, itemStyle }) => (
                  <ClubRow as="button" aria-haspopup="dialog" onClick={() => setPlace({ kind: 'level', id: l.id })} chevron
                    title={l.name} trail={<span className={repKit.dim}>{pluralize(levelTeamCounts.get(l.id) ?? 0, 'team')}</span>}
                    grip={handle} itemRef={itemRef} itemStyle={itemStyle} />
                )}
              </ReorderRow>
            ))}
          </ReorderList>
        </ClubRowList>
        <button type="button" className={`btn btn-outline ${s.add}`} onClick={() => setPlace({ kind: 'level', id: null })}>
          <Plus size={14} aria-hidden />{W.addLevel}
        </button>
      </section>

      <section className={s.section} aria-labelledby="ages-head">
        <h3 id="ages-head" className={s.sectionHead}>{W.ageGroupsHead}</h3>
        <p className={ck.hint}>
          {W.ageGroupsNote(cutoffNote)}{canChangeCutoff && <> <Link href={settingsHref} className={ck.link}>{W.changeInSettings}</Link></>}
        </p>
        {!setup.checked && <p className={ck.hint}>{W.notCheckedNote}</p>}
        <ClubRowList inset label={W.ageGroupsHead}>
          {ages.length === 0 && <ClubRow title={<span className={repKit.dim}>{W.emptyProposal}</span>} />}
          {ages.map(g => (
            <ClubRow key={g.id} as="button" aria-haspopup="dialog" onClick={() => setPlace({ kind: 'age', id: g.id })} chevron
              title={g.name}
              caption={<>{agesWords(g)}{bornLines(g, setup).map(l => <span key={l} className={s.line}>{l}</span>)}</>}
              trail={<span className={repKit.dim}>{W.teamsCount(counts.byGroup.get(g.id) ?? 0)}</span>} />
          ))}
        </ClubRowList>
        <button type="button" className={`btn btn-outline ${s.add}`} onClick={() => setPlace({ kind: 'age', id: null })}>
          <Plus size={14} aria-hidden />{W.addAgeGroup}
        </button>
      </section>

      <section className={s.section} aria-labelledby="labels-head">
        <h3 id="labels-head" className={s.sectionHead}>{W.labelsHead}</h3>
        <p className={ck.hint}>{W.labelsNote}</p>
        <ClubRowList inset label={W.labelsHead}>
          {labels.length === 0 && <ClubRow title={<span className={repKit.dim}>{W.noLabels}</span>} />}
          <ReorderList ids={labels.map(l => l.id)} names={labels.map(l => l.name)} onMove={(a, b) => reorder('label', a, b)}
            disabled={queue.saving} overWindow={phone}>
            {labels.map(l => (
              <ReorderRow key={l.id} id={l.id}>
                {({ handle, itemRef, itemStyle }) => (
                  <ClubRow as="button" aria-haspopup="dialog" onClick={() => setPlace({ kind: 'label', id: l.id })} chevron
                    title={l.name} trail={<span className={repKit.dim}>{pluralize(labelCounts.get(l.id) ?? 0, 'team')}</span>}
                    grip={handle} itemRef={itemRef} itemStyle={itemStyle} />
                )}
              </ReorderRow>
            ))}
          </ReorderList>
        </ClubRowList>
        <button type="button" className={`btn btn-outline ${s.add}`} onClick={() => setPlace({ kind: 'label', id: null })}>
          <Plus size={14} aria-hidden />{W.addLabel}
        </button>
      </section>
    </>
  );

  // ── A row's small form ──────────────────────────────────────────────────────────────────────────────────────────
  const record = place.kind === 'top' ? null
    : place.kind === 'level' ? levels.find(l => l.id === place.id) ?? null
    : place.kind === 'label' ? labels.find(l => l.id === place.id) ?? null
    : ages.find(g => g.id === place.id) ?? null;

  const formTitle = place.kind === 'top' ? W.levelsTitle
    : record ? record.name
    : place.kind === 'level' ? W.newLevel : place.kind === 'age' ? W.newAgeGroup : W.newLabel;

  return (
    <>
      <KitDialog
        kind="form"
        size="medium"
        eyebrow={place.kind === 'top' ? W.checkEyebrow : W.levelsTitle}
        title={formTitle}
        onClose={() => { if (!busy) onClose(); }}
        busy={busy}
        back={place.kind === 'top' ? undefined : { label: W.backTo, onBack: () => setPlace({ kind: 'top' }) }}
        levelKey={place.kind === 'top' ? 'top' : `${place.kind}:${place.id ?? 'new'}`}
        status={<SavePill inline saving={queue.saving} dirty={false} error={queue.error} onRetry={queue.retry} />}
        footer={place.kind === 'top' ? (setup.checked ? undefined : (
          // `detail > 1`: this button stands where a new age group's Add stood, so a double-click on Add must not store the list.
          <button key="use-list" type="button" className="btn btn-lime" onClick={e => { if (e.detail <= 1) void saveDraftList(); }} disabled={busy}>
            {busy ? W.checking : W.useThisList}
          </button>
        )) : record ? undefined : (
          <>
            <button key="add-cancel" type="button" className="btn btn-outline" onClick={() => setPlace({ kind: 'top' })} disabled={busy}>{W.cancel}</button>
            <button key="add" type="submit" form={addFormId} className="btn btn-lime" disabled={busy || !addReady}>{W.add}</button>
          </>
        )}
      >
        <DialogReason>{error}</DialogReason>
        {place.kind === 'top' ? firstView : (
          <RowForm
            key={`${place.kind}:${place.id ?? 'new'}`}
            kind={place.kind}
            record={record}
            ages={ages}
            levels={levels}
            labels={labels}
            draftMode={place.kind === 'age' && !setup.checked}
            inUse={!record ? 0 : place.kind === 'level' ? levelTeamCounts.get(record.id) ?? 0
              : place.kind === 'label' ? labelCounts.get(record.id) ?? 0 : counts.byGroup.get(record.id) ?? 0}
            bornLine={record && place.kind === 'age' ? bornLines(record as AgeGroup, setup).join('; ') : null}
            busy={busy}
            formId={addFormId}
            onReady={setAddReady}
            onDraft={g => setDraft(d => (place.id ? d.map(x => (x.id === place.id ? { ...x, ...g } : x)) : [...d, { id: `draft-new-${Date.now()}`, ...g }]))}
            onCreate={async body => {
              setBusy(true);
              setError('');
              try {
                const path = place.kind === 'level' ? 'groups' : place.kind === 'age' ? 'age-groups' : 'labels';
                const r = await send(api(path), json('POST', body));
                if (!r.ok) { setError(refusalText(r.data, 'It could not be added.')); return false; }
                await onReload();
                return true;
              } catch {
                setError('Could not reach the server. Please try again.');
                return false;
              } finally {
                setBusy(false);
              }
            }}
            onSave={body => queue.run(async () => {
              const path = place.kind === 'level' ? `groups/${place.id}` : place.kind === 'age' ? `age-groups/${place.id}` : `labels/${place.id}`;
              const r = await send(api(path), json('PATCH', body));
              if (!r.ok) { setError(refusalText(r.data, '')); throw new Error('refused'); }
              setError('');
              await onReload();
            }, 'This change could not be saved.')}
            onDone={() => setPlace({ kind: 'top' })}
            onDelete={() => record && setAsking({ kind: place.kind, id: record.id, name: record.name })}
          />
        )}
      </KitDialog>

      {asking && (
        <KitDialog
          kind="question"
          title={asking.kind === 'level' ? W.deleteLevelAsk(asking.name) : asking.kind === 'age' ? W.deleteAgeGroupAsk(asking.name) : W.deleteLabelAsk(asking.name)}
          onClose={() => { if (!busy) setAsking(null); }}
          busy={busy}
          footer={(
            <>
              <button type="button" className="btn btn-outline" onClick={() => setAsking(null)} disabled={busy}>{W.keepIt}</button>
              <button type="button" className="btn btn-danger" onClick={() => void remove()} disabled={busy}>{W.delete}</button>
            </>
          )}
        >
          <p>{W.deleteNote}</p>
        </KitDialog>
      )}
    </>
  );
}

/** One row's small form. A saved row saves as you type (after a short pause); a new one is added by its button. */
function RowForm({
  kind, record, ages, levels, labels, draftMode, inUse, bornLine, busy, formId, onReady, onDraft, onCreate, onSave, onDone, onDelete,
}: {
  kind: Kind;
  record: Named | AgeGroup | null;
  ages: readonly AgeGroup[];
  levels: readonly Named[];
  labels: readonly Named[];
  /** An age group of the unchecked draft: changes go to the draft, nothing is stored. */
  draftMode: boolean;
  inUse: number;
  bornLine: string | null;
  busy: boolean;
  /** A new row's form id, which the window's Add submits, and whether it can be added yet. */
  formId: string;
  onReady: (ok: boolean) => void;
  onDraft: (g: AgeGroupDraft) => void;
  onCreate: (body: Record<string, unknown>) => Promise<boolean>;
  onSave: (body: Record<string, unknown>) => Promise<unknown>;
  onDone: () => void;
  onDelete: () => void;
}) {
  const age = kind === 'age' ? (record as AgeGroup | null) : null;
  const [name, setName] = useState(record?.name ?? '');
  const [young, setYoung] = useState(age ? String(age.youngestAge) : '');
  const [old, setOld] = useState(age ? String(age.oldestAge) : '');

  // What the values say right now: the body to save, or why they can't be.
  const checked = useMemo((): { ok: true; body: Record<string, unknown> } | { ok: false; error: string } => {
    if (kind === 'age') {
      const c = checkAgeGroupInput({ name, youngestAge: young, oldestAge: old }, ages, record?.id);
      return c.ok ? { ok: true, body: { ...c.value } } : c;
    }
    if (kind === 'label') {
      const c = cleanLabelName(name);
      if (!c.ok) return c;
      const same = labels.find(l => l.id !== record?.id && l.name.toLowerCase() === c.name.toLowerCase());
      return same ? { ok: false, error: `There’s already a label called ${same.name}.` } : { ok: true, body: { name: c.name } };
    }
    const n = name.trim();
    if (!n) return { ok: false, error: 'Give the level a name.' };
    if (n.length > LEVEL_NAME_MAX) return { ok: false, error: `Keep the name to ${LEVEL_NAME_MAX} characters.` };
    const same = levels.find(l => l.id !== record?.id && l.name.toLowerCase() === n.toLowerCase());
    return same ? { ok: false, error: `There’s already a level called ${same.name}.` } : { ok: true, body: { name: n } };
  }, [kind, name, young, old, ages, levels, labels, record?.id]);

  const changed = !!record && (name.trim() !== record.name
    || (age != null && (Number(young) !== age.youngestAge || Number(old) !== age.oldestAge)));

  // A saved row saves itself a moment after the typing stops; a draft row changes the draft at once. The parent's callbacks
  // are read through a ref, so a re-render never re-fires the save — only a change to what was typed (`pending`) does.
  const latest = useRef({ onSave, onDraft });
  useEffect(() => { latest.current = { onSave, onDraft }; });
  const pending = record && changed && checked.ok ? JSON.stringify(checked.body) : null;
  const waiting = useRef<Record<string, unknown> | null>(null);
  useEffect(() => {
    if (!pending) return;
    const body = JSON.parse(pending) as Record<string, unknown>;
    if (draftMode) { latest.current.onDraft(body as AgeGroupDraft); return; }
    waiting.current = body;
    const t = window.setTimeout(() => { waiting.current = null; void latest.current.onSave(body); }, 700);
    return () => window.clearTimeout(t);
  }, [pending, draftMode]);
  // Leaving the form (Back, ×) inside the pause still saves what was typed: the pending save goes now.
  useEffect(() => () => { if (waiting.current) void latest.current.onSave(waiting.current); }, []);

  useEffect(() => { if (!record) onReady(checked.ok); }, [record, checked.ok, onReady]);
  async function add() {
    if (busy || !checked.ok) return;
    if (draftMode) { onDraft(checked.body as AgeGroupDraft); onDone(); return; }
    if (await onCreate(checked.body)) onDone();
  }

  const held = (record ? changed : name.trim() !== '') && !checked.ok ? checked.error : null;
  const deletable = !!record && inUse === 0;
  const useNote = !record ? null
    : kind === 'level' ? (inUse > 0 ? W.levelInUse(record.name, inUse) : W.levelFree)
    : kind === 'label' ? (inUse > 0 ? W.labelInUse(record.name, inUse) : W.labelFree)
    : inUse > 0 ? W.ageGroupInUse(record.name, inUse) : W.ageGroupFree;

  const fields = (
    <>
      <label className={ck.field}>
        <span className={ck.label}>{W.name}<span className={repKit.req} aria-hidden>*</span></span>
        <input className={ck.input} value={name} onChange={e => setName(e.target.value)}
          maxLength={kind === 'level' ? LEVEL_NAME_MAX : 20} autoFocus={!record} aria-required />
      </label>
      {kind === 'age' && (
        <div className={s.ages}>
          <label className={ck.field}>
            <span className={ck.label}>{W.youngestAge}</span>
            <input className={ck.input} inputMode="numeric" value={young} onChange={e => setYoung(e.target.value.replace(/\D/g, '').slice(0, 2))} />
          </label>
          <label className={ck.field}>
            <span className={ck.label}>{W.oldestAge}</span>
            <input className={ck.input} inputMode="numeric" value={old} onChange={e => setOld(e.target.value.replace(/\D/g, '').slice(0, 2))} />
          </label>
        </div>
      )}
      {held && <DialogReason inPlace>{held}</DialogReason>}
      {bornLine && <p className={ck.hint}>{W.ageGroupBorn(bornLine)}</p>}
    </>
  );
  // A new row is a form the window's foot submits (Enter in a field adds it too); a saved one saves as you type.
  if (!record) return <form id={formId} onSubmit={e => { e.preventDefault(); void add(); }}>{fields}</form>;
  return (
    <>
      {fields}
      <RecordSection>
        <p className={ck.hint}>{useNote}</p>
        {deletable && <RecordDelete onClick={onDelete} disabled={busy}>{W.delete}</RecordDelete>}
      </RecordSection>
    </>
  );
}
