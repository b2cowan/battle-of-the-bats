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
import { formatShortWeekdayDate, utcToZonedInputs } from './timezone';
import { FACT_LABELS, factLine, factRow, noticeFacts, type NoticeFacts } from './notification-facts';
import { dayRange, shortDay } from './club-hand-back-words';
import { weekdayOne, weekdayPlural } from './permit-words';
import { weekdayOf } from './permit-time';
import type { TradeCadence, TradeEndReason, TradeLeftOutReason } from './club-schedule-trade-rules';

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
}

/** A practice's trade state, for whoever can change the team's schedule. */
export interface TradeMark {
  /** "Trade this practice" (the club's sentence gains its second sentence), "The club is changing this practice"
   *  (Ask 4 A), or no door. */
  door: 'trade' | 'changing' | null;
  open: TradeOpenMark | null;
  /** The last trade that moved this practice: the moved-note line. */
  traded: { otherTeam: string; at: string; wasStartsAt: string } | null;
}

/** A row of the pick list (T4: the other team's name, the time and the field — nothing else of theirs). */
export interface TradeChoiceRow extends TradeTime { eventId: string; teamName: string }

/** "Trade for which time?" (the trade route's GET): the coach's own practice, the rows, and how many other times can't. */
export interface TradePickView { scheduleName: string; scheduleAdded: string | null; teamName: string; billed: boolean; others: number; give: TradeTime; rows: TradeChoiceRow[] }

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
  leftOutLines: (leftOut: readonly { day: string; reason: TradeLeftOutReason }[]): string[] => {
    const by = new Map<string, string[]>();
    for (const w of leftOut) { const r = LEFT_OUT[w.reason]; (by.get(r) ?? by.set(r, []).get(r)!).push(w.day); }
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
  calloutSub: (o: TradeOpenMark) =>
    endSentence(`Offered ${onDay(o.offeredAt)}${o.offeredBy ? ` by ${o.offeredBy}` : ''}. Nothing either team owes changes. It ends on ${tradeDay(o.lapsesAt)}, ${tradeClock(o.lapsesAt)} if it isn’t answered`),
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
    `Families who answered for ${o.cadence === 'one' ? tradeDay(o.mine.startsAt) : `your ${tradeWeekdays(o.mine.startsAt)}`} keep their answers and change them if ${oneWeekday(o.theirs.startsAt)} doesn’t suit.${familiesTold ? ' Your families are told the practices moved.' : ''} Arrival times move with the practices. Nothing you owe changes.`,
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
  inOffer: 'This practice is in a trade offer. Withdraw it, or answer it, first.',
  /** Ask 13 A: the club's plan no longer carries its schedules. */
  noScheduler: 'Your club’s plan no longer includes club schedules, so this practice can’t change here.',
} as const;

/** A refusal, said (tab 3 D, "The other reasons, one sentence each"). `team`: the team the refusal is about; `day`: the
 *  week that failed (a weekly trade) — the words name them when they're known. */
export function tradeRefusalWords(code: string, p: { team?: string | null; day?: string | null; offeringTeam?: string | null; weekly?: boolean; making?: boolean } = {}): string {
  // While an offer is still being made there is no offer to have ended (/review 2026-11-29).
  if (p.making) {
    if (code === 'practice_changed' || code === 'not_as_sent') return 'One of these practices changed, so this trade can’t be offered.';
    if (code === 'started') return 'One of these practices has already started, so it can’t trade.';
    if (code === 'not_found' || code === 'not_a_practice') return 'This practice can’t be traded right now.';
  }
  const team = p.team ?? 'One of the teams';
  const when = p.day ? ` on ${formatShortWeekdayDate(p.day)}` : ' then';
  const fix = p.weekly && p.offeringTeam ? ` Decline it, or ask ${p.offeringTeam} for a trade without that week.` : '';
  switch (code) {
    case 'busy': case 'leftover': return `${team} isn’t free${when}.${fix}`;
    case 'kept_out': return `That field${p.day ? ` on ${formatShortWeekdayDate(p.day)}` : ' at that time'} is kept for another group.${fix}`;
    case 'handed_back': return `${team} can’t take that time in a trade.${fix}`;
    case 'not_like_for_like': return `The two times are no longer alike${p.day ? ` on ${formatShortWeekdayDate(p.day)}` : ''}, so they can’t trade.${fix}`;
    case 'unsent_change': return 'The club is changing one of these practices, so they can’t trade until the club sends the change.';
    // T4: either practice may be the other team's, so its hand-back ask or other offer is never named (Session 4E words pass).
    case 'waiting_ask': case 'in_a_trade': return 'One of these practices can’t trade right now.';
    // ⚖ Never "the club changed" (club_changed covers a coach's own edit too).
    case 'practice_changed': case 'not_as_sent': return 'One of these practices changed, so the offer has ended.';
    case 'switched_off': return 'The club has turned trades off for this schedule.';
    case 'lapsed': case 'started': return 'The first practice in it has already started, so the offer has ended.';
    case 'not_final': return 'The club is changing this schedule, so practices can’t trade right now.';
    case 'changed': return 'The schedule changed while you were deciding. Try again.';
    case 'season_closed': return 'This practice isn’t on the team’s current season.';
    case 'not_open': case 'not_found': case 'not_a_practice': return 'This offer is no longer open.';
    case 'no_scheduler': return TRADE_WORDS.noScheduler;
    default: return 'This trade can’t go ahead.';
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
  ended: (p: { reason: TradeEndReason; otherTeam: string; side: 'offered' | 'asked'; lapsesAt: string | null }): NoticeWords => ({
    title: p.side === 'offered' ? `Your trade offer to ${p.otherTeam} ended` : `${possessive(p.otherTeam)} trade offer ended`,
    body: p.reason === 'switched_off' ? 'The club turned trades off for this schedule.'
      : p.reason === 'club_changed' ? 'One of the practices in it changed.'
      : p.lapsesAt ? endSentence(`It wasn’t answered before ${tradeDay(p.lapsesAt)}, ${tradeClock(p.lapsesAt)}`) : 'It wasn’t answered in time.',
  }),
  /**
   * THE CLUB'S ONE NOTICE (Session 4D; drawing tab 5 D, T1, T6): to the schedule's builders, else every owner and admin.
   * Each team's new time and the time it was, who offered and who accepted (names only, never an email address), and the
   * same-time rules the trade breaks — the row left out when none breaks (owner 2026-11-29: the check a hand move uses).
   * ⚖ Never the coaches' note (/legal). Rows from the shared vocabulary (owner 2026-11-29), not the drawing's team labels.
   */
  club: (f: TradeNoticeFacts & { offeredBy: string | null; acceptedBy: string | null; breakLines: readonly string[] }): NoticeWords => {
    const weekly = f.cadence === 'weekly' && f.giveDays.length > 1;
    // The earlier of the two days first: a weekly trade starts from it, and one practice each names both when they differ.
    const [first, last] = [f.give.startsAt, f.take.startsAt].sort((a, b) => Date.parse(a) - Date.parse(b)).map(tradeDay);
    const each = weekly ? `${pluralize(f.giveDays.length, 'practice')} each, from ${first}` : `one practice each, on ${first === last ? first : `${first} and ${last}`}`;
    // A team's block (owner 2026-11-30): the team, its new time and field, then the time it was.
    const line = (team: string, to: TradeTime, from: TradeTime) => factLine(team, `${slotWhen(to, weekly)}${to.place ? `, ${to.place}` : ''}`, endSentence(`Was ${theirClock(from, weekly)}`));
    return {
      title: `${f.offeringTeam} and ${f.askedTeam} traded practices`,
      body: `${f.scheduleName}: ${each}. Nothing either team owes changes.`,
      facts: noticeFacts([
        // The offering team now has the asked team's time, and the asked team the offering team's.
        factRow(FACT_LABELS.now, null, { list: { lines: [line(f.offeringTeam, f.take, f.give), line(f.askedTeam, f.give, f.take)], noun: { one: 'team', many: 'teams' }, stacked: true } }),
        factRow(FACT_LABELS.from, f.offeredBy ?? f.offeringTeam, { detail: f.offeredBy ? f.offeringTeam : null }),
        factRow(FACT_LABELS.answeredBy, f.acceptedBy ?? f.askedTeam, { detail: f.acceptedBy ? f.askedTeam : null }),
        factRow(FACT_LABELS.breaks, null, { list: { lines: [...f.breakLines], noun: { one: 'rule', many: 'rules' } } }),
      ]),
    };
  },
} as const;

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
}

/** "Coach trades…" (the trades route's GET): the switch and the two tables, across the schedule and its added time. */
export interface ClubTradesView { on: boolean; made: ClubTradeRow[]; open: ClubTradeRow[] }

export const CLUB_TRADE_WORDS = {
  tool: 'Coach trades…',
  /** The Tools hint (tab 5 B): "On: 1 trade, 1 open offer", "On", "Off". */
  hint: (on: boolean, made: number, open: number) => {
    if (!on) return 'Off';
    const parts = [made ? pluralize(made, 'trade') : '', open ? pluralize(open, 'open offer') : ''].filter(Boolean);
    return parts.length ? `On: ${parts.join(', ')}` : 'On';
  },
  title: 'Coach trades',
  switchName: 'Coaches can trade practices',
  switchHint: 'A coach can offer to trade a practice for another team’s practice of the same length and share of a field on this schedule. When that team’s coach accepts, both practices move, and the club is told each time.',
  /** /ux: the switch is on before the schedule is final, when no coach can offer yet. */
  notFinal: 'Coaches can offer trades once this schedule is final.',
  made: 'Trades',
  open: 'Open offers',
  colTeams: 'Teams', colPractices: 'Practices', colAgreed: 'Agreed', colOffered: 'Offered',
  madeTeams: (r: ClubTradeRow) => `${r.offeringTeam} and ${r.askedTeam}`,
  openTeams: (r: ClubTradeRow) => `${r.offeringTeam} to ${r.askedTeam}`,
  each: (n: number) => `${n} each`,
  /** "Sundays 9:00 a.m. for Saturdays 6:00 p.m." / "Tue, Jan 19 for Sun, Jan 24". */
  which: (r: ClubTradeRow) => (r.cadence === 'weekly' && r.count > 1
    ? `${tradeWeekdays(r.giveStartsAt)} ${tradeClock(r.giveStartsAt)} for ${tradeWeekdays(r.takeStartsAt)} ${tradeClock(r.takeStartsAt)}`
    : TRADE_WORDS.oneHint(r.giveStartsAt, r.takeStartsAt)),
  day: (iso: string) => onDay(iso),
  agreedBy: (r: ClubTradeRow) => (r.by ? `${r.by}, ${r.askedTeam}` : r.askedTeam),
  ends: (iso: string) => `Ends ${tradeDay(iso)}, ${tradeClock(iso)}`,
  noneMade: 'No trades yet.',
  noneOpen: 'No open offers.',
  loading: 'Loading the trades…',
  failed: 'The trades couldn’t be read. Try again.',
  saveFailed: 'That didn’t save. Try again.',
  turnedOn: 'Trades are on for this schedule.',
  turnedOff: 'Trades are off for this schedule.',
  // ── "Turn trades off?" (tab 5 C's note) ──
  offTitle: 'Turn trades off?',
  offBody: (open: number) => (open
    ? `${pluralize(open, 'open offer')} ${open === 1 ? 'ends' : 'end'}, and both teams’ coaches are told. Trades already made stay.`
    : 'Coaches can no longer offer trades on this schedule. Trades already made stay.'),
  offKeep: 'Keep trades on',
  offGo: 'Turn off',
  // ── The traded slot (tab 5 A, note 1) ──
  /** The slot window's row heading and the grid label's clause. */
  slotTraded: 'Traded',
  /** "Traded with 11U AA on Nov 28; it was 11U AA's." */
  slotLine: (fromTeam: string, at: string) => `Traded with ${fromTeam} on ${onDay(at)}; it was ${possessive(fromTeam)}.`,
} as const;

/**
 * THE MONEY A GIVE OR AN UNEVEN TRADE MOVES, IN THE BOOKS (Stage 5, Session 5B): what the locked step writes on the club's
 * books — the billed team's new bill, the credited team's credit and, if it had paid, the club's request to pay it back.
 * The bill is named without a middle dot (the 5B–5E build prompt). Working words until Stage 5's /marketing pass (5E).
 */
export const TRADE_MONEY_WORDS = {
  /** The billed team's new bill: "Winter dome 2026–27, traded time 2027-01-05" (the date as Send's corrections name theirs). */
  billName: (schedule: string, today: string) => `${schedule}, traded time ${today}`,
  /** The credit's reason on the credited team's payments. */
  creditReason: (kind: 'give' | 'uneven', otherTeam: string) =>
    kind === 'give' ? `Practice given to ${otherTeam}` : `Practice traded with ${otherTeam}`,
  /** The request the club records paying, when the credited team had already paid (drawing tab 3: "Practice given: …"). */
  requestName: (kind: 'give' | 'uneven', schedule: string) =>
    kind === 'give' ? `Practice given: ${schedule}` : `Practice traded: ${schedule}`,
} as const;
