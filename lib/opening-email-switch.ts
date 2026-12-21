import { pageVersionInForce } from './legal-documents';
import { stripeKeyIsTest } from './stripe-mode';
import { tournamentToday } from './timezone';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * IS "EMAIL ME WHEN IT OPENS" ON? (Club Website Stage 9, /legal MUST 13.)
 *
 * A new dated Privacy + Data Terms version names this list and its clocks before the first production use (minor, no
 * notice email, per the 2026-12-04 precedent). Until that version is in force, production never renders the button and
 * the sign-up route takes nothing. Dev and staging (a test Stripe key, as the Instagram post's switch reads it) are on, so
 * the build can be walked before the policy release.
 *
 * `OPENING_EMAIL_POLICY_VERSION` is null until /legal's version is frozen and registered in `lib/legal-documents.ts`
 * (Session 9B drafts it; the policy release has its own owner go). Then set it to that version's date: the switch opens
 * by itself on that day. A guard fails the build if it names a date that is not a registered version.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
export const OPENING_EMAIL_POLICY_VERSION: string | null = '2026-12-21';

type Env = Record<string, string | undefined>;

export function openingEmailOn(
  env: Env = process.env,
  version: string | null = OPENING_EMAIL_POLICY_VERSION,
  today: string = tournamentToday(),
): boolean {
  if (stripeKeyIsTest(env.STRIPE_SECRET_KEY)) return true;
  if (version === null || today < version) return false;
  // Both documents that carry the sentences (/legal: Privacy §5 and §9, Data Terms §11) must be at or past the version.
  return (['privacy', 'data-terms'] as const).every(page => {
    const inForce = pageVersionInForce(page, today);
    return inForce !== null && inForce >= version;
  });
}
