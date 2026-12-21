'use client';
/**
 * SETTINGS › "GST/HST" (Board Ready Stage 5 Part 4, Session 2; owner ruling 10, 2026-11-30). ONE fact — "Registered for
 * GST/HST", with its number and the day the registration took effect. It lives on the row Sponsorships' Invoice details
 * writes, so that window's switch and this card change the same fact; a registration keeps its day.
 *
 * ⚖ The owner, admins and the treasurer change it (`/api/admin/org-settings/gst-hst` refuses every other seat), whether or not
 * the club has Sponsorships; anyone else who reaches the page reads it with the lock line. It saves as you go through the pill:
 * the switch off saves at once; switched on, it saves when the number is well formed and the day is chosen (until then the pill
 * says what is missing). The number is shown with spaces, the way Invoice details writes it, and checked by the same
 * normaliser (`isGstNumber`). Rendered only while `paidEventsOpen()` (its caller asks), and the route answers 404 while closed.
 */
import { useId, useState, type ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import DateInput from '@/components/shared/DateInput';
import { SavePill } from './RepKit';
import SwitchRow from './sponsorships/SwitchRow';
import { formatGstNumber, isGstNumber, normalizeGstNumber } from '@/lib/club-sponsorships';
import { SPONSORSHIPS_WORDS as SW } from '@/lib/club-sponsorships-words';
import { formatStoredDate, tournamentToday } from '@/lib/timezone';
import ck from './ClubKit.module.css';
import styles from './Settings.module.css';

export type GstHstView = { registered: boolean; number: string | null; from: string | null };

export const GST_HST_WORDS = {
  title: 'GST/HST',
  // Club seats Stage 2 (drawing, GST/HST window): what can carry it now names camps and team bills too.
  lede: 'Event tickets, camps, team bills and sponsorships can be charged GST/HST. Each one says whether it applies.',
  registered: 'Registered',
  number: 'GST/HST number',
  from: 'Took effect',
  /** Club seats Stage 2 (drawing): under the day. */
  fromHint: 'Tax is charged on a sale on or after this day.',
  yes: 'Yes',
  no: 'No',
  lockLine: 'The owner, admins and the treasurer change it.', // (not drawn)
  held: 'Add your GST/HST number and the day it took effect to save.', // (not drawn)
  loadFailed: 'The GST/HST setting didn’t load. Refresh the page to try again.', // (not drawn)
  couldntSave: 'Couldn’t save',
} as const;
const W = GST_HST_WORDS;

/** The card's read, as the page loads it. A failed read is null: the card then says so rather than show a false "No". */
export function loadGstHst(orgQuery: string): Promise<GstHstView | null> {
  return fetch(`/api/admin/org-settings/gst-hst${orgQuery}`)
    .then(r => (r.ok ? r.json() : Promise.reject(new Error())))
    .then((d: { gstHst?: Partial<GstHstView> }) => ({
      registered: d.gstHst?.registered === true,
      number: typeof d.gstHst?.number === 'string' ? d.gstHst.number : null,
      from: typeof d.gstHst?.from === 'string' ? d.gstHst.from : null,
    }))
    .catch(() => null);
}

type Draft = { registered: boolean; number: string; from: string };
const draftOf = (g: GstHstView): Draft => ({ registered: g.registered, number: g.number ? formatGstNumber(g.number) : '', from: g.from ?? '' });

export default function GstHstCard({ orgQuery, initial, canChange, frame, lockLine = W.lockLine, onSaved }: {
  orgQuery: string; initial: GstHstView | null; canChange: boolean;
  /** Club seats Stage 2 (ruling 4): drawn inside a record window — the caller frames the body and puts the pill in the
   *  window's status. `canChange` is then the window's editing (the pencil); the same instance keeps what was saved. */
  frame?: (body: ReactNode, pill: ReactNode, held: boolean) => ReactNode;
  /** The line under the read answer for someone who can't change it; null for a seat that can, reading before the pencil. */
  lockLine?: string | null;
  /** A save landed: the row behind the window shows the new answer. */
  onSaved?: (view: GstHstView) => void;
}) {
  const [saved, setSaved] = useState<GstHstView>(initial ?? { registered: false, number: null, from: null });
  const [draft, setDraft] = useState<Draft>(() => draftOf(initial ?? { registered: false, number: null, from: null }));
  const [numberError, setNumberError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lastSent, setLastSent] = useState<Draft | null>(null);
  const numberId = useId();

  if (!initial) {
    if (frame) return <>{frame(<p className={ck.hint} role="alert">{W.loadFailed}</p>, null, false)}</>;
    return (
      <section className={styles.card} aria-labelledby="settings-gst-hst">
        <h2 id="settings-gst-hst" className={styles.cardTitle}>{W.title}</h2>
        <p className={ck.hint} role="alert">{W.loadFailed}</p>
      </section>
    );
  }

  const today = tournamentToday();
  const complete = (d: Draft) => d.registered && isGstNumber(d.number) && !!d.from && d.from <= today;
  const sameAsSaved = (d: Draft) => d.registered === saved.registered
    && (!d.registered || (normalizeGstNumber(d.number) === (saved.number ?? '') && d.from === (saved.from ?? '')));
  const dirty = !sameAsSaved(draft);
  const held = draft.registered && !complete(draft) ? W.held : null;
  // Declared before the body that shows it (a card) or hands it to the window's status (a record window).
  const pillOf = (inline: boolean) => <SavePill inline={inline} saving={saving} dirty={dirty} error={saveError} held={held} onRetry={() => { if (lastSent) void attempt(lastSent); }} />;
  const pill = pillOf(!!frame);

  /** Send the draft when it is a whole, saveable answer: "No", or "Yes" with a good number and day. */
  async function attempt(next: Draft) {
    if (saving || sameAsSaved(next) || (next.registered && !complete(next))) return;
    setSaving(true); setSaveError(null); setLastSent(next);
    try {
      const res = await fetch(`/api/admin/org-settings/gst-hst${orgQuery}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next.registered ? { registered: true, number: next.number, from: next.from } : { registered: false }),
      });
      const body = await res.json().catch(() => ({})) as { gstHst?: Partial<GstHstView>; error?: unknown };
      if (res.status === 400 && typeof body.error === 'string') { setNumberError(body.error); return; }
      if (!res.ok || !body.gstHst) throw new Error();
      const view: GstHstView = {
        registered: body.gstHst.registered === true,
        number: typeof body.gstHst.number === 'string' ? body.gstHst.number : null,
        from: typeof body.gstHst.from === 'string' ? body.gstHst.from : null,
      };
      setSaved(view);
      setDraft(draftOf(view));
      onSaved?.(view);
      setNumberError(null);
    } catch {
      setSaveError(W.couldntSave);
    } finally {
      setSaving(false);
    }
  }

  function switchTo(on: boolean) {
    const next = on ? { ...draft, registered: true } : { registered: false, number: '', from: '' };
    setDraft(next);
    setNumberError(null);
    void attempt(next);
  }

  function leaveNumber() {
    if (draft.number.trim() && !isGstNumber(draft.number)) { setNumberError(SW.invoice.errNumber); return; }
    setNumberError(null);
    if (draft.number.trim()) setDraft(d => ({ ...d, number: formatGstNumber(d.number) }));
    void attempt({ ...draft, number: draft.number.trim() ? formatGstNumber(draft.number) : '' });
  }

  const body = (
    <>
      <p className={ck.hint}>{W.lede}</p>
      {canChange ? (
        <>
          <SwitchRow id="settings-gst-hst-registered" name={W.registered} hint={draft.registered ? W.yes : W.no}
            on={draft.registered} disabled={saving} onChange={switchTo} />
          {draft.registered && (
            <>
              <div className={ck.field}>
                <label className={ck.label} htmlFor={numberId}>{W.number}</label>
                <input
                  id={numberId}
                  className={ck.input}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={SW.invoice.numberPlaceholder}
                  value={draft.number}
                  readOnly={saving}
                  aria-invalid={numberError ? true : undefined}
                  onChange={e => { setDraft(d => ({ ...d, number: e.target.value })); setNumberError(null); setSaveError(null); }}
                  onBlur={leaveNumber}
                />
                {numberError && (
                  <span className={styles.fieldRefuse} role="alert">
                    <AlertCircle size={14} aria-hidden className={styles.fieldRefuseIcon} /><span>{numberError}</span>
                  </span>
                )}
              </div>
              <div className={ck.field}>
                <label className={ck.label} id={`${numberId}-from-label`}>{W.from}</label>
                <DateInput
                  className={ck.input}
                  aria-labelledby={`${numberId}-from-label`}
                  value={draft.from}
                  max={today}
                  disabled={saving}
                  onChange={v => { const next = { ...draft, from: v }; setDraft(next); setSaveError(null); void attempt(next); }}
                />
                <p className={ck.hint}>{W.fromHint}</p>
              </div>
            </>
          )}
          {!frame && pill}
        </>
      ) : (
        <>
          <div className={ck.field}>
            <span className={ck.label}>{W.registered}</span>
            <p>{saved.registered ? W.yes : W.no}</p>
          </div>
          {saved.registered && saved.number && (
            <div className={ck.field}>
              <span className={ck.label}>{W.number}</span>
              <p>{formatGstNumber(saved.number)}</p>
            </div>
          )}
          {saved.registered && saved.from && (
            <div className={ck.field}>
              <span className={ck.label}>{W.from}</span>
              <p>{formatStoredDate(saved.from, { longMonth: true })}</p>
            </div>
          )}
          {lockLine && <p className={ck.hint}>{lockLine}</p>}
        </>
      )}
    </>
  );

  // `held`: Registered is on without its number and day, so nothing is saved yet — the window keeps its form open on ✓.
  if (frame) return <>{frame(body, canChange ? pill : null, !!held)}</>;
  return (
    <section className={styles.card} aria-labelledby="settings-gst-hst">
      <h2 id="settings-gst-hst" className={styles.cardTitle}>{W.title}</h2>
      {body}
    </section>
  );
}
