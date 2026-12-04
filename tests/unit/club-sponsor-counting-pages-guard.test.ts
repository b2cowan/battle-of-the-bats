import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SPONSORSHIPS_WORDS as W } from '../../lib/club-sponsorships-words.ts';
import { filesUnder, openingTags, parseProps, readCode, readSource } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * SPONSOR COUNTING, THE PAGE HALF (Club Website Enhancements Stage 5, Session 5B; plan §7 "Stage 5 asks S1–S18, RULED
 * 2026-12-03"; build prompt CLUB_WEBSITE_STAGE5_BUILD_PROMPT.md). The route half is club-sponsor-counting-guard.test.ts.
 *
 *   · S3: the sponsor link is unchanged — same address, new tab, `rel`, the screen reader's "opens in a new tab"; the note
 *     never holds the visitor up (no preventDefault, nothing awaited, a failure swallowed).
 *   · Exactly five places send (home strip, About list, a division's line, a tournament's strip, an event's line), each its
 *     own surface and target. No team page (S14). The event's line is 5D (S13), on a coming event only.
 *   · S4: the organizer's preview and the editor's home preview pass no `count`, so they send nothing; a browser that runs
 *     the club (marked by the admin layout; owner ruling 2026-12-03) sends nothing. No counting code reads a cookie.
 *   · "seen" is an IntersectionObserver: no timer and no scroll listener.
 *   · Never "people", "views", "reach" or "impressions" in a word the product shows.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const SPONSORS = 'components/public/ClubSponsors.tsx';
const SENDER = 'components/public/SponsorCountSender.tsx';
const MARK = 'components/admin/ClubStaffBrowserMark.tsx';
const COMPONENTS = ['ClubSponsorStrip', 'ClubSponsoredBy', 'ClubSponsorList'];

describe('the sponsor link is unchanged (S3)', () => {
  const code = readCode(SPONSORS);
  it('the same address, a new tab, the same rel and the screen reader\'s words', () => {
    const [link, ...more] = openingTags(code, 'a', SPONSORS);
    assert.equal(more.length, 0, 'one sponsor link, drawn once by Out');
    // The whole tag, pinned: `data-sponsor` (which sponsor a press was for) is the one thing 5B added.
    assert.equal(link,
      '<a href={sponsor.link} target="_blank" rel="noopener noreferrer sponsored" className={className} data-sponsor={sponsor.id}>');
    assert.match(code, /<span className=\{kit\.srOnly\}>, \{W\.opensNewTab\}<\/span>/);
  });
  it('a press never waits on the note and never stops the link', () => {
    const sender = readCode(SENDER);
    assert.doesNotMatch(sender, /preventDefault|stopPropagation|stopImmediatePropagation|await\s/);
    assert.match(sender, /keepalive: true/);
    assert.match(sender, /\.catch\(\(\) =>/, 'a failed note is swallowed');
  });
});

describe('exactly five places send, each its own page', () => {
  const pages = [...filesUnder('app', '.tsx'), ...filesUnder('components', '.tsx')];
  const counted: string[] = [];
  for (const f of pages) {
    const code = readCode(f);
    for (const name of [...COMPONENTS, 'ClubSiteHome']) {
      for (const tag of openingTags(code, name, f)) {
        const count = parseProps(tag).get('count');
        // The file, the component and the surface it counts for (a pass-through names none).
        if (count) counted.push(`${f} ${name} ${/surface: '(\w+)'/.exec(count)?.[1] ?? 'passes its count on'}`);
      }
    }
  }
  it('home, About, a division\'s line (schedule and standings), a tournament\'s strip and an event\'s line — nothing else', () => {
    assert.deepEqual(counted.sort(), [
      'app/[orgSlug]/about/page.tsx ClubSponsorList about',
      'components/public/ClubEventPageView.tsx ClubSponsoredBy event',
      'app/[orgSlug]/league/[seasonSlug]/schedule/page.tsx ClubSponsoredBy division',
      'app/[orgSlug]/league/[seasonSlug]/standings/page.tsx ClubSponsoredBy division',
      'app/[orgSlug]/page.tsx ClubSiteHome home',
      'components/public/ClubSiteHome.tsx ClubSponsorStrip passes its count on',
      'components/public/TournamentOverview.tsx ClubSponsorStrip tournament',
    ].sort());
  });
  it('the sender is mounted only by the three sponsor components, each inside its own area', () => {
    const users = pages.filter(f => /SponsorCountSender/.test(readCode(f)) && f !== SENDER);
    assert.deepEqual(users, [SPONSORS]);
    assert.equal((readCode(SPONSORS).match(/<SponsorCountSender page=\{count\} \/>/g) ?? []).length, 3);
  });
  it('no team page carries a sponsor; an event\'s line is the event view\'s, on a coming event only (5D, S13)', () => {
    for (const f of filesUnder('app/[orgSlug]/teams', '.tsx')) {
      assert.doesNotMatch(readCode(f), /ClubSponsor|SponsorCountSender/, f);
    }
    // The event's route files never draw or count a sponsor themselves: they hand the view the sponsors they read.
    for (const f of filesUnder('app/[orgSlug]/events', '.tsx')) {
      assert.doesNotMatch(readCode(f), /ClubSponsor|SponsorCountSender/, f);
    }
    const view = readCode('components/public/ClubEventPageView.tsx');
    assert.equal((view.match(/<ClubSponsoredBy/g) ?? []).length, 1, 'one line, drawn once');
    assert.match(view, /state === 'coming' && sponsors\.length > 0/, 'a cancelled event shows none');
    assert.match(view, /orgSlug \? \{ org: orgSlug, surface: 'event', target: e\.id \} : undefined/, 'with no club name (a preview) it counts nothing');
    // The sign-up page carries none, and the ended page shows nothing of the event.
    assert.doesNotMatch(readCode('app/[orgSlug]/events/[eventSlug]/sign-up/page.tsx'), /ClubSponsor|eventSponsorsFor/);
    assert.doesNotMatch(view.slice(view.indexOf('export function ClubEventEndedView')), /ClubSponsor|sponsors/, 'the ended page names no sponsor');
  });
});

describe('previews and the club\'s own browser send nothing (S4)', () => {
  it('the editor\'s home preview passes no count', () => {
    const preview = readCode('app/[orgSlug]/admin/public-site/preview/page.tsx');
    const [home] = openingTags(preview, 'ClubSiteHome');
    assert.ok(home, 'the preview draws the home');
    assert.equal(parseProps(home).has('count'), false);
  });
  it('the organizer\'s tournament preview passes no count', () => {
    assert.match(readCode('components/public/TournamentOverview.tsx'), /count=\{isPreview \? undefined : /);
  });
  it('the admin marks its browser, and the sender asks the mark before it sends anything', () => {
    assert.match(readCode('app/[orgSlug]/admin/layout.tsx'), /<ClubStaffBrowserMark orgSlug=\{orgSlug\} \/>/);
    assert.match(readCode(MARK), /localStorage\.setItem\(clubStaffMarkKey\(orgSlug\), '1'\)/);
    const sender = readCode(SENDER);
    const asked = sender.indexOf('isClubStaffBrowser(org)) return;');
    assert.ok(asked >= 0 && asked < sender.indexOf("send('open')"), 'a marked browser returns before the first note');
  });
  it('no counting code reads a cookie, and the note is sent without one or a referrer', () => {
    for (const f of [SENDER, MARK, 'lib/club-sponsor-counting.ts']) {
      assert.doesNotMatch(readCode(f), /document\.cookie|cookies\(|next\/headers|supabase|getSession|getUser/, f);
    }
    const sender = readCode(SENDER);
    assert.match(sender, /credentials: 'omit'/);
    assert.match(sender, /referrerPolicy: 'no-referrer'/);
  });
});

describe('"seen" is the area coming into view, once', () => {
  const sender = readCode(SENDER);
  it('an IntersectionObserver, no timer and no scroll listener', () => {
    assert.match(sender, /new IntersectionObserver\(/);
    assert.doesNotMatch(sender, /setTimeout|setInterval|requestAnimationFrame|'scroll'|onscroll/);
  });
  it('the open and "seen" are each gated in a ref keyed by the page; "seen" disconnects on its first sighting', () => {
    assert.match(sender, /const key = sponsorPageKey\(here\);\s+if \(opened\.current\(key\)\) send\('open'\);/);
    assert.match(sender, /if \(seen\.current\(key\)\) send\('seen'\);\s+watch\?\.disconnect\(\);/);
    assert.match(sender, /\}, \[org, surface, target\]\);/, 'the effect re-runs only for a new page');
  });
});

describe('the Sponsors tab\'s line never costs the tab its read', () => {
  it('a failed counting read is reported and read as no line (/review 5B)', () => {
    const read = readCode('lib/club-sponsor-counting-server.ts');
    assert.match(read, /catch \(err\) \{\s+await captureError\(err, [^)]*\);\s+return null;/);
    assert.match(readCode('components/admin/kit/club/sponsorships/SponsorsScreen.tsx'), /\{data\.counting && <p className=\{css\.note\}>/);
  });
});

describe('the words never claim people', () => {
  const NEVER = /\b(people|person|views?|viewers?|reach|impressions?|visitors?)\b/i;
  it('the Sponsors tab\'s counting line', () => {
    for (const s of [W.sponsors.countingStarts, W.sponsors.countingSince('Dec 3, 2026', 0, false),
      W.sponsors.countingSince('Dec 3, 2026', 1, false), W.sponsors.countingSince('Mar 1, 2026', 12, true)]) {
      assert.doesNotMatch(s, NEVER, s);
    }
  });
  it('the line reads as drawn, and never a bare zero', () => {
    assert.equal(W.sponsors.countingSince('Dec 3, 2026', 4, false), 'Counting started Dec 3, 2026. 4 clicks so far.');
    assert.doesNotMatch(W.sponsors.countingSince('Dec 3, 2026', 0, false), /\b0\b/);
  });
  it('the privacy sentence says what the count is, and keeps its two honest edges', () => {
    const privacy = readSource('lib/legal-documents/privacy/2026-12-02.md');
    const bullet = privacy.slice(privacy.indexOf('- **Sponsor counts.**'), privacy.indexOf('## 5.'));
    assert.match(bullet, /holds no name, internet address, device or cookie and is not tied to a person/);
    assert.match(bullet, /server logs can include an internet\s+address for 90 days/);
    assert.match(bullet, /an error report, if the count fails, for 30 days/);
    assert.doesNotMatch(bullet, /nothing is (logged|sent)/i);
    assert.match(privacy, /A sponsor's daily counts \(§4\) are kept with the sponsor's record and deleted\s+with it or with the organization\./);
  });
});
