'use client';
/**
 * ACCOUNTING › ONLINE PAYMENTS (Online payments, one standard, Stage 4 Session B, B1; drawing tab 2, Ask 1 A ruled 2026-12-14).
 * The tab that was Payouts, renamed for what it holds: two views of one subject behind the olive view pill — **Payments**
 * (new, first: every online payment, its fee and any refund) and **Payouts** (today's list, word for word). The address and
 * the tab's id stay `payouts`, so bookmarks and the bank check's link keep working; `?view=payouts` opens that view (the bank
 * check's door and the payment window's payout door), `&from=&to=&payout=` opens one payout. Either view opens the payment
 * window (a Payments row; a line of an opened payout).
 */
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import ViewPills from '@/components/shared/ViewPills';
import { ONLINE_PAYMENTS_WORDS as W } from '@/lib/online-payment-words';
import PaymentsList from './PaymentsList';
import PayoutsList from './PayoutsList';
import PaymentWindow from './PaymentWindow';

type View = 'payments' | 'payouts';

export default function OnlinePayments({ orgSlug }: { orgSlug: string }) {
  const router = useRouter();
  const search = useSearchParams();
  const view: View = search.get('view') === 'payouts' ? 'payouts' : 'payments';
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const base = `/${orgSlug}/admin/accounting/payouts`;

  // The view is in the address, so Back and a shared link keep it; switching drops a payout door's dates.
  const pill = (
    <ViewPills<View>
      label={W.views.label}
      views={[{ id: 'payments', label: W.views.payments }, { id: 'payouts', label: W.views.payouts }]}
      value={view}
      onChange={v => router.replace(v === 'payouts' ? `${base}?view=payouts` : base, { scroll: false })}
    />
  );
  const opening = view === 'payouts' && search.get('from') && search.get('to')
    ? { from: search.get('from')!, to: search.get('to')!, payout: search.get('payout') } : null;

  return (
    <>
      {view === 'payments'
        ? <PaymentsList orgSlug={orgSlug} lead={pill} onOpen={setPaymentId} />
        // A door's dates and payout mount a fresh list (its range is set once, when it mounts).
        : <PayoutsList key={opening ? `${opening.from}:${opening.to}:${opening.payout ?? ''}` : 'payouts'} orgSlug={orgSlug} lead={pill} opening={opening} onOpenPayment={setPaymentId} />}
      {paymentId && <PaymentWindow orgSlug={orgSlug} paymentId={paymentId} onClose={() => setPaymentId(null)} />}
    </>
  );
}
