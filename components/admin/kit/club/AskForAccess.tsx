'use client';

import { useEffect, useState } from 'react';
import { ACCESS_ASK_WORDS as W, canAskAgain, type AskableAccess } from '@/lib/access-asks';
import s from './AskForAccess.module.css';

type Mine = { state: 'held' | 'askable' | 'closed'; askedAt: string | null; waiting: boolean };

/**
 * "ASK FOR ACCESS" (⚖ Club seats Stage 4, rulings 1 and 3; drawing tab "Ask for access") — the page wall's outline button,
 * beside its lime "Back to …". The SERVER says whether this person can ask (`askState`: the access can be switched on for
 * them); until it answers, and whenever it says no, nothing is drawn. The states are Ask for time's, and so is its phone
 * shape (a full-width 44 px control under the text — the same styles):
 *
 *   never asked, or 7 days since → the button ("Ask for access", or "Ask again" beside "Asked Dec 23.")
 *   asked inside 7 days, waiting  → "Asked Dec 23. The owners and the people who manage members see it on their Overview."
 *   asked inside 7 days, left     → "Asked Dec 23." alone (/legal: after Leave it no one sees it, so the wall doesn't say so)
 *   sending                       → "Asking…", pressed once
 *   failed                        → the button stays, with "The ask didn't go. Try again." (or today's limit)
 */
export default function AskForAccess({ access, orgSlug }: { access: AskableAccess; orgSlug: string }) {
  const [mine, setMine] = useState<Mine | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const q = `?orgSlug=${encodeURIComponent(orgSlug)}`;

  useEffect(() => {
    let live = true;
    fetch(`/api/admin/access-asks${q}&access=${access}`)
      .then(r => (r.ok ? r.json() as Promise<Mine> : null))
      .then(d => { if (live && d) setMine(d); })
      .catch(() => {});
    return () => { live = false; };
  }, [q, access]);

  async function ask() {
    setBusy(true);
    setFailed(null);
    const res = await fetch(`/api/admin/access-asks${q}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ access }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => null) as { askedAt?: string | null; waiting?: boolean; code?: string } | null : null;
    setBusy(false);
    if (data?.code === 'too_many') { setFailed(W.capped); return; }
    // Their access changed since the page loaded (given, or no longer something a switch opens): the button goes, no error.
    if (data?.code === 'held' || data?.code === 'not_askable') { setMine({ state: data.code === 'held' ? 'held' : 'closed', askedAt: null, waiting: false }); return; }
    // An ask made a moment ago elsewhere reads as asked, not as a failure.
    const at = res?.ok || data?.code === 'asked_recently' ? data?.askedAt ?? null : null;
    if (!at) { setFailed(W.failed); return; }
    setMine({ state: 'askable', askedAt: at, waiting: res?.ok ? true : data?.waiting ?? true });
  }

  if (!mine || mine.state !== 'askable') return null;
  const asked = mine.askedAt;
  if (asked && !canAskAgain(asked)) {
    return <span className={`${s.ask} ${s.said}`} data-access-ask="asked">{W.asked(asked)}{mine.waiting ? ` ${W.seen}` : ''}</span>;
  }
  return (
    <span className={s.ask} data-access-ask="button">
      {asked && <span className={s.said}>{W.asked(asked)}</span>}
      <button type="button" className={`btn btn-outline ${s.button}`} onClick={() => void ask()} disabled={busy} aria-busy={busy || undefined}>
        {busy ? W.asking : asked ? W.again : W.button}
      </button>
      {failed && <span className={s.failed} role="alert">{failed}</span>}
    </span>
  );
}
