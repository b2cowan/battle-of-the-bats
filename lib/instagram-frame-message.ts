/**
 * Instagram's own post frame tells its parent page its height: `{type:'MEASURE', details:{height}}`, as a string of JSON or an
 * object. This reads THAT and nothing else (Club Website Stage 4 add-on; `lib/use-instagram-frame.tsx` checks the sender first:
 * origin https://www.instagram.com AND the frame's own window). A MEASURE under 20 px counts as none: the build spike's dead post
 * drew at 2 px, which nobody would see, and "Instagram didn't load here" is the honest line.
 */
export const INSTAGRAM_ORIGIN = 'https://www.instagram.com';
const MIN_HEIGHT = 20;

export function measuredHeight(data: unknown): number | null {
  let msg: unknown = data;
  if (typeof data === 'string') {
    try { msg = JSON.parse(data); } catch { return null; }
  }
  if (!msg || typeof msg !== 'object') return null;
  const m = msg as { type?: unknown; details?: { height?: unknown } | null };
  if (m.type !== 'MEASURE') return null;
  const h = m.details?.height;
  return typeof h === 'number' && Number.isFinite(h) && h >= MIN_HEIGHT && h <= 10_000 ? Math.ceil(h) : null;
}
