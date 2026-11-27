/**
 * What the photo route answers (Club Website Stage 3, Session 3B, Q2). Kept apart from the route so the unit tests can prove
 * the answer without a database: the route passes the real rule (`photoToServe` in lib/club-photos.ts) and the real read.
 *
 *  · The bytes stream through the server after the rule passes. NO SIGNED LINK, ever: a link made before a No would still open
 *    after it.
 *  · ONE "not found" for a photo that doesn't exist, one that may not show, a bad id and a failed read — nothing tells a caller
 *    which, so a photo id can't be probed for whether a family said no.
 *  · `Cache-Control: no-store` on every answer, so a browser or the CDN never keeps a copy that outlives a No;
 *    `X-Robots-Tag: noindex` so a search engine never lists one.
 */

export const PHOTO_RESPONSE_HEADERS: Readonly<Record<string, string>> = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow, noimageindex',
  'X-Content-Type-Options': 'nosniff',
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isPhotoId = (id: string): boolean => UUID_RE.test(id);

export interface PhotoServeDeps {
  /** The one rule: the storage path when the photo may show now, else null. */
  photoToServe(photoId: string): Promise<{ storagePath: string } | null>;
  /** The private bucket read: the bytes, or null when the read fails. */
  readPhoto(storagePath: string): Promise<ArrayBuffer | null>;
}

/** The single not-found every refusal returns. */
export function photoNotFound(): Response {
  return new Response('Not found', { status: 404, headers: { ...PHOTO_RESPONSE_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' } });
}

export async function servePhoto(photoId: string, deps: PhotoServeDeps): Promise<Response> {
  if (!isPhotoId(photoId)) return photoNotFound();
  let found: { storagePath: string } | null;
  try {
    found = await deps.photoToServe(photoId);
  } catch {
    return photoNotFound();
  }
  if (!found) return photoNotFound();
  const bytes = await deps.readPhoto(found.storagePath).catch(() => null);
  if (!bytes) return photoNotFound();
  return new Response(bytes, { status: 200, headers: { ...PHOTO_RESPONSE_HEADERS, 'Content-Type': 'image/jpeg' } });
}
