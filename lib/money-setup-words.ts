/**
 * THE WORDS OF THE CLUB'S MONEY SETTINGS (Club seats Stage 2, Session 2B; owner rulings 2026-12-19, words by /marketing on the
 * drawing). Accounting › Setup's four rows (or Settings' Money group on a plan without Accounting), and the one GST/HST read line
 * Sponsorships, an event and a camp show. Where they live is `lib/money-setup.ts`; these never spell a place.
 */
import { formatStoredDate } from './timezone';
import { formatGstNumber } from './club-sponsorships';

export const MONEY_SETUP_WORDS = {
  /** Accounting's last tab, and its page title (ruling 2: "Setup" for a place's own tab). */
  tab: 'Setup',
  /** Settings' group on a plan without Accounting (owner ruling 2026-12-19, ask 2B-1). */
  settingsGroup: 'Money',
  loading: 'Loading the money settings…',
  loadFailed: 'The money settings didn’t load. Refresh the page to try again.', // (not drawn)
  answerFailed: 'Didn’t load', // (not drawn)
  fiscalYear: {
    title: 'Fiscal year',
    caption: 'When the club’s plan and books start each year',
    answer: (month: string) => `Starts in ${month}`,
  },
  refund: {
    title: 'Refund policy',
    caption: 'What payers read before they pay',
    written: 'Written',
    none: 'No policy yet',
    noneSub: 'Needed before you take payments',
  },
  gstHst: {
    title: 'GST/HST',
    caption: 'Whether the club charges it, and since when',
    /** The row's answer: one fact per cell (ruling 4). */
    answer: (registered: boolean, from: string | null) =>
      (registered && from ? `Registered since ${formatStoredDate(from, { longMonth: true })}` : 'Not registered'),
  },
  online: {
    title: 'Online payments',
    caption: 'Families and teams pay by card or bank debit',
    on: 'On',
    off: 'Off',
    ownerOnlySub: 'Only the club’s owner turns it on',
  },
  /** The eyebrow of every window opened from here. */
  // dot-join-ok: a window eyebrow names its place in two parts ("Accounting · Setup"), as every kit window does
  eyebrow: (path: string) => path.replace(' › ', ' · '),
} as const;

/**
 * GST/HST ASKED ONCE (ruling 6, words ruling 2): the read line Sponsorships' Invoice details shows, and the line above an
 * event's or a camp's Taxable / Exempt choice. No middots. The hint is a link to where it is set for someone who can open it;
 * anyone else reads who sets it.
 */
export const GST_READ_WORDS = {
  label: 'GST/HST',
  registered: (number: string | null, from: string | null) =>
    `Registered.${number ? ` Number ${formatGstNumber(number)}` : ''}${from ? `${number ? ', since' : ' Since'} ${formatStoredDate(from, { longMonth: true })}` : ''}${number || from ? '.' : ''}`,
  notRegistered: 'Not registered.',
  setIn: (path: string) => `Set in ${path}`,
  setBy: 'Set by whoever manages the club’s money.',
  /** Above an event's or a camp's Taxable / Exempt choice, a registered club only. */
  eventLine: (taxName: 'GST' | 'HST' | null, from: string) =>
    `Your club is registered for ${taxName ?? 'GST/HST'} since ${formatStoredDate(from, { longMonth: true })}.`,
} as const;
