/**
 * ONE EVENT'S PAGE, THE LAYOUT (owner ruling 1 of 2026-12-02; Part 4 follow-up, Session 2; drawing tabs 1 and 4). At a desk a
 * grid: Who's coming the wide left column, About and Sign-up ONE narrow card on the right (a pencil on each half, Cancel and
 * Delete at its foot). Narrower, two rows that open a read window of each half, then the list. Never tabs, never a stack of
 * cards; never a container query (it would trap the page's fixed windows).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { EVENTS_WORDS as W } from '../../lib/club-events-words.ts';

const page = readFileSync('components/admin/kit/club/events/EventPage.tsx', 'utf8');
const sheet = readFileSync('components/admin/kit/club/events/Events.module.css', 'utf8');

describe('the event page is a grid at a desk and rows below it (ruling 1)', () => {
  it('Who\'s coming leads the left column and the event card sits in the right one', () => {
    assert.match(page, /<div className=\{css\.mainCol\}>[\s\S]*<WhosComingCard [\s\S]*<div className=\{css\.setupCol\}>/);
    assert.match(sheet, /@media \(min-width: 1180px\) \{\s*\.pageGrid:not\(\.solo\) \{ display: grid; grid-template-columns: minmax\(0, 1fr\) 330px;/);
    assert.match(sheet, /\.pageGrid:not\(\.solo\) \.setupRows \{ display: none; \}/);
    assert.doesNotMatch(sheet, /container-type|@container/, 'a container would contain the windows, which are fixed where mounted');
  });
  it('the one card holds both halves under ONE pencil (both open the same window), and the rare doors at its foot', () => {
    const card = page.slice(page.indexOf('<div className={css.setupCol}>'), page.indexOf('{/* Below the grid'));
    assert.match(card, /<ClubSection title=\{W\.cardTitle\[e\.kind\]\} actions=\{pencil\(W\.page\.edit\)\}>/);
    assert.match(card, /\{aboutFacts\}[\s\S]*\{signupHalf && \([\s\S]*\{doors\(/);
    assert.equal(card.match(/pencil\(/g)?.length, 1, 'one pencil on the card; a second opened the same window');
  });
  it('below the grid, the rows open read windows with the shipped pencil; Cancel and Delete end the About window', () => {
    assert.match(page, /onClick=\{\(\) => setReading\('about'\)\}/);
    assert.match(page, /onClick=\{\(\) => setReading\('signup'\)\}/);
    assert.match(page, /edit=\{\{ editing: false, label: W\.page\.edit, onToggle: \(\) => \{ setReading\(null\); setEditing\(true\); \} \}\}>\s*\{aboutFacts\}[\s\S]*?\{doors\(\(\) => setReading\(null\)\)\}/);
  });
  it('an event with no list is the card alone; a Club staff event has no Sign-up half unless its teams send lists (Part 5)', () => {
    assert.match(page, /const hasList = listed && \(e\.signup\.on \|\| anySignups \|\| !!e\.signup\.removedAt \|\| \(who\.teams\?\.teams\.length \?\? 0\) > 0\);/);
    assert.match(page, /const signupHalf = listed && \(e\.signup\.on \|\| questions\.length > 0\)/);
    assert.match(sheet, /\.solo \.setupCol \{ display: block; \}/);
  });
  it('the Sign-up half reads Taking, Spots and Questions; the phone row says what is open', () => {
    assert.equal(W.signupCard.taking, 'Taking');
    assert.equal(W.signupCard.questions, 'Questions');
    assert.equal(W.signupCard.takingUntil('Fri, Jan 1, 2027'), 'Yes, until Fri, Jan 1, 2027');
    assert.equal(W.signupCard.takingCancelled, 'No, cancelled');
    assert.equal(W.signupCard.rowTaking(214), 'Taking sign-ups, 214 spots left');
    assert.equal(W.signupCard.rowTaking(1), 'Taking sign-ups, 1 spot left');
    assert.equal(W.signupCard.rowTaking(null), 'Taking sign-ups');
    assert.equal(W.signupCard.rowCancelled, 'Closed by the cancel');
  });
});
