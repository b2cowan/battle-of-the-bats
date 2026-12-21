'use client';
/**
 * SETTINGS › "Refund policy" (Board Ready Stage 5 Part 4 ruling 4; "Refund wording per source", owner 2026-11-30, drawing
 * BOARD_READY_REFUND_WORDING_DRAWINGS.html tab 1, rows). The club's one refund policy on top, still required, and under it a
 * row for each source this club can show (lib/refund-words.ts, answered by the route): "Uses your club policy" until the
 * owner writes different words. A source's words replace the club policy for that source; a payer never sees both.
 *
 * ⚖ The OWNER changes it (`/api/admin/org-settings/refund-policy` refuses every other seat); an admin reads the same card
 * with no boxes and "The club owner changes it." Each box saves on leaving it: the club policy refuses a blank and the saved
 * words come back; a source box left blank, or "Use the club policy instead", goes back to the club policy. Saves run one
 * after another, so leaving a box and pressing its link can't land out of order. Rendered where `refundCardShows` (its
 * caller asks); the Payouts card below reads these words only, so it is told after every save (`onSaved`).
 */
import { useId, useRef, useState, type ReactNode } from 'react';
import { REFUND_POLICY_MAX } from '@/lib/club-event-price';
import { fixedRefundLine } from '@/lib/club-event-paid-words';
import { REFUND_SOURCE_NAMES, type RefundSource } from '@/lib/refund-words';
import { useSaveQueue } from '@/components/admin/tournament/useSaveQueue';
import { SavePill } from './RepKit';
import ck from './ClubKit.module.css';
import styles from './Settings.module.css';
import { PAYOUTS_WORDS } from '@/lib/online-payment-words';

export type RefundPolicyView = { policy: string | null; sources: { source: RefundSource; words: string | null }[] };

export const REFUND_POLICY_WORDS = {
  title: 'Refund policy',
  clubLabel: 'Club policy',
  hint: 'Payers read this before they pay, unless you write different words for what they’re paying for. A change is for sign-ups and payments made after it. A refund policy is required once you take payments, so it can’t be left blank.',
  /** /legal "words for the club" (drawn on tab 1). */
  guide: 'Say when someone gets money back, how much, whether the processing fee comes back, and what happens if you cancel. Your policy can’t take away rights a payer has under the law.',
  differentLabel: 'Different words (optional)',
  usesClub: 'Uses your club policy',
  write: 'Write different words',
  useClub: 'Use the club policy instead',
  boxLabel: (source: string) => `${source} refund words`,
  placeholder: 'For example: refunded in full until a date, then not refunded.', // (not drawn)
  sponsorPlaceholder: 'For example: refundable until your logo is first published.',
  sponsorHint: 'A refund made from a deal doesn’t include the processing fee.',
  /** /legal S1 ("A move is the club's choice", 2026-12-14): the fixed line leaves a move to this policy, so it asks for one. */
  eventHint: (club: string) => `Families also read: “${fixedRefundLine(club)}” Don’t write anything that says otherwise. Your policy should also cover a move: say what you do if you move an event.`,
  blankRefused: 'Write your refund policy, or keep the one you have.', // (not drawn)
  ownerChanges: 'The club owner changes it.', // (not drawn)
  notWritten: 'Not written yet.', // (not drawn)
  loadFailed: 'The refund policy didn’t load. Refresh the page to try again.', // (not drawn)
  couldntSave: 'Couldn’t save',
} as const;
const W = REFUND_POLICY_WORDS;

/** The card's read, as the page loads it. A failed read is null: the card then says so rather than show an empty box. */
export function loadRefundPolicy(orgQuery: string): Promise<RefundPolicyView | null> {
  return fetch(`/api/admin/org-settings/refund-policy${orgQuery}`)
    .then(r => (r.ok ? r.json() : Promise.reject(new Error())))
    .then((d: Partial<RefundPolicyView>) => ({ policy: typeof d.policy === 'string' ? d.policy : null, sources: Array.isArray(d.sources) ? d.sources : [] }))
    .catch(() => null);
}

/** One box's save: the club policy, or a source's words ('' = back to the club policy). */
type Box = 'policy' | RefundSource;
type Words = Partial<Record<Box, string>>;

export default function RefundPolicyCard({ orgQuery, clubName, initial, canChange, onSaved, frame, lockLine = W.ownerChanges }: {
  orgQuery: string; clubName: string; initial: RefundPolicyView | null; canChange: boolean;
  onSaved?: () => void;
  /** Club seats Stage 2 (ruling 4): drawn inside a record window — the caller frames the body and puts the pill in the
   *  window's status. `canChange` is then the window's editing (the pencil); the same instance keeps what was saved. */
  frame?: (body: ReactNode, pill: ReactNode) => ReactNode;
  /** The line under the read words for someone who can't change it; null for the owner reading before the pencil. */
  lockLine?: string | null;
}) {
  const [first] = useState<Words>(() => Object.fromEntries([
    ['policy', initial?.policy ?? ''],
    ...(initial?.sources ?? []).map(s => [s.source, s.words ?? '']),
  ]) as Words);
  const [saved, setSaved] = useState<Words>(first);
  const [draft, setDraft] = useState<Words>(first);
  // A source box opened to write in (a source with saved words is open anyway).
  const [opened, setOpened] = useState<ReadonlySet<RefundSource>>(new Set());
  const [blankRefused, setBlankRefused] = useState(false);
  const [serverRefused, setServerRefused] = useState<string | null>(null);
  const [failed, setFailed] = useState<ReadonlySet<Box>>(new Set());
  // The latest words typed, and the latest words sent: read by a blur that fires as its box closes.
  const typed = useRef<Words>({ ...first });
  const sent = useRef<Words>({ ...first });
  // Each box's latest send: an earlier one that fails says nothing, the later one decides.
  const turn = useRef<Partial<Record<Box, number>>>({});
  // Words put back without a save: the pill starts over, so it never says "Saved" for a save that didn't happen.
  const [restores, setRestores] = useState(0);
  // One save at a time. Which BOX failed is this card's to keep (the queue's one error would clear on another box's save).
  const { saving, run } = useSaveQueue();
  const id = useId();

  if (!initial) {
    if (frame) return <>{frame(<p className={ck.hint} role="alert">{W.loadFailed}</p>, null)}</>;
    return (
      <section className={styles.card} aria-labelledby="settings-refund">
        <h2 id="settings-refund" className={styles.cardTitle} tabIndex={-1}>{W.title}</h2>
        <p className={ck.hint} role="alert">{W.loadFailed}</p>
      </section>
    );
  }

  const type = (box: Box, value: string) => {
    typed.current[box] = value;
    setDraft(d => ({ ...d, [box]: value }));
    setBlankRefused(false);
    setServerRefused(null);
  };

  const clearFailed = (box: Box) => setFailed(f => new Set([...f].filter(b => b !== box)));

  function send(box: Box, value: string) {
    sent.current[box] = value;
    const mine = (turn.current[box] ?? 0) + 1;
    turn.current[box] = mine;
    clearFailed(box);
    void run(async () => {
      let refusal: string | null = null;
      try {
        const res = await fetch(`/api/admin/org-settings/refund-policy${orgQuery}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(box === 'policy' ? { policy: value } : { source: box, words: value }),
        });
        const body = await res.json().catch(() => ({})) as { error?: unknown };
        if (!res.ok) {
          if (res.status === 400 && typeof body.error === 'string') refusal = body.error;
          throw new Error();
        }
        setSaved(s => ({ ...s, [box]: value }));
        onSaved?.();
      } catch {
        if (turn.current[box] !== mine) return;
        if (refusal) setServerRefused(refusal);
        setFailed(f => new Set(f).add(box));
        // Not kept: the next leave (or Retry) sends it again.
        delete sent.current[box];
      }
    }, W.couldntSave);
  }

  function leave(box: Box) {
    const value = (typed.current[box] ?? '').trim();
    // The club policy is required: a blank is never sent — the saved words come back and the line says why.
    if (box === 'policy' && !value) {
      const back = sent.current.policy ?? saved.policy ?? '';
      // After a failed save the saved words come back, so there is nothing left to retry.
      if (sent.current.policy === undefined) { clearFailed('policy'); sent.current.policy = back; }
      type('policy', back);
      setBlankRefused(!!back);
      setRestores(n => n + 1);
      return;
    }
    // A source box left blank goes back to "Uses your club policy".
    if (box !== 'policy' && !value) { backToClub(box); return; }
    if (value !== sent.current[box]) send(box, value);
  }

  function backToClub(source: RefundSource) {
    type(source, '');
    setOpened(o => new Set([...o].filter(s => s !== source)));
    if (sent.current[source] !== '') send(source, '');
    else setRestores(n => n + 1);
  }

  const boxes: Box[] = ['policy', ...initial.sources.map(s => s.source)];
  const dirty = boxes.some(b => (draft[b] ?? '').trim() !== (saved[b] ?? ''));
  const hintOf = (source: RefundSource) => (source === 'sponsorship' ? W.sponsorHint : source === 'event' ? W.eventHint(clubName) : null);
  const policyHint = (
    <p id={`${id}-hint`} className={ck.hint} role={blankRefused || serverRefused ? 'alert' : undefined}>
      {blankRefused ? W.blankRefused : (serverRefused ?? W.hint)}
    </p>
  );

  // Stage 3 Session B (U5, drawing tab 4): the product shows the policy and never applies it — except the event refunds it makes
  // anyway, named where the club has Events open (its events box is listed only then; /legal MUST 1).
  const notApplied = (
    <p className={ck.hint}>
      {initial.sources.some(x => x.source === 'event') ? PAYOUTS_WORDS.refundNotAppliedEvents : PAYOUTS_WORDS.refundNotApplied}
    </p>
  );

  const body = (
    <>
      {canChange ? (
        <div className={ck.field}>
          <label className={ck.label} htmlFor={`${id}-policy`}>{W.clubLabel}</label>
          <textarea
            id={`${id}-policy`}
            data-refund-policy
            className={ck.textarea}
            aria-describedby={`${id}-hint ${id}-guide`}
            rows={2}
            maxLength={REFUND_POLICY_MAX}
            value={draft.policy ?? ''}
            onChange={e => type('policy', e.target.value)}
            onBlur={() => leave('policy')}
          />
          {policyHint}
          <p id={`${id}-guide`} className={ck.hint}>{W.guide}</p>
          {notApplied}
        </div>
      ) : (
        <div className={ck.field}>
          <span className={ck.label}>{W.clubLabel}</span>
          <p className={styles.srcWords}>{saved.policy || <span className={ck.muted}>{W.notWritten}</span>}</p>
          <p className={ck.hint}>{W.hint}</p>
          <p className={ck.hint}>{W.guide}</p>
          {notApplied}
        </div>
      )}

      {initial.sources.length > 0 && (
        <>
          <p className={`${ck.label} ${styles.srcHead}`}>{W.differentLabel}</p>
          {initial.sources.map(({ source }) => {
            const name = REFUND_SOURCE_NAMES[source];
            const open = opened.has(source) || !!draft[source] || !!saved[source];
            const hint = hintOf(source);
            return (
              <div key={source} className={styles.srcRow}>
                <div className={styles.srcName}>{name}</div>
                <div className={styles.srcValue}>
                  {!canChange ? (
                    <p className={saved[source] ? styles.srcWords : `${styles.srcWords} ${ck.muted}`}>{saved[source] || W.usesClub}</p>
                  ) : open ? (
                    <>
                      <textarea
                        className={ck.textarea}
                        aria-label={W.boxLabel(name)}
                        aria-describedby={hint ? `${id}-${source}-hint` : undefined}
                        rows={2}
                        maxLength={REFUND_POLICY_MAX}
                        autoFocus={opened.has(source) && !saved[source]}
                        placeholder={source === 'sponsorship' ? W.sponsorPlaceholder : W.placeholder}
                        value={draft[source] ?? ''}
                        onChange={e => type(source, e.target.value)}
                        onBlur={() => leave(source)}
                      />
                      {hint && <p id={`${id}-${source}-hint`} className={`${ck.hint} ${styles.srcHint}`}>{hint}</p>}
                      <p className={`${ck.hint} ${styles.srcHint}`}>
                        {/* The press must not leave the box first: leaving would save what is about to be removed. */}
                        <button type="button" className={`${ck.link} ${styles.srcLink}`} onMouseDown={e => e.preventDefault()} onClick={() => backToClub(source)}>{W.useClub}</button>
                      </p>
                    </>
                  ) : (
                    <div className={styles.srcSame}>
                      <span>{W.usesClub}</span>
                      {/* The press must not blur another empty box first: its row would close and move this button away. */}
                      <button type="button" className="btn btn-outline" onMouseDown={e => e.preventDefault()} onClick={() => setOpened(o => new Set(o).add(source))}>{W.write}</button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </>
      )}

      {!canChange && lockLine && <p className={`${ck.hint} ${styles.srcHint}`}>{lockLine}</p>}
    </>
  );
  const pill = canChange ? (
    <SavePill key={restores} inline={!!frame} saving={saving} dirty={dirty} error={failed.size ? W.couldntSave : null}
      onRetry={() => { for (const box of failed) send(box, (typed.current[box] ?? '').trim()); }} />
  ) : null;

  if (frame) return <>{frame(body, pill)}</>;
  return (
    <section className={styles.card} aria-labelledby="settings-refund">
      {/* Focusable: the Online payments card's "See Refund policy" lands here. */}
      <h2 id="settings-refund" className={styles.cardTitle} tabIndex={-1}>{W.title}</h2>
      {body}
      {pill}
    </section>
  );
}
