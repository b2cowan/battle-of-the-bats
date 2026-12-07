'use client';
/**
 * THE TEAMS, EACH ONE'S STANDING WITH THE CLUB (Club Tier Stage 3b, Ask 4e — moved WHOLE to Accounting › Teams by Club
 * Accounting · Teams, Ask 1, owner 2026-10-16; the Overview keeps a card with two counts and a door). In THE ONE ORDER since
 * Team Structure Stage 3b (gate drawing tab 4; ruling ag: Accounting's A to Z went).
 *
 *   desk  — level bands in the club's order ("No level" last), the age group said ONCE in a spanning cell once the club has
 *           checked its age groups, the team as its label (its full name when it has none, or the label repeats), then
 *           Allocated · Collected · Outstanding (the overdue / sent caption; a closed year's line under it, Ask 8) · Requests
 *           (the amber count; a red "holding up a payout") · CASH ON HAND · HELD BY THE TEAM — the column the screen reads
 *           but doesn't own (standard §3.5): a lock and the owner's name in its heading, blank in the closing row. The NAME
 *           is the link; the row is the shortcut.
 *   phone — the board's shape (tab 4 note 3): the band, a short age line, then a row per team: its label and the amber
 *           count, "collected of allocated", a closed year's line and "Held by the team …", and at the end the overdue
 *           figure in red, otherwise what's owing.
 * Before the club checks (ruling ah): no Age column, no age line, full names; level, then name.
 * The year's figures (the year rule) — an earlier year's money rides under Outstanding as its own line, never added in.
 * The figures are the server's (`buildBoardSummary`, already in the one order); this file bands them and adds the shown
 * rows' totals in cents.
 */
import { Fragment } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight, Lock } from 'lucide-react';
import { ClubRow, ClubRowBand, ClubRowList, repKit } from '@/components/admin/kit/club/RepKit';
import { WaitingCount, money, moneyKit } from '@/components/admin/kit/club/money/MoneyKit';
import cr from '@/components/admin/kit/club/money/ClubReport.module.css';
import { AgeCell, AgeLine, TeamTitle, bandCaption, owedTrail } from '@/components/admin/kit/club/TeamList';
import { fmt as fmtSigned } from '@/lib/coach-money-summary';
import { sumMoney } from '@/lib/club-money-figures';
import { HELD_BY_THE_TEAM_WORD, TEAMS_WORDS, teamCashClosedWord } from '@/lib/club-money-words';
import { pluralize } from '@/lib/utils';
import { summaryPlaceOf, type SummaryTeamRow } from '@/lib/club-budget-report';
import { bandTeams } from '@/lib/team-order';
import { TEAM_LIST_WORDS as TL } from '@/lib/team-list-words';

/** An earlier year's line: its two halves, each whole ("+ $600.00 overdue" · "from 2025–26"). */
function EarlierYear({ line: e, className }: { line: SummaryTeamRow['earlier'][number]; className: string }) {
  const w = TEAMS_WORDS.earlierYear(e.amount, e.yearName, e.late);
  return <span className={className}><span className={moneyKit.nowrap}>{w.owed}</span> <span className={moneyKit.nowrap}>{w.from}</span></span>;
}

export default function TeamsTable({ teams, hrefOf, isPhone, ordered, clubHasLevels }: {
  teams: readonly SummaryTeamRow[];
  hrefOf: (teamId: string) => string;
  isPhone: boolean;
  /** The one order's age and label steps run (the club checked its age groups). */
  ordered: boolean;
  /** The club has levels (the reader's own when limited): bands are drawn. */
  clubHasLevels: boolean;
}) {
  const router = useRouter();
  const bands = bandTeams(teams, summaryPlaceOf, { checked: ordered, clubHasLevels });

  if (isPhone) {
    return (
      <ClubRowList label="The teams">
        {bands.map(band => {
          const caption = bandCaption(band);
          return (
          <Fragment key={band.key}>
            {caption && <ClubRowBand>{caption}</ClubRowBand>}
            {band.ages.map(age => (
              <Fragment key={age.key}>
                {ordered && <AgeLine age={age} />}
                {age.rows.map(({ item: t, title }) => (
                  <ClubRow
                    key={t.teamId}
                    as="link"
                    href={hrefOf(t.teamId)}
                    title={(
                      <>
                        <TeamTitle title={title} fullName={t.teamName} />
                        {' '}{t.requestsWaiting.count > 0 && <WaitingCount n={t.requestsWaiting.count} />}
                      </>
                    )}
                    caption={(
                      <>
                        <span className={repKit.cellSub}>{TL.collectedOf(money(t.collected), money(t.allocated))}</span>
                        {t.holdingPayout && <span className={`${repKit.cellSub} ${moneyKit.holdingInline}`}>{TEAMS_WORDS.holding}</span>}
                        {t.earlier.map(e => (
                          <EarlierYear key={e.yearKey} line={e} className={`${repKit.cellSub} ${e.late ? moneyKit.holdingInline : ''}`} />
                        ))}
                        {t.cash.cash != null && (
                          <span className={cr.heldCaption}>
                            <Lock size={11} aria-hidden /> {HELD_BY_THE_TEAM_WORD} <span className={t.cash.cash < -0.005 ? cr.negative : undefined}>{fmtSigned(t.cash.cash)}</span>
                            {t.cash.season && !t.cash.season.live && <> · {teamCashClosedWord(t.cash.season.closedOn)}</>}
                          </span>
                        )}
                      </>
                    )}
                    trail={owedTrail(t.overdue.amount, t.outstanding, money)}
                    chevron
                  />
                ))}
              </Fragment>
            ))}
          </Fragment>
          );
        })}
      </ClubRowList>
    );
  }

  const total = (pick: (t: SummaryTeamRow) => number) => sumMoney(teams.map(t => ({ amount: pick(t) })));
  const waiting = teams.reduce((n, t) => n + t.requestsWaiting.count, 0);
  const cols = (ordered ? 1 : 0) + 7;
  return (
    <div className={repKit.tableFrame}>
      <table className={repKit.table}>
        <thead>
          <tr>
            {ordered && <th scope="col">{TL.thAgeGroup}</th>}
            <th scope="col">{TL.thTeam}</th>
            <th scope="col" className={repKit.num}>Allocated</th>
            <th scope="col" className={repKit.num}>Collected</th>
            <th scope="col" className={repKit.num}>Outstanding</th>
            <th scope="col" className={repKit.num}>Requests</th>
            <th scope="col" className={`${repKit.num} ${cr.heldHead}`}><Lock size={12} aria-hidden />Cash on hand · {HELD_BY_THE_TEAM_WORD.toLowerCase()}</th>
            <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
          </tr>
        </thead>
        <tbody>
          {bands.map(band => {
            const caption = bandCaption(band);
            return (
            <Fragment key={band.key}>
              {caption && (
                <tr className={repKit.band}>
                  <td colSpan={cols}>{caption}</td>
                </tr>
              )}
              {band.ages.map(age => age.rows.map(({ item: t, title }, i) => {
                const href = hrefOf(t.teamId);
                return (
                  <tr key={t.teamId} className={repKit.rowOpens} onClick={() => { if (window.getSelection()?.toString()) return; router.push(href); }}>
                    {ordered && i === 0 && <AgeCell age={age} />}
                    <td>
                      <Link href={href} className={repKit.nameLink} aria-label={title !== t.teamName ? t.teamName : undefined}
                        onClick={e => e.stopPropagation()}>{title}</Link>
                    </td>
                    <td className={repKit.num}>{money(t.allocated)}</td>
                    <td className={repKit.num}>{money(t.collected)}</td>
                    <td className={repKit.num}>
                      {money(t.outstanding)}
                      {t.overdue.amount > 0.005 && <span className={cr.lateCaption}>{money(t.overdue.amount)} overdue</span>}
                      {t.overdue.amount <= 0.005 && t.sent.amount > 0.005 && <span className={cr.sentCaption}>{money(t.sent.amount)} sent, waiting for you</span>}
                      {t.earlier.map(e => (
                        <EarlierYear key={e.yearKey} line={e} className={`${e.late ? cr.lateCaption : cr.sentCaption} ${cr.wraps}`} />
                      ))}
                    </td>
                    <td className={repKit.num}>
                      {t.requestsWaiting.count > 0 && <WaitingCount n={t.requestsWaiting.count} />}
                      {t.holdingPayout && <span className={cr.lateCaption}>holding up a payout</span>}
                    </td>
                    <td className={repKit.num}>
                      {t.cash.cash == null ? '' : <span className={t.cash.cash < -0.005 ? cr.negative : undefined}>{fmtSigned(t.cash.cash)}</span>}
                      {t.cash.cash != null && t.cash.season && !t.cash.season.live && <span className={cr.heldCaption}>{teamCashClosedWord(t.cash.season.closedOn)}</span>}
                    </td>
                    <td className={repKit.go}><span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span></td>
                  </tr>
                );
              }))}
            </Fragment>
            );
          })}
          {/* The closing row: the club's own totals of the teams shown — BLANK under the cash it doesn't own (Ask 4e). */}
          <tr className={moneyKit.closeRow}>
            <td colSpan={ordered ? 2 : 1}>{pluralize(teams.length, 'team')}</td>
            <td className={repKit.num}>{money(total(t => t.allocated))}</td>
            <td className={repKit.num}>{money(total(t => t.collected))}</td>
            <td className={repKit.num}>{money(total(t => t.outstanding))}</td>
            <td className={repKit.num}>{waiting > 0 ? waiting : ''}</td>
            <td className={repKit.num} />
            <td />
          </tr>
        </tbody>
      </table>
    </div>
  );
}
