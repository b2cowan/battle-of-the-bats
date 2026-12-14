/**
 * lib/in-batches.ts — run a send over many items a batch at a time (dependency-free for `node --test`).
 *
 * Sends on a request path are AWAITED (our host, Amplify, has no waitUntil: a send still running when the reply goes is
 * frozen and lost; Hosting dropped-sends, 2026-12-13). Waiting for them one after another makes an action as slow as
 * every send added up; firing them all at once can open hundreds of connections or meet a provider's per-second limit.
 * A batch at a time is the middle: the family schedule emails' shape (lib/family-notify.ts), shared here by the fan push,
 * the game-day reminders and the per-team staff notices.
 */

/** Staff notices sent at once when one action raises one per team (each `notify` reads every recipient's settings and
 *  writes a bell, a push and an email each). */
export const STAFF_NOTICE_BATCH = 8;

/**
 * Run `work` over every item, at most `size` at once, a batch after a batch; resolve when all have settled. Never
 * throws: a rejected (or synchronously throwing) item is settled with the rest, so give `work` its own logging.
 */
export async function inBatches<T>(items: readonly T[], size: number, work: (item: T) => Promise<unknown>): Promise<void> {
  const n = Number.isFinite(size) && size >= 1 ? Math.floor(size) : 1;
  for (let i = 0; i < items.length; i += n) {
    await Promise.allSettled(items.slice(i, i + n).map(item => Promise.resolve().then(() => work(item))));
  }
}
