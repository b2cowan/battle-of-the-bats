import { test } from 'node:test';
import assert from 'node:assert/strict';
import { photoCantShowText, photoNotShowingText } from '../../lib/club-photo-words.ts';

const none = (name: string) => ({ name, why: 'no_answer' as const });
const no = (name: string) => ({ name, why: 'said_no' as const });
const left = { name: '', why: 'left_team' as const };

const TAIL = 'Untick them only if they aren’t in this photo. Your name and the time are kept with each untick.';
const four = ['Clara Dube', 'Devi Rao', 'Jack Pruitt', 'Mia Ford'].map(none);

test('one player reads as a sentence', () => {
  assert.equal(photoCantShowText([none('Clara Dube')]), `Can’t show yet: Clara Dube has no answer on file. ${TAIL}`);
  assert.equal(photoNotShowingText([no('Ella Fox')]), 'Not showing: Ella Fox said no.');
});

test('several players say each reason once', () => {
  assert.equal(
    photoCantShowText([none('Clara Dube'), none('Devi Rao'), no('Ella Fox'), none('Jack Pruitt')]),
    `Can’t show yet. No answer on file: Clara Dube, Devi Rao and Jack Pruitt. Said no: Ella Fox. ${TAIL}`,
  );
});

test('past three names under a reason the pick counts them and points at the list', () => {
  assert.equal(photoCantShowText(four), `Can’t show yet: 4 players have no answer on file. They’re listed first. ${TAIL}`);
  assert.equal(
    photoCantShowText([...four, no('Ella Fox')]),
    `Can’t show yet. No answer on file: 4 players. Said no: Ella Fox. They’re listed first. ${TAIL}`,
  );
});

test('a held photo’s window has no list, so it names everyone', () => {
  assert.equal(photoNotShowingText(four), 'Not showing. No answer on file: Clara Dube, Devi Rao, Jack Pruitt and Mia Ford.');
});

test('players who left are counted, never named', () => {
  assert.equal(photoNotShowingText([left]), 'Not showing: a player who has left the team still counts.');
  assert.equal(
    photoNotShowingText([left, none('Clara Dube'), left]),
    'Not showing. No answer on file: Clara Dube. 2 players who have left the team still count.',
  );
  assert.equal(
    photoNotShowingText([none('Clara Dube'), left]),
    'Not showing. No answer on file: Clara Dube. A player who has left the team still counts.',
  );
});

test('a reason that ends on a name ending in a period gets no second one (3F, 4g: "Sam L." never prints "Sam L..")', () => {
  assert.equal(
    photoNotShowingText([none('Ava Chen'), no('Sam L.')]),
    'Not showing. No answer on file: Ava Chen. Said no: Sam L.',
  );
  assert.equal(
    photoNotShowingText([none('Ava Chen'), none('Sam L.')]),
    'Not showing. No answer on file: Ava Chen and Sam L.',
  );
  assert.doesNotMatch(photoCantShowText([none('Ava Chen'), no('Sam L.')]), /\.\./);
});
