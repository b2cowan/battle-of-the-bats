/**
 * WHERE A CLUB'S MONEY SETTINGS LIVE (Club seats Stage 2, Session 2B; owner rulings 2026-12-19).
 *
 * ⚖ ACCOUNTING › SETUP (ruling 1, ask 1 = A): the fiscal year, the refund policy, GST/HST and online payments are four rows
 * of Accounting's last tab, each opening its record window.
 * ⚖ A CLUB WHOSE PLAN HAS NO ACCOUNTING (League Plus; owner ruling 2026-12-19, Session 2B ask 2B-1 "Settings for them"):
 * League Plus carries online payments, the refund policy, Sponsorships and paid events but not Accounting, so the same three
 * rows (no fiscal year: that is Accounting's) sit on Organization › Settings, in a "Money" group. NEVER both: one club has
 * one home, and every pointer names the home that club has.
 * ⚖ A TOURNAMENT PLAN keeps its own Online payments page under Settings & access (A8); it has no refund policy or GST/HST.
 *
 * The home is the plan's SHAPE (`planCarriesModule`: the tier or an add-on), never the signed-in seat: an Admin the owner
 * keeps out of Accounting does not get the rows on Settings instead (ruling 3's accepted edge).
 *
 * One home for every link and every "where" sentence: the browser's links, the server's notices and emails.
 */
import { planCarriesModule, type EntitlementOrg } from './module-entitlements';
import { paidEventsOpen } from './paid-events-open';
import { isTournamentTier } from './billing-urls';
import { canOpenModule, type MemberAccessInput } from './member-access';

/** The record windows a link can open (`?open=` on the home's address). */
export type MoneySetupWindow = 'fiscal-year' | 'refund' | 'gst-hst' | 'online-payments';
export const MONEY_SETUP_WINDOWS: readonly MoneySetupWindow[] = ['fiscal-year', 'refund', 'gst-hst', 'online-payments'];
export const isMoneySetupWindow = (v: unknown): v is MoneySetupWindow => MONEY_SETUP_WINDOWS.includes(v as MoneySetupWindow);

/** The org as the links know it: a caller without its add-ons reads the plan alone. */
export type MoneySetupOrg = { slug: string; planId: string; enabledAddons?: readonly string[] | null };

export type MoneySetupHome = 'accounting' | 'settings' | 'tournament';

export function moneySetupHome(org: Pick<MoneySetupOrg, 'planId' | 'enabledAddons'>): MoneySetupHome {
  if (isTournamentTier(org.planId)) return 'tournament';
  // The plan's shape only: planCarriesModule never reads the status (a lapsed plan is the access gate's question).
  const shape = { planId: org.planId, enabledAddons: [...(org.enabledAddons ?? [])], subscriptionStatus: 'active' } as EntitlementOrg;
  return planCarriesModule(shape, 'module_accounting') ? 'accounting' : 'settings';
}

/** The home's address, with a record window open when asked. A tournament plan's online payments page has no windows. */
export function moneySetupHref(org: MoneySetupOrg, open?: MoneySetupWindow): string {
  const home = moneySetupHome(org);
  if (home === 'tournament') return `/${org.slug}/admin/tournaments/settings/payouts`;
  const page = home === 'accounting' ? `/${org.slug}/admin/accounting/setup` : `/${org.slug}/admin/org/settings`;
  return open ? `${page}?open=${open}` : page;
}

/** The home's name in a sentence ("… in Accounting › Setup"). */
export const MONEY_SETUP_PATH: Record<MoneySetupHome, string> = {
  accounting: 'Accounting › Setup',
  settings: 'Organization › Settings',
  tournament: 'Settings & access › Online payments',
};
export const moneySetupPath = (org: Pick<MoneySetupOrg, 'planId' | 'enabledAddons'>): string => MONEY_SETUP_PATH[moneySetupHome(org)];

/** GST/HST is asked whenever something the club sells can carry it (ruling 6): Sponsorships on the plan, or paid events
 *  open. Today's card showed only while paid events were open. A tournament plan sells neither. */
export function gstHstShows(org: EntitlementOrg): boolean {
  if (isTournamentTier(org.planId)) return false;
  return paidEventsOpen() || planCarriesModule(org, 'module_sponsorships');
}

/** Can this person open the place the club's money settings live (a link to it is shown only then; anyone else reads the
 *  plain line, ruling 2)? Accounting › Setup: anyone who opens Accounting. Settings without Accounting (League Plus): the
 *  owner, an Admin and the treasurer, the seats that read a money row there (`SettingsKit`). */
export function canOpenMoneySetup(member: MemberAccessInput, org: EntitlementOrg): boolean {
  const home = moneySetupHome(org);
  if (home === 'accounting') return member.role === 'owner' || canOpenModule(member, org, 'module_accounting');
  if (home === 'settings') return member.role === 'owner' || member.role === 'admin' || member.role === 'treasurer';
  return member.role === 'owner';
}

/** Can this person open the GST/HST window where it is set? Its row and route answer the owner, an Admin and the treasurer
 *  only (ruling 3: whoever changes it today), so a link to it is offered only to those who can also reach that place
 *  (/review 2B: someone given Accounting by a custom role would land on Setup with no GST/HST row). Anyone else reads who
 *  sets it. */
export function canOpenGstHst(member: MemberAccessInput, org: EntitlementOrg): boolean {
  const seat = member.role === 'owner' || member.role === 'admin' || member.role === 'treasurer';
  return seat && gstHstShows(org) && canOpenMoneySetup(member, org);
}
