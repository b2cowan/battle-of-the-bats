'use client';

import formKit from '@/components/public/ClubForm.module.css';
import kitStyles from '@/components/league/register.module.css';
import {
  PHOTO_CARD_HEADING, PHOTO_CHOICE_NO, PHOTO_TRYOUT_NOTE, photoChoiceYes, photoQuestionBody, photoQuestionLine,
  type PhotoQuestionDoor,
} from '@/lib/club-photo-words';
import { FAMILY_FORM_WORDS as W } from '@/lib/club-form-family-words';

export type PhotoPick = 'yes' | 'no' | null;

type PhotoQuestion = { key: string; door: PhotoQuestionDoor; value: PhotoPick };

/** The fixed words (P5), as the card and the field both show them. */
const Body = ({ club }: { club: string }) => (
  <p className={formKit.hint} style={{ margin: '0 0 0.85rem' }}>{photoQuestionBody(club)}</p>
);

/**
 * ONE CHILD'S PHOTO QUESTION: the form kit's shipped Yes/No question (`QuestionField`'s round buttons, neither picked).
 * `bodyUnder` puts the fixed words under the question's line, for a question on its own (the tryout, tab 3; Your sign-up's
 * editor, tab 4). `clearable` offers "Clear my answer" under a picked one — on a form only: Your sign-up's Save needs a
 * pick, so a stored answer is changed, never cleared (a No counts the same as a blank).
 */
export function PhotoQuestionField({ club, q, name, onChange, bodyUnder, clearable }: {
  club: string; q: PhotoQuestion; name: string; onChange: (value: PhotoPick) => void; bodyUnder: boolean; clearable: boolean;
}) {
  return (
    <fieldset className={`${formKit.field} ${kitStyles.choiceSet}`}>
      <legend className={formKit.label}>{photoQuestionLine(q.door)}</legend>
      {q.door.kind === 'tryout' && <p className={formKit.hint}>{PHOTO_TRYOUT_NOTE}</p>}
      {bodyUnder && <div style={{ marginTop: '0.6rem' }}><Body club={club} /></div>}
      <div className={kitStyles.choiceList}>
        {(['yes', 'no'] as const).map(choice => (
          <label key={choice} className={kitStyles.choiceRow}>
            <input type="radio" name={name} checked={q.value === choice} onChange={() => onChange(choice)} />
            <span>{choice === 'yes' ? photoChoiceYes(club) : PHOTO_CHOICE_NO}</span>
          </label>
        ))}
        {clearable && q.value !== null && (
          <button type="button" className={kitStyles.linkButton} onClick={() => onChange(null)}>{W.choiceClear}</button>
        )}
      </div>
    </fieldset>
  );
}

/**
 * THE FAMILY'S PHOTO QUESTION on a form (Club Website Stage 3, Session 3C; drawing tabs 2–3), with one deliberate change
 * named on tab 2: the fixed words sit ONCE at the top of the card, not under each child's question, so a family with three
 * children reads them once. One question per child, because the child is who the answer is about. A tryout's single
 * question carries its note, then the fixed words under its line (tab 3).
 *
 * Every sentence comes from `lib/club-photo-words.ts` (P5: fixed, versioned, the club can't edit them). This component
 * stores nothing: the route writes an answer only through the answers module, and a blank is never written (it counts as No).
 */
export default function PhotoQuestionCard({ club, questions, onChange, foot, idBase }: {
  club: string;
  questions: PhotoQuestion[];
  onChange: (key: string, value: PhotoPick) => void;
  foot: string;
  idBase: string;
}) {
  const tryout = questions[0]?.door.kind === 'tryout';
  return (
    <div className={formKit.section}>
      <h2 className={formKit.sectionTitle}>{PHOTO_CARD_HEADING}</h2>
      {!tryout && <Body club={club} />}
      {questions.map(q => (
        <PhotoQuestionField key={q.key} club={club} q={q} name={`${idBase}-${q.key}`} onChange={v => onChange(q.key, v)}
          bodyUnder={tryout} clearable />
      ))}
      <p className={formKit.hint}>{foot}</p>
    </div>
  );
}
