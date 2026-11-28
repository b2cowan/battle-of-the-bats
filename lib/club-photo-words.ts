/**
 * THE ONE HOME of the club-photo words that carry a version (Club Website Stage 3, P5; plan §10 "Stage 3 (drawing,
 * 2026-11-27)"). The question a family answers, the sender's tick and the club's no-team tick are fixed, versioned words:
 * every answer row stores `PHOTO_QUESTION_VERSION` and the exact sentence shown (`photo_answers.words_shown`), and every photo
 * stores the tick's version (`photos.sender_tick_version`, `photos.no_one_recognizable_version`).
 *
 * ⚠ Changing a sentence below is a NEW VERSION: move its version constant in the same commit
 *   (`tests/unit/club-photos-guard.test.ts` pins each sentence to its version). Words come from §10 and go through
 *   `/marketing` once; nothing here is AI-written.
 *
 * No `server-only` import: the family's form and the coach's send screen render these words. It holds no answers and reads
 * nothing (that is `lib/club-photo-answers.ts`, which no coach route imports).
 */

import { pluralize, possessive } from './utils';
import { formatEventDateRange, formatShortWeekdayDate, formatStoredDate } from './timezone';

/** The question's version. Stored with every answer. */
export const PHOTO_QUESTION_VERSION = '2026-11-27';
/** The sender's tick's version. Stored with every photo. */
export const PHOTO_SENDER_TICK_VERSION = '2026-11-27';
/** The club's no-team tick's version. Stored with every photo filed under no team. */
export const PHOTO_NO_ONE_RECOGNIZABLE_VERSION = '2026-11-27';

/** The fixed paragraph above the choices. */
export function photoQuestionBody(club: string): string {
  return `${club} may show photos that include your child, such as team, game and event photos, on its website and on its own `
    + 'social media pages. One Yes covers both, and anyone can see them. On the website a name is never shown with a photo, and '
    + 'photos are never used on posters, sponsor places, share images or downloads. '
    + `${club} looks after its own social media posts. Once a photo is public, copies other people save can’t be taken back.`;
}

/** Where the question is asked. A camp card joins with club events (build prompt start condition 5). */
export type PhotoQuestionDoor =
  | { kind: 'season'; child: string; season: string }
  | { kind: 'camp'; child: string; camp: string }
  /** The season's YEAR (2026), never its name: a name reads "for 2026 Season" (owner 2026-11-27, walk §586 Call 1). */
  | { kind: 'tryout'; team: string; year: number };

/** The question line. */
export function photoQuestionLine(door: PhotoQuestionDoor): string {
  switch (door.kind) {
    case 'season': return `Photos that include ${door.child}, for the ${door.season}`;
    case 'camp': return `Photos that include ${door.child}, at ${door.camp}`;
    case 'tryout': return `Photos that include this player, if they make the ${door.team} for ${door.year}`;
  }
}

/** The tryout card's extra line (/legal MUST-FIX 1): the answer never reaches the evaluators or the coaches. */
export const PHOTO_TRYOUT_NOTE = 'Your answer has no effect on whether this player makes the team. The coaches and evaluators never see it.';

// dot-join-ok: the ruled card heading (plan §10, drawing tab 2) — a quiet caption of two items, not a list of facts
export const PHOTO_CARD_HEADING = 'Photos · optional';
export const PHOTO_BLANK_COUNTS_AS_NO = 'A blank answer counts as No.';
export const photoChoiceYes = (club: string): string => `Yes, ${club} may show them`;
export const PHOTO_CHOICE_NO = 'No, please don’t';

/**
 * The exact sentence stored with an answer (`photo_answers.words_shown`): the question line, the body, the tryout note when
 * it applies. What a family saw, or what the club copied with "Copy the question" for a written answer.
 */
export function photoWordsShown(club: string, door: PhotoQuestionDoor): string {
  const parts = [photoQuestionLine(door), photoQuestionBody(club)];
  if (door.kind === 'tryout') parts.push(PHOTO_TRYOUT_NOTE);
  return parts.join('\n\n');
}

// ── The card's own lines (Session 3C; plan §10, drawing tabs 2–4). Not part of the stored sentence, so no version. ──────

/** Under the house league card: the blank rule, then where to change it (one child or several). */
export const photoSignupFoot = (children: number): string =>
  `${PHOTO_BLANK_COUNTS_AS_NO} ${children > 1 ? 'You can change any answer later from Your sign-up.' : 'You can change it later from Your sign-up.'}`;

/** Under the tryout card (R3): a rep family has no Your sign-up page, so the club records a change. */
export const photoTryoutFoot = (email: string): string =>
  `${PHOTO_BLANK_COUNTS_AS_NO} To change it later, email ${email} and the club will record the change.`;

/** Your sign-up's Photos block (P4: it stays changeable after the teams are made). */
export const PHOTO_YOUR_SIGNUP = {
  heading: 'Photos',
  // dot-join-ok: the drawn caption under a child's name (tab 4), two items: the answer and when
  answered: (answer: 'yes' | 'no', on: string): string => `${answer === 'yes' ? 'Yes' : 'No'} · you answered ${on}`,
  // dot-join-ok: the same two-item caption, for an answer the club recorded from a written one
  recorded: (answer: 'yes' | 'no', on: string): string => `${answer === 'yes' ? 'Yes' : 'No'} · recorded by the club on ${on}`,
  blank: 'No answer yet, so it counts as No',
  answer: 'Answer',
  window: 'You can change these any time this season.',
  pickOne: 'Choose Yes or No to save.',
  failed: 'Your answer wasn’t saved. Please try again.',
} as const;

/**
 * The saved line after a change on Your sign-up (plan §10, scoped by /legal's 3C build read MUST-FIX 3): a house league answer
 * covers that season's photos only — the same child's rep team photos follow the rep answer — so the line names the season.
 * "and the club has been told" was dropped (nothing tells the club until 3E's Photos screen).
 */
export function photoSavedLine(club: string, child: string, season: string, answer: 'yes' | 'no', email: string): string {
  if (answer === 'yes') return `Saved. For the ${season}, ${club} may show photos that include ${child}.`;
  return `Saved. For the ${season}, ${possessive(club)} website stops showing photos that include ${child} right away. `
    + `Posts ${club} already made on its own social media pages are the club’s to take down. To ask for one, email ${email}.`;
}

/** The coach's tick before a send. */
export const PHOTO_SENDER_TICK =
  'I took these or may send them. The players in them are from this team; anyone else is in the background, not the subject.';

/** The club's tick for a photo filed under no team (the banner's only source, F2 / MUST-FIX 5). */
export const PHOTO_NO_ONE_RECOGNIZABLE = 'Nobody in these photos can be recognized: no player, no other child, no adult.';

/** The coach's one line for every reason a chosen photo isn't showing. A coach never learns which reason. */
export const PHOTO_HELD_CHIP = 'Held';
export const PHOTO_HELD_LINE = 'Not on the site right now. The club is holding this photo.';

// ── The coach's send (Session 3D; drawing tab 5, the chips table, tab 9's take-off, tab 10's states) ──────────────────────

/** What a sender sees afterwards: one chip per photo, worked out on the server (`lib/club-photos-coach.ts`). */
export type CoachPhotoChip = 'awaiting' | 'kept' | 'on_site' | 'held' | 'taken_off' | 'passed' | 'removed';

export const COACH_PHOTO_CHIP_WORDS: Readonly<Record<CoachPhotoChip, string>> = {
  awaiting: 'Awaiting the club',
  kept: 'Kept',
  on_site: 'On the site',
  held: PHOTO_HELD_CHIP,
  taken_off: 'Taken off',
  passed: 'Passed on',
  removed: 'Removed',
};

/** The portal chip's tone each wears (`CoachChip`): the drawing's hold (amber), ok (green) and plain. */
export const COACH_PHOTO_CHIP_TONE: Readonly<Record<CoachPhotoChip, 'warn' | 'good' | 'quiet'>> = {
  awaiting: 'warn', kept: 'quiet', on_site: 'good', held: 'warn', taken_off: 'warn', passed: 'quiet', removed: 'quiet',
};

/** The send window's cap (tab 5: "Up to 20 at a time"): the window, its words and the server's refusal record share it. */
export const PHOTO_SEND_MAX = 20;
/** One photo per request, under the request limit with room for its envelope; the browser shrinks a photo before sending. */
export const PHOTO_SEND_MAX_BYTES = 9.5 * 1024 * 1024;
/** The "From" a send files under when it is no game or tournament; also the photo's stored label (name-free). */
export const PHOTO_NO_GAME = 'No game';

export type CoachPhotoEventKind = 'game' | 'tournament' | 'none';

/** An event's date as the coach's photo screens write it: "Wed, Nov 25" for a game, "Nov 14–15" for a tournament, "Nov 26"
 *  for a send under no game. Null when there is no date. */
export function photoEventDate(kind: CoachPhotoEventKind, on: string | null, endOn: string | null): string | null {
  if (!on) return null;
  if (kind === 'game') return formatShortWeekdayDate(on);
  if (kind === 'tournament') return formatEventDateRange(on, endOn, false);
  return formatStoredDate(on, { withYear: false });
}

const photos = (n: number) => pluralize(n, 'photo');

/** "today", "yesterday", "3 days ago", "3 weeks ago", else "on Nov 14" — how long ago a group was sent. */
export function sentAgo(daysAgo: number, dateLabel: string): string {
  if (daysAgo <= 0) return 'today';
  if (daysAgo === 1) return 'yesterday';
  if (daysAgo < 7) return `${daysAgo} days ago`;
  if (daysAgo < 35) return `${pluralize(Math.floor(daysAgo / 7), 'week')} ago`;
  return `on ${dateLabel}`;
}

export const COACH_PHOTO_WORDS = {
  // The team's Photos page
  pageTitle: 'Photos',
  sendButton: 'Send photos to the club',
  sendHint: (club: string) => `Sending publishes nothing. ${club} chooses what shows on its site.`,
  sentLabel: 'Sent to the club',
  clearFoot: 'Photos that aren’t on the site are cleared 12 months after they were sent or last shown.',
  empty: (club: string) => `Nothing sent yet. Photos you send go to ${club}, which chooses what shows on its site.`,
  sendingOff: 'Photos aren’t turned on for you. The head coach can turn on “Send photos to the club” from the Staff page.',
  loadFailed: 'Photos couldn’t load. Try again in a moment.',
  // A group's line
  groupSent: (n: number, ago: string) => `${photos(n)} sent ${ago}`,
  groupPassed: (n: number, date: string) => `${photos(n)}, passed on ${date}`,
  groupOpen: (n: number) => `${photos(n)}. Open it to see each one.`,
  // One photo's line, under its chip
  lineSent: (ago: string) => `Sent ${ago}`,
  lineKept: (clears: string) => `Kept by the club, not on the site yet. Clears ${clears}.`,
  lineOnTeamPage: 'On the team page',
  lineOnBanner: 'The club’s banner',
  lineHeld: PHOTO_HELD_LINE,
  lineTakenOff: (who: string) => `Taken off by ${who}. Waiting for the club to decide.`,
  linePassed: (date: string) => `Passed on ${date}`,
  lineRemoved: (date: string) => `Removed by the club on ${date}`,
  someone: 'a coach',
  // "Your team at a glance"
  glanceLabel: 'Photos',
  glanceFigure: (n: number) => (n === 0 ? 'None on the site' : `${n} on the site`),
  // A game's "On this event" row and a tournament record's header
  gameRowTitle: 'Photos',
  gameRowCaption: 'Send photos from this game to the club',
  tripButton: 'Send photos',
  tripButtonPhone: 'Send photos from this tournament',
  tripHintPhone: 'Opens straight into your phone’s photos, filed under this tournament.',
  // The send window
  windowEyebrow: 'Send to the club',
  windowTitle: (label: string | null) => (label ? `Photos from the ${label}` : 'Photos from your team'),
  addMore: '+ Add more photos',
  addHint: `Up to ${PHOTO_SEND_MAX} at a time. Location and camera details are taken out when they arrive.`,
  tooMany: `Only ${PHOTO_SEND_MAX} can go at a time. The rest weren’t added.`,
  remove: 'Remove',
  fromLabel: 'From',
  fromHint: 'Picked for you. Change it to another game, a tournament, or “No game”.',
  footHint: (club: string) => `Sending publishes nothing. ${club} chooses what shows.`,
  cancel: 'Cancel',
  send: (n: number) => `Send ${photos(n)}`,
  sending: (i: number, n: number) => `Sending ${i} of ${n}…`,
  sendingHint: 'Keep this screen open until it finishes.',
  partFailed: (ok: number, n: number) => {
    if (ok === 0) return n === 1 ? 'That photo didn’t send.' : `None of the ${n} photos sent.`;
    return `${ok} of ${photos(n)} sent. ${n - ok === 1 ? 'The other one didn’t send.' : `The other ${n - ok} didn’t send.`}`;
  },
  tryAgain: 'Try again',
  tryAgainHint: (failed: number, ok: number) => {
    if (ok === 0) return 'Nothing has reached the club yet.';
    const which = failed === 1 ? 'the one' : `the ${failed}`;
    return `Try again sends only ${which} that didn’t. The ${ok} that arrived ${ok === 1 ? 'is' : 'are'} already with the club.`;
  },
  full: (club: string) =>
    `${possessive(club)} photo storage is full (2,000 photos). Ask the club to clear some, then send these again. Your photos stay picked.`,
  unreadable: (name: string) => `${name} can’t be read, so it won’t be sent. Send it as a JPG, PNG, WebP or iPhone photo.`,
  video: 'Videos can’t be sent here.',
  tickRequired: 'Tick the box above to send.',
  closed: 'Photos can’t be sent to the club right now.',
  signedOut: 'You’re signed out. Sign in again, then send these.',
  takeOffGone: 'This photo is already off the site.',
  takeOffFailed: 'That didn’t go through. Try again.',
  sent: (n: number, club: string) => `${photos(n)} sent to ${club}. Nothing is public yet.`,
  // One photo's own screen and the take-off (tab 9)
  onTeamPageSince: (team: string, date: string) => `On the ${possessive(team)} page since ${date}.`,
  takeOff: 'Take it off the site',
  takeOffTitle: 'Take this photo off the site?',
  takeOffBody: (club: string) => `It comes off the team page now. ${club} decides what happens next; only the club can put it back.`,
  takeOffConfirm: 'Take it off',
  takenOffToast: 'Taken off the site. The club decides what happens next.',
  // The staff sheet's row (W2)
  grantSentence: (club: string) => `See the team’s photos and send new ones to ${club}. The club chooses what shows.`,
} as const;
