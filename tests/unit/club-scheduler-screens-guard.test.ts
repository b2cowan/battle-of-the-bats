/**
 * CLUB TIER STAGE 11a PART B — THE SCHEDULER'S SCREENS, held in place (ruled 2026-10-11; hub K4MPu4ni53Ct7yrDcmWJd9 →
 * Mockups → Stages 10 + 11, specimens 4–15; plan `CLUB_PERMITS_AND_SCHEDULER_PLAN.md` §7). What the screens were built to
 * do, and must not drift back from:
 *
 *   1. THE SCHEDULES ROW sits under Calendar for an owner or admin on a plan with the scheduler and rep teams to hand time
 *      to — absent everywhere else (a coach, a canceled club, a tournament-only club), never a row that dead-ends.
 *   2. THE PHONE READS, THE DESK CHANGES (P11-10): New schedule, the drag, the slot window's changes, Tools' changes and
 *      Finalize are absent at phone width.
 *   3. EVERY HAND CHANGE ENDS IN THE UNDO NOTICE (specimen 7), and Undo puts each slot back exactly (the route's `undo`).
 *   4. WHO-GETS-WHAT IS NEW ALLOCATION'S FORM TABLE (Ask 18) — the shared part, never a second table.
 *   5. THE GENERATOR'S LOOK, OUR OWN CODE: nothing imports from the tournament generator's files.
 *   6. WHOSE TIME IT IS (pass ask 10, Session B — it replaced P11-03 on the coach's schedule): the strip "{team}’s time from
 *      the club" and the rows' "From the club"; the schedule's name stays on the club's own calendar.
 *   7. THE DOORS INTO A SCHEDULE are gated like the page: the calendar's From row, a permit's "Hand out this time".
 *   8. THE CLUB'S TIME IS THE CLUB'S: the coach's sheet ends in its own doors (Session B: a home game, Cancel, pass on) and
 *      the club's sentence — no Delete.
 *   9. A SEND TELLS THE CLUB'S COACHES ONLY (owner 2026-10-12, walk §300 W7: "this is between clubs and their coaches";
 *      amends Ask 7): no send reads the venue's bookings contact, and the Send window has no row for it. The venue keeps
 *      the contact on its window (Venue library); a club hands a venue the schedule through Export.
 *  10. NEW SCHEDULE, ROUND TWO (Stage 11c, ratified 2026-10-12 — hub → Stage 11c; design log "NEW SCHEDULE, ROUND TWO"):
 *      no Teams at once in The time; Each team's time beside Split the time; prime time whole in Who, and how much, with
 *      no Keep / Rotate; rules as sentences with ONE Add a rule; Remove this rule in ink (RecordAction, /design D2); a
 *      shared slot's chip stacks its names and carries no "Shared" mark (D4); the page never says its time zone (D1).
 *  12. COPYING IS HOW THE WINDOW OPENS (owner 2026-10-13, decision sheet https://claude.ai/artifact/1eReDtSsJLkLNAunzRredf,
 *      Asks 1–2 + /design D1–D5): once the club has a schedule, New schedule opens on its schedules as rows (dates ·
 *      venues), an "or", Cancel and the lime Start blank (Start from the permit, from a permit's page); never in
 *      Settings…; step 1 has no Copy field and its line names what it was copied from. No Back to the list (Ask 2).
 */
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';
import { kitSchedulesLink } from '../../lib/admin-kit-nav.ts';
import { SCHEDULE_COACH_WORDS, SCHEDULE_SCREEN_WORDS } from '../../lib/club-schedule-words.ts';
import { scheduleOutsideWords } from '../../lib/club-schedule-overview.ts';
import { CLUB_TIME_WORDS } from '../../lib/club-time-coach-words.ts';

const LIST = 'app/[orgSlug]/admin/schedules/page.tsx';
const PAGE = 'app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx';
const KIT = 'components/admin/kit/club/schedules';
const NEW = `${KIT}/NewScheduleWindow.tsx`;
const GRID = `${KIT}/ScheduleGrid.tsx`;
const EDIT_ROUTE = 'app/api/admin/schedules/[scheduleId]/route.ts';
const RAIL = 'components/admin/kit/AdminKitRail.tsx';
const BAR = 'components/admin/kit/AdminKitBottomNav.tsx';
const CAL_VIEWS = 'components/admin/kit/club/ClubCalendarViews.tsx';
const CAL_READ = 'lib/club-calendar.ts';
const PERMIT = 'components/admin/kit/club/PermitWindows.tsx';
const SHEET = 'components/coaches/ScheduleEventSheet.tsx';
const SLOT_PARTS = 'components/coaches/ClubSlotParts.tsx';

const filesUnder = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? filesUnder(path.join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(dir, e.name)] : []);

describe('1 · the Schedules row is there only where time can be handed out', () => {
  const link = (over: Partial<Parameters<typeof kitSchedulesLink>[0]> = {}) =>
    kitSchedulesLink({ base: '/riverdale/admin', canUse: () => true, isCanceled: false, role: 'admin', planId: 'club', ...over });
  it('an owner or admin on the plan, with rep teams: "Schedules" → /schedules', () => {
    assert.equal(link()?.href, '/riverdale/admin/schedules');
    assert.equal(link({ role: 'owner' })?.label, 'Schedules');
  });
  it('absent for a coach or a member, a canceled club, a plan without the scheduler, a club with no rep teams', () => {
    assert.equal(link({ role: 'coach' }), null);
    assert.equal(link({ role: 'staff' }), null, 'staff without the Fields and permits switch (Club seats Stage 3, ruling 13)');
    assert.equal(link({ role: 'official' }), null);
    assert.equal(link({ isCanceled: true }), null);
    assert.equal(link({ planId: 'tournament_plus' }), null);
    assert.equal(link({ planId: null }), null);
    assert.equal(link({ canUse: () => false }), null);
  });
  it('⚖ Stage 11b: a League Plus club with house league and no rep teams has Schedules (the club gives house league its time there); a league admin never does', () => {
    // Changed 2026-10-27 (11b): the row asked only rep teams, so a League Plus club had no door. House league is now a
    // holder, so either program opens it — and only for the owner or an admin (`canOpenClubSchedules`).
    const onlyHouseLeague = (c: string) => c === 'module_house_league';
    assert.equal(link({ planId: 'league', canUse: onlyHouseLeague as never })?.href, '/riverdale/admin/schedules');
    assert.equal(link({ planId: 'league', canUse: onlyHouseLeague as never, role: 'league_admin' }), null);
    assert.equal(link({ planId: 'league', canUse: ((c: string) => c === 'module_families') as never }), null);
  });
  // ⚖ Club seats Stage 1 (asks 1, 2 and 11, owner 2026-12-18): Calendar, Schedules and Permits & venues are Where & when's
  // places — the first group of the one list of places, in that order — so the rail draws them with every other place: never
  // on a tournament-only rail (no places there) and never inside a tournament (the groups never show there, owner 2026-10-20).
  it('the rail and the phone’s More sheet carry it in Where & when under Calendar, never on a tournament-only rail', () => {
    const hook = readCode('components/admin/kit/useAdminKitNav.ts');
    assert.match(hook, /calendar: calendarLink, schedules: schedulesLink, permits: permitsLink,/);
    assert.match(hook, /const placeGroups = tournamentOnly \|\| isCanceled \? \[\] :/);
    assert.match(readCode('lib/admin-kit-nav.ts'), /\{ key: 'where', heading: CLUB_PLACE_HEADINGS\.where, places: present\(calendar, schedules, permits\) \}/, 'Calendar, Schedules, Permits & venues');
    const rail = readCode(RAIL);
    assert.ok(rail.indexOf('{inEvent ? (') >= 0 && rail.indexOf('{inEvent ? (') < rail.indexOf('{placeGroups.map(group =>'), 'the places draw only outside a tournament');
    assert.doesNotMatch(rail, /calendarLink|schedulesLink|permitsLink/, 'no unheaded row of its own');
    // ⚖ One club bar (owner 2026-10-17, `lib/nav-tiles.ts`): Calendar is a tab, and Schedules the first tile at the top of
    // More — or, without three tiles, a row of the sheet's Where & when.
    const bar = readCode(BAR);
    assert.match(bar, /clubPhoneNav(<\w+>)?\(\{\s*calendar: calendarLink, schedules: schedulesLink,/);
    assert.doesNotMatch(bar, /club\.schedulesRow/, 'no lone Schedules row: it is a place of Where & when');
  });
  it('Permits & venues sits in Where & when after Schedules; on the phone a row of that group, never a tile (ask 11)', () => {
    const bar = readCode(BAR);
    assert.doesNotMatch(bar, /permitsLink && row\(permitsLink/, 'the lone row above the groups ended (N7)');
    assert.match(bar, /\{sheetGroups\.map\(group\)\}/);
    assert.doesNotMatch(bar, /clubPhoneNav(<\w+>)?\(\{[^}]*permits/, 'Permits & venues never fills a tab or a tile');
  });
});

describe('2 · the phone reads; the desk changes (P11-10)', () => {
  it('New schedule is a desk door', () => {
    assert.match(readCode(LIST), /const canNew = !!read && !read\.nothingToSchedule && !isPhone;/);
  });
  it('a schedule’s changes — the drag, Tools’ changes, the slot window’s — wait for the desk', () => {
    const page = readCode(PAGE);
    // Scheduling end to end S6·10: a house league season's own time is read here too (changed in House league's time).
    assert.match(page, /const canChange = !isPhone && !ownSeason;/);
    // …and never while a change is saving (a drop then would be lost, /review).
    assert.match(page, /canDrag=\{canChange && !busy\}/);
    assert.match(page, /canChange=\{canChange\}/);
    for (const tool of ['toolSettings', 'toolRegenerate', 'toolLockWeek', 'toolClearWeek', 'toolDelete']) {
      assert.match(page, new RegExp(`canChange[^\\n]*W\\.${tool}`), `Tools › ${tool} is a desk change`);
    }
    assert.match(page, /!isPhone && <button[^\n]*W\.finalize/, 'Finalize and send is a desk door');
    const grid = readCode(GRID);
    assert.match(grid, /useDraggable\(\{ id: [^\n]*disabled: !canDrag \|\| !one \}\)/, 'a chip drags only at the desk, and only when it holds one team');
  });
  it('a phone reads Day · By team: one day, its arrows over the days with slots — never the desk’s seven columns (owner, 2026-10-12)', () => {
    const page = readCode(PAGE);
    assert.match(page, /views=\{\[\{ id: 'grid', label: W\.phoneDay \}, \{ id: 'team', label: W\.viewTeam \}\]\}/);
    // Phase 8: the days are the family's (a schedule and its added parts read as one page).
    assert.match(page, /const days = useMemo\(\(\) => \(shown \? slotDays\(shown\.slots\) : \[\]\), \[shown\]\);/);
    assert.match(page, /<ScopeNav placement="row"/);
    assert.doesNotMatch(page, /phoneWeek|phoneSeg/, 'the phone no longer borrows the desk’s seven columns (seven Sundays on the dome)');
    assert.equal(SCHEDULE_SCREEN_WORDS.phoneDay, 'Day');
  });
});

describe('3 · every hand change ends in the Undo notice', () => {
  it('the notice carries Undo, and Undo sends the slots back exactly', () => {
    const page = readCode(PAGE);
    assert.match(page, /action: back \? \{ label: W\.undo, run: \(\) => void undoNow\.current\(back\) \} : undefined,/);
    assert.match(page, /undoNow\.current = undo;/, 'pressed later, it undoes from the page as it stands then');
    assert.match(page, /action: 'edit', undo: true,/);
    assert.equal(SCHEDULE_SCREEN_WORDS.undo, 'Undo');
    assert.match(readCode(EDIT_ROUTE), /undo/);
  });
});

describe('4 + 5 · New schedule wears the shared parts; nothing borrows the tournament generator', () => {
  it('who gets what is New allocation’s form table', () => {
    assert.match(readCode(NEW), /import FormTable, \{[^}]*\} from '@\/components\/shared\/FormTable';/);
  });
  it('no scheduler file imports from admin/tournaments/schedule', () => {
    const files = [...filesUnder(KIT), ...filesUnder('app/[orgSlug]/admin/schedules'), 'lib/club-schedule-view.ts', 'lib/club-schedule-document.ts', 'lib/export/club-schedule-export.ts'];
    for (const f of files) {
      assert.doesNotMatch(readCode(f), /from '[^']*tournaments\/schedule[^']*'/, `${f} imports from the tournament generator`);
    }
  });
  it('Save as a draft goes to the schedule’s page with the window still open (KitDialog’s rule — §300 W2, 2026-10-12)', () => {
    // Closing the window first let its Back step's tidy-up cancel the navigation: the admin stayed on a stale list.
    const list = readCode(LIST);
    assert.match(list, /onSaved=\{id => router\.push\(href\(id\)\)\}/);
    assert.doesNotMatch(list, /setNewOpen\(false\);\s*router\.push/);
  });
});

describe('6 · the coach reads whose time it is: "From the club" (pass ask 10, which replaced P11-03 on the schedule)', () => {
  it('the sheet’s strip names the team and the rows say "From the club", never the schedule’s name', () => {
    assert.ok(readCode(SLOT_PARTS).includes('<span>{W.strip(teamName)}</span>'));
    assert.ok(readCode(SHEET).includes("<ClubTimeStrip teamName={clubSource.teamName ?? ''} />"));
    assert.ok(!readCode('components/coaches/ScheduleCalendarViews.tsx').includes('clubSource.scheduleName'));
    assert.equal(CLUB_TIME_WORDS.fromTheClub, 'From the club');
  });
});

describe('7 · the doors into a schedule are gated like the page', () => {
  it('the calendar’s From row links only for a reader who can open Schedules', () => {
    // One rule for every door (lib/club-schedule-gate.ts) — the page's own gate reads it too.
    assert.match(readCode(CAL_READ), /const canOpenSchedules = canOpenClubSchedules\(\{\s*planId: reader\.org\.planId, role: reader\.member\.role, capabilities: reader\.member\.capabilities, limited: reader\.member\.limited,\s*\}\);/);
    assert.match(readCode(CAL_VIEWS), /b\.clubSchedule\.canOpen/);
  });
  it('a permit’s "Hand out this time in a schedule" asks the same gate; Delete is absent while a schedule hands it out', () => {
    const permit = readCode(PERMIT);
    // Stage 11b: rep teams OR house league to hand time to — `kitSchedulesLink`'s own gate.
    assert.match(permit, /const canBuild = canOpenClubSchedules\(\{ planId: currentOrg\?\.planId, \.\.\.builder \}\) && \(holderHandsTime\(builder, currentOrg\) \|\| canOpen\('module_rep_teams'\) \|\| canOpen\('module_house_league'\)\);/);
    assert.match(permit, /!editing && canBuild && \(/);
    assert.match(permit, /handedOut\.length === 0 && <RecordDelete/);
  });
});

describe('8 · the club’s time is the club’s: the sheet ends in its own doors (Session B)', () => {
  it('the club branch comes before the coach’s own Cancel and Delete, and replaces them', () => {
    const sheet = readCode(SHEET);
    const club = sheet.indexOf(') : clubSource ? (');
    assert.ok(club > 0, 'the sheet’s foot has a club branch');
    assert.ok(club < sheet.indexOf('<ClubTimeEnd'), 'the club branch renders ClubTimeEnd');
    assert.ok(sheet.indexOf('<ClubTimeEnd') < sheet.indexOf('<GuardedDelete'), 'Delete is the other branch, never beside it');
  });
  it('a handed-back practice reads "Handed back", never "Cancelled"', () => {
    assert.match(readCode(SHEET), /\{notOnWord\(clubSource\?\.handedBack\)\}/);
    assert.match(readCode('components/coaches/ClubSlotParts.tsx'), /\(handedBack \? C\.handedBack : STATE_WORDS\.cancelled\)/);
    assert.equal(SCHEDULE_COACH_WORDS.handedBack, 'Handed back');
  });
});

describe('9 · a send tells the club’s coaches only, never the venue', () => {
  it('no send reads the venue’s bookings contact, and the Send window offers no row for it', () => {
    for (const file of ['lib/club-schedule-send.ts', `${KIT}/SendWindow.tsx`, `${KIT}/ScheduleWindows.tsx`, 'lib/club-schedule-words.ts']) {
      assert.doesNotMatch(readCode(file), /bookings_email|bookingsEmail|bookingsRow|bookingsChanges/, file);
    }
  });
});

describe('10 · New schedule, round two: three questions, rules as sentences, sharing a facility (Stage 11c)', () => {
  const code = readCode(NEW);
  const who = code.slice(code.indexOf('const whoSection'), code.indexOf('const rulesSection'));
  const time = code.slice(code.indexOf('const timeSection'), code.indexOf('const unit ='));
  it('The time asks no Teams at once — who shares a facility is a rule about teams (Ask 1)', () => {
    assert.doesNotMatch(code, /teamsAtOnce|ns-atonce/);
    assert.doesNotMatch(time, /sharing|W\.prime\b/);
    assert.equal('teamsAtOnce' in SCHEDULE_SCREEN_WORDS, false);
  });
  it('Each team’s time sits beside Split the time, a dropdown with its sentence under it (Ask 4)', () => {
    const split = who.indexOf('id="ns-split"'), mode = who.indexOf('id="ns-time-mode"');
    assert.ok(split > 0 && mode > split, 'both in Who, and how much, Split first');
    assert.ok(mode - split < 900, 'in the same pair');
    assert.match(who, /<option value="same">\{W\.timeSame\}<\/option>\s*<option value="moved">\{W\.timeMoved\}<\/option>/);
    assert.match(who, /draft\.timeMode === 'moved' \? W\.timeMovedHint : W\.timeSameHint/);
  });
  it('shows the daily practice limit before the team list instead of hiding it in Rules', () => {
    assert.ok(who.indexOf('id="ns-max-per-day"') > who.indexOf('id="ns-time-mode"'));
    assert.ok(who.indexOf('id="ns-max-per-day"') < who.indexOf('<FormTable'));
    assert.doesNotMatch(code.slice(code.indexOf('const rulesSection'), code.indexOf('// ── Step 2: the drafts')), /maxPerDay/);
  });
  it('prime time is whole in Who, and how much — its hours and how it is shared; no Keep / Rotate anywhere (Ask 5)', () => {
    assert.match(who, /id="ns-prime"/);
    assert.match(who, /id="ns-pshare"/);
    assert.ok(who.indexOf('id="ns-prime"') > who.indexOf('<FormTable'), 'after the teams and their shares');
    for (const source of [code, readCode('lib/club-schedule-words.ts')]) assert.doesNotMatch(source, /primeMode|primeKeep|primeRotate|Rotate it weekly/);
  });
  it('rules read as sentences with a pencil, open in place, and ONE Add a rule door holds every kind (Ask 6)', () => {
    const rules = code.slice(code.indexOf('const rulesSection'), code.indexOf('// ── Step 2: the drafts'));
    assert.equal(rules.match(/aria-hidden \/>\{W\.addRule\}/g)?.length, 1, 'one Add a rule');
    // A same-time rule the window refuses (Stage 3, n-2) reads as a half-filled rule does.
    assert.match(code, /className=\{!r\.whole \|\| r\.held \? sch\.ruleUnfinished : r\.idle \? sch\.ruleIdle : sch\.ruleSentence\}/);
    // An idle rule's reason is its own quiet line under the sentence, never joined to it by a dot (owner 2026-11-28).
    assert.match(code, /\{r\.words\}<span className=\{sch\.ruleWhy\}>\{idleWhy\}<\/span>/);
    assert.doesNotMatch(code, /\$\{r\.words\} · /, 'no dotted idle line');
    assert.match(code, /data-escape-owner=\{adding \? '' : undefined\}/, 'the menu answers Escape, never the whole window');
    assert.match(code, /aria-label=\{W\.editRule\(said\)\}/);
    assert.match(code, /aria-label=\{W\.ruleDone\}/, 'the ✓ in the pencil’s spot');
    assert.doesNotMatch(code, /W\.(addWindow|addDayOff|addFieldsBy|ruleWindows|ruleDaysOff|fieldsBy)\b/, 'no empty heading or Add door per kind');
    assert.deepEqual(Object.values(SCHEDULE_SCREEN_WORDS.ruleKinds).map(k => k.title),
      ['Start and finish times', 'A team’s day off', 'Facilities for a level', 'Sharing a facility', 'At most, a week', 'Teams at the same time']);
    assert.match(rules, /\{W\.always\}/, 'the three safeguards under Always');
    assert.match(code, /useAnchoredMenu\(adding, addRef, addMenuRef/, 'the menu hangs over the window');
  });
  it('Remove this rule is ink — the record’s undoable door, never a red delete (/design D2)', () => {
    assert.match(code, /<RecordAction icon=\{<Trash2 size=\{13\} aria-hidden \/>\} onClick=\{\(\) => removeRule\(r\)\}>\{W\.removeRule\}<\/RecordAction>/);
    assert.doesNotMatch(code, /RecordDelete/);
  });
  it('a shared slot’s chip stacks its names, its edge in each team’s colour, and carries no “Shared” mark (D4)', () => {
    const grid = readCode(GRID);
    assert.match(grid, /s\.teamIds\.map\(t => <span key=\{t\} className=\{sch\.slotName\}>\{nameOf\(t\)\}<\/span>\)/);
    assert.match(grid, /'--edge': edge/);
    assert.match(grid, /\$\{shared \? `, \$\{W\.slotShared\}` : ''\}/, 'its accessible name says shared');
    assert.doesNotMatch(grid, />\s*Shared\s*</);
    assert.doesNotMatch(grid, /teamIds\.map\(nameOf\)\.join\(' · '\)/, 'never the old one-line join');
  });
  it('the schedule’s page never says its time zone (/design D1, owner 2026-10-12)', () => {
    assert.doesNotMatch(readCode(PAGE), /Eastern time|zoneSentence|timesIn/);
  });
  it('a sharing team’s count says “shared” wherever a team’s slots are counted — never a bare 50 that reads as double the time', () => {
    const page = readCode(PAGE);
    assert.equal(page.match(/r\?\.shared \? W\.sharedCount\(r\.got, r\.shared\)/g)?.length, 2, 'By team at a desk and on a phone');
    assert.match(readCode('components/admin/kit/club/schedules/FairShares.tsx'), /W\.sharedCount\(r\.got, r\.shared\)/);
    // A short team reads what it has of its share ("10 of 11 slots", owner 2026-11-24); a team that shares still says so.
    assert.match(code, /r\.shared \? W\.sharedCount\(r\.got, r\.shared\) : r\.short > 0 \? W\.rowSlotsOf\(r\.got, r\.got \+ r\.short\) : W\.rowSlots\(r\.got\)/, 'the drafts’ By team');
  });
});

/* 11 · A HAND-BACK MAY ASK FOR MONEY BACK (Stage 11d part A, ratified 2026-10-12 — hub → Stage 11d, specimens 1–5): the
   tick sits on Hand back only when the Sundays carry a figure; an asked practice wears the amber "Money back asked" pill
   (sheet and row); the club answers in ONE window whose foot is a sentence left, Decline… · Accept right; Credited is a
   fifth figure only on a bill that has a credit; an accepted ask is settled with Record paying, never a second Approve. */
describe('11 · a hand-back may ask for money back (Stage 11d)', () => {
  const parts = readCode(SLOT_PARTS);
  it('the tick sits on Hand back only when the picked Sundays carry a figure, and says what it asks', () => {
    assert.match(parts, /\{money && picked && picked\.cents > 0 && \(\s*<label className=\{own\.money\}/);
    assert.match(parts, /<input type="checkbox" checked=\{askMoney\}/);
    assert.match(parts, /<b>\{H\.tick\(picked\.cents\)\}<\/b>/);
  });
  it('an asked practice wears the amber pill — on its sheet and on its row — and the sheet offers Withdraw', () => {
    assert.match(parts, /export function HandBackAskedPill\(\) \{\s*return <span className=\{`\$\{styles\.badge\} \$\{styles\.badgePending\}`\}>\{H\.pill\}<\/span>;/);
    assert.match(readCode('components/coaches/ScheduleCalendarViews.tsx'), /\{clubSource\?\.ask && !cancelled && <HandBackAskedPill \/>\}/);
    assert.match(readCode(SHEET), /WithdrawAskQuestion/);
  });
  it('the club’s time is never pinned on a phone; a waiting status reads with the doors at every width (owner, 2026-12-08)', () => {
    const sheet = readCode(SHEET);
    assert.match(sheet, /const pinFoot = isPhone && !clubSource;/);
    assert.equal(sheet.match(/\{descriptionBlock\}\{resourcesBlock\}\{actionsBlock\}/g)?.length, 2, 'in both orders, the actions end the body');
    assert.match(sheet, /waiting=\{offered \? <TradeWaiting open=\{offered\} \/> : null\}/);
    assert.match(parts, /<HandBackAskStatus ask=\{ask\} \/>\s*\{onWithdraw && <ClubDoor/);
  });
  it('the club answers a waiting ask in ONE window: the sentence at the foot’s left, Decline… then Accept', () => {
    const answer = readCode('components/admin/kit/club/money/AnswerWindow.tsx');
    assert.match(answer, /footerStart=\{read && read\.state === 'waiting' \? <span className=\{repKit\.footNote\}>\{H\.answerFoot\(read\.teamName\)\}<\/span>/);
    assert.ok(answer.indexOf('{H.declineDoor}') > 0 && answer.indexOf('{H.declineDoor}') < answer.indexOf(': H.accept}'), 'Decline… before Accept');
    // The rule lives in the ONE shared request flow (Club Accounting · Teams, Ask 5), which Payment requests and a team's
    // account both mount — so every door to a waiting ask's request opens Answer.
    assert.match(readCode('components/admin/kit/club/money/RequestFlow.tsx'),
      /if \(!ask && r\.handBack && r\.status === 'pending'\) \{\s*return <AnswerWindow/, 'a waiting ask’s request opens Answer, never Approve');
    assert.match(readCode('app/[orgSlug]/admin/accounting/payment-requests/page.tsx'), /<RequestFlow key=\{open\.id\} request=\{open\}/);
  });
  // The club's bill window keeps Credited but no longer as a FIFTH figure: its date left the band (owner 2026-10-16,
  // option A — `club-bill-outstanding-line.test.ts`). The coach's bill room keeps all five.
  it('Credited joins the band only on a bill that has a credit — the coach’s band and the club’s bill window', () => {
    assert.match(readCode('app/[orgSlug]/coaches/teams/[teamId]/accounting/club/panel.tsx'), /\.\.\.\(figures\.credited > 0\.005 \? \[\{ label: HB\.credited,/);
    assert.match(readCode('components/admin/kit/club/money/BillWindows.tsx'), /\.\.\.\(f\.credited > 0 \? \[\{ key: 'credited', label: HAND_BACK_WORDS\.credited,/);
  });
  it('an accepted ask is settled with Record paying, never a second Approve (D6)', () => {
    const windows = readCode('components/admin/kit/club/money/RequestWindows.tsx');
    assert.match(windows, /canMove && r\.status === 'accepted' \? \(\s*(\/\/[^\n]*\n\s*)?<button type="button" className="btn btn-lime" onClick=\{\(\) => onAsk\('approve'\)\}>\{HB\.recordPayingButton/);
    assert.match(windows, /paying \? HB\.recordPayingTitle\(r\.teamName/);
  });
});

describe('12 · copying is how New schedule opens, never a field inside it (owner, 2026-10-13)', () => {
  const code = readCode(NEW);
  const opening = code.slice(code.indexOf('const choosing ='), code.indexOf('const timeSection'));
  const has = (src: string, piece: string, why?: string) => assert.ok(src.includes(piece), why ?? piece);
  it('the opening screen shows only when there is a schedule to copy, and never in Settings… or Add time (a part is never a copy)', () => {
    has(code, 'const choosing = !editing && !partOf && !started && !!inputs?.schedules.length;');
    has(code, 'else if (choosing) body = openingBody;');
  });
  it('the club’s schedules are rows with their dates and venues, then an "or"', () => {
    has(opening, '<ClubRow key={s.id} as="button" chevron title={s.name}');
    has(opening, "caption={[scheduleDates(s.startsOn, s.endsOn), s.venues].filter(Boolean).join(' · ')}");
    has(opening, '<div className={sch.or}>');
  });
  it('its foot is Cancel beside the lime — every create window keeps Cancel (/design D1, 2026-10-09)', () => {
    const foot = code.slice(code.indexOf('const footOpening'), code.indexOf('let body: ReactNode;'));
    assert.ok(foot.indexOf('{W.cancel}') > 0 && foot.indexOf('{W.cancel}') < foot.indexOf('btn btn-lime'), 'Cancel, then the lime');
    has(foot, 'startPermit ? W.startFromPermit : W.startBlank');
    has(code, 'footer={choosing ? footOpening :');
  });
  it('step 1 has no Copy field and no "Don’t copy"; its line names the copy', () => {
    assert.doesNotMatch(code, /ns-copy|dontCopy|copyHint/);
    assert.equal('dontCopy' in SCHEDULE_SCREEN_WORDS, false);
    has(code, 'copiedFrom ? W.copiedFrom(copiedFrom) : W.step1');
    assert.equal(SCHEDULE_SCREEN_WORDS.copiedFrom('Winter dome 2026–27'), 'Step 1 of 2 · settings · copied from Winter dome 2026–27');
  });
  it('changing your mind is Cancel — the window’s back stays step 2’s (Ask 2)', () => {
    // Find the time (a schedule on several permits, Session D) is its own level over step 1, with its Back to New schedule;
    // the opening screen still has none — it is never the finder (`inFinder` needs `!choosing`).
    // Add time (Session E) is the same window titled Add time: its levels go back to it.
    has(code, "back={inFinder ? { label: partOf ? W.addTitle : W.newTitle, onBack: () => setFinding(false) } : step === 'drafts' ? { label: partOf ? W.addTitle : W.settingsBack, onBack: () => setStep('settings') } : undefined}");
    has(code, "const inFinder = finding && !!findFilters && !!inputs && !choosing && step === 'settings';");
  });
});

/* 13 · THE ASK ON THE SCHEDULE'S PAGE, AND FAIR SHARES B (Stage 11d part B — hub → Stage 11d, specimen 3, `#s11d-format`
   D1, D4, D5; Sidebar Strip & Grid Width Stage 1, ratified 2026-10-12): Answer is the page's one lime while an ask waits;
   an asked Sunday carries Hand back's glyph, never the ring alone; a hand-back is never a change waiting for a send; the
   page reads `?answer=`; Fair shares' figures sit above the line and its teams under the grid. */
describe('13 · the ask on the schedule’s page; Fair shares B (Stage 11d part B)', () => {
  const page = readCode(PAGE);
  const grid = readCode(GRID);
  const css = readCode(`${KIT}/Schedules.module.css`);
  it('keeps a compact, ordered ask queue with one primary Answer and a visible send action', () => {
    const attention = readCode(`${KIT}/ScheduleAttention.tsx`);
    assert.match(page, /<ScheduleAttention asks=\{v\.asks\}/);
    assert.match(attention, /orderScheduleAsks\(asks, slots\)/);
    assert.match(attention, /ordered\.slice\(0, FIRST_ASKS\)/);
    assert.match(attention, /Show \$\{ordered\.length - FIRST_ASKS\} more hand-back asks/);
    // The first ask takes the lime — 13c Session C put the permit's "Take … off" first (section 13 pins that row).
    assert.match(attention, /index === 0 && !outsideAsks \? 'btn-lime' : 'btn-outline'/);
    assert.match(attention, /\(canMoney && ordered\.length\) \|\| outsideAsks \? 'btn-outline' : 'btn-lime'/);
    assert.match(attention, /onClick=\{\(\) => onAnswer\(ask\.id\)\}/);
    assert.match(attention, /H\.calloutTailLate\(ask, canMoney\) : H\.calloutTail\(ask, canMoney\)/);
    assert.match(attention, /\{canMoney && <button/, 'Answer only for someone who moves club money');
    assert.match(attention, /\{changed && <>/, 'unsent changes remain visible below the collapsed asks');
  });
  it('an asked Sunday carries Hand back’s own glyph in its own class — never the ring alone (D1)', () => {
    assert.match(grid, /ask \? sch\.slotAsked : ''/);
    assert.match(grid, /\{ask && <Undo2 size=\{12\} className=\{sch\.slotAskGlyph\} aria-hidden \/>\}/);
    assert.match(grid, /\$\{ask \? `, \$\{H\.pill\.toLowerCase\(\)\} by \$\{ask\.teamName\}` : ''\}/, 'its name says so');
    assert.match(css, /\.slotAskGlyph \{/);
    assert.match(page, /\{asked\.has\(x\.id\) && <RepChip tone="warn"><Undo2 size=\{12\} aria-hidden \/>\{H\.pill\}<\/RepChip>\}/, 'a phone’s Day carries the same mark');
  });
  it('a hand-back is never a change waiting for a send (Ask 9): the changes callout reads the club’s changes only', () => {
    assert.doesNotMatch(page, /handedBack\]|changes\.handedBack/);
    // Phase 8: the schedule's own changes, an unsent added part's new practices, a sent part's own changes — never a hand-back.
    // Said as groups, one entry per team (owner 2026-11-17), each part's groups naming the part.
    assert.match(page, /const changeTeams = mergeChangeTeams\(\[\.\.\.own\.changes\.teams, \.\.\.unsentParts\.flatMap\(x => partChangeLines\(x\)\.map\(labelled\(x\.label\)\)\), \.\.\.sentPartChanges\]\)/);
  });
  it('the page reads ?answer= (D5): Answer opens over it for a money mover; an ask no longer waiting says so', () => {
    assert.match(page, /useRef<string \| null>\(search\.get\('answer'\)\)/);
    // An ask no longer waiting says EXACTLY what happened, read from the record (Needs attention clears itself, A5 —
    // owner 2026-10-16); the old three-way sentence stays only for when that can't be read.
    assert.match(page, /if \(!r\.data\.asks\.some\(a => a\.id === asked\)\) \{\s*void fetchDoorNote\(\{ handBackId: asked \}\)\.then\(note => setNotice\(\{ tone: 'news', text: note \?\? H\.doorStale \}\)\);\s*\} else if \(r\.data\.canMoney\) setWin\(\{ kind: 'answer', id: asked \}\);/);
    assert.match(page, /<AnswerWindow q=\{q\} handBackId=\{win\.id\}/);
  });
  // ⚖ Re-pinned 13c Session C (C4 = A, owner 2026-11-08; supersedes CLUB_SCHEDULE_LANDING_UX_PLAN's "Fair shares as a View
  // tab"): Fair shares LEFT the View menu — the band's Bill tile opens Fair shares and the bill, in a window.
  it('Fair shares keeps its totals above the views; its team detail opens from the band’s Bill tile, never the View menu', () => {
    const at = (s: string) => { const i = page.indexOf(s); assert.ok(i > 0, s); return i; };
    assert.ok(at('<FairSharesBand model={fair}') < at('<CoachListToolbar'), 'the totals above the workspace toolbar');
    assert.match(page, /\{lens === 'grid' && cols \? \(/);
    assert.match(page, /type Lens = 'overview' \| 'grid' \| 'team' \| 'group';/, 'no fair lens');
    assert.doesNotMatch(page, /id: 'fair'|lens === 'fair'/, 'the View menu holds Overview, Grid, By team and By group');
    // The Short tile opens "Open slots and short teams" too (owner 2026-11-24, schedule gaps ruling 3).
    assert.match(page, /<FairSharesBand model=\{fair\} onOpen=\{\(\) => setWin\(\{ kind: 'fair' \}\)\} onGaps=\{\(\) => setWin\(\{ kind: 'gaps' \}\)\} \/>/, 'the band’s tile opens the window');
    // Phase 8: the window is the schedule's OWN bill (fairOwn); the band above counts the family.
    assert.match(page, /\{win\?\.kind === 'fair' && fairOwn && \(\s*<KitDialog [^>]*title=\{v\.canMoney \? W\.fairBillTitle : W\.fairTitle\}/, 'titled for whether the bill is in it — the bill is a money reader’s, always (13c: even a finalized schedule with none can be billed)');
    assert.match(page, /<FairSharesTeams model=\{fairOwn\} nameOf=\{nameOf\} colourOf=\{colourOf\}\s+onBill=\{own\.canMoney && !ownSeason && \(!final \|\| !!own\.bill \|\| own\.slots\.some\(x => x\.teamIds\.some\(id => teamById\.has\(id\)\)\)\) \? \(\) => setWin\(\{ kind: 'bill' \}\) : undefined\} \/>/, 'a money reader’s door — not on a schedule given wholly to house league');
    assert.doesNotMatch(readCode(`${KIT}/FairShares.tsx`), /onTeams/, 'no redundant Fair shares link beside the tab');
    assert.doesNotMatch(css, /\.body \{ display: grid; grid-template-columns: minmax\(0, 1fr\) 300px/, 'no 300 column beside the grid');
  });
});

describe('13 · the schedule page is the path (Club Tier 13c Session C — C4, C5, C6)', () => {
  const page = readCode(PAGE);
  const fair = readCode(`${KIT}/FairShares.tsx`);
  const parts = readCode(`${KIT}/ScheduleParts.tsx`);
  const attention = readCode(`${KIT}/ScheduleAttention.tsx`);
  const overview = readCode(`${KIT}/ScheduleOverview.tsx`);
  const form = readCode(`${KIT}/NewScheduleWindow.tsx`);
  const route = readCode('app/api/admin/schedules/[scheduleId]/route.ts');
  const genRoute = readCode('app/api/admin/schedules/generate/route.ts');
  const server = readCode('lib/club-schedule-server.ts');
  const outside = readCode('lib/permit-dates-off.ts');
  it('the top line opens each permit behind the schedule\'s rows — a door each, no path line (C4 = A; several permits, tab 6)', () => {
    // The Permits place's own gate and link (the rail's row), and one door per permit — absent where Permits is.
    // Simplicity pass stage 5 (ask 12): the permit is the facts row's last fact, a door each — absent where Permits is.
    // One facts list: the Permit fact is its last entry, built only for a Permits reader with a permit behind the rows.
    assert.match(page, /\.\.\.\(v\.fromPermits\.length > 0 && permitsLink \? \[\{\n\s+key: 'permit', label: v\.fromPermits\.length === 1 \? F\.permit : F\.permits, className: sch\.factPermit,/);
    assert.match(page, /data-permit-fact=\{f\.key === 'permit' \? '' : undefined\}/);
    assert.match(page, /<Link href=\{permitDoor\(permitsLink\.href, \[fp\.id\]\)\} className=\{`\$\{sch\.door\} \$\{sch\.metaDoor\}`\} data-permit-door>\{fp\.name\} ›<\/Link>/);
    assert.match(page, /const permitsLink = usePermitsLink\(\);/);
    assert.match(server, /fromPermits: fromIds\.filter\(id => names\.has\(id\)\)\.map\(id => \(\{ id, name: names\.get\(id\)! \}\)\),/, 'names, never money; read from the rows');
    assert.match(server, /const fromIds = schedulePermitIds\(row, loaded\.time\.blocks\);/);
    assert.doesNotMatch(page, /aria-label="This schedule’s path"|className=\{sch\.path\}/, 'no path line (option B was not ruled)');
  });
  it('every schedule wears its state (2026-11-14): Final is a pill on the header AND the list, beside the amber Changed since sent — and billing is never a state', () => {
    const list = readCode(LIST);
    assert.match(parts, /: <RepChip tone="good">\{SCHEDULE_WORDS\.final\}<\/RepChip>;/, 'an unchanged final schedule wears the shipped good-tone chip alone');
    assert.match(parts, /<span className=\{sch\.stateChips\}><RepChip tone="good">\{SCHEDULE_WORDS\.final\}<\/RepChip><RepChip tone="warn">\{SCHEDULE_WORDS\.changedSinceSent\}<\/RepChip><\/span>/, 'Changed since sent sits BESIDE Final, never instead of it');
    assert.doesNotMatch(parts, /state === 'final'\) return changed \? [^:]+: null/, 'a final schedule is never silent again');
    // Phase 8: the family's state — an unsent added part reads as Changed since sent on the schedule's header.
    assert.match(page, /const stateChip = shown \? <ScheduleStateChip state=\{shown\.schedule\.state\} changed=\{shown\.schedule\.changedSinceSent\} \/> : undefined;/, 'the header wears the pill for every state');
    assert.equal((list.match(/<ScheduleStateChip state=\{r\.state\} changed=\{r\.changedSinceSent\} \/>/g) ?? []).length, 2, 'the list wears it on a computer row and a phone row');
    assert.doesNotMatch(parts + page + list, /tileNotBilled|Not billed/, '"Not billed" is a Bill-tile figure, never a state pill, a header chip or a list row mark');
    assert.match(fair, /value: noBill \? T\.notBilled : money\(billTotal\), quiet: noBill/,'the Bill tile is the one place it is said');
  });
  it('⚖ 6-4 ruling 2 (owner 2026-12-13, "no bill, no figure"): no bill set reads Not billed before Send as after, and the Bill column follows the tile (ask 1 A)', () => {
    // A draft too: never the permit-price estimate ($2,133.33 in the timed run) on a schedule nobody billed.
    assert.match(fair, /const noBill = showBill && !view\.bill && !view\.pays;/, 'any state; a bill set before Send (bill_plan) or made at Finalize (pays) still shows');
    assert.doesNotMatch(fair, /finalNoBill|schedule\.state === 'final' && !view\.bill/, 'never a final-only test again');
    // The money layout stays (Slots, Hours, the tile in its place): `showBill` still says the time is priced; only the column goes.
    assert.match(fair, /\? \[\{ \.\.\.allCol, head: W\.colSlots \}, \.\.\.\(permitHourCols\.length \? permitHourCols : \[hoursCol\]\), \.\.\.\(noBill \? \[\] : \[billCol\]\)\]/);
    assert.match(fair, /\.\.\.\(showBill && !noBill \? \[billCol\] : \[\]\)\]/, 'moved around: the same');
    assert.doesNotMatch(fair, /billLateNote|model\.unbilled/, 'the note that called the column an estimate went with the column');
  });
  it('the band’s door is the Bill tile for a money reader and the Open tile for anyone else — nobody loses Fair shares', () => {
    assert.match(fair, /\{ \.\.\.\(showBill \? \{ key: 'bill', label: T\.billed, value: noBill \? T\.notBilled : money\(billTotal\), quiet: noBill \} : \{ key: 'open', label: T\.open, value: String\(t\.open\) \}\), door: true \}/);
    assert.match(fair, /'door' in t && t\.door && onOpen \? \{ \.\.\.t, onOpen \} : 'gaps' in t && t\.gaps && onGaps \? \{ \.\.\.t, onOpen: onGaps \} : t/);
    // The Short tile is a door only while something is short — never to an empty window (schedule gaps ruling 3).
    // Stage 5: the tile counts TEAMS short of time (the band's own set); its door still opens only while something is short.
    assert.match(fair, /key: 'short', label: T\.shortTeams, value: String\(shorts\.size\), amber: shorts\.size > 0, gaps: t\.short > 0/);
    assert.match(parts, /<button key=\{t\.key\} type="button" className=\{`\$\{sch\.bandTile\} \$\{sch\.bandDoor\}`\} onClick=\{t\.onOpen\}>/);
    // 13c: a schedule finalized WITHOUT a bill can still be billed (Send the bill, mig 481), so the door is the money reader's
    // always — it was once shut after Finalize unless a bill existed, which left a finalized, unbilled schedule stuck.
    assert.match(page, /onBill=\{own\.canMoney && /, 'the bill door only for a money reader');
    // Phase 8 (Session 3): an added part sent without a bill goes the same way, on the part.
    assert.match(page, /onReview=\{terms => setWin\(\{ kind: 'send', start: 'bill', bill: terms, partId: winPart\?\.id \}\)\}/, 'Bill the teams on an unbilled final schedule goes on to Send the bill');
    assert.match(page, /\{!isPhone && fair && <FairSharesBand/, 'the phone keeps no band (unchanged)');
  });
  it('Needs attention’s "Outside the permit" row comes from the ONE rule, its own read, after the page has read (C2)', () => {
    assert.match(route, /searchParams\.get\('outside'\) === '1'/);
    assert.match(route, /readScheduleOutside\(/);
    assert.match(outside, /const hit = datesOffTaken\(permit, held, times\.permits, times\.venueFacilities as VenueFacilities, \{ from, through, nowMs: opts\.nowMs \}\)/,
      'the schedule’s slots are asked the shared question — no second "on a date off"');
    assert.match(route, /const permitIds = schedulePermitIds\(loaded\.row, loaded\.time\.blocks\);/, 'every permit behind the schedule, never one column');
    assert.match(outside, /for \(const id of opts\.permitIds\) \{/, 'each permit\'s own dates off');
    assert.match(page, /moneyFetch<\{ outside: ScheduleOutside \| null; version: number \}>\(`\/api\/admin\/schedules\/\$\{encodeURIComponent\(scheduleId\)\}\?\$\{q\}&outside=1`\)/);
    assert.match(page, /setOutsideRead\(\{ version: r\?\.ok \? r\.data\.version : outsideVersion,/, 'tagged with the version the server read');
    assert.match(page, /useDeferredLoad\(outsideVersion != null, loadOutside\);/, 'after the page has read, the kit’s read pattern');
    assert.match(outside, /notice\?\.doors\.find\(d => d\.kind === 'season'\) \?\? notice\?\.doors\.find\(d => d\.kind === 'calendar'\)/, 'a door by its kind, never its address');
    assert.match(attention, /const count = ordered\.length \+ \(changed \? 1 : 0\) \+ outside\.length \+ unbilledParts\.length;/, 'the heading counts each permit\'s row (and each part sent without a bill)');
  });
  it('walk §538 calls (owner 2026-11-17): the send window keeps its choices through Bill it…; a part sent free can be marked free; a sender without Accounting is told before the press', () => {
    const send = readCode(`${KIT}/SendWindow.tsx`);
    const words = readCode('lib/club-schedule-words.ts');
    // C1: unticked teams and the corrections switch ride the page's window state through Bill it… and back.
    const has = (src: string, text: string, why: string) => assert.ok(src.includes(text), why + ' — missing: ' + text);
    has(send, 'useState<Set<string>>(() => new Set(keep?.unticked))', 'the window starts from what it held');
    has(send, 'useState(keep?.corrections ?? true)', 'and so does the corrections switch');
    has(send, 'onBillPart(p.id, { unticked: [...unticked], corrections })', 'Bill it… hands the choices to the page');
    has(page, "keep: win?.kind === 'bill' ? win.keep : undefined", 'and the page hands them back');
    // C2: the row is a money reader's, and a dismiss records the choice (mig 496) without touching the schedule.
    has(page, "const unbilledSent = !own.canMoney ? [] : parts.filter(x => sentWithTeams(x) && !x.billDismissed)", 'hidden from a reader without Accounting and from a part marked free');
    has(page, "freeParts.map(x => <CoachToolbarMenuItem key={x.id} label={P.toolBillFree(x.label)}", 'a part marked free can still be billed, from Tools');
    has(page, "const freeParts = !own.canMoney ? [] : parts.filter(x => sentWithTeams(x) && x.billDismissed)", 'only a money reader, only an unbilled part marked free');
    has(page, "const sentWithTeams = (x: (typeof parts)[number]) => x.state === 'final' && !x.billed", 'the shared test: sent, not billed, practices for a rep team');
    has(attention, 'onClick={() => onFreePart(p.id)}>{P.sentFree}', "the row's It's free button");
    const dismiss = route.slice(route.indexOf("body.action === 'dismiss_unbilled'"), route.indexOf("'bad_action'"));
    has(dismiss, "if (!r.canMoney) return schedulerRefusal(403, 'bill_money'", 'money readers only');
    has(dismiss, "!row.part_of_schedule_id || row.state !== 'final' || row.bill_plan || row.allocation_id", 'only a sent part with no bill');
    has(dismiss, 'bill_dismissed_at: new Date().toISOString(), bill_dismissed_by: actor', 'the record');
    has(dismiss, 'if (row.bill_dismissed_at) return NextResponse.json({ version: row.version });', 'a second press keeps the first record');
    assert.ok(!dismiss.includes('version: version + 1'), 'a record of a choice, not an edit: the version stays');
    has(server, "part_label, bill_dismissed_at, league_season_id';", 'the schedule read selects the column (and Stage 6’s season mark)');
    // C4: the sentence is the owner's, shown only to a sender without Accounting under a part whose bill is set.
    has(words, "billNeedsAccounting: 'Someone with the club’s Accounting sends this one.'", 'the owner’s sentence');
    has(send, "const who = !canMoney && p.billSet ? P.billNeedsAccounting : '';", 'only without Accounting, only with a bill set');
    has(page, 'keep={win.keep} canMoney={own.canMoney}', 'the page tells the window whether the sender can bill');
  });
  it('"Take {day} off" writes ONLY the schedule’s own Dates off, through today’s Regenerate — no sync, nothing else (C2)', () => {
    // Session B: each permit's row adds ITS days, closing only its parks once the schedule uses more than one (P5 A).
    assert.match(page, /action: canChange \? \{ label: W\.takeDaysOff\(words\.days, at\), onClick: \(\) => setWin\(\{ kind: 'settings', regenerate: true, addDatesOff: row\.days\.map\(d => \(\{ day: d\.day, note: d\.note, venueIds: parks \}\)\) \}\) \} : null,/);
    assert.match(page, /const parks = scheduleParks\.length > 1 \? row\.venueIds : \[\];/, 'one park: All venues, exactly as before');
    assert.match(form, /\.\.\.\(settingsOf\?\.addDatesOff \?\? \[\]\),\n\s+\], NO_PARKS\)/, 'added to the form’s Dates off, one per day, saved only by Keep');
    assert.doesNotMatch(page, /action: 'datesOff'|action: 'syncPermit'/, 'no write of its own');
    // The first ask takes the lime: Send the changes and a hand-back ask step down while the row's button shows.
    assert.match(attention, /\(canMoney && ordered\.length\) \|\| outsideAsks \? 'btn-outline' : 'btn-lime'/);
    assert.match(attention, /index === 0 && !outsideAsks \? 'btn-lime' : 'btn-outline'/);
    assert.match(attention, /i === firstOutsideAsk \? 'btn-lime' : 'btn-outline'/, 'one lime a screen: a second permit\'s row is outline');
  });
  it('the row says the drawing’s words on the drawing’s case: 6 practices, both Saturdays, 2 house-league games', () => {
    const TEAMS = ['t14', 't15', 't13'];
    const slot = (key: string, day: string, teamIds: string[]) => ({ key, day, weekday: 6, teamIds });
    const slots = ['2026-12-05', '2026-12-12'].flatMap(d => [
      slot(`${d}|a13`, d, ['t14']), slot(`${d}|b13`, d, ['t15']), slot(`${d}|a14`, d, ['t13']), slot(`${d}|a11`, d, ['house_league']),
    ]);
    const outsideRead = {
      permitName: 'Saturday diamonds, December 2026',
      days: ['2026-12-05', '2026-12-12'].map(d => ({ day: d, note: null, slotKeys: slots.filter(x => x.day === d).map(x => x.key) })),
      league: [{ program: 'league' as const, kind: 'game' as const }, { program: 'league' as const, kind: 'game' as const }],
      leagueDays: ['2026-12-05'], leagueHref: '/c/admin/house-league/seasons/s/schedule', rows: [],
    };
    const names: Record<string, string> = { t14: '14U AA', t15: '15U AA', t13: '13U AAA' };
    const w = scheduleOutsideWords(outsideRead, { slots, teams: TEAMS.map(id => ({ id })) }, { draft: false, nameOf: id => names[id] });
    assert.equal(w.head, 'Sat, Dec 5 and Sat, Dec 12 are dates off on the permit');
    assert.equal(w.line, '6 practices on this schedule sit on those days: 14U AA, 15U AA and 13U AAA, both Saturdays. The teams still have them.');
    assert.equal(w.league?.line, '2 house-league games on Dec 5 are for the league admins to move.');
    assert.deepEqual(w.league?.door, { label: 'See them', href: '/c/admin/house-league/seasons/s/schedule' });
    // Stage 5: the row says the dates off and the permit's name; "Outside the permit:" went with the club's one word.
    assert.equal(`${w.lead.bold}${w.lead.rest}`, 'Sat, Dec 5 and Sat, Dec 12 are dates off on Saturday diamonds, December 2026.');
    assert.equal(SCHEDULE_SCREEN_WORDS.takeDaysOff(w.days), 'Take Dec 5 and Dec 12 off');
    // A draft has sent nothing: its teams don't have them yet.
    assert.equal(scheduleOutsideWords(outsideRead, { slots, teams: TEAMS.map(id => ({ id })) }, { draft: true, nameOf: id => names[id] }).line,
      '6 practices on this schedule sit on those days: 14U AA, 15U AA and 13U AAA, both Saturdays.');
  });
  it('no "was" figure is worked out for the bill (disagreement 5: no earlier bill is stored)', () => {
    assert.doesNotMatch(page, /W\.billWas|was \$\{|billWent/);
  });
  it('the dates off head the warnings and mark "Different on a date" (C2, the drawing’s notes 5 and 6)', () => {
    assert.match(page, /<FairSharesLines model=\{fair\} lead=\{outsideWords\?\.lead\} gap=\{gapLine\} \/>/);
    assert.match(overview, /\{outsideDays\.map\(o => \(/);
    assert.match(overview, /pluralize\(exceptions\.length \+ outsideDays\.length, 'difference'\)/);
  });
  it('⚖ 6-4 ruling 1: Slots reads each team’s share held to what the club’s rules let it hold, a plain figure (replaced C5 = A’s "25 of 65")', () => {
    assert.match(genRoute, /const held = teamsCanHold\(input, perDay\);\s*const canHold = held\?\.total \?\? null;/, 'one walk: the hint and the column read the same ceilings');
    assert.match(genRoute, /const slots = Math\.min\(targets\.practices\.get\(x\.id\) \?\? 0, ceilingOf\(x\.id\)\);/);
    assert.doesNotMatch(genRoute + form, /canGet|W\.ofSlots/, 'never "25 of 25", and never a figure the rules rule out');
    assert.match(form, /slots: slotsWords\(practicesShown\),/, 'the total adds the same figures');
    // The open time the per-day setting leaves stays said, once, as open time: the setting's own hint.
    assert.match(form, /W\.practicesPerDayCanUse\(shown\.dayLimit\.perDay, shown\.targets\.length, shown\.dayLimit\.canUse, shown\.seats\)/);
  });
  it('the league admin’s sentence names no door they cannot open; whoever opens Schedules keeps theirs (C6 = A)', () => {
    const time = readCode('lib/league-time.ts');
    const gen = readCode('lib/league-game-generator.ts');
    // Stage 6 (/marketing 2026-11-30): "the club's time", since a season can now add time of its own.
    assert.match(time, /noneGivenLeagueAdmin: 'The club hasn’t given house league any time yet\. An owner or an admin gives the club’s time\.',/);
    assert.match(gen, /noneLeftLeagueAdmin: 'House league has no time left to give\. An owner or an admin gives house league the club’s time\.',/);
    assert.doesNotMatch(time + gen, /LeagueAdmin: '[^']*in Schedules/);
    const timeWin = readCode('components/admin/kit/club/league/time/HouseLeagueTimeWindow.tsx');
    const genWin = readCode('components/admin/kit/club/league/schedule/GenerateGamesWindow.tsx');
    // Stage 6 (S6·9): an owner or an admin keeps the sentence; the door is the window's own form ("Give house league time").
    assert.match(timeWin, /\{empty && \(givesTime\s*\? <div className=\{s\.empty\}><p className=\{s\.emptyNote\}>\{W\.noneGivenClub\}/, 'a reader who gives time keeps today’s sentence; the door ends the body');
    assert.match(genWin, /\{givesTime\s*\? <><p className=\{s\.emptyNote\}>\{noneGiven \? LEAGUE_TIME_WORDS\.noneGivenClub/);
    // Stage 13d (A3, re-pinned from 13c's "no Ask for time button"): the sentence keeps its words and gains the ask beside it —
    // for whoever divides the time and can't open Schedules (never the registrar, never an owner or an admin, who give it).
    assert.match(timeWin, /\{canAsk && <AskForTime api=\{`\/api\/admin\/house-league\/seasons\/\$\{seasonId\}`\}/, 'the time window asks (13d)');
    assert.match(genWin, /\{canAsk && noneGiven && <AskForTime api=\{api\} orgQuery=\{orgQuery\} askedAt=\{time\.askedAt \?\? null\} \/>\}/, 'Generate games asks (13d)');
    const seasonPage = readCode('app/[orgSlug]/admin/house-league/seasons/[seasonId]/page.tsx');
    // Owner 2026-11-27: the line is a notice — the kit's callout, its button as the callout's action at the card's right end.
    // Stage 6 (ruling 12): the owner's door opens the season's own House league's time on its form, on a phone too.
    assert.match(seasonPage, /\{showNoTime && \(\s*!access\?\.askForTime\s*(?:\/\/[^\n]*\n\s*)*\? <Callout role="note" action=\{<Link href=\{`\/\$\{orgSlug\}\/admin\/house-league\/seasons\/\$\{seasonId\}\/schedule\?time=1&add=1`\}[\s\S]*?\{SF\.noTimeOwner\}<\/Callout>\s*: <Callout role="note" action=\{<AskForTime\b[\s\S]*?\{SF\.noTime\}<\/Callout>/, 'the season line asks; the owner and admin read the sentence and its door (13d, Stage 6)');
    assert.doesNotMatch(seasonPage, /<span className=\{s\.deskOnly\}>[^<]*<AskForTime/, 'the button is never hidden with the desk-only sentence on a phone');
  });
  it('the drafts’ short warning says why and goes back to the setting, only when the setting is why (hub tab 13); since 6-4 a team is short only of what the rules let it hold', () => {
    assert.match(form, /const shortWhy = pick && gen\?\.summary\.dayLimit && pickShort\?\.kind === 'shares' && pickShort\.short\.length/);
    assert.match(form, /document\.getElementById\('ns-max-per-day'\)\?\.focus\(\)/);
  });
});
