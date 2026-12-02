import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { CLUB_PHOTO_BUCKET } from './club-photos';
import { chunked } from './supabase-paging';
import { isUuid } from './utils';

/**
 * THE CLUB PHOTO CLEAR-OUT (Club Website Stage 3, Session 3F; build prompt item 4). Five parts, run by
 * `app/api/platform-admin/club-photos-sweep/route.ts`, each on its own so one failing never keeps another past its day:
 *
 *   1. `clearPhotosPastTheirClock`  a photo whose `clear_after` has passed AND that is on no page is deleted (the row; the
 *      database queues its file). `clear_after` is the only clock: 12 months after it was sent or last shown (mig 559), pulled to
 *      90 days after a family's No or our staff's take-off (mig 566). "A photo on a page never clears": a live placement
 *      (taken down and taken off both null) keeps it, however old its clock — a News post's place only while the post is on
 *      the site (owner 2026-12-01: a draft is not a page). A `removed` row (the club's Delete keeps the row so
 *      the sender reads "Removed by the club"; its file is already queued) is deleted by the same clock: it has no picture, and
 *      nothing else ever deletes it. The row going takes the photo's answers' links with it (subjects, placements, staff requests
 *      cascade); no trigger refuses a delete (mig 559/566 guard INSERT and UPDATE only).
 *   2. `pruneSendRefusals`          a "shelf was full" refusal is deleted 90 days after it was made (mig 563; Privacy Policy §9).
 *   3. `drainPhotoRemovals`         every file the database queued (`photo_storage_removals`, mig 559) is removed from the private
 *      bucket, then its line; a file that could not be removed stays queued for the next run.
 *   4. `removeStrayPhotoFiles`      a bucket file with no `photos` row and not queued: the upload runs BEFORE its row is written
 *      (`savePhotoFile`), so only a file older than a day is touched.
 *   5. `tidyChildRecordNos`         a No kept on a child's own record (mig 576, item 4h) is deleted once no photo it covers is
 *      left (N4: a photo with a subject naming the child and no roster place, not deleted). The club's Delete runs the same
 *      database function for its own club at once; this catches every other way a photo goes (part 1 included).
 *
 * It runs whether or not the photo switch is on: retention is about what is stored. Counts only, everywhere: a log line or a
 * result never carries a path, a photo id or a club.
 */

/** Photos looked at per read, and how many reads one run makes. */
const CLEAR_PAGE = 500;
const CLEAR_MAX_PAGES = 20;
/** `.in()` lists ride in the request's address: split them. */
const IN_CHUNK = 100;
/** A send-refusal row is kept this long (days). */
const REFUSAL_DAYS = 90;
/** A file with no row is left alone this long after it was written (hours). */
const STRAY_GRACE_HOURS = 24;
/** How many queued files one drain round clears, and how many rounds one run makes. */
const PHOTO_REMOVALS_PER_ROUND = 500;
const PHOTO_REMOVAL_ROUNDS = 10;
/** Bucket files looked at in one run (a full shelf is 2,000 photos, so about ten full clubs a run; clubs are taken in a rotation). */
const STRAY_SCAN_BUDGET = 20000;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Part 1. Returns how many photos were deleted and how many were kept because a page shows them. */
export async function clearPhotosPastTheirClock(now: Date = new Date()): Promise<{ cleared: number; onAPage: number }> {
  const cutoff = now.toISOString();
  let cleared = 0;
  let onAPage = 0;
  // Keyset by id: a photo kept on a page stays in the candidates, so a plain "first N" would read the same ones every run.
  let cursor: string | null = null;
  for (let page = 0; page < CLEAR_MAX_PAGES; page++) {
    let query = supabaseAdmin.from('photos').select('id').lt('clear_after', cutoff).order('id').limit(CLEAR_PAGE);
    if (cursor) query = query.gt('id', cursor);
    const { data, error } = await query;
    if (error) throw error;
    const ids = ((data ?? []) as { id: string }[]).map(r => r.id);
    if (ids.length === 0) break;
    cursor = ids[ids.length - 1];

    const live = new Set<string>();
    for (const chunk of chunked(ids, IN_CHUNK)) {
      const placed = await supabaseAdmin.from('photo_placements').select('photo_id, place, news_posts(state)')
        .in('photo_id', chunk).is('taken_down_at', null).is('taken_off_at', null);
      if (placed.error) throw placed.error;
      // A News place keeps a photo only while its post is ON THE SITE (owner 2026-12-01, Club Website Stage 4): a draft is
      // not a page, so a draft's photo keeps its 12-month clock and leaves the draft when the clock runs out.
      for (const p of (placed.data ?? []) as unknown as { photo_id: string; place: string; news_posts: { state: string } | null }[]) {
        if (p.place !== 'news' || p.news_posts?.state === 'on_site') live.add(p.photo_id);
      }
    }
    const clearable = ids.filter(id => !live.has(id));
    onAPage += ids.length - clearable.length;
    for (const chunk of chunked(clearable, IN_CHUNK)) {
      // The clock is asked again in the delete itself: a photo whose clock moved since the read is not touched.
      const { data: gone, error: delError } = await supabaseAdmin.from('photos').delete()
        .in('id', chunk).lt('clear_after', cutoff).select('id');
      if (delError) throw delError;
      cleared += gone?.length ?? 0;
    }
    if (ids.length < CLEAR_PAGE) break;
  }
  return { cleared, onAPage };
}

/** Part 5. Returns how many child-record Nos went (every club, one statement: `photo_child_nos_tidy`, mig 576). */
export async function tidyChildRecordNos(): Promise<number> {
  const { data, error } = await supabaseAdmin.rpc('photo_child_nos_tidy', { p_org_id: null });
  if (error) throw error;
  return typeof data === 'number' ? data : 0;
}

/** Part 2. Returns how many refusal rows went. */
export async function pruneSendRefusals(now: Date = new Date()): Promise<number> {
  const before = new Date(now.getTime() - REFUSAL_DAYS * DAY_MS).toISOString();
  const { error, count } = await supabaseAdmin.from('photo_send_refusals').delete({ count: 'exact' }).lt('created_at', before);
  if (error) throw error;
  return count ?? 0;
}

/** Part 3, one round: the oldest queued files removed from the bucket, then their lines. Returns how many it cleared. */
async function clearPhotoRemovals(): Promise<number> {
  const { data, error } = await supabaseAdmin.from('photo_storage_removals').select('path').order('created_at')
    .limit(PHOTO_REMOVALS_PER_ROUND);
  if (error) throw error;
  const paths = ((data ?? []) as { path: string }[]).map(r => r.path);
  if (paths.length === 0) return 0;
  // A failed removal throws before any line is deleted: every file stays queued for the next run.
  const { error: rmError } = await supabaseAdmin.storage.from(CLUB_PHOTO_BUCKET).remove(paths);
  if (rmError) throw rmError;
  // In short lists, as every `.in()` here: 500 paths in one address is far past what a request line carries.
  for (const chunk of chunked(paths, IN_CHUNK)) {
    const { error: delError } = await supabaseAdmin.from('photo_storage_removals').delete().in('path', chunk);
    if (delError) throw delError;
  }
  return paths.length;
}

/** Part 3: rounds until the queue is empty or the run's rounds are spent. */
export async function drainPhotoRemovals(): Promise<number> {
  let total = 0;
  for (let round = 0; round < PHOTO_REMOVAL_ROUNDS; round++) {
    const n = await clearPhotoRemovals();
    total += n;
    if (n < PHOTO_REMOVALS_PER_ROUND) break;
  }
  return total;
}

type StoredObject = { id?: string | null; name: string; created_at?: string | null };

/** Of these bucket paths, the ones with no `photos` row and no queue line. */
async function unclaimed(paths: string[]): Promise<string[]> {
  const claimed = new Set<string>();
  for (const chunk of chunked(paths, IN_CHUNK)) {
    const [rows, queued] = await Promise.all([
      supabaseAdmin.from('photos').select('storage_path').in('storage_path', chunk),
      supabaseAdmin.from('photo_storage_removals').select('path').in('path', chunk),
    ]);
    if (rows.error) throw rows.error;
    if (queued.error) throw queued.error;
    for (const r of (rows.data ?? []) as { storage_path: string }[]) claimed.add(r.storage_path);
    for (const r of (queued.data ?? []) as { path: string }[]) claimed.add(r.path);
  }
  return paths.filter(p => !claimed.has(p));
}

const LIST_PAGE = 1000;

/** Every name in one listing of the bucket (a folder or the top), page by page, up to `max` entries. */
async function listAll(folder: string, sortBy: { column: string; order: 'asc' | 'desc' }, max: number): Promise<StoredObject[]> {
  const out: StoredObject[] = [];
  for (let offset = 0; out.length < max; offset += LIST_PAGE) {
    const { data, error } = await supabaseAdmin.storage.from(CLUB_PHOTO_BUCKET).list(folder, { limit: LIST_PAGE, offset, sortBy });
    if (error) throw error;
    const rows = (data ?? []) as StoredObject[];
    out.push(...rows);
    if (rows.length < LIST_PAGE) break;
  }
  return out;
}

/**
 * Part 4. Bucket files (`{club}/{photo}.jpg`) with no `photos` row, written more than a day ago and not already queued, are
 * removed. A run looks at a bounded number of files, taking the clubs in a rotation that moves each day, so every club is
 * reached. A club's folder that fails is counted and the next one still runs.
 */
export async function removeStrayPhotoFiles(now: Date = new Date()): Promise<{ scanned: number; removed: number; failed: number }> {
  const oldEnough = now.getTime() - STRAY_GRACE_HOURS * 60 * 60 * 1000;
  // Folders have no id; the top level holds one folder per club.
  const top = await listAll('', { column: 'name', order: 'asc' }, 5000);
  const folders = top.filter(o => !o.id && isUuid(o.name)).map(o => o.name);
  const start = folders.length ? Math.floor(now.getTime() / DAY_MS) % folders.length : 0;
  const order = folders.slice(start).concat(folders.slice(0, start));

  let scanned = 0;
  let removed = 0;
  let failed = 0;
  for (const folder of order) {
    if (scanned >= STRAY_SCAN_BUDGET) break;
    try {
      const files = await listAll(folder, { column: 'created_at', order: 'asc' }, STRAY_SCAN_BUDGET - scanned);
      scanned += files.length;
      // A file with no readable date is treated as new: never removed on a guess.
      const candidates = files
        .filter(f => !!f.id && /\.jpg$/.test(f.name) && f.created_at && Date.parse(f.created_at) < oldEnough)
        .map(f => `${folder}/${f.name}`);
      const strays = await unclaimed(candidates);
      // Removed after the whole folder is read, never between its pages (a removal would shift the next page).
      for (const chunk of chunked(strays, PHOTO_REMOVALS_PER_ROUND)) {
        const { error } = await supabaseAdmin.storage.from(CLUB_PHOTO_BUCKET).remove(chunk);
        if (error) { failed += chunk.length; continue; }
        removed += chunk.length;
      }
    } catch (e) {
      failed += 1;
      console.error('[club-photos-sweep] a club folder could not be swept:', (e as { code?: string })?.code ?? 'no code');
    }
  }
  return { scanned, removed, failed };
}
