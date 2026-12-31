/** A camp child's photo answer in the club's words: Yes, No or No answer, then the day and who gave or recorded it. */
import { CAMP_PHOTO_WORDS as C } from '@/lib/club-photo-words';
import { formatStoredDate } from '@/lib/timezone';
import type { CampPhotoLine } from '@/lib/club-camp-signup';
import css from './CampSignups.module.css';

export const campPhotoAnswer = (photo: CampPhotoLine): string => photo.answer ? C[photo.answer] : C.none;
/** The day and, when the club recorded it, who. Null with no answer: it counts as No instead. */
export const campPhotoWhen = (photo: CampPhotoLine): string | null =>
  !photo.answer || !photo.on ? null : photo.by ? C.byClub(photo.by, formatStoredDate(photo.on)) : C.byFamily(formatStoredDate(photo.on));

export default function CampPhotoSaid({ photo }: { photo: CampPhotoLine }) {
  return <>{campPhotoAnswer(photo)}<span className={css.tickSub}>{campPhotoWhen(photo) ?? C.noneNote}</span></>;
}
