'use client';

import { useState } from 'react';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { consoleDate } from '@/lib/console-dates';
import { legalPagePath } from '@/lib/legal-paths';
import { LEGAL_TITLES } from '@/lib/legal-words';
import { POLICY_NOTICE_MIN_DAYS } from '@/lib/policy-notice-words';
import { pluralize } from '@/lib/utils';
import type { PolicyNoticeStatus } from '@/lib/policy-notice';
import { useSignInAgain } from '../SignInAgain';
import kit from '../console.module.css';

/**
 * Records › Policy notice (Club Website Stage 3, Session 3A2). One press sends the notice to every account holder still owed
 * it: the page keeps calling the route, one budget at a time, until nobody is left or a call sends nothing. A second press
 * later sends only to accounts that joined since (or whose send failed).
 */
type SendAnswer = { ok?: boolean; error?: string; sentNow?: number; failedNow?: number; status?: PolicyNoticeStatus };

export default function PolicyNoticeClient({
  status: initial, currentUserEmail,
}: { status: PolicyNoticeStatus | 'failed'; currentUserEmail: string }) {
  const [status, setStatus] = useState(initial);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const signInAgain = useSignInAgain(currentUserEmail);

  if (status === 'failed') {
    return (
      <div className={kit.page}>
        <AdminPageHeader title="Policy notice" />
        <div role="alert" className={`${kit.callout} ${kit.calloutBad}`}><span>The account holders could not be counted. Reload the page to try again.</span></div>
      </div>
    );
  }

  const { notice, remaining } = status;

  const send = async () => {
    setSending(true);
    setError('');
    setDone('');
    let sent = 0;
    let failed = 0;
    const run = () => fetch('/api/platform-admin/policy-notice', { method: 'POST' });
    try {
      for (;;) {
        // Every call goes through the sign-in door: a long send can outlast the fresh sign-in, and the window then asks
        // again and carries on where it stopped (nobody is sent twice).
        const res = await signInAgain.send(run, {
          title: 'Sign in again to send the notice',
          lead: `This emails ${pluralize(sent > 0 ? remaining - sent : remaining, 'account holder')}.`,
          confirm: 'Sign in and send',
          foot: 'It sends once to each account. A second press sends only to accounts not yet sent.',
        });
        if (!res) break; // the sign-in window was closed: say what went, below
        const answer = await res.json() as SendAnswer;
        if (!res.ok || !answer.ok || !answer.status) throw new Error(answer.error ?? 'The notice could not be sent.');
        sent += answer.sentNow ?? 0;
        failed += answer.failedNow ?? 0;
        setStatus(answer.status);
        if (answer.status.remaining === 0 || (answer.sentNow ?? 0) === 0) break;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The notice could not be sent.');
    } finally {
      // What went is said even when a later call stopped (a press again picks up the rest).
      if (sent > 0 || failed > 0) {
        setDone(`Sent to ${pluralize(sent, 'account holder')} just now${failed ? `; ${failed} could not be sent and can be sent with another press` : ''}.`);
      }
      setSending(false);
    }
  };

  return (
    <div className={kit.page}>
      <AdminPageHeader
        title="Policy notice"
        actions={notice ? (
          <button type="button" className="btn btn-primary" onClick={send} disabled={sending || !status.sendable || !status.hasWords || remaining === 0}>
            {sending ? `Sending… ${status.sent} of ${status.total}` : 'Send the notice'}
          </button>
        ) : undefined}
      />
      {signInAgain.window}

      {!notice ? (
        <p className={kit.empty}>No new policy version is waiting. When one is registered with a later date, its notice is sent from here.</p>
      ) : (
        <>
          <section className={kit.section}>
            <p className={kit.sectionLede}>
              New versions take effect on <strong>{consoleDate(notice.effectiveOn)}</strong>. The email tells every account holder, names each
              document and links its new version.
            </p>
            <ul>
              {notice.documents.map(d => (
                <li key={d}><a className={kit.nameLink} href={legalPagePath(d, notice.effectiveOn)} target="_blank" rel="noreferrer">{LEGAL_TITLES[d]}</a></li>
              ))}
            </ul>
            {status.subject && <p className={kit.caption}>Subject: {status.subject}</p>}
          </section>

          <section className={kit.band} aria-label="The notice at a glance">
            <div className={kit.bandCell}><span className={kit.bandLabel}>Account holders</span><strong className={kit.bandValue}>{status.total}</strong></div>
            <div className={kit.bandCell}><span className={kit.bandLabel}>Sent</span><strong className={kit.bandValue}>{status.sent}</strong></div>
            <div className={kit.bandCell}><span className={kit.bandLabel}>Still to send</span><strong className={kit.bandValue}>{remaining}</strong></div>
            <div className={kit.bandCell}><span className={kit.bandLabel}>Send by</span><strong className={kit.bandValueText}>{status.sendBy ? consoleDate(status.sendBy) : '—'}</strong><span className={kit.bandNote}>{POLICY_NOTICE_MIN_DAYS} days before</span></div>
          </section>

          {!status.hasWords ? (
            <div role="alert" className={`${kit.callout} ${kit.calloutBad}`}>
              <span><strong>No approved words for these versions.</strong> The notice says what is new in one sentence, written by /legal and approved by you; until it is, nothing sends.</span>
            </div>
          ) : !status.sendable ? (
            <div role="alert" className={`${kit.callout} ${kit.calloutBad}`}>
              <span>
                <strong>Too late to send.</strong> Fewer than {POLICY_NOTICE_MIN_DAYS} days remain before {consoleDate(notice.effectiveOn)}. Move the new versions
                to a later date (never earlier); that is a new notice, and everyone is emailed the new date.
              </span>
            </div>
          ) : remaining > 0 ? (
            <p className={kit.callout}>This sends to {pluralize(remaining, 'account holder')}. Nothing sends until you press Send the notice.</p>
          ) : (
            <p className={kit.callout}>Every account holder has been sent this notice.</p>
          )}
        </>
      )}

      {error && <div role="alert" className={`${kit.callout} ${kit.calloutBad}`}><span>{error}</span></div>}
      {done && <p role="status" className={kit.notice}>{done}</p>}
    </div>
  );
}
