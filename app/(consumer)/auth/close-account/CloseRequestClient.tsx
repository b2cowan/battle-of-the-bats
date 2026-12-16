'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { EmailField, StartColumn, StartFoot, StartHead, accountForm } from '@/components/auth/AccountForm';
import { useLegalLinks } from '@/components/legal/LegalLinksProvider';
import { SIGN_IN_REASON } from '@/lib/auth-errors';
import { CLOSE_REQUEST_WORDS as W } from '@/lib/account-close-words';
import { PRIVACY_EMAIL } from '@/lib/org-deletion-words';
import styles from '@/app/(consumer)/account/security/close/close.module.css';

/**
 * Frame 10 (ask for a link) and frame 11 (check your email): forgot-password's page, with "What happens next" and the kept
 * line (/legal (f)) under the button. The sent state is the same for every address — the route answers the same for all.
 */
export default function CloseRequestClient() {
  const searchParams = useSearchParams();
  const legal = useLegalLinks();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed' | 'limited'>('idle');
  const [sentOnce, setSentOnce] = useState(false);
  // A link that could not be used lands here with the reason (the tap page's broken-link hand-off).
  const showExpired = searchParams.get('reason') === SIGN_IN_REASON.expiredLink && !sentOnce;

  // The sent block takes focus when it opens: the button that submitted the form is gone (forgot-password's rule).
  const sentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (status === 'sent') sentRef.current?.focus();
  }, [status]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('sending');
    try {
      const res = await fetch('/api/account/close-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (res.status === 429) { setStatus('limited'); return; }
      if (!res.ok) throw new Error(`close-request ${res.status}`);
      setStatus('sent');
      setSentOnce(true);
    } catch {
      setStatus('failed');
    }
  }

  if (status === 'sent') {
    return (
      <StartColumn>
        <div className={accountForm.focusBlock} tabIndex={-1} ref={sentRef}>
          <StartHead title={W.sentTitle} sub={<>{W.sent.before}<strong>{email}</strong>{W.sent.after} {W.sentHelp(PRIVACY_EMAIL)}</>} />
          <StartFoot split>
            <button type="button" className={accountForm.footLink} onClick={() => setStatus('idle')}>{W.differentEmail}</button>
            <Link href="/" className={accountForm.footLink}>{W.home}</Link>
          </StartFoot>
        </div>
      </StartColumn>
    );
  }

  return (
    <StartColumn>
      <StartHead title={W.title} sub={W.sub} />

      <form onSubmit={handleSubmit} className={accountForm.form}>
        {showExpired && (
          <div className={accountForm.noticeWarn} role="status">
            <strong>{W.expiredLead}</strong>{' '}{W.expiredText}
          </div>
        )}

        <EmailField id="close-email" value={email} onChange={setEmail} autoFocus={!showExpired} disabled={status === 'sending'} />

        {status === 'failed' && (
          <div className={accountForm.noticeWarn} role="alert"><strong>{W.failedLead}</strong>{' '}{W.failedText}</div>
        )}
        {status === 'limited' && (
          <div className={accountForm.noticeWarn} role="alert"><strong>{W.limitedLead}</strong>{' '}{W.limitedText}</div>
        )}

        <button type="submit" className={accountForm.primary} disabled={status === 'sending'}>
          {status === 'sending' ? W.sending : W.send}
        </button>

        <section className={styles.card} aria-labelledby="close-next">
          <h2 id="close-next" className={styles.head}>{W.nextHeading}</h2>
          <p className={styles.body}>{W.next}</p>
          <p className={styles.body}>{W.firstStep}</p>
        </section>
        <div>
          <p className={styles.fine}>{W.kept.text}</p>
          {/* The sign-in pages' own link, on its own line: a 44px tap target that doesn't stretch the sentence. */}
          {legal && <Link href={`${legal.privacyHref}#closing-your-account`} className={accountForm.footLink}>{W.kept.link}</Link>}
        </div>
      </form>

      <StartFoot legal>
        {/* Two siblings, so the foot's own wrap centres the path on a second line on a phone (/design 2026-12-15). */}
        <span>{W.signedIn.trim()}</span>
        <Link href="/account/security/close" className={accountForm.footLink}>{W.signedInPath}</Link>
      </StartFoot>
    </StartColumn>
  );
}
