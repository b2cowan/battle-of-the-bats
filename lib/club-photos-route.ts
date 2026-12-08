import 'server-only';
import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized } from './api-auth';
import { clubPhotosOn } from './club-photos-switch';
import { opensClubPhotos, recordsPhotoAnswers } from './club-photos-access';

type Ctx = NonNullable<Awaited<ReturnType<typeof getAuthContextWithRole>>>;

/** This seat opens the club's News and Photos: the switch on, then the seat (Q1, Q5, S1). The one spelling of the door, for a route
 *  that needs to know without being that door (the trophy case's News lines, 8C-2). */
export const opensClubNews = (ctx: Ctx): boolean => clubPhotosOn() && opensClubPhotos(ctx, ctx.org);

/**
 * THE ONE DOOR TO THE CLUB'S PHOTO ROUTES (Session 3E). The switch on (Q1), then "News and Photos" on a plan with the public site
 * (Q5, S1); `record` also needs an owner or admin (/legal S2). A refusal is a plain 404 with no reason, the same for "photos are
 * off" and "not yours", so a route never says which.
 */
export async function clubPhotoRoute(req: Request, opts: { record?: boolean } = {}): Promise<{ ctx: Ctx; records: boolean; error?: never } | { ctx?: never; records?: never; error: Response }> {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { error: unauthorized() };
  const notFound = { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) };
  if (!opensClubNews(ctx)) return notFound;
  const records = recordsPhotoAnswers(ctx, ctx.org);
  if (opts.record && !records) return notFound;
  return { ctx, records };
}
