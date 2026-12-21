'use client';
import { useRouter } from 'next/navigation';
import DivisionPill from '@/components/public/DivisionPill';
import { setDivisionPref } from '@/lib/division-cookie';
import type { Division } from '@/lib/types';
import styles from './DivisionFilterBar.module.css';

interface Props {
  orgSlug: string;
  divisions: Pick<Division, 'id' | 'name'>[];
  activeName: string;
  isFiltering: boolean;
  viewAllHref: string;
  backHref: string;
}

/** The public pages' division filter (Rules, News): the same pill as the Schedule's and Teams', with "All divisions"
 *  first. Picking a division remembers it (the cookie) and narrows the page; "All divisions" shows everything for this
 *  visit and leaves the remembered division alone, so coming back to a division is one pick. */
export default function DivisionFilterBar({
  orgSlug, divisions, activeName, isFiltering, viewAllHref, backHref,
}: Props) {
  const router = useRouter();

  function choose(value: string) {
    if (value === '') {
      if (isFiltering) router.push(viewAllHref);
      return;
    }
    setDivisionPref(orgSlug, value);
    if (isFiltering) {
      router.refresh();
    } else {
      router.push(backHref);
    }
  }

  if (!divisions.length) return null;

  // The pick's value is the division's NAME, which is what the remembered preference holds.
  return (
    <div className={styles.bar}>
      <DivisionPill all="All divisions" options={divisions.map(g => ({ id: g.name, name: g.name }))}
        value={isFiltering ? activeName : ''} onChange={choose} />
    </div>
  );
}
