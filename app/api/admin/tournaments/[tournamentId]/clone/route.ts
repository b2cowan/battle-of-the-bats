import { NextRequest, NextResponse } from 'next/server';
import { cloneTournament, type CloneTournamentOptions } from '@/lib/db';
import { getAuthContextWithScope, forbidden, scopeGuard, unauthorized } from '@/lib/api-auth';
import { tickCreatedTournamentForCreator } from '@/lib/tournament-limit-server';
import { hasCapability } from '@/lib/roles';
import { hasPlanFeature, requiresTournamentPlusCopy } from '@/lib/plan-features';
import { isThemePresetKey } from '@/lib/themes';
import { writePlatformEvent } from '@/lib/platform-events';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { slotsInUseRefusal } from '@/lib/tournament-status-words';
import { hasFiniteSlots, readSlotHolders, visibleHolder } from '@/lib/tournament-slot';
import { nameTakenRefusal, sameTournamentName, SECTION_WORD_REFUSAL } from '@/lib/tournament-name';
import { isClubSectionWord } from '@/lib/consumer-routes';
import { tournamentToday } from '@/lib/timezone';

type RouteParams = { params: Promise<{ tournamentId: string }> };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const COPY_GROUPS = ['structure', 'venues', 'registration', 'publicPresence', 'content'] as const;
const WARNING_KEYS = [
  'source_draft',
  'source_active',
  'source_older_than_one_year',
  'draft_year_before_source',
  'registration_setup_review',
  'public_content_review',
] as const;
// ⚠ Every door the setup wizard records (its `ReuseSetupSourceSurface`) must be listed here, or the
// clone records `unknown` for it. Stage 4 (2026-10-06) added the finished board, Past tournaments' rows
// and the event's record; 'summary' is now Summary's Next year opening the same reuse step.
const SOURCE_SURFACES = [
  'summary',
  'sidebar_create',
  'manage_tournaments_new_button',
  'manage_tournaments_row',
  // Stage 5: the first run opens the same window (E1).
  'first_run',
  'finished_board',
  'past_tournaments_row',
  'tournament_record',
  'unknown',
] as const;

type CloneBody = {
  name?: unknown;
  slug?: unknown;
  year?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  themePreset?: unknown;
  options?: Partial<Record<
    | 'includeDivisions'
    | 'includePools'
    | 'includeSlots'
    | 'includeVenues'
    | 'includeBranding'
    | 'includePublicPages'
    | 'includeWelcome'
    | 'includeRulesResources'
    | 'includeRegistrationFields'
    | 'includeFeeSchedule',
    unknown
  >>;
  analytics?: {
    sourceSurface?: unknown;
    selectedCopyGroups?: unknown;
    warningCount?: unknown;
    warningKeys?: unknown;
  };
};

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function normalizeDate(value: unknown) {
  if (value == null || value === '') return null;
  if (typeof value !== 'string' || !DATE_RE.test(value)) return undefined;
  return value;
}

function boolOption(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback;
}

function cleanList(value: unknown, allowed: readonly string[]) {
  if (!Array.isArray(value)) return undefined;
  const seen = new Set<string>();
  const cleaned = value
    .filter((item): item is string => typeof item === 'string' && allowed.includes(item))
    .filter(item => {
      if (seen.has(item)) return false;
      seen.add(item);
      return true;
    });
  return cleaned.length ? cleaned : undefined;
}

function cleanSourceSurface(value: unknown) {
  return typeof value === 'string' && SOURCE_SURFACES.includes(value as typeof SOURCE_SURFACES[number])
    ? value
    : 'unknown';
}

function cleanWarningCount(value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(20, Math.trunc(value)));
}

function selectedCopyGroupsFromOptions(input: {
  includeDivisions: boolean;
  includePools: boolean;
  includeSlots: boolean;
  includeVenues: boolean;
  includeBranding: boolean;
  includePublicPages: boolean;
  includeWelcome: boolean;
  includeRulesResources: boolean;
  includeRegistrationFields: boolean;
  includeFeeSchedule: boolean;
}) {
  return [
    input.includeDivisions || input.includePools || input.includeSlots ? 'structure' : '',
    input.includeVenues ? 'venues' : '',
    input.includeRegistrationFields || input.includeFeeSchedule ? 'registration' : '',
    input.includeBranding || input.includePublicPages ? 'publicPresence' : '',
    input.includeWelcome || input.includeRulesResources ? 'content' : '',
  ].filter(Boolean);
}

async function trackCloneEvent(input: {
  orgId: string;
  userId: string;
  userEmail?: string | null;
  planId: string;
  sourceTournamentId: string;
  sourceTournamentStatus?: string | null;
  sourceTournamentYear?: number | null;
  sourceSurface?: string;
  targetYear?: number;
  targetTournamentId?: string;
  status: 'attempted' | 'blocked' | 'completed';
  selectedCopyGroups?: string[];
  warningCount?: number;
  warningKeys?: string[];
  copied?: unknown;
  /** Set when the organizer chose colours in the wizard instead of taking the copied ones. */
  themePresetOverride?: string | null;
}) {
  await writePlatformEvent({
    eventType: 'tournament_plus_feature_used',
    source: 'app',
    orgId: input.orgId,
    actorUserId: input.userId,
    actorEmail: input.userEmail,
    planId: input.planId,
    metadata: {
      feature: 'tournament_cloning',
      action: 'clone_tournament',
      sourceTournamentId: input.sourceTournamentId,
      sourceTournamentStatus: input.sourceTournamentStatus ?? null,
      sourceTournamentYear: input.sourceTournamentYear ?? null,
      sourceSurface: input.sourceSurface ?? 'unknown',
      targetTournamentId: input.targetTournamentId,
      targetYear: input.targetYear,
      status: input.status,
      selectedCopyGroups: input.selectedCopyGroups ?? [],
      warningCount: input.warningCount ?? 0,
      warningKeys: input.warningKeys ?? [],
      copied: input.copied,
      // Without this, a clone whose colours were deliberately overridden is indistinguishable
      // from one that took the source's — and this is a newly plan-gated control we want to
      // know the uptake of.
      themePresetOverride: input.themePresetOverride ?? null,
    },
  });
}

export const POST = withObservability(async (req: NextRequest, { params }: RouteParams) => {
  const orgSlug = req.nextUrl.searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_tournaments')) return forbidden();
  if (!hasCapability(ctx.role, ctx.capabilities, 'create_tournaments')) return forbidden();

  const { tournamentId } = await params;
  const denied = scopeGuard(ctx, tournamentId);
  if (denied) return denied;

  const body = await req.json() as CloneBody;
  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  const slug = typeof body.slug === 'string' && body.slug.trim()
    ? slugify(body.slug)
    : slugify(name);
  const startDate = normalizeDate(body.startDate);
  const endDate = normalizeDate(body.endDate);
  // Year is derived from the start date when present (the setup wizard no longer asks for it
  // separately); fall back to an explicitly provided year for older callers.
  const year = typeof startDate === 'string' && startDate
    ? Number.parseInt(startDate.slice(0, 4), 10)
    : typeof body.year === 'number'
      ? body.year
      : Number.parseInt(String(body.year ?? new Date().getFullYear()), 10);

  if (!name) return json({ error: 'Tournament name is required.' }, 400);
  if (!slug || !SLUG_RE.test(slug)) return json({ error: 'Tournament URL must contain lowercase letters, numbers, and hyphens.' }, 400);
  if (isClubSectionWord(slug)) return json({ error: SECTION_WORD_REFUSAL }, 409);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return json({ error: 'Choose a valid tournament year.' }, 400);
  if (startDate === undefined || endDate === undefined) return json({ error: 'Tournament dates must use YYYY-MM-DD format.' }, 400);
  if (startDate && endDate && endDate < startDate) return json({ error: 'End date cannot be before start date.' }, 400);
  // The clone asks what New tournament asks (Stage 5, F84): never a start date before today.
  if (startDate && startDate < tournamentToday()) return json({ error: 'Start date cannot be before today.' }, 400);

  // A colour chosen in the wizard's preview. Entitlement is decided here, not by the UI that
  // hid the row: unknown preset → 400, plan without custom branding or a member who may not
  // set branding → 403. Absent means "whatever the copy options produce".
  let themePreset: string | null = null;
  if (body.themePreset != null) {
    const requested = String(body.themePreset);
    if (!isThemePresetKey(requested)) return json({ error: 'Unknown theme preset.' }, 400);
    if (!hasPlanFeature(ctx.org.planId, 'advanced_tournament_branding')) {
      return json({ error: 'Tournament colours require Tournament Plus or higher.' }, 403);
    }
    if (!hasCapability(ctx.role, ctx.capabilities, 'manage_branding')) return forbidden();
    themePreset = requested;
  }

  const { data: sourceMeta, error: sourceMetaError } = await supabaseAdmin
    .from('tournaments')
    .select('id, year, status')
    .eq('id', tournamentId)
    .eq('org_id', ctx.org.id)
    .maybeSingle();
  if (sourceMetaError) return json({ error: sourceMetaError.message }, 500);
  if (!sourceMeta) return json({ error: 'Source tournament not found.' }, 404);

  const selected = body.options ?? {};
  const includeDivisions = boolOption(selected.includeDivisions, true);
  const includePools = includeDivisions && boolOption(selected.includePools, true);
  const includeSlots = includePools && boolOption(selected.includeSlots, true);
  const includeVenues = boolOption(selected.includeVenues, true);
  const includeBranding = boolOption(selected.includeBranding, true);
  const includePublicPages = boolOption(selected.includePublicPages, true);
  const includeWelcome = boolOption(selected.includeWelcome, true);
  const includeRulesResources = boolOption(selected.includeRulesResources, true);
  const includeRegistrationFields = boolOption(selected.includeRegistrationFields, true);
  const includeFeeSchedule = boolOption(selected.includeFeeSchedule, true);
  const derivedCopyGroups = selectedCopyGroupsFromOptions({
    includeDivisions,
    includePools,
    includeSlots,
    includeVenues,
    includeBranding,
    includePublicPages,
    includeWelcome,
    includeRulesResources,
    includeRegistrationFields,
    includeFeeSchedule,
  });
  const analytics = {
    themePresetOverride: themePreset,
    sourceSurface: cleanSourceSurface(body.analytics?.sourceSurface),
    selectedCopyGroups: cleanList(body.analytics?.selectedCopyGroups, COPY_GROUPS) ?? derivedCopyGroups,
    warningCount: cleanWarningCount(body.analytics?.warningCount),
    warningKeys: cleanList(body.analytics?.warningKeys, WARNING_KEYS) ?? [],
  };

  await trackCloneEvent({
    orgId: ctx.org.id,
    userId: ctx.user.id,
    userEmail: ctx.user.email,
    planId: ctx.org.planId,
    sourceTournamentId: tournamentId,
    sourceTournamentStatus: sourceMeta.status,
    sourceTournamentYear: sourceMeta.year,
    targetYear: year,
    ...analytics,
    status: 'attempted',
  });

  if (!hasPlanFeature(ctx.org.planId, 'tournament_cloning')) {
    await trackCloneEvent({
      orgId: ctx.org.id,
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      planId: ctx.org.planId,
      sourceTournamentId: tournamentId,
      sourceTournamentStatus: sourceMeta.status,
      sourceTournamentYear: sourceMeta.year,
      targetYear: year,
      ...analytics,
      status: 'blocked',
    });
    return json({ error: requiresTournamentPlusCopy('tournament_cloning') }, 403);
  }

  // One at a time (A23): the slot is held by Draft and Active events only — so a finished source holds none.
  const [holders, { count: slugCount, error: slugError }, { data: liveNames, error: namesError }] = await Promise.all([
    hasFiniteSlots(ctx.org.tournamentLimit) ? readSlotHolders(supabaseAdmin, ctx.org.id) : Promise.resolve([]),
    supabaseAdmin
      .from('tournaments')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', ctx.org.id)
      .eq('slug', slug)
      .neq('status', 'archived'),
    supabaseAdmin
      .from('tournaments')
      .select('name')
      .eq('org_id', ctx.org.id)
      .neq('status', 'archived'),
  ]);

  if (slugError) return json({ error: slugError.message }, 500);
  if (namesError) return json({ error: namesError.message }, 500);
  if (hasFiniteSlots(ctx.org.tournamentLimit) && holders.length >= ctx.org.tournamentLimit) {
    return json({ error: slotsInUseRefusal(ctx.org.tournamentLimit, visibleHolder(holders, ctx.assignedTournamentIds)) }, 403);
  }
  if ((slugCount ?? 0) > 0) return json({ error: 'Another tournament already uses this public link. Choose a different one.' }, 409);
  // Two live events never share a name (F84: New tournament refused it, the clone didn't).
  if ((liveNames ?? []).some(row => sameTournamentName(String(row.name ?? ''), name))) return json({ error: nameTakenRefusal(name) }, 409);

  try {
    const result = await cloneTournament(tournamentId, ctx.org.id, {
      name,
      slug,
      year,
      startDate,
      endDate,
      includeDivisions,
      includePools,
      includeSlots,
      includeVenues,
      includeBranding,
      includePublicPages,
      includeWelcome,
      includeRulesResources,
      includeRegistrationFields,
      includeFeeSchedule,
      themePreset,
    } satisfies CloneTournamentOptions);

    // A limited member's copy is ticked for them, so they can open it (owner ruling 2026-12-18, mig 665).
    const tickError = await tickCreatedTournamentForCreator(ctx.org.id, ctx.user.id, result.tournament.id);
    if (tickError) console.error('[clone tournament] creator tick failed:', tickError);

    await trackCloneEvent({
      orgId: ctx.org.id,
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      planId: ctx.org.planId,
      sourceTournamentId: tournamentId,
      sourceTournamentStatus: sourceMeta.status,
      sourceTournamentYear: sourceMeta.year,
      targetYear: year,
      targetTournamentId: result.tournament.id,
      ...analytics,
      status: 'completed',
      copied: result.copied,
    });

    return json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to clone tournament.';
    return json({ error: message }, 500);
  }
}, { route: '/api/admin/tournaments/[tournamentId]/clone' });
