'use client';
/**
 * A PLAN LOCK AS ONE PLAIN LINE (design decision 2026-09-30, "a plan lock is never a dashed box"; A6
 * "show the plan's name"). The padlock, what the plan adds in a few words, and the plan's name as the
 * kit's chip — no border, no tint — at the 44px floor, the whole line opening Plan & billing on that
 * plan's panel (the `?plan=` door Stage 1 built). First drawn on the tournament composer and the team
 * record (Tournament admin redesign Stage 2); the game-day board's "Running late?" door is the same
 * idea as a door card, because there it replaces a door.
 *
 * No price and no upsell sentence: the chip is the whole pitch, and the panel it opens says the rest.
 *
 * THE PANEL OPENS WHERE YOU ARE (owner, the free tier walk 2026-10-16): the line stays a link to Plan & billing's panel,
 * and a plain click on it opens that panel over the page instead (`PlanPanelHost`, mounted in the admin layout) — so a
 * lock inside a window holding a draft (the composer) loses nothing. Ctrl/⌘-click still opens Plan & billing in a tab.
 *
 * PlanLockedTool is the same lock inside a Tools menu (Stage 3, A44): the tool keeps its own name, the plan's chip
 * beside it, the row opening the plan's panel. The schedule's Tools and Teams' Tools wear it.
 *
 * ⚖ IN THE STORE APP (One app, Stage A2; owner ruling 2026-12-14 "plan as a fact, no link"): a lock names no plan and
 * opens nothing. The line keeps its padlock and its words, and the chip becomes "Not included in your current plan";
 * the menu row is the same, with no link. Both forms render and the no-flash attribute decides (`data-store-hidden` /
 * `data-store-only`, app/globals.css); the menu row, which only renders after a tap, reads `useInStoreApp`.
 * tests/unit/app-store-no-plans-guard.test.ts proves it, so every caller of these three is covered from here.
 */
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { RepChip } from '@/components/admin/kit/club/RepKit';
import { CoachToolbarMenuItem } from '@/components/coaches/CoachToolbarMenu';
import { getBillingHref, type BillingUrlOrg } from '@/lib/billing-urls';
import { useOrg } from '@/lib/org-context';
import { useInStoreApp } from '@/lib/hooks/useInStoreApp';
import { STORE_APP_WORDS } from '@/lib/store-app-words';
import styles from './PlanLockLine.module.css';

/** Plan & billing with the Tournament Plus panel asked for — the door every Tournament Plus lock line opens. */
export function tournamentPlusPanelHref(org: BillingUrlOrg | string): string {
  const workspace = typeof org === 'string' ? { slug: org, planId: 'tournament' } : org;
  const base = getBillingHref(workspace);
  return `${base}${base.includes('?') ? '&' : '?'}plan=tournament_plus`;
}

/** Locks keep the current workspace's billing host, including a standalone coach's tournament. */
export function useTournamentPlusHref(): string {
  const { currentOrg } = useOrg();
  return tournamentPlusPanelHref(currentOrg ?? 'admin');
}

/** The plan every tournament lock names. */
const TOURNAMENT_PLUS = 'Tournament Plus';

/** A locked row's name: the tool's own name, then the plan's chip (never a bare padlock). Every menu's lock row wears it. */
export function PlanLockName({ name, plan = TOURNAMENT_PLUS }: { name: string; plan?: string }) {
  return <span className={styles.tool}>{name} <span data-store-hidden=""><RepChip>{plan}</RepChip></span><span data-store-only="" className={styles.notInPlan}>{STORE_APP_WORDS.notInPlan}</span></span>;
}

/** A Tools row the plan doesn't include: the padlock, the tool's own name, then the plan's. */
export function PlanLockedTool({ name, href, plan = TOURNAMENT_PLUS }: { name: string; href: string; plan?: string }) {
  const inApp = useInStoreApp();
  const icon = <Lock size={16} aria-hidden />;
  const label = <PlanLockName name={name} plan={plan} />;
  // In the app the row opens nothing: a disabled row with no link (the menu row is a link only when it goes somewhere).
  return inApp
    ? <CoachToolbarMenuItem icon={icon} label={label} onSelect={() => {}} disabled />
    : <CoachToolbarMenuItem icon={icon} label={label} href={href} />;
}

export default function PlanLockLine({ href, plan = TOURNAMENT_PLUS, children }: {
  /** Plan & billing with the plan's panel asked for (`…/settings/subscription?plan=tournament_plus`). */
  href: string;
  /** The plan's full name, as the Facts doc spells it; Tournament Plus unless said. */
  plan?: string;
  /** What the plan adds here, in a few words ("Show under chosen divisions"). */
  children: string;
}) {
  return (<>
    {/* dot-join-ok: a screen reader's name for the line (its words, then the plan's chip), never shown */}
    <Link href={href} className={styles.line} aria-label={`${children} · ${plan}`} data-store-hidden="">
      <Lock size={13} aria-hidden className={styles.icon} />
      <span className={styles.words}>{children}</span>
      <span className={styles.plan}><RepChip>{plan}</RepChip></span>
    </Link>
    <span className={styles.line} data-store-only="">
      <Lock size={13} aria-hidden className={styles.icon} />
      <span className={styles.words}>{children}</span>
      <span className={`${styles.plan} ${styles.notInPlan}`}>{STORE_APP_WORDS.notInPlan}</span>
    </span>
  </>);
}
