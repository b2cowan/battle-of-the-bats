import { NextResponse } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { writePlatformAuditLog } from '@/lib/platform-audit';
import { withObservability } from '@/lib/observability';
import { scheduledCall } from '@/lib/cron-auth';
import {
  clearPhotosPastTheirClock, drainPhotoRemovals, pruneSendRefusals, removeStrayPhotoFiles, tidyChildRecordNos,
} from '@/lib/club-photos-sweep';

/**
 * THE CLUB PHOTO CLEAR-OUT (Club Website Stage 3, Session 3F; the upcoming Privacy Policy §9). In five parts, each on its own so
 * one failing never keeps another past its day (`lib/club-photos-sweep.ts` holds what each does):
 *   1. a photo past its clock (12 months after it was sent or last shown; 90 days after a family's No or our staff's take-off)
 *      and on no page is deleted;
 *   2. a "photo shelf was full" refusal is deleted 90 days after it was made;
 *   3. every file the database queued is removed from the private bucket;
 *   4. a bucket file with no photo row, older than a day, is removed;
 *   5. a No kept on a child's own record is deleted once no photo it covers is left (item 4h, N4; after part 1).
 * Idempotent. Runs whether or not the photo switch is on: retention is about what is stored.
 *
 * Callers: the pg_cron scheduler (via x-cron-secret and its receipt) or a person with `run_jobs`, by hand. The schedule is its
 * own migration, made on the owner's word (shared automation, AGENCY_RULES): mig 571 `club-photos-sweep`, nightly at 09:13 GMT.
 * Where it does not exist, nothing clears by the clock and the upcoming Privacy Policy's retention sentences are not true, so
 * the photo switch stays off there (`lib/club-photos-switch.ts`; production's order is in `MANUAL_PROD_STEPS.json`).
 */
export const maxDuration = 60;

export const POST = withObservability(async (req: Request) => {
  const { machine, refused } = await scheduledCall(req);
  if (refused) return refused;
  let actor = 'cron-scheduler';
  if (!machine) {
    const auth = await requirePlatformPower('run_jobs');
    if (auth.response) return auth.response;
    actor = auth.user.email ?? 'platform-admin';
  }
  let cleared = 0, onAPage = 0, refusals = 0, drained = 0, scanned = 0, strays = 0, failed = 0, childNos = 0;
  let error: string | null = null;
  const fail = (message: string, e: unknown) => {
    console.error(`[club-photos-sweep] ${message}:`, (e as { code?: string })?.code ?? 'no code');
    error = error ?? message;
  };
  try {
    ({ cleared, onAPage } = await clearPhotosPastTheirClock());
  } catch (e) { fail('the photo clock failed', e); }
  try {
    refusals = await pruneSendRefusals();
  } catch (e) { fail('the refusal clean-up failed', e); }
  // After part 1, so the files it just queued go in the same run.
  try {
    drained = await drainPhotoRemovals();
  } catch (e) { fail('stored files were not removed', e); }
  try {
    ({ scanned, removed: strays, failed } = await removeStrayPhotoFiles());
  } catch (e) { fail('the stray-file scan failed', e); }
  // After part 1, so a No whose last photo just went goes in the same run.
  try {
    childNos = await tidyChildRecordNos();
  } catch (e) { fail('the child-record No clean-up failed', e); }
  // Counts only: never a path, a photo id, a name or a club.
  await writePlatformAuditLog(actor, null, 'club_photos_sweep', 'result', null, { cleared, onAPage, refusals, drained, scanned, strays, failed, childNos, error });
  const ok = !error && failed === 0;
  return NextResponse.json({ ok, cleared, onAPage, refusals, drained, scanned, strays, failed, childNos, error }, { status: ok ? 200 : 207 });
}, { route: '/api/platform-admin/club-photos-sweep' });
