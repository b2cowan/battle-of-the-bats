'use client';
/**
 * "EMAIL ME WHEN IT OPENS" ON THE ADMIN SIDE — A COUNT AND "REMOVE AN ADDRESS" (Club Website Stage 9, Session 9A; drawing
 * tab 4; q4 = A; /legal MUSTs 10, 11).
 *
 * Sits under the date that sends it (house league: the Registration block's dates) or beside the switch that sends it
 * (tryouts: the Sign-ups section), so the admin reads the cause and the count together. A COUNT, never a list: the route
 * returns no address. Nothing renders while nobody waits and nothing went (no "0 waiting" noise).
 *
 * "Remove an address" is for a parent who wrote to the club to be taken off: with no list on screen it is the only way a
 * club can act on a withdrawal. The window answers the same whether or not the address was waiting.
 */
import { useCallback, useEffect, useState } from 'react';
import KitDialog from './KitDialog';
import ck from './ClubKit.module.css';
import styles from './OpeningEmailWaiting.module.css';
import { isValidEmail } from '@/lib/auth-errors';
import { formatTime } from '@/lib/utils';
import { formatInOrgZone } from '@/lib/timezone';
import { OPENING_EMAIL_ADMIN_WORDS as AW, type OpeningEmailKind } from '@/lib/opening-email';

type Counts = { waiting: number; sent: { count: number; at: string } | null; failed?: number };

/** "Mon, Mar 1 at 8:00 a.m." — a real moment (the send's), in the club's zone. */
function sentWhen(iso: string): string {
  const day = formatInOrgZone(iso, { weekday: 'short', month: 'short', day: 'numeric' });
  const hm = formatInOrgZone(iso, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return `${day} at ${formatTime(hm)}`;
}

export default function OpeningEmailWaiting({ kind, api, identity, canRemove, goes }: {
  kind: OpeningEmailKind;
  /** The count route, with its `?orgSlug=` (GET the count, POST a removal). */
  api: string;
  /** The window's identity line: the season's or the team's name. */
  identity: string;
  /** Whoever can change the season or the team's sign-ups. */
  canRemove: boolean;
  /** The line under the count: when it goes. */
  goes: string | null;
}) {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [removing, setRemoving] = useState(false);
  const [done, setDone] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(api, { cache: 'no-store' });
      if (res.ok) setCounts(await res.json() as Counts);
    } catch { /* the count is a courtesy: a failed read shows nothing */ }
  }, [api]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setDone(false), 5000);
    return () => window.clearTimeout(t);
  }, [done]);

  const failed = counts?.failed ?? 0;
  if (!counts || (counts.waiting === 0 && !counts.sent && failed === 0 && !done)) return null;
  return (
    <div className={styles.wait}>
      {counts.waiting > 0 && (
        <>
          <p className={styles.count}>{AW.waiting[kind](counts.waiting)}</p>
          {goes && <p className={ck.hint}>{goes}</p>}
        </>
      )}
      {counts.sent && <p className={styles.count}>{AW.sent(counts.sent.count, sentWhen(counts.sent.at))}</p>}
      {failed > 0 && (
        <>
          <p className={styles.count}>{AW.failed(failed)}</p>
          <p className={ck.hint}>{AW.failedHint}</p>
        </>
      )}
      {canRemove && counts.waiting > 0 && (
        <button type="button" className={`btn btn-outline btn-sm ${styles.remove}`} onClick={() => setRemoving(true)}>{AW.remove}</button>
      )}
      <p className={ck.hint} role="status">{done ? AW.removeDone : ''}</p>
      {removing && (
        <RemoveAddressWindow
          identity={identity}
          api={api}
          onClose={() => setRemoving(false)}
          onDone={() => { setRemoving(false); setDone(true); void load(); }}
        />
      )}
    </div>
  );
}

function RemoveAddressWindow({ identity, api, onClose, onDone }: {
  identity: string;
  api: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const email = value.trim();

  async function submit() {
    if (busy) return;
    if (!isValidEmail(email) || email.length > 254) { setError(AW.invalid); return; }
    setBusy(true);
    setError('');
    try {
      const res = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
      const data = await res.json().catch(() => ({})) as { error?: string };
      if (!res.ok) { setError(data.error ?? 'That didn’t go through. Try again.'); setBusy(false); return; }
      onDone();
    } catch {
      setError('That didn’t go through. Try again.');
      setBusy(false);
    }
  }

  return (
    <KitDialog
      kind="form"
      title={AW.removeTitle}
      identity={identity}
      onClose={onClose}
      busy={busy}
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="btn btn-lime" onClick={() => void submit()} disabled={busy || email.length === 0}>{AW.removeButton}</button>
        </>
      )}
    >
      <form className={ck.field} onSubmit={e => { e.preventDefault(); void submit(); }}>
        <label className={ck.label} htmlFor="opening-email-remove">{AW.removeLabel}</label>
        <input
          id="opening-email-remove"
          className={ck.input}
          type="email"
          inputMode="email"
          value={value}
          onChange={e => { setValue(e.target.value); setError(''); }}
          maxLength={254}
          autoComplete="off"
        />
        <p className={ck.hint}>{AW.removeHint}</p>
        {error && <p className={ck.hint} role="alert" style={{ color: 'var(--danger-light)' }}>{error}</p>}
      </form>
    </KitDialog>
  );
}
