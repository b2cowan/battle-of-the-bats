/**
 * lib/fan-notify.ts — Server-only fan push fan-out
 *
 * Sends a Web Push to fans following the teams involved when a score is posted
 * (and for the playoff/champions/announcement moments). Two recipient sources:
 *
 *  - ACCOUNT (primary, Slice 3 — Business Decisions Log 2026-07-14): signed-in
 *    fans via fan_follows → fan_alert_prefs (absent row = opted in) →
 *    push_subscriptions (mig 101, user-keyed device endpoints).
 *  - ANONYMOUS (legacy): fan_push_subscriptions (mig 107). Closed to NEW opt-ins
 *    at Slice 3 — existing rows keep receiving until they expire naturally.
 *
 * Parallel to lib/notify.ts (staff/org-scoped). Gated to Tournament Plus+ via the
 * `fan_score_alerts` plan feature. Never throws, so it can't break score
 * submission; callers AWAIT it (Amplify has no waitUntil — an un-awaited send is
 * frozen when the reply returns), and `sendToTargets` sends to several devices at
 * once (lib/fan-push-dispatch.ts) so waiting stays quick.
 *
 * Triggered from lib/tournament-scoring-service.ts::submitTournamentScore() so it
 * covers the scorekeeper, official, and admin score paths in one place.
 */
import { supabaseAdmin } from './supabase-admin';
import { isDivisionPublishedById } from './public-games';
import { effectiveOrgFactsForId } from './entitlement-grants';
import { sendWebPush } from './web-push';
import { isNativePushConfigured, sendNativePush } from './native-push';
import { nativeTargetsForUsers } from './native-push-send';
import { dispatchFanPush } from './fan-push-dispatch';
import { hasPlanFeature } from './plan-features';
import { filterUsersWithCategoryOn } from './fan-alert-prefs';
import { filterUnpausedUsers } from './notification-pause';
import { captureError } from './observability';
import { isPreviewOrgId } from './preview-org-server';
import { PLAYOFFS_SET_WORDS } from './schedule-words';
import { saveFollowerAlerts } from './follower-inbox';
import type { FollowerAlertMessage } from './follower-inbox-plan';
import { teamCoachBellReaders } from './team-coach-notices';
import { tournamentNoticeUserIds } from './notify-recipients';
import type { GameStatus } from './types';

interface FanPushTarget {
  id: string;
  endpoint: string;
  keys_p256dh: string;
  keys_auth: string;
  /** Which table the row lives in — drives last_used_at refresh + dead-endpoint cleanup. `native_push_devices` is the
   *  store app's phone (mig 649): `endpoint` holds its Firebase token and the web keys are empty. */
  table: 'fan_push_subscriptions' | 'push_subscriptions' | 'native_push_devices';
}

interface FanPushPayload {
  title: string;
  body: string;
  link: string;
  icon?: string;
}

/** Legacy anonymous subscriptions for a tournament (existing opt-ins only — the
 *  subscribe UI no longer creates new rows as of Slice 3). */
async function anonymousTargets(
  tournamentId: string,
  category: 'notify_scores' | 'notify_messages',
  teamIds?: string[],
): Promise<FanPushTarget[]> {
  let query = supabaseAdmin
    .from('fan_push_subscriptions')
    .select('id, endpoint, keys_p256dh, keys_auth')
    .eq('tournament_id', tournamentId)
    .eq(category, true);
  if (teamIds && teamIds.length > 0) query = query.in('team_id', teamIds);
  const { data } = await query;
  return (data ?? []).map(s => ({ ...s, table: 'fan_push_subscriptions' as const }));
}

interface AccountTargetsResult {
  targets: FanPushTarget[];
  /** The signed-in followers this alert is for (not paused, the category on), devices or not: each gets a kept copy in
   *  their Inbox (lib/follower-inbox.ts, One app R1 Session 2), whether or not they turned phone alerts on. */
  recipients: string[];
  /** Device endpoints of followers whose account pause is ON. These must ALSO be stripped
   *  from the legacy anonymous list: a device can hold both an anonymous and an account row
   *  on the SAME endpoint, and a paused account drops out of `targets`, so the anonymous copy
   *  would otherwise leak the push (the exact overlap the endpoint dedup can't catch once the
   *  account row is gone). */
  pausedEndpoints: Set<string>;
}

/** Account-routed recipients: users following any of these teams, with the given
 *  alert category on (missing prefs row = on), fanned out to every device endpoint they've
 *  registered (push_subscriptions is user-keyed). Also returns the paused followers' endpoints
 *  so mergedTargets can strip them from the anonymous path. */
async function accountTargetsForTeams(
  teamIds: string[],
  category: 'game_alerts' | 'event_news',
): Promise<AccountTargetsResult> {
  const empty: AccountTargetsResult = { targets: [], recipients: [], pausedEndpoints: new Set() };
  if (teamIds.length === 0) return empty;
  const { data: follows } = await supabaseAdmin
    .from('fan_follows')
    .select('user_id')
    .eq('entity_type', 'team')
    .in('entity_id', teamIds);
  const userIds = Array.from(new Set((follows ?? []).map(f => f.user_id)));
  if (userIds.length === 0) return empty;

  // Account-level master pause. Fail-open: a lookup error (incl. the table not yet existing)
  // must not black out fan push — treat everyone as un-paused and carry on.
  let unpaused: Set<string>;
  try {
    unpaused = new Set(await filterUnpausedUsers(userIds));
  } catch (err) {
    console.error('[fan-notify] pause lookup failed; not filtering (fail-open):', err);
    unpaused = new Set(userIds);
  }
  const pausedIds = userIds.filter(id => !unpaused.has(id));

  // Paused followers' device endpoints — stripped from BOTH lists (account below, anonymous
  // in mergedTargets). Regardless of category: a paused user gets nothing here.
  let pausedEndpoints = new Set<string>();
  if (pausedIds.length > 0) {
    const { data: pausedSubs } = await supabaseAdmin
      .from('push_subscriptions')
      .select('endpoint')
      .in('user_id', pausedIds);
    pausedEndpoints = new Set((pausedSubs ?? []).map(s => s.endpoint));
  }

  // Account targets: un-paused followers with the category on.
  const optedIn = (await filterUsersWithCategoryOn(userIds, category)).filter(id => unpaused.has(id));
  if (optedIn.length === 0) return { targets: [], recipients: [], pausedEndpoints };

  // Web rows and phone rows of the same people, fetched together. A person with both is sent both (no guessing they are
  // one phone: a phone's token can never equal a browser endpoint, so the endpoint dedupe leaves both).
  const [{ data: subs }, phones] = await Promise.all([
    supabaseAdmin.from('push_subscriptions').select('id, endpoint, keys_p256dh, keys_auth').in('user_id', optedIn),
    nativeTargetsForUsers(optedIn),
  ]);
  return {
    targets: [
      ...(subs ?? []).map(s => ({ ...s, table: 'push_subscriptions' as const })),
      ...phones.map(p => ({ id: p.id, endpoint: p.endpoint, keys_p256dh: '', keys_auth: '', table: 'native_push_devices' as const })),
    ],
    recipients: optedIn,
    pausedEndpoints,
  };
}

/** Tournament-wide moments (playoffs/champions/announcements) reach the followers
 *  of EVERY team in the tournament. */
async function accountTargetsForTournament(
  tournamentId: string,
  category: 'game_alerts' | 'event_news',
): Promise<AccountTargetsResult> {
  const { data: teams } = await supabaseAdmin
    .from('teams')
    .select('id')
    .eq('tournament_id', tournamentId);
  return accountTargetsForTeams((teams ?? []).map(t => t.id), category);
}

/**
 * The merged recipient list every dispatcher wants: account-routed targets plus
 * any surviving legacy anonymous subscriptions, fetched in parallel (independent
 * tables — this runs on the score-submission hot path). `teamIds` scopes the
 * per-game paths; tournament-wide moments omit it. Account category maps to the
 * legacy column: game_alerts ↔ notify_scores, event_news ↔ notify_messages.
 */
async function mergedTargets(
  tournamentId: string,
  category: 'game_alerts' | 'event_news',
  teamIds?: string[],
): Promise<FanAudience> {
  const [account, anonymous] = await Promise.all([
    teamIds
      ? accountTargetsForTeams(teamIds, category)
      : accountTargetsForTournament(tournamentId, category),
    anonymousTargets(tournamentId, category === 'game_alerts' ? 'notify_scores' : 'notify_messages', teamIds),
  ]);
  // Strip any anonymous row whose endpoint belongs to a paused account — otherwise a device
  // holding both an anonymous and an account subscription would leak the push once the paused
  // account row drops out (the account-side dedup can't fire when there's no account row left).
  const anon = account.pausedEndpoints.size > 0
    ? anonymous.filter(a => !account.pausedEndpoints.has(a.endpoint))
    : anonymous;
  // Account first — on a shared endpoint, dedupe keeps the account row.
  return { targets: [...account.targets, ...anon], recipients: account.recipients };
}

/**
 * Send one payload to a merged target list (lib/fan-push-dispatch.ts): dedupe by endpoint (account wins by list
 * order), FAN_PUSH_CONCURRENCY devices at once, refresh last_used_at on success, delete dead endpoints (410/404) from
 * their own table. Never throws. Returns { sent, failed } — failed counts unexpected errors only, never routine
 * dead-endpoint cleanup.
 */
function sendToTargets(
  targets: FanPushTarget[],
  payload: FanPushPayload,
  label: string,
): Promise<{ sent: number; failed: number }> {
  // Phones are sent only when the sending key is set (no key = a state, not an error, and no false "used" stamp).
  const sendable = isNativePushConfigured() ? targets : targets.filter(t => t.table !== 'native_push_devices');
  // Counts only, never an address: when a phone is missed this is the one line that says why (no phone found, or no key).
  const phones = targets.filter(t => t.table === 'native_push_devices').length;
  console.info(`[fan-notify] ${label}: ${targets.length} target(s), ${phones} phone(s), ${sendable.length} to send (fewer than found = the sending key is missing)`);
  return dispatchFanPush(sendable, {
    send: sub => sub.table === 'native_push_devices'
      ? sendNativePush(sub.endpoint, { title: payload.title, body: payload.body, link: payload.link, channel: label === 'schedule-change' || label === 'announcement' ? 'team_club' : 'scores' })
      : sendWebPush(
          { endpoint: sub.endpoint, keys: { p256dh: sub.keys_p256dh, auth: sub.keys_auth } },
          payload,
        ),
    markUsed: async sub => {
      await supabaseAdmin
        .from(sub.table)
        .update({ last_used_at: new Date().toISOString() })
        .eq('id', sub.id);
    },
    // Expired/revoked subscription — dead for every message; routine cleanup, not a failure. push_subscriptions is
    // shared with staff notifications, but a dead endpoint is dead for that pipeline too.
    removeDead: async sub => {
      await supabaseAdmin.from(sub.table).delete().eq(sub.table === 'native_push_devices' ? 'registration_token' : 'endpoint', sub.endpoint);
    },
    // Log AND record to observability — fan push is best-effort so we never rethrow, but a persistent failure (e.g. a
    // VAPID mismatch) must be visible on the error dashboard, same as the staff pipeline (lib/notify).
    reportFailure: async (sub, err, code) => {
      console.error(`[fan-notify] ${label} push send failed for a ${sub.table} row`, err); // never the address (a phone's token is a device id)
      await captureError(err, {
        route: 'lib/fan-notify (push dispatch)',
        severity: 'warning',
        title: 'Fan web push send failed',
        statusCode: code,
        requestContext: { dispatcher: label, table: sub.table },
      });
    },
  });
}

/** Who one alert reaches: device targets to push, and the signed-in followers who also get a kept copy. */
type FanAudience = { targets: FanPushTarget[]; recipients: string[] };

/**
 * Send to the devices AND keep each signed-in follower's copy in their Inbox (One app R1 Session 2), together: the same
 * people, the same gates, the SAME WORDS (the copy is built from the payload, /legal MUST 3). Both awaited, neither throws.
 * `bellHearers` names the people who hear the same message in a bell the Inbox already lists — they get no copy; their
 * push is unchanged. It is read only when someone is to get a copy.
 */
async function sendAndKeep(
  ctx: { tournament: { id: string; org_id: string } },
  audience: FanAudience,
  payload: FanPushPayload,
  label: string,
  kept: Pick<FollowerAlertMessage, 'kind' | 'gameId' | 'announcementId'>,
  bellHearers?: () => Promise<Iterable<string>>,
): Promise<{ sent: number; failed: number }> {
  const keep = async () => {
    let hearers: Iterable<string> = [];
    try {
      if (bellHearers) hearers = await bellHearers();
    } catch (err) {
      // Fail toward a copy: a missed exclusion lists a message twice; a wrong one would lose it.
      console.error(`[fan-notify] ${label}: bell hearers read failed; nobody excluded:`, err);
    }
    return saveFollowerAlerts(
      audience.recipients,
      { ...kept, orgId: ctx.tournament.org_id, tournamentId: ctx.tournament.id, title: payload.title, body: payload.body, link: payload.link },
      hearers,
    );
  };
  const [result] = await Promise.all([
    audience.targets.length > 0 ? sendToTargets(audience.targets, payload, label) : Promise.resolve({ sent: 0, failed: 0 }),
    audience.recipients.length > 0 ? keep() : Promise.resolve(0),
  ]);
  return result;
}

/** Nobody to send to and nobody to keep a copy for. */
const nobody = (a: FanAudience) => a.targets.length === 0 && a.recipients.length === 0;

/** Tournament + org context shared by every dispatcher; null on any gate miss. */
async function fanPushContext(tournamentId: string): Promise<{
  tournament: { id: string; slug: string; name: string; logo_url: string | null; org_id: string };
  org: { slug: string; logo_url: string | null };
  icon?: string;
} | null> {
  const { data: tournament } = await supabaseAdmin
    .from('tournaments')
    .select('id, slug, name, org_id, logo_url')
    .eq('id', tournamentId)
    .maybeSingle();
  if (!tournament) return null;

  const { data: org } = await supabaseAdmin
    .from('organizations')
    .select('slug, logo_url')
    .eq('id', tournament.org_id)
    .maybeSingle();
  if (!org) return null;

  // Preview-club outbound silence. Every fan dispatcher funnels through this one context builder, and
  // it already returns null on any gate miss — so refusing here silences the whole anonymous-fan
  // push pipeline for a preview club in one place: its live game is in front of a prospect, not a fan.
  // FAIL-CLOSED — an unresolvable allow-list means no push.
  try {
    if (await isPreviewOrgId(tournament.org_id as string)) return null;
  } catch {
    return null;
  }

  // Plan gate — the signature halo feature is Tournament Plus+.
  const facts = await effectiveOrgFactsForId(tournament.org_id as string);
  if (!facts || !hasPlanFeature(facts.planId, 'fan_score_alerts')) return null;

  // Brand the notification with the event/org logo when present (J6-051). Only an
  // absolute http(s) URL (an uploaded logo on Supabase storage) is usable: the SW
  // shows this outside any page context, so a root-relative stock-logo path (e.g.
  // "/stock-logos/x.svg") wouldn't resolve and an SVG won't render in OS
  // notifications anyway — those fall back to the platform icon.
  const rawIcon = tournament.logo_url || org.logo_url;
  const icon = rawIcon && /^https?:\/\//i.test(rawIcon) ? rawIcon : undefined;

  return { tournament, org, icon };
}

export async function notifyFansForGame(gameId: string, status: GameStatus): Promise<void> {
  // Only score-posting transitions are interesting to fans.
  if (status !== 'submitted' && status !== 'completed') return;

  try {
    // 1. The game (teams + scores + stage).
    const { data: game } = await supabaseAdmin
      .from('games')
      .select('home_team_id, away_team_id, home_score, away_score, is_playoff, bracket_code, tournament_id, division_id, score_submission_source')
      .eq('id', gameId)
      .maybeSingle();
    if (!game || game.home_score == null || game.away_score == null) return;
    // A pending forfeit lands as 'submitted' with the forfeit sentinel score (e.g.
    // 1–0). Don't push it as a real "Score update: 1–0" — it would read as a played
    // game (J6-049 review). The terminal forfeit transition is already suppressed
    // upstream (notifyFansForGame is only called with 'submitted'/'completed').
    if (game.score_submission_source === 'forfeit') return;
    // A score from a schedule the organizer has not published reaches no one (Stage 0 · D1, lib/public-games.ts).
    if (!(await isDivisionPublishedById(game.division_id))) return;

    // 2. Tournament + org + plan gate.
    const ctx = await fanPushContext(game.tournament_id);
    if (!ctx) return;

    // 3. Everyone following either team in this game — account path merged with
    //    any surviving legacy anonymous subscriptions.
    const teamIds = [game.home_team_id, game.away_team_id].filter(Boolean) as string[];
    if (teamIds.length === 0) return;

    const audience = await mergedTargets(ctx.tournament.id, 'game_alerts', teamIds);
    if (nobody(audience)) return;

    // 4. Build the payload.
    const { data: teams } = await supabaseAdmin
      .from('teams')
      .select('id, name')
      .in('id', teamIds);
    const nameOf = (id: string | null) => (id ? teams?.find(t => t.id === id)?.name ?? 'TBD' : 'TBD');
    const scoreline = `${nameOf(game.away_team_id)} ${game.away_score}–${nameOf(game.home_team_id)} ${game.home_score}`;

    const title = status === 'completed' ? `Final: ${scoreline}` : `Score update: ${scoreline}`;
    const stage = game.is_playoff ? (game.bracket_code || 'Playoff') : '';
    const body = stage ? `${ctx.tournament.name} · ${stage}` : ctx.tournament.name;
    const link = `/${ctx.org.slug}/${ctx.tournament.slug}/schedule/${gameId}`;

    // One kept row per game: a newer score replaces it (lib/follower-inbox-plan.ts).
    await sendAndKeep(ctx, audience, { title, body, link, icon: ctx.icon }, 'game', { kind: 'score', gameId });
  } catch (err) {
    // Best-effort — must never break score submission.
    console.error('[fan-notify] notifyFansForGame error:', err);
  }
}

/**
 * Fan push fan-out for the "Playoffs are set" moment — ONE DIVISION's (Tournament admin redesign, Stage 3 addendum:
 * A69 + the build-start P3/P4, owner 2026-10-12). It goes once per division, when the division is published and every
 * playoff team is known (guarded upstream by divisions.playoffs_announced_at — lib/playoffs-set.ts), to followers of
 * THAT division's teams only: a U11 parent isn't told U13's bracket is set. (It used to go to every follower of the
 * tournament on the first bracket saved anywhere.) Rides the game-alerts (scores) category, a result moment like the
 * champions'. Fire-and-forget — never throws.
 */
export async function notifyFansForPlayoff(
  tournamentId: string,
  division: { divisionName: string; teamIds: readonly string[] },
): Promise<void> {
  try {
    if (division.teamIds.length === 0) return;
    const ctx = await fanPushContext(tournamentId);
    if (!ctx) return;

    const audience = await mergedTargets(ctx.tournament.id, 'game_alerts', [...division.teamIds]);
    if (nobody(audience)) return;

    const title = PLAYOFFS_SET_WORDS.fanTitle(division.divisionName);
    const body = PLAYOFFS_SET_WORDS.fanBody(ctx.tournament.name);
    // Deep-link straight to the shareable Playoff Picture.
    const link = `/${ctx.org.slug}/${ctx.tournament.slug}/playoffs`;

    await sendAndKeep(ctx, audience, { title, body, link, icon: ctx.icon }, 'playoff', { kind: 'playoffs' });
  } catch (err) {
    console.error('[fan-notify] notifyFansForPlayoff error:', err);
  }
}

/**
 * Fan push fan-out for the "Champions crowned" moment — one push to every fan
 * following ANY team in the tournament. Fired once, the first time the whole
 * tournament's playoffs become complete (guarded upstream by
 * tournaments.champions_crowned_at). Rides the game-alerts category (result
 * moment, see notifyFansForPlayoff). Deep-links to the shareable /champions
 * recap. `headline` is the pre-computed champion line. Fire-and-forget.
 */
export async function notifyFansForChampions(tournamentId: string, headline?: string): Promise<void> {
  try {
    const ctx = await fanPushContext(tournamentId);
    if (!ctx) return;

    const audience = await mergedTargets(ctx.tournament.id, 'game_alerts');
    if (nobody(audience)) return;

    const title = '🏆 Champions crowned!';
    const body = headline
      ? `${ctx.tournament.name} · ${headline} — see the final results`
      : `${ctx.tournament.name} · See the final results`;
    // Deep-link straight to the shareable Champions recap.
    const link = `/${ctx.org.slug}/${ctx.tournament.slug}/champions`;

    await sendAndKeep(ctx, audience, { title, body, link, icon: ctx.icon }, 'champions', { kind: 'champions' });
  } catch (err) {
    console.error('[fan-notify] notifyFansForChampions error:', err);
  }
}

/**
 * Fan push fan-out for a SCHEDULE CHANGE to one team's game(s) — Free Coach Portal B2.3.
 * Scoped to the followers of ONE team (coach and families alike: a free coach's own team is
 * auto-followed at the account level, so they ride this same pipeline rather than a parallel
 * coach-only channel — Business Decisions Log 2026-07-27 ◆Q).
 *
 * Rides the event-news category ("rain delays & day-of updates" — the switch already promises
 * exactly this) and the existing `fan_score_alerts` plan gate inside fanPushContext, so a free
 * organizer's event sends nothing at all. That is stated honestly to the follower elsewhere; it
 * is NEVER an upgrade prompt, because the recipient is not the party who could buy it.
 *
 * `title`/`body` are composed by the caller (lib/schedule-change-notices.ts) from the batched
 * queue; the deep link is built here from the tournament/org slugs the gate already resolved —
 * a single change opens that game, a batch opens the schedule. Fire-and-forget: never throws.
 */
export async function notifyFansForScheduleChange(
  tournamentId: string,
  teamId: string,
  message: { title: string; body: string; gameId?: string | null },
): Promise<{ sent: number; failed: number }> {
  try {
    const ctx = await fanPushContext(tournamentId);
    if (!ctx) return { sent: 0, failed: 0 };

    const audience = await mergedTargets(ctx.tournament.id, 'event_news', [teamId]);
    if (nobody(audience)) return { sent: 0, failed: 0 };

    const base = `/${ctx.org.slug}/${ctx.tournament.slug}/schedule`;
    const link = message.gameId ? `${base}/${message.gameId}` : base;

    // The team's free coaches hear this same change in their bell (lib/schedule-change-notices.ts → notifyTeamCoaches),
    // which the Inbox lists: no second copy for them.
    return await sendAndKeep(
      ctx,
      audience,
      { title: message.title, body: message.body, link, icon: ctx.icon },
      'schedule-change',
      { kind: 'schedule_change', gameId: message.gameId ?? null },
      () => teamCoachBellReaders([teamId]),
    );
  } catch (err) {
    console.error('[fan-notify] notifyFansForScheduleChange error:', err);
    return { sent: 0, failed: 0 };
  }
}

/**
 * Fan push fan-out for an organizer ANNOUNCEMENT (e.g. a rain-delay / day-of notice) —
 * one push to every fan following ANY team in the tournament. Fired when an organizer
 * posts an announcement with the "push to fans" channel selected
 * (app/api/admin/communications). Rides the event-news category (legacy
 * notify_messages). Deep-links to the public News page where the full message lives.
 *
 * Returns `{ sent, failed }`: `sent` = devices actually pushed, `failed` = unexpected
 * send errors (NOT expired 410/404 subscriptions, which are silently cleaned up).
 * `sent = 0, failed = 0` means "no one has alerts on yet"; `failed > 0` signals a real
 * push problem (e.g. misconfigured keys). Both 0 on any gate miss / missing tournament.
 * Fire-and-forget — never throws.
 */
/**
 * An announcement's alert words: the organizer's own, whitespace collapsed and the body capped, so a long, multi-line
 * message reads cleanly in an OS notification (which truncates anyway). The send uses them, and so does an edit of the
 * post, which rewrites its kept copies to match (One app R1 S2).
 */
export function announcementAlertWords(message: { title: string; body: string }, tournamentName: string): { title: string; body: string } {
  const flatBody = message.body.trim().replace(/\s+/g, ' ');
  return {
    title: message.title.trim() || tournamentName,
    body: flatBody ? (flatBody.length > 160 ? `${flatBody.slice(0, 159)}…` : flatBody) : tournamentName,
  };
}

export async function notifyFansForAnnouncement(
  tournamentId: string,
  message: { title: string; body: string },
  /** The announcement's row (its kept copies go when the club deletes it), and the teams it is emailed to: their free
   *  coaches hear it in their bell, and the club's staff in the club's, so neither gets a second copy (One app R1 S2). */
  keep: { announcementId: string; emailedTeamIds: readonly string[] },
): Promise<{ sent: number; failed: number }> {
  try {
    const ctx = await fanPushContext(tournamentId);
    if (!ctx) return { sent: 0, failed: 0 };

    const audience = await mergedTargets(ctx.tournament.id, 'event_news');
    if (nobody(audience)) return { sent: 0, failed: 0 };

    const { title, body } = announcementAlertWords(message, ctx.tournament.name);
    const link = `/${ctx.org.slug}/${ctx.tournament.slug}/news`;

    // The kept copy carries the same capped words as the alert (/legal MUST 3), not the full post.
    return await sendAndKeep(ctx, audience, { title, body, link, icon: ctx.icon }, 'announcement',
      { kind: 'announcement', announcementId: keep.announcementId },
      async () => {
        const [staff, coaches] = await Promise.all([
          tournamentNoticeUserIds(ctx.tournament.org_id, ctx.tournament.id),
          teamCoachBellReaders([...keep.emailedTeamIds]),
        ]);
        return [...staff, ...coaches];
      });
  } catch (err) {
    console.error('[fan-notify] notifyFansForAnnouncement error:', err);
    return { sent: 0, failed: 0 };
  }
}
