/**
 * seed-club-fixture.mjs — the Club Tier Readiness walk fixture: a whole rep club on the Club plan.
 *
 * Every § walk in `docs/projects/active/CLUB_TIER_PRODUCTION_READINESS_PLAN.md` signs in here. It is
 * the first fixture on this platform that has a club's board AND its teams AND its coaches AND its
 * money in one org — before it, `uat-club-org` held two people and nothing else (plan H01).
 *
 * ⚠ WHY A NEW ORG AND NOT `uat-club-org` (decided 2026-09-25, Stage 0):
 *   · `plan-gating.spec.ts` pins that org's admin to the role DEFAULTS (ruling D8: every program the
 *     plan carries, Families refused). Granting that admin what this walk needs would break it.
 *   · The Stripe billing spec can leave `uat-club-org` CANCELLED (plan-gating re-activates it before
 *     it runs). A walk fixture another spec cancels is a walk that dies halfway.
 *   · Its owner is the shared `uat-owner@` account, which owns three orgs — every walk would start
 *     at an org picker.
 *
 * WHAT IS IN IT (identities the walk pins — never figures the calendar moves):
 *   · `uat-rep-club` — "UAT Rep Club", plan `club`, team limit 15, public site ON.
 *   · Four board sign-ins: owner · admin · treasurer · registrar (`league_registrar`).
 *       - The ADMIN holds explicit grants for every module the plan carries (rep teams, accounting,
 *         public site, house league, families). Since ruling D8 (Stage 1) the role's defaults carry
 *         all of them but Families; the explicit grants stay so Families opens for the walk.
 *       - The TREASURER is left on the role's DEFAULTS, deliberately: Accounting, and the teams'
 *         money inside it (allocations, payment requests, each team's account) — never the Rep
 *         teams area (D8's "read of rep teams", owner 2026-11-20). Defect C03 (the empty team list
 *         and the Payment Requests wall) is fixed; the club UAT suite pins the defaults as they are.
 *       - The REGISTRAR is on defaults too (house league only) — which is what the role is for.
 *   · Nine rep teams in two groups: Senior (15U AAA, 15U AA, 16U AA, 14U AA, 18U AA — archived) and Junior
 *     (13U AAA, 12U AA, 11U AA, 9U AA). Club Tier Stage 2 · session 3 added 12U AA (a live season with a
 *     roster and NO head coach) and 16U AA (a CLOSED season with no next one), plus a pending head-coach
 *     invitation on 9U AA (its accept link printed at the end), a club invitation waiting on 11U AA's
 *     coach's home page, three club templates (one switched off) and signed copies on two teams. Program years in all three live states: last year COMPLETED, this year ACTIVE
 *     (four teams), and one DRAFT year on 9U AA (a team being prepared for next season, no coach).
 *       ⚠ The draft year sits on its OWN team on purpose: the coach projection follows the newest
 *         draft/active year, so a draft beside an active year would land that team's coach on an
 *         empty season (plan B03) — and the walk's "coach lands in a populated portal" would fail
 *         for a reason Stage 2 owns.
 *   · A head coach with a real sign-in on each active team: the three rows the admin Coaches route
 *     writes (a capability-less `coach` org membership, the team staff membership — the access
 *     truth since mig 245 — and the live season's projection row), PLUS a projection row on the
 *     completed record year, which the product would have written when that season was live (the
 *     route itself only ever writes the live year's). (The dev seed writes none — B13.)
 *   · Rosters with guardians. Three households have a child on TWO teams, and one of them also has
 *     a child in the house league — so Families shows real multi-programme households.
 *   · This year's org budget (four lines, split into months) and the Club Tier Stage 3a money loop,
 *     written through the real one-step moves (mig 315): Diamond fees with two OVERDUE teams (one with no
 *     head coach), a coach's SENT payment waiting to be confirmed, one RECEIVED then UNDONE, the rest on
 *     track; payment requests in every state (two waiting and holding payouts, approved, declined,
 *     reversed); the club's General ledger with a pending cheque, a void, two spellings of one payee and
 *     a float to the tournament's own book; a tournament the club hosts with its own 15U AAA linked in, tryouts OPEN on 15U AAA
 *     (the public "Tryouts are open" card), and a house-league season open for registration.
 *   · Club Tier Stage 3b (the screens, 2026-10-06): revenue on the plan — a sponsor line (dated) and a grant line
 *     with NO date yet; TWO allocations from Diamond permits with some of the line still left to allocate; the
 *     club's lines FILED under the plan's words (one under a word with no line: off-plan), two older ones left
 *     Not filed; the tournament's book taking in its registrations; two teams recording payments to the shared
 *     payee after it was shared (the payee report); and money in on three teams, 16U AA's on its CLOSED season,
 *     so each team's cash on hand — and a team between seasons — reads a real figure.
 *   · Club Tier Stage 3c (the fiscal year, 2026-10-07): the club runs a SEPTEMBER fiscal year. The year before the
 *     one today falls in (2025–26 when built in the fall of 2026) is CLOSED — through the real one step
 *     (`club_fiscal_year_close`), with its locked closing — and at its close it still held open money: unpaid
 *     installments on its bill (13U AAA's, and 14U AA's on a FINISHED 2026 Season while its 2027 Season runs —
 *     call 1 and the Club tab's earlier bills; 14U AA's first payment, recorded now, counts in its 2027 Season), a
 *     request waiting on the club, a line filed under no word and an uncleared cheque. Today's year is open, with
 *     the plan above (Diamond permits has $450.00 left for the New allocation walk). Town of Milton, shared with the
 *     teams, has the club's records in both years. Everything the closed year holds is dated INSIDE it, never
 *     days-from-now (those drift between years with the calendar).
 *   · A SECOND club, `uat-calendar-club` ("UAT Calendar Club" — January, a plan this calendar year and next, nothing
 *     closed, one owner), for walking the first-time set-up and the move to September. `--calendar-club` rebuilds
 *     it alone, any time, so the transition walk can be walked again without touching UAT Rep Club.
 *
 * Run:   node --env-file=.env.local scripts/seed-club-fixture.mjs           (build if absent)
 *        node --env-file=.env.local scripts/seed-club-fixture.mjs --reset   (delete + rebuild)
 *        node --env-file=.env.local scripts/seed-club-fixture.mjs --calendar-club   (rebuild ONLY the calendar club)
 *        node --env-file=.env.local scripts/seed-club-fixture.mjs --rep-only-club   (rebuild ONLY the rep-only club, Stage 4b-2a)
 *        node --env-file=.env.local scripts/seed-club-fixture.mjs --club-venues     (ADD the Stage 6a venues + bookings)
 *        node --env-file=.env.local scripts/seed-club-fixture.mjs --part-b-coaches  (ADD the Stage 4c-2 Part B coaches to the rep-only club)
 *   · Club Tier Stage 6a (the venue book and the clash check, 2026-10-08): the club's Venue library — Lions Park
 *     (Diamonds 1–3), Kinsmen Park (Diamonds A, B), Westfield School (no facilities) — 13U AAA's own places (its own
 *     "Lions Park", never merged, and Centennial Park), and a week of bookings on them from the first Tuesday at least
 *     a week out: 14U AA on Lions Park Diamond 2 against 13U AAA's practice (the hub's clash), 11U AA at Lions Park
 *     with no diamond set, 11U AA on Kinsmen Park Diamond B, and in the house league Reds vs Blues on Diamond B.
 *     `--club-venues` adds just this to a fixture that exists — additive, re-runnable, never a reset.
 *        node --env-file=.env.local scripts/seed-club-fixture.mjs --club-permits    (ADD the Stage 10a permits)
 *   · Club Tier Stage 10a (permits, 2026-10-11): Fall diamonds — Town of Milton, P-<year>-1187, Lions Park Diamond 2 Tue
 *     and Thu 5:30–9:00 p.m. and Kinsmen Park Diamond B Tue 6:00–9:00 p.m., eight weeks that FLOAT around the 6a bookings
 *     (13U AAA's and 14U AA's Tuesdays inside, 11U AA's Wednesday at Lions Park not held, so no permit line), $3,200.00 on the open year's
 *     "Diamond permits — city fields" (80 h → $40.00 an hour); Lakeshore Dome (Fields 1–6, a bookings contact) and Winter
 *     dome <open year> — Fields 1–4 full, 5–6 half, Sundays 8:00–11:00 a.m. from the first Sunday of October, 26 Sundays
 *     with the 13th off (25 held), $27,000.00 on the open year's Dome Time line ($72.00 a full field, $36.00 a half); Lions
 *     Park's bookings contact. `--club-permits` needs `--club-venues` first; additive, re-runnable, never a reset — money
 *     on the OPEN year only, never the closed one.
 * Without --reset an existing fixture is left alone (and its sign-ins printed): a walk in progress
 * must never be rebuilt under the walker by an accidental re-run.
 *
 * ⚠ DEV ONLY. Refuses to run against the production project. Sign-ins default to the standing
 * UAT password and can be overridden with UAT_REP_CLUB_{OWNER,ADMIN,TREASURER,REGISTRAR}_{EMAIL,PASSWORD}
 * (the `UAT_REP_CLUB_` prefix because `UAT_CLUB_ORG_SLUG` already names the OTHER club org).
 */
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { insertCommitmentWithRecords, paidOnce } from './lib/seed-commitment-records.mjs';
import { DATES_OFF_MARK } from './lib/club-fixture-marks.mjs';
import { ensureFixtureUser, findUserByEmail as findUserByEmailIn } from './lib/fixture-user.mjs';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('✗ Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. Run with --env-file=.env.local');
  process.exit(1);
}
if (url.includes('qcttcboqysynwcdyghil')) {
  console.error('✗ Refusing to run: that is the PRODUCTION project.');
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false } });
const RESET = process.argv.includes('--reset');

const die = (label, error) => { if (error) { console.error(`✗ ${label}: ${error.message}`); process.exit(1); } };
const ok = (m) => console.log(`  ✓ ${m}`);
const head = (m) => console.log(`\n── ${m} ${'─'.repeat(Math.max(0, 74 - m.length))}`);
async function one(label, q) { const { data, error } = await q; die(label, error); return data; }

// ── Constants ──────────────────────────────────────────────────────────────────
const ORG_SLUG = 'uat-rep-club';
const ORG_NAME = 'UAT Rep Club';
const MARKER = '[UAT_PROTECTED] Club Tier Readiness walk fixture — scripts/seed-club-fixture.mjs (rebuild with --reset). Do not wipe.';
const DEFAULT_PASSWORD = 'UATPassword2026!';

const Y = new Date().getFullYear();
const DAY = 86_400_000;
/** The calendar day a person is standing in — never the UTC one (see seed-qa-day-fixtures.mjs). */
const isoDate = (d) => { const t = new Date(d); t.setMinutes(t.getMinutes() - t.getTimezoneOffset()); return t.toISOString().slice(0, 10); };
const daysFromNow = (n) => isoDate(Date.now() + n * DAY);
const nowIso = new Date().toISOString();

// ── The fiscal year (Club Tier Stage 3c) — UAT Rep Club runs September to August ─────────────────────────────
// The pure rule's twin for a club with no short year (lib/club-fiscal-year.ts `fiscalYearOf`); the database finds
// the same years (`club_fiscal_year_ensure`). The fixture's two years are found from TODAY, so the shape — one
// closed year, one open — holds whenever it is built; their names follow ("2025–26", "2026–27" in the fall of 2026).
const FIRST_MONTH = 9;
const TODAY = isoDate(Date.now());
const pad2 = (n) => String(n).padStart(2, '0');
const addDays = (day, n) => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const fyFirstOf = (day) => `${Number(day.slice(5, 7)) >= FIRST_MONTH ? Number(day.slice(0, 4)) : Number(day.slice(0, 4)) - 1}-${pad2(FIRST_MONTH)}-01`;
const fyOf = (day) => {
  const first = fyFirstOf(day);
  const last = addDays(`${Number(first.slice(0, 4)) + 1}${first.slice(4)}`, -1);
  return { first, last, name: first.slice(0, 4) === last.slice(0, 4) ? first.slice(0, 4) : `${first.slice(0, 4)}–${last.slice(2, 4)}` };
};
const CUR = fyOf(TODAY);                      // the open year
const PREV = fyOf(addDays(CUR.first, -1));    // the year the fixture CLOSES
/** A day by its month in the open year (September–December of its first calendar year, January–August of its second), or the closed one. */
const dayIn = (fy) => (month, day = 1) => `${Number(fy.first.slice(0, 4)) + (month >= FIRST_MONTH ? 0 : 1)}-${pad2(month)}-${pad2(day)}`;
const inCur = dayIn(CUR);
const inPrev = dayIn(PREV);
/** The calendar year the closed fiscal year's season was PLAYED in (spring and summer: its second calendar year). */
const PLAYED = Number(PREV.last.slice(0, 4));

// The second club (Club Tier Stage 3c): on January, for the first-time set-up and the move to September.
const CAL_SLUG = 'uat-calendar-club';
const CAL_NAME = 'UAT Calendar Club';
const CAL_MARKER = '[UAT_PROTECTED] Club Tier Stage 3c transition fixture — scripts/seed-club-fixture.mjs (rebuild with --calendar-club). Do not wipe.';
const CAL_OWNER = {
  name: 'Jamie Laurent', title: 'Treasurer',
  email: (process.env.UAT_CALENDAR_CLUB_OWNER_EMAIL ?? 'uat-calendar-owner@uat-rep-club.local').toLowerCase(),
  password: process.env.UAT_CALENDAR_CLUB_OWNER_PASSWORD ?? DEFAULT_PASSWORD,
};
// Club Tier Stage 4b-2a — the rep-only club (`--rep-only-club`; built by buildRepOnlyClub at the end of this file).
const REP_ONLY_SLUG = 'uat-rep-only';
const REP_ONLY_NAME = 'UAT Lakeshore Lynx';
const REP_ONLY_MARKER = '[UAT_PROTECTED] Club Tier Stage 4b-2a rep-only club — scripts/seed-club-fixture.mjs (rebuild with --rep-only-club). Do not wipe.';
// Club Tier Stage 4c-1 — what the About page and its footer door show (walk fixture; owner yes 2026-10-21): a social link,
// two contacts (one a personal address, so the editor's role-address nudge shows), three documents under two headings,
// and a question whose answer mentions a past year (so the past-year hint shows). No notice: the walk posts one.
const LAKESHORE_ABOUT = {
  social_instagram: 'https://instagram.com/uatlakeshorelynx',
  home_section_order: ['teams', 'about', 'league', 'tournaments', 'archives'],
  contacts: [
    { id: 'c-registration', role: 'Registration', email: 'registrar@uat-lakeshore-lynx.local' },
    { id: 'c-equipment', role: 'Equipment', email: 'lynx.equipment.uat@gmail.com' },
  ],
  documents: [
    { id: 'd-parent', heading: 'Codes of conduct', title: 'Parent code of conduct', url: 'https://example.com/lynx/parent-code.pdf' },
    { id: 'd-coach', heading: 'Codes of conduct', title: 'Coach code of conduct', url: 'https://example.com/lynx/coach-code.pdf' },
    { id: 'd-concussion', heading: 'Safety', title: 'Concussion policy', url: 'https://example.com/lynx/concussion' },
  ],
  questions: [
    { id: 'q-tryouts', question: 'When are tryouts?', answer: 'Tryouts for the 2025 season run in early September. Each team posts its days on its tryout page.' },
  ],
};
// Club Tier Stage 4d — the club's sponsors (walk fixture; owner yes 2026-10-23: the smallest set that shows every shape).
// Riverside Dental has a logo and a link; Hall Real Estate is a name only (the strip shows the name as text, and it is no
// link); Summit Physio has a logo and a link and an end day long past, so it is ENDED: families do not see it, the editor
// marks it Ended, and bringing it back is one edit. `mark` is drawn here into a small PNG stored where the admin's upload
// route puts one; `lakeshoreSponsorRows` turns it into the row's `logoUrl`.
// ⚖ Board Ready Stage 6 (mig 525): the one sponsor list lives in club_sponsors + club_sponsor_places now — each a business
// with one typed place, "The club", keeping its last day (`seedLakeshoreSponsors`). The old site-content column is not written.
const LAKESHORE_SPONSORS = [
  { id: 's-riverside', name: 'Riverside Dental', link: 'https://example.com/lynx/riverside-dental', mark: { top: 'Riverside', bottom: 'Dental', colour: '#14595C' } },
  { id: 's-hall', name: 'Hall Real Estate' },
  { id: 's-summit', name: 'Summit Physio', link: 'https://example.com/lynx/summit-physio', endsOn: '2025-12-31', mark: { top: 'Summit', bottom: 'Physio', colour: '#243B57' } },
];
/** A sponsor's logo: `mark` drawn into a small PNG, stored where the admin's upload route puts one; its public address. */
let logoBucketReady = false;
async function uploadSponsorMark(clubId, mark) {
  const sharp = (await import('sharp')).default;
  if (!logoBucketReady) {
    const { data: buckets } = await db.storage.listBuckets();
    if (!buckets?.some(b => b.name === 'org-logos')) die('sponsor logo bucket', (await db.storage.createBucket('org-logos', { public: true })).error);
    logoBucketReady = true;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="216" viewBox="0 0 160 72">
    <circle cx="34" cy="36" r="17" fill="${mark.colour}"/>
    <text x="62" y="33" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="${mark.colour}">${mark.top}</text>
    <text x="62" y="51" font-family="Arial, sans-serif" font-size="15" fill="${mark.colour}">${mark.bottom}</text></svg>`;
  const path = `${clubId}/sponsors/${crypto.randomUUID()}.png`;
  die('sponsor logo upload', (await db.storage.from('org-logos').upload(path, await sharp(Buffer.from(svg)).png().toBuffer(), { contentType: 'image/png', upsert: false })).error);
  return db.storage.from('org-logos').getPublicUrl(path).data.publicUrl;
}
async function lakeshoreSponsorRows(clubId) {
  const rows = [];
  for (const { mark, ...row } of LAKESHORE_SPONSORS) {
    if (mark) row.logoUrl = await uploadSponsorMark(clubId, mark);
    rows.push(row);
  }
  return rows;
}
async function seedLakeshoreSponsors(clubId) {
  const rows = await lakeshoreSponsorRows(clubId);
  for (const [i, s] of rows.entries()) {
    const { data, error } = await db.from('club_sponsors').insert({
      org_id: clubId, name: s.name, link: s.link ?? null, logo_url: s.logoUrl ?? null, position: i + 1,
    }).select('id').single();
    die('sponsor', error);
    die('sponsor place', (await db.from('club_sponsor_places').insert({ org_id: clubId, sponsor_id: data.id, kind: 'club', ends_on: s.endsOn ?? null, source: 'typed' })).error);
  }
}
// Public tournament pages · Sponsors Part 1 — UAT Rep Club's tournament's sponsors (`--tournament-sponsors`,
// `addTournamentSponsors`): seven show on its Overview, one ended yesterday.
const TOURNAMENT_SPONSOR_PACKAGE = 'Tournament weekend partner';
const TOURNAMENT_SPONSORS = [
  { name: 'Bronte Park Pizza', link: 'https://example.com/rep-club/bronte-park-pizza', mark: { top: 'Bronte Park', bottom: 'Pizza', colour: '#9A2B1F' } },
  { name: 'Miller Foods', link: 'https://example.com/rep-club/miller-foods', mark: { top: 'Miller', bottom: 'Foods', colour: '#2F5D2B' }, alsoClub: true },
  { name: 'Oakridge Dental', link: 'https://example.com/rep-club/oakridge-dental', mark: { top: 'Oakridge', bottom: 'Dental', colour: '#14595C' } },
  { name: 'Ace Sports Supply', link: 'https://example.com/rep-club/ace-sports' },
  { name: 'Milton Ford', link: 'https://example.com/rep-club/milton-ford', mark: { top: 'Milton', bottom: 'Ford', colour: '#243B57' }, endsIn: 60 },
  { name: 'Cedar Ridge Landscaping', mark: { top: 'Cedar Ridge', bottom: 'Landscaping', colour: '#5B4A1E' } },
  { name: 'Lakeview Insurance', link: 'https://example.com/rep-club/lakeview-insurance', mark: { top: 'Lakeview', bottom: 'Insurance', colour: '#3B2F6B' }, deal: true },
  { name: 'Northside Roofing', link: 'https://example.com/rep-club/northside-roofing', mark: { top: 'Northside', bottom: 'Roofing', colour: '#6B2F2F' }, endsIn: -1 },
];
const REP_ONLY_OWNER = {
  name: 'Dana Whitfield',
  email: (process.env.UAT_REP_ONLY_OWNER_EMAIL ?? 'uat-rep-only-owner@uat-rep-club.local').toLowerCase(),
  password: process.env.UAT_REP_ONLY_OWNER_PASSWORD ?? DEFAULT_PASSWORD,
};
// Club Tier Stage 6a (`--club-venues` and the full build) — the club's venues and a week of bookings on them; the step
// itself is `addClubVenues`, at the end of this file.
/** The one marker on every row this step writes — a re-run deletes exactly these and writes them again. */
const SIXA_MARK = 'Seeded for the Stage 6 walks (scripts/seed-club-fixture.mjs --club-venues).';
const SIXA_VENUES = [
  { name: 'Lions Park', address: '41 Lions Park Dr', facilities: ['Diamond 1', 'Diamond 2', 'Diamond 3'] },
  { name: 'Kinsmen Park', address: '200 Kinsmen Way', facilities: ['Diamond A', 'Diamond B'] },
  { name: 'Westfield School', address: '120 Westfield Rd', facilities: [] },
];
/** Filled by addClubVenues, read by printClubVenues. */
let sixaDates = null;
// Club Tier Stage 10a (`--club-permits` and the full build) — the step itself is `addClubPermits`, at the end of this file.
/** The one marker on every permit this step writes — a re-run deletes exactly these and writes them again. */
const PERMIT_MARK = 'Seeded for the Stage 10a walks (scripts/seed-club-fixture.mjs --club-permits).';
/** Filled by addClubPermits, read by printClubPermits. */
let permitNotes = null;
// Club Tier Stage 13c (`--club-dates-off`) — the step itself is `addClubDatesOff`, at the end of this file; its marker
// (DATES_OFF_MARK, on every row it writes) is shared with the sweep's context in scripts/lib/club-fixture-marks.mjs.

/** The 9U AA head-coach invitation's raw token — set when the fixture is BUILT (printed once, at the end). */
let inviteToken = null;

const board = [
  { key: 'OWNER',     role: 'owner',            name: 'Morgan Ellis',   title: 'President' },
  { key: 'ADMIN',     role: 'admin',            name: 'Dana Kowalski',  title: 'Club Administrator',
    // D8 is Stage 1; until then the walk needs the admin to reach every module the plan carries.
    capabilities: { module_rep_teams: true, module_accounting: true, module_public_site: true, module_house_league: true, module_families: true } },
  { key: 'TREASURER', role: 'treasurer',        name: 'Avery Chen',     title: 'Treasurer' },          // defaults, on purpose
  { key: 'REGISTRAR', role: 'league_registrar', name: 'Riley Okonkwo',  title: 'Registrar' },          // defaults, on purpose
].map(p => ({
  ...p,
  email: (process.env[`UAT_REP_CLUB_${p.key}_EMAIL`] ?? `uat-club-${p.key.toLowerCase()}@uat-rep-club.local`).toLowerCase(),
  password: process.env[`UAT_REP_CLUB_${p.key}_PASSWORD`] ?? DEFAULT_PASSWORD,
}));

const GROUPS = ['Senior', 'Junior'];
/** years: which program years exist, oldest first (creation order matters — see header). */
const TEAMS = [
  { slug: '15u-aaa', name: '15U AAA', division: '15U', group: 'Senior', color: '#1E3A8A', years: ['completed', 'active'],
    // schedule 'public_link' (public-page layout, club Part 5): the club's public team page shows its mirrored Invitational
    // games and the link into the tournament (C6, club → tournament); the entry is linked to its rep team just below.
    coach: { email: 'uat-club-coach-15aaa@uat-rep-club.local', name: 'Jordan Reyes' }, tryoutsOpen: true, schedule: 'public_link' },
  { slug: '15u-aa',  name: '15U AA',  division: '15U', group: 'Senior', color: '#0F766E', years: ['completed', 'active'],
    coach: { email: 'uat-club-coach-15aa@uat-rep-club.local', name: 'Sam Whitford' } },
  { slug: '18u-aa',  name: '18U AA',  division: '18U', group: 'Senior', color: '#6B7280', years: ['completed'], archived: true },
  { slug: '13u-aaa', name: '13U AAA', division: '13U', group: 'Junior', color: '#B91C1C', years: ['completed', 'active'],
    coach: { email: 'uat-club-coach-13aaa@uat-rep-club.local', name: 'Priya Nair' } },
  { slug: '11u-aa',  name: '11U AA',  division: '11U', group: 'Junior', color: '#7C3AED', years: ['active'],
    coach: { email: 'uat-club-coach-11aa@uat-rep-club.local', name: 'Marcus Bell' } },
  { slug: '9u-aa',   name: '9U AA',   division: '9U',  group: 'Junior', color: '#CA8A04', years: ['draft'] },
  // Club Tier Stage 2 · session 3 — the states the §C/§D walks need (the board's reds, the season doors):
  //   12U AA — a live season with a roster and NO head coach (the red "No head coach");
  //   16U AA — a CLOSED season with no next one, its head coach still on staff (Start the next / Reopen).
  { slug: '12u-aa',  name: '12U AA',  division: '12U', group: 'Junior', color: '#0E7490', years: ['completed', 'active'] },
  { slug: '16u-aa',  name: '16U AA',  division: '16U', group: 'Senior', color: '#9D174D', years: ['completed'],
    coach: { email: 'uat-club-coach-16aa@uat-rep-club.local', name: 'Casey Morgan' } },
  // Club Tier Stage 3c — call 1 and the Club tab's earlier bills: a team whose season played in the closed fiscal
  // year is FINISHED, still owing on a bill made on it, while its next season runs.
  { slug: '14u-aa',  name: '14U AA',  division: '14U', group: 'Senior', color: '#065F46', years: ['completed', 'active'],
    seasonYears: { completed: PLAYED, active: PLAYED + 1 },
    coach: { email: 'uat-club-coach-14aa@uat-rep-club.local', name: 'Taylor Brooks' } },
];
const yearFor = (status) => status === 'completed' ? Y - 1 : status === 'draft' ? Y + 1 : Y;

// Households with a child on TWO teams (and one in the house league too) — Families' real case.
const SHARED = [
  { last: 'Okafor',    first: 'Chidi',  email: 'okafor.family@example.test',    phone: '905-555-0141', kids: [['Ada', '15u-aaa'], ['Emeka', '13u-aaa']] },
  { last: 'Lindqvist', first: 'Karin',  email: 'k.lindqvist@example.test',      phone: '905-555-0172', kids: [['Nils', '15u-aa'], ['Freya', '11u-aa']] },
  { last: 'Tremblay',  first: 'Julie',  email: 'julie.tremblay@example.test',   phone: '905-555-0198', kids: [['Luc', '13u-aaa'], ['Elise', '11u-aa']], league: 'Noah' },
];
const FIRST = ['Liam', 'Mason', 'Ethan', 'Owen', 'Caleb', 'Leo', 'Ryan', 'Theo', 'Jack', 'Evan', 'Aiden', 'Wyatt', 'Isaac', 'Hudson', 'Gavin', 'Miles'];
const LAST = ['Martin', 'Roy', 'Gagnon', 'Singh', 'Walsh', 'Bouchard', 'Patel', 'Campbell', 'Morin', 'Fraser', 'Lee', 'Byrne', 'Hughes', 'Dubois', 'Grant', 'Kaur'];
const GUARDIAN_FIRST = ['Sarah', 'Mike', 'Jen', 'Dave', 'Amanda', 'Chris', 'Lisa', 'Paul', 'Nicole', 'Steve', 'Kate', 'Rob'];

// ── Auth + membership helpers (the qa-day recipes) ───────────────────────────────
const findUserByEmail = email => findUserByEmailIn(db, email);
async function ensureUser(email, password, fullName) {
  // Re-asserts the password so the walk card is always true (a tester may have changed it).
  const { user, created } = await ensureFixtureUser(db, { email, password, userMetadata: { full_name: fullName } });
  if (created) ok(`sign-in created ${email}`);
  return user;
}

// ── Club Tier Stage 6a — `--club-venues`: ADD the club's venues and a week of bookings on them, and stop ──────
// Additive, never a reset (a reset ends every session's club sign-ins). Re-running replaces exactly what this
// step wrote (rows it marks), so it can be run again before a walk without touching anything else.
if (process.argv.includes('--club-venues')) {
  head(`Club Tier Stage 6a — venues and bookings for ${ORG_NAME} (added; nothing rebuilt)`);
  await addClubVenues();
  head('Done');
  printClubVenues();
  process.exit(0);
}

// ── Club Tier Stage 10a — `--club-permits`: ADD the club's permits, and stop ──────────────────────────────────
// Additive, never a reset. Re-running replaces exactly the permits this step wrote (their notes carry PERMIT_MARK).
if (process.argv.includes('--club-permits')) {
  head(`Club Tier Stage 10a — permits for ${ORG_NAME} (added; nothing rebuilt)`);
  await addClubPermits();
  head('Done');
  printClubPermits();
  process.exit(0);
}

// ── Club Tier Stage 13c — `--club-dates-off`: ADD a permit whose dates off took bookings, and stop ──────────────
// Additive, never a reset; needs `--club-venues` (Kinsmen Park) and the house-league season. Re-running replaces exactly
// what this step wrote (rows marked DATES_OFF_MARK).
if (process.argv.includes('--club-dates-off')) {
  head(`Club Tier Stage 13c — a permit's dates off and what they took, for ${ORG_NAME} (added; nothing rebuilt)`);
  await addClubDatesOff();
  head('Done');
  process.exit(0);
}

// ── Club Tier Stage 7d — `--tournament-games[=finished]`: ADD the club tournament's games, and stop ─────────────
// Additive, never a reset. `--tournament-games` = 10–12 days out, scheduled; `--tournament-games=today` = the same,
// starting today (game day); `--tournament-games=finished` = a completed weekend with scores (15U AAA 2nd of 4). Re-running replaces exactly that tournament's games.
const tournamentGamesArg = process.argv.find(a => a === '--tournament-games' || a.startsWith('--tournament-games='));
if (tournamentGamesArg) {
  head(`Club Tier Stage 7d — the tournament's games for ${ORG_NAME} (added; nothing rebuilt)`);
  await addTournamentGames(tournamentGamesArg.endsWith('=finished') ? 'finished' : tournamentGamesArg.endsWith('=today') ? 'today' : 'upcoming');
  head('Done');
  process.exit(0);
}

// ── Public tournament pages · Sponsors Part 1 — `--tournament-sponsors`: ADD the club tournament's sponsors, and stop ─
// Additive, never a reset. Re-running replaces exactly the businesses this step wrote (by name) and their deal.
if (process.argv.includes('--tournament-sponsors')) {
  head(`Public tournament sponsors — ${ORG_NAME}'s tournament (added; nothing rebuilt)`);
  await addTournamentSponsors();
  head('Done');
  process.exit(0);
}

// ── Club Tier Stage 4c-2 Part B — `--part-b-coaches`: ADD the walk's coaches to the rep-only club, and stop ──────────
// Additive, never a rebuild (owner yes 2026-10-22: a rebuild would reset the club's saved sign-ins). Re-running puts the
// same three coaches, switches and addresses back exactly as below; nothing else on the club is touched.
if (process.argv.includes('--part-b-coaches')) {
  head(`Club Tier Stage 4c-2 Part B — coaches for ${REP_ONLY_NAME} (added; nothing rebuilt)`);
  await addPartBCoaches();
  head('Done');
  process.exit(0);
}

// ── Club Tier Stage 3c — `--calendar-club`: rebuild ONLY the calendar club, and stop ────────────────
if (process.argv.includes('--calendar-club')) {
  head(`Rebuilding ${CAL_NAME} (${CAL_SLUG}) — UAT Rep Club untouched`);
  await buildCalendarClub();
  head('Done');
  printCalendarClub();
  process.exit(0);
}

// ── Club Tier Stage 4b-2a — `--rep-only-club`: rebuild ONLY the rep-only club, and stop ──────────────────────────
if (process.argv.includes('--rep-only-club')) {
  head(`Rebuilding ${REP_ONLY_NAME} (${REP_ONLY_SLUG}) — UAT Rep Club untouched`);
  await buildRepOnlyClub();
  head('Done');
  printRepOnlyClub();
  process.exit(0);
}

// ── Board Ready Stage 5 Part 3 — `--club-events`: ADD the club's event with free sign-ups, and stop ────────────────
// Additive, never a reset, and no sign-in is touched. Re-running re-dates the same event (its address stays).
if (process.argv.includes('--club-events')) {
  head(`Board Ready Stage 5 Part 3 — a club event with sign-ups for ${ORG_NAME} (added; nothing rebuilt)`);
  await addClubEvents();
  head('Done');
  process.exit(0);
}

// ── Reset ────────────────────────────────────────────────────────────────────────
const existing = await one('find org', db.from('organizations').select('id, internal_notes').eq('slug', ORG_SLUG).maybeSingle());
if (existing && !RESET) {
  head('Fixture already exists — left alone (pass --reset to rebuild it)');
  printSignIns();
  process.exit(0);
}
if (existing) {
  if (!String(existing.internal_notes ?? '').includes('seed-club-fixture.mjs')) {
    console.error(`✗ Refusing to delete ${ORG_SLUG}: it was not made by this script (no marker in internal_notes).`);
    process.exit(1);
  }
  head(`Resetting ${ORG_SLUG}`);
  const orgId = existing.id;
  // Links that do NOT cascade from the org (verified on dev 2026-09-25): payees on ledger lines and
  // expenses, dues payouts on ledger entries, and venue facilities. Clear them, then the org goes.
  const ledgers = await one('ledgers', db.from('accounting_ledgers').select('id').eq('org_id', orgId));
  const ledgerIds = ledgers.map(l => l.id);
  if (ledgerIds.length) {
    die('unlink payees', (await db.from('accounting_entries').update({ payee_id: null }).in('ledger_id', ledgerIds)).error);
    const entries = await one('entries', db.from('accounting_entries').select('id').in('ledger_id', ledgerIds));
    if (entries.length) die('unlink payouts', (await db.from('rep_dues_payouts').update({ accounting_entry_id: null }).in('accounting_entry_id', entries.map(e => e.id))).error);
  }
  die('unlink expense payees', (await db.from('rep_team_expenses').update({ payee_id: null }).eq('org_id', orgId)).error);
  // The club's held time first (mig 322): its blocks name the facilities. Blocks, never permits — a permit carrying
  // money in a closed year refuses a delete; the org's own removal takes the permits.
  // A club schedule's slots name the facilities too (mig 326): the schedules go first, taking their slots and blocks.
  die('delete schedules', (await db.from('club_schedules').delete().eq('org_id', orgId)).error);
  die('delete held time', (await db.from('org_time_blocks').delete().eq('org_id', orgId)).error);
  die('delete facilities', (await db.from('org_venue_facilities').delete().eq('org_id', orgId)).error);
  die('delete org', (await db.from('organizations').delete().eq('id', orgId)).error);
  ok('old fixture deleted (sign-ins kept; they are re-used)');
}

// ── Build ────────────────────────────────────────────────────────────────────────
head(`Building ${ORG_NAME} (${ORG_SLUG})`);
const org = await one('org', db.from('organizations').insert({
  name: ORG_NAME, slug: ORG_SLUG, plan_id: 'club', subscription_status: 'active', account_kind: 'organization',
  is_public: true, is_discoverable: false, theme_preset: 'platform', internal_notes: MARKER,
  is_test_organization: true, // a test organization: no two-step requirement applies here (mig 463)
  // 9999 is what a real Club checkout writes; the column's default of 1 would cap the club at ONE tournament.
  tournament_limit: 9999, team_limit: 15, onboarding_completed_at: nowIso,
  // Club Tier Stage 3c: a September fiscal year (a club with nothing yet just takes the month).
  fiscal_first_month: FIRST_MONTH,
}).select('id').single());
const orgId = org.id;
ok(`org ${orgId}`);

// Board
const people = {};
for (const p of board) {
  const user = await ensureUser(p.email, p.password, p.name);
  people[p.key] = user.id;
  die(`member ${p.key}`, (await db.from('organization_members').insert({
    organization_id: orgId, user_id: user.id, role: p.role, status: 'active',
    display_name: p.name, title: p.title, invited_at: nowIso, accepted_at: nowIso,
    ...(p.capabilities ? { capabilities: p.capabilities } : {}),
  })).error);
}
ok('board: owner · admin (all modules granted) · treasurer (defaults) · registrar (defaults)');
const OWNER = people.OWNER;

// Public site
die('public site', (await db.from('org_public_site_content').insert({
  org_id: orgId,
  tagline: 'Competitive rep baseball for 9U to 18U',
  description: 'UAT Rep Club is a volunteer-run rep program: five competitive teams, one house league, and a summer invitational. (Walk fixture — not a real club.)',
  contact_email: 'info@uat-rep-club.local',
  show_upcoming_tournaments: true, show_archives_link: true,
})).error);
ok('public site on (tagline, about, contact)');

// Groups + teams + years
const groupIds = {};
for (const [i, name] of GROUPS.entries()) {
  groupIds[name] = (await one(`group ${name}`, db.from('rep_team_groups').insert({ org_id: orgId, name, display_order: i }).select('id').single())).id;
}
const team = {};   // slug → { id, years: { completed?, active?, draft? } }
for (const t of TEAMS) {
  const row = await one(`team ${t.name}`, db.from('rep_teams').insert({
    org_id: orgId, name: t.name, slug: t.slug, sport: 'baseball', division: t.division, color: t.color,
    group_id: groupIds[t.group], is_archived: !!t.archived, schedule_visibility: t.schedule ?? 'families',
  }).select('id').single());
  team[t.slug] = { id: row.id, years: {} };
  for (const status of t.years) {
    const year = t.seasonYears?.[status] ?? yearFor(status);
    const py = await one(`year ${t.name} ${year}`, db.from('rep_program_years').insert({
      team_id: row.id, org_id: orgId, name: `${year} Season`, year, status,
      tryout_open: status === 'active' && !!t.tryoutsOpen,
      tryout_description: status === 'active' && t.tryoutsOpen ? `Tryouts for the ${t.name} ${year} roster. Bring a glove, cleats and water.` : null,
    }).select('id').single());
    team[t.slug].years[status] = py.id;
  }
}
ok(`9 teams in 2 groups (18U AA archived; 12U AA has no head coach; 16U AA between seasons; 14U AA on its ${PLAYED + 1} Season, its ${PLAYED} finished); years ${Y - 1} completed · ${Y} active · ${Y + 1} draft (9U AA)`);

// Coaches — the admin Coaches route's three writes, per team
const coachIds = {};
for (const t of TEAMS.filter(x => x.coach)) {
  const user = await ensureUser(t.coach.email, DEFAULT_PASSWORD, t.coach.name);
  coachIds[t.slug] = user.id;
  // The capability-less coach membership (lib/assistant-invites.ts) — a coach is never a board seat.
  die(`coach member ${t.name}`, (await db.from('organization_members').insert({
    organization_id: orgId, user_id: user.id, role: 'coach', status: 'active', display_name: t.coach.name, invited_at: nowIso, accepted_at: nowIso,
  })).error);
  // Access truth (mig 245): the team staff membership.
  die(`staff membership ${t.name}`, (await db.from('rep_team_staff_memberships').insert({
    org_id: orgId, team_id: team[t.slug].id, user_id: user.id, coach_role: 'head_coach', status: 'active', staff_kind: null,
  })).error);
  // The per-season projection — the record year and the live one, oldest first.
  for (const status of ['completed', 'active']) {
    const py = team[t.slug].years[status];
    if (!py) continue;
    die(`projection ${t.name} ${status}`, (await db.from('rep_team_coaches').insert({
      program_year_id: py, team_id: team[t.slug].id, org_id: orgId, user_id: user.id, coach_role: 'head_coach',
    })).error);
  }
}
ok('6 head coaches — membership + staff membership + season projection each (16U AA’s on its closed season)');

// Rosters
let nameCursor = 0;
const nextKid = () => {
  const i = nameCursor++;
  const g = GUARDIAN_FIRST[i % GUARDIAN_FIRST.length];
  const last = LAST[(i * 7) % LAST.length];
  return {
    first: FIRST[i % FIRST.length], last,
    guardian: { first: g, last, email: `${g}.${last}.${i}@example.test`.toLowerCase(), phone: `905-555-${String(1000 + i).slice(-4)}` },
  };
};
let rosterRows = 0;
for (const t of TEAMS) {
  const t_ = team[t.slug];
  // This year's roster (12 per active team), with the shared households woven in.
  const shared = SHARED.flatMap(h => h.kids.filter(([, s]) => s === t.slug).map(([kid]) => ({
    first: kid, last: h.last, guardian: { first: h.first, last: h.last, email: h.email, phone: h.phone },
  })));
  const current = [...shared];
  while (current.length < 12) current.push(nextKid());
  const write = async (pyId, kids) => {
    const rows = kids.map((k, i) => ({
      program_year_id: pyId, team_id: t_.id, org_id: orgId,
      player_first_name: k.first, player_last_name: k.last, player_number: String(i + 2),
      status: 'active', source: 'admin_manual', display_order: i,
      guardian_first_name: k.guardian.first, guardian_last_name: k.guardian.last,
      guardian_email: k.guardian.email, guardian_phone: k.guardian.phone,
    }));
    die(`roster ${t.name}`, (await db.from('rep_roster_players').insert(rows)).error);
    rosterRows += rows.length;
  };
  if (t_.years.active) await write(t_.years.active, current);
  // Last season: ten returning players (the same families — continuity), or a fresh ten.
  if (t_.years.completed) await write(t_.years.completed, t_.years.active ? current.slice(0, 10) : Array.from({ length: 10 }, nextKid));
}
ok(`${rosterRows} roster rows; households Okafor, Lindqvist, Tremblay each have a child on two teams`);

// ── Money ──────────────────────────────────────────────────────────────────────
// Budget words from the PLATFORM library only (org_id null) — a club-made word must not be picked up.
const words = await one('budget words', db.from('budget_items')
  .select('id, name, category_id, budget_categories!inner(name, org_id)').is('org_id', null).is('budget_categories.org_id', null));
const word = (cat, item) => words.find(w => w.name === item && w.budget_categories?.name === cat) ?? null;

const BUDGET = [
  { cat: 'Facilities', item: 'Diamond Permits', description: 'Diamond permits — city fields', months: [[4, 3000], [5, 3000], [6, 3000]] },
  { cat: 'Officials',  item: 'Umpire Fees',     description: 'Umpire fees — home games',     months: [[5, 1500], [6, 1500], [7, 1500]] },
  { cat: 'Admin',      item: 'Insurance',       description: 'Club insurance',               months: [[4, 2500]] },
  { cat: 'Tournaments', item: 'Entry Fees',     description: 'Tournament entry fees',        months: [[6, 1500], [7, 1500]] },
  // Revenue (Club Tier 3b, Ask 4b): a sponsor line split across the year, and a grant with no date yet.
  { cat: 'Sponsorship', item: 'Team sponsorship', description: 'Club sponsors',             months: [[3, 1500], [9, 1500]] },
  { cat: 'Sponsorship', item: 'Grant',            description: 'Town recreation grant',     months: [], total: 2000 },
];
// ⚖ Club Tier Stage 3c: the plan is the OPEN fiscal year's (September to August) — each month falls in that year,
// so April–August are next spring and summer, September–December this fall. The closed year has its own plan below.
const curYearId = await one('open fiscal year', db.rpc('club_fiscal_year_ensure', { p_org: orgId, p_day: CUR.first }));
const lineIds = {};
for (const [i, b] of BUDGET.entries()) {
  const w = word(b.cat, b.item);
  if (!w) die(`budget word ${b.cat} › ${b.item}`, { message: 'not in the platform library — a plan line needs its word' });
  const total = b.total ?? b.months.reduce((s, [, a]) => s + a, 0);
  const line = await one(`budget line ${b.description}`, db.from('org_budget_lines').insert({
    org_id: orgId, fiscal_year_id: curYearId, category_id: w?.category_id ?? null, item_id: w?.id ?? null,
    description: b.description, total_amount: total, sort_order: i,
  }).select('id').single());
  lineIds[b.item] = line.id;
  if (!b.months.length) continue;   // "No date yet": a line with no periods
  die(`periods ${b.description}`, (await db.from('org_budget_periods').insert(b.months.map(([m, amount], j) => ({
    budget_line_id: line.id, period_label: inCur(m).slice(0, 7), period_date: inCur(m), amount, sort_order: j,
  })))).error);
}
ok(`${CUR.name} plan (the open fiscal year): 4 cost lines split by month · revenue: Club sponsors (dated) + Town recreation grant (no date yet)`);

// Ledgers
const general = await one('general ledger', db.from('accounting_ledgers').insert({ org_id: orgId, entity_type: 'org', entity_id: null, name: `${ORG_NAME} — General` }).select('id').single());
const teamLedger = await one('team ledger', db.from('accounting_ledgers').insert({ org_id: orgId, entity_type: 'team', entity_id: team['15u-aaa'].id, name: '15U AAA' }).select('id').single());
const entry = (ledger_id, e) => db.from('accounting_entries').insert({ ledger_id, status: 'posted', created_by: OWNER, ...e });
die('sponsorship', (await entry(general.id, { entry_date: daysFromNow(-50), description: 'Sponsorship — Maple Hardware', amount: 1500, entry_type: 'income', category: 'Sponsorship', payment_method: 'Cheque 1042' })).error);
die('permit', (await entry(general.id, { entry_date: daysFromNow(-45), description: 'Diamond permits — spring block', amount: 2000, entry_type: 'expense', category: 'Facilities', payment_method: 'E-transfer 5531' })).error);
die('team income', (await entry(teamLedger.id, { entry_date: daysFromNow(-70), description: 'Player fee deposits', amount: 2400, entry_type: 'income', category: 'Player fees', payment_method: 'E-transfer' })).error);
ok('ledgers: General (income + expense) and 15U AAA (income)');

// ── Club Tier Stage 3a — the money loop the §E walks need, written through the REAL one-step moves
// (mig 315's functions), so every ledger line, stamp and void is exactly what the product writes:
//   · Diamond fees ${Y} (three installments) — 15U AA and 12U AA OVERDUE (12U AA has no head coach, so a
//     reminder can't reach it); 13U AAA's coach says #2 is SENT (waiting for the club to confirm); 11U AA's
//     #1 RECEIVED and then UNDONE with a reason; 15U AAA on track. #3 falls due inside the 14-day window.
//   · Umpire fees — one installment each, later this season (Coming due's Due → Rest of the season).
//   · Payment requests in every state: two WAITING (one To club, one From club — no team here has dues
//     outstanding, so both read "holding up the payout"), approved, declined, and approved-then-REVERSED.
const METHOD_WORD = { etransfer: 'E-transfer', cheque: 'Cheque', cash: 'Cash', card: 'Card', other: 'Other' };
const TREASURER = people.TREASURER;
async function move(fn, args, label) {
  const { data, error } = await db.rpc(fn, args);
  die(label, error);
  if (!data?.ok) { console.error(`✗ ${label}: ${JSON.stringify(data)}`); process.exit(1); }
  return data;
}

// Allocations — the rows club_allocation_create writes (mig 317), inserted directly
async function allocate({ description, lineItem, lineId, splits }) {
  const total = splits.reduce((sum, x) => sum + x.amount, 0);
  const alloc = await one(`allocation ${description}`, db.from('rep_cost_allocations').insert({
    org_id: orgId, description, total_amount: total, created_by: TREASURER, source_budget_line_id: lineId ?? lineIds[lineItem],
  }).select('id').single());
  const out = {};
  for (const sp of splits) {
    const split = await one(`split ${description}`, db.from('rep_allocation_splits').insert({
      allocation_id: alloc.id, team_id: team[sp.slug].id, program_year_id: team[sp.slug].years[sp.season ?? 'active'], org_id: orgId,
      amount: sp.amount, split_method: 'fixed', split_value: sp.amount, payment_schedule: sp.installments.length > 1 ? 'custom' : 'standard',
    }).select('id').single());
    out[sp.slug] = [];
    for (const [n, [amount, due]] of sp.installments.entries()) {
      out[sp.slug].push(await one(`installment ${description}`, db.from('rep_allocation_installments').insert({
        split_id: split.id, installment_number: n + 1, amount, due_date: due, org_id: orgId, team_id: team[sp.slug].id,
      }).select('id').single()));
    }
  }
  return { id: alloc.id, installments: out };
}
const DIAMOND = `Diamond fees ${Y}`;
const DUE = [daysFromNow(-45), daysFromNow(-15), daysFromNow(10)];
const three = (each) => DUE.map(d => [each, d]);
const diamond = await allocate({
  description: DIAMOND, lineItem: 'Diamond Permits',
  splits: ['15u-aaa', '15u-aa', '13u-aaa', '11u-aa', '12u-aa'].map(slug => ({ slug, amount: 1350, installments: three(450) })),
});
await allocate({
  description: `Umpire fees ${Y}`, lineItem: 'Umpire Fees',
  splits: [
    { slug: '13u-aaa', amount: 1500, installments: [[1500, daysFromNow(45)]] },
    { slug: '11u-aa',  amount: 1500, installments: [[1500, daysFromNow(45)]] },
  ],
});
const teamName = Object.fromEntries(TEAMS.map(t => [t.slug, t.name]));
async function receive(slug, n, { on, method, reference }) {
  const i = diamond.installments[slug][n - 1];
  const what = `${DIAMOND}, ${n} of 3`;
  await move('club_installment_receive', {
    p_installment: i.id, p_org: orgId, p_actor: TREASURER, p_expect: 'unpaid', p_on: on, p_method: method,
    p_method_word: METHOD_WORD[method], p_reference: reference,
    p_club_words: `Allocation received · ${teamName[slug]} · ${what}`, p_team_words: `Allocation paid to ${ORG_NAME} · ${what}`,
    p_category: 'rep_allocation',
  }, `receive ${slug} #${n}`);
}
await receive('15u-aaa', 1, { on: daysFromNow(-47), method: 'cheque', reference: '1188' });
await receive('15u-aaa', 2, { on: daysFromNow(-16), method: 'etransfer', reference: '4471' });
await receive('15u-aa', 1, { on: daysFromNow(-44), method: 'cheque', reference: '1051' });
await receive('13u-aaa', 1, { on: daysFromNow(-46), method: 'etransfer', reference: '3307' });
await receive('11u-aa', 1, { on: daysFromNow(-40), method: 'etransfer', reference: '5520' });
// 11U AA's e-transfer came back from the bank: the club UNDOES it, with a reason the coach reads.
await move('club_installment_undo', {
  p_installment: diamond.installments['11u-aa'][0].id, p_org: orgId, p_actor: TREASURER,
  p_reason: 'The e-transfer was returned by the bank',
}, 'undo 11u-aa #1');
// 13U AAA's coach says #2 is SENT — the coach's conditional update (no ledger line).
die('13u-aaa sent', (await db.from('rep_allocation_installments').update({
  sent_on: daysFromNow(-2), sent_method: 'etransfer', sent_reference: '88213', sent_by: coachIds['13u-aaa'], sent_at: new Date(Date.now() - 2 * DAY).toISOString(),
}).eq('id', diamond.installments['13u-aaa'][1].id).is('paid_at', null).is('sent_at', null)).error);
ok(`${DIAMOND}: 15U AA + 12U AA (no head coach) overdue · 13U AAA #2 sent, waiting · 11U AA #1 received then undone · 15U AAA on track; Umpire fees later`);

// Coach payment requests — every state, decided through the real moves
const req = async (slug, r) => one(`request ${r.description}`, db.from('rep_team_payment_requests').insert({
  org_id: orgId, team_id: team[slug].id, program_year_id: team[slug].years.active, created_by: coachIds[slug] ?? OWNER, ...r,
}).select('id').single());
const reqWords = (slug, type, description) => type === 'charge_to_org'
  ? { club: `Paid to ${teamName[slug]} · ${description}`, team: `From ${ORG_NAME} · ${description}` }
  : { club: `From ${teamName[slug]} · ${description}`, team: `Paid to ${ORG_NAME} · ${description}` };
async function approve(slug, id, type, description, { on, method, reference }) {
  const w = reqWords(slug, type, description);
  await move('club_request_approve', {
    p_request: id, p_org: orgId, p_actor: TREASURER, p_on: on, p_method: method, p_method_word: METHOD_WORD[method],
    p_reference: reference, p_club_words: w.club, p_team_words: w.team,
    p_category: type === 'charge_to_org' ? 'team_charge_to_org' : 'team_payment_to_org',
  }, `approve ${description}`);
}
await req('15u-aaa', { request_type: 'charge_to_org', money_in_meaning: 'reimbursement', amount: 480, description: 'Tournament entry — Burlington Classic', payment_method: 'etransfer', notes: 'Burlington Classic entry. The club agreed at the August meeting to cover one tournament per team.', status: 'pending', created_at: new Date(Date.now() - 9 * DAY).toISOString() });
await req('13u-aaa', { request_type: 'payment_to_org', amount: 180, description: 'Tournament refund — the club’s share', payment_method: 'cheque', status: 'pending', created_at: new Date(Date.now() - 12 * DAY).toISOString() });
const appr = await req('15u-aaa', { request_type: 'payment_to_org', amount: 350, description: 'Umpire fees owed for June', payment_method: 'etransfer', status: 'pending' });
await approve('15u-aaa', appr.id, 'payment_to_org', 'Umpire fees owed for June', { on: daysFromNow(-10), method: 'etransfer', reference: '7710' });
const clinic = await req('13u-aaa', { request_type: 'charge_to_org', money_in_meaning: 'funding', amount: 120, description: 'Umpire clinic, two coaches', payment_method: 'etransfer', status: 'pending' });
await approve('13u-aaa', clinic.id, 'charge_to_org', 'Umpire clinic, two coaches', { on: daysFromNow(-25), method: 'etransfer', reference: '6602' });
await req('15u-aa', { request_type: 'charge_to_org', money_in_meaning: 'funding', amount: 900, description: "New catcher's gear", status: 'denied', denial_reason: "Not in this year's budget — ask again in the spring.", reviewed_by: TREASURER, reviewed_at: new Date(Date.now() - 20 * DAY).toISOString() });
const float = await req('11u-aa', { request_type: 'payment_to_org', amount: 500, description: 'Fundraiser float returned', payment_method: 'cheque', status: 'pending' });
await approve('11u-aa', float.id, 'payment_to_org', 'Fundraiser float returned', { on: daysFromNow(-30), method: 'cheque', reference: '2231' });
await move('club_request_reverse', { p_request: float.id, p_org: orgId, p_actor: TREASURER, p_reason: 'Cheque returned by the bank' }, 'reverse float');
ok('6 coach payment requests: 2 waiting (holding payouts) · 2 approved · declined · approved then reversed');

// ── Tournament with the club's own team ───────────────────────────────────────────
const tourn = await one('tournament', db.from('tournaments').insert({
  org_id: orgId, year: Y, name: `UAT Rep Club Invitational ${Y}`, slug: `uat-rep-club-invitational-${Y}`,
  status: 'active', is_active: true, start_date: daysFromNow(10), end_date: daysFromNow(12), sport: 'baseball', list_in_directory: false,
}).select('id').single());
const div15 = await one('tournament division', db.from('divisions').insert({ tournament_id: tourn.id, name: '15U', display_order: 0, capacity: 8 }).select('id').single());
const entrants = ['UAT Rep Club 15U AAA', 'Oakville Otters 15U', 'Milton Mustangs 15U', 'Guelph Royals 15U'];
let ownEntry = null;
for (const name of entrants) {
  const row = await one(`entrant ${name}`, db.from('teams').insert({
    tournament_id: tourn.id, division_id: div15.id, name, status: 'accepted', payment_status: 'paid', registered_at: nowIso,
  }).select('id').single());
  if (!ownEntry) ownEntry = row;
}
die('link own team', (await db.from('rep_team_tournament_registrations').insert({
  tournament_team_id: ownEntry.id, rep_team_id: team['15u-aaa'].id, org_id: orgId, linked_by_user_id: OWNER, link_source: 'explicit',
})).error);
ok(`tournament "UAT Rep Club Invitational ${Y}" (active) — the club's own 15U AAA entered and linked`);
await addTournamentGames('upcoming');

// ── Club Tier Stage 3a — the club's books: a tournament's book and a transfer to it, two spellings of
// one payee (the Payees page merges them), a pending cheque, and a line voided with its reason.
const tourBook = await one('tournament book', db.from('accounting_ledgers').insert({
  org_id: orgId, entity_type: 'tournament', entity_id: tourn.id, name: `UAT Rep Club Invitational ${Y}`,
}).select('id').single());
await one('tournament float', db.rpc('create_accounting_transfer', {
  p_from_ledger_id: general.id, p_to_ledger_id: tourBook.id, p_amount: 500, p_entry_date: daysFromNow(-8),
  p_description: 'Tournament float', p_category: 'Transfer', p_created_by: TREASURER,
}));
const payee = async (name) => one(`payee ${name}`, db.from('org_payees').insert({ org_id: orgId, team_id: null, name, created_by: TREASURER }).select('id').single());
const mizuno = await payee('Mizuno Canada');
const mizunoLtd = await payee('Mizuno Canada Ltd.');
const town = await payee('Town of Milton');
// ⚖ Ledger Parity D7 (2026-10-02): one payee the club SHARES with its teams (in every team's picker under
// "Shared by your club"), the two Mizuno spellings kept as the club's own. The D7a clock starts here.
die('share Town of Milton', (await db.from('org_payees').update({ shared_with_teams: true, shared_at: new Date().toISOString() }).eq('id', town.id)).error);
die('gear 1', (await entry(general.id, { entry_date: daysFromNow(-33), description: 'Helmets and catcher gear', amount: 1200, entry_type: 'expense', category: 'Equipment', payment_method: 'Cheque 2201', payee_id: mizuno.id, payee_payer: 'Mizuno Canada', created_by: TREASURER })).error);
die('gear 2', (await entry(general.id, { entry_date: daysFromNow(-12), description: 'Practice balls', amount: 340, entry_type: 'expense', category: 'Equipment', payment_method: 'Card', payee_id: mizunoLtd.id, payee_payer: 'Mizuno Canada Ltd.', created_by: TREASURER })).error);
die('permit 2', (await entry(general.id, { entry_date: daysFromNow(-3), description: 'Diamond permit', amount: 1850, entry_type: 'expense', category: 'Facilities', payment_method: 'Cheque 2231', payee_id: town.id, payee_payer: 'Town of Milton', created_by: TREASURER })).error);
die('pending cheque', (await entry(general.id, { entry_date: daysFromNow(-1), description: 'Umpires’ association fees', amount: 640, entry_type: 'expense', category: 'Officials', payment_method: 'Cheque 2230', status: 'pending', notes: 'Not cleared yet', created_by: TREASURER })).error);
die('void line', (await entry(general.id, { entry_date: daysFromNow(-6), description: 'Umpire clinic registration', amount: 240, entry_type: 'expense', category: 'Training', payment_method: 'Card', status: 'void', void_reason: 'Entered twice', voided_by: TREASURER, voided_at: new Date(Date.now() - 5 * DAY).toISOString(), created_by: TREASURER })).error);
ok('books: the tournament\'s own book + a $500.00 float to it · payees "Mizuno Canada" and "Mizuno Canada Ltd." (the club\'s own) and "Town of Milton" (shared with teams) · a pending cheque · a void');

// ── Club Tier Stage 3b — what the §F walks read (the screens, 2026-10-06) ──────────────────────────────
// Straight to the tables, as the books above are. Since mig 317 a club ledger line carries the coach's two
// columns (a budget category and a word); a FILED line writes no free-text category.
const platformWord = (cat, item) => {
  const w = word(cat, item);
  if (!w) die(`word ${cat} › ${item}`, { message: 'not in the platform library' });
  return w;
};
const filed = (cat, item) => { const w = platformWord(cat, item); return { budget_category_id: w.category_id, budget_item_id: w.id }; };
const fileUnder = async (ledgerId, description, cat, item) => {
  const { data, error } = await db.from('accounting_entries').update({ ...filed(cat, item), category: null })
    .eq('ledger_id', ledgerId).eq('description', description).select('id');
  die(`file ${description}`, error);
  if (!data?.length) die(`file ${description}`, { message: 'no such line on the book' });
};
await fileUnder(general.id, 'Sponsorship — Maple Hardware', 'Sponsorship', 'Team sponsorship');
await fileUnder(general.id, 'Diamond permit', 'Facilities', 'Diamond Permits');
await fileUnder(general.id, 'Umpires’ association fees', 'Officials', 'Umpire Fees');        // the pending cheque
await fileUnder(general.id, 'Helmets and catcher gear', 'Facilities', 'Field Equipment');    // a word with no line: Off-plan
// Left Not filed on purpose, as lines typed before 3b read: "Diamond permits — spring block", "Practice balls".

// A second allocation from Diamond permits ($9,000.00 planned; $6,750.00 + $1,800.00 allocated, $450.00 left).
// ⚠ Not named "Diamond fees …": the layout sweep finds THE Diamond fees allocation by that prefix.
await allocate({
  description: `Fall ball diamond fees ${Y}`, lineItem: 'Diamond Permits',
  splits: [
    { slug: '15u-aaa', amount: 900, installments: [[900, daysFromNow(30)]] },
    { slug: '13u-aaa', amount: 900, installments: [[900, daysFromNow(30)]] },
  ],
});

// The tournament's book takes money in of its own, beside its float (the Months grid's other-books row).
die('tournament registrations', (await entry(tourBook.id, {
  entry_date: daysFromNow(-20), description: 'Team registrations — three visiting teams', amount: 1440, entry_type: 'income',
  payment_method: 'E-transfer', ...filed('Tournaments', 'Registration revenue'), created_by: TREASURER,
})).error);

// Two teams record payments to the shared payee AFTER it was shared (the report counts from the share).
const permitWord = platformWord('Facilities', 'Diamond Permits');
const toTown = (slug, description) => ({
  org_id: orgId, team_id: team[slug].id, program_year_id: team[slug].years.active, expense_type: 'expense', description,
  category: 'Facilities', budget_category_id: permitWord.category_id, budget_item_id: permitWord.id,
  payee_id: town.id, payee_payer: 'Town of Milton', created_by: coachIds[slug] ?? OWNER,
});
await insertCommitmentWithRecords(db, { row: toTown('15u-aaa', 'Diamond rental — Lions Park'), ...paidOnce(375, daysFromNow(-9)) });
await insertCommitmentWithRecords(db, {
  row: toTown('13u-aaa', 'Diamond rental — Bennett Park'),
  installments: [{ amount: 250, dueDate: daysFromNow(-20) }, { amount: 250, dueDate: daysFromNow(-4) }],
  payments: [{ amount: 250, paidDate: daysFromNow(-20), installmentNumber: 1 }, { amount: 250, paidDate: daysFromNow(-4), installmentNumber: 2 }],
});

// Money in on three teams, so each one's cash on hand reads a real figure — 16U AA's on its CLOSED season
// (a team between seasons shows its last closed season's closing figure).
const moneyIn = (slug, yearKey, r, cat, item) => db.from('rep_team_money_in').insert({
  org_id: orgId, team_id: team[slug].id, program_year_id: team[slug].years[yearKey], entry_kind: 'income',
  ...filed(cat, item), created_by: coachIds[slug] ?? OWNER, ...r,
});
die('15u-aaa bottle drive', (await moneyIn('15u-aaa', 'active', { amount: 1200, received_date: daysFromNow(-30), description: 'Bottle drive' }, 'Fundraising', 'Fundraising drive')).error);
die('13u-aaa sponsor', (await moneyIn('13u-aaa', 'active', { amount: 800, received_date: daysFromNow(-26), description: 'Team sponsor — Halton Auto', received_from: 'sponsor' }, 'Sponsorship', 'Team sponsorship')).error);
die('16u-aa last season', (await moneyIn('16u-aa', 'completed', { amount: 310, received_date: `${Y - 1}-06-15`, description: 'Bottle drive' }, 'Fundraising', 'Fundraising drive')).error);
ok('3b: four club lines filed (one off-plan), two Not filed · "Fall ball diamond fees" from Diamond permits ($450.00 left) · the tournament\'s book takes in $1,440.00 · 15U AAA and 13U AAA paid Town of Milton · money in on 15U AAA, 13U AAA and 16U AA (closed season)');

// ── Club Tier Stage 3c — the year before, which the fixture CLOSES at the very end (after every write) ───────
// Its plan, its bill and its books, dated INSIDE it. ⚠ The bill is named outside the "Diamond fees" prefix: the
// layout sweep finds THE Diamond fees allocation by that prefix.
const prevYearId = await one('closed fiscal year', db.rpc('club_fiscal_year_ensure', { p_org: orgId, p_day: PREV.first }));
const PREV_PLAN = [
  { cat: 'Facilities',  item: 'Diamond Permits',  description: 'Diamond permits — city fields', months: [[4, 2500], [5, 2500], [6, 2500]] },
  { cat: 'Admin',       item: 'Insurance',        description: 'Club insurance',               months: [[4, 2400]] },
  { cat: 'Sponsorship', item: 'Team sponsorship', description: 'Club sponsors',                months: [[10, 1500], [3, 1500]] },
  { cat: 'Sponsorship', item: 'Grant',            description: 'Town recreation grant',        months: [[11, 2000]] },
];
const prevLineIds = {};
for (const [i, b] of PREV_PLAN.entries()) {
  const w = platformWord(b.cat, b.item);
  const line = await one(`${PREV.name} line ${b.description}`, db.from('org_budget_lines').insert({
    org_id: orgId, fiscal_year_id: prevYearId, category_id: w.category_id, item_id: w.id,
    description: b.description, total_amount: b.months.reduce((s, [, a]) => s + a, 0), sort_order: i,
  }).select('id').single());
  prevLineIds[b.item] = line.id;
  die(`${PREV.name} periods ${b.description}`, (await db.from('org_budget_periods').insert(b.months.map(([m, amount], j) => ({
    budget_line_id: line.id, period_label: inPrev(m).slice(0, 7), period_date: inPrev(m), amount, sort_order: j,
  })))).error);
}

// Its bill, from its Diamond permits line: 15U AAA paid in full inside the year; 13U AAA's second still owed;
// 14U AA's on its FINISHED season — the first paid NOW (call 1: it counts in 14U AA's running season), the second
// still owed (the Club tab's earlier bills).
const PERMIT_SHARE = `Permit share ${PREV.name}`;
const permitShare = await allocate({
  description: PERMIT_SHARE, lineId: prevLineIds['Diamond Permits'],
  splits: [
    { slug: '15u-aaa', amount: 1200, installments: [[600, inPrev(5, 15)], [600, inPrev(7, 15)]] },
    { slug: '13u-aaa', amount: 1200, installments: [[600, inPrev(5, 15)], [600, inPrev(7, 15)]] },
    { slug: '14u-aa', season: 'completed', amount: 1200, installments: [[600, inPrev(5, 15)], [600, inPrev(7, 15)]] },
  ],
});
async function receiveShare(slug, n, { on, method, reference }) {
  const what = `${PERMIT_SHARE}, ${n} of 2`;
  await move('club_installment_receive', {
    p_installment: permitShare.installments[slug][n - 1].id, p_org: orgId, p_actor: TREASURER, p_expect: 'unpaid', p_on: on,
    p_method: method, p_method_word: METHOD_WORD[method], p_reference: reference,
    p_club_words: `Allocation received · ${teamName[slug]} · ${what}`, p_team_words: `Allocation paid to ${ORG_NAME} · ${what}`,
    p_category: 'rep_allocation',
  }, `receive ${slug} ${what}`);
}
await receiveShare('15u-aaa', 1, { on: inPrev(5, 14), method: 'cheque', reference: '1102' });
await receiveShare('15u-aaa', 2, { on: inPrev(7, 10), method: 'etransfer', reference: '4389' });
await receiveShare('13u-aaa', 1, { on: inPrev(5, 20), method: 'etransfer', reference: '3290' });
await receiveShare('14u-aa', 1, { on: addDays(TODAY, -5), method: 'etransfer', reference: '6014' });

// Its books: revenue and costs filed under the plan's words, one Town of Milton record (the shared payee's
// records in two fiscal years), a line filed under NO word, and a cheque still uncleared at the close.
await one(`${PREV.name} books`, db.from('accounting_entries').insert([
  { entry_date: inPrev(10, 20), description: 'Sponsorship — Halton Hills Dental', amount: 1500, entry_type: 'income', payment_method: 'Cheque 0981', ...filed('Sponsorship', 'Team sponsorship') },
  { entry_date: inPrev(3, 12), description: 'Sponsorship — Milton Home Hardware', amount: 1500, entry_type: 'income', payment_method: 'Cheque 1007', ...filed('Sponsorship', 'Team sponsorship') },
  { entry_date: inPrev(11, 18), description: 'Town recreation grant', amount: 2000, entry_type: 'income', payment_method: 'E-transfer 2210', ...filed('Sponsorship', 'Grant') },
  { entry_date: inPrev(4, 2), description: 'Club insurance — annual premium', amount: 2380, entry_type: 'expense', payment_method: 'E-transfer 7720', ...filed('Admin', 'Insurance') },
  { entry_date: inPrev(4, 18), description: 'Diamond permits — spring block (Town)', amount: 3900, entry_type: 'expense', payment_method: 'Cheque 2104', payee_id: town.id, payee_payer: 'Town of Milton', ...filed('Facilities', 'Diamond Permits') },
  { entry_date: inPrev(6, 9), description: 'Field line paint', amount: 185, entry_type: 'expense', category: 'Field supplies', payment_method: 'Card' },
  { entry_date: inPrev(8, 26), description: 'Fence repair — Lions Park', amount: 420, entry_type: 'expense', status: 'pending', payment_method: 'Cheque 2219', notes: 'Not cleared at the close', ...filed('Facilities', 'Diamond Permits') },
].map(e => ({ ledger_id: general.id, status: 'posted', created_by: TREASURER, ...e }))).select('id'));

// A request waiting on the club, filed in the closed year (a request belongs to the year it was filed in).
await req('15u-aaa', { request_type: 'charge_to_org', money_in_meaning: 'reimbursement', amount: 260, description: 'Provincials hotel deposit', payment_method: 'etransfer', status: 'pending', created_at: `${inPrev(8, 12)}T16:00:00Z` });
ok(`${PREV.name} (closed at the end): its plan · "${PERMIT_SHARE}" — 15U AAA paid, 13U AAA's second owed, 14U AA's first paid now (its ${PLAYED + 1} Season carries it) and second owed · books filed, "Field line paint" under no word, "Fence repair — Lions Park" uncleared, Town of Milton in both years · a request waiting`);

// ── House league for the registrar ───────────────────────────────────────────────
const season = await one('league season', db.from('league_seasons').insert({
  org_id: orgId, name: `${Y} Fall House League`, slug: `${Y}-fall-house-league`, sport: 'baseball', status: 'registration_open',
  registration_fee: 150, season_start_date: daysFromNow(21), season_end_date: daysFromNow(90),
}).select('id').single());
const u9 = await one('league division', db.from('league_divisions').insert({ season_id: season.id, name: 'U9 Rookie', capacity: 20, sort_order: 0 }).select('id').single());
const tremblay = SHARED.find(h => h.league);
const leagueKids = [
  { first: tremblay.league, last: tremblay.last, g: tremblay, status: 'pending_review' },
  ...Array.from({ length: 4 }, (_, i) => { const k = nextKid(); return { first: k.first, last: k.last, g: { first: k.guardian.first, last: k.guardian.last, email: k.guardian.email, phone: k.guardian.phone }, status: i < 2 ? 'pending_review' : 'active' }; }),
];
die('league registrations', (await db.from('league_registrations').insert(leagueKids.map(k => ({
  season_id: season.id, org_id: orgId, division_id: u9.id,
  player_first_name: k.first, player_last_name: k.last,
  guardian_first_name: k.g.first, guardian_last_name: k.g.last, guardian_email: k.g.email, guardian_phone: k.g.phone,
  status: k.status, source: 'public_form',
})))).error);
ok(`house league "${Y} Fall House League" open for registration — 5 registrations (Tremblay household among them)`);

// ── Club Tier Stage 6a — the club's venues and a week of bookings on them (the same step `--club-venues` runs) ──
await addClubVenues();
// ── Club Tier Stage 10a — the club's permits over them (the same step `--club-permits` runs; money on the open year) ──
await addClubPermits();
// ── Board Ready Stage 5 Part 3 — the club's event with sign-ups (the same step `--club-events` runs) ──
await addClubEvents();

// ── Club Tier Stage 2 · session 3 — invitations, templates and signatures ──────────────────
// A pending HEAD-COACH invitation on 9U AA to a brand-new address (the board's amber "Invited", and
// the arrival walk: its accept link is printed below, because the raw token lives only in a link).
// A previous run's account for that address is deleted first, so the walk always meets the
// "new to FieldLogicHQ" page rather than "Welcome back".
const NEW_COACH_EMAIL = 'uat-club-newcoach@uat-rep-club.local';
const priorNewCoach = await findUserByEmail(NEW_COACH_EMAIL);
if (priorNewCoach) die('delete prior new coach', (await db.auth.admin.deleteUser(priorNewCoach.id)).error);
inviteToken = crypto.randomBytes(32).toString('base64url');
const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');
die('head-coach invitation', (await db.from('assistant_invite_tokens').insert({
  org_id: orgId, team_id: team['9u-aa'].id, program_year_id: team['9u-aa'].years.draft,
  invited_by_user_id: OWNER, invited_by_name: 'Morgan Ellis', invited_email: NEW_COACH_EMAIL, team_name: '9U AA',
  token_hash: hashToken(inviteToken), status: 'pending', coach_role: 'head_coach', sent_by: 'club', staff_kind: null,
})).error);
// A club invitation waiting on an EXISTING coach's home page: 11U AA's head coach, asked to help coach
// 16U AA (a team between seasons, so accepting lands on its closed-season page).
die('home-card invitation', (await db.from('assistant_invite_tokens').insert({
  org_id: orgId, team_id: team['16u-aa'].id, program_year_id: team['16u-aa'].years.completed,
  invited_by_user_id: OWNER, invited_by_name: 'Morgan Ellis', invited_email: 'uat-club-coach-11aa@uat-rep-club.local', team_name: '16U AA',
  token_hash: hashToken(crypto.randomBytes(32).toString('base64url')), status: 'pending', coach_role: 'assistant_coach', sent_by: 'club', staff_kind: 'assistant',
})).error);
ok('invitations: 9U AA head coach (new address, link below) · 16U AA assistant (11U AA\'s coach, on their home page)');

// Club-published templates (two on, one switched off) and signed copies on two teams — the board's
// Documents column reads "9 of 12" on 15U AAA, "12 of 12" on 13U AAA and "0 of 12" elsewhere.
// Files at FIXED paths with upsert, so a rebuild never strands copies in storage.
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
const filePath = (name) => `${ORG_SLUG}-fixture/${name}`;
for (const name of ['participant-waiver.pdf', 'medical-consent.pdf', 'code-of-conduct-2024.pdf', 'signed-form.pdf']) {
  die(`upload ${name}`, (await db.storage.from('rep-team-documents').upload(filePath(name), PDF, { contentType: 'application/pdf', upsert: true })).error);
}
const template = async (t) => one(`template ${t.name}`, db.from('rep_document_templates').insert({
  org_id: orgId, published_by: OWNER, storage_path: filePath(t.file), file_name: t.file, file_size: PDF.length, ...t.row,
}).select('id').single());
const waiver = await template({ name: 'Participant waiver', file: 'participant-waiver.pdf', row: { name: `Participant waiver ${Y}`, document_type: 'waiver', team_id: null, is_active: true } });
const medical = await template({ name: 'Medical consent', file: 'medical-consent.pdf', row: { name: 'Medical consent — travel', document_type: 'medical_consent', team_id: team['15u-aaa'].id, is_active: true } });
await template({ name: 'Code of conduct', file: 'code-of-conduct-2024.pdf', row: { name: 'Code of conduct (old)', document_type: 'code_of_conduct', team_id: null, is_active: false } });
const playersOf = async (slug) => one(`players ${slug}`, db.from('rep_roster_players').select('id')
  .eq('program_year_id', team[slug].years.active).order('display_order', { ascending: true }));
const signed = (players, slug, type, templateId) => players.map(p => ({
  player_id: p.id, team_id: team[slug].id, org_id: orgId, document_type: type, template_id: templateId,
  storage_path: filePath('signed-form.pdf'), file_name: 'signed-form.pdf', file_size: PDF.length, uploaded_by: coachIds[slug],
}));
const p15 = await playersOf('15u-aaa');
const p13 = await playersOf('13u-aaa');
die('signatures', (await db.from('rep_player_documents').insert([
  ...signed(p15.slice(0, 11), '15u-aaa', 'waiver', waiver.id),
  ...signed(p15.slice(0, 9), '15u-aaa', 'medical_consent', medical.id),
  ...signed(p13, '13u-aaa', 'waiver', waiver.id),
])).error);
ok('templates: waiver (every team) · medical consent (15U AAA) · an old code of conduct switched off; signatures 15U AAA 9 of 12, 13U AAA 12 of 12');

// ── Families: mint the people (the same call every Families read makes) ────────────────
die('families attach', (await db.rpc('families_attach_people', { p_org_id: orgId })).error);
ok('families attached');

// ── Club Tier Stage 3c — CLOSE the year before, through the real one step (`club_fiscal_year_close`) ──────────
// Last, after every write: the close locks every line dated in it. The step works out the closing itself (every
// book the club owns, posted through the last day); what it stores beside it (`closing_snapshot` — the open money
// as it stood, and each team's standing on the year's bills) is read here from the rows just written.
const snapshot = await closeSnapshotOf(orgId, PREV);
const closedYear = await move('club_fiscal_year_close', { p_org: orgId, p_first: PREV.first, p_actor: TREASURER, p_today: TODAY, p_snapshot: snapshot }, `close ${PREV.name}`);
ok(`${PREV.name} CLOSED — closing $${Number(closedYear.closingBalance).toFixed(2)} locked · still open at the close: ${snapshot.installments.count} installment(s), ${snapshot.requests.count} request(s), ${snapshot.unfiled.count} line(s) under no word, ${snapshot.pending.count} uncleared · ${CUR.name} open`);

// ── Club Tier Stage 3c — the calendar club ─────────────────────────────────────────────────────────────
head(`${CAL_NAME} (${CAL_SLUG})`);
await buildCalendarClub();

head('Done');
printSignIns();

function printSignIns() {
  console.log(`  Club:      http://localhost:3000/${ORG_SLUG}/admin   ·   public page http://localhost:3000/${ORG_SLUG}`);
  for (const p of board) console.log(`  ${p.role.padEnd(17)} ${p.email}  /  ${p.password}`);
  for (const t of TEAMS.filter(x => x.coach)) console.log(`  coach ${t.name.padEnd(11)} ${t.coach.email}  /  ${DEFAULT_PASSWORD}`);
  console.log(`  new coach (9U AA head-coach invitation, no account yet): ${'uat-club-newcoach@uat-rep-club.local'}`);
  console.log(inviteToken
    ? `    accept link: http://localhost:3000/auth/accept-assistant-invite?token=${inviteToken}`
    : '    accept link: printed only when the fixture is built (--reset) — or Resend it from 9U AA › Coaches');
  console.log(`  Fiscal years: September to August — ${PREV.name} CLOSED (when built), ${CUR.name} open`);
  printCalendarClub();
  console.log('  ⚠ Dev-only credentials.');
}

/**
 * ⚠ A THIN COPY of `closeSnapshot` (lib/club-fiscal-reads.ts) — a seeder cannot import a server-only module, the
 * same reason every other row in this file is raw. If the close's snapshot changes there, mirror it here. The year
 * rule (a bill counts in its line's year; without a line, the year its first payment falls due), the overdue rule
 * (unpaid, not sent, due before today), the filing rule (a loop line files by its source; a line with a word is
 * filed; anything else on the club's books is "Not filed") and "a request belongs to the year it was filed in".
 */
async function closeSnapshotOf(orgId, fy) {
  const inYear = (d) => !!d && d >= fy.first && d <= fy.last;
  const dollars = (c) => Math.round(c) / 100;
  const cents = (n) => Math.round(Number(n) * 100);

  const bills = await one('snapshot bills', db.from('rep_cost_allocations')
    .select('id, created_at, org_budget_lines ( org_fiscal_years ( first_day ) ), rep_allocation_splits ( team_id, rep_teams ( name ), rep_allocation_installments ( amount, due_date, paid_at, sent_at ) )')
    .eq('org_id', orgId));
  const billYear = (a) => a.org_budget_lines?.org_fiscal_years?.first_day
    ?? fyFirstOf(a.rep_allocation_splits.flatMap(s => s.rep_allocation_installments.map(i => i.due_date)).sort()[0] ?? isoDate(a.created_at));
  const owed = [];
  const perTeam = new Map();
  for (const a of bills.filter(b => billYear(b) === fy.first)) {
    for (const s of a.rep_allocation_splits) {
      const teamName = s.rep_teams?.name ?? 'A team';
      const t = perTeam.get(s.team_id) ?? { teamId: s.team_id, teamName, billed: 0, collected: 0 };
      for (const i of s.rep_allocation_installments) {
        t.billed += cents(i.amount);
        if (i.paid_at) t.collected += cents(i.amount);
        else owed.push({ c: cents(i.amount), teamName, state: i.sent_at ? 'sent' : i.due_date < TODAY ? 'overdue' : 'upcoming' });
      }
      perTeam.set(s.team_id, t);
    }
  }
  const owedBy = (state) => dollars(owed.filter(o => o.state === state).reduce((x, o) => x + o.c, 0));

  const requests = await one('snapshot requests', db.from('rep_team_payment_requests')
    .select('amount, created_at, rep_teams ( name )').eq('org_id', orgId).eq('status', 'pending'));
  const waiting = requests.filter(r => inYear(isoDate(r.created_at)));

  const books = await one('snapshot books', db.from('accounting_ledgers').select('id, entity_type')
    .eq('org_id', orgId).in('entity_type', ['org', 'tournament', 'league_season']));
  const kindOf = new Map(books.map(b => [b.id, b.entity_type]));
  const all = await one('snapshot lines', db.from('accounting_entries')
    .select('id, ledger_id, entry_date, amount, entry_type, status, category, source_module, budget_item_id, budget_category_id, linked_entry_id, description')
    .in('ledger_id', [...kindOf.keys()]));
  const ledgerOf = new Map(all.map(l => [l.id, l.ledger_id]));
  const ownTransfer = (l) => (l.entry_type === 'transfer_in' || l.entry_type === 'transfer_out') && kindOf.has(ledgerOf.get(l.linked_entry_id));
  const moves = (l) => l.status !== 'void' && !ownTransfer(l);
  const lines = all.filter(l => inYear(l.entry_date));
  const LOOP_KEYS = ['rep_allocation', 'team_payment_to_org', 'team_charge_to_org'];
  const filedBySource = (l) => l.source_module === 'rep_allocation_installment' || l.source_module === 'rep_payment_request' || LOOP_KEYS.includes(l.category);
  const unfiled = lines.filter(l => l.status === 'posted' && kindOf.get(l.ledger_id) === 'org' && moves(l)
    && !filedBySource(l) && !(l.budget_item_id && l.budget_category_id));
  const pending = lines.filter(l => l.status === 'pending' && moves(l));

  const teams = [...perTeam.values()]
    .map(t => ({ teamId: t.teamId, teamName: t.teamName, billed: dollars(t.billed), collected: dollars(t.collected), owed: dollars(t.billed - t.collected) }))
    .sort((a, b) => a.teamName.localeCompare(b.teamName, undefined, { numeric: true }));
  const sumOf = (xs, k) => dollars(xs.reduce((x, t) => x + cents(t[k]), 0));
  return {
    installments: { count: owed.length, amount: dollars(owed.reduce((x, o) => x + o.c, 0)), overdue: owedBy('overdue'), sent: owedBy('sent'), upcoming: owedBy('upcoming') },
    requests: { count: waiting.length, amount: sumOf(waiting, 'amount') },
    unfiled: { count: unfiled.length, amount: sumOf(unfiled, 'amount') },
    pending: { count: pending.length, amount: sumOf(pending, 'amount') },
    teams,
    totals: { billed: sumOf(teams, 'billed'), collected: sumOf(teams, 'collected'), owed: sumOf(teams, 'owed') },
    installmentTeams: [...new Set(owed.map(o => o.teamName))],
    requestTeams: [...new Set(waiting.map(r => r.rep_teams?.name ?? 'A team'))],
    pendingPayees: pending.map(l => l.description),
  };
}

/**
 * THE CALENDAR CLUB (Club Tier Stage 3c): a club on January — its first month never set — with a plan on this
 * calendar year and the next, for walking the first-time set-up and the move to September. This year's Diamond
 * permits line has dates on BOTH sides of September (the move splits it by its dates); its sponsors line is dated
 * only after August (it moves whole to the next year's plan); next year has a line of its own. Rebuilt whole each
 * time (`--calendar-club`): the move is one-way once the club closes a year, so a walk must be able to start again.
 */
async function buildCalendarClub() {
  const prior = await one('find calendar club', db.from('organizations').select('id, internal_notes').eq('slug', CAL_SLUG).maybeSingle());
  if (prior) {
    if (!String(prior.internal_notes ?? '').includes('seed-club-fixture.mjs')) {
      console.error(`✗ Refusing to delete ${CAL_SLUG}: it was not made by this script (no marker in internal_notes).`);
      process.exit(1);
    }
    die('delete calendar club', (await db.from('organizations').delete().eq('id', prior.id)).error);
    ok('old calendar club deleted (its sign-in kept; it is re-used)');
  }
  const calOrg = await one('calendar club', db.from('organizations').insert({
    is_test_organization: true, // a test organization: no two-step requirement applies here (mig 463)
    name: CAL_NAME, slug: CAL_SLUG, plan_id: 'club', subscription_status: 'active', account_kind: 'organization',
    is_public: false, is_discoverable: false, theme_preset: 'platform', internal_notes: CAL_MARKER,
    tournament_limit: 9999, team_limit: 15, onboarding_completed_at: nowIso,
  }).select('id').single());
  const owner = await ensureUser(CAL_OWNER.email, CAL_OWNER.password, CAL_OWNER.name);
  die('calendar club owner', (await db.from('organization_members').insert({
    organization_id: calOrg.id, user_id: owner.id, role: 'owner', status: 'active',
    display_name: CAL_OWNER.name, title: CAL_OWNER.title, invited_at: nowIso, accepted_at: nowIso,
  })).error);

  const calWords = await one('budget words', db.from('budget_items')
    .select('id, name, category_id, budget_categories!inner(name, org_id)').is('org_id', null).is('budget_categories.org_id', null));
  const calWord = (cat, item) => {
    const w = calWords.find(x => x.name === item && x.budget_categories?.name === cat);
    if (!w) die(`calendar club word ${cat} › ${item}`, { message: 'not in the platform library' });
    return w;
  };
  const C = Number(TODAY.slice(0, 4));
  const PLAN = [
    { year: C,     cat: 'Facilities',  item: 'Diamond Permits',  description: 'Diamond permits — city fields', periods: [[`${C}-04-01`, 2000], [`${C}-06-01`, 2000], [`${C}-10-01`, 2000]] },
    { year: C,     cat: 'Admin',       item: 'Insurance',        description: 'Club insurance',               periods: [[`${C}-03-01`, 1200]] },
    { year: C,     cat: 'Sponsorship', item: 'Team sponsorship', description: 'Club sponsors',                periods: [[`${C}-11-01`, 2000]] },
    { year: C + 1, cat: 'Facilities',  item: 'Diamond Permits',  description: 'Diamond permits — city fields', periods: [[`${C + 1}-05-01`, 6500]] },
  ];
  for (const [i, p] of PLAN.entries()) {
    const yearId = await one(`calendar club year ${p.year}`, db.rpc('club_fiscal_year_ensure', { p_org: calOrg.id, p_day: `${p.year}-01-01` }));
    const w = calWord(p.cat, p.item);
    const line = await one(`calendar club line ${p.description} ${p.year}`, db.from('org_budget_lines').insert({
      org_id: calOrg.id, fiscal_year_id: yearId, category_id: w.category_id, item_id: w.id,
      description: p.description, total_amount: p.periods.reduce((s, [, a]) => s + a, 0), sort_order: i,
    }).select('id').single());
    die(`calendar club periods ${p.description}`, (await db.from('org_budget_periods').insert(p.periods.map(([date, amount], j) => ({
      budget_line_id: line.id, period_label: date.slice(0, 7), period_date: date, amount, sort_order: j,
    })))).error);
  }
  const book = await one('calendar club ledger', db.from('accounting_ledgers').insert({ org_id: calOrg.id, entity_type: 'org', entity_id: null, name: `${CAL_NAME} — General` }).select('id').single());
  die('calendar club books', (await db.from('accounting_entries').insert([
    { entry_date: `${C}-03-04`, description: 'Club insurance — annual premium', amount: 1180, entry_type: 'expense', payment_method: 'E-transfer', budget_category_id: calWord('Admin', 'Insurance').category_id, budget_item_id: calWord('Admin', 'Insurance').id },
    { entry_date: `${C}-04-09`, description: 'Diamond permits — spring block', amount: 1950, entry_type: 'expense', payment_method: 'Cheque 301', budget_category_id: calWord('Facilities', 'Diamond Permits').category_id, budget_item_id: calWord('Facilities', 'Diamond Permits').id },
  ].map(e => ({ ledger_id: book.id, status: 'posted', created_by: owner.id, ...e })))).error);
  ok(`${CAL_NAME}: on January (no first month set) · plan ${C} (Diamond permits dated April, June and October; sponsors November only; insurance) and ${C + 1} · two lines on its General book · owner ${CAL_OWNER.email}`);
}

function printCalendarClub() {
  console.log(`  Calendar club: http://localhost:3000/${CAL_SLUG}/admin   (January — walk the move to September)`);
  console.log(`  owner             ${CAL_OWNER.email}  /  ${CAL_OWNER.password}`);
}

// ════════════════════════════════════════════════════════════════════════════════════════════════════
// Club Tier Stage 6a — the club's venues and a week of bookings on them (the walks of the venue book and the
// clash check; plan §6 Stage 6, hub K4MPu4ni53Ct7yrDcmWJd9 v64). ADDITIVE: it finds what exists, adds what is
// missing, and replaces only the rows it wrote itself (each marked), so it can run on a fixture mid-walk.
// The bookings pin IDENTITIES, never figures: the hub's clash is 13U AAA's Tuesday practice on Lions Park
// Diamond 2 against 14U AA's; the dates are the first Tuesday at least a week out, so they never fall behind.
// ════════════════════════════════════════════════════════════════════════════════════════════════════


/** A Toronto wall clock → the instant to store (the platform's one conversion; lib/timezone.ts's rule). */
function torontoInstant(date, time) {
  const [y, mo, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  let guess = Date.UTC(y, mo - 1, d, h, mi);
  for (let i = 0; i < 2; i++) {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(guess));
    const g = Object.fromEntries(parts.map(p => [p.type, p.value]));
    guess += Date.UTC(y, mo - 1, d, h, mi) - Date.UTC(+g.year, +g.month - 1, +g.day, +g.hour, +g.minute);
  }
  return new Date(guess).toISOString();
}
/** The first `dow` (0 = Sunday) on or after `day`. */
function onOrAfter(day, dow) {
  let d = day;
  while (new Date(`${d}T12:00:00Z`).getUTCDay() !== dow) d = addDays(d, 1);
  return d;
}

async function addClubVenues() {
  const org = await one('find org', db.from('organizations').select('id').eq('slug', ORG_SLUG).single());
  const orgId = org.id;

  // 1. The Venue library — found by name, or added.
  const venue = {};
  for (const spec of SIXA_VENUES) {
    let row = await one(`venue ${spec.name}`, db.from('org_venues').select('id, name, address').eq('org_id', orgId).eq('name', spec.name).maybeSingle());
    if (!row) row = await one(`add venue ${spec.name}`, db.from('org_venues').insert({ org_id: orgId, name: spec.name, address: spec.address, notes: SIXA_MARK, is_active: true }).select('id, name, address').single());
    const facs = await one(`facilities ${spec.name}`, db.from('org_venue_facilities').select('id, name').eq('org_venue_id', row.id));
    const fac = Object.fromEntries((facs ?? []).map(f => [f.name, f.id]));
    for (const [i, name] of spec.facilities.entries()) {
      if (fac[name]) continue;
      const f = await one(`add ${spec.name} ${name}`, db.from('org_venue_facilities').insert({ org_venue_id: row.id, org_id: orgId, name, facility_type: 'diamond', display_order: i }).select('id').single());
      fac[name] = f.id;
    }
    venue[spec.name] = { ...row, fac };
  }

  // 2. The teams and their live seasons.
  const teams = await one('teams', db.from('rep_teams').select('id, name').eq('org_id', orgId));
  const teamId = (name) => {
    const t = (teams ?? []).find(x => x.name === name);
    if (!t) { console.error(`✗ ${name} is not in ${ORG_NAME} — build the fixture first.`); process.exit(1); }
    return t.id;
  };
  const liveYear = async (name) => {
    const py = await one(`live season ${name}`, db.from('rep_program_years').select('id').eq('team_id', teamId(name)).eq('status', 'active').maybeSingle());
    if (!py) { console.error(`✗ ${name} has no live season.`); process.exit(1); }
    return py.id;
  };

  // 3. 13U AAA's own places: a "Lions Park" of its own (the same name as the club's — kept, never merged) and
  //    Centennial Park (a park the club doesn't own: the quiet "isn't checked" line).
  const aaa13 = teamId('13U AAA');
  const place = {};
  for (const p of [
    { name: 'Lions Park', address: '41 Lions Park Dr', field_number: 'Diamond 2' },
    { name: 'Centennial Park', address: '77 Centennial Rd', field_number: null },
  ]) {
    let row = await one(`place ${p.name}`, db.from('rep_team_places').select('id').eq('team_id', aaa13).ilike('name', p.name).maybeSingle());
    if (!row) row = await one(`add place ${p.name}`, db.from('rep_team_places').insert({ org_id: orgId, team_id: aaa13, ...p, note: null }).select('id').single());
    place[p.name] = row.id;
  }

  // 4. A week of bookings on them — the earlier run's rows replaced, nothing else touched.
  die('clear earlier 6a events', (await db.from('rep_team_events').delete().eq('org_id', orgId).eq('description', SIXA_MARK)).error);
  const tue = onOrAfter(addDays(TODAY, 7), 2);
  const wed = addDays(tue, 1);
  const thu = addDays(tue, 2);
  const tue2 = addDays(tue, 7);
  sixaDates = { tue, wed, thu, tue2 };
  const onClub = (v, f) => ({
    location: v, location_address: venue[v].address, field_number: f, place_id: null,
    org_venue_id: venue[v].id, org_venue_facility_id: f ? venue[v].fac[f] : null,
  });
  const practice = async (team, day, from, to, where) => ({
    program_year_id: await liveYear(team), team_id: teamId(team), org_id: orgId,
    event_type: 'practice', name: 'Practice', description: SIXA_MARK, status: 'scheduled',
    starts_at: torontoInstant(day, from), ends_at: torontoInstant(day, to), ...where,
  });
  const rows = [
    // The hub's clash: 14U AA holds Lions Park Diamond 2, 5:30–7:30 p.m., two Tuesdays running; 13U AAA's 6:00–8:00
    // that first Tuesday overlaps it.
    await practice('14U AA', tue, '17:30', '19:30', onClub('Lions Park', 'Diamond 2')),
    await practice('14U AA', tue2, '17:30', '19:30', onClub('Lions Park', 'Diamond 2')),
    await practice('13U AAA', tue, '18:00', '20:00', onClub('Lions Park', 'Diamond 2')),
    // Time the permit doesn’t hold (no line since 2026-12-08): 11U AA at Lions Park on the Wednesday, no diamond set.
    await practice('11U AA', wed, '18:00', '19:30', onClub('Lions Park', null)),
    // The house-league walk: 11U AA holds Kinsmen Park Diamond B, 6:00–7:30 p.m., both Tuesdays.
    await practice('11U AA', tue, '18:00', '19:30', onClub('Kinsmen Park', 'Diamond B')),
    await practice('11U AA', tue2, '18:00', '19:30', onClub('Kinsmen Park', 'Diamond B')),
    // The team's own place: never compared, and the form says so.
    await practice('13U AAA', thu, '18:00', '20:00', {
      location: 'Centennial Park', location_address: '77 Centennial Rd', field_number: null,
      place_id: place['Centennial Park'], org_venue_id: null, org_venue_facility_id: null,
    }),
  ];
  die('6a events', (await db.from('rep_team_events').insert(rows)).error);

  // 5. House league: two teams in U9 Rookie and one game on Kinsmen Park Diamond B (the Thursday), so a second
  //    league game there is refused under the field, while the Tuesday — held by 11U AA — saves with the line.
  const season = await one('house league season', db.from('league_seasons').select('id, name').eq('org_id', orgId).eq('slug', `${Y}-fall-house-league`).maybeSingle());
  let leagueNote = 'no house-league season in the fixture — skipped';
  if (season) {
    const div = await one('U9 Rookie', db.from('league_divisions').select('id').eq('season_id', season.id).eq('name', 'U9 Rookie').maybeSingle());
    if (div) {
      const lt = {};
      for (const [i, name] of ['Reds', 'Blues'].entries()) {
        let row = await one(`league team ${name}`, db.from('league_teams').select('id').eq('season_id', season.id).eq('name', name).maybeSingle());
        if (!row) row = await one(`add league team ${name}`, db.from('league_teams').insert({ season_id: season.id, division_id: div.id, name, sort_order: i }).select('id').single());
        lt[name] = row.id;
      }
      die('clear earlier 6a league game', (await db.from('league_games').delete().eq('season_id', season.id).eq('notes', SIXA_MARK)).error);
      die('6a league game', (await db.from('league_games').insert({
        org_id: orgId, season_id: season.id, division_id: div.id, home_team_id: lt.Reds, away_team_id: lt.Blues,
        scheduled_at: torontoInstant(thu, '18:00'), ends_at: torontoInstant(thu, '19:30'), status: 'scheduled',
        org_venue_id: venue['Kinsmen Park'].id, org_venue_facility_id: venue['Kinsmen Park'].fac['Diamond B'],
        location: 'Kinsmen Park — Diamond B', notes: SIXA_MARK,
      })).error);
      leagueNote = `${season.name}: Reds and Blues in U9 Rookie · Reds vs Blues on Kinsmen Park Diamond B, ${thu} 6:00–7:30 p.m.`;
    }
  }
  ok('venue library: Lions Park (Diamonds 1–3) · Kinsmen Park (Diamonds A, B) · Westfield School (no facilities)');
  ok('13U AAA\'s own places: Lions Park (same name as the club\'s, never merged) · Centennial Park');
  ok(`bookings: 14U AA Lions Park D2 ${tue} + ${tue2} 5:30–7:30 · 13U AAA Lions Park D2 ${tue} 6:00–8:00 (the clash) · 11U AA Lions Park, no diamond, ${wed} · 11U AA Kinsmen D-B ${tue} + ${tue2} 6:00–7:30 · 13U AAA Centennial Park ${thu}`);
  ok(leagueNote);
}

// ── Club Tier Stage 10a — the club's permits ─────────────────────────────────────────────────────────────────


/**
 * Club Tier Stage 7d — the club tournament's GAMES (7b found the fixture had none, so a coach's tournament page
 * and the Schedule's mirrored games could not be walked). Publishes the 15U division and writes its whole round
 * robin (6 games) plus a final, on the tournament's own days: the club's 15U AAA plays three round-robin games and
 * the final. Re-running replaces exactly these games (the tournament's own — nothing else writes there).
 *
 *   mode 'upcoming' (default): the tournament stays 10–12 days out, every game scheduled, no scores.
 *   mode 'finished': the tournament moves to 5–3 days ago and is completed, with scores — 15U AAA finishes
 *                    2nd of 4, so the list row reads "… · 2nd of 4" and the page's chip "Finished · 2nd of 4".
 */
async function addTournamentGames(mode = 'upcoming') {
  const org = await one('find org', db.from('organizations').select('id').eq('slug', ORG_SLUG).single());
  const tourn = await one('find tournament', db.from('tournaments').select('id').eq('org_id', org.id).eq('slug', `uat-rep-club-invitational-${Y}`).single());
  const finished = mode === 'finished';
  // `today` (Public tournament pages Part 4's walk): the same weekend starting today, so the Overview is on game day.
  const lead = finished ? -5 : mode === 'today' ? 0 : 10;
  const start = daysFromNow(lead);
  const day2 = daysFromNow(lead + 1);
  const end = daysFromNow(lead + 2);
  die('tournament dates', (await db.from('tournaments').update({ start_date: start, end_date: end, status: finished ? 'completed' : 'active' }).eq('id', tourn.id)).error);
  const div = await one('find division', db.from('divisions').select('id').eq('tournament_id', tourn.id).eq('name', '15U').single());
  die('publish 15U schedule', (await db.from('divisions').update({ schedule_visibility: 'published' }).eq('id', div.id)).error);
  const rows = await one('find entrants', db.from('teams').select('id, name').eq('tournament_id', tourn.id));
  const id = Object.fromEntries((rows ?? []).map(t => [t.name, t.id]));
  const ours = id['UAT Rep Club 15U AAA'], guelph = id['Guelph Royals 15U'], milton = id['Milton Mustangs 15U'], oakville = id['Oakville Otters 15U'];
  if (!ours || !guelph || !milton || !oakville) { console.error('✗ the four entrants are not all there — rebuild with --reset.'); process.exit(1); }

  die('clear old games', (await db.from('games').delete().eq('tournament_id', tourn.id)).error);
  // [home, away, day, time, location, our-perspective scores when finished (home, away)]
  // Finished standings: Milton 3–0, 15U AAA 2–1, Guelph 1–2, Oakville 0–3 → 15U AAA is 2nd of 4.
  const plan = [
    [ours, guelph, start, '18:00:00', 'Bronte Park · Field 2', [7, 4]],
    [milton, ours, day2, '09:00:00', 'Bronte Park · Field 1', [5, 2]],
    [ours, oakville, day2, '14:30:00', 'Bronte Park · Field 2', [6, 1]],
    [milton, guelph, start, '20:00:00', 'Bronte Park · Field 1', [3, 1]],
    [guelph, oakville, day2, '11:30:00', 'Bronte Park · Field 1', [4, 2]],
    [oakville, milton, day2, '17:00:00', 'Bronte Park · Field 2', [0, 5]],
  ];
  const games = plan.map(([home, away, date, time, location, score]) => ({
    tournament_id: tourn.id, division_id: div.id, home_team_id: home, away_team_id: away,
    game_date: date, game_time: time, location, duration_minutes: 90, is_playoff: false,
    status: finished ? 'completed' : 'scheduled',
    home_score: finished ? score[0] : null, away_score: finished ? score[1] : null,
  }));
  games.push({
    tournament_id: tourn.id, division_id: div.id, home_team_id: milton, away_team_id: ours,
    game_date: end, game_time: '11:00:00', location: 'Bronte Park · Field 1', duration_minutes: 90, is_playoff: true,
    status: finished ? 'completed' : 'scheduled', home_score: finished ? 4 : null, away_score: finished ? 3 : null,
  });
  die('insert games', (await db.from('games').insert(games)).error);

  // An ASSISTANT on 15U AAA with schedule editing and no Register for tournaments — the person the event's
  // head coach shows as a line, never a form (Stage 7d, Ask 10). Written the way the admin Coaches route
  // writes staff: the coach membership, the staff membership (access truth, mig 245), the live season's
  // projection. Idempotent: an existing assistant is left as it is.
  const ASSISTANT = { email: 'uat-club-assistant-15aaa@uat-rep-club.local', name: 'Riley Assistant' };
  const assistant = await ensureUser(ASSISTANT.email, DEFAULT_PASSWORD, ASSISTANT.name);
  const repTeam = await one('find 15U AAA', db.from('rep_teams').select('id').eq('org_id', org.id).eq('slug', '15u-aaa').single());
  const grants = { schedule: true, scheduleManage: true, registerTournaments: false, tournaments: false };
  const already = await one('assistant membership', db.from('rep_team_staff_memberships').select('id').eq('team_id', repTeam.id).eq('user_id', assistant.id).maybeSingle());
  if (!already) {
    const member = await one('assistant org member', db.from('organization_members').select('id').eq('organization_id', org.id).eq('user_id', assistant.id).maybeSingle());
    if (!member) die('assistant org member', (await db.from('organization_members').insert({
      organization_id: org.id, user_id: assistant.id, role: 'coach', status: 'active', display_name: ASSISTANT.name, invited_at: nowIso, accepted_at: nowIso,
    })).error);
    die('assistant staff membership', (await db.from('rep_team_staff_memberships').insert({
      org_id: org.id, team_id: repTeam.id, user_id: assistant.id, coach_role: 'assistant_coach', status: 'active', staff_kind: 'assistant', capabilities: grants,
    })).error);
    const py = await one('15U AAA live year', db.from('rep_program_years').select('id').eq('team_id', repTeam.id).eq('status', 'active').single());
    die('assistant projection', (await db.from('rep_team_coaches').insert({
      program_year_id: py.id, team_id: repTeam.id, org_id: org.id, user_id: assistant.id, coach_role: 'assistant_coach', capabilities: grants,
    })).error);
  }
  ok(`assistant on 15U AAA (schedule editing, no Register for tournaments): ${ASSISTANT.email} / ${DEFAULT_PASSWORD}`);
  ok(`tournament games (${mode}): 15U published, ${games.length} games ${start} → ${end} — 15U AAA plays 4 (vs Guelph, at Milton, vs Oakville, the final at Milton)${finished ? '; finishes 2nd of 4' : ''}`);
}

/**
 * Public tournament pages · Sponsors (Part 1, §7a) — the club tournament's sponsors, for the strip at the foot of its
 * Overview. Eight businesses, every shape the walk needs: seven show (one with no logo, so its tile is its name; one from
 * a deal; one also on the club's home strip; one with a last day two months out) and one ended yesterday (never shown).
 * The tournament moves between its moments with `--tournament-games[=finished]`; a finished one keeps its strip.
 *
 * The deal is an OFFERED deal whose "Your logo on our website" line is ticked — the product's own rule for a deal's place
 * (`dealPlaceUp`, lib/club-sponsorship-deals.ts: paid, or that line ticked). A paid one is written only by the payment
 * functions, which a fixture does not fake. The list itself is TOURNAMENT_SPONSORS, beside the Lakeshore club's.
 */
async function addTournamentSponsors() {
  const org = await one('find org', db.from('organizations').select('id').eq('slug', ORG_SLUG).single());
  const tourn = await one('find tournament', db.from('tournaments').select('id, name, slug').eq('org_id', org.id).eq('slug', `uat-rep-club-invitational-${Y}`).single());
  const names = TOURNAMENT_SPONSORS.map(s => s.name);

  // Re-run: exactly what this step wrote — the deal first (a business with a deal can't be removed), its package, then
  // the businesses (their places go with them) and their logo files.
  const prior = await one('find prior sponsors', db.from('club_sponsors').select('id, logo_url').eq('org_id', org.id).in('name', names));
  // Checked BEFORE anything is deleted, so a refusal leaves the fixture whole: only this step's own offered deal goes. A
  // deal a walk invoiced or paid (its payments would go, their book lines would not), or one on another business that
  // took this package (the package can't be removed under it), stops the re-run instead.
  const pkgs = await one('find prior package', db.from('club_sponsorship_packages').select('id').eq('org_id', org.id).eq('name', TOURNAMENT_SPONSOR_PACKAGE));
  const priorIds = new Set(prior.map(s => s.id));
  const touching = [
    ...(prior.length ? await one('deals on the businesses', db.from('club_sponsor_deals').select('id, sponsor_id, state, package_name').eq('org_id', org.id).in('sponsor_id', [...priorIds])) : []),
    ...(pkgs.length ? await one('deals on the package', db.from('club_sponsor_deals').select('id, sponsor_id, state, package_name').eq('org_id', org.id).in('package_id', pkgs.map(p => p.id))) : []),
  ];
  const notOurs = touching.filter(d => !priorIds.has(d.sponsor_id) || d.state !== 'offered' || d.package_name !== TOURNAMENT_SPONSOR_PACKAGE);
  if (notOurs.length) {
    console.error(`✗ Refusing to re-run: ${notOurs.length} deal(s) on these businesses or on "${TOURNAMENT_SPONSOR_PACKAGE}" moved past the seeded offer (a walk invoiced, paid or offered one). Rebuild with --reset.`);
    process.exit(1);
  }
  if (prior.length) {
    die('clear deals', (await db.from('club_sponsor_deals').delete().eq('org_id', org.id).in('sponsor_id', prior.map(s => s.id))).error);
    die('clear sponsors', (await db.from('club_sponsors').delete().eq('org_id', org.id).in('id', prior.map(s => s.id))).error);
    const files = prior.map(s => s.logo_url?.split('/org-logos/')[1]).filter(Boolean);
    if (files.length) await db.storage.from('org-logos').remove(files);
  }
  die('clear package', (await db.from('club_sponsorship_packages').delete().eq('org_id', org.id).eq('name', TOURNAMENT_SPONSOR_PACKAGE)).error);

  const last = await one('last position', db.from('club_sponsors').select('position').eq('org_id', org.id).order('position', { ascending: false }).limit(1).maybeSingle());
  let position = last?.position ?? 0;
  const owner = board.find(p => p.key === 'OWNER');
  const pkg = await one('package', db.from('club_sponsorship_packages').insert({
    org_id: org.id, name: TOURNAMENT_SPONSOR_PACKAGE, price: 500, place_kind: 'tournament', logo_on_site: true, items: [],
  }).select('id').single());
  const ended = (s) => s.endsIn != null && s.endsIn < 0;
  const note = (s) => [s.alsoClub && 'also on the club home', !s.mark && 'no logo: its name', !s.link && 'no link',
    s.endsIn != null && !ended(s) && `last day ${daysFromNow(s.endsIn)}`, s.deal && `from a deal, "${TOURNAMENT_SPONSOR_PACKAGE}"`].filter(Boolean).join(', ');
  for (const s of TOURNAMENT_SPONSORS) {
    const logoUrl = s.mark ? await uploadSponsorMark(org.id, s.mark) : null;
    const sp = await one(`sponsor ${s.name}`, db.from('club_sponsors').insert({
      org_id: org.id, name: s.name, link: s.link ?? null, logo_url: logoUrl, position: ++position,
    }).select('id').single());
    const endsOn = s.endsIn == null ? null : daysFromNow(s.endsIn);
    if (s.alsoClub) die('club place', (await db.from('club_sponsor_places').insert({ org_id: org.id, sponsor_id: sp.id, kind: 'club', source: 'typed' })).error);
    let dealId = null;
    if (s.deal) {
      const deal = await one('deal', db.from('club_sponsor_deals').insert({
        org_id: org.id, sponsor_id: sp.id, package_id: pkg.id, package_name: TOURNAMENT_SPONSOR_PACKAGE, package_items: [], logo_on_site: true,
        place_kind: 'tournament', target_id: tourn.id, target_name: tourn.name, ends_on: endsOn, amount: 500, state: 'offered',
        offered_on: daysFromNow(-14), offered_by_name: owner.name,
      }).select('id').single());
      // 'logo' is LOGO_ITEM (lib/club-sponsorship-deals.ts): the line whose tick puts an unpaid deal's place up.
      die('logo line ticked', (await db.from('club_sponsor_deal_items').insert({ org_id: org.id, deal_id: deal.id, item_id: 'logo', done_by_name: owner.name })).error);
      dealId = deal.id;
    }
    die(`place ${s.name}`, (await db.from('club_sponsor_places').insert({
      org_id: org.id, sponsor_id: sp.id, kind: 'tournament', target_id: tourn.id, ends_on: endsOn, source: dealId ? 'deal' : 'typed', deal_id: dealId,
    })).error);
  }
  const showing = TOURNAMENT_SPONSORS.filter(s => !ended(s));
  ok(`${tourn.name}: ${showing.length} sponsors on its Overview strip — ${showing.map(s => (note(s) ? `${s.name} (${note(s)})` : s.name)).join(' · ')}`);
  for (const s of TOURNAMENT_SPONSORS.filter(ended)) ok(`${s.name} ended ${daysFromNow(s.endsIn)}: on the list, never on the strip`);
  ok(`the Overview: /${ORG_SLUG}/${tourn.slug} · sign in as ${owner.email} / ${DEFAULT_PASSWORD} for the admin preview`);
}

/**
 * Board Ready Stage 5 Part 3 — ONE event shown to Everyone that takes free sign-ups, 60 days out, with one family coming:
 * what the sweep's four Events screens open (`resolveClubEvent`, uat-fixture-context.mjs). The address is written by the
 * database (mig 568); the sign-up goes through the product's own function (mig 569). The family's address is a reserved one.
 */
async function addClubEvents() {
  const org = await one('find org', db.from('organizations').select('id').eq('slug', ORG_SLUG).single());
  const NAME = 'Year-End Banquet';
  const row = {
    org_id: org.id, name: NAME, kind: 'banquet', starts_on: daysFromNow(60), ends_on: daysFromNow(60), all_day: false,
    start_time: '18:00', end_time: '21:00', location: 'Lions Park Community Room', shown_to: 'everyone',
    about: 'Dinner, awards and a thank-you to our volunteers.', signups_on: true, signup_spots: 80,
    signup_closes_on: daysFromNow(50), cancelled_at: null,
  };
  const prior = await one('find the event', db.from('club_events').select('id').eq('org_id', org.id).eq('name', NAME).order('created_at').limit(1).maybeSingle());
  const event = prior
    ? await one('re-date the event', db.from('club_events').update(row).eq('org_id', org.id).eq('id', prior.id).select('id').single())
    : await one('the event', db.from('club_events').insert(row).select('id').single());
  const coming = await one('find its sign-ups', db.from('club_event_signups').select('id').eq('org_id', org.id).eq('event_id', event.id).eq('state', 'coming'));
  if (!coming.length) {
    await one('a sign-up', db.rpc('club_event_signup_place', {
      p_org: org.id, p_event: event.id, p_ref: `UAT${Date.now().toString(36).toUpperCase().slice(-6)}`,
      p_contact: { name: 'Jordan Tremblay', email: 'uat-event-family@example.com' },
      p_people: [{ firstName: 'Jordan', lastName: 'Tremblay', child: false }, { firstName: 'Riley', lastName: 'T', child: true }],
      p_answers: [],
    }));
  }
  const address = await one('its address', db.from('club_event_addresses').select('slug').eq('org_id', org.id).eq('event_id', event.id).single());
  ok(`${NAME} on ${row.starts_on}: /${ORG_SLUG}/events/${address.slug} · one family coming`);
}

async function addClubPermits() {
  const org = await one('find org', db.from('organizations').select('id').eq('slug', ORG_SLUG).single());
  const orgId = org.id;
  const venueRow = async (name) => one(`venue ${name}`, db.from('org_venues').select('id').eq('org_id', orgId).eq('name', name).maybeSingle());
  const lions = await venueRow('Lions Park');
  const kinsmen = await venueRow('Kinsmen Park');
  if (!lions || !kinsmen) { console.error('✗ Lions Park / Kinsmen Park are not in the library — run --club-venues first.'); process.exit(1); }
  const facilityId = async (venueId, name) => (await one(`facility ${name}`, db.from('org_venue_facilities').select('id').eq('org_venue_id', venueId).eq('name', name).single())).id;
  const d2 = await facilityId(lions.id, 'Diamond 2');
  const db_ = await facilityId(kinsmen.id, 'Diamond B');

  // 1. Lakeshore Dome — six fields, its booking office — and Lions Park's.
  let dome = await venueRow('Lakeshore Dome');
  if (!dome) dome = await one('add Lakeshore Dome', db.from('org_venues').insert({ org_id: orgId, name: 'Lakeshore Dome', address: '1 Lakeshore Rd', notes: PERMIT_MARK, is_active: true }).select('id').single());
  die('dome contact', (await db.from('org_venues').update({ bookings_email: 'bookings@lakeshore-dome.example' }).eq('id', dome.id)).error);
  die('Lions Park contact', (await db.from('org_venues').update({ bookings_email: 'parks.permits@milton.example' }).eq('id', lions.id)).error);
  const domeFacs = await one('dome fields', db.from('org_venue_facilities').select('id, name').eq('org_venue_id', dome.id));
  const field = Object.fromEntries((domeFacs ?? []).map(f => [f.name, f.id]));
  for (let i = 1; i <= 6; i++) {
    if (field[`Field ${i}`]) continue;
    field[`Field ${i}`] = (await one(`add Field ${i}`, db.from('org_venue_facilities').insert({ org_venue_id: dome.id, org_id: orgId, name: `Field ${i}`, facility_type: 'field', display_order: i - 1 }).select('id').single())).id;
  }

  // 2. The issuers (the Ledger's payees, so a town is one name in both) and the open year's lines.
  const payee = async (name) => (await one(`payee ${name}`, db.from('org_payees').select('id').eq('org_id', orgId).is('team_id', null).eq('name', name).maybeSingle()))
    ?? await one(`add payee ${name}`, db.from('org_payees').insert({ org_id: orgId, team_id: null, name }).select('id').single());
  const town = await payee('Town of Milton');
  const domePayee = await payee('Lakeshore Dome');
  const curYearId = await one('open fiscal year', db.rpc('club_fiscal_year_ensure', { p_org: orgId, p_day: CUR.first }));
  const lineOf = async (cat, item) => {
    const w = await one(`word ${cat} › ${item}`, db.from('budget_items').select('id, category_id, budget_categories!inner(name, org_id)')
      .is('org_id', null).is('budget_categories.org_id', null).eq('name', item).eq('budget_categories.name', cat).maybeSingle());
    if (!w) return null;
    return { word: w, line: await one(`line ${item}`, db.from('org_budget_lines').select('id').eq('org_id', orgId).eq('fiscal_year_id', curYearId).eq('item_id', w.id).maybeSingle()) };
  };
  const diamondLine = await lineOf('Facilities', 'Diamond Permits');
  let domeLine = await lineOf('Facilities', 'Dome Time');
  if (domeLine && !domeLine.line) {
    domeLine.line = await one('add Dome Time line', db.from('org_budget_lines').insert({
      org_id: orgId, fiscal_year_id: curYearId, category_id: domeLine.word.category_id, item_id: domeLine.word.id,
      description: 'Dome time — winter dome', total_amount: 27000, sort_order: 50,
    }).select('id').single());
  }

  // 3. The earlier run's permits go (their blocks, prices and dates off with them).
  die('clear earlier permits', (await db.from('org_permits').delete().eq('org_id', orgId).eq('notes', PERMIT_MARK)).error);

  // 4. Fall diamonds: eight weeks FLOATING around the 6a Tuesday, so its bookings fall inside — never before the open year.
  const sixa = await one('6a Tuesday', db.from('rep_team_events').select('starts_at').eq('org_id', orgId).eq('description', SIXA_MARK)
    .eq('org_venue_id', lions.id).order('starts_at').limit(1).maybeSingle());
  const tue = sixa ? isoDate(new Date(sixa.starts_at).getTime() - 6 * 3_600_000) : onOrAfter(addDays(TODAY, 7), 2);
  const fallStart = [addDays(tue, -21), onOrAfter(CUR.first, 2)].sort().pop();
  const fallEnd = addDays(fallStart, 51);
  const save = async (label, data) => one(label, db.rpc('org_permit_save', { p_org: orgId, p_permit: null, p_actor: null, p_data: { notes: PERMIT_MARK, ...data } }));
  const fallYear = fallStart.slice(0, 4);
  await save('Fall diamonds', {
    name: `Fall diamonds ${fallYear}`, issuerPayeeId: town.id, issuerName: 'Town of Milton', reference: `P-${fallYear}-1187`, heldFor: 'club',
    startsOn: fallStart, endsOn: fallEnd, cost: 3200, budgetLineId: diamondLine?.line?.id ?? null,
    blocks: [
      { venueId: lions.id, facilityIds: [d2], weekdays: [2, 4], startTime: '17:30', endTime: '21:00' },
      { venueId: kinsmen.id, facilityIds: [db_], weekdays: [2], startTime: '18:00', endTime: '21:00' },
    ],
  });

  // 5. The winter dome: the first Sunday of October in the open year, 26 Sundays, the 13th off (25 held).
  const domeStart = onOrAfter(`${CUR.first.slice(0, 4)}-10-01`, 0);
  const domeEnd = addDays(domeStart, 175);
  const domeOff = addDays(domeStart, 84);
  await save('Winter dome', {
    name: `Winter dome ${CUR.name}`, issuerPayeeId: domePayee.id, issuerName: 'Lakeshore Dome', reference: `W${CUR.first.slice(2, 4)}-118`, heldFor: 'club',
    startsOn: domeStart, endsOn: domeEnd, cost: 27000, budgetLineId: domeLine?.line?.id ?? null,
    blocks: [{ venueId: dome.id, facilityIds: [1, 2, 3, 4, 5, 6].map(n => field[`Field ${n}`]), weekdays: [7], startTime: '08:00', endTime: '11:00' }],
    shares: [{ facilityId: field['Field 5'], share: 0.5 }, { facilityId: field['Field 6'], share: 0.5 }],
    datesOff: [{ day: domeOff, note: 'the dome is closed' }],
  });
  permitNotes = { fallStart, fallEnd, tue, domeStart, domeEnd, domeOff, fallYear, diamondLine: !!diamondLine?.line, domeLine: !!domeLine?.line };
  ok(`Fall diamonds ${fallYear}: ${fallStart} – ${fallEnd} · Lions Park D2 Tue/Thu 5:30–9:00 · Kinsmen D-B Tue 6:00–9:00 · $3,200.00${diamondLine?.line ? ' on "Diamond permits — city fields"' : ' (no Diamond Permits line on the open year)'}`);
  ok(`Winter dome ${CUR.name}: ${domeStart} – ${domeEnd}, ${domeOff} off · Lakeshore Dome Fields 1–6 (5–6 half) Sun 8:00–11:00 · $27,000.00${domeLine?.line ? ' on Dome Time' : ' (no Dome Time word in the library)'}`);
  ok('bookings contacts: Lions Park parks.permits@milton.example · Lakeshore Dome bookings@lakeshore-dome.example');
}

/**
 * Club Tier Stage 13c (the club's time in one place, 2026-11-08) — the drawing's case, floating: "Saturday diamonds" holds
 * Kinsmen Park, every facility, Saturdays 9:00 a.m.–3:00 p.m., four Saturdays from the first Saturday at least three weeks
 * out less a week; its 2nd and 3rd Saturdays come OFF (on 2026-11-08: Nov 28 – Dec 19, Dec 5 and Dec 12 off). On them
 * stand 6 practices (14U AA and 15U AA 1:00–2:00 p.m. on Diamonds A and B, 13U AAA 2:00–3:00 p.m. on A, both Saturdays)
 * and 2 house-league games on the first (Hawks vs Owls 11:00 a.m. Diamond A, Reds vs Blues 12:00 p.m. Diamond B, U9
 * Rookie) — 8 bookings outside the permit — and a third game, postponed (Reds vs Blues 10:00 a.m. Diamond B), which holds
 * no time and must NOT be counted. Used by the Permits row's flag and notice, the Overview's "Outside the permit · 8",
 * the Calendar's day mark and house league's Schedule health (13c Session B), and the end-of-13c layout run.
 */
async function addClubDatesOff() {
  const org = await one('find org', db.from('organizations').select('id').eq('slug', ORG_SLUG).single());
  const orgId = org.id;
  const kinsmen = await one('Kinsmen Park', db.from('org_venues').select('id').eq('org_id', orgId).eq('name', 'Kinsmen Park').maybeSingle());
  if (!kinsmen) { console.error('✗ Kinsmen Park is not in the library — run --club-venues first.'); process.exit(1); }
  const facs = await one('Kinsmen facilities', db.from('org_venue_facilities').select('id, name').eq('org_venue_id', kinsmen.id));
  const fac = Object.fromEntries((facs ?? []).map(f => [f.name, f.id]));
  if (!fac['Diamond A'] || !fac['Diamond B']) { console.error('✗ Kinsmen Park has no Diamonds A and B — run --club-venues first.'); process.exit(1); }
  const season = await one('house league season', db.from('league_seasons').select('id, name').eq('org_id', orgId).eq('slug', `${Y}-fall-house-league`).maybeSingle());
  const div = season ? await one('U9 Rookie', db.from('league_divisions').select('id').eq('season_id', season.id).eq('name', 'U9 Rookie').maybeSingle()) : null;
  if (!season || !div) { console.error('✗ No house-league season with U9 Rookie — build the fixture and run --club-venues first.'); process.exit(1); }

  // The days: the first Saturday at least three weeks out is the first date off.
  const off1 = onOrAfter(addDays(TODAY, 21), 6);
  const off2 = addDays(off1, 7);
  const startsOn = addDays(off1, -7);
  const endsOn = addDays(off1, 14);

  // 1. The earlier run's rows go: the practices, the games, the schedule built from the permit (13c Session C; its
  //    blocks, slots and house league's uses with it), then the permit (its blocks and dates off with it).
  die('clear earlier 13c practices', (await db.from('rep_team_events').delete().eq('org_id', orgId).eq('description', DATES_OFF_MARK)).error);
  die('clear earlier 13c games', (await db.from('league_games').delete().eq('season_id', season.id).eq('notes', DATES_OFF_MARK)).error);
  const oldPermits = await one('earlier 13c permit', db.from('org_permits').select('id').eq('org_id', orgId).eq('notes', DATES_OFF_MARK));
  for (const p of oldPermits ?? []) {
    const olds = await one('earlier 13c schedule', db.from('club_schedules').select('id').eq('org_id', orgId).eq('started_from_permit_id', p.id));
    for (const s of olds ?? []) {
      die('clear earlier 13c schedule blocks', (await db.from('org_time_blocks').delete().eq('org_id', orgId).eq('schedule_id', s.id)).error);
      die('clear earlier 13c schedule', (await db.from('club_schedules').delete().eq('id', s.id)).error);
    }
  }
  die('clear earlier 13c permit', (await db.from('org_permits').delete().eq('org_id', orgId).eq('notes', DATES_OFF_MARK)).error);

  // 2. The permit, through the save every form uses.
  const permitYear = off1.slice(0, 4);
  const monthName = new Date(`${off1}T12:00:00Z`).toLocaleString('en-CA', { month: 'long', timeZone: 'UTC' });
  await one('Saturday diamonds', db.rpc('org_permit_save', { p_org: orgId, p_permit: null, p_actor: null, p_data: {
    notes: DATES_OFF_MARK, name: `Saturday diamonds, ${monthName} ${permitYear}`, issuerName: 'Town of Milton', heldFor: 'club',
    startsOn, endsOn, cost: 800, budgetLineId: null, // the drawing's $800.00 — the band's Bill tile shows (13c Session C)
    blocks: [{ venueId: kinsmen.id, facilityIds: [], weekdays: [6], startTime: '09:00', endTime: '15:00' }],
    datesOff: [{ day: off1, note: 'a city event' }, { day: off2, note: 'a city event' }],
  } }));

  const permit = await one('the 13c permit', db.from('org_permits').select('id').eq('org_id', orgId).eq('notes', DATES_OFF_MARK).single());

  // 3. The six practices — the live seasons of 14U AA, 15U AA and 13U AAA, both Saturdays. ⚖ 13c Session C: they are a
  //    SENT schedule's ("Saturdays at Kinsmen, {month}", started from the permit before its dates were pulled — so its own
  //    Dates off are empty), each practice on its slot, as Finalize writes them; house league holds 11:00 a.m. on
  //    Diamond A and 12:00 p.m. on Diamond B, and the two games stand on those slots.
  const SLOTS = [['14U AA', '13:00', '14:00', 'Diamond A'], ['15U AA', '13:00', '14:00', 'Diamond B'], ['13U AAA', '14:00', '15:00', 'Diamond A']];
  const teams = await one('teams', db.from('rep_teams').select('id, name').eq('org_id', orgId));
  const live = Object.fromEntries(await Promise.all(SLOTS.map(async ([name]) => {
    const t = (teams ?? []).find(x => x.name === name);
    if (!t) { console.error(`✗ ${name} is not in ${ORG_NAME}.`); process.exit(1); }
    const py = await one(`live season ${name}`, db.from('rep_program_years').select('id').eq('team_id', t.id).eq('status', 'active').maybeSingle());
    if (!py) { console.error(`✗ ${name} has no live season.`); process.exit(1); }
    return [name, { teamId: t.id, programYearId: py.id }];
  })));
  // The schedule: every Saturday of the permit, 9:00 a.m.–3:00 p.m. on both diamonds, an hour a slot.
  const saturdays = [startsOn, off1, off2, endsOn];
  const sched = await one('13c schedule', db.from('club_schedules').insert({
    org_id: orgId, name: `Saturdays at Kinsmen, ${monthName} ${permitYear}`, starts_on: startsOn, ends_on: endsOn, state: 'final',
    started_from_permit_id: permit.id, sent_at: nowIso, finalized_at: nowIso,
    settings: {
      v: 2, slotMinutes: 60, changeoverMinutes: 0, teamsAtOnce: 1, teamIds: [...SLOTS.map(([n]) => live[n].teamId), 'house_league'],
      split: { method: 'even', values: {} }, timeMode: 'same', prime: null,
      rules: { windows: [], maxPerDay: null, maxPerWeek: null, avoidGameDays: true, avoidBookings: true, noBackToBack: false, daysOff: [], fieldsBy: [], sharing: [] },
    },
  }).select('id').single());
  const block = await one('13c schedule block', db.from('org_time_blocks').insert({
    // The row remembers the permit it came from (a schedule on several permits, mig 487): its top line and "used by" read it.
    org_id: orgId, schedule_id: sched.id, org_venue_id: kinsmen.id, from_permit_id: permit.id, weekdays: [6], start_time: '09:00', end_time: '15:00', sort_order: 0,
  }).select('id').single());
  die('13c schedule block facilities', (await db.from('org_time_block_facilities').insert(
    ['Diamond A', 'Diamond B'].map(d => ({ org_id: orgId, block_id: block.id, facility_id: fac[d] })))).error);
  const HOURS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00'];
  const toHour = (h) => `${String(Number(h.slice(0, 2)) + 1).padStart(2, '0')}:00`;
  const slotRows = await one('13c schedule slots', db.from('club_schedule_slots').insert(saturdays.flatMap(day => HOURS.flatMap(h => ['Diamond A', 'Diamond B'].map(d => ({
    org_id: orgId, schedule_id: sched.id, org_venue_id: kinsmen.id, facility_id: fac[d], block_id: block.id,
    starts_at: torontoInstant(day, h), ends_at: torontoInstant(day, toHour(h)),
  }))))).select('id, starts_at, facility_id'));
  const slotAt = (day, h, d) => slotRows.find(s => Date.parse(s.starts_at) === Date.parse(torontoInstant(day, h)) && s.facility_id === fac[d]).id;
  die('13c slot teams', (await db.from('club_schedule_slot_teams').insert(saturdays.flatMap(day => SLOTS.map(([name, from, , diamond]) => ({
    org_id: orgId, slot_id: slotAt(day, from, diamond), team_id: live[name].teamId,
  }))))).error);
  const LEAGUE_SLOTS = [['11:00', 'Diamond A'], ['12:00', 'Diamond B']];
  const leagueSlotIds = saturdays.flatMap(day => LEAGUE_SLOTS.map(([h, d]) => slotAt(day, h, d)));
  die('13c house league slots', (await db.from('club_schedule_slot_programs').insert(leagueSlotIds.map(id => ({ org_id: orgId, slot_id: id, program: 'house_league' })))).error);
  die('13c house league uses', (await db.from('league_slot_uses').insert(leagueSlotIds.map(id => ({
    org_id: orgId, slot_id: id, season_id: season.id, division_id: div.id, kind: 'games',
  })))).error);

  const rows = saturdays.flatMap(day => SLOTS.map(([name, from, to, diamond]) => ({
    program_year_id: live[name].programYearId, team_id: live[name].teamId, org_id: orgId, event_type: 'practice', name: 'Practice',
    description: DATES_OFF_MARK, status: 'scheduled', starts_at: torontoInstant(day, from), ends_at: torontoInstant(day, to),
    location: 'Kinsmen Park', location_address: '200 Kinsmen Way', field_number: diamond, place_id: null,
    org_venue_id: kinsmen.id, org_venue_facility_id: fac[diamond], club_schedule_slot_id: slotAt(day, from, diamond),
  })));
  die('13c practices', (await db.from('rep_team_events').insert(rows)).error);

  // 4. House league: Hawks and Owls join U9 Rookie beside Reds and Blues; two games stand on the first date off, a third
  //    is postponed (it holds no time, so it is never counted). ⚠ The two teams STAY (league_teams has no mark to clear
  //    them by): after this step U9 Rookie has four teams, and its Schedule health counts them.
  const lt = {};
  for (const [i, name] of ['Reds', 'Blues', 'Hawks', 'Owls'].entries()) {
    let row = await one(`league team ${name}`, db.from('league_teams').select('id').eq('season_id', season.id).eq('name', name).maybeSingle());
    if (!row) row = await one(`add league team ${name}`, db.from('league_teams').insert({ season_id: season.id, division_id: div.id, name, sort_order: i }).select('id').single());
    lt[name] = row.id;
  }
  const game = (home, away, from, to, diamond, status = 'scheduled') => ({
    org_id: orgId, season_id: season.id, division_id: div.id, home_team_id: lt[home], away_team_id: lt[away],
    scheduled_at: torontoInstant(off1, from), ends_at: torontoInstant(off1, to), status,
    org_venue_id: kinsmen.id, org_venue_facility_id: fac[diamond], location: `Kinsmen Park — ${diamond}`, notes: DATES_OFF_MARK,
    // On house league's slot of the schedule where it has one (the postponed 10:00 a.m. game has none).
    slot_use_id: LEAGUE_SLOTS.some(([h, d]) => h === from && d === diamond) ? slotAt(off1, from, diamond) : null,
  });
  die('13c games', (await db.from('league_games').insert([
    game('Reds', 'Blues', '10:00', '11:00', 'Diamond B', 'postponed'),
    game('Hawks', 'Owls', '11:00', '12:00', 'Diamond A'),
    game('Reds', 'Blues', '12:00', '13:00', 'Diamond B'),
  ])).error);

  ok(`Saturday diamonds, ${monthName} ${permitYear}: ${startsOn} – ${endsOn} · Kinsmen Park, every facility, Sat 9:00 a.m.–3:00 p.m. · ${off1} and ${off2} off`);
  ok(`on them: 6 practices (14U AA, 15U AA, 13U AAA, both Saturdays) and 2 house-league games on ${off1} (Hawks vs Owls, Reds vs Blues) — 8 outside the permit`);
  ok(`the schedule: Saturdays at Kinsmen, ${monthName} ${permitYear} (sent; started from the permit; its own Dates off empty) · /admin/schedules/${sched.id}`);
  ok(`not counted: Reds vs Blues ${off1} 10:00 a.m., postponed · the Calendar's day mark is on ?day=${off1}`);
}

function printClubPermits() {
  if (!permitNotes) return;
  const n = permitNotes;
  console.log(`  Stage 10a walks — Fall diamonds ${n.fallYear} runs ${n.fallStart} – ${n.fallEnd}; the seeded 6a Tuesday is ${n.tue} (inside), its Wednesday is not held, so it shows no permit line.`);
  console.log(`  The dome runs ${n.domeStart} – ${n.domeEnd}, ${n.domeOff} off. Owner: ${board[0].name} (sign-in printed by the full build).`);
}

function printClubVenues() {
  if (!sixaDates) return;
  console.log(`  Stage 6a walks — the seeded Tuesday is ${sixaDates.tue} (and ${sixaDates.tue2}); Wednesday ${sixaDates.wed}; Thursday ${sixaDates.thu}`);
  console.log(`  head coach 13U AAA   uat-club-coach-13aaa@uat-rep-club.local  /  ${DEFAULT_PASSWORD}`);
  console.log('  house league         the OWNER (the house-league schedule saves for the owner or a league admin)');
}

// ════════════════════════════════════════════════════════════════════════════════════════════════════
// Club Tier Stage 4b-2a — `--rep-only-club`: THE REP-ONLY CLUB, its own org (owner 2026-10-20, as recommended). The
// club home's first shape (End state 1: rep only, a tryout open, no house league, no tournaments) and the navy club for
// /design, with a banner photo for the desk-only strip (Ask 7A). UAT Rep Club (the yellow one, with a house league and a
// tournament) is never touched, so nobody's saved sign-in ends. Rebuilt whole each time.
//   · Navy and gold; three groups — AAA, AA, and Development (one long name, so its group falls back to one column on
//     the home grid, DC-01); an archived 18U AA (not listed; its page still opens).
//   · 15U AAA: tryouts OPEN, schedule on Public link, a live season with games played, an Up next, a cancelled practice
//     and more than four events to come (the schedule's two folds); an about line.
//   · 13U AAA: a quiet team (no tryouts, schedule not public), an about line. The rest: names and seasons only.
//   · For the "nothing open" shape, the owner turns 15U AAA's tryouts off in the admin during the walk.
// ════════════════════════════════════════════════════════════════════════════════════════════════════
/** A field-and-sky banner drawn here, so the strip has a photo-sized image to crop (no stock photo lives in the repo). */
async function repOnlyBanner() {
  const sharp = (await import('sharp')).default;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="800" viewBox="0 0 2400 800">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FB6E6"/><stop offset="1" stop-color="#D9ECF7"/></linearGradient>
      <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E9B3F"/><stop offset="1" stop-color="#3F7A2B"/></linearGradient>
    </defs>
    <rect width="2400" height="800" fill="url(#sky)"/>
    <ellipse cx="420" cy="160" rx="220" ry="40" fill="#FFFFFF" opacity=".7"/>
    <ellipse cx="1780" cy="120" rx="300" ry="46" fill="#FFFFFF" opacity=".6"/>
    <rect y="330" width="2400" height="70" fill="#2F5D3A"/>
    <rect y="390" width="2400" height="410" fill="url(#grass)"/>
    <path d="M1200 420 L1640 640 L1200 800 L760 640 Z" fill="#B9835A"/>
    <path d="M1200 500 L1520 650 L1200 790 L880 650 Z" fill="#5E9B3F"/>
    <circle cx="1200" cy="640" r="34" fill="#B9835A"/>
    <g fill="#FFFFFF"><rect x="1190" y="410" width="20" height="20"/><rect x="1630" y="630" width="20" height="20"/><rect x="750" y="630" width="20" height="20"/></g>
    <path d="M0 360 C 300 300, 600 320, 900 340 S 1500 300, 1800 330 S 2200 320, 2400 340 L2400 400 L0 400 Z" fill="#244A2E"/>
  </svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toBuffer();
}

async function buildRepOnlyClub() {
  const prior = await one('find rep-only club', db.from('organizations').select('id, internal_notes').eq('slug', REP_ONLY_SLUG).maybeSingle());
  if (prior) {
    if (!String(prior.internal_notes ?? '').includes('seed-club-fixture.mjs')) {
      console.error(`✗ Refusing to delete ${REP_ONLY_SLUG}: it was not made by this script (no marker in internal_notes).`);
      process.exit(1);
    }
    // Its banner lives in storage under the old id, which the org's delete does not reach.
    await db.storage.from('org-assets').remove([`${prior.id}/hero-banner.jpg`]);
    // And its sponsors' logos (Stage 4d), in the public logo bucket under the same old id.
    const oldLogos = await db.storage.from('org-logos').list(`${prior.id}/sponsors`);
    if (oldLogos.data?.length) await db.storage.from('org-logos').remove(oldLogos.data.map(f => `${prior.id}/sponsors/${f.name}`));
    die('delete rep-only club', (await db.from('organizations').delete().eq('id', prior.id)).error);
    ok('old rep-only club deleted (its sign-in kept; it is re-used)');
  }

  const club = await one('rep-only club', db.from('organizations').insert({
    is_test_organization: true, // a test organization: no two-step requirement applies here (mig 463)
    name: REP_ONLY_NAME, slug: REP_ONLY_SLUG, plan_id: 'club', subscription_status: 'active', account_kind: 'organization',
    // Discoverable, so the home's Follow button (in About the club) shows: it follows the same gate a follow write checks.
    is_public: true, is_discoverable: true, theme_preset: 'platform', theme_primary: '#1F3A5F', theme_accent: '#E8B33A',
    internal_notes: REP_ONLY_MARKER, tournament_limit: 9999, team_limit: 15, onboarding_completed_at: nowIso,
  }).select('id').single());
  const owner = await ensureUser(REP_ONLY_OWNER.email, REP_ONLY_OWNER.password, REP_ONLY_OWNER.name);
  die('rep-only owner', (await db.from('organization_members').insert({
    organization_id: club.id, user_id: owner.id, role: 'owner', status: 'active',
    display_name: REP_ONLY_OWNER.name, title: 'President', invited_at: nowIso, accepted_at: nowIso,
  })).error);

  die('rep-only public site', (await db.from('org_public_site_content').insert({
    org_id: club.id,
    tagline: 'Rep baseball · ages 9 to 16',
    description: 'The Lakeshore Lynx are a volunteer-run rep baseball club. Nine teams from 9U to 16U play in the provincial AA and AAA divisions from April to August, with winter training at Lakeshore Dome. (Walk fixture — not a real club.)',
    contact_email: 'info@uat-lakeshore-lynx.local',
    ...LAKESHORE_ABOUT,
  })).error);
  await seedLakeshoreSponsors(club.id);

  // The banner, stored where the admin's upload puts it (app/api/admin/org-hero-banner/route.ts).
  const { data: buckets } = await db.storage.listBuckets();
  if (!buckets?.some(b => b.name === 'org-assets')) die('banner bucket', (await db.storage.createBucket('org-assets', { public: true })).error);
  const bannerPath = `${club.id}/hero-banner.jpg`;
  die('banner upload', (await db.storage.from('org-assets').upload(bannerPath, await repOnlyBanner(), { contentType: 'image/jpeg', upsert: true })).error);
  const bannerUrl = db.storage.from('org-assets').getPublicUrl(bannerPath).data.publicUrl;
  die('banner url', (await db.from('organizations').update({ hero_banner_url: bannerUrl }).eq('id', club.id)).error);

  const groupIds = {};
  for (const [i, name] of ['AAA', 'AA', 'Development'].entries()) {
    groupIds[name] = (await one(`group ${name}`, db.from('rep_team_groups').insert({ org_id: club.id, name, display_order: i }).select('id').single())).id;
  }
  // Club Tier Stage 4c-2 Part A (owner 2026-10-22): `born` = [from, to] birth years for the team's live season (a null side is
  // open: 9U AA reads "Born 2018 or later"; 16U AA and 14U AA are one year each, so a softball September 1 cut-off shows the
  // one-year warning); `blurb` = the season's tryout blurb. 10U Development has no years on purpose (a team with none stays in
  // every Born in list). born_years_carried is left false — the walk rolls a season to see the note. 13U AAA's blurb names
  // last year, so the "Mentions 2025 — still true?" hint fires. No team has a second season here: "Start from last season's
  // words" is walked by rolling a team that has a blurb forward.
  const teams = [
    { name: '15U AAA', slug: '15u-aaa', group: 'AAA', division: 'Provincial AAA', color: '#1E3A8A', tryouts: true, schedule: 'public_link',
      born: [Y - 14, Y - 13],
      blurb: 'Open to players born ' + (Y - 14) + ' and ' + (Y - 13) + '. The tryout fee is $40, paid at the first session. Bring a glove, cleats and water. We call every family by the end of the week.',
      about: 'Our top 15U group. Winter practices on Sundays at Lakeshore Dome; the season runs April to August.' },
    { name: '13U AAA', slug: '13u-aaa', group: 'AAA', division: 'Provincial AAA', color: '#7A1F2B',
      born: [Y - 12, Y - 11],
      blurb: "Last year's " + (Y - 1) + " roster returns most of its players, so we're looking for two pitchers and a catcher. Fee $40 at the door.",
      about: 'A 13U AAA group of 13 players. Practices move to Lakeshore Dome from November.' },
    { name: '16U AA', slug: '16u-aa', group: 'AA', division: 'Provincial AA', color: '#0F766E', born: [Y - 15, Y - 15] },
    { name: '15U AA', slug: '15u-aa', group: 'AA', division: 'Provincial AA', color: '#9D174D', born: [Y - 14, Y - 13] },
    { name: '14U AA', slug: '14u-aa', group: 'AA', division: 'Provincial AA', color: '#065F46', born: [Y - 13, Y - 13] },
    { name: '12U AA', slug: '12u-aa', group: 'AA', division: 'Provincial AA', color: '#0E7490', born: [Y - 11, Y - 11] },
    { name: '11U AA', slug: '11u-aa', group: 'AA', division: 'Provincial AA', color: '#7C3AED', born: [Y - 10, Y - 9] },
    { name: '9U AA', slug: '9u-aa', group: 'AA', division: 'Provincial AA', color: '#CA8A04', born: [Y - 8, null] },
    { name: 'Lakeshore Lynx 10U Development', slug: '10u-development', group: 'Development', division: null, color: '#6B7280' },
    { name: '18U AA', slug: '18u-aa', group: 'AA', division: 'Provincial AA', color: '#6B7280', archived: true },
  ];
  let open = null;
  const seasonOf = {};   // slug → { teamId, yearId } — the tryout days below hang off a team's season
  for (const t of teams) {
    const row = await one(`team ${t.name}`, db.from('rep_teams').insert({
      org_id: club.id, name: t.name, slug: t.slug, sport: 'baseball', division: t.division, color: t.color,
      group_id: groupIds[t.group], is_archived: !!t.archived, description: t.about ?? null,
      schedule_visibility: t.schedule ?? 'families',
    }).select('id').single());
    const py = await one(`season ${t.name}`, db.from('rep_program_years').insert({
      team_id: row.id, org_id: club.id, name: `${Y} Season`, year: Y, status: t.archived ? 'completed' : 'active',
      tryout_open: !!t.tryouts,
      tryout_description: t.blurb ?? (t.tryouts ? `Tryouts for the ${t.name} ${Y} roster. Bring a glove, cleats and water.` : null),
      born_from_year: t.born?.[0] ?? null, born_to_year: t.born?.[1] ?? null,
    }).select('id').single());
    if (t.tryouts) open = { teamId: row.id, yearId: py.id };
    seasonOf[t.slug] = { teamId: row.id, yearId: py.id };
  }

  // 15U AAA's season: three played (two games with scores, a practice), then Up next and more than four to come — a
  // cancelled practice among them — so both folds show. Dates are found from today, so the shape holds whenever it runs.
  const sunday = onOrAfter(daysFromNow(1), 0);
  const at = (day, from, to) => ({ starts_at: torontoInstant(day, from), ends_at: torontoInstant(day, to) });
  const dome = { location: 'Lakeshore Dome', location_address: '100 Lakeshore Rd W, Oakville, ON' };
  const base = { program_year_id: open.yearId, team_id: open.teamId, org_id: club.id, status: 'scheduled' };
  const practice = (day, extra = {}) => ({ ...base, event_type: 'practice', name: 'Practice', ...at(day, '08:00', '10:00'), ...dome, ...extra });
  const game = (day, time, opponent, homeAway, where, score) => ({
    ...base, event_type: 'league_game', name: `${homeAway === 'away' ? 'at' : 'vs'} ${opponent}`, opponent, home_away: homeAway,
    ...at(day, time, `${String(Number(time.slice(0, 2)) + 2).padStart(2, '0')}${time.slice(2)}`), ...where,
    ...(score ? { team_score: score[0], opponent_score: score[1], result: score[0] > score[1] ? 'win' : score[0] < score[1] ? 'loss' : 'tie' } : {}),
  });
  const events = [
    game(addDays(sunday, -15), '13:00', 'Burlington Bulls', 'home', dome, [6, 3]),
    game(addDays(sunday, -8), '11:00', 'Mississauga Tigers', 'away', { location: 'Mississauga Sports Dome', location_address: '5600 Rose Cherry Pl, Mississauga, ON' }, [2, 4]),
    practice(addDays(sunday, -7)),
    practice(sunday),
    game(addDays(sunday, 6), '13:00', 'Milton Mustangs', 'home', dome),
    practice(addDays(sunday, 7), { status: 'cancelled' }),
    game(addDays(sunday, 13), '11:00', 'Oakville Otters', 'away', { location: 'Oakville Sports Dome', location_address: '2260 Speers Rd, Oakville, ON' }),
    ...Array.from({ length: 6 }, (_, i) => practice(addDays(sunday, 14 + i * 7))),
  ];
  die('15U AAA events', (await db.from('rep_team_events').insert(events)).error);

  // Club Tier Stage 4b-2b — tryout season, every state the walk needs (owner 2026-10-20, Ask 4). Dates are found from
  // today, so the states hold whenever it runs:
  //   15U AAA — Tryouts open: three days from a Sunday ten days out, and a cancelled one (left out everywhere);
  //   13U AAA — Not open yet: two days three weeks out, sign-ups closed (AAA has two teams → the home's one tryouts row);
  //   14U AA  — Finished: two days ten days ago, sign-ups closed (on the Tryouts page for four weeks, under AA).
  const tryoutDays = async (slug, days) => {
    const s_ = seasonOf[slug];
    const tryout = await one(`tryout ${slug}`, db.from('rep_tryouts').insert({ program_year_id: s_.yearId, team_id: s_.teamId, org_id: club.id }).select('id').single());
    die(`tryout days ${slug}`, (await db.from('rep_tryout_sessions').insert(days.map(d => ({
      tryout_id: tryout.id, program_year_id: s_.yearId, team_id: s_.teamId, org_id: club.id,
      starts_at: torontoInstant(d.day, d.from), ends_at: torontoInstant(d.day, d.to),
      location: d.where ?? 'Lakeshore Dome', location_address: d.address ?? '100 Lakeshore Rd W, Oakville, ON',
      field_number: 'field' in d ? d.field : '2', status: d.status ?? 'scheduled',
    })))).error);
  };
  const openFrom = onOrAfter(daysFromNow(10), 0);
  await tryoutDays('15u-aaa', [
    { day: openFrom, from: '09:00', to: '11:00' },
    { day: addDays(openFrom, 6), from: '13:00', to: '15:00' },
    { day: addDays(openFrom, 7), from: '09:00', to: '11:00' },
    { day: addDays(openFrom, 13), from: '09:00', to: '11:00', status: 'cancelled' },
  ]);
  const laterFrom = onOrAfter(daysFromNow(21), 6);
  await tryoutDays('13u-aaa', [
    { day: laterFrom, from: '09:00', to: '11:00' },
    { day: addDays(laterFrom, 1), from: '13:00', to: '15:00', where: 'Sherwood Park', address: '2045 Sherwood Park Dr, Oakville, ON', field: null },
  ]);
  await tryoutDays('14u-aa', [
    { day: daysFromNow(-10), from: '18:00', to: '20:00' },
    { day: daysFromNow(-9), from: '18:00', to: '20:00' },
  ]);

  ok(`${REP_ONLY_NAME} (${REP_ONLY_SLUG}): navy, a banner, 9 listed teams in AAA · AA · Development (+ 18U AA archived); 15U AAA tryouts open with days (13U AAA not open yet, 14U AA finished), schedule public (${events.length} events); owner ${REP_ONLY_OWNER.email}`);
}

function printRepOnlyClub() {
  console.log(`  Rep-only club: http://localhost:3000/${REP_ONLY_SLUG}   (the home, Teams, Tryouts, /teams/15u-aaa, /teams/13u-aaa, /teams/14u-aa/tryouts, /teams/18u-aa)`);
  console.log(`  owner             ${REP_ONLY_OWNER.email}  /  ${REP_ONLY_OWNER.password}   (turn 15U AAA's tryouts off for "nothing open")`);
}

/**
 * Club Tier Stage 4c-2 Part B — walk B's coaches on the rep-only club (owner yes 2026-10-22, the smallest set):
 *   · 15U AAA (sign-ups open): head coach Jordan Reyes — name shown, their own tryout questions address set;
 *     assistant Sam Okafor — tryouts access and the schedule to view only, name NOT shown (reads the address "set by
 *     Jordan Reyes"; with no schedule editing and no money, his Team settings holds Sharing alone).
 *   · 13U AAA: sign-ups opened; head coach Pat Lindqvist — no address (the club's line), name not shown.
 * Written the way the club's Coaches route writes staff: the coach org membership, the staff membership (access truth,
 * mig 245), the live season's projection. Idempotent: a re-run resets these three seats' switches and the two addresses.
 */
async function addPartBCoaches() {
  const club = await one('find rep-only club', db.from('organizations').select('id').eq('slug', REP_ONLY_SLUG).single());
  const teamOf = async slug => one(`find ${slug}`, db.from('rep_teams').select('id').eq('org_id', club.id).eq('slug', slug).single());
  const liveYear = async teamId => one('live year', db.from('rep_program_years').select('id').eq('team_id', teamId).eq('status', 'active').single());
  const t15 = await teamOf('15u-aaa');
  const t13 = await teamOf('13u-aaa');
  const SEATS = [
    { team: t15, email: 'uat-lynx-head-15aaa@uat-rep-club.local', name: 'Jordan Reyes', role: 'head_coach', kind: null, grants: null, show: true },
    { team: t15, email: 'uat-lynx-assistant-15aaa@uat-rep-club.local', name: 'Sam Okafor', role: 'assistant_coach', kind: 'assistant', grants: { tryouts: true, schedule: true, scheduleManage: false }, show: false },
    { team: t13, email: 'uat-lynx-head-13aaa@uat-rep-club.local', name: 'Pat Lindqvist', role: 'head_coach', kind: null, grants: null, show: false },
  ];
  const seatIds = {};
  for (const seat of SEATS) {
    const user = await ensureUser(seat.email, DEFAULT_PASSWORD, seat.name);
    const member = await one('org member', db.from('organization_members').select('id').eq('organization_id', club.id).eq('user_id', user.id).maybeSingle());
    if (!member) die(`org member ${seat.name}`, (await db.from('organization_members').insert({
      organization_id: club.id, user_id: user.id, role: 'coach', status: 'active', display_name: seat.name, invited_at: nowIso, accepted_at: nowIso,
    })).error);
    const row = await one(`staff membership ${seat.name}`, db.from('rep_team_staff_memberships').upsert({
      org_id: club.id, team_id: seat.team.id, user_id: user.id, coach_role: seat.role, status: 'active', revoked_at: null, revoked_by: null,
      staff_kind: seat.kind, capabilities: seat.grants, show_name_public: seat.show,
    }, { onConflict: 'team_id,user_id' }).select('id').single());
    seatIds[seat.email] = row.id;
    const py = await liveYear(seat.team.id);
    const projected = await one('projection', db.from('rep_team_coaches').select('id').eq('program_year_id', py.id).eq('user_id', user.id).maybeSingle());
    if (!projected) die(`projection ${seat.name}`, (await db.from('rep_team_coaches').insert({
      program_year_id: py.id, team_id: seat.team.id, org_id: club.id, user_id: user.id, coach_role: seat.role, capabilities: seat.grants,
    })).error);
    else die(`projection ${seat.name}`, (await db.from('rep_team_coaches').update({ coach_role: seat.role, capabilities: seat.grants }).eq('id', projected.id)).error);
    ok(`${seat.name} — ${seat.role === 'head_coach' ? 'head coach' : 'assistant'}, ${seat.show ? 'name shown' : 'name not shown'}: ${seat.email} / ${DEFAULT_PASSWORD}`);
  }
  // 13U AAA takes sign-ups too, so the walk has an open page with the club's line beside one with the coach's.
  const py13 = await liveYear(t13.id);
  die('open 13U AAA sign-ups', (await db.from('rep_program_years').update({ tryout_open: true }).eq('id', py13.id)).error);
  // The tryout questions addresses: 15U AAA's is Jordan's; 13U AAA has none.
  die('15U AAA tryout address', (await db.from('rep_team_tryout_contacts').upsert({
    team_id: t15.id, org_id: club.id, email: 'tryouts.15u@lakeshorelynx.ca',
    set_by_membership_id: seatIds['uat-lynx-head-15aaa@uat-rep-club.local'], set_at: nowIso, reset_at: null, reset_by: null, updated_at: nowIso,
  }, { onConflict: 'team_id' })).error);
  die('13U AAA no address', (await db.from('rep_team_tryout_contacts').delete().eq('team_id', t13.id)).error);
  ok('15U AAA: questions go to tryouts.15u@lakeshorelynx.ca (set by Jordan Reyes) · 13U AAA: sign-ups open, the club’s address');
}

// Club Tier Stage 14: the two child shapes the layout sweep needs (a child with two seasons, one possible-duplicate pair).
// A separate file so it can also be run alone against an already-seeded club WITHOUT a re-seed (which signs every test session out).
await import('./seed-club-children.mjs');
