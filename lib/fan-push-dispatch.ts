/**
 * lib/fan-push-dispatch.ts — send one fan push to many devices, a batch at a time (dependency-free for `node --test`).
 *
 * The fan alerts (lib/fan-notify.ts) are AWAITED inside the request that triggers them: our host (Amplify) has no
 * waitUntil, so a send still running when the reply goes is frozen and lost (proven on staging 2026-12-12, a score save
 * sent no alert at all). Waiting one device after another would make a score save as slow as every push added up, so
 * devices go FAN_PUSH_CONCURRENCY at a time (lib/in-batches.ts). lib/fan-notify.ts supplies the database and push steps;
 * this file owns the order and the never-throw rules, so they can be tested without either.
 */
import { inBatches } from './in-batches';

/** Devices sent to at once. Production's largest following is a handful of devices per team (2026-12-13 counts). */
export const FAN_PUSH_CONCURRENCY = 10;

/** The steps the dispatcher runs for each device; any of them may throw, and none of that escapes. */
export interface FanPushSteps<T> {
  /** Deliver to one device. A thrown error with `statusCode` 410/404 means the device is gone. */
  send: (target: T) => Promise<void>;
  /** After a delivery: the device was used now. */
  markUsed: (target: T) => Promise<void>;
  /** After a 410/404: forget the device (routine clean-up, not a failure). */
  removeDead: (target: T) => Promise<void>;
  /** Any other failure: log and record it (best-effort). */
  reportFailure: (target: T, err: unknown, statusCode: number | undefined) => Promise<void>;
}

/** One row per endpoint, the first seen kept: a device can hold BOTH a legacy anonymous row and an account
 *  registration, and the account row (listed first) wins. */
export function dedupeByEndpoint<T extends { endpoint: string }>(targets: readonly T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const t of targets) {
    if (seen.has(t.endpoint)) continue;
    seen.add(t.endpoint);
    out.push(t);
  }
  return out;
}

/** Swallow a best-effort step's failure: clean-up and reporting must never fail the send or the request. */
async function quietly(step: () => Promise<void>, what: string) {
  try {
    await step();
  } catch (err) {
    console.error(`[fan-push-dispatch] ${what} failed (ignored):`, err);
  }
}

/**
 * Send to every distinct device, `concurrency` at a time, and resolve once all have finished. Never throws.
 * Returns { sent, failed }: failed counts unexpected errors only, never a gone device's clean-up.
 */
export async function dispatchFanPush<T extends { endpoint: string }>(
  targets: readonly T[],
  steps: FanPushSteps<T>,
  concurrency: number = FAN_PUSH_CONCURRENCY,
): Promise<{ sent: number; failed: number }> {
  let sent = 0;
  let failed = 0;
  const one = async (target: T) => {
    try {
      await steps.send(target);
    } catch (err: unknown) {
      const code = (err as { statusCode?: number } | null)?.statusCode;
      if (code === 410 || code === 404) {
        await quietly(() => steps.removeDead(target), 'dead-device clean-up');
      } else {
        failed++;
        await quietly(() => steps.reportFailure(target, err, code), 'failure report');
      }
      return;
    }
    sent++;
    await quietly(() => steps.markUsed(target), 'last-used refresh');
  };
  await inBatches(dedupeByEndpoint(targets), concurrency, one);
  return { sent, failed };
}
