import { NextResponse } from 'next/server';
import { getLiveClubNotice, getOrgPublicSiteContent, upsertOrgPublicSiteContent } from '@/lib/db';
import { publicSiteEditor } from '@/lib/public-site-access';
import { publicSiteEditorFacts } from '@/lib/public-site-editor-facts';
import { parsePublicSitePatch } from '@/lib/public-site-patch';
import { PUBLIC_SITE_WORDS as W } from '@/lib/public-site-words';
import { withObservability } from '@/lib/observability';
import { GUARDIAN_TIER_ENABLED } from '@/lib/family-guardian';
import { hasModuleEntitlement, isTournamentOnlyWorkspace } from '@/lib/module-entitlements';
import { paidEventsOpen } from '@/lib/paid-events-open';

export const GET = withObservability(async (req: Request) => {
  const r = await publicSiteEditor(req, { write: false });
  if (r.error) return r.error;
  const org = r.ctx.org;

  // The editor (Stage 4c-1) asks for its rows' facts and the live notice too; other callers (onboarding) get the content.
  if (new URL(req.url).searchParams.get('with') === 'editor') {
    const contentRead = getOrgPublicSiteContent(org.id);
    const [content, editor, notice] = await Promise.all([
      contentRead,
      publicSiteEditorFacts(org, contentRead),
      getLiveClubNotice(org.id),
    ]);
    // The Mailing address box: while the guardian tier is on (Stage 4a, O3: family invitations print it), and for a club that
    // has Events while paid events are open (owner 2026-12-16: a priced event takes no sign-up without it).
    const asksMailingAddress = GUARDIAN_TIER_ENABLED
      || (paidEventsOpen() && !isTournamentOnlyWorkspace(org) && hasModuleEntitlement(org, 'module_events'));
    return NextResponse.json({ content: content ?? null, ...editor, notice, asksMailingAddress });
  }
  const content = await getOrgPublicSiteContent(org.id);
  return NextResponse.json(content ?? {});
}, { route: '/api/admin/public-site' });

/**
 * Club Tier Stage 4c-1: each editor card saves itself, so this takes any subset of fields and stores ONLY those. A
 * refused field answers 400 with its name and the reason, and nothing in the request is saved (F05) — the editor shows
 * the reason beside the field. Owner or admin only.
 */
export const PATCH = withObservability(async (req: Request) => {
  const r = await publicSiteEditor(req, { write: true });
  if (r.error) return r.error;

  const body = await req.json().catch(() => null);
  const parsed = parsePublicSitePatch(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error, field: parsed.field }, { status: 400 });
  if (Object.keys(parsed.patch).length === 0) return NextResponse.json({ ok: true, saved: {} });

  try {
    await upsertOrgPublicSiteContent(r.ctx.org.id, parsed.patch);
  } catch (e) {
    console.error('public-site PATCH failed', e);
    return NextResponse.json({ error: W.saveFailed }, { status: 500 });
  }
  // What was stored, so the editor can say "Saved as https://…" and keep the new rows' ids.
  return NextResponse.json({ ok: true, saved: parsed.patch });
}, { route: '/api/admin/public-site' });
