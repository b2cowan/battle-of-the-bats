/**
 * lib/win-picture.ts — THE WIN PICTURE'S WORDS (Club Website Stage 9, Session 9D; q7 = A; drawing tab 5).
 *
 * A portrait picture (1080 × 1350, q1) of a result the club already writes in words, in two places and nowhere else (q7):
 *   · a rep team's win, from News (Ready to post, or a win post up on the site): the site's own headline sentence split onto
 *     the picture: "Final", "U13 Ospreys beat Port Ellery", "6–2", then where it was played and the day;
 *   · a trophy case row, any finish: the finish, the team, the event and the year.
 *
 * ⚖ What it never carries (the Stage 9 rule; lib/share-picture-look.ts): a photo (even when the post has photos), a player's
 *   name or number, the club's own added line, a loss, a final score that is not a win, or a house league game. It is made in
 *   the admin's own browser and saved or shared by them; FieldLogicHQ stores nothing and posts nothing.
 *   · A win's words come only from a win the site says NOW (`winPictureFacts`, lib/club-news-server.ts): the same `sayable`
 *     rule the public News reads (a decided win, a typed opponent, no rostered name in the opponent or the place), and never
 *     one our staff hold.
 *   · A trophy's only from a row on the site that our staff don't hold and whose last save named no player.
 * Pure: the routes, the windows and the tests read the same words.
 */
import { formatShortWeekdayDate } from './timezone';
import { winHeadline } from './club-news-words';
import { finishShown } from './club-trophies-words';
import { kitFileStem } from './share-kit';
import type { TrophyListRow } from './club-trophies-rules';

/** The club's look and its printed address: the frame every win picture wears (`clubPictureFrame`, lib/share-kit-server.ts). */
export interface PictureFrame {
  clubName: string;
  /** The club's home address as words, no scheme (it can't be tapped on Instagram). */
  address: string;
  colour: string;
  accent: string;
  logoUrl: string | null;
}

/** A win as the site says it now: the facts behind its headline sentence. No field holds a person's name. */
export interface WinPictureFacts {
  team: string;
  opponent: string;
  teamScore: number | null;
  opponentScore: number | null;
  /** Where it was played, as the coach typed it (checked for a rostered name before the site says it). */
  place: string | null;
  /** The club's day the game was played, `YYYY-MM-DD`. */
  day: string;
}

export interface WinPictureWords extends PictureFrame {
  kind: 'win' | 'trophy';
  /** The small chip: "Final" · the finish ("Champions", "Second", the club's own words for another finish). */
  chip: string;
  /** A win with a score: the sentence before the score ("U13 Ospreys beat Port Ellery"). Null when `big` carries it all. */
  lead: string | null;
  /** The large line: the score; a win with no score, its whole sentence; a trophy, the team. */
  big: string;
  /** Where and when: "Lakeshore Dome · Sun, Oct 4" · "Kestrel Bay Fall Classic · 2026". */
  small: string;
  /** The saved file's stem: "u13-ospreys-beat-port-ellery" · "u13-ospreys-champions-2026". */
  fileStem: string;
  /** The share sheet's title line. */
  shareTitle: string;
}

export type WinPictureAnswer = { ok: true; words: WinPictureWords } | { ok: false; reason: string };

/** Why a win has no picture, as the News read says it (`readDeskPost`). */
export type WinPictureRefusal = 'held' | 'notSaid';
/** A win's picture as the News read hands it to the route: its facts, or why it has none. */
export type WinPictureRead = { facts: WinPictureFacts } | { refused: WinPictureRefusal };

/** The block's words (drawing tab 5; /marketing's 9D pass, 2026-12-18: "FieldLogicHQ is holding", as News says it, and the
 *  News tab's own name, "Ready to post"; /legal's final read: "We add no…", since the words come from what the club typed). The chip is drawn upper case on the picture. */
export const WIN_PICTURE_WORDS = {
  title: 'Picture for Instagram',
  winNote: 'The teams, the score and where it was played, in your club’s look. We add no player names or photos, even when this post has photos.',
  trophyNote: 'The team, the finish, the event and the year, in your club’s look. We add no player names or photos.',
  save: 'Save picture',
  making: 'Making the picture…',
  failed: 'The picture could not be made on this device.',
  saveFirst: 'Save your changes first: the picture is made from the trophy as saved.',
  chipWin: 'Final',
} as const;

/** Each refusal said plainly, in the block's place. */
export const WIN_PICTURE_REASONS = {
  winHeld: 'No picture while FieldLogicHQ is holding this post.',
  winNotSaid: 'A picture is made only from a win that is in Ready to post or up on the site.',
  trophyHidden: 'Put this trophy back on the site to make its picture.',
  trophyHeld: 'No picture while FieldLogicHQ is holding this trophy.',
  trophyNames: 'No picture: this trophy names a player. Change the words and save to make one.',
} as const;

/** The score as the headline writes it ("6–2"), or null when both scores were not typed. */
function scoreOf(f: Pick<WinPictureFacts, 'teamScore' | 'opponentScore'>): string | null {
  return f.teamScore != null && f.opponentScore != null ? `${f.teamScore}–${f.opponentScore}` : null;
}

/** A rep win's picture words. The sentence is the headline's own (`winHeadline`: "beat" is the only verb). */
export function winPictureWords(f: WinPictureFacts, frame: PictureFrame): WinPictureWords {
  const sentence = winHeadline({ team: f.team, opponent: f.opponent, teamScore: null, opponentScore: null });
  const score = scoreOf(f);
  const when = formatShortWeekdayDate(f.day);
  return {
    ...frame, kind: 'win', chip: WIN_PICTURE_WORDS.chipWin,
    lead: score ? sentence : null,
    big: score ?? sentence,
    // dot-join-ok: the picture's small line, two items (the drawing's tab 5)
    small: f.place ? `${f.place} · ${when}` : when,
    fileStem: kitFileStem(sentence),
    shareTitle: winHeadline(f),
  };
}

/** What a win's window is sent: its picture, or why it has none. */
export function winPictureAnswer(read: WinPictureRead, frame: PictureFrame): WinPictureAnswer {
  if ('refused' in read) return { ok: false, reason: read.refused === 'held' ? WIN_PICTURE_REASONS.winHeld : WIN_PICTURE_REASONS.winNotSaid };
  return { ok: true, words: winPictureWords(read.facts, frame) };
}

/** A trophy row as the trophy window holds it (lib/club-trophies-desk.ts `TrophyDeskRow`, the fields the picture asks). */
export type TrophyPictureRow = Pick<TrophyListRow, 'year' | 'teamName' | 'event' | 'finish' | 'finishText'> & {
  state: 'on_site' | 'hidden';
  held: boolean;
  told: string | null;
  namesConfirmed: unknown;
};

/** A trophy's picture, or why it has none: only a row on the site that our staff don't hold and whose save named no player. */
export function trophyPictureAnswer(row: TrophyPictureRow, frame: PictureFrame): WinPictureAnswer {
  if (row.namesConfirmed) return { ok: false, reason: WIN_PICTURE_REASONS.trophyNames };
  if (row.held || row.told) return { ok: false, reason: WIN_PICTURE_REASONS.trophyHeld };
  if (row.state !== 'on_site') return { ok: false, reason: WIN_PICTURE_REASONS.trophyHidden };
  const finish = finishShown(row.finish, row.finishText);
  return {
    ok: true,
    words: {
      ...frame, kind: 'trophy', chip: finish, lead: null, big: row.teamName,
      // dot-join-ok: the picture's small line, two items (the drawing's tab 5)
      small: `${row.event} · ${row.year}`,
      fileStem: kitFileStem(`${row.teamName} ${finish} ${row.year}`),
      // dot-join-ok: the share sheet's title line, two items
      shareTitle: `${row.teamName} · ${finish}, ${row.event} ${row.year}`,
    },
  };
}

/** The saved file's name. */
export const winPictureFileName = (w: Pick<WinPictureWords, 'fileStem'>): string => `${w.fileStem}-picture.png`;
