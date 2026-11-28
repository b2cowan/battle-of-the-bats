import type { CoachPhotoChip } from './club-photo-words';

/**
 * One photo's chip for its sender (Club Website Stage 3, Session 3D; the drawing's chips table), from three facts only: the
 * photo's state, its latest placement the club has not taken down, and the one rule's yes or no. Nothing else goes in, so
 * nothing else can come out: "Held" is every placed photo the rule says no to, whatever the reason (Q5). Pure, so the guard
 * proves it without a database.
 */
export function coachChipFor(
  state: 'waiting' | 'kept' | 'passed' | 'removed',
  placement: { taken_off_at: string | null } | null,
  showing: boolean,
): CoachPhotoChip {
  if (state === 'removed') return 'removed';
  if (state === 'waiting') return 'awaiting';
  if (state === 'passed') return 'passed';
  if (!placement) return 'kept';
  if (placement.taken_off_at) return 'taken_off';
  return showing ? 'on_site' : 'held';
}
