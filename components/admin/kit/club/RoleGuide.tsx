'use client';
/**
 * "What each role can open" — the Role Guide (Club Tier Stage 1, specimen 5; J10-004 / A13; rewritten for Club seats
 * Stage 3, Session 3B: drawing CLUB_SEATS_STAGE3_DRAWING.html, tab Role guide; owner ruling 3, 2026-12-21).
 *
 * ⚖ ONE COLUMN PER INVITE CHOICE (the choices this organization hands out, in the invite list's order), then the Coach
 *   where the plan runs teams; ONE ROW PER SIDEBAR PLACE in the sidebar's order (Overview through Organization), then Sign-in
 *   and privacy and Tournaments. Every cell is the choice's starting set as the drawing words it, kept in the ONE table the
 *   invite window and the invite route read (lib/invite-choices.ts), so the guide and the invite can't drift;
 *   tests/unit/invite-choices.test.ts checks the cells against the gates themselves. Every switch can be changed for one
 *   person in Manage, as the first line says.
 * ⚖ THE ROW'S NAME IS NEVER OFF SCREEN (owner 2026-12-19; drawing ROLE_GUIDE_TABLE_DRAWING.html): no Owner column (the owner
 *   opens everything, said once above the table, with the things only the owner does); the names are pinned where it still
 *   scrolls; and at phone width there is no grid — one choice at a time, "Doesn't open" folded shut.
 * A row the plan doesn't carry is left out, and so is a column whose choice the plan doesn't offer.
 */
import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { planCarriesModule } from '@/lib/module-entitlements';
import { hasOrgVenueLibrary } from '@/lib/plan-features';
import { clubSchedulerOn } from '@/lib/club-schedule-gate';
import { membersLabel } from '@/lib/member-access';
import { isTournamentTier } from '@/lib/billing-urls';
import { isTeamWorkspaceOrg } from '@/lib/team-workspace-kind';
import {
  COACH_GUIDE, GUIDE_FOOTNOTES, GUIDE_ON_REQUEST, INVITE_CHOICES, choiceOnPlan, type GuideRow, type InviteChoiceKey,
} from '@/lib/invite-choices';
import type { Organization } from '@/lib/types';
import CoachScrollX from '@/components/coaches/CoachScrollX';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import ck from './ClubKit.module.css';
import styles from './Members.module.css';

type GuideColumn = { key: InviteChoiceKey | 'coach'; name: string; cells: Record<GuideRow, string> };

const NO = '—';

export default function RoleGuide({
  org,
  choices,
}: {
  org: Organization;
  /** The choices this org hands out (managers read it); null for someone who only views the board: then the plan decides. */
  choices: InviteChoiceKey[] | null;
}) {
  const carries = (cap: Parameters<typeof planCarriesModule>[1]) => planCarriesModule(org, cap);
  const offered = (key: InviteChoiceKey) => (choices ? choices.includes(key) : choiceOnPlan(key, org));
  const columns: GuideColumn[] = [
    ...INVITE_CHOICES.filter(c => offered(c.key)).map(c => ({ key: c.key, name: c.name, cells: c.guide })),
    ...(carries('module_rep_teams') ? [{ key: 'coach' as const, name: 'Coach', cells: COACH_GUIDE }] : []),
  ];

  // A club's places (a tournament organizer's account has no Overview, Calendar, Communications or club settings; a one-team
  // workspace keeps its settings in the portal).
  const club = !isTournamentTier(org.planId) && !isTeamWorkspaceOrg(org);
  /** `ownerOnly`: no other role ever opens it, so the grid leaves it to the sentence above; a phone lists it as closed. */
  const rows: { key: GuideRow | 'settings' | 'owner-only'; label: string; ownerOnly?: boolean }[] = [
    ...(club ? [{ key: 'overview' as const, label: 'Overview' }, { key: 'calendar' as const, label: 'Calendar' }] : []),
    ...(club && clubSchedulerOn(org.planId) ? [{ key: 'schedules' as const, label: 'Schedules' }] : []),
    ...(club && hasOrgVenueLibrary(org.planId) ? [{ key: 'permits' as const, label: 'Permits & venues' }] : []),
    ...(carries('module_rep_teams') ? [{ key: 'rep-teams' as const, label: 'Rep teams' }] : []),
    ...(carries('module_house_league') ? [{ key: 'house-league' as const, label: 'House league' }] : []),
    // Absent while held (lib/events-open.ts) and off its plans.
    ...(carries('module_events') ? [{ key: 'events' as const, label: 'Events' }] : []),
    ...(carries('module_families') ? [{ key: 'families' as const, label: 'Families' }] : []),
    ...(carries('module_people') ? [{ key: 'people' as const, label: 'People' }] : []),
    ...(carries('module_public_site') ? [{ key: 'public-site' as const, label: 'Public site' }] : []),
    ...(club ? [{ key: 'communications' as const, label: 'Communications' }] : []),
    ...(carries('module_sponsorships') ? [{ key: 'sponsorships' as const, label: 'Sponsorships' }] : []),
    ...(carries('module_accounting') ? [{ key: 'accounting' as const, label: 'Accounting' }] : []),
    // "Organization: The board" on a club (the sidebar's place and the tab it opens); "Members" elsewhere.
    { key: 'organization', label: club ? `Organization: ${membersLabel(org)}` : membersLabel(org) },
    // ⚖ Club seats Stage 2 (2A): an admin opens Settings for sign-in and privacy; the club's details, rules and delete are the
    // owner's alone (listed as closed on a phone, said in the sentence above the table).
    ...(club ? [
      { key: 'sign-in' as const, label: 'Sign-in and privacy' },
      { key: 'settings' as const, label: 'Settings (the club’s details, rules and delete)', ownerOnly: true },
    ] : []),
    { key: 'tournaments', label: 'Tournaments' },
    { key: 'owner-only', label: 'Plan & billing (default access) and Audit log', ownerOnly: true },
  ];
  const gridRows = rows.filter((r): r is { key: GuideRow; label: string } => !r.ownerOnly);
  const cellOf = (col: GuideColumn, row: (typeof rows)[number]) => (row.ownerOnly ? NO : col.cells[row.key as GuideRow]);

  // The phone's choice; the first one until the reader picks (the list itself arrives after the page does).
  const [picked, setPicked] = useState<GuideColumn['key'] | null>(null);
  const column = columns.find(c => c.key === picked) ?? columns[0];
  const opens: { key: string; label: string; words: string }[] = [];
  const onRequest: { key: string; label: string }[] = [];
  const closed: { key: string; label: string; ownerOnly?: boolean }[] = [];
  if (column) {
    for (const row of rows) {
      const cell = cellOf(column, row);
      if (cell === NO) closed.push(row);
      else if (cell === GUIDE_ON_REQUEST) onRequest.push(row);
      else opens.push({ ...row, words: cell === '✓' ? '' : cell });
    }
  }

  // The footnotes the visible cells point at (¹ ² ³), then what the board's three words mean.
  const shown = columns.flatMap(c => gridRows.map(r => c.cells[r.key])).join(' ');
  const footnotes = GUIDE_FOOTNOTES.split(/(?=[¹²³] )|(?=The board: )/).map(s => s.trim())
    .filter(s => !/^[¹²³]/.test(s) || shown.includes(s[0]));

  return (
    <section className={`${ck.section} ${styles.guide}`} aria-labelledby="members-role-guide">
      <div className={ck.sectionHead}>
        <h2 id="members-role-guide" className={ck.sectionTitle}>What each role can open</h2>
      </div>
      {/* ⚠ Never "only the owner opens Settings": an admin does, for sign-in and privacy. */}
      <p className={ck.lede}>
        {club
          ? 'The owner can open everything. Only the owner can change the club’s details and rules or delete the club, and only the owner opens the Audit log and, by default, Plan & billing. Every switch can be changed for one person in Manage.'
          : 'The owner can open everything, and is the only one who opens the Audit log and, by default, Plan & billing. Every switch can be changed for one person in Manage.'}
      </p>

      <div className={styles.desk}>
        <CoachScrollX sticky hint="Scroll sideways for the other roles">
          <table className={`${ck.table} ${styles.guideTable}`}>
            <thead>
              <tr>
                <th scope="col"><span className={styles.srOnly}>Place</span></th>
                {columns.map(c => <th key={c.key} scope="col">{c.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {gridRows.map(row => (
                <tr key={row.key}>
                  <th scope="row" className={styles.guideRowHead}>{row.label}</th>
                  {columns.map(c => {
                    const cell = c.cells[row.key];
                    return (
                      <td key={c.key} className={cell === '✓' ? styles.guideYes : cell === NO ? styles.guideNo : styles.guideWords}>
                        {cell}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </CoachScrollX>
      </div>

      <div className={styles.phone}>
        <SingleSelectDropdown
          label="Role"
          lead
          value={column?.key ?? ''}
          options={columns.map(c => ({ id: c.key, label: c.name }))}
          onChange={v => setPicked(v as GuideColumn['key'])}
        />
        {opens.length > 0 && (
          <>
            <h3 className={styles.guideGroup}>Opens</h3>
            <ul className={`${ck.list} ${styles.guideList}`}>
              {opens.map(a => (
                <li key={a.key} className={ck.row}>
                  <span className={`${ck.rowMain} ${ck.rowTitle}`}>{a.label}</span>
                  {a.words && <span className={styles.guideLimit}>{a.words}</span>}
                </li>
              ))}
            </ul>
          </>
        )}
        {onRequest.length > 0 && (
          <>
            <h3 className={styles.guideGroup}>If you turn it on</h3>
            <ul className={`${ck.list} ${styles.guideList}`}>
              {onRequest.map(a => (
                <li key={a.key} className={ck.row}>
                  <span className={`${ck.rowMain} ${ck.rowTitle}`}>{a.label}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {closed.length > 0 && column && (
          // Keyed by choice, so it is folded shut again for each one picked.
          <details key={column.key} className={ck.collapse}>
            <summary className={ck.collapseHead}>
              {/* dot-join-ok: a fold's heading and its count, as the board's own "Coaching staff · 9" */}
              <span>Doesn’t open · {closed.length}</span>
              <ChevronRight size={16} className={ck.collapseChevron} aria-hidden />
            </summary>
            <ul className={`${ck.collapseBody} ${styles.guideList}`}>
              {closed.map(a => (
                <li key={a.key} className={ck.row}>
                  <span className={`${ck.rowMain} ${styles.guideClosed}`}>{a.label}</span>
                  {a.ownerOnly && <span className={styles.guideLimit}>owner only</span>}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      {club && footnotes.length > 0 && (
        <p className={`${ck.lede} ${styles.guideNote}`}>{footnotes.join(' ')}</p>
      )}
    </section>
  );
}
