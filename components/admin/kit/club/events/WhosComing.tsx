'use client';
/**
 * WHO'S COMING (Board Ready Stage 5 Part 3 Session 3B; ruling 5 and 6, drawing tabs 7 and 8). The card under the Sign-up card
 * on an event's page, for anyone who opens Events:
 *   · the figures — Coming (people), Spots left (when spots are set), Sign-ups close — a joined band at a desk, rows on a
 *     phone (the portal's phone rule);
 *   · the sign-ups — a table at a desk (Sign-up with the names under it, People, Signed up, up to three of the club's own
 *     answers that aren't about health), one row each on a phone ("2 people, Apr 9"); each opens its window. A phone's rows
 *     sit straight in the card, never boxed again (walk §600 call 3: one frame);
 *   · Export — the house league's menu: Excel, CSV and PDF without contacts or health, "Excel with contact details", and
 *     "Excel with contact details and health answers" only for someone who also opens Registrations (logged, refused when
 *     the line can't be written: the route);
 *   · the list's view pill and search (owner rulings 2, 4 and 7 of 2026-12-02, drawing EVENT_PAGE_LAYOUT_AND_REFUNDED_DRAWINGS):
 *     ONE pick-one pill over the list (Coming, Refunded, Can't come anymore, Released, Taken off; a cancelled event's Still to
 *     refund, Refunded, Nothing paid, Said they can't come, Everyone), each with its count and its own columns; the search
 *     looks through every sign-up with a Status column. The server places each sign-up (`view`, `status`); the figures never
 *     move with the view. A cancelled event's card is "Who signed up", its figures the cancel's;
 *   · the clean-up's line once the event has passed or was cancelled.
 * A sign-up's window shows each person, the contact and the answers, a health answer only for someone who opens
 * Registrations; Send the link again (3B question 3) and Take off the list, which asks first and sends no email.
 * Part 4 Session 4A (drawing tabs 3 to 5): a paid sign-up's window offers Refund and take off the list (card and bank back the way
 * they came, a recorded payment onto Refund by hand), a payment taken back offers Take off the list or Mark received, and a
 * refund waiting on the club offers Mark refunded. A sign-up whose money went back (taken off, or ended) reads under Refunded, its
 * window read only and led by What happened (mig 586: its names stay until the clean-up).
 * Part 4 Session 4B (drawing tab 3): a family's open request to withdraw reads "Asked to withdraw" on the sign-up's Payment pill (the
 * row stays in Coming), the window's lime door is Answer the request (yes refunds the ticked people's ticket prices, the fee share only
 * when ticked or after a move; no keeps them on), each part refund is a line under Payment, and a person who came off reads
 * "Withdrawn" under their name. The search finds a withdrawn person and says Withdrawn.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import ExportMenu from '@/components/admin/ExportMenu';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import SearchField from '@/components/shared/SearchField';
import tb from '@/components/admin/tournament/AdminToolbar.module.css';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { useOrg } from '@/lib/org-context';
import { jsonInit, moneyFetch, refusalText } from '@/lib/money-fetch';
import { REFUND_WORDS as RW, WITHDRAW_WORDS as WD } from '@/lib/club-event-refund-words';
import { refundAmountCents, refundStanding, type RefundListRow } from '@/lib/club-event-refund';
import {
  downloadXLSX, generateCSV, downloadCSVBlob, buildFilename, serializeRows, serializeHeaders,
  downloadPDF, fetchResolvedPdfSettings, DEFAULT_PDF_SETTINGS, type ExportColumnDef,
} from '@/lib/export';
import { formulaSafeRow } from '@/lib/export/formula-safe';
import { STAFF_FORM_WORDS } from '@/lib/club-form-staff-words';
import { formatRecordDay, formatShortWeekdayDate, orgDayKey, tournamentToday } from '@/lib/timezone';
import { EVENTS_WORDS } from '@/lib/club-events-words';
import { answerKey, signupByDay, signupClosesAt, signupSendAgainRefusal, signupSpotsLeft, signupsRemovedOn, signupTakesChanges } from '@/lib/club-event-signup';
import { answerCell, answerColumns, comingPeople, exportPersonRows, namesLine } from '@/lib/club-event-whos-coming';
import { STATUS_RANK, signupMatches, viewsFor, type ListView } from '@/lib/club-event-signup-views';
import type { ClubEvent } from '@/lib/club-events';
import type { ClubSignup, ClubSignupPerson, WhosComing as WhosComingData } from '@/lib/club-event-signup-server';
import type { SignupRefund } from '@/lib/club-event-money-server';
import type { WithdrawQuote } from '@/lib/club-event-refund-server';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import { DayField, FormError, WaitingCount } from '../money/MoneyKit';
import { PAID_WORDS as PW, PAY_METHODS, keptFixedRefundLine, linePromisesMoveRefund, type PayMethod } from '@/lib/club-event-paid-words';
import { heldUntilDay, holdDay, money } from '@/lib/club-event-price';
import { paidEventsOpen } from '@/lib/paid-events-open';
import DisputeBlock, { disputeSaysLoss, disputeShows } from '../DisputeBlock';
import { disputeChip, isInquiry, type DisputeChip, type DisputeRecord } from '@/lib/online-payment-dispute';
import { DISPUTE_WORDS, disputeTip } from '@/lib/online-payment-words';
import FloatingTip, { useFloatingTip } from '../FloatingTip';
import { Callout, ClubRow, ClubRowList, ClubSection, RecordDelete, repKit, useDeferredLoad } from '../RepKit';
import { JoinedBand } from '../schedules/ScheduleParts';
import { eventsApi } from './api';
import { MarkRefundedWindow, refundWhy } from './RefundByHand';
import css from './Events.module.css';
import wc from './WhosComing.module.css';
import { TEAM_SIGNUP_WORDS } from '@/lib/club-event-team-words';
import type { ClubTeamList, ClubTeamSide } from '@/lib/club-event-team-list-server';
import { TeamBillFlow } from './TeamBillWindows';
import {
  AskedChip, BothNames, TeamAnswerWindow, TeamListWindow, TeamsView, endedTeamBackTo, endedTeamCaption, endedTeamOwed, endedTeamView, endedTeams,
  openRequests, sentTeams, teamComing, teamMatches, type BothName,
} from './TeamLists';
import { TEAM_BILL_WORDS } from '@/lib/club-event-team-bill-words';

const W = EVENTS_WORDS.whosComing;
const TW = TEAM_SIGNUP_WORDS.whos;
const AW = TEAM_BILL_WORDS.answer;
const TBW = TEAM_BILL_WORDS;
/** "Apr 8", of a day or of a moment (read on the club's day). */
/** A day in the list and the record (W3, online payments Stage 2): the year only when it is not this year. */
const day = (value: string) => formatRecordDay(value);
const count = (n: number) => n.toLocaleString('en-CA');

/** The health door (the route refuses anyone but Events and Registrations): one sign-up's, or every sign-up's for the file. */
const fetchHealth = (slug: string, eventId: string, signupId?: string) => moneyFetch<{ health: Record<string, Record<string, string>> }>(
  `${eventsApi(slug, `/${eventId}/signups/health`)}${signupId ? `&signup=${signupId}` : ''}`);

/** The card's read, and the event page's count for its cancel, put-back and delete questions. */
export function useWhosComing(slug: string, eventId: string, on: boolean) {
  const [data, setData] = useState<WhosComingData | null>(null);
  // Session 4A (ruling 4A-10): the event's Refund by hand rows, beside the list (none while paid events are closed).
  const [refunds, setRefunds] = useState<RefundListRow[]>([]);
  // Part 5 Session 2: the teams offered the event and their lists, and the names on both a team list and a family sign-up.
  const [teams, setTeams] = useState<ClubTeamSide | null>(null);
  const [both, setBoth] = useState<BothName[]>([]);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    if (!slug || !on) return;
    try {
      const r = await moneyFetch<{ whosComing: WhosComingData; refunds?: RefundListRow[]; teams?: ClubTeamSide; both?: BothName[] }>(eventsApi(slug, `/${eventId}/signups`));
      if (!r.ok) { setError(EVENTS_WORDS.list.loadFailed); return; }
      setError(null);
      setData(r.data.whosComing);
      setRefunds(r.data.refunds ?? []);
      setTeams(r.data.teams ?? null);
      setBoth(r.data.both ?? []);
    } catch {
      setError(EVENTS_WORDS.list.loadFailed);
    }
  }, [slug, eventId, on]);
  useDeferredLoad(on && !!slug, reload);
  return { data, refunds, teams, both, error, reload };
}

export default function WhosComingCard({ slug, event: e, shut, data, teams, both, error, today, onChanged, onSaid }: {
  slug: string; event: ClubEvent; data: WhosComingData | null; error: string | null;
  /** A family would be refused now (the page's card says why): the sign-ups figure reads Closed, never a closing day. */
  shut?: boolean;
  /** Part 5 Session 2: the teams offered and their lists (null: the event takes none), and the both-lists names. */
  teams: ClubTeamSide | null; both: readonly BothName[];
  /** The club's day, for the clean-up line. */
  today: string;
  onChanged: () => void;
  onSaid: (text: string) => void;
}) {
  const isPhone = useIsPhone();
  const { currentOrg } = useOrg();
  const [open, setOpen] = useState<ClubSignup | null>(null);
  const [openTeam, setOpenTeam] = useState<ClubTeamList | null>(null);
  /** Part 2a: a team's bill, its Confirm received open straight from the Teams view or the team's list (asks 68, 69). */
  const [teamBill, setTeamBill] = useState<string | null>(null);
  /** Part 3: a billed team's take-off request, answered from the Teams view or the team's list. */
  const [answering, setAnswering] = useState<ClubTeamList | null>(null);
  // The moment the card was read: whether sign-ups stopped early is judged once, not on every render (react purity).
  const [readAt] = useState(() => Date.now());
  // The view pill and the search (owner rulings 2 and 4 of 2026-12-02): null opens on the event's own first view.
  const [picked, setPicked] = useState<ListView | 'teams' | null>(null);
  const [query, setQuery] = useState('');
  const [exportError, setExportError] = useState<string | null>(null);
  // Online payments Stage 1 (D5): a money notice opens the sign-up it is about (`?signup=`, lib/money-notice-people.ts
  // `eventNoticeHref`). Its window opens once the list has it, and the address drops the key so a reload doesn't reopen it.
  const search = useSearchParams();
  const signupParam = search.get('signup');
  const handled = useRef<string | null>(null);
  useEffect(() => {
    // Once per link: a list that reloads while the key is still in the address doesn't reopen it, and a later notice for the
    // same or another sign-up (the key gone in between) does. A sign-up not in the list is dropped quietly.
    if (!signupParam) { handled.current = null; return; }
    if (!data || handled.current === signupParam) return;
    handled.current = signupParam;
    const s = data.signups.find(x => x.id === signupParam);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- opening the window a link names, once the list has it (an address is outside React)
    if (s) setOpen(s);
    window.history.replaceState(window.history.state, '', window.location.pathname);
  }, [signupParam, data]);
  if (error && !data) return <ClubSection title={W.title}><p className={css.loadFailed} role="alert">{error}</p></ClubSection>;
  if (!data) return null;

  const cancelled = !!e.cancelledAt;
  // Part 5 Session 3 part 4 (S3P4 drawing tab 4, ask 84): the lists the cancel ended stay on the cancelled event's one list.
  const ended = cancelled ? endedTeams(teams) : [];
  const priced = !!data.money || ended.some(t => !!t.bill);
  // Part 5 Session 2: the event offers its teams a list, or a team has one. The Coming figure counts a sent list's people.
  const hasTeams = (teams?.teams.length ?? 0) > 0;
  const onTeamLists = teams?.onTeamLists ?? 0;
  const at = { cancelled, priced };
  const coming = data.signups.filter(s => s.state === 'coming');
  const cols = answerColumns(data.questions);
  const taking = signupTakesChanges(e);
  // Stopped by something other than its closing time (the tick taken off, or cancelled before it): the figure names no day it
  // didn't close on.
  const closesAt = Date.parse(signupClosesAt(e));
  const closedEarly = !taking && (!e.signup.on || readAt < closesAt || (!!e.cancelledAt && Date.parse(e.cancelledAt) < closesAt));
  // Session 4A: Paid is money standing with the club (never a refund begun or done, never a payment taken back), and Held counts
  // a debit still clearing unless its refund is waiting on it.
  // Session 4B: the server's figure is the one source — it also takes off what a part refund (a withdrawal, a refund made in
  // Stripe) sent back of the tickets, which this screen no longer reads off a refund.
  const paidCents = data.money?.paidCents ?? 0;
  // A family paying right now (ruling 2026-12-04) is on the list but owes the club nothing yet: never in Held, unpaid.
  const heldCents = coming.reduce((n, s) => {
    const m = s.money;
    return m && !s.paying && (m.state === 'held' || (m.state === 'clearing' && !m.refund)) ? n + m.totalCents : n;
  }, 0);
  const removed = data.signups.length === 0 ? data.removed : null;
  // Ruling 5 of 2026-12-02: a cancelled event's figures describe the cancel (the server's, the one source); a free one has no money.
  const removedOnDay = removed ? day(removed.on) : day(signupsRemovedOn(e));
  // Ask 84: the band counts the ended team lists too: their people, what went back to them, and what is still to go back (what a
  // team said it sent counts once the club confirms it, so the figure says how much of it waits).
  const endedPeople = ended.reduce((n, t) => n + teamComing(t).length, 0);
  const endedGiven = ended.reduce((n, t) => n + (t.bill?.backGivenCents ?? 0), 0);
  const endedOwed = ended.reduce((n, t) => n + endedTeamOwed(t), 0);
  const endedWaiting = ended.reduce((n, t) => n + (t.bill?.waitingCents ?? 0), 0);
  const signedUpSplit = ended.length ? TBW.cancelled.bandSplit(data.signups.length + ended.length, ended.length) : undefined;
  // A team's take-off request waits for the club's answer: an amber tile that opens Teams, only while one waits (the band's
  // Bill tile is the shipped door tile). The event's figure, so a search does not hide it.
  const requestsWaiting = openRequests(teams);
  const tiles: { key: string; label: string; value: ReactNode; caption?: string; phoneValue?: string; amber?: boolean; onOpen?: () => void }[] = cancelled ? [
    { key: 'signed', label: W.cancelledBand.signedUp,
      value: signedUpSplit
        ? <>{W.signedUpPeople((data.cancel?.signedUp ?? 0) + endedPeople)}<span className={wc.split}>{signedUpSplit}</span></>
        : W.signedUpPeople(data.cancel?.signedUp ?? 0),
      caption: signedUpSplit, phoneValue: W.signedUpPeople((data.cancel?.signedUp ?? 0) + endedPeople) },
    ...(priced ? [
      { key: 'refunded', label: W.cancelledBand.refunded, value: money((data.cancel?.refundedCents ?? 0) + endedGiven) },
      { key: 'owed', label: W.cancelledBand.owed,
        value: endedWaiting > 0
          ? <>{money((data.cancel?.owedCents ?? 0) + endedOwed)}<span className={wc.split}>{TBW.cancelled.waitsConfirm(money(endedWaiting))}</span></>
          : money((data.cancel?.owedCents ?? 0) + endedOwed),
        caption: endedWaiting > 0 ? TBW.cancelled.waitsConfirm(money(endedWaiting)) : undefined,
        phoneValue: money((data.cancel?.owedCents ?? 0) + endedOwed) },
    ] : []),
    { key: 'removed', label: W.cancelledBand.namesRemoved, value: removedOnDay },
  ] : [
    // Part 5 (drawing tab 6): with team lists, the figure says how it splits, under it at a desk and as the row's caption on a phone.
    { key: 'coming', label: W.coming, value: hasTeams ? <>{count(data.coming)}<span className={wc.split}>{TW.split(data.coming - onTeamLists, onTeamLists)}</span></> : count(data.coming),
      caption: hasTeams ? TW.splitPhone(data.coming - onTeamLists, onTeamLists) : undefined, phoneValue: count(data.coming) },
    ...(e.signup.spots != null ? [{ key: 'left', label: W.spotsLeft, value: count(signupSpotsLeft(e.signup.spots, data.coming)!) }] : []),
    closedEarly || (shut && taking) ? { key: 'closes', label: W.closedEarlyLabel, value: W.closedEarly }
      : { key: 'closes', label: taking ? W.closes : W.closedFigure, value: day(signupByDay(e)) },
    // Part 4 (drawing tab 4): what the sign-ups coming have paid, and what they hold unpaid.
    ...(data.money ? [
      { key: 'paid', label: PW.whosComing.paid, value: money(paidCents) },
      { key: 'held', label: PW.whosComing.held, value: money(heldCents) },
    ] : []),
    ...(requestsWaiting > 0 ? [{ key: 'requests', label: AW.waitingTile, value: count(requestsWaiting), amber: true,
      onOpen: () => { setQuery(''); setPicked('teams'); } }] : []),
  ];
  const passed = today > e.endsOn;
  // The removal's record only while nothing newer is on the list: sign-ups taken after a put-back have their own date.
  const anyTeamList = (teams?.teams ?? []).some(t => t.signupId || t.endedAt);
  const cleanUp = removed
    ? W.removed(removed.count, day(removed.on))
    : (passed || e.cancelledAt) && (data.signups.length > 0 || anyTeamList)
      ? (anyTeamList ? TW.removeOnTeams : W.removeOn)(formatShortWeekdayDate(signupsRemovedOn(e)), !!e.cancelledAt) : null;

  // The list: one view at a time, or every sign-up that matches the search (ruling 2). Placed by the server (`view`, `status`).
  // A cancelled event's views count its ended team lists as rows (ask 84).
  const { options: familyOptions, opens } = viewsFor([...data.signups, ...ended.map(t => ({ view: endedTeamView(t) }))], at);
  // Part 5: the Coming view counts each sent team list as a row, and Teams (every team offered or with a list) follows it.
  const sent = sentTeams(teams);
  const options = familyOptions.flatMap<{ view: ListView | 'teams'; count: number }>(o => (o.view === 'coming'
    ? [{ view: o.view, count: o.count + sent.length }, ...(hasTeams ? [{ view: 'teams' as const, count: teams!.teams.length }] : [])]
    : [o]));
  const view: ListView | 'teams' = picked && options.some(o => o.view === picked) ? picked : opens;
  const searching = query.trim().length > 0;
  const familyView: ListView = view === 'teams' ? 'coming' : view;
  const base = searching ? data.signups.filter(s => signupMatches(s, query))
    : view === 'teams' ? [] : view === 'everyone' ? data.signups : data.signups.filter(s => s.view === view);
  // A cancelled event's search and its Everyone read owed first.
  const shown = cancelled && (searching || view === 'everyone') ? [...base].sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status]) : base;
  // The sent team lists on the view: all of them under Coming, those with a matching name in the search.
  // A cancelled event's views carry its ended lists by where their money stands (ask 84); Everyone carries them all.
  const teamRows = searching ? [...sent, ...ended].filter(t => teamMatches(t, query))
    : cancelled ? ended.filter(t => view === 'everyone' || endedTeamView(t) === view)
      : view === 'coming' ? sent : [];
  // A team's take-off request waits for the club's answer: Teams carries an amber count, beside its name in the menu (as the
  // club's Team pill does, so the menu's figures stay in one column) and (like Registrations' To review) on the pill
  // whichever view is open, so it is seen from Coming without opening the menu.
  const waiting = searching ? 0 : openRequests(teams);
  const waitingChip = waiting > 0 ? <WaitingCount n={waiting} label={AW.waitingAria(waiting)} /> : null;
  const pillOptions = options.map(o => ({
    id: o.view, label: o.view === 'teams' ? TW.teamsView : viewLabel(o.view, cancelled),
    detail: count(o.count),
    rowMark: o.view === 'teams' ? waitingChip : undefined,
    // The face says what is open and how many; the waiting request is the band's amber tile, so it is seen on every view.
    pillMark: <span className={repKit.dim}>&nbsp;{count(o.count)}</span>,
  }));
  const columns = searching ? searchColumns(at, query) : familyView === 'coming' ? comingColumns(at, cols) : viewColumns(familyView, at);

  const exportOrg = currentOrg?.slug;
  const rows = [...exportPersonRows(data, day), ...teamExportRows(sent)];
  async function exportWithHealth() {
    setExportError(null);
    const r = await fetchHealth(slug, e.id).catch(() => null);
    if (!r?.ok) { const failed = STAFF_FORM_WORDS.healthExportFailed; setExportError(r ? refusalText(r.data, failed) : failed); return; }
    await exportEventXlsx(e.name, exportOrg, data!, [...exportPersonRows(data!, day, r.data.health), ...teamExportRows(sent)], true, true, hasTeams);
  }
  const title = cancelled ? W.cancelledTitle : W.title;

  return (
    <ClubSection title={title}
      actions={(
        <ExportMenu
          formats={['xlsx', 'csv', 'pdf']}
          onExportXLSX={() => exportEventXlsx(e.name, exportOrg, data, rows, false, false, hasTeams)}
          onExportCSV={() => exportEventCsv(exportOrg, data, rows, hasTeams)}
          onExportPDF={() => exportEventPdf(e.name, exportOrg, currentOrg?.name, slug, rows, hasTeams)}
          pdfFeatureKey="league_exports"
          hasSensitiveOption
          sensitiveOptionLabel="Excel with contact details"
          onExportXLSXWithSensitive={() => exportEventXlsx(e.name, exportOrg, data, rows, true, false, hasTeams)}
          // Only for someone who also opens Registrations, and only when the form asks a health question.
          extraSensitiveOption={data.health.asked && data.health.readable ? {
            label: STAFF_FORM_WORDS.healthExport, hint: STAFF_FORM_WORDS.healthExportHint, onExport: exportWithHealth,
          } : undefined}
          planId={currentOrg?.planId}
          disabled={rows.length === 0}
        />
      )}>
      {exportError && <p className={css.fieldError} role="alert">{exportError}</p>}
      {/* The figures describe the event, never the view (ruling 2): they stay put whatever the pill or the search shows. */}
      <div className={`${repKit.deskOnly} ${wc.band} ${wc.bandFull}`}><JoinedBand across label={title} tiles={tiles} /></div>
      <div className={`${repKit.phoneOnly} ${wc.band} ${wc.rows}`}>
        <ClubRowList inset label={title}>
          {tiles.map(t => (t.onOpen
            ? <ClubRow key={t.key} as="button" onClick={t.onOpen} title={t.label} caption={t.caption} trail={<span className={t.amber ? `${wc.figure} ${wc.amberFigure}` : wc.figure}>{t.phoneValue ?? t.value}</span>} chevron />
            : <ClubRow key={t.key} title={t.label} caption={t.caption} trail={<span className={wc.figure}>{t.phoneValue ?? t.value}</span>} />))}
        </ClubRowList>
      </div>

      <BothNames both={both} />
      {(data.signups.length > 0 || hasTeams) && (searching || options.length > 1 || data.signups.length > 1) && (
        <>
          <div className={wc.tools}>
            {/* While a search has text it looks through every sign-up, so the pill steps aside (inert, not removed). */}
            {options.length > 1 && (
              <div className={searching ? wc.stepAside : undefined} inert={searching}>
                <SingleSelectDropdown label={W.views.label} options={pillOptions} value={view} onChange={v => setPicked(v as ListView | 'teams')} lead fill />
              </div>
            )}
            <span className={tb.toolbarSpacer} aria-hidden />
            <div className={tb.deskFilters}><SearchField value={query} onChange={setQuery} label={W.search} /></div>
          </div>
          <div className={tb.phoneSearchRow}><SearchField value={query} onChange={setQuery} label={W.search} layout="fill" /></div>
        </>
      )}
      {searching && <p className={wc.searching} role="status">{W.searchLine(shown.length + teamRows.length, data.signups.length + sent.length + ended.length, query.trim())}</p>}

      {view === 'teams' && !searching ? (
        <TeamsView slug={slug} eventId={e.id} side={teams!} taking={taking} isPhone={isPhone} onOpen={setOpenTeam} onBill={t => t.bill && setTeamBill(t.bill.id)} onAnswer={setAnswering}
          onReminded={text => { onSaid(text); onChanged(); }} />
      ) : shown.length + teamRows.length === 0 ? (searching || removed ? null : <p className={wc.empty}>{view === 'coming' || view === 'everyone' ? W.empty : W.viewEmpty}</p>) : isPhone ? (
        <div className={`${wc.rows} ${wc.ruled}`}>
          <ClubRowList inset label={searching ? W.search : viewLabel(familyView, cancelled)}>
            {shown.map(s => {
              const caption = searching && withdrawnOnly(s, query) ? W.phoneSub(peopleOn(s), WD.club.withdrawnStatus.toLowerCase())
                : s.status === 'coming' || s.status === 'asked' ? phoneCaption(s) : W.phoneSub(peopleOn(s), statusWords(s).toLowerCase());
              const trail = <span className={wc.figure}>{s.money ? money(s.money.totalCents) : count(peopleOn(s))}</span>;
              // A family paying right now has nothing to open: a plain row, no chevron, until it turns Paid or is gone.
              return s.paying
                ? <ClubRow key={s.id} title={s.contactName} caption={caption} trail={trail} />
                : <ClubRow key={s.id} as="button" onClick={() => setOpen(s)} aria-haspopup="dialog" title={s.contactName} caption={caption} trail={trail} chevron />;
            })}
            {teamRows.map(t => (t.endedAt ? (
              // Ask 84: an ended list opens its bill (Confirm received on money the team said it sent); one with no bill is a plain row.
              t.bill
                ? <ClubRow key={`ended-${t.bill.id}`} as="button" onClick={() => setTeamBill(t.bill!.id)} aria-haspopup="dialog" title={t.teamName}
                  caption={endedTeamCaption(t)} trail={<span className={wc.figure}>{money(endedTeamOwed(t) || t.bill.backGivenCents)}</span>} chevron />
                : <ClubRow key={`ended-${t.teamName}`} title={t.teamName} caption={endedTeamCaption(t)} trail={<span className={wc.figure}>{dash}</span>} />
            ) : (
              <ClubRow key={`team-${t.signupId}`} as="button" onClick={() => setOpenTeam(t)} aria-haspopup="dialog" title={t.teamName}
                caption={t.request ? <span className={wc.amber}>{AW.rowAskedPhone(t.request.people.length, day(t.request.askedAt))}</span>
                  : searching ? TW.onList(t.teamName) : TW.teamRowSub(teamComing(t).length, t.sentAt ? day(t.sentAt) : '')}
                trail={<span className={wc.figure}>{count(teamComing(t).length)}</span>} chevron />
            )))}
          </ClubRowList>
        </div>
      ) : (
        <div className={repKit.tableFrame}>
          <table className={repKit.table}>
            <thead>
              <tr>
                <th scope="col">{W.cols.signup}</th>
                {columns.map(c => <th key={c.key} scope="col" className={c.num ? repKit.num : undefined} style={c.wide ? undefined : { width: '1%' }}>{c.head}</th>)}
                <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
              </tr>
            </thead>
            <tbody>
              {shown.map(s => (
                <tr key={s.id} className={s.paying ? undefined : repKit.rowOpens} onClick={s.paying ? undefined : () => { if (window.getSelection()?.toString()) return; setOpen(s); }}>
                  <td>
                    {s.paying
                      ? <span className={wc.nameStill}>{s.contactName}</span>
                      : <button type="button" className={`${repKit.nameButton} ${repKit.nameLink}`} aria-haspopup="dialog"
                        onClick={ev => { ev.stopPropagation(); setOpen(s); }}>{s.contactName}</button>}
                    <span className={wc.names}>{namesLine(s.state === 'coming' ? comingPeople(s) : s.people)}</span>
                  </td>
                  {columns.map(c => <td key={c.key} className={c.wide ? wc.answer : c.num ? repKit.num : wc.nowrap}>{c.cell(s)}</td>)}
                  <td className={repKit.go}>{!s.paying && <span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span>}</td>
                </tr>
              ))}
              {teamRows.map(t => (t.endedAt ? (
                // Ask 84: an ended list opens its bill; money the team said it sent shows Confirm received in the row.
                <tr key={`ended-${t.bill?.id ?? t.teamName}`} className={t.bill ? repKit.rowOpens : undefined}
                  onClick={t.bill ? () => { if (window.getSelection()?.toString()) return; setTeamBill(t.bill!.id); } : undefined}>
                  <td>
                    {t.bill
                      ? <button type="button" className={`${repKit.nameButton} ${repKit.nameLink}`} aria-haspopup="dialog"
                        onClick={ev => { ev.stopPropagation(); setTeamBill(t.bill!.id); }}>{t.teamName}</button>
                      : <span className={wc.nameStill}>{t.teamName}</span>}
                    <span className={wc.names}>{endedTeamCaption(t)}</span>
                  </td>
                  {columns.map(c => <td key={c.key} className={c.num ? repKit.num : wc.nowrap}>{endedTeamCell(t, c.key, () => setTeamBill(t.bill!.id))}</td>)}
                  <td className={repKit.go}>{t.bill && <span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span>}</td>
                </tr>
              ) : (
                <tr key={`team-${t.signupId}`} className={repKit.rowOpens} onClick={() => { if (window.getSelection()?.toString()) return; setOpenTeam(t); }}>
                  <td>
                    <button type="button" className={`${repKit.nameButton} ${repKit.nameLink}`} aria-haspopup="dialog"
                      onClick={ev => { ev.stopPropagation(); setOpenTeam(t); }}>{t.teamName}</button>
                    {/* A Status or Payment column carries the same chip: beside the name only when the view has neither (a free event's Coming view). */}
                    {!columns.some(c => c.key === 'status' || c.key === 'payment') && <AskedChip team={t} className={wc.askedChip} />}
                    <span className={wc.names}>{teamComing(t).map(p => `${p.first} ${p.last}`).join(', ')}</span>
                  </td>
                  {columns.map(c => <td key={c.key} className={c.num ? repKit.num : wc.nowrap}>{teamCell(t, c.key)}</td>)}
                  <td className={repKit.go}><span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span></td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      )}
      {data.health.asked && <p className={wc.note}>{data.health.readable ? W.healthNote : W.healthNoteClosed}</p>}
      {cleanUp && <p className={wc.note}>{cleanUp}</p>}

      {openTeam && teams && (
        <TeamListWindow slug={slug} event={e} team={openTeam} questions={teams.questions} onClose={() => setOpenTeam(null)}
          onBill={openTeam.bill && !openTeam.request ? () => { setTeamBill(openTeam.bill!.id); setOpenTeam(null); } : undefined}
          onAnswer={openTeam.request?.canAnswer ? () => { setAnswering(openTeam); setOpenTeam(null); } : undefined}
          onDone={text => { setOpenTeam(null); onSaid(text); onChanged(); }} onStale={onChanged} />
      )}
      {answering && (
        // Read from the reloaded list, not the copy taken when it opened (review 12-13): after a refusal (a Move since, ES074) the
        // window shows the team as it now stands, a moved list's request with no Say no.
        <TeamAnswerWindow slug={slug} eventId={e.id} team={teams?.teams.find(t => t.signupId === answering.signupId) ?? answering} onClose={() => setAnswering(null)}
          onDone={text => { setAnswering(null); onSaid(text); onChanged(); }} onStale={onChanged} />
      )}
      {teamBill && currentOrg && (
        <TeamBillFlow slug={slug} clubName={currentOrg.name} paymentId={teamBill} start="receive"
          onClose={() => setTeamBill(null)} onChanged={onChanged} />
      )}
      {open && (
        <SignupWindow slug={slug} event={e} signup={open} data={data} onClose={() => setOpen(null)}
          onDone={text => { setOpen(null); onSaid(text); onChanged(); }} />
      )}
    </ClubSection>
  );
}

// ─── The views' columns (ruling 2: each view keeps its own; the search shows a Status column) ─────────────────────────────

type Col = { key: string; head: string; num?: boolean; /** A question's answer: takes the width it needs. */ wide?: boolean; cell: (s: ClubSignup) => ReactNode };

const viewLabel = (v: ListView, cancelled: boolean): string =>
  (v === 'cant_come' && cancelled ? W.views.cantComeCancelled : W.views[v]);

/** The people a sign-up names: those coming while it is coming, everyone on it once it is off the list. */
const peopleOn = (s: ClubSignup) => (s.state === 'coming' ? comingPeople(s).length : s.people.length);
const dash = PW.whosComing.noHow;
const refundOf = (s: ClubSignup) => s.money?.refund ?? null;

/** Where the money went back: the card, the bank account, or how the club sent it by hand. */
function backTo(s: ClubSignup): string {
  const r = refundOf(s);
  if (!r) return dash;
  if (r.marked) return PW.whosComing.how[r.marked.method];
  return r.rail ? W.backTo[r.rail] : W.backTo.byHand;
}

/** The view's "On" day: when it was refunded, said so, released, taken off — or, coming on a live event, signed up. */
function onDay(s: ClubSignup, cancelled: boolean): string {
  const r = refundOf(s);
  if (r) return r.status === 'succeeded' && r.refundedOn ? day(r.refundedOn) : dash;
  if (s.status === 'released' && s.money) return day(heldUntilDay(s.money.heldUntil));
  if (s.state === 'coming') return cancelled ? dash : day(s.createdAt);
  return s.endedAt ? day(s.endedAt) : dash;
}

/** Who pressed it: the refund's (the person who took it off or cancelled; none for one made in Stripe) or the plain take-off's. */
const byName = (s: ClubSignup): string => refundOf(s)?.startedBy ?? s.takenOffBy ?? dash;

/** The Status column's words. A sign-up still coming says its payment, as the Coming view's pill does. */
function statusWords(s: ClubSignup): string {
  const P = RW.club.pills;
  switch (s.status) {
    case 'refunded': return P.refunded;
    case 'on_its_way': return P.onItsWay;
    case 'waits_for_dispute': return P.waitsForDispute;
    case 'by_hand': return P.byHand;
    case 'when_clears': return P.clearing;
    case 'released': return PW.whosComing.releasedPill;
    case 'taken_back': return P.takenBack(s.money?.rail ?? null);
    case 'coming': return W.status.coming;
    case 'asked': return WD.club.chip;
    case 'cant_come': return W.status.cant_come;
    case 'taken_off': return W.status.taken_off;
    case 'nothing_paid': return W.status.nothing_paid;
    case 'ended_by_cancel': return W.status.ended_by_cancel;
    case 'signed_up': return W.status.signed_up;
  }
}

function StatusPill({ signup: s }: { signup: ClubSignup }) {
  if ((s.status === 'coming' || s.status === 'asked') && s.money) return <PaymentPill signup={s} />;
  const warn = s.status === 'asked' || s.status === 'on_its_way' || s.status === 'waits_for_dispute' || s.status === 'by_hand' || s.status === 'when_clears' || s.status === 'taken_back';
  return <span className={`${repKit.chip}${warn ? ` ${repKit.chipWarn}` : ''}`}>{statusWords(s)}</span>;
}

const C = {
  people: { key: 'people', head: W.cols.people, num: true, cell: (s: ClubSignup) => count(peopleOn(s)) },
  amount: { key: 'amount', head: PW.whosComing.cols.amount, num: true, cell: (s: ClubSignup) => money(s.money?.totalCents ?? 0) },
  amountBack: { key: 'back', head: W.viewCols.amountBack, num: true, cell: (s: ClubSignup) => money(refundOf(s)?.amountCents ?? 0) },
  backTo: { key: 'backTo', head: W.viewCols.backTo, cell: backTo },
  // A refund not finished says where it stands in place of the day (its shipped pill).
  refundedOn: { key: 'refundedOn', head: W.viewCols.refundedOn, cell: (s: ClubSignup) => (s.status === 'refunded' ? onDay(s, false) : <StatusPill signup={s} />) },
  by: { key: 'by', head: W.viewCols.by, cell: byName },
  status: { key: 'status', head: W.viewCols.status, cell: (s: ClubSignup) => <StatusPill signup={s} /> },
  // A cancelled event's How: how the money went back once refunded, how it was paid while it is still owed.
  how: { key: 'how', head: PW.whosComing.cols.how, cell: (s: ClubSignup) => (s.status === 'refunded' ? backTo(s) : s.money?.paidMethod ? PW.whosComing.howCell[s.money.paidMethod] : dash) },
} satisfies Record<string, Col>;
/** The search's Status: a sign-up found only through someone who came off says Withdrawn (Session 4B), whatever the rest of it is. */
const statusFound = (query: string): Col => ({
  key: 'status', head: W.viewCols.status,
  cell: s => (withdrawnOnly(s, query) ? <span className={repKit.chip}>{WD.club.withdrawnStatus}</span> : <StatusPill signup={s} />),
});
const on = (cancelled: boolean, head: string = W.viewCols.on): Col => ({ key: 'on', head, cell: s => onDay(s, cancelled) });

/** A view's own columns after Sign-up (the drawing's tabs 2 and 3). A free event has no Amount or How. */
function viewColumns(v: ListView, at: { cancelled: boolean; priced: boolean }): Col[] {
  const money = (cols: Col[]) => (at.priced ? cols : []);
  if (!at.cancelled) {
    switch (v) {
      case 'refunded': return [C.people, C.amountBack, C.backTo, C.refundedOn, C.by];
      case 'cant_come': return [C.people, ...money([C.amount]), on(false, W.viewCols.saidSoOn)];
      case 'released': return [C.people, ...money([C.amount]), on(false, W.viewCols.releasedOn)];
      case 'taken_off': return [C.people, on(false, W.viewCols.takenOffOn), C.by];
      default: return searchColumns(at);
    }
  }
  switch (v) {
    case 'owed': return [C.people, C.amount, C.status, C.how];
    case 'refunded': return [C.people, C.amountBack, C.status, C.how, on(true), C.by];
    case 'nothing': return [C.people, C.amount, C.status];
    case 'cant_come': return [C.people, ...money([C.amount]), C.status, on(true)];
    default: return searchColumns(at);
  }
}

/** The Coming view's columns: People · (Amount · Payment · How) · Signed up, then one for each question the form asks. */
function comingColumns(at: { priced: boolean }, questions: ReturnType<typeof answerColumns>): Col[] {
  return [
    { key: 'people', head: W.cols.people, num: true, cell: s => count(comingPeople(s).length) },
    ...(at.priced ? [
      { key: 'amount', head: PW.whosComing.cols.amount, num: true, cell: (s: ClubSignup) => money(s.money ? s.money.totalCents : 0) },
      { key: 'payment', head: PW.whosComing.cols.payment, cell: (s: ClubSignup) => <PaymentPill signup={s} /> },
      { key: 'how', head: PW.whosComing.cols.how, cell: (s: ClubSignup) => (s.money?.paidMethod ? PW.whosComing.howCell[s.money.paidMethod] : PW.whosComing.noHow) },
    ] : []),
    // A family paying right now has not signed up yet: no day, and its answers stay unread until it has.
    { key: 'signedUp', head: W.cols.signedUp, cell: s => (s.paying ? PW.whosComing.noHow : day(s.createdAt)) },
    ...questions.map(q => ({ key: 'q-' + q.id, head: q.label, wide: true, cell: (s: ClubSignup) => (s.paying ? '' : answerCell(q, s)) })),
  ];
}

/** A sent team list's cell under a family view's column (Part 5): People, the day it was sent, who sent it, and the search's
 *  "On {team}'s list". A family question's answer is the family's; a team list's own answers are in its window. */
function teamCell(t: ClubTeamList, key: string): ReactNode {
  switch (key) {
    case 'people': return count(teamComing(t).length);
    case 'signedUp': case 'on': return t.sentAt ? day(t.sentAt) : dash;
    case 'by': return t.sentByName ?? dash;
    // The Coming view has no Status column: the open request sits in Payment, where a family's "Asked to withdraw" does.
    case 'payment': return t.request ? <AskedChip team={t} /> : '';
    case 'status': return t.request ? <AskedChip team={t} /> : <span className={repKit.chip}>{TW.onList(t.teamName)}</span>;
    default: return '';
  }
}

/** An ended team list's cell on a cancelled event's view (ask 84): what still goes back, how, and Confirm received while money the
 *  team said it sent waits (its bill window, `onConfirm`). */
function endedTeamCell(t: ClubTeamList, key: string, onConfirm: () => void): ReactNode {
  const b = t.bill;
  const where = endedTeamView(t);
  switch (key) {
    case 'people': return count(teamComing(t).length);
    case 'amount': return !b || where === 'nothing' ? dash : money(where === 'owed' ? endedTeamOwed(t) : b.backGivenCents);
    case 'back': return b ? money(b.backGivenCents) : dash;
    case 'status':
      if (b && b.waitingCents > 0) {
        return <button type="button" className="btn btn-outline btn-sm" onClick={ev => { ev.stopPropagation(); onConfirm(); }}>{TEAM_BILL_WORDS.club.confirm}</button>;
      }
      if (where === 'owed') return <span className={`${repKit.chip} ${repKit.chipWarn}`}>{RW.club.pills.byHand}</span>;
      if (where === 'refunded') return <span className={repKit.chip}>{RW.club.pills.refunded}</span>;
      return <span className={repKit.chip}>{b ? TEAM_BILL_WORDS.cancelled.status.cancelled : W.status.ended_by_cancel}</span>;
    case 'how': return endedTeamBackTo(t) ?? dash;
    case 'on': return t.endedAt ? day(t.endedAt) : dash;
    default: return dash;
  }
}

/** The files' rows of the sent team lists (drawing tab 6: "The export gains a Team column"): no contact, no reference. */
function teamExportRows(teams: readonly ClubTeamList[]): Record<string, string>[] {
  return teams.flatMap(t => teamComing(t).map(p => ({
    firstName: p.first, lastName: p.last, adultOrChild: p.child ? W.window.child : W.window.adult,
    signup: t.teamName, team: t.teamName, contactEmail: '', signedUp: t.sentAt ? day(t.sentAt) : '', reference: '',
    ...Object.fromEntries(Object.entries(p.answers).map(([q, a]) => [`a:${q}`, a])),
  })));
}

/** The query matches this sign-up only through people who came off (a person with `withdrawnAt`): its Status reads Withdrawn. */
function withdrawnOnly(s: ClubSignup, query: string): boolean {
  const match = (people: ClubSignup['people']) => signupMatches({ contactName: s.contactName, people }, query);
  return match(s.people) && !match(s.people.filter(p => !p.withdrawnAt));
}

/** The search's columns, and a cancelled event's Everyone: Sign-up · People · Amount · Status · (How) · On · By. */
function searchColumns(at: { cancelled: boolean; priced: boolean }, query = ''): Col[] {
  return [C.people, ...(at.priced ? [C.amount] : []), query.trim() ? statusFound(query) : C.status, ...(at.cancelled && at.priced ? [C.how] : []), on(at.cancelled), C.by];
}

/** A sign-up's window (drawing tab 7): each person, the contact, the answers; Send the link again and Take off the list. */
function SignupWindow({ slug, event: e, signup: s, data, onClose, onDone }: {
  slug: string; event: ClubEvent; signup: ClubSignup; data: WhosComingData; onClose: () => void; onDone: (text: string) => void;
}) {
  const WW = W.window;
  const isPhone = useIsPhone();
  const [health, setHealth] = useState<Record<string, string> | null>(null);
  const [healthFailed, setHealthFailed] = useState(false);
  const [asking, setAsking] = useState(false);
  const [receiving, setReceiving] = useState(false);
  const [undoing, setUndoing] = useState(false);
  // Session 4A: the question a paid sign-up's Take off the list asks (refund it, or take it off with nothing to refund), and Mark refunded.
  const [refunding, setRefunding] = useState<'refund' | 'takenBack' | null>(null);
  const [marking, setMarking] = useState(false);
  // Session 4B: the answer to a family's request to withdraw.
  const [answering, setAnswering] = useState(false);
  // The moment the window opened: whether its hold has run out is read once, not on every render.
  const [openedAt] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const readHealth = useCallback(async () => {
    // A "Can't come anymore" sign-up shows no answers (they went when it ended).
    if (s.state !== 'coming' || !data.health.asked || !data.health.readable) return;
    const r = await fetchHealth(slug, e.id, s.id).catch(() => null);
    if (!r?.ok) { setHealthFailed(true); return; }
    setHealth(r.data.health[s.id] ?? {});
  }, [data.health, e.id, slug, s.id, s.state]);
  useDeferredLoad(true, readHealth);

  const act = (what: 'take_off' | 'send_again') => moneyAct({ act: what }, what === 'send_again' ? W.say.sentAgain(s.contactEmail) : W.say.tookOff);

  /** Refund and take off the list (Session 4A): the page says what the refund did, by what Stripe answered. */
  async function refundAndTakeOff(amountCents: number, recordedPayment: boolean) {
    if (busy) return;
    setBusy(true); setError(null);
    const r = await postSignupActFull(slug, e.id, s.id, { act: 'refund_take_off' });
    setBusy(false);
    if (r.failed) { setError(r.failed); return; }
    const C = RW.club.cancelled;
    onDone(r.status === 'pending' ? C.onItsWay(1) : r.status === 'by_hand' ? (recordedPayment ? C.direct(1, amountCents) : C.couldnt(1, amountCents))
      : r.status === 'succeeded' ? C.refunded(1, amountCents) : W.say.tookOff);
  }

  async function moneyAct(body: Record<string, unknown>, said: string) {
    if (busy) return;
    setBusy(true); setError(null);
    const failed = await postSignupAct(slug, e.id, s.id, body);
    setBusy(false);
    if (failed) setError(failed); else onDone(said);
  }

  const answerOf = (q: WhosComingData['questions'][number], person: number | null): string => {
    const key = answerKey(person, q.id);
    if (!q.health) return s.answers[key] ?? WW.noAnswer;
    if (!data.health.readable) return WW.healthHidden;
    if (healthFailed) return W.say.healthFailed;
    return health == null ? WW.healthLoading : health[key] ?? WW.noAnswer;
  };
  const per = data.questions.filter(q => q.asked === 'per_subject');
  const once = data.questions.filter(q => q.asked === 'once');
  const canSendAgain = !signupSendAgainRefusal(e, s.state, tournamentToday());
  // Part 4 (rulings 7 and 8): money on the sign-up. Mark received while held, or after the release (back on only while spots
  // remain: the server says); undo a Mark received. Session 4A: what the money is decides the doors (refundStanding).
  const m = paidEventsOpen() ? s.money : null;
  const standing = refundStanding(m);
  // Stage 3 Session B3: a lost dispute's block says the loss; the payment facts don't say it a second time.
  const lostShown = disputeSaysLoss(s.dispute);
  // Session 3: a card or bank payment is Stripe's answer — never marked or undone by hand (ES038), except one the bank or card
  // company took back (Session 4A ruling 4A-9): the family may pay another way, and Mark received says so.
  // Mig 586: a sign-up the club took off is listed (its names kept to the clean-up) but has no door left, except Mark refunded on
  // its refund by hand.
  const onList = s.state !== 'taken_off';
  const canReceive = onList && !!m && !e.cancelledAt
    && ((!m.rail && (m.state === 'held' || (m.state === 'released' && s.state !== 'not_coming'))) || standing === 'taken_back');
  // Not once a part of it went back (a withdrawal, a refund made in Stripe): the refund and its credit note would stand on money the books no longer hold.
  const canUndo = onList && !!m && !m.rail && m.state === 'paid' && !m.refund && !m.parts.length;
  const recorded = !!m && (!m.rail || !!m.receivedAgainAt);
  // Refund and take off the list: a payment that still stands. A refund waiting on the club is marked refunded from here too.
  const canRefund = onList && standing === 'refundable';
  const canTakeOffTakenBack = onList && standing === 'taken_back';
  // A part refund waiting on the club (a withdrawal on a recorded payment) is marked refunded from here too (Session 4B).
  const markable = m?.refund?.status === 'by_hand' ? m.refund : m?.parts.find(r => r.status === 'by_hand') ?? null;
  // Session 4B: a family's open request to withdraw. Answered by whoever opens Events.
  const request = m?.request?.state === 'open' ? m.request : null;
  const canAnswer = onList && !!m && !!request && s.state === 'coming' && !e.cancelledAt;
  const requestNames = request ? s.people.filter(p => p.withdrawRequestId === request.id && p.coming).map(p => p.firstName) : [];
  // A paid sign-up never takes the plain Take off the list: its money decides which door it has.
  const plainTakeOff = onList && standing === 'none';
  // A sign-up whose money went back and that came off the list (rulings 3 and 4 of 2026-12-02): read only, led by What happened.
  const refunded = !!m?.refund && (s.state === 'taken_off' || s.state === 'ended');
  const happened = whatHappened(s, m);
  const cleanUpLine = WW.cleanUp(formatShortWeekdayDate(signupsRemovedOn(e)), !!e.cancelledAt);
  const refundCents = m ? refundAmountCents(m) : 0;
  // The whole sign-up's refund is a different decision from a request about some of its people: while one waits, that door ends the
  // body as a plain red line (a rare door never takes a foot row), and it says "everyone" when two or more are still coming.
  const refundDoorAtEnd = canRefund && !!request;
  const everyoneComing = comingPeople(s).length >= 2;
  const refundDoorWords = recorded ? (everyoneComing ? RW.club.takeOff.goDirectEveryone : RW.club.takeOff.goDirect) : (everyoneComing ? RW.club.takeOff.goEveryone : RW.club.takeOff.go);
  const lastReceived = m ? m.marks.map(k => k.act).lastIndexOf('received') : -1;

  if (receiving && m) {
    return <ReceiveWindow slug={slug} event={e} signup={s} money={m} onClose={() => setReceiving(false)} onDone={onDone} />;
  }
  if (undoing && m) {
    const ended = Date.parse(m.heldUntil) <= openedAt;
    return (
      <KitDialog kind="question" busy={busy} onClose={() => { setUndoing(false); setError(null); }} title={PW.receive.undoTitle}
        footer={(
          <>
            <DialogCancel>{PW.receive.keep}</DialogCancel>
            <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void moneyAct({ act: 'undo_received' }, PW.receive.say.undone)}>{PW.receive.undoGo}</button>
          </>
        )}>
        <p className={css.askMeta}>{s.contactName}</p>
        <p className={css.askBody}>{ended ? PW.receive.undoBodyEnded : PW.receive.undoBody(((d) => (d === null ? null : formatShortWeekdayDate(d)))(holdDay(m.heldUntil)))}</p>
        {error && <p className={css.fieldError} role="alert">{error}</p>}
      </KitDialog>
    );
  }
  if (marking && markable) {
    return <MarkRefundedWindow slug={slug} eventId={e.id} eventName={e.name} refundId={markable.id} name={s.contactName} amountCents={markable.amountCents}
      taxable={!!m && m.taxClass === 'taxable'} part={!markable.whole} onClose={() => setMarking(false)} onDone={onDone} />;
  }
  if (answering && m && request) {
    return <AnswerWindow slug={slug} event={e} signup={s} money={m} request={request} onClose={() => setAnswering(false)} onDone={onDone} />;
  }
  if (refunding && m) {
    const TO = RW.club.takeOff;
    const refund = refunding === 'refund';
    // Session 4B (/accounting MUST 5): everything already went back, so the take-off moves no money; the fee that still stands is what is left of it.
    const nothing = refund && refundCents <= 0;
    const feeLeft = Math.max(0, m.chargeCents - m.totalCents - m.parts.reduce((n, r) => n + r.feeCents, 0));
    const methodKey = m.paidMethod === 'cash' || m.paidMethod === 'cheque' || m.paidMethod === 'etransfer' ? m.paidMethod : 'other';
    const title = !refund ? TO.takenBackTitle(s.contactName) : nothing ? TO.nothingTitle(s.contactName) : recorded ? TO.directTitle(s.contactName) : TO.cardTitle(s.contactName, refundCents);
    const body = !refund ? TO.takenBack(refundCents) : nothing ? TO.nothingBody
      : recorded ? TO.direct(refundCents, methodKey, m.sellerName)
        : m.rail === 'bank_debit' ? TO.bank(refundCents, feeLeft) : TO.card(refundCents, feeLeft);
    return (
      <KitDialog kind="question" busy={busy} onClose={() => { setRefunding(null); setError(null); }} title={title}
        footer={(
          <>
            <DialogCancel>{TO.keep}</DialogCancel>
            <button type="button" className="btn btn-danger" disabled={busy}
              onClick={() => void (refund ? refundAndTakeOff(refundCents, recorded) : moneyAct({ act: 'take_off' }, W.say.tookOff))}>{refund ? (recorded || nothing ? TO.goDirect : TO.go) : RW.club.takenBack.takeOff}</button>
          </>
        )}>
        <p className={css.askMeta}>{namesLine(s.people)}</p>
        <p className={css.askBody}>{body}</p>
        {refund && m.inStripeCents > 0 && <p className={css.askBody}>{WD.club.already(m.inStripeCents)}</p>}
        <p className={css.askBody}>{TO.names(refund ? W.views.refunded : W.views.taken_off)}</p>
        {refund && <p className={css.askBody}>{TO.kept(s.contactName)}</p>}
        {error && <p className={css.fieldError} role="alert">{error}</p>}
      </KitDialog>
    );
  }
  if (asking) {
    return (
      <KitDialog kind="question" busy={busy} onClose={() => { setAsking(false); setError(null); }} title={WW.takeOffAsk(s.contactName)}
        footer={(
          <>
            <DialogCancel>{WW.keep}</DialogCancel>
            <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void act('take_off')}>{WW.takeOffGo}</button>
          </>
        )}>
        <p className={css.askMeta}>{namesLine(s.people)}</p>
        <p className={css.askBody}>{WW.takeOffBody(s.state === 'coming' && e.signup.spots != null)}</p>
        {error && <p className={css.fieldError} role="alert">{error}</p>}
      </KitDialog>
    );
  }
  return (
    <KitDialog kind="form" record size="medium" eyebrow={WW.eyebrow} title={s.contactName} onClose={onClose} busy={busy}
      footerStart={error ? <p className={css.fieldError} role="alert">{error}</p> : undefined}
      footer={(
        <>
          {plainTakeOff && <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setAsking(true)}>{WW.takeOff}</button>}
          {canRefund && !refundDoorAtEnd && <button type="button" className="btn btn-danger" disabled={busy} onClick={() => setRefunding('refund')}>{refundDoorWords}</button>}
          {canTakeOffTakenBack && <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setRefunding('takenBack')}>{RW.club.takenBack.takeOff}</button>}
          {canUndo && <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setUndoing(true)}>{PW.whosComing.window.undo}</button>}
          {canSendAgain
            ? <button type="button" className={`btn ${canReceive || canRefund || canAnswer || !!markable ? 'btn-outline' : 'btn-lime'}`} disabled={busy} onClick={() => void act('send_again')}>{WW.sendAgain}</button>
            : (canAnswer || (!canReceive && !markable)) && <DialogCancel>{WW.close}</DialogCancel>}
          {canAnswer && <button type="button" className="btn btn-lime" disabled={busy} onClick={() => setAnswering(true)}>{WD.club.answer}</button>}
          {canReceive && <button type="button" className="btn btn-lime" disabled={busy} onClick={() => setReceiving(true)}>{PW.whosComing.window.markReceived}</button>}
          {markable && <button type="button" className="btn btn-lime" disabled={busy} onClick={() => setMarking(true)}>{RW.club.byHand.mark}</button>}
        </>
      )}>
      {request && (
        <Callout tone="warn" role="status" icon={<AlertTriangle size={16} aria-hidden />}>
          <b>{WD.club.title(s.contactName, requestNames, request.everyone)}</b>
          <span className={repKit.calloutSub}>{WD.club.cardBody(formatShortWeekdayDate(orgDayKey(request.askedAt)), request.kind === 'moved' && !!m?.movePromisedAt, requestNames, request.everyone,
            request.kind === 'moved' && m?.movedAt ? formatShortWeekdayDate(orgDayKey(m.movedAt)) : null)}</span>
        </Callout>
      )}
      <dl className={css.facts}>
        {happened && (
          <>
            <dt>{WW.whatHappened}</dt>
            <dd>
              {happened}
              {refunded && m?.refund && refundLines(m.refund).map(line => <span key={line} className={css.factSub}>{line}</span>)}
            </dd>
          </>
        )}
        <dt>{WW.people}</dt>
        <dd>{s.people.map(p => (
          <span key={p.position} className={css.factLine}>
            {p.firstName} {p.lastName}
            <span className={css.factSub}>{p.child ? WW.child : WW.adult}{!p.withdrawnAt && (!p.coming || s.state !== 'coming') ? `, ${WW.notComing.toLowerCase()}` : ''}</span>
            {request && p.coming && !p.withdrawnAt && p.withdrawRequestId === request.id && (
              <span className={css.factSub}>{WD.club.askedLine(formatShortWeekdayDate(orgDayKey(request.askedAt)))}</span>
            )}
            {p.withdrawnAt && <span className={css.factSub}>{WD.club.withdrawnLine(formatShortWeekdayDate(orgDayKey(p.withdrawnAt)), withdrawnRefund(p, m))}</span>}
          </span>
        ))}</dd>
        <dt>{WW.contact}</dt>
        <dd>{s.contactName}<span className={css.factSub}>{s.contactEmail}</span></dd>
        {!refunded && (
          <>
            <dt>{WW.signedUp}</dt>
            <dd>{formatShortWeekdayDate(orgDayKey(s.createdAt))}</dd>
            <dt>{WW.reference}</dt>
            <dd>{s.ref}</dd>
          </>
        )}
        {m && !refunded && (
          <>
            <dt>{PW.whosComing.window.amount}</dt>
            <dd>{money(m.totalCents)}{m.taxCents > 0 && m.taxName && <span className={css.factSub}>{PW.whosComing.window.includesTax(m.taxCents, m.taxName)}</span>}</dd>
            <dt>{PW.whosComing.window.payment}</dt>
            <dd>
              <PaymentPill signup={s} long />
              <span className={css.factSub}>
                {m.state === 'paid' && m.paidOn && m.paidMethod && m.rail ? `${PW.whosComing.window.paidOn(formatRecordDay(m.paidOn), PW.whosComing.how[m.paidMethod])}. ${PW.whosComing.window.paysOnline(PW.whosComing.how[m.rail])}`
                  : m.state === 'clearing' ? PW.whosComing.window.clearingSince(formatRecordDay(m.startedAt))
                  : m.state === 'paid' && m.paidOn && m.paidMethod ? PW.whosComing.window.paidOn(formatRecordDay(m.paidOn), PW.whosComing.how[m.paidMethod])
                  : m.state === 'released' ? PW.whosComing.window.releasedOn(formatRecordDay(heldUntilDay(m.heldUntil)))
                    : PW.whosComing.window.paysDirect}
              </span>
              {/* Paid again after it was taken back: its last Mark received says so (4A-9), in its own words, below. */}
              {m.marks.map((k, i) => (k.act === 'received' && !!m.receivedAgainAt && !!m.reversedAt && i === lastReceived ? null : (
                <span key={i} className={css.factSub}>
                  {k.act === 'received' ? PW.whosComing.window.marked(k.by, formatRecordDay(k.at)) : PW.whosComing.window.undone(k.by, formatRecordDay(k.at))}
                </span>
              )))}
              {standing === 'taken_back' && !lostShown && <span className={css.factSub}>{RW.club.takenBack.line(m.rail)}</span>}
              {!!m.reversedAt && !!m.receivedAgainAt && lastReceived >= 0 && (
                <span className={css.factSub}>{RW.club.takenBack.receivedAgain(m.marks[lastReceived].by, formatRecordDay(m.marks[lastReceived].at))}</span>
              )}
              {standing === 'clearing' && <span className={css.factSub}>{RW.club.takeOff.clearing}</span>}
              {m.refund && refundLines(m.refund).map(line => <span key={line} className={css.factSub}>{line}</span>)}
              {/* Session 4B: each withdrawal's and part refund's own lines (where it stands, who marked it, its credit note). */}
              {m.parts.map(r => partLines(r).map(line => <span key={`${r.id}.${line}`} className={css.factSub}>{line}</span>))}
            </dd>
          </>
        )}
        {/* Session 4B (ruling 4; /accounting SHOULD 4): every version of the receipt, each with its credit notes in it, to open
            or send again. Only a payment that was paid has one. */}
        {m?.paidOn && (
          <>
            <dt>{WD.club.receipt}</dt>
            <dd><ReceiptLinks slug={slug} eventId={e.id} signupId={s.id} email={s.contactEmail} /></dd>
          </>
        )}
      </dl>
      {/* Stage 3 Session B3 (Ask 1): the card dispute, the block tournament teams and house league show, in the event's words. */}
      {disputeShows(s.dispute) && <DisputeBlock d={s.dispute} orgSlug={slug} team={false} isPhone={isPhone} paidAgain={!!m?.reversedAt && !!m.receivedAgainAt} />}
      {/* Off the list, its names are on the same clock as everyone's (rulings 3 and 7 of 2026-12-02). */}
      {s.state !== 'coming' && <p className={`${wc.note} ${wc.windowNote}`}>{cleanUpLine}</p>}
      {s.state === 'coming' && (per.length > 0 || once.length > 0) && (
        <dl className={`${css.facts} ${wc.answers}`}>
          {[...comingPeople(s).flatMap(p => per.map(q => ({ q, person: p.position as number | null, who: p.firstName }))),
            ...once.map(q => ({ q, person: null as number | null, who: WW.forSignup as string }))].map(a => (
            <div key={`${a.person ?? 'once'}.${a.q.id}`} className={wc.pair}>
              <dt>{a.q.label}<span className={css.factSub}>{a.who}</span></dt>
              <dd className={a.q.health && !data.health.readable ? wc.hidden : undefined}>{answerOf(a.q, a.person)}</dd>
            </div>
          ))}
        </dl>
      )}
      {refundDoorAtEnd && (
        <div className={wc.endDoor}>
          <RecordDelete onClick={() => setRefunding('refund')}>{refundDoorWords}</RecordDelete>
        </div>
      )}
    </KitDialog>
  );
}

// ─── The files (house league's menu; a health answer only in the logged opt-in file) ──────────────────────────────────────

function fileCols(data: WhosComingData, withHealth: boolean, withTeam = false): ExportColumnDef[] {
  return [
    { label: 'First Name', key: 'firstName', format: 'text' },
    { label: 'Last Name', key: 'lastName', format: 'text' },
    { label: 'Adult or Child', key: 'adultOrChild', format: 'text' },
    { label: 'Sign-up', key: 'signup', format: 'text' },
    // Part 5: which team list a person came on (empty for a family's).
    ...(withTeam ? [{ label: TW.teamCol, key: 'team', format: 'text' as const }] : []),
    { label: 'Contact Email', key: 'contactEmail', format: 'text', sensitive: true },
    { label: 'Signed Up', key: 'signedUp', format: 'text' },
    { label: 'Reference', key: 'reference', format: 'text' },
    // A health column is sensitive, and is in no file but the one that asked for health answers.
    ...data.questions.filter(q => withHealth || !q.health)
      .map(q => ({ label: q.label, key: `a:${q.id}`, format: 'text' as const, ...(q.health ? { sensitive: true } : {}) })),
  ];
}

async function exportEventXlsx(eventName: string, org: string | undefined, data: WhosComingData, rows: Record<string, string>[], withContacts: boolean, withHealth: boolean, withTeam: boolean) {
  if (!rows.length) return;
  const cols = fileCols(data, withHealth, withTeam);
  const dataset = withHealth ? 'event-sign-ups-with-health-answers' : withContacts ? 'event-sign-ups-with-contacts' : 'event-sign-ups';
  await downloadXLSX(buildFilename({ org, dataset, scope: eventName }, 'xlsx'),
    serializeHeaders(cols, withContacts), serializeRows(rows, cols, withContacts), 'Sign-ups');
}

function exportEventCsv(org: string | undefined, data: WhosComingData, rows: Record<string, string>[], withTeam: boolean) {
  const cols = fileCols(data, false, withTeam);
  // Every cell formula-safe: the names and answers come from a public form (lib/export/formula-safe.ts).
  downloadCSVBlob(buildFilename({ org, dataset: 'event-sign-ups' }, 'csv'),
    generateCSV(formulaSafeRow(serializeHeaders(cols)), serializeRows(rows, cols).map(formulaSafeRow)));
}

/** The list on paper: names, Adult or Child, the sign-up and its day. No contact, no answer (it gets left on a table). */
async function exportEventPdf(eventName: string, org: string | undefined, orgName: string | undefined, slug: string, rows: Record<string, string>[], withTeam: boolean) {
  if (!rows.length) return;
  const settings = { ...DEFAULT_PDF_SETTINGS, ...((await fetchResolvedPdfSettings(`/api/admin/org/pdf-settings?orgSlug=${encodeURIComponent(slug)}&resolve=1`)) ?? {}) };
  const cols: ExportColumnDef[] = [
    { label: 'Name', key: 'name', format: 'text' },
    { label: 'Adult or Child', key: 'adultOrChild', format: 'text' },
    { label: 'Sign-up', key: 'signup', format: 'text' },
    ...(withTeam ? [{ label: TW.teamCol, key: 'team', format: 'text' as const }] : []),
    { label: 'Signed Up', key: 'signedUp', format: 'text' },
  ];
  const pdfRows = rows.map(r => [`${r.firstName} ${r.lastName}`, r.adultOrChild, r.signup, ...(withTeam ? [r.team ?? ''] : []), r.signedUp]);
  await downloadPDF(buildFilename({ org, dataset: 'event-sign-ups', scope: eventName }, 'pdf'), W.title,
    // dot-join-ok: a PDF's quiet subtitle, two items (the registrations file's own form).
    [eventName, `${count(rows.length)} ${rows.length === 1 ? 'person' : 'people'}`].join('  ·  '),
    serializeHeaders(cols), pdfRows, settings, { identity: orgName });
}

/** One press on a sign-up (the route's acts): null when it landed, else the refusal's words. */
async function postSignupAct(slug: string, eventId: string, signupId: string, body: Record<string, unknown>): Promise<string | null> {
  return (await postSignupActFull(slug, eventId, signupId, body)).failed;
}

/** The same press, with what a refund did (Session 4A: `status` is succeeded, pending or by_hand when Stripe refused). */
async function postSignupActFull(slug: string, eventId: string, signupId: string, body: Record<string, unknown>): Promise<{ failed: string | null; status: string | null }> {
  try {
    const r = await moneyFetch<{ ok?: true; error?: string; status?: string | null }>(eventsApi(slug, `/${eventId}/signups/${signupId}`), jsonInit('POST', body));
    return r.ok ? { failed: null, status: r.data.status ?? null } : { failed: refusalText(r.data, EVENTS_WORDS.say.failed), status: null };
  } catch {
    return { failed: EVENTS_WORDS.say.failed, status: null };
  }
}

/** A sign-up's payment, as house league's fee pills read it (drawing tab 4): Held until {day} (amber), Paid (green), Released. */
function PaymentPill({ signup: s, long = false }: { signup: ClubSignup; long?: boolean }) {
  const m = s.money;
  // Ruling 2026-12-04: on the card or bank page right now. Quiet (no amber: nothing is late), and it changes by itself.
  if (s.paying) return <span className={repKit.chip}>{PW.whosComing.payingPill}</span>;
  // Session 4A: a refund and a payment taken back say so (Refunded, Refund on its way, Refund by hand, Taken back, Refund when it clears).
  const refund = refundPill(m);
  if (refund) return <span className={`${repKit.chip}${refund.warn ? ` ${repKit.chipWarn}` : ''}`}>{refund.label}</span>;
  if (!m || m.state === 'ended') return <>{PW.whosComing.noHow}</>;
  // Stage 3 Session B3 (Ask 1): an open card dispute in Paid's place (a win reads Paid again; a loss is the taken-back pill above).
  const chip = s.dispute ? disputeChip(s.dispute) : null;
  if (s.dispute && chip) return <DisputeChipPill d={s.dispute} kind={chip} />;
  // Session 4B: a family's open request to withdraw, in amber, over what was paid.
  if (m.request?.state === 'open') return <span className={`${repKit.chip} ${repKit.chipWarn}`}>{WD.club.chip}</span>;
  if (m.state === 'paid') return <span className={`${repKit.chip} ${repKit.chipGood}`}>{PW.whosComing.paidPill}</span>;
  if (m.state === 'clearing') return <span className={`${repKit.chip} ${repKit.chipWarn}`}>{PW.whosComing.clearingPill}</span>;
  if (m.state === 'held') {
    const d = holdDay(m.heldUntil);
    return <span className={`${repKit.chip} ${repKit.chipWarn}`}>{long ? PW.whosComing.window.heldUntil(d === null ? null : formatShortWeekdayDate(d)) : PW.whosComing.heldUntilPill(d === null ? null : day(d))}</span>;
  }
  return <span className={repKit.chip}>{PW.whosComing.releasedPill}</span>;
}

/** Stage 3 Session B3 (Ask 1): an open dispute's chip, amber only for the person who answers in Stripe (who set up payouts), its
 *  sentence on tap in a small floating card (owner 2026-12-14: in the cell it wrapped to a few characters a line and made the row
 *  hundreds of pixels tall; see FloatingTip). Its own press: the row behind it opens the sign-up. */
function DisputeChipPill({ d, kind }: { d: DisputeRecord; kind: DisputeChip }) {
  const tip = useFloatingTip();
  return (
    <span className={wc.disputeChip}>
      <button type="button" className={`${repKit.chip} ${d.youAnswer ? repKit.chipWarn : repKit.chipInfo} ${wc.chipButton}`}
        aria-expanded={tip.open} onClick={tip.toggle}>
        {DISPUTE_WORDS.chip[kind]}
      </button>
      <FloatingTip tip={tip} label={DISPUTE_WORDS.chip[kind]}>{disputeTip(d)}</FloatingTip>
    </span>
  );
}

/**
 * The first fact of a sign-up off the list (rulings 3 and 7 of 2026-12-02): what happened, the amount, the day and who pressed it
 * ("Refunded $125.00 to the card on Dec 2, by Dev Owner. Taken off the list."). A by-hand refund's marker follows in its lines.
 * Null for a sign-up still coming, or released (its Payment row says so).
 */
function whatHappened(s: ClubSignup, m: ClubSignup['money']): string | null {
  const WW = W.window;
  const r = m?.refund ?? null;
  if (r && (s.state === 'taken_off' || s.state === 'ended')) return `${refundLead(r)} ${WW.because[r.reason]}`;
  if (!s.endedAt) return null;
  if (s.state === 'taken_off') return WW.takenOff(day(s.endedAt), s.takenOffBy);
  if (s.state === 'not_coming') return WW.saidSo(day(s.endedAt));
  if (s.state === 'ended') return WW.endedByCancel(day(s.endedAt));
  return null;
}

/** What a refund did and where it stands, in a sentence: "Refunded $125.00 to the card on Dec 2, by Dev Owner." */
function refundLead(r: SignupRefund): string {
  const WW = W.window;
  const amount = money(r.amountCents);
  const started = day(r.createdAt);
  const place = (r.rail ? W.backTo[r.rail] : W.backTo.card).toLowerCase();
  return r.status === 'succeeded'
    ? (r.marked || !r.rail
      ? WW.refundedByHand(amount, day(r.refundedOn ?? r.marked?.at ?? r.createdAt), r.startedBy)
      : WW.refundedTo(amount, place, day(r.refundedOn ?? r.createdAt), r.startedBy))
    : r.status === 'pending' ? (r.waitsForDispute ? WW.refundWaitsForDispute(amount, started, r.startedBy) : WW.refundOnItsWay(amount, place, started, r.startedBy))
      : r.status === 'by_hand' ? WW.refundByHand(amount, started, r.startedBy)
        : WW.refundWhenClears(amount, started, r.startedBy);
}

/** A withdrawal's or part refund's lines under Payment (Session 4B): what it did, why, who marked it, its credit note. */
function partLines(r: SignupRefund): string[] {
  return [`${refundLead(r)} ${W.window.because[r.reason]}`, ...refundLines(r)];
}

/** What the yes that took a person off did with the money: that refund's own amount (only when it named one person, since a refund is for the
 *  whole request) and where it stands; null when the yes moved no money (everything was already back). */
function withdrawnRefund(p: ClubSignupPerson, m: ClubSignup['money']): { amount: number | null; status: SignupRefund['status'] } | null {
  if (!m) return null;
  const asked = m.request && m.request.id === p.withdrawRequestId ? m.request : null;
  const refund = asked?.refundId ? m.parts.find(r => r.id === asked.refundId) ?? null : null;
  if (!refund) return null;
  return { amount: asked && asked.people.length === 1 ? refund.amountCents : null, status: refund.status };
}

/** A refund's lines in a sign-up's window: where it stands, who marked it and when, and its credit note's number. */
function refundLines(r: SignupRefund): string[] {
  const lines: string[] = [];
  const why = refundWhy(r);
  if (why) lines.push(why);
  if (r.marked) lines.push(RW.club.byHand.marked(r.marked.by, formatRecordDay(r.marked.at), r.marked.method));
  if (r.creditNote) lines.push(RW.email.creditNote.heading(r.creditNote));
  return lines;
}

/** What a refund or a payment taken back says on a pill (a phone row says it in words): null when the money is as it was. A part refund
 *  from the club's own Stripe dashboard leaves the sign-up standing and paid, so it has no pill (4B finishes it). */
function refundPill(m: ClubSignup['money']): { label: string; warn: boolean } | null {
  if (!m) return null;
  const P = RW.club.pills;
  const r = m.refund;
  if (r && (r.whole || r.status !== 'succeeded')) {
    return r.status === 'succeeded' ? { label: P.refunded, warn: false }
      : r.status === 'pending' ? { label: r.waitsForDispute ? P.waitsForDispute : P.onItsWay, warn: true }
        : r.status === 'by_hand' ? { label: P.byHand, warn: true }
          : { label: P.clearing, warn: true };
  }
  return refundStanding(m) === 'taken_back' ? { label: P.takenBack(m.rail), warn: true } : null;
}

/** The phone row's caption: "5 people, held until Apr 19", "2 people, paid", or the shipped "2 people, Apr 9" when free. */
function phoneCaption(s: ClubSignup): string {
  const n = comingPeople(s).length;
  if (s.paying) return PW.whosComing.phonePaying(n);
  const refund = refundPill(s.money);
  if (refund) return W.phoneSub(n, refund.label.toLowerCase());
  if (s.dispute && disputeChip(s.dispute)) return W.phoneSub(n, (isInquiry(s.dispute.status) ? DISPUTE_WORDS.chip.inquiry : DISPUTE_WORDS.chip.disputed).toLowerCase());
  if (s.money?.request?.state === 'open') return W.phoneSub(n, WD.club.chip.toLowerCase());
  if (s.money?.state === 'held') return PW.whosComing.phoneHeld(n, ((d) => (d === null ? null : day(d)))(holdDay(s.money.heldUntil)));
  if (s.money?.state === 'clearing') return PW.whosComing.phoneClearing(n);
  if (s.money?.state === 'paid') return PW.whosComing.phonePaid(n);
  return W.phoneSub(n, day(s.createdAt));
}

/**
 * MARK RECEIVED (house league's shipped window, ruling 7): the whole amount read-only (no part payments), the day it came (not
 * in the future) and how. A sign-up whose spots went back says that marking it puts it back; the server refuses when no spots
 * remain, in words.
 */
function ReceiveWindow({ slug, event: e, signup: s, money: m, onClose, onDone }: {
  slug: string; event: ClubEvent; signup: ClubSignup; money: NonNullable<ClubSignup['money']>; onClose: () => void; onDone: (text: string) => void;
}) {
  const R = PW.receive;
  const today = tournamentToday();
  const [on, setOn] = useState(today);
  const [method, setMethod] = useState<PayMethod | ''>('');
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openedAt] = useState(() => Date.now());
  async function go() {
    if (busy) return;
    if (!on || on > today || !method) { setError(R.say.refused); return; }
    setBusy(true); setError(null);
    const failed = await postSignupAct(slug, e.id, s.id, { act: 'received', on, method, reference });
    setBusy(false);
    if (failed) setError(failed); else onDone(R.say.done);
  }
  // A payment taken back (Session 4A) is paid, not held: no hold has run out, so nothing is put back.
  const ranOut = m.state === 'released' || (m.state !== 'paid' && Date.parse(m.heldUntil) <= openedAt);
  return (
    <KitDialog kind="form" size="medium" eyebrow={e.name} title={`${R.title}: ${s.contactName}`} onClose={onClose} busy={busy}
      footerStart={<span>{money(m.totalCents)}</span>}
      footer={(
        <>
          <DialogCancel>{R.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void go()}>{R.go}</button>
        </>
      )}>
      <FormError>{error}</FormError>
      {ranOut && <p className={ck.notice} role="note">{R.putsBack}</p>}
      <div className={ck.field}>
        <span className={ck.label}>{R.amount}</span>
        <div className={repKit.readonlyValue}>{money(m.totalCents)}</div>
        <p className={ck.hint}>{R.amountHint}</p>
      </div>
      <div className={css.twoCol}>
        <DayField id="ev-recv-day" label={R.day} value={on} onChange={setOn} max={today} />
        <label className={ck.field} htmlFor="ev-recv-how">
          <span className={ck.label}>{R.how}<span className={repKit.req} aria-hidden>*</span></span>
          <select id="ev-recv-how" className={ck.select} value={method} onChange={ev => setMethod(ev.target.value as PayMethod | '')}>
            <option value="">{R.choose}</option>
            {PAY_METHODS.map(k => <option key={k} value={k}>{PW.whosComing.how[k]}</option>)}
          </select>
        </label>
      </div>
      <div className={ck.field}>
        <label className={ck.label} htmlFor="ev-recv-ref">{R.reference}</label>
        <input id="ev-recv-ref" className={ck.input} maxLength={60} value={reference} onChange={ev => setReference(ev.target.value)} aria-describedby="ev-recv-ref-hint" />
        <p className={ck.hint} id="ev-recv-ref-hint">{R.referenceHint}</p>
      </div>
    </KitDialog>
  );
}

/**
 * ANSWER THE REQUEST (Session 4B; drawing tab 3, frames 3c to 3f). A family asked to withdraw some people (or everyone). The window
 * shows what a yes costs before it is pressed: the ticked people's ticket prices and the tax inside them, the family's share of the
 * processing fee as a tick (off by default; the club carries that cost) only when the family paid one, and what Stripe was already
 * sent back. After the event moved, the fee share is part of the refund and there is no Say no; a request naming everyone is Refund
 * and take off the list, the fee back in full (ruling 8). The figures are the database's (GET), never worked out here.
 */
function AnswerWindow({ slug, event: e, signup: s, money: m, request: q, onClose, onDone }: {
  slug: string; event: ClubEvent; signup: ClubSignup; money: NonNullable<ClubSignup['money']>;
  request: NonNullable<NonNullable<ClubSignup['money']>['request']>;
  onClose: () => void; onDone: (text: string) => void;
}) {
  const A = WD.club;
  const [quote, setQuote] = useState<{ without: WithdrawQuote; with: WithdrawQuote } | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [fee, setFee] = useState(false);
  const [saying, setSaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const url = eventsApi(slug, `/${e.id}/withdraw/${q.id}`);
  const load = useCallback(async () => {
    try {
      const r = await moneyFetch<{ quote?: { without: WithdrawQuote; with: WithdrawQuote } }>(url);
      if (r.ok && r.data.quote) setQuote(r.data.quote); else setLoadFailed(true);
    } catch {
      setLoadFailed(true);
    }
  }, [url]);
  useDeferredLoad(true, load);

  const people = s.people.filter(p => p.withdrawRequestId === q.id && p.coming);
  const names = people.map(p => p.firstName);
  const contact = s.contactName;
  // Mig 648 ("A move is the club's choice"): a request after a move is refund-only (no Say no, the fee share fixed) when a move
  // promised it (the club ticked it, or the payment read the old "cancels or moves" line). After an unticked move it is answered
  // as any request, with the move as a fact (/legal S4).
  const moved = q.kind === 'moved' && !!m.movePromisedAt;
  const movedOn = q.kind === 'moved' && m.movedAt ? formatShortWeekdayDate(orgDayKey(m.movedAt)) : null;
  // A promised request can't be refused, unless the payment was taken back since: nothing is left to refund, and the no is how it closes.
  const paymentGone = refundStanding(m) === 'taken_back';
  const everyone = q.everyone;
  const taxable = m.taxClass === 'taxable';
  const online = !!m.rail && !m.receivedAgainAt;
  const familyFee = m.chargeCents - m.totalCents;
  // The tick: only when the family paid a fee, it isn't returned in full already (everyone) or fixed (a moved event), and some of it is theirs.
  const share = quote?.with.feeShareCents ?? 0;
  const tick = !everyone && !moved && online && familyFee > 0 && share > 0;
  const q1 = quote ? (moved || (tick && fee) ? quote.with : quote.without) : null;
  const amount = q1 ? q1.ticketsCents + q1.feeCents : 0;
  const price = (p: ClubSignupPerson) => (p.child && m.priceKind === 'adult_child' ? m.childCents : m.adultCents);
  const taxName = taxable ? m.taxName : null;
  const askedDay = formatShortWeekdayDate(orgDayKey(q.askedAt));
  const askedLine = moved ? A.askedAfterMove(askedDay) : movedOn ? A.askedAfterMovePolicy(askedDay, movedOn) : A.askedOn(askedDay);

  async function answer(yes: boolean) {
    if (busy || !q1) return;
    setBusy(true); setError(null);
    try {
      const r = await moneyFetch<{ ok?: true; error?: string; amountCents?: number }>(url, jsonInit('POST', { yes, fee: yes && tick && fee, ...(yes ? { expectCents: amount } : {}) }));
      if (r.ok) onDone(yes ? A.said.yes(r.data.amountCents ?? amount, names, everyone) : A.said.no(contact));
      else setError(refusalText(r.data, EVENTS_WORDS.say.failed));
    } catch {
      setError(EVENTS_WORDS.say.failed);
    } finally {
      setBusy(false);
    }
  }

  if (saying) {
    return (
      <KitDialog kind="question" busy={busy} onClose={() => { setSaying(false); setError(null); }} title={A.noTitle(contact)}
        footer={(
          <>
            <DialogCancel>{A.notYet}</DialogCancel>
            <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void answer(false)}>{A.sayNo}</button>
          </>
        )}>
        <p className={css.askBody}>{A.noBody(names, contact)}</p>
        {error && <p className={css.fieldError} role="alert">{error}</p>}
      </KitDialog>
    );
  }

  const several = people.length > 1;
  const showFeeRow = !!q1 && q1.feeCents > 0;
  return (
    <KitDialog kind="form" size="medium" eyebrow={e.name} title={A.title(contact, names, everyone)} identity={askedLine} onClose={onClose} busy={busy}
      footerStart={error ? <p className={css.fieldError} role="alert">{error}</p> : undefined}
      footer={(
        <>
          {(!moved || paymentGone) && <button type="button" className="btn btn-ghost" disabled={busy || !q1} onClick={() => setSaying(true)}>{A.sayNo}</button>}
          <DialogCancel>{A.close}</DialogCancel>
          <button type="button" className="btn btn-danger" disabled={busy || !q1} onClick={() => void answer(true)}>{A.go(amount, names, everyone)}</button>
        </>
      )}>
      {loadFailed && <p className={css.fieldError} role="alert">{A.quoteFailed}</p>}
      {!q1 && !loadFailed && <p className={css.askBody} role="status">{A.loading}</p>}
      {q1 && (
        <div className={css.askStack}>
          <dl className={css.facts}>
            {people.map(p => (
              <div key={p.id} style={{ display: 'contents' }}>
                <dt>{A.person(p.firstName, p.child)}</dt>
                <dd>
                  {money(price(p))}
                  {taxName && !several && q1.ticketsTaxCents > 0 && <span className={css.factSub}>{A.includesTax(q1.ticketsTaxCents, taxName)}</span>}
                </dd>
              </div>
            ))}
            {showFeeRow && (
              <>
                <dt>{A.feeRow}</dt>
                <dd>
                  {money(q1.feeCents)}
                  {taxName && q1.feeTaxCents > 0 && <span className={css.factSub}>{A.includesTax(q1.feeTaxCents, taxName)}</span>}
                </dd>
              </>
            )}
            {(several || showFeeRow) && (
              <>
                <dt>{A.refundRow}</dt>
                <dd>
                  <strong>{money(amount)}</strong>
                  {taxName && several && q1.ticketsTaxCents + q1.feeTaxCents > 0 && <span className={css.factSub}>{A.includesTax(q1.ticketsTaxCents + q1.feeTaxCents, taxName)}</span>}
                </dd>
              </>
            )}
          </dl>
          {q1.alreadyCents > 0 && <p className={css.askBody}>{A.already(q1.alreadyCents)}</p>}
          {moved && <p className={`${ck.notice} ${ck.noticeWarn}`} role="note">{A.moved}</p>}
          {tick && (
            <label className={`${css.tick} ${css.tickWithHint}`}>
              <input type="checkbox" checked={fee} onChange={ev => setFee(ev.target.checked)} />
              <span>
                <span className={css.choiceName}>{A.feeTick(share)}</span>
                <span className={ck.hint}>{A.feeHint(contact, familyFee, share)}</span>
              </span>
            </label>
          )}
          <div className={ck.field}>
            <span className={ck.label}>{A.policy}</span>
            <p className={css.policyText}>{m.refundPolicy}</p>
            {/* A ticked move promised this family more than today's line says; the notice above tells it, so the line would contradict it. */}
            {(!moved || linePromisesMoveRefund(m.refundFixedLine)) && <p className={css.policyText}>{keptFixedRefundLine(m.refundFixedLine, m.sellerName)}</p>}
          </div>
          <p className={css.askBody}>
            {A.line({ amount, rail: online ? m.rail : null, names, contact, taxable, everyone, spots: people.length })}
            {!online && amount > 0 ? ` ${A.byHandNote(taxable)}` : ''}
          </p>
        </div>
      )}
    </KitDialog>
  );
}

/** Every version of a sign-up's receipt (Session 4B, ruling 4): each opens as its document (credit notes printed in it); the club
 *  can email the current one again. Read when the window opens; a list that didn't load says so and the window still works. */
function ReceiptLinks({ slug, eventId, signupId, email }: { slug: string; eventId: string; signupId: string; email: string }) {
  const R = WD.club;
  const base = eventsApi(slug, `/${eventId}/signups/${signupId}/receipt`);
  const [versions, setVersions] = useState<{ version: number; issuedOn: string }[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const r = await moneyFetch<{ versions: { version: number; issuedOn: string }[] }>(`${base}&list=1`).catch(() => null);
    if (!r?.ok) { setFailed(true); return; }
    setVersions(r.data.versions);
  }, [base]);
  useDeferredLoad(true, load);
  async function emailIt() {
    if (busy) return;
    setBusy(true); setSaid(null);
    const r = await moneyFetch<{ ok?: true; error?: string }>(base, jsonInit('POST', { act: 'email' })).catch(() => null);
    setBusy(false);
    setSaid(r?.ok ? R.receiptSent(email) : r ? refusalText(r.data, EVENTS_WORDS.say.failed) : EVENTS_WORDS.say.failed);
  }
  if (failed) return <span className={css.factSub}>{R.receiptFailed}</span>;
  if (!versions) return <span className={css.factSub}>{R.receiptLoading}</span>;
  return (
    <>
      {versions.map(v => (
        <span key={v.version} className={css.factLine}>
          <a className={css.receiptLink} href={`${base}&version=${v.version}`} target="_blank" rel="noopener noreferrer">{R.receiptVersion(v.version, formatShortWeekdayDate(v.issuedOn))}</a>
        </span>
      ))}
      {/* An action, not a document: a small outlined button set apart from the list of versions above it. */}
      <span className={css.receiptAction}>
        <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => void emailIt()}>{R.receiptEmail}</button>
      </span>
      {said && <span className={css.factSub} role="status">{said}</span>}
    </>
  );
}
