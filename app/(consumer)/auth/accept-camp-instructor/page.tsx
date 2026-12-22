import { notFound } from 'next/navigation';
import { campsOpen } from '@/lib/camps-open';
import AcceptCampInstructor from './AcceptCampInstructor';

/**
 * A CAMP INSTRUCTOR ACCEPTS THEIR INVITE (Board Ready Stage 7 Session 5; drawing tab 8, C12b). Held with camps: while the hold is
 * shut the page is not found, as every camp door is (tests/unit/camps-switch-guard.test.ts).
 */
export default function AcceptCampInstructorPage() {
  if (!campsOpen()) notFound();
  return <AcceptCampInstructor />;
}
