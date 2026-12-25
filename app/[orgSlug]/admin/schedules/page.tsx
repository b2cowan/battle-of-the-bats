'use client';
/**
 * SCHEDULES — the club's time, handed out to its teams (Club Tier Stage 11a, part B; hub K4MPu4ni53Ct7yrDcmWJd9 → Mockups
 * → Stages 10 + 11, specimen 4 "Schedules"; plan CLUB_PERMITS_AND_SCHEDULER_PLAN.md §5.3; Asks 3, 10, 12, 15).
 *
 *   the door   — "Schedules" in the rail DIRECTLY UNDER Calendar, and in the phone's More sheet (`kitSchedulesLink`):
 *                the club's owner or an admin, on a plan carrying the scheduler, where there are rep teams to hand time
 *                to. Calendar reads what is booked; Schedules is where the club hands its time out (two jobs, two rows).
 *   the page   — the 1200 column. The lede says what a schedule is, and New schedule is the one lime at its end. A table:
 *                Schedule (its name — the link — with the places under it) · Dates · Teams · Handed out (open under it) ·
 *                Last sent ("Sep 2 by Jordan Reyes" / "Not sent") · one chevron; band rows In use now · Coming up · Ended;
 *                ONE state pill on EVERY row (owner ruling 2026-11-14) — Draft, In review (olive), Final (green), and the
 *                amber Changed since sent beside Final; the state is what tells the club whether coaches know about it.
 *   a phone    — one frame, band rows, hairlined rows with the corner chevron (the 2026-09-29 phone-list ruling).
 *                ⚖ NEW SCHEDULE IS ABSENT AT PHONE WIDTH (§5.9): building a winter of dome nights is desk work, and a
 *                door that dead-ends is the bug. A phone reads a schedule and sends its changes.
 *   nothing    — a club with no rep team running a season has nothing to hand time to: the page says so in words and
 *                New schedule is absent (the route refuses a write anyway, `nothing_to_schedule`).
 *
 * New schedule opens its window over the page (`NewScheduleWindow`); a kept draft opens on its own page. The permit
 * window's "Hand out this time in a schedule ›" lands here as `?new=1&permit=<id>`, the window open, started from it.
 * "Give house league time" (every door that does) lands here as `?new=1&league=1` (S1·3): once the list and the permits are known
 * `timeAskDoor` picks — New schedule opens, on the club's one permit when it has one and no schedule yet (a club with no
 * permit types the time, stage 5) — with ONLY House league ticked.
 */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronRight, ClipboardList, Plus } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { moneyFetch, refusalText } from '@/lib/money-fetch';
import { formatStoredDate } from '@/lib/timezone';
import { TabPageHeader } from '@/components/admin/kit/club/PlaceFrame';
import { CoachListToolbar, kit } from '@/components/coaches/kit';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import {
  ClubRow, ClubRowBand, ClubRowFrame, ClubRowList, EmptyCard, LoadFailed, NoticePill, PageLoading, repKit, useDeferredLoad, useLatestRead,
} from '@/components/admin/kit/club/RepKit';
import NewScheduleWindow, { type NewInputs } from '@/components/admin/kit/club/schedules/NewScheduleWindow';
import { ScheduleStateChip } from '@/components/admin/kit/club/schedules/ScheduleParts';
import TeamTimeAsks from '@/components/admin/kit/club/schedules/TeamTimeAsks';
import sch from '@/components/admin/kit/club/schedules/Schedules.module.css';
import { SCHEDULE_REFUSALS as R, SCHEDULE_SCREEN_WORDS as W } from '@/lib/club-schedule-words';
import { NotYours } from '@/components/admin/kit/club/NotYours';
import VenueName from '@/components/admin/kit/club/VenueName';
import { scheduleDates, type ScheduleListRow } from '@/lib/club-schedule-view';
import { OWN_TIME_WORDS } from '@/lib/league-own-time';
import { NEW_SCHEDULE_ON_A_COMPUTER, timeAskDoor, type TimeAskDoor } from '@/lib/league-time-handoff';
import type { TeamTimeAsk } from '@/lib/team-time-asks';

/** `leaguePlan`: the plan carries house league. `repTeams`: this member opens Rep Teams (S1·5: what a schedule is, by what the club has). */
interface ListRead { schedules: ScheduleListRow[]; nothingToSchedule: boolean; canMoney: boolean; leaguePlan?: boolean; repTeams?: boolean; /** Teams asking for field time (Club seats Stage 4). */ timeAsks?: TeamTimeAsk[] }

const BANDS = ['in_use', 'coming_up', 'ended'] as const;

export default function SchedulesPage() {
  const { currentOrg, loading: orgLoading, limitedToTeamGroups } = useOrg();
  usePageTitle(W.title);
  const isPhone = useIsPhone();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const slug = currentOrg?.slug ?? '';
  const q = `orgSlug=${encodeURIComponent(slug)}`;

  const [read, setRead] = useState<ListRead | null>(null);
  const [failed, setFailed] = useState<{ refused: boolean; text: string; notYours?: boolean } | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  // The permit window's door opens New schedule started from that permit (`?new=1&permit=<id>`).
  const startPermitParam = search.get('new') === '1' ? search.get('permit') : null;
  // `league=1` (Give house league time): New schedule opens with House league ticked, once the door below has been picked.
  // Both are for the window the door opened only: closing it clears them, so the list's own New schedule opens as it always has
  // (/review 2026-11-27).
  const [leagueStart, setLeagueStart] = useState(() => search.get('new') === '1' && search.get('league') === '1');
  const [doorPermit, setDoorPermit] = useState<string | null>(null);
  const startPermit = startPermitParam ?? doorPermit;
  const [newOpen, setNewOpen] = useState(() => search.get('new') === '1' && !(search.get('league') === '1' && !search.get('permit')));
  const closeNew = () => {
    setNewOpen(false);
    setLeagueStart(false);
    setDoorPermit(null);
    if (search.get('new')) router.replace(pathname, { scroll: false });
  };

  const beginRead = useLatestRead();
  const load = useCallback(async () => {
    if (!slug) return;
    const current = beginRead();
    // org-slug-ok: `q` is built from the org context's slug above
    const r = await moneyFetch<ListRead>(`/api/admin/schedules?${q}`).catch(() => null);
    if (!current()) return;
    if (!r?.ok) {
      setFailed(r?.status === 403
        ? { refused: true, text: refusalText(r.data, R.who), notYours: (r.data as { code?: string } | null)?.code === 'not_a_builder' }
        : { refused: false, text: W.loadFailed });
      return;
    }
    setFailed(null);
    setRead(r.data);
  }, [slug, q, beginRead]);
  useDeferredLoad(!orgLoading && !!slug, load);

  const rows = useMemo(() => read?.schedules ?? [], [read]);
  const canNew = !!read && !read.nothingToSchedule && !isPhone;
  // A season's own time is not the club's schedule (Stage 6): it never stops the one permit being chosen.
  const clubSchedules = rows.filter(row => !row.leagueSeason).length;
  const doorTried = useRef(false);
  useEffect(() => {
    if (!read || doorTried.current || !slug || search.get('new') !== '1') return;
    // On a phone, or with nothing to hand time to, New schedule is absent: the list stands as it is, and the address loses
    // `new=1` so widening the window later doesn't pop it open (either door, `permit=` or `league=1`).
    if (!canNew) { doorTried.current = true; router.replace(pathname, { scroll: false }); return; }
    if (!leagueStart || startPermitParam) return;
    doorTried.current = true;
    void (async () => {
      // org-slug-ok: `q` is built from the org context's slug above
      const r = await moneyFetch<NewInputs>(`/api/admin/schedules?${q}&new=1`).catch(() => null);
      // A failed or malformed answer opens New schedule with no permit chosen: never a page left on its loading state (/review).
      let door: TimeAskDoor = { kind: 'new', permitId: null };
      try {
        if (r?.ok) door = timeAskDoor({ permitIds: r.data.permits.map(p => p.id), schedules: clubSchedules });
      } catch { /* the fallback above stands */ }
      setDoorPermit(door.permitId);
      setNewOpen(true);
    })();
  }, [leagueStart, startPermitParam, read, canNew, slug, q, clubSchedules, router, pathname, search]);
  const href = (id: string) => `/${slug}/admin/schedules/${id}`;

  const newButton = canNew ? (
    <button type="button" className="btn btn-lime" onClick={() => setNewOpen(true)} id="org-schedule-new-btn">
      <Plus size={15} aria-hidden />{W.newButton}
    </button>
  ) : undefined;
  // ⚖ Admin header Phase 3 (round 5): the header names Schedules, so the paper title goes; it stays where the header keeps
  // the club's name (a plan without the scheduler, whose card reads under it).
  const header = <TabPageHeader title={W.title} inlineActions />;

  // A house league door still being picked (`league=1`, the window not yet open) reads as loading, never as the list it may
  // leave a second later for Permits (owner 2026-11-27: the list flashed, its New schedule live under the bounce).
  const pickingDoor = canNew && leagueStart && !startPermitParam && !newOpen && search.get('new') === '1';
  if (orgLoading || (!read && !failed) || (pickingDoor && !failed)) return <PageLoading header={header} label="Loading the schedules…" />;
  // ⚖ Ask 6 = A (Club Tier Stage 13a, F-NAV-12): a person who doesn't build schedules gets the ONE "not yours" screen; a plan
  // without the scheduler keeps its own card.
  // Club seats Stage 4, ruling 5: a member limited to some teams can't be given Fields and permits — their ask is on the
  // practice booking line, which the wall points to.
  if (failed?.notYours) return <NotYours page={limitedToTeamGroups ? 'schedulesLimited' : 'schedules'} />;
  if (failed?.refused) {
    return <div className={ck.pageWide}>{header}<EmptyCard icon={<ClipboardList size={28} aria-hidden />} title="Nothing to show">{failed.text}</EmptyCard></div>;
  }

  // W18: house league on the plan names it in the nothing-to-schedule sentence. W14/W14b/W15: what a schedule is, by what the club
  // has; its last sentence is the door on a desk, and where New schedule is, on a phone (W17).
  const nothingWords = read?.leaguePlan ? R.nothingToScheduleLeague : R.nothingToSchedule;
  const emptyBody = `${read?.leaguePlan ? (read.repTeams ? W.emptyBody.both : W.emptyBody.leagueOnly) : W.emptyBody.repOnly} ${isPhone ? NEW_SCHEDULE_ON_A_COMPUTER : W.startOne}`;
  const sent = (r: ScheduleListRow) => (r.lastSent ? W.sentBy(formatStoredDate(r.lastSent.at), r.lastSent.by) : null);
  const table = (
    <>
      <div className={`${repKit.tableFrame} ${repKit.deskOnly}`}>
        <table className={repKit.table} aria-label={W.title}>
          <thead>
            <tr>
              <th scope="col">{W.cols.schedule}</th>
              <th scope="col">{W.cols.dates}</th>
              <th scope="col" className={repKit.num}>{W.cols.teams}</th>
              <th scope="col" className={repKit.num}>{W.cols.handedOut}</th>
              <th scope="col">{W.cols.lastSent}</th>
              <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
            </tr>
          </thead>
          <tbody>
            {BANDS.map(b => {
              const inBand = rows.filter(r => r.band === b);
              if (!inBand.length) return null;
              return [
                <tr key={`band-${b}`} className={repKit.band}><td colSpan={6}>{W.bands[b]}</td></tr>,
                ...inBand.map(r => (
                  <tr key={r.id} className={repKit.rowOpens} onClick={() => { if (window.getSelection()?.toString()) return; router.push(href(r.id)); }}>
                    <td>
                      <span className={sch.nameLine}>
                        <Link href={href(r.id)} className={repKit.nameLink} onClick={e => e.stopPropagation()}>{r.name}</Link>
                        <ScheduleStateChip state={r.state} changed={r.changedSinceSent} />
                      </span>
                      {/* S6·10: a house league season's own time, marked and named (it opens read-only). */}
                      {r.leagueSeason && <span className={repKit.cellSub} data-season-own>{OWN_TIME_WORDS.schedulesMark(r.leagueSeason.name)}</span>}
                      {r.places.length > 0 && (
                        <span className={repKit.cellSub}>
                          {r.places.map((words, i) => {
                            const pv = r.placeVenues?.[i]; // `?.`: a server a release behind answers without it
                            return (
                              <Fragment key={words}>
                                {/* dot-join-ok: a schedule's places, each a venue with its own link, in the row's quiet caption */}
                                {i > 0 && ' · '}
                                {pv && words.startsWith(pv.venue) ? <><VenueName venueId={pv.venueId} name={pv.venue} />{words.slice(pv.venue.length)}</> : words}
                              </Fragment>
                            );
                          })}
                        </span>
                      )}
                    </td>
                    <td>{scheduleDates(r.startsOn, r.endsOn)}</td>
                    <td className={repKit.num}>{r.teams}</td>
                    <td className={repKit.num}>{r.handedOut}<span className={repKit.cellSub}>{W.open(r.open)}</span></td>
                    <td className={sent(r) ? undefined : repKit.dim}>{sent(r) ?? W.notSent}</td>
                    <td className={repKit.go}><span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span></td>
                  </tr>
                )),
              ];
            })}
          </tbody>
        </table>
      </div>
      <div className={repKit.phoneOnly}>
        <ClubRowFrame>
          {BANDS.map(b => {
            const inBand = rows.filter(r => r.band === b);
            if (!inBand.length) return null;
            return (
              <ClubRowList key={b} inset label={W.bands[b]}>
                <ClubRowBand>{W.bands[b]}</ClubRowBand>
                {inBand.map(r => (
                  <ClubRow key={r.id} as="link" href={href(r.id)} chevron
                    title={<span className={sch.nameLine}>{r.name}<ScheduleStateChip state={r.state} changed={r.changedSinceSent} /></span>}
                    caption={(
                      <>
                        {r.leagueSeason && <span className={sch.capLine} data-season-own>{OWN_TIME_WORDS.schedulesMark(r.leagueSeason.name)}</span>}
                        <span className={sch.capLine}>{[r.places[0], scheduleDates(r.startsOn, r.endsOn)].filter(Boolean).join(' · ')}</span>
                        <span className={sch.capLine}>
                          {r.band === 'ended' && r.lastSent ? W.phoneSent(formatStoredDate(r.lastSent.at), r.lastSent.by) : W.phoneTeams(r.teams, r.handedOut)}
                        </span>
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

  return (
    <div className={ck.pageWide}>
      {header}
      <CoachListToolbar actions={newButton}>
        <p className={kit.toolbarLede}>{read?.leaguePlan && !read.repTeams ? W.ledeLeagueOnly : W.lede}</p>
      </CoachListToolbar>

      {!failed && <TeamTimeAsks asks={read!.timeAsks ?? []} q={q} onLeft={load} />}

      {failed ? (
        <LoadFailed title={failed.text} onRetry={() => void load()} />
      ) : read!.nothingToSchedule && rows.length === 0 ? (
        <EmptyCard icon={<ClipboardList size={28} aria-hidden />} title={W.emptyTitle}>{nothingWords}</EmptyCard>
      ) : rows.length === 0 ? (
        // No door of its own: New schedule is the screen's one lime, at the top.
        <EmptyCard icon={<ClipboardList size={28} aria-hidden />} title={W.emptyTitle}>{emptyBody}</EmptyCard>
      ) : (
        <>
          {read!.nothingToSchedule && <p className={`${ck.hint} ${ck.noteAbove}`}>{nothingWords}</p>}
          {table}
        </>
      )}

      {newOpen && canNew && (
        <NewScheduleWindow
          q={q}
          orgSlug={slug}
          startPermitId={startPermit}
          startHouseLeague={leagueStart}
          onCancel={closeNew}
          // Go with the window still open (KitDialog's rule): closing it first let its Back step's tidy-up cancel the
          // navigation, and Save as a draft left the admin on a list that didn't show the draft (owner, §300 W2,
          // 2026-10-12). The window stays busy until the schedule's page takes over.
          onSaved={id => router.push(href(id))}
        />
      )}
      {said && <NoticePill key={said} message={said} onDone={() => setSaid(null)} />}
    </div>
  );
}
