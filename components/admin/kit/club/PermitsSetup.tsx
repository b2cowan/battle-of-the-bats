'use client';
/**
 * PERMITS & VENUES › SETUP — "Booking on the club’s time" (Club seats Stage 2, Session 2C; owner rulings 2026-12-19, asks 4 and
 * 9; Scheduling simplicity pass, Session A, stage 2; hub 7XsduQX9bKUCbAGyWA2DgT tab 6). Moved from Organization › Settings,
 * beside the permits it governs. On by default: coaches and house league may book club time the club hasn't given them, and are
 * told it isn't theirs. Off: the same booking is refused.
 *
 * ⚖ ONE WAY OF SAVING (ruling 4): one row showing its answer in its own column; it opens a record window that READS first. The
 * pencil turns it into the switch, which saves when pressed (the window's SavePill); ✓ turns it back. No Done foot.
 * ⚖ WHO (ask 3, "as today"; ruling 9): the owner and admins, once the club holds a permit (`permitsSetupMayShow` + the club
 * brief provider's own `permitsSetup` read); the page's own server gate sends anyone else to Permits. Its route changes it (and audits it).
 */
import { useEffect, useState } from 'react';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import { CLUB_TIME_WORDS as W } from '@/lib/club-time-words';
import { PERMIT_WORDS } from '@/lib/permit-words';
import LoadingState from '@/components/shared/LoadingState';
import { ClubRow, ClubRowList, ClubSection, SavePill } from './RepKit';
import KitDialog from './KitDialog';
import SwitchRow from './sponsorships/SwitchRow';
import styles from './Settings.module.css';

/** The route answers only the owner and admins (who all may change it), so there is no separate "can change". */
type ClubTimeSetting = { on: boolean; hasPermit: boolean };

function loadClubTimeSetting(orgQuery: string): Promise<ClubTimeSetting | null> {
  return fetch(`/api/admin/org-settings/club-time${orgQuery}`)
    .then(r => (r.ok ? r.json() as Promise<ClubTimeSetting> : null))
    .catch(() => null);
}

export default function PermitsSetup() {
  const { currentOrg } = useOrg();
  // dot-join-ok: the browser tab names the tab, then its place (a title, not a list of facts)
  usePageTitle(`Setup · ${PERMIT_WORDS.placeTitle}`);
  const slug = currentOrg?.slug ?? '';
  const orgQuery = slug ? `?orgSlug=${encodeURIComponent(slug)}` : '';
  /** `undefined` while it loads; `null` when the read failed. */
  const [data, setData] = useState<ClubTimeSetting | null | undefined>(undefined);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!orgQuery) return;
    let stale = false;
    void loadClubTimeSetting(orgQuery).then(d => { if (!stale) setData(d); });
    return () => { stale = true; };
  }, [orgQuery]);

  if (data === undefined) return <LoadingState label={W.settingLoading} />;
  return (
    <>
      <ClubSection list>
        <ClubRowList inset>
          {data
            ? <ClubRow as="button" aria-haspopup="dialog" onClick={() => setOpen(true)} chevron title={W.settingTitle} caption={W.settingCaption}
                answer={W.settingAnswer(data.on)} />
            : <ClubRow title={W.settingTitle} caption={W.settingCaption} answer={W.settingLoadFailed} />}
        </ClubRowList>
      </ClubSection>
      {open && data && <ClubTimeWindow orgQuery={orgQuery} initial={data} onSaved={setData} onClose={() => setOpen(false)} />}
    </>
  );
}

function ClubTimeWindow({ orgQuery, initial, onSaved, onClose }: {
  orgQuery: string; initial: ClubTimeSetting; onSaved: (next: ClubTimeSetting) => void; onClose: () => void;
}) {
  const [data, setData] = useState<ClubTimeSetting>(initial);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<boolean | null>(null);

  async function change(on: boolean) {
    setBusy(true);
    setError(null);
    setLast(on);
    const res = await fetch(`/api/admin/org-settings/club-time${orgQuery}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ on }),
    }).catch(() => null);
    const next = res?.ok ? await res.json().catch(() => null) as ClubTimeSetting | null : null;
    setBusy(false);
    if (!next) { setError(W.settingFailed); return; }
    setData(next);
    onSaved(next);
  }

  return (
    <KitDialog kind="form" record size="medium" eyebrow={W.settingEyebrow} title={W.settingTitle} onClose={onClose} busy={busy}
      edit={{ editing, label: editing ? W.settingDone : W.settingEdit, disabled: busy, onToggle: () => { setError(null); setEditing(e => !e); } }}
      status={editing ? <SavePill inline saving={busy} dirty={false} error={error} onRetry={() => { if (last !== null) void change(last); }} /> : undefined}>
      {editing ? (
        <SwitchRow id="club-time-switch" name={W.settingLabel} hint={W.settingHint} on={data.on} disabled={busy} onChange={on => void change(on)} />
      ) : (
        <>
          <dl className={styles.facts}>
            <dt>{W.settingReadName}</dt>
            <dd>{W.settingAnswer(data.on)}<span className={styles.factSub}>{W.settingSaved(data.on)}</span></dd>
          </dl>
          <p className={`${styles.factsNote} ${styles.lock}`}>{W.settingHint}</p>
        </>
      )}
    </KitDialog>
  );
}
