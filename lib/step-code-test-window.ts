import { isUndeliverableAddress } from './email-undeliverable';

/** The development database: staging runs a production build against it (reference: staging shares the dev DB). */
const DEV_SUPABASE_HOST = 'npgnrxaitgbtbtvvykto.supabase.co';

/**
 * ⚖ Club seats Stage 3C follow-up, ruling 1 (owner 2026-12-23): the emailed code is shown in the code window for a reserved
 * test address (no inbox exists, so the email is never handed to the mail service) wherever the database is the DEVELOPMENT
 * one: the dev server AND staging (a production build on the dev database). Never for a real address.
 *
 * ⚠ A positive match on the dev project's own host, not "anything that is not production" (/review 2026-12-23): a production
 * build that talks to its database through a custom address (the 2026-11-11 review's worry in lib/two-step-rule.ts) would
 * hide the production ref and read as "not production". An unset, unparsable, custom or production address answers false.
 * The default reads the literal `process.env.NEXT_PUBLIC_SUPABASE_URL`, which the build fills in, as lib/events-open.ts does.
 */
export function emailedCodeShowsInWindow(
  to: string,
  env: { NEXT_PUBLIC_SUPABASE_URL?: string } = { NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL },
): boolean {
  let host: string;
  try { host = new URL((env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim()).hostname.toLowerCase(); } catch { return false; }
  if (host !== DEV_SUPABASE_HOST) return false;
  return isUndeliverableAddress(to);
}
