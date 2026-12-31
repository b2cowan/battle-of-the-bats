import { formatStoredDate } from './timezone';
import { pluralize } from './utils';
import { ASK_AGAIN_DAYS, DAY_MS, canAskAgain } from './league-time-handoff';
import {
  MEMBER_PROGRAMS, capabilitiesForLimited, membersLabel, whatTheyCanOpen, type MemberAccessInput,
} from './member-access';
import type { EntitlementOrg } from './module-entitlements';
import type { Capability } from './roles';
import type { NotYoursPage } from './not-yours-words';

/**
 * ASK FOR ACCESS (⚖ Club seats Stage 4, rulings 1 to 4, owner 2026-12-23; drawing tabs "Ask for access" and "What the owner
 * sees"; legal check docs/agents/legal/CLUB_SEATS_STAGE4_HANDOFFS_REVIEW.md). Client-safe: the wall's button, the Overview
 * card and the Manage window read these words and rules; the server half is lib/access-asks-server.ts.
 *
 * A member who meets a page wall asks for the SWITCH that would open it (a row of Manage member), never for a record: the
 * ask names a person and a page, nothing else. It goes to the owners and everyone who manages members (never the asker), as
 * one bell each and one Overview card; giving the access, by its switch or by a role that opens it, answers it; "Leave it"
 * clears it and tells no one. Once per 7 days per person and page, as house league's Ask for time (lib/league-time-handoff.ts,
 * the model — its 7 days and its states are reused, its behaviour is untouched).
 *
 * ⚖ ONLY A WALL WHOSE ACCESS CAN BE SWITCHED ON FOR THIS PERSON (ruling 3). The test is Manage member's own: the row is offered
 * to them and turning it on would open it (`askState`). So a wall closed on purpose (a limited member's Families, Accounting,
 * Members, Sponsorships, Fields and permits), a wall decided by role (Season email, PDF settings) and the owner's own pages
 * (Settings, Plan & billing, the Audit log) never get the button, and the ask route refuses them however the request is made.
 * Calendar and the Organization door are not on the list either: no single switch opens them (Calendar opens with any
 * program, the Organization door with any of its tabs), so an ask there would open a Manage window with no row to mark.
 */

/** The switches an ask can be for: one per askable wall (the database's check holds the same list, mig 675). */
export const ASKABLE_ACCESS = [
  'module_families', 'module_accounting', 'module_members', 'module_sponsorships', 'module_rep_teams', 'module_house_league',
  'module_events', 'module_people', 'module_public_site', 'module_communications', 'fields_permits', 'module_tournaments',
] as const satisfies readonly Capability[];
export type AskableAccess = typeof ASKABLE_ACCESS[number];

export const isAskableAccess = (v: unknown): v is AskableAccess => typeof v === 'string' && (ASKABLE_ACCESS as readonly string[]).includes(v);

/** Which switch a wall asks for. A season's Money page asks for House league: the row the owner turns on. */
export const PAGE_ASKS: Partial<Record<NotYoursPage, AskableAccess>> = {
  families: 'module_families',
  accounting: 'module_accounting',
  members: 'module_members',
  sponsorships: 'module_sponsorships',
  repTeams: 'module_rep_teams',
  houseLeague: 'module_house_league',
  seasonMoney: 'module_house_league',
  events: 'module_events',
  people: 'module_people',
  publicSite: 'module_public_site',
  communications: 'module_communications',
  schedules: 'fields_permits',
  tournaments: 'module_tournaments',
};

/** The page's fixed name in a notice or card: the Manage row's own label, so the card and the marked row agree. */
export function accessLabel(access: AskableAccess, org: EntitlementOrg): string {
  if (access === 'module_members') return membersLabel(org);
  return MEMBER_PROGRAMS.find(p => p.module === access)?.label ?? access;
}

export type AskState =
  /** They open it already (an owner opens everything). */
  | 'held'
  /** Manage offers the row and turning it on would open it. */
  | 'askable'
  /** Nothing anyone can switch on opens it for them: no button, and the route refuses. */
  | 'closed';

/**
 * Can this person ask for this switch? `member.capabilities` are the STORED overrides; `limited` is their level limit (the
 * gates read a limited member's barred switches as Off whatever is stored, and so does this).
 */
export function askState(member: MemberAccessInput & { limited: boolean }, org: EntitlementOrg, access: AskableAccess): AskState {
  if (member.role === 'owner') return 'held';
  if (member.role === 'coach') return 'closed';
  const gated = (caps: Record<string, boolean> | null) => (member.limited ? capabilitiesForLimited(caps) : caps);
  const now = whatTheyCanOpen({ role: member.role, capabilities: gated(member.capabilities) }, org, { limited: member.limited })
    .find(r => r.module === access);
  if (!now) return 'closed';
  if (now.canOpen) return 'held';
  const turnedOn = whatTheyCanOpen(
    { role: member.role, capabilities: gated({ ...(member.capabilities ?? {}), [access]: true }) }, org, { limited: member.limited },
  ).find(r => r.module === access);
  return turnedOn?.canOpen ? 'askable' : 'closed';
}

/** Asks per person in a rolling day, across every wall (legal SHOULD 2: one account can't fill the owners' bell). */
export const ASKS_PER_DAY = 5;
export { ASK_AGAIN_DAYS, DAY_MS, canAskAgain };

const day = (iso: string) => formatStoredDate(iso, { withYear: false });

/** The words (/marketing pass 2026-12-23, read by /legal per MUST 14; recorded in the plan's §11). */
export const ACCESS_ASK_WORDS = {
  /** The wall's button and its states (as Ask for time's). */
  button: 'Ask for access',
  asking: 'Asking…',
  asked: (askedAt: string) => `Asked ${day(askedAt)}.`,
  seen: 'The owners and the people who manage members see it on their Overview.',
  again: 'Ask again',
  failed: 'The ask didn’t go. Try again.',
  capped: 'That’s today’s limit for asks. Try again later.',
  /** The owners' and member managers' Overview card. Its figure counts PEOPLE: each opens one Manage window. */
  card: {
    label: 'Asks for access',
    sub: (asks: readonly { memberId: string; name: string; label: string; askedAt: string }[]) => {
      const oldest = asks.reduce((a, x) => (Date.parse(x.askedAt) < Date.parse(a) ? x.askedAt : a), asks[0].askedAt);
      // People, as the card's figure counts them (by member, never by name: two people may share one).
      const people = new Set(asks.map(a => a.memberId));
      if (people.size > 1) return `${people.size} people, the oldest asked ${day(oldest)}`;
      if (asks.length > 1) return `${asks[0].name} asked for ${asks.length} pages, the oldest on ${day(oldest)}`;
      return `${asks[0].name} asked for ${asks[0].label} on ${day(asks[0].askedAt)}`;
    },
  },
  /** The bell to the owners and member managers. Bell only; the phone alert names no one (lib/phone-alert-words.ts). */
  bell: {
    title: (name: string, label: string) => `${name} asks for ${label}`,
    body: (name: string, label: string) => `${name} asked for access to ${label}. It waits on your Overview until someone gives it or leaves it.`,
  },
  /** The Manage window opened from the card or the bell. */
  manage: {
    line: (firstName: string, label: string, askedAt: string) => `${firstName} asked for ${label} on ${day(askedAt)}.`,
    leave: 'Leave it',
    hint: (firstName: string) => `Turn it on and Save to give it. Leave it clears the ask without telling ${firstName}.`,
    leaveFailed: 'That didn’t go through. Try again.',
  },
  /** The asker's one notice once the access is given. It never says who gave it (legal MUST 7). */
  given: {
    title: (label: string) => `You can open ${label} now`,
    body: (label: string) => `${label} is now one of your pages.`,
  },
} as const;

/** "Jordan" from "Jordan Lee" (the Manage window's line). */
export const firstWord = (name: string) => name.trim().split(/\s+/)[0] || name;

/** Whole days an ask has waited (a test reads it; the card says the date). */
export const daysWaiting = (askedAt: string, now = Date.now()) => Math.floor((now - Date.parse(askedAt)) / DAY_MS);

/** What the Overview card reads (the brief's `accessAsks`): the waiting asks, oldest first, never the viewer's own. */
export type AccessAsksCard = { asks: { memberId: string; name: string; access: AskableAccess; label: string; askedAt: string }[] };

/** The door the card and the bell open: The board, with this person's Manage window open and the row marked. */
export function accessAskHref(adminBase: string, memberId: string, access: AskableAccess): string {
  return `${adminBase}/org/members?manage=${encodeURIComponent(memberId)}&ask=${access}`;
}

export const ASK_AGAIN_SENTENCE_DAYS = pluralize(ASK_AGAIN_DAYS, 'day');
