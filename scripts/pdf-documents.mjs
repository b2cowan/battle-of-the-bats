/**
 * THE DOCUMENTS THIS PRODUCT PUTS IN A CUSTOMER'S HANDS — one entry per document, each
 * rendered through the REAL renderer with the shape the real screen hands it.
 *
 * ⚠⚠ THE ONE RULE THIS FILE LIVES OR DIES BY: AN EXHIBIT BUILT FROM A FIXTURE YOU WROTE IS
 * EVIDENCE ABOUT YOUR FIXTURE. Three passes have lost findings to it, and §106's entire
 * headline defect — a "missing bracket connector" — was a fixture artifact: hand-written game
 * rows omitted a field production never clears, and fixing it would have put a regression into
 * working code. So wherever the product owns the shape, this file IMPORTS the product's own
 * shape rather than retyping it:
 *   - every coach money document takes its columns from `lib/coach-money-exports.ts` constants,
 *     so adding a column there immediately renders here and the gate says whether it still fits;
 *   - the tournament schedule goes through `buildScheduleDocument`;
 *   - the check-in sheet takes `checkinSheetHeadings` / `checkinTickColumn`;
 *   - the family statements go through `buildFamilyDuesStatements`;
 *   - team paper is resolved by the real `applyTeamLook`, never hand-assembled.
 * What this file supplies is DATA, at realistic customer widths. Nothing else.
 *
 * ⚠ AND THE EMPTY CASE IS WHERE THE DEFECTS LIVE. §102 found a heading that printed as bare
 * separator dots and §106 found a crash on a division with no playoff games — both in the
 * "nothing here yet" path. Every document may therefore declare `edgeCases`, which render the
 * SAME document under awkward data. They are not extra documents; they are the same document
 * on the day it is hardest to draw.
 *
 * Loaded by scripts/check-pdf-documents.mjs, which registers the module loader first.
 */

/* Two crests, inline. A square one and a 2:1 one, because the header's logo slot lays text out
 * around whatever it is given — the geometry of the header changes with the crest, and a
 * document rendered without one is not the document most clubs print. Inline, so this check
 * needs no image toolchain and cannot drift when a stock logo is redrawn. */
const CREST_SQUARE =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAMAAACdt4HsAAAAA1BMVEUvazw9DfLsAAAACXBIWXMA' +
  'AAPoAAAD6AG1e1JrAAAAG0lEQVRYw+3BgQAAAADDoPlT3+AEVQEAAAB8AxBAAAEZszF2AAAAAElFTkSuQmCC';
const CREST_WIDE =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAABACAMAAADlCI9NAAAAA1BMVEUvazw9DfLsAAAACXBIWXMA' +
  'AAPoAAAD6AG1e1JrAAAAHklEQVRo3u3BAQEAAACCIP+vbkhAAQAAAAAAAADvBiBAAAG/g+AuAAAAAElFTkSuQmCC';

const ORG = 'Riverdale Minor Ball';
const CLUB = 'Riverdale Ridge Baseball Association';
const TEAM = 'Riverdale Ridge U13 AA';
const SEASON = '2026 Season';
const TOURNAMENT = 'Riverdale Summer Classic 2026';

/* ── Realistic customer data. Widths matter more than content: these are the names, categories
 *    and phrases that actually stress a column, taken from the shapes six passes were reviewed
 *    against. A fixture of "Item 1 / Item 2" proves a document fits a table nobody has. */
const KIDS = [
  ['Maya', 'Chen'], ['Liam', 'Tremblay'], ['Ava', 'Okafor'], ['Noah', 'Nguyen'],
  ['Emma', 'MacLeod'], ['Jack', 'Sandhu'], ['Olivia', 'Brière'], ['Ethan', 'Kowalski'],
  ['Sophie', 'Lam'], ['Lucas', 'Fontaine'], ['Chloe', 'Desjardins'], ['Owen', 'Whitfield'],
  ['Isla', 'Marchand'], ['Nathan', 'Oyelaran'], ['Priya', 'Balasubramanian'],
  ['Declan', 'O’Shaughnessy'], ['Amara', 'Mwangi'], ['Elias', 'Vandenberg'],
];
const TEAMS = [
  'Riverdale Rapids', 'Harborview Herons', 'Cedar Falls Comets', 'Maplewood Marlins',
  'Brookside Bobcats', 'Lakeshore Lynx', 'Pinehill Panthers', 'Fairfield Foxes',
];
const POS = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];
const full = (i) => `${KIDS[i % KIDS.length][0]} ${KIDS[i % KIDS.length][1]}`;

const money = (n) => {
  const s = Math.abs(n).toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return n < 0 ? `-$${s}` : `$${s}`;
};

/**
 * A plausible cell for a column, chosen from its LABEL and its declared format.
 *
 * ⚠ Deliberately width-realistic, not minimal. The whole point of driving the money documents
 * off the product's own column constants is that adding a column re-renders here — and that is
 * only evidence if the cells under it are as wide as a coach's real data.
 */
function cellFor(col, i) {
  const label = col.label.toLowerCase();
  if (col.format === 'currency') return money([1450, 275.5, 3200, 89.99, 640][i % 5]);
  if (col.format === 'number') return String([12, 25, 8, 40, 17][i % 5]);
  if (col.format === 'date') return ['Jun 1, 2026', 'Aug 14, 2026', 'Oct 1, 2026', 'Sep 22, 2026', 'Jul 9, 2026'][i % 5];
  if (/player|name|payee|from/.test(label)) return [full(i), 'Harborview Sports Supply', 'Riverdale Minor Ball', full(i + 3), 'Cedar Falls Screenprinting'][i % 5];
  if (/status/.test(label)) return ['Up to date', 'Past due', 'Fully paid', 'Awaiting review', 'Approved'][i % 5];
  if (/kind|direction|method/.test(label)) return ['Team expense', 'Fundraiser', 'Sponsorship', 'E-transfer', 'Cheque'][i % 5];
  if (/categor/.test(label)) return ['Tournament entry fees', 'Equipment & uniforms', 'Field rental', 'Umpires', 'Team travel'][i % 5];
  if (/tag/.test(label)) return ['Tournament · Equipment', 'Travel', '', 'Uniforms · Spring', 'Umpires'][i % 5];
  if (/item|line|allocation/.test(label)) return ['Provincial qualifier entry', 'Practice jerseys (18)', 'Diamond 3 — Tuesdays', 'Weekend umpire crew', 'Hotel block, 9 rooms'][i % 5];
  if (/description|what|notes|schedule/.test(label)) return ['Balance owing on the provincial qualifier entry', 'Two payments, June and August', 'Invoice 2026-114, net 30', 'Split across the two tournaments', 'Paid at the front office'][i % 5];
  if (/payments/.test(label)) return ['2 of 4 paid', 'Paid in full', 'Monthly ×12', '1 of 2 paid', 'Not started'][i % 5];
  return ['Riverdale Ridge', 'Harborview', 'Cedar Falls', 'Maplewood', 'Brookside'][i % 5];
}

/** Rows for a money document, built from the PRODUCT's column definitions. */
function rowsFor(columns, count) {
  return Array.from({ length: count }, (_, i) =>
    Object.fromEntries(columns.map((c) => [c.key, cellFor(c, i)])),
  );
}

/**
 * Build the whole document set. Async because it loads the repo's real renderers, which the
 * caller must already have made loadable (scripts/lib/pdf-node-loader.mjs).
 */
export async function buildDocuments() {
  const pdf = await import('../lib/export/pdf.ts');
  const { downloadBracketPDF } = await import('../lib/export/bracket-pdf.ts');
  const { applyTeamLook } = await import('../lib/export/resolve-pdf-settings.ts');
  const { buildScheduleDocument } = await import('../lib/export/schedule-document.ts');
  const { checkinSheetHeadings, checkinTickColumn } = await import('../lib/export/tryout-checkin-columns.ts');
  const { buildFamilyDuesStatements } = await import('../lib/coach-dues-statement.ts');
  const money$ = await import('../lib/coach-money-exports.ts');
  const clubReports$ = await import('../lib/club-money-reports.ts');
  const clubPlan$ = await import('../lib/club-budget-report.ts');
  const { buildPeriodView } = await import('../lib/coach-budget-periods-view.ts');
  const dues$ = await import('../lib/dues-payments.ts');
  const { formatTime } = await import('../lib/utils.ts');
  const {
    DEFAULT_PDF_SETTINGS, downloadPDF, downloadPracticeSheet, downloadDevelopmentSummary,
    downloadTryoutBoardSummary, downloadFamilyDuesStatements, downloadLineupPoster,
    downloadBattingOrderCard, buildPositionLegend, downloadSponsorInvoice,
  } = pdf;

  /* ── The identity ladder, resolved the way the two GET endpoints serve it ───────────────
   *  An untouched org gets its name in the header and nothing else; a branded club gets its
   *  saved look plus a derived crest; team paper is the club's look with the TEAM's name over
   *  it, produced by the real resolver so the fallback order is the product's, not mine. */
  const ADMIN_PLAIN = { ...DEFAULT_PDF_SETTINGS, headerLine1: ORG };
  const ADMIN_BRANDED = {
    ...DEFAULT_PDF_SETTINGS,
    headerLine1: CLUB,
    headerLine2: SEASON,
    footerText: 'riverdaleridge.ca  ·  treasurer@riverdaleridge.ca',
    accentColor: '#2F6B3C',
    logoDataUrl: CREST_SQUARE,
  };
  const COACH_PLAIN = applyTeamLook(ADMIN_PLAIN, TEAM, null, true);
  const COACH_BRANDED = applyTeamLook(ADMIN_BRANDED, TEAM, null, true);
  /** A club whose crest is not square — the header slot lays out differently around it. */
  const ADMIN_WIDE_CREST = { ...ADMIN_BRANDED, logoDataUrl: CREST_WIDE };
  /** Every footer switch off — a real, reachable configuration on a plan that customizes. */
  const BLANK_FOOTER = {
    ...ADMIN_BRANDED,
    footerText: '',
    showDateStamp: false,
    showBranding: false,
    showPageNumbers: false,
  };

  const docs = [];
  /**
   * Declare one document. The defaults are the STRICT case, so a new entry has to opt OUT of
   * being held to the tightest rule rather than remembering to opt in.
   *
   * @param d.entry     which renderer proves this document. Default `downloadPDF`, the table
   *                    engine most documents go through.
   * @param d.columns   'fixed'   — the heading list is a literal in the code, so it fits by
   *                                construction and the drop-and-say-so line is a BUG here.
   *                                THE DEFAULT: a new document is held to this until someone
   *                                argues otherwise.
   *                    'customer'— the headings come from the customer's own data (rubric
   *                                categories, months, tag names), so dropping is the contract
   *                                working, not failing.
   * @param d.pageTotals 'document' (default) every page names the file's true total ·
   *                     'section'  numbering restarts per section (the family statements) ·
   *                     'none'     a single sheet that numbers nothing.
   * @param d.maxPages  a LENGTH promise — the most pages this fixture may need. Declare it on the
   *                     edge case built to be the document's longest honest roster; absent means
   *                     the document makes no promise about its length.
   */
  const doc = (d) => {
    docs.push({ entry: 'downloadPDF', columns: 'fixed', pageTotals: 'document', edgeCases: [], ...d });
  };

  /* ══ Tournament paper ═══════════════════════════════════════════════════════════════ */

  const REG_HEADERS = ['Team', 'Division', 'Coach', 'Email', 'Status', 'Slot / Pool', 'Payment'];
  doc({
    id: 'tournament-registrations',
    label: 'Tournament registrations',
    screens: ['app/[orgSlug]/admin/tournaments/registrations/page.tsx'],
    headings: REG_HEADERS,
    render: (name, settings) => downloadPDF(
      name, 'Tournament Registrations', TOURNAMENT, REG_HEADERS,
      Array.from({ length: 26 }, (_, i) => [
        TEAMS[i % TEAMS.length], ['U11 A', 'U13 AA', 'U15 AAA'][i % 3], full(i),
        `${KIDS[i % KIDS.length][1].toLowerCase()}.family@example.ca`,
        ['Confirmed', 'Awaiting payment', 'Waitlisted'][i % 3],
        `Pool ${'ABCD'[i % 4]} · Slot ${(i % 6) + 1}`, money(675),
      ]),
      settings, { identity: ORG },
    ),
    edgeCases: [
      /**
       * ⚠ A CLUB THAT TURNED THE WHOLE FOOTER OFF. On a plan that allows customization, all four
       * footer switches can be off at once — no text, no date stamp, no branding, no page numbers
       * — and the result is a correct document with nothing along the bottom. The gate had never
       * rendered that shape and would have reported every page of it as a fault. Multi-page on
       * purpose, so the continuation pages are exercised too.
       */
      ['no-footer', (name, settings) => downloadPDF(
        name, 'Tournament Registrations', TOURNAMENT, REG_HEADERS,
        Array.from({ length: 26 }, (_, i) => [
          TEAMS[i % TEAMS.length], ['U11 A', 'U13 AA', 'U15 AAA'][i % 3], full(i),
          `${KIDS[i % KIDS.length][1].toLowerCase()}.family@example.ca`,
          ['Confirmed', 'Awaiting payment', 'Waitlisted'][i % 3],
          `Pool ${'ABCD'[i % 4]} · Slot ${(i % 6) + 1}`, money(675),
        ]),
        settings, { identity: ORG },
      ), { settingsOverride: BLANK_FOOTER }],
    ],
  });

  const schedRows = (games) => games.map((g) => ({
    date: g.date ?? '', time: formatTime(g.time), division: g.division,
    homeTeam: g.homeTeam, awayTeam: g.awayTeam, location: g.location, status: g.status,
  }));
  const GAMES = [];
  for (let i = 0; i < 30; i++) {
    GAMES.push({
      date: ['2026-08-01', '2026-08-02', '2026-08-03'][i % 3],
      time: `${String(8 + (i % 6)).padStart(2, '0')}:00`,
      division: ['U11 A', 'U13 AA', 'U15 AAA'][i % 3],
      homeTeam: TEAMS[i % TEAMS.length], awayTeam: TEAMS[(i + 3) % TEAMS.length],
      location: 'Riverdale Community Park - Diamond 2',
      status: i % 7 === 0 ? 'cancelled' : i < 12 ? 'completed' : 'scheduled',
    });
  }
  doc({
    id: 'tournament-schedule',
    label: 'Tournament schedule',
    // The page's exports live in its export hook since the Stage 3 split (Part 0).
    screens: ['app/[orgSlug]/admin/tournaments/schedule/page.tsx', 'app/[orgSlug]/admin/tournaments/schedule/useScheduleExport.ts'],
    render: (name, settings) => {
      const { headers, groups } = buildScheduleDocument(schedRows(GAMES));
      return downloadPDF(name, 'Tournament Schedule', TOURNAMENT, headers, [], settings,
        { identity: ORG, groups, shape: { orientation: 'landscape', density: 'compact' } });
    },
    edgeCases: [
      // A single day long enough to spill, so a section heading has to carry over.
      ['one-long-day', (name, settings) => {
        const day = Array.from({ length: 44 }, (_, i) => ({
          ...GAMES[i % GAMES.length], date: '2026-08-01',
          time: `${String(6 + Math.floor(i / 6)).padStart(2, '0')}:00`, status: 'completed',
        }));
        const { headers, groups } = buildScheduleDocument(schedRows(day));
        return downloadPDF(name, 'Tournament Schedule', TOURNAMENT, headers, [], settings,
          { identity: ORG, groups, shape: { orientation: 'landscape', density: 'compact' } });
      }],
      // A game with no date yet — the group that used to open with bare separator dots (§102).
      ['undated-games', (name, settings) => {
        const mixed = GAMES.map((g, i) => (i % 4 === 0 ? { ...g, date: null, time: null } : g));
        const { headers, groups } = buildScheduleDocument(schedRows(mixed));
        return downloadPDF(name, 'Tournament Schedule', TOURNAMENT, headers, [], settings,
          { identity: ORG, groups, shape: { orientation: 'landscape', density: 'compact' } });
      }],
    ],
  });

  /* ══ The club's schedule (Club Tier Stage 11a part B — hub Stages 10 + 11, specimen 15; Ask 26, §6b) ════════════
   * The owner's dome: six fields (Fields 1–4 full, 5–6 half), Sundays 8:00–11:00 a.m. in 90-minute slots, eight teams.
   * Through the shared day document (`buildDayDocument`, the tournament schedule's builder made parameters): a section
   * per Sunday ruled in the club's colour, the time down and the fields across, the half fields named in the heading
   * row, the zone / half fields / dates off / hand-back said once in the notes under the tables. */
  const { clubScheduleDocument } = await import('../lib/club-schedule-document.ts');
  const DOME = { venueId: 'v-dome', venueName: 'Lakeshore Dome', facilities: [1, 2, 3, 4, 5, 6].map(n => ({ id: `f${n}`, name: `Field ${n}` })) };
  const CLUB_TEAMS = ['15U AAA', '15U AA', '16U AA', '14U AA', '13U AAA', '12U AA', '11U AA', '9U AA']
    .map((name, i) => ({ id: `t${i}`, name, groupName: i < 4 ? 'Senior' : 'Junior' }));
  // Each Sunday: every Senior one full field, every Junior one full and one half — never two fields at once (the
  // engine's own answer, part A's recorded departure from the drawing's 9:30).
  const DOME_PLAN = [['t0', 't1', 't6', 't7', 't4', 't5'], ['t2', 't3', 't4', 't5', 't6', 't7']];
  const domeSlots = (days, venue = DOME) => days.flatMap(day => [['08:00', '09:30'], ['09:30', '11:00']].flatMap(([a, b], k) =>
    venue.facilities.map((f, i) => {
      const teamIdx = Number(DOME_PLAN[k][i].slice(1));
      return {
        key: `${day}|${f.id}|${a}`, venueId: venue.venueId, facilityId: f.id, day, weekday: 7, startClock: a, endClock: b,
        startsAt: `${day}T${a}:00Z`, endsAt: `${day}T${b}:00Z`, teamIds: [`t${teamIdx}`], weight: i >= 4 ? 0.5 : 1, prime: false,
        heldBy: null,
      };
    })));
  const SUNDAYS = ['2026-10-04', '2026-10-11', '2026-10-18', '2026-10-25'];
  const clubDoc = (slots, extra = {}) => clubScheduleDocument({
    name: 'Winter dome · Sundays', startsOn: '2026-10-04', endsOn: '2027-03-28', places: [DOME], teams: CLUB_TEAMS,
    slots, datesOff: [{ day: '2026-12-27', note: 'the dome is closed' }], state: 'final', sentWords: 'Final, sent Sep 23 by Jordan Reyes', ...extra,
  });
  const renderClub = (name, settings, d) => downloadPDF(name, 'Winter dome · Sundays', 'Lakeshore Dome · Oct 4, 2026 – Mar 28, 2027 · 25 Sundays · Final, sent Sep 23 by Jordan Reyes',
    d.headers, [], settings, { identity: ORG, groups: d.groups, notes: d.notes.map(text => ({ text })), shape: { orientation: 'landscape', density: 'compact' } });
  doc({
    id: 'club-schedule',
    label: 'A club schedule',
    // The writer is shared by the schedule's page and New schedule's drafts (lib/export/club-schedule-export.ts).
    screens: [
      'app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx',
      'app/[orgSlug]/admin/schedules/page.tsx',
      'components/admin/kit/club/schedules/NewScheduleWindow.tsx',
    ],
    render: (name, settings) => renderClub(name, settings, clubDoc(domeSlots(SUNDAYS))),
    edgeCases: [
      // A schedule over two venues: each Sunday reads a section per venue, each with its own fields across.
      ['two-venues', (name, settings) => {
        const PARK = { venueId: 'v-park', venueName: 'Lions Park', facilities: [{ id: 'd2', name: 'Diamond 2' }] };
        const park = SUNDAYS.slice(0, 2).map(day => ({
          key: `${day}|d2`, venueId: 'v-park', facilityId: 'd2', day, weekday: 7, startClock: '13:00', endClock: '15:00',
          startsAt: `${day}T13:00:00Z`, endsAt: `${day}T15:00:00Z`, teamIds: [], weight: 1, prime: false, heldBy: null,
        }));
        return renderClub(name, settings, clubDoc([...domeSlots(SUNDAYS.slice(0, 2)), ...park], { places: [DOME, PARK] }));
      }],
    ],
  });

  /* ══ A venue's week (Club seats Stage 1 Session 1B, ruling 12b) ═══════════════════════════════════════════════════
   * The venue page's Print this week: through the page's own builder (`venueWeekDocument`, the shared day document), a
   * section per day, Time · Facility · Booking, portrait and compact. A busy park: rep practices midweek, a Saturday of
   * house league games, a Sunday tournament day as one row, and a team outside a limited reader's levels ("A team"). */
  const { venueWeekDocument } = await import('../lib/venue-week.ts');
  const vw = (key, day, time, facility, who, sub) => ({ key, day, startMs: Date.parse(`${day}T12:00:00Z`), time, facility, who, sub, href: null });
  const VENUE_WEEK = [
    vw('a', '2026-05-12', '6:00–7:30 p.m.', 'Diamond 1', '15U AAA', 'Rep team practice'),
    vw('b', '2026-05-12', '6:00–7:30 p.m.', 'Diamond 2', 'A team', 'Rep team practice'),
    vw('c', '2026-05-14', '6:00–8:00 p.m.', 'Diamond 1, side A', '13U AAA, 12U AA', 'Rep team practice'),
    vw('d', '2026-05-16', '9:00–10:30 a.m.', 'Diamond 1', 'Lynx vs Ospreys', '2026 Spring House League game'),
    vw('e', '2026-05-16', '10:30 a.m.–12:00 p.m.', 'Diamond 1', 'Mariners vs Foxes', '2026 Spring House League game'),
    vw('f', '2026-05-16', '9:00–10:30 a.m.', 'Diamond 3', 'Tides vs Ravens', '2026 Spring House League game'),
    vw('g', '2026-05-17', '8:00 a.m.–6:00 p.m.', 'Diamond 1, Diamond 2, Diamond 3', 'Harbourview Spring Classic', '14 tournament games'),
  ];
  const renderVenueWeek = (name, settings, rows) => {
    const d = venueWeekDocument(rows);
    return downloadPDF(name, 'Harbourview Park', 'May 11 – 17, 2026', d.headers, [], settings,
      { identity: ORG, groups: d.groups, notes: [{ text: `Printed by ${ORG} on May 11, 2026.` }], shape: { orientation: 'portrait', density: 'compact' } });
  };
  doc({
    id: 'venue-week',
    label: 'A venue’s week',
    screens: ['app/[orgSlug]/admin/permits/venues/[venueId]/page.tsx'],
    render: (name, settings) => renderVenueWeek(name, settings, VENUE_WEEK),
    edgeCases: [
      // One booking all week: one section, one row.
      ['one-booking', (name, settings) => renderVenueWeek(name, settings, VENUE_WEEK.slice(3, 4))],
    ],
  });

  const RESULTS_HEADERS = ['Division', 'Date', 'Home', 'Away', 'Score', 'Result', 'Venue', 'Status'];
  doc({
    id: 'tournament-results',
    label: 'Tournament results',
    screens: ['app/[orgSlug]/admin/tournaments/results/page.tsx'],
    // The results page says so in its own comment: eight columns, landscape, every one clears
    // its floor — "which is what makes the didn't-fit line a bug here rather than a possibility."
    headings: RESULTS_HEADERS,
    render: (name, settings) => downloadPDF(
      name, 'Tournament Results', TOURNAMENT, RESULTS_HEADERS,
      Array.from({ length: 34 }, (_, i) => [
        ['U11 A', 'U13 AA', 'U15 AAA'][i % 3], 'Aug 2, 2026',
        TEAMS[i % TEAMS.length], TEAMS[(i + 5) % TEAMS.length],
        `${4 + (i % 6)} – ${1 + (i % 5)}`, `${TEAMS[i % TEAMS.length]} win`,
        'Riverdale Community Park - Diamond 2', 'Final',
      ]),
      settings, { identity: ORG, shape: { orientation: 'landscape' } },
    ),
  });

  const bracketTeams = TEAMS.map((name, i) => ({ id: `t${i + 1}`, name }));
  const bg = (id, code, h, a, hs, as, ph) => ({
    id, bracketCode: code, isPlayoff: true,
    status: hs != null ? 'completed' : 'scheduled',
    homeTeamId: h, awayTeamId: a, homeScore: hs ?? null, awayScore: as ?? null,
    homePlaceholder: ph?.h ?? null, awayPlaceholder: ph?.a ?? null,
    bracketId: null, bracketLabel: null, roundLabel: null,
  });
  const BRACKET = [
    bg('g1', 'QF1', 't1', 't8', 7, 2, { h: 'Seed #1', a: 'Seed #8' }),
    bg('g2', 'QF2', 't4', 't5', 4, 5, { h: 'Seed #4', a: 'Seed #5' }),
    bg('g3', 'QF3', 't2', 't7', 6, 3, { h: 'Seed #2', a: 'Seed #7' }),
    bg('g4', 'QF4', 't3', 't6', 1, 8, { h: 'Seed #3', a: 'Seed #6' }),
    bg('g5', 'SF1', 't1', 't5', 5, 3, { h: 'Winner QF1', a: 'Winner QF2' }),
    bg('g6', 'SF2', 't2', 't6', null, null, { h: 'Winner QF3', a: 'Winner QF4' }),
    bg('g7', 'FIN', 't1', null, null, null, { h: 'Winner SF1', a: 'Winner SF2' }),
  ];
  doc({
    id: 'tournament-bracket',
    label: 'Playoff bracket',
    // A single sheet somebody holds — it carries a footer but numbers no pages.
    pageTotals: 'none',
    entry: 'downloadBracketPDF',
    // The page's exports live in its export hook since the Stage 3 split (Part 0).
    screens: ['app/[orgSlug]/admin/tournaments/schedule/page.tsx', 'app/[orgSlug]/admin/tournaments/schedule/useScheduleExport.ts'],
    render: (name, settings) => downloadBracketPDF(
      name, 'U13 — Playoff Bracket', TOURNAMENT, BRACKET, bracketTeams,
      { ...settings, orientation: 'landscape' }, false,
    ),
    edgeCases: [
      // A division with no playoff games at all — the path that crashed in §106.
      ['no-games', (name, settings) => downloadBracketPDF(
        name, 'U9 — Playoff Bracket', TOURNAMENT, [], bracketTeams,
        { ...settings, orientation: 'landscape' }, false)],
      // Nothing played yet: every slot a placeholder.
      ['nothing-played', (name, settings) => downloadBracketPDF(
        name, 'U13 — Playoff Bracket', TOURNAMENT,
        BRACKET.map((x) => ({
          ...x, status: 'scheduled', homeScore: null, awayScore: null,
          homeTeamId: /^QF/.test(x.bracketCode) ? x.homeTeamId : null,
          awayTeamId: /^QF/.test(x.bracketCode) ? x.awayTeamId : null,
        })),
        bracketTeams, { ...settings, orientation: 'landscape' }, false)],
    ],
  });
  doc({
    id: 'tournament-bracket-blank',
    label: 'Playoff bracket — blank fill-in sheet',
    // A single sheet somebody holds — it carries a footer but numbers no pages.
    pageTotals: 'none',
    entry: 'downloadBracketPDF',
    // The page's exports live in its export hook since the Stage 3 split (Part 0).
    screens: ['app/[orgSlug]/admin/tournaments/schedule/page.tsx', 'app/[orgSlug]/admin/tournaments/schedule/useScheduleExport.ts'],
    render: (name, settings) => downloadBracketPDF(
      name, 'U13 — Playoff Bracket (Blank)', TOURNAMENT, BRACKET, bracketTeams,
      { ...settings, orientation: 'landscape' }, true,
    ),
  });

  /* ══ The paper-settings preview ═════════════════════════════════════════════════════ */

  doc({
    id: 'org-paper-preview',
    label: 'Paper settings preview',
    screens: [
      'app/[orgSlug]/admin/org/settings/pdf/page.tsx',
      'app/[orgSlug]/admin/tournaments/settings/pdf/page.tsx',
    ],
    render: (name, settings) => downloadPDF(
      name, 'Sample report', SEASON,
      ['Team', 'Division', 'Contact', 'Status'],
      Array.from({ length: 8 }, (_, i) => [
        TEAMS[i % TEAMS.length], ['U11 A', 'U13 AA'][i % 2], full(i), 'Confirmed',
      ]),
      settings, { identity: ORG },
    ),
  });

  /* ══ House league & rep admin ═══════════════════════════════════════════════════════ */

  const HL_HEADERS = ['Player', 'Date of Birth', 'Division', 'Guardian', 'Email', 'Phone', 'Status'];
  doc({
    id: 'house-league-registrations',
    label: 'House league season registrations',
    // Club Tier 9b-2 Part 3: the route is thin; the screen and its export module draw the register.
    screens: ['app/[orgSlug]/admin/house-league/seasons/[seasonId]/registrations/page.tsx', 'components/admin/kit/club/league/registrations/RegistrationsScreen.tsx', 'components/admin/kit/club/league/registrations/registrationsExport.ts'],
    headings: HL_HEADERS,
    render: (name, settings) => downloadPDF(
      name, 'Season Registrations', `Fall House League ${SEASON}`, HL_HEADERS,
      Array.from({ length: 40 }, (_, i) => [
        full(i), '2013-05-14', ['U9', 'U11', 'U13'][i % 3],
        `Pat ${KIDS[i % KIDS.length][1]}`,
        `${KIDS[i % KIDS.length][1].toLowerCase()}.family@example.ca`,
        '(555) 014-3392', ['Registered', 'Awaiting payment'][i % 2],
      ]),
      settings, { identity: ORG, shape: { orientation: 'landscape' } },
    ),
  });

  const EVENT_SIGNUP_HEADERS = ['Name', 'Adult or Child', 'Sign-up', 'Signed Up'];
  doc({
    id: 'club-event-sign-ups',
    label: 'A club event’s sign-ups',
    // Board Ready Stage 5 Part 3 Session 3B: the Who's coming card draws it; the event's page reaches it through the card.
    screens: ['components/admin/kit/club/events/WhosComing.tsx', 'components/admin/kit/club/events/EventPage.tsx', 'app/[orgSlug]/admin/events/[eventId]/page.tsx'],
    headings: EVENT_SIGNUP_HEADERS,
    render: (name, settings) => downloadPDF(
      name, 'Who’s coming', `Spring Supper ${SEASON}  ·  120 people`, EVENT_SIGNUP_HEADERS,
      // One row per person coming, three to a sign-up (two adults and a child), under the contact's name.
      Array.from({ length: 120 }, (_, i) => [full(i), i % 3 === 2 ? 'Child' : 'Adult', full(i - (i % 3)), 'Apr 8']),
      settings, { identity: ORG },
    ),
  });

  const REP_ROSTER_HEADERS = ['#', 'Player', 'Primary', 'Secondary'];
  const repRow = (i) => [String(i + 2), full(i), POS[i % 9], POS[(i + 4) % 9]];
  doc({
    id: 'rep-program-year-roster',
    // The club's team Roster page (Club Tier Stage 2 session 3 retired the per-season page it came from).
    label: 'Rep team roster',
    screens: ['app/[orgSlug]/admin/rep-teams/teams/[teamId]/roster/page.tsx'],
    headings: REP_ROSTER_HEADERS,
    render: (name, settings) => downloadPDF(
      name, 'Team Roster', `${TEAM} — ${SEASON}`, REP_ROSTER_HEADERS, [], settings,
      {
        identity: ORG, shape: { orientation: 'portrait' },
        groups: [
          { label: 'Active · 11', rows: Array.from({ length: 11 }, (_, i) => repRow(i)) },
          { label: 'Inactive · 2', rows: Array.from({ length: 2 }, (_, i) => repRow(i + 11)) },
          { label: 'Released · 1', rows: [repRow(13)] },
        ],
      },
    ),
    edgeCases: [
      // The common case: everybody active, so ONE group carries the whole grid.
      ['all-active', (name, settings) => downloadPDF(
        name, 'Team Roster', `${TEAM} — ${SEASON}`, REP_ROSTER_HEADERS, [], settings,
        {
          identity: ORG, shape: { orientation: 'portrait' },
          groups: [{ label: 'Active · 14', rows: Array.from({ length: 14 }, (_, i) => repRow(i)) }],
        })],
    ],
  });

  // The club's team Tryouts page (Club Tier Stage 2 session 3): nothing private prints — no birthdate,
  // guardian contact or notes — and applicants are grouped by where they stand, as the page shows them.
  const APPLICANT_HEADERS = ['Player', 'Submitted', 'Consent', 'Consent date', 'Emails OK'];
  const applicantRow = (i) => [
    full(i), '2026-09-2' + (i % 8), i % 5 === 4 ? 'No' : 'Yes', i % 5 === 4 ? '—' : '2026-09-2' + (i % 8),
    i % 5 === 4 ? '—' : (i % 3 ? 'Yes' : 'No'),
  ];
  const applicantGroups = [
    ['Pending review', 14], ['Offer extended', 8], ['Waitlisted', 4], ['Accepted', 6],
  ].reduce((acc, [label, n]) => {
    const start = acc.reduce((sum, g) => sum + g.count, 0);
    acc.push({ label: `${label} — ${n}`, count: n, rows: Array.from({ length: n }, (_, k) => applicantRow(start + k)) });
    return acc;
  }, []);
  doc({
    id: 'rep-tryout-applicants',
    label: 'Rep tryout applicants',
    screens: ['app/[orgSlug]/admin/rep-teams/teams/[teamId]/tryouts/page.tsx'],
    headings: APPLICANT_HEADERS,
    render: (name, settings) => downloadPDF(
      name, 'Tryout Applicants', `${TEAM}  ·  ${SEASON}  ·  every applicant  ·  32 in total`, APPLICANT_HEADERS,
      applicantGroups.flatMap(g => g.rows),
      settings, { identity: ORG, groups: applicantGroups.map(({ label, rows }) => ({ label, rows })) },
    ),
  });

  /* ══ Tryout day ═════════════════════════════════════════════════════════════════════ */

  const checkinDoc = (blind) => (name, settings) => downloadPDF(
    name, 'Tryout check-in',
    ['Session 2 — Skills · Sat, Sep 12, 9:00 a.m. · Riverdale Park, Diamond 3',
      blind ? 'Blind evaluation — names hidden on purpose' : ''].filter(Boolean).join('  ·  '),
    checkinSheetHeadings(blind),
    Array.from({ length: 28 }, (_, i) => (blind
      ? [String(i + 1), String(12 + (i % 2)), '', '']
      : [String(i + 1), full(i), String(12 + (i % 2)), '', ''])),
    settings,
    { identity: TEAM, shape: { orientation: 'portrait' }, penColumns: [checkinTickColumn(blind)] },
  );
  doc({
    id: 'tryout-check-in',
    label: 'Tryout check-in sheet',
    screens: ['components/rep-teams/TryoutCheckIn.tsx', 'app/[orgSlug]/coaches/teams/[teamId]/tryouts/page.tsx'],
    render: checkinDoc(false),
    // A blind tryout is the same sheet with the names withheld — one column narrower, and the
    // pen box has to move with it.
    edgeCases: [['blind', checkinDoc(true)]],
  });

  const RUBRIC = ['Hitting', 'Fielding', 'Throwing', 'Running', 'Pitching', 'Attitude'];
  doc({
    id: 'tryout-report-full-detail',
    label: 'Tryout report — full detail',
    screens: ['components/rep-teams/TryoutReportCard.tsx'],
    // The rubric categories are the CLUB's own words and there can be a dozen of them, so
    // dropping a column and saying so is this document's contract working.
    columns: 'customer',
    render: (name, settings) => downloadPDF(
      name, 'Tryout report — full detail',
      `${SEASON}  ·  Coaching staff only`,
      ['Bib', 'Player', ...RUBRIC, 'Overall', 'Rank', 'Decision'],
      Array.from({ length: 30 }, (_, i) => [
        String(101 + i), full(i), ...RUBRIC.map((_, r) => (3 + ((i + r) % 3)).toFixed(1)),
        (3.4 + (i % 4) / 10).toFixed(2), String(i + 1), ['Offered', 'Not offered'][i % 2],
      ]),
      settings, { identity: TEAM, shape: { orientation: 'landscape', density: 'compact' } },
    ),
  });

  doc({
    id: 'tryout-board-summary',
    label: 'Tryout board summary',
    entry: 'downloadTryoutBoardSummary',
    screens: ['components/rep-teams/TryoutReportCard.tsx'],
    render: (name, settings) => downloadTryoutBoardSummary(name, {
      identity: TEAM, seasonName: SEASON, finalized: true,
      stats: { candidates: 32, prior: 27, priorSeasonName: '2025 Season', offers: 15, accepted: 13, rosterTotal: 13, returning: 8, newcomers: 5 },
      processLines: [
        'Every candidate was scored by 3 evaluators.',
        'Scores were entered blind — evaluators saw bib numbers, not names.',
        'The rubric weighed 6 categories; weights were set before the first session.',
        '2 sessions were held; 30 of 32 candidates attended both.',
        'Every candidate has a recorded decision.',
      ],
      profile: RUBRIC.map((label, i) => ({ label, avg: 2.8 + (i % 4) * 0.3 })),
      scaleMax: 5,
      rosterNames: Array.from({ length: 13 }, (_, i) => full(i)),
      settings,
    }),
  });

  /* ══ Coach roster ═══════════════════════════════════════════════════════════════════ */

  const rosterPeople = Array.from({ length: 16 }, (_, i) => ({
    number: String(i + 2), name: full(i), primary: POS[i % 9], secondary: POS[(i + 4) % 9],
    dob: '2013-05-14', guardian: `Pat ${KIDS[i % KIDS.length][1]}`,
    email: `${KIDS[i % KIDS.length][1].toLowerCase()}.family@example.ca`,
    phone: '(555) 014-3392', status: i === 15 ? 'Inactive' : 'Active',
  }));
  const WALL_HEADERS = ['#', 'Player', 'Primary', 'Secondary', 'Status'];
  doc({
    id: 'coach-roster-wall',
    label: 'Team roster — wall copy',
    screens: ['app/[orgSlug]/coaches/teams/[teamId]/roster/page.tsx'],
    headings: WALL_HEADERS,
    render: (name, settings) => downloadPDF(
      name, 'Team Roster', SEASON, WALL_HEADERS,
      rosterPeople.map((p) => [p.number, p.name, p.primary, p.secondary, p.status]),
      settings, { identity: TEAM, shape: { orientation: 'portrait' } },
    ),
    edgeCases: [
      // A big squad — the wall copy still has to hold its columns.
      ['24-players', (name, settings) => downloadPDF(
        name, 'Team Roster', SEASON, WALL_HEADERS,
        Array.from({ length: 24 }, (_, i) => [String(i + 2), full(i), POS[i % 9], POS[(i + 4) % 9], 'Active']),
        settings, { identity: TEAM, shape: { orientation: 'portrait' } })],
    ],
  });

  const contactsHeaders = (guardians) => ['#', 'Player', 'Date of Birth', 'Primary',
    ...(guardians ? ['Guardian', 'Email', 'Phone'] : []), 'Status'];
  const contactsDoc = (guardians) => (name, settings) => downloadPDF(
    name, 'Team Roster — with contacts', SEASON, contactsHeaders(guardians),
    rosterPeople.map((p) => [p.number, p.name, p.dob, p.primary,
      ...(guardians ? [p.guardian, p.email, p.phone] : []), p.status]),
    settings, { identity: TEAM, shape: { orientation: 'landscape' } },
  );
  doc({
    id: 'coach-roster-contacts',
    label: 'Team roster — contacts sheet',
    screens: ['app/[orgSlug]/coaches/teams/[teamId]/roster/page.tsx'],
    headings: contactsHeaders(true),
    render: contactsDoc(true),
    // The club's guardian-contacts switch turned OFF: three columns go, the birth date stays.
    // It is a genuinely narrower document, so it carries its own heading list.
    edgeCases: [['guardians-off', contactsDoc(false), { headings: contactsHeaders(false) }]],
  });

  /* ══ Coach money — every one of these takes its COLUMNS FROM THE PRODUCT ════════════ */

  /**
   * ⚠⚠ ONLY TWO COACH MONEY SCREENS OFFER A PDF AT ALL, AND GETTING THIS WRONG COST THIS
   * SESSION A FALSE FINDING THAT REACHED THE OWNER.
   *
   * The first version of this file fixtured SIX money documents, because the shared
   * `downloadMoneyExport()` accepts `'pdf'` and every panel calls it. It does — but the panels
   * decide which formats they OFFER, and Budget lines, Payables, Transactions and Fundraisers
   * pass `formats={['xlsx', 'csv']}`. There is no PDF row in their file-type dialog. Their
   * columns are built for a spreadsheet and are never printed.
   *
   * So the gate duly reported that three of them "lose columns on paper" — a defect in
   * documents that do not exist. This is the fixture-artifact trap the plan warns about,
   * arrived at from the opposite direction: not a fixture too NARROW to show a real defect, but
   * a fixture that INVENTED a document and then found a defect in it.
   *
   * The declaration below is what stops it happening again, and it is CHECKED, not trusted:
   * `check-pdf-documents.mjs` reads each screen's own `formats={[...]}` and fails if one of
   * these ever gains a PDF row without a fixture.
   */
  /** One money document's render, with the shape the real screen hands it — shared by a document
   *  and its edge cases, so an edge case cannot drift from the document it is a case of. */
  const moneyRender = (id, label, title, columns, rows, pdfRows) => (name, settings) => money$.downloadMoneyExport('pdf', {
      // A count asks for width-realistic synthetic rows; an ARRAY is the product's own builder
      // output, for a document whose SHAPE matters as much as its width (see the dues sheet).
      dataset: id, title, columns, rows: Array.isArray(rows) ? rows : rowsFor(columns, rows),
      /* ⚠ THE SCREEN'S OWN CURRENCY FORMATTER, where the screen passes one. Real builder output
         is RAW NUMBERS — right for Excel, and the reason a fixture that skips this renders
         `11308.3` where a coach's file says `$11,308.30`. That is a third narrower in the widest
         column of the sheet, so a document could pass the fit contract here and overflow in a
         coach's hands. Synthetic rows are pre-formatted by `cellFor` and need none. */
      ...(pdfRows ? { pdfRows } : {}),
      orgLabel: 'riverdale-ridge', scopeLabel: SEASON, teamName: TEAM,
      pdfSettings: settings, emptyMessage: `Nothing to export on ${label}.`,
    });
  const moneyDoc = (id, label, title, columns, screens, rows, pdfRows, extra = {}) => doc({
    id, label, screens,
    headings: columns.map((c) => c.label),
    render: moneyRender(id, label, title, columns, rows, pdfRows),
    ...extra,
  });

  /* ⚠ THE DUES SHEET RUNS THROUGH THE PRODUCT'S OWN BUILDER, not the synthetic generator
   * (QA §151). It gained a TOTALS ROW, and a totals row is a shape rather than a width: it is the
   * only line in the file whose first cell is not a person, whose Status cell is deliberately
   * empty, and whose figures must equal the columns above it. A generated fixture renders a
   * perfectly-fitting document that has never had one in it — coverage over an empty seat, which
   * is the trap `reference_green_check_over_empty_fixture` names. Same reasoning as the budget
   * plan's fixture below.
   * ⚠ The families are the QA §151 roster (an overpayment fully refunded, a fundraiser rebate, a
   * coach-typed credit, families who have sent nothing), so the exhibit also holds every status
   * word the shared list can produce rather than the five the generator cycles. */
  /** name, dues, fundraiser, other-kinds, overpayment, gross payments, payouts */
  const QA151_ROSTER = [
    ['Avery', 'Thompson',  700.00, 198.15, 380.00, 550.00, 1250.00,   0],
    ['Blake', 'Nakamura',  970.83, 150.00, 126.98,      0,  625.00, 100],
    ['Casey', 'O’Donnell', 900.00,  37.50,      0, 300.00, 1200.00, 300],
    ['Devon', 'Whitfield', 970.83,  27.00,      0,      0,       0,   0],
    ['Emerson', 'Vasquez', 970.83,      0,      0,      0,       0,   0],
    ['Frankie', 'Ibrahim', 970.83,  40.00,      0,      0,       0,   0],
    ['Gray', 'Lindqvist',  970.83, 125.00,      0,      0,       0,   0],
    ['Harper', 'Beaulieu', 970.83,      0,      0,      0,       0,   0],
    ['Indigo', 'Castellano', 970.83,    0, 240.00,      0,       0,   0],
    ['Jules', 'Ferreira',  970.83, 125.00,      0,      0,       0,   0],
    ['Kai', 'Okonkwo',     970.83, 200.00, 700.00,      0,       0,   0],
    ['Logan', 'Pemberton', 970.83, 300.00,      0,      0,       0, 200],
  ];
  /* ⚠ THE FULL BENCH — the same twelve plus six families who have simply paid or not, because the
   * promise this sheet now makes is about LENGTH: eighteen families and the Total row on ONE
   * landscape page (owner, 2026-09-08). The twelve-family fixture cannot test that — at the old
   * readable density it filled the page exactly and only the Total spilled, so a fixture that stops
   * at twelve is coverage over an empty seat for this rule. Long double-barrelled surnames on
   * purpose: the Player column is the one whose width the bench also stresses. */
  const FULL_BENCH = [
    ...QA151_ROSTER,
    ['Morgan', 'Delacroix-Whitehead', 970.83,      0,      0, 0, 970.83, 0],
    ['Nico',   'Papadopoulos',        970.83,  75.00,      0, 0, 500.00, 0],
    ['Oakley', 'Singh',               970.83,      0,      0, 0,      0, 0],
    ['Parker', 'Mbeki-Larsen',        970.83, 210.00,      0, 0, 760.83, 0],
    ['Quinn',  'Fitzgerald',          970.83,      0, 120.00, 0, 850.83, 0],
    ['Reese',  'Yamamoto',            970.83,  50.00,      0, 0,      0, 0],
  ];
  const duesRows = (roster) => {
    const cents = (n) => Math.round(n * 100) / 100;
    return money$.duesExportRows(roster.map(([first, last, dues, fr, other, over, gross, out]) => {
      const creditsIssued = cents(fr + other + over);
      const cappedPaid = Math.min(gross, dues);
      const netCredits = cents(creditsIssued - out);
      const outstanding = cents(dues - cappedPaid);
      const ladder = dues$.splitDuesLadder({
        dues, grossPayments: gross, cappedPaid, creditsIssued,
        fundraiserIssued: fr, overpaymentIssued: over, paidOut: out,
      });
      /* ⚠⚠ THE PRODUCT'S OWN SPLIT, NOT A LOOKALIKE (/review 2026-09-08). This read
         `max(0, ladder.ownMoney - out)` — the payout taken off the CLAMPED own-money figure — while
         the dues route takes it off the RAW overpayment total. The two agree on every row of this
         roster and diverge the moment one carries a coach-typed overpayment larger than the family
         actually over-sent, alongside a partial refund. A fixture that is right by the shape of its
         data rather than by construction is a fixture that stops being right when someone edits the
         data — which is the whole failure mode the exhibit exists to catch elsewhere. */
      const ownMoneyHeld = dues$.splitFamilyOwnMoney({
        cappedPaid, netCredits, overpaymentCredits: over, paidOut: out,
      }).ownMoneyHeld;
      return {
        player: { playerFirstName: first, playerLastName: last },
        schedule: { totalAmount: dues },
        paidAmount: cents(cappedPaid + ownMoneyHeld),
        totalCredits: cents(netCredits - ownMoneyHeld),
        rollingBalance: cents(outstanding - netCredits),
        leftToSend: Math.max(0, cents(outstanding - netCredits)),
        owedBack: Math.max(0, cents(netCredits - outstanding)),
        outstanding,
        ownMoneyHeld,
        // One bill, already past its date where anything is still owed — so the sheet carries a
        // "Past due" as well as the settled words.
        installments: [{ dueDate: '2026-06-01', paidAt: null, amount: dues, remainingAmount: Math.max(0, cents(outstanding - netCredits)) }],
        ladder,
      };
    })).rows;
  };
  const duesFixture = duesRows(QA151_ROSTER);

  moneyDoc('coach-player-dues', 'Player dues team sheet', 'Player dues',
    money$.DUES_EXPORT_COLUMNS,
    ['app/[orgSlug]/coaches/teams/[teamId]/accounting/dues/panel.tsx',
      'app/[orgSlug]/coaches/teams/[teamId]/accounting/page.tsx'], duesFixture, money$.duesPdfRows, {
      // The length promise: a full bench and its Total on one sheet. See FULL_BENCH.
      edgeCases: [['full-bench', moneyRender('coach-player-dues', 'Player dues team sheet', 'Player dues',
        money$.DUES_EXPORT_COLUMNS, duesRows(FULL_BENCH), money$.duesPdfRows), { maxPages: 1 }]],
    });

  /* ⚠ The PDF is NEVER the month grid. The Months view exports a column per month, which is a
   * spreadsheet shape; for `format === 'pdf'` the panel deliberately swaps in the four-column
   * whole-season statement instead, and announces the swap in the file-type dialog (owner
   * ruling 2026-08-21). Fixturing the month grid here would render a document nobody can get. */
  /* ⚠ THE COLUMNS ARE NOW A FUNCTION OF THE COMPARE BASIS (2026-09-05): the plan column is headed
   * "Budgeted" on the whole season and "Plan to date" under To date. `'season'` is the right basis
   * to fixture — it is the default the report opens on, and the one a board's copy is almost always
   * cut on.
   * ⚠⚠ THIS LINE READ `money$.BVA_EXPORT_COLUMNS` AND THAT CONSTANT WAS REPLACED, WHICH BROKE THE
   * WHOLE GATE — silently, because a missing named export on a namespace import is `undefined`
   * rather than a compile error, so `columns.map` threw at fixture-build time and every PDF
   * document lost its coverage at once. `check:pdf` is NOT part of `verify:changed`, so a green
   * verify run says nothing about it. Run it explicitly after touching an export's columns. */
  moneyDoc('coach-budget-vs-actual', 'Budget vs. Actual', 'Budget vs. Actual',
    money$.bvaExportColumns('season'),
    ['app/[orgSlug]/coaches/teams/[teamId]/accounting/budget-vs-actual/panel.tsx'], 24);

  /* ⚠ The plan's PDF is ALWAYS the statement — the By-period grid is a spreadsheet shape, and
   * the panel swaps the statement in for `format === 'pdf'` with the same dialog announcement
   * BvA makes (budget tab revamp, owner Q8a 2026-09-02). Rows come from the REAL builder so the
   * exhibit holds the shapes that matter: a summed two-line item with its note-named sub-lines
   * (the twins defect this build closes), a lump sum, the money-in sections, the closing row. */
  {
    /* ⚠ THE FIGURES ARE THE VIEW'S (revenue-first, 2026-09-12): the statement's subtotals, its
       estimate rows and its Opening / Season net / Closing balance all come from `buildPeriodView`
       over the SAME lines the rows print — the screen's own one-calculation rule, and the reason
       the hand-typed `totals` block that used to sit here (and once printed an em dash for a
       field it had not been told about) is gone. The cost lines below are the ones the groups
       describe; the money-in lines are the two under `lines`. */
    const planLines = [
      { id: 'pdf-cost-1', itemId: 'it-dome', itemName: 'Dome Time', description: 'Dome Time', categoryName: 'Facilities', lineKind: 'cost', totalAmount: 5200, periods: [{ periodDate: '2026-01-01', amount: 2000 }, { periodDate: '2026-02-01', amount: 2000 }, { periodDate: '2026-03-01', amount: 1200 }] },
      { id: 'pdf-cost-2', itemId: 'it-permits', itemName: 'Diamond Permits', description: 'Diamond Permits', categoryName: 'Facilities', lineKind: 'cost', totalAmount: 3200, periods: [] },
      { id: 'pdf-cost-3', itemId: 'it-cages', itemName: 'Batting Cages', description: 'Batting Cages', categoryName: 'Facilities', lineKind: 'cost', totalAmount: 2300, periods: [{ periodDate: '2026-01-01', amount: 1150 }, { periodDate: '2026-04-01', amount: 1150 }] },
      { id: 'pdf-cost-4', itemId: 'it-entry', itemName: 'Entry Fees', description: 'Entry Fees', categoryName: 'Tournaments', lineKind: 'cost', totalAmount: 2500, periods: [{ periodDate: '2026-04-01', amount: 1500 }, { periodDate: '2026-05-01', amount: 1000 }] },
      { id: 'pdf-fund-1', itemId: 'pdf-item-choc', itemName: 'Chocolate Sale', description: 'Chocolate Sale', categoryName: 'Fundraising', lineKind: 'funding', totalAmount: 1800, notes: null, periods: [] },
      { id: 'pdf-fund-2', itemId: 'pdf-item-sponsor', itemName: 'Hometown Sports Shop', description: 'Hometown Sports Shop', categoryName: 'Sponsorship', lineKind: 'sponsorship', totalAmount: 1500, notes: null, periods: [] },
    ];
    const built = money$.budgetPlanStatementRows({
      view: buildPeriodView(planLines, 'months', {
        openingBalance: 750,
        dues: { assessed: 9900, installments: [{ date: '2026-01-15', amount: 4950 }, { date: '2026-03-15', amount: 4950 }] },
      }),
      groups: [
        {
          categoryName: 'Facilities', total: 10700, items: [
            { itemId: 'it-dome', itemName: 'Dome Time', total: 5200, lines: [{ description: 'Dome Time', notes: '16 sessions, Jan–Mar', totalAmount: 5200, periods: [{ periodDate: '2026-01-01' }, { periodDate: '2026-02-01' }, { periodDate: '2026-03-01' }] }] },
            { itemId: 'it-permits', itemName: 'Diamond Permits', total: 3200, lines: [{ description: 'Diamond Permits', notes: null, totalAmount: 3200, periods: [] }] },
            { itemId: 'it-cages', itemName: 'Batting Cages', total: 2300, lines: [{ description: 'Batting Cages', notes: null, totalAmount: 2300, periods: [{ periodDate: '2026-01-01' }, { periodDate: '2026-04-01' }] }] },
          ],
        },
        {
          categoryName: 'Tournaments', total: 2500, items: [
            /* ⚠ ONE LINE ON ONE WORD (migration 286, 2026-09-09). This carried TWO lines on Entry
               Fees to exercise the indented sub-rows the file used to print; that shape no longer
               exists and neither do those rows, so the two are joined here exactly as the migration
               joins them in the database — amounts summed, both notes kept, both dates on the one
               schedule. `itemId` is required now and its absence is invisible to tsc in this
               untyped fixture: without it the row reads as the word-LESS bucket and prints a blank
               Schedule and Notes. */
            {
              itemId: 'it-entry', itemName: 'Entry Fees', total: 2500, lines: [
                {
                  description: 'Entry Fees', notes: 'Spring classic; Regional qualifier',
                  totalAmount: 2500,
                  periods: [{ periodDate: '2026-04-01' }, { periodDate: '2026-05-01' }],
                },
              ],
            },
          ],
        },
      ],
      /* ⚠⚠ THE `id` AND `itemId` ARE LOAD-BEARING, and this exhibit proved it the hard way
         (`/review`, 2026-09-09). Money-in rows group by their budget WORD, falling back to the
         line's own id when it has none. With neither field, every funding line here keyed the same
         and the two SUMMED into one $3,300 row — the sponsorship vanished from the page whose
         whole job is to demonstrate the money-in side. The type requires an id; this file is
         untypechecked JS, so nothing said a word. An exhibit has to carry the real shape. */
      lines: planLines,
    });
    doc({
      id: 'coach-budget-plan',
      label: 'Budget',
      screens: ['app/[orgSlug]/coaches/teams/[teamId]/accounting/budget/panel.tsx'],
      headings: money$.BUDGET_PLAN_COLUMNS.map((c) => c.label),
      render: (name, settings) => money$.downloadMoneyExport('pdf', {
        dataset: 'budget-plan', title: 'Budget',
        columns: money$.BUDGET_PLAN_COLUMNS, rows: built.rows, rowKinds: built.kinds,
        // The panel's own PDF currency treatment — shared formatter, em dash for an empty cell.
        pdfRows: (rows) => rows.map((r) => money$.BUDGET_PLAN_COLUMNS.map((c) => {
          const v = r[c.key];
          if (c.format !== 'currency') return String(v ?? '');
          return v === '' || v === undefined || v === null ? '—' : money$.formatMoneyCell(Number(v));
        })),
        orgLabel: 'riverdale-ridge', scopeLabel: SEASON, teamName: TEAM,
        pdfSettings: settings, emptyMessage: 'Nothing to export on the Budget.',
      }),
    });
  }

  /* ⚖ THE CLUB'S BUDGET VS. ACTUAL IS THE COACH'S STATEMENT (Club Tier Stage 3b, 2026-10-06). The exhibit that
   * stood here printed the retired page's six columns (Estimated · Allocated · Collected · Unallocated · Status);
   * the page now prints the coach's Statement — revenue then expenses by category and line, Budgeted · Actual ·
   * Variance, the year's net — through the REAL builder (`clubStatementFile`), raw figures and bracket notation
   * exactly as the page hands them over. The fixture holds the shapes that matter: a category with several
   * lines, an off-plan line (Budgeted blank), a "Not filed" category, and a long line name. */
  {
    const fig = (budgeted, actual) => ({ budgeted, actual, variance: Math.round((actual - budgeted) * 100) / 100 });
    const item = (itemName, budgeted, actual, inPlan = true) => ({ itemName, inPlan, ...fig(budgeted, actual) });
    const cat = (categoryName, items, inPlan = true) => ({
      categoryName, inPlan, items,
      ...fig(items.reduce((t, i) => t + (i.inPlan ? i.budgeted : 0), 0), items.reduce((t, i) => t + i.actual, 0)),
    });
    const section = (categories) => ({
      categories,
      ...fig(categories.reduce((t, c) => t + c.budgeted, 0), categories.reduce((t, c) => t + c.actual, 0)),
    });
    const revenue = section([
      cat('From the teams', [item('From the teams — allocations', 23450, 17610), item('From the teams — on request', 1200, 800)]),
      cat('Sponsorship', [item('Club sponsors', 3000, 1500), item('Town recreation grant', 2000, 0)]),
      cat('Tournaments', [item('Registration revenue', 0, 1440, false)], false),
    ]);
    const expenses = section([
      cat('Facilities', [item('Diamond permits — city fields', 14000, 12150), item('Field equipment', 0, 1200, false), item('Indoor winter training space — Burlington Sports Centre', 4200, 4800)]),
      cat('Officials', [item('Umpire fees — home games', 4500, 3000), item('Umpires’ association fees', 640, 640)]),
      cat('Admin', [item('Club insurance', 2500, 2500), item('Software & subscriptions', 600, 412)]),
      cat('Team support', [item('Paid to teams on request', 1500, 1180)]),
      cat('Not filed', [item('Not filed', 0, 2340, false)], false),
    ]);
    const net = fig(revenue.budgeted - expenses.budgeted, revenue.actual - expenses.actual);
    const built = clubReports$.clubStatementFile({ revenue, expenses, net }, 'season', 2026);
    doc({
      id: 'admin-budget-vs-actual',
      label: 'Club Budget vs. Actual',
      screens: ['app/[orgSlug]/admin/accounting/budget-vs-actual/page.tsx'],
      headings: built.columns.map((c) => c.label),
      render: (name, settings) => money$.downloadMoneyExport('pdf', {
        dataset: 'budget-vs-actual', title: 'Budget vs. Actual',
        columns: built.columns, rows: built.rows, rowKinds: built.kinds, currencyNotation: 'brackets',
        orgLabel: 'riverdale-ridge', scopeLabel: '2026', teamName: ORG,
        masthead: { title: `${ORG} · 2026`, subtitle: 'Budget vs. Actual — Statement · Compare: Whole year', meta: 'As at October 6, 2026' },
        pdfSettings: settings, emptyMessage: 'Nothing to export on Budget vs. Actual.',
      }),
    });
  }

  /* ⚖ THE BOARD REPORT (Club Tier Stage 3b, Ask 1): the Overview written as a document — the position, the year
   * against the budget and the club's books as the opening block, then the teams through the REAL builder
   * (`boardTeamsExportRows`), whose two closing rows are the teams' totals with the cash BLANK and the teams'
   * cash on its own row, labelled as never the club's. Nine teams in two levels, one between seasons. Since Team Structure
   * Stage 3b the teams carry their place (Level column, the one order) and an Overdue figure; the club here has not
   * checked its age groups, so the columns are the eight without Age group (`boardTeamsExportColumns`). */
  {
    const levels = [{ id: 'senior', name: 'Senior', order: 0 }, { id: 'junior', name: 'Junior', order: 1 }];
    const team = (teamName, groupName, allocated, collected, requests, cash, overdue = 0) => ({
      teamName, groupName, allocated, collected, outstanding: Math.round((allocated - collected) * 100) / 100,
      overdue: { count: overdue > 0 ? 1 : 0, amount: overdue },
      requestsWaiting: { count: requests, amount: requests * 120 }, cash: { cash },
      place: {
        name: teamName, createdAt: null, level: levels.find((l) => l.name === groupName) ?? null,
        age: null, ageNotSet: null, label: null, born: null,
      },
    });
    const teams = [
      team('15U AAA', 'Senior', 2250, 1350, 1, 4120.55, 450), team('15U AA', 'Senior', 1350, 450, 0, -310),
      team('16U AA', 'Senior', 0, 0, 0, 7352), team('18U AA', 'Senior', 900, 900, 0, 1205.4),
      team('13U AAA', 'Junior', 2250, 900, 1, 2800), team('12U AA', 'Junior', 1350, 0, 0, null),
      team('11U AA', 'Junior', 2850, 0, 2, 960.25), team('9U AA', 'Junior', 0, 0, 0, null),
      team('Rookie Development Program — Tuesday and Thursday sessions', 'Junior', 600, 600, 0, 215),
    ];
    const held = teams.filter((t) => t.cash.cash != null);
    const summary = {
      teams, ordered: false, levels,
      teamsCash: { total: Math.round(held.reduce((t, x) => t + x.cash.cash, 0) * 100) / 100, teamCount: held.length },
    };
    const columns = clubPlan$.boardTeamsExportColumns(summary);
    const rows = clubPlan$.boardTeamsExportRows(summary).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v ?? ''])));
    doc({
      id: 'admin-board-report',
      label: 'Club board report',
      screens: ['app/[orgSlug]/admin/accounting/page.tsx'],
      headings: columns.map((c) => c.label),
      render: (name, settings) => money$.downloadMoneyExport('pdf', {
        dataset: 'board-report', title: 'Board report',
        columns, rows, rowKinds: rows.map((_, i) => (i >= rows.length - 2 ? 'total' : undefined)),
        orgLabel: 'riverdale-ridge', scopeLabel: '2026', teamName: ORG,
        masthead: { title: `${ORG} · 2026`, subtitle: 'Board report', meta: 'As at October 6, 2026' },
        pdfIntro: {
          label: 'Where the club stands, and the year against the budget',
          rows: [
            ['Cash on hand · the club’s books, today', '$21,346.20'],
            ['Owed by the teams', '$9,180.00'],
            ['Waiting on you', '$1,380.00'],
            ['Revenue 2026 · so far of planned', '$19,850.00 of $29,650.00'],
            ['Expenses 2026 · so far of planned', '$28,222.00 of $28,040.00'],
            ['Off-plan spending', '$3,540.00'],
            ['Headroom', '($182.00)'],
            ['UAT Rep Club — General · Club', '$18,906.20'],
            ['Invitational 2026 · Tournament', '$1,940.00'],
            ['Reserve fund · Club', '$500.00'],
          ],
        },
        pdfSettings: settings, emptyMessage: 'Nothing to export on the board report.',
      }),
    });
  }

  /* ⚖ THE YEAR-END REPORT (Club Tier Stage 3c, specimen 5): on a CLOSED fiscal year the Overview's one Export writes
   * it — the Statement against its budget and against last year as the table, then the year at a glance, the books
   * at both ends, the teams' standing at the close and what carried, each a section of its own, landscape. Built
   * through the REAL builder (`clubYearEndFile`) from the drawing's figures (hub `#s3c-papers`). */
  {
    const cat = (categoryName, budgeted, actual, inPlan = true) => ({
      categoryId: categoryName, categoryName, direction: 'in', budgeted, actual, variance: Math.round((actual - budgeted) * 100) / 100, inPlan, items: [],
    });
    const cost = (categoryName, budgeted, actual, inPlan = true) => ({
      ...cat(categoryName, budgeted, actual, inPlan), direction: 'out', variance: Math.round((budgeted - actual) * 100) / 100,
    });
    const revenue = [cat('From the teams', 21600, 20700), cat('Fundraising', 1500, 1710), cat('Grants', 2500, 2500), cat('Sponsorship', 4640, 5500)];
    const expenses = [cost('Field & facilities', 18200, 18350), cost('Insurance', 3100, 3100), cost('Uniforms & equipment', 4600, 3880),
      cost('Officials', 1200, 1340), cost('Team support', 1800, 1620), cost('Administration', 900, 750), cost('Not filed', 0, 310, false)];
    const sec = (direction, categories) => {
      const b = categories.reduce((s, c) => s + c.budgeted, 0), a = categories.reduce((s, c) => s + c.actual, 0);
      return { direction, categories, budgeted: b, actual: a, variance: direction === 'in' ? a - b : b - a };
    };
    const last = (categoryName, lastYear) => ({ categoryId: categoryName, categoryName, thisYear: 0, lastYear, change: 0, items: [] });
    const statement = { revenue: sec('in', revenue), expenses: sec('out', expenses), net: { budgeted: 440, actual: 1060, variance: 620 } };
    const yearEnd = {
      year: { key: '2025-09-01', name: '2025–26', firstDay: '2025-09-01', lastDay: '2026-08-31' },
      closed: { at: '2026-10-07T15:00:00Z', byName: 'Priya Nair' },
      atAGlance: { opening: 15880, revenue: 30410, expenses: 29350, net: 1060, closing: 16940 },
      /* What Revenue includes from the books beside the General ledger (13e-6 A) — the real builder reads it. */
      revenueIncludes: { leagueFees: 2355, tournaments: [{ name: 'Harvest Classic 2025', amount: 1440 }] },
      statement,
      againstLastYear: {
        lastYear: { key: '2024-09-01', name: '2024–25' }, thisSpan: { from: '2025-09-01', to: '2026-08-31' }, lastSpan: { from: '2024-09-01', to: '2025-08-31' },
        revenue: { direction: 'in', categories: [last('From the teams', 19800), last('Fundraising', 1380), last('Grants', 2000), last('Sponsorship', 4250)], thisYear: 30410, lastYear: 27430, change: 2980 },
        expenses: { direction: 'out', categories: [last('Field & facilities', 17100), last('Insurance', 2950), last('Uniforms & equipment', 5200), last('Officials', 1150), last('Team support', 1400), last('Administration', 880)], thisYear: 29350, lastYear: 28680, change: 670 },
        net: { thisYear: 1060, lastYear: -1250, change: 2310 },
      },
      books: [
        { id: 'g', name: 'General ledger', kind: 'org', atStart: 11880, atEnd: 12940 },
        { id: 'r', name: 'Equipment reserve', kind: 'org', atStart: 3000, atEnd: 3000 },
        { id: 't', name: 'Harvest Classic 2025', kind: 'tournament', atStart: 1000, atEnd: 1000 },
      ],
      booksTotal: { atStart: 15880, atEnd: 16940 },
      teams: [
        { teamId: 'a', teamName: '10U A', billed: 2400, collected: 1950, owed: 450 },
        { teamId: 'b', teamName: '16U Girls', billed: 2400, collected: 1950, owed: 450 },
        { teamId: 'c', teamName: '12U Girls', billed: 2400, collected: 1950, owed: 450 },
        { teamId: 'd', teamName: '15U AAA', billed: 2400, collected: 2400, owed: 0 },
      ],
      teamsTotal: { billed: 9600, collected: 8250, owed: 1350 },
      carried: {
        nextYear: { key: '2026-09-01', name: '2026–27' }, closing: 16940,
        stillOpen: {
          installments: { count: 3, amount: 1350, overdue: 900, sent: 450, upcoming: 0 }, requests: { count: 1, amount: 125 }, pending: { count: 1, amount: 640 },
          installmentTeams: ['10U A', '16U Girls', '12U Girls'], requestTeams: ['9U A'], pendingPayees: ['Northfield Umpires’ Association'],
        },
      },
    };
    const built = clubReports$.clubYearEndFile(yearEnd);
    doc({
      id: 'admin-year-end-report',
      label: 'Club year-end report',
      screens: ['app/[orgSlug]/admin/accounting/page.tsx'],
      headings: built.columns.map((c) => c.label),
      render: (name, settings) => money$.downloadMoneyExport('pdf', {
        dataset: 'year-end-report', title: 'The year against its budget and against 2024–25',
        columns: built.columns, rows: built.rows, rowKinds: built.kinds, sections: built.sections, notes: built.notes,
        shape: { orientation: 'landscape' },
        orgLabel: 'riverdale-ridge', scopeLabel: '2025–26', teamName: ORG,
        masthead: { title: `${ORG} · Year-end report · 2025–26`, subtitle: 'Sep 1, 2025 to Aug 31, 2026 · Closed Oct 7, 2026 by Priya Nair', meta: 'Prepared Oct 7, 2026' },
        pdfSettings: settings, emptyMessage: 'There is nothing to report yet.',
      }),
    });
  }

  doc({
    id: 'coach-family-statements',
    label: 'Family dues statements',
    entry: 'downloadFamilyDuesStatements',
    screens: ['app/[orgSlug]/coaches/teams/[teamId]/accounting/dues/panel.tsx'],
    // ⚠ THIS DOCUMENT NUMBERS ITS PAGES PER FAMILY, BY DESIGN — a household gets "Page 1 of 1"
    // even in a print run of twelve. It is the one document whose footer must NOT name the
    // file's page count, and saying so here is what stops the gate from either crying wolf
    // every run or, worse, being taught to ignore a footer failure it should catch.
    pageTotals: 'section',
    render: (name, settings) => downloadFamilyDuesStatements(name, {
      families: statementFamilies(), teamName: TEAM, seasonLabel: SEASON,
      preparedLabel: 'Aug 23, 2026', settings,
    }),
    edgeCases: [
      // A family that owes nothing — the "nothing here yet" shape of a statement.
      ['paid-up', (name, settings) => downloadFamilyDuesStatements(name, {
        families: statementFamilies().filter((f) => f.paidUp).slice(0, 1),
        teamName: TEAM, seasonLabel: SEASON, preparedLabel: 'Aug 23, 2026', settings,
      })],
    ],
  });

  // The sponsor invoice (Coach Sponsor Invoice, mig 339): unpaid, part paid, paid in full (A1). No tax, ever (R2).
  const invoiceBase = {
    teamName: TEAM,
    fromLine: 'c/o Priya Nand, 112 Birch Crescent, Riverdale ON  K0A 2C0',
    number: '2026-003', issuedLabel: 'Oct 20, 2026', dueLabel: 'Nov 15, 2026',
    invoiced: '$750.00', paid: '$0.00', balance: '$750.00',
    billTo: {
      name: 'Halvorsen Plumbing & Heating Ltd.', attention: 'Dana Halvorsen, Accounts payable',
      address: '48 Mill Road\nRiverdale ON  K0A 1B0', email: 'ap@halvorsenplumbing.ca',
    },
    description: `Team sponsorship — ${SEASON}`, amount: '$750.00', payments: [],
    howToPay: { etransferEmail: 'treasurer@riverdaleridge.ca', chequeAddress: 'c/o Priya Nand, 112 Birch Crescent, Riverdale ON  K0A 2C0' },
    questionsTo: 'Priya Nand, team treasurer, at treasurer@riverdaleridge.ca',
  };
  doc({
    id: 'coach-sponsor-invoice',
    label: 'Sponsor invoice',
    entry: 'downloadSponsorInvoice',
    screens: ['app/[orgSlug]/coaches/teams/[teamId]/accounting/fundraisers/SponsorInvoiceWindow.tsx'],
    render: (name, settings) => downloadSponsorInvoice(name, { ...invoiceBase, settings }),
    edgeCases: [
      ['part-paid', (name, settings) => downloadSponsorInvoice(name, {
        ...invoiceBase, partPaid: true, paid: '$250.00', balance: '$500.00', revisedLabel: 'Oct 28, 2026',
        payments: [['Oct 30, 2026', 'Cheque', '$250.00']], settings,
      })],
      ['paid-in-full', (name, settings) => downloadSponsorInvoice(name, {
        ...invoiceBase, paidInFull: true, paidInFullLabel: 'Nov 4, 2026', paid: '$750.00', balance: '$0.00',
        payments: [['Oct 30, 2026', 'Cheque', '$250.00'], ['Nov 4, 2026', 'E-transfer', '$500.00']], settings,
      })],
    ],
  });

  /** Households, built by the PRODUCT's own assembler from player-shaped rows. */
  function statementFamilies() {
    const player = (over) => ({
      playerLastName: null, familyKey: null, guardianLastName: null,
      schedule: { totalAmount: 1450 }, installments: [], coverage: [],
      payments: [], credits: [], payouts: [],
      paidAmount: 0, outstanding: 0, totalCredits: 0, leftToSend: 0, creditApplied: 0, owedBack: 0,
      ...over,
    });
    return buildFamilyDuesStatements({
      todayISO: '2026-08-23',
      players: [
        player({
          playerId: 'isla', playerFirstName: 'Isla', playerLastName: 'Marchand',
          familyKey: 'fam-marchand', guardianLastName: 'Marchand',
          installments: [
            { id: 'i1', dueDate: '2026-06-01', amount: 500, paidAt: '2026-05-28T12:00:00Z', remainingAmount: 0 },
            { id: 'i2', dueDate: '2026-08-01', amount: 500, paidAt: null, remainingAmount: 300 },
            { id: 'i3', dueDate: '2026-10-01', amount: 450, paidAt: null, remainingAmount: 325, creditApplied: 125 },
          ],
          coverage: [
            { installmentId: 'i1', allocated: 500 },
            { installmentId: 'i2', allocated: 200 },
            { installmentId: 'i3', allocated: 0 },
          ],
          payments: [
            { amount: 500, receivedDate: '2026-05-28', method: 'etransfer', note: null },
            { amount: 200, receivedDate: '2026-08-10', method: 'cash', note: 'At practice' },
          ],
          credits: [{ amount: 125, creditDate: '2026-07-12', description: 'Bottle drive rebate' }],
          paidAmount: 700, outstanding: 750, totalCredits: 125, leftToSend: 625, creditApplied: 125,
        }),
        player({
          playerId: 'emmett', playerFirstName: 'Emmett', playerLastName: 'Marchand',
          familyKey: 'fam-marchand', guardianLastName: 'Marchand',
          installments: [
            { id: 'e1', dueDate: '2026-06-01', amount: 500, paidAt: '2026-05-28T12:00:00Z', remainingAmount: 0 },
            { id: 'e2', dueDate: '2026-08-01', amount: 500, paidAt: '2026-07-30T12:00:00Z', remainingAmount: 0 },
            { id: 'e3', dueDate: '2026-10-01', amount: 450, paidAt: null, remainingAmount: 450 },
          ],
          coverage: [
            { installmentId: 'e1', allocated: 500 },
            { installmentId: 'e2', allocated: 500 },
            { installmentId: 'e3', allocated: 0 },
          ],
          payments: [
            { amount: 500, receivedDate: '2026-05-28', method: 'etransfer', note: null },
            { amount: 500, receivedDate: '2026-07-30', method: 'etransfer', note: null },
          ],
          paidAmount: 1000, outstanding: 450, leftToSend: 450,
        }),
        player({
          playerId: 'maya', playerFirstName: 'Maya', playerLastName: 'Chen',
          familyKey: 'fam-chen', guardianLastName: 'Chen',
          installments: [
            { id: 'm1', dueDate: '2026-06-01', amount: 500, paidAt: '2026-05-28T12:00:00Z', remainingAmount: 0 },
            { id: 'm2', dueDate: '2026-08-01', amount: 500, paidAt: '2026-07-26T12:00:00Z', remainingAmount: 0 },
            { id: 'm3', dueDate: '2026-10-01', amount: 450, paidAt: '2026-08-15T12:00:00Z', remainingAmount: 0 },
          ],
          coverage: [
            { installmentId: 'm1', allocated: 500 },
            { installmentId: 'm2', allocated: 500 },
            { installmentId: 'm3', allocated: 450 },
          ],
          payments: [
            { amount: 500, receivedDate: '2026-05-28', method: 'etransfer', note: null },
            { amount: 500, receivedDate: '2026-07-26', method: 'etransfer', note: null },
            { amount: 450, receivedDate: '2026-08-15', method: 'etransfer', note: 'Paid ahead — thank you' },
          ],
          paidAmount: 1450, outstanding: 0, leftToSend: 0,
        }),
        player({
          playerId: 'olivia', playerFirstName: 'Olivia', playerLastName: 'Brière',
          familyKey: 'fam-briere', guardianLastName: 'Brière',
          installments: [
            { id: 'o1', dueDate: '2026-06-01', amount: 500, paidAt: '2026-05-30T12:00:00Z', remainingAmount: 0 },
            { id: 'o2', dueDate: '2026-08-01', amount: 500, paidAt: null, remainingAmount: 500 },
            { id: 'o3', dueDate: '2026-10-01', amount: 450, paidAt: null, remainingAmount: 450 },
          ],
          coverage: [
            { installmentId: 'o1', allocated: 500 },
            { installmentId: 'o2', allocated: 0 },
            { installmentId: 'o3', allocated: 0 },
          ],
          payments: [{ amount: 500, receivedDate: '2026-05-30', method: 'cheque', note: null }],
          paidAmount: 500, outstanding: 950, leftToSend: 950,
        }),
      ],
    });
  }

  /* ══ Working sheets and handouts ════════════════════════════════════════════════════ */

  // The grid TURNED to station columns (practices re-evaluation stage 5, P1): the block's stations
  // across, one row per round, the group(s) in each cell — the shape the caller assembles from the
  // screen's own re-key. `out` is empty on the carousel; the hand-arranged case below fills it.
  const STATION_NAMES = ['Tee work', 'Front toss', 'Live BP'];
  const ROTATION = {
    stationNames: STATION_NAMES,
    rounds: [
      { round: '1 (6:20 p.m.)', groups: [['Group A'], ['Group B'], ['Group C']], out: [] },
      { round: '2 (6:30 p.m.)', groups: [['Group B'], ['Group C'], ['Group A']], out: [] },
      { round: '3 (6:40 p.m.)', groups: [['Group C'], ['Group A'], ['Group B']], out: [] },
    ],
    notes: ['3 rounds of 10 min.',
      'Group C sees Live BP in round 2 while fresh — Chloe and Owen are working steal jumps against a live catcher.'],
    groups: [
      { name: 'Group A', players: 'Maya Chen, Liam Tremblay, Ava Okafor, Noah Nguyen, Emma MacLeod' },
      { name: 'Group B', players: 'Jack Sandhu, Olivia Brière, Ethan Kowalski, Sophie Lam, Lucas Fontaine' },
      { name: 'Group C', players: 'Chloe Desjardins, Owen Whitfield, Isla Marchand, Nathan Oyelaran' },
    ],
  };
  // Each station as a labelled block under the circuit's words (P8) — every field the modal has,
  // so the renderer's line-writer is exercised whole: a "Watch for" of its own, Setup · Equipment ·
  // Tonight · Rotation, and the points as a list. The third is the bare one-line station.
  const STATIONS = [
    { name: 'Tee work', runBy: 'Coach Dana', words: ['Watch for: Contact point out front — the tee is a mirror, not a target.'],
      facts: [['Setup', 'Two tees at the fence, one ball bucket each.'], ['Equipment', 'Tees (2), Bucket of game balls'],
        ['Tonight', 'Inside pitch only — move the tee in a ball’s width every five swings.']],
      points: ['Hands inside the ball', 'Finish high, both hands'] },
    { name: 'Front toss', runBy: 'Coach Priya',
      facts: [['Setup', 'L-screen at 15 ft, feeder kneeling.'], ['Equipment', 'L-screen, Softies'], ['Rotation', 'Feeder swaps every six swings.']],
      words: [], points: ['Two-strike approach: choke up, shorten, put it in play'] },
    { name: 'Live BP', runBy: '', words: [], facts: [], points: [] },
  ];
  const LONG_STATIONS = ['Close control', 'Footwork ladder', 'Finishing', 'Short-hop backhands',
    'Communication circle', 'Front toss', 'Tee work', 'Live BP'];
  const SQUAD = KIDS.slice(0, 12).map((k) => `${k[0]} ${k[1]}`).join(', ');
  const RUN_SHEET = {
    teamName: TEAM, dateLabel: 'Tue, Aug 25, 2026',
    // ⚠ The where-line arrives PRE-FORMATTED — the plan page formats the stored "17:45" through the
    // product's one clock formatter (stage 5, P2), and that fix is held where it lives, by the
    // vocabulary guard (`tests/unit/practice-vocabulary-guard.test.ts`), not by typing "17:45" here.
    whereLabel: '6:00 p.m. · Arrive 5:45 p.m. · Riverdale Park, Diamond 2',
    goal: 'Sharper two-strike at-bats; defensive communication loud enough to hear from the fence.',
    practiceTypes: ['Hitting', 'Baserunning'],
    equipment: ['Tees (4)', 'Bucket of game balls', 'Cones', 'Stopwatch'],
    blocks: [
      { time: '6:00 p.m.–6:10 p.m.', title: 'Dynamic warm-up & arm care', duration: '10 min', staff: 'Coach Dana', players: SQUAD,
        notes: 'Bands before anyone touches a ball. Throwing starts at 30 ft — anyone who pitched Sunday caps at 60 ft, no long toss.' },
      // A block that names nobody prints "Whole team" where it printed nothing (P5) — the caller's word.
      { time: '6:10 p.m.–6:20 p.m.', title: 'Throwing progression', duration: '10 min', staff: 'Coach Dana', players: 'Whole team', notes: '' },
      { time: '6:20 p.m.–6:50 p.m.', title: 'Hitting circuit — 3 stations', duration: '30 min', staff: 'All staff', players: '',
        notes: 'Rotate on the whistle, ten minutes a station. Tee: inside pitch only, contact point out front. Front toss: two-strike approach.',
        stations: STATIONS, rotation: ROTATION },
      { time: '6:50 p.m.–7:10 p.m.', title: 'First-to-third reads', duration: '20 min', staff: 'Coach Priya', players: SQUAD,
        notes: 'Live reads off front toss. Freeze on a line drive; on a ground ball read the outfielder’s angle, not the coach.' },
      { time: '7:10 p.m.–7:30 p.m.', title: 'Scrimmage innings', duration: '20 min', staff: 'All staff', players: SQUAD,
        notes: 'Situations: runner on 2nd, 1 out.' },
    ],
    focus: [
      { player: 'Maya Chen', focusAreas: 'Backhand pickups — glove out front, work through the ball; two-strike approach at the plate' },
      { player: 'Liam Tremblay', focusAreas: 'First-step quickness on steals; reading the pitcher’s front heel' },
      { player: 'Ava Okafor', focusAreas: 'Changeup command — same arm speed, don’t baby it' },
    ],
  };
  doc({
    id: 'coach-practice-run-sheet',
    label: 'Practice run sheet',
    entry: 'downloadPracticeSheet',
    // The plan page (live, and as a record) and the closed-season reader print the SAME document
    // through one builder (`lib/practice-sheet.ts`, stage 6) — two screens, one fixture.
    screens: [
      'app/[orgSlug]/coaches/teams/[teamId]/practice/[eventId]/page.tsx',
      'app/[orgSlug]/coaches/teams/[teamId]/history/development/practices/[eventId]/page.tsx',
    ],
    // The turned grid's headings are the coach's STATION names (P1) — read back as text, whole, on
    // the finished page. `columns: 'customer'` would be the honest label for coach-typed headings,
    // but this document never prints the drop notice (it turns sideways instead), so the fixed
    // default holds and R3 proves each heading is on the paper.
    headings: [...STATION_NAMES, 'Round'],
    render: (name, settings) => downloadPracticeSheet(name, { ...RUN_SHEET, settings }),
    edgeCases: [
      // A block taller than a page. This is the shape that printed ACROSS the footer (§99).
      ['oversize-block', (name, settings) => downloadPracticeSheet(name, {
        ...RUN_SHEET, settings,
        blocks: [
          RUN_SHEET.blocks[0],
          { time: '6:10 p.m.–7:40 p.m.', title: 'Everything block', duration: '90 min', staff: 'All staff', players: SQUAD,
            notes: 'Station coaches stay put and the groups move on the whistle; call the play out loud before every rep so the whole field hears it. '.repeat(26),
            stations: STATIONS, rotation: ROTATION },
          { time: '7:40 p.m.–7:45 p.m.', title: 'Huddle', duration: '5 min', staff: 'Coach Dana', players: SQUAD, notes: 'Two sentences per coach, max.' },
        ],
      })],
      // A rotation the coach started and has not finished — statements, not a grid.
      ['unfinished-rotation', (name, settings) => downloadPracticeSheet(name, {
        ...RUN_SHEET, settings,
        blocks: RUN_SHEET.blocks.map((b) => (b.rotation
          ? { ...b, rotation: { stationNames: [], rounds: [], notes: ['Add how often groups move to see the rotation.'], groups: ROTATION.groups } }
          : b)),
      }), { headings: [] }],
      // A HAND-ARRANGED grid (D14, printed at stage 5): two groups share a cell (the row grows), a
      // station has nobody one round (a dash), a group sits a round out — so the "Sitting out"
      // column appears, and its heading and a wrapped two-word heading ("Footwork ladder") are
      // read back whole. Six stations across at letter width is the fixture's own measured budget.
      ['hand-arranged', (name, settings) => downloadPracticeSheet(name, {
        ...RUN_SHEET, settings,
        blocks: RUN_SHEET.blocks.map((b) => (b.rotation
          ? { ...b, rotation: {
              ...ROTATION,
              stationNames: ['Close control', 'Footwork ladder', 'Finishing', 'Tee work', 'Front toss', 'Live BP'],
              rounds: [
                { round: '1 (6:20 p.m.)', groups: [['Group A'], ['Group B'], ['Group C'], ['Group D'], ['Group E'], ['Group F']], out: [] },
                // A THREE-high stack in a round with a round BELOW it: the row grows by two lines, and the
                // overlap rule's mutation (a frozen row) needs a cell underneath to collide with.
                { round: '2 (6:30 p.m.)', groups: [['Group F'], ['Group A'], ['Group B', 'Group C', 'Group D'], [], ['Group E'], []], out: [] },
                { round: '3 (6:40 p.m.)', groups: [['Group E'], ['Group F'], ['Group A', 'Group B'], [], ['Group C'], []], out: ['Group D'] },
              ],
              notes: ['3 rounds of 10 min.', 'Group B, Group C and Group D share Finishing in round 2.',
                'Group A and Group B share Finishing in round 3.', 'Tee work has nobody in rounds 2 and 3.',
                'Live BP has nobody in rounds 2 and 3.', 'Group D sits round 3 out.'],
            } }
          : b)),
      }), { headings: ['Close control', 'Footwork ladder', 'Finishing', 'Tee work', 'Front toss', 'Live BP', 'Sitting out', 'Round'] }],
      // Eight stations, one with a thirteen-letter word — more than the coach's own words can print
      // whole across the page at 7pt — so the grid turns on its SIDE (stations down the side, rounds
      // across) rather than shredding a word. (Five ordinary names still fit across, wrapped.)
      ['long-station-names', (name, settings) => downloadPracticeSheet(name, {
        ...RUN_SHEET, settings,
        blocks: RUN_SHEET.blocks.map((b) => (b.rotation
          ? { ...b, rotation: {
              ...ROTATION,
              stationNames: LONG_STATIONS,
              rounds: [1, 2, 3].map((n) => ({
                round: `${n} (6:${n * 10 + 10} p.m.)`,
                groups: LONG_STATIONS.map((_, i) => [`Group ${'ABCDEFGH'[(i + 9 - n) % 8]}`]),
                out: [],
              })),
            } }
          : b)),
      }), { headings: [...LONG_STATIONS, 'Station', 'Round 1', 'Round 2', 'Round 3'] }],
      // An assistant without the development grant: the focus section is ABSENT, not redacted.
      ['no-focus-grant', (name, settings) => downloadPracticeSheet(name, { ...RUN_SHEET, focus: [], settings })],
    ],
  });

  // The development HANDOUT (development lifecycle Phase 3, mockup screen 6): what the coach chose
  // for one conversation — goals, a recent observation, selected results with the attempts behind
  // them, a written next step — and the full dated log only as an appendix.
  const HANDOUT = {
    playerName: 'Maya Chen', playerNumber: '#7', teamName: TEAM, seasonLabel: SEASON,
    preparedLine: 'Prepared Sep 11, 2026',
    goals: [
      { focusArea: 'Throw with a settled base', success: 'A settled setup that repeats without a reminder during the partner drill.' },
    ],
    observations: [
      { date: 'Sep 8', text: 'Independently — set feet before throwing without a cue during partner work.' },
    ],
    results: [
      { test: '60-yd sprint', result: '8.05 seconds', date: 'Sep 8', note: 'Best of 3 attempts that day (8.12 · 8.05 · 8.2). Standing start on the same marked course.' },
    ],
    nextStep: 'Keep using the setup in partner practice.',
    nextReviewOn: 'Sep 22',
    log: null,
  };
  doc({
    id: 'coach-development-summary',
    label: 'Player development handout',
    entry: 'downloadDevelopmentSummary',
    screens: [
      // The component draws the page and reaches the renderers; the route file only mounts it.
      'components/coaches/DevelopmentHandoutPreview.tsx',
      'app/[orgSlug]/coaches/teams/[teamId]/roster/[playerId]/development/handout/page.tsx',
    ],
    render: (name, settings) => downloadDevelopmentSummary(name, { ...HANDOUT, settings }),
    edgeCases: [
      // The full dated log ticked — the appendix, one line per session per test, after the first page's numbers.
      ['with-log', (name, settings) => downloadDevelopmentSummary(name, {
        ...HANDOUT, settings,
        log: [
          { test: '60-yd sprint', lines: ['Aug 4 · best 8.4 of 3 (8.4 · 8.52 · 8.47)', 'Aug 18 · best 8.25 of 2 (8.31 · 8.25)', 'Aug 25 · best 8.1 of 3 (8.1 · 8.18 · 8.14)', 'Sep 8 · best 8.05 of 3 (8.12 · 8.05 · 8.2)'] },
          { test: 'Changeup speed', lines: ['Aug 25 · 0 of 3 in range (60 · 70 · 61)', 'Sep 8 · 2 of 3 in range (66 · 70 · 64)'] },
        ],
      })],
      // A coach without Internal notes: results only — the handout says nothing about goals or observations.
      ['results-only', (name, settings) => downloadDevelopmentSummary(name, {
        ...HANDOUT, settings, goals: [], observations: [], nextStep: null, nextReviewOn: null,
      })],
      // A player with nothing chosen yet — the shape a brand-new roster prints.
      ['nothing-recorded', (name, settings) => downloadDevelopmentSummary(name, {
        playerName: 'Declan O’Shaughnessy', playerNumber: '#22', teamName: TEAM, seasonLabel: SEASON,
        preparedLine: 'Prepared Sep 11, 2026',
        goals: [], observations: [], results: [], nextStep: null, nextReviewOn: null, log: null, settings,
      })],
    ],
  });

  const LINEUP_POS = [
    ['P', 'P', 'C', '', 'RF', 'RF', 'Bench'], ['C', 'C', 'P', 'P', '', 'Bench', 'RF'],
    ['SS', 'SS', 'SS', '2B', '2B', '', 'SS'], ['1B', '1B', '', '1B', 'Bench', 'C', 'C'],
    ['2B', '2B', 'LF', 'SS', 'SS', '2B', ''], ['3B', '', '3B', '3B', 'C', 'P', 'P'],
    ['LF', 'LF', 'Bench', 'CF', 'CF', 'LF', 'LF'], ['CF', 'CF', 'CF', 'Bench', 'LF', 'CF', 'CF'],
    ['RF', 'Bench', 'RF', 'RF', '3B', '3B', '3B'], ['Bench', 'RF', '2B', 'LF', '1B', '1B', ''],
    ['', '3B', '1B', 'C', 'P', 'SS', '2B'], ['Bench', 'Bench', 'Bench', 'Bench', '', '', '1B'],
  ];
  // The shape the lineup screen sends since 2026-09-19: the jersey number in its own field, the
  // name without it (the poster prints Order · No. · Player; the card composes '#12 Name').
  const batter = (i, innings) => ({
    battingOrder: String(i + 1), number: String(i + 2), name: full(i), isSub: false,
    inningPositions: Object.fromEntries(LINEUP_POS[i].slice(0, innings).map((p, n) => [String(n + 1), p])),
  });
  const lineupBase = () => ({
    teamName: TEAM, homeAway: 'home', dateLabel: 'Sat, Aug 29, 2026 · 10:00 a.m.',
    eventName: 'Riverdale Summer Classic', opponent: 'Harborview Herons',
    inningCount: 7, legend: buildPositionLegend(POS),
  });
  doc({
    id: 'coach-lineup-poster',
    label: 'Lineup poster',
    // A single sheet somebody holds — it carries a footer but numbers no pages.
    pageTotals: 'none',
    entry: 'downloadLineupPoster',
    screens: ['app/[orgSlug]/coaches/teams/[teamId]/lineups/[eventId]/page.tsx'],
    render: (name, settings) => downloadLineupPoster(name, {
      ...lineupBase(), settings, includeNotes: true,
      players: LINEUP_POS.map((_, i) => batter(i, 7)),
      notes: 'Herons bunt early with runners on. Their #4 pulls everything — shade the left side.',
    }),
    edgeCases: [
      // The case that failed worst: nine players, twelve innings, and club names long enough
      // that the headline has to shrink rather than be cut.
      ['nine-long-names', (name, settings) => downloadLineupPoster(name, {
        ...lineupBase(), settings, includeNotes: false, inningCount: 12,
        teamName: 'Riverdale Ridge Thunderbirds U13 AA Select',
        opponent: 'Harborview Herons Athletic Association',
        players: LINEUP_POS.slice(0, 9).map((_, i) => batter(i, 12)),
      })],
      // No opponent at all — an unscheduled game or a practice.
      ['no-opponent', (name, settings) => downloadLineupPoster(name, {
        ...lineupBase(), settings, includeNotes: false, opponent: null,
        players: LINEUP_POS.slice(0, 9).map((_, i) => batter(i, 7)),
      })],
      // The clipboard sheet (owner D1/D2, 2026-09-19): the same document turned. Twelve
      // players, seven innings, notes on — the ordinary case, and the one the screen defaults to.
      ['portrait', (name, settings) => downloadLineupPoster(name, {
        ...lineupBase(), settings, includeNotes: true, orientation: 'portrait',
        players: LINEUP_POS.map((_, i) => batter(i, 7)),
        notes: 'Herons bunt early with runners on. Their #4 pulls everything — shade the left side.',
      })],
      // Portrait at its tightest: twelve innings on the narrow page (~10mm cells) with a long
      // matchup — the case that decides whether portrait can be offered without a caveat.
      ['portrait-twelve-innings', (name, settings) => downloadLineupPoster(name, {
        ...lineupBase(), settings, includeNotes: false, orientation: 'portrait', inningCount: 12,
        teamName: 'Riverdale Ridge Thunderbirds U13 AA Select',
        opponent: 'Harborview Herons Athletic Association',
        players: LINEUP_POS.slice(0, 9).map((_, i) => batter(i, 12)),
      })],
      // 9-player ball, away: nine in the order and two subs below the rule, '@' in the headline.
      ['nine-player-subs-away', (name, settings) => downloadLineupPoster(name, {
        ...lineupBase(), settings, includeNotes: false, homeAway: 'away',
        players: [
          ...LINEUP_POS.slice(0, 9).map((_, i) => batter(i, 7)),
          { battingOrder: '', number: '14', name: 'Ruby Ferreira', isSub: true, inningPositions: { '4': 'RF', '5': 'RF' } },
          { battingOrder: '', number: '15', name: 'Marcus Ng', isSub: true, inningPositions: {} },
        ],
      })],
    ],
  });

  doc({
    id: 'coach-batting-card',
    label: 'Batting order card',
    // A single sheet somebody holds — it carries a footer but numbers no pages.
    pageTotals: 'none',
    entry: 'downloadBattingOrderCard',
    screens: ['app/[orgSlug]/coaches/teams/[teamId]/lineups/[eventId]/page.tsx'],
    render: (name, settings) => downloadBattingOrderCard(name, {
      ...lineupBase(), settings,
      players: [
        ...LINEUP_POS.map((_, i) => batter(i, 7)),
        { battingOrder: '', number: '14', name: 'Ruby Ferreira', isSub: true, inningPositions: {} },
        { battingOrder: '', number: '15', name: 'Marcus Ng', isSub: true, inningPositions: {} },
      ],
    }),
    edgeCases: [
      ['nine-long-names', (name, settings) => downloadBattingOrderCard(name, {
        ...lineupBase(), settings,
        teamName: 'Riverdale Ridge Thunderbirds U13 AA Select',
        opponent: 'Harborview Herons Athletic Association',
        players: LINEUP_POS.slice(0, 9).map((_, i) => batter(i, 7)),
      })],
    ],
  });

  /* ══ The club's family file (Club Tier Stage 5a, P5) ═════════════════════════════════════
   *  One family's administrative file: page one says what it holds (the ONE section list) and what it
   *  does not; then each section in full. The fixture is the test club's Reyes household; the edge
   *  case is a family with three seasons of payments, credits of every kind and a merge — the file's
   *  longest honest shape, which must page under its own continuation band. */
  const { FAMILY_FILE_SECTIONS, familyFileStatement } = await import('../lib/family-file.ts');
  const familyFile = (extra = 0) => ({
    organization: ORG, exportedAt: '2026-10-16T18:14:00Z', exportedBy: 'Fixture Owner', family: 'Alex Reyes',
    ...familyFileStatement(),
    sections: {
      contact: {
        name: 'Alex Reyes', phone: '555-0100',
        addresses: [
          { email: 'alex.reyes@example.com', current: true, firstSeen: '2026-05-02T12:00:00Z', lastSeen: '2026-10-01T12:00:00Z' },
          { email: 'a.reyes@oldmail.example', current: false, firstSeen: '2024-04-11T12:00:00Z', lastSeen: '2025-09-30T12:00:00Z' },
        ],
        clubEmail: 'on', optOuts: [], otherGuardians: ['Sam Reyes'],
      },
      children: [
        { name: 'Morgan Reyes', birthDate: '2013-06-14', registrations: [{ kind: 'rep', where: TEAM, season: '2026 Season', status: 'active', since: '2026-04-20T12:00:00Z', medicalNotes: 'Peanut allergy — EpiPen in the bag', emergencyContact: 'Sam Reyes · 555-0101', notes: [{ label: 'Staff note', text: 'Carpools with the Okafors.' }] }] },
        { name: 'Riley Reyes', birthDate: '2015-02-03', registrations: [{ kind: 'rep', where: TEAM, season: '2026 Season', status: 'active', since: '2026-04-20T12:00:00Z', medicalNotes: null, emergencyContact: 'Sam Reyes · 555-0101', notes: [] }] },
        { name: 'Milan Reyes', birthDate: '2018-09-21', registrations: [{ kind: 'league', where: 'U11', season: 'Summer 2026', status: 'approved', since: '2026-05-01T12:00:00Z', medicalNotes: null, emergencyContact: null, notes: [{ label: 'Notes from the family', text: 'First season.' }] }] },
      ],
      tryouts: [{ child: 'Riley Reyes', where: TEAM, season: '2026 Season', submittedAt: '2026-03-14T12:00:00Z', status: 'accepted',
        consent: { dataCollection: true, emailComms: true, eligibility: true, at: '2026-03-14T12:00:00Z', connection: '203.0.113.24' }, notes: [] }],
      money: {
        dues: [
          { child: 'Morgan Reyes', season: '2026 Season', where: TEAM, dues: 450, fundraising: 0, otherCredits: 0, paid: 450, handedBack: 0, balance: 0 },
          { child: 'Riley Reyes', season: '2026 Season', where: TEAM, dues: 450, fundraising: 40, otherCredits: 0, paid: 350, handedBack: 0, balance: 60 },
        ],
        payments: Array.from({ length: 5 + extra * 12 }, (_, i) => ({ child: i % 2 ? 'Riley Reyes' : 'Morgan Reyes', date: `2026-0${(i % 6) + 4}-1${i % 9}`, amount: 150 - (i % 3) * 50, method: ['etransfer', 'cheque', 'cash'][i % 3] })),
        credits: [{ child: 'Riley Reyes', date: '2026-06-01', kind: 'fundraiser', amount: 40, description: 'Bottle drive' }],
        reminders: [{ child: 'Riley Reyes', installment: 3, dueDate: '2026-10-07', sentAt: '2026-10-03T13:00:00Z' }],
        leagueFees: [{ child: 'Milan Reyes', season: 'Summer 2026', fee: 120, paid: true }],
        handoffs: [{ child: 'Riley Reyes', sentAt: '2026-10-19T14:00:00Z', amount: 100, receivedDate: '2026-10-18', method: 'cheque', to: ['Pat Moreau'], by: 'Fixture Owner', outcome: 'recorded', answeredBy: 'Pat Moreau', answeredAt: '2026-10-19T18:00:00Z', recordedAmount: 100 }],
      },
      forms: {
        documents: [{ child: 'Morgan Reyes', type: 'Medical form', fileName: 'medical-morgan.pdf', receivedAt: '2026-04-22T12:00:00Z' }],
        waivers: [{ child: 'Milan Reyes', season: 'Summer 2026', acceptedAt: '2026-05-01T12:00:00Z' }],
        consents: [{ email: 'alex.reyes@example.com', basis: 'league_registration', scope: 'club_email', startedAt: '2026-05-01T12:00:00Z', withdrawnAt: null }],
      },
      messages: [{ at: '2026-10-14T15:00:00Z', by: 'Fixture Owner' }],
      notes: [{ at: '2026-10-18T15:00:00Z', by: 'Fixture Owner', editedAt: null, text: 'Paying Riley’s last installment in two parts; the second cheque is promised for November 1.' }],
      merges: extra ? [{ at: '2026-09-02T12:00:00Z', record: 'A. Reyes (a.reyes@oldmail.example)' }] : [],
    },
  });
  doc({
    id: 'families-family-file',
    label: 'Family file',
    entry: 'downloadFamilyFile',
    // A family is a record over the Families list since Club Tier Stage 5b: the window draws the file; the tab and its page
    // host the window.
    screens: [
      'components/admin/kit/club/families/FamilyRecordWindow.tsx',
      'components/admin/kit/club/families/FamiliesBook.tsx',
      'app/[orgSlug]/admin/families/page.tsx',
    ],
    // Not a table: its "headings" are the sections, each on the paper in full.
    headings: FAMILY_FILE_SECTIONS.map((s) => s.title),
    render: (name, settings) => pdf.downloadFamilyFile(name, { file: familyFile(), settings }),
    edgeCases: [
      ['long-family', (name, settings) => pdf.downloadFamilyFile(name, { file: familyFile(4), settings })],
    ],
  });

  /* ══ The printable rules (Public tournament pages Stage 10) ═══════════════════════════════
   *  A visitor's copy of the public Rules page. WHAT prints comes from the product's own shape
   *  (`shapePublicRules` — narrowing, the G2 numbers, the "U13 only" labels, a held-back division's
   *  section left out); the code is the product's own (`rulesQrDataUrl`). The looks are the admin
   *  ladder's colour and crest, plus the two the drawing named: a pale colour (headings fall to ink)
   *  and the free look (near-black, no logo). */
  const rulesPdf$ = await import('../lib/export/rules-pdf.ts');
  const { shapePublicRules } = await import('../lib/public-rules-shape.ts');
  const { rulesQrDataUrl } = await import('../lib/export/rules-qr.ts');
  const { CLUB_NEAR_BLACK } = await import('../lib/club-colour-roles.ts');
  const RULES_URL = 'https://www.fieldlogichq.ca/riverdale-minor-ball/riverdale-summer-classic-2026/rules';
  const rulesQr = await rulesQrDataUrl(`${RULES_URL}?view=all`);
  const DIVS = [['d9', 'U9', 'published'], ['d11', 'U11', 'published'], ['d13', 'U13', 'published'], ['d15', 'U15', 'held']]
    .map(([id, name, vis], order) => ({ id, tournamentId: 't', name, minAge: null, maxAge: null, order, scheduleVisibility: vis === 'held' ? 'draft' : 'published' }));
  const RULE_BOOK = [
    ['General', 'BookOpen', null, [
      'All games are played under Baseball Ontario rules except where these tournament rules say otherwise.',
      'Each team must present a printed, signed roster to the tournament office before its first game. Rosters are frozen at the first pitch of that game.',
      'Coaches are responsible for the conduct of their players, staff and spectators.\nA team asked to leave the park forfeits its remaining games.',
    ]],
    ['Game length', 'Shield', null, [
      'Pool games are six innings or 1 hour 45 minutes, whichever comes first. No new inning starts after 1 hour 35 minutes.',
      'The mercy rule is 15 runs after three innings, 10 after four, and 8 after five.',
      'Playoff games are played to completion; extra innings begin with a runner on second base.',
    ]],
    ['Pitching limits', 'AlertCircle', ['d13'], [
      'Pitch counts are recorded by the home team and confirmed with the opposing coach after each half inning.',
      'A pitcher who throws 66 or more pitches in a day needs four calendar days of rest.',
      'A pitcher removed from the mound may not return to pitch in the same game.',
    ]],
    ['U15 tiebreakers', 'Info', ['d15'], ['A held-back division’s section: never printed while U15’s schedule is unpublished.']],
    ['Weather and lightning', 'AlertCircle', null, [
      'Play stops at the first sign of lightning and resumes 30 minutes after the last strike.',
      'A game called after four complete innings (three and a half with the home team ahead) is official.',
      'Games not official when called resume from the point of stoppage.',
      'The tournament director decides all rescheduling. Updates are posted on the News & Announcements page and sent to every coach.',
    ]],
    ['Equipment', 'CheckCircle', null, [
      'Bats must carry the USA Baseball stamp or a BBCOR certification for U15.',
      'Catchers must wear a full set of approved gear, including a throat guard, in games and while warming up pitchers.',
    ]],
    ['Protests and appeals', 'HelpCircle', ['d11', 'd13'], [
      'Protests on the interpretation of a rule must be made before the next pitch and are decided by the tournament director on site.',
      'Judgement calls cannot be protested.',
    ]],
  ];
  const ruleSections = (book) => book.map(([title, icon, divisionIds, items], order) => ({
    id: `r${order}`, tournamentId: 't', title, icon, order, divisionIds,
    items: items.map((content, n) => ({ id: `r${order}i${n}`, ruleId: `r${order}`, content, order: n })),
  }));
  const RULE_LINKS = [
    { id: 'x1', tournamentId: 't', label: 'Baseball Ontario rulebook 2026', url: 'https://ballprovince.ca/rulebook-2026', order: 0 },
    { id: 'x2', tournamentId: 't', label: 'Field map and parking', url: 'https://example.supabase.co/storage/v1/object/public/resources/o/t/field-map.pdf', order: 1 },
  ];
  /** One document's options, the way the route hands them over (it marks a file by our storage address). */
  const rulesOpts = (settings, { book = RULE_BOOK, links = RULE_LINKS, prefName = null, eventName = TOURNAMENT, hostedBy = ORG } = {}) => {
    const shape = shapePublicRules({ rules: ruleSections(book), resources: links, allDivisions: DIVS, prefName, view: null });
    return {
      eventName, dates: 'Jul 10–12, 2026', hostedBy, narrowedTo: shape.narrowedTo?.name ?? null,
      sections: shape.sections,
      resources: shape.resources.map((r) => ({ ...r, isFile: /\/storage\/v1\/object\/public\//.test(r.url) })),
      stampedAt: '2026-07-08T19:12:00Z', liveAddress: RULES_URL.replace(/^https:\/\//, ''), qrDataUrl: rulesQr, settings,
    };
  };
  const titlesOf = (book, keep = () => true) => book.filter(([t, , d]) => keep(t, d) && !(d ?? []).includes('d15')).map(([t]) => t);
  // The long book: twelve sections of ten points, so a section splits, "12.10" sets the number column, and later pages
  // carry the continuation band.
  const LONG_BOOK = Array.from({ length: 12 }, (_, s) => [
    `${['Field', 'Batting', 'Base running', 'Substitution', 'Umpires', 'Scorekeeping'][s % 6]} rules, part ${Math.floor(s / 6) + 1}`,
    ['Shield', 'BookOpen', 'AlertCircle', 'CheckCircle', 'Info', 'HelpCircle'][s % 6],
    s === 7 ? ['d13'] : null,
    Array.from({ length: 10 }, (_, p) => (p % 3 === 2
      ? 'A longer point that a tournament director really writes: when the posted start time passes and a team has fewer than nine players, the game is a forfeit, the score recorded as 7–0, and the tournament office is told before the next scheduled game on that diamond.'
      : `Point ${p + 1} of section ${s + 1}, a line of ordinary rule text.`)),
  ]);
  doc({
    id: 'public-tournament-rules',
    label: 'Printable tournament rules',
    entry: 'downloadRulesPdf',
    // The file is served at the Rules page's own address; the page and its admin preview are where its download shows.
    screens: [
      'app/[orgSlug]/[tournamentSlug]/rules/pdf/route.ts',
      'app/[orgSlug]/[tournamentSlug]/rules/page.tsx',
      'components/public/PublicRules.tsx',
      'components/public/PublicRuleSections.tsx',
      'app/[orgSlug]/admin/tournaments/preview/[tournamentSlug]/[section]/page.tsx',
    ],
    // Not a table: its "headings" are the sections the visitor's page shows, and the downloads.
    headings: [...titlesOf(RULE_BOOK), rulesPdf$.RULES_DOWNLOADS_HEADING],
    render: (name, settings) => rulesPdf$.downloadRulesPdf(name, rulesOpts(settings)),
    edgeCases: [
      ['long-name', (name, settings) => rulesPdf$.downloadRulesPdf(name, rulesOpts(settings, {
        eventName: 'Riverdale Ridge Baseball Association Summer Invitational Classic 2026 presented by Harborview Sports Supply',
      }))],
      ['long-book', (name, settings) => rulesPdf$.downloadRulesPdf(name, rulesOpts(settings, { book: LONG_BOOK })),
        { headings: [...titlesOf(LONG_BOOK), rulesPdf$.RULES_DOWNLOADS_HEADING] }],
      ['pale-colour', (name, settings) => rulesPdf$.downloadRulesPdf(name, rulesOpts({ ...settings, accentColor: '#F2C230' }))],
      ['free-look', (name, settings) => rulesPdf$.downloadRulesPdf(name, rulesOpts(settings, { hostedBy: null })),
        { settingsOverride: { ...DEFAULT_PDF_SETTINGS, accentColor: CLUB_NEAR_BLACK } }],
      ['narrowed-u11', (name, settings) => rulesPdf$.downloadRulesPdf(name, rulesOpts(settings, { prefName: 'U11' })),
        { headings: [...titlesOf(RULE_BOOK, (_t, d) => !d || d.includes('d11')), rulesPdf$.RULES_DOWNLOADS_HEADING] }],
      ['files-only', (name, settings) => rulesPdf$.downloadRulesPdf(name, rulesOpts(settings, { links: [RULE_LINKS[1], { ...RULE_LINKS[1], id: 'x3', label: 'Team check-in form', order: 2 }] }))],
      ['single-section', (name, settings) => rulesPdf$.downloadRulesPdf(name, rulesOpts(settings, { book: [RULE_BOOK[1]], links: [] })),
        { headings: [RULE_BOOK[1][0]] }],
    ],
  });

  return {
    documents: docs,
    /**
     * The identity states each document is rendered in. Not decoration: the header lays text
     * out AROUND the crest, so a branded document has a different geometry from a plain one,
     * and half this product's paper is printed by a club that uploaded a logo.
     */
    looks: {
      admin: [['plain', ADMIN_PLAIN], ['branded', ADMIN_BRANDED], ['wide-crest', ADMIN_WIDE_CREST]],
      coach: [['plain', COACH_PLAIN], ['branded', COACH_BRANDED]],
    },
  };
}

/**
 * Screens that CAN reach a renderer but deliberately produce no PDF — so the import-graph
 * discovery finds them and would otherwise demand a fixture for a document that does not exist.
 *
 * ⚠ EVERY ENTRY IS VERIFIED, NOT TRUSTED. The checker reads each file's own `formats={[...]}`
 * and fails if one gains a `'pdf'` row. That is what makes this a declaration rather than a
 * place to hide a document — a screen that starts printing has to be fixtured before it ships.
 */
export const NO_PDF_SCREENS = [
  /* ⚰ The budget panel LEFT this list on 2026-09-02 (owner Q8a): the plan gained a PDF — always
     the statement shape — and its exhibit is `coach-budget-plan` above. */
  {
    file: 'app/[orgSlug]/coaches/teams/[teamId]/accounting/expenses/panel.tsx',
    reason: 'Payables (and its Transactions + Scheduled datasets) export as xlsx/csv only.',
  },
  {
    file: 'app/[orgSlug]/coaches/teams/[teamId]/accounting/club/panel.tsx',
    reason: 'The club allocations and payment-request datasets export as xlsx/csv only.',
  },
  {
    file: 'app/[orgSlug]/coaches/teams/[teamId]/accounting/fundraisers/panel.tsx',
    reason: 'Fundraisers and sponsorships export as xlsx/csv only — eleven columns for a pivot table.',
  },
  {
    file: 'app/[orgSlug]/admin/accounting/budget/page.tsx',
    reason: 'The club\'s plan exports as xlsx/csv only — a dataset in the coach\'s Budget shape (Club Tier 3b); the club\'s documents are Budget vs. Actual and the board report.',
  },
  {
    file: 'app/[orgSlug]/admin/permits/page.tsx',
    reason: 'The Permits list exports as xlsx only (Club Tier 10a; its own place since 13c); it reaches the renderers only through clubWorkbookBrand, the club workbook\'s letterhead, which lives beside the schedule\'s exporter (11a part B).',
  },
  {
    file: 'app/[orgSlug]/admin/permits/venues/page.tsx',
    reason: 'The Venues tab (Organization\'s Venue library until Club seats Stage 1) opens a permit\'s window from a venue\'s Permits section (Club Tier 10a); a permit\'s use workbook is xlsx only, so the page reaches the renderers only through clubWorkbookBrand (11a part B).',
  },
  {
    file: 'components/admin/kit/club/PermitWindows.tsx',
    reason: 'A permit\'s use workbook is xlsx only (Club Tier 10a); it reaches the renderers only through clubWorkbookBrand, the club workbook\'s letterhead, which lives beside the schedule\'s exporter (11a part B).',
  },
  {
    file: 'components/admin/kit/club/league/time/PracticeTimeWindow.tsx',
    reason: 'House league\'s Practice time offers no export at all; it reaches the renderers only through the field picker it borrows from the permit windows (Club schedules Stage 2E part 1), whose own entry is above.',
  },
  {
    file: 'components/admin/kit/club/league/time/OwnTimeLevel.tsx',
    reason: 'A season\'s own-time form (Scheduling end to end Stage 6) offers no export; it reaches the renderers only through the field picker it borrows from the permit windows, whose own entry is above.',
  },
  {
    file: 'components/admin/kit/club/league/time/HouseLeagueTimeWindow.tsx',
    reason: 'House league\'s time offers no export; it reaches the renderers only through its own-time form (Stage 6), whose entry is above.',
  },
  {
    file: 'app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx',
    reason: 'The season\'s schedule exports as a spreadsheet only; it reaches the renderers only through the permit window it opens from "See the permit" (House League 9d-2a step 7), whose own entry is above.',
  },
  /* ⚰ The shared-payee report page (Club Tier 3b) retired in Stage 3c with its Export: the report is the payee
     window's body now, and is read there (Ask 7). */
];

/**
 * Shared plumbing the discovery legitimately reaches, which is not a screen and prints nothing
 * on its own. Safe to declare without verification: any SCREEN that uses one of these is
 * discovered separately and must still be claimed.
 */
export const PLUMBING_SCREENS = [
  {
    file: 'components/admin/kit/club/money/ClubMoneyExport.tsx',
    reason: 'The club\'s money export button and runner (Club Tier 3b). It dispatches whatever formats its CALLER offers; it owns no document of its own.',
  },
  {
    file: 'components/coaches/MoneyExportButton.tsx',
    reason: 'The shared coach money export dialog. It dispatches whatever formats its CALLER offers; it owns no document of its own.',
  },
];

/** Documents printed on team paper — everything a coach hands out. The rest is admin paper. */
export const COACH_DOCUMENTS = new Set([
  'coach-player-dues', 'coach-budget-vs-actual', 'coach-budget-plan', 'coach-family-statements', 'coach-sponsor-invoice',
  'coach-roster-wall', 'coach-roster-contacts', 'coach-practice-run-sheet',
  'coach-development-summary', 'coach-lineup-poster', 'coach-batting-card',
  'tryout-check-in', 'tryout-report-full-detail', 'tryout-board-summary',
]);
