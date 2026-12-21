'use client';
/**
 * The Payouts state OUTSIDE Settings (Club Tier Stage 12a, copy §6; A1 and A6; Online payments Stage 3 Session B, U3 and D28).
 *
 *  - The TREASURER's status line: taking payments, needs attention (the owner fixes it), or off. Nothing while it is not
 *    set up or still setting up — there is nothing to tell them yet. On the Accounting overview (League and Club), on the
 *    house league Money page, and on the Teams page's payments line (a tournament-only club, which has no Money page).
 *  - The OWNER's quiet line, only while payouts are not set up: today's sentence plus "Let them pay online", which opens
 *    the card (A6). Roles that can't connect never see it: it would be a dead end. On Teams, house league Money and (D28)
 *    the Events list.
 *  - THE STAFF LINE (U3, ruled 2026-12-12 Ask 3): the treasurer's words, for whoever can refund in `program` and has no
 *    treasurer line here — ONLY while cards are off (`cardsOff`). Nothing on a working day, nothing while not set up. It
 *    reads the state-only route (`/api/admin/payouts/state`), never the card's. The owner's line and the staff line never
 *    show together: the owner reads the card and its notices.
 *
 * Reads the same view as the card; renders nothing while online payments aren't offered (switch, role, or a plan without
 * them for a club that never connected). A club wound down by a downgrade reads "Online payments off" (12d-2).
 */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatStoredDate } from '@/lib/timezone';
import { LEAVING_WORDS, payoutsWords, type PayoutsHome } from '@/lib/online-payment-words';
import { payoutsPath } from '@/lib/online-payment-account';
import { moneySetupPath } from '@/lib/money-setup';
import { useOrg } from '@/lib/org-context';
import { cardsOff, type PayoutsProgram, type PayoutsStaffRead } from '@/lib/online-payment-staff-state';
import { loadPayouts, type PayoutsView } from './PayoutsCard';
import { RepChip } from './RepKit';
import ck from './ClubKit.module.css';
import pc from './PayoutsCard.module.css';

/** The state-only read (U3, U6). Null when it isn't offered here or this person can't read it. */
export function loadPayoutsState(orgSlug: string, program: PayoutsProgram): Promise<PayoutsStaffRead | null> {
  return fetch(`/api/admin/payouts/state?orgSlug=${encodeURIComponent(orgSlug)}&program=${program}`, { credentials: 'same-origin' })
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null);
}

export default function PayoutsStatusLine({ orgSlug, planId, home, treasurerLine = true, program }: {
  orgSlug: string; planId: string; home: PayoutsHome;
  /** False where the treasurer's line has another home (a League or Club's Teams page, the Events list: it lives on Accounting). */
  treasurerLine?: boolean;
  /** The program whose working screen this is: whoever refunds in it gets the staff line while cards are off (U3). */
  program?: PayoutsProgram;
}) {
  const W = payoutsWords(home);
  // Club seats Stage 2: where the card lives is the plan's shape, add-ons included (Accounting can be one).
  const { currentOrg } = useOrg();
  const addons = currentOrg?.slug === orgSlug ? currentOrg.enabledAddons : null;
  const [view, setView] = useState<PayoutsView | null>(null);
  const [staff, setStaff] = useState<PayoutsStaffRead | null>(null);
  useEffect(() => {
    if (!orgSlug) return;
    let stale = false;
    // Both reads go out together: a registrar's card read is a 403, and asking the state second made every staff page wait
    // on that refusal first. The render below decides which one speaks (the owner's line and the staff line never show together).
    void Promise.all([loadPayouts(orgSlug), program ? loadPayoutsState(orgSlug, program) : Promise.resolve(null)]).then(([v, s]) => {
      if (stale) return;
      setView(v);
      setStaff(s);
    });
    return () => { stale = true; };
  }, [orgSlug, program]);
  const href = payoutsPath({ slug: orgSlug, planId, enabledAddons: addons });
  const path = moneySetupPath({ planId, enabledAddons: addons });

  if (view?.isOwner) {
    if (view.state !== 'not_set_up') return null;
    return (
      <p className={`${ck.hint} ${pc.statusLine}`}>
        {/* dot-join-ok: a quiet hint, two items: the door and the place it opens */}
        {W.quiet.line} <Link href={href}>{W.quiet.link}</Link> · {path}
      </p>
    );
  }

  const needs = (body: string, hint: string | null) => (
    <p className={`${ck.hint} ${pc.statusLine}`}>
      <RepChip tone="warn">{W.status.needsLead}</RepChip> {body}{hint ? ` ${hint}` : ''}
    </p>
  );
  const off = (lead: string, body: string) => (
    <p className={`${ck.hint} ${pc.statusLine}`}>
      {/* dot-join-ok: the shipped treasurer line, a quiet caption of two items (its lead, then its sentence), moved into one helper */}
      <strong>{lead}</strong> · {body}
    </p>
  );

  if (view && treasurerLine) {
    // 12d-2 (ask 4): a plan without online payments keeps the account connected — the line says online payments are off,
    // never "Taking payments" (/review of Part 3).
    if (view.windDown && view.state !== 'disconnected' && view.state !== 'not_set_up') {
      return off(LEAVING_WORDS.windDown.pill, `${LEAVING_WORDS.windDown.title}.`);
    }
    if (view.state === 'taking_payments') return off(W.status.takingLead, W.status.takingBody);
    if (view.state === 'needs_attention') {
      const deadline = view.deadline ? formatStoredDate(view.deadline, { withYear: false }) : null;
      return needs(view.pausedForPolicy ? W.status.needsBodyPolicy : view.paymentsOn ? W.status.needsBodyStillOn(deadline) : W.status.needsBody,
        W.status.needsOwnerHint(path));
    }
    if (view.state === 'disconnected') return off(W.status.offLead, W.status.offBody(formatStoredDate(view.disconnectedAt, { withYear: false })));
    return null;
  }

  // U3: the staff line — the same words, only while cards are off.
  if (!staff || staff.isOwner || !cardsOff(staff.state)) return null;
  switch (staff.state) {
    case 'paused': return needs(W.status.needsBody, W.status.needsOwnerHint(path));
    case 'policy': return needs(W.status.needsBodyPolicy, W.status.needsOwnerHint(path));
    case 'event_terms': return needs(W.status.eventTermsBody(path), null);
    case 'disconnected': return off(W.status.offLead, W.status.offBody(formatStoredDate(staff.disconnectedOn, { withYear: false })));
    case 'plan_ended': return off(LEAVING_WORDS.windDown.pill, `${LEAVING_WORDS.windDown.title}.`);
    default: return null;
  }
}
