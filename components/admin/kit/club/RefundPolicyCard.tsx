'use client';
/**
 * SETTINGS › "Refund policy" (Board Ready Stage 5 Part 4, Session 2; owner ruling 4, 2026-11-30). The club's ONE refund policy,
 * stored apart from Stripe so a club that only records payments has one too. Families, teams and sponsors read it before they
 * pay; the Payouts card shows the same words.
 *
 * ⚖ The OWNER changes it (`/api/admin/org-settings/refund-policy` refuses every other seat); an admin reads it with the line
 * "The club owner changes it." It saves as you go, the way the Payouts card's policy box does: on leaving the box, a blank is
 * refused and the saved words come back. Rendered only while `paidEventsOpen()` (its caller asks), and the route answers 404
 * while it is closed.
 */
import { useId, useState } from 'react';
import { REFUND_POLICY_MAX } from '@/lib/club-event-price';
import { SavePill } from './RepKit';
import ck from './ClubKit.module.css';
import styles from './Settings.module.css';

export type RefundPolicyView = { policy: string | null };


export const REFUND_POLICY_WORDS = {
  title: 'Refund policy',
  hint: 'One or two sentences. Families, teams and sponsors read it before they pay, for every paid event, registration and sponsorship. A change is for sign-ups and payments made after it. A refund policy is required once you take payments, so it can’t be left blank.',
  blankRefused: 'Write your refund policy, or keep the one you have.', // (not drawn)
  ownerChanges: 'The club owner changes it.', // (not drawn)
  notWritten: 'Not written yet.', // (not drawn)
  loadFailed: 'The refund policy didn’t load. Refresh the page to try again.', // (not drawn)
  couldntSave: 'Couldn’t save',
} as const;
const W = REFUND_POLICY_WORDS;

/** The card's read, as the page loads it. A failed read is null: the card then says so rather than show an empty box. */
export function loadRefundPolicy(orgQuery: string): Promise<RefundPolicyView | null> {
  return fetch(`/api/admin/org-settings/refund-policy${orgQuery}`)
    .then(r => (r.ok ? r.json() : Promise.reject(new Error())))
    .then((d: { policy?: unknown }) => ({ policy: typeof d.policy === 'string' ? d.policy : null }))
    .catch(() => null);
}

export default function RefundPolicyCard({ orgQuery, initial, canChange }: { orgQuery: string; initial: RefundPolicyView | null; canChange: boolean }) {
  const [saved, setSaved] = useState(initial?.policy ?? '');
  const [draft, setDraft] = useState(initial?.policy ?? '');
  const [blankRefused, setBlankRefused] = useState(false);
  const [serverRefused, setServerRefused] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const fieldId = useId();
  const hintId = useId();

  if (!initial) {
    return (
      <section className={styles.card} aria-labelledby="settings-refund">
        <h2 id="settings-refund" className={styles.cardTitle}>{W.title}</h2>
        <p className={ck.hint} role="alert">{W.loadFailed}</p>
      </section>
    );
  }

  const dirty = draft.trim() !== saved;

  async function save() {
    if (saving) return;
    setSaveError(null);
    if (!dirty) return;
    // Required: a blank is never sent — the saved words come back and the line says why.
    if (!draft.trim()) { setDraft(saved); setBlankRefused(true); return; }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/org-settings/refund-policy${orgQuery}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ policy: draft.trim() }),
      });
      const body = await res.json().catch(() => ({})) as { policy?: unknown; error?: unknown };
      if (res.status === 400 && typeof body.error === 'string') { setServerRefused(body.error); return; }
      if (!res.ok || typeof body.policy !== 'string') throw new Error();
      setSaved(body.policy);
      setDraft(body.policy);
    } catch {
      setSaveError(W.couldntSave);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="settings-refund">
      <h2 id="settings-refund" className={styles.cardTitle}>{W.title}</h2>
      {canChange ? (
        <div className={ck.field}>
          <textarea
            id={fieldId}
            className={ck.textarea}
            aria-labelledby="settings-refund"
            aria-describedby={hintId}
            rows={2}
            maxLength={REFUND_POLICY_MAX}
            value={draft}
            readOnly={saving}
            onChange={e => { setDraft(e.target.value); setBlankRefused(false); setServerRefused(null); setSaveError(null); }}
            onBlur={() => void save()}
          />
          <p id={hintId} className={ck.hint} role={blankRefused || serverRefused ? 'alert' : undefined}>{blankRefused ? W.blankRefused : (serverRefused ?? W.hint)}</p>
        </div>
      ) : (
        <>
          <p>{saved || <span className={ck.muted}>{W.notWritten}</span>}</p>
          <p className={ck.hint}>{W.hint}</p>
          <p className={ck.hint}>{W.ownerChanges}</p>
        </>
      )}
      {canChange && <SavePill saving={saving} dirty={dirty} error={saveError} onRetry={() => void save()} />}
    </section>
  );
}
