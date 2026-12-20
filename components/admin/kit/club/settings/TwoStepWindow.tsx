'use client';
/**
 * SETTINGS › TWO-STEP SIGN-IN (Board Ready · two-step sign-in, Part 3; a record window since Club seats Stage 2, Session 2A,
 * ruling 4). The club's two switches, both off by default: "Require it for the board" and "Also require it for coaches".
 *
 *   - It READS first: who it is required for, since when, and the 14 days. The OWNER's pencil turns it into the two
 *     switches; an admin reads it with the lock line and no pencil (ruled 2026-11-11).
 *   - The owner must have two-step on first (the route refuses, and the form says so before the press).
 *   - Turning one OFF still asks first, in the house question window over this one. The route then asks for the owner's
 *     code through the ONE "type your code again" window (components/shared/CodeAgainProvider.tsx answers the refusal and
 *     re-sends the press), and emails the club's other owners, admins and treasurer.
 *   - A switch saves when pressed; the window's SavePill says so (no foot: Done left every record window, 2026-10-09).
 */
import { useState } from 'react';
import Link from 'next/link';
import { formatStoredDate } from '@/lib/timezone';
import { TWO_STEP_FRESH_CODE } from '@/lib/code-again';
import { ORG_SETTINGS_WORDS } from '@/lib/org-settings-words';
import KitDialog from '../KitDialog';
import { SavePill } from '../RepKit';
import ck from '../ClubKit.module.css';
import styles from '../Settings.module.css';

const W = ORG_SETTINGS_WORDS.twoStep;
type Which = 'board' | 'coaches';
export type TwoStepSwitches = {
  board: { since: string | null };
  coaches: { since: string | null };
  graceDays: number;
  canChange: boolean;
  ownerHasTwoStep: boolean | null;
  isTestOrganization: boolean;
};

export function loadTwoStepSwitches(orgQuery: string): Promise<TwoStepSwitches | null> {
  return fetch(`/api/admin/org-settings/two-step${orgQuery}`)
    .then(r => (r.ok ? r.json() : Promise.reject(new Error())))
    .catch(() => null);
}

const ROWS: Record<Which, { label: string; read: string; who: string; askTitle: string; askBody: string }> = {
  board: {
    label: 'Require it for the board',
    read: W.forBoard,
    who: 'Owner, admins, treasurers, registrars and league admins.',
    askTitle: 'Stop requiring two-step sign-in for the board?',
    askBody: 'People who have it on keep it. New board members won’t be asked to set it up. We’ll email your club’s other owners, admins and treasurer that you turned it off.',
  },
  coaches: {
    label: 'Also require it for coaches',
    read: W.forCoaches,
    who: 'Every coach on your club’s teams.',
    askTitle: 'Stop requiring two-step sign-in for coaches?',
    askBody: 'Coaches who have it on keep it. New coaches won’t be asked to set it up. We’ll email your club’s other owners, admins and treasurer that you turned it off.',
  },
};

function addDays(iso: string, days: number): string {
  return new Date(Date.parse(iso) + days * 86_400_000).toISOString();
}

export default function TwoStepWindow({ orgQuery, initial, onChanged, onClose }: {
  orgQuery: string;
  initial: TwoStepSwitches;
  onChanged: (next: TwoStepSwitches) => void;
  onClose: () => void;
}) {
  const [data, setData] = useState<TwoStepSwitches>(initial);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<Which | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [askOff, setAskOff] = useState<Which | null>(null);
  const [lastPress, setLastPress] = useState<{ which: Which; on: boolean } | null>(null);
  // The clock, read once per mount (render stays pure): "has until" vs "has passed".
  const [now] = useState(() => Date.now());

  async function change(which: Which, on: boolean) {
    setBusy(which);
    setError(null);
    setLastPress({ which, on });
    try {
      const res = await fetch(`/api/admin/org-settings/two-step${orgQuery}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ which, on }),
      });
      const body = await res.json().catch(() => ({})) as Partial<TwoStepSwitches> & { error?: string; code?: string };
      // The one window asked for the code and the person said no: nothing changed.
      if (res.status === 401 && body.code === TWO_STEP_FRESH_CODE) { setError('Nothing changed. Turning it off needs your code.'); return; }
      if (!res.ok || !body.board) { setError(body.error ?? 'That didn’t save. Try again.'); return; }
      setData(body as TwoStepSwitches);
      onChanged(body as TwoStepSwitches);
      setAskOff(null);
    } catch {
      setError('That didn’t save. Try again.');
    } finally {
      setBusy(null);
    }
  }

  const ownerNeedsOwn = data.canChange && data.ownerHasTwoStep === false;
  // `reading`: the read view states facts, so a requirement that is off names only who it would cover. The days to set it
  // up describe what turning it on does, which only makes sense beside the switch (/review 2026-12-19).
  const sentence = (which: Which, reading = false) => {
    const row = ROWS[which];
    const since = data[which].since;
    if (!since) return reading ? row.who : `${row.who} They get ${data.graceDays} days to set it up.`;
    const until = addDays(since, data.graceDays);
    // "Has until" is true for people already seated when it was turned on; someone who joins later gets their own 14 days.
    return Date.parse(until) > now
      ? `${row.who} On since ${formatStoredDate(since, { withYear: false })}. Everyone already in these roles has until ${formatStoredDate(until, { withYear: false })}; anyone new gets ${data.graceDays} days.`
      : `${row.who} On since ${formatStoredDate(since, { withYear: false })}. Anyone new gets ${data.graceDays} days to set it up.`;
  };

  const notes = (
    <>
      <p className={ck.hint}>Anyone can turn on two-step sign-in for their own account. You can also make it required.</p>
      {data.isTestOrganization && <p className={ck.hint}>This is a test organization: a requirement here never applies.</p>}
    </>
  );

  // Shown in both views: an owner learns why the switches are locked before pressing the pencil (/review 2026-12-19).
  const ownNotice = ownerNeedsOwn && (
    <div className={`${ck.notice} ${ck.noticeWarn}`} role="status">
      <div className={ck.noticeBody}>
        Turn on two-step sign-in for your own account first. Then you can turn a requirement on or off.{' '}
        <Link href="/account/security" className={styles.noticeLink}>Open Sign-in &amp; security</Link>
      </div>
    </div>
  );

  const read = (
    <>
      {ownNotice}
      <dl className={styles.facts}>
        {(['board', 'coaches'] as const).map(which => (
          <div key={which} className={styles.factPair}>
            <dt>{ROWS[which].read}</dt>
            <dd>{data[which].since ? W.required : W.notRequired}<span className={styles.factSub}>{sentence(which, true)}</span></dd>
          </div>
        ))}
      </dl>
      <div className={styles.factsNote}>
        {notes}
        {!data.canChange && <p className={styles.lock}>{ORG_SETTINGS_WORDS.ownerChanges}</p>}
      </div>
    </>
  );

  const edit = (
    <>
      {notes}
      {ownNotice}
      {(['board', 'coaches'] as const).map(which => {
        const on = Boolean(data[which].since);
        return (
          <div className={ck.switchRow} key={which}>
            <div className={ck.switchText}>
              <span className={ck.switchName} id={`two-step-switch-${which}`}>{ROWS[which].label}</span>
              <p className={ck.hint}>{sentence(which)}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-labelledby={`two-step-switch-${which}`}
              className={ck.switch}
              disabled={busy !== null || ownerNeedsOwn}
              id={`two-step-switch-${which}-btn`}
              onClick={() => { if (on) setAskOff(which); else void change(which, true); }}
            />
          </div>
        );
      })}
    </>
  );

  return (
    <>
      <KitDialog kind="form" record size="medium" eyebrow={ORG_SETTINGS_WORDS.eyebrow} title={W.title} onClose={onClose} busy={busy !== null}
        edit={data.canChange ? { editing, label: editing ? ORG_SETTINGS_WORDS.details.done : W.edit, disabled: busy !== null, onToggle: () => setEditing(e => !e) } : undefined}
        status={editing ? <SavePill inline saving={busy !== null} dirty={false} error={askOff ? null : error}
          onRetry={() => { if (lastPress) { if (lastPress.on) void change(lastPress.which, true); else setAskOff(lastPress.which); } }} /> : undefined}>
        {editing ? edit : read}
      </KitDialog>

      {askOff && (
        <KitDialog
          kind="question"
          title={ROWS[askOff].askTitle}
          onClose={() => { if (!busy) { setAskOff(null); setError(null); } }}
          busy={busy !== null}
          footer={
            <>
              <button type="button" className="btn btn-outline" onClick={() => { setAskOff(null); setError(null); }} disabled={busy !== null}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={() => void change(askOff, false)} disabled={busy !== null} data-autofocus="" id="two-step-stop-requiring">
                {busy ? 'Saving…' : 'Stop requiring it'}
              </button>
            </>
          }
        >
          <p>{ROWS[askOff].askBody}</p>
          {error && <p role="alert">{error}</p>}
        </KitDialog>
      )}
    </>
  );
}
