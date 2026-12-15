/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE NAME A CLUB'S RECORDS KEEP FOR SOMEONE WHO IS NO LONGER A MEMBER — Close my account, Stage 2 (CLOSE_MY_ACCOUNT_PLAN.md
 * §6.4, ⚖ owner ruling 2026-12-14: "records show the last name the club knew them by, never the address", for a closed
 * account and a removed member alike).
 *
 * A club record names its "who" (created_by, sent_by, reviewed_by …) by an account id. While the person holds the club's
 * membership row, the name comes from that row (the club's word) or their own account. Once the row is gone — a club removed
 * them, or a closed account was wiped at day 14 — the readers used to print the person's email address (and a wiped account's
 * address is `closed-<id>@closed.invalid`). Now:
 *   1 · when the row goes, the name the records showed is copied onto the account, keyed by organization (`kept_names`);
 *   2 · a reader with no row shows that kept name, else the account's own name, else the caller's own words — NEVER the email.
 *
 * ⚠ The kept names live in `app_metadata`, NOT `user_metadata`: a removed member still has an account, and user_metadata is
 * the holder's own namespace, writable from the browser with their own session (see `nameFromAccountMetadata`, lib/db.ts).
 * app_metadata is written only by the service role, so a person cannot rename themselves on a club's records.
 *
 * PURE: no database. The writers are `keepClubNames` (lib/kept-names-server.ts); the readers are the name resolvers in
 * lib/db.ts, lib/member-names.ts and the routes tests/unit/kept-names.test.ts lists.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** The app_metadata key holding `{ [organizationId]: name }`. */
export const KEPT_NAMES_KEY = 'kept_names';

/** A wiped account's unusable address (§6.4): `closed-<id>@closed.invalid` (`.invalid` never resolves, RFC 2606). */
export const CLOSED_EMAIL_DOMAIN = 'closed.invalid';

export function closedPlaceholderEmail(userId: string): string {
  return `closed-${userId}@${CLOSED_EMAIL_DOMAIN}`;
}

export function isClosedPlaceholderEmail(email: string | null | undefined): boolean {
  return typeof email === 'string' && email.trim().toLowerCase().endsWith(`@${CLOSED_EMAIL_DOMAIN}`);
}

/** The same cleaning a typed display name gets: control and bidi characters out, whitespace collapsed, 60 characters. */
export function cleanKeptName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, 60) : null;
}

/** Every kept name on an account, cleaned. */
export function keptNamesOf(appMetadata: unknown): Record<string, string> {
  const raw = (appMetadata as Record<string, unknown> | null | undefined)?.[KEPT_NAMES_KEY];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [orgId, name] of Object.entries(raw as Record<string, unknown>)) {
    const clean = cleanKeptName(name);
    if (clean) out[orgId] = clean;
  }
  return out;
}

export function keptNameFor(appMetadata: unknown, orgId: string): string | null {
  return keptNamesOf(appMetadata)[orgId] ?? null;
}

/**
 * The kept-names map after adding these names. A name already kept for a club is REPLACED only by a non-empty one (a later
 * removal from the same club knows the newer name); a blank never erases one, so a wipe that resumes cannot lose a name.
 */
export function withKeptNames(appMetadata: unknown, names: Record<string, string | null | undefined>): Record<string, string> {
  const out = keptNamesOf(appMetadata);
  for (const [orgId, name] of Object.entries(names)) {
    const clean = cleanKeptName(name);
    if (clean) out[orgId] = clean;
  }
  return out;
}

/**
 * The kept-names map with one club's name taken off: that club's organization was deleted (Stage 6, /legal carried item: a
 * club's kept name goes with the club). The only way a kept name is ever removed.
 */
export function withoutKeptName(appMetadata: unknown, orgId: string): Record<string, string> {
  const out = keptNamesOf(appMetadata);
  delete out[orgId];
  return out;
}

/** An address that may be shown: never a wiped account's placeholder. */
export function shownEmail(email: string | null | undefined): string | null {
  return email && !isClosedPlaceholderEmail(email) ? email : null;
}

/**
 * THE ONE RULE for naming a record's "who" in one club (§6.4):
 *   a member     → the club's name for them, else their own account name (unchanged behaviour);
 *   no member row → the name the club last knew them by (kept at removal or wipe), else null (the caller's own words: "a
 *                   coach", "a former member"). The email is never an answer here, and NOR is the account name: it lives
 *                   in user_metadata, which the person can rewrite from their own browser, so a removed person could
 *                   choose what their old club's records call them (the 2026-09-22 safeguard; review 2026-12-14). The
 *                   kept name comes from app_metadata, which only the server writes.
 * `accountName` is `nameFromAccountMetadata(user_metadata)` (already cleaned); used for a member only.
 */
export function recordPersonName(p: {
  isMember: boolean;
  clubName: string | null | undefined;
  keptName: string | null | undefined;
  accountName: string | null | undefined;
}): string | null {
  const club = cleanKeptName(p.clubName);
  if (p.isMember) return club ?? cleanKeptName(p.accountName);
  return cleanKeptName(p.keptName);
}
