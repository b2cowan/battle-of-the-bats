'use client';
/**
 * The product's one notice line — what just happened, said once (Club Tier Stage 1, screens session;
 * One app Track C names it the ruled notice line). A success says itself and goes (the portal's
 * transient-word ruling: "Saved" fades, only an error persists); a failure stays until it is read,
 * and is announced as an alert. A seat-limit refusal carries its way out as a link ("See plans").
 *
 * ⚖ It FLOATS (owner 2026-12-22): on a page it is pinned to the bottom of the screen, centred at a desk
 * and above the bottom bar on a phone, so a confirmation of a press low on a long page is seen where the
 * reader is. It had been a line in the page's flow, which every screen mounted at the top — a scrolled
 * reader pressed "Send the invite again" and never saw "Invite sent to Alex." (the same defect the
 * 2026-09-20 ruling found in a save word placed in the title row). Errors float too, and stay until
 * closed; a success fades after 8s (15s with its action).
 *
 * It stays IN PLACE, where the caller mounts it, in two cases:
 *  - inside a window (KitDialog, and RoomShell) — the window is already in front of the reader, and a
 *    viewport-pinned notice would sit under it. The window says so through `NoticeWindowScope`, so a
 *    new window never has to remember. In a KitDialog's `status` slot it is the SAME floating card with the
 *    same clock, held at the window's own corner (`NoticeCornerScope`, Club seats Stage 5B);
 *  - `inline` — a line that belongs to the thing beside it: a card's own error, or a standing
 *    "couldn't read" line that stands where the missing content would be. Not for "what just happened".
 *
 * ⚖ It is the ONE way a club screen says "done" (Club seats Stage 5, ask 11, owner 2026-12-30): `saidDone('Added')`
 * for what worked, `saidFailed('Couldn’t save.')` for what didn't, held by `useNotice`. The save word (`SavePill`) is a
 * different job: a window that saves as you go. BUTTON_AND_COLOUR_STANDARD.md §3b.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type FocusEvent, type ReactNode } from 'react';
import { isAppShell } from '@/lib/app-shell';
import { buzzDone } from '@/lib/app-buzz';
import { STORE_APP_WORDS } from '@/lib/store-app-words';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import ck from './PageNotice.module.css';

export type Notice = {
  /** `news`: something the reader did not just do themselves, or a fact about it. No tick, and it fades like a success. */
  tone: 'good' | 'bad' | 'news';
  text: string;
  link?: { href: string; label: string };
  /** A way back from what the notice says just happened ("Undo"). The notice stays longer while it is on offer. */
  action?: { label: string; run: () => void };
  /** A success with something still to do in it ("not emailed: call them"): it stays until it is closed, as a failure does. */
  stay?: boolean;
};

/** What a press just did, or that it didn't: the two notices nearly every screen says. */
export const saidDone = (text: string): Notice => ({ tone: 'good', text });
/** It worked, but part of it is still theirs to do ("Saved, but the email didn't send"). `partly` false: a plain success. */
export const saidPartly = (text: string, partly = true): Notice => ({ tone: 'good', text, stay: partly });
export const saidFailed = (text: string): Notice => ({ tone: 'bad', text });

const stays = (n: Notice) => n.tone === 'bad' || !!n.stay;
const lingerOf = (n: Notice) => (n.action ? FADE_WITH_ACTION_MS : FADE_MS);

const FADE_MS = 8000;
const FADE_WITH_ACTION_MS = 15000;
const LEAVE_MS = 250;

/** Floating right now: the card keeps its own clock (it waits while a person is on its action), so `useNotice` leaves it be. */
const floating = new WeakSet<Notice>();
/** What the page holding a notice does once its card has gone. */
const whenGone = new WeakMap<Notice, () => void>();

/** A page's notice, with the success fading on its own. */
export function useNotice(initial: Notice | null | (() => Notice | null) = null) {
  const [notice, setNotice] = useState<Notice | null>(initial);
  useEffect(() => {
    if (!notice || stays(notice)) return;
    const t = window.setTimeout(() => { if (!floating.has(notice)) setNotice(null); }, lingerOf(notice));
    return () => window.clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    if (!notice) return;
    // Only this notice: its action may already have said the next one.
    whenGone.set(notice, () => setNotice(now => (now === notice ? null : now)));
    return () => { whenGone.delete(notice); };
  }, [notice]);
  return [notice, setNotice] as const;
}

/** A server refusal as a notice; a seat-limit one offers the owner the way out, Plan & billing.
 *  ⚖ In the store app (One app, Stage A2, ruled 2026-12-14) a seat-limit refusal names no plan and offers no way to buy:
 *  the server's sentence says "Upgrade", so the app says the fact instead. Read at the moment the refusal arrives. */
export function refusalNotice(refusal: { text: string; seat?: boolean }, billingHref?: string | null): Notice {
  if (refusal.seat && isAppShell()) return { tone: 'bad', text: STORE_APP_WORDS.seatsFull };
  return {
    tone: 'bad',
    text: refusal.text,
    link: refusal.seat && billingHref ? { href: billingHref, label: 'See plans' } : undefined,
  };
}

/** Where a notice shows: the page's foot, in the flow of a window's body, or at a window's corner. */
const Place = createContext<'page' | 'window' | 'corner'>('page');

/** Mounted by the shared windows around their body: a notice inside a window stays where it is mounted. */
export function NoticeWindowScope({ children }: { children: ReactNode }) {
  return <Place.Provider value="window">{children}</Place.Provider>;
}

/** Mounted by KitDialog around its `status` slot: the floating card, held at the window's corner. */
export function NoticeCornerScope({ children }: { children: ReactNode }) {
  return <Place.Provider value="corner">{children}</Place.Provider>;
}

const TONE = {
  good: { Icon: CheckCircle2, look: ck.noticeGood },
  bad: { Icon: AlertTriangle, look: ck.noticeBad },
  news: { Icon: Info, look: ck.noticeNews },
};

function NoticeWords({ notice, onActed }: { notice: Notice; onActed?: () => void }) {
  const { Icon } = TONE[notice.tone];
  return (
    <>
      <Icon size={15} aria-hidden />
      <div className={ck.noticeBody}>
        {notice.text}
        {notice.link && <> <Link href={notice.link.href} className={ck.link}>{notice.link.label}</Link></>}
        {notice.action && <> <button type="button" className={ck.link} onClick={() => { onActed?.(); notice.action!.run(); }}>{notice.action.label}</button></>}
      </div>
    </>
  );
}

/**
 * A floating notice is known by its OBJECT: every `setNotice` makes a new one, so the same sentence said twice is
 * two notices, and the second shows after the first was closed or faded (/review 2026-12-22 — keyed by its words, a
 * repeated failure on a page holding plain state went silent). So a floating notice must be the object the page HOLDS
 * (state, or a memo of it), never one built afresh at render: that would be a new notice every render.
 * Kept beside the notice, never on it — a caller reads its notice back as it wrote it.
 */
const ids = new WeakMap<Notice, number>();
let idCount = 0;
const idOf = (n: Notice) => { let id = ids.get(n); if (id == null) { id = ++idCount; ids.set(n, id); } return id; };
/** Closed or faded. Outlives the mount, so a page that redraws around a closed error (a loading branch) never brings it back. */
const gone = new WeakSet<Notice>();
/** Already buzzed for (One app C2-C): a page that redraws around a showing success remounts it, and buzzes once. */
const buzzed = new WeakSet<Notice>();

/** Keyed by `idOf`, so a new notice is a new mount: closing or fading one never hides the next. */
function FloatingNotice({ notice, buzz, corner, onDone }: { notice: Notice; buzz: boolean; corner: boolean; onDone?: () => void }) {
  const [closed, setClosed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [holding, setHolding] = useState(false);
  const good = notice.tone === 'good' && !notice.stay;
  const staying = stays(notice);
  const linger = lingerOf(notice);
  const told = useRef(onDone);
  useEffect(() => { told.current = onDone; }, [onDone]);
  const close = useCallback(() => { gone.add(notice); setClosed(true); whenGone.get(notice)?.(); told.current?.(); }, [notice]);
  useEffect(() => { floating.add(notice); return () => { floating.delete(notice); }; }, [notice]);
  // A success fades by itself; a failure stays.
  useEffect(() => {
    if (staying || holding) return;
    const fade = window.setTimeout(() => setLeaving(true), linger - LEAVE_MS);
    const end = window.setTimeout(close, linger);
    return () => { window.clearTimeout(fade); window.clearTimeout(end); };
  }, [staying, holding, linger, close]);
  // Its action is on a clock, so the clock waits while the pointer or the keyboard is on it, and starts over after.
  const hold = (on: boolean) => { setHolding(on); if (on) setLeaving(false); };
  const holds = notice.action && !staying ? {
    onMouseEnter: () => hold(true),
    onMouseLeave: () => hold(false),
    onFocus: () => hold(true),
    onBlur: (e: FocusEvent<HTMLDivElement>) => { if (!e.currentTarget.contains(e.relatedTarget)) hold(false); },
  } : {};
  // The store app's light buzz: a success said is a thing that took effect (One app C2-C, lib/app-buzz.ts).
  useEffect(() => {
    if (!buzz || !good || gone.has(notice) || buzzed.has(notice)) return;
    buzzed.add(notice);
    buzzDone();
  }, [buzz, good, notice]);
  if (closed || gone.has(notice)) return null;
  return (
    <div className={`${ck.notice} ${ck.floating} ${TONE[notice.tone].look}${corner ? ` ${ck.corner}` : ''}`}
      role={staying ? 'alert' : 'status'} data-page-notice={corner ? undefined : ''} data-leaving={leaving ? '' : undefined} {...holds}>
      <NoticeWords notice={notice} onActed={close} />
      {(!corner || staying) && (
        <button type="button" className={ck.close} aria-label="Close" onClick={close}>
          <X size={14} aria-hidden />
        </button>
      )}
    </div>
  );
}

export default function PageNotice({ notice, inline = false, buzz = true, onDone }: {
  notice: Notice;
  /** It has faded, been closed, or had its action taken: for a notice the caller holds anywhere but `useNotice`. */
  onDone?: () => void;
  /** Stays where it is mounted: a card's own error, or a standing "couldn't read" line. Never for what just happened. */
  inline?: boolean;
  /** The store app's light buzz on a good notice (One app C2-C). `false` for a good-toned STATUS that is not the result of
   *  what the person just did (an upgrade still going through). */
  buzz?: boolean;
}) {
  const place = useContext(Place);
  const inWindow = place === 'window';
  // Inside a window the notice may be built afresh each render, so the buzz follows its words, not its object. An
  // `inline` line is furniture (a card's error, a standing line), never what just happened: no buzz.
  const inPlaceGood = buzz && !inline && inWindow && notice.tone === 'good';
  useEffect(() => { if (inPlaceGood) buzzDone(); }, [inPlaceGood, notice.text]);
  if (!inline && !inWindow) return <FloatingNotice key={idOf(notice)} notice={notice} buzz={buzz} corner={place === 'corner'} onDone={onDone} />;
  return (
    <div className={`${ck.notice} ${TONE[notice.tone].look}`} role={notice.tone === 'bad' ? 'alert' : 'status'}>
      <NoticeWords notice={notice} />
    </div>
  );
}
