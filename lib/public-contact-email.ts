import { readTournamentContactChain } from './db';

/**
 * A tournament's contact email as a STRANGER may see it — the public pages' one rule (Club Website Stage 6B, owner
 * 2026-12-05: "the contact email fails closed").
 *
 * The same composition as `resolveTournamentContactEmail(…, 'public')` in lib/db.ts (member's login email, then the typed
 * address, then the club's public address; nothing at all while the organizer has the contact switched off), with one
 * difference: it never answers without knowing the organizer's show/hide switch. The non-strict chain answers a failed read
 * as "no such tournament", which that function turns into the club's address — so a database hiccup showed the club's email
 * on an event whose organizer had hidden the contact. Here, when the strict read fails, the chain is read once more without
 * strictness: if the switch comes back (a later link failed — the contact member's login is gone, or the auth service
 * hiccuped), the fallbacks the organizer allowed apply, as before; if the switch cannot be read, this throws, and the public
 * answer to a throw is no contact at all.
 */
export async function readPublicContactEmail(tournamentId: string, orgFallbackEmail: string | null): Promise<string | null> {
  const chain = await readTournamentContactChain(tournamentId, { strict: true }).catch(async error => {
    const loose = await readTournamentContactChain(tournamentId);
    if (!loose) throw error;
    return loose;
  });
  if (!chain) return orgFallbackEmail ?? null;
  if (!chain.showOnPublic) return null;
  return chain.memberEmail || chain.typedEmail || orgFallbackEmail || null;
}

/** {@link readPublicContactEmail}, failing closed: a read that fails shows no contact rather than a wrong one. */
export const publicContactEmail = (tournamentId: string, orgFallbackEmail: string | null): Promise<string | null> =>
  readPublicContactEmail(tournamentId, orgFallbackEmail).catch(() => null);
