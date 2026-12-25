import type { ReactNode } from 'react';
import { CoachRowList } from '@/components/coaches/CoachRowList';
import { coachWarmAttr } from '@/lib/coach-warm-preview';

/** The product's one row frame on the app's own ground: its rows take their warm ink from the marker (One app C3-B). */
export default function Rows({ label, children }: { label: string; children: ReactNode }) {
  return <div {...coachWarmAttr}><CoachRowList label={label}>{children}</CoachRowList></div>;
}
