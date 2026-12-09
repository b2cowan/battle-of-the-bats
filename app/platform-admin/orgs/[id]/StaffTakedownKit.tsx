'use client';
/**
 * THE PARTS THE THREE STAFF TAKE-DOWN WINDOWS SHARE (Club Website staff take-down cleanup, item 1; item 2 for the probe).
 * The photo, Instagram and News post / trophy windows (PhotoTakedownWindow.tsx, InstagramSwitchWindow.tsx,
 * SiteItemTakedownWindow.tsx) are one shape: a framed window, a required Why, a post to the door's route, the door's state read
 * when the window opens, and one yes/no the Access tab asks to decide whether to draw the link. Every title, button, hint and
 * error stays in its own window: nothing here says a word of its own except the one catch sentence (`TRIED`).
 *
 * The photo window keeps its own picker (a thumbnail on every row) and its own server sentences; this kit does not reach them.
 */
import { useEffect, useState, type ReactNode } from 'react';
import KitDialog from '@/components/admin/kit/club/KitDialog';
import { formatStoredDate, tournamentToday } from '@/lib/timezone';
import { errorOf, sendJson } from '../../console-fetch';
import kit from '../../console.module.css';
import styles from '../../record.module.css';
import mine from './PhotoTakedownWindow.module.css';

/** The door's route segment under /api/platform-admin/orgs/{id}/. */
export type DoorPath = 'photos' | 'instagram' | 'site-items';
const doorUrl = (orgId: string, path: DoorPath): string => `/api/platform-admin/orgs/${orgId}/${path}`;

/** What every window says when its request itself could not be sent. */
export const TRIED = 'That did not go through. Try again in a moment.';

/** A day key ("2026-12-19") as "Dec 19"; the year only when it is not this one. A key, not an instant: `consoleDay` is for instants. */
export const dayWords = (key: string): string => formatStoredDate(key, { withYear: key.slice(0, 4) !== tournamentToday().slice(0, 4) });

/** The door's full state, read fresh when its window opens (never for the Access tab's link: that asks `useDoorProbe`). */
export function useDoorRead<T>(orgId: string, path: DoorPath, enabled: boolean): { read: T | null; failed: boolean } {
  const [answer, setAnswer] = useState<{ read: T | null } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void sendJson(doorUrl(orgId, path), 'GET').then(({ ok, data }) => {
      if (alive) setAnswer({ read: ok ? (data as unknown as T) : null });
    });
    return () => { alive = false; };
  }, [orgId, path, enabled]);
  return { read: answer?.read ?? null, failed: !!answer && answer.read === null };
}

/**
 * Whether the Access tab draws this door's link: the route's `?probe=1` answer, `{ door }` and nothing else. `version` asks again
 * after a window finished a step. A failed read draws no link, as before.
 */
export function useDoorProbe(orgId: string, path: DoorPath, enabled: boolean, version: number): boolean {
  const [door, setDoor] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    void sendJson(`${doorUrl(orgId, path)}?probe=1`, 'GET').then(({ ok, data }) => {
      if (alive) setDoor(ok && (data as { door?: unknown }).door === true);
    });
    return () => { alive = false; };
  }, [orgId, path, enabled, version]);
  return enabled && door;
}

/** A step's POST to the door's route: null when it went through, else the sentence to show. */
export async function postStep(orgId: string, path: DoorPath, body: Record<string, unknown>, failed: string): Promise<string | null> {
  const { ok, data } = await sendJson(doorUrl(orgId, path), 'POST', body);
  return ok ? null : errorOf(data, failed);
}

/** One choice (radio rows, as the record window's pick-one) or, for a single one, a plain row. `radioName` keeps the groups apart. */
export function Choices({ radioName, items, selectedId, onPick, label, hint }: {
  radioName: string; items: { id: string; name: string; sub: string }[]; selectedId: string; onPick: (id: string) => void; label?: string; hint?: ReactNode;
}) {
  return (
    <div className={kit.fieldGroup}>
      {label && <span className={kit.label}>{label}</span>}
      {items.length === 1 ? (
        <div className={mine.row}><span className={mine.text}><span className={mine.name}>{items[0].name}</span><span className={mine.sub}>{items[0].sub}</span></span></div>
      ) : (
        <div className={styles.choices} role="radiogroup" aria-label={label}>
          {items.map(it => (
            <label key={it.id} className={`${styles.choice} ${it.id === selectedId ? styles.choiceOn : ''}`}>
              <input type="radio" name={radioName} checked={it.id === selectedId} onChange={() => onPick(it.id)} />
              <span className={mine.text}><span className={mine.name}>{it.name}</span><span className={mine.sub}>{it.sub}</span></span>
            </label>
          ))}
        </div>
      )}
      {hint && <span className={kit.hint}>{hint}</span>}
    </div>
  );
}

/** The required Why. 1,000 characters is the server's `REASON_MAX` (lib/club-staff-takedown.ts). */
export function WhyField({ value, onChange, placeholder, hint }: { value: string; onChange: (v: string) => void; placeholder: string; hint?: string }) {
  return (
    <label className={kit.fieldGroup}>
      <span className={kit.label}>Why<span className={kit.req} aria-hidden>*</span></span>
      <textarea className={kit.textarea} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} maxLength={1000} required aria-required />
      {hint && <span className={kit.hint}>{hint}</span>}
    </label>
  );
}

/** The window itself: the record window's shell, its sub-line, body, foot sentence at the left, buttons at the right. */
export function Frame({ title, sub, children, footNote, warn = false, buttons, busy = false, dirty = false, onClose }: {
  title: string; sub?: string; children: ReactNode; footNote?: ReactNode; warn?: boolean; buttons: ReactNode; busy?: boolean; dirty?: boolean; onClose: () => void;
}) {
  return (
    <KitDialog kind="form" title={title} onClose={onClose} busy={busy} dirty={dirty}
      footerStart={footNote ? <span className={`${styles.footNote} ${warn ? styles.soon : ''}`}>{footNote}</span> : undefined}
      footer={buttons}>
      <div className={styles.windowBody}>
        {sub && <p className={kit.caption}>{sub}</p>}
        {children}
      </div>
    </KitDialog>
  );
}
