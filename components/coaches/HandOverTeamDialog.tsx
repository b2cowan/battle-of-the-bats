'use client';
/**
 * Hand the team over — drawing 6b's handover row (Close my account, Stage 3 B; plan §6.2, rulings S3-1 and S3-4), built to
 * be reused the way the co-owner window (6c) is: one row per ACTIVE staff member of the team other than the owner (the
 * server refuses anyone else), the chosen one olive, then Hand over, which asks for the owner's two-step code through the
 * product-wide code window (CodeAgainProvider) and sends the same press again once it is typed.
 *
 * Opened from a coach's access window on the Staff page with that coach already chosen (owner 2026-12-14); in Stage 4 the
 * close screen opens it with nobody chosen. ⚠ 6b's words "and billing owner… The plan carries on with them" are NOT said:
 * the billing owner does not move (S3-1). Rule and words: lib/team-handover.ts.
 *
 * On the one coach window (QuestionShell, a form): it owns the overlay, the head, the floor and the phone's Back. A pick is
 * not typing, so closing never asks.
 */
import { useRef, useState } from 'react';
import QuestionShell, { QuestionCancel, QuestionReason } from '@/components/coaches/QuestionShell';
import { TWO_STEP_FRESH_CODE } from '@/lib/code-again';
import { formatStoredDate } from '@/lib/timezone';
import { HANDOVER_WORDS as W } from '@/lib/team-handover-words';
import type { StaffMember } from '@/components/coaches/CoachStaffSheet';
import shared from '@/app/[orgSlug]/coaches/coaches.module.css';
import css from './HandOverTeamDialog.module.css';

/** The rows the window offers: the team's active staff, never the owner looking. */
export function handOverCandidates(staff: StaffMember[], viewerUserId: string | null | undefined): StaffMember[] {
  return staff.filter(m => !!m.userId && m.userId !== viewerUserId);
}

const nameOf = (m: StaffMember) => m.displayName || m.email || 'This coach';

export default function HandOverTeamDialog({
  orgSlug,
  teamId,
  teamName,
  staff,
  initialMemberId = null,
  onClose,
  onDone,
}: {
  orgSlug: string;
  teamId: string;
  teamName: string;
  /** Already filtered by `handOverCandidates`. */
  staff: StaffMember[];
  initialMemberId?: string | null;
  onClose: () => void;
  /** The handover went through: the page's notice, then the page is read again (the viewer is no longer the owner). */
  onDone: (notice: string) => Promise<void> | void;
}) {
  const [chosen, setChosen] = useState<string | null>(
    initialMemberId && staff.some(m => m.memberId === initialMemberId) ? initialMemberId : null,
  );
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);

  // Two quick presses send one request (the second would read "only the owner" over a handover that went through).
  const sending = useRef(false);
  async function confirm() {
    const target = staff.find(m => m.memberId === chosen);
    if (!target || sending.current) return;
    sending.current = true;
    setBusy(true);
    setRefusal(null);
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/staff/${target.memberId}/hand-over`, { method: 'POST' });
      const d = await res.json().catch(() => ({})) as { error?: string; code?: string; emailed?: boolean; notice?: string };
      // The code window asked for the owner's code and they said no: nothing changed.
      if (res.status === 401 && d.code === TWO_STEP_FRESH_CODE) { setRefusal(W.codeDeclined); return; }
      if (!res.ok) { setRefusal(d.error ?? W.failed); return; }
      await onDone(d.notice ?? W.done(nameOf(target), d.emailed === true));
    } catch {
      setRefusal(W.offline);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  const canConfirm = staff.some(m => m.memberId === chosen);
  return (
    <QuestionShell open onClose={onClose} busy={busy} ariaLabel={W.title} title={W.title}
      footer={<>
        <QuestionCancel className={shared.btnGhost} />
        <button type="button" className={shared.btnPrimary} onClick={() => void confirm()} disabled={busy || !canConfirm}>
          {busy ? W.confirming : W.confirm}
        </button>
      </>}
    >
      <div data-hand-over="">
        {staff.length === 0 ? (
          <p className={css.lead}>{W.none}</p>
        ) : (
          <>
            <p className={css.lead}>{W.lead(teamName)}</p>
            <fieldset className={css.pickList}>
              <legend className="sr-only">Staff</legend>
              {staff.map(m => (
                <label key={m.memberId} className={css.pickRow}>
                  <input
                    type="radio"
                    name="hand-over-pick"
                    checked={chosen === m.memberId}
                    onChange={() => { setChosen(m.memberId); setRefusal(null); }}
                    disabled={busy}
                  />
                  <span>
                    {nameOf(m)}
                    {m.joinedAt && <span className={css.pickSub}>{W.since(formatStoredDate(m.joinedAt, { withYear: true }))}</span>}
                  </span>
                </label>
              ))}
            </fieldset>
            <p className={css.fine}>{W.onlyActive}</p>
            <p className={css.fine}>{W.plan}</p>
          </>
        )}
      </div>
      <QuestionReason className={shared.errorText}>{refusal}</QuestionReason>
    </QuestionShell>
  );
}
