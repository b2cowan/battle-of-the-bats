'use client';
/**
 * REP TEAMS › SETUP (Club seats Stage 5, Session 5B; owner 2026-12-30, ask 3). The two switches the place runs on: "Approve
 * new team staff" (was "Require admin approval" on the Assistant coaches tab) and "Share opponent books" (was on the Shared
 * library tab). One row each with its answer in its own column; the row opens a window that READS first.
 *
 * ⚖ ONE WAY OF SAVING: the pencil turns the window into the switch, which saves when pressed (the window's SavePill); ✓ turns
 * it back. No Done foot. Same shape as People › Setup and Permits & venues › Setup.
 * ⚖ WHO: everyone with Rep teams reads both; the owner and admins change them (`can_write`, the route's own answer).
 * ⚖ Sharing is ABSENT, never locked, on a plan without it (owner ruling §8 Q3): `club_book.available`.
 */
import { useCallback, useEffect, useState } from 'react';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import { REP_TEAMS_WORDS as W } from '@/lib/rep-teams-words';
import LoadingState from '@/components/shared/LoadingState';
import { ClubRow, ClubRowList, ClubSection, LoadFailed, SavePill } from './RepKit';
import KitDialog from './KitDialog';
import SwitchRow from './sponsorships/SwitchRow';
import { useSavesAsYouGo } from './useSavesAsYouGo';
import styles from './Settings.module.css';

type SettingKey = 'approve' | 'share';
type Settings = { approve: boolean; share: boolean; shareAvailable: boolean; canWrite: boolean };

const COPY: Record<SettingKey, { title: string; caption: string; hint: string; field: string }> = {
  approve: { title: W.approveNew, caption: W.approveNewSub, hint: W.approveNewHint, field: 'require_assistant_approval' },
  share: { title: W.shareBooks, caption: W.shareBooksSub, hint: W.shareBooksHint, field: 'club_book_sharing_enabled' },
};
const answer = (on: boolean) => (on ? W.on : W.off);

function loadSettings(orgQuery: string): Promise<Settings | null> {
  return fetch(`/api/admin/org/coach-settings${orgQuery}`)
    .then(r => (r.ok ? r.json() : Promise.reject(new Error())))
    .then(d => ({
      approve: d.require_assistant_approval === true,
      share: d.club_book?.enabled === true,
      shareAvailable: d.club_book?.available === true,
      canWrite: d.can_write === true,
    }))
    .catch(() => null);
}

export default function RepTeamsSetup() {
  const { currentOrg } = useOrg();
  // dot-join-ok: the browser tab names the tab, then its place (a title, not a list of facts)
  usePageTitle(`${W.setupPage} · Rep teams`);
  const slug = currentOrg?.slug ?? '';
  const orgQuery = slug ? `?orgSlug=${encodeURIComponent(slug)}` : '';
  /** `undefined` while it loads; `null` when the read failed. */
  const [data, setData] = useState<Settings | null | undefined>(undefined);
  const [open, setOpen] = useState<SettingKey | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!orgQuery) return;
    let stale = false;
    void loadSettings(orgQuery).then(d => { if (!stale) setData(d); });
    return () => { stale = true; };
  }, [orgQuery, attempt]);
  const retry = useCallback(() => { setData(undefined); setAttempt(n => n + 1); }, []);

  if (data === undefined) return <LoadingState label={W.setupLoading} />;
  if (!data) return <LoadFailed title={W.setupFailed} onRetry={retry} />;
  const keys: SettingKey[] = data.shareAvailable ? ['approve', 'share'] : ['approve'];
  return (
    <>
      <ClubSection list>
        <ClubRowList inset>
          {keys.map(k => (
            <ClubRow key={k} as="button" aria-haspopup="dialog" onClick={() => setOpen(k)} chevron title={COPY[k].title}
              caption={COPY[k].caption} answer={answer(data[k])} />
          ))}
        </ClubRowList>
      </ClubSection>
      {open && (
        <SettingWindow key={open} which={open} orgQuery={orgQuery} on={data[open]} canWrite={data.canWrite}
          onSaved={on => setData(d => (d ? { ...d, [open]: on } : d))} onClose={() => setOpen(null)} />
      )}
    </>
  );
}

function SettingWindow({ which, orgQuery, on, canWrite, onSaved, onClose }: {
  which: SettingKey; orgQuery: string; on: boolean; canWrite: boolean; onSaved: (on: boolean) => void; onClose: () => void;
}) {
  const copy = COPY[which];
  const [editing, setEditing] = useState(false);
  const { saving, error, asked, save, retry, leave } = useSavesAsYouGo<{ on: boolean }>(async ({ on: next }) => {
    if (next === undefined) return null;
    const res = await fetch(`/api/admin/org/coach-settings${orgQuery}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ [copy.field]: next }),
    }).catch(() => null);
    if (!res?.ok) return W.saveFailed;
    onSaved(next);
    return null;
  });

  return (
    <KitDialog kind="form" record size="medium" eyebrow={W.setupPage} title={copy.title} onClose={() => void leave(null, onClose)}
      edit={canWrite ? { editing, label: editing ? W.done : W.edit, onToggle: () => void leave(null, () => setEditing(e => !e)) } : undefined}
      status={editing ? <SavePill inline saving={saving} dirty={false} error={error} onRetry={retry} /> : undefined}>
      {editing ? (
        <SwitchRow id={`rep-setup-${which}`} name={copy.title} hint={copy.hint} on={asked.on ?? on} onChange={v => void save({ on: v })} />
      ) : (
        <>
          <dl className={styles.facts}><dt>{copy.title}</dt><dd>{answer(on)}</dd></dl>
          <p className={`${styles.factsNote} ${styles.lock}`}>{copy.hint}</p>
          {!canWrite && <p className={`${styles.factsNote} ${styles.lock}`}>{W.setupReadOnly}</p>}
        </>
      )}
    </KitDialog>
  );
}
