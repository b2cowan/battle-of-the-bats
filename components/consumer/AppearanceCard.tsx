'use client';

/**
 * AppearanceCard — the Account → Appearance control (Theme Toggle Foundation, TH-1/TH-3).
 *
 * Dark / Warm, with a mini swatch preview of each. Selecting one applies it instantly (attribute +
 * device fast-path, no flash) and — when signed in — persists it to the account so it follows the
 * user to every device. Light is deliberately absent (no neutral-light theme exists yet). The card
 * itself lives on the warm Account tab, so it repaints with the chosen theme via the tab dark-gate.
 */

import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import {
  applyTheme,
  getEffectiveTheme,
  THEME_CHANGE_EVENT,
  type UserTheme,
} from '@/lib/user-theme';
import PageNotice, { useNotice } from '@/components/shared/PageNotice';
import styles from './AppearanceCard.module.css';

const OPTIONS: { value: UserTheme; label: string }[] = [
  { value: 'warm', label: 'Warm' },
  { value: 'dark', label: 'Dark' },
];

const THEME_NOT_SAVED = 'This device shows it now, but it couldn’t be saved to your account. Choose it again to retry.';

export default function AppearanceCard({ signedIn }: { signedIn: boolean }) {
  // SSR renders the consumer default (warm); reconcile to the real active theme after mount, and
  // stay in sync if the account reconcile (ConsumerThemeManager) flips it a beat later.
  const [selected, setSelected] = useState<UserTheme>('warm');
  const [notice, setNotice] = useNotice();

  useEffect(() => {
    const sync = () => setSelected(getEffectiveTheme() ?? 'warm');
    sync();
    window.addEventListener(THEME_CHANGE_EVENT, sync);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, sync);
  }, []);

  const saveSeq = useRef(0);

  function choose(theme: UserTheme) {
    if (theme === selected && !notice) return; // a failed save is retried by choosing the same one again
    setSelected(theme);
    applyTheme(theme); // instant: <html> attribute + device fast-path + change event
    if (signedIn) {
      // Persist to the account (source of truth, cross-device). Local is already applied, so a failed save means only
      // that it won't follow to other devices — and the page says so on the one notice line (One app Track C, C2-B).
      setNotice(null);
      const seq = ++saveSeq.current; // only the latest choice may report: an earlier one failing late is not this one
      fetch('/api/account/theme', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme }),
      })
        .then(res => { if (!res.ok) throw new Error(String(res.status)); })
        .catch(() => { if (seq === saveSeq.current) setNotice({ tone: 'bad', text: THEME_NOT_SAVED }); });
    }
  }

  return (
    <section className={styles.card} aria-labelledby="appearance-heading">
      <h2 id="appearance-heading" className={styles.heading}>Appearance</h2>
      <div className={styles.options} role="radiogroup" aria-label="App theme">
        {OPTIONS.map((opt) => {
          const active = selected === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              className={`${styles.option} ${active ? styles.optionActive : ''}`}
              onClick={() => choose(opt.value)}
            >
              <span className={`${styles.swatch} ${styles[`swatch_${opt.value}`]}`} aria-hidden>
                <span className={styles.swatchBar} />
                <span className={styles.swatchCard} />
                <span className={styles.swatchAccent} />
              </span>
              <span className={styles.optionRow}>
                <span className={styles.optionLabel}>{opt.label}</span>
                {active && <Check size={16} strokeWidth={2.5} className={styles.check} aria-hidden />}
              </span>
            </button>
          );
        })}
      </div>
      {/* Copy per design_decisions TH-5 §4 (the coaches workspace) and the Admin Design Continuity
          release, 2026-09-28 (ruling R0: the organization admin follows this one setting too — Warm is
          the default). Public pages still ignore the personal theme — the organization's own colours
          always win there (R2 / M2). */}
      <p className={styles.note}>
        Applies to your FieldLogicHQ app, your coaches workspace and your organization&rsquo;s admin.
        Public pages always show each organization&rsquo;s own colours.
      </p>
      {notice && <PageNotice notice={notice} inline />}
    </section>
  );
}
