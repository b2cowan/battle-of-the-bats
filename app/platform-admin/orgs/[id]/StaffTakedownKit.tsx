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

/** A short state word on a choice's row ("Live", "Draft"), drawn as the console's chip. The word carries the state; the tone only helps. */
export type ChoiceTag = { label: string; tone: 'ok' | 'warn' | 'quiet' };
export type Choice = {
  id: string; name: string; sub: string;
  /** With a tag the row is ONE line (name, tag at the right) and `sub` rides along as the row's tooltip. */
  tag?: ChoiceTag;
  /** Which kind it is ("News posts", "Trophies"): two or more kinds give the list a Type dropdown. */
  group?: string;
  /** Something drawn between the radio and the words (the photo window's thumbnail). */
  lead?: ReactNode;
  /** Extra words the search looks in (what the post or trophy says). Never shown, never kept. */
  find?: string;
};

/** The list shows this many rows; the rest scroll inside it, so it can never push the fields under it off the screen. */
const CHOICES_SHOWN = 4;
const TONE: Record<ChoiceTag['tone'], string> = { ok: kit.chipOk, warn: kit.chipWarn, quiet: kit.chipQuiet };

/**
 * One choice (radio rows, as the record window's pick-one) or, for a single one, a plain row. `radioName` keeps the groups apart.
 *
 * `narrow` (only the windows that PICK an item to tell the club about, never the ones that choose among open requests): once the
 * list is long enough to scroll, a Search box and, when there are two kinds, a Type dropdown sit above it. Narrowing always leaves
 * the picked row visible or clears the pick, so the button can never act on a row staff cannot see.
 */
export function Choices({ radioName, items, selectedId, onPick, label, hint, narrow = false }: {
  radioName: string; items: Choice[]; selectedId: string; onPick: (id: string) => void; label?: string; hint?: ReactNode; narrow?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('');
  const groups = [...new Set(items.map(i => i.group).filter((g): g is string => !!g))];
  const tools = narrow && items.length > CHOICES_SHOWN;
  const needle = query.trim().toLowerCase();
  const shown = tools
    ? items.filter(i => (!group || i.group === group) && (!needle || `${i.name} ${i.sub} ${i.find ?? ''}`.toLowerCase().includes(needle)))
    : items;

  /** Narrow to what the box and dropdown now say, then keep the pick on a row that is still listed. */
  function narrowTo(nextQuery: string, nextGroup: string) {
    setQuery(nextQuery);
    setGroup(nextGroup);
    const n = nextQuery.trim().toLowerCase();
    const left = items.filter(i => (!nextGroup || i.group === nextGroup) && (!n || `${i.name} ${i.sub} ${i.find ?? ''}`.toLowerCase().includes(n)));
    if (!left.some(i => i.id === selectedId)) onPick(left[0]?.id ?? '');
  }

  return (
    <div className={kit.fieldGroup}>
      {label && <span className={kit.label}>{label}</span>}
      {tools && (
        <div className={mine.pickTools}>
          <input type="search" className={`${kit.search} ${mine.pickSearch}`} value={query} placeholder="Search by title or words"
            aria-label="Search the list" onChange={e => narrowTo(e.target.value, group)} />
          {groups.length > 1 && (
            <select className={kit.select} value={group} aria-label="Type" onChange={e => narrowTo(query, e.target.value)}>
              <option value="">All types</option>
              {groups.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          )}
        </div>
      )}
      {items.length === 1 ? (
        <div className={mine.row}><span className={mine.text}><span className={mine.name}>{items[0].name}</span><span className={mine.sub}>{items[0].sub}</span></span></div>
      ) : (
        <div className={`${styles.choices} ${narrow ? mine.pickList : ''}`} role="radiogroup" aria-label={label}>
          {shown.map(it => (
            <label key={it.id} className={`${styles.choice} ${it.id === selectedId ? styles.choiceOn : ''}`} title={it.tag ? it.sub : undefined}>
              <input type="radio" name={radioName} checked={it.id === selectedId} onChange={() => onPick(it.id)} />
              {it.lead}
              <span className={mine.text}>
                <span className={mine.name}>{it.name}</span>
                {!it.tag && <span className={mine.sub}>{it.sub}</span>}
              </span>
              {it.tag && <span className={`${kit.chip} ${TONE[it.tag.tone]} ${mine.pickTag}`}>{it.tag.label}</span>}
            </label>
          ))}
          {shown.length === 0 && <p className={kit.caption}>Nothing matches. Clear the search or pick another type.</p>}
        </div>
      )}
      {tools && <span className={kit.hint}>{shown.length === items.length ? `${items.length} in all` : `Showing ${shown.length} of ${items.length}`}</span>}
      {hint && <span className={kit.hint}>{hint}</span>}
    </div>
  );
}

export type ModeTab<M extends string> = { mode: M; label: string; count?: number };

/** The states a take-down window can be in, as tabs along its top (the console's own tab look), so none of them is a hidden link. */
export function ModeTabs<M extends string>({ tabs, mode, onPick }: { tabs: ModeTab<M>[]; mode: M; onPick: (m: M) => void }) {
  return (
    <div className={kit.tabs} role="tablist">
      {tabs.map(t => (
        <button key={t.mode} type="button" role="tab" aria-selected={t.mode === mode} className={`${kit.tab} ${t.mode === mode ? kit.tabOn : ''}`}
          onClick={() => onPick(t.mode)}>
          {t.label}{t.count !== undefined && <span className={kit.tabCount}>{t.count}</span>}
        </button>
      ))}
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
