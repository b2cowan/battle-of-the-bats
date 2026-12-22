/**
 * lib/public-site-rules.ts — WHO MAY OPEN AND WRITE THE PUBLIC-SITE EDITOR, as pure predicates (Public site builder,
 * ruled 2026-10-21; Option A). No request, no session: the routes (lib/public-site-access.ts) and the editor's preview PAGE
 * both read them, and the page must not import the file that resolves auth (the billing rail throws there for a cancelled
 * club — tests/unit/org-billing-access-guard.test.ts).
 */
import { hasCapability, ROLE_DEFAULTS } from './roles';
import { hasModuleEntitlement } from './module-entitlements';
import { looksAfterWebsite, type SwitchMember } from './club-switches';
import type { Organization, OrgRole } from './types';

/** The editor's door: the public-site capability on a plan that carries the module. */
export const mayOpenSiteEditor = (ctx: { role: OrgRole; capabilities: Record<string, boolean> | null; org: Organization }) =>
  hasCapability(ctx.role, ctx.capabilities, 'module_public_site') && hasModuleEntitlement(ctx.org, 'module_public_site');

/**
 * Who may WRITE what the editor holds: the owner or an admin (Option A, 2026-10-21) — and, since Club seats Stage 3, ruling 4
 * (owner 2026-12-21), anyone holding Website and announcements (`looksAfterWebsite`, lib/club-switches.ts: never a coach, never a
 * member limited to some levels). It writes the pages, the look (theme, logo, banner), the club notice and the trophy case, and
 * NEVER the web address, the club's own address, the site's on/off switch, the listing, the club's name, the card style, score
 * finalization or a coach's name: those stay the owner's, each behind its own check.
 */
export const mayWriteSite = (member: SwitchMember) =>
  // A role this product doesn't know is nobody (a stale or foreign value must read as a no, never throw).
  !!member.role && Object.hasOwn(ROLE_DEFAULTS, member.role) && looksAfterWebsite(member);
