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

import { possessive } from './utils';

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
