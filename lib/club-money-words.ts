/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * CLUB MONEY — EVERY SENTENCE THE SERVER SAYS ABOUT A MONEY MOVE (Club Tier Stage 3a, session 1).
 *
 * ✓ SETTLED BY /marketing 2026-10-07 — the 3a sentences (six changed, the rest kept), after the 3b pass the
 * same day. The ratified drawings fixed what each sentence must CARRY (the team, the thing, the amount, the
 * reason); /marketing chose the words, with the coach's side, so both sides use one set of words. Every
 * string a person can read lives here so a words pass touches one file.
 *
 * ⚖ ONE SPELLING (AGENCY_RULES, 2026-08-24): the methods are the product's one list
 * (`DUES_PAYMENT_METHOD_LABEL`: "E-transfer"); a request's decision is
 * Approved · Declined · Reversed on both sides (the stored `denied` is an identifier, not a word);
 * the directions are the coach's own "To club" / "From club"; the clock is never printed here.
 *
 * Pure and client-safe.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { DUES_PAYMENT_METHOD_LABEL, DUES_PAYMENT_METHODS, type DuesPaymentMethod } from './types';
import { formatStoredDate } from './timezone';
import { fmt } from './coach-money-summary';
import { sumMoney } from './club-money-figures';
import { MONTH_NAMES_LONG, formatMonthLong, type MonthKey } from './coach-budget-months';
import { endSentence, joinWithAnd, pluralize, possessive } from './utils';
import { FACT_LABELS, factRow, noticeFacts } from './notification-facts';
import type { CarriedIn } from './club-team-needs';

/** The product's one method list (the dues tokens) — the club's money moves take exactly these. */
export function isClubMoneyMethod(v: unknown): v is DuesPaymentMethod {
  return typeof v === 'string' && (DUES_PAYMENT_METHODS as readonly string[]).includes(v);
}

export function methodWord(m: string | null | undefined): string | null {
  if (!m) return null;
  return DUES_PAYMENT_METHOD_LABEL[m as DuesPaymentMethod] ?? m;
}

/** "E-transfer 4471" · "Cheque 2210" · "Cash" — how it came, as one quiet detail. */
export function howItCame(method: string | null | undefined, reference: string | null | undefined): string | null {
  const word = methodWord(method);
  const ref = reference?.trim() || null;
  if (word && ref) return `${word} ${ref}`;
  return word ?? ref;
}

/** The coach's chip and export status for money sent and not yet confirmed (ruled 2026-09-30, question 1). */
export const CLUB_SENT_WAITING_WORD = 'Sent · waiting for the club';

/** The coach's installment once they've said sent (specimen 7): "Sent Sep 28 · waiting for the club". */
export const coachSentLine = (sentOn: string) =>
  `Sent ${formatStoredDate(sentOn, { withYear: false })} · waiting for the club`;

/** "1 day late" / "15 days late" — ONE wording for how late an installment is, wherever the club's screens say it. */
export const daysLateWords = (days: number) => `${days} ${days === 1 ? 'day' : 'days'} late`;

/**
 * ⚖ THE LINE UNDER A TEAM'S BILL'S OUTSTANDING (owner 2026-10-16, decision sheet
 * https://claude.ai/artifact/EDktV4ykGYaSx6fLxMKC2t, option A). The bill's band is MONEY that adds up —
 * Billed · Credited · Collected · Outstanding — and the date it used to carry as a fifth figure ("Next due Oct 1")
 * rides here, under Outstanding: five figures could not fit the bill's 800px window, and the date repeated the
 * payment rows under the band. The line says why the bill NEEDS YOU, in the band's order of urgency: a payment late
 * (red — `late`), then a payment sent and waiting for the club to confirm (both put a bill in Needs you), then the next
 * payment's date. Nothing owed → no line (Outstanding $0.00 says it).
 *
 * `oldestDaysLate` is the oldest late payment's days late AS ITS ROW READS THEM (the server's count), never the browser's
 * own day — so the line and the row's "15 days late" chip can't differ across a midnight (/review 2026-10-16).
 *
 * A team's ACCOUNT says the same line (Club Accounting · Teams, Ask 4) but keeps its Next due figure beside Outstanding, so
 * it asks with `nextDue: null` — late and sent only, never the date twice; the same function, so the bill and the account
 * cannot word late money two ways.
 */
export function billOutstandingLine(
  f: { overdue: { count: number }; sent: { count: number }; nextDue: { dueDate: string } | null; oldestOverdueDate: string | null },
  oldestDaysLate: number,
): { text: string; late: boolean } | null {
  const day = (d: string) => formatStoredDate(d, { withYear: false });
  if (f.overdue.count > 0 && f.oldestOverdueDate) {
    return {
      late: true,
      text: f.overdue.count === 1
        ? `${day(f.oldestOverdueDate)} · ${daysLateWords(oldestDaysLate)}`
        : `${f.overdue.count} late · since ${day(f.oldestOverdueDate)}`,
    };
  }
  if (f.sent.count > 0) return { late: false, text: f.sent.count === 1 ? 'Sent · confirm it' : `${f.sent.count} sent · confirm them` };
  if (f.nextDue) return { late: false, text: `Next due ${day(f.nextDue.dueDate)}` };
  return null;
}

// ── Ledger words ──────────────────────────────────────────────────────────────────────────────

/**
 * The category KEYS a club-loop line is written with — stable identifiers, the same ones the loop has
 * always written, so every line old and new is one set of rows. They are READ in words
 * (`categoryWord`: "Team allocations", "Team support"), so a /marketing rename of the words never
 * splits the Category filter in two. (A draft word stored as data would.)
 */
export const CLUB_LOOP_CATEGORY = {
  allocation: 'rep_allocation',
  toClub: 'team_payment_to_org',
  fromClub: 'team_charge_to_org',
} as const;
export const LOOP_CATEGORY_KEYS: readonly string[] = Object.values(CLUB_LOOP_CATEGORY);

/** The loop's category key for a request, by its direction. */
export const requestCategory = (requestType: 'payment_to_org' | 'charge_to_org') =>
  requestType === 'payment_to_org' ? CLUB_LOOP_CATEGORY.toClub : CLUB_LOOP_CATEGORY.fromClub;

export const TEAM_ALLOCATIONS_WORD = 'Team allocations';
export const TEAM_SUPPORT_WORD = 'Team support';

const CATEGORY_WORD: Record<string, string> = {
  [CLUB_LOOP_CATEGORY.allocation]: TEAM_ALLOCATIONS_WORD,
  [CLUB_LOOP_CATEGORY.toClub]: TEAM_SUPPORT_WORD,
  [CLUB_LOOP_CATEGORY.fromClub]: TEAM_SUPPORT_WORD,
  registration_fee: 'Registration fees',
  // A house-league refund (Club Tier 9b-2, mig 368): its own line out beside the payment it returns.
  registration_refund: 'Registration refunds',
  // 12c Part 6 (mig 387): a bank debit the bank reversed after it cleared — the bank's line, never a refund.
  registration_returned: 'Returned by the bank',
  // Board Ready Stage 6 Part 3a (mig 528): a sponsor's payment, written by its deal.
  club_sponsorship: 'Club sponsorship',
  // Board Ready Stage 5 Part 4 (mig 578, ruling 30): a paid event sign-up marked received, written by Who's coming.
  event_tickets: 'Event tickets',
  // Board Ready Stage 7 Session 4 (mig 668): a camp or clinic's fees and passed-on card fee.
  camp_fees: 'Camp and clinic fees',
  gst_hst_collected: 'GST/HST collected',
  // Online payments Stage 4 (mig 646): a tournament's refund and bank-return lines, marked so the figures net them. The words are
  // the items those lines are filed under, for the rare line written with no item.
  tournament_refund: 'Refunds',
  tournament_returned: 'Returned by the bank',
};

/** A line's category, in words. A club's own free-text category reads as typed. */
export function categoryWord(category: string | null | undefined): string | null {
  if (!category) return null;
  return CATEGORY_WORD[category] ?? category;
}

const clip = (s: string, n = 500) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const installmentOf = (n: number, of: number) => (of > 1 ? `, ${n} of ${of}` : '');

/** The two halves an installment received writes (specimen 1: "Allocation received · 11U AA · Diamond fees, 2 of 3"). */
export function installmentLineWords(p: {
  teamName: string; orgName: string; allocation: string; number: number; of: number;
}): { club: string; team: string } {
  const what = `${p.allocation}${installmentOf(p.number, p.of)}`;
  return {
    club: clip(`Allocation received · ${p.teamName} · ${what}`),
    team: clip(`Allocation paid to ${p.orgName} · ${what}`),
  };
}

/** The two halves an approved request writes ("Paid to 11U AA · …", "From 14U Girls · …"). */
export function requestLineWords(p: {
  teamName: string; orgName: string; description: string; requestType: 'payment_to_org' | 'charge_to_org';
}): { club: string; team: string } {
  if (p.requestType === 'charge_to_org') {
    return { club: clip(`Paid to ${p.teamName} · ${p.description}`), team: clip(`From ${p.orgName} · ${p.description}`) };
  }
  return { club: clip(`From ${p.teamName} · ${p.description}`), team: clip(`Paid to ${p.orgName} · ${p.description}`) };
}

// ── Requests ──────────────────────────────────────────────────────────────────────────────────

export const REQUEST_DIRECTION_WORD = { payment_to_org: 'To club', charge_to_org: 'From club' } as const;

export const REQUEST_STATUS_WORD: Record<string, string> = {
  pending: 'Waiting',
  approved: 'Approved',
  denied: 'Declined',
  reversed: 'Reversed',
  // Stage 11d (mig 328; words pass 2026-10-13): a hand-back the club accepted — it owes the money until Record paying; settled
  // whole by a credit (no money moved).
  accepted: 'Accepted · to pay',
  credited: 'Credited',
};

export function requestStatusWord(status: string): string {
  return REQUEST_STATUS_WORD[status] ?? status;
}

// ── Refusals (one coded 409 each — the shape of Stage 2's `season_not_live`) ───────────────────

export const MONEY_STATE_CHANGED = 'money_state_changed' as const;

/** 'credited' (Stage 11d): a credit covers the whole payment — nothing is left to send or receive. */
export type InstallmentStateWord = 'unpaid' | 'sent' | 'received' | 'credited';

export interface MoneyStateChangedRefusal {
  error: string;
  code: typeof MONEY_STATE_CHANGED;
  /** What it is now. */
  state: string;
  /** Who can fix it from here: the club, the team's coaches, or nobody (it is already done). */
  fixedBy: 'club' | 'coach' | null;
}

/** The coach acted on an installment that changed under them. */
export function coachInstallmentRefusal(state: InstallmentStateWord, orgName: string): MoneyStateChangedRefusal {
  const by = {
    received: {
      error: `${orgName} has recorded this payment, so it can’t be changed here. If it needs undoing, ask the club.`,
      fixedBy: 'club' as const,
    },
    sent: {
      error: 'Someone on your team has already told the club this was sent.',
      fixedBy: 'coach' as const,
    },
    unpaid: {
      error: 'This installment isn’t marked as sent any more, so there is nothing to take back.',
      fixedBy: null,
    },
    credited: {
      error: `${orgName} took this payment off what your team owes, so there is nothing to send.`,
      fixedBy: null,
    },
  }[state];
  return { error: by.error, code: MONEY_STATE_CHANGED, state, fixedBy: by.fixedBy };
}

/** The club acted on an installment that changed under them. */
export function clubInstallmentRefusal(state: InstallmentStateWord, teamName: string): MoneyStateChangedRefusal {
  const by = {
    received: { error: 'This payment has already been recorded.', fixedBy: null },
    sent: {
      error: `${possessive(teamName)} coach has just said they sent this payment. Reopen it and press Confirm received.`,
      fixedBy: 'club' as const,
    },
    unpaid: {
      error: `${possessive(teamName)} coach has taken back that they sent this, so there is nothing to confirm yet.`,
      fixedBy: 'coach' as const,
    },
    credited: { error: `A credit covers this payment, so ${teamName} has nothing left to pay on it.`, fixedBy: null },
  }[state];
  return { error: by.error, code: MONEY_STATE_CHANGED, state, fixedBy: by.fixedBy };
}

/** The club tried to undo a payment that is no longer recorded. */
export function clubUndoRefusal(state: string): MoneyStateChangedRefusal {
  return { error: 'This payment isn’t recorded any more, so there is nothing to undo.', code: MONEY_STATE_CHANGED, state, fixedBy: null };
}

/** The club or the coach acted on a request that changed under them. */
export function requestRefusal(state: string, side: 'club' | 'coach'): MoneyStateChangedRefusal {
  const word = requestStatusWord(state).toLowerCase();
  const error = state === 'withdrawn'
    ? 'The coach withdrew this request.'
    : state === 'pending'
      ? 'This request is still waiting for the club’s answer.'
      // Stage 11d: a waiting hand-back's request is answered with the ask (Accept or Decline), never on its own.
      : state === 'asked'
        ? 'This request is a hand-back. Answer it with Accept or Decline.'
        : state === 'credited'
          ? 'This request was settled with a credit.'
          : state === 'accepted'
            ? 'This request was accepted and waits for the club to record paying it.'
            : `This request has already been ${word}.`;
  return { error, code: MONEY_STATE_CHANGED, state, fixedBy: side === 'coach' && state === 'approved' ? 'club' : null };
}

export const UNLINKED_PAYMENT =
  'This payment was recorded before Undo also voided its ledger lines, so it can’t be undone here. Correct it with an entry on the ledger.';
export const UNLINKED_APPROVAL =
  'This request was approved before Reverse also voided its ledger lines, so it can’t be reversed here. Correct it with an entry on the ledger.';

export const TRANSFER_VOID_REFUSAL: Record<string, string> = {
  not_a_transfer: 'This line isn’t a transfer.',
  already_void: 'This transfer has already been voided.',
  team_book: 'A team’s book is kept by its coaches. A transfer into or out of it can’t be voided here.',
  from_a_source: 'This line was written by an allocation, a payment request or a house league fee. Change it where it came from.',
};

export const TEAM_BOOK_READ_ONLY =
  'A team’s book is kept by its coaches and is read-only here. Money moves between the club and a team through allocations and payment requests.';
export const SOURCED_LINE_READ_ONLY =
  'This line was written by an allocation, a payment request, a house league fee, a sponsor’s payment or an event sign-up, so it can’t be edited or voided on the ledger. Change it where it came from.';

// ── Notifications (titles and lines; /marketing's words) ──────────────────────────────────────

const reasonLine = (reason: string | null | undefined) => (reason ? ` Reason: “${reason}”` : '');

export const CLUB_MONEY_NOTICE = {
  /** To the coach and the team's money staff ("Your club"). */
  received: (p: { orgName: string; teamName: string; amount: number; what: string }) => ({
    title: `${p.orgName} received ${fmt(p.amount)} from ${p.teamName}`,
    body: `${p.what} is paid.`,
  }),
  undone: (p: { orgName: string; teamName: string; amount: number; what: string; reason: string }) => ({
    title: `${p.orgName} undid a ${fmt(p.amount)} payment from ${p.teamName}`,
    body: `${p.what} is unpaid again.${reasonLine(p.reason)}`,
  }),
  approved: (p: { orgName: string; amount: number; what: string; toTeam: boolean }) => ({
    title: p.toTeam
      ? `${p.orgName} approved your ${fmt(p.amount)} request`
      : `${p.orgName} confirmed your ${fmt(p.amount)} payment`,
    body: p.what,
  }),
  declined: (p: { orgName: string; amount: number; what: string; reason: string }) => ({
    title: `${p.orgName} declined your ${fmt(p.amount)} request`,
    body: `${p.what}.${reasonLine(p.reason)}`,
  }),
  reversed: (p: { orgName: string; amount: number; what: string; reason: string }) => ({
    title: `${p.orgName} reversed a ${fmt(p.amount)} approval`,
    body: `${p.what}. You can file a new request.${reasonLine(p.reason)}`,
  }),
  /* A request the club raised itself — a schedule send's, or a coach give's or uneven trade's: the coach filed nothing, so
     neither notice says "your request", and neither carries the amount (a title and body go by email and push; /legal,
     Club schedules Stage 5, Session 5E). The coach reads it on Money › Club. */
  sendPaid: (p: { orgName: string; what: string }) => ({
    title: `${p.orgName} recorded paying your team`,
    body: endSentence(p.what),
  }),
  sendUndone: (p: { orgName: string; what: string; reason: string }) => ({
    title: `${p.orgName} undid a payment to your team`,
    body: `${endSentence(p.what)} The club still owes it.${reasonLine(p.reason)}`,
  }),
  /** To the club's accounting people (the Accounting rows). */
  /** `team_money_sent` (Notifications read at a glance, Stage 2): the one line names what it pays and when it was sent;
   *  the opened notice reads Amount · For · Sent · How, then the ask. [marketing] */
  sent: (p: { teamName: string; amount: number; what: string; sentOn: string; how: string | null }) => {
    const day = formatStoredDate(p.sentOn, { withYear: false });
    return {
      title: `${p.teamName} says they sent ${fmt(p.amount)}`,
      body: `${p.what}, sent ${day}${p.how ? ` · ${p.how}` : ''}.`,
      facts: noticeFacts([
        factRow(FACT_LABELS.amount, fmt(p.amount), { lead: true }),
        factRow(FACT_LABELS.for, p.what),
        factRow(FACT_LABELS.sent, day),
        factRow(FACT_LABELS.how, p.how),
      ], 'Confirm it when it arrives.'),
    };
  },
  newRequest: (p: { teamName: string; amount: number; what: string; toClub: boolean }) => ({
    title: `${p.teamName} filed a ${fmt(p.amount)} request`,
    body: `${p.toClub ? REQUEST_DIRECTION_WORD.payment_to_org : REQUEST_DIRECTION_WORD.charge_to_org} · ${p.what}`,
  }),
  holdingPayout: (p: { teamName: string; count: number }) => ({
    title: `A request from ${p.teamName} is holding up their payout to families`,
    body: p.count === 1
      ? 'Their coach can’t pay families their end-of-season share until you answer it.'
      : `Their coach can’t pay families their end-of-season share until you answer ${p.count} requests.`,
  }),
};

// ── Reminders (Ask 4; question 3: no payment-instructions setting, the reply goes to the sender) ──

export interface ReminderEmailLine {
  allocation: string;
  number: number;
  of: number;
  amount: number;
  dueDate: string;
  daysLate: number;
}

export function reminderEmailSubject(p: { orgName: string; teamName: string }): string {
  return `${p.orgName}: what ${p.teamName} owes the club`;
}

/** Plain-text lines; the route wraps and escapes them. */
export function reminderEmailLines(p: {
  orgName: string; teamName: string; senderName: string; lines: ReminderEmailLine[];
}): { intro: string; items: string[]; total: string; outro: string } {
  const total = sumMoney(p.lines);
  return {
    intro: `Here is what ${p.teamName} owes ${p.orgName}:`,
    items: p.lines.map(l => {
      const due = formatStoredDate(l.dueDate);
      const late = l.daysLate > 0 ? ` · ${l.daysLate} ${l.daysLate === 1 ? 'day' : 'days'} late` : '';
      return `${l.allocation}${installmentOf(l.number, l.of)} · ${fmt(l.amount)} · due ${due}${late}`;
    }),
    total: `Total: ${fmt(total)}`,
    outro: `To arrange payment, reply to this email and it will reach ${p.senderName}. Once you’ve sent the money, open Money › Club in your team’s portal and tap We’ve sent it, so the club knows to look for it.`,
  };
}

/** Why a team can't be reached (the preview names each one). */
export const UNREACHABLE_WORD = {
  no_head_coach: 'has no head coach',
  invitation_unanswered: 'has a head coach invitation nobody has accepted yet',
  only_you: 'has no one with money access but you',
} as const;
export type UnreachableWhy = keyof typeof UNREACHABLE_WORD;
/** A wave that reached nobody, for any reason: the mail service failed, or everyone it would email paused. One sentence for both, so
 *  the club is never told that someone paused. */
export const REMINDERS_NOT_SENT = 'The reminders couldn’t be sent. Try again in a few minutes, or tell the coaches yourself.';

// ── Teams, the way a treasurer talks (specimen 2) ─────────────────────────────────────────────

interface WordTeam { id: string; name: string; groupId: string | null; groupName?: string | null }

/**
 * "All 9 teams" (every active team) · "Boys · 6 teams" (every team in one group, when more than
 * three) · the names when three or fewer · else "N teams". Today the column is a bare count.
 */
export function teamsWord(teams: readonly WordTeam[], activeTeams: readonly WordTeam[]): string {
  const n = teams.length;
  if (n === 0) return 'No teams';
  const ids = new Set(teams.map(t => t.id));
  if (n > 1 && activeTeams.length === n && activeTeams.every(t => ids.has(t.id))) return `All ${n} teams`;
  if (n <= 3) {
    const names = teams.map(t => t.name);
    return names.length <= 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  }
  const first = teams[0];
  if (first.groupId && first.groupName && teams.every(t => t.groupId === first.groupId)) {
    const inGroup = activeTeams.filter(t => t.groupId === first.groupId);
    if (inGroup.length === n && inGroup.every(t => ids.has(t.id))) return `${first.groupName} · ${n} teams`;
  }
  return `${n} teams`;
}

// ── Club Tier Stage 3b: the plan, Budget vs. Actual, the board summary ────────────────────────
/* ✓ SETTLED BY /marketing 2026-10-07 (the 3b words pass, after the §271 walks), with the screens' block below.
   The row names are the hub's drawn words (specimens 1–3); the refusals carry what the drawing fixed (the figure
   in the way). The 3a sentences above were settled the same day, in their own pass. */

/** The revenue row nobody types: what the club billed its teams from the year's cost lines. */
export const FROM_THE_TEAMS_WORD = 'From the teams';
/** Under From the teams: money a team paid the club on a To-club request (not against a bill). */
export const ON_REQUEST_WORD = 'On request';
/** The standard word a request paid to a team files under (mig 317), under TEAM_SUPPORT_WORD. */
export const TEAM_SUPPORT_ITEM_WORD = 'Paid to teams on request';
/** A club ledger line filed to no budget word — every line typed before 3b, until someone files it. */
export const NOT_FILED_WORD = 'Not filed';
/** Months: the GST/HST collected and remitted (Part 3a; one row, owner call 2 at walk §562). The name's "other books" is
 *  from when a tournament's or house league's book also rode here; every book the club owns now files on the Statement. */
export const OTHER_BOOKS_WORD = 'The club’s other books and GST/HST';
/** A team's cash, read from the coaches' own books and never the club's (D1, Ask 4e). */
export const HELD_BY_THE_TEAM_WORD = 'Held by the team';
/** A team outside the reader's groups, where a club read would otherwise name it (B11: counted, never named). */
export const OUTSIDE_YOUR_GROUPS_WORD = 'A team outside your levels';
/** The teams' cash total, in its own band, worded as not the club's. */
export const TEAMS_CASH_TOTAL_WORD = 'Held by the teams · not the club’s money';

/** The Budget's refusals (C11, C10). Each says what is in the way, with the figure. */
export const CLUB_BUDGET_REFUSAL = {
  below_allocated: (allocated: number) =>
    `This line can’t be less than ${fmt(allocated)}, what is already allocated from it.`,
  over_line: (left: number) =>
    `That is more than is left on the line. Up to ${fmt(left)} can still be billed from it.`,
  periods_dont_add_up: (periodsTotal: number, lineTotal: number) =>
    `The dates add up to ${fmt(periodsTotal)}, and the line is ${fmt(lineTotal)}. Make them match to save.`,
  bad_period_amount: 'Each date needs an amount above zero.',
  bad_period_label: 'Each date needs a name.',
  year_has_lines: (year: string) => `${year} already has a plan. Add to it line by line.`,
  nothing_to_copy: (year: string) => `${year} has no lines to start from.`,
  different_months: (from: string, to: string) =>
    `${from} and ${to} don’t run the same months, so ${to} can’t start from ${possessive(from)} plan. Add its lines one by one.`,
  word_on_plan: (word: string) => `${word} is already on this year’s plan. Open that line to change it.`,
  line_changed: 'This line changed while you were editing it. Reopen it to see the latest.',
  not_a_cost_line: 'Only a cost line bills teams. This line plans money coming in.',
  line_not_found: 'That budget line isn’t on the club’s plan any more.',
  has_allocations: 'This line has allocations drawn from it, so it can’t be removed.',
  allocated_line_is_a_cost: 'Teams are billed from this line, so it stays a cost. Choose a money-out word.',
  bad_total: 'The line needs an amount above zero.',
  bad_description: 'A name is needed, 200 characters at most.',
  word_required: 'Choose what this line is filed under.',
  // Owner 2026-11-23: "GST/HST remitted" stays off the plan — it is the club's tax passed on, never a cost, so a planned
  // amount would be a cost no actual ever meets. /marketing 2026-11-23.
  tax_not_planned: 'GST/HST remitted is tax the club passes on, not a cost, so it can’t go on the plan.',
  bad_source_entry: 'That isn’t one of the club’s ledger entries.',
} as const;

/** The entry's "Filed under" refusals (Ask 4a). */
export const FILED_UNDER_REFUSAL = {
  wrong_side_out: 'Money out is filed under a money-out word.',
  wrong_side_in: 'Money in is filed under a money-in word.',
} as const;

// ── Club Tier Stage 3b, the screens (session 2): every sentence the Budget, Budget vs. Actual, the board
//    summary, a team's money, the payee report and the coach's Club tab print. ✓ SETTLED BY /marketing
//    2026-10-07 (twelve changed, the rest kept; the Months notes in club-money-reports.ts with them). ──

/** A partly billed cost line, under its name: the part the club pays itself unless it bills it to teams. */
export const notAllocatedCaption = (amount: number) =>
  `${fmt(amount)} not allocated · the club pays it unless you bill it to teams`; // dot-join-ok: a quiet caption, two items

/** The Budget's band captions (Total revenue · Total expenses · Closing balance). */
export const BUDGET_BAND_WORDS = {
  revenue: (fromTheTeams: number, otherLines: number) => (fromTheTeams > 0.005
    ? `${fmt(fromTheTeams)} from the teams${otherLines > 0 ? ` · ${otherLines} other ${otherLines === 1 ? 'line' : 'lines'}` : ''}`
    : otherLines > 0 ? `${otherLines} ${otherLines === 1 ? 'line' : 'lines'}` : 'Nothing planned yet'),
  expenses: (allocated: number) => (allocated > 0.005 ? `${fmt(allocated)} of it allocated to teams` : 'None of it allocated to teams yet'),
  /** "$30.00 less than the year opened with" — the plan's close against its opening. */
  closing: (net: number) => (Math.abs(net) <= 0.005
    ? 'The same as the year opened with'
    : `${fmt(Math.abs(net))} ${net < 0 ? 'less' : 'more'} than the year opened with`),
} as const;

/** Where the plan's opening comes from (Ask 5): worked out from the books, never typed. */
export const budgetOpeningNote = (opening: number, firstDay: string) =>
  `The year opened with ${fmt(opening)}, what the club’s books held on ${formatStoredDate(firstDay, { withYear: false })}. Revenue and expenses are planned; money is assumed to arrive and leave in its planned months.`;

/** The plan's closing rows' words ("Opening balance · Jan 1", "Net for 2026"). */
export const openingBalanceRowWord = (firstDay: string) => `Opening balance · ${formatStoredDate(firstDay, { withYear: false })}`;
export const netForYearWord = (year: string) => `Net for ${year}`;

/** By period, under the grid: how From the teams spreads. */
export const FROM_THE_TEAMS_SPREAD_NOTE = 'From the teams is placed by its installments’ due dates; every other line by its own dates.';
/** By period, money dated outside the year (it sits under No date yet, in the Total and in no month). */
export const outsideTheYearNote = (year: string) =>
  `Some of this plan is dated outside ${year}. It sits under No date yet: in the year’s Total, in no month. Change its dates to place it.`;

/** An empty year (C10): the shared compact empty card — one sentence, the fact, the action. */
export const emptyYearWords = (year: string, from: string | null) => ({
  title: `No plan for ${year} yet`,
  body: from != null
    ? `Start from ${possessive(from)} lines, amounts and dates moved a year on, or add lines one by one. Nothing is billed to a team until you bill it.`
    : 'Add lines one by one. Nothing is billed to a team until you bill it.',
  start: from != null ? `Start from ${possessive(from)} plan` : null,
});

/** The line window's allocations section. */
export const LINE_ALLOCATIONS_WORD = 'Allocated to teams';
export const allocationRowCaption = (teams: string, otherTeams: number, allocated: number, collected: number) =>
  `${[teams, otherTeams > 0 ? `${otherTeams} more ${otherTeams === 1 ? 'team' : 'teams'}` : ''].filter(Boolean).join(' · ')} · ${fmt(allocated)} allocated · ${fmt(collected)} collected`;
/** An allocation's teams: "9U A, 10U A and 11U AA" up to three; else "9 teams". Teams outside the reader's groups are
 *  counted, never named (B11). The line window's rows and the Bill window's warning (Stage 13d-4) both say it. */
export function teamsPhrase(a: { teamNames: readonly string[]; otherTeams: number }): string {
  const n = a.teamNames.length + a.otherTeams;
  if (a.otherTeams === 0 && a.teamNames.length > 0 && a.teamNames.length <= 3) return joinWithAnd(a.teamNames);
  return pluralize(n, 'team');
}
export const NOT_ALLOCATED_LEAD = 'The club pays this part itself unless you bill it to teams.';
/** Under the line window's allocation rows when they add up to more than the line's Allocated figure: each row reads as
 *  billed, while Allocated also takes off credits and money the club owes back (owner 2026-12-02, Stage 6 call 3). */
export const ALLOCATED_BELOW_ROWS_WORD = 'Allocated is less than these rows add up to: it takes off credits and money the club owes back.';

/** The board summary (the Overview tab) — Ask 1. */
export const SUMMARY_WORDS = {
  standsHeading: (today: string) => `Where the club stands · today, ${formatStoredDate(today, { withYear: false })}`,
  cashCaption: (books: number, pendingOut: number, pendingCount: number) =>
    `the club’s ${books} ${books === 1 ? 'book' : 'books'}${pendingCount > 0
      ? ` · ${pendingCount === 1 ? `a ${fmt(pendingOut)} cheque` : `${fmt(pendingOut)} in ${pendingCount} lines`} not yet cleared`
      : ''}`,
  owedCaption: (overdue: number, sent: number, carried: CarriedIn | null = null) =>
    [overdue > 0.005 ? `${fmt(overdue)} overdue` : null, carried ? CARRIED_WORDS.ofIt(carried) : null,
      sent > 0.005 ? `${fmt(sent)} sent, waiting for you` : null]
      .filter(Boolean).join(' · ') || 'nothing overdue',
  /** "Owed to the club" on a CLOSED year (13e B4, ask 13e-6 A): the figure is today's, never the year's close — said so,
   *  words only (the closing figure would be a new read). */
  notAtClose: (today: string) => `today, ${formatStoredDate(today, { withYear: false })}, not at the close`,
  waitingCaption: (count: number, holding: number) =>
    count === 0 ? 'nothing waiting'
      : `${count} ${count === 1 ? 'request' : 'requests'}${holding > 0 ? ` · ${holding} holding up a payout` : ''}`,
  againstHeading: (year: string) => `${year} against the budget`,
  /** "Left in the budget" (Club seats Stage 5, name 6; "Headroom" until then, still its name in code), said once, with its
   *  arithmetic (its one definition). `ended`: the year is over (3c), so it is said in
   *  the past — nothing is "left" of a year that has ended. */
  headroom: (headroom: number, revenueUnder: number, owed: number, ended = false) => {
    const head = headroom >= -0.005
      ? (ended ? `${fmt(headroom)} of the year’s planned spending went unspent.` : `Left in the budget: ${fmt(headroom)} of the year’s planned spending.`)
      : (ended ? `Spending ran ${fmt(Math.abs(headroom))} over the year’s plan.` : `Spending is ${fmt(Math.abs(headroom))} over the year’s plan.`);
    if (revenueUnder <= 0.005) return head;
    return ended
      ? `${head} Revenue came in ${fmt(revenueUnder)} under plan${owed > 0.005 ? `, and ${fmt(Math.min(owed, revenueUnder))} of that is what the teams still owe` : ''}.`
      : `${head} Revenue is ${fmt(revenueUnder)} under plan so far${owed > 0.005 ? `, and ${fmt(Math.min(owed, revenueUnder))} of that is what the teams still owe` : ''}.`;
  },
  /** The year column's heading: what has come in so far, or — once the year has ended — its actual. */
  actualHead: (ended: boolean) => (ended ? 'Actual' : 'So far'),
  teamsCashBand: (total: number, teams: number) =>
    `Held by the teams: ${fmt(total)} across ${teams} ${teams === 1 ? 'team' : 'teams'}. The coaches’ own books; never part of the club’s figures above.`,
  teamsCashBandShort: (total: number) =>
    `Held by the teams: ${fmt(total)} in all. The coaches’ own books, never in the club’s figures.`,
  /** The Export menu's first line: what the file is, and its year (a closed year's says Year-end report). */
  menuTitle: (year: string) => `Board report · ${year}`, // dot-join-ok: the menu’s heading: what it exports, then the year
  phoneYear: (spent: number, plannedOut: number, collected: number, plannedIn: number, headroom: number, ended = false) =>
    `Spent ${fmt(spent)} of ${fmt(plannedOut)} · collected ${fmt(collected)} of ${fmt(plannedIn)} · ${fmt(Math.abs(headroom))} ${headroom < -0.005 ? 'over the plan' : ended ? 'left unspent' : 'left in the budget'}`, // dot-join-ok: one caption of the year’s three figures, reworded only
  /** The board report's row for the same figure: its name says which way it went, so the amount is never a minus. */
  headroomRow: (headroom: number, ended: boolean) => (headroom < -0.005 ? 'Over the year’s plan' : ended ? 'Left unspent' : 'Left in the budget'),
} as const;

/**
 * "OWED TO THE CLUB" ON ACCOUNTING'S OVERVIEW (Club Tier Stage 13d-5, Ask 5 A; drawing tab 5 notes 2-4). The owner's band's
 * figure, name and caption (`owedToTheClub`, lib/club-band-view.ts). Here: what Revenue includes from the other books, and
 * the line under the books that opens a live season's Money page.
 */
type RevenueIncludes = { leagueFees: number; tournaments: readonly { name: string; amount: number }[] };

export const OWED_TO_THE_CLUB_WORDS = {
  /** Under Revenue: the money from the books beside the General ledger — null when there is none. */
  /** 13e B4 (ask 13e-6 A): the caption names its year — "2026–27 includes …" — so the tournament's year of revenue is
   *  never read as its book's balance today. */
  revenueIncludes: (inc: RevenueIncludes, yearName?: string) => {
    const parts = OWED_TO_THE_CLUB_WORDS.revenueParts(inc);
    return parts ? `${yearName ? `${yearName} ` : ''}includes ${parts}` : null;
  },
  /** What Revenue includes, the parts alone ("house league fees $2,355.00 · Harbourtown Invitational 2026 $1,440.00") — the
   *  board report's PDF row, whose label already says "what it includes". Null when there is none. */
  revenueParts: (inc: RevenueIncludes): string | null => {
    const parts = [
      Math.abs(inc.leagueFees) > 0.005 ? `house league fees ${fmt(inc.leagueFees)}` : null,
      ...inc.tournaments.map(t => `${t.name} ${fmt(t.amount)}`),
    ].filter(Boolean);
    return parts.length ? parts.join(' · ') : null;
  },
  /** The books table's column (13e B4): a book's balance is all-time, today's — never the year's. */
  balanceToday: 'Balance today',
  /** Said on the Overview's figure when house league's half could not be read, so the teams' part is never taken for the whole. */
  leagueDidntLoad: 'House league’s part didn’t load.',
  seasonDoor: (season: string, owing: number) =>
    `House league money: ${season} · ${owing > 0.005 ? `${fmt(owing)} still owing` : 'nothing owing'}`,
} as const;

/**
 * WHAT AN EVERY-YEAR OUTSTANDING INCLUDES (Club Tier 13e B5, ask 13e-7 A): Rep teams' Outstanding, a team's account band
 * and the Overview's "Owed to the club" keep their every-year figure and say what of it is from an earlier year.
 * Accounting › Teams is unchanged (the year's figure, the earlier year its own "+ $600.00 overdue from 2025–26" line).
 */
export const CARRIED_WORDS = {
  /** "includes $600.00 from 2025–26" — under a team's Outstanding. */
  includes: (c: CarriedIn) => `includes ${fmt(c.amount)} from ${c.yearName ?? 'earlier years'}`,
  /** "$1,200.00 of it from 2025–26" — inside the Overview's teams half. */
  ofIt: (c: CarriedIn) => `${fmt(c.amount)} of it from ${c.yearName ?? 'earlier years'}`,
} as const;

/**
 * OFF-PLAN, LINE BY LINE (Club Tier 13e B1 + B2, drawing tab 4): the window Budget vs. Actual's Off-plan tile opens, and
 * the Not filed note's door to the Ledger. Off-plan is spending only; the rows add up to the tile.
 */
export const OFF_PLAN_WORDS = {
  eyebrow: (yearName: string) => `Off-plan · ${yearName}`,
  title: (total: number) => `${fmt(total)} nobody budgeted`,
  // 13e C6 (/marketing 2026-11-17): "budget word", the row's own term; "Open a row" says what to do.
  lead: 'Spending under a budget word this year’s plan has no line for, and spending not filed under a budget word yet. Open a row to see its lines.',
  /** A row's sub-line after its category — the desk's; a phone's sheet reads the category alone (drawn so). */
  notPlannedMore: ' · not planned',
  notFiled: 'No budget word yet',
  /** After "No budget word yet" on an open year, at a desk. */
  notFiledMore: ' · file them on the Ledger',
  /** The Not filed note's door: to file on an open year; on a closed one the lines are locked, so to read them. */
  ledgerDoor: (locked: boolean) => (locked ? 'See them on the Ledger' : 'File them on the Ledger'),
  done: 'Done',
} as const;

/**
 * THIS MORNING'S INSTALLMENTS DUE, IN WORDS (Club Tier 13e B6, F-O6-2). The figure counts the overdue installments AND the
 * ones due in the next 14 days, so the line says the overdue first (the screen inks it red) and the rest as "more":
 * "7 overdue · 5 more in the next 14 days"; none overdue → "in the next 14 days"; none coming → "7 overdue".
 */
export function installmentsDueWords(total: number, overdue: number): { overdue: string | null; rest: string | null } {
  if (total <= 0) return { overdue: null, rest: 'none in the next 14 days' };
  const late = Math.min(Math.max(0, overdue), total);
  const coming = total - late;
  if (late === 0) return { overdue: null, rest: 'in the next 14 days' };
  return { overdue: `${late} overdue`, rest: coming > 0 ? `${coming} more in the next 14 days` : null };
}

/** A team's cash, as the club reads it (D1, Ask 4e): whose figure, and from which season. */
export function teamCashCaption(season: { live: boolean; closedOn: string | null } | null): string {
  if (!season) return 'The coaches haven’t started a season yet';
  if (season.live) return `${HELD_BY_THE_TEAM_WORD} · the coaches’ figure today`;
  return `${HELD_BY_THE_TEAM_WORD} · at close, ${formatStoredDate(season.closedOn, { withYear: false })}`;
}
/** The same, shortest — under a figure in the teams table, only when the season is not live. */
export const teamCashClosedWord = (closedOn: string | null) => `at close, ${formatStoredDate(closedOn, { withYear: false })}`;

/* ⚰ `teamAccountCallout` (the account's four-line callout, ending "Nothing here can be changed") retired with Club
   Accounting · Teams, Ask 7 (2026-10-16): it stopped being true when a Billed row began opening the team's bill over the
   page (Stage 3d). One lock line under the band says the one thing it was for — `TEAM_ACCOUNT_WORDS.lockLine`. */

// ── Club Accounting · Teams (owner, ruled 2026-10-16): the Teams tab, the Overview's teams card, and a team's account
//    inside the tab. Drafted as drawn (hub M3iNQq4N8cRWeZCdN6G8Ps v3); a /marketing words pass on exactly these. ──

/** Accounting › Teams — the cash band and the line under a team's Outstanding. The band, the filter and "No group" went with
 *  Team Structure Stage 3b: the table bands by level in the one order and says "No level" (lib/team-structure-words.ts). */
export const TEAMS_WORDS = {
  /** The cash band under the table: no "above" — on this tab there are no club figures above it (Ask 1). */
  heldBand: (total: number, teams: number) =>
    `Held by the teams: ${fmt(total)} across ${pluralize(teams, 'team')}. The coaches’ own books, never part of the club’s figures.`,
  /** First in a phone row's line ("Holding up a payout · $300.00 owed"); `STILL_OPEN_WORDS.holding` is the same words
   *  after a count. */
  holding: 'Holding up a payout',
  /** Ask 8 + correction C2: what an EARLIER year still owes, under the year's Outstanding — red, and said, while any of it
   *  is late; never added into the year's figure. "+ $600.00 overdue from 2025–26" — in two halves that each stay whole, so
   *  a squeezed column breaks it before "from", never inside "2025–26". */
  earlierYear: (amount: number, yearName: string, late: boolean) => ({
    owed: late ? `+ ${fmt(amount)} overdue` : `+ ${fmt(amount)}`,
    from: `from ${yearName}`,
  }),
} as const;

/** The Overview's teams card (Ask 3): two counts, every year, as its band counts (correction C1), and the door. */
export const TEAMS_CARD_WORDS = {
  title: 'The teams',
  meta: (teams: number, yearName: string) => `${pluralize(teams, 'team')} · ${yearName}`,
  late: (n: number) => `${pluralize(n, 'team')} ${n === 1 ? 'has' : 'have'} money late`,
  /** After the late clause the subject is understood ("· 4 have a request waiting for you"); alone it names the teams. */
  waiting: (n: number, alone: boolean) =>
    `${alone ? pluralize(n, 'team') : n} ${n === 1 ? 'has' : 'have'} a request waiting for you`,
  upToDate: 'Every team is up to date',
  phoneLate: (n: number) => `${n} with money late`,
  phoneWaiting: (n: number) => `${n} with a request waiting`,
  door: 'Teams',
} as const;

/** A team's account, inside the Teams tab (Asks 2, 4–7). */
export const TEAM_ACCOUNT_WORDS = {
  /** The Team pill (the Ledger's Book pill's control): its label, and the choice that goes back to the table. */
  pill: 'Team',
  allTeams: 'All teams',
  allTeamsDetail: (n: number) => pluralize(n, 'team'),
  /** The season line (Ask 6): the live season, else the last closed one, and the person to call. */
  closedOn: (closedOn: string | null) => (closedOn ? `closed ${formatStoredDate(closedOn, { withYear: false })}` : 'closed'),
  headCoaches: (names: readonly string[]) => `head ${names.length === 1 ? 'coach' : 'coaches'} ${joinWithAnd(names)}`,
  noHeadCoach: 'No head coach',
  noSeason: 'No season yet',
  /** Ask 7: the one figure the club reads but doesn't own, said once, beside the band. */
  lockLine: (teamName: string, live: boolean) => (live
    ? `Cash on hand is ${possessive(teamName)} own figure, read from its coaches’ books today. The club never adds it to its figures.`
    : `Cash on hand is ${possessive(teamName)} own figure, as its coaches’ books stood when its last season closed. The club never adds it to its figures.`),
  /** Ask 5. "Needs you" is the bill window's own band word. */
  needsYou: 'Needs you',
  needsYouMeta: (count: number, amount: number) => `${count} · ${fmt(amount)}`,
  needsYouNote: (teamName: string, bills: boolean, requests: boolean) => (bills && requests
    ? `A row opens ${possessive(teamName)} bill, where you record a payment or remind its coaches. A request opens where you answer it.`
    : requests ? 'A row opens the request, where you answer it.'
    : `A row opens ${possessive(teamName)} bill, where you record a payment or remind its coaches.`),
  /** A row's "· installment 1 of 3" (a phone's "· 1 of 3"). */
  installmentOf: (n: number, of: number, short: boolean) => (of > 1 ? ` · ${short ? '' : 'installment '}${n} of ${of}` : ''),
  /** A row from a closed fiscal year says so (Ask 5). */
  fromYear: (yearName: string) => `from ${yearName}`,
  statement: 'Statement',
  statementNote: 'A line opens the bill or the request it came from. A finished season’s lines stay under its name.',
  /** Ask 6: the mirror of Rep Teams' "With the club", for anyone who can open Rep Teams. */
  inRepTeams: 'In Rep teams',
  teamPage: (teamName: string) => `${possessive(teamName)} team page`,
  teamPageCaption: 'Coaches, roster, schedule and seasons',
} as const;

/** The Rep Teams team page's "What the club sees" — the two lines 3b and Ledger Parity add. */
export const WHAT_THE_CLUB_SEES_3B = {
  cash: 'The team’s cash on hand (one figure; never its other spending or the rest of its books)',
  sharedPayees: 'What it recorded paying the payees you share',
  // The club's Families page shows each child's season dues on a club-owned rep team (F-XR-1): owed, paid and the rest of
  // the ladder, and the family record's History lists each payment's date and amount. So this row is about dues, never
  // "payments" in the sense of the team's own books, which the club does not read.
  familyDues: 'What each family owes and has paid (on Families)',
} as const;

/** The coach's Money › Club tab, one quiet line at its foot (Ask 4c): what the club reads, and never. */
export const coachWhatTheClubReads = (orgName: string) =>
  `${orgName} sees what you owe it, your requests, your cash on hand and what you pay the payees it shares. On its Families page it also sees each family’s dues: what’s owed, credited, paid and handed back, and when a reminder last reached them. It never sees your other spending or the rest of your books.`;

/** The shared-payee report (specimen 5): the door on the payee's window, the callout, the bands. */
export const PAYEE_REPORT_WORDS = {
  door: 'What the teams recorded paying it',
  doorCaption: (teams: number, total: number, year: string) =>
    teams === 0 ? `Nothing recorded in ${year}` : `${teams} ${teams === 1 ? 'team' : 'teams'} · ${fmt(total)} in ${year}`,
  callout: (payee: string, year: string, sharedOn: string | null) =>
    `What each team recorded paying ${payee} in ${year}${sharedOn ? `, since you shared it with your teams on ${formatStoredDate(sharedOn, { withYear: false })}` : ''}. These are the teams’ own records, not proof that a payment was made.`,
  calloutShort: (sharedOn: string | null) =>
    `What each team recorded paying it${sharedOn ? ` since you shared it on ${formatStoredDate(sharedOn, { withYear: false })}` : ''}. The teams’ own records, not proof of payment.`,
  recordedBand: (teams: number, total: number) => `${teams} ${teams === 1 ? 'team' : 'teams'} recorded · ${fmt(total)}`,
  nothingBand: (n: number) => `Nothing recorded · ${n}`,
  rowSpan: (count: number, first: string | null, last: string | null) =>
    `${count} ${count === 1 ? 'payment' : 'payments'}${first && last
      ? ` · ${first === last ? formatStoredDate(first, { withYear: false }) : `${formatStoredDate(first, { withYear: false })} to ${formatStoredDate(last, { withYear: false })}`}`
      : ''}`,
  outOfPocket: 'paid by a family',
} as const;

/** The Ledger's "Filed under" hint (Ask 4a): is the word on this year's plan? `year` is the fiscal year's NAME. */
export const filedUnderHint = (onPlan: { planned: number } | null, year: string) =>
  (onPlan ? `On the ${year} plan · ${fmt(onPlan.planned)} planned.` : `Not on the ${year} plan, so it counts as off-plan.`);
export const FILED_BY_ITS_SOURCE = 'Filed by where it came from';
export const wasCategoryWord = (legacy: string) => `was: ${legacy}`;

// ── Club Tier Stage 3c: the fiscal year (Ask 9 — "fiscal year", the club side only, never "financial
//    year"). ✓ SETTLED BY /marketing 2026-10-08 (the 3c words pass), with the screens' block below. ──

/** A write dated into a closed fiscal year (call 2; the hub's specimen 3 words). `day` the date it was given,
 *  `year` the closed year it falls in, `nextDay` the first day of the first OPEN year. */
export const yearClosedWords = (p: { day: string; year: string; nextDay: string; reopen: string | null }) =>
  `${formatStoredDate(p.day)} is in ${p.year}, which is closed. Date it ${formatStoredDate(p.nextDay)} or later${p.reopen ? `, or reopen ${p.reopen} first` : ''}.`;

/** A change to a line, a payment or a bill that sits in a closed fiscal year (Undo, Reverse, Void, an edit). */
export const recordedInClosedYearWords = (year: string, reopen: string | null) =>
  `Recorded in ${year}, which is closed.${reopen ? ` To change it, reopen ${reopen}.` : ''}`;

/** A plan line, its dates, or an allocation from it, on a closed fiscal year. */
export const planClosedWords = (year: string, reopen: string | null) =>
  `${year} is closed, so its plan can’t change.${reopen ? ` To change it, reopen ${reopen}.` : ''}`;

/** The fiscal year's window, Close and Reopen: refusals in words. */
export const FISCAL_YEAR_REFUSAL = {
  not_found: 'That fiscal year isn’t one of the club’s.',
  not_ended: (year: string, lastDay: string) => `${year} runs until ${formatStoredDate(lastDay)}. A year can be closed once it has ended.`,
  already_closed: (year: string) => `${year} is already closed.`,
  close_order: (year: string) => `Close ${year} first. Fiscal years close oldest first.`,
  not_closed: (year: string) => `${year} isn’t closed.`,
  not_latest: (latest: string) => `Only the latest closed year can be reopened. Reopen ${latest} first.`,
  reason_required: 'Say why you’re reopening it. The reason is kept with the year.',
  bad_reason: 'Keep the reason to 500 characters.',
  bad_name: 'A name is needed, 40 characters at most.',
  name_taken: (name: string) => `Another fiscal year is already called ${name}.`,
  year_closed: (year: string) => `${year} is closed, so its name can’t change.`,
  first_close_done: 'The first month can’t change once a fiscal year has been closed.',
  bad_month: 'Choose the month the fiscal year starts in.',
  split_below_allocated: (line: string, allocated: number, staying: number) =>
    `${line} has ${fmt(allocated)} billed to teams, and only ${fmt(staying)} of the line would stay in this year. Change its dates first.`,
} as const;

/** Only an open season is billed (S3C-09). */
export const SEASON_CLOSED_REFUSAL = (teamName: string) =>
  `${teamName} has no season running, so it can’t be billed. Bill it once its next season starts.`;
/** Why a team's row offers no season on New allocation. */
export const NO_SEASON_RUNNING_WORD = 'No season running';

/** The pasted ledger-entry id has left New allocation (C17). */
export const SOURCE_ENTRY_RETIRED =
  'An allocation is billed from a budget line, or as an off-plan bill. It no longer links to a ledger entry.';

/** Budget vs. Actual: last year's bills, paid this year (Ask 4) — under From the teams, Budgeted blank. */
export const lastYearsBillsWord = (yearBefore: string) => `${possessive(yearBefore)} bills, paid this year`;
export const lastYearsBillsCaption = (yearBefore: string) => `planned and billed in ${yearBefore}`;

/** The Overview, once a fiscal year has ended and is still open (Ask 2's door). */
export const yearEndedWords = (year: string, lastDay: string) =>
  `${year} ended on ${formatStoredDate(lastDay, { withYear: false })} and is still open. Close it to lock its books before you print its year-end report.`;

/** The Overview's "From 2025–26, still open" (Ask 4). */
export const stillOpenFromWord = (year: string) => `From ${year}, still open`;

/** The coach's Club tab (Ask 8b): an unpaid bill from an earlier season, under a band naming it. */
export const stillOwedFromSeasonWord = (seasonName: string) => `Still owed from the ${seasonName}`;

/** Compare › Against last year: an earlier year's bills paid in either year, as one row (so the columns compare
 *  like with like). */
export const EARLIER_YEARS_BILLS_WORD = 'Earlier years’ bills, paid that year';

/** The year-end report: the one line instead of the teams' cash (specimen 5). */
export const YEAR_END_NO_TEAM_CASH = 'Each team’s own cash is its coaches’ money, not the club’s, and isn’t part of this report.';

// ── Club Tier Stage 3c, the screens (session 2): the fiscal year's window, the close and Reopen, a closed year's
//    line, the year that opens, New allocation in the line's window, a payee's window. ✓ SETTLED BY /marketing
//    2026-10-08 — the drawings (hub v46, Mockups → Stage 3c) fixed what each must CARRY; the pass settled the words. ──

const day3c = (d: string, withYear = false) => formatStoredDate(d, { withYear });
/** A month's name from its number (1–12) or from a day ("2026-09-01"). */
export const monthName = (m: number | string) => MONTH_NAMES_LONG[(typeof m === 'number' ? m : Number(m.slice(5, 7))) - 1] ?? '';
/** "Sep 1, 2025 to Aug 31, 2026" — a fiscal year's two days. */
export const fiscalYearSpanWords = (y: { firstDay: string; lastDay: string }) => `${day3c(y.firstDay, true)} to ${day3c(y.lastDay, true)}`;

/** Budget › Tools › Fiscal year (specimen 1; Ask 5). */
export const FISCAL_YEAR_WINDOW_WORDS = {
  // Club seats Stage 2 (ruling 7): the window lives in Accounting › Setup; Budget › Tools and Budget's empty plan open it in place.
  // dot-join-ok: the window's eyebrow: where it lives (two items)
  eyebrow: 'Accounting · Setup',
  toolsHint: 'When the year starts, and its name',
  startsIn: 'Starts in',
  thisYear: 'This year',
  nextYear: 'Next year',
  closedYears: 'Closed years',
  noneClosed: 'None yet',
  firstMonthHint: 'The month the club’s plan and books start each year. You can change it until the first fiscal year is closed.',
  firstMonthLocked: 'It can’t change once a fiscal year has been closed.',
  nameLabel: 'This year’s name',
  nameHint: 'Shown on every money tab and in every export. You can rename it while the year is open.',
  /** Next year can be named before it starts (§283 walk, owner 2026-10-08) — above all the short year a new first
   *  month makes. Its hint is the span alone, so the treasurer sees which months the name is for. */
  nextNameLabel: 'Next year’s name',
  /** A blank name is held (never sent), its reason under its field; the other year's name still saves. */
  nameMissingThis: 'Give this year a name to save it.',
  nameMissingNext: 'Give next year a name to save it.',
  whatChanges: 'What changes',
  keepsWhy: 'it has begun, so it keeps its months',
  shortWhy: 'the year that changes',
  thenWhy: 'and every year after',
  /** The consequence of a first-month change, said before the save. */
  moves: (p: { shortName: string; moved: number; split: number; movedFrom: string | null; movedTo: string | null; toName: string }) => {
    const parts: string[] = [];
    if (p.moved > 0) {
      const from = p.movedFrom, to = p.movedTo;
      // "dated September to December 2027" — the months through the shared month formatter (never a year taken apart here).
      const when = from && to
        ? (from.slice(0, 7) === to.slice(0, 7)
          ? ` dated ${formatMonthLong(from.slice(0, 7) as MonthKey)}`
          : ` dated ${formatMonthLong(from.slice(0, 7) as MonthKey)} to ${formatMonthLong(to.slice(0, 7) as MonthKey)}`)
        : '';
      parts.push(`${possessive(p.shortName)} plan has ${pluralize(p.moved, 'line', 'lines')}${when}. ${p.moved === 1 ? 'It moves' : 'They move'} to ${possessive(p.toName)} plan with ${p.moved === 1 ? 'its' : 'their'} dates.`);
    }
    if (p.split > 0) {
      parts.push(`${pluralize(p.split, 'line crosses', 'lines cross')} the new end, so ${p.split === 1 ? 'it is' : 'each is'} split by its dates, one line in each year.`);
    }
    parts.push('No ledger line moves: each counts in the year its date falls in.');
    return parts.join(' ');
  },
  fresh: (month: string, name: string, span: string) => `Nothing is planned or recorded yet, so the fiscal year starts in ${month}: ${name}, ${span}.`,
  wholeNext: (current: string, next: string, month: string) => `${current} keeps its months, and ${next} already starts in ${month}. No plan line or ledger line moves.`,
  keep: (month: string) => `Keep ${month}`,
  change: (month: string) => `Start the year in ${month}`,
  changeShort: (month: string) => `Start in ${month}`,
  changing: 'Changing…',
  changed: (month: string) => `The fiscal year now starts in ${month}.`,
  /** Under a new club's empty first plan: one quiet line with an olive door. */
  newClub: 'The fiscal year runs January to December. If yours starts in another month, set it before you plan.',
  newClubDoor: 'Set the fiscal year',
} as const;

/** A closed (or reopened) year's one line under the toolbar (specimen 3; Asks 1, 3). */
export const YEAR_LINE_WORDS = {
  closed: (name: string, by: string | null, on: string) =>
    `${by ?? 'Someone'} closed it on ${day3c(on, true)}. Its books and its plan are locked.`,
  closedAgain: (at: string, by: string | null, reason: string) => ` It was reopened ${day3c(at)} by ${by ?? 'someone'} (“${reason}”) and closed again.`,
  reopenedLead: (name: string) => `${name} was reopened`,
  reopened: (at: string, by: string | null, reason: string) =>
    ` ${day3c(at)} by ${by ?? 'someone'}: “${reason}”. Its books and its plan are open until it is closed again.`,
  closedLead: (name: string) => `${name} is closed.`,
  onlyLatest: (latest: string) => `Only ${latest}, the latest closed year, can be reopened.`,
  /** A year before the club's first close: inside the closed stretch, with no close of its own. */
  lockedBeforeLead: (name: string) => `${name} is locked.`,
  lockedBefore: ' It comes before the club’s first closed fiscal year, so its books and its plan can’t change.',
  /** The Overview's line once a year has ended and until someone closes it (Ask 2's door). */
  endedLead: (name: string, lastDay: string) => `${name} ended on ${day3c(lastDay)} and is still open.`,
  endedRest: ' Close it to lock its books before you print its year-end report.',
  reopen: 'Reopen',
  /** A closed year's line can no longer be allocated: the unbilled part says what happened. */
  clubPaid: 'the club paid it',
  clubPaidLead: 'The club paid this part itself.',
} as const;

/** The close question (specimen 3; Asks 2, 4; redrawn as Ask 10, §283 walk 5, 2026-10-08 — the outcome first:
 *  the year's path, then one line for each kind of money still open, then the promises). */
export const CLOSE_YEAR_WORDS = {
  eyebrow: (name: string) => `Accounting · ${name}`,
  title: (name: string) => `Close ${name}?`,
  /** A re-close: who reopened it, when, and why — one line above the path. */
  reopenedBy: (at: string, by: string | null) => `Reopened ${day3c(at)} by ${by ?? 'someone'}`,
  reopenedWhy: (reason: string) => `“${reason}”`,
  // The year's path: what locks → what it closes at → the year that opens on it.
  pathLocks: 'Locks',
  pathLocksWhat: (books: number, lines: number) => `${pluralize(books, 'book', 'books')}, ${pluralize(lines, 'line', 'lines')}, and its plan`,
  pathClosing: 'Closing balance',
  /** The change since the close a Reopen undid. */
  pathChange: (change: number) => (Math.abs(change) < 0.005 ? 'Same as last close'
    : `${change > 0 ? '+' : '−'}${fmt(Math.abs(change))} since last close`),
  // "Carries into" (/marketing, 2026-10-08): the path's last stop is where the closing balance goes, Ask 4's word.
  pathOpens: 'Carries into',
  pathOpensWhat: 'As its opening balance, locked',
  pathNextPlan: (lines: number) => (lines > 0 ? `Its own plan · ${pluralize(lines, 'line', 'lines')}` : 'No plan yet · start it on the Budget'),
  // On a phone the path stacks: the figure, then what locks, then the year that opens on it.
  pathLocksPhone: (name: string) => `Locks ${name}`,
  pathLocksPhoneWhat: (span: string, books: number, lines: number) =>
    `${span} · ${pluralize(books, 'book', 'books')}, ${pluralize(lines, 'line', 'lines')}, and its plan`,
  pathOpensPhone: (next: string) => `${next} opens on it, locked`,
  stillOpen: 'Still open',
  stillOpenNote: 'None of these stop the close.',
  nothingOpen: (name: string) => `Nothing is still open in ${name}.`,
  // One line each: the count sits in its own column, so each noun follows it.
  installmentsNoun: (n: number) => (n === 1 ? 'installment owed' : 'installments owed'),
  requestsNoun: (n: number) => (n === 1 ? 'request waiting on you' : 'requests waiting on you'),
  requestsNounShort: (n: number) => (n === 1 ? 'request waiting' : 'requests waiting'),
  unfiledNoun: (n: number) => (n === 1 ? 'line not filed under a word' : 'lines not filed under a word'),
  unfiledNounShort: (n: number) => (n === 1 ? 'line not filed' : 'lines not filed'),
  pendingNoun: (n: number) => (n === 1 ? 'line not cleared' : 'lines not cleared'),
  /** An installment state, said once on its word (red when late). */
  installmentState: (state: 'overdue' | 'sent' | 'upcoming', on: string) =>
    (state === 'overdue' ? `overdue since ${day3c(on)}` : state === 'sent' ? `sent ${day3c(on)}, waiting for you` : `due ${day3c(on)}`),
  installmentStateShort: (state: 'overdue' | 'sent' | 'upcoming') =>
    (state === 'overdue' ? 'overdue' : state === 'sent' ? 'sent, waiting for you' : 'still to come'),
  /** A state's amount, when the row's one figure can't say it: several installments of one size ("$600.00 each"). */
  installmentEach: (amount: string) => `${amount} each`,
  /** Past three teams the names stop: "13U AAA, 14U AA, 15U AAA and 2 more". */
  moreTeams: (n: number) => `and ${n} more`,
  holdingPayout: (n: number) => (n === 1 ? 'holding up its payout' : `${n} holding up a payout`),
  unfiledWhy: (name: string) => `off-plan in ${name}`,
  unfiledWhyShort: 'off-plan',
  pendingWhy: (next: string) => `counts in ${next} when it clears`,
  pendingWhyShort: (next: string) => `clears in ${next}`,
  // The bank's row (Bank balance check BC5a, owner 2026-11-06 "Close row"): one per account, no count. BC5b /marketing
  // 2026-11-06: one short noun on a desk and a phone, as long as its siblings ("{account} not checked in the last month of
  // {year}" ran past them); the detail beside it says when ("last checked {date}" / "no check by {date}").
  bankUncheckedNoun: (account: string) => `${account} not checked`,
  bankOffNoun: (account: string, amount: string) => `${account} off by ${amount}`,
  bankLastChecked: (date: string) => `last checked ${formatStoredDate(date)}`,
  bankNoCheckBy: (lastDay: string) => `no check by ${formatStoredDate(lastDay)}`,
  /** The three promises, in one line at the foot, read just before the button that relies on them. */
  promises: 'Nothing is deleted, and you can reopen it while it is the latest closed year. Closing the club’s year never touches a team’s own book.',
  promisesShort: 'Nothing is deleted, and you can reopen it. A team’s own book is never touched.',
  notYet: 'Not yet',
  close: (name: string) => `Close ${name}`,
  closingNow: 'Closing…',
  done: (name: string, next: string, closing: string) => `${name} is closed. ${next} opens on ${closing}, locked.`,
  failed: 'The year couldn’t be closed. Please try again.',
  offline: 'The year couldn’t be closed. Check your connection and try again.',
  loadFailed: 'What closing the year would do couldn’t be loaded. Please try again.',
} as const;

/** Reopen (specimen 3; Ask 3). The button is white: reopening is neither a money move nor destructive. */
export const REOPEN_YEAR_WORDS = {
  title: (name: string) => `Reopen ${name}?`,
  lead: (name: string, next: string) =>
    `Its books and plan unlock until you close it again. Meanwhile ${next ? `${possessive(next)}` : 'the next year’s'} opening balance follows the books, and ${possessive(name)} year-end report can change.`,
  label: 'Why',
  hint: 'Kept with the year: who reopened it, when, and why.',
  keep: 'Keep it closed',
  confirm: (name: string) => `Reopen ${name}`,
  busy: 'Reopening…',
  failText: 'The year couldn’t be reopened.',
  done: (name: string) => `${name} is open again. Close it from the Overview when it’s ready.`,
} as const;

/** A record dated in a closed year: its corrections are absent, one locked sentence in their place (S3C-07). */
export const lockedRecordWords = (verb: 'undo' | 'change' | 'reverse' | 'void', year: string, reopen: string | null) =>
  `Recorded in ${year}, which is closed.${reopen ? ` To ${verb} it, reopen ${reopen}.` : ''}`;

/** The Ledger's locked line (S3C-07): a closed year's pending line keeps one action — it clears into the open year. */
export const LEDGER_LOCK_WORDS = {
  clear: 'It cleared today',
  clearing: 'Clearing…',
  clearsNote: 'It can still clear: it is then posted and dated the day it clears, in the open year.',
  cleared: (what: string) => `${what} cleared today. It counts in the open year; the day it was written stays with it.`,
  clearFailed: 'It couldn’t be cleared. Please try again.',
  clearOffline: 'It couldn’t be cleared. Check your connection and try again.',
} as const;

/** The Budget's opening row once the year before is closed (Ask 4). */
export const carriedOpeningWords = (prior: string, closedOn: string) => `${possessive(prior)} closing, locked when it closed on ${day3c(closedOn)}`;
export const carriedOpeningNote = (opening: string, prior: string) =>
  `The year opened with ${opening}, ${possessive(prior)} closing balance, locked when ${prior} was closed. Revenue and expenses are planned; money is assumed to arrive and leave in its planned months.`;

/** Budget vs. Actual's band on a closed year: Cash on hand is the year's closing. */
export const cashAtCloseCaption = (lastDay: string) => `the club’s books · at the close, ${day3c(lastDay)}`;

/** The Overview's "From 2025–26, still open" (Ask 4): each row's state. */
export const STILL_OPEN_WORDS = {
  overdue: (due: string) => `Overdue since ${day3c(due)}`,
  sent: (on: string) => `Sent ${day3c(on)}, waiting for you`,
  upcoming: (due: string) => `Due ${day3c(due)}`,
  holding: 'holding up a payout',
  request: (what: string) => `Request · ${what}`,
} as const;

/** Compare › Against last year (Ask 8c): the pill's choice, and the heading that names the spans compared. */
export const AGAINST_LAST_YEAR_WORDS = {
  option: (lastYear: string) => `Against ${lastYear}`,
  change: 'Change',
  /** Under a year's heading: the span its figures cover (the server's spans — the same months, a year apart). */
  columnSpan: (from: string, to: string) => `${day3c(from)} to ${day3c(to)}`,
  bothClosed: 'Both years are closed, so neither column can move: each shows its books as they were closed.',
  frozen: 'Last year is closed, so its column can’t move: it shows the books as they were closed.',
  open: 'Both columns follow the books until each year is closed.',
  key: 'Change is this year less last year. More revenue and less spending are better (green); the reverse is worse (red).',
} as const;

/** The year-end report (specimen 5): its titles and sections. */
export const YEAR_END_WORDS = {
  title: 'Year-end report',
  /** The Export menu's one line on a closed year (owner, §283 W7 2026-10-08): the name, never its contents. */
  menuTitle: (year: string) => `Year-end report · ${year}`,
  closedBy: (by: string | null, on: string) => `Closed ${day3c(on, true)}${by ? ` by ${by}` : ''}`,
  prepared: (on: string) => `Prepared ${day3c(on, true)}`,
  atAGlance: 'The year at a glance',
  openingOn: (d: string) => `Opening balance · ${day3c(d, true)}`,
  closingOn: (d: string) => `Closing balance · ${day3c(d, true)}`,
  againstBoth: (lastYear: string | null) => (lastYear ? `The year against its budget and against ${lastYear}` : 'The year against its budget'),
  varianceKey: 'A + Variance is better than the budget, a − worse. Money counts in the year it came into or left the club’s books.',
  books: 'The club’s books at the close',
  booksTotal: 'The club’s cash',
  teams: 'The teams’ standing with the club',
  carried: (next: string) => `Still open at the close, carried into ${next}`,
  carriedInstallments: (n: number, teams: string) => `${pluralize(n, 'installment', 'installments')} still owed${teams ? ` (${teams})` : ''}`,
  carriedRequests: (n: number, teams: string) => `${pluralize(n, 'request', 'requests')} waiting for the club${teams ? ` (${teams})` : ''}`,
  carriedPending: (n: number, payees: string) => `${pluralize(n, 'line', 'lines')} not yet cleared${payees ? ` (${payees})` : ''}`,
  nothingCarried: 'Nothing was still open at the close.',
  foot: (name: string) => `Year-end report ${name} · the year is closed and its figures are locked`,
} as const;

/** New allocation, in the line's window (specimen 6; Ask 6). */
export const NEW_ALLOCATION_WORDS = {
  fromLineEyebrow: (line: string, year: string, left: string, allocated: string | null) =>
    `${line} · ${year} · ${left} left${allocated ? ` · ${allocated} already allocated` : ''}`,
  fromLineTitle: (line: string) => `Bill teams from ${line}`,
  eyebrow: 'Allocations',
  title: 'New allocation',
  billFrom: 'Bill from',
  billFromPick: (year: string) => `Choose a line on the ${year} plan`,
  billFromLines: (year: string) => `${year} plan · cost lines with something left`,
  billFromNone: 'Not on the plan',
  offPlan: 'An off-plan bill',
  offPlanDetail: 'no line',
  lineLeft: (left: string) => `${left} left`,
  noLinesLeft: (year: string) => `Nothing is left to bill on the ${year} plan.`,
  name: 'Name',
  amount: 'Amount',
  amountUpTo: (left: string) => `Up to ${left}. What you don’t bill stays on the line.`,
  split: 'Split',
  payBy: 'Pay by',
  splitEven: 'Evenly',
  splitFixed: 'By amount',
  splitPercent: 'By percentage',
  splitSessions: 'By sessions',
  payOne: 'One payment',
  payInstallments: (n: number) => `${n} installments`,
  dueOn: 'Due',
  team: 'Team',
  season: 'Season',
  share: 'Share',
  teamsLabel: 'Teams billed',
  tick: (team: string) => `Bill ${team}`,
  noSeason: (last: { name: string; closedOn: string | null } | null) =>
    (last ? `No season running: its ${last.name} closed${last.closedOn ? ` on ${day3c(last.closedOn)}` : ''}` : 'No season running yet'),
  ownPayments: (team: string) => `${possessive(team)} own payments`,
  ownPaymentsHead: 'Own payments',
  paysIn: 'This team pays in',
  /** A team's own-payments choices (§283 W8, owner 2026-10-08): the bill's schedule leads and says so, and every
   *  other choice says it is the team's own — "2 installments" twice, one of them the bill's, read as one choice. */
  billsSchedule: (schedule: string) => `As the bill · ${schedule}`,
  ownSchedule: (n: number) => `Its own · ${n} installments`,
  /** The way back from a team's own payments: drops them and folds the row. */
  useBillsSchedule: 'Use the bill’s schedule',
  paymentsCount: (n: number) => `${n} payments`,
  /** A team's own installments as a numbered list (owner A1, 2026-10-18): the column labels, and each box's own name. */
  ownDateHead: 'Due date',
  ownAmountHead: 'Amount',
  ownDateLabel: (team: string, n: number) => `${team}: due date for installment ${n}`,
  ownAmountLabel: (team: string, n: number) => `${team}: amount for installment ${n}`,
  paymentsAddUp: (sum: string, share: string) => `These add up to ${sum} of its ${share} share.`,
  teamsCount: (n: number) => pluralize(n, 'team', 'teams'),
  nothingLeft: 'nothing left over',
  short: (d: string) => `${d} short`,
  over: (d: string) => `${d} over`,
  percentShort: (d: string) => `${d}% short of 100%`,
  percentOver: (d: string) => `${d}% over 100%`,
  notes: 'Notes',
  notesHint: 'For the club’s own reference; teams don’t see it',
  cancel: 'Cancel',
  create: 'Create allocation',
  creating: 'Creating…',
  made: (amount: string, teams: number) => `Billed ${amount} to ${pluralize(teams, 'team', 'teams')}`,
  pickTeams: 'Tick at least one team.',
  pickDue: 'Give each payment a due date.',
  pickLine: 'Choose what this bills from.',
  /** Ask 11 (owner 2026-10-08): the button says what it bills — the house pattern for a money action. A phone
   *  leaves the amount to the closing row. */
  bill: (teams: number, amount: string | null) => `Bill ${pluralize(teams, 'team', 'teams')}${amount ? ` · ${amount}` : ''}`,
  billing: 'Billing…',
  /** The teams under their groups (Ask 11). */
  all: 'All',
  none: 'None',
  allLabel: 'Tick every team that can be billed',
  noneLabel: 'Untick every team',
  teams: 'Teams',
  notInGroup: 'No level',
  tickGroup: (group: string) => `Bill every team in ${group}`,
  /** A whole age group's box (Team Structure Stage 3b, ruling g): "Bill every U11 team in Rep". */
  tickAge: (age: string, level: string | null) => (level ? `Bill every ${age} team in ${level}` : `Bill every ${age} team`),
  /** The season said once above the list (ruling e); a team on another season carries its own. */
  seasonForAll: (season: string) => `${season} for every team below`,
  groupFigure: (group: string, what: 'percentage' | 'share') => `${possessive(group)} ${what}`,
  /** Due says something only for a team paying on a schedule of its own — in the dropdown's own words (owner A3,
   *  2026-10-18). No-break spaces inside each half, so a narrow column breaks only after the "·". */
  ownDue: (n: number) => `Its\u00a0own\u00a0· ${n}\u00a0installments`,
  /** The teams that can't be billed, out of the list: one line that opens to name them. */
  noSeasonCount: (n: number) => `${pluralize(n, 'team', 'teams')} ${n === 1 ? 'isn’t' : 'aren’t'} running a season`,
  noSeasonWhy: (last: { name: string; closedOn: string | null } | null) =>
    (last ? `its ${last.name} closed${last.closedOn ? ` on ${day3c(last.closedOn)}` : ''}` : 'no season running yet'),
  failed: 'The allocation couldn’t be made. Please try again.',
  offline: 'The allocation couldn’t be made. Check your connection and try again.',
  nothingToBill: 'No team is running a season, so there is no one to bill yet.',
} as const;

/** A payee's window (specimen 7; Ask 7): it reads first, its report inside. */
export const PAYEE_WINDOW_WORDS = {
  eyebrowShared: 'Payee · shared with teams',
  eyebrow: 'Payee',
  // §283 W10 (owner, 2026-10-08: "declutter … I don't know what 'the club's own entries' even means"): the window says
  // one fact about the club's own use of the name, in the Ledger's own word; that it is shared is the eyebrow's, and
  // when it was shared is the section's heading.
  ledgerLabel: 'In the club’s Ledger',
  ledgerEntries: (uses: number, last: string | null) =>
    (uses === 0 ? 'None yet' : `${pluralize(uses, 'entry', 'entries')}${last ? `, the latest ${day3c(last)}` : ''}`),
  phoneLine: (uses: number, last: string | null) => (uses === 0 ? 'Not on any of the club’s Ledger entries yet.'
    : `In the club’s Ledger: ${pluralize(uses, 'entry', 'entries')}${last ? `, the latest ${day3c(last)}` : ''}.`),
  nameHint: (uses: number) => (uses === 0 ? 'Not on any of the club’s Ledger entries yet.'
    : `On ${pluralize(uses, 'entry', 'entries')} in the club’s Ledger. A new name shows on every one.`),
  recorded: 'What the teams recorded',
  /** The section's heading: the teams' records count from the day it was shared. */
  recordedSince: (since: string | null) => (since ? `What the teams recorded · since ${day3c(since)}` : 'What the teams recorded'),
  recordedFolded: (year: string) => `What the teams recorded · ${year}`,
  foldedCaption: (teams: number, total: string) => `${pluralize(teams, 'team', 'teams')} · ${total} · reads in full when you’re done editing`,
  payments: 'Payments',
  firstLatest: 'First · latest',
  amountRecorded: 'Recorded',
  nothingInYear: (payee: string, year: string) => `No team recorded paying ${payee} in ${year}.`,
} as const;

/** The coach's Club tab: the earlier-season band and its tile's caption (Ask 8b). */
export const EARLIER_SEASON_WORDS = {
  caption: (count: number, seasonName: string | null) =>
    `${pluralize(count, 'installment', 'installments')}, from ${seasonName ? `the ${seasonName}` : 'an earlier season'}`,
  withThisSeason: (earlier: number, seasonName: string | null) =>
    `${pluralize(earlier, 'installment', 'installments')} from ${seasonName ? `the ${seasonName}` : 'an earlier season'} included`,
} as const;

// ── Club Tier Stage 3d: an allocation's window (Ask 3). ✓ SETTLED BY /marketing 2026-10-08 (the 3d words pass): the
//    name's hint changed; a closed year's line, the refusals and the labels kept. The figure captions are the page's, moved. ──
export const ALLOCATION_WINDOW_WORDS = {
  /** The eyebrow: the line it bills from and the fiscal year it counts in; "Off-plan", with its caption, without a line. */
  eyebrow: (line: string | null, year: string) => `${line ?? 'Off-plan, nobody budgeted this'} · ${year}`, // dot-join-ok: the window’s quiet heading: the line, then the year
  /** A closed year's lock beside the eyebrow, for a screen reader. */
  closedYear: 'closed',
  allocated: 'Allocated',
  collected: 'Collected',
  outstanding: 'Outstanding',
  overdue: 'Overdue',
  /** "5 teams × $1,350.00" when every team's share is the same; else "5 teams". */
  allocatedCaption: (teams: number, perTeam: string | null) => `${pluralize(teams, 'team', 'teams')}${perTeam ? ` × ${perTeam}` : ''}`,
  collectedCaption: (received: number, installments: number) => `${received} of ${pluralize(installments, 'installment', 'installments')}`,
  outstandingCaption: (left: number) => pluralize(left, 'installment', 'installments'),
  /** The late teams, by name; "Nothing late" when none. */
  overdueCaption: (teams: readonly string[]) => (teams.length ? teams.join(', ') : 'Nothing late'),
  scheduleLabel: 'Schedule',
  /** "Three installments: Aug 23, Sep 22, Oct 17" — `count` is the installments word ("Three installments"). */
  schedule: (count: string, dues: readonly string[]) => (dues.length ? `${count}: ${dues.join(', ')}` : count),
  noteLabel: 'Note',
  noNote: 'No note.',
  nameLabel: 'Name',
  /** ✓ /marketing 2026-10-08. The drawing's hint said Ledger lines already written keep the old name; they don't — both
   *  Ledgers rebuild an allocation line's words from the bill's name as they read (put to the owner at build). It names
   *  the places exactly: Budget vs. Actual's behind-the-figure list still prints the stored text, so never "wherever". */
  nameHint: 'The new name shows on each team’s Club page and on this bill’s Ledger lines, the club’s and the teams’. Notices already sent keep the old name.',
  /** A blank name is held, its reason under the field (never sent). */
  nameMissing: 'Give the allocation a name to save it.',
  /** ✓ /marketing 2026-10-08, kept: 3c's locked sentence (“Recorded in 2025–26, which is closed…”) for a bill, which
   *  COUNTS in a year. The screen's locked line and the edit's refusal say the same thing. */
  closedLine: (year: string, reopen: string | null) =>
    `Counts in ${year}, which is closed.${reopen ? ` To change it, reopen ${reopen}.` : ''}`,
  noteTooLong: 'Keep the note to 2,000 characters.',
  nothingToChange: 'Change the name or the note.',
  notFound: 'This allocation isn’t one you can open.',
  notFoundSub: 'It may have been removed, or its teams are in a level you don’t manage.',
  loadFailed: 'We couldn’t load this allocation.',
  loading: 'Loading the allocation…',
  /** A team's row on a phone: "$450.00 of $1,350.00 in · next Sep 22". */
  phoneRow: (collected: string, allocated: string, next: string | null) => `${collected} of ${allocated} in${next ? ` · next ${next}` : ''}`,
  paidInFull: 'Paid in full',
  noHeadCoach: 'No head coach yet',
} as const;
