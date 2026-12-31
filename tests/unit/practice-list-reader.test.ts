import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pasteSummary, readPracticeList } from '../../lib/practice-list-reader.ts';
import { emptyPracticePlan, MAX_BLOCKS, MAX_TEXT_LEN, MAX_TITLE_LEN, withPlainBlocks } from '../../lib/rep-practice-plan.ts';

// Practice plans Stage 1, rulings 9 and 10, and 1B ask 3 (owner 2026-12-30): how a coach's own lines are read.
/** A plan already holding this many blocks of this length. */
const planOf = (blocks: number, minutes: number) =>
  withPlainBlocks(emptyPracticePlan(), Array.from({ length: blocks }, (_, i) => ({ title: `Block ${i}`, minutes })));
const read = (text: string, { lengthMinutes = 90 as number | null, plan = emptyPracticePlan() } = {}) =>
  readPracticeList({ text, lengthMinutes, plan });
const rows = (text: string, over?: Parameters<typeof read>[1]) => read(text, over).blocks.map(b => [b.title, b.minutes]);

describe('readPracticeList: the brief\'s table', () => {
  it('reads minutes at the end of a line, alone or with a unit', () => {
    for (const line of ['Warm-up 10', 'Warm-up - 10 minutes', 'Warm-up (10 min)', 'Warm-up – 10 mins', 'Warm-up: 10', 'Warm-up:10', 'Warm-up 10\'', 'Warm-up 10′', 'Warm-up, 10 min.', 'Warm-up 10min']) {
      assert.deepEqual(rows(line), [['Warm-up', 10]], line);
    }
  });
  it('reads a number with a unit at the start', () => {
    assert.deepEqual(rows('10 min warm-up'), [['warm-up', 10]]);
    assert.deepEqual(rows('10 minutes of stretching'), [['stretching', 10]]);
    assert.deepEqual(rows('(10 min) Warm-up'), [['Warm-up', 10]]);
  });
  it('runs a clocked line to the next line\'s time, and gives the last one a share', () => {
    assert.deepEqual(rows('6:15 Stations\n7:00 Scrimmage'), [['Stations', 45], ['Scrimmage', 45]]);
    assert.deepEqual(rows('6:15 pm Stations\n7:00 pm Scrimmage 20'), [['Stations', 45], ['Scrimmage', 20]]);
    assert.deepEqual(rows('18:15 Stations\n19:00 Scrimmage'), [['Stations', 45], ['Scrimmage', 45]]);
  });
  it('leaves a number inside a name in the name', () => {
    for (const name of ['3v3 scrimmage', '4 corners', 'U12 relay', 'Zone 2-1-2', 'Drill #4', 'Warm-up (round 2)', 'Scrimmage 10-15 min', 'Season 2026', 'Ratio 3:2', '10 x 100']) {
      assert.equal(rows(name)[0][0], name);
    }
    assert.deepEqual(rows('3v3 scrimmage'), [['3v3 scrimmage', 90]]);
  });
  it('puts a dashed line, and an indented one, in the block above', () => {
    assert.deepEqual(read('Warm-up 10\n- cones in a square\n   both ends').blocks,
      [{ title: 'Warm-up', minutes: 10, description: 'cones in a square\nboth ends' }]);
  });
  it('reads the drawing\'s own list as five blocks that fill 90 minutes', () => {
    const reading = read('Warm-up 10\nThrowing progression\nStations: hitting, bunting, infield\n   rotate every 7 min\nBaserunning 15 min\nScrimmage');
    assert.deepEqual(reading.blocks, [
      { title: 'Warm-up', minutes: 10 },
      { title: 'Throwing progression', minutes: 20 },
      { title: 'Stations: hitting, bunting, infield', minutes: 20, description: 'rotate every 7 min' },
      { title: 'Baserunning', minutes: 15 },
      { title: 'Scrimmage', minutes: 25 },
    ]);
    assert.deepEqual(reading.notAdded, []);
  });
});

describe('readPracticeList: dashes, bullets and numbers as list marks', () => {
  it('a list whose first line is dashed is a block a line (1B ask 3)', () => {
    for (const mark of ['- ', '• ', '– ', '* ', '- [ ] ', '●\t']) {
      assert.deepEqual(rows(`${mark}Warm-up 10\n${mark}Stations 45\n${mark}Scrimmage 20`), [['Warm-up', 10], ['Stations', 45], ['Scrimmage', 20]], mark);
    }
  });
  it('a line indented further in that list is still text', () => {
    assert.deepEqual(read('- Warm-up 10\n    - cones in a square\n- Stations 45').blocks,
      [{ title: 'Warm-up', minutes: 10, description: 'cones in a square' }, { title: 'Stations', minutes: 45 }]);
  });
  it('takes a list number off, and keeps it off the minutes', () => {
    assert.deepEqual(rows('1. Warm-up 10\n2) Stations 45\n3. 4 corners 20'), [['Warm-up', 10], ['Stations', 45], ['4 corners', 20]]);
  });
  it('a whole list pasted with a margin has no text in it, and one stray space is not an indent', () => {
    assert.deepEqual(rows('    Warm-up 10\n    Stations 45'), [['Warm-up', 10], ['Stations', 45]]);
    assert.deepEqual(rows('Warm-up 10\n Stations 45'), [['Warm-up', 10], ['Stations', 45]]);
  });
  it('skips an empty line and a ruled one', () => {
    assert.deepEqual(rows('Warm-up 10\r\n\r\n-----\r\nStations 45\r\n'), [['Warm-up', 10], ['Stations', 45]]);
    assert.deepEqual(read(' \n\t\n'), { blocks: [], notAdded: [] });
  });
});

describe('readPracticeList: clock times', () => {
  it('crosses noon, and reads a line that says its own end', () => {
    assert.deepEqual(rows('11:45 Warm-up\n12:30 Stations\n1:15 Scrimmage 15'), [['Warm-up', 45], ['Stations', 45], ['Scrimmage', 15]]);
    assert.deepEqual(rows('6:15-6:30 Warm-up\n6:30 to 7:15 pm: Stations'), [['Warm-up', 15], ['Stations', 45]]);
  });
  it('a time alone ends the block above it, or is listed', () => {
    assert.deepEqual(read('6:15 Warm-up\n6:30 Stations\n7:15'), { blocks: [{ title: 'Warm-up', minutes: 15 }, { title: 'Stations', minutes: 45 }], notAdded: [] });
    assert.deepEqual(read('7:15\nWarm-up 10').notAdded, ['7:15']);
  });
  it('falls back to the other rules when the times do not make a length', () => {
    assert.deepEqual(rows('7:00 Stations 20\n6:15 Scrimmage 30'), [['Stations', 20], ['Scrimmage', 30]]);
    assert.deepEqual(rows('6:15 Stations 20\nScrimmage 30'), [['Stations', 20], ['Scrimmage', 30]]);
  });
});

describe('readPracticeList: sharing what is left', () => {
  it('counts what is already planned', () => {
    assert.deepEqual(rows('Stations\nScrimmage', { plan: planOf(2, 20) }), [['Stations', 25], ['Scrimmage', 25]]);
  });
  it('gives each the usual 15 with no end time, or when a share would be under five', () => {
    assert.deepEqual(rows('Stations\nScrimmage', { lengthMinutes: null }), [['Stations', 15], ['Scrimmage', 15]]);
    assert.deepEqual(rows('Warm-up 85\nStations\nScrimmage'), [['Warm-up', 85], ['Stations', 15], ['Scrimmage', 15]]);
  });
  it('lists a time that ended nothing instead of losing it', () => {
    const left = (text: string, over?: Parameters<typeof read>[1]) => { const { blocks, notAdded } = read(text, over); return [blocks[0]?.minutes, notAdded]; };
    assert.deepEqual(left('6:15 Warm-up\n7:15\n7:30'), [60, ['7:30']]);
    assert.deepEqual(left('6:00-6:15 Warm-up\n6:45'), [15, ['6:45']]);
    assert.deepEqual(left('7:00 Stations\n6:15'), [90, ['6:15']]);
    assert.deepEqual(read('6:15 Warm-up\n8:00', { plan: planOf(MAX_BLOCKS, 1) }).notAdded, ['6:15 Warm-up', '8:00']);
  });
  it('reads a start and an end pasted from two spreadsheet columns', () => {
    assert.deepEqual(rows('6:15\t6:30\tWarm-up'), [['Warm-up', 15]]);
  });
  // ⚠ One exception to "a number at the end is the minutes" (ruling 9), added in the 1B review and a call in the walk.
  it('keeps a number that finishes the name', () => {
    assert.deepEqual(rows("5 v 5\n2 lines of 5\nThrows at 60'\n3 on 3 20\nStations of 15 min"),
      [['5 v 5', 15], ['2 lines of 5', 15], ["Throws at 60'", 25], ['3 on 3', 20], ['Stations of', 15]]);
  });
  it('never cuts an emoji in half', () => {
    const [block] = read(`${'A'.repeat(119)}😀 tail 10`).blocks;
    assert.equal(block.title, 'A'.repeat(119));
    assert.equal(block.description, '😀 tail');
  });
  it('has nothing to share once a block runs to the end of practice', () => {
    const plan = { ...emptyPracticePlan(), blocks: [{ id: 'a', title: 'Scrimmage', duration: { minutes: null, restOfPractice: true } }] };
    assert.deepEqual(rows('Stretch\nTeam talk', { plan }), [['Stretch', 15], ['Team talk', 15]]);
  });
  it('allows minutes over the practice', () => {
    assert.deepEqual(rows('Stations 60\nScrimmage 60'), [['Stations', 60], ['Scrimmage', 60]]);
  });
  it('a line that is only a number is a name, never a nameless block', () => {
    assert.deepEqual(rows('15'), [['15', 90]]);
    assert.deepEqual(rows('10 min'), [['10 min', 90]]);
  });
});

describe('pasteSummary', () => {
  it('counts the blocks and says how the practice fills', () => {
    assert.equal(pasteSummary(5, 0, { planned: 90, length: 90, remainder: null }), '5 blocks, 90 of 90 minutes.');
    assert.equal(pasteSummary(1, 0, { planned: 110, length: 90, remainder: { kind: 'over', minutes: 20 } }), '1 block, 110 of 90 minutes, 20 over.');
    assert.equal(pasteSummary(5, 0, { planned: 75, length: null, remainder: null }), '5 blocks, 75 minutes.');
    assert.equal(pasteSummary(2, 3, { planned: 80, length: 90, remainder: { kind: 'unplanned', minutes: 10 } }), '2 blocks. The plan comes to 80 of 90 minutes.');
  });
});

describe('readPracticeList: nothing is dropped silently (ruling 10)', () => {
  it('keeps what fits of a long name and puts the rest in the text', () => {
    const long = `${'word '.repeat(40)}10`;
    const [block] = read(long).blocks;
    assert.ok(block.title.length <= MAX_TITLE_LEN && !block.title.endsWith(' '));
    assert.equal(block.minutes, 10);
    assert.equal(`${block.title} ${block.description}`, 'word '.repeat(40).trim());
  });
  it('lists text past the limit', () => {
    const line = 'x'.repeat(290);
    const reading = read(`Stations 20\n- ${line}\n- ${line}\n- third ${line}\n- short`);
    assert.equal(reading.blocks[0].description, `${line}\n${line}`);
    assert.ok(reading.blocks[0].description!.length <= MAX_TEXT_LEN);
    assert.deepEqual(reading.notAdded, [`third ${line}`, 'short']);
  });
  it('lists the lines past the 30-block ceiling, their text with them', () => {
    const reading = read('One 5\nTwo 5\nThree 5\n- with cones', { plan: planOf(MAX_BLOCKS - 2, 1) });
    assert.deepEqual(reading.blocks.map(b => b.title), ['One', 'Two']);
    assert.deepEqual(reading.notAdded, ['Three 5', '- with cones']);
  });
  it('reads a very long paste without failing', () => {
    const reading = read(Array.from({ length: 200_000 }, (_, i) => `Line ${i}`).join('\n'));
    assert.equal(reading.blocks.length, MAX_BLOCKS);
    assert.equal(reading.notAdded.length, 200_000 - MAX_BLOCKS);
    // A long rule inside a line, which an end-anchored pattern reads in quadratic time.
    const before = performance.now();
    read(`Warm-up ${'-'.repeat(50_000)} b 10`);
    assert.ok(performance.now() - before < 1000);
  });
});
