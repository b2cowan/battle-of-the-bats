/**
 * THE PARTS OUR STAFF'S TAKE-DOWN STEPS SHARE ON THE SERVER (Club Website staff take-down cleanup, item 1). The photo door
 * (`lib/club-photos-staff.ts`), the Instagram door (`lib/club-news-instagram-server.ts`) and the News post / trophy door
 * (`lib/club-site-staff.ts`) read a reason, refuse with the same two sentences, and look up an open request the same way.
 *
 * Pure: it reads no table and imports none of the three doors (a guard allows only the site-items route and its window to import
 * `club-site-staff`, and only `lib/club-photo*.ts` to reach the photo tables). Each door keeps its own request read, bound to its
 * own table, beside the guards that pin it.
 *
 * The photo door keeps its own sentences for a missing reason and a request that is gone ("Reason is required.", "Close this window
 * and open it again.") and its own actor (it carries a user id): moving them here would change what that window says.
 */

/** The longest reason staff can give; the window's textarea says the same number. */
export const REASON_MAX = 1000;

export type StaffEmailActor = { email: string };
export type StaffFail = { ok: false; status: number; error: string };

/** A reason, trimmed, 1 to `REASON_MAX` characters; null when it is missing or too long. */
export const reasonOf = (v: unknown): string | null => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s.length >= 1 && s.length <= REASON_MAX ? s : null;
};

export const SAY_WHY: StaffFail = { ok: false, status: 400, error: 'Say why, in up to 1,000 characters.' };
export const GONE: StaffFail = { ok: false, status: 404, error: 'That request is gone. Reload the window.' };

/**
 * The reason and the still-open request a step 2 or a put back names (the same first checks for every door): a missing reason
 * says why, and a request that is not there or was already put back is gone. `find` reads the door's own table.
 */
export async function openRequestOf<R extends { put_back_at: string | null }>(
  find: (requestId: unknown) => Promise<R | null>, body: { requestId?: unknown; reason?: unknown },
): Promise<{ r: R; reason: string } | StaffFail> {
  const reason = reasonOf(body.reason);
  if (!reason) return SAY_WHY;
  const r = await find(body.requestId);
  if (!r || r.put_back_at) return GONE;
  return { r, reason };
}
