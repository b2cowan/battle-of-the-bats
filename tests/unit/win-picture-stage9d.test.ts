/**
 * Club Website Stage 9, Session 9D — the win picture (owner ruling q7 = A, q1 portrait; drawing CLUB_WEBSITE_STAGE9_DRAWINGS.html
 * tab 5; build prompt CLUB_WEBSITE_STAGE9_BUILD_PROMPT.md "Session 9D").
 *
 *  1. The words: a win is the site's own headline sentence split onto the picture (the sentence and the score rejoin into the
 *     headline exactly); a trophy is the finish, the team, the event and the year.
 *  2. Only what the site says now: a win waiting in Ready or a win post up on the site (the `sayable` rule), never one our
 *     staff hold; a trophy only on the site, not held or told, and not saved naming a player.
 *  3. Never a photo, a player's name, the club's own line or a loss; no plan gate and no upgrade prompt; nothing sent or stored.
 *  4. Its homes: the last block of News's win window, and of the trophy window above its rare Remove door; the trophy picture
 *     is the SAVED trophy, and waits while there are unsaved changes.
 *  5. The share kit's picture shares the frame through a straight move (its own guards in share-kit-stage9c are unchanged).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  WIN_PICTURE_REASONS, trophyPictureAnswer, winPictureAnswer, winPictureFileName, winPictureWords, type PictureFrame,
  type TrophyPictureRow, type WinPictureFacts,
} from '../../lib/win-picture.ts';
import { winHeadline } from '../../lib/club-news-words.ts';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const between = (s: string, a: string, b: string) => {
  const i = s.indexOf(a);
  assert.ok(i >= 0, `missing ${a}`);
  const j = s.indexOf(b, i + a.length);
  return s.slice(i, j < 0 ? undefined : j);
};

const frame: PictureFrame = {
  clubName: 'Kestrel Bay Softball Association', address: 'fieldlogichq.ca/kestrel-bay', colour: '#1f5f6b', accent: '#e3c14f', logoUrl: null,
};
const win: WinPictureFacts = {
  team: 'Kestrel Bay U13 Ospreys', opponent: 'Port Ellery', teamScore: 6, opponentScore: 2, place: 'Kestrel Bay Fall Classic', day: '2026-10-04',
};
const trophy: TrophyPictureRow = {
  year: 2026, teamName: 'U13 Ospreys', event: 'Kestrel Bay Fall Classic', finish: 'champions', finishText: null,
  state: 'on_site', held: false, told: null, namesConfirmed: null,
};

describe('Stage 9D: the words', () => {
  it('a win is the headline sentence split: the sentence and the score rejoin into the headline exactly', () => {
    const w = winPictureWords(win, frame);
    assert.equal(w.chip, 'Final');
    assert.equal(w.lead, 'Kestrel Bay U13 Ospreys beat Port Ellery');
    assert.equal(w.big, '6–2');
    assert.equal(`${w.lead} ${w.big}`, winHeadline(win));
    assert.equal(w.small, 'Kestrel Bay Fall Classic · Sun, Oct 4');
    assert.equal(w.shareTitle, winHeadline(win));
    assert.equal(winPictureFileName(w), 'kestrel-bay-u13-ospreys-beat-port-ellery-picture.png');
  });

  it('a win with no score typed: the sentence is the large line; no place: the day alone', () => {
    const w = winPictureWords({ ...win, teamScore: 6, opponentScore: null, place: null }, frame);
    assert.equal(w.lead, null);
    assert.equal(w.big, 'Kestrel Bay U13 Ospreys beat Port Ellery');
    assert.equal(w.small, 'Sun, Oct 4');
  });

  it('a trophy: the finish, the team, the event and the year; another finish reads in the club’s own words', () => {
    const a = trophyPictureAnswer(trophy, frame);
    assert.ok(a.ok);
    assert.equal(a.words.chip, 'Champions');
    assert.equal(a.words.big, 'U13 Ospreys');
    assert.equal(a.words.small, 'Kestrel Bay Fall Classic · 2026');
    assert.equal(a.words.lead, null);
    const other = trophyPictureAnswer({ ...trophy, finish: 'other', finishText: 'Consolation champions' }, frame);
    assert.ok(other.ok && other.words.chip === 'Consolation champions');
    const second = trophyPictureAnswer({ ...trophy, finish: 'second' }, frame);
    assert.ok(second.ok && second.words.chip === 'Second');
  });

  it('every picture wears the club’s frame: its name, its address, its colours, and nothing else', () => {
    const w = winPictureWords(win, frame);
    for (const k of Object.keys(frame) as (keyof PictureFrame)[]) assert.equal(w[k], frame[k]);
  });
});

describe('Stage 9D: only what the site says now', () => {
  it('a trophy refuses when it names a player, our staff hold or told it, or it is hidden, in that order', () => {
    const no = (r: Partial<TrophyPictureRow>) => {
      const a = trophyPictureAnswer({ ...trophy, ...r }, frame);
      assert.ok(!a.ok);
      return a.reason;
    };
    assert.equal(no({ namesConfirmed: { on: '2026-10-05', by: 'Pat' }, held: true }), WIN_PICTURE_REASONS.trophyNames);
    assert.equal(no({ held: true, state: 'hidden' }), WIN_PICTURE_REASONS.trophyHeld);
    assert.equal(no({ told: '2026-10-15' }), WIN_PICTURE_REASONS.trophyHeld);
    assert.equal(no({ state: 'hidden' }), WIN_PICTURE_REASONS.trophyHidden);
  });

  it('a win refuses while our staff hold it, or when the site does not say it now', () => {
    assert.deepEqual(winPictureAnswer({ refused: 'held' }, frame), { ok: false, reason: WIN_PICTURE_REASONS.winHeld });
    assert.deepEqual(winPictureAnswer({ refused: 'notSaid' }, frame), { ok: false, reason: WIN_PICTURE_REASONS.winNotSaid });
  });

  it('the facts come only from a win in Ready or a win post up on the site (the `sayable` rule, already applied)', () => {
    const fn = between(read('lib/club-news-server.ts'), 'export function winPictureFacts', '\n}\n');
    assert.match(fn, /core\.posts\.some\(p => p\.id === postId && p\.kind === 'win'\)/);
    assert.match(fn, /core\.ready\.some\(w => w\.eventId === eventId\)/);
    // The facts name the game's sides, place and day; never a roster, a photo or the club's own line.
    assert.doesNotMatch(fn, /roster|photo|own_line|ownLine/);
  });

  it('a held win post has no picture; any other kind of post has none', () => {
    const desk = read('lib/club-news-desk.ts');
    assert.match(between(desk, 'export async function readDeskPost', 'export async function readReadyWin'),
      /pictureRead: row\.kind !== 'win' \? null : held \? \{ refused: 'held' \}/);
    assert.match(between(desk, 'export async function readReadyWin', '\n}\n'), /winPictureFacts\(core, ready\.eventId, null, orgTimeZone\(org\)\)/);
  });
});

describe('Stage 9D: never a photo, a name, the club’s line or a gate', () => {
  const files = ['lib/win-picture.ts', 'lib/win-picture-draw.ts', 'components/admin/kit/club/WinPictureBlock.tsx'];
  it('the picture code reads no photo, no own line, no roster, and offers no upgrade', () => {
    for (const f of files) {
      // Code only: comments and the quoted words ("No names and no photos…") are the block's promises, not reads.
      const src = read(f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
      assert.doesNotMatch(src, /photo|ownLine|own_line|roster|player/i, f);
      assert.doesNotMatch(src, /hasModuleEntitlement|upgrade|plan-config/i, f);
      assert.doesNotMatch(src, /fetch\(|supabase/i, f);
    }
  });

  it('the trophy row the picture reads has no field that holds a person’s name', () => {
    const type = between(read('lib/win-picture.ts'), 'export type TrophyPictureRow', '};');
    assert.doesNotMatch(type, /by|coach|added/);
  });

  it('the chip and the trophy mark never vanish: a second colour that won’t stand out at 3:1 gives way to the picture’s accent', () => {
    assert.match(read('lib/win-picture-draw.ts'), /const second = own && contrastRatio\(own, look\.colour\) >= 3 \? own : look\.accent;/);
  });

  it('the credit is the plain words, drawn by the shared foot (never a link)', () => {
    assert.match(read('lib/win-picture-draw.ts'), /drawKitFoot\(ctx, words\.address, look\)/);
    assert.doesNotMatch(read('lib/win-picture-draw.ts'), /https?:/);
  });
});

describe('Stage 9D: its homes', () => {
  it('News: the win window’s last block, after the photos, for both reads', () => {
    const win = between(read('components/admin/kit/club/news/NewsWindows.tsx'), 'export function WinWindow', '// ── Posted (w17)');
    assert.match(win, /setPicture\(\(d as \{ picture\?: WinPictureAnswer \| null \}\)\.picture \?\? null\)/);
    const block = win.indexOf('<WinPictureBlock');
    assert.ok(block > win.lastIndexOf('<PhotoStrip'), 'the picture is below the photos');
    assert.ok(block < win.indexOf('</KitDialog>'), 'inside the window');
    const route = read('app/api/admin/news/route.ts');
    assert.match(route, /picture: await pictureOf\(ctx\.org, pictureRead\)/);
    assert.match(route, /pictureOf\(ctx\.org, pictureRead\),/);
  });

  it('the trophy case: the saved trophy’s picture, above the Remove door, waiting while there are unsaved changes', () => {
    const w = between(read('components/admin/kit/club/trophies/TrophyWindows.tsx'), 'export function TrophyWindow', '\n}\n');
    assert.match(w, /trophyPictureAnswer\(row, pictureFrame\)/);
    assert.match(w, /waitFor=\{dirty \? WPW\.saveFirst : null\}/);
    assert.ok(w.indexOf('<WinPictureBlock') < w.indexOf('css.rareDoor'), 'above Remove');
    assert.match(read('app/api/admin/trophy-case/route.ts'), /clubPictureFrame\(door\.ctx\.org\)/);
    // Only the edit window gets the frame: a new trophy has nothing saved to make a picture from.
    const mounts = read('components/admin/kit/club/trophies/TrophyCase.tsx').match(/pictureFrame=\{desk\.pictureFrame\}/g) ?? [];
    assert.equal(mounts.length, 1);
  });
});

describe('Stage 9D: the shared frame', () => {
  it('the kit picture draws through the shared canvas, header and foot, in its old order', () => {
    const kit = between(read('lib/share-kit-picture.ts'), 'export async function generateKitPictureBlob', '\n}\n');
    const order = ['kitCanvas(look, words.accent)', 'drawKitHeader(ctx, words.clubName, look, logo)', 'drawKitFoot(ctx, words.address, look)', 'canvasToPng(canvas)'];
    let at = -1;
    for (const step of order) { const i = kit.indexOf(step); assert.ok(i > at, step); at = i; }
  });

  it('both pictures are made by the one hook, remade only when the words change', () => {
    assert.match(read('components/shared/ShareKitWindow.tsx'), /usePortraitPicture\(pictureWords, generateKitPictureBlob\)/);
    assert.match(read('components/admin/kit/club/WinPictureBlock.tsx'), /usePortraitPicture\(words, generateWinPictureBlob\)/);
    assert.match(read('lib/hooks/usePortraitPicture.ts'), /\}, \[key, draw\]\);/);
  });
});
