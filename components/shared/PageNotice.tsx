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
 *    new window never has to remember;
 *  - `inline` — a line that belongs to the thing beside it: a card's own error, or a standing
 *    "couldn't read" line that stands where the missing content would be. Not for "what just happened".
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { isAppShell } from '@/lib/app-shell';
import { buzzDone } from '@/lib/app-buzz';
import { STORE_APP_WORDS } from '@/lib/store-app-words';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import ck from './PageNotice.module.css';

export type Notice = {
  tone: 'good' | 'bad';
  text: string;
  link?: { href: string; label: string };
  /** A way back from what the notice says just happened ("Undo"). The notice stays longer while it is on offer. */
  action?: { label: string; run: () => void };
};

const FADE_MS = 8000;
const FADE_WITH_ACTION_MS = 15000;
const LEAVE_MS = 250;

/** A page's notice, with the success fading on its own. */
export function useNotice(initial: Notice | null | (() => Notice | null) = null) {
  const [notice, setNotice] = useState<Notice | null>(initial);
  useEffect(() => {
    if (notice?.tone !== 'good') return;
    const t = window.setTimeout(() => setNotice(null), notice.action ? FADE_WITH_ACTION_MS : FADE_MS);
    return () => window.clearTimeout(t);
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

const InWindow = createContext(false);

/** Mounted by the shared windows around their body: a notice inside a window stays where it is mounted. */
export function NoticeWindowScope({ children }: { children: ReactNode }) {
  return <InWindow.Provider value>{children}</InWindow.Provider>;
}

function NoticeWords({ notice }: { notice: Notice }) {
  return (
    <>
      {notice.tone === 'good' ? <CheckCircle2 size={15} aria-hidden /> : <AlertTriangle size={15} aria-hidden />}
      <div className={ck.noticeBody}>
        {notice.text}
        {notice.link && <> <Link href={notice.link.href} className={ck.link}>{notice.link.label}</Link></>}
        {notice.action && <> <button type="button" className={ck.link} onClick={notice.action.run}>{notice.action.label}</button></>}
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
function FloatingNotice({ notice, buzz }: { notice: Notice; buzz: boolean }) {
  const [closed, setClosed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const good = notice.tone === 'good';
  const withAction = !!notice.action;
  const close = () => { gone.add(notice); setClosed(true); };
  // A success fades by itself (a page using `useNotice` also takes it away at the same moment); a failure stays.
  useEffect(() => {
    if (!good) return;
    const linger = withAction ? FADE_WITH_ACTION_MS : FADE_MS;
    const fade = window.setTimeout(() => setLeaving(true), linger - LEAVE_MS);
    const end = window.setTimeout(() => { gone.add(notice); setClosed(true); }, linger);
    return () => { window.clearTimeout(fade); window.clearTimeout(end); };
  }, [good, withAction, notice]);
  // The store app's light buzz: a success said is a thing that took effect (One app C2-C, lib/app-buzz.ts).
  useEffect(() => {
    if (!buzz || !good || gone.has(notice) || buzzed.has(notice)) return;
    buzzed.add(notice);
    buzzDone();
  }, [buzz, good, notice]);
  if (closed || gone.has(notice)) return null;
  return (
    <div className={`${ck.notice} ${ck.floating} ${good ? ck.noticeGood : ck.noticeBad}`}
      role={good ? 'status' : 'alert'} data-page-notice="" data-leaving={leaving ? '' : undefined}>
      <NoticeWords notice={notice} />
      <button type="button" className={ck.close} aria-label="Close" onClick={close}>
        <X size={14} aria-hidden />
      </button>
    </div>
  );
}

export default function PageNotice({ notice, inline = false, buzz = true }: {
  notice: Notice;
  /** Stays where it is mounted: a card's own error, or a standing "couldn't read" line. Never for what just happened. */
  inline?: boolean;
  /** The store app's light buzz on a good notice (One app C2-C). `false` for a good-toned STATUS that is not the result of
   *  what the person just did (an upgrade still going through). */
  buzz?: boolean;
}) {
  const inWindow = useContext(InWindow);
  // Inside a window the notice may be built afresh each render, so the buzz follows its words, not its object. An
  // `inline` line is furniture (a card's error, a standing line), never what just happened: no buzz.
  const inPlaceGood = buzz && !inline && inWindow && notice.tone === 'good';
  useEffect(() => { if (inPlaceGood) buzzDone(); }, [inPlaceGood, notice.text]);
  if (!inline && !inWindow) return <FloatingNotice key={idOf(notice)} notice={notice} buzz={buzz} />;
  return (
    <div className={`${ck.notice} ${notice.tone === 'good' ? ck.noticeGood : ck.noticeBad}`} role={notice.tone === 'bad' ? 'alert' : 'status'}>
      <NoticeWords notice={notice} />
    </div>
  );
}
