'use client';
/**
 * "Families can't sign up" — the reason and the fix, on the event's page and (for the owner) the Events list (owner rulings
 * 2026-12-16, drawing tabs 1 and 2). The kit's red-edged callout, for a thing only the club can fix. Only the owner gets a
 * button, except where the gap is the event's own (How families pay). New payments terms open the Payouts card's own
 * agreement window here, so the owner agrees without leaving the event.
 */
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { PAID_SHUT_WORDS as W, paidShutHref, type PaidShutReason } from '@/lib/club-event-shut';
import { Callout, repKit } from '../RepKit';
import { loadPayouts, TermsWindow, type PayoutsView } from '../PayoutsCard';

export default function PaidShutCard({ slug, reason, title, onFixed, onEdit }: {
  slug: string; reason: PaidShutReason; title: string;
  onFixed: () => void; onEdit?: () => void;
}) {
  const { currentOrg, userRole } = useOrg();
  const isOwner = userRole === 'owner';
  const router = useRouter();
  const [terms, setTerms] = useState<PayoutsView | null>(null);
  const href = currentOrg ? paidShutHref(reason, currentOrg) : null;
  const label = W.button[reason];

  async function readAndAgree() {
    const view = await loadPayouts(slug);
    // The window needs the card's read; where it can't be had, the card itself is the way.
    if (view?.termsHref) setTerms(view); else if (href) router.push(href);
  }

  const action = reason === 'how_to_pay'
    ? onEdit && <button type="button" className="btn btn-outline" onClick={onEdit}>{label}</button>
    : !isOwner ? undefined
    : reason === 'terms' ? <button type="button" className="btn btn-outline" onClick={() => void readAndAgree()}>{label}</button>
    : href && <Link className="btn btn-outline" href={href}>{label}</Link>;

  return (
    <>
      <Callout tone="bad" role="status" flush icon={<AlertTriangle size={16} aria-hidden />} action={action || undefined}>
        <b>{title}</b>
        <span className={repKit.calloutSub}>{W.until(reason, isOwner)}</span>
      </Callout>
      {terms && (
        <TermsWindow orgSlug={slug} clubName={currentOrg?.name ?? ''} termsHref={terms.termsHref}
          onClose={() => setTerms(null)} onAgreed={() => { setTerms(null); onFixed(); }} />
      )}
    </>
  );
}
