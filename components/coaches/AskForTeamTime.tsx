'use client';

import { useState } from 'react';
import { canAskAgain } from '@/lib/access-asks';
import { TEAM_TIME_ASK_WORDS as W, type MyTeamAsk } from '@/lib/team-time-asks';
import styles from '@/components/venue/WhereField.module.css';

/**
 * "ASK FOR THIS TIME" (⚖ Club seats Stage 4, ruling 14 as re-ruled 2026-12-25) — a door after the booking line that says the club
 * hasn't given the team this time, told or refused, in the shape of the line's other doors. The SERVER decides who is offered it
 * (`mine` is null for everyone else, and then the form draws nothing). Its states are Ask for access's: never asked, or 7 days
 * since → the button; asked inside 7 days → "Asked Dec 25.", and who sees it only while the ask still waits.
 */
export default function AskForTeamTime({ mine, path, what }: {
  mine: MyTeamAsk;
  path: string;
  /** What the line was asked: the place, the kind of event and its dates. The server reads whose time each is again. */
  what: { orgVenueId: string | null; orgVenueFacilityId: string | null; eventType: string; occurrences: readonly { startsAt: string; endsAt: string }[] };
}) {
  /** This press's answer. The line asks again on every change of time or place, and its newer reading takes over then. */
  const [pressed, setPressed] = useState<{ over: MyTeamAsk; ask: MyTeamAsk } | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const { askedAt, waiting } = pressed?.over === mine ? pressed.ask : mine;

  async function ask() {
    setBusy(true);
    setFailed(null);
    const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(what) }).catch(() => null);
    const data = res ? await res.json().catch(() => null) as { askedAt?: string | null; waiting?: boolean; code?: string } | null : null;
    setBusy(false);
    if (data?.code === 'too_many') { setFailed(W.capped); return; }
    // A teammate who asked a moment ago reads as asked, not as a failure.
    const at = res?.ok || data?.code === 'asked_recently' ? data?.askedAt ?? null : null;
    if (!at) { setFailed(W.failed); return; }
    setPressed({ over: mine, ask: { askedAt: at, waiting: res?.ok ? true : data?.waiting ?? false } });
  }

  if (askedAt && !canAskAgain(askedAt)) {
    return <span data-team-time-ask="asked">{W.asked(askedAt)}{waiting ? ` ${W.seen}` : ''}</span>;
  }
  return (
    <>
      {askedAt && <span>{W.asked(askedAt)}</span>}
      <button type="button" className={styles.lineDoor} onClick={() => void ask()} disabled={busy} aria-busy={busy || undefined} data-team-time-ask="button">
        {busy ? W.asking : askedAt ? W.again : W.button}
      </button>
      {failed && <span role="alert">{failed}</span>}
    </>
  );
}
