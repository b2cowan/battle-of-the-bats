'use client';
/**
 * SETTINGS › "When birthdays count from" (Club Tier Stage 4c-2 Part A, ruled 2026-10-22; a record window since Club seats
 * Stage 2, Session 2A, ruling 4). One line per sport the club RUNS (a non-archived rep team or house-league season of that
 * sport), each a month and a day, January 1 unless the club says otherwise. Teams and divisions store YEARS and read their
 * sport's cut-off when shown, so a change re-reads every team of that sport at once — which is why it still asks once
 * (C6–C8, "Keep / Change", kept by ruling 4), in the house question window over this one, and then saves through the
 * window's SavePill (C9). Nothing is sent to anyone.
 *
 * ⚖ The OWNER'S ALONE (owner ruling 2026-10-22, C11): an admin never reaches this row, and
 * `/api/admin/org-settings/birthday-cutoffs` refuses its save from anyone else. The words are `CLUB_TIER_STAGE4C2_COPY.md`
 * C; the rule is `lib/born-years.ts`; the sentences are `lib/birthday-cutoff.ts`.
 */
import { useCallback, useState } from 'react';
import { JAN_1, CUTOFF_MONTHS, cutoffFor, cutoffWords, daysInCutoffMonth, isJan1, type Cutoff } from '@/lib/born-years';
import { cutoffAskBody, cutoffAskTitle, cutoffRowSentence, oneYearSentence, type BirthdaySportRow } from '@/lib/birthday-cutoff';
import { ORG_SETTINGS_WORDS } from '@/lib/org-settings-words';
import { useOrg } from '@/lib/org-context';
import KitDialog from '../KitDialog';
import { SavePill } from '../RepKit';
import ck from '../ClubKit.module.css';
import styles from '../Settings.module.css';

const W = ORG_SETTINGS_WORDS.birthdays;
export type CardData = { applies: boolean; cutoffs: Record<string, Cutoff>; sports: BirthdaySportRow[] };
type Pending = { row: BirthdaySportRow; next: Cutoff };

const LEAD = 'Teams and house-league divisions show who can play by birth year, counted from this date. Most leagues count from January 1.';
const NO_SPORTS = 'Your sports show here once you add a rep team or a house-league season.';

/** The row's read, as the PAGE loads it (with the settings, so the row appears with everything else). A failed read is
 *  null: the row is secondary and stays away. */
export function loadBirthdayCutoffs(orgQuery: string): Promise<CardData | null> {
  return fetch(`/api/admin/org-settings/birthday-cutoffs${orgQuery}`)
    .then(r => (r.ok ? r.json() : Promise.reject(new Error())))
    .then((d: CardData) => ({ ...d, cutoffs: d.cutoffs ?? {} }))
    .catch(() => null);
}

/** The row's answer: one sport a line ("Softball: January 1"). */
export function birthdaysAnswer(data: CardData): string[] {
  if (data.sports.length === 0) return [W.noSports];
  return data.sports.map(s => `${s.label}: ${cutoffWords(cutoffFor(data.cutoffs, s.id))}`);
}

export default function BirthdaysWindow({ orgQuery, initial, onChanged, onClose }: {
  orgQuery: string;
  initial: CardData;
  onChanged: (next: CardData) => void;
  onClose: () => void;
}) {
  const [data, setData] = useState<CardData>(initial);
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  /** What the last Change sent (ONE sport), so Retry sends the same change again and only that. */
  const [lastSent, setLastSent] = useState<{ sport: string; cutoff: Cutoff } | null>(null);
  const { refresh } = useOrg();

  const send = useCallback(async (change: { sport: string; cutoff: Cutoff }) => {
    setLastSent(change);
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(`/api/admin/org-settings/birthday-cutoffs${orgQuery}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(change),
      });
      if (!res.ok) throw new Error();
      const body = await res.json().catch(() => ({})) as { birthdayCutoffs?: Record<string, Cutoff> };
      // The server merged this one sport into the stored map and sent the whole map back.
      let cutoffs: Record<string, Cutoff>;
      if (body.birthdayCutoffs) cutoffs = body.birthdayCutoffs;
      else {
        cutoffs = { ...data.cutoffs };
        if (isJan1(change.cutoff)) delete cutoffs[change.sport];
        else cutoffs[change.sport] = change.cutoff;
      }
      const next = { ...data, cutoffs };
      setData(next);
      onChanged(next);
      // Team details reads the cut-off from the org context: refresh it so the new date shows without a reload.
      void refresh();
    } catch {
      // The dropdown keeps showing the saved date; the pill says so and offers Retry (C9).
      setSaveError('Couldn’t save');
    } finally {
      setSaving(false);
    }
  }, [orgQuery, refresh, onChanged, data]);

  const { cutoffs } = data;

  /** A dropdown moved: ask once, with the change the club is about to make. The dropdown stays on the saved date until it lands. */
  function ask(row: BirthdaySportRow, saved: Cutoff, change: Partial<Cutoff>) {
    const m = change.m ?? saved.m;
    // A new month keeps the day when it has one, else the month's last (February stops at 28).
    const d = Math.min(change.d ?? saved.d, daysInCutoffMonth(m));
    if (m === saved.m && d === saved.d) return;
    setPending({ row, next: { m, d } });
  }

  function confirm() {
    if (!pending) return;
    const change = { sport: pending.row.id, cutoff: pending.next };
    setPending(null);
    void send(change);
  }

  const pendingSaved = pending ? cutoffFor(cutoffs, pending.row.id) : JAN_1;
  const oneYear = pending ? oneYearSentence(pending.row, pending.next) : null;

  const read = data.sports.length === 0 ? <p className={ck.hint}>{NO_SPORTS}</p> : (
    <>
      <dl className={styles.facts}>
        {data.sports.map(row => {
          const saved = cutoffFor(cutoffs, row.id);
          return (
            <div key={row.id} className={styles.factPair}>
              <dt>{row.label}</dt>
              <dd>{cutoffWords(saved)}<span className={styles.factSub}>{cutoffRowSentence(row, saved)}</span></dd>
            </div>
          );
        })}
      </dl>
      <p className={`${ck.hint} ${styles.factsNote}`}>{LEAD}</p>
    </>
  );

  const edit = (
    <>
      <p className={`${ck.hint} ${styles.cutoffLead}`}>{LEAD}</p>
      <div>
        {data.sports.map(row => {
          const saved = cutoffFor(cutoffs, row.id);
          return (
            <div key={row.id} className={styles.cutoffRow}>
              <div className={styles.cutoffText}>
                <div className={styles.cutoffName}>{row.label}</div>
                <p className={ck.hint}>{cutoffRowSentence(row, saved)}</p>
              </div>
              <div className={styles.cutoffPick}>
                <select
                  className={`${ck.select} ${styles.cutoffMonth}`}
                  aria-label={`${row.label} birthdays count from, month`}
                  value={saved.m}
                  disabled={saving}
                  onChange={e => ask(row, saved, { m: Number(e.target.value) })}
                >
                  {CUTOFF_MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
                </select>
                <select
                  className={`${ck.select} ${styles.cutoffDay}`}
                  aria-label={`${row.label} birthdays count from, day`}
                  value={saved.d}
                  disabled={saving}
                  onChange={e => ask(row, saved, { d: Number(e.target.value) })}
                >
                  {Array.from({ length: daysInCutoffMonth(saved.m) }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );

  return (
    <>
      <KitDialog kind="form" record size="medium" eyebrow={ORG_SETTINGS_WORDS.eyebrow} title={W.title} onClose={onClose} busy={saving}
        // Nothing to change until the club runs a sport: no pencil then.
        edit={data.sports.length > 0 ? { editing, label: editing ? ORG_SETTINGS_WORDS.details.done : W.edit, disabled: saving, onToggle: () => setEditing(e => !e) } : undefined}
        status={editing ? <SavePill inline saving={saving} dirty={false} error={saveError} onRetry={() => { if (lastSent) void send(lastSent); }} /> : undefined}>
        {editing ? edit : read}
      </KitDialog>

      {pending && (
        <KitDialog
          kind="question"
          title={cutoffAskTitle(pending.row, pending.next)}
          onClose={() => setPending(null)}
          footer={
            <>
              <button type="button" className="btn btn-outline" onClick={() => setPending(null)}>Keep {cutoffWords(pendingSaved)}</button>
              <button type="button" className="btn btn-lime" onClick={confirm} disabled={saving}>Change</button>
            </>
          }
        >
          <p>{cutoffAskBody(pending.row, pending.next)}</p>
          {oneYear && <p>{oneYear}</p>}
        </KitDialog>
      )}
    </>
  );
}
