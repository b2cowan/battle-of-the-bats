'use client';
/**
 * THE FLOATING TIP (owner 2026-12-14). A chip's explanation opens as a small card that floats over the page, so a long sentence
 * never wraps to a few characters a line inside a table cell and stretches the row. Built for the card-dispute chip on an event's
 * "Who's coming" (WhosComing.tsx) and the House League Fee cell (FeeCell.tsx) — one behaviour for both.
 *
 * It is positioned `fixed` from the chip, so no table or card edge clips it, and it renders INSIDE the page (no body portal): the
 * warm admin colours only apply inside the admin shell, and a card portalled to the body would render dark. It closes on an
 * outside press, Esc, scroll or resize.
 *
 * ⚠ Escape: the card may open INSIDE a dialog (the House League registration window), where the dialog floor closes on any Escape.
 * So the card claims the key (`claimEscape`) and marks the chip `data-escape-owner` while open: the two halves of the contract in
 * `components/coaches/escapeOwnership.ts`, which cover opposite listener orderings. Outside presses use `pointerdown`, as
 * `useDismissable` (lib/overlay-hooks.ts) does: iOS Safari sends no `mousedown` for a tap on inert background.
 *
 * No React refs: the pressed chip comes from the click event itself, and the card is recognised by a marker attribute. (A hook
 * that hands back ref objects makes every use of its result a "ref read during render" to the React lint rule.)
 *
 *   const tip = useFloatingTip();
 *   <button aria-expanded={tip.open} onClick={tip.toggle}>…</button>
 *   <FloatingTip tip={tip} label="…">{sentence}</FloatingTip>
 */
import { useCallback, useEffect, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';
import { claimEscape } from '@/components/coaches/escapeOwnership';
import css from './FloatingTip.module.css';

const CARD_WIDTH = 288; // px; the card's width in FloatingTip.module.css, used for the clamp to the window's right edge
const CARD_ROOM = 160;  // below the chip, less than this (and less than there is above) and the card opens above it
const EDGE = 8;         // the gap kept to the window's edge

// Below the chip the card hangs from `top`; above it, it stands on `bottom`, so its height never has to be guessed.
type Open = { left: number; top?: number; bottom?: number; maxHeight: number; opener: HTMLElement };

export function useFloatingTip() {
  const [at, setAt] = useState<Open | null>(null);
  const open = at !== null;
  const close = useCallback(() => setAt(null), []);

  useEffect(() => {
    if (!at) return;
    const opener = at.opener;
    const onDown = (ev: PointerEvent) => {
      const t = ev.target as Element | null;
      if (opener.contains(t) || t?.closest?.('[data-floating-tip]')) return; // a press on the chip or inside a card keeps it open
      close();
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape' || ev.isComposing) return;
      if (!opener.isConnected) { close(); return; } // the chip went away while open (its row refreshed): leave Escape to the dialog
      claimEscape(ev);
      close();
      opener.focus();
    };
    // A scroll INSIDE the card (a long sentence) is not the page moving away from the chip.
    const onScroll = (ev: Event) => { if (!(ev.target instanceof Element && ev.target.closest('[data-floating-tip]'))) close(); };
    opener.setAttribute('data-escape-owner', '');
    document.addEventListener('pointerdown', onDown);
    // CAPTURE phase, on the window: the dialog floor's own keydown listener (on the document) was registered first, so in the
    // bubble phase it would answer Escape before this claim is made — a browser that does not focus a clicked button sends the
    // key to <body>, where the floor would then close the whole window.
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      opener.removeAttribute('data-escape-owner');
      document.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [at, close]);

  const toggle = useCallback((ev: ReactMouseEvent<HTMLElement>) => {
    ev.stopPropagation(); // the row behind a chip opens the sign-up; the chip has its own press
    if (open) { setAt(null); return; }
    const el = ev.currentTarget;
    const r = el.getBoundingClientRect();
    const left = Math.max(EDGE, Math.min(r.left, window.innerWidth - CARD_WIDTH - EDGE));
    const roomBelow = window.innerHeight - r.bottom - 6 - EDGE;
    const roomAbove = r.top - 6 - EDGE;
    // Open on the roomier side, and never taller than it: a long sentence scrolls inside the card rather than off the screen.
    const below = roomBelow >= CARD_ROOM || roomBelow >= roomAbove;
    setAt(below
      ? { left, top: r.bottom + 6, maxHeight: roomBelow, opener: el }
      : { left, bottom: window.innerHeight - r.top + 6, maxHeight: roomAbove, opener: el });
  }, [open]);

  return { at, open, toggle };
}

type FloatingTipState = ReturnType<typeof useFloatingTip>;

export default function FloatingTip({ tip, label, children }: { tip: FloatingTipState; label: string; children: ReactNode }) {
  if (!tip.at) return null;
  return (
    <span data-floating-tip="" role="dialog" aria-label={label} className={css.card}
      style={{ top: tip.at.top, bottom: tip.at.bottom, left: tip.at.left, maxHeight: tip.at.maxHeight }} onClick={ev => ev.stopPropagation()}>
      {children}
    </span>
  );
}
