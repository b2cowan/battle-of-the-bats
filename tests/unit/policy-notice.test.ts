import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEGAL_DOCUMENTS, DATA_TERMS_VERSIONS, currentVersion, inForceAt, nextUpcomingVersion, pageVersionInForce, upcomingVersions,
} from '../../lib/legal-documents.ts';
import {
  NOTICE_DOCUMENTS, POLICY_NOTICE_LATE_DAYS, STALE_CLAIM_MS, noticeNewUse, policyNoticeEmail, policyNoticeFor,
  policyNoticeSubject, sendByDate, stillOwed,
} from '../../lib/policy-notice-words.ts';
import { addCalendarDays } from '../../lib/timezone.ts';
import { filesUnder, readCode, readSource } from './_source-code.ts';

/**
 * THE POLICY NOTICE AND THE UPCOMING VERSION (Club Website Stage 3, Session 3A2; Privacy §13; owner rulings 2026-11-27: "3A2 is
 * A", a missed send = move the date later, the date set at the release). Build prompt item 5's guards:
 *   · an upcoming version is readable at its address and is not in force until its date;
 *   · the email names every document whose version is upcoming;
 *   · nothing sends without the press;
 *   · a second press sends nobody twice.
 * Fixtures (not the real dates) drive the date rules, so they hold whatever date the release sets.
 */

const withTerms = <T>(terms: string[], dataTerms: string[], privacy: string[], run: () => T): T => {
  const saved = { t: LEGAL_DOCUMENTS.terms.published, p: LEGAL_DOCUMENTS.privacy.published, d: DATA_TERMS_VERSIONS.splice(0) };
  LEGAL_DOCUMENTS.terms.published = terms.map(version => ({ version, sha256: 'x' }));
  LEGAL_DOCUMENTS.privacy.published = privacy.map(version => ({ version, sha256: 'x' }));
  DATA_TERMS_VERSIONS.push(...dataTerms.map(version => ({ version, sha256: 'x' })));
  try { return run(); } finally {
    LEGAL_DOCUMENTS.terms.published = saved.t;
    LEGAL_DOCUMENTS.privacy.published = saved.p;
    DATA_TERMS_VERSIONS.splice(0, DATA_TERMS_VERSIONS.length, ...saved.d);
  }
};

/** The registry as frozen: the photo versions are upcoming on any day before their date, whatever date the release sets. */
const photoNotice = () => {
  const date = LEGAL_DOCUMENTS.privacy.published.map(p => p.version).sort().at(-1)!;
  return policyNoticeFor(addCalendarDays(date, -40));
};

describe('an upcoming version is readable at its address and is not in force until its date', () => {
  it('the version in force is the newest dated today or earlier; the later one waits', () => {
    withTerms(['2027-01-01', '2027-03-01'], ['2027-01-01', '2027-03-01'], ['2027-01-01', '2027-03-01'], () => {
      for (const doc of ['terms', 'privacy'] as const) {
        assert.equal(inForceAt(doc, '2027-02-28'), '2027-01-01', doc);
        assert.equal(currentVersion(doc, {}, '2027-02-28'), '2027-01-01', `${doc}: a door records the version in force that day`);
        assert.deepEqual(upcomingVersions(doc, '2027-02-28'), ['2027-03-01']);
        // It takes over BY ITSELF on its own date — no release lands that day.
        assert.equal(inForceAt(doc, '2027-03-01'), '2027-03-01', doc);
        assert.deepEqual(upcomingVersions(doc, '2027-03-01'), []);
      }
      assert.equal(pageVersionInForce('data-terms', '2027-02-28'), '2027-01-01', 'the Data Terms follow the Terms in force');
      assert.equal(nextUpcomingVersion('data-terms', '2027-02-28'), '2027-03-01');
      assert.equal(pageVersionInForce('data-terms', '2027-03-01'), '2027-03-01');
    });
  });

  it('the list and the Payments Terms never carry an upcoming version', () => {
    assert.deepEqual(upcomingVersions('subprocessors', '2000-01-01'), []);
    assert.deepEqual(upcomingVersions('payments', '2000-01-01'), []);
  });

  it('the page serves an upcoming version at its own address, "Takes effect", and the page in force names it', () => {
    // lib/legal-page-data.ts is server-only (it reads the files), so its three branches are held by their lines.
    const data = readCode('lib/legal-page-data.ts');
    assert.match(data, /if \(v > current \? !upcoming\.includes\(v\)/);
    assert.match(data, /if \(v > current\) return \{ \.\.\.base, takesEffectText: longDate\(v\) \};/);
    assert.match(data, /upcoming: next \? \{ text: legalUpcomingLine\(longDate\(next\)\), href: legalPagePath\(doc, next\) \} : null/);
    const words = readCode('lib/legal-words.ts');
    assert.match(words, /`Takes effect \$\{dateText\}`/);
    assert.match(words, /`A new version takes effect on \$\{dateText\}\.`/);
    assert.match(words, /LEGAL_READ_UPCOMING = 'Read it\.'/);
    assert.match(readCode('components/legal/LegalDocRoute.tsx'), /upcoming=\{data\.upcoming\}/);
  });

  it('the three dated pages are asked on every request, so the switch-over needs no build', () => {
    for (const doc of ['terms', 'privacy', 'data-terms']) {
      const page = readCode(`app/legal/${doc}/[version]/page.tsx`);
      assert.match(page, /export const dynamic = 'force-dynamic';/, doc);
      assert.equal(/generateStaticParams/.test(page), false, `${doc}: a prerendered version page would freeze "upcoming" at build time`);
      assert.match(readCode(`app/legal/${doc}/page.tsx`), /force-dynamic/, doc);
    }
  });
});

describe('the email names every document whose version is upcoming', () => {
  it('the photo notice: all three documents, each linked at its own address, in the approved words', () => {
    const notice = photoNotice();
    assert.ok(notice);
    assert.deepEqual(notice.documents, [...NOTICE_DOCUMENTS]);
    assert.equal(notice.key, `policies:${notice.effectiveOn}`);
    const mail = policyNoticeEmail(notice, 'https://example.test', notice.effectiveOn);
    assert.ok(mail, 'approved words cover the frozen photo versions');
    assert.match(mail.subject, /^FieldLogicHQ: our Privacy Policy and Terms change on [A-Z][a-z]+ \d{1,2}, \d{4}$/);
    for (const [doc, title] of [['privacy', 'Privacy Policy'], ['terms', 'Terms of Service'], ['data-terms', 'Data Terms for organizations']]) {
      assert.ok(mail.html.includes(`href="https://example.test/legal/${doc}/${notice.effectiveOn}"`), doc);
      assert.ok(mail.html.includes(`>${title}</a>`), title);
    }
    assert.match(mail.html, /new versions of our Privacy Policy, Terms of Service and Data Terms for organizations take effect\./);
    assert.match(mail.html, /can show team photos on their website/);
    assert.match(mail.html, /take sign-ups from people who have no account. Clubs can use team photos and club events from /);
    assert.match(mail.html, /privacy@fieldlogichq\.ca/);
  });

  it('only the documents that change that day', () => {
    withTerms(['2027-01-01'], ['2027-01-01'], ['2027-01-01', '2027-03-01'], () => {
      const notice = policyNoticeFor('2027-01-15');
      assert.deepEqual(notice?.documents, ['privacy']);
      assert.equal(policyNoticeSubject(notice!, '2027-01-15'), 'FieldLogicHQ: our Privacy Policy change on March 1, 2027');
    });
  });

  it('no notice when nothing is upcoming', () => {
    withTerms(['2027-01-01'], ['2027-01-01'], ['2027-01-01'], () => assert.equal(policyNoticeFor('2027-01-15'), null));
  });

  it('the next policy change cannot carry this one’s sentence: words are keyed by the texts, and none means no email', () => {
    withTerms(['2027-01-01', '2027-03-01'], ['2027-03-01'], ['2027-03-01'], () => {
      const notice = policyNoticeFor('2027-01-15')!;
      assert.equal(noticeNewUse(notice), null);
      assert.equal(policyNoticeEmail(notice, 'https://example.test', '2027-01-15'), null);
    });
    const src = readCode('lib/policy-notice.ts');
    const body = src.slice(src.indexOf('export async function sendPolicyNotice'));
    assert.ok(body.indexOf("reason: 'no_words'") < body.indexOf('audience(notice)'), 'no words: nothing read or claimed');
  });

  it('a notice, never an offer (CASL, /legal 2026-11-27): no plan, price, trial or "turn it on" line, no unsubscribe', () => {
    const html = policyNoticeEmail(photoNotice()!, 'https://example.test', photoNotice()!.effectiveOn)!.html;
    const text = html.replace(/<[^>]+>/g, ' ');
    assert.equal(/\$|\bprice|\bplan\b|\bplans\b|upgrade|free trial|try it|sign up|subscribe now/i.test(text), false, text);
    assert.match(text, /it has no unsubscribe link/);
    assert.equal(/unsubscribe\?/i.test(html), false);
  });

  it('a moved date is a new notice (owner ruling 2026-11-27): the key is the date', () => {
    withTerms(['2027-01-01', '2027-04-01'], ['2027-04-01'], ['2027-04-01'], () => {
      assert.equal(policyNoticeFor('2027-01-15')?.key, 'policies:2027-04-01');
    });
  });
});

describe('when the notice can be sent (zero days, then 7 days late: owner 2026-11-30)', () => {
  it('a version dated today is the notice due today, with no lead (it is posted and in force the same day)', () => {
    withTerms(['2027-03-01'], ['2027-03-01'], ['2027-03-01'], () => {
      assert.equal(policyNoticeFor('2027-03-01')?.effectiveOn, '2027-03-01');
    });
  });

  it('the same notice, under the same key, stays offered for 7 days after its date, and not an eighth', () => {
    const due = photoNotice()!;
    assert.equal(POLICY_NOTICE_LATE_DAYS, 7);
    assert.equal(sendByDate(due.effectiveOn), addCalendarDays(due.effectiveOn, 7));
    for (const days of [0, 1, 7]) assert.equal(policyNoticeFor(addCalendarDays(due.effectiveOn, days))?.key, due.key, String(days));
    // Not an eighth day for THIS notice. (A later registered version may be due that day with its own key: the registry's
    // 2026-12-01 and 2026-12-09 are eight days apart, so "no notice at all" would fail on real dates.)
    assert.notEqual(policyNoticeFor(addCalendarDays(due.effectiveOn, 8))?.key, due.key);
  });

  it('sent after its day, the email says it in the past', () => {
    const due = photoNotice()!;
    const late = policyNoticeEmail(due, 'https://example.test', addCalendarDays(due.effectiveOn, 1))!;
    assert.match(late.subject, / changed on /);
    assert.match(late.html, /took effect\./);
  });

  it('a past version with no approved words is never offered', () => {
    withTerms(['2027-03-01'], ['2027-03-01'], ['2027-03-01'], () => assert.equal(policyNoticeFor('2027-03-02'), null));
  });

  it('a version dated today with no approved words never hides the worded one ahead', () => {
    const due = photoNotice()!;
    const day = addCalendarDays(due.effectiveOn, -20);
    const saved = LEGAL_DOCUMENTS.privacy.published;
    LEGAL_DOCUMENTS.privacy.published = [...saved, { version: day, sha256: 'x' }];
    try { assert.equal(policyNoticeFor(day)?.key, due.key); } finally { LEGAL_DOCUMENTS.privacy.published = saved; }
  });

  it('the photo version is registered later than every date production served', () => {
    for (const doc of ['terms', 'privacy'] as const) {
      const newest = LEGAL_DOCUMENTS[doc].published.map(p => p.version).sort().at(-1)!;
      assert.ok(newest > '2026-11-28', `${doc}: the photo version is later than every date production served`);
    }
  });
});

describe('nothing sends without the press', () => {
  it('only the platform-admin route calls the send, and the route is a POST behind run_jobs and a fresh sign-in', () => {
    const callers = [...filesUnder('app', '.ts'), ...filesUnder('app', '.tsx'), ...filesUnder('lib', '.ts'), ...filesUnder('scripts', '.mjs')]
      .map(f => f.replace(/\\/g, '/'))
      .filter(f => f !== 'lib/policy-notice.ts' && /sendPolicyNotice\(/.test(readSource(f)));
    assert.deepEqual(callers, ['app/api/platform-admin/policy-notice/route.ts']);
    const route = readCode('app/api/platform-admin/policy-notice/route.ts');
    assert.match(route, /export const POST = /);
    assert.equal(/export const (GET|PUT|PATCH|DELETE) = /.test(route), false);
    assert.match(route, /requirePlatformPower\('run_jobs'\)/);
    assert.ok(route.indexOf('requireFreshSignIn(auth.user)') < route.indexOf('sendPolicyNotice('), 'the fresh sign-in comes before the send');
    assert.equal(/scheduledCall|CRON_SECRET|isScheduler/.test(route), false, 'no schedule may call it');
    assert.match(route, /canonicalAppOrigin\(\)/, 'the links go to our own address, never the request host');
  });

  it('no schedule or migration names the route', () => {
    for (const f of filesUnder('supabase', '.sql')) {
      assert.equal(/platform-admin\/policy-notice/.test(readSource(f)), false, f);
    }
  });
});

describe('a second press sends nobody twice', () => {
  it('the audience function stays server-only and keeps out staff, tests, previews and unconfirmed accounts', () => {
    // No test reads an RPC's SQL otherwise (preview-org-guard scans TypeScript only), so its clauses are held here.
    const sql = readSource('supabase/migrations/558_a_policy_notice_reaches_each_account_once.sql');
    assert.match(sql, /SECURITY DEFINER\s+SET search_path = ''/);
    assert.match(sql, /REVOKE ALL ON FUNCTION public\.policy_notice_audience\(text, text\[\], uuid, integer\) FROM anon, authenticated;/);
    assert.match(sql, /REVOKE ALL ON public\.policy_notice_sends FROM anon, authenticated;/);
    for (const clause of [
      /u\.email_confirmed_at IS NOT NULL/, /u\.deleted_at IS NULL/, /NOT coalesce\(u\.is_anonymous, false\)/,
      /NOT EXISTS \(SELECT 1 FROM public\.platform_users pu/, /NOT coalesce\(o\.is_test_organization, false\)/, /NOT coalesce\(o\.is_preview, false\)/,
    ]) assert.match(sql, clause);
  });

  it('one row per account per notice, claimed before the send and given back on a failure', () => {
    const sql = readSource('supabase/migrations/558_a_policy_notice_reaches_each_account_once.sql');
    assert.match(sql, /PRIMARY KEY \(notice_key, user_id\)/);
    const src = readCode('lib/policy-notice.ts');
    assert.match(src, /onConflict: 'notice_key,user_id', ignoreDuplicates: true/);
    assert.match(src, /idempotencyKey: `policy-notice:\$\{notice\.key\}:\$\{row\.user_id\}`/);
    const loop = src.slice(src.indexOf('for (const row of rows)'));
    assert.ok(loop.indexOf('claim(notice, row)') < loop.indexOf('sendEmail('), 'the claim comes before the send');
    assert.ok(loop.indexOf('stillOwed(row') < loop.indexOf('claim(notice, row)'));
  });

  it('stillOwed: a sent row never, a fresh claim not yet, a stale claim or no row yes', () => {
    const now = Date.parse('2027-01-15T12:00:00Z');
    const ago = (ms: number) => new Date(now - ms).toISOString();
    assert.equal(stillOwed({ claimed_at: ago(60_000), sent_at: ago(30_000) }, now), false);
    assert.equal(stillOwed({ claimed_at: ago(60_000), sent_at: null }, now), false, 'another press is sending it');
    assert.equal(stillOwed({ claimed_at: ago(STALE_CLAIM_MS + 1), sent_at: null }, now), true, 'a cut-off request left it');
    assert.equal(stillOwed({ claimed_at: null, sent_at: null }, now), true);
  });
});
