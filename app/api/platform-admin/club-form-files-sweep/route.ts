import { NextResponse } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { writePlatformAuditLog } from '@/lib/platform-audit';
import { withObservability } from '@/lib/observability';
import { scheduledCall } from '@/lib/cron-auth';
import { sweepWaitingFiles } from '@/lib/club-form-family';
import { clearStorageRemovals, runRetentionSweep, REMOVALS_PER_ROUND } from '@/lib/club-form-staff';
import { runEventSignupSweep, runHeldSpotRelease, runUnpaidEmailSweep } from '@/lib/club-event-signup-server';
import { runCampOfferLapse, runCampSweep } from '@/lib/club-camp-signup-server';

/**
 * FAMILY FILES THAT NEVER JOINED A SIGN-UP, DELETED (Board Ready Stage 4 Part 2; ruling 9: "a file never attached to a
 * sign-up is deleted within a day"). A family's file goes up the moment it is chosen and waits for its sign-up; one still
 * waiting after 12 hours is deleted, stored file first, then its row (`sweepWaitingFiles`). Run every 6 hours, so none
 * outlives 18. Each family upload also sweeps a few as a backstop. Idempotent.
 *
 * Board Ready Stage 4 Part 3 widened the same run (owner call 1, "as recommended" 2026-11-20; one schedule, not two):
 *   - ruling 10: family files and health answers are removed 90 days after the season is marked finished, or 120 days
 *     after its last day when it never is (mig 518 `club_form_retention_sweep`; the record then reads "Removed {date}");
 *   - every stored file whose row went — a deleted registration, a season-delete cascade, a question delete, a replaced
 *     file whose delete failed, the files the clock just removed — is deleted from storage (mig 518's removal list; F7).
 *   - Board Ready Stage 5 Part 3 ruling 6 (mig 569 `club_event_signup_sweep`): a club event's free sign-ups (the people, the
 *     contact and every answer) are removed 90 days after the event's last day and 30 days after a cancel not put back; the
 *     event keeps the count. Its own part, so a failure elsewhere never keeps a sign-up past its day.
 *   - Board Ready Stage 5 Part 4 (mig 606 `club_event_unpaid_email_sweep`): the email address a club event's payment page was
 *     opened with is emptied 90 days after the page opened when nobody paid (the paid and clearing records keep their payer).
 *   - Board Ready Stage 7 Session 3 (mig 666): a camp's offers past their last day lapse and go to the next child, each with
 *     its email (C22), BEFORE the camp clean-up (C13: the sign-up 90 days after the camp, a decline 30 days after, a child never
 *     placed 30 days after). Each its own step. The clean-up runs whether camps are switched on or not (/legal S3 A5: it only
 *     deletes) and keeps a sign-up owed money back until it is settled (mig 671); the lapse waits while camps are held, as its
 *     offer emails do (/review 2026-12-23).
 * Until the schedule runs, nothing is removed by the clock: the Privacy Policy carries no retention sentence until then.
 *
 * Callers: the pg_cron scheduler (via x-cron-secret; the schedule is its own migration, created only on the owner's yes)
 * or a person with `run_jobs`, by hand (the walk on dev, where no scheduler calls the local server).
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
  let removed = 0, failed = 0;
  // Every failing step and its Postgres code, never a message (a message can carry a value).
  const errors: { step: string; code: string }[] = [];
  const miss = (step: string, e: unknown) => {
    const code = (e as { code?: unknown })?.code;
    errors.push({ step, code: typeof code === 'string' ? code.slice(0, 32) : 'no code' });
  };
  try {
    // A backlog clears in bounded rounds within one call.
    for (let round = 0; round < 10; round++) {
      const r = await sweepWaitingFiles();
      removed += r.removed;
      failed += r.failed;
      if (r.removed + r.failed < 200 || r.failed) break;
    }
  } catch (e) {
    console.error('[club-form-files-sweep] failed:', (e as { code?: string })?.code ?? 'no code');
    miss('waiting-files', e);
  }
  // Each part runs even when an earlier one failed: a stuck upload must not keep a health answer past its day.
  let retained = 0, cleared = 0;
  try {
    retained = await runRetentionSweep();
  } catch (e) {
    console.error('[club-form-files-sweep] the retention clock failed:', (e as { code?: string })?.code ?? 'no code');
    miss('retention', e);
  }
  try {
    for (let round = 0; round < 10; round++) {
      const n = await clearStorageRemovals();
      cleared += n;
      if (n < REMOVALS_PER_ROUND) break;
    }
  } catch (e) {
    console.error('[club-form-files-sweep] stored files were not deleted:', (e as { code?: string })?.code ?? 'no code');
    miss('storage-removal', e);
  }
  // Board Ready Stage 5 Part 4 (ruling 7): unpaid holds that ran out are released, each with its one email, BEFORE the
  // clean-up (so a sign-up the clean-up removes was released and told first). Paid events only exist where they were open;
  // anywhere else this finds nothing.
  let released = 0;
  try {
    released = (await runHeldSpotRelease()).released;
  } catch (e) {
    console.error('[club-form-files-sweep] the held-spot release failed:', (e as { code?: string })?.code ?? 'no code');
    miss('held-spot-release', e);
  }
  let signups = 0;
  try {
    signups = await runEventSignupSweep();
  } catch (e) {
    console.error('[club-form-files-sweep] the event sign-up clean-up failed:', (e as { code?: string })?.code ?? 'no code');
    miss('event-signup-cleanup', e);
  }
  // Mig 606: the email address an unpaid event payment page was opened with is emptied 90 days after the page opened. Its own
  // step, so a failure above never keeps an address past its day (and this one never holds up the others).
  let unpaidEmails = 0;
  try {
    unpaidEmails = await runUnpaidEmailSweep();
  } catch (e) {
    console.error('[club-form-files-sweep] the unpaid payment page email clean-up failed:', (e as { code?: string })?.code ?? 'no code');
    miss('unpaid-email-cleanup', e);
  }
  // Board Ready Stage 7 Session 3 (C22): lapse the camp offers past their last day first (the next child is offered and both
  // families are emailed), so a sign-up the clean-up then removes was told first. Its own step, as every part is.
  let campLapsed = 0, campOffered = 0;
  try {
    const r = await runCampOfferLapse();
    campLapsed = r.lapsed;
    campOffered = r.offered;
  } catch (e) {
    console.error('[club-form-files-sweep] the camp offer lapse failed:', (e as { code?: string })?.code ?? 'no code');
    miss('camp-offer-lapse', e);
  }
  // C13: the camp clean-up (mig 666 `club_camp_sweep`).
  let campSignups = 0;
  try {
    campSignups = await runCampSweep();
  } catch (e) {
    console.error('[club-form-files-sweep] the camp sign-up clean-up failed:', (e as { code?: string })?.code ?? 'no code');
    miss('camp-signup-cleanup', e);
  }
  // Counts only: never a path, a name or a club. `error` is the first failing step, for a reader who wants one word.
  const error = errors[0]?.step ?? null;
  const camps = { campLapsed, campOffered, campSignups };
  await writePlatformAuditLog(actor, null, 'club_form_files_sweep', 'result', null, { removed, failed, retained, cleared, signups, released, unpaidEmails, ...camps, error, errors });
  const ok = errors.length === 0 && failed === 0;
  return NextResponse.json({ ok, removed, failed, retained, cleared, signups, released, unpaidEmails, ...camps, error, errors }, { status: ok ? 200 : 207 });
}, { route: '/api/platform-admin/club-form-files-sweep' });
