'use client';
import { CoachFigureRow } from '@/components/coaches/CoachFigureRows';
import { CoachRowList } from '@/components/coaches/CoachRowList';
import { COACH_PHOTO_WORDS as W } from '@/lib/club-photo-words';
import { useTeamPhotoShelf } from './useTeamPhotoShelf';
import css from './CoachPhotos.module.css';

/**
 * THE "Photos" ROW IN "Your team at a glance" (Club Website Stage 3, Session 3D; drawing tab 5). Its figure is how many of
 * the team's photos are on the club's site now; it opens the team's Photos page.
 *
 * ⚖ APART FROM THE SIX (owner 2026-11-27, 3D call 1): the board is six ranked tiles by design (`BOARD_SLOT_COUNT`, a phone
 * stays scannable and the set never reshuffles), and Photos would be the one dropped — leaving the Photos page with no door.
 * So it is a row of its own, always last: inside the phone's frame of rows as drawn, and one slim row under the cards on a
 * computer. Absent for a coach without "Send photos to the club" (it decides seeing too, owner 2026-11-28), where the shelf
 * is closed (a club with no public site or no families' email, a coach's own team, the switch off) and while it loads: a door
 * that can't tell stays absent.
 */
function usePhotosRow(orgSlug: string, teamId: string, teamBase: string) {
  const shelf = useTeamPhotoShelf(orgSlug, teamId);
  if (!shelf?.open || !shelf.canSend) return null;
  const n = shelf.onSite ?? 0;
  return <CoachFigureRow href={`${teamBase}/photos`} label={W.glanceLabel} figure={W.glanceFigure(n)} words={n === 0} />;
}

type Props = { orgSlug: string; teamId: string; teamBase: string };

/** The phone's row, inside the board's frame of rows. */
export function CoachPhotosGlancePhone({ orgSlug, teamId, teamBase }: Props) {
  return usePhotosRow(orgSlug, teamId, teamBase);
}

/** A computer's slim row under the board's cards (hidden at a phone's width, where the row above shows). */
export function CoachPhotosGlanceDesk({ orgSlug, teamId, teamBase }: Props) {
  const row = usePhotosRow(orgSlug, teamId, teamBase);
  return row && <div className={css.glanceDesk}><CoachRowList label={W.glanceLabel}>{row}</CoachRowList></div>;
}
