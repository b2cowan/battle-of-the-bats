'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2, ClipboardCheck, Trophy, Users, Star, ChevronRight,
  RotateCcw, type LucideIcon,
} from 'lucide-react';
import { getSession } from '@/lib/auth';
import { useAllFollowedTeams, useAllFollowedTournaments, useAllFollowedOrgs } from '@/lib/follow';
import { useFollowFeed } from '@/lib/hooks/useFollowFeed';
import { useDeviceEntityFollows } from '@/lib/hooks/useDeviceEntityFollows';
import { fireConsumerEvent } from '@/lib/consumer-events-client';
import {
  rollupFollowFeedByTournament,
  mergeWholeEventIntoRollup,
  type ConsumerHomePayload,
  type TournamentFollowCard,
  type OrgFollowCard,
} from '@/lib/home-following';
import type { UserAccessContext, UserAccessContextKind, LapsedWorkspace } from '@/lib/user-contexts';
import { WORKSPACE_KIND_LABEL } from '@/lib/workspace-labels';
import { WAITING_WORKSPACE, START_DOOR_PATH, type StartDoor } from '@/lib/start-door';
import { teamColor, teamInitials } from '@/lib/team-color';
import PendingInvitationsCard from '@/components/home/PendingInvitationsCard';
import PageNotice from '@/components/shared/PageNotice';
import styles from './HomePersonalization.module.css';

const KIND_ICON: Record<UserAccessContextKind, LucideIcon> = {
  organization: Building2,
  tournament_official: ClipboardCheck,
  coaches_basic: Trophy,
  coaches_premium: Users,
  house_league_coach: Users,
  camp_instructor: ClipboardCheck,
  fan: Star,
};
// One shared kind→label vocabulary with the Workspaces popover doors (lib/workspace-labels)
// — Home's cards and the popover can never disagree on what a place is called.
const KIND_LABEL = WORKSPACE_KIND_LABEL;
const KIND_ACCENT: Partial<Record<UserAccessContextKind, 'blue' | 'amber' | 'olive'>> = {
  organization: 'blue',
  tournament_official: 'amber',
};

const EMPTY_FOLLOWING = { current: [] as TournamentFollowCard[], past: [] as TournamentFollowCard[] };

/**
 * Home personalization (Unified Home, Phase 1) — the account-specific sections that sit
 * between the search bar and the Browse directory: what's-new intro, pending invitations,
 * Workspaces, lapsed "reactivate" cards, and the tournament-first Following section.
 *
 * Client-fetched from /api/consumer/home so the /discover SSR shell never carries per-user
 * data into cacheable HTML (FP-2 pattern). Signed-out visitors get an empty payload and this
 * component falls back to the DEVICE's local follows (localStorage) resolved client-side —
 * the same source the Following tab uses when signed out.
 */
export default function HomePersonalization() {
  const [payload, setPayload] = useState<ConsumerHomePayload | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const t0 = Date.now();
    // Anonymous visitors never hit the network for identity (Nav Unification Stage A):
    // getSession is a LOCAL cookie read, and the server only ever answered signed-out
    // callers with the EMPTY payload anyway — so they now skip /api/consumer/home entirely
    // and fall straight through to the device-follows path (payload stays null; every
    // accessor below already defaults). Deliberately NOT useClientSignedIn: this surface
    // needs the third state that hook can't express — "resolved, and anonymous" — to flip
    // `loaded` for the device-follows fallback without a network round-trip.
    (async () => {
      try {
        const session = await getSession();
        if (cancelled) return;
        if (!session?.user) {
          setLoaded(true);
          // §6 metrics — the signed-out home_ready still fires (it doubles as the bounce
          // baseline); `ms` now measures local session resolution, not a wasted round-trip.
          fireConsumerEvent('home_ready', {
            signedIn: false, workspaces: 0, follows: 0, invites: 0, ms: Date.now() - t0,
          });
          return;
        }
        const res = await fetch('/api/consumer/home');
        const data: ConsumerHomePayload | null = res.ok ? await res.json() : null;
        if (cancelled) return;
        setPayload(data);
        setLoaded(true);
        // Fire only on a REAL resolved payload: a non-OK response yields data=null and must
        // NOT be recorded as a "ready" (that would pollute the baseline with load failures).
        if (data) {
          fireConsumerEvent('home_ready', {
            signedIn: data.signedIn ?? false,
            workspaces: data.workspaces?.length ?? 0,
            follows: data.followCount ?? 0,
            invites: data.pendingInvites?.length ?? 0,
            ms: Date.now() - t0,
          });
        }
      } catch {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const reread = useCallback(async () => {
    const home = await fetch('/api/consumer/home');
    if (home.ok) setPayload(await home.json());
  }, []);
  const { busyOrg, hideError, setWorkspaceHidden } = useHideWorkspace(reread);

  const signedIn = payload?.signedIn ?? false;
  const useDevice = loaded && !signedIn;

  // Signed-out: resolve the device's local follows into the same live feed, then roll them
  // up tournament-first exactly like the server does for signed-in accounts.
  const { teams: deviceTeams } = useAllFollowedTeams();
  const { tournaments: deviceTournaments } = useAllFollowedTournaments();
  const { orgs: deviceOrgs } = useAllFollowedOrgs();
  const deviceFeed = useFollowFeed({
    teams: useDevice
      ? deviceTeams.map(t => ({ teamId: t.id, teamName: t.name, orgSlug: t.orgSlug, tournamentSlug: t.tournamentSlug }))
      : [],
  });
  const deviceTeamRollup = useDevice ? rollupFollowFeedByTournament(deviceFeed.entries) : EMPTY_FOLLOWING;

  // Signed-out whole-event + org follows, resolved to cards via a shared hook (same POST + guards
  // the All-following page uses). Merge whole-event cards into the team rollup with the shared F6
  // rule (team follow wins), matching the server's signed-in merge exactly.
  const deviceEntities = useDeviceEntityFollows(deviceTournaments, deviceOrgs, useDevice);
  const deviceFollowing = useDevice
    ? mergeWholeEventIntoRollup(deviceTeamRollup, deviceEntities.wholeEvent)
    : EMPTY_FOLLOWING;

  const following = signedIn ? (payload?.following ?? EMPTY_FOLLOWING) : deviceFollowing;
  const hasFollowing = following.current.length > 0 || following.past.length > 0;

  const organizations = signedIn ? (payload?.organizations ?? []) : deviceEntities.organizations;

  const workspaces = signedIn ? (payload?.workspaces ?? []) : [];
  const lapsed = signedIn ? (payload?.lapsed ?? []) : [];
  const hiddenWorkspaces = signedIn ? (payload?.hiddenWorkspaces ?? []) : [];
  const invites = signedIn ? (payload?.pendingInvites ?? []) : [];
  const coachInvites = signedIn ? (payload?.coachInvites ?? []) : [];
  const campInvites = signedIn ? (payload?.campInvites ?? []) : [];

  // Honest follow count (server-provided for accounts, device list otherwise) — independent of feed
  // enrichment. A followed team whose tournament went unpublished drops out of `following` but must
  // NOT flip Home to "Nothing here yet": show a quiet "game info unavailable" line instead.
  const followCount = signedIn ? (payload?.followCount ?? 0) : (deviceTeams.length + deviceTournaments.length);
  const feedSettled = signedIn ? loaded : (useDevice && !deviceFeed.loading);
  const followsButEmpty = followCount > 0 && !hasFollowing && feedSettled;

  // Account-First Sign-up (A4, revised 2026-10-19): the workspace an account came to start, waiting for its name.
  const waiting = signedIn ? (payload?.waitingWorkspace ?? null) : null;

  // A waiting workspace is a workspace, so Home is not empty while it shows.
  const signedInEmpty =
    loaded && signedIn && !waiting &&
    invites.length === 0 && coachInvites.length === 0 && campInvites.length === 0 && workspaces.length === 0 && lapsed.length === 0 &&
    followCount === 0 && organizations.length === 0;

  return (
    <div className={styles.wrap}>
      {/* Loading placeholder for the account sections (Browse below is already painted). */}
      {!loaded && <div className={styles.skeleton} aria-hidden />}

      {(invites.length > 0 || coachInvites.length > 0 || campInvites.length > 0) && <PendingInvitationsCard invitations={invites} coachInvitations={coachInvites} campInvitations={campInvites} />}

      {(workspaces.length > 0 || waiting) && (
        // The waiting card does not show inside the store app (below), so neither does a heading left over it alone.
        <section className={styles.section} data-store-hidden={workspaces.length === 0 ? '' : undefined}>
          <div className={styles.sectionHead}>
            <p className={styles.kicker}>Workspaces</p>
          </div>
          <div className={styles.cardList}>
            {workspaces.map(ws => ws.paused && ws.orgId ? (
              <div key={ws.id} className={styles.pausedItem}>
                <WorkspaceCard ctx={ws} />
                <HideRow name={ws.title} busy={busyOrg === ws.orgId} onHide={() => setWorkspaceHidden(ws.orgId!, true)} />
              </div>
            ) : <WorkspaceCard key={ws.id} ctx={ws} />)}
            {waiting && <WaitingWorkspaceCard door={waiting.door} />}
          </div>
        </section>
      )}

      {lapsed.length > 0 && (
        <section className={styles.section}>
          <div className={styles.cardList}>
            {lapsed.map(l => (
              <div key={l.orgId} className={styles.pausedItem}>
                <LapsedCard workspace={l} />
                <HideRow name={l.orgName} busy={busyOrg === l.orgId} onHide={() => setWorkspaceHidden(l.orgId, true)} />
              </div>
            ))}
          </div>
        </section>
      )}

      {(hasFollowing || followsButEmpty) && (
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <p className={styles.kicker}>Following · Tournaments</p>
            <Link href="/following" className={styles.headLink}>
              All following <ChevronRight size={11} strokeWidth={2.4} aria-hidden />
            </Link>
          </div>
          {hasFollowing ? (
            <>
              {following.current.length > 0 ? (
                <div className={styles.cardList}>
                  {following.current.map(card => <FollowCard key={card.key} card={card} />)}
                </div>
              ) : (
                // Everything followed is over (owner 2026-12-18): one quiet line, never an empty list under the heading.
                <p className={styles.quietEmpty}>Nothing you follow is on right now.</p>
              )}
              <PastFollows cards={following.past} />
            </>
          ) : (
            // Follows exist but every card's game info dropped out — never mislabel as "nothing yet".
            <p className={styles.quietEmpty}>
              Game info for your followed teams isn&rsquo;t available right now — try again shortly.
            </p>
          )}
        </section>
      )}

      {organizations.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <p className={styles.kicker}>Following · Organizations</p>
          </div>
          <div className={styles.cardList}>
            {organizations.map(org => <OrgCard key={org.key} card={org} />)}
          </div>
        </section>
      )}

      {signedInEmpty && (
        <>
          <p className={styles.quietEmpty}>
            Nothing here yet — follow a team, tournament, or organization and it&rsquo;ll show up here.
          </p>
          {/* The fan's way to start something (The first look Ask 9, F18, 2026-10-19): one quiet line, no card, no
              button. Never beside a waiting workspace — that card keeps its own door. */}
          {/* Not inside the store app (lib/app-shell.ts; plan §8.3): the start page sells plans. */}
          <Link href="/start" className={styles.startLine} data-store-hidden="">Want to run your own? Start a team or a tournament</Link>
        </>
      )}

      <HiddenWorkspaces rows={hiddenWorkspaces} busyOrg={busyOrg} setHidden={setWorkspaceHidden} where="on Home " />
      {hideError && <PageNotice notice={{ tone: 'bad', text: hideError }} inline />}
    </div>
  );
}

/** Hide / Show a paused workspace (migration 456), for Home and Today. HIDE, NOT LEAVE: it changes only this person's own
 *  screens. The screen then re-reads (`reread`) so what shows is what the server says, never a guess. */
export function useHideWorkspace(reread: () => Promise<void>) {
  const [busyOrg, setBusyOrg] = useState<string | null>(null);
  const [hideError, setHideError] = useState<string | null>(null);
  async function setWorkspaceHidden(orgId: string, hidden: boolean) {
    setBusyOrg(orgId);
    setHideError(null);
    try {
      const res = await fetch('/api/consumer/hidden-workspaces', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId, hidden }),
      });
      if (!res.ok) throw new Error(String(res.status));
      await reread();
      fireConsumerEvent('home_card_tapped', { kind: hidden ? 'workspace_hide' : 'workspace_show' });
    } catch {
      setHideError(hidden ? 'Couldn’t hide that just now. Try again.' : 'Couldn’t show that just now. Try again.');
    } finally {
      setBusyOrg(null);
    }
  }
  return { busyOrg, hideError, setWorkspaceHidden };
}

interface HideControls {
  busyOrg: string | null;
  setHidden: (orgId: string, hidden: boolean) => void;
}

/** Followed events that are over, closed by default. */
export function PastFollows({ cards }: { cards: TournamentFollowCard[] }) {
  if (cards.length === 0) return null;
  return (
    <details className={styles.pastGroup}>
      <summary className={styles.pastSummary}>Past events ({cards.length})</summary>
      <div className={styles.pastList}>
        {cards.map(card => <FollowCard key={card.key} card={card} past />)}
      </div>
    </details>
  );
}

/** Paused workspaces this person hid: the quietest thing on the screen, closed by default, at the very bottom. A Show
 *  puts the card back. If the club comes back, the card returns by itself and this row disappears. `where` names the
 *  screen in the Show button's spoken label. */
export function HiddenWorkspaces({ rows, busyOrg, setHidden, where = '' }: HideControls & { rows: { orgId: string; orgName: string }[]; where?: string }) {
  if (rows.length === 0) return null;
  return (
    <details className={styles.pastGroup}>
      <summary className={styles.pastSummary}>Hidden workspaces ({rows.length})</summary>
      <div className={styles.pastList}>
        {rows.map(h => (
          <div key={h.orgId} className={styles.hiddenRow}>
            <span className={styles.hiddenName}>{h.orgName}</span>
            <button
              type="button"
              className={styles.hideBtn}
              disabled={busyOrg === h.orgId}
              aria-label={`Show ${h.orgName} ${where}again`}
              onClick={() => setHidden(h.orgId, false)}
            >
              Show
            </button>
          </div>
        ))}
      </div>
    </details>
  );
}

/** A workspace whose subscription lapsed: an explicit Reactivate card, never a silent omission. Home and Today both draw it. */
export function LapsedCard({ workspace: l }: { workspace: LapsedWorkspace }) {
  return (
    <Link
      href={l.destination}
      className={styles.lapsedCard}
      onClick={() => fireConsumerEvent('home_card_tapped', { kind: 'lapsed' })}
    >
      <span className={styles.lapsedIcon} aria-hidden><RotateCcw size={18} strokeWidth={1.9} /></span>
      <span style={{ minWidth: 0 }}>
        <span className={styles.lapsedTitle} style={{ display: 'block' }}>{l.orgName}</span>
        <span className={styles.lapsedMeta}>{l.planLabel} · Subscription lapsed</span>
      </span>
      <span className={styles.lapsedCta} data-store-hidden="">Reactivate →</span>
    </Link>
  );
}

/** The one quiet control under a paused card: it hides that workspace from THIS person's Home only. */
export function HideRow({ name, busy, onHide }: { name: string; busy: boolean; onHide: () => void }) {
  return (
    <div className={styles.hideRow}>
      <button
        type="button"
        className={styles.hideBtn}
        disabled={busy}
        aria-label={`Hide ${name}`}
        title="Only hides it for you. Nothing changes for the club."
        onClick={onHide}
      >
        Hide
      </button>
    </div>
  );
}

/**
 * A workspace waiting for its name (A4 revised 2026-10-19, hub v7): the card its team, league or organization will
 * become, after the workspaces in use — that family's label, icon and accent, an amber "Not named yet", and the one
 * step left in the meta line's place. It stays until the thing is made; there is nothing to dismiss. Nothing is made
 * until that step's Create (V1), so it is drawn from what the account came to start, never from a nameless row.
 */
export function WaitingWorkspaceCard({ door }: { door: StartDoor }) {
  const card = WAITING_WORKSPACE[door];
  const Icon = KIND_ICON[card.kind];
  return (
    <Link
      href={START_DOOR_PATH[door]}
      className={styles.wsCard}
      // The waiting workspace is made through a start door, which sells a plan: a club or coach finishes it on the web,
      // so the card does not show inside the store app (lib/app-shell.ts; owner 2026-12-12).
      data-store-hidden=""
      onClick={() => fireConsumerEvent('home_card_tapped', { kind: 'start', door })}
    >
      <span className={styles.wsIcon} data-accent={KIND_ACCENT[card.kind]} aria-hidden>
        <Icon size={19} strokeWidth={1.8} />
      </span>
      <span className={styles.wsInfo}>
        <span className={styles.wsTop}>
          <span className={styles.wsKind}>{KIND_LABEL[card.kind]}</span>
          <span className={styles.wsBadge} data-accent="amber">{card.badge}</span>
        </span>
        <span className={styles.wsTitle}>{card.title}</span>
        <span className={styles.wsAction}>{card.action}</span>
      </span>
      <ChevronRight size={16} strokeWidth={2.2} className={styles.wsChevron} aria-hidden />
    </Link>
  );
}

export function WorkspaceCard({ ctx }: { ctx: UserAccessContext }) {
  const Icon = KIND_ICON[ctx.kind];
  const accent = KIND_ACCENT[ctx.kind];
  // A paused card is a plain card, not a door: the page it opened held only "your teams are kept" and who to ask, and both
  // are on the card now. The club's OWNER keeps the link — their wall carries a real action ("See plans").
  const plain = !!ctx.paused && !ctx.pausedFor?.viewerIsOwner;
  // The meta line never repeats the top line (owner 2026-12-18): a club coach's card read "Coaches Portal · Coach" twice,
  // once as kind + badge and again as subtitle + detail. A word the top line already says is dropped; a real fact (a team's
  // name, "2 team assignments", the paused note) stays. Nothing left = no meta line.
  const kindLabel = KIND_LABEL[ctx.kind];
  const subtitle = ctx.subtitle && ctx.subtitle !== kindLabel && ctx.subtitle !== ctx.badgeLabel ? ctx.subtitle : '';
  const detail = ctx.detail && ctx.detail !== kindLabel && ctx.detail !== ctx.badgeLabel ? ctx.detail : '';
  const body = (
    <>
      <span className={styles.wsIcon} data-accent={accent} aria-hidden>
        <Icon size={19} strokeWidth={1.8} />
      </span>
      <span className={styles.wsInfo}>
        <span className={styles.wsTop}>
          <span className={styles.wsKind}>{kindLabel}</span>
          <span className={styles.wsBadge} data-accent={accent}>{ctx.badgeLabel}</span>
        </span>
        <span className={styles.wsTitle}>{ctx.title}</span>
        {(subtitle || detail) && (
          <span className={styles.wsMeta}>
            {subtitle && <span>{subtitle}</span>}
            {detail && <span className={ctx.paused ? styles.wsMetaPaused : undefined}>{detail}</span>}
          </span>
        )}
        {plain && (
          <span className={styles.wsPausedNote}>
            Your teams and records are kept.{' '}
            {ctx.pausedFor?.ownerName ? `Ask ${ctx.pausedFor.ownerName} about the plan.` : 'Ask your club’s owner about the plan.'}
          </span>
        )}
      </span>
    </>
  );
  if (plain) {
    return <div className={styles.wsCard} data-paused="true" data-plain="true">{body}</div>;
  }
  return (
    <Link
      href={ctx.destination}
      className={styles.wsCard}
      data-paused={ctx.paused ? 'true' : undefined}
      onClick={() => fireConsumerEvent('home_card_tapped', { kind: 'workspace', context: ctx.kind })}
    >
      {body}
      <ChevronRight size={16} strokeWidth={2.2} className={styles.wsChevron} aria-hidden />
    </Link>
  );
}

export function FollowCard({ card, past }: { card: TournamentFollowCard; past?: boolean }) {
  // Whole-event follows (F2) carry no team line — a fan following the event, not a roster.
  const teamLine = card.teamNames.length === 0
    ? null
    : card.teamNames.length === 1
      ? `Your team · ${card.teamNames[0]}`
      : `Your teams · ${card.teamNames.join(', ')}`;
  return (
    <Link
      href={card.href}
      className={`${styles.followCard} ${past ? styles.followCardPast : ''}`}
      onClick={() => fireConsumerEvent('home_card_tapped', { kind: 'following', past: !!past })}
    >
      <span className={styles.followLogo} style={{ background: teamColor(card.tournamentName, 55, 42) }} aria-hidden>
        {teamInitials(card.tournamentName)}
      </span>
      <span className={styles.followBody}>
        <span className={styles.followName}>{card.tournamentName}</span>
        {teamLine && <span className={styles.followTeam}>{teamLine}</span>}
        <span className={`${styles.followStatus} ${card.status.live ? styles.followStatusLive : ''}`}>
          {card.status.live && <span className={styles.followLiveDot} aria-hidden />}
          {card.status.text}
        </span>
      </span>
      <Star size={14} strokeWidth={2} fill="currentColor" className={styles.followStar} aria-label="Following" />
    </Link>
  );
}

export function OrgCard({ card }: { card: OrgFollowCard }) {
  return (
    <Link
      href={card.href}
      className={styles.followCard}
      onClick={() => fireConsumerEvent('home_card_tapped', { kind: 'organization' })}
    >
      <span className={styles.orgLogo} style={{ background: teamColor(card.orgName, 55, 42) }} aria-hidden>
        {card.logoUrl
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={card.logoUrl} alt="" className={styles.orgLogoImg} />
          : teamInitials(card.orgName)}
      </span>
      <span className={styles.followBody}>
        <span className={styles.followName}>{card.orgName}</span>
        <span className={`${styles.followStatus} ${card.context.live ? styles.followStatusLive : ''} ${card.context.offSeason ? styles.followStatusQuiet : ''}`}>
          {card.context.live && <span className={styles.followLiveDot} aria-hidden />}
          {card.context.text}
        </span>
      </span>
      <Star size={14} strokeWidth={2} fill="currentColor" className={styles.followStar} aria-label="Following" />
    </Link>
  );
}
