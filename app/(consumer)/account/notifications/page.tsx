import type { Metadata } from 'next';
import Link from 'next/link';
import FindTeamButton from '@/components/consumer/FindTeamButton';
import { getAuthUserCached } from '@/lib/supabase-server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { effectiveOrgFactsOf } from '@/lib/entitlement-grants';
import { DOOR_COLUMNS, type DoorRow } from '@/lib/free-time';
import { getUserAccessContexts } from '@/lib/user-contexts';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { getFanAlertOverview } from '@/lib/fan-alert-prefs';
import { isNotificationsPaused } from '@/lib/notification-pause';
import { holdsTeamMoneyInOrg } from '@/lib/coach-membership';
import { marksFamilyAnswersInOrg } from '@/lib/family-availability-coach';
import { hasTeamCoachBell } from '@/lib/notification-bell-scope';
import { hasConnectedChild } from '@/lib/family-access';
import type { Capability } from '@/lib/roles';
import type { Organization } from '@/lib/types';
import type { FanCardData } from '@/components/notifications/FanAlertsCard';
import styles from './AccountNotifications.module.css';
import accountStyles from '../account.module.css';
import AccountNotificationsClient, { type NotificationCard } from './AccountNotificationsClient';

// Auth-dependent (per-user cards) — never static, never indexed.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Notification settings',
  robots: { index: false, follow: false },
};

// The reserved modules that gate an org card's optional sections (rule R4 — a section
// only renders for a module the org actually has). Accounting joined with Club Tier Stage 3a: its
// three rows (a team says it sent a payment, a new request, a request holding up a payout) ship
// with their events.
const RESERVED_MODULES: Capability[] = ['module_rep_teams', 'module_house_league', 'module_accounting'];

async function resolveOrgModules(orgId: string): Promise<string[]> {
  const { data } = await supabaseAdmin
    .from('organizations')
    .select(DOOR_COLUMNS)
    .eq('id', orgId)
    .maybeSingle();
  if (!data) return [];
  // hasModuleEntitlement only reads these four fields — build the minimal shape it needs, from the door's answer
  // (free time included).
  const facts = await effectiveOrgFactsOf(data as DoorRow);
  const orgLike = {
    subscriptionStatus: facts.subscriptionStatus,
    planId:             facts.planId,
    enabledAddons:      facts.enabledAddons,
  } as Organization;
  return RESERVED_MODULES.filter(cap => hasModuleEntitlement(orgLike, cap));
}

export default async function AccountNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ focus?: string; back?: string }>;
}) {
  const { focus, back } = await searchParams;
  const user = await getAuthUserCached();

  if (!user?.email) {
    // The way back and the card a door named (All following's Score alerts row) survive the sign-in.
    const asked = new URLSearchParams([['focus', focus], ['back', back]].filter((p): p is [string, string] => typeof p[1] === 'string')).toString();
    // Warm paper comes from the /account layout wrapper (Desktop Phase 2) — content only here.
    return (
      <div className={styles.page}>
        <div className={styles.header}>
          {/* h2, not h1: inside the desktop settings shell the layout's "Account" h1 carries
              the screen; standalone (phone) this matches the sibling section panes. */}
          <h2 className={styles.title} data-bar-named="">Notification settings</h2>
          <p className={styles.subtitle}>Sign in to manage what the platform sends you.</p>
        </div>
        <div className={accountStyles.ctaStack}>
          {/* Sign in is this page's one main button (One app C3, ruling 13; lime since 2026-12-24). */}
          <Link href={`/auth/login?next=${encodeURIComponent(asked ? `/account/notifications?${asked}` : '/account/notifications')}`} className={accountStyles.ctaPrimary}>Sign in</Link>
          {/* The shared next step's words (ruling 7), as this page's second, outlined door. */}
          <FindTeamButton className={accountStyles.ctaGhost} />
        </div>
        <p className={styles.signedOutNote}>
          You don&rsquo;t need an account to follow teams and watch live scores — following works on
          this device right away. <strong>Score alerts are what signing in gets you</strong> — a push
          when your teams&rsquo; games go live, on every device you sign in on.
        </p>
      </div>
    );
  }

  const contexts = await getUserAccessContexts({ id: user.id, email: user.email });

  // Phase 1 covers the org-membership hats only: owner/admin/staff (organization) and
  // rep / team-workspace coaches (coaches_premium — they ARE org members). Basic (free)
  // coaches, officials, and fan follows land in later phases.
  const cards: NotificationCard[] = [];
  for (const ctx of contexts) {
    if (!ctx.orgSlug) continue;

    if (ctx.kind === 'organization') {
      cards.push({
        kind:       'organization',
        focusKey:   `org-${ctx.orgSlug}`,
        orgSlug:    ctx.orgSlug,
        orgName:    ctx.title,
        role:       ctx.role ?? 'staff',
        badgeLabel: ctx.badgeLabel,
        subtitle:   'Organization access',
        modules:    await resolveOrgModules(ctx.orgId ?? ''),
      });
    } else if (ctx.kind === 'coaches_premium') {
      cards.push({
        kind:              'coaches_premium',
        focusKey:          `coach-${ctx.orgSlug}`,
        orgSlug:           ctx.orgSlug,
        orgName:           ctx.title,
        role:              ctx.role ?? 'coach',
        badgeLabel:        ctx.badgeLabel,
        subtitle:          'Coaches Portal',
        modules:           [],
        clubTeam:          ctx.isTeamWorkspace !== true,
        // Stage 3a: the five club-money rows show only to someone who can receive them — a head
        // coach, or staff the head coach has given money access, on one of the club's teams.
        clubMoney:         ctx.isTeamWorkspace !== true && !!ctx.orgId
          && await holdsTeamMoneyInOrg(ctx.orgId, user.id).catch(() => false),
        // Signed-in family accounts Stage 4b (Part 8): the "Family answers" row, only for a coach who marks attendance on a team
        // whose families can answer (tier on, switch on). Off everywhere while the guardian tier is off.
        familyAnswers:     !!ctx.orgId && await marksFamilyAnswersInOrg(ctx.orgId, user.id).catch(() => false),
      });
    }
  }

  // The fan card (Slice 3): global alert switches + the honest per-event gate line.
  // Rendered whenever the account follows at least one team — a pure fan with no
  // org/coach hats sees just this card.
  const [overview, paused, connectedParent] = await Promise.all([
    getFanAlertOverview(user.id),
    isNotificationsPaused(user.id),
    // A failed read costs only the empty state's switch, never the page.
    hasConnectedChild(user.id).catch(() => false),
  ]);
  const fanCard: FanCardData | null = overview
    ? {
        teamCount: overview.teamCount,
        gameAlerts: overview.prefs.gameAlerts,
        eventNews: overview.prefs.eventNews,
        noAlertEvents: overview.noAlertEvents,
        coached: overview.coached,
      }
    : null;

  return (
    <AccountNotificationsClient
      cards={cards}
      fanCard={fanCard}
      // A free coach's bell is governed by Pause alone (no card of its own, owner P4 2026-10-15), so an
      // account that coaches a free team always gets the switch — following nothing, holding no club role.
      teamCoachBell={hasTeamCoachBell(contexts)}
      // A connected parent and a house-league coach have no card either, and Pause holds their team emails (owner 2026-12-25).
      heldEmails={connectedParent || contexts.some(c => c.kind === 'house_league_coach')}
      userEmail={user.email}
      focus={focus ?? null}
      paused={paused}
    />
  );
}
