'use client';
/**
 * A MENU'S LINK: loads its page ahead only once the person shows intent (Lighter page loads Stage 1, owner ruling
 * 2026-12-17 Ask 1 = A; docs/projects/active/PAGE_LOAD_COST_PLAN.md).
 *
 * A plain `next/link` loads its page ahead as soon as it is on screen, and every load ahead is a full server pass (two,
 * while `experimental.optimisticRouting` is off — next.config.ts). The big menus show 7 to 28 links at once, so a page open
 * paid for every one of them. This link waits for a pointer resting on it, a finger touching it, or keyboard focus, then
 * loads ahead exactly as a plain link would (the framework's own hover-prefetch pattern,
 * node_modules/next/dist/docs/01-app/02-guides/prefetching.md "Hover-triggered prefetch").
 *
 * It renders the same `<a>` and passes every prop through, so a menu's markup, styling and behaviour do not change. Only
 * the big menus use it (tests/unit/intent-prefetch-link-guard.test.ts names them); an ordinary link inside a page keeps
 * `next/link`.
 */
import Link from 'next/link';
import { useState, type ComponentProps } from 'react';

type Props = ComponentProps<typeof Link>;

export default function IntentPrefetchLink({ href, prefetch, onMouseEnter, onTouchStart, onFocus, ...rest }: Props) {
  // Intent belongs to an address: a link that stays on screen while its address changes (the club header's Sign in
  // carries the current page) waits again, instead of loading each new address on sight.
  const to = typeof href === 'string' ? href : JSON.stringify(href);
  const [intentFor, setIntentFor] = useState<string | null>(null);
  const intent = intentFor === to;
  return (
    <Link
      {...rest}
      href={href}
      // Before intent: no load ahead. After: the caller's own choice, or the framework default (null).
      prefetch={intent ? prefetch : false}
      onMouseEnter={(e) => { setIntentFor(to); onMouseEnter?.(e); }}
      onTouchStart={(e) => { setIntentFor(to); onTouchStart?.(e); }}
      onFocus={(e) => { setIntentFor(to); onFocus?.(e); }}
    />
  );
}
