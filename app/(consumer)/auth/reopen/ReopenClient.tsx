'use client';

import { useState } from 'react';
import Link from 'next/link';
import { StartColumn, StartFoot, StartHead, accountForm } from '@/components/auth/AccountForm';
import { REOPEN_WORDS as W } from '@/lib/account-close-words';
import { PRIVACY_EMAIL } from '@/lib/org-deletion-words';

/** Frame 9's three states: ask (the one button), done (Welcome back), spent (expired or used: amber, write to us). */
export default function ReopenClient({ token, ask }: {
  token: string;
  ask: { closedOn: string; until: string; plans: number } | null;
}) {
  const [state, setState] = useState<'ask' | 'busy' | 'done' | 'spent'>(ask ? 'ask' : 'spent');
  const [planPassed, setPlanPassed] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  async function reopen() {
    setState('busy');
    setFailed(null);
    try {
      const res = await fetch('/api/account/reopen', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }),
      });
      const data = await res.json().catch(() => ({})) as { ok?: boolean; planPassed?: boolean; code?: string };
      if (res.ok && data.ok) { setPlanPassed(!!data.planPassed); setState('done'); return; }
      if (data.code === 'spent') { setState('spent'); return; }
      setFailed(W.failed);
      setState('ask');
    } catch {
      setFailed(W.failed);
      setState('ask');
    }
  }

  if (state === 'done') {
    return (
      <StartColumn>
        <StartHead title={W.doneTitle} sub={W.doneSub} />
        <div className={accountForm.form}>
          {planPassed && <p className={accountForm.body}>{W.donePlanPassed}</p>}
          <Link href="/auth/login" className={accountForm.primary}>{W.signIn}</Link>
        </div>
      </StartColumn>
    );
  }

  if (state === 'spent' || !ask) {
    return (
      <StartColumn>
        <StartHead title={W.spentTitle} />
        <div className={accountForm.form}>
          <p className={`${accountForm.notice} ${accountForm.noticeWarn}`} role="status"><strong>{W.spentLead}</strong>{W.spentSub(PRIVACY_EMAIL)}</p>
          <Link href="/auth/login" className={accountForm.secondary}>{W.back}</Link>
        </div>
        <StartFoot legal>{null}</StartFoot>
      </StartColumn>
    );
  }

  return (
    <StartColumn>
      <StartHead title={W.askTitle} sub={W.askSub(ask.closedOn, ask.until)} />
      <div className={accountForm.form}>
        {ask.plans > 0 && <p className={accountForm.notice}>{W.askPlans(ask.plans)}</p>}
        {failed && <p className={`${accountForm.notice} ${accountForm.noticeError}`} role="alert">{failed}</p>}
        {/* A press, never the page opening: an email scanner that follows the link changes nothing. */}
        <button type="button" className={accountForm.primary} disabled={state === 'busy'} onClick={() => void reopen()}>
          {state === 'busy' ? W.reopening : W.reopen}
        </button>
      </div>
      <StartFoot legal>
        <p><Link href="/auth/login" className={accountForm.footLink}>{W.back}</Link></p>
      </StartFoot>
    </StartColumn>
  );
}
