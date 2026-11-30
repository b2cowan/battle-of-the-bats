import { NextResponse } from 'next/server';
import { clubLookEditor } from '@/lib/public-site-access';
import { ORG_BANNER_MAX_BYTES, ORG_IMAGE_TYPES } from '@/lib/org-image-limits';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { BANNER_BOX, everyFormatPath, resaveImage, resaveRefusal } from '@/lib/org-image-resave';
import { clubPhotosOn } from '@/lib/club-photos-switch';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { photoPreviewBytes, readPhotoBytes } from '@/lib/club-photos';
import { opensClubPhotos } from '@/lib/club-photos-access';
import { photoNotFound, servePhoto } from '@/lib/club-photos-serve';
import { chooseClubBanner, clubBannerFile, clubBannerState, clubPhotoFile, takeClubBannerDown, uploadClubPhoto } from '@/lib/club-photos-club';
import { COACH_PHOTO_WORDS, PHOTO_SEND_MAX_BYTES } from '@/lib/club-photo-words';
import { PUBLIC_SITE_WORDS } from '@/lib/public-site-words';

/**
 * The club's banner photo (the site editor's Look row).
 *
 * With the photo switch OFF (production until the switch-on release) this is the route it always was: an upload re-saved into
 * the public `org-assets` bucket and its address on `organizations.hero_banner_url`; computers only (owner 2026-11-30: "exactly
 * as today").
 *
 * With the switch ON (Club Website Stage 3 Pass 2, tab 8; F2, /legal MUST-FIX 5) the banner is a photo on the shelf, filed under
 * no team, and is served only through the photo route: nothing new reaches the public bucket.
 *   GET            — the chooser: the shelf banner now and the photos it may use (`?photo={id}` streams one's small copy).
 *   POST JSON      — { photoId }: use this photo (the banner there now goes back to Kept).
 *   POST multipart — an upload: `file`, `key` (the window's id), `tick` = "yes" (nobody can be recognized). It goes into Photos
 *                    under no team, then becomes the banner.
 *   DELETE         — the banner comes down; a shelf photo stays in Photos.
 * Choosing and uploading are for someone with News and Photos; an editor without it sees the banner and may remove it (owner
 * 2026-11-30, 4A).
 * Any of these retires the old public banner, file and address (owner 2026-11-30: an old banner keeps showing, phones too,
 * until the club chooses one from Photos or removes it).
 */
export const dynamic = 'force-dynamic';

/** The switch is on and the plan carries the shelf (S1). */
const shelfBanner = (org: Parameters<typeof hasModuleEntitlement>[0]) => clubPhotosOn() && hasModuleEntitlement(org, 'module_public_site');

/** The old public banner goes: its address first, then its file. Removed means removed: the file goes too, not only the page's
 *  pointer to it (it was left at its public address before 2026-11-27), and only once the club no longer points at it
 *  (best-effort; a missing path is skipped). */
async function retireOldBanner(orgId: string): Promise<{ error: string } | null> {
  const { error } = await supabaseAdmin.from('organizations').update({ hero_banner_url: null }).eq('id', orgId);
  if (error) return { error: error.message };
  await supabaseAdmin.storage.from(BUCKET).remove(everyFormatPath(`${orgId}/hero-banner`));
  return null;
}

export const GET = withObservability(async (req: Request) => {
  const r = await clubLookEditor(req);
  if (r.error) return r.error;
  const { org } = r.ctx;
  const photo = new URL(req.url).searchParams.get('photo');
  if (!shelfBanner(org)) return photo ? photoNotFound() : NextResponse.json({ shelf: false });
  const canChoose = opensClubPhotos(r.ctx, org);
  if (photo) {
    // Without News and Photos, the one picture the door shows is the banner there now.
    const file = canChoose
      ? (id: string) => clubBannerFile(org.id, id)
      : async (id: string) => (id === (await clubBannerState(org.id)).current ? clubPhotoFile(org.id, id) : null);
    return servePhoto(photo, { photoToServe: file, readPhoto: async path => photoPreviewBytes(await readPhotoBytes(path)) });
  }
  const state = await clubBannerState(org.id);
  return NextResponse.json({ shelf: true, canChoose, current: state.current, choices: canChoose ? state.choices : [] });
}, { route: '/api/admin/org-hero-banner' });

/** The switch-on POST: a choice from Photos, or an upload into Photos that becomes the banner. */
async function shelfPost(req: Request, orgId: string, userId: string): Promise<Response> {
  let photoId: string;
  if ((req.headers.get('content-type') ?? '').includes('application/json')) {
    const body = await req.json().catch(() => null) as { photoId?: unknown } | null;
    if (typeof body?.photoId !== 'string') return NextResponse.json({ error: 'Bad request' }, { status: 400 });
    photoId = body.photoId;
  } else {
    if (Number(req.headers.get('content-length') ?? 0) > PHOTO_SEND_MAX_BYTES + 64 * 1024) {
      return NextResponse.json({ error: PUBLIC_SITE_WORDS.bannerUnreadable }, { status: 413 });
    }
    const form = await req.formData().catch(() => null);
    const file = form?.get('file');
    if (!form || !(file instanceof File) || file.size === 0) return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    if (form.get('tick') !== 'yes') return NextResponse.json({ error: PUBLIC_SITE_WORDS.bannerTickMissing }, { status: 400 });
    if (file.type.startsWith('video/')) return NextResponse.json({ error: COACH_PHOTO_WORDS.video }, { status: 415 });
    if (file.size > PHOTO_SEND_MAX_BYTES) return NextResponse.json({ error: PUBLIC_SITE_WORDS.bannerUnreadable }, { status: 422 });
    const up = await uploadClubPhoto({ orgId, userId, bytes: await file.arrayBuffer(), clientKey: String(form.get('key') ?? ''), file: { kind: 'none' } });
    if (!up.ok) {
      if (up.reason === 'full') return NextResponse.json({ error: PUBLIC_SITE_WORDS.bannerFull }, { status: 409 });
      if (up.reason === 'unreadable') return NextResponse.json({ error: PUBLIC_SITE_WORDS.bannerUnreadable }, { status: 422 });
      return NextResponse.json({ error: PUBLIC_SITE_WORDS.lookFailed }, { status: 500 });
    }
    photoId = up.photoId;
  }
  const placed = await chooseClubBanner(orgId, photoId, userId);
  if (placed === 'refused') return NextResponse.json({ error: PUBLIC_SITE_WORDS.bannerRefused }, { status: 403 });
  if (placed === 'gone') return NextResponse.json({ error: PUBLIC_SITE_WORDS.bannerGone }, { status: 409 });
  const retired = await retireOldBanner(orgId);
  if (retired) return NextResponse.json({ error: retired.error }, { status: 500 });
  return NextResponse.json({ ok: true, photoId });
}

const BUCKET    = 'org-assets';
const MAX_BYTES = ORG_BANNER_MAX_BYTES;
const ALLOWED_MIME: readonly string[] = ORG_IMAGE_TYPES;

async function ensureBucket() {
  const { data: buckets } = await supabaseAdmin.storage.listBuckets();
  const existing = buckets?.find(b => b.name === BUCKET);
  if (existing) {
    if (!existing.public) {
      await supabaseAdmin.storage.updateBucket(BUCKET, { public: true });
    }
    return;
  }
  await supabaseAdmin.storage.createBucket(BUCKET, { public: true });
}

export const POST = withObservability(async (req: Request) => {
  // The owner or an admin changes the club's look (Public site builder, Option A, 2026-10-21; lib/public-site-access.ts).
  const r = await clubLookEditor(req);
  if (r.error) return r.error;
  const { org } = r.ctx;
  if (shelfBanner(org) && !opensClubPhotos(r.ctx, org)) return NextResponse.json({ error: PUBLIC_SITE_WORDS.bannerNeedsPhotos }, { status: 403 });
  if (shelfBanner(org)) return shelfPost(req, org.id, r.ctx.user.id);

  // Plan gate: Tournament Plus and higher only
  if (org.planId === 'tournament') {
    return NextResponse.json(
      { error: 'Hero banner requires Tournament Plus or higher' },
      { status: 403 }
    );
  }

  const formData = await req.formData();
  const file = formData.get('file');

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }

  if (!ALLOWED_MIME.includes(file.type)) {
    return NextResponse.json(
      { error: 'Only JPEG, PNG, and WebP images are allowed' },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'File must be 4 MB or smaller' }, { status: 400 });
  }

  // Opened and saved again before it is stored: a phone photo's location and device details never reach the public address,
  // and the bytes, not the browser's label, decide the type (lib/org-image-resave.ts).
  const made = await resaveImage(await file.arrayBuffer(), BANNER_BOX);
  if (!made.ok) return NextResponse.json({ error: resaveRefusal(made.reason) }, { status: 400 });

  await ensureBucket();

  const path = `${org.id}/hero-banner.${made.ext}`;
  const { error: uploadError } = await supabaseAdmin.storage
    .from(BUCKET)
    .upload(path, made.bytes, { contentType: made.contentType, upsert: true });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }
  // A banner stored before under another format would stay at its public address: it goes (best-effort; a missing one is skipped).
  await supabaseAdmin.storage.from(BUCKET).remove(everyFormatPath(`${org.id}/hero-banner`).filter(p => p !== path));

  const { data: urlData } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(path);
  // Version stamp, as the logos have: the address is stable across a replacement in the same format, so without it a browser
  // keeps showing the old photo.
  const heroBannerUrl = `${urlData.publicUrl}?v=${Date.now()}`;

  const { error: dbError } = await supabaseAdmin
    .from('organizations')
    .update({ hero_banner_url: heroBannerUrl })
    .eq('id', org.id);

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ heroBannerUrl });
}, { route: '/api/admin/org-hero-banner' });

export const DELETE = withObservability(async (req: Request) => {
  // The owner or an admin changes the club's look (Public site builder, Option A, 2026-10-21; lib/public-site-access.ts).
  const r = await clubLookEditor(req);
  if (r.error) return r.error;
  const { org } = r.ctx;
  if (shelfBanner(org)) await takeClubBannerDown(org.id, r.ctx.user.id);
  const retired = await retireOldBanner(org.id);
  return retired ? NextResponse.json({ error: retired.error }, { status: 500 }) : NextResponse.json({ ok: true });
}, { route: '/api/admin/org-hero-banner' });
