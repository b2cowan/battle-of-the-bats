import 'server-only';
import { boardNames } from './member-names';
import { boardOwnerName } from './board-people';
import { memberHome } from './member-home';
import type { EntitlementOrg } from './module-entitlements';
import type { NotYoursPage } from './not-yours-words';
import type { OrgRole } from './types';
import type { NotYoursScreenProps } from '@/components/admin/kit/club/NotYoursScreen';

/** The owner every wall and "ask" line names (names only: the board read never returns an email). */
export const clubOwnerName = async (orgId: string): Promise<string | null> => boardOwnerName(await boardNames(orgId, ['owner']));

/**
 * The "not yours" screen's facts for a SERVER layout (Club Tier Stage 13a, A1): the owner by name (names only — the
 * board read never returns an email) and the person's own home. The layout renders `NotYoursScreen` in place of its
 * children — the same decision it made before, which used to be a silent redirect to the Overview. The page's data routes
 * still refuse on their own.
 */
export async function notYoursScreenProps(
  ctx: { org: EntitlementOrg & { id: string; slug: string }; role: OrgRole },
  page: NotYoursPage,
): Promise<NotYoursScreenProps> {
  const ownerName = await clubOwnerName(ctx.org.id);
  return { page, ownerName, viewerRole: ctx.role, home: memberHome(ctx.org.slug, ctx.role, ctx.org, page), orgSlug: ctx.org.slug };
}
