'use client';
/**
 * Make an admin a co-owner — drawing 6c (Close my account, Stage 3 A; plan §6.1, ruling 1). The kit's form window: on a
 * phone it fills the screen and covers the bar. One card per ACTIVE admin of the club (the server refuses anyone else; the
 * list only shows who it would accept), the chosen one olive, then Make co-owner, which asks for the owner's two-step code
 * through the product-wide code window (CodeAgainProvider) and sends the same press again once it is typed.
 *
 * Opened from a person's Manage window on the Members screen with that person already chosen; in Stage 4 the close screen
 * opens the same window with nobody chosen. Rule and words: lib/co-owner.ts.
 */
import { useState } from 'react';
import { TWO_STEP_EMAIL_CODE, TWO_STEP_FRESH_CODE } from '@/lib/code-again';
import { formatInOrgZone } from '@/lib/timezone';
import { CO_OWNER_WORDS as W } from '@/lib/co-owner';
import KitDialog from './KitDialog';
import PageNotice from './PageNotice';
import { memberName, type KitMember } from './members-types';
import styles from './Members.module.css';

/** The rows the window offers: active admins with an account, never the viewer, never a team's coaching row. */
export function coOwnerCandidates(members: KitMember[], viewerUserId: string | null | undefined): KitMember[] {
  return members.filter(m => m.role === 'admin' && m.status === 'active' && !!m.userId && m.userId !== viewerUserId
    && m.section !== 'coaching_staff');
}

export default function MakeCoOwnerDialog({
  orgName,
  orgQuery,
  admins,
  initialMemberId = null,
  raised = false,
  onClose,
  onDone,
}: {
  orgName: string;
  orgQuery: string;
  admins: KitMember[];
  initialMemberId?: string | null;
  /** Opened from a person's Manage window: it rises over that form (KitDialog's one form-over-form exception). */
  raised?: boolean;
  onClose: () => void;
  /** The promotion went through: the page's notice, then the list is read again. */
  onDone: (notice: string) => Promise<void> | void;
}) {
  const [chosen, setChosen] = useState<string | null>(
    initialMemberId && admins.some(a => a.id === initialMemberId) ? initialMemberId : null,
  );
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);

  async function confirm() {
    const target = admins.find(a => a.id === chosen);
    if (!target) return;
    setBusy(true);
    setRefusal(null);
    try {
      const res = await fetch(`/api/admin/members/${target.id}/co-owner${orgQuery}`, { method: 'POST' });
      const d = await res.json().catch(() => ({})) as { error?: string; code?: string; emailed?: boolean };
      // The code window asked for the owner's code and they said no: nothing changed.
      if (res.status === 401 && (d.code === TWO_STEP_FRESH_CODE || d.code === TWO_STEP_EMAIL_CODE)) { setRefusal(W.codeDeclined); return; }
      if (!res.ok) { setRefusal(d.error ?? W.failed); return; }
      await onDone(W.done(memberName(target), d.emailed === true));
    } catch {
      setRefusal(W.offline);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KitDialog
      kind="form"
      title={W.title}
      raised={raised}
      onClose={onClose}
      busy={busy}
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={() => void confirm()} disabled={busy || !admins.some(a => a.id === chosen)}>
            {busy ? W.confirming : W.confirm}
          </button>
        </>
      )}
    >
      {admins.length === 0 ? (
        <p className={styles.pickFine}>{W.none}</p>
      ) : (
        <>
          <p className={styles.pickFine}>{W.lead(orgName)}</p>
          <fieldset className={styles.pickList}>
            <legend className="sr-only">Admins</legend>
            {admins.map(a => (
              <label key={a.id} className={styles.pickRow}>
                <input
                  type="radio"
                  name="co-owner-pick"
                  checked={chosen === a.id}
                  onChange={() => { setChosen(a.id); setRefusal(null); }}
                  disabled={busy}
                />
                <span>
                  {memberName(a)}
                  {a.acceptedAt && (
                    <span className={styles.pickSub}>{W.since(formatInOrgZone(a.acceptedAt, { month: 'short', year: 'numeric' }))}</span>
                  )}
                </span>
              </label>
            ))}
          </fieldset>
          <p className={styles.pickFine}>{W.onlyActive}</p>
        </>
      )}
      {refusal && <PageNotice notice={{ tone: 'bad', text: refusal }} />}
    </KitDialog>
  );
}
