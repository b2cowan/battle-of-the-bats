'use client';
/**
 * The club screens' one notice line — what just happened, said once (Club Tier Stage 1, screens
 * session). A success says itself and goes (the portal's transient-word ruling: "Saved" fades, only
 * an error persists); a failure stays until it is read, and is announced as an alert. A seat-limit
 * refusal carries its way out as a link ("See plans").
 */
import { useEffect, useState } from 'react';
import { isAppShell } from '@/lib/app-shell';
import { STORE_APP_WORDS } from '@/lib/store-app-words';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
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

export default function PageNotice({ notice }: { notice: Notice }) {
  return (
    <div className={`${ck.notice} ${notice.tone === 'good' ? ck.noticeGood : ck.noticeBad}`} role={notice.tone === 'bad' ? 'alert' : 'status'}>
      {notice.tone === 'good' ? <CheckCircle2 size={15} aria-hidden /> : <AlertTriangle size={15} aria-hidden />}
      <div className={ck.noticeBody}>
        {notice.text}
        {notice.link && <> <Link href={notice.link.href} className={ck.link}>{notice.link.label}</Link></>}
        {notice.action && <> <button type="button" className={ck.link} onClick={notice.action.run}>{notice.action.label}</button></>}
      </div>
    </div>
  );
}
