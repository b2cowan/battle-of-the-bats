'use client';
/**
 * Permits & venues › Venues › A VENUE'S PAGE (Club seats Stage 1 Session 1B — drawing "A venue's page", rulings 4, 5, 6, 8a,
 * 10, 12b; owner 2026-12-18). The page is where a venue is READ; the list's row opens it.
 *
 *   the header  — "← Venues" and the venue's name in the bar (an Archived chip once archived), no tab row (a record one level
 *                 down). The toolbar: the address with Open in Maps, then Print this week (desktop, a week with bookings),
 *                 Close a place (owner, Admins, league admins — 8a: here and on the Venues toolbar, never on Permits) and
 *                 Edit, which opens today's venue window straight into its form (a list of one: no Previous · Next).
 *   left        — THIS WEEK (rulings 5, 6): Day · Time · Facility · Booking, up to eight rows, then "and N more"; week arrows
 *                 carry the week in the address (`?week=`), so a link from another week lands on it; the door to the
 *                 Calendar set to this venue for someone who opens the Calendar. Who each booking names is the server's
 *                 (`/api/admin/org/venues/week`): the reader's own programs linked, the rest as the venue window names them,
 *                 a club event unnamed unless they open Events, a team outside their levels "A team" (owner 2026-12-18).
 *                 PERMITS HERE (ruling 10): this fiscal year's permits at the venue — the Permits view's own list, so the
 *                 Venues column's count and this list are one set — each with its hours a week HERE, its cost only for
 *                 someone who handles money ("time to all, money to accounting", 2026-10-11).
 *   right       — Facilities (each with its upcoming count), Booked this season, Details (bookings contact, notes).
 *   the foot    — Archive (anything books it) / Bring back (archived) / Delete (nothing books it, red, asking first) — the
 *                 window's own doors and questions, for whoever saves.
 * On a phone: no Print, no Booked this season or Details (the drawing's phone frame); the rows stack.
 * ⚠ A venue this reader can't open never links here (`canReadVenueLibrary` gates the place's layout and both reads); an id
 * the club doesn't hold says so, with the way back.
 */
import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Archive, ArchiveRestore, ChevronRight, CloudRain, MapPin, Pencil, Printer } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { hasOrgVenueLibrary } from '@/lib/plan-features';
import { jsonInit, moneyFetch, refusalText } from '@/lib/money-fetch';
import { addCalendarDays, formatEventDateRange, formatStoredDate, formatWeekRange, tournamentToday } from '@/lib/timezone';
import { useHandNamedPlace } from '@/components/admin/AdminBarPlace';
import { TabPageHeader } from '@/components/admin/kit/club/PlaceFrame';
import { CoachListToolbar, kit } from '@/components/coaches/kit';
import { ScheduleDateNav } from '@/components/coaches/ScheduleCalendarViews';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import {
  ClubRow, ClubRowFrame, ClubRowList, EmptyCard, LoadFailed, openRowLink, PageLoading, RecordAction, RecordDelete, RepChip, repKit,
  useDeferredLoad, useLatestRead,
} from '@/components/admin/kit/club/RepKit';
import { VenueQuestion, VenueWindow } from '@/components/admin/kit/club/VenueLibraryWindows';
import ClosePlaceWindow from '@/components/admin/kit/club/places/ClosePlaceWindow';
import { CLOSE_WORDS as CW, canClosePlace } from '@/lib/place-closure-window';
import { getMapsUrl } from '@/components/LocationLink';
import own from '@/components/admin/kit/club/VenueLibrary.module.css';
import vp from '@/components/admin/kit/club/VenuePage.module.css';
import fy from '@/components/admin/kit/club/money/FiscalYear.module.css';
import { FACILITY_TYPE_LABELS } from '@/lib/types';
import { sectionsOf, splitReadWords } from '@/lib/field-parts';
import split from '@/components/admin/kit/club/VenueSplit.module.css';
import {
  NO_USAGE, VENUE_LIBRARY_WORDS as LW, seasonUseWords, tournamentUseWords, type LibraryVenue, type VenueUsage,
} from '@/lib/venue-library';
import { PERMIT_WORDS as PW, hoursWords, permitMoney } from '@/lib/permit-words';
import type { PermitListRow, PermitsYearRead, VenuePermitCounts } from '@/lib/permit-server';
import { VENUES_TAB_LABEL, venuesHref } from '@/lib/admin-kit-nav';
import {
  VENUE_PAGE_WORDS as W, VENUE_WEEK_ROWS, venueDayWords, venueWeekDocument, venueWeekStart, type VenueWeekRead, type VenueWeekRow,
} from '@/lib/venue-week';
import LoadingState from '@/components/shared/LoadingState';
import PageNotice, { saidDone, useNotice } from '@/components/shared/PageNotice';

interface LibraryRead { venues: LibraryVenue[]; usage: Record<string, VenueUsage>; permitCounts?: VenuePermitCounts | null; canSave: boolean }

const kindWord = (k: string) => FACILITY_TYPE_LABELS[k as keyof typeof FACILITY_TYPE_LABELS] ?? 'Other';

export default function VenuePage() {
  const { currentOrg, loading: orgLoading, userRole, userCapabilities, limitedToTeamGroups } = useOrg();
  const { venueId } = useParams<{ venueId: string }>();
  const router = useRouter();
  const search = useSearchParams();
  const isPhone = useIsPhone();
  const slug = currentOrg?.slug ?? '';
  const q = `orgSlug=${encodeURIComponent(slug)}`;
  const base = `/${slug}/admin`;
  const listHref = venuesHref(base);
  const planAllowed = hasOrgVenueLibrary(currentOrg?.planId);
  const askedWeek = search.get('week');

  const [read, setRead] = useState<LibraryRead | null>(null);
  const [failed, setFailed] = useState(false);
  const [permits, setPermits] = useState<PermitsYearRead | null>(null);
  const [week, setWeek] = useState<VenueWeekRead | null>(null);
  const [weekFailed, setWeekFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState<'archive' | 'delete' | null>(null);
  const [closing, setClosing] = useState(false);
  const [said, setSaid] = useNotice();
  const [actionError, setActionError] = useState('');
  const [restoring, setRestoring] = useState(false);
  const [printing, setPrinting] = useState(false);

  const beginRead = useLatestRead();
  const load = useCallback(async () => {
    if (!slug || !planAllowed) return;
    const current = beginRead();
    // org-slug-ok: `q` is built from the org context's slug above
    const [lib, year] = await Promise.all([
      moneyFetch<LibraryRead>(`/api/admin/org/venues?${q}&library=1`).catch(() => null),
      // The Permits view's own list for this fiscal year (its default year): the cost rides it for a money reader only.
      moneyFetch<PermitsYearRead>(`/api/admin/org/permits?${q}`).catch(() => null),
    ]);
    if (!current()) return;
    if (!lib?.ok) { setFailed(true); return; }
    setFailed(false);
    setRead(lib.data);
    // A failed permits read leaves its section quiet, never the page (the library's own rule).
    setPermits(year?.ok ? year.data : null);
  }, [slug, planAllowed, q, beginRead]);
  useDeferredLoad(!orgLoading && !!slug, load);

  const beginWeek = useLatestRead();
  const loadWeek = useCallback(async () => {
    if (!slug || !planAllowed || !venueId) return;
    const current = beginWeek();
    // org-slug-ok: `q` is built from the org context's slug above
    const r = await moneyFetch<VenueWeekRead>(`/api/admin/org/venues/week?${q}&venue=${encodeURIComponent(venueId)}${askedWeek ? `&week=${encodeURIComponent(askedWeek)}` : ''}`).catch(() => null);
    if (!current()) return;
    setWeekFailed(!r?.ok);
    setWeek(r?.ok ? r.data : null);
  }, [slug, planAllowed, venueId, askedWeek, q, beginWeek]);
  // Read again whenever the week in the address changes (`loadWeek` changes with it).
  useDeferredLoad(!orgLoading && !!slug, loadWeek);

  const venue = useMemo(() => read?.venues.find(v => v.id === venueId) ?? null, [read, venueId]);
  usePageTitle(venue?.name ?? VENUES_TAB_LABEL);
  const archived = !!venue && !venue.isActive;
  const canSave = !!read?.canSave;
  const canEdit = canSave && !archived;
  // ⚖ Club seats Stage 3, ruling 13 (owner 2026-12-21): the Fields and permits holder closes a place too.
  const canClose = canClosePlace({ role: userRole, capabilities: userCapabilities, limited: limitedToTeamGroups }) && !archived;
  const usage = (venue && read?.usage[venue.id]) || NO_USAGE;
  const backTo = { href: listHref, label: VENUES_TAB_LABEL };
  useHandNamedPlace(venue ? { title: venue.name, back: backTo, chip: archived ? <RepChip>{W.archivedChip}</RepChip> : undefined } : null);

  const here = useMemo<PermitListRow[]>(() => (permits?.permits ?? []).filter(p => p.where.some(w => w.venueId === venueId)), [permits, venueId]);
  const money = !!permits?.canMoney;
  const permitsHref = `${base}/permits?venue=${encodeURIComponent(venueId)}${permits ? `&year=${encodeURIComponent(permits.year.key)}` : ''}`;
  const calendarHref = (day: string) => `${base}/calendar?day=${day}&venue=${encodeURIComponent(venueId)}`;
  // The arrows step from the week ASKED (the address), not the last week read: two quick presses step twice, and a week
  // that failed to read can still be stepped away from.
  const shownFrom = venueWeekStart(askedWeek, tournamentToday());
  const goWeek = (monday: string) => {
    // The week rides the address (ruling 5): a link from a booking in another week lands on it, and a reload keeps it.
    const params = new URLSearchParams(search.toString());
    params.set('week', monday);
    router.replace(`${base}/permits/venues/${encodeURIComponent(venueId)}?${params.toString()}`, { scroll: false });
  };

  async function restore(v: LibraryVenue) {
    if (restoring) return;
    setRestoring(true);
    setActionError('');
    // org-slug-ok: `q` is built from the org context's slug above
    const r = await moneyFetch(`/api/admin/org/venues?${q}`, jsonInit('POST', { action: 'restore-venue', id: v.id })).catch(() => null);
    setRestoring(false);
    if (!r?.ok) { setActionError(refusalText(r?.data, 'That venue couldn’t be brought back. Check your connection and try again.')); return; }
    setSaid(saidDone(LW.broughtBack(v.name)));
    void load();
  }

  async function printWeek(v: LibraryVenue, w: VenueWeekRead) {
    if (printing) return;
    setPrinting(true);
    try {
      // The sheet prints exactly the rows the server named for this reader (/legal 2026-12-18 MUST 1–3): made here, saved to
      // this computer, never stored or sent.
      const [{ clubWorkbookBrand }, { DEFAULT_PDF_SETTINGS, downloadPDF }, { buildFilename }] = await Promise.all([
        import('@/lib/export/club-schedule-export'), import('@/lib/export/pdf'), import('@/lib/export/table'),
      ]);
      const brand = await clubWorkbookBrand(q);
      const doc = venueWeekDocument(w.rows);
      await downloadPDF(
        buildFilename({ org: slug, dataset: 'venue-week', scope: `${v.name} ${w.from}` }, 'pdf'),
        v.name,
        formatWeekRange(w.from, w.to),
        doc.headers,
        [],
        { ...DEFAULT_PDF_SETTINGS, ...(brand.settings ?? {}) },
        {
          identity: currentOrg?.name,
          shape: { orientation: 'portrait', density: 'compact' },
          groups: doc.groups,
          notes: [{ text: W.printedBy(currentOrg?.name ?? 'the club', formatStoredDate(tournamentToday())) }],
        },
      );
    } finally {
      setPrinting(false);
    }
  }

  const header = (
    <TabPageHeader backTo={backTo} title={venue?.name ?? VENUES_TAB_LABEL}
      titleChips={archived ? <RepChip>{W.archivedChip}</RepChip> : null} />
  );

  if (orgLoading) return <PageLoading header={header} label="Loading the venue…" />;
  if (!planAllowed) {
    return (
      <div className={ck.pageWide}>
        {header}
        <EmptyCard icon={<MapPin size={28} aria-hidden />} title="Venues aren’t on your plan">{LW.planLocked}</EmptyCard>
      </div>
    );
  }
  if (failed) return <div className={ck.pageWide}>{header}<LoadFailed title={LW.loadFailed} onRetry={() => void load()} /></div>;
  if (!read) return <div className={ck.pageWide}>{header}<LoadingState label="Loading the venue…" /></div>;
  if (!venue) {
    return (
      <div className={ck.pageWide}>
        {header}
        <EmptyCard icon={<MapPin size={28} aria-hidden />} title={W.notFoundTitle}
          action={<Link className="btn btn-outline" href={listHref}>{VENUES_TAB_LABEL}</Link>}>
          {W.notFoundBody}
        </EmptyCard>
      </div>
    );
  }

  // The week read is drawn only once it is the week asked: a step shows Loading, never the last week's rows under the new span.
  const weekNow = week && week.from === shownFrom ? week : null;
  const rows = weekNow?.rows ?? [];
  const shown = rows.slice(0, VENUE_WEEK_ROWS);
  const more = rows.length - shown.length;
  const facilities = [...venue.facilities].sort((a, b) => a.displayOrder - b.displayOrder);

  const buttons = (
    <>
      {isPhone && venue.address && (
        <a className="btn btn-outline" href={getMapsUrl(venue.address)} target="_blank" rel="noopener noreferrer"><MapPin size={15} aria-hidden />Open in Maps</a>
      )}
      {!isPhone && weekNow && rows.length > 0 && (
        <button type="button" className="btn btn-outline" disabled={printing} onClick={() => void printWeek(venue, weekNow)}>
          <Printer size={15} aria-hidden />{W.printWeek}
        </button>
      )}
      {canClose && (
        <button type="button" className="btn btn-outline" onClick={() => { setSaid(null); setClosing(true); }}>
          <CloudRain size={15} aria-hidden />{CW.door}
        </button>
      )}
      {canEdit && (
        <button type="button" className="btn btn-outline" aria-haspopup="dialog" onClick={() => { setSaid(null); setEditing(true); }}>
          <Pencil size={15} aria-hidden />{W.edit}
        </button>
      )}
    </>
  );

  const bookingCell = (r: VenueWeekRow) => (
    <>
      {r.href ? <Link className={repKit.nameLink} href={r.href}>{r.who}</Link> : <span className={vp.bookingName}>{r.who}</span>}
      {r.sub && <span className={repKit.cellSub}>{r.sub}</span>}
    </>
  );

  const permitHref = (id: string) => `${base}/permits?permit=${encodeURIComponent(id)}`;

  const thisWeek = (
    <section aria-labelledby="venue-week-head">
      <div className={vp.sectionRow}>
        <h2 id="venue-week-head" className={own.sectionHead}>{W.thisWeek}</h2>
        {/* The one date row every calendar draws (`ScheduleDateNav`) — never arrows of the page’s own (owner 2026-12-19). */}
        <ScheduleDateNav view="week" cursor={shownFrom} onStep={dir => goWeek(addCalendarDays(shownFrom, dir * 7))} />
      </div>
      {weekFailed ? <LoadFailed title={W.weekFailed} onRetry={() => void loadWeek()} />
        : !weekNow ? <LoadingState label="Loading this week…" />
        : rows.length === 0 ? <p className={vp.emptyCard}>{W.nothingThisWeek}</p>
        : isPhone ? (
          <ClubRowFrame><ClubRowList inset label={W.thisWeek}>
            {shown.map(r => {
              const title = <>{venueDayWords(r.day)}{r.facility && <span className={vp.rowAside}>{r.facility}</span>}</>;
              // A row that opens IS the link, so its name is drawn plain inside it (never a link inside a link).
              const caption = <>{r.time}<span className={vp.phoneBooking}>{bookingCell(r.href ? { ...r, href: null } : r)}</span></>;
              return r.href ? <ClubRow key={r.key} as="link" href={r.href} title={title} caption={caption} />
                : <ClubRow key={r.key} title={title} caption={caption} />;
            })}
          </ClubRowList></ClubRowFrame>
        ) : (
          <div className={repKit.tableFrame}>
            <table className={repKit.table} aria-label={W.thisWeek}>
              <thead><tr><th scope="col">Day</th><th scope="col">Time</th><th scope="col">Facility</th><th scope="col">Booking</th></tr></thead>
              <tbody>
                {shown.map(r => (
                  <tr key={r.key} className={r.href ? repKit.rowOpens : undefined} onClick={r.href ? openRowLink : undefined}>
                    <td className={vp.nowrap}>{venueDayWords(r.day)}</td>
                    <td className={vp.nowrap}>{r.time}</td>
                    <td className={r.facility ? undefined : repKit.dim}>{r.facility ?? '—'}</td>
                    <td>{bookingCell(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      {weekNow && more > 0 && (weekNow.calendar
        ? <Link className={vp.more} href={calendarHref(weekNow.from)}>{W.andMore(more)}</Link>
        : <p className={vp.moreQuiet}>{W.andMore(more)}</p>)}
      {weekNow?.calendar && (
        <Link className={vp.door} href={calendarHref(weekNow.from)}>
          {isPhone ? W.openCalendarPhone : W.openCalendarAt(venue.name)}<ChevronRight size={15} aria-hidden />
        </Link>
      )}
    </section>
  );

  const hoursHere = (p: PermitListRow) => p.where.find(w => w.venueId === venueId)?.weekMinutes ?? p.weekMinutes;
  const costWords = (p: PermitListRow) => (p.cost == null ? '—' : p.countedIn ? PW.countedIn(p.countedIn) : permitMoney(p.cost));
  const permitsHere = (
    <section aria-labelledby="venue-permits-head">
      <h2 id="venue-permits-head" className={own.sectionHead}>{W.permitsHere}</h2>
      {!permits ? <p className={own.quiet}>{W.permitsFailed}</p>
        : here.length === 0 ? <p className={vp.emptyCard}>{W.noPermitHere}</p>
        : isPhone ? (
          <ClubRowFrame><ClubRowList inset label={W.permitsHere}>
            {here.map(p => (
              <ClubRow key={p.id} as="link" href={permitHref(p.id)}
                title={<>{p.name}{money && <span className={vp.rowAside}>{costWords(p)}</span>}</>}
                caption={<>{formatEventDateRange(p.startsOn, p.endsOn, true)}<br />{`${hoursWords(hoursHere(p))} a week`}</>} />
            ))}
          </ClubRowList></ClubRowFrame>
        ) : (
          <>
            <div className={repKit.tableFrame}>
              <table className={repKit.table} aria-label={W.permitsHere}>
                <thead>
                  <tr>
                    <th scope="col">Permit</th><th scope="col">Dates</th><th scope="col" className={repKit.num}>A week</th>
                    {money && <th scope="col" className={repKit.num}>Cost</th>}
                  </tr>
                </thead>
                <tbody>
                  {here.map(p => (
                    <tr key={p.id} className={repKit.rowOpens} onClick={openRowLink}>
                      <td>
                        <Link className={repKit.nameLink} href={permitHref(p.id)}>{p.name}</Link>
                        {(p.issuer || p.reference) && <span className={repKit.cellSub}>{[p.issuer, p.reference].filter(Boolean).join(', ')}</span>}
                      </td>
                      <td className={vp.nowrap}>{formatEventDateRange(p.startsOn, p.endsOn, true)}</td>
                      <td className={repKit.num}>{hoursWords(hoursHere(p))}</td>
                      {money && <td className={`${repKit.num}${p.cost == null || p.countedIn ? ` ${repKit.dim}` : ''}`}>{costWords(p)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Link className={vp.door} href={permitsHref}>{W.seeInPermits}<ChevronRight size={15} aria-hidden /></Link>
          </>
        )}
    </section>
  );

  const facilitiesSection = (
    <section aria-labelledby="venue-facilities-head">
      <h2 id="venue-facilities-head" className={own.sectionHead}>{W.facilities}</h2>
      {facilities.length === 0 ? <p className={vp.emptyCard}>{LW.noFacilities}</p> : (
        <div className={own.facRows}>
          {facilities.map(f => {
            const n = usage.facilities[f.id]?.upcoming ?? 0;
            const parts = splitReadWords(sectionsOf(f.sections));
            return (
              <div key={f.id} className={own.facRow}>
                {parts ? <span className={split.facName}>{f.name}<span className={split.facParts}>{parts}</span></span> : <span>{f.name}</span>}
                <span className={own.facKind}>{kindWord(f.facilityType)}</span>
                <span className={own.facUpcoming}>{n ? `${n} upcoming` : 'Nothing upcoming'}</span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );

  const anyBooked = usage.teams.length + usage.seasons.length + usage.tournaments.length > 0;
  const bookedSection = (
    <section aria-labelledby="venue-booked-head">
      <h2 id="venue-booked-head" className={own.sectionHead}>{W.bookedThisSeason}</h2>
      {!anyBooked ? <p className={vp.emptyCard}>{LW.nothingThisSeason}</p> : (
        <div className={vp.factsCard}>
          <dl className={fy.read}>
            <dt>Teams</dt><dd>{usage.teams.length ? usage.teams.join(', ') : W.none}</dd>
            <dt>House league</dt><dd>{usage.seasons.length ? usage.seasons.map(s => `${s.name}, ${seasonUseWords(s)}`).join('; ') : W.none}</dd>
            <dt>Tournaments</dt><dd>{usage.tournaments.length ? usage.tournaments.map(t => `${t.name}, ${tournamentUseWords(t)}`).join('; ') : W.none}</dd>
          </dl>
        </div>
      )}
    </section>
  );

  const detailsSection = (
    <section aria-labelledby="venue-details-head">
      <h2 id="venue-details-head" className={own.sectionHead}>{W.details}</h2>
      <div className={vp.factsCard}>
        <dl className={fy.read}>
          <dt>{PW.bookingsContact}</dt><dd className={venue.bookingsEmail ? undefined : own.quiet}>{venue.bookingsEmail ?? W.noContact}</dd>
          <dt>Notes</dt><dd className={venue.notes ? undefined : own.quiet}>{venue.notes ?? W.none}</dd>
        </dl>
      </div>
    </section>
  );

  // The venue's doors end the page, as they end its window (owner 2026-10-09): only for whoever saves.
  const lifeDoor = !canSave ? null
    : archived ? <RecordAction icon={<ArchiveRestore size={13} aria-hidden />} disabled={restoring} onClick={() => void restore(venue)}>Bring back this venue</RecordAction>
    : usage.anyBooking ? <RecordAction icon={<Archive size={13} aria-hidden />} onClick={() => setAsking('archive')}>Archive this venue</RecordAction>
    : null;
  const canDelete = canSave && !usage.anyBooking;

  return (
    <div className={ck.pageWide}>
      {header}
      <CoachListToolbar actions={isPhone ? undefined : buttons}>
        <p className={`${kit.toolbarLede} ${vp.address}`}>
          {venue.address ?? <span className={own.quiet}>No address</span>}
          {!isPhone && venue.address && <a className={own.maps} href={getMapsUrl(venue.address)} target="_blank" rel="noopener noreferrer">Open in Maps</a>}
        </p>
      </CoachListToolbar>
      {isPhone && <div className={vp.phoneButtons}>{buttons}</div>}

      <div className={vp.columns}>
        <div className={vp.column}>
          {thisWeek}
          {permitsHere}
        </div>
        <div className={vp.column}>
          {facilitiesSection}
          {!isPhone && bookedSection}
          {!isPhone && detailsSection}
        </div>
      </div>

      {(lifeDoor || canDelete) && (
        <div className={`${own.recordEnd} ${vp.foot}`}>
          {lifeDoor}
          {canDelete && <RecordDelete onClick={() => setAsking('delete')}>Delete this venue</RecordDelete>}
        </div>
      )}
      {actionError && <p className={vp.actionError} role="alert">{actionError}</p>}

      {editing && (
        <VenueWindow
          q={q}
          venue={venue}
          usage={usage}
          canSave={canSave}
          list={[venue]}
          startEditing
          onOpen={() => undefined}
          onSaved={v => setRead(r => r && { ...r, venues: r.venues.map(x => (x.id === v.id ? v : x)) })}
          onArchive={() => { setEditing(false); setAsking('archive'); }}
          onRestore={() => { setEditing(false); void restore(venue); }}
          onDelete={() => { setEditing(false); setAsking('delete'); }}
          onClose={() => setEditing(false)}
        />
      )}
      {asking && (
        <VenueQuestion q={q} kind={asking} venue={venue} usage={usage} onClose={() => setAsking(null)}
          onDone={() => {
            const kind = asking;
            setAsking(null);
            if (kind === 'delete') { router.push(listHref); return; }
            setSaid(saidDone(LW.archived(venue.name)));
            void load();
          }} />
      )}
      {closing && (
        <ClosePlaceWindow
          orgSlug={slug}
          eyebrow={CW.eyebrow}
          initialVenueId={venue.id}
          venueLibraryHref={listHref}
          onClosed={() => { void loadWeek(); }}
          onClose={() => setClosing(false)}
        />
      )}
      {said && <PageNotice notice={said} />}
    </div>
  );
}
