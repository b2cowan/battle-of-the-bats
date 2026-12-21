'use client';
/**
 * PEOPLE › SETUP (Club seats Stage 2, Session 2C; owner rulings 2026-12-19, asks 4 and 9; drawing tab "People and Permits").
 * Moved from Organization › Settings' "People and documents" card, whole: a place's own settings sit in its last tab.
 *
 * ⚖ ONE WAY OF SAVING (ruling 4): one row, "People and documents", showing its saved answer in its own column; it opens a record
 * window that READS first (Due soon, Send reminders, Keep saved files). The pencil turns the whole window into the two lists and
 * the switch; each saves the moment it is chosen and the window's SavePill says so. ✓ in the pencil's spot turns it back. No
 * Done foot.
 * ⚖ WHO (ask 3, "as today"): the owner and admins (`peopleSetupShows`), who read and change these on Settings before. The page's
 * own server gate sends anyone else to People; the tab is theirs alone (`peopleTabs`).
 */
import { useEffect, useState } from 'react';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import { useOrg } from '@/lib/org-context';
import { PEOPLE_WORDS as PW } from '@/lib/club-people-words';
import { DUE_SOON_CHOICES, type DueSoonDays, type FileClock } from '@/lib/club-people-documents';
import type { PeopleSettings } from '@/lib/club-people-documents-server';
import LoadingState from '@/components/shared/LoadingState';
import { ClubRow, ClubRowList, ClubSection, SavePill } from '../RepKit';
import KitDialog from '../KitDialog';
import SwitchRow from '../sponsorships/SwitchRow';
import NoContactLine from './NoContactLine';
import ck from '../ClubKit.module.css';
import styles from '../Settings.module.css';

const W = PW.settings;

type PeopleSettingsView = PeopleSettings & { hasContact: boolean };

/** The club's three document rules, or null on a failed read (the row says so and opens nothing). */
function loadPeopleSettings(orgQuery: string): Promise<PeopleSettingsView | null> {
  return fetch(`/api/admin/people/settings${orgQuery}`)
    .then(r => (r.ok ? r.json() as Promise<PeopleSettings & { hasContact?: boolean }> : Promise.reject(new Error())))
    .then(d => ({ ...d, hasContact: d.hasContact !== false }))
    .catch(() => null);
}

export default function PeopleSetup() {
  const { currentOrg } = useOrg();
  const slug = currentOrg?.slug ?? '';
  const orgQuery = slug ? `?orgSlug=${encodeURIComponent(slug)}` : '';
  /** `undefined` while it loads; `null` when the read failed. */
  const [data, setData] = useState<PeopleSettingsView | null | undefined>(undefined);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!orgQuery) return;
    let stale = false;
    void loadPeopleSettings(orgQuery).then(d => { if (!stale) setData(d); });
    return () => { stale = true; };
  }, [orgQuery]);

  if (data === undefined) return <LoadingState label={W.loading} />;
  return (
    <>
      <ClubSection list>
        <ClubRowList inset>
          {data
            ? <ClubRow as="button" aria-haspopup="dialog" onClick={() => setOpen(true)} chevron title={W.title} caption={W.caption}
                answer={W.answer(data.dueSoonDays)} />
            : <ClubRow title={W.title} caption={W.caption} answer={W.answerFailed} />}
        </ClubRowList>
      </ClubSection>
      {open && data && <PeopleSettingsWindow orgQuery={orgQuery} slug={slug} initial={data} onSaved={setData} onClose={() => setOpen(false)} />}
    </>
  );
}

/** People and documents as a record window: it reads first; the pencil turns it into the card's two lists and its switch. */
function PeopleSettingsWindow({ orgQuery, slug, initial, onSaved, onClose }: {
  orgQuery: string; slug: string; initial: PeopleSettingsView;
  onSaved: (next: PeopleSettingsView) => void; onClose: () => void;
}) {
  const [data, setData] = useState<PeopleSettingsView>(initial);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<Partial<PeopleSettings> | null>(null);

  async function change(body: Partial<PeopleSettings>) {
    setBusy(true);
    setError(null);
    setLast(body);
    const res = await fetch(`/api/admin/people/settings${orgQuery}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }).catch(() => null);
    const next = res?.ok ? await res.json().catch(() => null) as PeopleSettings | null : null;
    setBusy(false);
    if (!next) { setError(W.saveFailed); return; }
    // A save answers the three settings; whether the club has a contact is the read's, and stays as it said.
    const view = { ...next, hasContact: data.hasContact };
    setData(view);
    onSaved(view);
  }

  const contactLine = data.remindersOn && !data.hasContact && <NoContactLine slug={slug} />;

  const read = (
    <>
      {contactLine}
      <dl className={styles.facts}>
        <dt>{W.dueSoonLabel}</dt>
        <dd>{W.dueSoon(data.dueSoonDays)}</dd>
        <dt>{W.remindersLabel}</dt>
        <dd>{data.remindersOn ? W.remindersOn : W.remindersOff}<span className={styles.factSub}>{W.remindersRead}</span></dd>
        <dt>{W.clockLabel}</dt>
        <dd>{W.clock[data.fileClock]}</dd>
      </dl>
    </>
  );

  const edit = (
    <>
      <div className={ck.field}>
        <span className={ck.label} id="people-due-soon">{W.dueSoonLabel}</span>
        <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy="people-due-soon" label={W.dueSoonLabel} value={String(data.dueSoonDays)} disabled={busy}
          options={DUE_SOON_CHOICES.map(d => ({ id: String(d), label: W.dueSoon(d) }))}
          onChange={v => void change({ dueSoonDays: Number(v) as DueSoonDays })} />
        <p className={ck.hint}>{W.dueSoonHint}</p>
      </div>
      {contactLine}
      <SwitchRow id="people-reminders" name={W.remindersLabel} hint={W.remindersHint} on={data.remindersOn} disabled={busy}
        onChange={on => void change({ remindersOn: on })} />
      <div className={ck.field}>
        <span className={ck.label} id="people-file-clock">{W.clockLabel}</span>
        <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy="people-file-clock" label={W.clockLabel} value={data.fileClock} disabled={busy}
          options={(Object.keys(W.clock) as FileClock[]).map(k => ({ id: k, label: W.clock[k] }))}
          onChange={v => void change({ fileClock: v as FileClock })} />
        <p className={ck.hint}>{W.clockHint}</p>
      </div>
    </>
  );

  return (
    <KitDialog kind="form" record size="medium" eyebrow={W.eyebrow} title={W.title} onClose={onClose} busy={busy}
      edit={{ editing, label: editing ? W.done : W.edit, disabled: busy, onToggle: () => { setError(null); setEditing(e => !e); } }}
      status={editing ? <SavePill inline saving={busy} dirty={false} error={error} onRetry={() => { if (last) void change(last); }} /> : undefined}>
      {editing ? edit : read}
    </KitDialog>
  );
}
