/**
 * The club's poster choices (Club Website poster choices, session 9E; owner rulings 2026-12-18, asks 3, 5, 6 and the club's
 * own line). What is ticked at first, how a stored or sent set is read, and the "what gave way" sentence.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  OWN_LINE_MAX, POSTER_CHOICE_DEFAULTS, divisionsRowLine, divisionsSummary, ownLineOf, posterChoicesFromBody,
  posterChoicesFromQuery, posterChoicesOf, posterChoicesQuery, posterChoicesRow, posterGaveSentence, type PosterChoices,
} from '../../lib/share-kit-choices.ts';

const none = { code: 3, tight: false, shrank: false, folded: false, descOneLine: false, belowFloor: false };

describe('ticked at first (ask 3, ask 6)', () => {
  it('price, season dates, divisions, the early bird and sponsors; the description unticked; no line of its own', () => {
    assert.deepEqual({ ...POSTER_CHOICE_DEFAULTS }, {
      price: true, dates: true, divisions: true, description: false, earlyBird: true, sponsors: true, ownLine: '',
    });
  });
  it('a season made before the choices (nothing stored) opens with the defaults', () => {
    assert.deepEqual(posterChoicesOf(null), POSTER_CHOICE_DEFAULTS);
    assert.deepEqual(posterChoicesOf(undefined), POSTER_CHOICE_DEFAULTS);
  });
  it('an unknown or unreadable choice reads as its default; a readable one is kept', () => {
    const c = posterChoicesOf({ price: 'yes', dates: false, early_bird: 0, sponsors: false, own_line: 42, extra: true });
    assert.equal(c.price, true);
    assert.equal(c.dates, false);
    assert.equal(c.earlyBird, true);
    assert.equal(c.sponsors, false);
    assert.equal(c.ownLine, '');
    assert.deepEqual(posterChoicesOf([1, 2]), POSTER_CHOICE_DEFAULTS);
    assert.deepEqual(posterChoicesOf('price'), POSTER_CHOICE_DEFAULTS);
  });
});

describe('kept with the season (ask 5)', () => {
  const mine: PosterChoices = { price: false, dates: true, divisions: false, description: true, earlyBird: false, sponsors: false, ownLine: 'New players welcome.' };
  it('the stored row reads back as the same choices, every key written', () => {
    const row = posterChoicesRow(mine);
    assert.deepEqual(Object.keys(row).sort(), ['dates', 'description', 'divisions', 'early_bird', 'own_line', 'price', 'sponsors']);
    assert.deepEqual(posterChoicesOf(row), mine);
  });
  it('the address the preview and the download carry reads back as the same choices', () => {
    assert.deepEqual(posterChoicesFromQuery(new URLSearchParams(posterChoicesQuery(mine))), mine);
    assert.deepEqual(posterChoicesFromQuery(new URLSearchParams(posterChoicesQuery(POSTER_CHOICE_DEFAULTS))), POSTER_CHOICE_DEFAULTS);
    const nothing = { ...mine, price: false, dates: false, divisions: false, description: false, earlyBird: false, sponsors: false, ownLine: '' };
    assert.deepEqual(posterChoicesFromQuery(new URLSearchParams(posterChoicesQuery(nothing))), nothing);
  });
  it('an address with no choices on it means "the saved ones"', () => {
    assert.equal(posterChoicesFromQuery(new URLSearchParams('orgSlug=uat-rep-club')), null);
  });
  it('a save must send the whole set', () => {
    assert.deepEqual(posterChoicesFromBody(mine), mine);
    assert.equal(posterChoicesFromBody({ price: true }), null);
    assert.equal(posterChoicesFromBody({ ...mine, ownLine: 7 }), null);
    // A save without the line is refused rather than read as "erase it".
    const { ownLine: _dropped, ...noLine } = mine;
    void _dropped;
    assert.equal(posterChoicesFromBody(noLine), null);
    // Invisible control characters go (the database cannot hold some), and a cap that splits an emoji drops the half.
    assert.equal(ownLineOf('a\u0000b'), 'ab');
    assert.equal(ownLineOf('x'.repeat(89) + '😀'), 'x'.repeat(89));
    assert.equal(posterChoicesFromBody(null), null);
  });
});

describe('the club’s own line: printed as typed, never checked or refused', () => {
  it('every character the club typed is kept, up to 90', () => {
    const line = 'Ask for Coach Dana! Jersey #7 is retired. 100% fun, no cuts — everyone plays.';
    assert.equal(ownLineOf(line), line);
    assert.equal(posterChoicesFromBody({ ...POSTER_CHOICE_DEFAULTS, ownLine: line })?.ownLine, line);
  });
  it('past 90 it stops at 90 (the box allows 90); a line break becomes a space, as the poster has one line', () => {
    assert.equal(ownLineOf('W'.repeat(120)).length, OWN_LINE_MAX);
    assert.equal(ownLineOf('Fun\nfor all'), 'Fun for all');
  });
});

describe('the divisions row and its summary (ask 4)', () => {
  it('the summary joins the page’s own birth-years words', () => {
    assert.equal(divisionsSummary(4, 'born 2011–2018'), 'Four divisions, born 2011–2018');
    assert.equal(divisionsSummary(1, null), 'One division');
  });
  it('the row says whether each division has its birth years', () => {
    assert.equal(divisionsRowLine([{ name: 'U9', born: 'Born 2017–2018' }, { name: 'U11', born: 'Born 2015–2016' }]), 'Two, each with its birth years');
    assert.equal(divisionsRowLine([{ name: 'U9', born: null }, { name: 'U11', born: 'Born 2015–2016' }]), 'Two');
    assert.equal(divisionsRowLine([]), null);
  });
});

describe('the window says what gave way, in the order it gives way', () => {
  it('nothing gave way: no sentence', () => {
    assert.equal(posterGaveSentence(none, ''), null);
    assert.equal(posterGaveSentence(undefined, ''), null);
  });
  it('names each step taken, then how to give them room back', () => {
    assert.equal(posterGaveSentence({ ...none, code: 2.5 }, ''),
      'To fit everything, the code prints a little smaller (2½ inches). Untick something to give them room back.');
    assert.equal(posterGaveSentence({ code: 2.5, tight: true, shrank: true, folded: true, descOneLine: true, belowFloor: true }, 'Four divisions, born 2011–2018'),
      'To fit everything, the code prints a little smaller (2½ inches), the gaps are a little tighter, the words print a little smaller, '
      + 'the divisions share one line (“Four divisions, born 2011–2018”), the description is cut to one line and some words are '
      + 'too small to read well from a few metres. Untick something to give them room back.');
  });
});
