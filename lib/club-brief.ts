import { canMoveClubMoney, canOpenModule, canOpenRepMoney } from '@/lib/member-access';
import { briefMoneyCounts, seasonsHoldingPayout } from '@/lib/club-money-reads';
import { WAITING_ON_CLUB_STATUSES } from '@/lib/club-money-figures';
import { planCarriesModule } from '@/lib/module-entitlements';
import { readClubShape } from '@/lib/club-shape-read';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { canOpenFamilies } from '@/lib/families-access';
import { buildDuplicatePairs } from '@/lib/families-read';
import { buildChildProposals } from '@/lib/children-duplicates-read';
import { opensPeople } from '@/lib/club-people-access';
import { opensEvents } from '@/lib/club-events-place';
import { clubHasCamps } from '@/lib/club-events-server';
import { countCampToReview } from '@/lib/club-camp-signup-server';
import { countStoredPeopleDuplicates } from '@/lib/club-people-server';
import { tournamentToday } from '@/lib/timezone';
import { canHouseLeague } from '@/lib/house-league-access';
import { countLeagueRegistrationsWaiting } from '@/lib/league-registrations-waiting';
import type { OrgRole } from '@/lib/types';
import { canOpenClubSchedules, handsTeamsTime } from '@/lib/club-schedule-gate';
import { readTimeAsksCard } from '@/lib/league-time-handoff-server';
import type { TimeAsksCard } from '@/lib/league-time-handoff';
import { answersAsks, readOpenAsks } from '@/lib/access-asks-server';
import type { AccessAsksCard } from '@/lib/access-asks';
import { readTellFamiliesCard, tellsFamiliesFromOverview } from '@/lib/league-tell-families-server';
import type { TellFamiliesCardFacts } from '@/lib/league-tell-families';
import { readTeamTimeAsks } from '@/lib/team-time-asks-server';
import type { TeamTimeAsksCard } from '@/lib/team-time-asks';
import { clubPhotosOn } from '@/lib/club-photos-switch';
import { opensClubPhotos } from '@/lib/club-photos-access';
import { clubPhotoInboxCount } from '@/lib/club-photos-club';
import { readyWinCount } from '@/lib/club-news-server';
import type { Organization } from '@/lib/types';
import { answersInvites, answersMoves, countInvitesWaiting, countMovesWaiting } from '@/lib/rep-teams-waiting';


import type { AuthContextWithRole } from '@/lib/api-auth';

/**
 * lib/club-brief.ts — "this morning": the president's brief on the club hub (Stage 1,
 * specimens 1–2). FOUR COUNTS, NO MONEY. (C04's reason, Stage 1's: the club's money figures were known-wrong until Stage 3, so
 * the brief said how many things wait, never how much. ⚖ Stage 3 has shipped and that reason has EXPIRED — it is no longer why.
 * The brief stays counts because it loads on every club screen for the nav; the club's money lives on the Overview's own band,
 * `/api/admin/club-band` (Stage 13b, A1), read once, after This morning has rendered.)
 *
 *   tryoutApplications — tryout registrations waiting for a decision, on a team's open season
 *   paymentRequests    — coaches' payment requests waiting for the club
 *   installmentsDue    — unpaid team installments due within 14 days, the overdue ones included
 *   assistantCoaches   — a head coach's staff invites waiting for the club's approval, on teams this person may answer for
 *   teamMoves          — coaches asking to bring their own team in (owner and admins; the Teams tab and the sidebar only)
 *
 * ⚖ A count is present ONLY where the person can act on it (specimen 2: "a card appears only where
 * the person can act"). Two questions, both asked with the SAME rules the acting routes use:
 * can they reach the program (`canOpenModule` / `canOpenRepMoney`), and does their role pass that
 * route's write check. A key that is absent means "not yours to act on"; a present 0 means
 * "yours, and nothing waits". The hub renders this and collapses to one line at all-zero.
 *
 * Scoped members (rep-group scopes) count only their groups' teams, as every Rep Teams list does.
 *
 * ── Added by the screens session (Club Tier Stage 1, 2026-09-26), additively ──────────────────────
 *   shape  — { runsHouseLeague, hostsTournaments }: what the club RUNS, the two facts the plan cannot
 *            answer. The hub, the desktop rail and the phone bar order the programs by it
 *            (`clubProgramOrder`, lib/admin-kit-nav.ts), so all three read it from this one place.
 *            Facts about the ORG, not the person — present for everyone who reaches the hub.
 *   teams  — { active, groups }: the Rep Teams door's line ("9 teams in 2 groups") and the capacity
 *            readout ("9 of 15 teams"). Present only for someone who can open Rep Teams — the same
 *            count the rep-team cap enforces (active = not archived).
 *   detail — the drawn sub-lines of two cards: tryouts { teams, oldest: { teamId, programYearId } }
 *            (how many teams have one waiting; the card opens the team with the OLDEST application)
 *            and paymentRequests { oldestDays }. Present only where the count itself is present.
 *
 * ── House league's waiting registrations (Club Tier Stage 13a Session B, B2, 2026-11-06) ─────────────────────────────
 *   counts.leagueRegistrations — registrations waiting for review across the club's live seasons, for whoever can WORK
 *            them (`canHouseLeague(…, 'register')`: the runners and the registrar). The House league rail row, the phone
 *            bar's House league tab and the Overview's House league card wear it; the Overview's waiting line reads the same
 *            read through the attention summary. Cost: ONE head count (no rows) per brief, by the registrations' org
 *            index (lib/league-registrations-waiting.ts). A failed read leaves the key ABSENT (no pill), never a calm 0.
 *
 * ── A camp or clinic exists (Board Ready Stage 7 Session 3, ruling 1) ──────────────────────────────────────────────────
 *   camps — true when this person opens Events and the club has a camp or clinic (camps held: never). Events' bar grows its
 *            Sign-ups tab exactly then. One head count; a failed read leaves it ABSENT (no tab), the page itself still answers.
 *   counts.campSignups — camp sign-ups waiting for review (owner 2026-12-21: the Sign-ups tab and the sidebar's Events row,
 *            in place of the number on the View pill), for whoever opens Events (everyone there may approve). Read only when
 *            `camps` is true; a failed read leaves it ABSENT (no pill).
 *
 * (Stripe-owned pricing Stage 4, 2026-11-18, retired `feesOwed` — the FieldLogicHQ Stripe-fee invoices a club owed — with the
 * invoices themselves: Stripe takes those fees from the club's own balance.)
 *
 * Lifted out of GET /api/admin/club-brief unchanged (One app R1, Session 1, 2026-12-17) so Today's "Needs you" reads the
 * club's own counts by the club's own rules: the route and Today both call `readClubBrief`, nothing else decides them.
 * Today passes `countsForToday`: the same four counts, without the reads only the club's screens draw (Duplicates, Photos,
 * News, house league, time asks, payouts held), which then stay absent.
 *
 * ⚖ THE HUB'S OWN PARTS (Lighter page loads Stage 4c, owner 2026-12-18). Three parts are drawn ONLY on the hub: the "N holding
 * up a payout" line (`seasonsHoldingPayout`: a whole season settlement per season with a waiting request — 99 of the brief's
 * 156 database requests on uat-rep-club), the installments card (`briefMoneyCounts`, 10) and house league's asks for time (1).
 * The brief is read on every admin page's first load for the rail's pills, so `hubParts: false` leaves those three out (absent,
 * never a 0) and every other admin page stops paying for them; the hub asks with `hubParts` and answers `hub: true`. The
 * figures themselves are unchanged — the same readers, read where they are drawn. Today keeps its own four counts.
 */

/** Who may act, per count — copied from the route that performs the action, never widened. ⚖ The two
 *  money counts (paymentRequests, installmentsDue) are not here: since Club Tier Stage 3a they answer
 *  to the ONE money rule, `canMoveClubMoney` (Ask 1). */
const ACTING_ROLES = {
  // tryouts/[regId] PATCH: owner | admin
  tryoutApplications: ['owner', 'admin'],
} as const satisfies Record<string, readonly OrgRole[]>;

type ClubBriefCounts = Partial<Record<'tryoutApplications' | 'paymentRequests' | 'installmentsDue' | 'assistantCoaches' | 'teamMoves' | 'campSignups' | 'familyDuplicates' | 'familyChildDuplicates' | 'peopleDuplicates' | 'leagueRegistrations' | 'clubPhotos' | 'clubNews', number>>;
type ClubBriefDetail = {
  tryoutApplications?: { teams: number; oldest: { teamId: string; programYearId: string } | null };
  /** `holdingPayout`: waiting requests the club's answer is the one thing between a team and its
   *  end-of-season payout (Ask 5b) — the door card names them. */
  paymentRequests?: { oldestDays: number | null; holdingPayout?: number };
  /** Payments coaches say they've SENT, waiting for the club to confirm (Ask 1). */
  installmentsDue?: { sent: number; overdue: number };
};

const DAY_MS = 24 * 60 * 60 * 1000;

export type ClubBriefRead = { brief: { hub?: true; asOf: string; counts: ClubBriefCounts; shape: Awaited<ReturnType<typeof readClubShape>>['shape']; sitePhotos?: boolean; camps?: boolean; teams?: { active: number; groups: number }; detail: ClubBriefDetail; timeAsks?: TimeAsksCard; teamTimeAsks?: TeamTimeAsksCard; accessAsks?: AccessAsksCard; tellFamilies?: TellFamiliesCardFacts } } | { error: unknown };

/** The brief for the person in `ctx` (their role, capabilities and rep-group scope decide every count). Never throws for
 *  a failed count: it answers `{ error }`, because a count that failed is not a zero. */
export async function readClubBrief(ctx: AuthContextWithRole, { countsForToday = false, hubParts = true } = {}): Promise<ClubBriefRead> {
  // The hub's own parts (Stage 4c): read for the hub, never for Today (which has its own four counts).
  const readHubParts = hubParts && !countsForToday;
  const org = ctx.org;
  const actsAs = (key: keyof typeof ACTING_ROLES) => (ACTING_ROLES[key] as readonly string[]).includes(ctx.role);
  const repTeams = canOpenModule(ctx, org, 'module_rep_teams');
  const movesMoney = canOpenRepMoney(ctx, org) && canMoveClubMoney(ctx, org);

  const want = {
    tryoutApplications: repTeams && actsAs('tryoutApplications'),
    paymentRequests: movesMoney,
    installmentsDue: movesMoney,
    // ⚖ Whoever can APPROVE (Club seats Stage 5B, ask 3): the owner, an admin, or someone who runs levels — the approve
    // route's own rule, team by team (lib/rep-teams-waiting.ts). A head got the bell and no count before.
    assistantCoaches: repTeams && answersInvites(ctx),
  };
  const today = tournamentToday();
  const fail: { error: unknown } = { error: null };

  // ── The shape: what the club runs (every reader of the hub, whatever their role) ──────────────
  // One read, shared with the admin layout's first-paint seed (lib/club-shape-read.ts).
  const shapeRead = (async () => {
    const read = await readClubShape({ ...org, id: org.id });
    if (read.error) fail.error = read.error;
    return read.shape;
  })();

  // Teams in the person's reach: non-archived, and inside their rep-group scope when they have one.
  const needTeams = repTeams || Object.values(want).some(Boolean);
  let teamRows: { id: string; group_id: string | null }[] = [];
  if (needTeams && planCarriesModule(org, 'module_rep_teams')) {
    let teamQuery = supabaseAdmin.from('rep_teams').select('id, group_id').eq('org_id', org.id).eq('is_archived', false);
    if (ctx.repGroupIds) teamQuery = teamQuery.in('group_id', ctx.repGroupIds);
    const { data, error: teamErr } = await teamQuery;
    if (teamErr) return { error: teamErr };
    teamRows = (data ?? []) as { id: string; group_id: string | null }[];
  }
  const teamIds = teamRows.map(t => t.id);

  const counts: ClubBriefCounts = {};
  const detail: ClubBriefDetail = {};
  const reads: Promise<void>[] = [];

  if (teamIds.length === 0) {
    for (const [key, on] of Object.entries(want)) if (on) counts[key as keyof ClubBriefCounts] = 0;
    if (want.tryoutApplications) detail.tryoutApplications = { teams: 0, oldest: null };
    if (want.paymentRequests) detail.paymentRequests = { oldestDays: null };
  } else {
    if (want.tryoutApplications) {
      reads.push((async () => {
        // Waiting = pending_review (the only undecided state, mig 168), on a season that is still
        // open (draft or active). A registration left on a finished season is a record, not a task.
        // Rows, not a head count: the card says how many TEAMS have one waiting and opens the team
        // with the oldest (specimen 1). Bounded by what is waiting, which is the point of the card.
        const { data, error } = await supabaseAdmin
          .from('rep_tryout_registrations')
          .select('team_id, program_year_id, submitted_at, rep_program_years!inner(status)')
          .eq('org_id', org.id)
          .eq('status', 'pending_review')
          .in('team_id', teamIds)
          .in('rep_program_years.status', ['draft', 'active'])
          .order('submitted_at', { ascending: true });
        if (error) { fail.error = error; return; }
        const rows = (data ?? []) as { team_id: string; program_year_id: string }[];
        counts.tryoutApplications = rows.length;
        detail.tryoutApplications = {
          teams: new Set(rows.map(r => r.team_id)).size,
          oldest: rows[0] ? { teamId: rows[0].team_id, programYearId: rows[0].program_year_id } : null,
        };
      })());
    }

    if (want.paymentRequests) {
      reads.push((async () => {
        const { data, error } = await supabaseAdmin
          .from('rep_team_payment_requests')
          .select('created_at, program_year_id')
          .eq('org_id', org.id)
          // Waiting on the club: unanswered, or accepted and still to pay (Stage 11d — the one definition).
          .in('status', [...WAITING_ON_CLUB_STATUSES])
          .in('team_id', teamIds)
          .order('created_at', { ascending: true });
        if (error) { fail.error = error; return; }
        const rows = (data ?? []) as { created_at: string; program_year_id: string }[];
        counts.paymentRequests = rows.length;
        try {
          // Waiting requests whose season's payout the club's answer is holding up (Ask 5b) — the
          // coach's own closeOutBlockers, read once per season with one waiting.
          const held = readHubParts ? await seasonsHoldingPayout(rows.map(r => r.program_year_id)) : null;
          detail.paymentRequests = {
            // Whole days since the oldest request was sent — an age, never an amount (C04).
            oldestDays: rows[0] ? Math.max(0, Math.floor((Date.now() - Date.parse(rows[0].created_at)) / DAY_MS)) : null,
            // Today has always answered 0 here; off the hub it is absent (not read).
            ...(held ? { holdingPayout: rows.filter(r => held.has(r.program_year_id)).length }
              : countsForToday ? { holdingPayout: 0 } : {}),
          };
        } catch (e) { fail.error = e; }
      })());
    }

    // The hub's card and Today's count; off the hub it is not read (Stage 4c).
    if (want.installmentsDue && (readHubParts || countsForToday)) {
      reads.push((async () => {
        /* ⚖ THE ONE DEFINITION (Club Tier Stage 3a, S3A-05): "due in 14 days" is Coming due's overdue
           and due-soon bands — so this count and the band the door opens on agree. A payment a coach
           has SENT is waiting on the club, counted on its own. Dates are the club's day. */
        try {
          const m = await briefMoneyCounts(org.id, teamIds, today);
          counts.installmentsDue = m.installmentsDue;
          detail.installmentsDue = { sent: m.installmentsSent, overdue: m.installmentsOverdue };
        } catch (e) { fail.error = e; }
      })());
    }

    if (want.assistantCoaches) {
      reads.push((async () => {
        try { counts.assistantCoaches = await countInvitesWaiting(ctx, teamRows); } catch (e) { fail.error = e; }
      })());
    }
  }

  // ── A coach asking to bring a team in (Club seats Stage 5B): the "Waiting on you" band's other half, for the owner and
  // admins, so the Teams tab and the sidebar carry the number the band does. A failed read leaves it ABSENT.
  if (!countsForToday && repTeams && answersMoves(ctx)) {
    reads.push((async () => {
      try { counts.teamMoves = await countMovesWaiting(org.id); } catch (e) { console.error('[club-brief] the team moves count failed:', e); }
    })());
  }

  // ── Families' Duplicates (Club Tier Stage 5b, Ask 14): the proposals waiting, for someone who can open Families —
  // the rail's Families row and the Duplicates tab wear this one number. The rule's own read (no attach: the area's
  // entry runs it). Independent of the rep teams in reach: a family spans teams, and a team-limited member never sees it.
  if (!countsForToday && canOpenFamilies(ctx, org)) {
    reads.push((async () => {
      // A failure leaves the count ABSENT (no pill), never a calm 0 — and never takes the rest of the brief down with it.
      try { counts.familyDuplicates = (await buildDuplicatePairs(org.id)).length; } catch (e) { console.error('[club-brief] the Duplicates count failed:', e); }
    })());
    // Stage 14 S6 (Ask 11): the Children half of the same tab, counted on its own; the tab's pill and the rail wear the sum.
    reads.push((async () => {
      try { counts.familyChildDuplicates = (await buildChildProposals(org.id, { detail: false })).length; } catch (e) { console.error('[club-brief] the Children count failed:', e); }
    })());
  }

  // ── People's Duplicates (Board Ready Stage 3, ruling 3): the questions waiting, for someone who opens People — the rail's
  // People row and the Duplicates tab wear this one number. Read from what People already holds (no seat sync on every page:
  // the place's own reads sync, and re-ask the brief when their count differs). A failure leaves it ABSENT (no pill).
  // ⚖ Skipped for a member limited to some levels (Club seats Stage 3, ruling 2, owner 2026-12-21): the count is the WHOLE
  // club's close names, and Duplicates is closed to a level head, so a number here would read club-wide People data.
  if (!countsForToday && !ctx.repGroupIds && opensPeople({ role: ctx.role, capabilities: ctx.capabilities, limited: false }, org)) {
    reads.push((async () => {
      try { counts.peopleDuplicates = await countStoredPeopleDuplicates(org.id); } catch (e) { console.error('[club-brief] the People Duplicates count failed:', e); }
    })());
  }

  // ── The Public site's Photos (Club Website Stage 3, Session 3E, W4). `sitePhotos` says this person opens Photos (the photo
  // switch on, and the one door's own question, lib/club-photos-route.ts), so the rail's Public site row and the Photos tab
  // appear exactly where the routes answer. The count is what To look at holds: waiting photos, take-offs the club decides,
  // our staff's notices. A failed count leaves the number ABSENT (no pill), and the tab stays.
  const sitePhotos = !countsForToday && clubPhotosOn() && opensClubPhotos(ctx, org);
  if (sitePhotos) {
    reads.push((async () => {
      try { counts.clubPhotos = await clubPhotoInboxCount(org.id); } catch (e) { console.error('[club-brief] the Photos count failed:', e); }
    })());
    // News (Club Website Stage 4, Session 4B; w1): the same people open it; its count is the wins waiting in Ready to post,
    // read through the cached News (every page asks the brief).
    reads.push((async () => {
      try { counts.clubNews = await readyWinCount(org as Organization, today); } catch (e) { console.error('[club-brief] the News count failed:', e); }
    })());
  }

  // ── Events' Sign-ups tab (Board Ready Stage 7 Session 3, ruling 1): only once the club has a camp or clinic.
  let camps = false;
  if (!countsForToday && opensEvents({ role: ctx.role, capabilities: ctx.capabilities }, org)) {
    reads.push((async () => {
      try { camps = await clubHasCamps(org.id); } catch (e) { console.error('[club-brief] the camps read failed:', e); }
      if (!camps) return;
      try { counts.campSignups = await countCampToReview(org.id); } catch (e) { console.error('[club-brief] the camp sign-ups count failed:', e); }
    })());
  }

  let timeAsks: TimeAsksCard | null = null;
  let teamTimeAsks: TeamTimeAsksCard | null = null;
  if (!countsForToday) {
    // ── House league's waiting registrations (Stage 13a, B2): the desk's one number, read once per brief.
    if (canHouseLeague(ctx, org, 'register')) {
      reads.push((async () => {
        try { counts.leagueRegistrations = await countLeagueRegistrationsWaiting(org.id); } catch (e) { console.error('[club-brief] the house league waiting count failed:', e); }
      })());
    }

    // ── House league asks for time (Stage 13d, A4): an owner, an admin or the member who holds the Fields switch (Club seats Stage 3, ruling 13) — Accounting or not, giving time isn't money — on a
    // plan with the club's schedule. Present only while a live season asks with no time given; a failed read leaves it ABSENT.
    if (readHubParts && canOpenClubSchedules({ planId: org.planId, role: ctx.role, capabilities: ctx.capabilities })) {
      reads.push((async () => {
        try { timeAsks = await readTimeAsksCard(org.id); } catch (e) { console.error('[club-brief] the house league asks read failed:', e); }
      })());
      // ── Teams ask for field time (Club seats Stage 4, ruling 14): the same people, who hand rep teams time. Present only while one waits.
      if (handsTeamsTime(ctx, org)) reads.push((async () => {
        try {
          const asks = await readTeamTimeAsks(org.id);
          if (asks.length) teamTimeAsks = { teams: asks.map(a => ({ team: a.team, askedAt: a.askedAt })) };
        } catch (e) { console.error('[club-brief] the teams’ asks for field time read failed:', e); }
      })());
    }
  }

  // ── Asks for access (Club seats Stage 4, rulings 2 and 4): the owners and whoever manages members; never the viewer's own ask.
  // Present only while one waits; a failed read leaves it ABSENT.
  let accessAsks: AccessAsksCard | null = null;
  const viewer = { userId: ctx.user.id, role: ctx.role, capabilities: ctx.capabilities, limited: !!ctx.repGroupIds };
  if (!countsForToday && readHubParts && answersAsks(viewer)) {
    reads.push((async () => {
      try {
        const asks = await readOpenAsks(org, viewer);
        if (asks.length) accessAsks = { asks: asks.map(a => ({ memberId: a.memberId, name: a.name, access: a.access, label: a.label, askedAt: a.askedAt })) };
      } catch (e) { console.error('[club-brief] the asks for access read failed:', e); }
    })());
  }

  // ── Registration is open (Club seats Stage 4, ruling 10): the website's volunteer, who can't open a season, hears it here. Present
  // only while a season takes sign-ups and no every-family email has followed; a failed read leaves it ABSENT.
  let tellFamilies: TellFamiliesCardFacts | null = null;
  if (readHubParts && tellsFamiliesFromOverview(ctx)) {
    reads.push((async () => {
      try { tellFamilies = await readTellFamiliesCard(ctx.org); } catch (e) { console.error('[club-brief] the tell-families read failed:', e); }
    })());
  }

  const [shape] = await Promise.all([shapeRead, ...reads]);
  // A count that failed is not a zero — say so rather than print a calm 0 (the brief is a to-do list).
  if (fail.error) return { error: fail.error };

  return { brief: {
    ...(readHubParts ? { hub: true as const } : {}),
    asOf: today,
    counts,
    shape,
    ...(sitePhotos ? { sitePhotos } : {}),
    ...(camps ? { camps } : {}),
    ...(repTeams && planCarriesModule(org, 'module_rep_teams')
      ? { teams: { active: teamIds.length, groups: new Set(teamRows.map(t => t.group_id).filter(Boolean)).size } }
      : {}),
    detail,
    ...(timeAsks ? { timeAsks } : {}),
    ...(teamTimeAsks ? { teamTimeAsks } : {}),
    ...(accessAsks ? { accessAsks } : {}),
    ...(tellFamilies ? { tellFamilies } : {}),
  } };
}
