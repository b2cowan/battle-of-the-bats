'use client';
/**
 * THE TOURNAMENT FEES & PAYMENTS CARD POINTS TO PAYOUTS (Online payments, one standard, Stage 3 Session B; U6, drawing tab 5).
 * One hint under Fee model, worded by the Payouts state and by owner or not. It reads the staff line's state-only read
 * (`/api/admin/payouts/state`, program `tournament`), never a third one; a plan without online payments answers nothing, and
 * the hint is absent. The card leaves it out for "Not tracked here" (there is nothing to pay).
 */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { PayoutsHome } from '@/lib/online-payment-words';
import { moneySetupHref, moneySetupPath } from '@/lib/money-setup';
import { useOrg } from '@/lib/org-context';
import { EVENT_SETTINGS_WORDS } from '@/lib/event-settings-words';
import type { PayoutsStaffRead } from '@/lib/online-payment-staff-state';
import { loadPayoutsState } from './PayoutsStatusLine';
import ck from './ClubKit.module.css';
import pc from './PayoutsCard.module.css';

const H = EVENT_SETTINGS_WORDS.payoutsHint;
// `home` stays on the props for its callers; where the card lives is the plan's shape (lib/money-setup.ts).
export default function PayoutsFeesHint({ orgSlug, planId }: { orgSlug: string; planId: string; home: PayoutsHome }) {
  const { currentOrg } = useOrg();
  const org = { slug: orgSlug, planId, enabledAddons: currentOrg?.slug === orgSlug ? currentOrg.enabledAddons : null };
  const [read, setRead] = useState<PayoutsStaffRead | null>(null);
  useEffect(() => {
    if (!orgSlug) return;
    let stale = false;
    void loadPayoutsState(orgSlug, 'tournament').then(r => { if (!stale) setRead(r); });
    return () => { stale = true; };
  }, [orgSlug]);
  if (!read) return null;
  const owner = read.isOwner;
  // Club seats Stage 2: the refund policy and the online payments card share one home (lib/money-setup.ts); paused for the
  // policy where the club has the Refund policy row, the link opens that row's window.
  const policyCard = read.state === 'policy' && read.policyElsewhere;
  const path = moneySetupPath(org);
  const href = moneySetupHref(org, policyCard ? 'refund' : 'online-payments');
  // A new tab: this page saves as you type, and leaving it inside the save delay would lose the fee being edited.
  const door = <Link href={href} target="_blank" rel="noopener noreferrer" className={pc.hintDoor}>{path}</Link>;

  let line: React.ReactNode;
  switch (read.state) {
    case 'not_set_up':
    case 'setting_up':
      line = owner ? <>{H.notYetOwner} {door}</> : H.notYet(path);
      break;
    case 'taking':
    case 'still_on':
      line = H.on;
      break;
    case 'plan_ended':
      line = owner ? H.planEndedOwner : H.planEnded;
      break;
    case 'paused':
    case 'policy':
    case 'disconnected':
      line = owner ? <>{H.offOwner} {door} {H.offOwnerLink}</> : H.off(path);
      break;
    default:
      return null;
  }
  return <p className={ck.hint}>{line}</p>;
}
