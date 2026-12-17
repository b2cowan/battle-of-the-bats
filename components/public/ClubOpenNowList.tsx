'use client';
import Link from 'next/link';
import ClubMoreRow, { useShowMore } from './ClubMoreRow';
import type { OpenNowRow } from './ClubSiteHome';
import kit from './ClubKit.module.css';

/** Open now shows this many rows, then "N more open now" (Stage 0 A1; built in Club Website Stage 1). */
const OPEN_NOW_ROWS = 2;

/** The "N more" row names all it holds up to this many; past it, the first two and a count of the others. */
const NAMED_IN_FULL = 3;

function restNames(rest: OpenNowRow[]) {
  const titles = rest.map(r => r.title);
  if (titles.length <= NAMED_IN_FULL) return titles.join(' · ');
  return `${titles.slice(0, 2).join(' · ')} · and ${titles.length - 2} others`;
}

/**
 * Open now's list on the club home (Stage 0 A1, ruled 2026-11-24): at most two rows, nearest deadline first (the page
 * orders them), then one row saying how many more and naming them (capped, so a long list stays short), opening the
 * rest in place like the games part's own "N more" rows — so the games part right under it starts inside a phone's
 * first screen. The heading says "open" once, so the rows carry no chip.
 */
export default function ClubOpenNowList({ rows }: { rows: OpenNowRow[] }) {
  const { open, ref, toggle } = useShowMore<HTMLDivElement>();
  const capped = rows.length > OPEN_NOW_ROWS;
  const rest = capped ? rows.slice(OPEN_NOW_ROWS) : [];
  return (
    <div ref={ref} className={`${kit.list} ${kit.edge}`}>
      {(capped && !open ? rows.slice(0, OPEN_NOW_ROWS) : rows).map(r => (
        <Link key={r.key} href={r.href} className={kit.row}>
          <span className={kit.rowMain}>
            <span className={kit.rowName}>{r.title}</span>
            {r.sub && <span className={kit.rowSub}>{r.sub}</span>}
          </span>
        </Link>
      ))}
      {capped && (
        <ClubMoreRow open={open} onToggle={toggle} title={`${rest.length} more open now`} sub={restNames(rest)} />
      )}
    </div>
  );
}
