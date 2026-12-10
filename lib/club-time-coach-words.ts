/**
 * club-time-coach-words.ts — EVERY NEW SENTENCE A COACH READS ABOUT THE CLUB'S TIME (Scheduling simplicity pass Session B;
 * the hub's tab 5 and tab 8, https://claude.ai/artifact/7XsduQX9bKUCbAGyWA2DgT). One module, client-safe, so the window,
 * the form, the routes and the help say each once.
 *
 * [marketing] Every sentence here is the drawing's placeholder until /marketing has read it on the built screen.
 * [legal] The "who is told" sentences count connected families and never promise delivery (pass plan §8).
 * ⚖ Only someone who can open Permits reads the word "permit"; none of these says it.
 */
import { possessive } from './utils.ts';

export type ClubTimeNoun = 'practice' | 'game';

/** How many connected families a change reaches: a count, or null when the team's schedule is closed to them. */
export type FamiliesReached = number | null;

const MAKE_GAME = 'Make it a home game';

// /marketing 2026-12-08: say WHY no one hears, so the line never reads as an error.
const CLOSED = 'This team’s schedule isn’t open to families, so no one is notified.';
const NONE_YET = 'No family is connected yet, so no one is notified.';
// The shared ladder's two quiet rungs: a closed schedule or no connected family says why no one hears.
const silent = (reached: FamiliesReached): string | null => (reached === null ? CLOSED : reached === 0 ? NONE_YET : null);
const families = (n: number) => `${n} connected ${n === 1 ? 'family is' : 'families are'}`;
// 4b: every practice chosen was already off (C1), so no one hears again — the pass-on foot's sentence, said of the set.
const ALREADY_OFF = (n: number) => (n === 1 ? 'It’s already off, so no family is notified again.' : 'They’re already off, so no family is notified again.');
const ALREADY_OFF_BACK = 'They stay cancelled, so no family is notified.';

export const CLUB_TIME_WORDS = {
  // ── The sheet's strip and the schedule's rows (pass ask 10) ──
  /** The sheet's strip: whose time it is, never the schedule's name. */
  strip: (teamName: string) => `${possessive(teamName)} time from the club`,
  /** The list row and the calendar chip, on a practice the club gave and on a club event alike. */
  fromTheClub: 'From the club',
  /** The club's sentence at the foot, on a practice and a game alike (the hub draws "this time" on both). */
  onlyTheClub: 'Only the club can move or remove this time.',

  // ── The doors (ask 6; rulings 11–14) ──
  makeGame: MAKE_GAME,
  makePractice: 'Make it a practice again',
  cancel: (noun: ClubTimeNoun) => `Cancel this ${noun}`,
  putBack: 'Put it back',
  /** B2 (owner 2026-12-08): the door names only what is inside. */
  passOn: (p: { trade: boolean; give: boolean }) =>
    p.trade && p.give ? 'Trade, give or hand back' : p.trade ? 'Trade or hand back' : p.give ? 'Give or hand back' : 'Hand back this practice',
  /** A game hands back on its own (ruling 12), and so does a practice where the club has trades and gives off. */
  handBackGame: 'Hand back this time',

  // ── Cancel and Put it back (ask 7, B4: "Put it back" everywhere in the coach's sheet) ──
  cancelTitle: (noun: ClubTimeNoun) => `Cancel this ${noun}?`,
  cancelBody: (reached: FamiliesReached, teamName: string) =>
    `${reached === null ? CLOSED : reached === 0 ? NONE_YET : `${families(reached)} notified that it’s off.`} ${teamName} keeps the time.`,
  cancelGo: (noun: ClubTimeNoun) => `Cancel ${noun}`,
  putBackTitle: (noun: ClubTimeNoun) => `Put this ${noun} back?`,
  putBackBody: (reached: FamiliesReached, noun: ClubTimeNoun) =>
    reached === null ? CLOSED : reached === 0 ? NONE_YET : `${families(reached)} notified that the ${noun} is on again.`,
  keepCancelled: 'Keep it cancelled',
  keepIt: 'Keep it',

  // ── The pass-on window (tab 5, "the one door for the time") ──
  passOnRows: {
    trade: { title: 'Trade it with another team', caption: 'You get one of their times. They have to accept.' },
    give: { title: 'Give it to another team', caption: 'They get this time. They have to accept.' },
    handBack: { title: 'Hand it back to the club', caption: 'The club can give it to another team. Until it does, you can take it back.' },
  },
  passOnFoot: 'Connected families are notified once it changes.',
  passOnFootClosed: CLOSED,
  passOnFootNoneYet: NONE_YET,
  /** /design 2026-12-08 (C1): a cancelled practice passed on tells this team's families nothing again. */
  passOnFootCancelled: ALREADY_OFF(1),

  // ── Who is told (Scheduling simplicity pass 4b, owner 2026-12-10, rulings 4 and 5; /legal and /marketing 2026-12-10) ──
  // The Cancel question's own shape and variants. `told` = how many of the chosen practices its families hear about (one its
  // coach had cancelled before was told then, never again). An unread count says nothing rather than something false.
  /** Hand back which practices? — the foot's left. With the money tick on, nothing is told at the press: only if the club
   *  accepts (a late acceptance tells no one), so the sentence promises no acceptance and names no count (/legal). */
  handBackFoot: (p: { reached: FamiliesReached | undefined; count: number; told: number; askMoney: boolean }) => {
    const n = p.reached;
    if (n === undefined) return null;
    if (n === null || n === 0) return silent(n);
    if (p.told === 0) return ALREADY_OFF(p.count);
    return p.askMoney
      ? 'If the club accepts the practices back, connected families are notified then that those practices are off.'
      : `${families(n)} notified that those practices are off.`;
  },
  /** Take back which practices? — the window's lead, extended (drawing tab 3: the change sits in the body). */
  takeBackLead: (p: { reached: FamiliesReached | undefined; told: number }) => {
    const lead = 'They come back to your schedule. The club’s schedulers are told';
    const n = p.reached;
    if (n === undefined) return `${lead}.`;
    if (n === null || n === 0 || p.told === 0) return `${lead}. ${silent(n) ?? ALREADY_OFF_BACK}`;
    return `${lead}, and ${families(n)} notified that those practices are on again.`;
  },
  /** A coach's pencil on its OWN practice or game (not the club's time): said only when the save moves its date, time or
   *  place — the only edits that tell families (`events/[eventId]` PATCH). A series gets one notice. Adding stays silent. */
  editFoot: (p: { reached: FamiliesReached | undefined; series: boolean }) => {
    const n = p.reached;
    if (n === undefined) return null;
    if (n === null || n === 0) return silent(n);
    return `${families(n)} notified that ${p.series ? 'they have' : 'it has'} changed.`;
  },

  // ── The pencil (tab 5, "the pencil, as ruled") ──
  whatsOn: 'What’s on this time',
  practiceChoice: { title: 'Practice', hint: 'Your practice plan and attendance.' },
  gameChoice: { title: 'Home game', hint: 'You host a game on this time. Families see a home game.' },
  homeOnly: 'Home',
  /** Ruling 13: the Practice row, disabled once a score is saved. */
  practiceAfterScore: 'A score is saved, so this stays a game. Clear the score to make it a practice.',
  /** The form's foot, left of the buttons (ask 8): who this save tells. */
  formFoot: (p: { reached: FamiliesReached; becomes: 'game' | 'practice' | 'opponent' | null; past: boolean }) => {
    if (!p.becomes) return null;
    if (p.past) return 'No family is notified about a date that has passed.';
    if (p.reached === null) return CLOSED;
    if (p.reached === 0) return NONE_YET;
    return p.becomes === 'game' ? `${families(p.reached)} notified that it’s now a home game.`
      : p.becomes === 'practice' ? `${families(p.reached)} notified that it’s a practice again.`
      : `${families(p.reached)} notified of the new opponent.`;
  },

  // ── Ruling 10: a shared slot can become a game, with a warning ──
  sharedWarning: (others: readonly string[]) =>
    `${others.join(' and ')} ${others.length === 1 ? 'also has' : 'also have'} this time. A home game here shares the field with ${others.length === 1 ? 'their practice' : 'their practices'}.`,

  // ── B5: what waits on the practice ends with the change (said before the save) ──
  endsOnChange: (p: { offered: boolean; asked: boolean; handBack: boolean; give: boolean }) => {
    const parts: string[] = [];
    if (p.offered) parts.push(p.give ? 'your offer to give this practice is withdrawn' : 'your offer to trade this practice is withdrawn');
    if (p.asked) parts.push('another team’s offer for it is declined');
    if (p.handBack) parts.push('your request to hand it back is withdrawn');
    if (!parts.length) return null;
    const s = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
    return `A game can’t be traded or given, so ${s}.`;
  },
  askWaitsNoMoney: 'A request to hand this time back is waiting for the club. Ask someone with access to the team’s money to withdraw it, then make it a home game.',
  /** /review 2026-12-08: an open offer on it moves money (never named to a coach who can't see it). */
  moneyWaitsNoMoney: 'Something on this time involves the team’s money, so only someone with access to it can make this a home game.',

  // ── Add Game on the team's own time (ruling 14) ──
  ownTime: (teamName: string) => `This is ${possessive(teamName)} club time. Saving turns the practice there into this game.`,
  /** The lime button on Add Game over the team's own time: the same act as the door, so the same words. */
  ownTimeSave: MAKE_GAME,
  /** Under the (read-only) Home on that form: the side is not a choice there. */
  ownTimeHome: 'A game on your club time is always a home game.',
  /** A weekly series of games where some dates sit on the team's own time: each would be a second booking beside its practice. */
  seriesOnOwnTime: (count: number, teamName: string) =>
    `${count === 1 ? '1 of these dates is' : `${count} of these dates are`} on ${possessive(teamName)} club time, where a game would sit beside the practice as a second booking. To turn a practice into the game instead, open it and tap ${MAKE_GAME}.`,

  // ── A place closure on a game on the club's time (the club moves it, never the coach) ──
  /** The chip's hover on the club's time (the coach's own game reads "Give the game a new date"). */
  closedChip: 'The club closed this place. Only the club can move this time.',
  closedClubTime: (p: { place: string; day: string }) =>
    `${p.place} closed on ${p.day}. Only the club can move this time. You can cancel the game.`,
} as const;
