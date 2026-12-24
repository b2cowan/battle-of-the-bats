import reg from '@/components/league/register.module.css';
import type { CampReceiptsPage } from '@/lib/club-camp-receipt-server';
import { CAMP_MONEY_WORDS as MW } from '@/lib/club-camp-money-words';
import { formatEventDateRange } from '@/lib/timezone';
import kit from './ClubKit.module.css';
import css from './ClubEventSignup.module.css';

/**
 * YOUR RECEIPTS (Board Ready Stage 7 Session 4, C13; drawing tab 9): what a family's link opens once its sign-up is gone. One row per
 * child with its receipt; nothing else of the sign-up is left to show.
 */
export default function CampReceiptsPageView({ page, receiptUrl }: { page: CampReceiptsPage; receiptUrl: string }) {
  const W = MW.receipts;
  return (
    <>
      <div className={kit.nameBlock}>
        <h1 className={kit.pageName}>{W.title}</h1>
        <p className={css.meta}>{W.meta(page.camp, formatEventDateRange(page.firstDay, page.lastDay, true) ?? '', page.ref)}</p>
      </div>
      <div className={css.people}>
        {page.receipts.map(r => (
          <div key={r.childKey} className={`${kit.card} ${css.person} ${css.receiptRow}`}>
            <p className={css.personName}>{W.row(r.child, r.totalCents)}</p>
            {/* org-slug-ok: the family's own route carries the club in its path */}
            <a className={reg.linkButton} href={`${receiptUrl}?child=${r.childKey}`} target="_blank" rel="noopener">{W.open}</a>
          </div>
        ))}
      </div>
      <p className={css.small}>{W.foot(page.goneOn, page.until)}</p>
    </>
  );
}
