'use client';
/**
 * Fair shares on the club schedule page. The joined four-figure band describes the whole schedule,
 * and the week-specific shortfall and clash lines sit above Grid. Team figures live in Fair shares
 * and the bill, the window the band's Bill tile opens (13c Session C, C4); the Bill door is beside
 * that card's title.
 *
 * Once a bill exists, each team's Bill is what it pays for its time: billed less credited, plus
 * corrections, less money given back. It agrees with Money > Club. Before final send, it is the
 * bill the teams would make. A plain hand-back without money back leaves the old bill in place.
 */

import type { ReactNode } from 'react';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import { SCHEDULE_SCREEN_WORDS as W, moneyCents as money } from '@/lib/club-schedule-words';
import { HAND_BACK_WORDS as H } from '@/lib/club-hand-back-words';
import { GAP_WORDS as G } from '@/lib/club-schedule-gaps';
import { PROGRAM_BAND, scheduleBands, dayHead, facilityNoun, fairBill, perWeek, primeWords, viewBillSlots, type ScheduleView } from '@/lib/club-schedule-view';
import { clockMinutesByPermit, pricedMinutesByPermit } from '@/lib/club-schedule-bill';
import { CLUB_SCREENS_WORDS as CSW } from '@/lib/club-own-screens-words';
import { clashTimeRange } from '@/lib/venue-clash-words';
import type { TeamResult } from '@/lib/club-schedule-engine';
import { HoursCell, JoinedBand, Swatch } from './ScheduleParts';
import { AgeCell, TeamTitle } from '../TeamList';
import type { AgeBand } from '@/lib/team-order';
import { TEAM_STRUCTURE_WORDS as TL } from '@/lib/team-structure-words';
import sch from './Schedules.module.css';

/** One of the table's columns: its head, a team's cell, a group's (By percentage and the bill band teams by group). */
interface Column { head: string; /** A second header line under `head`: columns that share a head and each carry a sub read as one headed group (Hours → one column per permit). */ sub?: string; cell: (r: TeamResult) => ReactNode; group: (rs: readonly TeamResult[]) => ReactNode; hours?: boolean }

/** Up to this many of a week's clashes read one by one, with their date and place. */
const CLASH_LINES_EACH = 3;
const CLASH_KIND_ORDER = ['tryout', 'game', 'practice'];

/** A week's clashes by the kind of booking holding them — tryout days, games, practices, then any other booking — each
 *  with who holds them, in the order the week meets them. */
function clashGroups(clashes: readonly ScheduleView['slots'][number][]) {
  const groups = new Map<string | null, { kind: string | null; count: number; owners: string[] }>();
  for (const s of clashes) {
    const kind = CLASH_KIND_ORDER.includes(s.heldBy!.kind ?? '') ? s.heldBy!.kind : null;
    const g = groups.get(kind) ?? groups.set(kind, { kind, count: 0, owners: [] }).get(kind)!;
    g.count++;
    if (!g.owners.includes(s.heldBy!.ownerName)) g.owners.push(s.heldBy!.ownerName);
  }
  const rank = (k: string | null) => (k == null ? CLASH_KIND_ORDER.length : CLASH_KIND_ORDER.indexOf(k));
  return [...groups.values()].sort((a, b) => rank(a.kind) - rank(b.kind));
}

export interface FairInput {
  view: ScheduleView;
  /** The days on screen — "this week": its clash lines. */
  week: readonly string[];
  nameOf: (teamId: string) => string;
  placeOf: (venueId: string, facilityId: string | null) => string;
}

export type FairModel = ReturnType<typeof fairShares>;

/** Fair shares, worked out once for the band, the lines and the card. */
export function fairShares({ view, week, nameOf, placeOf }: FairInput) {
  const { fairness, schedule } = view;
  const settings = schedule.settings;
  // The teams in the club's one order (Team Structure Stage 3b, tab 5): a band per level, an age group inside it once the club
  // has checked, the label as the row; house league after them. The engine's own order is not this one.
  const bands = scheduleBands(view, fairness.teams.filter(r => r.target > 0 || r.got > 0), r => r.teamId);
  const results = bands.flatMap(b => b.ages.flatMap(a => a.rows.map(r => r.item)));
  const ordered = !!view.teamPlaces && !!view.teamsOrdered;
  const inWeek = new Set(week);
  // Short for the SEASON, the band's own count (owner 2026-11-24): a slice of a share pro-rated over the dates on screen
  // named teams that had their share and missed teams that were short, so the page no longer measures one.
  const shorts = new Set(results.filter(r => r.short > 0).map(r => r.teamId));

  const billCents = fairBill(view);
  const showBill = view.canMoney && billCents.size > 0;
  // ⚖ 6-4 ruling 2 (owner 2026-12-13, "no bill, no figure"): a schedule with no bill set, draft or final, reads Not billed
  // on its tile and shows no Bill column (ask 1 A: the column follows the tile); the figures are made in Bill the teams,
  // which shows each team's share before it saves. The money layout (Slots, Hours, the tile's place) stays: `showBill`
  // still says the time is priced. A bill set before Send (`bill_plan`, `view.bill`) or made at Finalize (`pays`) shows.
  const noBill = showBill && !view.bill && !view.pays;
  const moved = settings.timeMode === 'moved';
  const hours = (r: { pricedMinutes: number }) => Math.round((r.pricedMinutes / 60) * 10) / 10;
  const used = new Set(view.slots.map(x => x.facilityId));
  const facilityWord = moved ? W.colFacilities(facilityNoun(view.places.flatMap(p => p.facilities.filter(f => used.has(f.id)).map(f => f.name)), 2)) : '';
  const billTotal = [...billCents.values()].reduce((a, b) => a + b, 0);
  const scheduleWeeks = new Set(view.slots.map(x => x.week)).size || 1;

  const percent = settings.split.method === 'percentage';
  // A level's row carries its totals (the band, tab 5 note 1); house league's "Programs" row has none.
  const groupsOf = new Map(bands.filter(b => b.drawn).map(b => [b.key, {
    name: b.level?.name ?? W.notInGroup, teamIds: b.ages.flatMap(a => a.rows.map(r => r.item.teamId)),
  }]));
  const withGroups = !moved && (percent || showBill) && bands.some(b => b.drawn && b.level);
  const share = (id: string) => Number(settings.split.values[id] ?? 0);

  // THE COLUMNS, one list per mode — the header, a team's row and a group's row all read it.
  const sum = (rs: readonly TeamResult[], of: (r: TeamResult) => number) => rs.reduce((n, r) => n + of(r), 0);
  const allCol: Column = { head: W.colAll, cell: r => W.sharedCount(r.got, r.shared), group: rs => sum(rs, r => r.got) };
  // Hours read the clock, the full-field hours under them when they differ (owner 2026-11-24).
  const hoursCol: Column = { head: W.colHours, cell: r => <HoursCell minutes={r.minutes} pricedMinutes={r.pricedMinutes} />, group: rs => <HoursCell minutes={sum(rs, r => r.minutes)} pricedMinutes={sum(rs, r => r.pricedMinutes)} />, hours: true };
  // Several permits (Session C, drawing tab 5 'Fair shares'): a column of hours per permit replaces the one Hours column
  // when more than one permit prices the time, so why a team pays more is answered in the table.
  const permitSlots = showBill && (view.pricing?.permits.length ?? 0) > 1 ? viewBillSlots(view.slots) : null;
  const byPermit = permitSlots && pricedMinutesByPermit(permitSlots);
  const clockByPermit = permitSlots && clockMinutesByPermit(permitSlots);
  const permitHourCols: Column[] = byPermit ? view.pricing!.permits.map(x => ({
    head: W.colHours, sub: x.name, hours: true,
    cell: r => <HoursCell minutes={clockByPermit!.get(r.teamId)?.get(x.id) ?? 0} pricedMinutes={byPermit.get(r.teamId)?.get(x.id) ?? 0} />,
    group: rs => <HoursCell minutes={sum(rs, r => clockByPermit!.get(r.teamId)?.get(x.id) ?? 0)} pricedMinutes={sum(rs, r => byPermit.get(r.teamId)?.get(x.id) ?? 0)} />,
  })) : [];
  const billCol: Column = { head: W.colBill, cell: r => money(billCents.get(r.teamId) ?? 0), group: rs => money(sum(rs, r => billCents.get(r.teamId) ?? 0)) };
  const columns: Column[] = moved
    ? [allCol, { head: W.colEarly, cell: r => r.early, group: rs => sum(rs, r => r.early) }, { head: facilityWord, cell: r => r.facilities, group: () => '' }, ...(showBill && !noBill ? [billCol] : [])]
    : showBill
      ? [{ ...allCol, head: W.colSlots }, ...(permitHourCols.length ? permitHourCols : [hoursCol]), ...(noBill ? [] : [billCol])]
      : [
        percent
          ? { head: W.colShare, cell: r => `${share(r.teamId)}%`, group: rs => `${Math.round(sum(rs, r => share(r.teamId)) * 100) / 100}%` }
          // A week over the same dates as the columns beside it — the whole schedule (owner 2026-11-24), not the grid's.
          : { head: W.colThisWeek, cell: r => perWeek(r.got, scheduleWeeks), group: () => '' },
        allCol,
        settings.prime ? { head: W.colPrime, cell: r => r.prime, group: rs => sum(rs, r => r.prime) } : hoursCol,
      ];

  // The week's clashes: a few each with its date and what holds it; past that, one line per kind of booking, naming who
  // holds them — a draft laid over a schedule already on the books listed 71 (owner 2026-10-13), and the grid marks each
  // one. Who is short and what is open is ONE line, the season's (`scheduleGaps`, the page's `gapLine`).
  const clashes = view.slots.filter(s => inWeek.has(s.day) && s.clash && s.heldBy);
  const clashLines = clashes.length <= CLASH_LINES_EACH
    ? clashes.map(s => CSW.schedule.clashLine(dayHead(s.day), placeOf(s.venueId, s.facilityId), s.heldBy!,
      s.heldBy!.startMs != null && s.heldBy!.endMs != null ? clashTimeRange(s.heldBy!.startMs, s.heldBy!.endMs) : null))
    : W.clashGroupLines(clashGroups(clashes));
  const t = fairness.totals;
  // ⚖ Stage 5 (hub tab 6 note cs2): the tiles say what they count — Given, Teams short of time, Clashes, Billed to teams.
  // "Given" is the club's one word for the act; its total counts a slot given while a booking holds it, so it never reads
  // "15 of 0" (small defect 1; equal to the seats when nothing clashes). "Teams short of time" counts TEAMS (the band's own
  // set), where "Short" summed pieces of time; the pieces are one tap away, in the same window as before.
  const T = CSW.schedule.tiles;
  const tiles = [
    { key: 'handed', label: T.given, value: T.of(t.handedOut, Math.max(t.givenOf ?? t.seats, t.seats)) },
    // A door to "Open slots and short teams" while anything is short (owner 2026-11-24, ruling 3) — never to an empty window.
    { key: 'short', label: T.shortTeams, value: String(shorts.size), amber: shorts.size > 0, gaps: t.short > 0 },
    { key: 'clashes', label: T.clashes, value: String(t.clashes), amber: t.clashes > 0 },
    // The door to Fair shares and the bill (13c C4): Billed to teams for a money reader (the same figure as "The bill"),
    // Open for anyone else — the fourth tile either way.
    { ...(showBill ? { key: 'bill', label: T.billed, value: noBill ? T.notBilled : money(billTotal), quiet: noBill } : { key: 'open', label: T.open, value: String(t.open) }), door: true },
  ];
  // Hours count a shared slot and a half field each half (Stage 11c Ask 3) — said once, where Hours shows and either is on
  // the schedule; "every team has 37.5 full-field hours" when they all do.
  const hoursShown = columns.some(c => c.hours);
  const halves = view.slots.some(x => x.teamIds.length > 1 || (x.teamIds.length > 0 && x.weight < 1));
  const playing = results.filter(r => r.got > 0);
  const sameHours = playing.length > 1 && playing.every(r => hours(r) === hours(playing[0])) ? String(hours(playing[0])) : null;
  // D4: a team that handed time back with no money settled still pays its bill — said where the Bill column reads it.
  const listed = new Set(results.map(r => r.teamId));
  const kept = showBill ? view.kept.filter(k => listed.has(k.teamId)).map(k => H.keptNote({ teamName: nameOf(k.teamId), count: k.count, weekday: k.weekday, cents: billCents.get(k.teamId) ?? 0, asked: k.asked, billMoved: k.billMoved })) : [];
  const notes = [
    moved ? W.movedNote : '',
    settings.prime ? W.primeNote(primeWords(settings.prime), percent && settings.prime.share === 'same') : '',
    hoursShown && halves ? W.hoursNote(sameHours) : '',
    t.held > 0 ? W.heldNote(t.held) : '',
  ].filter(Boolean).join(' ');

  // The bill's door: "The bill · 3 payments ›" once a bill rides with the schedule, else "Bill the teams ›".
  // A schedule with no bill shows no figure (6-4 ruling 2), so 13c's note that the Bill column was the permit's estimate
  // went with the column; the door makes the bill, without reopening the schedule.
  const billDoor = view.bill ? W.billDoor(view.bill.dues.length) : W.billTeamsDoor;
  return { results, bands, ordered, shorts, columns, groupsOf, withGroups, tiles, lines: clashLines, kept, notes, billDoor };
}

/**
 * THE BAND, above the views: four whole-schedule figures. ⚖ 13c Session C (C4 = A, "the page is the path"): the second
 * tile is the door to Fair shares and the bill — "The bill →" for a money reader, "Open →" for anyone else, who reaches
 * Fair shares' team detail the same way without the bill (nobody loses the view the View menu used to hold).
 */
export function FairSharesBand({ model, onOpen, onGaps }: { model: FairModel; onOpen?: () => void; /** The Short tile's door (2026-11-24). */ onGaps?: () => void }) {
  const tiles = model.tiles.map(t => ('door' in t && t.door && onOpen ? { ...t, onOpen } : 'gaps' in t && t.gaps && onGaps ? { ...t, onOpen: onGaps } : t));
  return (
    <div className={sch.fairAbove}>
      <JoinedBand label={W.fairTitle} tiles={tiles} across rowsOnPhone />
    </div>
  );
}

/** THE WEEK'S LINES, under the toolbar and above the grid: its clashes, and the season's one line on open slots and short
 *  teams (`gap`, owner 2026-11-24 — "See why ›" opens the window). `lead` (13c Session C, C2): the permit's pulled dates,
 *  said first — its first words in bold. */
export function FairSharesLines({ model, lead, gap }: {
  model: FairModel;
  lead?: { bold: string; rest: string } | null;
  gap?: { text: string; onOpen: () => void } | null;
}) {
  if (!model.lines.length && !lead && !gap) return null;
  return (
    <div className={sch.fairLines}>
      {lead && <span className={sch.fairLine}><AlertTriangle size={13} aria-hidden /><span><b>{lead.bold}</b>{lead.rest}</span></span>}
      {gap && (
        <span className={`${sch.fairLine} ${sch.gapLine}`}>
          <AlertTriangle size={13} aria-hidden />
          <span>
            {gap.text}{' '}
            <button type="button" className={sch.door} onClick={gap.onOpen}>{G.seeWhy}<ChevronRight size={13} aria-hidden /></button>
          </span>
        </span>
      )}
      {model.lines.map((line, i) => <span key={`${i}-${line}`} className={sch.fairLine}><AlertTriangle size={13} aria-hidden />{line}</span>)}
    </div>
  );
}

/** THE CARD, in the Fair shares view: Fair shares by team, the bill's door in its title row, the table and its notes. */
export function FairSharesTeams({ model, nameOf, colourOf, onBill }: {
  model: FairModel;
  nameOf: (teamId: string) => string;
  colourOf: (teamId: string) => string;
  /** The bill's door — the page passes it to a money reader only. */
  onBill?: () => void;
}) {
  const { columns, groupsOf, shorts, bands, ordered } = model;
  // Columns that share a head and each carry a sub (Hours, then a permit) read as ONE headed group: the head once on top,
  // the permit names beneath. Every other column's head spans both header rows.
  const subbed = columns.some(c => c.sub);
  const headGroups = columns.reduce<{ head: string; sub: boolean; span: number }[]>((gs, c) => {
    const last = gs[gs.length - 1];
    if (c.sub && last?.sub && last.head === c.head) last.span += 1;
    else gs.push({ head: c.head, sub: !!c.sub, span: 1 });
    return gs;
  }, []);
  // A team's row: once the club has checked, the age group said once beside its teams (a spanning cell) and the row named by
  // its label (ruling c); house league's row has an empty age cell.
  const row = (r: TeamResult, title: string, age: AgeBand<TeamResult> | null, band: string) => (
    <tr key={r.teamId} className={shorts.has(r.teamId) ? sch.amberRow : undefined}>
      {ordered && (band === PROGRAM_BAND ? <td /> : age && <AgeCell age={age} />)}
      <td className={sch.fairName}><Swatch colour={colourOf(r.teamId)} /><TeamTitle title={title} fullName={nameOf(r.teamId)} /></td>
      {columns.map((c, i) => <td key={i}>{c.cell(r)}</td>)}
    </tr>
  );
  const byId = new Map(model.results.map(r => [r.teamId, r]));
  const groupRow = (key: string) => {
    const g = groupsOf.get(key)!;
    const rs = g.teamIds.map(id => byId.get(id)!);
    return (
      <tr key={`g-${key}`} className={sch.grp}>
        <td colSpan={ordered ? 2 : 1}>{g.name}</td>
        {columns.map((c, i) => <td key={i}>{c.group(rs)}</td>)}
      </tr>
    );
  };
  const programsRow = <tr key="g-programs" className={sch.grp}><td colSpan={(ordered ? 2 : 1) + columns.length}>{W.programs}</td></tr>;
  const bandRows = (b: (typeof bands)[number]) => b.ages.flatMap(a => a.rows.map((r, i) => row(r.item, r.title, i === 0 ? a : null, b.key)));
  return (
    <section className={sch.fairCard} aria-labelledby="fair-teams-title">
      <div className={sch.fairHead}>
        <h3 id="fair-teams-title" className={sch.fairTitle}>{W.fairTeamsTitle}</h3>
        {onBill && (
          <button type="button" className={`${sch.door} ${sch.fairDoor}`} onClick={onBill}>
            {model.billDoor}<ChevronRight size={15} aria-hidden />
          </button>
        )}
      </div>
      <div className={sch.fairCols}>
        <table className={sch.fairTable}>
          <thead>
            <tr>
              {ordered && <th scope="col" rowSpan={subbed ? 2 : 1}>{TL.thAgeGroup}</th>}
              <th scope="col" rowSpan={subbed ? 2 : 1} className={sch.fairName}>{W.colTeam}</th>
              {headGroups.map((g, i) => g.sub
                ? <th key={i} scope="colgroup" colSpan={g.span} className={sch.fairGroupHead}>{g.head}</th>
                : <th key={i} scope="col" rowSpan={subbed ? 2 : 1}><span className={sch.fairHeadText}>{g.head}</span></th>)}
            </tr>
            {subbed && (
              <tr>
                {columns.filter(c => c.sub).map((c, i) => <th key={i} scope="col" className={sch.fairSubHead}><span className={sch.fairHeadText}>{c.sub}</span></th>)}
              </tr>
            )}
          </thead>
          <tbody>
            {bands.flatMap(b => [
              !model.withGroups ? null : b.key === PROGRAM_BAND ? programsRow : groupsOf.has(b.key) ? groupRow(b.key) : null,
              ...bandRows(b),
            ])}
          </tbody>
        </table>
        {(model.kept.length > 0 || model.notes) && (
          <div className={sch.fairSide}>
            {model.kept.map(k => <p key={k} className={sch.fairKept}>{k}</p>)}
            {model.notes && <p className={sch.fairNote}>{model.notes}</p>}
          </div>
        )}
      </div>
    </section>
  );
}
