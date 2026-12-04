'use client';
/**
 * CHECK YOUR AGE GROUPS (Team Structure Stage 1, gate drawing tab 2; rulings r and v). Opens from the quiet line on Rep
 * teams while the club's list is unchecked. It PROPOSES the club's age list from the birth years its teams already carry
 * (never from their names or the old Division): two-year age groups named by the older age, one-year age groups a tap
 * away; a team whose own birth years span two years proposes that span. A club whose teams carry no birth years picks a
 * start instead. "Looks right" / "Use it" stores the list and the checked mark in one call; "Change the list" stores
 * nothing and hands the proposal to Levels and age groups; × closes and leaves it unchecked.
 */
import { useMemo, useState } from 'react';
import KitDialog, { DialogReason } from '../KitDialog';
import { ClubRow, ClubRowList, repKit } from '../RepKit';
import ck from '../ClubKit.module.css';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { proposeAgeGroups, startList, agesWords, type AgeGroupDraft } from '@/lib/team-age-group';
import { TEAM_STRUCTURE_WORDS as W } from '@/lib/team-structure-words';
import { bornLines, countTeams, teamSpans, withKeys, type AgeSetup } from './ageSetup';
import s from './TeamStructure.module.css';

type Start = 'two' | 'one' | 'empty';

export default function CheckAgeGroupsWindow({ orgSlug, setup, onClose, onChecked, onChangeList }: {
  orgSlug: string;
  setup: AgeSetup;
  onClose: () => void;
  onChecked: () => void | Promise<void>;
  /** "Change the list": nothing is stored; Levels and age groups opens with this list to edit. */
  onChangeList: (draft: AgeGroupDraft[]) => void;
}) {
  const phone = useIsPhone();
  const spans = useMemo(() => teamSpans(setup), [setup]);
  const hasYears = spans.length > 0;
  const [shape, setShape] = useState<'two' | 'one'>('two');
  const [start, setStart] = useState<Start>('two');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const draft: AgeGroupDraft[] = useMemo(
    () => (hasYears ? proposeAgeGroups(spans, shape) : startList(start)),
    [hasYears, spans, shape, start],
  );
  const list = useMemo(() => withKeys(draft), [draft]);
  const counts = useMemo(() => countTeams(setup, list), [setup, list]);

  async function save() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/rep-teams/age-groups/check?orgSlug=${encodeURIComponent(orgSlug)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ list: draft, from: hasYears ? `proposal-${shape}` : `start-${start}` }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? 'The list could not be saved.'); return; }
      await onChecked();
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const rows = phone ? (
    <ClubRowList inset label={W.checkTitle}>
      {list.map(g => (
        <ClubRow key={g.id} title={g.name}
          caption={<>{agesWords(g)}{bornLines(g, setup).map(l => <span key={l} className={s.line}>{l}</span>)}</>}
          trail={<span className={repKit.dim}>{W.teamsCount(counts.byGroup.get(g.id) ?? 0)}</span>} />
      ))}
    </ClubRowList>
  ) : (
    <div className={repKit.tableFrame}>
      <table className={repKit.table}>
        <thead>
          <tr>
            <th scope="col">{W.thAgeGroup}</th>
            <th scope="col">{W.thAges}</th>
            <th scope="col">{W.thBorn(setup.seasonYear)}</th>
            <th scope="col" className={repKit.num}>{W.thTeams}</th>
          </tr>
        </thead>
        <tbody>
          {list.map(g => (
            <tr key={g.id}>
              <td><b>{g.name}</b></td>
              <td>{agesWords(g)}</td>
              <td>{bornLines(g, setup).map(l => <span key={l} className={s.line}>{l.replace(/^born /, '')}</span>)}</td>
              <td className={repKit.num}>{counts.byGroup.get(g.id) ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const fitLine = `${W.checkFits(counts.fit, counts.noYears)}${counts.outside > 0 ? W.checkMisfit(counts.outside) : ''}`;

  return (
    <KitDialog
      kind="form"
      size="medium"
      eyebrow={W.checkEyebrow}
      title={W.checkTitle}
      onClose={() => { if (!busy) onClose(); }}
      busy={busy}
      footerStart={!phone && hasYears ? <span className={repKit.footNote}>{W.changeLater}</span> : undefined}
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={() => onChangeList(draft)} disabled={busy}>{W.changeTheList}</button>
          <button type="button" className="btn btn-lime" onClick={() => void save()} disabled={busy}>
            {busy ? W.checking : hasYears ? W.looksRight : W.useIt}
          </button>
        </>
      )}
    >
      <DialogReason>{error}</DialogReason>
      {hasYears ? (
        <>
          <p>{W.checkIntro(setup.seasonYear)}</p>
          {list.length > 0 ? rows : <p className={ck.hint}>{W.emptyProposal}</p>}
          <p className={ck.hint}>{fitLine}</p>
          <button type="button" className={`${ck.link} ${s.door}`} onClick={() => setShape(x => (x === 'two' ? 'one' : 'two'))} disabled={busy}>
            {shape === 'two' ? W.oneYearInstead : W.twoYearInstead}
          </button>
        </>
      ) : (
        <>
          <p>{W.noYearsIntro}</p>
          <fieldset className={s.choices}>
            <legend className={repKit.srOnly}>{W.checkTitle}</legend>
            {([['two', W.startTwo, W.startTwoDetail], ['one', W.startOne, W.startOneDetail], ['empty', W.startEmpty, W.startEmptyDetail]] as const).map(([v, label, detail]) => (
              <label key={v} className={s.choice}>
                <input type="radio" name="age-start" value={v} checked={start === v} onChange={() => setStart(v)} disabled={busy} />
                <span><b>{label}</b><span className={ck.hint}>{detail}</span></span>
              </label>
            ))}
          </fieldset>
        </>
      )}
    </KitDialog>
  );
}
