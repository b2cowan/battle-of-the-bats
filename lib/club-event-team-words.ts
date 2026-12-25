/**
 * TEAM SIGN-UPS FOR A CLUB EVENT — every word (Board Ready Stage 5 Part 5, Session 2: the club's own teams, a free event).
 * One home, so the event window, the coach's row, sheet and list, Who's coming, the notice and the help can't spell a thing two
 * ways. Drawn words are the Part 5 Session 1 drawing's after its /marketing and /legal passes
 * (BOARD_READY_STAGE5_P5_DRAWINGS.html tabs 2, 3, 6, 9; rulings 34-49 and 50-66). Words the drawing doesn't show, or shows for
 * the PRICED case only, are marked (not drawn) for /marketing. "Spots", never "places"; "public site", never "club site".
 * ⚠ Nothing here names a bill, a price or a payment: Session 2 is free events only (ruling 66).
 */
import type { EventWhoSignsUp } from './club-events';
import { possessive } from './utils';

const count = (n: number) => n.toLocaleString('en-CA');
const people = (n: number) => `${count(n)} ${n === 1 ? 'person' : 'people'}`;

export const TEAM_SIGNUP_WORDS = {
  /** The event window's Sign-up section (drawing tab 2). */
  window: {
    tick: 'Take sign-ups',
    tickHint: {
      family: 'Families sign up on the event’s page, with no account.', // (not drawn)
      team: 'Teams send a list from their schedule.', // (not drawn)
      both: 'Families sign up on the event’s page, teams from their schedule.',
    } satisfies Record<EventWhoSignsUp, string>,
    who: 'Who signs up',
    whoLabel: { family: 'Each family', team: 'Each team', both: 'Families and teams' } satisfies Record<EventWhoSignsUp, string>,
    whoHint: {
      family: 'On the event’s page, with no account',
      // Session 2 (free only): the drawing's "and is billed once" waits for Session 3's bill.
      team: 'A team sends one list from its schedule',
      both: 'If a name is on both, you’re told. Nothing is merged.',
    } satisfies Record<EventWhoSignsUp, string>,
    /** A Club staff event takes team lists only (ruling 52). (not drawn) */
    staffOnlyTeams: 'Families sign up on an Everyone event. A Club staff event takes team lists only.',
    /** Session 2: a priced event keeps Each family until team bills arrive (ruling 66). (not drawn) */
    pricedFamiliesOnly: 'This event has a price, so families sign up one by one. Team lists are for free events for now.',
    /** The price section while teams sign up (Session 2). (not drawn) */
    priceWithTeams: 'Team lists are free for now.',
    /** Under "Also on these schedules" while teams sign up (drawing tab 2, "when you save" → when you're done: the window saves
     *  as you go, so a coach is told once you finish, never mid-edit). */
    listingHint: 'Teams sign up from these schedules. Each head coach is told once, when you’re done editing. A team you remove from this list later keeps the list it already sent.',
    /** Ruling 51: house league seasons are listed, never offered. (not drawn) */
    seasonsNotOffered: 'House league teams see the event on their schedule but don’t send lists.',
  },

  /** The coach's schedule row and its sheet (drawing tab 3, F4). */
  row: {
    notSent: 'List not sent',
    saved: 'List saved, not sent',
    coming: (n: number) => `${count(n)} coming`,
    notComing: 'Not coming as a team',
  },
  sheet: {
    ourAnswer: 'Our answer',
    notSent: 'Not sent',
    saved: 'Saved, not sent', // (not drawn)
    sent: (day: string) => `Sent ${day}`,
    notComing: 'Not coming as a team',
    sendBy: (day: string) => `Send by ${day}`,
    sendByStart: 'Send before the event starts', // (not drawn) no Sign up by day
    comingLine: (n: number) => `${count(n)} coming.`,
    closedLine: (day: string) => `Sign-ups closed on ${day}.`, // (not drawn)
    ourList: 'Our list',
    changeList: 'Change our list',
  },

  /** The team's list (drawing tab 3's window and phone). */
  list: {
    title: 'Our list',
    titleFor: (event: string) => `Our list for ${event}`,
    lede: 'Tick the players who are coming. Families tell the team; this list is the team’s answer, not theirs. Then tick or add the adults who are coming.',
    players: (on: number, of: number) => `Players, ${count(on)} of ${count(of)}`,
    contacts: (on: number, of: number) => `Family contacts, ${count(on)} of ${count(of)}`,
    staff: (on: number, of: number) => `Team staff, ${count(on)} of ${count(of)}`,
    added: (n: number) => `Added by name, ${count(n)}`,
    tickAll: (n: number) => `Tick all ${count(n)}`,
    tickAllShort: 'Tick all',
    clear: 'Clear',
    child: 'Child',
    adult: 'Adult',
    contactOf: (children: readonly string[]) => `${children.length === 1 ? possessive(children[0]) : `${children.slice(0, -1).join(', ')} and ${possessive(children[children.length - 1])}`} family contact`,
    staffRole: { head_coach: 'Head coach', assistant_coach: 'Assistant coach', manager: 'Manager', treasurer: 'Treasurer', staff: 'Team staff' } as Record<string, string>,
    takenOff: (club: string) => `Taken off by ${club}`, // (not drawn)
    noPlayers: 'No players on the roster yet.', // (not drawn)
    contactsHidden: 'Only staff who can see family contacts on the roster see them here.', // (not drawn; /legal S13)
    addSomeone: '+ Add someone',
    remove: 'Remove', // (not drawn) an added name, off the list
    add: {
      title: 'Add someone',
      name: 'Name',
      first: 'First name', // (not drawn)
      last: 'Last name', // (not drawn)
      lastInitial: 'Last initial', // (not drawn)
      adult: 'Adult',
      child: 'Child',
      // /legal S9: a child typed by name is first name and last initial.
      childHint: 'Child: first name and last initial.',
      go: 'Add to list',
      needName: 'Enter a first and last name.', // (not drawn)
      needInitial: 'Enter a first name and the first letter of the last name.', // (not drawn)
    },
    /** /legal M1, verbatim, on desktop and phone. `day`: the day sign-ups close, else "before the event". */
    foodNote: (club: string, day: string | null, contact: string) =>
      `We don’t ask food allergies on a team list. Each person coming, or a parent for a child, tells ${club} their own food needs ${day ? `by ${day}` : 'before the event'}: ${contact}. ${club} will not know unless they do.`,
    foot: (n: number) => people(n),
    footSplit: (adults: number, children: number) => `${count(adults)} ${adults === 1 ? 'adult' : 'adults'}, ${count(children)} ${children === 1 ? 'child' : 'children'}.`,
    send: 'Send the list',
    sendsIt: (name: string) => `${name} sends the list.`,
    aHeadCoachSends: 'A head coach sends the list.',
    /** After sending, the list changes at once; only a head coach changes it (ruling 37). (not drawn) */
    sentChanges: 'Sent. Changes go to the club as you tick, until sign-ups close.',
    sentReadOnly: (name: string | null, day: string) => `${name ? `${name} sent` : 'Sent'} this list on ${day}. A head coach changes it.`,
    notComing: 'We’re not coming as a team',
    notComingAsk: 'Tell the club your team isn’t coming?', // (not drawn)
    notComingBody: (club: string) => `${club} sees “Not coming as a team”. The ticks on this list are cleared. You can build a list again until sign-ups close.`, // (not drawn)
    notComingGo: 'We’re not coming', // (not drawn)
    notComingSaid: (day: string) => `You told the club your team isn’t coming, on ${day}.`, // (not drawn)
    buildAgain: 'Build a list after all', // (not drawn)
    /** Send, asked once (drawing tab 3 frame 5, free event). */
    sendAsk: (club: string) => `Send the list to ${club}?`,
    sendBody: (n: number) => `${people(n)} on it. You can change it until sign-ups close.`, // (not drawn: the drawn body is the priced one)
    keepEditing: 'Keep editing',
    close: 'Close', // (not drawn)
    done: 'Done', // (not drawn) the window's foot once nothing waits on Send
    saving: 'Saving…', // (not drawn)
    /** 2026-12-13 (/marketing): a draft is saved as you tick, but the club has nothing until the list is sent. Said once in the
     *  foot ("Not sent yet." then the line), on the pill, and on the closing button, so "Done" never reads as "the club knows". */
    notSent: {
      lead: 'Not sent yet.',
      /** "the list is sent" (not "you send"): an assistant coach can build the list but only a head coach sends it. */
      first: (club: string) => `${club} sees nothing until the list is sent.`,
    },
    draftSaved: 'Draft saved',
    closeForNow: 'Close for now',
    /** When Send can't go (drawing tab 3's four cases). */
    nothingTicked: 'Tick who’s coming, or choose We’re not coming as a team.',
    overSpots: (left: number, over: number, club: string) => `Only ${count(left)} ${left === 1 ? 'spot is' : 'spots are'} left. Take ${count(over)} ${over === 1 ? 'person' : 'people'} off to send, or ask ${club} for more.`,
    noContact: (club: string) => `${club} hasn’t given a contact for food needs yet, so the list can’t go. Ask them to add a contact email to their public site.`,
    closed: (day: string | null, club: string) => `Sign-ups closed${day ? ` on ${day}` : ''}. Ask ${club} to add anyone.`,
    cancelled: 'This event was cancelled.', // (not drawn)
    notOffered: (club: string) => `${club} isn’t taking team lists for this event any more.`, // (not drawn)
    saved: 'Saved',
    sentToast: 'List sent.', // (not drawn)
    say: {
      failed: 'That didn’t save. Try again.', // (not drawn)
      gone: 'This event isn’t on your schedule any more.', // (not drawn)
      tooLong: 'A team list holds up to 150 people.', // (not drawn)
    },
  },

  /** Who's coming (drawing tab 6, ruling 57). */
  whos: {
    // dot-join-ok: how many from each side (two items)
    split: (families: number, teams: number) => `${count(families)} from families · ${count(teams)} on team lists`,
    splitPhone: (families: number, teams: number) => `${count(families)} from families, ${count(teams)} on team lists`,
    teamsView: 'Teams',
    /** `action` names the fourth column for a screen reader only: it holds Remind the coach, or the bill's one action (2b). */
    cols: { team: 'Team', answer: 'Answer', people: 'People', contact: 'Head coach', action: 'Action' },
    answer: { sent: 'Sent', notComing: 'Not coming as a team', notAnswered: 'Not answered' },
    contactSent: (name: string, day: string) => `${name}, ${day}`,
    savedNotSent: (name: string | null) => `${name ? `${name}, ` : ''}saved, not sent`,
    noHeadCoach: 'No head coach', // (not drawn)
    remind: 'Remind the coach',
    remindedToday: 'Reminded today', // (not drawn)
    reminded: (team: string) => `Reminded ${possessive(team)} head coach.`, // (not drawn)
    remindNobody: 'This team has no head coach to remind.', // (not drawn)
    remindHeld: 'A reminder won’t reach this team’s head coach right now. Contact them yourself.', // (not drawn)
    teamsEmpty: 'No team is invited to this event yet. Add teams under “Also on these schedules”.', // (not drawn)
    teamsNote: 'A team that hasn’t sent counts no spots. A saved list is the team’s draft: you see “saved, not sent” and never its names.',
    bothWarning: (n: number) => `${count(n)} ${n === 1 ? 'name appears' : 'names appear'} on both a team list and a family sign-up (matched by name only, not merged).`,
    showThem: 'Show them',
    hideThem: 'Hide them', // (not drawn)
    bothRow: (name: string, team: string, contact: string) => `${name}: on ${possessive(team)} list and in ${possessive(contact)} sign-up`, // (not drawn)
    onList: (team: string) => `On ${possessive(team)} list`,
    teamRowSub: (n: number, day: string) => `${people(n)}, ${day}`,
    window: {
      eyebrow: 'Team list', // (not drawn)
      /** The window's head: one joined band of figures (who is coming, the split, the bill), then the facts under it. */
      tileComing: 'People coming',
      tileChildren: 'Children',
      tileAdults: 'Adults',
      tileBilled: 'Billed',
      factSentBy: 'Sent by',
      factSentOn: 'Sent on',
      factPayment: 'Payment',
      factRemoved: 'List removed',
      paymentDue: (day: string) => `Due ${day}`,
      /** The two groups, each with how many are coming. */
      groupChildren: (n: number) => `Children, ${count(n)}`,
      groupAdults: (n: number) => `Adults, ${count(n)}`,
      meal: (q: string) => q,
      removeName: 'Remove a name',
      removeAsk: (name: string) => `Take ${name} off this team’s list?`, // (not drawn)
      removeBody: (): Array<[string, string]> => [
        ['Their spot', 'Opens up'],
        ['The name', 'Stays on their list, unticked, marked “Taken off by the club”'],
        ['Told', 'Their head coach and money people'],
      ], // (not drawn)
      removeGo: 'Take off the list', // (not drawn)
      removed: 'Taken off', // (not drawn)
      removedToast: 'Taken off the team’s list.', // (not drawn)
      noFoodNeeds: 'A team list doesn’t ask about food. Each person tells you their own needs.', // (not drawn; ruling 40)
      /** The fact's value: the day, and why that day. */
      removedOn: (day: string, cancelled: boolean) => `${day}, ${cancelled ? '30 days after the cancel' : '90 days after the event'}, with every sign-up`, // (not drawn)
    },
    teamCol: 'Team',
    /** The removal line names team lists too (/legal M5; ruling 63). (not drawn) */
    removeOnTeams: (day: string, cancelled: boolean) => `Sign-ups and team lists are removed on ${day}, ${cancelled ? '30 days after the cancel' : '90 days after the event'}. Export them before then if you need them.`,
  },

  /** The head coach's notice (ruling 35; /legal S12: who sent it and why, a reply reaches a person). */
  notice: {
    bellTitle: (club: string, event: string) => `${club} invited your team to ${event}`,
    bellBody: (team: string, day: string | null) => `Send ${possessive(team)} list from your schedule${day ? ` by ${day}` : ''}.`,
    remindTitle: (club: string, event: string) => `${club} is waiting for your team’s list for ${event}`, // (not drawn)
    subject: (event: string, team: string) => `${event}: send ${possessive(team)} list`,
    remindSubject: (event: string, team: string) => `Reminder: send ${possessive(team)} list for ${event}`, // (not drawn)
    greeting: 'Hello,',
    body: (club: string, event: string, when: string, where: string) => `${club} invited your team to ${event}, ${when}, at ${where}.`,
    howTo: (team: string, day: string | null) => `Tick who from ${team} is coming on your team’s schedule, then send the list${day ? ` by ${day}` : ''}. Any staff can build it; a head coach sends it.`,
    link: 'Open your schedule',
    because: (club: string, team: string) => `${club} sent this to you because you are a head coach of ${team}.`,
    /** /legal S12: said only when the reply reaches the club's public contact; with none, the house "won't reach anyone" line. */
    replyTell: (club: string) => `Reply to tell ${club} it isn’t right for you.`,
  },
} as const;

/** Why a team's list can't change now, or null while it's open (the window's notice and the server's refusal say the same). */
export const listShutWords = (shut: 'not_offered' | 'closed' | 'cancelled' | null, closesDay: string | null, club: string): string | null =>
  shut === 'cancelled' ? TEAM_SIGNUP_WORDS.list.cancelled : shut === 'not_offered' ? TEAM_SIGNUP_WORDS.list.notOffered(club)
    : shut === 'closed' ? TEAM_SIGNUP_WORDS.list.closed(closesDay, club) : null;

/** Who sends the list, for someone who can't: the one head coach by name, else "A head coach sends the list." */
export const listSenderWords = (headCoaches: readonly string[]): string =>
  headCoaches.length === 1 ? TEAM_SIGNUP_WORDS.list.sendsIt(headCoaches[0]) : TEAM_SIGNUP_WORDS.list.aHeadCoachSends;
