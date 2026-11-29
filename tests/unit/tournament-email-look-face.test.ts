import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, it } from 'node:test';
import { resolveTournamentLook, type LookOrg, type LookTournament } from '../../lib/tournament-look.ts';
import { clubBand, familySenderName, fromHeaderFor, tournamentBandFacts, type ClubEmailFacts } from '../../lib/email-club-identity.ts';
import { formatPriceAmount, PLAN_CONFIG } from '../../lib/plan-config.ts';
import { billingTestLoader } from './_billing-test-loader.ts';
import {
  WARM_EMAIL, warmEmailButton, warmEmailButtonSecondary, warmEmailDocument, warmEmailHeading, warmEmailParagraph,
} from '../../lib/email-envelope-warm.ts';
import { clubColourRoles } from '../../lib/club-colour-roles.ts';
import { between, functionBody, readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * PUBLIC TOURNAMENT PAGES · ASK 12, PART 1 — A TOURNAMENT'S EMAILS WEAR ITS PAGE'S LOOK (2026-11-28).
 * Build prompt docs/projects/active/PUBLIC_TOURNAMENT_EMAIL_LOOK_BUILD_PROMPT.md; drawing
 * https://claude.ai/artifact/XoAHFvBHaZPk8NtaJaeH7C; all 11 asks ruled A, and the Part 0 call ruled A (a Tournament Plus
 * event with no colours wears the page's navy band).
 *
 * The face per case, the drawing's pale gold, a logo an email cannot show, where a reply goes, the club family emails
 * unchanged byte for byte, the quiet second button, and the four team-fee emails on the new face.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const HOST = 'abc.supabase.co';
process.env.NEXT_PUBLIC_SUPABASE_URL = `https://${HOST}`;
const PNG = `https://${HOST}/storage/v1/object/public/logos/winter.png`;
const CLUB_PNG = `https://${HOST}/storage/v1/object/public/logos/club.png`;
const size = { width: 200, height: 100 };

const club: LookOrg = {
  planId: 'club', subscriptionStatus: 'active', enabledAddons: [],
  themePreset: 'forest', themePrimary: undefined, themeAccent: undefined, themeFont: 'dm-serif',
  logoUrl: CLUB_PNG, tournamentLookPolicy: 'club_default',
} as LookOrg;
const alwaysClub: LookOrg = { ...club, tournamentLookPolicy: 'always_club' };
const plus: LookOrg = { ...club, planId: 'tournament_plus' };
const free: LookOrg = { ...club, planId: 'tournament' };

const bare: LookTournament = { themePreset: null, themePrimary: null, themeAccent: null, themeFont: null, logoUrl: null };
const pink: LookTournament = { ...bare, themePrimary: '#E0457B', themeAccent: '#FFD1E0' };
const names = { tournament: 'Winter Warmup 2027', organizer: 'Riverdale Minor Ball' };

/** The band a tournament email wears, through the same two calls the server face makes. */
function bandOf(org: LookOrg, t: LookTournament, logoSize: ClubEmailFacts['logoSize'] = null) {
  const facts = tournamentBandFacts(resolveTournamentLook(org, t), names, logoSize);
  return facts ? { facts, band: clubBand(facts, { storageHost: HOST }) } : null;
}

describe('the face, case by case (the page\'s own look rule)', () => {
  it('a club tournament with its own colours, "Use the club\'s look by default": its own colours', () => {
    const { band } = bandOf(club, pink)!;
    assert.equal(band.fill, clubColourRoles(null, '#E0457B', '#FFD1E0').fill);
    assert.equal(band.name, 'Winter Warmup 2027', 'the band names the tournament (ask 4)');
    assert.equal(band.organizer, 'Riverdale Minor Ball', 'the foot names the organizer (ask 4)');
  });

  it('"Always the club\'s look": the club\'s colours, whatever the tournament saved', () => {
    const { band } = bandOf(alwaysClub, pink)!;
    assert.equal(band.fill, clubColourRoles('forest', null, null).fill);
  });

  it('Tournament Plus with colours of its own: its own colours', () => {
    const { band } = bandOf(plus, pink)!;
    assert.equal(band.fill, clubColourRoles(null, '#E0457B', '#FFD1E0').fill);
  });

  it('Tournament Plus with nothing saved: the page\'s FieldLogicHQ navy band with the event\'s initials or logo (Part 0, ruled A)', () => {
    const { band } = bandOf(plus, bare)!;
    assert.equal(band.fill, '#1E3A8A');
    assert.equal(band.onFill, '#FFFFFF');
    assert.equal(band.initials, 'WW');
    assert.equal(band.logo, null);
    const withLogo = bandOf(plus, { ...bare, logoUrl: PNG }, size)!;
    assert.equal(withLogo.band.fill, '#1E3A8A');
    assert.equal(withLogo.band.logo?.src, PNG);
    assert.equal(bandOf(plus, bare, size)!.facts.logoUrl, null, 'a Tournament Plus event shows its own logo only, never the org\'s');
  });

  it('free: no band at all (the plain card)', () => {
    assert.equal(bandOf(free, { ...pink, logoUrl: PNG }, size), null);
  });

  it('the drawing\'s pale gold #F2D16B: the fill is kept, the name is near-black, the rule is #806F39', () => {
    const { band } = bandOf(club, { ...bare, themePrimary: '#F2D16B' })!;
    assert.equal(band.fill, '#F2D16B');
    assert.equal(band.onFill, '#1F1B16');
    assert.equal(band.accent, '#806F39');
  });

  it('a WebP logo (an email cannot show it): the tournament\'s initials', () => {
    const { band } = bandOf(club, { ...pink, logoUrl: PNG.replace('.png', '.webp') }, size)!;
    assert.equal(band.logo, null);
    assert.equal(band.initials, 'WW');
  });

  it('a logo whose size is not known yet: the initials, never a squashed logo', () => {
    assert.equal(bandOf(club, { ...pink, logoUrl: PNG }, null)!.band.logo, null);
  });

  it('a stored shape alone sizes the logo (the face passes the tournament\'s logo_aspect as width : 1)', () => {
    assert.deepEqual(bandOf(club, { ...pink, logoUrl: PNG }, { width: 1.5, height: 1 })!.band.logo, { src: PNG, width: 36, height: 24 });
  });

  it('the envelope: the tournament in the band, the organizer in the unlinked foot line', () => {
    const html = warmEmailDocument(warmEmailParagraph('Hello.'), bandOf(club, pink)!.facts);
    assert.match(html, />Winter Warmup 2027<\/td>/);
    assert.match(html, /, the software Riverdale Minor Ball uses\./);
    assert.doesNotMatch(html, /the software Winter Warmup 2027 uses/);
  });
});

describe('the server face: From, Reply-To and the switch (lib/club-email-context.ts)', () => {
  const code = readCode('lib/club-email-context.ts');
  const face = code.slice(code.indexOf('export async function tournamentMailFace'));
  const reply = code.slice(code.indexOf('async function tournamentReplyContact'), code.indexOf('export async function tournamentMailFace('));
  const pair = code.slice(code.indexOf('function mailFace<'), code.indexOf('export async function systemMailFace'));

  it('From "{Organizer} via FieldLogicHQ" and the Reply-To, on every plan, free included (asks 5–7)', () => {
    assert.match(pair, /sendOpts: \{ replyTo: reply\.replyTo, fromName: familySenderName\(orgName\) \}/);
    assert.match(face, /return mailFace\(tournamentBandFacts\([^;]*\), org\.name, contact\);/, 'the organizer, never the tournament, names the sender');
    assert.doesNotMatch(face, /familySenderName\(/);
    assert.doesNotMatch(face, /source === 'neutral'\)\s*return/, 'a free event still gets the From and the Reply-To');
  });

  it('the reply goes to the tournament\'s contact with the coaches switch applied, else the public contact, else nobody', () => {
    // The owner is the fallback INSIDE the switch (the settings page's "Defaults to the owner"; Part 3 ruling 2026-11-29):
    // a switched-off contact still answers null, owner included. Run case by case below.
    assert.match(reply, /own = target\.coachesOn \? target\.whenOn : null;/, 'the switch off: never the contact, never the owner');
    assert.match(reply, /return own \?\? clubPublicContact\(orgId\);/);
    assert.match(pair, /familyReplyPlan\(\{ kind: 'system', clubName: orgName, clubContact: contact \}\)/);
    assert.match(pair, /contact: reply\.replyTo/, 'the reply line names the address the Reply-To keeps');
    assert.match(code, /systemMailFace[\s\S]*?return mailFace\(club, org\.name, contact\);/, 'the club face pairs them in the same one place');
  });

  it('the band comes from the page\'s own rule, nothing restated', () => {
    assert.match(face, /resolveTournamentLook\(org, tournament\)/);
    assert.match(face, /tournamentBandFacts\(look, \{ tournament: tournament\.name, organizer: org\.name \}, logoSize\)/);
  });

  it('a face that cannot be read is the plain card, still sent', () => {
    assert.match(face, /catch \(err\) \{[\s\S]*?return null;/);
  });

  it('a tournament\'s own logo is sized by its stored shape (no fetch); the club\'s logo by the club\'s remembered size', () => {
    assert.match(face, /const ownLogo = !!look\.logoUrl && look\.logoUrl === tournament\.logoUrl;/);
    assert.match(face, /\{ width: aspect, height: 1 \}/);
    assert.match(face, /shape \?\? \(look\.logoUrl && look\.logoUrl === org\.logoUrl \? clubLogoSize\(org\.id, look\.logoUrl\) : null\)/,
      'the club\'s own logo file (borrowed, or copied onto the event with no shape) reads the club\'s remembered size');
    assert.doesNotMatch(code, /emailLogoSizes/, 'no second logo-size memory on the organization');
  });
});

describe('the four team-fee emails take the tournament face (ask 2); house league stays the club\'s', () => {
  const code = readCode('lib/online-payment-receipt.ts');
  const fn = (name: string) => {
    const at = code.indexOf(`function ${name}(`);
    return code.slice(at, code.indexOf('\n}\n', at));
  };

  it('the receipt, the refund, the pay link (and so the new pay link, which sends through it)', () => {
    for (const name of ['sendReceipt', 'sendRefundEmail', 'sendTeamPayLink']) {
      const body = fn(name);
      assert.match(body, /tournamentMailFace\(facts\.org, facts\.tournament\)/, name);
      assert.doesNotMatch(body, /systemMailFace\(/, name);
      assert.match(body, /face\?\.club \?\? null/, `${name}: no face → the plain card`);
      assert.match(body, /\.\.\.face\?\.sendOpts/, `${name}: From and Reply-To travel together`);
    }
    assert.match(fn('replaceTeamPayLink'), /await sendTeamPayLink\(teamId,/);
  });

  it('the house-league receipt and pay link are untouched', () => {
    assert.match(fn('sendLeagueReceipt'), /systemMailFace\(/);
    assert.match(fn('sendLeaguePayLink'), /systemMailFace\(/);
  });

  it('the team facts read the tournament\'s own look fields', () => {
    assert.match(readCode('lib/team-pay-facts.ts'), /theme_preset, theme_primary, theme_accent, theme_font, logo_url, logo_aspect/);
  });
});

describe('the club family emails render byte for byte as before (ask 4\'s foot change is opt-in)', () => {
  // Pinned from the envelope as committed before this change (b634d84c0). A deliberate change to the club envelope updates
  // these; a tournament change never should.
  const inner = [warmEmailHeading('Your receipt'), warmEmailParagraph('Thanks &amp; welcome.'), warmEmailButton('Pay now', 'https://example.com/pay')].join('\n');
  const sha = (s: string) => createHash('sha256').update(s).digest('hex');
  const cases: Array<[string, ClubEmailFacts, string]> = [
    ['no colours, no logo', { name: 'Riverdale Minor Ball' }, '70be62dad1f13e309193529fc0ef12d3e476b897c6cb40afedbfc01c2ff20055'],
    ['own colours and a logo', { name: 'Riverdale Minor Ball', logoUrl: CLUB_PNG, logoSize: size, themePrimary: '#E0457B', themeAccent: '#FFD1E0' }, '22d78500fa40f4657940147b24e44add588aa2684adc0436ddeec14fa698944e'],
    ['a named preset', { name: 'Lakeshore Lightning', themePreset: 'forest' }, '7d5e16e593d11f3bdb4c1d1e15a33480d471b12b9a9932eb2728f06f346dcf67'],
  ];
  for (const [label, facts, want] of cases) {
    it(label, () => assert.equal(sha(warmEmailDocument(inner, facts)), want));
  }
});

describe('the quiet second button (ask 11: one lime per email)', () => {
  const b = warmEmailButtonSecondary('Open your dashboard', 'https://example.com/d');
  it('white, the olive edge, ink text, in a table cell Outlook\'s desktop app draws', () => {
    assert.match(b, /^<table role="presentation"/);
    assert.match(b, new RegExp(`<td bgcolor="${WARM_EMAIL.card}" style="background:${WARM_EMAIL.card};border:1px solid ${WARM_EMAIL.olive};`));
    assert.match(b, /mso-padding-alt:14px 26px/);
    assert.match(b, new RegExp(`color:${WARM_EMAIL.ink};`));
    assert.doesNotMatch(b, new RegExp(WARM_EMAIL.lime));
  });
});

/*
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * PART 2 — THE 14 TEAM EMAILS (2026-11-28). Every builder in the census takes the band; the accepted email keeps one lime;
 * a long name wraps in full; the staff three stay plain; and the /legal build guard (CASL_TOURNAMENT_EMAIL_LOOK.md
 * Recommendation 3) over every one's rendered output from fixed sample words.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
// The builders import through the app's `@/` alias, so they load through the suite's TS loader (no database: the builders
// are pure; the sends are not called).
const load = billingTestLoader({ '@/lib/supabase-admin': { supabaseAdmin: {} } });
const E = load('lib/email.ts') as typeof import('../../lib/email.ts');
const { renderPlatformEmailHtml } = load('lib/platform-email-templates.ts') as typeof import('../../lib/platform-email-templates.ts');
const SITE = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
const SAMPLE = {
  teamName: 'Lakeshore Lightning U13', coachName: 'Sam Rivera', registrantName: 'Sam Rivera', divisionName: 'U13',
  tournamentName: 'Winter Warmup 2027', contactEmail: 'tournament@riverdale.example', registrationId: 'reg-1', teamId: 'reg-1',
  coachEmail: 'coach@example.com',
};
const URLS = {
  pay: 'https://pay.example/team', results: `${SITE}/riverdale/winter-warmup-2027/results`, schedule: `${SITE}/riverdale/winter-warmup-2027/schedule`,
  teams: `${SITE}/riverdale/winter-warmup-2027/teams`, portal: `${SITE}/coaches/tournaments/reg-1`, join: `${SITE}/coaches/join?x=1`,
  login: `${SITE}/login`, confirm: `${SITE}/auth/signup-confirm?link=1`,
};

/** Each of the 13 builders behind the 14 team emails (the chat sign-up reminder is the access reminder with `mentionsChat`). */
const TEAM_EMAILS: Array<[string, (club?: ClubEmailFacts | null) => string]> = [
  ['registration received', c => E.registrationConfirmationHtml({ ...SAMPLE, online: true }, c)],
  ['registration received, a new coach', c => E.registrationConfirmationHtml({ ...SAMPLE, confirmUrl: URLS.confirm }, c)],
  ['waitlist', c => E.waitlistConfirmationHtml(SAMPLE, c)],
  ['team registered', c => E.manualTeamRegistrationHtml({ ...SAMPLE, paymentStatus: 'pending' }, c)],
  ['invitation to claim', c => E.teamInvitationHtml(SAMPLE, c)],
  ['accepted, with Pay now', c => E.acceptanceHtml({ ...SAMPLE, feeLine: '$450.00 due by July 10', paymentInstructions: 'E-transfer the treasurer.', payUrl: URLS.pay }, c)],
  ['accepted, no pay link', c => E.acceptanceHtml(SAMPLE, c)],
  ['not accepted', c => E.rejectionHtml(SAMPLE, c)],
  ['payment recorded', c => E.paymentConfirmationHtml(SAMPLE, c)],
  ['payment reminder', c => E.paymentReminderHtml({ ...SAMPLE, amountDue: '$450.00', dueDate: 'July 10, 2027', paymentInstructions: 'E-transfer the treasurer.', payUrl: URLS.pay }, c)],
  // The organizer's own words are theirs (Terms §5), as the coach group email's guard leaves its body out: neutral ones here.
  ['announcement', c => E.announcementHtml({ title: 'Parking', body: 'Park in lot B on Saturday.', tournamentName: SAMPLE.tournamentName, contactEmail: SAMPLE.contactEmail }, c)],
  ['schedule published', c => E.schedulePublishedHtml({ ...SAMPLE, divisions: ['U13'], scheduleUrl: URLS.schedule }, c)],
  ['game-day reminder', c => E.gameDayReminderHtml({ ...SAMPLE, firstGameLabel: 'Saturday, 8:00 a.m.', location: 'Field 2', opponentName: 'Oakville Owls', portalUrl: URLS.portal }, c)],
  ['results final', c => E.tournamentResultsFinalizedHtml({ ...SAMPLE, resultsUrl: URLS.results, scheduleUrl: URLS.schedule, teamsUrl: URLS.teams }, c)],
  ['coach access reminder', c => E.coachAccessReminderHtml({ ...SAMPLE, joinUrl: URLS.join, loginUrl: URLS.login }, c)],
  ['chat sign-up reminder', c => E.coachAccessReminderHtml({ ...SAMPLE, joinUrl: URLS.join, loginUrl: URLS.login, mentionsChat: true }, c)],
];

const ORGANIZER = 'Riverdale Minor Ball';
const BANDED = bandOf(club, pink)!.facts;
const FOOT = `Sent through FieldLogicHQ, the software ${ORGANIZER} uses.`;
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const limes = (html: string) => html.split(`background:${WARM_EMAIL.lime};`).length - 1;
const footOf = (html: string) => html.match(/<p style="margin:14px 0 0;[^"]*">([\s\S]*?)<\/p>/)?.[1] ?? '';

describe('every tournament team email wears the band (asks 1, 3)', () => {
  for (const [label, build] of TEAM_EMAILS) {
    it(label, () => {
      const html = build(BANDED);
      assert.match(html, /class="fl-band"/, 'the band');
      assert.match(html, />Winter Warmup 2027<\/td>/, 'the band names the tournament (ask 4)');
      assert.equal(build(null), build(), 'no face → the plain card, exactly as before');
      assert.doesNotMatch(build(null), /fl-band/);
    });
  }
});

describe('one lime per email (ask 11)', () => {
  for (const [label, build] of TEAM_EMAILS) {
    it(label, () => assert.ok(limes(build(BANDED)) <= 1, `${label}: ${limes(build(BANDED))} lime buttons`));
  }
  it('the accepted email: Pay now lime, the dashboard the quiet second; alone, the dashboard is the lime one', () => {
    const both = E.acceptanceHtml({ ...SAMPLE, payUrl: URLS.pay });
    assert.ok(both.indexOf('>Pay now</a>') < both.indexOf('>View Your Registration Dashboard</a>'));
    assert.match(both, new RegExp(`bgcolor="${WARM_EMAIL.card}"[^>]*>\\s*<a href="[^"]*"[^>]*>View Your Registration Dashboard`));
    assert.equal(limes(E.acceptanceHtml(SAMPLE)), 1);
    assert.doesNotMatch(E.acceptanceHtml(SAMPLE), new RegExp(`bgcolor="${WARM_EMAIL.card}"`));
  });
});

describe('a long name wraps in full (ask 10)', () => {
  const long = 'The Greater Toronto Area Fall Invitational Classic for U11 to U15 Girls 2027';
  it('the drawing\'s name, whole, in the band; nothing cuts it', () => {
    const facts = tournamentBandFacts(resolveTournamentLook(club, pink), { tournament: long, organizer: ORGANIZER }, null)!;
    const html = E.gameDayReminderHtml({ ...SAMPLE, tournamentName: long, firstGameLabel: 'Saturday', portalUrl: URLS.portal }, facts);
    assert.equal(clubBand(facts).name, long);
    assert.match(html, new RegExp(`word-break:break-word;">${long}</td>`));
    assert.doesNotMatch(html, /…<\/td>|text-overflow|white-space:nowrap/);
  });
});

describe('the /legal build guard: no promotion of FieldLogicHQ in any tournament team email (CASL_TOURNAMENT_EMAIL_LOOK.md R3)', () => {
  const COMMERCIAL = [/\bpricing\b/i, /\bprice\b/i, /per month/i, /\/month\b/i, /\/year\b/i, /\btrial\b/i, /\bsign[ -]?up\b/i,
    /\bsubscribe\b/i, /\bupgrade\b/i, /\bdiscount\b/i, /\boffer\b/i, /try FieldLogicHQ/i, /learn more/i, /get started/i];
  // "Tournament" and "Club" are also two plans' names, and ordinary words every one of these emails uses ("Tournament: …").
  const PLAN_NAMES = Object.values(PLAN_CONFIG).map(p => p.label).filter(l => !['Tournament', 'Club'].includes(l));
  const PRICES = Object.values(PLAN_CONFIG).flatMap(p => [p.monthlyPrice, p.annualPrice]).filter(n => n > 0).map(formatPriceAmount);
  const allowedLink = (href: string) => href.startsWith('mailto:') || Object.values(URLS).includes(href)
    || href.startsWith(`${SITE}/coaches/join?`);

  for (const [label, build] of TEAM_EMAILS) {
    it(label, () => {
      for (const face of [BANDED, null]) {
        const html = build(face);
        const words = text(html.replace(/<head\b[\s\S]*?<\/head>/i, ''));
        for (const w of COMMERCIAL) assert.doesNotMatch(words, w, `${label} reads ${w}`);
        for (const n of PLAN_NAMES) assert.ok(!words.includes(n), `${label} names the plan ${n}`);
        for (const p of PRICES) assert.doesNotMatch(words, new RegExp(`\\${p}(?![\\d,])`), `${label} shows the price ${p}`);
        for (const [, href] of html.matchAll(/href="([^"]*)"/g)) {
          assert.ok(allowedLink(href), `${label} links ${href} (a marketing or pricing link?)`);
        }
      }
      // The foot: exactly the one line, naming the organizer, with no link.
      const foot = footOf(build(BANDED));
      assert.equal(text(foot), FOOT);
      assert.doesNotMatch(foot, /<a\b/);
    });
  }

  it('the From name is familySenderName(organizer) (the face pairs it once: "the server face" above)', () => {
    assert.equal(familySenderName(ORGANIZER), 'Riverdale Minor Ball via FieldLogicHQ');
  });
});

describe('every send in the census reads the face once and passes its band and its From and Reply-To (step 1)', () => {
  // [file, builder calls that must carry `face?.club`, sends that must carry the face's From and Reply-To]
  const SENDS: Array<[string, number, number]> = [
    ['app/api/register/route.ts', 2, 2],
    ['app/api/admin/teams/route.ts', 4, 4],
    ['app/api/admin/tournaments/[tournamentId]/registrations/import/commit/route.ts', 1, 1],
    ['app/api/admin/tournaments/[tournamentId]/registrations/[regId]/resend-access/route.ts', 2, 2],
    ['app/api/admin/tournaments/[tournamentId]/registrations/bulk/route.ts', 3, 3],
    ['lib/team-payment-notices.ts', 1, 1],
    ['app/api/admin/tournaments/[tournamentId]/registrations/payment-reminders/route.ts', 1, 1],
    ['app/api/admin/communications/route.ts', 1, 1],
    ['app/api/admin/schedule-publish/route.ts', 2, 2],
    ['lib/game-day-reminders.ts', 1, 1],
    ['app/api/admin/tournaments/route.ts', 1, 1],
    ['app/api/admin/tournaments/[tournamentId]/chat/remind-signups/route.ts', 1, 1],
  ];
  const count = (s: string, re: RegExp) => s.match(re)?.length ?? 0;
  for (const [file, bands, opts] of SENDS) {
    it(file, () => {
      const code = readCode(file);
      assert.equal(count(code, /\bface\?\.club\)/g), bands, 'each builder call wears the band');
      assert.equal(count(code, /\.\.\.face\?\.sendOpts|tournament: face,/g), opts, 'each send carries the From and the Reply-To');
      assert.match(code, /tournamentMailFaceFor\(/);
      assert.doesNotMatch(code, /fromName: familySenderName\(/, 'the From is the face\'s, never re-derived');
    });
  }
  it('the face is read before the per-recipient loops (once per batch), and only by id when the route holds no tournament', () => {
    const cec = readCode('lib/club-email-context.ts');
    assert.match(cec, /export async function tournamentMailFaceFor\(tournamentId: string, org\?: TournamentMailOrg \| null\)/);
    assert.match(functionBody(cec, 'tournamentMailFaceFor'), /catch \(err\) \{[\s\S]*?return null;/);
  });
});

describe('tournamentMailFaceFor, run (the face by a tournament id, with the table as it is)', () => {
  // The row as the table has it: `org_id`, and NO `organization_id` (so `Tournament.organizationId` is never set — a
  // face that read it would be null on every send, which a source-text guard cannot see; /review 2026-11-28).
  const OWNER = { ...club, id: 'org-owner', name: ORGANIZER } as LookOrg & { id: string; name: string };
  const OTHER = { ...club, id: 'org-other', name: 'Someone Else FC' } as LookOrg & { id: string; name: string };
  const T = { ...pink, id: 't-1', name: 'Winter Warmup 2027', logoAspect: null, organizationId: undefined };
  const orgReads: string[] = [];
  const faceLoad = billingTestLoader({
    './db': {
      getTournament: async (id: string) => (id === 't-1' ? T : null),
      readTournamentContactChain: async () => ({ showToCoaches: true, showOnPublic: true, memberEmail: null, typedEmail: 'tournament@riverdale.example' }),
      getOrgPublicSiteContent: async () => ({ contactEmail: 'hello@riverdale.example' }),
    },
    './supabase-admin': { getOrgOwnerEmail: async () => 'owner@riverdale.example', supabaseAdmin: { from: () => ({ select: () => ({ eq: (_c: string, id: string) => ({
      maybeSingle: async () => ({ data: id === 't-1' ? { org_id: 'org-owner' } : null }),
    }) }) }) } },
    './server-organizations': { getOrganizationByIdForServer: async (id: string) => { orgReads.push(id); return id === 'org-owner' ? OWNER : null; } },
    './org-logo-measure': { readImageSize: async () => null },
  });
  const { tournamentMailFaceFor } = faceLoad('lib/club-email-context.ts') as typeof import('../../lib/club-email-context.ts');

  it('with no organization given: the owner from the row\'s org_id, the band, the organizer\'s From and the Reply-To', async () => {
    orgReads.length = 0;
    const face = await tournamentMailFaceFor('t-1');
    assert.ok(face, 'a face, not the plain card');
    assert.equal(face!.club?.name, 'Winter Warmup 2027');
    assert.equal(face!.sendOpts.fromName, 'Riverdale Minor Ball via FieldLogicHQ');
    assert.equal(face!.sendOpts.replyTo, 'tournament@riverdale.example');
    assert.deepEqual(orgReads, ['org-owner']);
  });
  it('the caller\'s organization is used when it is the owner (no second read)', async () => {
    orgReads.length = 0;
    assert.equal((await tournamentMailFaceFor('t-1', OWNER))!.sendOpts.fromName, 'Riverdale Minor Ball via FieldLogicHQ');
    assert.deepEqual(orgReads, []);
  });
  it('a caller\'s organization that is NOT the owner is never worn: the owner\'s own face', async () => {
    assert.equal((await tournamentMailFaceFor('t-1', OTHER))!.sendOpts.fromName, 'Riverdale Minor Ball via FieldLogicHQ');
  });
  it('no such tournament → null (the plain card), never a throw', async () => {
    assert.equal(await tournamentMailFaceFor('t-missing'), null);
  });
});

describe('where a reply goes, case by case (Part 3: the settings line says exactly this; owner 2026-11-29 "follow the page")', () => {
  // The chain as lib/db.ts readTournamentContactChain reads it; the owner read as lib/supabase-admin.ts has it.
  const state = {
    showToCoaches: true, memberEmail: null as string | null, typedEmail: null as string | null,
    owner: 'owner@riverdale.example' as string | undefined | Error, publicContact: null as string | null, ownerReads: 0,
  };
  const OWNER = { ...club, id: 'org-owner', name: ORGANIZER } as LookOrg & { id: string; name: string };
  const T = { ...pink, id: 't-1', name: 'Winter Warmup 2027', logoAspect: null };
  const replyLoad = billingTestLoader({
    './db': {
      getTournament: async () => T,
      readTournamentContactChain: async () => ({ showToCoaches: state.showToCoaches, showOnPublic: true, memberEmail: state.memberEmail, typedEmail: state.typedEmail }),
      getOrgPublicSiteContent: async () => ({ contactEmail: state.publicContact }),
    },
    './supabase-admin': { supabaseAdmin: {}, getOrgOwnerEmail: async () => {
      state.ownerReads += 1;
      if (state.owner instanceof Error) throw state.owner;
      return state.owner;
    } },
    './server-organizations': { getOrganizationByIdForServer: async () => OWNER },
    './org-logo-measure': { readImageSize: async () => null },
  });
  const { tournamentMailFace } = replyLoad('lib/club-email-context.ts') as typeof import('../../lib/club-email-context.ts');
  const replyFor = async (s: Partial<typeof state>) => {
    Object.assign(state, { showToCoaches: true, memberEmail: null, typedEmail: null, owner: 'owner@riverdale.example', publicContact: null, ownerReads: 0 }, s);
    const face = await tournamentMailFace(OWNER, T);
    assert.equal(face!.contact, face!.sendOpts.replyTo, 'the body\'s contact is the Reply-To, always');
    return face!.sendOpts.replyTo;
  };

  it('switch on, a contact member chosen: that member, before an older typed address; the owner is not read', async () => {
    assert.equal(await replyFor({ memberEmail: 'volunteer@riverdale.example', typedEmail: 'old@riverdale.example', publicContact: 'hello@riverdale.example' }), 'volunteer@riverdale.example');
    assert.equal(state.ownerReads, 0);
  });
  it('switch on, no member: an older typed address, before the owner', async () => {
    assert.equal(await replyFor({ typedEmail: 'old@riverdale.example' }), 'old@riverdale.example');
  });
  it('switch on, nothing chosen: the owner, as the page\'s "Defaults to the owner" says — public contact or not', async () => {
    assert.equal(await replyFor({}), 'owner@riverdale.example');
    assert.equal(await replyFor({ publicContact: 'hello@riverdale.example' }), 'owner@riverdale.example');
  });
  it('a typed address that is not an address ("n/a", blank) is skipped: the owner, not the public contact', async () => {
    assert.equal(await replyFor({ typedEmail: 'n/a', publicContact: 'hello@riverdale.example' }), 'owner@riverdale.example');
    assert.equal(await replyFor({ typedEmail: '   ' }), 'owner@riverdale.example');
  });
  it('a failed owner read never displaces a chosen member; with nothing else it falls to the public contact', async () => {
    assert.equal(await replyFor({ memberEmail: 'volunteer@riverdale.example', owner: new Error('auth down') }), 'volunteer@riverdale.example');
    assert.equal(await replyFor({ owner: new Error('auth down'), publicContact: 'hello@riverdale.example' }), 'hello@riverdale.example');
    assert.equal(await replyFor({ owner: undefined }), null, 'no active owner and nothing else: no one');
  });
  it('switch off: the public contact, never the tournament\'s contact or the owner', async () => {
    assert.equal(await replyFor({ showToCoaches: false, memberEmail: 'volunteer@riverdale.example', publicContact: 'hello@riverdale.example' }), 'hello@riverdale.example');
  });
  it('switch off, no public contact: no one (no Reply-To)', async () => {
    assert.equal(await replyFor({ showToCoaches: false }), null);
  });
  it('a free event: the same Reply-To (no band, the owner still the reply)', async () => {
    Object.assign(state, { showToCoaches: true, memberEmail: null, typedEmail: null, owner: 'owner@riverdale.example', publicContact: null });
    const face = await tournamentMailFace({ ...OWNER, planId: 'tournament' } as typeof OWNER, T);
    assert.equal(face!.club, null);
    assert.equal(face!.sendOpts.replyTo, 'owner@riverdale.example');
  });
});

describe('no contact → the accepted and declined emails name none, never our support address (Part 3, owner 2026-11-29)', () => {
  const none = { ...SAMPLE, contactEmail: undefined };
  it('accepted, payments tracked or not: no "Questions?" line (absent, empty or blank)', () => {
    for (const html of [E.acceptanceHtml(none), E.acceptanceHtml({ ...none, paymentsTracked: false }), E.acceptanceHtml({ ...SAMPLE, contactEmail: '' }), E.acceptanceHtml({ ...SAMPLE, contactEmail: '  ' })]) {
      assert.doesNotMatch(html, /Questions\? Contact/);
      assert.doesNotMatch(html, /support@fieldlogichq/);
    }
  });
  it('declined: no "Contact the organizer" button, and no "reach out" with nobody to reach (/marketing)', () => {
    for (const html of [E.rejectionHtml(none), E.rejectionHtml({ ...SAMPLE, contactEmail: ' ' })]) {
      assert.doesNotMatch(html, /Contact the organizer/);
      assert.doesNotMatch(html, /mailto:/);
      assert.doesNotMatch(html, /reach out/);
      assert.match(html, /so another division or a future event may still be an option\./);
    }
  });
  it('with a contact, both still name it', () => {
    assert.match(E.acceptanceHtml(SAMPLE), /Questions\? Contact <a href="mailto:tournament@riverdale\.example"/);
    assert.match(E.rejectionHtml(SAMPLE), /href="mailto:tournament@riverdale\.example"/);
  });
});

describe('the game-day reminder\'s plain-text part leaves the band\'s tile out (it sends through sendMarketingEmail)', () => {
  it('the sender strips data-fl-tile cells, as lib/email-plain-text.ts does', () => {
    assert.match(readCode('lib/email-sender.ts'), /\.replace\(\/<td\\b\[\^>\]\*\\bdata-fl-tile=\[\^>\]\*>\[\\s\\S\]\*\?<\\\/td>\/gi, ''\)/);
  });
});

describe('the owner\'s four Part 2 calls (owner 2026-11-28: "yes to all 4 recommendations, fix them now")', () => {
  it('1 · a team\'s bank-debit emails wear the event\'s look; a house-league family\'s keep the club\'s', () => {
    const code = readCode('lib/bank-debit-email.ts');
    assert.match(code, /tournament: facts\.tournament,/, 'the team branch carries its tournament');
    assert.match(functionBody(code, 'send'), /const face = c\.tournament \? await tournamentMailFace\(c\.org, c\.tournament\) : await systemMailFace\(\{/);
  });

  it('2 · a team name the public form typed is never HTML in the coach\'s inbox (every team builder)', () => {
    const evil = '<a href="https://evil.example/pay">Pay here</a>';
    const hostile = { ...SAMPLE, teamName: evil, divisionName: evil, tournamentName: evil, coachName: evil };
    const cases: Array<[string, string]> = [
      ['team registered', E.manualTeamRegistrationHtml({ ...hostile, paymentStatus: 'pending' })],
      ['accepted', E.acceptanceHtml({ ...hostile, payUrl: URLS.pay })],
      ['not accepted', E.rejectionHtml(hostile)],
      ['payment recorded', E.paymentConfirmationHtml(hostile)],
      ['schedule published', E.schedulePublishedHtml({ ...hostile, divisions: [evil], scheduleUrl: URLS.schedule })],
      ...TEAM_EMAILS.map(([label, build]) => [label, build()] as [string, string]),
    ];
    for (const [label, html] of cases) assert.doesNotMatch(html, /href="https:\/\/evil\.example/, label);
    assert.doesNotMatch(E.rejectionHtml({ ...SAMPLE, contactEmail: '"><script>x</script>' }), /<script>/, 'the contact address too');
  });

  it('3 · the announcement\'s "Questions? Contact" honours "Communication with coaches"', () => {
    const code = readCode('app/api/admin/communications/route.ts');
    assert.match(code, /const announcementContact = face\?\.contact\s*\?\? \(recipients\.length > 0 \? await resolveTournamentContactEmail\(data\.tournamentId, null, 'coach'\) : null\)/);
    assert.doesNotMatch(code, /contact_email \?\? undefined/, 'the raw contact_email is gone');
  });

  it('4 · the body names the address a reply reaches, when the face has one', () => {
    assert.match(readCode('app/api/admin/schedule-publish/route.ts'), /const contactEmail = face\?\.contact \?\? coachContact;/);
    assert.match(readCode('lib/game-day-reminders.ts'), /const contactEmail = face\?\.contact \?\? coachContact;/);
    assert.match(readCode('app/api/admin/tournaments/[tournamentId]/registrations/bulk/route.ts'), /const bodyContact = face\?\.contact \?\? contactEmail;[\s\S]*contactEmail: bodyContact,/);
    const teams = readCode('app/api/admin/teams/route.ts');
    assert.match(teams, /acceptanceHtml\(\{ \.\.\.p, contactEmail: face\?\.contact \?\? p\.contactEmail,/);
    assert.match(teams, /rejectionHtml\(\{ \.\.\.p, contactEmail: face\?\.contact \?\? p\.contactEmail \}, face\?\.club\)/);
  });
});

describe('the staff three stay plain (ask 3)', () => {
  const email = readCode('lib/email.ts');
  it('the new registration alert takes no band', () => {
    assert.doesNotMatch(between(email, 'export function adminNotificationHtml(', '\n}) {'), /club\?/);
  });
  it('staff notices and the card dispute emails read no face', () => {
    for (const f of ['lib/notify.ts', 'lib/online-dispute-email.ts']) {
      assert.doesNotMatch(readCode(f), /tournamentMailFace|systemMailFace|clubBand/, f);
    }
  });
});

describe('the template path and the marketing sender send with the face\'s own From and Reply-To (step 2 and 3 traps)', () => {
  const tpl = readCode('lib/platform-email-templates.ts');
  const send = functionBody(tpl, 'sendTransactionalEmail');
  it('sendTransactionalEmail: the tournament face\'s sendOpts, never a From from the band, and no family footnote', () => {
    assert.match(send, /if \(opts\.tournament\) return sendEmail\(opts\.to, subject, html, \{ \.\.\.log, \.\.\.opts\.tournament\.sendOpts \}\);/);
    assert.match(send, /club: opts\.tournament\?\.club,/);
    assert.match(tpl, /const face = opts\.family \? familyTemplateParts\(opts\.family\) : \{ club: opts\.club \?\? undefined \};/);
  });
  it('a customised template wears the band with no family footnote', () => {
    const html = renderPlatformEmailHtml({ heading: 'Accepted', body: 'You are in.', club: BANDED });
    assert.match(html, />Winter Warmup 2027<\/td>/);
    assert.doesNotMatch(html, /Sent by /);
    assert.equal(text(footOf(html)), FOOT);
  });
  it('sendMarketingEmail: a sender name and Reply-To only when given; our own mail unchanged', () => {
    const m = readCode('lib/email-sender.ts');
    assert.match(m, /from: fromHeaderFor\(FROM, fromName\),/);
    assert.equal(fromHeaderFor('FieldLogicHQ <hello@fieldlogichq.ca>', 'Riverdale Minor Ball via FieldLogicHQ'),
      '"Riverdale Minor Ball via FieldLogicHQ" <hello@fieldlogichq.ca>');
    assert.equal(fromHeaderFor('FieldLogicHQ <hello@fieldlogichq.ca>', null), 'FieldLogicHQ <hello@fieldlogichq.ca>');
    assert.match(m, /replyTo === undefined \? \{ reply_to: FIELDLOGICHQ_CONTACT_EMAIL \} : replyTo \? \{ reply_to: replyTo \} : \{\}/);
  });
});

describe('the event settings\' reply line says what the Reply-To does (Part 3 step 1)', () => {
  const { EVENT_SETTINGS_WORDS: SW } = load('lib/event-settings-words.ts') as typeof import('../../lib/event-settings-words.ts');
  const base = { coachesOn: true, to: 'owner@riverdale.example' as string | null, shown: 'owner@riverdale.example' as string | null, legacy: null as string | null, publicContact: 'hello@riverdale.example' as string | null, noun: 'club', canSetPublic: true };
  it('on, replies reach the contact shown: the ruled words (ask 6)', () => {
    assert.equal(SW.replyLine(base), 'Replies to your tournament’s emails come here.');
    assert.equal(SW.replyLine({ ...base, to: 'Owner@Riverdale.example' }), 'Replies to your tournament’s emails come here.', 'case aside');
  });
  it('on, an older address saved on the event: that address, named', () => {
    assert.equal(SW.replyLine({ ...base, to: 'old@riverdale.example', legacy: 'old@riverdale.example' }), 'Replies to your tournament’s emails go to old@riverdale.example, an address saved on this event earlier.');
  });
  it('on, replies reach someone the dropdown does not show (a member who left, a second owner): named, never "here"', () => {
    assert.equal(SW.replyLine({ ...base, to: 'left@riverdale.example' }), 'Replies to your tournament’s emails go to left@riverdale.example.');
    assert.equal(SW.replyLine({ ...base, shown: null }), 'Replies to your tournament’s emails go to owner@riverdale.example.');
  });
  it('on, no usable address: where the email falls — the public contact, else no one', () => {
    assert.equal(SW.replyLine({ ...base, to: null }), 'Replies to your tournament’s emails go to hello@riverdale.example, your club’s public contact.');
    assert.equal(SW.replyLine({ ...base, to: null, publicContact: null }), 'Replies to your tournament’s emails won’t reach you. Or add a public contact on your site.');
  });
  it('off: the public contact, named (club, league, organization)', () => {
    assert.equal(SW.replyLine({ ...base, coachesOn: false }), 'Replies to your tournament’s emails go to hello@riverdale.example, your club’s public contact.');
    assert.match(SW.replyLine({ ...base, coachesOn: false, noun: 'league' }), /your league’s public contact\.$/);
  });
  it('off, none: no one; the site only where the plan has one', () => {
    const none = { ...base, coachesOn: false, publicContact: null };
    assert.match(SW.replyLine(none), /won’t reach you\. Turn on “Communication with coaches” to send them to the contact above\. Or add a public contact on your site\.$/);
    assert.doesNotMatch(SW.replyLine({ ...none, canSetPublic: false, noun: 'organization' }), /your site/);
  });
  it('only "won’t reach you" takes the warn tone (/design 2026-11-29)', () => {
    assert.equal(SW.replyReachesNoOne(base), false);
    assert.equal(SW.replyReachesNoOne({ ...base, coachesOn: false }), false, 'the public contact receives them');
    assert.equal(SW.replyReachesNoOne({ ...base, coachesOn: false, publicContact: null }), true);
    assert.equal(SW.replyReachesNoOne({ ...base, to: null, publicContact: null }), true);
    const page = readCode('app/[orgSlug]/admin/tournaments/settings/event/page.tsx');
    assert.match(page, /W\.replyReachesNoOne\(\{[^}]*\}\) \? es\.hintWarn : ck\.hint/);
  });
  it('the page reads the emails\' own chain, shows no line on a failed read, and follows the switch live', () => {
    const route = readCode('app/api/admin/tournament-branding/route.ts');
    assert.match(route, /tournamentContactTarget\(ctx\.org\.id, tournamentId\)/, 'the same chain the Reply-To reads');
    assert.match(route, /if \(site\.error\) throw/, 'a failed public-contact read is not "none"');
    assert.match(route, /\.\.\.\(reply \? \{ reply \} : \{\}\),/, 'no facts → no key → no line');
    const page = readCode('app/[orgSlug]/admin/tournaments/settings/event/page.tsx');
    assert.match(page, /W\.replyLine\(\{\s*coachesOn: contactShowToCoaches,\s*to,/);
    assert.match(page, /defaultContactMemberId === replyFacts\.loadedMemberId\s*\? replyFacts\.whenOn/);
  });
});
