/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * COACH TRADES, IN WORDS (Club schedules Stage 4, Session 4C — the coach's side). Every sentence the coach sees: the door
 * and its line, the pick list, the offer, the practice's offer callout and waiting sentence, Accept / Decline / Withdraw,
 * each refusal, the page's sentence after, the "Traded with" line, and the coaches' notices. Drawing
 * SCHEDULE_COACH_TRADES_DRAWINGS.html (https://claude.ai/artifact/WybPavKnAkEzyn56YnC6h4) tabs 2–4 and 6.
 *
 * ⚖ Where the drawing and a ruling disagree, the ruling: an offer that ended because a practice in it changed NEVER says
 *   the club changed it (`club_changed` also covers a coach's own edit — Session 4B's "Decided here").
 * ⚖ The note (/legal): read live from the offer, never copied into a notice, a push or anything sent — so no notice here
 *   carries it (the drawing's opened notice had a "Their note" row; it is left out, and the practice shows it).
 * Working words until the stage's one /marketing pass (Session 4E). Client-safe, pure.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { endSentence, formatTime, formatTimeRange, joinWithAnd, pluralize, possessive } from './utils';
import { formatShortWeekdayDate, formatStoredDate, utcToZonedInputs } from './timezone';
import { FACT_LABELS, factLine, factRow, noticeFacts, type FactLine, type NoticeFacts } from './notification-facts';
import { dayRange, shortDay } from './club-hand-back-words';
import { fmt } from './coach-money-summary';
import { weekdayOne, weekdayPlural } from './permit-words';
import { weekdayOf } from './permit-time';
import type { TradeCadence, TradeEndReason, TradeKind, TradeLeftOutReason } from './club-schedule-trade-rules';

// ── What the practice page reads (the events read's `clubTrades`, by event id) ─────────────────────────────────────

/** One side of a trade's first pair: when, and its field in words ("Field 2, side A"). */
export interface TradeTime { startsAt: string; endsAt: string; place: string }

/** An open offer this practice is in (either side). `mine` / `theirs` are the trade's first pair, seen from this team. */
export interface TradeOpenMark {
  tradeId: string;
  side: 'offered' | 'asked';
  otherTeam: string;
  cadence: TradeCadence;
  mine: TradeTime;
  theirs: TradeTime;
  /** Club days of this team's practices in it, week by week, and of the weeks it leaves out between them. */
  myDays: string[];
  theirDays: string[];
  notDays: string[];
  theirNotDays: string[];
  offeredAt: string;
  /** The offering coach's name, and whether it is the reader. */
  offeredBy: string | null;
  byMe: boolean;
  lapsesAt: string;
  /** The offering coach's note — to the asked team only, read live from the trade (/legal). */
  note: string | null;
  /** Stage 5: the offer's kind, and for the asked team's reader with the money access, what accepting does to their bill. */
  kind?: TradeKind;
  bill?: TradeBillLine | null;
  /** The offer moves money (its figure isn't 0) — whether or not the bill line could be read (/review 2026-11-30). */
  money?: boolean;
  /** The club has billed the schedule; absent when it couldn't be read. An uneven offer on an unbilled one says who pays
   *  when it does (Session 5E's words pass). */
  billed?: boolean;
}

/** A practice's trade state, for whoever can change the team's schedule. */
export interface TradeMark {
  /** "Trade this practice" (the club's sentence gains its second sentence), "The club is changing this practice"
   *  (Ask 4 A), or no door. */
  door: 'trade' | 'changing' | null;
  open: TradeOpenMark | null;
  /** The last trade that moved this practice: the moved-note line. Stage 5: `given` (this team gave it — the practice is
   *  cancelled or gone) or `taken` (another team gave it to this one); absent: a trade. */
  traded: { otherTeam: string; at: string; wasStartsAt: string; kind?: 'given' | 'taken' } | null;
  /** Stage 5: "Give to another team" shows (the club's second switch on, and the coach may move this practice's money). */
  give?: boolean;
}

/** A row of the pick list (T4: the other team's name, the time and the field — nothing else of theirs). Stage 5: the last
 *  column — `yourBillCents` (the difference to the reader's own bill, money access only, billed schedule) or `differs` (what
 *  differs, on a schedule with no bill). */
export interface TradeChoiceRow extends TradeTime { eventId: string; teamName: string; yourBillCents?: number | null; differs?: string | null }

/** "Trade for which time?" (the trade route's GET): the coach's own practice, the rows, and how many other times can't.
 *  Stage 5: `column` — which last column the list has (`bill`: money access on a billed schedule with an uneven row;
 *  `differs`: an unbilled schedule with an uneven row); `uneven`: the list holds uneven rows (its caption changes). */
export interface TradePickView { scheduleName: string; scheduleAdded: string | null; teamName: string; billed: boolean; others: number; give: TradeTime; rows: TradeChoiceRow[]; column?: 'bill' | 'differs' | null; uneven?: boolean }

/** THE TAKER'S OFFERED PRACTICE (Stage 5, Ask 9 A): a dashed row on its day, before it is theirs. One per week of a weekly
 *  give, each opening the same offer. Never on the families' schedule, a feed, attendance or a count. */
export interface PracticeOfferRow { tradeId: string; week: number; startsAt: string; endsAt: string; place: string; fromTeam: string }

/** The taker's offer page (the practice-offers route's GET). `bill`: only for someone with the team's money access. */
export interface PracticeOfferView {
  tradeId: string; fromTeam: string; scheduleName: string; weekly: boolean; first: TradeTime; days: string[];
  offeredAt: string; offeredBy: string | null; lapsesAt: string; note: string | null;
  bill: TradeBillLine | null; familiesTold: boolean;
}

/** The offer's "Every week" choice (the route's GET ?take), null when only this practice can trade. */
export interface TradeWeeklyChoice { days: string[]; leftOut: { day: string; reason: TradeLeftOutReason }[] }

// ── Time, said ─────────────────────────────────────────────────────────────────────────────────────────────────

const zoned = (iso: string) => utcToZonedInputs(iso);
/** "Sun, Jan 10" */
export const tradeDay = (iso: string) => formatShortWeekdayDate(zoned(iso).date);
/** "9:00 a.m." */
export const tradeClock = (iso: string) => formatTime(zoned(iso).time);
/** "9:00–10:00 a.m." */
export const tradeRange = (t: { startsAt: string; endsAt: string }) => formatTimeRange(zoned(t.startsAt).time, zoned(t.endsAt).time);
/** "Sun, Jan 10, 9:00–10:00 a.m." */
export const tradeWhen = (t: { startsAt: string; endsAt: string }) => `${tradeDay(t.startsAt)}, ${tradeRange(t)}`;
/** "Sundays" */
export const tradeWeekdays = (iso: string) => weekdayPlural(weekdayOf(zoned(iso).date));
/** A time as its day and hours, or for a weekly run its weekday and hours ("Saturdays, 6:00–7:00 p.m."). */
const slotWhen = (t: { startsAt: string; endsAt: string }, weekly: boolean) => (weekly ? `${tradeWeekdays(t.startsAt)}, ${tradeRange(t)}` : tradeWhen(t));
const oneWeekday = (iso: string) => weekdayOne(weekdayOf(zoned(iso).date));
/** "Jan 10, Jan 17 and Jan 24" */
const dayList = (days: readonly string[]) => joinWithAnd(days.map(shortDay));
/** "Nov 28" from a timestamp. */
const onDay = (iso: string) => shortDay(zoned(iso).date);
/** The families' "and every week after, until Mar 14" (the /legal note): the run's last practice's day. A week the trade
 *  leaves out is named, and a run that isn't all at one place says so (/review 2026-11-29: the message claimed every week,
 *  at the first week's place). */
export const tradeUntil = (lastStartsAt: string, run: { exceptDays?: readonly string[]; otherPlaces?: boolean } = {}) =>
  `${onDay(lastStartsAt)}${run.exceptDays?.length ? `, except ${dayList(run.exceptDays)}` : ''}${run.otherPlaces ? '; some weeks are at a different place, so check the schedule' : ''}`;

/** Why a week of a weekly trade is left out, in the coach's words. */
const LEFT_OUT: Record<TradeLeftOutReason, string> = {
  missing: 'one of the teams has no practice that week',
  other_team: 'the other team can’t trade that week',
  busy: 'your team has something else then',
  kept_out: 'that field is kept for another group then',
  not_like_for_like: 'the two times aren’t alike that week',
  unsent_change: 'the club is changing a practice that week',
  not_as_sent: 'the club is changing a practice that week',
  in_a_trade: 'your team’s practice that week is in another offer',
  waiting_ask: 'your team’s practice that week is in a hand-back ask',
  handed_back: 'your team handed that time back',
  leftover: 'your team already has a practice at that time',
  started: 'that week can’t trade',
  season_closed: 'that week can’t trade',
  not_a_practice: 'that week can’t trade',
  same_team: 'that week can’t trade',
  // Stage 5 (Session 5B; working words for 5C): a week of an uneven run that would change what the team owes, for a coach
  // without the team's money access; a kind the club's switch doesn't allow.
  needs_money_access: 'that week would change what your team owes',
  kind_off: 'that week can’t trade',
};
/** The same reasons as the GIVE window reads them (Session 5E's words pass): only those that said "trade" differ. */
const GIVE_LEFT_OUT: Record<TradeLeftOutReason, string> = {
  ...LEFT_OUT,
  other_team: 'the other team can’t take it that week',
  started: 'that week can’t be given',
  season_closed: 'that week can’t be given',
  not_a_practice: 'that week can’t be given',
  same_team: 'that week can’t be given',
  kind_off: 'that week can’t be given',
};

/** An uneven offer on a schedule the club hasn't billed: money does change once it bills, so never "nothing changes". */
const UNBILLED_UNEVEN = 'The club hasn’t billed this schedule. Whoever has each practice when it does pays for it.';
const unbilledUneven = (o: TradeOpenMark) => o.kind === 'uneven' && o.billed === false;

export const TRADE_WORDS = {
  // ── The door and the club's sentence (tab 2 A) ──
  door: 'Trade this practice',
  changingDoor: 'The club is changing this practice',
  /** The club's sentence's second sentence, while trades are on and the practice is in no open offer. */
  canTrade: 'You can trade it with another team on this schedule.',
  offeredPill: 'Trade offered',
  offerPill: 'Trade offer',
  withdrawDoor: 'Withdraw the offer',

  // ── Pick a time (tab 2 B, tab 6) ──
  pickTitle: 'Trade for which time?',
  yourPractice: 'Your practice',
  schedule: 'Schedule',
  allTeams: 'All teams', allDates: 'All dates',
  weekNone: 'No times to trade this week.',
  chosen: 'Chosen', chosenWhen: (when: string) => `on ${when}`,
  pickCaption: (teamName: string, billed: boolean, others: number) =>
    `Listed: other teams’ practices of the same length, on the same share of a field and shared by as many teams${billed ? ', at the same price' : ''}, at a time ${teamName} is free and on a field open to them.`
    + (others > 0 ? ` Not listed: ${pluralize(others, 'other practice')} still to come on this schedule, which can’t trade for this one.` : ''),
  pickNone: 'No other team’s practice on this schedule can trade for this one.',
  colDay: 'Day', colTime: 'Time', colField: 'Field', colTeam: 'Team',
  loading: 'Loading times to trade…',
  cancel: 'Cancel',
  next: 'Next',

  // ── The offer (tab 2 C) ──
  offerTitle: (teamName: string) => `Offer ${teamName} this trade?`,
  youGive: 'You give',
  youGet: 'You get',
  cadence: { one: 'This practice only', weekly: 'Every week' } as Record<TradeCadence, string>,
  oneHint: (give: string, take: string) => `${tradeDay(give)} for ${tradeDay(take)}`,
  weeklyHint: (p: { give: string; take: string; teamName: string; days: readonly string[] }) =>
    `Your ${tradeWeekdays(p.give)} at ${tradeClock(p.give)} for ${possessive(p.teamName)} ${tradeWeekdays(p.take)} at ${tradeClock(p.take)}, ${dayRange(p.days)}, ${pluralize(p.days.length, 'week')}`,
  /** The weeks a weekly trade leaves out, one sentence per reason: "Not Feb 13: one of the teams has no practice that week." */
  leftOutLines: (leftOut: readonly { day: string; reason: TradeLeftOutReason }[], give = false): string[] => {
    const by = new Map<string, string[]>();
    for (const w of leftOut) { const r = (give ? GIVE_LEFT_OUT : LEFT_OUT)[w.reason]; (by.get(r) ?? by.set(r, []).get(r)!).push(w.day); }
    return [...by].map(([reason, days]) => `Not ${dayList(days)}: ${reason}.`);
  },
  noteLabel: (teamName: string) => `A note (optional). ${possessive(teamName)} coaches will see this.`,
  noteHint: 'Say why in a few words. Don’t name a child or give health or family details.',
  offerLead: (teamName: string) =>
    `${possessive(teamName)} coaches are asked. If one of them says yes, both teams’ practices move at once and the club is told. Nothing either team owes changes. Until they answer, your practices stay as they are.`,
  send: 'Send the offer',
  sending: 'Sending…',
  sentNotice: (teamName: string) => `Offer sent to ${teamName}. Your practices stay as they are until they answer.`,

  // ── The asked team's practice (tab 3 B) ──
  offerCallout: (o: TradeOpenMark): string => {
    const theirs = `${tradeRange(o.theirs)} on ${o.theirs.place}`;
    if (o.cadence === 'one') return `${o.otherTeam} offers their practice on ${tradeDay(o.theirs.startsAt)}, ${tradeRange(o.theirs)} at ${o.theirs.place}, for this one.`;
    const weeks = `${pluralize(o.myDays.length, 'week')}, ${dayRange(o.myDays)}${o.notDays.length ? `, but not ${dayList(o.notDays)}` : ''}.`;
    return `${o.otherTeam} offers their ${tradeWeekdays(o.theirs.startsAt)}, ${theirs}, for your ${tradeWeekdays(o.mine.startsAt)}. ${weeks}`;
  },
  // Stage 5: "Nothing either team owes changes" only where it is true (like for like, or an uneven offer that moves
  // nothing on a billed schedule).
  calloutSub: (o: TradeOpenMark) => {
    const owed = unbilledUneven(o) ? ` ${UNBILLED_UNEVEN}` : o.money ? '' : ' Nothing either team owes changes.';
    return endSentence(`Offered ${onDay(o.offeredAt)}${o.offeredBy ? ` by ${o.offeredBy}` : ''}.${owed} It ends on ${tradeDay(o.lapsesAt)}, ${tradeClock(o.lapsesAt)} if it isn’t answered`);
  },
  decline: 'Decline',
  accept: 'Accept the trade',

  // ── The offering team's practice, while it waits (tab 4, frame 1) ──
  waitingSentence: (o: TradeOpenMark): string => {
    const who = o.byMe ? 'you' : (o.offeredBy ?? 'your team');
    const what = o.cadence === 'one'
      ? `this practice for their ${tradeDay(o.theirs.startsAt)}, ${tradeClock(o.theirs.startsAt)}`
      : `these ${tradeWeekdays(o.mine.startsAt)} for their ${tradeWeekdays(o.theirs.startsAt)} at ${tradeClock(o.theirs.startsAt)}`;
    // Each sentence through endSentence: `what` can end on a clock ("9:00 a.m."), which takes no second period.
    return `${endSentence(`On ${onDay(o.offeredAt)}, ${who} offered ${o.otherTeam} ${what}`)} They haven’t answered yet. ${endSentence(`The offer ends on ${tradeDay(o.lapsesAt)}, ${tradeClock(o.lapsesAt)}`)}`;
  },

  // ── After a trade (tab 4, frame 2): the moved-note slot ──
  tradedLine: (t: NonNullable<TradeMark['traded']>) =>
    endSentence(`Traded with ${t.otherTeam} on ${onDay(t.at)}; it was ${tradeDay(t.wasStartsAt)}, ${tradeClock(t.wasStartsAt)}`),

  // ── Accept, asked once (tab 3 C, D) ──
  acceptTitle: 'Accept the trade?',
  acceptYours: 'Yours',
  acceptTheirs: (teamName: string) => possessive(teamName),
  acceptYoursLine: (o: TradeOpenMark) =>
    `Move to ${slotWhen(o.theirs, o.cadence !== 'one')}`,
  acceptYoursDetail: (o: TradeOpenMark) =>
    o.cadence === 'one' ? o.theirs.place : `${o.theirs.place}, ${dayRange(o.theirDays)}${o.theirNotDays.length ? `, but not ${dayList(o.theirNotDays)}` : ''}`,
  acceptTheirsLine: (o: TradeOpenMark) =>
    o.cadence === 'one' ? `Move to your ${tradeDay(o.mine.startsAt)}, ${tradeClock(o.mine.startsAt)}` : `Move to your ${tradeWeekdays(o.mine.startsAt)}, ${tradeClock(o.mine.startsAt)}`,
  /** `familiesTold`: the team's schedule is open to its families (`notifyFamiliesOfGameUpdate`'s own gate) — only then are
   *  they told (/ux 2026-11-29: the window promised a message that a closed schedule never sends). */
  acceptLead: (o: TradeOpenMark, familiesTold: boolean) =>
    `Families who answered for ${o.cadence === 'one' ? tradeDay(o.mine.startsAt) : `your ${tradeWeekdays(o.mine.startsAt)}`} keep their answers and change them if ${oneWeekday(o.theirs.startsAt)} doesn’t suit.${familiesTold ? ' Your families are told the practices moved.' : ''} Arrival times move with the practices.${unbilledUneven(o) ? ` ${UNBILLED_UNEVEN}` : o.money ? '' : ' Nothing you owe changes.'}`,
  notYet: 'Not yet',
  accepting: 'Accepting…',
  acceptedNotice: (o: TradeOpenMark) =>
    `${endSentence(`Traded. Your ${o.cadence === 'one' ? `practice is now ${tradeDay(o.theirs.startsAt)}` : `practices are now ${tradeWeekdays(o.theirs.startsAt)}`} at ${tradeClock(o.theirs.startsAt)}`)} ${o.otherTeam} and the club are told.`,

  // ── Decline and Withdraw (tab 3 note 3, tab 4 note 2) ──
  declineTitle: (teamName: string) => `Decline ${possessive(teamName)} offer?`,
  declineWhat: (teamName: string) => `${teamName} is told. Your practices stay as they are.`,
  declineKeep: 'Keep it waiting',
  declining: 'Declining…',
  declinedNotice: (teamName: string) => `You declined ${possessive(teamName)} offer. Your practices stay as they are.`,
  withdrawTitle: 'Withdraw your offer?',
  withdrawWhat: (teamName: string) => `${teamName} no longer sees it. Your practices stay as they are.`,
  withdrawKeep: 'Keep it',
  withdrawGo: 'Withdraw',
  withdrawing: 'Withdrawing…',
  withdrawnNotice: 'Offer withdrawn. Your practices stay as they are.',
  failed: 'That didn’t go through. Try again.',

  // ── A practice in an open offer can't be handed back or asked about (4B's owed item 3) ──
  inOffer: 'This practice is in an offer, so it can’t be handed back until the offer is answered, withdrawn or ends.',
  /** Ask 13 A: the club's plan no longer carries its schedules. */
  noScheduler: 'Your club’s plan no longer includes club schedules, so this practice can’t change here.',
} as const;

/**
 * T4 (Stage 5 /review, 2026-11-30): a refusal about the OTHER team's own money or season — P2's cap on what its bill can
 * give back (`over_cap`, which reads its billed total less what it got back), its season closed — is said to this coach as
 * the neutral "can't trade right now" (`cant_trade`), never its reason. `aboutTeam` null: the step didn't say whose, so the
 * neutral form. About the reader's own team, the real words.
 */
const ABOUT_A_TEAM: ReadonlySet<string> = new Set(['over_cap', 'season_closed']);
export const refusalForReader = (code: string, aboutTeam: string | null | undefined, readerTeam: string): string =>
  (ABOUT_A_TEAM.has(code) && aboutTeam !== readerTeam ? 'cant_trade' : code);

/** A refusal, said (tab 3 D, "The other reasons, one sentence each"). `team`: the team the refusal is about; `day`: the
 *  week that failed (a weekly trade) — the words name them when they're known. `give`: the offer is a give, which holds one
 *  team's practices and is never called a trade (Session 5E's words pass). */
export function tradeRefusalWords(code: string, p: { team?: string | null; day?: string | null; offeringTeam?: string | null; weekly?: boolean; making?: boolean; give?: boolean } = {}): string {
  const give = !!p.give;
  // While an offer is still being made there is no offer to have ended (/review 2026-11-29).
  if (p.making) {
    if (code === 'practice_changed' || code === 'not_as_sent') return give ? 'This practice changed, so it can’t be offered.' : 'One of these practices changed, so this trade can’t be offered.';
    if (code === 'started') return give ? 'This practice has already started, so it can’t be given.' : 'One of these practices has already started, so it can’t trade.';
    if (code === 'not_found' || code === 'not_a_practice') return give ? 'This practice can’t be given right now.' : 'This practice can’t be traded right now.';
  }
  const team = p.team ?? 'One of the teams';
  const when = p.day ? ` on ${formatShortWeekdayDate(p.day)}` : ' then';
  const fix = !(p.weekly && p.offeringTeam) ? ''
    : give ? ` Decline it, or ask ${p.offeringTeam} to send the offer again.`
    : ` Decline it, or ask ${p.offeringTeam} for a trade without that week.`;
  switch (code) {
    case 'busy': case 'leftover': return `${team} isn’t free${when}.${fix}`;
    case 'kept_out': return `That field${p.day ? ` on ${formatShortWeekdayDate(p.day)}` : ' at that time'} is kept for another group.${fix}`;
    case 'handed_back': return `${team} can’t take that time${give ? '' : ' in a trade'}.${fix}`;
    case 'not_like_for_like': return `The two times are no longer alike${p.day ? ` on ${formatShortWeekdayDate(p.day)}` : ''}, so they can’t trade.${fix}`;
    case 'unsent_change': return give ? 'The club is changing this practice, so it can’t be given until the club sends the change.'
      : 'The club is changing one of these practices, so they can’t trade until the club sends the change.';
    // T4: either practice may be the other team's, so its hand-back ask or other offer is never named (Session 4E words pass).
    case 'waiting_ask': case 'in_a_trade': case 'cant_trade': return give ? 'This practice can’t be given right now.' : 'One of these practices can’t trade right now.';
    // ⚖ Never "the club changed" (club_changed covers a coach's own edit too).
    case 'practice_changed': case 'not_as_sent': return give ? 'The practice changed, so the offer has ended.' : 'One of these practices changed, so the offer has ended.';
    // Session 5D: either switch (the like-for-like one, or gives and uneven trades) — the refusal doesn't know which.
    case 'switched_off': return 'The club has turned this kind of offer off for this schedule.';
    case 'lapsed': case 'started': return 'The first practice in it has already started, so the offer has ended.';
    case 'not_final': return give ? 'The club is changing this schedule, so practices can’t be given or taken right now.'
      : 'The club is changing this schedule, so practices can’t trade right now.';
    case 'changed': return 'The schedule changed while you were deciding. Try again.';
    case 'season_closed': return 'This practice isn’t on the team’s current season.';
    case 'not_open': case 'not_found': case 'not_a_practice': return 'This offer is no longer open.';
    case 'no_scheduler': return TRADE_WORDS.noScheduler;
    // Stage 5 (Session 5B's codes). T4: none names the other team's bill, payments or dates.
    case 'needs_money_access': return 'This would change what your team owes, so it needs someone who can change the team’s money.';
    case 'kind_off': return 'The club doesn’t allow this kind of offer on this schedule.';
    case 'repriced': return 'What a practice in it costs changed while it waited, so the offer has ended.';
    case 'over_cap': return 'This would take more off your bill than this schedule has left to give back, so it can’t go ahead. Ask the club.';
    case 'year_closed': return 'The club has closed the fiscal year this bill counts in, so this can’t change it. Ask the club.';
    case 'not_priced': return 'The club hasn’t priced this time on its bill yet, so it can’t move between bills. Ask the club.';
    case 'line_not_found': case 'not_a_cost_line': return 'The club’s budget line for this schedule has changed, so this can’t go ahead. Ask the club.';
    case 'bad_cadence': return 'Choose this practice only or every week.';
    default: return give ? 'This offer can’t go ahead.' : 'This trade can’t go ahead.';
  }
}

// ── The coaches' notices (tab 4, "Who is told what") — bell and push (email only if the coach turns it on), never the person who acted ──

interface NoticeWords { title: string; body: string; facts?: NoticeFacts }
/** The trade's first pair from the OFFERING team's side, with each side's club days. */
export interface TradeNoticeFacts {
  scheduleName: string;
  offeringTeam: string;
  askedTeam: string;
  cadence: TradeCadence;
  give: TradeTime;   // the offering team's
  take: TradeTime;   // the asked team's
  giveDays: string[];
  takeDays: string[];
}
const theirClock = (t: TradeTime, weekly: boolean) => (weekly ? `${tradeWeekdays(t.startsAt)} at ${tradeClock(t.startsAt)}` : `${tradeDay(t.startsAt)}, ${tradeClock(t.startsAt)}`);

export const TRADE_NOTICES = {
  /** To the asked team's coaches (Needs attention). The push names teams only; the coach's name waits for the opened notice. */
  offered: (f: TradeNoticeFacts & { offeredBy: string | null; lapsesAt: string }): NoticeWords => {
    const weekly = f.cadence === 'weekly';
    return {
      title: `${f.offeringTeam} offers to trade practices`,
      body: endSentence(`${f.scheduleName}: their ${theirClock(f.give, weekly)} for your ${theirClock(f.take, weekly)}`),
      facts: noticeFacts([
        factRow(FACT_LABELS.from, f.offeringTeam, { detail: f.offeredBy }),
        factRow(FACT_LABELS.youGive, weekly ? `Your ${tradeWeekdays(f.take.startsAt)}, ${tradeRange(f.take)}` : tradeWhen(f.take), { detail: weekly ? `${f.take.place}, ${dayRange(f.takeDays)}` : f.take.place }),
        factRow(FACT_LABELS.youGet, weekly ? `Their ${tradeWeekdays(f.give.startsAt)}, ${tradeRange(f.give)}` : tradeWhen(f.give), { detail: weekly ? `${f.give.place}, ${dayRange(f.giveDays)}` : f.give.place }),
        factRow(FACT_LABELS.practices, weekly ? `${f.giveDays.length} each` : null),
        factRow(FACT_LABELS.answerBy, `${tradeDay(f.lapsesAt)}, ${tradeClock(f.lapsesAt)}`, { lead: true }),
      ], 'Open the offer to accept or decline it.'),
    };
  },
  /** To the offering team's other coaches. */
  sent: (f: TradeNoticeFacts & { by: string }): NoticeWords => {
    const weekly = f.cadence === 'weekly';
    return { title: `${f.by} offered ${f.askedTeam} a trade`, body: endSentence(`Our ${theirClock(f.give, weekly)} for their ${theirClock(f.take, weekly)}`) };
  },
  /** To the offering team's coaches. */
  acceptedToOffering: (f: TradeNoticeFacts): NoticeWords => ({
    title: `${f.askedTeam} accepted your trade`,
    body: endSentence(`Your ${f.cadence === 'weekly' ? `practices are now ${tradeWeekdays(f.take.startsAt)}` : `practice is now ${tradeDay(f.take.startsAt)}`} at ${tradeClock(f.take.startsAt)}${f.cadence === 'weekly' ? `, from ${onDay(f.take.startsAt)}` : ''}`),
  }),
  /** To the asked team's other coaches. */
  acceptedToAsked: (f: TradeNoticeFacts & { by: string }): NoticeWords => ({
    title: `${f.by} traded practices with ${f.offeringTeam}`,
    body: endSentence(`Your ${f.cadence === 'weekly' ? `practices are now ${tradeWeekdays(f.give.startsAt)}` : `practice is now ${tradeDay(f.give.startsAt)}`} at ${tradeClock(f.give.startsAt)}${f.cadence === 'weekly' ? `, from ${onDay(f.give.startsAt)}` : ''}`),
  }),
  declined: (askedTeam: string): NoticeWords => ({ title: `${askedTeam} declined your trade`, body: 'Your practices stay as they are.' }),
  withdrawn: (offeringTeam: string): NoticeWords => ({ title: `${offeringTeam} withdrew its trade offer`, body: 'Nothing changes.' }),
  /** ⚖ Never "the club changed one of the practices" (the ruling over the drawing). */
  ended: (p: { reason: TradeEndReason; otherTeam: string; side: 'offered' | 'asked'; lapsesAt: string | null; kind?: TradeKind }): NoticeWords => ({
    title: p.side === 'offered' ? `Your trade offer to ${p.otherTeam} ended` : `${possessive(p.otherTeam)} trade offer ended`,
    // Session 5D: a give or an uneven offer is ended by the club's SECOND switch, which turning trades off turns off too.
    body: p.reason === 'switched_off' ? (p.kind && p.kind !== 'like' ? 'The club turned off gives and uneven trades for this schedule.' : 'The club turned trades off for this schedule.')
      : p.reason === 'club_changed' ? 'One of the practices in it changed.'
      // Stage 5 (Ask 7 A): billed, or a practice's price changed, while it waited. T4: never whose bill, or what it was.
      : p.reason === 'repriced' ? (p.side === 'offered'
        ? 'What a practice in it costs changed while it waited. Send it again to offer it at today’s price.'
        : 'What a practice in it costs changed while it waited.')
      : p.lapsesAt ? endSentence(`It wasn’t answered before ${tradeDay(p.lapsesAt)}, ${tradeClock(p.lapsesAt)}`) : 'It wasn’t answered in time.',
  }),
  /**
   * THE CLUB'S ONE NOTICE (Session 4D; drawing tab 5 D, T1, T6): to the schedule's builders, else every owner and admin.
   * Each team's new time and the time it was, who offered and who accepted (names only, never an email address), and the
   * same-time rules the trade breaks — the row left out when none breaks (owner 2026-11-29: the check a hand move uses).
   * ⚖ Never the coaches' note (/legal). Rows from the shared vocabulary (owner 2026-11-29), not the drawing's team labels.
   */
  club: (f: TradeNoticeFacts & { offeredBy: string | null; acceptedBy: string | null; breakLines: readonly string[];
    /** Stage 5 (Session 5D; drawing tab 7): the kind, whether money moved, each team's bill line (MONEY — sent only to the
     *  club's money people, and dropped on read from anyone who no longer is) and each team now over or under its share. */
    kind?: TradeKind; money?: boolean; billLines?: readonly FactLine[]; shareLines?: readonly FactLine[];
    /** False: the club hadn't billed the schedule when the offer was made. */
    billed?: boolean }): NoticeWords => {
    if (f.kind === 'give') return CLUB_GIVE_NOTICE(f);
    const weekly = f.cadence === 'weekly' && f.giveDays.length > 1;
    // The earlier of the two days first: a weekly trade starts from it, and one practice each names both when they differ.
    const [first, last] = [f.give.startsAt, f.take.startsAt].sort((a, b) => Date.parse(a) - Date.parse(b)).map(tradeDay);
    const each = weekly ? `${pluralize(f.giveDays.length, 'practice')} each, from ${first}` : `one practice each, on ${first === last ? first : `${first} and ${last}`}`;
    // A team's block (owner 2026-11-30): the team, its new time and field, then the time it was.
    const line = (team: string, to: TradeTime, from: TradeTime) => factLine(team, `${slotWhen(to, weekly)}${to.place ? `, ${to.place}` : ''}`, endSentence(`Was ${theirClock(from, weekly)}`));
    return {
      title: `${f.offeringTeam} and ${f.askedTeam} traded practices`,
      // Stage 5: an uneven trade on a billed schedule changes what each team owes — the sentence only where it is true.
      body: `${f.scheduleName}: ${each}.${f.kind === 'uneven' && f.billed === false ? ` ${UNBILLED_UNEVEN}` : f.money ? '' : ' Nothing either team owes changes.'}`,
      facts: noticeFacts([
        // The offering team now has the asked team's time, and the asked team the offering team's.
        factRow(FACT_LABELS.now, null, { list: { lines: [line(f.offeringTeam, f.take, f.give), line(f.askedTeam, f.give, f.take)], noun: { one: 'team', many: 'teams' }, stacked: true } }),
        factRow(FACT_LABELS.from, f.offeredBy ?? f.offeringTeam, { detail: f.offeredBy ? f.offeringTeam : null }),
        factRow(FACT_LABELS.answeredBy, f.acceptedBy ?? f.askedTeam, { detail: f.acceptedBy ? f.askedTeam : null }),
        ...clubMoneyRows(f),
        factRow(FACT_LABELS.breaks, null, { list: { lines: [...f.breakLines], noun: { one: 'rule', many: 'rules' } } }),
      ]),
    };
  },
} as const;

/** The Bills (money people only, marked so the bell drops it from anyone who no longer is) and Shares rows. */
function clubMoneyRows(f: { billLines?: readonly FactLine[]; shareLines?: readonly FactLine[] }) {
  return [
    factRow(FACT_LABELS.bills, null, { list: { lines: [...(f.billLines ?? [])], noun: { one: 'team', many: 'teams' }, stacked: true }, money: true }),
    factRow(FACT_LABELS.shares, null, { list: { lines: [...(f.shareLines ?? [])], noun: { one: 'team', many: 'teams' }, stacked: true } }),
  ];
}

/**
 * A GIVE, AS THE CLUB HEARS OF IT (Session 5D; drawing tab 7, "The schedule builders' notice"): to the same people as a
 * trade's. The team that has the time now and when, who offered and who took it (names only), each team's bill (money
 * people only) and each team now over or under its share (T6: named, never blocked). ⚖ Never the coaches' note.
 */
function CLUB_GIVE_NOTICE(f: TradeNoticeFacts & { offeredBy: string | null; acceptedBy: string | null; breakLines: readonly string[];
  billLines?: readonly FactLine[]; shareLines?: readonly FactLine[] }): NoticeWords {
  const weekly = f.cadence === 'weekly' && f.giveDays.length > 1;
  return {
    title: `${f.offeringTeam} gave ${f.askedTeam} ${weekly ? 'practices' : 'a practice'}`,
    body: endSentence(`${f.scheduleName}: ${weekly ? `${pluralize(f.giveDays.length, 'practice')}, from ${tradeDay(f.give.startsAt)}` : tradeDay(f.give.startsAt)}`),
    facts: noticeFacts([
      factRow(FACT_LABELS.now, null, { list: { lines: [factLine(f.askedTeam, `${slotWhen(f.give, weekly)}${f.give.place ? `, ${f.give.place}` : ''}`, weekly ? dayRange(f.giveDays) : null)], noun: { one: 'team', many: 'teams' }, stacked: true } }),
      factRow(FACT_LABELS.from, f.offeredBy ?? f.offeringTeam, { detail: f.offeredBy ? f.offeringTeam : null }),
      factRow(FACT_LABELS.answeredBy, f.acceptedBy ?? f.askedTeam, { detail: f.acceptedBy ? f.askedTeam : null }),
      ...clubMoneyRows(f),
      factRow(FACT_LABELS.breaks, null, { list: { lines: [...f.breakLines], noun: { one: 'rule', many: 'rules' } } }),
    ]),
  };
}

/** The club notice's lines (Session 5D), built from the step's own figures. Working words until 5E's pass. */
export const CLUB_TRADE_NOTICE_LINES = {
  /** "13U AAA · Billed $108.00 · due Feb 1" */
  billed: (team: string, cents: number, dues: readonly string[]) =>
    factLine(team, `Billed ${dollars(cents)}`, dues.length ? `due ${joinWithAnd([...new Set(dues)].sort().map(shortDay))}` : null),
  /** "15U AAA · $108.00 off its bill" / "… · $60.00 off its bill · the club owes it the other $48.00" / "The club owes it $108.00". */
  credited: (team: string, credited: number, toPay: number) =>
    (credited > 0
      ? factLine(team, `${dollars(credited)} off its bill`, toPay > 0 ? `the club owes it the other ${dollars(toPay)}` : null)
      : factLine(team, `The club owes it ${dollars(toPay)}`)),
  /** "13U AAA · 6 slots · 1 over its share" — the builder's own measure (Fair shares' over / short). No "of N": a share
   *  counted in hours is no whole number of slots, so a denominator would be made up (/review 5D). */
  share: (team: string, got: number, over: number, short: number) =>
    factLine(team, pluralize(got, 'slot'), over > 0 ? `${over} over its share` : `${short} short of its share`),
} as const;

/**
 * THE MONEY PEOPLE'S NOTICE (Session 5D; drawing tab 7, "When the giving team had paid"; Ask 4 A): the club now owes a team
 * that had paid for time it gave or traded down. To the club's money people only (the people a hand-back ask reaches who can
 * move the club's money). Needs attention until the payment is recorded. ⚖ Never the coaches' note.
 * ⚖ The amount is in the Amount row only, never the title (/review 5D): a title goes by email and push and can't be taken
 * back, and `/legal`'s MUST is that an amount is checked again when a notice is opened — the row is (`withoutMoneyFacts`).
 */
export const TRADE_OWED_NOTICE = (p: { kind: 'give' | 'uneven'; team: string; otherTeam: string; cents: number; first: TradeTime; weekly: boolean; days: readonly string[] }): NoticeWords => ({
  title: `The club owes ${p.team} money`,
  body: p.kind === 'give'
    ? `${p.team} gave ${p.otherTeam} ${p.weekly && p.days.length > 1 ? 'practices' : 'a practice'} it had paid or marked as sent.`
    : p.weekly && p.days.length > 1
      ? `${p.team} had paid, or marked as sent, practices it then traded to ${p.otherTeam} for ones that cost less.`
      : `${p.team} had paid, or marked as sent, a practice it then traded to ${p.otherTeam} for one that costs less.`,
  facts: noticeFacts([
    factRow(FACT_LABELS.team, p.team),
    factRow(FACT_LABELS.amount, dollars(p.cents), { lead: true, money: true }),
    factRow(FACT_LABELS.for, requestForWords(p.kind, p.otherTeam, p.weekly && p.days.length > 1), { detail: p.weekly && p.days.length > 1 ? dayRange(p.days) : tradeDay(p.first.startsAt) }),
  ], 'Open the request to record paying it.'),
});

/** A request a coach's give or uneven trade raised (Session 5D; `tradesForRequests`): the window's title, For and Agreed by. */
export interface RequestTrade {
  kind: 'give' | 'uneven';
  /** The team on the trade's other side. */
  otherTeam: string;
  scheduleName: string;
  /** The first practice the requesting team gave up, and every day it gave one. */
  first: { startsAt: string; endsAt: string } | null;
  days: string[];
  /** The coach who offered and the coach who accepted (names only), and their two teams, offering first. */
  agreedBy: [string | null, string | null];
  agreedTeams: [string, string];
  agreedAt: string | null;
}

/** The request window's words for a trade's request (drawing tab 7, "The request"). */
export const REQUEST_TRADE_WORDS = {
  /** "The club owes 15U AAA $108.00" while it waits to be paid, then what happened to it. The coach asked for nothing (the
   *  shipped title said they did). Null for any other status: the window's ordinary title. */
  title: (teamName: string, amount: string, status: string): string | null => (
    status === 'accepted' ? `The club owes ${teamName} ${amount}`
      : status === 'approved' ? `The club paid ${teamName} ${amount}`
      : status === 'credited' ? `The club took ${amount} off what ${teamName} owes`
      : null),
  forDetail: (t: RequestTrade) => [
    t.first ? (t.days.length > 1 ? `${tradeWeekdays(t.first.startsAt)}, ${tradeRange(t.first)}, ${dayRange(t.days)}` : tradeWhen(t.first)) : null,
    t.scheduleName || null,
  ].filter(Boolean).join(', '),
  agreedLabel: 'Agreed by',
  agreedBy: (t: RequestTrade) => joinWithAnd(t.agreedBy.map((n, i) => n ?? `A ${t.agreedTeams[i]} coach`)),
  agreedDetail: (t: RequestTrade) => `${t.agreedTeams[0]} and ${t.agreedTeams[1]}${t.agreedAt ? `, ${onDay(t.agreedAt)}` : ''}`,
} as const;

/** The request's "For" (drawing tab 7): what the club owes the team for. `weekly`: more than one week. */
export const requestForWords = (kind: 'give' | 'uneven', otherTeam: string, weekly = false) => {
  if (weekly) return kind === 'give' ? `Practices given to ${otherTeam}` : `Practices traded with ${otherTeam}`;
  return kind === 'give' ? `A practice given to ${otherTeam}` : `A practice traded with ${otherTeam}`;
};

// ── The club's side (Session 4D; drawing tab 5 B and C) ──────────────────────────────────────────────────────────────

/** One row of the club's Trades or Open offers table. Names only; never the coaches' note. */
export interface ClubTradeRow {
  tradeId: string;
  offeringTeam: string;
  askedTeam: string;
  cadence: TradeCadence;
  /** How many practices each team gives. */
  count: number;
  /** The first week's two times: the offering team's, and the asked team's. */
  giveStartsAt: string;
  takeStartsAt: string;
  /** Made: when it was accepted, and by whom. Open: when it was offered, and when it ends. */
  at: string;
  by: string | null;
  lapsesAt: string | null;
  /** Stage 5 (Session 5D): a give has no `take` side (`takeStartsAt` repeats the give's). */
  kind: TradeKind;
  /** MONEY (Session 5D; drawing tab 7): what the trade moves and which of its two teams pays (the window puts the figure
   *  on that team's line); null = nothing. Absent for a reader without the club's money access (the column isn't drawn). */
  moved?: { cents: number; payer: TradePayer } | null;
}

/** The side of a trade that pays: the team that offered, or the team asked. */
export type TradePayer = 'offering' | 'asked';

/** "Coach trades…" (the trades route's GET): the two switches and the two tables, across the schedule and its added time.
 *  `money`: the reader has the club's money access (the Pays column). */
export interface ClubTradesView { on: boolean; gives: boolean; money: boolean; made: ClubTradeRow[]; open: ClubTradeRow[] }

export const CLUB_TRADE_WORDS = {
  tool: 'Coach trades…',
  /** The Tools hint (tab 5 B): "On: 1 made, 1 open offer", "On", "Off". */
  hint: (on: boolean, made: number, open: number) => {
    if (!on) return 'Off';
    const parts = [made ? `${made} made` : '', open ? pluralize(open, 'open offer') : ''].filter(Boolean);
    return parts.length ? `On: ${parts.join(', ')}` : 'On';
  },
  title: 'Coach trades',
  switchName: 'Coaches can trade practices',
  switchHint: 'A coach can offer to trade a practice for another team’s practice of the same length, share of a field and price on this schedule. When that team’s coach accepts, both practices move, and the club is told each time.',
  // ── Stage 5, Session 5D (drawing tab 7): the second switch, off to start on every schedule (Ask 8 A). An add-on to the
  //    first (owner 2026-12-01): unavailable until trades are on. ──
  givesName: 'Also allow gives and uneven trades',
  givesNeeds: 'Turn on trades first.',
  givesHint: 'A coach can give a practice to another team, or trade for one that isn’t alike. Where the club has billed the time, any difference moves between the two bills when the other coach agrees, and the club may owe a team that has already paid. The club is told each time.',
  givesOn: 'Gives and uneven trades are on for this schedule.',
  givesOff: 'Gives and uneven trades are off for this schedule.',
  givesOffTitle: 'Turn gives and uneven trades off?',
  givesOffBody: (open: number) => (open
    ? `${pluralize(open, 'open offer')} ${open === 1 ? 'ends' : 'end'}, and both teams’ coaches are told. Gives and trades already made stay.`
    : 'Coaches can no longer give practices or make uneven trades on this schedule. Those already made stay.'),
  givesOffKeep: 'Keep them on',
  /** /ux: the switch is on before the schedule is final, when no coach can offer yet. */
  notFinal: 'Coaches can offer trades once this schedule is final.',
  // ── The two lists (owner 2026-12-01, "Coach Trades list drawings": 800 wide; open offers first; one line per team; the
  //    amount over the paying team's name; an open offer leads with when it ends; two lines of practices) ──
  made: 'Made',
  open: 'Open offers',
  colAgreed: 'Agreed', colEnds: 'Ends', colTeams: 'Teams', colPractices: 'Practices',
  /** The money column (money access only). */
  colPays: 'Pays', colWouldPay: 'Would pay',
  movedNothing: 'Nothing',
  movedCents: (cents: number) => dollars(cents),
  /** The second team's line: a give, and any open offer, reads as one team to the other; a trade made as "A / and B". */
  secondTeam: (r: ClubTradeRow, open: boolean) => `${r.kind === 'give' || open ? 'to' : 'and'} ${r.askedTeam}`,
  /** A row's two lines: "Tue, Jan 19" / "for Sun, Jan 24"; weekly "6 Sundays at 9:00 a.m." / "for 6 Saturdays at 6:00 p.m.".
   *  A give has one side, so its second line says "Given" ("Offered" while it waits). */
  practiceLines: (r: ClubTradeRow, open: boolean): [string, string] => {
    const weekly = r.cadence === 'weekly' && r.count > 1;
    const time = (iso: string) => (weekly ? `${r.count} ${tradeWeekdays(iso)} at ${tradeClock(iso)}` : tradeDay(iso));
    return [time(r.giveStartsAt), r.kind === 'give' ? (open ? 'Offered' : 'Given') : `for ${time(r.takeStartsAt)}`];
  },
  day: (iso: string) => onDay(iso),
  /** An open offer's end, in its column's two lines. */
  endsDay: (iso: string) => tradeDay(iso),
  endsTime: (iso: string) => tradeClock(iso),
  // A phone's block: the same facts as sentences.
  cardPays: (cents: number, open: boolean) => `${open ? 'would pay' : 'pays'} ${dollars(cents)}`,
  cardPractices: (r: ClubTradeRow, open: boolean) => {
    const [first, second] = CLUB_TRADE_WORDS.practiceLines(r, open);
    return r.kind === 'give' ? `${second}: ${first}` : `${first} ${second}`;
  },
  cardAgreed: (r: ClubTradeRow) => `Agreed ${onDay(r.at)}${r.by ? ` by ${r.by}` : ''}`,
  cardEnds: (iso: string) => `Ends ${tradeDay(iso)}, ${tradeClock(iso)}`,
  /** The made list shows its newest; the rest open in place. */
  showAll: (count: number) => `Show all ${count}`,
  showNewest: (count: number) => `Show the ${count} newest`,
  noneMade: 'Nothing made yet.',
  noneOpen: 'No open offers.',
  loading: 'Loading the trades…',
  failed: 'The trades couldn’t be read. Try again.',
  saveFailed: 'That didn’t save. Try again.',
  turnedOn: 'Trades are on for this schedule.',
  turnedOff: 'Trades are off for this schedule.',
  // ── "Turn trades off?" (tab 5 C's note) ──
  offTitle: 'Turn trades off?',
  /** `open`: every open offer, of any kind. `gives`: the second switch is on, and goes off with this one. */
  offBody: (open: number, gives: boolean) => [
    open
      ? `${pluralize(open, 'open offer')} ${open === 1 ? 'ends' : 'end'}, and both teams’ coaches are told.`
      : `Coaches can no longer offer trades${gives ? ' or gives' : ''} on this schedule.`,
    gives ? 'Gives and uneven trades turn off too.' : '',
    gives ? 'Trades and gives already made stay.' : 'Trades already made stay.',
  ].filter(Boolean).join(' '),
  offKeep: 'Keep trades on',
  offGo: 'Turn off',
  // ── The traded slot (tab 5 A, note 1) ──
  /** The slot window's row heading and the grid label's clause. */
  slotTraded: 'Traded',
  /** "Traded with 11U AA on Nov 28; it was 11U AA's." */
  slotLine: (fromTeam: string, at: string) => `Traded with ${fromTeam} on ${onDay(at)}; it was ${possessive(fromTeam)}.`,
  /** Session 5D: a give's slot — "Given" / "Given by 15U AAA on Jan 5." */
  slotGiven: 'Given',
  slotGivenLine: (fromTeam: string, at: string) => `Given by ${fromTeam} on ${onDay(at)}.`,
} as const;

/**
 * THE MONEY A GIVE OR AN UNEVEN TRADE MOVES, IN THE BOOKS (Stage 5, Session 5B): what the locked step writes on the club's
 * books — the billed team's new bill, the credited team's credit and, if it had paid, the club's request to pay it back.
 * The bill is named without a middle dot (the 5B–5E build prompt). Working words until Stage 5's /marketing pass (5E).
 */
export const TRADE_MONEY_WORDS = {
  /** The billed team's new bill: "Winter dome 2026–27, practice taken Jan 5, 2027" ("practice traded" for an uneven
   *  trade; "practices" for more than one week). `today`: the accept's day. */
  billName: (schedule: string, kind: 'give' | 'uneven', today: string, weekly = false) =>
    `${schedule}, ${weekly ? 'practices' : 'practice'} ${kind === 'give' ? 'taken' : 'traded'} ${formatStoredDate(today)}`,
  /** The credit's reason on the credited team's payments. */
  creditReason: (kind: 'give' | 'uneven', otherTeam: string, weekly = false) => {
    const what = weekly ? 'Practices' : 'Practice';
    return kind === 'give' ? `${what} given to ${otherTeam}` : `${what} traded with ${otherTeam}`;
  },
  /** The request the club records paying, when the credited team had already paid (drawing tab 3: "Practice given: …"). */
  requestName: (kind: 'give' | 'uneven', schedule: string, weekly = false) =>
    `${weekly ? 'Practices' : 'Practice'} ${kind === 'give' ? 'given' : 'traded'}: ${schedule}`,
} as const;

// ── Stage 5, Session 5C: the coach's side of give and take ───────────────────────────────────────────────────────────

/**
 * WHAT AN OFFER DOES TO THE READER'S OWN BILL (drawing tab 3; the four bill states). Only ever the reader's own team's, and
 * only for someone with that team's money access (`/legal`: amounts and due dates never reach anyone else, never a notice
 * title, body, push or email). `unbilled`: the club hasn't billed the schedule. `more`: the reader's team is billed, due
 * on `dues` (P1). `less`: the reader's team is credited — `takes` the payments it would come off as the bill stands today,
 * latest first (`creditPlan`), and `owedCents` what the club would owe back (Ask 4 A).
 */
export type TradeBillLine =
  | { state: 'unbilled' }
  | { state: 'more'; cents: number; dues: string[] }
  | { state: 'less'; cents: number; takes: { dueDate: string; beforeCents: number; afterCents: number }[]; owedCents: number;
      /** The club has closed the fiscal year a payment it would come off counts in: the step would refuse (`year_closed`). */
      closedYear?: string | null };

/** The line refuses before Send (/review 2026-11-30): a credit onto a bill in a closed fiscal year is refused by the step. */
export const billClosed = (b: TradeBillLine | null | undefined): boolean => !!b && b.state === 'less' && !!b.closedYear;

const dollars = (cents: number) => fmt(cents / 100);
/** "your Feb 1 payment" / "your Feb 1 and Mar 1 payments": each date once (a first bill and a correction can share one). */
const payments = (days: readonly string[]) => {
  const once = [...new Set(days)].sort();
  return `${joinWithAnd(once.map(shortDay))} ${once.length === 1 ? 'payment' : 'payments'}`;
};

export const BILL_WORDS = {
  label: 'Your bill',
  head: (b: TradeBillLine): string => {
    if (b.state === 'unbilled') return 'Nothing changes';
    if (b.state === 'more') return `${dollars(b.cents)} more`;
    return b.takes.length ? `${dollars(b.cents)} less` : `The club owes you ${dollars(b.owedCents)}`;
  },
  detail: (b: TradeBillLine): string => {
    if (b.state === 'unbilled') return 'The club hasn’t billed this schedule. Whoever has the practice when it does pays for it.';
    if (b.state === 'more') return b.dues.length ? `Due ${joinWithAnd([...b.dues].sort().map(shortDay))}` : '';
    if (!b.takes.length) return 'Your bill has no payment left to take this off, so the club records paying it back to your team.';
    const days = b.takes.map(t => t.dueDate);
    if (b.owedCents > 0) {
      const taken = b.cents - b.owedCents;
      return `${dollars(taken)} comes off your ${payments(days)}. The club owes you the other ${dollars(b.owedCents)} and records paying it.`;
    }
    if (new Set(days).size === 1) {
      // Payments due the same day read as one (a first bill and a correction can share a date).
      const before = b.takes.reduce((n, t) => n + t.beforeCents, 0), after = b.takes.reduce((n, t) => n + t.afterCents, 0);
      return `Comes off your ${payments([days[0]])}: ${dollars(before)} becomes ${dollars(after)}, as your bill stands today.`;
    }
    return `Comes off your ${payments(days)}, as your bill stands today.`;
  },
  /** The uneven list's last column, for a coach with the money access (tab 6): the difference to their own bill. */
  rowFigure: (yourBillCents: number) =>
    (yourBillCents === 0 ? 'Same price' : yourBillCents > 0 ? `${dollars(yourBillCents)} more` : `${dollars(-yourBillCents)} less`),
  colYourBill: 'Your bill',
  /** The same column on a schedule with no bill (the 5C drawing, tab 4): what differs, never an amount. */
  colAgainst: 'Compared with yours',
  same: 'The same',
} as const;

/** "30 min shorter", "Half a field", "Shared by 2 teams", joined ("30 min shorter, half a field"); "The same" when alike. */
export function differenceWords(d: { minutes: number; part: number | null; teams: number | null }): string {
  const parts: string[] = [];
  if (d.minutes) parts.push(`${Math.abs(d.minutes)} min ${d.minutes < 0 ? 'shorter' : 'longer'}`);
  if (d.part !== null) parts.push(d.part >= 1 ? 'a whole field' : d.part === 0.5 ? 'half a field' : d.part === 0.25 ? 'a quarter of a field' : `${Math.round(d.part * 4)} quarters of a field`);
  if (d.teams !== null) parts.push(d.teams === 1 ? 'not shared' : `shared by ${d.teams} teams`);
  if (!parts.length) return BILL_WORDS.same;
  const s = parts.join(', ');
  return `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
}

/** A give, said for the coach (drawing tabs 2, 4 and 5). Working words until Stage 5's one words pass (5E). */
export const GIVE_WORDS = {
  door: 'Give to another team',
  /** The club's sentence's second sentence when both doors show. */
  canTradeOrGive: 'You can trade it or give it to another team on this schedule.',
  // ── Which team (tab 2, frame 3) ──
  teamTitle: 'Give it to which team?',
  teamCaption: (others: number) =>
    `Listed: teams on this schedule that are free then and can use this field.${others > 0 ? ` ${pluralize(others, 'other team')} on the schedule can’t take it.` : ''}`,
  teamNone: 'No other team on this schedule can take this practice.',
  loadingTeams: 'Loading the teams…',
  // ── The offer (tab 2, frame 4) ──
  offerTitle: (teamName: string) => `Give ${teamName} this practice?`,
  youGive: 'You give',
  weeklyHint: (p: { give: string; days: readonly string[] }) =>
    `Your ${tradeWeekdays(p.give)} at ${tradeClock(p.give)}, ${dayRange(p.days)}, ${pluralize(p.days.length, 'week')}`,
  /** `familiesTold`: only where the team's schedule is open to families (/legal). `money`: a bill changes. `weekly`:
   *  more than one week goes. */
  offerLead: (teamName: string, money: boolean, familiesTold: boolean, weekly = false) =>
    `If a ${teamName} coach says yes, ${weekly ? 'the practices are' : 'the practice is'} theirs${money ? ', both bills change' : ''}, the club is told${familiesTold ? ` and your families are told ${weekly ? 'they’re' : 'it’s'} off` : ''}. Your plan and attendance answers stay with your team. Until then ${weekly ? 'they stay' : 'it stays'} yours.`,
  sentNotice: (teamName: string, weekly = false) => `Offer sent to ${teamName}. ${weekly ? 'The practices stay' : 'The practice stays'} yours until they answer.`,
  // ── While it waits (tab 5, frame 1) ──
  offeredPill: 'Give offered',
  waitingSentence: (o: { byMe: boolean; offeredBy: string | null; otherTeam: string; offeredAt: string; lapsesAt: string; weekly: boolean }) =>
    `${endSentence(`On ${onDay(o.offeredAt)}, ${o.byMe ? 'you' : (o.offeredBy ?? 'your team')} offered ${o.otherTeam} ${o.weekly ? 'these practices' : 'this practice'}`)} They haven’t answered yet. ${endSentence(`The offer ends on ${tradeDay(o.lapsesAt)}, ${tradeClock(o.lapsesAt)}`)}`,
  // ── After (tab 5, frames 3 and 4): the moved-note slot ──
  givenLine: (otherTeam: string, at: string) => `Given to ${otherTeam} on ${onDay(at)}.`,
  takenLine: (otherTeam: string, at: string) => `From ${otherTeam} on ${onDay(at)}; it was theirs.`,
  // ── The other coach (tab 4) ──
  offerPill: 'Practice offer',
  /** The week and list row's name (the 5C drawing, tab 1); the month's (tab 2). */
  rowName: (fromTeam: string) => `${possessive(fromTeam)} practice`,
  monthName: (fromTeam: string) => `Offer: ${fromTeam}`,
  rowFrom: (fromTeam: string) => `From ${fromTeam}`,
  cellTitle: (fromTeam: string, place: string) => `Practice offer from ${fromTeam}${place ? `, ${place}` : ''}`,
  /** The offer window's title, and the notice's (one sentence in both places). */
  offersYou: (fromTeam: string, several: boolean) => `${fromTeam} offers you ${several ? 'practices' : 'a practice'}`,
  /** Under the note: who sent it (the team where no person is named) and when. */
  noteBy: (o: { fromTeam: string; offeredAt: string; offeredBy: string | null }) => `${o.offeredBy ?? o.fromTeam}, ${onDay(o.offeredAt)}`,
  /** The same, with no note to sit under. */
  offeredLine: (o: { offeredAt: string; offeredBy: string | null }) =>
    endSentence(`Offered${o.offeredBy ? ` by ${o.offeredBy}` : ''} on ${onDay(o.offeredAt)}`),
  whenLabel: 'When',
  answerBy: FACT_LABELS.answerBy,
  answerByTime: (lapsesAt: string) => `${tradeDay(lapsesAt)}, ${tradeClock(lapsesAt)}`,
  weeks: (days: readonly string[]) => `${pluralize(days.length, 'week')}, ${dayRange(days)}`,
  take: (weekly = false) => (weekly ? 'Take the practices' : 'Take the practice'),
  takeTitle: (weekly = false) => (weekly ? 'Take these practices?' : 'Take this practice?'),
  takeYours: 'Yours',
  takeLine: (when: string) => `Add ${when}`,
  /** `familiesTold`: only where this team's schedule is open to families (/legal, Ask 10 A). */
  takeLead: (fromTeam: string, familiesTold: boolean, weekly = false) =>
    `${fromTeam} and the club are told.${familiesTold ? ` Your families are told ${weekly ? 'practices were' : 'a practice was'} added.` : ''}`,
  taking: 'Taking…',
  takenNotice: (fromTeam: string, weekly: boolean) => `Taken. ${weekly ? 'The practices are' : 'The practice is'} yours now; ${fromTeam} and the club are told.`,
  declineTitle: (fromTeam: string) => `Decline ${possessive(fromTeam)} offer?`,
  declineWhat: (fromTeam: string) => `${fromTeam} is told. Nothing changes.`,
  declinedNotice: (fromTeam: string) => `You declined ${possessive(fromTeam)} offer.`,
  loading: 'Loading the offer…',
  gone: 'This offer is no longer open.',
} as const;

/**
 * A GIVE'S COACH NOTICES (drawing tabs 4 and 5). Bell and push (email only if the coach turns it on). /legal: NO amount or
 * due date in a title, body, push or email — the "Your bill" line is on the offer page, read live for someone with the
 * team's money access. The note never rides in one.
 */
export const GIVE_NOTICES = {
  /** To the taking team's coaches who may answer it (Needs attention). The push names teams and the day only. */
  offered: (p: { offeringTeam: string; scheduleName: string; first: TradeTime; days: readonly string[]; offeredBy: string | null; lapsesAt: string; weekly: boolean }): NoticeWords => ({
    title: GIVE_WORDS.offersYou(p.offeringTeam, p.weekly && p.days.length > 1),
    body: endSentence(`${p.scheduleName}: ${p.weekly && p.days.length > 1 ? `${tradeWeekdays(p.first.startsAt)} at ${tradeClock(p.first.startsAt)}, ${dayRange(p.days)}` : `${tradeDay(p.first.startsAt)}, ${tradeClock(p.first.startsAt)}`}`),
    facts: noticeFacts([
      factRow(FACT_LABELS.from, p.offeringTeam, { detail: p.offeredBy }),
      factRow(FACT_LABELS.youGet, p.weekly && p.days.length > 1 ? `${tradeWeekdays(p.first.startsAt)}, ${tradeRange(p.first)}` : tradeWhen(p.first), { detail: p.weekly && p.days.length > 1 ? `${p.first.place}, ${dayRange(p.days)}` : p.first.place }),
      factRow(FACT_LABELS.answerBy, `${tradeDay(p.lapsesAt)}, ${tradeClock(p.lapsesAt)}`, { lead: true }),
    ], 'Open the offer to take it or decline it.'),
  }),
  /** To the giving team's other coaches. */
  sent: (p: { by: string; askedTeam: string; first: TradeTime; weekly: boolean; days: readonly string[] }): NoticeWords => ({
    title: `${p.by} offered ${p.askedTeam} ${p.weekly && p.days.length > 1 ? 'practices' : 'a practice'}`,
    body: endSentence(p.weekly && p.days.length > 1 ? `Our ${tradeWeekdays(p.first.startsAt)} at ${tradeClock(p.first.startsAt)}, ${dayRange(p.days)}` : `Our ${tradeDay(p.first.startsAt)}, ${tradeClock(p.first.startsAt)}`),
  }),
  /** To the giving team's coaches (tab 5, frame 2): the amount is in no notice. */
  takenToOffering: (p: { askedTeam: string; first: TradeTime; weekly: boolean; days: readonly string[] }): NoticeWords => ({
    title: `${p.askedTeam} took your ${p.weekly && p.days.length > 1 ? 'practices' : 'practice'}`,
    body: p.weekly && p.days.length > 1 ? `Your ${tradeWeekdays(p.first.startsAt)} at ${tradeClock(p.first.startsAt)}, ${dayRange(p.days)}, are theirs now.` : `${tradeDay(p.first.startsAt)} is theirs now.`,
  }),
  /** To the taking team's other coaches. */
  takenToAsked: (p: { by: string; offeringTeam: string; first: TradeTime; weekly: boolean; days: readonly string[] }): NoticeWords => ({
    title: `${p.by} took ${possessive(p.offeringTeam)} ${p.weekly && p.days.length > 1 ? 'practices' : 'practice'}`,
    body: endSentence(p.weekly && p.days.length > 1 ? `Your team has practices on ${tradeWeekdays(p.first.startsAt)} at ${tradeClock(p.first.startsAt)}, ${dayRange(p.days)}` : `Your team has a practice on ${tradeDay(p.first.startsAt)}, ${tradeClock(p.first.startsAt)}`),
  }),
  declined: (askedTeam: string): NoticeWords => ({ title: `${askedTeam} declined your practice offer`, body: 'Your practices stay as they are.' }),
  withdrawn: (offeringTeam: string): NoticeWords => ({ title: `${offeringTeam} withdrew its practice offer`, body: 'Nothing changes.' }),
  endedTitle: (side: 'offered' | 'asked', otherTeam: string) =>
    (side === 'offered' ? `Your practice offer to ${otherTeam} ended` : `${possessive(otherTeam)} practice offer ended`),
} as const;

/** The pick list's caption when it holds uneven rows (tab 6; the 5C drawing, tab 4). */
export const unevenCaption = (teamName: string, column: 'bill' | 'differs' | null | undefined, others: number, billed = false) =>
  `Listed: other teams’ practices at a time ${teamName} is free and on a field open to them.`
  + (column === 'bill' ? ' The amount is the difference to your bill.' : column === 'differs' && !billed ? ` ${UNBILLED_UNEVEN}` : '')
  + (others > 0 ? ` Not listed: ${pluralize(others, 'other practice')} still to come on this schedule, which can’t trade for this one.` : '');

/** The uneven trade's offer lead (tab 6): no promise that nothing owed changes. `money`: a bill changes; `billed`: the
 *  schedule has a bill. */
export const unevenOfferLead = (teamName: string, money: boolean, billed: boolean, weekly = false) =>
  `If a ${teamName} coach says yes, ${weekly ? 'both teams’ practices move' : 'both practices move'}${money ? ', both bills change' : ''} and the club is told.${!billed ? ' The club hasn’t billed this schedule, so whoever has each practice when it does pays for it.' : ''} Until then your practices stay as they are.`;
