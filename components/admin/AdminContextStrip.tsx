'use client';

/**
 * Context-aware action strip (B6) — mobile only, docked above the bottom nav.
 *
 * Surfaces the single most useful phase-aware action, one tap from anywhere:
 *   finalize games > review pending teams > (draft) finish setup > (done) summary.
 * The action is count-driven (reuses the B5 worklist) so it self-adjusts by phase.
 *
 * ⚖ WHERE IT SHOWS (One app C1-C, G1 + asks 2 and 3, owner 2026-12-19): the standing action — all four messages, finalize,
 * review, setup, summary — shows on the Dashboard and Teams ONLY (`isStripStandingPage`), so the schedule on game day and every
 * other screen keep their full height. It never points at the page you are on, so Teams shows the next message or none.
 * More's pill is unchanged (ruled 2026-11-05; no count added). The transient "Score saved — See it live" nudge is NOT the
 * standing worklist: it confirms what you just did, so it keeps showing on Results where it fires (session default, an owner
 * call). Nothing showing = `--admin-strip-h` 0.
 *
 * Dismissible: the "×" hides it and frees the space. It re-shows only "when
 * something changes" — a different action, or the same action's count goes up —
 * persisted per tournament in localStorage. Reserves content space via the
 * `--admin-strip-h` CSS var so nothing hides behind it.
 */

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ClipboardList, Users, Medal, FileText, ArrowRight, Check, X } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { useTournament } from '@/lib/tournament-context';
import { useAdminWorklist } from '@/lib/admin-worklist';
import { resolveEventPhase } from '@/lib/tournament-phase';
import { resolveFlip, primaryTarget } from '@/lib/flip-twins';
import { hasPlanFeature } from '@/lib/plan-features';
import { runsInviteOnlyEvents } from '@/lib/invite-only-event';
import { isStripStandingPage } from '@/lib/admin-kit-nav';
import { BOARD_WORDS } from '@/lib/after-event-words';
import styles from './AdminContextStrip.module.css';

const STRIP_HEIGHT = 44; // px — keep in sync with .strip height in the CSS

type StripAction = { key: string; label: string; href: string; icon: React.ReactNode; count: number };
type DismissState = { key: string; count: number };

export default function AdminContextStrip() {
  const pathname = usePathname();
  const { currentOrg } = useOrg();
  const { currentTournament } = useTournament();
  const worklist = useAdminWorklist();
  const [dismissed, setDismissed] = useState<DismissState | null>(null);
  const [hydrated, setHydrated] = useState(false);
  // Transient "✓ Score saved — See it live" nudge (the public deep-link) — set when Results
  // finalizes/forfeits a game, cleared on navigate or dismiss. Not persisted (a moment, not a
  // standing worklist item).
  const [seeLive, setSeeLive] = useState<string | null>(null);

  const tournamentId = currentTournament?.id;
  const base = currentOrg?.slug ? `/${currentOrg.slug}/admin/tournaments` : null;
  const onTournamentRoute = pathname.includes('/admin/tournaments');
  // The chat is a full-screen messaging surface; a dashboard nudge above the composer
  // just steals vertical space from the conversation, so suppress the strip there.
  const onChatPage = pathname.includes('/admin/tournaments/chat');

  // Load this tournament's dismiss state after mount (avoids SSR mismatch).
  useEffect(() => {
    setHydrated(true);
    if (!tournamentId) { setDismissed(null); return; }
    try {
      const raw = localStorage.getItem(`fl_admin_strip_dismiss:${tournamentId}`);
      setDismissed(raw ? (JSON.parse(raw) as DismissState) : null);
    } catch {
      setDismissed(null);
    }
  }, [tournamentId]);

  // Listen for a score going public (Results finalize/forfeit) → offer the one-tap "see it live"
  // deep-link. The event carries the game's OWN tournament context, so this listener registers ONCE
  // and resolves the link from the event — never from live pathname/tournament state, which can churn
  // (a background tournament refresh) or change (a tournament switch) between the save and this handler.
  useEffect(() => {
    function onPublished(e: Event) {
      const d = (e as CustomEvent<{ gameId?: string; orgSlug?: string; tournamentSlug?: string; isDraft?: boolean }>).detail;
      if (!d?.gameId || !d.orgSlug || !d.tournamentSlug) return;
      // Resolve through the SAME twin map as the pill (single source of truth): the Results screen's
      // public twin is the Schedule, carrying the game's deep-link param.
      const res = resolveFlip({
        pathname: `/${d.orgSlug}/admin/tournaments/results`,
        direction: 'to-public',
        hat: 'admin',
        ctx: { orgSlug: d.orgSlug, tournamentSlug: d.tournamentSlug, isDraft: !!d.isDraft, gameId: d.gameId },
      });
      setSeeLive(primaryTarget(res).href);
    }
    window.addEventListener('flhq:score-published', onPublished);
    return () => window.removeEventListener('flhq:score-published', onPublished);
  }, []);

  // Clear the transient nudge on navigation (it's tied to the moment on the Results screen).
  useEffect(() => { setSeeLive(null); }, [pathname]);

  const action: StripAction | null = useMemo(() => {
    // G1 (One app C1-C, owner 2026-12-19): the standing worklist action — all four messages — shows on the Dashboard
    // and Teams only, so every other screen keeps its full height.
    if (!onTournamentRoute || onChatPage || !base || !currentTournament || !isStripStandingPage(pathname)) return null;
    const regs = worklist.registrations ?? 0;
    const results = worklist.results ?? 0;
    // The event header's own phase rule (G1 + dates passed, not yet marked complete).
    const phase = resolveEventPhase({
      status: currentTournament.status,
      startDate: currentTournament.startDate,
      endDate: currentTournament.endDate,
      firstGameStarted: Boolean(currentTournament.firstGameStarted),
    });
    // A finished event's door to Summary (Tournament admin redesign Stage 4, the /design review): never
    // offered on a plan without Summary (it would invite the organizer into a locked page), and it gives
    // way on the finished board, which carries the same door as its own card.
    const finished = phase === 'completed' || phase === 'archived';
    const hasSummary = Boolean(currentOrg && hasPlanFeature(currentOrg.planId, 'post_tournament_summary'));
    const onBoard = pathname.includes('/admin/tournaments/dashboard');
    // In priority order; open / game day with nothing pending → nothing to surface.
    const candidates: (StripAction | null)[] = [
      results > 0 ? { key: 'finalize', label: `${results} game${results === 1 ? '' : 's'} to finalize`, href: `${base}/results`, icon: <Medal size={15} />, count: results } : null,
      // Never on an invite-only event: no team waits to be reviewed there (the free tournament tier, 2026-10-16).
      regs > 0 && !runsInviteOnlyEvents(currentOrg?.planId) ? { key: 'review', label: `${regs} team${regs === 1 ? '' : 's'} to review`, href: `${base}/registrations`, icon: <Users size={15} />, count: regs } : null,
      phase === 'draft' ? { key: 'setup', label: 'Finish tournament setup', href: `${base}/dashboard`, icon: <ClipboardList size={15} />, count: 0 } : null,
      finished && hasSummary && !onBoard ? { key: 'summary', label: BOARD_WORDS.stripSummary, href: `${base}/summary`, icon: <FileText size={15} />, count: 0 } : null,
    ];
    // Never point at the page you're on (J1-116) — an action whose destination IS this page gives
    // way to the next one. Results had this rule alone (its tab badge already carries the count);
    // Teams, a draft's dashboard and Summary pointed at themselves. Matched on the page part only
    // (`/admin/tournaments/results`), never the org prefix: `base` comes from the org context, which
    // can lag a cross-org navigation, and the old Results check was immune to that (/review 09-29).
    const isHere = (href: string) => pathname.includes(`/admin/tournaments${href.slice(base.length)}`);
    return candidates.find((c): c is StripAction => c !== null && !isHere(c.href)) ?? null;
  }, [onTournamentRoute, onChatPage, pathname, base, currentTournament, currentOrg, worklist]);

  // Visible unless dismissed for the same action whose count hasn't increased.
  const visible = !!action && hydrated && !(
    dismissed != null && dismissed.key === action.key && action.count <= dismissed.count
  );
  const showStrip = !!seeLive || visible;

  // Reserve content space while showing so nothing hides behind the strip.
  useEffect(() => {
    document.documentElement.style.setProperty('--admin-strip-h', showStrip ? `${STRIP_HEIGHT}px` : '0px');
    return () => { document.documentElement.style.setProperty('--admin-strip-h', '0px'); };
  }, [showStrip]);

  // Transient "See it live" nudge wins over the standing worklist action (highest priority).
  if (seeLive) {
    return (
      <div className={styles.strip}>
        <Link href={seeLive} className={styles.action} onClick={() => setSeeLive(null)}>
          <span className={styles.icon}><Check size={15} /></span>
          <span className={styles.label}>Score saved — See it live</span>
          <ArrowRight size={14} className={styles.arrow} aria-hidden />
        </Link>
        <button type="button" className={styles.dismiss} onClick={() => setSeeLive(null)} aria-label="Dismiss">
          <X size={15} aria-hidden />
        </button>
      </div>
    );
  }

  if (!visible || !action) return null;

  const dismiss = () => {
    const next: DismissState = { key: action.key, count: action.count };
    setDismissed(next);
    if (tournamentId) {
      try { localStorage.setItem(`fl_admin_strip_dismiss:${tournamentId}`, JSON.stringify(next)); } catch { /* ignore */ }
    }
  };

  return (
    <div className={styles.strip}>
      <Link href={action.href} className={styles.action}>
        <span className={styles.icon}>{action.icon}</span>
        <span className={styles.label}>{action.label}</span>
        <ArrowRight size={14} className={styles.arrow} aria-hidden />
      </Link>
      <button type="button" className={styles.dismiss} onClick={dismiss} aria-label="Dismiss">
        <X size={15} aria-hidden />
      </button>
    </div>
  );
}
