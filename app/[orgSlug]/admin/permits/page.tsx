'use client';
/**
 * PERMITS — THE TIME THE CLUB HOLDS, A PLACE OF ITS OWN (⚖ Club Tier Stage 13c Session A — Ask 1 A, C1 = A, C2 = A, owner
 * 2026-11-08; drawing CLUB_TIER_STAGE13C_DRAWINGS.html, the Permits place). MOVED, not copied, from Organization › Venue
 * library's `?view=permits` (Club Tier Stage 10a; that address now lands here).
 *
 *   the place   — "Permits" in the rail between Calendar and Schedules (`kitPermitsLink`), the More sheet's lone row; the
 *                 pinned bar names it and, a one-page place, draws no tab row.
 *   the toolbar — the Fiscal year pill (the year a permit STARTS in, Ask 2), then Export (Excel, the house format) and
 *                 "+ Add permit", the one lime, for an owner or an admin (`canChangePermits`, S6·5). A year with no permits has nothing to export,
 *                 so Export is absent there, never a dead button (§296 W1).
 *   the table   — Permit (issuer · reference under it) · Where · Dates · A week · Used ("51.5 of 80 h" under it) · Cost · a
 *                 chevron, in bands In use now · Starts later · Ended. ⚖ A permit's MONEY reads only to those who hold the
 *                 club's Accounting (`canMoveClubMoney`): for anyone else the Cost column is absent.
 *   the flag    — NEW (13c): a permit whose dates off from today on took bookings says "2 dates off · 8 bookings on them" under
 *                 its name; the row opens the permit, whose window opens with the notice (`PermitWindow`). Everyone who reads
 *                 the list reads the flag, the treasurer included.
 *   ?permit=id  — opens that permit's window (the Overview's card and the notice's own doors land here).
 *
 * ⚖ THE YEAR (Scheduling end to end Stage 1, S1·1): the year pill lists every fiscal year a permit RUNS in, and a year lists the
 * permits that run in it. A permit that began in an earlier year reads "Counted in 2026" where its cost would — its money
 * stays with the year it starts in (the budget line, Pays for and the window all go by the start).
 * ⚖ NO VENUE, NO PERMIT (W1–W3): with no venue in the library the empty year says to add one first, and a saver gets the Venue
 * library as an outline door; nobody else gets a door.
 *
 * ⚖ WHO (unchanged from the Venue library's Permits view): everyone who opens the Venue library reads it (a coach never: the
 * route refuses them); the owner, an admin, a league admin and anyone granted the tournament permission save.
 * ⚠ A FAILED LOAD says so, with Try again — never an empty list.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AlertTriangle, ChevronRight, Download, FileClock, MapPin, Plus } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { hasOrgVenueLibrary } from '@/lib/plan-features';
import { moneyFetch } from '@/lib/money-fetch';
import { formatEventDateRange, formatStoredDate, tournamentToday } from '@/lib/timezone';
import { isUuid } from '@/lib/utils';
import { TabPageHeader } from '@/components/admin/kit/club/PlaceFrame';
import { CoachListToolbar } from '@/components/coaches/kit';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import {
  Callout, ClubRow, ClubRowBand, ClubRowFrame, ClubRowList, EmptyCard, LoadFailed, PageLoading, repKit, useDeferredLoad, useLatestRead,
} from '@/components/admin/kit/club/RepKit';
import { NEW_SCHEDULE_ON_A_COMPUTER, timeAskHref } from '@/lib/league-time-handoff';
import { CLUB_SCREENS_WORDS as CSW } from '@/lib/club-own-screens-words';
import { AddPermitWindow, PermitWindow, withAddedVenue, type ClubTimePointer } from '@/components/admin/kit/club/PermitWindows';
import { clubWorkbookBrand } from '@/lib/export/club-schedule-export';
import { BudgetLineHandOff } from '@/components/admin/kit/club/money/BudgetWindows';
import YearPill from '@/components/admin/kit/club/money/YearPill';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import SearchField from '@/components/shared/SearchField';
import tb from '@/components/admin/tournament/AdminToolbar.module.css';
import pm from '@/components/admin/kit/club/Permits.module.css';
import type { LibraryVenue } from '@/lib/venue-library';
import {
  PERMIT_WORDS as PW, everyFacilityWords, facilityListWords, hoursNumber, hoursWords, permitMoney, takenAlso, takenFlag, usedOfWords, usedPercent, usedRatio,
} from '@/lib/permit-words';
import { buildFilename, downloadXLSX } from '@/lib/export';
import type { PermitListRow, PermitsYearRead } from '@/lib/permit-server';
import LoadingState from '@/components/shared/LoadingState';
import VenueName from '@/components/admin/kit/club/VenueName';
import { useClubBrief } from '@/components/admin/kit/club/ClubBriefProvider';
import PageNotice, { saidDone, saidFailed, useNotice, type Notice } from '@/components/shared/PageNotice';

/** A window over the page, and the windows opened from it (3d's door rule: each × goes back one level). */
type Level =
  | { kind: 'permit'; id: string; edit?: boolean; said?: Notice | null; clubTimePointer?: ClubTimePointer | null; focusDay?: string | null }
  | { kind: 'line'; lineId: string; yearKey: string };

/** "Lions Park · Diamond 2" — where a permit holds time, a line per venue. A whole venue says the permit form's own noun,
 *  "Lions Park · every diamond" (6-4 ruling 5, ask 2 A: `everyFacilityWords`); `kindsOf` reads the venue library. */
const whereLines = (p: PermitListRow, kindsOf: (venueId: string) => readonly string[]) =>
  // dot-join-ok: a quiet caption of two, the venue and its fields (6-4 ruling 5)
  p.where.map(w => `${w.venueName} · ${w.facilities ? facilityListWords(w.facilities) : everyFacilityWords(kindsOf(w.venueId))}`);

/** A permit's "Venue · Fields" line with the venue's name a link to its page (Club seats Stage 1C, ruling 4); the row opens on a
 *  click too, so the link stops it. Only the desktop column links: the phone row is one link. */
const linkedWhere = (p: PermitListRow, line: string | undefined, i: number) => {
  const w = p.where[i];
  if (!line || !w || !line.startsWith(w.venueName)) return line;
  return <><VenueName venueId={w.venueId} name={w.venueName} />{line.slice(w.venueName.length)}</>;
};

/** The state of a permit on the day, said once as a band. */
function bandOf(p: PermitListRow, today: string): 'now' | 'later' | 'ended' {
  if (p.startsOn > today) return 'later';
  if (p.endsOn < today) return 'ended';
  return 'now';
}
const BANDS: { id: 'now' | 'later' | 'ended'; label: string }[] = [
  { id: 'now', label: PW.bandNow }, { id: 'later', label: PW.bandLater }, { id: 'ended', label: PW.bandEnded },
];

export default function PermitsPage() {
  const { currentOrg, loading: orgLoading } = useOrg();
  // dot-join-ok: the browser tab names the tab, then its place (a title, not a list of facts)
  usePageTitle(`Permits · ${PW.placeTitle}`);
  const isPhone = useIsPhone();
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const slug = currentOrg?.slug ?? '';
  const q = `orgSlug=${encodeURIComponent(slug)}`;
  const planAllowed = hasOrgVenueLibrary(currentOrg?.planId);
  // The club's first permit grows the place's Setup tab, its last one takes it away (Club seats Stage 2C, ruling 9): the
  // provider's own read (`permitsSetup`, beside the brief) asks again on every add and delete.
  const { reload: reloadBrief } = useClubBrief();

  const [permits, setPermits] = useState<PermitsYearRead | null>(null);
  const [failed, setFailed] = useState(false);
  // ⚖ The fiscal year and the Venue pill live in the address (Club seats 1B, rulings 10 and 12): a venue's Permits count lands
  // here set to that venue and year, and a reload keeps them. The search is the page's own (a narrowing as you type).
  const year = search.get('year');
  const venueAsked = search.get('venue');
  const venueFilter = venueAsked && isUuid(venueAsked) ? venueAsked : 'all';
  const [query, setQuery] = useState('');
  /** One address change: the pills that rode it, others kept. */
  const setAddress = (patch: Record<string, string | null>) => {
    const params = new URLSearchParams(search.toString());
    for (const [k, v] of Object.entries(patch)) if (v) params.set(k, v); else params.delete(k);
    // A permit asked for once (`?permit=`, `?day=`) was spent when it opened: a pill change never reopens it.
    params.delete('permit'); params.delete('day');
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const setYear = (y: string) => setAddress({ year: y });
  const [stack, setStack] = useState<Level[]>([]);
  const [adding, setAdding] = useState(false);
  const [said, setSaid] = useNotice();

  const beginRead = useLatestRead();
  const load = useCallback(async () => {
    if (!slug || !planAllowed) return;
    const current = beginRead();
    // org-slug-ok: `q` is built from the org context's slug above
    const r = await moneyFetch<PermitsYearRead>(`/api/admin/org/permits?${q}${year ? `&year=${encodeURIComponent(year)}` : ''}`).catch(() => null);
    if (!current()) return;
    if (!r?.ok) { setFailed(true); return; }
    setFailed(false);
    setPermits(r.data);
  }, [slug, planAllowed, q, year, beginRead]);
  useDeferredLoad(!orgLoading && !!slug, load);

  // The club's venues, for a permit's form (the library's one read; Add permit offers them, the window reads them).
  const [venues, setVenues] = useState<LibraryVenue[] | null>(null);
  const loadVenues = useCallback(async () => {
    if (!slug || !planAllowed) return;
    // org-slug-ok: `q` is built from the org context's slug above
    const r = await moneyFetch<{ venues: LibraryVenue[] }>(`/api/admin/org/venues?${q}&library=1`).catch(() => null);
    if (r?.ok) setVenues(r.data.venues);
  }, [slug, planAllowed, q]);
  useDeferredLoad(!orgLoading && !!slug, loadVenues);
  /** A venue's facility kinds, for its whole-venue noun (until the library lands, "every facility"). */
  const kindsOf = (venueId: string) => venues?.find(v => v.id === venueId)?.facilities.map(f => f.facilityType) ?? [];

  // ?permit=<id> opens that permit once (the Overview's card and the notice's doors land here).
  // ?day=YYYY-MM-DD (the calendar's "See the permit") opens it on that date off, highlighted.
  const askedFor = search.get('permit');
  const askedDay = search.get('day');
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !askedFor || !isUuid(askedFor)) return;
    opened.current = true;
    setStack([{ kind: 'permit', id: askedFor, focusDay: askedDay && /^\d{4}-\d{2}-\d{2}$/.test(askedDay) ? askedDay : null }]);
  }, [askedFor, askedDay]);

  const today = tournamentToday();
  // Search and the Venue pill show only once the club has permits (ruling 12): a club with none sees nothing new.
  const hasPermits = (permits?.permits.length ?? 0) > 0;
  const permitVenues = useMemo(() => {
    const seen = new Map<string, string>();
    for (const p of permits?.permits ?? []) for (const w of p.where) if (!seen.has(w.venueId)) seen.set(w.venueId, w.venueName);
    // A venue asked for by its link that holds nothing this year is still offered, so the pill says what it is set to.
    if (venueFilter !== 'all' && !seen.has(venueFilter)) {
      const v = venues?.find(x => x.id === venueFilter);
      if (v) seen.set(v.id, v.name);
    }
    return [...seen.entries()].map(([id, label]) => ({ id, label })).sort((a, b) => a.label.localeCompare(b.label, 'en-CA', { numeric: true }));
  }, [permits, venues, venueFilter]);
  const permitList = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows = (permits?.permits ?? []).filter(p => (venueFilter === 'all' || p.where.some(w => w.venueId === venueFilter))
      && (!needle || [p.name, p.issuer, p.reference, ...p.where.map(w => w.venueName)].some(x => x?.toLowerCase().includes(needle))));
    return BANDS.flatMap(b => rows.filter(p => bandOf(p, today) === b.id));
  }, [permits, today, venueFilter, query]);
  const narrowed = venueFilter !== 'all' || query.trim() !== '';
  const money = !!permits?.canMoney;

  const top = stack[stack.length - 1] ?? null;
  const below = stack[stack.length - 2] ?? null;
  // A permit's one-time asks (open in its form, a notice) are spent once it is covered: back on top, it reads (/review 10a).
  const spent = (l: Level): Level => (l.kind === 'permit' ? { ...l, edit: false, said: null, clubTimePointer: null, focusDay: null } : l);
  const push = (l: Level) => { setSaid(null); setStack(s => [...s.map(spent), l]); };
  const pop = () => setStack(s => s.slice(0, -1));
  const swapTop = (l: Level) => setStack(s => [...s.slice(0, -1), l]);
  const openFromPage = (l: Level) => { setSaid(null); setStack([l]); };
  const close = () => setStack([]);

  async function exportPermits() {
    if (!permits) return;
    try {
      const headers = ['Permit', 'Issuer', 'Reference', 'Where', 'From', 'To', 'A week (h)', 'Held (h)', 'Booked (h)', 'Used', ...(money ? ['Cost'] : [])];
      const rows = permitList.map(p => [
        p.name, p.issuer ?? '', p.reference ?? '', whereLines(p, kindsOf).join('; '), p.startsOn, p.endsOn,
        hoursNumber(p.weekMinutes), hoursNumber(p.heldMinutes), hoursNumber(p.bookedMinutes),
        usedRatio(p.bookedMinutes, p.heldMinutes),
        // A permit that began in an earlier year is counted there: its Cost cell is empty here (S1·1).
        ...(money ? [p.countedIn ? null : p.cost ?? null] : []),
      ]);
      const brand = await clubWorkbookBrand(q);
      await downloadXLSX(buildFilename({ org: slug, dataset: 'permits', scope: permits.year.name }, 'xlsx'), headers, rows, 'Permits', {
        columnNumFmts: headers.map(h => (h.endsWith('(h)') ? '0.0#' : h === 'Used' ? '0%' : h === 'Cost' ? '$#,##0.00' : undefined)),
        masthead: {
          title: `${currentOrg?.name ?? ''} · Permits`,
          // A narrowed list exports as shown (the catalog's respectsCurrentFilters), and the file says so.
          subtitle: PW.exportSubtitle(permits.year.name, permitList.filter(p => p.countedIn).length, permitList.length)
            + (narrowed ? PW.exportNarrowed(permitVenues.find(v => v.id === venueFilter)?.label ?? null, query.trim()) : ''),
          meta: `As at ${formatStoredDate(today, { longMonth: true })}`,
          logoDataUrl: brand.logoDataUrl,
        },
        notes: [{ runs: [
          { text: 'A week', bold: true }, { text: ': the hours held in one week. ' },
          { text: 'Held', bold: true }, { text: ': over the permit’s dates, less its dates off. ' },
          { text: 'Booked', bold: true }, { text: ': every program’s bookings inside the permit’s hours, each hour counted once.' },
        ] }],
        footer: brand.footer,
        print: brand.print,
      });
    } catch {
      setSaid(saidFailed('The file couldn’t be made. Please try again.'));
    }
  }

  // The toolbar's two doors: at a desk they end the toolbar line (specimen 1); on a phone they are the head's two icons,
  // never a row of their own (specimen 13 — /design 10a).
  const doors = (
    <>
      {permitList.length > 0 && (
        <button type="button" className={`btn btn-outline${isPhone ? ` ${ck.iconOnlyPhone}` : ''}`} onClick={() => void exportPermits()}
          aria-label="Export">
          <Download size={15} aria-hidden /><span className={ck.btnWord}>Export</span>
        </button>
      )}
      {!!permits?.canSave && (
        <button type="button" className={`btn btn-lime${isPhone ? ` ${ck.iconOnlyPhone}` : ''}`} onClick={() => { setSaid(null); setAdding(true); }}
          aria-label={PW.addButton} id="org-permit-add-btn" disabled={!venues}>
          <Plus size={15} aria-hidden /><span className={ck.btnWord}>{PW.addButton}</span>
        </button>
      )}
    </>
  );
  const header = <TabPageHeader title={PW.placeTitle} inlineActions actions={planAllowed && isPhone && permits ? doors : undefined} />;

  if (orgLoading) return <PageLoading header={header} label="Loading the club’s permits…" />;
  if (!planAllowed) {
    return (
      <div className={ck.pageWide}>
        {header}
        <EmptyCard icon={<MapPin size={28} aria-hidden />} title="Permits aren’t on your plan">{PW.planLocked}</EmptyCard>
      </div>
    );
  }

  /** "2 dates off · 8 bookings on them" — the row's flag (13c), only while its dates off still hold bookings. */
  const flagOf = (p: PermitListRow) => {
    const t = permits?.taken?.[p.id];
    if (!t?.bookings) return null;
    return <span className={pm.takenFlag}><AlertTriangle size={13} aria-hidden />{takenFlag(t.dates, t.bookings)}{t.also && <small>{takenAlso(t.also.bookings, t.bookings, t.also.permits)}</small>}</span>;
  };

  const table = permits && (
    <>
      <div className={`${repKit.tableFrame} ${repKit.deskOnly}`}>
        <table className={repKit.table} aria-label="Permits">
          <thead>
            <tr>
              <th scope="col">{PW.colPermit}</th>
              <th scope="col">{PW.colWhere}</th>
              <th scope="col">{PW.colDates}</th>
              <th scope="col" className={repKit.num}>{PW.colWeek}</th>
              <th scope="col" className={repKit.num}>{PW.colUsed}</th>
              {money && <th scope="col" className={repKit.num}>{PW.colCost}</th>}
              <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
            </tr>
          </thead>
          <tbody>
            {BANDS.map(b => {
              const rows = permitList.filter(p => bandOf(p, today) === b.id);
              if (!rows.length) return null;
              return [
                <tr key={`band-${b.id}`} className={repKit.band}><td colSpan={money ? 7 : 6}>{b.label}</td></tr>,
                ...rows.map(p => {
                  const where = whereLines(p, kindsOf);
                  return (
                    <tr key={p.id} className={repKit.rowOpens} onClick={() => { if (window.getSelection()?.toString()) return; openFromPage({ kind: 'permit', id: p.id }); }}>
                      <td>
                        <button type="button" className={`${repKit.nameButton} ${repKit.nameLink}`} onClick={e => { e.stopPropagation(); openFromPage({ kind: 'permit', id: p.id }); }}>{p.name}</button>
                        {(p.issuer || p.reference) && <span className={repKit.cellSub}>{[p.issuer, p.reference].filter(Boolean).join(' · ')}</span>}
                        {flagOf(p)}
                      </td>
                      <td>{linkedWhere(p, where[0], 0)}{where.slice(1).map((w, i) => <span key={w} className={repKit.cellSub}>{linkedWhere(p, w, i + 1)}</span>)}</td>
                      <td>{formatEventDateRange(p.startsOn, p.endsOn, true)}</td>
                      <td className={repKit.num}>{hoursWords(p.weekMinutes)}</td>
                      <td className={repKit.num}>{usedPercent(p.bookedMinutes, p.heldMinutes)}<span className={repKit.cellSub}>{usedOfWords(p.bookedMinutes, p.heldMinutes)}</span></td>
                      {money && <td className={`${repKit.num}${p.cost == null || p.countedIn ? ` ${repKit.dim}` : ''}`}>{p.cost == null ? '—' : p.countedIn ? PW.countedIn(p.countedIn) : permitMoney(p.cost)}</td>}
                      <td className={repKit.go}><span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span></td>
                    </tr>
                  );
                }),
              ];
            })}
          </tbody>
        </table>
      </div>
      <div className={repKit.phoneOnly}>
        <ClubRowFrame>
          {BANDS.map(b => {
            const rows = permitList.filter(p => bandOf(p, today) === b.id);
            if (!rows.length) return null;
            return (
              <ClubRowList key={b.id} inset label={b.label}>
                <ClubRowBand>{b.label}</ClubRowBand>
                {rows.map(p => (
                  <ClubRow key={p.id} as="button" aria-haspopup="dialog" onClick={() => openFromPage({ kind: 'permit', id: p.id })} title={p.name} chevron
                    caption={(
                      <>
                        {(p.issuer || p.reference) && <span className={pm.capLine}>{[p.issuer, p.reference].filter(Boolean).join(' · ')}</span>}
                        <span className={pm.capLine}>
                          {[formatEventDateRange(p.startsOn, p.endsOn, true), `${hoursWords(p.weekMinutes)} a week`,
                            p.startsOn <= today ? `${usedPercent(p.bookedMinutes, p.heldMinutes)} used` : '', money && p.cost != null ? (p.countedIn ? PW.countedIn(p.countedIn) : permitMoney(p.cost)) : '']
                            .filter(Boolean).join(' · ')}
                        </span>
                        {flagOf(p)}
                      </>
                    )} />
                ))}
              </ClubRowList>
            );
          })}
        </ClubRowFrame>
      </div>
    </>
  );

  // ── The windows, a level at a time ──
  const permitSteps = (id: string) => {
    if (stack.length !== 1) return undefined;
    const at = permitList.findIndex(p => p.id === id);
    if (at < 0 || permitList.length < 2) return undefined;
    const stepTo = (p: PermitListRow | undefined) => (p ? { name: p.name, onStep: () => swapTop({ kind: 'permit', id: p.id }) } : null);
    return { prev: stepTo(permitList[at - 1]), next: stepTo(permitList[at + 1]), position: `${at + 1} of ${permitList.length}`, noun: 'permit' };
  };

  return (
    <div className={ck.pageWide}>
      {header}
      {/* Toolbar Rules, Rule 7: the search and the Venue pill are narrowings, so they sit in `filters` (right of the gap, before
          Export); the year is the lens and stays left. (The drawing put them beside the year; the shipped rule decides.) */}
      <CoachListToolbar actions={isPhone ? undefined : doors}
        filters={hasPermits ? (
          <>
            {!isPhone && <SearchField value={query} onChange={setQuery} label={PW.searchPermits} />}
            <SingleSelectDropdown label={PW.venuePill} restQuiet restValue="all" value={venueFilter}
              options={[{ id: 'all', label: PW.everyVenue }, ...permitVenues]}
              onChange={v => { setStack([]); setAddress({ venue: v === 'all' ? null : v }); }} />
          </>
        ) : undefined}>
        {permits && <YearPill year={permits.year.key} years={permits.years} onChange={y => { setStack([]); setYear(y); }} />}
      </CoachListToolbar>
      {hasPermits && isPhone && (
        <div className={tb.phoneSearchRow}>
          <SearchField value={query} onChange={setQuery} label={PW.searchPermits} layout="fill" />
        </div>
      )}

      {failed ? (
        <LoadFailed title={PW.loadFailed} onRetry={() => void load()} />
      ) : !permits ? (
        <LoadingState label="Loading the club’s permits…" />
      ) : permitList.length === 0 && narrowed && hasPermits ? (
        <EmptyCard icon={<FileClock size={28} aria-hidden />} title={PW.noneMatch}
          action={<button type="button" className="btn btn-outline" onClick={() => { setQuery(''); setAddress({ venue: null }); }}>{PW.clearFilters}</button>}>
          {PW.noneMatchBody(permits.year.name)}
        </EmptyCard>
      ) : permitList.length === 0 ? (<>
        {/* Sent here by "Give house league time" with no permit at the club (`?for=league`, owner 2026-11-27): say why, above
            the empty year's own next step (a venue first, or Add permit). Gone once the year has a permit, and only on the year
            they land on (the current one), never a past year picked from the pill, and only to someone who can add the permit it
            asks for (a typed address never tells a reader to add one) (/review). */}
        {/* ⚖ Stage 5 (ask 11): never "house league's time comes from a permit" (time can be typed) — the one door that gives it. */}
        {search.get('for') === 'league' && permits.year.current && permits.canSave && (
          <Callout role="note"><b>{CSW.noPermit.giveLeague}</b>{' '}{isPhone ? NEW_SCHEDULE_ON_A_COMPUTER : <Link href={timeAskHref(`/${slug}/admin`, { kind: 'new', permitId: null })}>{CSW.noPermit.newSchedule} ›</Link>}</Callout>
        )}
        {venues && venues.length === 0 && permits.canSave ? (
          // No venue, no permit (W1–W3): the Venues tab is the way in, as an outline door for those who can add a permit —
          // Add permit stays the screen's one lime. Someone who only reads permits (a league admin, S6·5) is never told to add
          // one: they get the plain card below (/review 2026-11-30).
          <EmptyCard icon={<FileClock size={28} aria-hidden />} title={PW.emptyNoVenueTitle}
            action={<Link href={`/${slug}/admin/permits/venues`} className="btn btn-outline">{PW.venueLibraryDoor}</Link>}>
            {PW.emptyNoVenueBody}
          </EmptyCard>
        ) : (
          // No door of its own: Add permit is the screen's one lime, at the top (/design 10a).
          <EmptyCard icon={<FileClock size={28} aria-hidden />} title={PW.emptyTitle}>
            {venues ? PW.emptyBodyReady : PW.emptyBody}
          </EmptyCard>
        )}
      </>) : table}

      {top?.kind === 'permit' && (
        <PermitWindow
          key={top.id}
          q={q}
          orgSlug={slug}
          orgName={currentOrg?.name ?? ''}
          permitId={top.id}
          venues={venues ?? undefined}
          steps={permitSteps(top.id)}
          startEditing={!!top.edit}
          said={top.said ?? null}
          clubTimePointer={top.clubTimePointer ?? null}
          focusDay={top.focusDay ?? null}
          onSaidDone={() => setStack(s => s.map((l, i) => (i === s.length - 1 && l.kind === 'permit' ? { ...l, said: null } : l)))}
          fromLine={below?.kind === 'line'}
          onOpenLine={(lineId, yearKey) => push({ kind: 'line', lineId, yearKey })}
          onChanged={() => void load()}
          onRenewed={(id, name) => {
            void load();
            swapTop({ kind: 'permit', id, edit: true, said: saidDone(PW.renewed(name)) });
          }}
          onDeleted={name => { setStack([]); setSaid(saidDone(PW.deleted(name))); void load(); reloadBrief(); }}
          onClose={stack.length > 1 ? pop : close}
        />
      )}
      {top?.kind === 'line' && (
        <BudgetLineHandOff q={q} orgSlug={slug} lineId={top.lineId} yearKey={top.yearKey}
          onOpenPermit={id => push({ kind: 'permit', id })} onClose={pop} />
      )}
      {adding && venues && (
        <AddPermitWindow q={q} venues={venues} money={money}
          // A venue added from a block's "＋ Add a venue" (S1·2) joins the page's list: the permit it opens next, the next Add
          // permit and the empty year's "Add a venue first" all know it without a reload.
          onVenueAdded={v => setVenues(vs => (vs ? withAddedVenue(vs, v) : [v]))}
          onClose={() => setAdding(false)}
          onAdded={(id, name, startsOn, note, clubTimePointer) => {
            setAdding(false);
            setSaid(saidDone(PW.added(name)));
            reloadBrief();
            // The new permit may start in another fiscal year: the list follows it to the year it starts in.
            const yearOf = [...(permits?.years ?? [])].map(y => y.key).filter(k => k <= startsOn).sort().pop() ?? null;
            // A narrowed list would hide the permit just added behind its window: the search and the Venue pill clear.
            const moved = !!yearOf && yearOf !== permits?.year.key;
            setQuery('');
            if (moved || venueFilter !== 'all') setAddress({ ...(moved ? { year: yearOf } : {}), venue: null });
            if (!moved) void load();
            openFromPage({ kind: 'permit', id, said: note ? saidFailed(note) : null, clubTimePointer: clubTimePointer ?? null });
          }} />
      )}
      {said && <PageNotice notice={said} />}
    </div>
  );
}
