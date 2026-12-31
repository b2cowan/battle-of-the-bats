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

import { joinWithAnd, pluralize, possessive } from './utils';
import { formatEventDateRange, formatShortWeekdayDate, formatStoredDate } from './timezone';
import { dayAndClockWords } from './calendar-recipe';

/** The question's version. Stored with every answer. 2026-11-28: the tryout note says "while the team is being picked" (T1),
 *  and the roster question "Copy the question" sends joined the stored words (A7). 2026-12-02: "a name is never shown with a
 *  photo" became what FieldLogicHQ itself never adds, and the club's own words may name a player (owner ruling, /legal's words;
 *  an answer under 2026-11-28 is NOT a yes to a name beside the photo — the owner says production holds none). */
export const PHOTO_QUESTION_VERSION = '2026-12-02';
/** The sender's tick's version. Stored with every photo. */
export const PHOTO_SENDER_TICK_VERSION = '2026-11-27';
/** The club's no-team tick's version. Stored with every photo filed under no team. */
export const PHOTO_NO_ONE_RECOGNIZABLE_VERSION = '2026-11-27';

/** A written No's version (3F-2, 4b; /legal MUST-FIX 1, L1 A 2026-11-30). It is not a reply to the photo question, so the stored
 *  words are the sentence the club confirmed (the tick), with this version: Privacy 2026-12-01 §5 "the sentence the club confirmed". */
export const PHOTO_WRITTEN_NO_VERSION = 'written-no 2026-11-30';
/** The written No's tick, stored as the words of each answer row it writes. */
export function photoWrittenNoTick(first: string): string {
  return `I have it in writing from ${possessive(first)} parent or legal guardian that the club should not show photos that include ${first}, and the club keeps it.`;
}

/** The fixed paragraph above the choices. */
export function photoQuestionBody(club: string): string {
  return `${club} may show photos that include your child, such as team, game and event photos, on its website and on its own `
    + 'social media pages. One Yes covers both, and anyone can see them. FieldLogicHQ never adds a name to a photo’s description '
    + 'or file name, and photos are never used on posters, sponsor places, share images or downloads. '
    + `What ${club} writes beside a photo, such as in a news post, is its own, and it may name a player. `
    + `${club} looks after its own social media posts and its own words. Once a photo or a name is public, copies other people `
    + 'save can’t be taken back.';
}

/** Where the question is asked. A camp card joins with club events (build prompt start condition 5). */
export type PhotoQuestionDoor =
  | { kind: 'season'; child: string; season: string }
  | { kind: 'camp'; child: string; camp: string }
  /** The season's YEAR (2026), never its name: a name reads "for 2026 Season" (owner 2026-11-27, walk §586 Call 1). */
  | { kind: 'tryout'; team: string; year: number }
  /** A player already on the roster: the question the club copies for a written answer ("Copy the question", A7). The tryout
   *  line ("if they make the …") isn't true once they have. */
  | { kind: 'roster'; team: string; year: number };

/** The question line. */
export function photoQuestionLine(door: PhotoQuestionDoor): string {
  switch (door.kind) {
    case 'season': return `Photos that include ${door.child}, for the ${door.season}`;
    case 'camp': return `Photos that include ${door.child}, at ${door.camp}`;
    case 'tryout': return `Photos that include this player, if they make the ${door.team} for ${door.year}`;
    case 'roster': return `Photos that include your child, on the ${door.team} for ${door.year}`;
  }
}

/** The tryout card's extra line (/legal MUST-FIX 1): the answer never reaches the evaluators or the coaches. */
export const PHOTO_TRYOUT_NOTE =
  'Your answer has no effect on whether this player makes the team. The coaches and evaluators never see it while the team is being picked.';

/** The roster question's own paragraph (/legal §12 MUST-FIX 3, A7): a written reply must be as free as the family's own card,
 *  where a blank counts as No. */
export const photoRosterOptional = (club: string): string =>
  'This is optional. If you don’t reply, or you reply No, photos that include your child won’t be shown. It makes no '
  + `difference to your child’s place on the team. You can change your answer any time by writing to ${club}.`;
/** The roster question's last line: what a written reply needs to say. */
export const PHOTO_ROSTER_REPLY = 'Please reply Yes or No, with your name and your child’s name.';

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
  // The roster question's stored words are exactly what "Copy the question" puts on the clipboard.
  if (door.kind === 'roster') parts.push(photoRosterOptional(club), PHOTO_ROSTER_REPLY);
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
  /** A camp's (Board Ready Stage 7, owner 2026-12-30): for as long as the link works. */
  windowCamp: 'You can change these until 30 days after the camp. After that, write to the club.',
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

/** The same after a camp's change (owner 2026-12-30). A camp child is in no website photo's record, so it promises only what a No does:
 *  the club's record says No, and a picture already up is asked about by email. */
export function campPhotoSavedLine(club: string, child: string, camp: string, answer: 'yes' | 'no', email: string): string {
  if (answer === 'yes') return `Saved. ${club} may show photos from ${camp} that include ${child}.`;
  return `Saved. ${possessive(club)} record for this camp now says No for ${child}. To ask for a photo that’s already up to come down, email ${email}.`;
}

/** The camp sign-up window's photo line, and its "record a written answer" window (owner 2026-12-30, questions 1 to 3). The rest of that
 *  window's words are the rep teams' (`CLUB_PHOTO_WORDS`). */
export const CAMP_PHOTO_WORDS = {
  label: 'Photos',
  yes: 'Yes', no: 'No', none: 'No answer',
  noneNote: 'Counts as No.',
  byFamily: (on: string) => `The family answered ${on}`,
  byClub: (who: string, on: string) => `Recorded by ${who} ${on}`,
  record: 'Record an answer', change: 'Record a change',
  // dot-join-ok: the shipped record window's two-item subtitle: the child, then the camp
  sub: (child: string, camp: string) => `${child} · ${camp}`,
  answerFor: 'Their answer for this camp',
  onFile: 'On file for this camp',
  yesNeedsAdmin: 'Only an owner or admin can record a Yes.',
  tickSmall: 'It’s recorded with your name and today’s date. “No photos” shows on the instructor’s list unless the answer is Yes.',
  recorded: (first: string, answer: 'yes' | 'no') => `Recorded. ${possessive(first)} photo answer is ${answer === 'yes' ? 'Yes' : 'No'}.`,
  cleared: 'This child’s answers were removed, so nothing can be recorded.',
} as const;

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
/** The long side the club keeps: one large web size, banner-wide on a large screen. The server stores at it (`PHOTO_BOX`)
 *  and the browser draws to it before sending (lib/club-photo-send.ts). */
export const PHOTO_EDGE = 2560;
/** The "From" a send files under when it is no game or tournament; also the photo's stored label (name-free). */
export const PHOTO_NO_GAME = 'No game';

export type CoachPhotoEventKind = 'game' | 'tournament' | 'none';

/** An event's date as the coach's photo screens write it: "Wed, Nov 25" for a game, "Nov 14–15" for a tournament, "Nov 26"
 *  for a send under no game. Null when there is no date. */
export function photoEventDate(kind: CoachPhotoEventKind, on: string | null, endOn: string | null, timeZone?: string): string | null {
  if (!on) return null;
  if (kind === 'game') return formatShortWeekdayDate(on);
  if (kind === 'tournament') return formatEventDateRange(on, endOn, false);
  return formatStoredDate(on, { withYear: false, timeZone });
}

/** One choice of where a send is filed ("From"): a game, a tournament, or no game. */
export interface PhotoFromOption {
  /** "game:{id}" | "trip:{tournament team id}" | "none" */
  value: string;
  kind: CoachPhotoEventKind;
  /** Name-free label stored on the photo ("Whitecliff game", "Fall Classic"). */
  label: string;
  /** The opponent, for the choice's title ("vs Whitecliff"); null for a tournament. */
  opponent: string | null;
  on: string | null;
  endOn: string | null;
  /** A game's start (an instant): the time is what tells two games of one day apart. Null otherwise. */
  at: string | null;
}

export const PHOTO_NO_GAME_OPTION: PhotoFromOption = {
  value: 'none', kind: 'none', label: PHOTO_NO_GAME, opponent: null, on: null, endOn: null, at: null,
};

/** More games and tournaments than this and the From list carries a search box. */
export const PHOTO_FROM_SEARCH_OVER = 8;

/** The From row and its list, the same in the coach's send and the club's upload (owner 2026-11-29). */
export const PHOTO_FROM_WORDS = {
  label: 'From',
  change: 'Change',
  listTitle: 'Where are these from?',
  search: 'Search opponent or tournament',
  noMatch: (q: string) => `Nothing matches “${q}”.`,
  picked: 'Picked',
  pickedForYou: 'Picked for you.',
  noEvents: 'No games or tournaments yet this season.',
  noGameLine: 'A practice, a team event or anything else',
  tryAgain: 'Try again',
} as const;

/** A From choice's first line: "vs Whitecliff" / "Fall Classic" / "No game". */
export function fromTitle(o: PhotoFromOption): string {
  if (o.kind === 'none') return PHOTO_NO_GAME;
  return o.kind === 'game' && o.opponent ? `vs ${o.opponent}` : o.label;
}

/** The day a choice stands on in the list (a tournament's last), or '' with no date: the list's order and its months. */
export const fromDay = (o: PhotoFromOption): string => (o.kind === 'tournament' ? o.endOn ?? o.on : o.on) ?? '';

/** A From choice's second line: "Wed, Nov 25, 6:30 p.m." / "Tournament, Nov 14–15" / what "No game" is for. */
export function fromLine(o: PhotoFromOption, timeZone?: string): string {
  if (o.kind === 'none') return PHOTO_FROM_WORDS.noGameLine;
  if (o.kind === 'game' && o.at) return dayAndClockWords(o.at, timeZone);
  const date = photoEventDate(o.kind, o.on, o.endOn, timeZone);
  if (o.kind === 'tournament') return date ? `Tournament, ${date}` : 'Tournament';
  return date ?? '';
}

/** A photo on the site, named by its place: "The banner" or "U13 Ospreys team photo" (the club's screens, our staff's door
 *  and the club's Story say it one way). */
export const placedPhotoName = (place: 'team_page' | 'banner' | 'news', team: string | null): string =>
  (place === 'banner' ? 'The banner'
    // Stage 4 (mig 585): a photo that shows only in News posts (our staff's door names it this way; new, /marketing).
    : place === 'news' ? (team ? `${team} photo in a News post` : 'A photo in a News post')
    : `${team ?? 'Team'} team photo`);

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
  emptyHeadline: 'No photos sent yet',
  emptyBody: (club: string) => `Photos you send go to ${club}, which chooses what shows on its site.`,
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
  // Stage 4 (r2): a photo in a News post that is up (new, /marketing).
  lineInPost: 'In a News post',
  lineOnTeamPageAndPost: 'On the team page and in a News post',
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
  fromBack: 'Your photos',
  fromLoading: 'Loading your games…',
  fromFailed: 'Your games couldn’t load. Send now and these go under No game.',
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
  /** A coach's take-off reaches the team page and every News post (mig 585): said where true (Session 4B carry-in 4). */
  takeOffBody: (club: string, where: { page: boolean; post: boolean }) =>
    `${where.page && where.post ? 'It comes off the team page and out of every News post now.'
      : where.post ? 'It comes out of every News post now.' : 'It comes off the team page now.'} ${club} decides what happens next; only the club can put it back.`,
  takeOffConfirm: 'Take it off',
  takenOffToast: 'Taken off the site. The club decides what happens next.',
  // The staff sheet's row (W2)
  grantSentence: (club: string) => `See the team’s photos and send new ones to ${club}. The club chooses what shows.`,
} as const;

// ── The club's side (Session 3E; the Stage 3 drawing's tabs 3, 6, 7, 9, 10 and the 3E drawing, ruled 2026-11-28) ─────────
// Dates arrive already written ("Nov 27", "Feb 25, 2027") by the project's date helpers; no clock time is shown anywhere.

/** How an answer on file came (A1, A4): only what the record backs. */
export type ClubAnswerHow =
  | { kind: 'tryout_form' }
  | { kind: 'recorded'; by: string }
  | { kind: 'changed'; by: string }
  /** No answer on file: the three lines the record can back (A4). */
  | { kind: 'left_blank' } | { kind: 'no_tryout' } | { kind: 'call_up' };

export function clubAnswerHowText(how: ClubAnswerHow): string {
  switch (how.kind) {
    case 'tryout_form': return 'Tryout form';
    case 'recorded': return `Recorded by ${how.by}`;
    case 'changed': return `Changed by ${how.by}`;
    case 'left_blank': return 'No answer from the tryout';
    case 'no_tryout': return 'No tryout this season';
    case 'call_up': return 'Call-up';
  }
}

/** A club photo's state as the club's On the site list names it: every photo the club holds that isn't waiting. */
export type ClubPhotoChip = 'on_site' | 'held' | 'kept' | 'passed';
export const CLUB_PHOTO_CHIP_WORDS: Readonly<Record<ClubPhotoChip, string>> = {
  on_site: 'On the site', held: 'Held', kept: 'Kept', passed: 'Passed on',
};

/** The four labels (W3). */
export const PHOTO_LABEL_WORDS = {
  team_photo: 'A team photo', win: 'A win', tournament_trip: 'A tournament trip', club_event: 'A club event',
} as const;
export type PhotoLabel = keyof typeof PHOTO_LABEL_WORDS;
export const isPhotoLabel = (v: unknown): v is PhotoLabel => typeof v === 'string' && Object.hasOwn(PHOTO_LABEL_WORDS, v);

const players = (n: number) => pluralize(n, 'player');
const count = (n: number) => n.toLocaleString('en-CA');

/** Where a club's take-down takes a photo from: its live page place (or none) and how many News posts it is live in. */
export interface PhotoDownFrom { page: 'team_page' | 'banner' | null; team: string | null; posts: number }
/** "It comes off the U13 Ospreys’ page and out of every News post" — said where true (Session 4B carry-in 4). */
const downFrom = (w: PhotoDownFrom): string => {
  const page = w.page === 'banner' ? 'your home page' : w.page === 'team_page' ? `the ${possessive(w.team ?? 'team')} page` : null;
  if (page && w.posts) return `It comes off ${page} and out of every News post`;
  return page ? `It comes off ${page}` : 'It comes out of every News post';
};

export const CLUB_PHOTO_WORDS = {
  // The view switch (the page's own tabs are named in lib/admin-kit-nav.ts)
  photosTab: 'Photos',
  photosLoading: 'Loading photos…',
  answersLoading: 'Loading answers…',
  viewToLook: 'To look at',
  viewAnswers: 'Answers',
  viewOnSite: 'On the site',
  uploadButton: 'Upload photos',
  loadFailed: 'Photos couldn’t load. Try again in a moment.',
  failed: 'That didn’t go through. Try again.',
  gone: 'Someone else has just dealt with this photo.',

  // To look at
  lede: 'Nothing shows on your site until you choose it, and a photo shows only while everyone in it has said yes.',
  /** The storage count, a quiet line under the list; at the limit the `full` callout says it instead. */
  keptCount: (kept: number, limit: number) => `${count(kept)} of ${count(limit)} photos kept.`,
  refused: (n: number) =>
    `Coaches tried to send ${photos(n)} while your photo storage was full. Delete some under On the site so they can send again.`,
  full: (limit: number) =>
    `${count(limit)} of ${count(limit)} photos kept. New photos can’t come in until some are removed. Photos showing on your site are never removed.`,
  fullHint: 'Photos you passed on can be deleted from On the site.',
  noEmail: 'Photos can’t show on your site yet. Add an email for families’ questions in the site editor’s About us, so a parent can ask for a photo to come down.',
  emptyTitle: 'No photos yet.',
  emptyBody: 'Your rep coaches can send photos from their team in the Coaches Portal, or you can upload your own. Nothing shows on your site until you choose it.',
  nothingWaiting: 'Nothing to look at. New photos from your coaches show here, oldest first.',
  bandCoachOff: 'Taken off the site by a coach',
  bandStaffOff: 'Taken off the site by FieldLogicHQ',
  bandNoTeam: 'No team',
  teamPhotoOf: (team: string) => `${team} team photo`,
  coachOffLine: (who: string, date: string) => `Taken off by ${who} on ${date}. Needs your decision.`,
  // dot-join-ok: the drawn two-item caption (3E tab 4): the date, then why
  staffOffLine: (date: string) => `${date} · At a parent’s request`,
  groupSent: (who: string | null, ago: string) => (who ? `Sent by ${who} ${ago}` : `Sent ${ago}`),
  groupNoAnswer: (n: number) => `${players(n)} ${n === 1 ? 'has' : 'have'} no answer on file`,
  noGameTitle: (date: string) => `No game, ${date}`,
  gameTitle: (label: string, date: string) => `${label}, ${date}`,

  // Our staff's notice (Q6e): names the photo and the date, never the parent or a child.
  staffNoticeLead: (photo: string) => `A parent or guardian asked FieldLogicHQ to take ${photo} off your website.`,
  staffNoticeBody: (by: string) =>
    ` Take it down under On the site. If it’s still on your site after ${by}, FieldLogicHQ will take it off. This covers your website only; posts on your own social media pages are yours to take down.`,
  staffNoticeMistake: 'If you think this is a mistake, contact FieldLogicHQ support.',
  noticeTeamPhoto: (team: string) => `the ${possessive(team)} team photo`,
  noticeBanner: 'your banner',
  // Stage 4 (Session 4B carry-in 4): a photo up only in News posts (new, /marketing).
  noticeNewsPhoto: (team: string | null) => (team ? `the ${team} photo in your News posts` : 'a photo in your News posts'),
  chooseAgainLeft: 'It can’t go back on the site, because a player counted in it is no longer on the roster. You can delete it.',

  // Look at these
  lookSub: (n: number, of: number, who: string | null, ago: string) =>
    who ? `Photo ${n} of ${of}, sent by ${who} ${ago}` : `Photo ${n} of ${of}, sent ${ago}`,
  lookSize: (w: number, h: number, clears: string) => `${w} × ${h} pixels. Clears ${clears} unless it’s on the site.`,
  passAll: (n: number) => `Pass on all ${n} from this game`,
  passAllTrip: (n: number) => `Pass on all ${n} from this tournament`,
  passAllDay: (n: number) => `Pass on all ${n} from this day`,
  whoLabel: 'Who is in it',
  whoHint: 'Everyone on the team counts until you untick a player who isn’t in this photo.',
  whoNoAnswer: 'No answer on file',
  whoSaidNo: 'Said no',
  whoMore: (n: number) => `${n} more, all yes`,
  whoLoading: 'Loading the roster…',
  whoNobody: 'Nobody is on this team’s roster for the season yet. Leave this photo here and choose it once players are added.',
  /** Said in the pick's warning; on a phone, where the warning isn't shown, under the list. */
  whoKept: 'Your name and the time are kept with each untick.',
  holdNoAnswer: (name: string) => `${name} has no answer on file`,
  holdSaidNo: (name: string) => `${name} said no`,
  holdCountSaidNo: (n: number) => `${players(n)} said no`,
  holdsListedFirst: 'They’re listed first.',
  /** On every "No answer on file" row, for someone who may record one (owner 2026-11-30: each player, not the first). */
  rowRecord: 'Record answer',
  /** The same row on a photo from a season that has rolled over, where only a No can be recorded. */
  rowRecordNo: 'Record a No',
  /** The row button's spoken name: the rows' buttons read alike, so each says whose it is. */
  rowRecordFor: (act: string, name: string) => `${act} for ${name}`,
  /** Beside the pick's "Photos couldn't load": reads the roster again without closing the window. */
  tryAgain: 'Try again',
  noTeamLine: 'Nobody in this photo can be recognized, so it follows no team’s answers.',
  whereLabel: 'Where it shows',
  keepForLater: 'Keep it for later',
  /** F3 (tab 6 k5): a team photo's place, offered once everyone ticked has said yes. */
  teamPhotoChoice: (team: string) => `The ${possessive(team)} team photo`,
  teamPhotoReplaces: 'Replaces the team photo there now, which goes back to Kept',
  teamPhotoWaits: 'It can go on the team page once everyone in it has said yes.',
  // dot-join-ok: a field label and "optional", two items, as the 3E drawing writes it
  labelLabel: 'Label · optional',
  passOne: 'Pass on this one',
  back: 'Back',
  choose: 'Choose this photo',
  choosePhone: 'Choose',
  chosenToast: 'Kept for later. It shows nowhere yet.',
  chosenPlacedToast: 'Chosen for the team page.',
  /** An answer changed between the window's read and the choice: kept, never placed. */
  chosenHeldToast: 'Kept for later. An answer changed, so it can’t go on the team page yet.',
  passedToast: 'Passed on.',
  passedAllToast: (n: number) => `Passed on ${photos(n)}.`,

  // Answers
  teamPill: 'Team',
  teamAllAnswered: 'All answered',
  teamNoAnswer: (n: number) => `${n} with no answer`,
  copyQuestion: 'Copy the question',
  copied: 'Copied. Paste it into your email or letter to the family.',
  copyFailed: 'It couldn’t be copied. Try again, or use another browser or device.',
  season: (year: number) => `${year} season`,
  teamSeason: (team: string, year: number) => `${team}, ${year} season`,
  rosterCount: (n: number, callUps: number) =>
    callUps > 0 ? `${players(n)} and ${pluralize(callUps, 'call-up')}` : players(n),
  noRoster: 'No players on the roster yet',
  bandNone: 'No answer on file',
  bandNo: 'No',
  bandYes: 'Yes',
  more: (n: number, band: string) => `and ${n} more with ${band}`,
  rosterOnly: 'Only players on the roster. Someone who has only applied to a tryout is never listed.',
  rowHint: 'A row opens that player: Record a written answer when there is none, Record a change when there is one.',
  newSeason: (year: number) =>
    `${year} season: no photo answers yet. Answers come in with this season’s tryouts and the ones you record. Until then, photos filed under this season can’t show.`,
  noTeams: 'No rep team has a season yet, so there are no answers to show.',
  // dot-join-ok: the drawn two-item caption (A1): the date, then how it came
  rowCaption: (date: string, how: string) => `${date} · ${how}`,
  colPlayer: 'Player',
  colHow: 'How it came',
  colDate: 'Date',

  // Record a written answer / Record a change (owners and admins)
  recordTitle: 'Record a written answer',
  changeTitle: 'Record a change',
  // dot-join-ok: the drawn two-item window subtitle (3E tab 3): the player, then the team
  recordSub: (player: string, team: string) => `${player} · ${team}`,
  noAnswerCallout: (first: string) => `No answer on file, so photos with ${first} in them can’t show.`,
  recordUse: 'Use this only for an answer a parent or guardian gave the club in writing, to the club’s photo question in its own words.',
  changeUse: (first: string) => `Use this when ${possessive(first)} parent or guardian writes to the club to change their answer.`,
  answerFor: (year: number) => `Their answer for the ${year} season`,
  onFileFor: (year: number) => `On file for the ${year} season`,
  newAnswer: 'Their new answer',
  yesLine: (club: string, first: string) => `Yes, ${club} may show photos that include ${first}`,
  noLine: 'No',
  whoGave: 'Who gave it',
  whoGavePlaceholder: 'Their name',
  whoGaveHint: 'The parent or guardian’s name, as it is on the paper or email.',
  // dot-join-ok: a field label and "optional", two items, as the 3E drawing writes it
  email: 'Their email · optional',
  emailHint: 'If they wrote by email. Leave it blank for a paper answer.',
  emailBad: 'That email doesn’t look right. Check it, or leave it blank.',
  dateLabel: 'The date they gave it',
  dateBad: 'Pick a date that isn’t in the future.',
  recordTick: (first: string) =>
    `I have this answer in writing from ${possessive(first)} parent or legal guardian, in reply to the club’s photo question, and the club keeps it.`,
  recordTickSmall: (first: string) => `It’s recorded with your name and today’s date. A No takes ${possessive(first)} photos off the site at once.`,
  changeTick: (first: string) =>
    `I have this change in writing from ${possessive(first)} parent or legal guardian, in reply to the club’s photo question, and the club keeps it.`,
  changeTickSmall: (who: string, first: string) =>
    `It shows as “Changed by ${who} at the family’s written request”. A No takes ${possessive(first)} photos off the site at once. Photos a No held back come back only when you choose them again.`,
  /** The foot's "what's missing" line (A6): the parts still to do, in order, as one sentence. Never the tick, whose box
   *  sits right above the foot (owner, 2026-12-01). */
  missing: (parts: readonly string[]) => {
    if (parts.length === 0) return '';
    const text = joinWithAnd(parts);
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
  },
  missingAnswer: 'pick Yes or No',
  missingName: 'add their name',
  cancel: 'Cancel',
  record: 'Record answer',
  recordChange: 'Record the change',
  recordedYes: (first: string, year: number) => `Recorded. ${possessive(first)} answer is Yes for the ${year} season.`,
  recordedNo: (first: string) => `Recorded. Photos with ${first} in them came off your site.`,
  recordedNoNone: (first: string, year: number) => `Recorded. ${possessive(first)} answer is No for the ${year} season.`,
  // The read-only window (the News and Photos holder: no form, no parent's name or email)
  // dot-join-ok: the drawn two-item window subtitle (3E tab 3): the team, then the season
  holderSub: (team: string, year: number) => `${team} · ${year} season`,
  onFileNow: 'On file now',
  earlier: 'Earlier',
  holderHint: (first: string) => `Owners and admins record answers and changes. To change ${possessive(first)} answer, ask one of them.`,
  close: 'Close',
  historyRecorded: (who: string) => `Recorded by ${who} from a written answer`,
  historyChanged: (who: string) => `Changed by ${who} at the family’s written request`,
  historyFrom: (name: string, email: string | null) => (email ? `From ${name}, ${email}` : `From ${name}, on paper`),

  // A written No for a player not on the list (3F-2, 4b; the 3F-2 drawing's tabs 2–3, ruled 2026-11-30)
  writtenNoDoor: 'Record a written No for a player not listed here',
  writtenNoDoorLine: 'A player who has left a team, or who played in an earlier season',
  writtenNoTitle: 'Record a written No',
  writtenNoSub: 'For a player who has left a team, or who played in an earlier season',
  writtenNoBack: 'Find a player',
  writtenNoSearch: 'Search players',
  // 4h (the 4h drawing's tab 3, ruled 2026-11-30 N1): the search also finds a child a photo still counts after their roster
  // place was removed, so the hint stops saying they won't appear, and the no-match line says why one in no photo isn't listed.
  writtenNoEmpty: 'Type a name. Search covers your rep team rosters from every season, and anyone a photo still counts after they were removed from a roster.',
  writtenNoNoMatch: 'No player by that name. Check the spelling, or try the family name. A player removed from a roster who is in no photo isn’t listed: nothing is held back, so there is nothing to record.',
  writtenNoLoading: 'Loading the players…',
  writtenNoFound: (n: number) => players(n),
  /** 'left' = still on the roster, marked as left; 'removed' = no place left, a photo still counts them there (4h). */
  writtenNoSeasonLine: (team: string, year: number, mark: 'left' | 'removed' | null) =>
    `${team}, ${year} season${mark === 'left' ? ' (left the team)' : mark === 'removed' ? ' (removed from the roster)' : ''}`,
  writtenNoMoreSeasons: (n: number) => `and ${n} more`,
  writtenNoPlayer: 'Player',
  /** n counts roster places (a team's season), so one team over two seasons is two. */
  writtenNoTeams: (n: number, club: string) => `On ${pluralize(n, 'roster')} with ${club}`,
  /** 4h: the player's line for a child with no roster place left ("On 0 rosters" would be the alternative). */
  writtenNoRemovedFrom: (team: string) => `Removed from the ${team} roster`,
  writtenNoRemovedNoAnswer: 'Removed from the roster, so no answer on file',
  change: 'Change',
  writtenNoCovers: 'What this No covers',
  writtenNoPhotos: (n: number, onSite: number) => (n === 0
    ? 'In no photos'
    : onSite === 0
      ? `In ${photos(n)}, not on your site`
      : `In ${photos(n)}, ${onSite === n && n === 1 ? 'on your site' : `${onSite} of them on your site`}`),
  writtenNoStays: (n: number, date: string) => (n === 1
    ? `It stays in Photos until ${date}, unless you delete it.`
    : `They stay in Photos until ${date} at the latest, unless you delete them.`),
  writtenNoOnFile: (answer: 'yes' | 'no' | null, from: string | null) =>
    answer === null ? 'No answer on file' : `${answer === 'yes' ? 'Yes' : 'No'} on file, from ${from ?? 'a written answer'}`,
  writtenNoFromTryout: 'the tryout form',
  writtenNoFromWritten: 'a written answer',
  writtenNoCallout: (first: string) => `Photos with ${first} in them come off your site at once, and they never go back up by themselves.`,
  writtenNoCalloutSmall: 'A new season starts with no answer, as every season does.',
  writtenNoUse: 'Use this only for a request a parent or guardian made to the club in writing.',
  writtenNoEmailHint: 'If they wrote by email. Leave it blank for a paper request.',
  writtenNoTickSmall: 'It’s recorded, with your name and today’s date, on each team and season above that isn’t already No.',
  /** 4h (/legal MUST-FIX): a child with no roster place — the No goes on the child's own record, never a season's answer. */
  writtenNoTickSmallChild: (first: string) =>
    `It’s recorded on ${possessive(first)} own record, with your name and today’s date. It covers the photos listed above and doesn’t count as an answer for any later season.`,
  /** 4h (/review): a child with roster places AND photos from a roster they were removed from — the No goes on both. */
  writtenNoTickSmallBoth: (first: string) =>
    `It’s recorded, with your name and today’s date, on each team and season above that isn’t already No, and on ${possessive(first)} own record for the photos from a roster ${first} was removed from. That part doesn’t count as an answer for any later season.`,
  writtenNoRecord: 'Record the No',
  writtenNoDone: (n: number, first: string) => (n === 0
    ? `Recorded. ${possessive(first)} answer is No on each team and season listed.`
    : `Recorded. ${photos(n)} with ${first} in ${n === 1 ? 'it' : 'them'} came off your site. Posts on your own social media pages are yours to take down.`),
  writtenNoAllNo: 'A Yes is given for one team and season, by the family or on that team’s Answers.',
  /** 4h: opened again on a child with no roster place (there is no team to give a Yes on). */
  writtenNoAllNoChild: (first: string) =>
    `It covers the photos that still count ${first}. If ${first} joins a team again, that season starts with no answer, as every season does.`,

  // On the site
  onSiteEmpty: 'No photos kept yet. Photos you choose, and the ones you pass on, are listed here.',
  rowHintOnSite: 'A row opens the photo.',
  onTeamPageSince: (date: string) => `On the team page since ${date}`,
  bannerSince: (date: string) => `Your banner since ${date}`,
  // Stage 4 (Session 4B carry-in 1): a photo whose only place on the site is a News post (new, /marketing).
  inPostSince: (date: string) => `In a News post since ${date}`,
  keptLine: (clears: string) => `Kept, not on the site. Clears ${clears}.`,
  passedLine: (clears: string) => `Passed on. Clears ${clears}.`,
  heldAnswerLine: (name: string, clears: string) => `${possessive(name)} answer changed. Clears ${clears}.`,
  /** Placed but not showing: a row says only that; the window names who holds it, or the one other thing the club can check. */
  heldRowLine: 'Not showing on your site right now.',
  heldNoReason: 'Not showing on your site right now. Check that your site is Online and About us has an email for families’ questions.',
  /** A team photo with every player unticked: the database never shows or places it (3B), so no door offers to. */
  holdNobody: 'Nobody is counted in this photo, so it can’t go on your site.',
  heldCoachLine: (who: string, clears: string) => `Taken off by ${who}. Clears ${clears}.`,
  heldStaffLine: (clears: string) => `Taken off by FieldLogicHQ. Clears ${clears}.`,
  teamPhotoTitle: 'Team photo',
  withdrawn: (name: string, date: string) => `${possessive(name)} answer changed to No on ${date}.`,
  withdrawnBody: (n: number, first: string) =>
    ` ${photos(n)} with ${first} in ${n === 1 ? 'it' : 'them'} came off your site at once. If you posted photos that include ${first} on your own social media pages, those are yours to take down.`,
  withdrawnSmall: 'Photos held back for this reason clear 90 days later. If the answer changes back first, they come back only when you choose them again.',

  // A photo's own window
  photoTitle: (label: string) => `${label} photo`,
  /** The heading until the photo's details arrive, or when they can't. */
  photoTitleBare: 'Photo',
  photoLoading: 'Loading the photo…',
  photoSub: (team: string | null, who: string | null, date: string) => {
    const sent = who ? `sent by ${who} on ${date}` : `added on ${date}`;
    return team ? `${team}, ${sent}` : `${sent.charAt(0).toUpperCase()}${sent.slice(1)}`;
  },
  offSince: (date: string, why: string) =>
    `Off the site since ${date}: ${why}. It comes back only if you choose it again. If you posted it on your own social media pages, that post is yours to take down.`,
  whyAnswer: (name: string) => `${possessive(name)} answer changed`,
  whyTakenDown: 'the club took it down',
  whyAnAnswer: 'an answer changed',
  /* Another photo took its place (mig 579; walk §601 call 1, ruled 1A, the banner the same day): said as that, with no
     social media line. Two keep the line: one a parent asked about (the told sentence), and one a player counted in it has
     since said No to (offSince; ruled the same day). */
  whyReplaced: (banner: boolean) => `it was replaced by another ${banner ? 'banner' : 'team'} photo`,
  offReplaced: (date: string, why: string) => `Off the site since ${date}: ${why}. It comes back only if you choose it again.`,
  /* A photo our staff told the club about never goes back by the club's hand (owner 2026-11-28): no line offers it. */
  offSinceTold: (date: string, why: string) =>
    `Off the site since ${date}: ${why}. It can’t go back on the site, because a parent or guardian asked for it to come down. If you posted it on your own social media pages, that post is yours to take down.`,
  coachOffTold: (who: string, date: string) =>
    `Taken off by ${who} on ${date}. It isn’t on the site, and it can’t go back because a parent or guardian asked for it to come down. Keep it in Photos or delete it.`,
  takeDownToldBody: (w: PhotoDownFrom) =>
    `${downFrom(w)} at once and stays in Photos. It can’t go back on the site, because a parent or guardian asked for it to come down. It clears 12 months later.`,
  coachOffWindow: (who: string, date: string) =>
    `Taken off by ${who} on ${date}. It isn’t on the site. Choose it again to put it back, keep it in Photos, or delete it.`,
  staffOffWindow: (date: string, urgent: boolean, canKeep: boolean) =>
    `Taken off by FieldLogicHQ on ${date}, at a parent’s request${urgent ? ', because we were told a child’s safety was at risk' : ''}. It can’t go back on the site. ${canKeep ? 'Keep it or delete it; it’s' : 'It’s'} deleted 90 days after it was taken off. If you think this was a mistake, contact FieldLogicHQ support.`,
  clears: (date: string) => `Clears ${date}.`,
  chooseAgain: 'Choose it again',
  putOnTeamPage: 'Put it on the team page',
  placedToast: 'Set as the team photo.',
  placeLeft: 'It can’t go on the site, because a player counted in it is no longer on the roster. You can delete it.',
  keepIt: 'Keep it in Photos',
  takeDown: 'Take it down',
  deletePhoto: 'Delete this photo',

  // Who holds a chosen photo back, and the untick after the pick (3F-2, 4c; the 3F-2 drawing's tabs 4–5, ruled 2026-11-30)
  holdingLabel: 'Holding it back',
  holdWhySaidNo: 'Said no',
  holdWhyNoAnswer: 'No answer on file',
  holdWhyGone: 'No longer on the roster',
  // dot-join-ok: the drawn two-item caption (3F-2 tab 4): the reason, then that the player has left the team
  holdWhyAndLeft: (reason: string) => `${reason} · Left the team`,
  // dot-join-ok: the drawn two-item caption (4h tab 3): said no, and the player's roster place was removed
  holdWhyAndGone: (reason: string) => `${reason} · No longer on the roster`,
  /** A player whose roster place was deleted before the photo kept who it counted (mig 572): no name to give. */
  holdGoneNameless: 'A player no longer on the roster',
  heldListed: (n: number) => (n === 1 ? 'Not showing. The player below holds it back.' : 'Not showing. The players below hold it back.'),
  chooseAgainNobody: 'It can go back once nobody is holding it back.',
  placeNobody: 'It can go on the team page once nobody is holding it back.',
  untickDoor: 'Untick a player who isn’t in it',
  untickTitle: 'Who isn’t in this photo?',
  untickIntro: 'Untick a player only if they aren’t in this photo. Everyone else stays counted.',
  untickKept: 'Your name and the time are kept with each untick.',
  untickFinal: 'An untick can’t be undone.',
  untickWarnSaidNo: (first: string) =>
    `${possessive(first)} family said no. Untick ${first} only if ${first} isn’t in this photo. If ${first} is in it, unticking lets the photo go back on your site against the family’s answer.`,
  untickWarnNoAnswer: (first: string) =>
    `${first} has no answer on file. Untick ${first} only if ${first} isn’t in this photo. If ${first} is in it, unticking would let the photo go back on your site without the family’s yes.`,
  untickWarnGone: (first: string) =>
    `${first} is no longer on the roster, so there is no answer on file. Untick ${first} only if ${first} isn’t in this photo. If ${first} is in it, unticking would let the photo go back on your site without the family’s yes.`,
  untickButton: (n: number) => (n === 0 ? 'Untick' : `Untick ${players(n)}`),
  untickDone: (n: number) => `${players(n)} unticked.`,
  untickRefused: 'Our staff took this photo off at a parent’s request, so nobody in it can be unticked.',
  deleteHint: 'Gone for good, from your site and from Photos. Asks once more before it deletes.',
  deleteTitle: 'Delete this photo?',
  deleteBody: (fromCoach: boolean) =>
    `It’s deleted for good, from your site and from Photos. We keep no backup copy.${fromCoach ? ' The coach who sent it sees “Removed”.' : ''}`,
  deleteConfirm: 'Delete it',
  deletedToast: 'Deleted.',
  takeDownTitle: (w: PhotoDownFrom) => (w.page === 'banner' && w.posts === 0 ? 'Take the banner down?' : 'Take this photo down?'),
  takeDownBody: (w: PhotoDownFrom) => (w.page === 'banner'
    ? `Your home page goes back to no banner${w.posts ? ', and it comes out of every News post' : ''}. It stays in Photos, where you can choose it again. It clears 12 months later if it isn’t used.`
    : `${downFrom(w)} at once and stays in Photos${w.page ? ', where you can choose it again' : ''}. It clears 12 months later if it isn’t used.`),
  takenDownToast: 'Taken down. It stays in Photos.',
  chosenAgainToast: 'Back in its place.',
  keptToast: 'Kept in Photos.',

  // Upload photos (the club's own)
  uploadTitle: 'Upload photos',
  choosePhotos: 'Choose photos',
  chooseHint: `JPG, PNG, WebP or an iPhone photo, up to ${PHOTO_SEND_MAX} at a time. Location and camera details are taken out.`,
  fileUnder: 'File them under',
  fileUnderHint: 'Or pick a rep team and a game or tournament, and they follow that team’s answers.',
  noTeamOption: 'No team',
  fromLoading: 'Loading the team’s games…',
  fromFailed: 'The team’s games couldn’t load. Upload now and these go under No game.',
  noOneSmall: 'A field, the clubhouse, a crowd from behind. Required for photos under no team.',
  teamUploadSmall: 'They wait in To look at, where you say who is in each one.',
  upload: (n: number) => (n === 0 ? 'Upload photos' : `Upload ${photos(n)}`),
  uploading: (i: number, n: number) => `Uploading ${i} of ${n}…`,
  uploaded: (n: number) => `${photos(n)} added. Nothing is public yet.`,
  uploadPart: (ok: number, n: number, full: boolean) => {
    if (ok === 0) return full ? 'No photos were added.' : n === 1 ? 'That photo wasn’t added. Try again.' : 'No photos were added. Try again.';
    return `${ok} of ${photos(n)} added.${full ? ' The rest didn’t upload.' : ' The rest didn’t upload; try them again.'}`;
  },

  // The member window (tab 7): one setting folded under Public site, given by an owner or admin like any other.
  memberRow: 'News and Photos',
  memberRowLine: 'Choose and take down your site’s photos, and see each player’s photo answer by name. No family contact details.',
  memberPhotosOnly: (first: string) => `${first} opens the Public site page with only its Photos tab.`,
} as const;

// ── The public places (Session 3F, tab 8) ──────────────────────────────────────────────────────────────────────────

/** What a visitor reads around a club photo. Never a name: the alt text is the place's own (tab 11's guard, Hard limits). */
export const PUBLIC_PHOTO_WORDS = {
  teamPhotoAlt: 'Team photo',
  /** D2, under every team photo (§10): the club's name, then its families' email as the link. */
  takeDownAsk: (club: string) => `Want a photo taken down? Email ${club} at`,
  /** The email opens with the team's name in its subject (tab 9). */
  takeDownSubject: (team: string) => `${team} team photo`,
} as const;

// ── Who holds a photo back (owner 2026-11-29: each reason is said once, however many players share it) ──────────────

/** The most names one reason carries in the pick's warning. Past it the reason is counted, and the list has the names. */
export const PHOTO_HOLD_NAMES_MAX = 3;

type PhotoHoldWords = { name: string; why: 'no_answer' | 'said_no' };

/**
 * One player reads as a sentence ("Can’t show yet: Clara Dube has no answer on file."); more are grouped under their reason
 * ("Can’t show yet. No answer on file: Clara Dube and Devi Rao. Said no: Ella Fox."). A reason with more than `namesMax`
 * names is counted: the players are listed on the same screen, so nobody is lost.
 */
function photoHoldsText(lead: string, holds: readonly PhotoHoldWords[], namesMax: number): { text: string; counted: boolean } {
  const W = CLUB_PHOTO_WORDS;
  const reasons = (['no_answer', 'said_no'] as const)
    .map(why => ({ why, names: holds.filter(h => h.why === why).map(h => h.name) }))
    .filter(r => r.names.length > 0);
  const counted = reasons.some(r => r.names.length > namesMax);
  const [first] = reasons;
  if (reasons.length === 1 && (counted || first.names.length === 1)) {
    const n = first.names.length;
    const said = first.why === 'said_no'
      ? (counted ? W.holdCountSaidNo(n) : W.holdSaidNo(first.names[0]))
      : (counted ? W.groupNoAnswer(n) : W.holdNoAnswer(first.names[0]));
    return { text: `${lead}: ${said}.`, counted };
  }
  const parts = reasons.map(r => {
    const who = r.names.length > namesMax ? players(r.names.length) : joinWithAnd(r.names);
    return `${r.why === 'said_no' ? W.whoSaidNo : W.whoNoAnswer}: ${endSentence(who)}`;
  });
  return { text: `${lead}. ${parts.join(' ')}`, counted };
}

/** A sentence's full stop, unless it already ends on one (a name like "Sam L." would print "Sam L.."). */
const endSentence = (text: string): string => (text.endsWith('.') ? text : `${text}.`);

/** The pick's warning (computer). Its list is on the same window, holding players first, so a long reason is counted. */
export function photoCantShowText(holds: readonly PhotoHoldWords[]): string {
  const { text, counted } = photoHoldsText('Can’t show yet', holds, PHOTO_HOLD_NAMES_MAX);
  return [text, counted ? CLUB_PHOTO_WORDS.holdsListedFirst : '', 'Untick them only if they aren’t in this photo.', CLUB_PHOTO_WORDS.whoKept]
    .filter(Boolean).join(' ');
}

/** A written answer’s refusal, from its code: the three windows that record one, and the camp’s server. */
export const writtenError = (code: unknown): string =>
  (code === 'bad_email' ? CLUB_PHOTO_WORDS.emailBad : code === 'bad_date' ? CLUB_PHOTO_WORDS.dateBad : CLUB_PHOTO_WORDS.failed);
