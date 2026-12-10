'use client';
/**
 * PEOPLE › DUPLICATES (Board Ready Stage 3, ruling 1; drawing tabs 2 and 9). A close name is a question, never a fact: two
 * people whose last names match and whose first names agree ("Ben" and "Benjamin"), each with their own address. One row per
 * question ("Jordan Patel and Jordan Patel", each address and role under it, "Same person? ›"); it opens the question's
 * window, two people side by side, "Not the same person" or "Join as one person". Nothing changes until it is answered.
 * Joining keeps both records, one pointing at the other, so the notice's Undo puts them back exactly as they were.
 */
import { useState } from 'react';
import KitDialog from '../KitDialog';
import { ClubRow, ClubRowFrame, ClubRowList, ClubSection, NoticePill } from '../RepKit';
import ck from '../ClubKit.module.css';
import LoadingState from '@/components/shared/LoadingState';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';
import type { DuplicatePair, PersonView } from '@/lib/club-people-model';
import { useClubBrief } from '../ClubBriefProvider';
import { peopleApi, send, useDuplicatePairs } from './people-api';
import { RoleLines } from './PeopleList';
import css from './People.module.css';

const caption = (p: PersonView) => {
  const r = p.roles.find(x => x.live) ?? p.roles[0];
  const role = r ? [r.title ?? r.label, r.team].filter(Boolean).join(' ') : '';
  return role ? `${p.email}, ${role}` : p.email;
};

export default function PeopleDuplicates() {
  const { slug, data, error, reload } = useDuplicatePairs();
  const { reload: reloadBrief } = useClubBrief();
  const [asking, setAsking] = useState<DuplicatePair | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [said, setSaid] = useState<{ line: string; undo?: { keepId: string; otherId: string } } | null>(null);

  const refresh = () => { void reload(); reloadBrief(); };

  async function answer(pair: DuplicatePair, join: boolean) {
    setBusy(true);
    setProblem(null);
    const res = await send(peopleApi(slug, '/duplicates'), 'POST', join
      ? { action: 'join', keepId: pair.a.id, otherId: pair.b.id }
      : { action: 'not_same', aId: pair.a.id, bId: pair.b.id });
    setBusy(false);
    if (!res.ok) {
      if (res.code === 'changed') { setAsking(null); setSaid({ line: W.duplicates.changed }); refresh(); return; }
      setProblem(res.error);
      return;
    }
    setAsking(null);
    setSaid(join ? { line: W.duplicates.joined(pair.a.name, pair.b.name), undo: { keepId: pair.a.id, otherId: pair.b.id } } : { line: W.duplicates.keptApart });
    refresh();
  }

  async function undo(join: { keepId: string; otherId: string }) {
    const res = await send(peopleApi(slug, '/duplicates'), 'POST', { action: 'undo', ...join });
    setSaid({ line: res.ok ? W.duplicates.undone : res.error });
    refresh();
  }

  if (error) return <p className={css.error} role="alert">{error}</p>;
  if (!data) return <LoadingState label={W.loading} />;

  return (
    <>
      {said && (
        <NoticePill message={said.line} onDone={() => setSaid(null)}
          action={said.undo ? { label: W.duplicates.undo, onAction: () => { const id = said.undo!; setSaid(null); void undo(id); } } : undefined} />
      )}
      {data.pairs.length === 0 ? (
        <ClubSection even><p className={ck.hint}>{W.duplicates.none}</p></ClubSection>
      ) : (
        <ClubRowFrame>
          <ClubRowList inset label={W.tabs.duplicates}>
            {data.pairs.map(pair => (
              <ClubRow key={pair.key} as="button" aria-haspopup="dialog" onClick={() => { setProblem(null); setAsking(pair); }} chevron
                title={W.duplicates.sameRow(pair.a.name, pair.b.name)}
                caption={`${caption(pair.a)}; ${caption(pair.b)}`}
                trail={<span className={css.quiet}>{W.duplicates.samePrompt}</span>} />
            ))}
          </ClubRowList>
        </ClubRowFrame>
      )}
      {asking && (
        <KitDialog kind="form" size="medium" title={W.duplicates.question} onClose={() => setAsking(null)} busy={busy}
          footer={(
            <>
              <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void answer(asking, false)}>{W.duplicates.notSame}</button>
              <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void answer(asking, true)}>{W.duplicates.join}</button>
            </>
          )}>
          <p className={ck.hint}>{W.duplicates.questionBody}</p>
          <table className={css.compare}>
            <thead>
              <tr><td /><th scope="col">{asking.a.name}</th><th scope="col">{asking.b.name}</th></tr>
            </thead>
            <tbody>
              <tr><th scope="row">{W.duplicates.email}</th><td>{asking.a.email}</td><td>{asking.b.email}</td></tr>
              <tr><th scope="row">{W.duplicates.role}</th><td><RoleLines person={asking.a} /></td><td><RoleLines person={asking.b} /></td></tr>
            </tbody>
          </table>
          {problem && <p className={css.error} role="alert">{problem}</p>}
        </KitDialog>
      )}
    </>
  );
}
