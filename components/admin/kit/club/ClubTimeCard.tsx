'use client';
/**
 * ORGANIZATION › SETTINGS › "Booking on the club’s time" — the club's one switch (Scheduling simplicity pass, Session A, stage
 * 2; hub 7XsduQX9bKUCbAGyWA2DgT tab 6). On by default: coaches and house league may book club time the club hasn't given
 * them, and are told it isn't theirs. Off: the same booking is refused. Shown to the owner and admins (both change it, A4),
 * and only once the club has a permit — a club with none sees nothing. Saves by itself, through its own route.
 */
import { useState } from 'react';
import { CLUB_TIME_WORDS as W } from '@/lib/club-time-words';
import ck from './ClubKit.module.css';
import styles from './Settings.module.css';
import SwitchRow from './sponsorships/SwitchRow';

/** The route answers only the owner and admins (who all may change it), so there is no separate "can change". */
export type ClubTimeSetting = { on: boolean; hasPermit: boolean };

export function loadClubTimeSetting(orgQuery: string): Promise<ClubTimeSetting | null> {
  return fetch(`/api/admin/org-settings/club-time${orgQuery}`)
    .then(r => (r.ok ? r.json() as Promise<ClubTimeSetting> : null))
    .catch(() => null);
}

export default function ClubTimeCard({ orgQuery, initial }: { orgQuery: string; initial: ClubTimeSetting | null }) {
  const [data, setData] = useState<ClubTimeSetting | null>(initial);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);
  // Nothing to decide until the club has a permit (tab 6: "Shown only once the club has a permit").
  if (!data?.hasPermit) return null;

  async function change(on: boolean) {
    setBusy(true);
    setSaid(null);
    const res = await fetch(`/api/admin/org-settings/club-time${orgQuery}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ on }),
    }).catch(() => null);
    const next = res?.ok ? await res.json().catch(() => null) as ClubTimeSetting | null : null;
    setBusy(false);
    if (!next) { setSaid({ ok: false, text: W.settingFailed }); return; }
    setData(next);
    setSaid({ ok: true, text: W.settingSaved(next.on) });
  }

  return (
    <section className={styles.card} aria-labelledby="settings-club-time" id="booking-on-club-time">
      <h2 id="settings-club-time" className={styles.cardTitle}>{W.settingTitle}</h2>
      <SwitchRow id="club-time-switch" name={W.settingLabel} hint={W.settingHint} on={data.on} disabled={busy}
        onChange={on => void change(on)} />
      {said && (
        <p className={said.ok ? ck.hint : `${ck.notice} ${ck.noticeBad}`} role={said.ok ? 'status' : 'alert'}>{said.text}</p>
      )}
    </section>
  );
}
