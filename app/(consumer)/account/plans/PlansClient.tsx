'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import KitDialog, { DialogCancel } from '@/components/shared/KitDialog';
import PageNotice, { useNotice } from '@/components/shared/PageNotice';
import { coachWarmAttr } from '@/lib/coach-warm-preview';
import { PLANS_YOU_PAY_FOR_WORDS as W, type PlanYouPayFor } from '@/lib/team-payer';
import { STORE_APP_WORDS } from '@/lib/store-app-words';
import security from '../security/security.module.css';
import styles from './plans.module.css';

export type PlanCard = PlanYouPayFor & { canStop: boolean };

/**
 * The cards (drawing tab 2) and the Stop renewing window (tab 4). The server decided every state; this only opens Stripe's
 * page and runs the stop. Owner says "Owner", the name only (ask 2).
 */
export default function PlansClient({ cards }: { cards: PlanCard[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [asking, setAsking] = useState<PlanCard | null>(null);
  // The product's one notice line (One app Track C, C2-B, 2026-12-21): a success fades, an error stays and is an alert.
  const [notice, setNotice] = useNotice();
  const [stopError, setStopError] = useState<string | null>(null);

  // Back from Stripe's page through the browser's back-forward cache: the page is restored as it was left ("Opening Stripe…").
  useEffect(() => {
    const restored = (e: PageTransitionEvent) => { if (e.persisted) setBusy(null); };
    window.addEventListener('pageshow', restored);
    return () => window.removeEventListener('pageshow', restored);
  }, []);

  async function post(path: string, orgId: string): Promise<{ ok: boolean; status: number; url?: string; error?: string }> {
    const res = await fetch(`/api/account/plans-you-pay-for/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgId }),
    });
    const data = await res.json().catch(() => ({})) as { url?: string; error?: string };
    return { ok: res.ok, status: res.status, ...data };
  }

  async function openStripe(card: PlanCard) {
    setBusy(`portal:${card.orgId}`);
    setNotice(null);
    try {
      const answer = await post('portal', card.orgId);
      if (answer.ok && answer.url) {
        window.location.assign(answer.url);
        return;
      }
      setNotice({ tone: 'bad', text: answer.error ?? W.failedToOpen });
    } catch {
      setNotice({ tone: 'bad', text: W.failedToOpen });
    }
    setBusy(null);
  }

  async function stop(card: PlanCard) {
    setBusy(`stop:${card.orgId}`);
    setNotice(null);
    setStopError(null);
    try {
      const answer = await post('stop', card.orgId);
      if (answer.ok) {
        setAsking(null);
        setNotice({ tone: 'good', text: W.stoppedNotice(card.teamName) });
        router.refresh();
      } else if (answer.status === 409) {
        // The plan isn't renewing on their card any more (already set to end, or ended): the card was stale, so redraw it.
        setAsking(null);
        setNotice({ tone: 'bad', text: answer.error ?? W.notRenewing });
        router.refresh();
      } else {
        setStopError(answer.error ?? W.failedToStop);
      }
    } catch {
      setStopError(W.failedToStop);
    }
    setBusy(null);
  }

  return (
    <div className={security.stack}>
      {notice && <PageNotice notice={notice} />}
      {cards.map(card => (
        <section key={card.orgId} className={security.card} aria-label={card.teamName}>
          <h3 className={security.head}>
            {card.teamName}
            <span className={card.state === 'renews' ? security.chipOn : card.state === 'ended' ? security.chipOff : styles.chipWarn}>{W.chip[card.state]}</span>
          </h3>
          <dl className={styles.facts}>
            {card.planLabel && <><dt>{W.facts.plan}</dt><dd>{card.planLabel}</dd></>}
            {card.date && <>
              <dt>{card.state === 'wont_renew' ? (card.standing ? W.facts.ends : W.facts.paidThrough) : card.state === 'ended' ? W.facts.ended : W.facts.renews}</dt>
              <dd>{card.state === 'renews' || card.state === 'payment_failed' ? W.renewsOn(card.date) : card.date}</dd>
            </>}
            {card.ownerName && <><dt>{W.facts.owner}</dt><dd>{card.ownerName}</dd></>}
          </dl>
          {card.state === 'wont_renew' && <p className={security.fine}>{card.stoppedOn ? W.stopped(card.stoppedOn) : W.wontRenew(card.ownerName, card.date)}</p>}
          {card.state === 'payment_failed' && <p className={security.fine}>{W.failed}</p>}
          {/* Inside the store app the plan is a fact with no door (ruled 2026-12-14): Stripe's billing page and the stop are
              on the web. The stylesheet swaps the two, so nothing flashes (app/globals.css [data-store-hidden]). */}
          <p className={security.fine} data-store-only="">{STORE_APP_WORDS.managedOnWeb}</p>
          <div className={security.acts} data-store-hidden="">
            <button type="button" className={security.btn} disabled={busy !== null} onClick={() => openStripe(card)}>
              {busy === `portal:${card.orgId}` ? W.opening : card.state === 'ended' ? W.invoices : W.invoicesAndCard}
            </button>
            {card.canStop && (
              <button type="button" className={security.btn} disabled={busy !== null} onClick={() => setAsking(card)}>{W.stop}</button>
            )}
          </div>
        </section>
      ))}

      {asking && (
        <div style={{ display: 'contents' }} {...coachWarmAttr}>
          <KitDialog
            kind="question"
            title={W.stopTitle(asking.teamName)}
            busy={busy !== null}
            onClose={() => { setAsking(null); setStopError(null); }}
            footer={(
              <>
                <DialogCancel />
                <button type="button" className="btn btn-danger" disabled={busy !== null} onClick={() => stop(asking)}>
                  {busy === `stop:${asking.orgId}` ? W.stopping : W.stop}
                </button>
              </>
            )}
          >
            <p className={security.dialogText}>{W.stopBody(asking.date, asking.standing)}</p>
            <p className={security.dialogText}>{W.stopOwner(asking.ownerName)}</p>
            <p className={security.fine}>{W.stopUndo}</p>
            {stopError && <p className={security.noticeBad} role="alert">{stopError}</p>}
          </KitDialog>
        </div>
      )}
    </div>
  );
}
