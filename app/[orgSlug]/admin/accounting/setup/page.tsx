import { Suspense } from 'react';
import MoneySettings from '@/components/admin/kit/club/money-setup/MoneySettings';

/**
 * Accounting › SETUP (Club seats Stage 2, Session 2B; owner rulings 2026-12-19, ruling 1): the club's money settings — the fiscal
 * year, the refund policy, GST/HST and online payments — as rows that open record windows. The layout has already decided, on
 * the server, that the reader may open Accounting (`canOpenModule`, as every tab): the tab is there for everyone who reads
 * Accounting, and each row is shown to the seats its route answers (`MoneySettings`). `?open=<window>` opens a row's window.
 */
export default function AccountingSetupTab() {
  // The rows read `?open=` (useSearchParams): a boundary keeps the rest of the frame rendering while it resolves.
  return (
    <Suspense fallback={null}>
      <MoneySettings home="accounting" />
    </Suspense>
  );
}
