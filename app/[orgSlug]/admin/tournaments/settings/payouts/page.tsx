import PayoutsTab from './PayoutsTab';
import { tournamentSideOnly } from '../club-home';
import { moneySetupHref } from '@/lib/money-setup';

/** Settings & access › Online payments on a Tournament plan (E3); a club keeps the card where its money settings live (P2;
 *  Club seats Stage 2: Accounting › Setup with its window open, or Settings on a plan without Accounting). */
export default tournamentSideOnly(PayoutsTab, org => moneySetupHref(org, 'online-payments').replace(`/${org.slug}/admin/`, ''));
