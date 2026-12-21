// A CLUB'S OWN INSTAGRAM POST SHOWN IN PLACE, BEHIND A TAP (Club Website Stage 4 add-on, 2026-12-04). The build-enforced half of
// /legal's MUSTs (docs/agents/legal/CLUB_WEBSITE_INSTAGRAM_EMBED_REVIEW.md) and the owner's rulings (frame only; accept and tidy):
//   · the decision (MUST 12) over every input, and the policy switch (MUST 9: null = no button anywhere);
//   · the two boxes' records (stamps kept, re-stamped, cleared);
//   · Instagram's script, its blockquote, oEmbed and any Meta call never appear in app code (frame only; MUST 7);
//   · the frame and the decision live only on the post's own page and the add window's preview (MUST 6);
//   · the panel writes no storage, counts nothing, and takes Instagram's message only from Instagram's own frame (MUST 4, 7).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { filesUnder, readCode, readSource } from './_source-code.ts';
import {
  INSTAGRAM_POLICY_VERSION, boxRecord, instagramBoxOffered, instagramBoxOn, linkRecords, type InstagramRecord,
} from '../../lib/club-news-instagram.ts';
import { cleanNewsLink } from '../../lib/club-news-rules.ts';
import { NEWS_INSTAGRAM_VERSION, NEWS_OWN_POST_VERSION } from '../../lib/club-news-words.ts';
import { isPublishedVersion } from '../../lib/legal-documents.ts';
import { measuredHeight } from '../../lib/instagram-frame-message.ts';

const IG = 'https://www.instagram.com/p/DCx4kQ2vL9a/';
const FULL: InstagramRecord = {
  linkUrl: IG, ownPostAt: '2026-12-04T15:00:00Z', ownPostVersion: NEWS_INSTAGRAM_VERSION,
  nobodyAt: '2026-12-04T15:00:00Z', nobodyVersion: NEWS_INSTAGRAM_VERSION,
};
const OK = { record: FULL, switchedOff: false, policyOn: true, familiesEmail: 'info@club.example.test' };

describe('MUST 12: the page decides at render, from the stored record', () => {
  it('offers the box only when every input holds', () => {
    assert.deepEqual(instagramBoxOffered(OK), { kind: 'p', code: 'DCx4kQ2vL9a' });
  });
  it('no button for any one input missing', () => {
    const cases: Array<[string, Parameters<typeof instagramBoxOffered>[0]]> = [
      ['a Facebook link', { ...OK, record: { ...FULL, linkUrl: 'https://www.facebook.com/reel/987' } }],
      ['no link', { ...OK, record: { ...FULL, linkUrl: null } }],
      ['the own-post tick unticked', { ...OK, record: { ...FULL, ownPostAt: null, ownPostVersion: null } }],
      ['the second box unticked', { ...OK, record: { ...FULL, nobodyAt: null, nobodyVersion: null } }],
      ['saved before the build (the Facebook words on the tick, no second box)', { ...OK, record: { ...FULL, ownPostVersion: NEWS_OWN_POST_VERSION, nobodyAt: null, nobodyVersion: null } }],
      ['the second box on other words', { ...OK, record: { ...FULL, nobodyVersion: 'instagram-embed 2026-01-01' } }],
      ['the tick on other words', { ...OK, record: { ...FULL, ownPostVersion: NEWS_OWN_POST_VERSION } }],
      ['switched off by our staff (MUST 14)', { ...OK, switchedOff: true }],
      ['the policy switch off (MUST 9)', { ...OK, policyOn: false }],
      ['no families’ email (MUST 13 b)', { ...OK, familiesEmail: null }],
      ['an empty families’ email', { ...OK, familiesEmail: '' }],
    ];
    for (const [why, input] of cases) assert.equal(instagramBoxOffered(input), null, why);
  });
});

describe('MUST 9: policy first', () => {
  const TEST = { STRIPE_SECRET_KEY: 'sk_test_x' };
  const LIVE = { STRIPE_SECRET_KEY: 'sk_live_x' };
  it('null means no button anywhere, a test key included', () => {
    assert.equal(instagramBoxOn(TEST, null), false);
    assert.equal(instagramBoxOn(LIVE, null), false);
    assert.equal(instagramBoxOn({}, null), false);
  });
  it('a live key opens only once the dated versions are in force; a test key (dev, staging) at once', () => {
    if (INSTAGRAM_POLICY_VERSION === null) return;
    assert.equal(instagramBoxOn(LIVE, INSTAGRAM_POLICY_VERSION, '2026-01-01'), false);
    assert.equal(instagramBoxOn(TEST, INSTAGRAM_POLICY_VERSION, '2026-01-01'), true);
    assert.equal(instagramBoxOn(LIVE, '2099-01-01', '2098-12-31'), false);
  });
  it('the switch names a registered version of the Terms, the Privacy Policy and the Data Terms', () => {
    if (INSTAGRAM_POLICY_VERSION === null) return;
    for (const page of ['terms', 'privacy', 'data-terms'] as const) {
      assert.ok(isPublishedVersion(page, INSTAGRAM_POLICY_VERSION), `${page} ${INSTAGRAM_POLICY_VERSION}`);
    }
  });
  it('the frozen texts carry the embed words (Privacy bullet, Data Terms sentence, Terms sentence, Subprocessors bullet)', () => {
    if (INSTAGRAM_POLICY_VERSION === null) return;
    const v = INSTAGRAM_POLICY_VERSION;
    assert.match(readSource(`lib/legal-documents/privacy/${v}.md`), /Instagram posts a club shows/);
    assert.match(readSource(`lib/legal-documents/data-terms/${v}.md`), /An Instagram post your organization shows on a news post/);
    assert.match(readSource(`lib/legal-documents/terms/${v}.md`), /If you show one of your own social media posts on a news post/);
  });
});

describe('the two boxes’ records', () => {
  const now = '2026-12-05T10:00:00Z';
  const ig = cleanNewsLink(IG);
  const fb = cleanNewsLink('https://www.facebook.com/KestrelBay/posts/pfbid0abc');
  it('an Instagram link stamps both boxes with the Instagram words version; a Facebook link only the tick, with its own', () => {
    assert.deepEqual(linkRecords(ig, true, true, null, now), {
      link_own_post_at: now, link_own_post_version: NEWS_INSTAGRAM_VERSION, link_nobody_said_no_at: now, link_nobody_said_no_version: NEWS_INSTAGRAM_VERSION,
    });
    assert.deepEqual(linkRecords(fb, true, true, null, now), {
      link_own_post_at: now, link_own_post_version: NEWS_OWN_POST_VERSION, link_nobody_said_no_at: null, link_nobody_said_no_version: null,
    });
  });
  it('keeps a stamp while the same link stays ticked under the same words; re-stamps on a new link or new words; clears when unticked', () => {
    const was = '2026-12-04T09:00:00Z';
    const existing = { link_url: IG, link_own_post_at: was, link_own_post_version: NEWS_INSTAGRAM_VERSION, link_nobody_said_no_at: was, link_nobody_said_no_version: NEWS_INSTAGRAM_VERSION };
    assert.equal(linkRecords(ig, true, true, existing, now).link_nobody_said_no_at, was);
    assert.equal(linkRecords(ig, true, true, existing, now).link_own_post_at, was);
    assert.equal(linkRecords(cleanNewsLink('https://www.instagram.com/reel/Zz9/'), true, true, existing, now).link_nobody_said_no_at, now);
    // A post saved before the build: its tick named the Facebook-era words, so ticking under the new words stamps it again.
    assert.equal(linkRecords(ig, true, true, { ...existing, link_own_post_version: NEWS_OWN_POST_VERSION }, now).link_own_post_at, now);
    assert.deepEqual(linkRecords(ig, true, false, existing, now).link_nobody_said_no_at, null);
    assert.deepEqual(linkRecords(null, true, true, existing, now), {
      link_own_post_at: null, link_own_post_version: null, link_nobody_said_no_at: null, link_nobody_said_no_version: null,
    });
    assert.deepEqual(boxRecord(IG, true, 'v', { url: IG, at: was, version: 'v' }, now), { at: was, version: 'v' });
  });
  it('the save writes both boxes through linkRecords, and the route passes the second box', () => {
    const desk = readCode('lib/club-news-desk.ts');
    assert.match(desk, /\.\.\.linkRecords\(link, input\.ownPost === true, input\.nobodySaidNo === true,/);
    assert.match(readCode('components/admin/kit/club/news/NewsWindows.tsx'), /nobodySaidNo: !!igPost && nobodySaidNo/);
  });
});

describe('frame only: nothing of Instagram’s script, no oEmbed, no Meta call (owner ruling 2026-12-04; MUST 7)', () => {
  const CODE = [...filesUnder('app', '.ts'), ...filesUnder('app', '.tsx'), ...filesUnder('components', '.ts'), ...filesUnder('components', '.tsx'),
    ...filesUnder('lib', '.ts'), ...filesUnder('lib', '.tsx'), 'proxy.ts', 'next.config.ts'];
  it('no embed.js, instgrm, instagram-media, api/oembed, graph.facebook.com or instagram_oembed anywhere in app code', () => {
    for (const f of CODE) {
      assert.doesNotMatch(readCode(f), /embed\.js|instgrm|instagram-media|api\/oembed|graph\.facebook\.com|instagram_oembed/i, f);
    }
  });
  it('the frame address has one builder, with no caption and no query', () => {
    const builders = CODE.filter(f => /https:\/\/www\.instagram\.com\/\$\{/.test(readCode(f)));
    assert.deepEqual(builders, ['lib/club-news-rules.ts']);
    const rules = readCode('lib/club-news-rules.ts');
    assert.match(rules, /return `https:\/\/www\.instagram\.com\/\$\{post\.kind\}\/\$\{post\.code\}\/embed\/`;/);
    assert.doesNotMatch(rules, /captioned/);
  });
});

describe('MUST 6: only on the post’s own page and in the add window’s preview', () => {
  const ALLOWED = new Set([
    'app/[orgSlug]/news/[postId]/page.tsx', // the post's own page: decides (MUST 12) and mounts the panel
    'components/public/InstagramPanel.tsx', // the panel
    'components/admin/kit/club/news/InstagramPreview.tsx', // "Check how it looks"
    'components/admin/kit/club/news/NewsWindows.tsx', // Write a post mounts the preview
    'lib/use-instagram-frame.tsx', // the one frame
    'lib/club-news-rules.ts', // the address builder
    'lib/club-news-instagram.ts', // the decision
    'lib/club-news-instagram-server.ts', // the fresh record read
  ]);
  it('nothing else mounts the frame, builds its address or reads the decision (cards, home, team, sponsor, share image, email, calendar, PDF)', () => {
    const files = [...filesUnder('app', '.tsx'), ...filesUnder('app', '.ts'), ...filesUnder('components', '.tsx'), ...filesUnder('lib', '.ts'), ...filesUnder('lib', '.tsx')];
    for (const f of files) {
      if (ALLOWED.has(f)) continue;
      assert.doesNotMatch(readCode(f), /\bInstagramPanel\b|\bInstagramPreview\b|\buseInstagramFrame\b|\binstagramFrameSrc\b|\binstagramBoxOffered\b|\breadInstagramRecord\b|instagram\.com\/(p|reel)\//, f);
    }
  });
  it('the cached News core the cards, the home and team pages read never carries the second box', () => {
    assert.doesNotMatch(readCode('lib/club-news-server.ts'), /link_nobody_said_no/);
  });
  it('the post page decides from the fresh record, keeps the plain link under the panel, widens the email lookup and the take-down line', () => {
    const page = readCode('app/[orgSlug]/news/[postId]/page.tsx');
    assert.match(page, /post\.photos\.length > 0 \|\| ig \? usableContactEmail/);
    assert.match(page, /const policyOn = instagramBoxOn\(\);\s*const ig = policyOn && post\.link\?\.network === 'instagram'\s*\? await readInstagramRecord\(org\.id, post\.id\)\.catch\(/);
    assert.match(page, /could not be read; showing the plain link[^\n]*\n\s*return null;/, 'a failed read fails closed to the plain link (MUST 10)');
    assert.match(page, /instagramBoxOffered\(\{ \.\.\.ig, policyOn, familiesEmail: email \}\)/);
    assert.ok(page.indexOf('<InstagramPanel') < page.indexOf('<a href={post.link.url}'), 'the panel sits above the plain link (MUST 3)');
    assert.match(page, /\(post\.photos\.length > 0 \|\| igPost\) && \(\s*<NewsTakeDownLine/);
    assert.match(page, /robots: \{ index: false/);
  });
});

describe('the panel: per tap, never remembered, never counted (MUST 4, 5, 7)', () => {
  const PANEL = ['lib/use-instagram-frame.tsx', 'lib/instagram-frame-message.ts', 'components/public/InstagramPanel.tsx', 'components/admin/kit/club/news/InstagramPreview.tsx'];
  it('writes no storage, no cookie, no address state; sends nothing', () => {
    for (const f of PANEL) {
      assert.doesNotMatch(readCode(f), /localStorage|sessionStorage|document\.cookie|history\.(push|replace)State|useRouter|useSearchParams|\bfetch\(|sendBeacon|XMLHttpRequest|console\./, f);
    }
  });
  it('takes Instagram’s message only from Instagram’s own frame, reads only its height, and cleans up', () => {
    const hook = readCode('lib/use-instagram-frame.tsx');
    assert.match(readCode('lib/instagram-frame-message.ts'), /export const INSTAGRAM_ORIGIN = 'https:\/\/www\.instagram\.com';/);
    assert.match(hook, /if \(e\.origin !== INSTAGRAM_ORIGIN\) return;/);
    assert.match(hook, /if \(!win \|\| e\.source !== win\) return;/);
    assert.match(hook, /return \(\) => window\.removeEventListener\('message', onMessage\);/);
    assert.match(hook, /return \(\) => window\.clearTimeout\(timer\);/);
    assert.match(hook, /referrerPolicy="strict-origin"/);
    assert.doesNotMatch(hook, /min-?width/i);
  });
  it('locks the box down: it can never move the club’s page, yet still sizes, plays and opens Instagram in a new tab', () => {
    const hook = readCode('lib/use-instagram-frame.tsx');
    const m = hook.match(/export const INSTAGRAM_FRAME_SANDBOX = '([^']+)';/);
    assert.ok(m, 'the sandbox is one named setting');
    const flags = m![1].split(' ');
    assert.match(hook, /sandbox=\{INSTAGRAM_FRAME_SANDBOX\}/);
    // Without allow-same-origin Instagram's sizing message comes from origin "null" and every box stays 2 px tall.
    for (const needed of ['allow-scripts', 'allow-same-origin', 'allow-popups', 'allow-popups-to-escape-sandbox']) {
      assert.ok(flags.includes(needed), `${needed} is needed`);
    }
    for (const flag of flags) {
      assert.doesNotMatch(flag, /top-navigation|allow-modals|allow-forms|allow-downloads|pointer-lock|orientation-lock/, `${flag} would loosen the lock`);
    }
  });
  it('reads a MEASURE height and nothing else', () => {
    assert.equal(measuredHeight('{"type":"MEASURE","details":{"height":612.4}}'), 613);
    assert.equal(measuredHeight({ type: 'MEASURE', details: { height: 540 } }), 540);
    assert.equal(measuredHeight('{"type":"LOADING"}'), null);
    assert.equal(measuredHeight('{"type":"MEASURE","details":{"height":2}}'), null, 'a 2 px dead post is no box');
    assert.equal(measuredHeight('not json'), null);
    assert.equal(measuredHeight(null), null);
  });
});

describe('MUST 11 and MUST 14', () => {
  it('no Instagram words claim our roster check reads the post', () => {
    const words = readSource('lib/club-news-words.ts');
    const ig = words.slice(words.indexOf('export const NEWS_INSTAGRAM_VERSION'), words.indexOf('/** Why a win came down by itself'));
    assert.doesNotMatch(ig, /roster|we check|names? a player/i);
  });
  it('the switch-off is keyed by club and code, and the club side never switches it back on', () => {
    const server = readCode('lib/club-news-instagram-server.ts');
    assert.match(server, /\.eq\('org_id', orgId\)\.eq\('instagram_code', code\)\.not\('taken_off_at', 'is', null\)\.is\('put_back_at', null\)/);
    for (const f of [...filesUnder('app/api/admin', '.ts'), ...filesUnder('components/admin', '.tsx'), 'lib/club-news-desk.ts']) {
      assert.doesNotMatch(readCode(f), /switchInstagramOn|news_instagram_staff_requests/, f);
    }
  });
});
