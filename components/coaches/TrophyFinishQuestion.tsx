'use client';
/**
 * "HOW DID YOU FINISH?" on an outside tournament's sheet (Club Website Stage 8, Session 8B; T8; the drawing's tab 6, built in the
 * portal's warm look on the shipped sheet, at the top of its body: the shipped sheet lists no games, unlike the drawing).
 *
 * Three states: the question (Champions, Second, Third, Another finish in the coach's words, Nothing to report, then Send to the
 * club); sent (what was sent, and Change it until the club adds it); closed (the finish the club's trophy case holds, or the
 * coach's answer as seen; no card when there is neither).
 * Under the question, /legal's fixed line says where the answer goes (Redraw §1). The typed finish carries the don't-name-a-player
 * hint; the club's name check runs again when it adds it.
 */
import { useId, useState } from 'react';
import { Trophy } from 'lucide-react';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import own from './TrophyFinish.module.css';
import { TROPHY_MAX } from '@/lib/club-trophies-rules';
import { TROPHY_REPORT_ANSWERS, type CoachTrophyQuestion, type TrophyReportAnswer } from '@/lib/trophy-report-rules';
import { TROPHY_REPORT_WORDS as W, closedCard, sentLine, sentTo, waitingForClub } from '@/lib/trophy-report-words';

/** The medal beside each finish: the club trophy case's own numbering (1 champions, 2 second, 3 third, 4 another finish). */
const MEDAL: Record<Exclude<TrophyReportAnswer, 'none'>, 1 | 2 | 3 | 4> = { champions: 1, second: 2, third: 3, other: 4 };

export default function TrophyFinishQuestion({ orgSlug, teamId, eventId, question, onAnswered }: {
  orgSlug: string; teamId: string; eventId: string; question: CoachTrophyQuestion; onAnswered: (q: CoachTrophyQuestion) => void;
}) {
  const id = useId();
  const [changing, setChanging] = useState(false);
  const [answer, setAnswer] = useState<TrophyReportAnswer | ''>(question.answer ?? '');
  const [finishText, setFinishText] = useState(question.finishText ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function send() {
    if (!answer) { setError(W.pickOne); return; }
    setBusy(true); setError('');
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/events/${eventId}/finish`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer, finishText: answer === 'other' ? finishText : '' }),
      });
      const data = await res.json().catch(() => ({})) as { question?: CoachTrophyQuestion; error?: string };
      if (!res.ok || !data.question) { setError(data.error ?? W.failed); return; }
      setChanging(false);
      onAnswered(data.question);
    } catch { setError(W.failed); } finally { setBusy(false); }
  }

  const head = (
    <h4 className={own.title}><Trophy size={18} aria-hidden className={own.titleMark} />{W.question}</h4>
  );

  if (question.closed) {
    const done = closedCard(question);
    if (!done) return null;
    return (
      <section className={own.card} aria-labelledby={`${id}-t`}>
        <span id={`${id}-t`} className={styles.srOnly}>{W.question}</span>
        <p className={own.sent}><Trophy size={16} aria-hidden className={own.titleMark} />{done.head}</p>
        <p className={styles.formHint}>{done.line}</p>
      </section>
    );
  }

  if (question.answer && !changing) {
    return (
      <section className={own.card} aria-labelledby={`${id}-t`}>
        <span id={`${id}-t`} className={styles.srOnly}>{W.question}</span>
        <p className={own.sent}><Trophy size={16} aria-hidden className={own.titleMark} />{sentLine(question.answer, question.finishText)}</p>
        <p className={styles.formHint}>{waitingForClub}</p>
        <div className={own.actions}>
          <button type="button" className={styles.btnSecondary} onClick={() => { setChanging(true); setError(''); }}>{W.change}</button>
        </div>
      </section>
    );
  }

  return (
    <section className={own.card} aria-labelledby={`${id}-q`}>
      <div id={`${id}-q`}>{head}</div>
      <div className={own.choices} role="radiogroup" aria-labelledby={`${id}-q`}>
        {TROPHY_REPORT_ANSWERS.map(a => (
          <label key={a} className={`${own.choice}${a === 'none' ? ` ${own.choiceNone}` : ''}`} data-on={answer === a || undefined}>
            <input type="radio" name={`${id}-finish`} value={a} checked={answer === a} disabled={busy}
              onChange={() => { setAnswer(a); setError(''); }} />
            {a !== 'none' && <span className={`${own.medal} ${own[`medal${MEDAL[a]}`]}`} aria-hidden>{MEDAL[a]}</span>}
            <span>{W[a]}</span>
          </label>
        ))}
      </div>
      {answer === 'other' && (
        <div className={own.field}>
          <label className={own.label} htmlFor={`${id}-other`}>{W.otherLabel}</label>
          <input id={`${id}-other`} className={styles.input} value={finishText} maxLength={TROPHY_MAX.finishText} placeholder={W.otherPlaceholder} disabled={busy}
            aria-describedby={`${id}-hint`} onChange={e => { setFinishText(e.target.value); setError(''); }} />
          <span className={styles.formHint} id={`${id}-hint`}>{W.otherHint}</span>
        </div>
      )}
      <p className={styles.formHint}>{sentTo(question.club)}</p>
      {error && <p className={styles.errorText} role="alert">{error}</p>}
      <div className={own.actions}>
        {changing && <button type="button" className={styles.btnSecondary} disabled={busy} onClick={() => { setChanging(false); setAnswer(question.answer ?? ''); setFinishText(question.finishText ?? ''); setError(''); }}>{W.cancelChange}</button>}
        {/* Pressable before a pick, so a phone is told why ("Pick one") rather than shown a greyed button. */}
        <button type="button" className={`${styles.btnPrimary} ${own.send}`} disabled={busy} onClick={() => void send()}>{W.send}</button>
      </div>
    </section>
  );
}
