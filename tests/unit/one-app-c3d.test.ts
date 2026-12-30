import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { NOTIFICATION_EVENT_LABELS } from '../../lib/notification-labels.ts';
import { filesUnder, readCode, readSource } from './_source-code.ts';

/**
 * One app C3, Session C3-D: the notification list's rows on a phone (owner rulings 9 and 10 of 2026-12-23; the asks of
 * 2026-12-30: a computer keeps its rows and emoji, and each kind of row has one line icon; and, the same day, no chevron and
 * edge to edge at phone width). One list, drawn by the Inbox,
 * the coach's Notifications (Premium and free) and the club admin's. On screen, the layout sweep's `one-app-inbox-owner`
 * and `one-app-inbox-owner-open` hold the folded and the opened list.
 */
const BODY = readCode('components/notifications/NotificationFeedBody.tsx');
const MESSAGE = readCode('components/notifications/NotificationMessage.tsx');
const ICONS = readCode('components/notifications/NoticeLineIcon.tsx');
const CSS = readSource('components/notifications/notifications-page.module.css').replace(/\/\*[\s\S]*?\*\//g, '');

/** The body of the first rule for `selector` inside the 900 block that holds it. */
const at900 = (selector: string) => {
  const blocks = CSS.split('@media (max-width: 900px) {').slice(1).map(b => b.split(/\n\}/)[0]);
  return blocks.find(b => b.includes(`\n  ${selector} {`))?.split(`\n  ${selector} {`)[1].split('}')[0] ?? '';
};

describe('every kind of row has a line icon', () => {
  it('the table is typed over every kind, so a new one fails the build', () => {
    assert.match(ICONS, /export const NOTICE_LINE_ICONS: Record<InboxEventType, LucideIcon> = \{/);
    const table = ICONS.slice(ICONS.indexOf('NOTICE_LINE_ICONS: Record'), ICONS.indexOf('};'));
    const kinds = [...table.matchAll(/^\s{2}([a-z_]+):\s+[A-Z]\w+,/gm)].map(m => m[1]).sort();
    assert.deepEqual(kinds, Object.keys(NOTIFICATION_EVENT_LABELS).sort());
  });

  it('a kind this build does not know draws the bell', () => {
    assert.match(ICONS, /\[eventType\] \?\? Bell;/);
  });
});

describe('a phone draws no emoji, and a computer keeps its own', () => {
  it('the list and the opened notice pick by width', () => {
    assert.match(BODY, /const phone = useIsPhoneNav\(\);/);
    assert.match(BODY, /=> phone\s*\? <span className=\{styles\.tile\}><NoticeLineIcon eventType=\{eventType\} \/>\{unread && unreadDot\}<\/span>\s*: <span className=\{styles\.icon\}>\{iconFor\(eventType\)\}<\/span>;/);
    assert.equal(BODY.match(/iconFor\(/g)?.length, 1, 'the emoji is drawn in one place, on a computer');
    assert.match(MESSAGE, /\{phone\s*\? <span className=\{styles\.lineIcon\}>/);
    assert.equal(MESSAGE.match(/iconFor\(/g)?.length, 1);
  });

  it('the trophy FieldLogicHQ writes into a title goes on a phone; an organizer\'s own emoji stays', () => {
    assert.match(BODY, /\{phone \? phoneNoticeTitle\(n\) : n\.title\}/);
    assert.match(MESSAGE, /: phone \? phoneNoticeTitle\(lead\) : lead\.title;/);
    assert.match(ICONS, /TITLE_OPENS_WITH_EMOJI\.has\(n\.eventType\)/);
    // Every title the product writes with an emoji in front is one of the kinds the phone takes it off.
    const written = ['lib/schedule-words.ts', 'lib/champions-notify.ts', 'lib/fan-notify.ts'];
    const openers = [...filesUnder('lib', '.ts')].filter(f => /(?:title|Title)\b[^\n]*[:=]\s*[^\n]*['`]\p{Emoji_Presentation}/u.test(readSource(f)) && !/help-content|email/.test(f));
    assert.deepEqual(openers.sort(), written.sort());
  });

  it('the emoji table is read by three files only', () => {
    const readers = [...filesUnder('app', '.tsx'), ...filesUnder('components', '.tsx'), ...filesUnder('lib', '.ts')]
      .filter(f => f !== 'lib/notification-view.ts')
      .filter(f => /import \{[^}]*\b(iconFor|EVENT_ICONS)\b[^}]*\} from '(@\/lib|\.|\.\.)\/notification-view'/.test(readSource(f)))
      .sort();
    assert.deepEqual(readers, [
      'components/notifications/NotificationDrawer.tsx',
      'components/notifications/NotificationFeedBody.tsx',
      'components/notifications/NotificationMessage.tsx',
    ]);
  });
});

describe('the phone\'s row', () => {
  it('no chevron ends a row, since every row opens; Done does, where there is one (owner 2026-12-30)', () => {
    assert.match(BODY, /\{phone \? done : isUnread && unreadDot\}/);
    assert.equal(BODY.match(/<ChevronRight/g)?.length, 1, 'the bundle\'s, on a computer');
    assert.match(BODY, /\{!phone && \(\s*<>\s*<ChevronRight/);
    assert.match(BODY, /\{isAct && !phone \? \(/, 'Done rides the time\'s line on a computer only');
    assert.match(at900('.clearBtn'), /align-self: center/);
  });

  it('the unread dot sits on the tile\'s corner, for a row and a bundle', () => {
    assert.match(BODY, /<NoticeLineIcon eventType=\{eventType\} \/>\{unread && unreadDot\}<\/span>/);
    assert.match(BODY, /\{mark\(n\.eventType, isUnread\)\}/);
    assert.match(BODY, /\{mark\(eventType, anyMemberUnread\)\}/);
    assert.match(CSS, /\.tile \.dot \{\s*position: absolute;/);
  });

  it('at 640 and under the list runs edge to edge, each level cancelling only its own parent\'s padding (K-35)', () => {
    const at640 = CSS.split('@media (max-width: 640px) {')[1]?.split(/\n\}/)[0] ?? '';
    assert.match(at640, /\.list \{\s*margin-inline: -1rem;\s*border-inline: 0;\s*border-radius: 0;/);
    assert.match(at640, /\.pageInGutter \{ margin-inline: -1rem; \}/);
    // Only the two shells that pad their pages wear it; on the app and the free portal it would push the page off the glass.
    assert.match(readCode('components/notifications/NotificationsPageContent.tsx'), /styles\.pageInGutter/);
    assert.match(readCode('components/coaches/CoachNotificationsPage.tsx'), /free \? `\$\{feedStyles\.page\} \$\{feedStyles\.freeCoachPage\}` : `\$\{feedStyles\.page\} \$\{feedStyles\.pageInGutter\} /);
    assert.doesNotMatch(readCode('components/consumer/InboxClient.tsx'), /pageInGutter/);
  });

  it('the club admin\'s page has one row above the list: Mark all read stands beside the switch (owner 2026-12-30)', () => {
    const page = readCode('components/notifications/NotificationsPageContent.tsx');
    assert.doesNotMatch(page, /markAllRead|actions=/, 'nothing in a header row of its own');
    const row = BODY.slice(BODY.indexOf('{toolbar ?? <div'), BODY.indexOf('ref={listRef}'));
    assert.match(row, /feed\.anyUnread && \(\s*<button type="button" className=\{styles\.markAllBtn\} onClick=\{feed\.markAllRead\}>/);
  });

  it('two lines of the message for every kind; the title is never cut', () => {
    assert.match(at900('.itemBody'), /-webkit-line-clamp: 2;/);
    assert.match(CSS, /\n {2}\.itemTitle,\n {2}\.itemTime \{ overflow-wrap: anywhere; \}/, 'a long word wraps, never runs under Done');
    assert.doesNotMatch(CSS, /\.itemTitle[^{}]*\{[^}]*(line-clamp|ellipsis|nowrap)/);
    assert.doesNotMatch(CSS.split('@media (max-width: 900px)')[0], /line-clamp/, 'a computer is unchanged');
  });

  it('the finger floor reaches 900', () => {
    assert.match(CSS, /@media \(max-width: 900px\) \{\s*\.segBtn,\s*\.loadMoreBtn,\s*\.markAllBtn,\s*\.clearBtn \{\s*min-height: var\(--tap-min, 44px\);/);
  });
});

describe('Needs attention shows three, then "Show all N"', () => {
  it('folds on a phone, in the All view, past three, until opened', () => {
    assert.match(BODY, /const NEEDS_FOLD = 3;/);
    assert.match(BODY, /const folded = phone && !needsOpen && filter === 'all' && needsAttention\.length > NEEDS_FOLD;/);
    assert.equal(BODY.match(/setNeedsOpen\(/g)?.length, 1, 'nothing closes it again');
  });

  it('the button says the heading\'s own number, and hands its focus to the first row it reveals', () => {
    assert.match(BODY, /<span className=\{styles\.sectionCount\}>\{needsAttention\.length\}<\/span>/);
    assert.match(BODY, /Show all \{needsAttention\.length\}/);
    assert.match(BODY, /\.map\(\(n, i\) => row\(n, true, i === NEEDS_FOLD\)\)/);
    assert.match(BODY, /ref=\{firstRevealed \? revealedRef : undefined\}/);
    assert.match(BODY, /if \(needsOpen\) revealedRef\.current\?\.focus\(/);
  });
});
