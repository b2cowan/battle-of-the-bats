'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TriangleAlert, Users } from 'lucide-react';
import { StartColumn, StartFoot, StartHead, accountForm } from '@/components/auth/AccountForm';
import TwoStepCodeStep from '@/components/auth/TwoStepCodeStep';
import { Callout, CloseFacts, ClosedScreen, PaidTeamCard, type ClosedResult } from '@/app/(consumer)/account/security/close/CloseFacts';
import styles from '@/app/(consumer)/account/security/close/close.module.css';
import type { CloseScreenView } from '@/lib/account-close-screen-server';
import { CLOSE_REQUEST_PATH, type CloseLinkState } from '@/lib/account-close-link';
import {
  CLOSE_LINK_WORDS as L, CLOSE_REFUSALS, CLOSE_REQUEST_WORDS as R, CLOSE_SCREEN_WORDS as W,
} from '@/lib/account-close-words';

/**
 * Frame 12's states, and frame 8 after a close. Nothing here decides who may close: the route asks again (the link's hour,
 * the code, a ban, a club with no other owner), and the engine refuses a club left with no owner there too.
 */
export default function CloseConfirmClient({ mode, view, readFailed, email }: {
  mode: CloseLinkState; view: CloseScreenView | null; readFailed: boolean; email: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closed, setClosed] = useState<ClosedResult | null>(null);
  const [spent, setSpent] = useState(false);

  async function close() {
    setBusy(true);
    setError(null);
    try {
      // No manual header: a stale two-step code is answered by the product-wide code window, which sends this press again.
      const res = await fetch('/api/account/close-by-link', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ confirm: true }),
      });
      const data = await res.json().catch(() => ({})) as Partial<ClosedResult> & { ok?: boolean; code?: string; error?: string };
      if (res.ok && data.ok) {
        setClosed({ until: data.until ?? '', email: data.email ?? email, plans: data.plans ?? [], paidFor: data.paidFor ?? [], endedNow: data.endedNow ?? [] });
        return;
      }
      if (data.code === 'link_spent') { setSpent(true); return; }
      // A club found to need an owner only now (a co-owner left meanwhile): the page reads again and shows 12c.
      // No error kept for it: 12c says why, and a stale one must not reappear if the view flips back (/review 2026-12-15).
      if (data.code === 'sole_owner') { router.refresh(); return; }
      setError(data.error ?? CLOSE_REFUSALS.failed);
    } catch {
      // Sent, but no answer came back: the close may have happened (its email says so), so never "nothing changed".
      setError(CLOSE_REFUSALS.no_answer);
    } finally {
      setBusy(false);
    }
  }

  if (closed) return <StartColumn><ClosedScreen closed={closed} /></StartColumn>;

  if (spent || mode === 'spent') {
    return (
      <StartColumn>
        <StartHead title={L.spentTitle} />
        <div className={accountForm.form}>
          <p className={`${accountForm.notice} ${accountForm.noticeWarn}`} role="status"><strong>{L.spentLead}</strong> {L.spentText}</p>
          <Link href={CLOSE_REQUEST_PATH} className={accountForm.primary}>{L.spentButton}</Link>
        </div>
        <StartFoot legal>
          <p><Link href="/" className={accountForm.footLink}>{R.home}</Link></p>
        </StartFoot>
      </StartColumn>
    );
  }

  if (mode === 'password') {
    return (
      <StartColumn>
        <StartHead title={L.passwordTitle} sub={L.passwordText} />
        <div className={accountForm.form}>
          <Link href="/account/security/close" className={accountForm.primary}>{L.passwordButton}</Link>
        </div>
        <StartFoot legal>
          <p><Link href="/" className={accountForm.footLink}>{R.home}</Link></p>
        </StartFoot>
      </StartColumn>
    );
  }

  // 12b: the code first (the shipped sign-in code step: an authenticator code, a backup code, or "lost your phone?").
  if (mode === 'code') {
    return (
      <StartColumn>
        {/* A plain line: the code step under it carries the page's heading ("Enter your code"). */}
        <p className={accountForm.notice} role="status">{L.codeSub}</p>
        <TwoStepCodeStep
          email={email}
          next={null}
          showDifferentAccount={false}
          offerNewPhone={false}
          continueLabel={L.codeContinue}
          onDone={() => router.refresh()}
        />
      </StartColumn>
    );
  }

  if (!view) {
    return (
      <StartColumn>
        <StartHead title={L.title} />
        <p className={`${accountForm.notice} ${accountForm.noticeError}`} role="alert">{readFailed ? W.readFailed : CLOSE_REFUSALS.failed}</p>
      </StartColumn>
    );
  }

  // 12c: a club this person alone owns. Handing it over (or asking us to delete it) is on the account's close screen.
  const needs = view.clubs.filter(c => c.state === 'needs').map(c => c.orgName);
  if (needs.length > 0) {
    return (
      <StartColumn>
        <StartHead title={L.title} />
        <div className={styles.stack}>
          <Callout tone="amber" icon={TriangleAlert} role="status" lead={L.soleOwnerLead(needs)}>{L.soleOwnerText}</Callout>
          <div className={`${styles.ctas} ${styles.ctasStacked}`}>
            <Link href="/account/security/close" className={styles.ctaPrimary}>{L.soleOwnerButton}</Link>
          </div>
        </div>
        <StartFoot legal>
          <p><Link href="/" className={accountForm.footLink}>{R.home}</Link></p>
        </StartFoot>
      </StartColumn>
    );
  }

  // 12a: screen 2's lists, then the two buttons (D1: Keep my account is the one lime, Close my account the white button).
  return (
    <StartColumn>
      <StartHead title={L.title} sub={L.sub} />
      <div className={styles.stack}>
        {view.paidTeams.map(t => (
          <div key={t.orgId} className={styles.ways}>
            <Callout tone="olive" icon={Users} lead={W.paidTeamLead(t.teamName, t.otherCoaches)} />
            <PaidTeamCard team={t} />
          </div>
        ))}

        <CloseFacts view={view} />

        {error && <p className={styles.noticeBad} role="alert">{error}</p>}

        <div className={`${styles.ctas} ${styles.ctasStacked}`}>
          <Link href="/account" className={styles.ctaPrimary}>{W.keep}</Link>
          {/* A press, never the page opening: the link's own page already spent nothing, and this acts only here. */}
          <button type="button" className={styles.ctaGhost} disabled={busy} onClick={() => void close()}>
            {busy ? L.closing : W.close}
          </button>
        </div>
      </div>
      <StartFoot legal>
        <p><Link href="/" className={accountForm.footLink}>{R.home}</Link></p>
      </StartFoot>
    </StartColumn>
  );
}
