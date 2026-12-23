import type { Capability } from './roles';

/**
 * WHO MAY WRITE ON THE COMMUNICATIONS SCREEN (loose ends Session C, ask 4, owner 2026-12-21).
 *
 * The screen opens for "post announcements" OR "send email communications" (lib/flip-twins, the GET route), but every
 * write used to need "create tournaments" - so a default Staff member (who holds Post announcements, not Create
 * tournaments) saw a working screen and was refused on every save, the rain-delay post included. The ruling: whoever can
 * post announcements can write tournament news; creating a tournament keeps its own permission.
 *
 * ⚖ The route is ONE door for three things, so the rule asks for what the write DOES:
 *   - a site post (and the fan push, which only links to the post just written) and every later edit, pin, removal and
 *     restore: Post announcements;
 *   - an email to teams, and the dry-run count of who it would reach: Send email communications - the permission that
 *     already means that. A poster does NOT gain a mass email by this change (owner 2026-12-23: "site news only").
 * A save that does both needs both. Pure on purpose: the route and its test read the same function.
 */
export type CommunicationsAction = 'preview-recipients' | 'save' | 'update' | 'toggle-pin' | 'delete' | 'restore';

/** The capabilities (all of them) a write needs; `null` for an action the route does not know. */
export function communicationsWriteNeeds(
  action: unknown,
  data?: { channelSite?: unknown; channelEmail?: unknown; channelPush?: unknown } | null,
): Capability[] | null {
  switch (action) {
    case 'preview-recipients':
      return ['send_communications'];
    case 'save': {
      const needs: Capability[] = [];
      // Push is always a post too (the route refuses a push without "Post to site"), so it rides the post's permission.
      if (data?.channelSite || data?.channelPush) needs.push('post_announcements');
      if (data?.channelEmail) needs.push('send_communications');
      return needs; // none chosen: the route's own "select at least one channel" answers
    }
    case 'update':
    case 'toggle-pin':
    case 'delete':
    case 'restore':
      return ['post_announcements'];
    default:
      return null;
  }
}

/** Whether the writes the Communications screen may offer. A member with neither right never reaches a write. */
export function communicationsOffers(has: (cap: Capability) => boolean): { site: boolean; email: boolean } {
  return { site: has('post_announcements'), email: has('send_communications') };
}
