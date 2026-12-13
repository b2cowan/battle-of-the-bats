import { comingDueBand, clubInstallmentDaysLate, clubInstallmentState, type ComingDueBand } from './club-money-figures';
import type { TeamBill } from './club-event-team-bill';

/**
 * THE FACTS A TEAM BILL ASKS, AS THE CLUB'S BANDS READ THEM (pure: no database, so a test can load it).
 *
 * The facts the club bills' own band rule reads, for what the bill still asks of the team: the amount left to send (due on the
 * bill's day), else what waits for the club (the Sent band), else nothing (received, or credited whole).
 */
export const billFacts = (b: TeamBill) => {
  if (b.uncoveredCents > 0) return { amount: b.uncoveredCents / 100, credited: 0, dueDate: b.dueOn, paidAt: null, sentAt: null, sentOn: null };
  if (b.waitingCents > 0) return { amount: b.waitingCents / 100, credited: 0, dueDate: b.dueOn, paidAt: null, sentAt: b.sent?.on ?? b.dueOn, sentOn: b.sent?.on ?? null };
  return { amount: 0, credited: 0, dueDate: b.dueOn, paidAt: b.received?.on ?? b.dueOn, sentAt: null, sentOn: null };
};

/**
 * Walk 668 call 8 (owner, 2026-12-13: fix before release). A bill can ask two things at once: an amount the team has not sent
 * (a name added after it paid) AND an amount it sent that waits for the club to confirm. `billFacts` reads only one of them, so
 * Coming due and the club's cards read each part as its own item: the unsent part in its due band, the waiting part in Sent.
 * A bill with one part (or none) returns the one fact `billFacts` does.
 */
export const billFactList = (b: TeamBill) => {
  if (b.uncoveredCents > 0 && b.waitingCents > 0) {
    return [
      billFacts({ ...b, waitingCents: 0 }),
      billFacts({ ...b, uncoveredCents: 0 }),
    ];
  }
  return [billFacts(b)];
};

/** Where one part of a team bill sits in Coming due: the club bills' bands (overdue, sent, due in 14 days), 'later', or null. */
const bandOf = (f: ReturnType<typeof billFacts>, today: string): ComingDueBand | 'later' | null =>
  comingDueBand(f, today) ?? (clubInstallmentState(f, today) === 'upcoming' ? 'later' : null);

/** Where a team bill sits in Coming due: the club bills' bands (overdue, sent, due in 14 days), 'later', or null once nothing is asked. */
export function teamBillBand(b: TeamBill, today: string): ComingDueBand | 'later' | null {
  if (b.uncoveredCents === 0 && b.waitingCents === 0) return null;
  return bandOf(billFacts(b), today);
}

/** Every row a team bill makes in Coming due: one, or two when it holds both an unsent part and a part waiting for the club. */
export function teamBillParts(b: TeamBill, today: string): { band: ComingDueBand | 'later'; amount: number; daysLate: number }[] {
  if (b.uncoveredCents === 0 && b.waitingCents === 0) return [];
  const parts: { band: ComingDueBand | 'later'; amount: number; daysLate: number }[] = [];
  for (const f of billFactList(b)) {
    const band = bandOf(f, today);
    if (band) parts.push({ band, amount: f.amount, daysLate: clubInstallmentDaysLate(f, today) });
  }
  return parts;
}

export const teamBillDaysLate = (b: TeamBill, today: string): number => clubInstallmentDaysLate(billFacts(b), today);
