'use client';
/**
 * ORGANIZATION › SETTINGS › "People and documents" (Board Ready Stage 3, Session 2; ruling 7). Three choices the club makes
 * once: when a document reads Due soon (30, 60 or 90 days), whether reminders go out, and how long a saved file is kept after the
 * person stops helping. Each saves the moment it is chosen. Shown to the owner and admins where the club has People; it loads
 * its own read, so the Settings page needs no change to what it fetches.
 */
import { useEffect, useState } from 'react';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import { PEOPLE_WORDS as PW } from '@/lib/club-people-words';
import { DUE_SOON_CHOICES, type DueSoonDays, type FileClock } from '@/lib/club-people-documents';
import type { PeopleSettings } from '@/lib/club-people-documents-server';
import ck from './ClubKit.module.css';
import styles from './Settings.module.css';
import SwitchRow from './sponsorships/SwitchRow';
import NoContactLine from './people/NoContactLine';

const W = PW.settings;

export default function PeopleSettingsCard({ orgQuery }: { orgQuery: string }) {
  const [data, setData] = useState<PeopleSettings | null>(null);
  // Session 3: whether the club has a contact email (the read says; a save keeps what the read said).
  const [hasContact, setHasContact] = useState<boolean | null>(null);
  const slug = new URLSearchParams(orgQuery.replace(/^\?/, '')).get('orgSlug') ?? '';
  const [failed, setFailed] = useState(false);
  // An admin who does not open People (the owner, or a limit, turned it off) is refused the read: the card is not theirs, so
  // it shows nothing at all rather than an error a refresh never fixes.
  const [notYours, setNotYours] = useState(false);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let stale = false;
    fetch(`/api/admin/people/settings${orgQuery}`)
      .then(r => (r.status === 403 ? null : r.ok ? r.json() as Promise<PeopleSettings & { hasContact?: boolean }> : Promise.reject(new Error())))
      .then(d => { if (stale) return; if (d) { setData(d); setHasContact(d.hasContact !== false); } else setNotYours(true); })
      .catch(() => { if (!stale) setFailed(true); });
    return () => { stale = true; };
  }, [orgQuery]);

  async function change(body: Partial<PeopleSettings>) {
    setBusy(true);
    setSaid(null);
    const res = await fetch(`/api/admin/people/settings${orgQuery}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }).catch(() => null);
    const next = res?.ok ? await res.json().catch(() => null) as PeopleSettings | null : null;
    setBusy(false);
    if (!next) { setSaid({ ok: false, text: W.saveFailed }); return; }
    setData(next);
    setSaid({ ok: true, text: W.saved });
  }

  if (notYours) return null;
  return (
    <section className={styles.card} aria-labelledby="settings-people">
      <h2 id="settings-people" className={styles.cardTitle}>{W.title}</h2>
      {failed ? <p className={`${ck.notice} ${ck.noticeBad}`} role="alert">{W.loadFailed}</p> : !data ? null : (
        <>
          <div className={ck.field}>
            <span className={ck.label} id="people-due-soon">{W.dueSoonLabel}</span>
            <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy="people-due-soon" label={W.dueSoonLabel} value={String(data.dueSoonDays)} disabled={busy}
              options={DUE_SOON_CHOICES.map(d => ({ id: String(d), label: W.dueSoon(d) }))}
              onChange={v => void change({ dueSoonDays: Number(v) as DueSoonDays })} />
            <p className={ck.hint}>{W.dueSoonHint}</p>
          </div>
          {data.remindersOn && hasContact === false && <NoContactLine slug={slug} />}
          <SwitchRow id="people-reminders" name={W.remindersLabel} hint={W.remindersHint} on={data.remindersOn} disabled={busy}
            onChange={on => void change({ remindersOn: on })} />
          <div className={ck.field}>
            <span className={ck.label} id="people-file-clock">{W.clockLabel}</span>
            <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy="people-file-clock" label={W.clockLabel} value={data.fileClock} disabled={busy}
              options={(Object.keys(W.clock) as FileClock[]).map(k => ({ id: k, label: W.clock[k] }))}
              onChange={v => void change({ fileClock: v as FileClock })} />
            <p className={ck.hint}>{W.clockHint}</p>
          </div>
          {said && <p className={said.ok ? ck.hint : `${ck.notice} ${ck.noticeBad}`} role={said.ok ? 'status' : 'alert'}>{said.text}</p>}
        </>
      )}
    </section>
  );
}
