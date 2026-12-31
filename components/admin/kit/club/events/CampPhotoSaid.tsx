/** A camp child's photo answer in the club's words: Yes, No or No answer, then the day and who gave or recorded it. */
import { CAMP_PHOTO_WORDS as C } from '@/lib/club-photo-words';
import { formatStoredDate } from '@/lib/timezone';
import type { CampPhotoLine } from '@/lib/club-camp-signup';
import css from './CampSignups.module.css';

export default function CampPhotoSaid({ photo }: { photo: CampPhotoLine }) {
  return (
    <>
      {photo.answer ? C[photo.answer] : C.none}
      <span className={css.tickSub}>
        {!photo.answer || !photo.on ? C.noneNote : photo.by ? C.byClub(photo.by, formatStoredDate(photo.on)) : C.byFamily(formatStoredDate(photo.on))}
      </span>
    </>
  );
}
