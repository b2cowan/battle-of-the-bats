import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized } from '@/lib/api-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { PRESETS, FONT_OPTIONS, CARD_STYLE_OPTIONS, resolveTheme } from '@/lib/themes';
import { withObservability, captureError } from '@/lib/observability';
import { remakeStockLogoForTheme } from '@/lib/stock-logo-render';
import { clubLookEditor } from '@/lib/public-site-access';
import { NAME_MAX } from '@/lib/workspace-identity';
import { CLUB_LOOK_FIELDS } from '@/lib/public-site-builder';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { parseTournamentLookPolicy, sanitizeTournamentLookPolicy } from '@/lib/tournament-look';
import { isReservedOrgSlug } from '@/lib/reserved-slugs';
import { isTournamentTier } from '@/lib/billing-urls';
import { isTeamWorkspaceOrg } from '@/lib/team-workspace-kind';

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;
const VALID_PRESETS     = new Set(Object.keys(PRESETS));
const VALID_FONTS       = new Set(Object.keys(FONT_OPTIONS));
const VALID_CARD_STYLES = new Set(Object.keys(CARD_STYLE_OPTIONS));

export const GET = withObservability(async (req: Request) => {
  // Resolve the org from the visited slug — a user may now own several workspaces, so
  // the default "first membership" is ambiguous (Phase 2 add-workspace).
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  // An ACCEPTED member (never a pending invitee): the club's look, as the public site shows it (sweep 3, 2026-11-10).
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();

  const { org } = ctx;

  const { data, error } = await supabaseAdmin
    .from('organizations')
    .select('name, slug, logo_url, is_public, is_discoverable, theme_preset, theme_primary, theme_accent, hero_banner_url, theme_font, theme_card_style, require_score_finalization, tournament_look_policy')
    .eq('id', org.id)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Failed to load settings' }, { status: 500 });
  }

  return NextResponse.json({
    name:                     data.name,
    slug:                     data.slug,
    logoUrl:                  data.logo_url                  ?? null,
    isPublic:                 data.is_public,
    // A09 (Club Tier Stage 1), additive: the directory flag, and what it means in effect. The
    // directory lists an org only while its public site is ON, so the switch reads off (and the
    // screen greys it) whenever the site is off — the stored choice returns with the site.
    isDiscoverable:           data.is_discoverable ?? true,
    listedInDirectory:        Boolean(data.is_public) && (data.is_discoverable ?? true),
    themePreset:              data.theme_preset              ?? 'platform',
    themePrimary:             data.theme_primary             ?? null,
    themeAccent:              data.theme_accent              ?? null,
    heroBannerUrl:            data.hero_banner_url           ?? null,
    themeFont:                data.theme_font                ?? 'system',
    themeCardStyle:           data.theme_card_style          ?? 'default',
    requireScoreFinalization: data.require_score_finalization ?? false,
    tournamentLookPolicy:     sanitizeTournamentLookPolicy(data.tournament_look_policy),
  });
}, { route: '/api/admin/org-settings' });

export const PATCH = withObservability(async (req: Request) => {
  // The owner changes anything here; an admin only the club's look (Public site builder, Option A, 2026-10-21) — the
  // site's on/off switch, its directory listing, the name and the web address stay the owner's (and a club's web address
  // is no one's to change here since 2026-12-19, below). A request carrying any
  // other field from an admin is refused whole, so nothing in it is saved.
  const r = await clubLookEditor(req);
  if (r.error) return r.error;
  const { org, role } = r.ctx;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  if (role !== 'owner' && Object.keys(body).some(k => !CLUB_LOOK_FIELDS.includes(k))) {
    return NextResponse.json({ error: 'Only the owner can change this.' }, { status: 403 });
  }
  const updates: Record<string, unknown> = {};

  if (body.name !== undefined) {
    const trimmed = String(body.name).trim();
    if (!trimmed) return NextResponse.json({ error: 'Name cannot be empty' }, { status: 400 });
    // The screens' 40 (Settings, Name & address), held here too — only on a CHANGED name, so a club whose older name is
    // longer can still save its other settings (Settings in both workspaces Session 2).
    if (trimmed !== org.name && trimmed.length > NAME_MAX) {
      return NextResponse.json({ error: `A name can be at most ${NAME_MAX} characters.` }, { status: 400 });
    }
    updates.name = trimmed;
  }

  if (body.slug !== undefined) {
    const slug = String(body.slug).trim().toLowerCase();
    // ⚖ A CLUB CAN NO LONGER CHANGE ITS FIELDLOGICHQ WEB ADDRESS (owner ruling 2026-12-19, Club seats Stage 2 ruling 10). It
    // is made from the name at sign-up; the club connects its own in Public site. A change by platform staff (their own route, with a logged reason)
    // is the exception and is never offered to a club (owner 2026-12-19). A tournament organizer and a coach's team workspace keep changing theirs
    // here (`WebAddressWindow`, its two callers). Only a CHANGE is refused: the same address sent back saves the rest.
    if (slug !== org.slug && !isTournamentTier(org.planId) && !isTeamWorkspaceOrg(org)) {
      return NextResponse.json({ error: 'A club’s web address is made from its name when it joined. It can’t be changed.' }, { status: 403 });
    }
    if (!/^[a-z0-9-]+$/.test(slug)) {
      return NextResponse.json(
        { error: 'Slug may only contain lowercase letters, numbers, and hyphens' },
        { status: 400 }
      );
    }
    const { data: existing } = await supabaseAdmin
      .from('organizations')
      .select('id')
      .eq('slug', slug)
      .neq('id', org.id)
      .maybeSingle();
    // A reserved name (a page of the site, or a retired demo club's) answers as taken, as at creation. Only on a CHANGE:
    // a club that already holds one can still save its other settings.
    if (existing || (slug !== org.slug && isReservedOrgSlug(slug))) {
      return NextResponse.json({ error: 'That slug is already taken' }, { status: 409 });
    }
    updates.slug = slug;
  }

  // A09: `isPublic` is the MASTER SWITCH for the whole public site (the org home, the league pages,
  // the section tabs, the org's place in search and follows). It was labelled "Listed on /discover",
  // which is `isDiscoverable` — a separate flag that had no control at all until now.
  if (body.isPublic !== undefined) {
    updates.is_public = Boolean(body.isPublic);
  }

  if (body.isDiscoverable !== undefined) {
    updates.is_discoverable = Boolean(body.isDiscoverable);
  }

  // ── Theme fields ─────────────────────────────────────────────────────────────

  if (body.themePreset !== undefined) {
    const preset = String(body.themePreset);
    updates.theme_preset = VALID_PRESETS.has(preset) ? preset : 'platform';
  }

  if (body.themePrimary !== undefined) {
    if (body.themePrimary === null) {
      updates.theme_primary = null;
    } else {
      const isPaidPlan = org.planId !== 'tournament';
      if (!isPaidPlan) {
        return NextResponse.json(
          { error: 'Custom colors require Tournament Plus or higher' },
          { status: 403 }
        );
      }
      const hex = String(body.themePrimary);
      if (!HEX_RE.test(hex)) {
        return NextResponse.json({ error: 'Invalid hex color for themePrimary' }, { status: 400 });
      }
      updates.theme_primary = hex;
    }
  }

  if (body.themeAccent !== undefined) {
    if (body.themeAccent === null) {
      updates.theme_accent = null;
    } else {
      const isPaidPlan = org.planId !== 'tournament';
      if (!isPaidPlan) {
        return NextResponse.json(
          { error: 'Custom colors require Tournament Plus or higher' },
          { status: 403 }
        );
      }
      const hex = String(body.themeAccent);
      if (!HEX_RE.test(hex)) {
        return NextResponse.json({ error: 'Invalid hex color for themeAccent' }, { status: 400 });
      }
      updates.theme_accent = hex;
    }
  }

  if (body.themeFont !== undefined) {
    const font = String(body.themeFont);
    const isPaidPlan = org.planId !== 'tournament';
    if (!isPaidPlan && font !== 'system') {
      return NextResponse.json(
        { error: 'Custom fonts require Tournament Plus or higher' },
        { status: 403 }
      );
    }
    updates.theme_font = VALID_FONTS.has(font) ? font : 'system';
  }

  if (body.themeCardStyle !== undefined) {
    const style = String(body.themeCardStyle);
    updates.theme_card_style = VALID_CARD_STYLES.has(style) ? style : 'default';
  }

  // Public tournament pages Stage 1a: the club's rule for its tournaments' look (lib/tournament-look.ts). It means nothing
  // without a club layer, so it is refused on a plan without the public site for EVERYONE — the owner included, whom
  // clubLookEditor lets through on any plan.
  if (body.tournamentLookPolicy !== undefined) {
    if (!hasModuleEntitlement(org, 'module_public_site')) {
      return NextResponse.json({ error: 'The tournaments rule comes with the public site.' }, { status: 403 });
    }
    const policy = parseTournamentLookPolicy(body.tournamentLookPolicy);
    if (!policy) return NextResponse.json({ error: 'Invalid tournamentLookPolicy' }, { status: 400 });
    updates.tournament_look_policy = policy;
  }

  if (body.requireScoreFinalization !== undefined) {
    updates.require_score_finalization = Boolean(body.requireScoreFinalization);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }

  const { data: updated, error } = await supabaseAdmin
    .from('organizations')
    .update(updates)
    .eq('id', org.id)
    .select('name, slug, logo_url, is_public, is_discoverable, theme_preset, theme_primary, theme_accent, hero_banner_url, theme_font, theme_card_style, require_score_finalization, tournament_look_policy')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // A stock logo wears the club's main colour, so a colour save makes it again (lib/stock-logo-render.ts).
  // An uploaded logo, the same colour, or a save that touches no colour passes through untouched.
  let logoUrl: string | null = updated.logo_url ?? null;
  if ('theme_preset' in updates || 'theme_primary' in updates || 'theme_accent' in updates) {
    try {
      logoUrl = await remakeStockLogoForTheme(org.id, logoUrl, resolveTheme(updated.theme_preset, updated.theme_primary, updated.theme_accent));
    } catch (err) {
      // The settings saved; the logo keeps its old colour until the next colour save or pick.
      void captureError(err, { route: '/api/admin/org-settings', method: 'PATCH', statusCode: 200, severity: 'warning' });
    }
  }

  return NextResponse.json({
    name:                     updated.name,
    slug:                     updated.slug,
    logoUrl:                  logoUrl,
    isPublic:                 updated.is_public,
    // A09 (Club Tier Stage 1), additive: the directory flag, and what it means in effect. The
    // directory lists an org only while its public site is ON, so the switch reads off (and the
    // screen greys it) whenever the site is off — the stored choice returns with the site.
    isDiscoverable:           updated.is_discoverable ?? true,
    listedInDirectory:        Boolean(updated.is_public) && (updated.is_discoverable ?? true),
    themePreset:              updated.theme_preset              ?? 'platform',
    themePrimary:             updated.theme_primary             ?? null,
    themeAccent:              updated.theme_accent              ?? null,
    heroBannerUrl:            updated.hero_banner_url           ?? null,
    themeFont:                updated.theme_font                ?? 'system',
    themeCardStyle:           updated.theme_card_style          ?? 'default',
    requireScoreFinalization: updated.require_score_finalization ?? false,
    tournamentLookPolicy:     sanitizeTournamentLookPolicy(updated.tournament_look_policy),
  });
}, { route: '/api/admin/org-settings' });
