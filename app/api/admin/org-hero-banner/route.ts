import { NextResponse } from 'next/server';
import { clubLookEditor } from '@/lib/public-site-access';
import { ORG_BANNER_MAX_BYTES, ORG_IMAGE_TYPES } from '@/lib/org-image-limits';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { BANNER_BOX, everyFormatPath, resaveImage, resaveRefusal } from '@/lib/org-image-resave';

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

  const { error } = await supabaseAdmin
    .from('organizations')
    .update({ hero_banner_url: null })
    .eq('id', org.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Removed means removed: the file goes too, not only the page's pointer to it (it was left at its public address before
  // 2026-11-27). Only once the club no longer points at it; best-effort, a missing path is skipped.
  await supabaseAdmin.storage.from(BUCKET).remove(everyFormatPath(`${org.id}/hero-banner`));

  return NextResponse.json({ ok: true });
}, { route: '/api/admin/org-hero-banner' });
