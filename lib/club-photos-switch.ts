/**
 * THE PHOTO SWITCH (Club Website Stage 3, Session 3B; ruling Q1: new Privacy, Data Terms and Terms versions, with the Privacy
 * §13 email, before any photo shows). Every photo surface reads `clubPhotosOn()` — the family's question, the coach's send,
 * the club's Photos tab, the public places and the photo route — and renders nothing while it is off.
 *
 * Two locks, the `lib/online-payments-switch.ts` pattern:
 *  1. `CLUB_PHOTOS_ENABLED` — a server-only env var: absent or anything but the literal 'true' means OFF. Not `NEXT_PUBLIC_`.
 *     Production's value is the owner's own step, and the release order puts it LAST: after the new versions are current and
 *     the clear-out schedule exists (build prompt "Release order" 5 — the 90-day promise can fall due 90 days after the
 *     first No, and nothing clears until the schedule runs). ⚠ amplify.yml carries no line for it yet; the release that turns
 *     photos on adds `echo "CLUB_PHOTOS_ENABLED=$CLUB_PHOTOS_ENABLED" >> .env.production` there, or the console value never
 *     reaches the runtime.
 *  2. The policy versions that carry the photo wording must be IN FORCE. `PHOTO_POLICY_VERSION` names them (Session 3A2
 *     registers them as UPCOMING under a provisional date; see the constant). It is the date of the Terms version that carries them; the Privacy Policy and the
 *     Data Terms in force must be that version or later too — and "in force" is a date question, so the switch opens by
 *     itself on the DAY AFTER they take effect (the notice email promises "off until after {date}"), never before. A LIVE Stripe key (production) needs this lock open; a TEST key (dev, staging) does not, so the
 *     build sessions can be tried there — the same "this is not production" identity the payments and legal switches use.
 *
 * `tests/unit/club-photos-guard.test.ts` proves production is off today and that every photo door reads this.
 * No `server-only` import so the unit tests can load it; it is still read on the server only.
 */
import { stripeKeyIsTest } from './stripe-mode';
import { pageVersionInForce } from './legal-documents';
import { tournamentToday } from './timezone';

/**
 * The version date of the Terms (and with it the Privacy Policy and Data Terms) that carry the photo wording (3A's words,
 * frozen by 3A2). ⚠ PROVISIONAL, as those files are: the release that first carries them renames them to that promote day +
 * 35 days, and THIS CONSTANT MOVES IN THE SAME COMMIT — the guard test fails while it names a date that isn't a registered
 * version of all three. null would mean "not frozen", which keeps photos off everywhere a live key runs.
 */
export const PHOTO_POLICY_VERSION: string | null = '2027-01-11';

type Env = Record<string, string | undefined>;

/**
 * Are the policy versions that carry the photo wording in force — and is it at least the day AFTER their date? The policy
 * notice tells every account holder "The photo features stay off until after {date}" (/legal on 3A2's email), so the
 * effective day itself is still off.
 */
export function photoPolicyInForce(version: string | null = PHOTO_POLICY_VERSION, today: string = tournamentToday()): boolean {
  if (version === null) return false;
  if (!(today > version)) return false;
  // The versions IN FORCE today (3A2 makes this a date question: an upcoming version takes effect by itself on its day).
  const pages = ['terms', 'privacy', 'data-terms'] as const;
  return pages.every(page => {
    const inForce = pageVersionInForce(page);
    return inForce !== null && inForce >= version;
  });
}

/** The one question every photo surface asks. */
export function clubPhotosOn(env: Env = process.env, version: string | null = PHOTO_POLICY_VERSION): boolean {
  if (env.CLUB_PHOTOS_ENABLED !== 'true') return false;
  if (stripeKeyIsTest(env.STRIPE_SECRET_KEY)) return true;
  return photoPolicyInForce(version);
}
