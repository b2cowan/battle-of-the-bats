'use client';
/**
 * PAYOUTS on a Tournament plan (Club Tier Stage 12a, A8) — the Payouts card on its own page: Settings & access's Payouts tab
 * since navigation Phase 2 Part B (E3; the tab shows only where the payouts route answers, `tournamentPayoutsTab`). Tournament and Tournament Plus can't reach the organization's Settings
 * (`admin/org/layout.tsx` sends them away), so this is their one home for it. League and Club keep it in Settings.
 */
import { useEffect, useState } from 'react';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import { TabPageHeader } from '@/components/admin/kit/club/PlaceFrame';
import PayoutsCard, { loadPayouts, type PayoutsView } from '@/components/admin/kit/club/PayoutsCard';
import LoadingState from '@/components/shared/LoadingState';
import { PAYOUTS_WORDS as W } from '@/lib/online-payment-words';

export default function PayoutsTab() {
  const { currentOrg } = useOrg();
  usePageTitle(W.tile.title);
  const [view, setView] = useState<PayoutsView | null | undefined>(undefined);
  const slug = currentOrg?.slug ?? '';

  useEffect(() => {
    if (!slug) return;
    let stale = false;
    void loadPayouts(slug).then(v => { if (!stale) setView(v); });
    return () => { stale = true; };
  }, [slug]);

  return (
    <>
      {/* The place names the tab (Settings & access, E3): the title steps aside wherever the header names it. */}
      <TabPageHeader inlineActions title={W.tile.title} />
      {view === undefined ? (
        <LoadingState label="Loading online payments…" />
      ) : view === null ? null : (
        <PayoutsCard orgSlug={slug} clubName={currentOrg?.name ?? ''} home="tournament" initial={view} />
      )}
    </>
  );
}
