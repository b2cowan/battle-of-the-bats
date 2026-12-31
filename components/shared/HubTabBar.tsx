'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useActiveTabInView } from '@/lib/use-active-tab-in-view';
import IntentPrefetchLink from '@/components/shared/IntentPrefetchLink';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useIsPhoneNav } from '@/lib/hooks/useIsPhoneNav';
import { useBandEmptyReport, useHubBandSlot } from './HubBandSlot';
import styles from './HubTabBar.module.css';

/**
 * THE ONE TAB ROW — one scrollable line of link tabs with measured edge arrows. The coaches
 * portal's hubs (Money, Insights, Development, Lineups, Practice plans, a player's page, the tryout
 * flow) and the club's Accounting page (Club Tier Stage 3a, Ask 2 option B) all render it.
 *
 * ⚖ PROMOTED, NOT COPIED (2026-10-01). It was `components/coaches/CoachTabBar.tsx`, styled from the
 * portal's 16,000-line stylesheet, which the admin shell does not load. The club's Accounting page
 * needed the same row — "one idea, one shape": a treasurer who also coaches meets one money frame on
 * both sides — so the component and its rules moved here (`HubTabBar.module.css`) and every caller
 * imports this one. Change the row here and both shells follow; never restate it in an admin sheet.
 *
 * ⚠⚠ **A COMPONENT, NOT A SHARED CLASS** (memory: shared-component-beats-shared-class). The
 * classes alone were already shared-able — the row's rules are generic — but a
 * class stops STYLE drift and does nothing about MARKUP drift, and the markup here is the part
 * carrying the invariants: the arrows are real buttons (they were briefly `pointer-events: none`
 * decoration, which looked clickable and passed the click through to the tab underneath), the
 * fades are per-edge so an end-of-row never fades against nothing, and the whole row is re-measured
 * on scroll, on resize and whenever the tab set changes (both hubs grow and lose tabs with the
 * season). Copying that into a second hub is how one of them quietly loses an arrow.
 *
 * ⚠ Tabs are LINKS, not buttons: every hub tab is a real, shareable address (`?section=`), so
 * middle-click, copy-link and browser Back all have to work. The caller owns the href — it is the
 * only thing that knows how to preserve its own page's live query state.
 */
export interface HubTab<Id extends string> {
  id: Id;
  label: string;
  href: string;
  /**
   * A shorter label for phones (≤640), when the full one would cut a five-tab rail mid-word
   * ("Family & paperwork" → "Family"). Optional; the player page is the first caller. The long
   * label stays the accessible name so a tab is announced the same at every width.
   */
  short?: string;
  /**
   * A mark after the label (a waiting count, say). The caller passes it whole, with its own spoken name; a tab with
   * nothing to mark passes none. Optional — the first caller is the club admin's Families › Duplicates. ⚠ A tab with
   * `short` is named by its `label` alone (`aria-label`), so a mark on it is seen but not spoken — put the count in
   * `label` there.
   */
  mark?: ReactNode;
}

export default function HubTabBar<Id extends string>({
  tabs,
  activeId,
  ariaLabel,
  remeasureKey,
  sticky,
  inBar,
  band,
}: {
  tabs: readonly HubTab<Id>[];
  activeId: Id;
  /** Names the row for a screen reader — "Money", "Reports". */
  ariaLabel: string;
  /**
   * Anything whose change can alter the row's WIDTH beyond the tab list itself (the hub's summary
   * landing, say). The tab list is already watched; this is the escape hatch for a caller that
   * knows its own layout settles later.
   */
  remeasureKey?: unknown;
  /**
   * ⚠ OPT-IN, DEFAULT FALSE — the row DOCKS under the strip once scrolled past (the player page's tabs sit under its glance
   * block, so they pin only after it has gone). Every coach page whose tabs lead the page uses `band` instead (navigation
   * Phase 4b, R1; the 2026-08-19 "never sticky" ruling is superseded — all of them pin, so "one tab pinned, six not" cannot
   * arise). Do not flip the default.
   */
  sticky?: boolean;
  /**
   * ⚠ OPT-IN, DEFAULT FALSE — the row drawn INSIDE the club admin's pinned bar (Admin header bar Phase 2, owner
   * 2026-11-07): no line of its own (it sits on the bar's), the first tab's label lined up with the bar's name, and the
   * edge arrows painted the bar's white rather than the paper. Only `AdminEventHeader` sets it; the coaches portal's
   * rows never do, and must look exactly as they did.
   */
  inBar?: boolean;
  /**
   * ⚖ OPT-IN, DEFAULT FALSE — THE COACHES PORTAL'S BAND (navigation Phase 4b, R1, owner 2026-11-11; supersedes the 2026-08-19
   * "never sticky" note on Money). A coach page with tabs keeps them pinned in a 45px band, full width, tabs alone — under the
   * strip on a computer (the club's own pattern), directly under the team bar on a phone (owner 2026-11-12: "always flush, just
   * like the desktop"). The row is PORTALED into the shell's band (`HubBandSlot`: `el` on a computer, `phoneEl` on a phone) when
   * the shell offers one; in a shell with no band it renders in place, exactly as it always did. EVERY coach tab bar that is
   * not a view switch sets it, so "one tab pinned, six not" cannot arise.
   * ⚠ NOT `inBar`: that is the club's header-embedded look and its guard says no coach page uses it. The player page does not
   * set this either — its tabs sit under a glance block and use `sticky` (they dock under the strip once scrolled past).
   */
  band?: boolean;
  /* ⚠ NO ACTION SLOT — tried for one day (money centralization P1, per mockup 05's drawing) and
     REMOVED by owner ruling 2026-08-23: on a phone the button crowded the strip down to two
     visible tabs, and a control that belongs to the PAGE was scaling with the tab row. Hub-wide
     actions live in the page header (the 2026-08-13 page-actions rule), with per-action phone
     visibility — see the Money hub's Record button. Do not re-add a slot here for the next
     hub-wide control. */
}) {
  // Is a tab hidden past either edge? The arrows appear only on the side that actually has
  // something hidden — an arrow on a row that already fits, or pointing at nothing, is a lie.
  const barRef = useRef<HTMLElement>(null);
  const [scroll, setScroll] = useState({ left: false, right: false });
  /**
   * ⚠⚠ **THE EFFECT KEYS ON WHAT THE ROW SAYS, NOT ON THE ARRAY'S IDENTITY** — and the difference is
   * the whole cost of this component. Both hubs build their tabs inline (`tabs.map(t => ({ ...t,
   * href: sectionHref(t.id) }))`), so `tabs` is a brand-new array of brand-new objects on EVERY
   * parent render. Depending on it directly tore down the ResizeObserver and the scroll listener and
   * rebuilt them both on every render — roughly a dozen times in a session that visits a few tabs,
   * for a row whose contents had not changed once.
   *
   * Keying on the ids+labels string means the observer is rebuilt exactly when the row's WIDTH can
   * actually have changed (a tab appearing, disappearing or being renamed), which is what the
   * measurement depends on. Fixing it here rather than asking each caller to `useMemo` is
   * deliberate: a caller that forgets is silently slower, and there is no test that would notice.
   */
  // The band (opt-in): where this row docks. Declared BEFORE the two effects below because they key on it: docking swaps the in-page
  // row for a portal, which REBUILDS the <nav>, so the observer, the scroll listener and the active-tab scroll must re-attach to the new
  // one (a bar that fits docked still needs its arrows at 901–1000 wide — /review 2026-11-12). Hooks stay before the early return.
  const bandSlot = useHubBandSlot();
  const desktop = !useIsPhoneNav(); // the portal's one 900/901 split; the server answers "phone", so the first paint holds the phone's band
  useBandEmptyReport(bandSlot, !!band, tabs.length < 2);
  // ⚖ BOTH WIDTHS DOCK (owner, 2026-11-12: "always flush, just like the desktop"): the computer's band under the strip, the
  // phone's directly under the team bar. The in-page row is only ever the first paint's, and a shell with no band keeps it.
  const dock = band ? (desktop ? bandSlot?.el : bandSlot?.phoneEl) ?? null : null;
  const docked = !!dock;
  // A mark (a waiting count) lands after the first paint and widens its tab, so it is part of what the row says too.
  const tabsKey = tabs.map(t => `${t.id}:${t.label}${t.mark ? '+' : ''}`).join('|');
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const measure = () => setScroll({
      left: el.scrollLeft > 1,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
    });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener('scroll', measure, { passive: true });
    return () => { ro.disconnect(); el.removeEventListener('scroll', measure); };
  }, [tabsKey, remeasureKey, dock]);

  /**
   * ⚠⚠ **THE TAB YOU ARE ON IS IN VIEW** (coaching from a phone · stage 6 · R3, owner 2026-09-24). The row
   * always opened scrolled to its START, so landing on a report further along — from a finding's chip, the
   * More sheet, a bookmark — put the current tab off the screen: Insights' Scouting book tab began 559px
   * along a 358px row, under a title that only says "Insights". Short labels could not fix it (seven tabs
   * need 676px). The rule is shared with the club's section tabs (lib/use-active-tab-in-view.ts). Every hub
   * on this component gets it (Money too). 48 px: the arrow (44px at touch widths) and the 40px fade sit over
   * this much of each edge. `remeasureKey` too (/review, 2026-09-24): it is the caller's signal that the row's
   * usable WIDTH moved without the tabs changing (the Money hub's summary landing).
   */
  useActiveTabInView(barRef, 48, [activeId, tabsKey, remeasureKey, dock]);

  // A row of ONE tab is not navigation. The Practice plans room drops its two library tabs for a
  // coach the libraries would refuse (stage 0, D5), and a lone "Practices" tab would be a row that
  // says nothing — so the bar itself goes. Owned here rather than by that caller because it is a
  // property of what a tab bar IS. After the hooks, so React's order is stable on every render.
  if (tabs.length < 2) return null;

  function scrollTabs(dir: -1 | 1) {
    const el = barRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(160, el.clientWidth * 0.6), behavior: 'smooth' });
  }

  const bar = (
    <div
      className={`${styles.wrap} ${sticky ? styles.sticky : ''}${inBar ? ` ${styles.inBar}` : ''}${band ? ` ${docked ? styles.bandDocked : styles.bandPending}` : ''}`}
    >
      {scroll.left && (
        <button
          type="button"
          className={`${styles.scrollBtn} ${styles.scrollLeft}`}
          onClick={() => scrollTabs(-1)}
          aria-label="Scroll tabs left"
        >
          <ChevronLeft size={16} aria-hidden />
        </button>
      )}
      <nav
        ref={barRef}
        className={[
          styles.bar,
          scroll.left ? styles.fadeLeft : '',
          scroll.right ? styles.fadeRight : '',
        ].filter(Boolean).join(' ')}
        aria-label={ariaLabel}
      >
        {tabs.map(t => (
          <IntentPrefetchLink
            key={t.id}
            href={t.href}
            className={`${styles.tab} ${activeId === t.id ? styles.active : ''}`}
            aria-current={activeId === t.id ? 'page' : undefined}
            aria-label={t.short ? t.label : undefined}
          >
            {t.short
              ? <><span className={styles.long} aria-hidden>{t.label}</span><span className={styles.short} aria-hidden>{t.short}</span></>
              : t.label}
            {t.mark}
          </IntentPrefetchLink>
        ))}
      </nav>
      {scroll.right && (
        <button
          type="button"
          className={`${styles.scrollBtn} ${styles.scrollRight}`}
          onClick={() => scrollTabs(1)}
          aria-label="Scroll tabs right"
        >
          <ChevronRight size={16} aria-hidden />
        </button>
      )}
    </div>
  );
  return dock ? createPortal(bar, dock) : bar;
}
