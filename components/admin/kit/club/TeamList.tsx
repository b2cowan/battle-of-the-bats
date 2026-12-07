'use client';
/**
 * THE ONE ORDER'S LIST PIECES (Team Structure Stage 3b, gate drawing tabs 3–4; rulings c, f, ak). Every admin team list that
 * bands with `bandTeams` (lib/team-order.ts) draws its band caption, its age group and its team's name with these, so a
 * change to how an age group or a label reads is made once: Rep teams and Accounting › Teams today, Session 2's lists next.
 */
import cr from '@/components/admin/kit/club/money/ClubReport.module.css';
import { repKit } from '@/components/admin/kit/club/RepKit';
import tl from '@/components/admin/kit/club/TeamList.module.css';
import type { AgeBand, LevelBand } from '@/lib/team-order';
import { TEAM_STRUCTURE_WORDS as TW } from '@/lib/team-structure-words';
import { LEVEL_LEAD_WORDS as LL } from '@/lib/level-lead-words';
import { pluralize } from '@/lib/utils';

/** "Rep · 10 teams", "No level · 1 team"; null for a club with no levels (no band row). */
export function bandCaption(band: LevelBand<unknown>): string | null {
  if (!band.drawn) return null;
  // dot-join-ok: a band caption, two items (the level and its count), the shape every band on the board has.
  return `${band.level?.name ?? TW.noLevel} · ${pluralize(band.count, 'team')}`;
}

/** The age group said ONCE beside its teams on a desk (ruling c): a cell spanning the band's rows. Not a door. */
export function AgeCell({ age }: { age: AgeBand<unknown> }) {
  return (
    <td rowSpan={age.rows.length} className={tl.ageCell} onClick={e => e.stopPropagation()}>
      {age.age ? (
        <>
          <span className={tl.ageName}>{age.age.name}</span>
          {age.age.born && <span className={repKit.cellSub}>{age.age.born}</span>}
        </>
      ) : <span className={tl.ageNotSet}>{TW.ageNotSet}</span>}
    </td>
  );
}

/** The age group on a phone: a short line above its teams. */
export function AgeLine({ age }: { age: AgeBand<unknown> }) {
  return (
    <li className={tl.ageLine} role="presentation">
      <strong>{age.age ? age.age.name : TW.ageNotSet}</strong>
      {age.age?.born && <span>{age.age.born}</span>}
    </li>
  );
}

/** A row's title on a phone: its label shown, its full name to a reader (ask ak); just the name when they are the same. */
export function TeamTitle({ title, fullName }: { title: string; fullName: string }) {
  return title !== fullName ? <><span aria-hidden>{title}</span><span className={repKit.srOnly}>{fullName}</span></> : <>{title}</>;
}

/** The phone row's money (ruling f): overdue in red when any, otherwise what's owing; undefined when square (no trail). */
export function owedTrail(overdue: number, outstanding: number, format: (n: number) => string) {
  if (overdue > 0.005) return <span className={`${tl.owed} ${cr.lateCaption}`}><strong>{format(overdue)}</strong>{LL.overdue}</span>;
  if (outstanding > 0.005) return <span className={tl.owed}><strong>{format(outstanding)}</strong>{LL.owing}</span>;
  return undefined;
}
