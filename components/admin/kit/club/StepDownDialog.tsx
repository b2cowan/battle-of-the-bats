'use client';
/**
 * Step down as owner — the drawing's tab "Stepping down" (Club seats Stage 3, H1 and rulings 5-7; rules and words:
 * lib/owner-step-down.ts). Opened from the owner's own Manage window on The board, over it (KitDialog's form-over-form
 * exception, as the co-owner window). On a phone the kit's form window fills the screen (the drawing's "sheet": the shipped
 * kit's phone form wins).
 *
 *   - Another active owner: the two choices (Become an Admin / Leave the club), the plan callout with Open Plan & billing
 *     (warn, never block), who will be told, and the red Step down. The code follows through the product-wide code window
 *     (the app's code, or the one we email to an owner with no two-step).
 *   - The only owner: the door still opens, and says why, with the way out (Make co-owner…, or Invite someone when the club
 *     has no Admin yet). The server refuses the change too.
 */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { TWO_STEP_EMAIL_CODE, TWO_STEP_FRESH_CODE } from '@/lib/code-again';
import { STEP_DOWN_REFUSAL, STEP_DOWN_WORDS as W, type StepDownFacts, type StepDownThen } from '@/lib/owner-step-down';
import KitDialog from './KitDialog';
import PageNotice from './PageNotice';
import ck from './ClubKit.module.css';
import styles from './Members.module.css';

export default function StepDownDialog({
  orgName,
  orgQuery,
  billingHref,
  raised = false,
  onClose,
  onMakeCoOwner,
  onInvite,
  onSteppedDown,
}: {
  orgName: string;
  orgQuery: string;
  /** The owner's Plan & billing page (null where the organization has none). */
  billingHref: string | null;
  raised?: boolean;
  onClose: () => void;
  /** The only owner's way out: the co-owner window with nobody chosen. */
  onMakeCoOwner: () => void;
  /** The only owner with no Admin yet: the invite window. */
  onInvite: () => void;
  /** It went through: what they chose, and the remaining owners' names (the after notices). */
  onSteppedDown: (then: StepDownThen, owners: string[]) => void;
}) {
  const [facts, setFacts] = useState<StepDownFacts | null>(null);
  const [readFailed, setReadFailed] = useState(false);
  const [then, setThen] = useState<StepDownThen>('admin');
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  /** Set when the step-down landed and only leaving failed: the remaining owners, for the Admin ending. */
  const [landed, setLanded] = useState<string[] | null>(null);
  const close = landed ? () => onSteppedDown('admin', landed) : onClose;

  useEffect(() => {
    let live = true;
    fetch(`/api/admin/members/step-down${orgQuery}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((d: StepDownFacts) => { if (live) setFacts(d); })
      .catch(() => { if (live) setReadFailed(true); });
    return () => { live = false; };
  }, [orgQuery]);

  async function stepDown() {
    if (busy) return;
    setBusy(true);
    setRefusal(null);
    try {
      const res = await fetch(`/api/admin/members/step-down${orgQuery}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ then }),
      });
      const d = await res.json().catch(() => ({})) as { error?: string; code?: string; owners?: string[] };
      // The code window asked for their code and they closed it: nothing changed.
      if (res.status === 401 && (d.code === TWO_STEP_FRESH_CODE || d.code === TWO_STEP_EMAIL_CODE)) { setRefusal(W.declined); return; }
      // The step-down landed but leaving didn't: they are an Admin now. Say so here; closing the window reloads as an Admin.
      if (d.code === 'left_unfinished') { setLanded(d.owners ?? []); setRefusal(d.error ?? STEP_DOWN_REFUSAL.failed); return; }
      if (!res.ok) { setRefusal(d.error ?? STEP_DOWN_REFUSAL.failed); return; }
      onSteppedDown(then, d.owners ?? facts?.otherOwners.map(o => o.name) ?? []);
    } catch {
      setRefusal(STEP_DOWN_REFUSAL.failed);
    } finally {
      setBusy(false);
    }
  }

  // Reading, or the read failed: a small window that says so.
  if (!facts) {
    return (
      <KitDialog kind="question" title={W.title} raised={raised} onClose={onClose}
        footer={<button type="button" className="btn btn-outline" onClick={onClose}>{W.close}</button>}>
        <p className={styles.pickFine} role={readFailed ? 'alert' : 'status'}>{readFailed ? W.readFailed : W.reading}</p>
      </KitDialog>
    );
  }

  // ⚖ The only owner: the door is not hidden; it says why and offers the way out (the drawing's "The last owner").
  if (facts.otherOwners.length === 0) {
    const admins = facts.adminCount > 0;
    return (
      <KitDialog
        kind="question"
        title={W.title}
        raised={raised}
        onClose={onClose}
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={onClose}>{W.close}</button>
            <button type="button" className="btn btn-lime" onClick={admins ? onMakeCoOwner : onInvite}>
              {admins ? W.makeCoOwner : W.inviteSomeone}
            </button>
          </>
        )}
      >
        <p className={styles.stepLead}>{admins ? W.onlyOwner : W.onlyOwnerNoAdmin}</p>
        {admins && <p className={styles.pickFine}>{W.onlyOwnerAdmins(facts.firstAdminName, facts.adminCount)}</p>}
      </KitDialog>
    );
  }

  const others = facts.otherOwners.map(o => o.name);
  const movesTo = facts.billingMoves ? others[0] : null;
  return (
    <KitDialog
      kind="form"
      title={W.title}
      raised={raised}
      onClose={close}
      busy={busy}
      footer={landed ? (
        <button type="button" className="btn btn-outline" onClick={close}>{W.close}</button>
      ) : (
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="btn btn-danger" onClick={() => void stepDown()} disabled={busy}>
            {busy ? W.stepping : W.confirm}
          </button>
        </>
      )}
    >
      {refusal && <PageNotice notice={{ tone: 'bad', text: refusal }} />}
      <p className={styles.stepLead}>{W.lead(orgName, others)}</p>
      <fieldset className={styles.pickList}>
        <legend className="sr-only">What happens next</legend>
        <label className={styles.pickRow}>
          <input type="radio" name="step-down-then" checked={then === 'admin'} onChange={() => setThen('admin')} disabled={busy} />
          <span>{W.admin}<span className={styles.pickSub}>{W.adminHint}</span></span>
        </label>
        <label className={styles.pickRow}>
          <input type="radio" name="step-down-then" checked={then === 'leave'} onChange={() => setThen('leave')} disabled={busy} />
          <span>{W.leave}<span className={styles.pickSub}>{W.leaveHint(orgName)}</span></span>
        </label>
      </fieldset>
      <div className={`${ck.notice} ${ck.noticeWarn}`} role="note">
        <AlertTriangle size={15} aria-hidden />
        <div className={ck.noticeBody}>
          <strong className={styles.stepCalloutTitle}>{W.planTitle}</strong>
          {W.plan({ billedTo: facts.billedTo, charged: facts.charged, others, movesTo, pickedLongest: !!movesTo && others.length > 1 })}
          {billingHref && (
            <> <Link href={billingHref} className={ck.noticeLink}>{W.openBilling}</Link></>
          )}
        </div>
      </div>
      <p className={styles.pickFine}>{W.tellLine(others)}</p>
    </KitDialog>
  );
}
