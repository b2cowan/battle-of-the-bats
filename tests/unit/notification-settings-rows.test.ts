import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NOTIFICATION_EVENT_LABELS, NOTIFICATION_SECTIONS, notificationShortLabel } from '../../lib/notification-labels.ts';
import type { NotificationEventType } from '../../lib/types.ts';
import { readCode, readSource } from './_source-code.ts';

const CLIENT = 'app/(consumer)/account/notifications/AccountNotificationsClient.tsx';

/** The quoted names in a `const NAME… = [ … ];` list, following one level of `...OTHER_LIST`. */
function listOf(src: string, name: string): string[] {
  const m = src.match(new RegExp(`const ${name}: NotificationEventType\\[\\] = \\[([\\s\\S]*?)\\];`));
  assert.ok(m, `${name} not found`);
  return [...m[1].matchAll(/'([a-z_]+)'/g)].map(x => x[1]);
}

/** Notification settings: rows by subject, each opening to its own switches (owner 2026-12-24). */
describe('Notification settings · the rows', () => {
  const src = readCode(CLIENT);
  const rowsAt = src.indexOf('const CLUB_ROWS');
  const rows = src.slice(rowsAt, src.indexOf('\n];', rowsAt));
  const namesIn = (list: string) =>
    [...list.matchAll(/\.\.\.([A-Z_]+)|'([a-z_]+)'/g)].flatMap(x => (x[1] ? listOf(src, x[1]) : [x[2]]));
  const clubRows = [...rows.matchAll(/eventTypes: \[([\s\S]*?)\]/g)].map(m => namesIn(m[1]));
  const inRows = clubRows.flat();

  it('the coach\'s "Your club" rows hold every club notice the card loads, each once', () => {
    // Read from the card's own list, so a notice added there and forgotten in the rows fails here.
    const all = src.match(/clubMoney \? \[([^\]]*)\]/);
    assert.ok(all, 'the card\'s own list of club notices was not found');
    const loaded = namesIn(all[1]);
    assert.ok(loaded.length > 20);
    assert.equal(new Set(inRows).size, inRows.length, 'a notice in two rows would have two switches');
    assert.deepEqual([...inRows].sort(), [...loaded].sort());
  });

  it('only the money row asks for money access, and it holds exactly the money holder\'s notices', () => {
    assert.equal(rows.split('money: true').length - 1, 1);
    assert.match(rows, /label: 'Money and bills'[\s\S]*eventTypes: \[\.\.\.CLUB_BILL_EVENTS, \.\.\.CLUB_MONEY_EVENTS, \.\.\.CLUB_HAND_BACK_EVENTS\],\s*money: true/);
    assert.match(src, /CLUB_ROWS\.filter\(r => clubMoney \|\| !r\.money\)/);
  });

  it('every row of the club admin\'s card has its sentence, and no notice sits in two rows', () => {
    for (const s of NOTIFICATION_SECTIONS) assert.ok(s.blurb.trim().endsWith('.'), s.label);
    const all = NOTIFICATION_SECTIONS.flatMap(s => s.eventTypes);
    assert.equal(new Set(all).size, all.length);
  });

  it('on a card no two notices share a name, and a notice with no short name keeps the bell\'s', () => {
    // The whole card, not one row: two rows can be open at once, and a switch is called by its notice's name.
    for (const card of [NOTIFICATION_SECTIONS.flatMap(s => s.eventTypes), inRows as NotificationEventType[]]) {
      const names = card.map(notificationShortLabel);
      assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
    }
    assert.equal(notificationShortLabel('club_event_team_moved'), 'Event moved');
    assert.equal(notificationShortLabel('score_submitted'), NOTIFICATION_EVENT_LABELS.score_submitted);
  });

  it('there is one list: no "Customize" fold, and an opened row switches one notice at a time', () => {
    assert.doesNotMatch(src, /Customize individual/);
    const groups = readSource('components/notifications/PreferenceGroups.tsx');
    assert.match(groups, /switches\(\[et\], name, \(channel, value\) => onToggle\(et, channel, value\)\)/);
    assert.doesNotMatch(groups, /labels\.join/);
  });

  it('a row\'s save and a notice\'s save never share a timer: a quick second press would drop the first', () => {
    const hook = readCode('components/notifications/useOrgPreferences.ts');
    assert.match(hook, /saveSoon\(`group:\$\{eventTypes\[0\]\}`, saveAll\)/);
    assert.match(hook, /saveSoon\(eventType, saveLatest\)/);
  });

  it('settings that never loaded leave the switches blank, and say so in plain, readable words', () => {
    const hook = readCode('components/notifications/useOrgPreferences.ts');
    assert.match(readCode('components/notifications/PreferenceGroups.tsx'), /const blank = loading \|\| loadFailed;/);
    assert.equal(src.split('loadFailed={p.loadFailed}').length, src.split('loading={p.loading}').length, 'every card passes it on');
    assert.doesNotMatch(hook, /setError\(e instanceof Error/);
    assert.match(readSource('app/(consumer)/account/notifications/AccountNotifications.module.css'), /--text-secondary: var\(--home-ink-soft\);/);
  });
});
