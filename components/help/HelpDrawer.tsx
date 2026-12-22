'use client';

import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ExternalLink, X } from 'lucide-react';
import { useHelpDoor } from './useHelpDoor';
import { getHelpSections } from '@/lib/help-content/registry';
import { useOrg } from '@/lib/org-context';
import { useTournament } from '@/lib/tournament-context';
import { hasPlayoffs, isGameDay } from '@/lib/tournament-phase';
import { daysUntilStart, getStageShortcuts, resolveGuidanceStage, type TaskShortcut } from '@/lib/tournament-guidance';
import { useInStoreApp } from '@/lib/hooks/useInStoreApp';
import { useIsPhoneNavAfterHydration } from '@/lib/hooks/useIsPhoneNav';
import { STORE_APP_WORDS } from '@/lib/store-app-words';
import { PortalKitRoot } from '@/components/admin/AdminKitProvider';
import { coachWarmAttr } from '@/lib/coach-warm-preview';
import type { HelpRequest } from './help-drawer-context';
import HelpSectionBlock from './HelpSectionBlock';
import styles from './help.module.css';

const FOCUSABLE = 'a[href], button:not([disabled]), summary, input, [tabindex]:not([tabindex="-1"])';

/**
 * Right-edge slide-over that renders the guide section(s) a work page maps to,
 * in-context — no navigate-away. Follows the platform overlay conventions
 * (BottomSheet): portal to <body>, Escape + backdrop close, body scroll-lock,
 * role=dialog/aria-modal, focus into the panel on open. Adds a focus trap and
 * focus-restore-on-close (FeedbackModal pattern). The slide animation settles
 * instantly under the global prefers-reduced-motion guard.
 */
export default function HelpDrawer({
  request,
  onClose,
  warm = false,
}: {
  request: HelpRequest | null;
  onClose: () => void;
  /** Inside the coaches portal: carry the coach marker on the portal root (see HelpDrawerProvider). */
  warm?: boolean;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  // Keep onClose in a ref so the keydown/scroll-lock effect (keyed on `open`
  // only) doesn't re-run on inline-arrow churn but always calls the latest.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const open = request !== null;
  // Inside the store app the panel shows no plan to buy, no price, no link to buy (One app A2, owner 2026-12-14).
  const inApp = useInStoreApp();
  // A topic about a computer-only control is not offered at phone width (One app Track C, ruling P5, built C2-B).
  const phone = useIsPhoneNavAfterHydration();

  useEffect(() => {
    if (!open) return;
    restoreFocusRef.current = document.activeElement as HTMLElement | null;

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusables.length === 0) {
        // Nothing to cycle to — keep focus on the panel so it can't escape the modal.
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      restoreFocusRef.current?.focus?.();
    };
  }, [open]);

  /* ⚖ SCROLL TO THE PAGE'S OWN ANSWER (found in the §119 walk, 2026-08-28). A targeted
     `subtopicId` pre-EXPANDS its accordion, but the drawer still opened scrolled to the section's
     top — and the Money section runs to twenty sub-topics, so the expanded answer sat far below
     the fold and the tab-aware "?" looked like it did nothing. On open (or when a new request
     re-targets an already-open drawer), bring the target into view at the top of the scroll body.
     ⚠ `behavior: 'auto'` deliberately: the drawer is still sliding in under its own animation,
     and a second smooth scroll inside a moving panel reads as jitter (the reduced-motion guard
     also settles the slide instantly — an auto jump matches both states). Keyed on the request's
     subtopic, not just `open`, so switching Money tabs while the drawer is up re-aims it. */
  const targetSubtopicId = request?.subtopicId ?? null;
  useEffect(() => {
    if (!open || !targetSubtopicId) return;
    // After paint: the portal's content must exist before it can be found.
    const raf = requestAnimationFrame(() => {
      const target = panelRef.current?.querySelector<HTMLElement>(`#${CSS.escape(targetSubtopicId)}`);
      target?.scrollIntoView({ block: 'start', behavior: 'auto' });
    });
    return () => cancelAnimationFrame(raf);
  }, [open, targetSubtopicId]);

  // ── In-context "I want to…" shortcuts (help Layer 3 / Phase 5a fast-follow) ──
  // The drawer sits inside Org + Tournament context on admin pages, so it can
  // surface the same lifecycle-filtered shortcuts the dashboard rail shows — on
  // every tournament work page, with no per-page wiring. Outside those providers
  // (e.g. the coaches portal) the hooks return safe defaults, so this stays empty.
  const { currentOrg } = useOrg();
  const { currentTournament } = useTournament();
  const shortcuts = useMemo<TaskShortcut[]>(() => {
    if (!request || request.module !== 'tournaments' || !currentOrg?.slug || !currentTournament) return [];
    const { startDate, endDate, status, firstGameStarted } = currentTournament;
    const stage = resolveGuidanceStage({
      status,
      // The one game-day rule (G1), as the event header and the board read it.
      isGameDay: isGameDay({ startDate, endDate, firstGameStarted: Boolean(firstGameStarted) }),
      daysUntil: daysUntilStart(startDate),
    });
    if (!stage) return [];
    return getStageShortcuts(stage, { orgSlug: currentOrg.slug, planId: currentOrg.planId, accountKind: currentOrg.accountKind, hasPlayoffs: hasPlayoffs(currentTournament) });
  }, [request, currentOrg, currentTournament]);

  // ⚖ How the full guide opens (One app C1-C, ask 6, 2026-12-19): in this window on a phone and in the store app, carrying
  // the way back, the drawer closing in the tap; a new tab on a computer (lib/help-door.ts).
  const door = useHelpDoor();

  if (!open || typeof document === 'undefined' || !request) return null;

  const fullGuide = door(request.fullGuideHref ?? '');
  /** A shortcut into the guide opens as the full guide does; any other shortcut keeps its new tab. */
  const shortcutDoor = (href: string) => {
    const { href: to, target, rel, sameWindow } = door(href);
    return sameWindow ? { href: to, onClick: () => onCloseRef.current() } : { href: to, target, rel };
  };

  const sections = getHelpSections(request.module, request.sectionIds, { inApp, phone });
  const headerTitle = request.label ?? 'Help';

  // Admin Design Continuity (ruling R4): the drawer portals to <body>, a SIBLING of the shell, so no
  // shell's marker reaches it by the DOM. In the admin, `PortalKitRoot` puts the admin marker on a box-less
  // wrapper above the backdrop (slice 5); in the coaches portal, which mounts no admin kit, `warm` puts the
  // coach marker there instead (the release, 2026-09-28) — so the "?" follows the reader's Warm / Dark
  // setting in both, where the coaches' used to stay dark whatever the setting.
  const root = warm ? { style: { display: 'contents' as const }, ...coachWarmAttr } : null;
  const drawer = (
    <PortalKitRoot>
    <div className={styles.helpDrawerBackdrop} onClick={() => onCloseRef.current()}>
      <aside
        ref={panelRef}
        tabIndex={-1}
        className={styles.helpDrawer}
        role="dialog"
        aria-modal="true"
        aria-label={headerTitle}
        onClick={event => event.stopPropagation()}
      >
        <div className={styles.helpDrawerHead}>
          <div>
            <p className={styles.helpDrawerEyebrow}>Help · on this page</p>
            <h2 className={styles.helpDrawerTitle}>{headerTitle}</h2>
          </div>
          <button
            type="button"
            className={styles.helpDrawerClose}
            onClick={() => onCloseRef.current()}
            aria-label="Close help"
          >
            <X size={16} aria-hidden />
          </button>
        </div>

        <div className={styles.helpDrawerBody}>
          {shortcuts.length > 0 && (
            <div className={styles.helpDrawerShortcuts}>
              <p className={styles.helpDrawerShortcutsTitle}>I want to…</p>
              <ul className={styles.helpDrawerShortcutList}>
                {shortcuts.map((s, i) => (
                  <li key={i}>
                    {/* A locked shortcut in the store app: no "Plus" chip, no link to the billing page (One app A2, owner
                        2026-12-14: "plan as a fact, no link"). It says what is true and is dimmed. */}
                    {s.locked && inApp ? (
                      <span className={`${styles.helpDrawerShortcut} ${styles.helpDrawerShortcutLocked}`}>
                        <span>{s.label}</span>
                        <span className={styles.helpDrawerShortcutNote}>{STORE_APP_WORDS.notInPlan}</span>
                      </span>
                    ) : (
                    <Link
                      className={styles.helpDrawerShortcut}
                      {...(s.locked ? { href: s.href } : shortcutDoor(s.href))}
                    >
                      <span>{s.label}</span>
                      {s.locked ? (
                        <span className={styles.helpDrawerShortcutPlus}>Plus</span>
                      ) : (
                        <span className={styles.helpDrawerShortcutArrow} aria-hidden>→</span>
                      )}
                    </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {sections.length === 0 ? (
            <p className={styles.helpDrawerEmpty}>Help for this page is coming soon.</p>
          ) : (
            sections.map(({ section, id }) => (
              <div key={id} className={styles.helpDrawerSection}>
                <HelpSectionBlock
                  section={section}
                  sectionId={id}
                  headingLevel={3}
                  defaultOpenFirstSubtopic={sections.length === 1}
                  defaultOpenSubtopicId={request.subtopicId}
                />
              </div>
            ))
          )}
        </div>

        {request.fullGuideHref && (
          <div className={styles.helpDrawerFoot}>
            <Link
              href={fullGuide.href}
              target={fullGuide.target}
              rel={fullGuide.rel}
              onClick={fullGuide.sameWindow ? () => onCloseRef.current() : undefined}
              className={styles.helpDrawerFullLink}
            >
              {/* The "opens elsewhere" glyph only where it does: a computer's new tab. */}
              Open the full guide {!fullGuide.sameWindow && <ExternalLink size={13} aria-hidden />}
            </Link>
          </div>
        )}
      </aside>
    </div>
    </PortalKitRoot>
  );
  return createPortal(root ? <div {...root}>{drawer}</div> : drawer, document.body);
}
