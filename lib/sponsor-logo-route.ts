import 'server-only';
import { NextResponse } from 'next/server';
import { ORG_LOGO_MAX_BYTES } from './org-image-limits';
import { ensureOrgLogoBucket, ORG_LOGO_BUCKET } from './org-logo-storage';
import { newSponsorLogoFileName, parseSponsorLogoUrl, sponsorLogoObjectPath } from './sponsor-logo';
import { prepareSponsorLogo } from './sponsor-logo-image';
import { PUBLIC_SITE_WORDS as W } from './public-site-words';
import { supabaseAdmin } from './supabase-admin';

/**
 * A SPONSOR'S LOGO FILE — the one upload and the one throw-away, behind two doors onto the same list: Sponsorships'
 * Sponsors tab (`/api/admin/sponsorships/sponsors/logo`) and a tournament's Sponsors section (Public tournament pages
 * Part 2, `/api/admin/tournaments/{id}/sponsors/logo`). Each door asks its own gate first and passes the organization.
 *
 * The file is OPENED and re-saved as a small PNG (lib/sponsor-logo-image.ts), never stored as sent, under a random name
 * inside this organization's `sponsors` folder (the Stage 4d pipeline, unchanged), so the address handed back is the only
 * kind a page will ever show. The sponsor is saved separately, by its own route.
 */
export async function uploadSponsorLogo(req: Request, orgId: string): Promise<Response> {
  if (Number(req.headers.get('content-length')) > ORG_LOGO_MAX_BYTES + 64 * 1024) return NextResponse.json({ error: W.logoTooBig }, { status: 400 });
  const formData = await req.formData().catch(() => null);
  const file = formData?.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: W.logoUnreadable }, { status: 400 });
  if (file.size > ORG_LOGO_MAX_BYTES) return NextResponse.json({ error: W.logoTooBig }, { status: 400 });
  const made = await prepareSponsorLogo(Buffer.from(await file.arrayBuffer()), file.type);
  if (!made.ok) return NextResponse.json({ error: made.error }, { status: 400 });
  await ensureOrgLogoBucket();
  const path = sponsorLogoObjectPath(orgId, newSponsorLogoFileName());
  const { error } = await supabaseAdmin.storage.from(ORG_LOGO_BUCKET).upload(path, made.png, { contentType: 'image/png', upsert: false });
  if (error) {
    console.error('sponsorship logo upload failed', error);
    return NextResponse.json({ error: W.logoUploadFailed }, { status: 500 });
  }
  const { data } = supabaseAdmin.storage.from(ORG_LOGO_BUCKET).getPublicUrl(path);
  return NextResponse.json({ logoUrl: data.publicUrl });
}

/**
 * Throw a logo file away: a cancelled new sponsor's upload, or the file a saved edit stopped pointing at. Only one of THIS
 * organization's own sponsor logos (it drives a service-role delete), and never a file a saved sponsor still names.
 */
export async function discardSponsorLogo(req: Request, orgId: string): Promise<Response> {
  const body = (await req.json().catch(() => null)) as { logoUrl?: unknown } | null;
  const logoUrl = typeof body?.logoUrl === 'string' ? body.logoUrl : '';
  const parsed = parseSponsorLogoUrl(logoUrl, orgId);
  if (!parsed) return NextResponse.json({ error: W.logoNotOurs }, { status: 400 });
  const { data, error } = await supabaseAdmin.from('club_sponsors').select('logo_url').eq('org_id', orgId).not('logo_url', 'is', null);
  if (error) return NextResponse.json({ error: W.saveFailed }, { status: 500 });
  // Compared by the file each names, not the string, so the same address written another way still counts as in use.
  const inUse = ((data ?? []) as { logo_url: string }[]).some(s => parseSponsorLogoUrl(s.logo_url, orgId)?.objectPath === parsed.objectPath);
  if (inUse) return NextResponse.json({ error: W.saveFailed }, { status: 409 });
  await supabaseAdmin.storage.from(ORG_LOGO_BUCKET).remove([parsed.objectPath]);
  return NextResponse.json({ ok: true });
}
