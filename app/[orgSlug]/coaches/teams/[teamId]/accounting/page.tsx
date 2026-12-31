'use client';
import { useState, useEffect, useCallback, useMemo, useRef, use, type ComponentType } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { DollarSign, Plus } from 'lucide-react';
import { useCoaches, useCoachSeasonPage } from '@/lib/coaches-context';
import CoachPageHeader from '@/components/coaches/CoachPageHeader';
import HubTabBar from '@/components/shared/HubTabBar';
import PageNotice, { type Notice } from '@/components/shared/PageNotice';
import { useLatestRef } from '@/components/coaches/useLatestRef';
import MoneyImportMenu, { type MoneyDataNotice } from '@/components/coaches/MoneyImportMenu';
import ClubHandoffDoor from '@/components/coaches/ClubHandoffDoor';
import { MoneyRefreshProvider, useOnMoneyRevisionBump } from '@/lib/coach-money-refresh';
import {
  RecordMoneyProvider, type RecordMoneyIntent, type ConversationBranch,
} from '@/lib/coach-record-money';
import { type MoneySummary, type DashboardHrefs } from '@/lib/coach-money-summary';
import { legacyMoneyAddress, type CoachMoneySection } from '@/lib/coach-money-links';
import OverviewDashboard from './OverviewDashboard';
import SetupOverview from './SetupOverview';
import CoachLoadError from '@/components/coaches/CoachLoadError';
import CoachNotGranted from '@/components/coaches/CoachNotGranted';
import LoadingState from '@/components/shared/LoadingState';
import styles from '../../../coaches.module.css';

// Code-split, not just lazy-mounted: each panel is 1000+ lines and a couple pull in
// heavy export libraries (e.g. ExcelJS), so a coach who only ever opens Overview +
// one tab shouldn't pay to download all seven. Panels live in ./{tab}/panel, NOT the
// page files: a page module may only export Next's page contract, and the build's
// route-type stubs fail `tsc` on any extra export (bitten 2026-08-12).
const BudgetPlanPanel = dynamic(() => import('./budget/panel').then(m => m.BudgetPlanPanel), { ssr: false });
const PlayerDuesPanel = dynamic(() => import('./dues/panel').then(m => m.PlayerDuesPanel), { ssr: false });
const FundraisersPanel = dynamic(() => import('./fundraisers/panel').then(m => m.FundraisersPanel), { ssr: false });
/* ⚖⚖ ONE TAB WHERE TWO WERE, AGAIN (Payables→Ledger fold, owner-approved 2026-08-28). The split's
   two faces (Transactions / Payables) were always one module behind one flag; the fold retires the
   flag and the second tab with it. The Ledger is the whole money book — Timeline, Bills and the
   Payment schedule are its `?view=` arrangements, not tabs. (A stale comment here used to sketch the
   OPPOSITE fold; the owner-led 2026-08-28 session settled the direction.) */
const LedgerPanel = dynamic(() => import('./expenses/panel').then(m => m.LedgerPanel), { ssr: false });
/* ⚠ ONE TAB WHERE TWO WERE (money redesign P4, 2026-08-17). Allocations and Payments were two
   halves of one relationship — money the club bills the team, money the team asks of the club — and
   a coach had to hold both to answer the only question either existed for. Merged into `./club`,
   which pays back the tab P1 added: 8 org-linked, 7 standalone, exactly today's count. */
const ClubPanel = dynamic(() => import('./club/panel').then(m => m.ClubPanel), { ssr: false });
const BudgetVsActualPanel = dynamic(() => import('./budget-vs-actual/panel').then(m => m.BudgetVsActualPanel), { ssr: false });

/* ⚰⚰ THE `embedded` PROP IS GONE, AND THIS IS THE LESSON IT LEAVES (cleanup tranche 6,
   2026-09-01). Every panel took `embedded?: boolean`, defaulted it to `false`, and branched on it
   to choose between a standalone page's chrome and a hub tab's. On 2026-08-31 the last eight
   standalone money routes were deleted (`2d430bad`); from that moment this page was the only mount
   of all six panels and it passed a bare `embedded`. A prop with exactly one possible value is not
   a configuration point — it is a fork the next reader has to disprove by hand, and every
   `!embedded` branch behind it reads as live code while being unreachable. That shape has now cost
   this codebase three times: the "Where it lands" preview's dead branch, the `.inlineField` rule
   that never once matched, and the six page headers deleted with this prop, which had been
   rendering literally nothing inside the hub.

   ⚠ THE RULE THAT REPLACES IT: a panel here is a TAB, not a page that happens to be hosted. It
   draws no page header, no title, no icon and no "?" — the hub's masthead and this page's own
   tab-aware "?" own all four. A panel that wants its own title is a panel asking to be a route
   again, and that is a routing decision, not a prop. */
type PanelProps = {
  params: Promise<{ orgSlug: string; teamId: string }>;
  /** Is THIS panel the currently-visible tab? A panel stays mounted once visited, so a
   *  dirty form left on a tab a coach has since switched away from must stop treating
   *  itself as "on screen" — otherwise its unsaved-changes guard keeps intercepting
   *  clicks on whatever tab the coach is actually looking at. */
  tabActive?: boolean;
  /** The Ledger alone uses this: it says whether its Balance check view is on screen, so this page's "?" can open the bank
   *  guide there (owner 2026-11-22: the page's own link to the guide is gone — one door, the drawer). */
  onBankView?: (on: boolean) => void;
  /** The Budget and Budget vs. Actual tabs alone use this: the one on screen says when its table is up (not loading, not
   *  failed), so this page's header can say "Best on a computer" beside Record on a phone (Staff on a phone F-B). */
  onTableUp?: (up: boolean) => void;
};
const ORG_ONLY_SECTIONS = new Set<SectionId>(['club']);
const PANELS: { id: SectionId; Component: ComponentType<PanelProps> }[] = [
  { id: 'budget', Component: BudgetPlanPanel },
  { id: 'dues', Component: PlayerDuesPanel },
  { id: 'fundraisers', Component: FundraisersPanel },
  { id: 'ledger', Component: LedgerPanel },
  { id: 'club', Component: ClubPanel },
  { id: 'budget-vs-actual', Component: BudgetVsActualPanel },
];

// Money hub tab ids — 'overview' plus the shared tab list every outside caller links with
// (lib/coach-money-links.ts). Derived, not restated: two hand-copied unions is how a renamed
// tab compiles clean in one file and 404s from the other.
type SectionId = 'overview' | CoachMoneySection;

/**
 * ⚠⚠ WHAT **Record** ARRIVES ANSWERED WITH, PER TAB (owner ruling, 2026-08-23).
 *
 * The button is the same button everywhere; what changes is whether the screen behind it makes an
 * honest guess. Standing on Player dues, "a family paid their dues" is what a coach reaching for
 * Record almost always means — so the form opens there and they can change it, because **a tab is
 * a guess, not a record** (the other half of ruling A: a door that names one RECORD locks; a door
 * that names a SCREEN only suggests).
 *
 * ⚠ THREE TABS DELIBERATELY GUESS NOTHING. Overview is the season, Budget Plan is a plan and
 * Budget vs. Actual is a report — none of them is about one kind of event, so Record opens on the
 * question, exactly as it always has from Overview.
 *
 * ⚠ The Ledger answers "we paid for something" — NOT "add a bill". Record is for money that moved
 * (owner ruling B2); the bills the team owes are the first group in that branch's own picker, so
 * pressing Record on the Ledger lands one field away from paying one down. Creating a bill is what
 * the tab's own "Add a bill" button is for, and it keeps it (fold decision 2: visible in every
 * view).
 */
const RECORD_BRANCH_BY_SECTION: Partial<Record<SectionId, ConversationBranch>> = {
  dues:        'dues',
  fundraisers: 'drive',
  club:        'club',
  ledger:      'spend',
};

/**
 * ⚖ THE HUB'S "?" FOLLOWS THE TAB (found in the §119 walk, 2026-08-28). The panels draw no header
 * of their own (cleanup tranche 6, 2026-09-01 — see `PanelProps`), so this page's help door
 * is the ONLY one a coach can press, and it was hard-wired to the Money intro on every tab. That
 * predates the fold (Payables' and Transactions' help subtopics were exactly as unreachable);
 * the walk's step G3 is simply what made it visible. One subtopic per tab, all of them real ids
 * in the coaches guide — a tab without its own natural article would fall back to the intro,
 * but today every tab has one.
 */
const HELP_SUBTOPIC_BY_SECTION: Record<SectionId, string> = {
  overview:           'premium-money-cards',
  budget:             'premium-money-budget',
  dues:               'premium-money-dues',
  fundraisers:        'premium-money-fundraisers',
  ledger:             'premium-money-ledger',
  club:               'premium-money-org',
  'budget-vs-actual': 'premium-money-report-shapes',
};

/**
 * Re-reads the summary when any money write bumps the shared revision (/review, 2026-08-23 —
 * Medium). The summary feeds the Record chooser's LIVE HINTS ("1 family in credit", "$500
 * owed"), and without this a coach emptying the Sunday-night pile from the one door — the exact
 * workflow the button exists for — read pre-write figures on every hint after the first save.
 * A child component because the page renders the provider and so cannot consume it itself;
 * skips the mount-time value (the page's own mount load covers it), and the re-read is QUIET —
 * a background refresh must never evict what a coach is doing (this page's own rule).
 */
function MoneySummaryRevisionBridge({ onBump }: { onBump: () => void }) {
  /* The shared hook owns the mount-skip and its StrictMode reasoning — see
     `useOnMoneyRevisionBump`. This component exists only because the page RENDERS the provider
     and so cannot consume it itself. */
  useOnMoneyRevisionBump(onBump);
  return null;
}

export default function CoachesAccountingPage({
  params: paramsPromise,
}: {
  params: Promise<{ orgSlug: string; teamId: string }>;
}) {
  const params = use(paramsPromise);
  const { orgSlug, teamId } = params;
  const { assignments, loading: ctxLoading } = useCoaches();

  const [summary, setSummary] = useState<MoneySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // What the header's Import menu needs the coach to READ — an import result, or a failure.
  // It lives here rather than in the menu because the menu sits in the header's action row and
  // closes on every pick: a message rendered inside it would be squeezed into the button row or
  // dismissed before it could be read. (Export reports its own failures inside its dialog, which
  // covers the page — a different surface, so a different answer.)
  const [dataNotice, setDataNotice] = useState<MoneyDataNotice>(null);
  // The object the page holds, not one built at render: a floating notice is known by its object (PageNotice).
  const dataSaid = useMemo<Notice | null>(() => (dataNotice ? { tone: dataNotice.tone === 'bad' ? 'bad' : 'good', text: dataNotice.text } : null), [dataNotice]);

  // Which SEASON is on screen — the team's LIVE one, always. `page.capabilities` are that
  // season's. ⚠ `page.canWrite()` is GONE (2026-08-18): it folded read-only into every write
  // flag, and a closed season no longer renders this screen at all.
  const seasonSearchParams = useSearchParams();
  const page = useCoachSeasonPage(orgSlug, teamId);
  const assignment = assignments.find(a => a.teamId === teamId);
  const base = `/${orgSlug}/coaches/teams/${teamId}`;

  // ── Tab state ───────────────────────────────────────────────────────────
  // `?section=` (not `?tab=` — the Expenses panel already owns that query key
  // for its own internal Expenses/Payables/Schedule view). Read from the URL
  // so the active tab survives refresh, back/forward and is shareable.
  // `visited` tracks every tab that's ever been opened this visit — once a
  // panel mounts it stays mounted (display:none while inactive), so switching
  // away and back never loses an in-progress form or re-fetches its data.
  /* ── Saved addresses from before the split (Money split P1, 2026-08-16) ──────────────────────
     `?section=expenses` names a tab that no longer exists. Every such address still works, and
     WHICH tab it resolves to depends on the sub-view it carried — the rule lives in
     `legacyMoneyAddress`, and since the legacy standalone ROUTES were deleted (2026-08-31,
     pre-customer) this normaliser is the one place old addresses are still honoured.

     ⚠ THE ADDRESS IS THEN REWRITTEN, not merely interpreted. A coach who arrives from a bookmark
     and copies the URL out of the bar to send to their treasurer must hand over a link to the tab
     they are actually looking at — leaving `section=expenses` in the bar would keep minting new
     copies of a dead address indefinitely. `replace`, not `push`: the old address is not a place
     worth having a Back button return to. */
  const router = useRouter();
  const rawSection = seasonSearchParams.get('section');
  const legacyAddress = legacyMoneyAddress(rawSection, seasonSearchParams.get('tab'));
  const legacySection = legacyAddress?.section;
  const legacyView = legacyAddress?.view;
  useEffect(() => {
    if (!legacySection) return;
    const qp = new URLSearchParams(seasonSearchParams.toString());
    qp.set('section', legacySection);
    // The fold's addresses speak `?view=`; the retired `?tab=` never survives a rewrite.
    if (legacyView) qp.set('view', legacyView);
    qp.delete('tab');
    router.replace(`${base}/accounting?${qp.toString()}`, { scroll: false });
  }, [legacySection, legacyView, seasonSearchParams, router, base]);

  const activeSection = (legacySection ?? (rawSection as SectionId | null)) ?? 'overview';
  // Seed with the section a coach actually LANDS on (a hard refresh, bookmark, or
  // external link straight into e.g. ?section=dues) as well as 'overview' — seeding
  // only 'overview' left a direct link to any other tab rendering a blank pane, since
  // the render-time guard below only fires on a CHANGE after mount, never on mount itself.
  const [visited, setVisited] = useState<Set<SectionId>>(() => new Set(['overview', activeSection]));
  // Adjusting state during render (not an effect) on a change-detection guard is the
  // React-sanctioned way to derive state from a prop/URL change without an extra
  // effect-triggered re-render — see react.dev "Adjusting state when a prop changes".
  const [trackedSection, setTrackedSection] = useState(activeSection);
  if (activeSection !== trackedSection) {
    setTrackedSection(activeSection);
    setVisited(v => new Set(v).add(activeSection));
  }


  // One-shot deep-link triggers a panel reads to auto-open something (Budget's ?starter=1
  // / ?generate=1 / ?line=&periods= edit deep-link, Expenses's ?tab=). They mean nothing once
  // you've left that panel's tab, so every OTHER sectionHref call must drop them — otherwise
  // they linger in the URL and silently refire (or override a sub-view the coach picked by
  // hand) on an unrelated visit. `line`/`periods` joined the list when the month grid's
  // drill-down started addressing the hub (?section=budget&line=…) instead of the retired
  // standalone budget page.
  // `duesView` is the Dues tab's lens, not a one-shot trigger — but the SAME rule applies:
  // it means nothing off its own tab, so other tabs' hrefs must not carry it (/review
  // 2026-08-14: it was riding every subsequent tab URL and bookmark in the session).
  // `fundraiser` is the Fundraisers tab's SUB-VIEW (one drive open, 2026-08-14). Same rule, and
  // the consequence of missing it is louder than a stale lens: the id would ride to Expenses and
  // then back into Fundraisers, silently reopening a drive the coach had left.
  // `kind` is the Fundraising tab's own filter, which moved into the address on 2026-08-15 so the
  // Overview's two rows could each be a real destination. ⚠ It MUST be on this list: left off, a
  // coach who arrived through the Sponsorships row carries `kind=sponsor` to Expenses and back,
  // and every later visit to Fundraising silently hides their drives.
  /* ⚠ `bill` joins these for the same reason `fundraiser` did: a commitment is a SUB-VIEW of the
     Payables tab, so its key must not linger on an unrelated tab's URL.
     ⚠ `from` is `bill`'s companion (Part B, 2026-08-26): it records which face a coach opened a
     commitment from, so the page's back arrow names where it returns to. An origin left on the URL
     after they have moved on is a back arrow pointing at last week's journey — so it is one-shot
     exactly as the key it describes is. */
  /* ⚠ `view` joined the list with the fold (2026-08-28): it is the Ledger's own lens, exactly as
     `duesView` is the Dues tab's — it means nothing off its tab, so no other tab's address carries it.
     ⚠ Since bank check S2 (A16) the Ledger's View pill WRITES it, so a reload or a shared link lands on the view
     (the device's memory still seeds a visit with no `view`). `from` stays listed so
     saved pre-fold URLs that carry it are still scrubbed, though nothing writes it any more. */
  /* ⚠ `clubBill` is the Club tab's ROOM (List · Room · Question, 2026-09-02) — which bill is open
     rides the URL exactly as `bill` and `fundraiser` do, and for the same reason it is scrubbed off
     every other tab's address. ⚠ Every room key is registered here in the SAME COMMIT that adds the
     room; `tests/unit/room-address-keys-guard.test.ts` fails the build otherwise. */
  /* ⚠ `handoff` / `handoffAnswer` (Club Tier Stage 5c): the club's hand-off, from its bell or email — `ClubHandoffDoor` opens it
     and scrubs both at once; listed so no other tab's address can ever carry one. */
  /* ⚠ `filter` / `scheduled` name the Ledger's register controls and FORCE its timeline. Left riding
     the address, they would put the timeline behind a bill opened from the Overview (which asks for
     the Bills view), and pressing the same row a second time would change nothing. */
  const ONE_SHOT_KEYS = ['starter', 'generate', 'tab', 'view', 'filter', 'scheduled', 'line', 'periods', 'duesView', 'fundraiser', 'kind', 'bill', 'from', 'clubBill', 'handoff', 'handoffAnswer', 'bankCheck'];

  function sectionHref(id: SectionId, extra?: Record<string, string>) {
    const qp = new URLSearchParams(seasonSearchParams.toString());
    if (id === 'overview') qp.delete('section'); else qp.set('section', id);
    for (const k of ONE_SHOT_KEYS) if (!extra || !(k in extra)) qp.delete(k);
    if (extra) for (const [k, v] of Object.entries(extra)) qp.set(k, v);
    const qs = qp.toString();
    return `${base}/accounting${qs ? `?${qs}` : ''}`;
  }

  /* ── The one Record door (money centralization P1, approved 2026-08-22) ─────────────────────
     The conversation itself lives in the shared money form (expenses/panel.tsx) — grown, not
     forked. This button is its hub-level door: pressing it mounts the Transactions panel if it
     has never been visited (hidden — the tab does NOT change under the coach) and bumps the
     nonce the panel's transactions face listens for. The summary rides the same context so the
     chooser's live hints read data this page already loaded — never a fresh per-open probe.
     ⚠ Above the loading/access early returns with the rest of the hooks (rules-of-hooks). */
  const [recordNonce, setRecordNonce] = useState(0);
  /** The Ledger's Balance check view is on screen: the "?" then opens the bank guide, not the Ledger's. */
  const [ledgerOnBank, setLedgerOnBank] = useState(false);
  const [tableUp, setTableUp] = useState(false);
  const [recordIntent, setRecordIntent] = useState<RecordMoneyIntent | null>(null);
  /**
   * The one way in, for every door (P2). The header button calls it with a tab-shaped guess; the
   * doors on other panels — a family's row, a drive's row — call it with the record they name.
   * ⚠ ONE CHANNEL, NOT TWO. The dues and fundraiser panels cannot reach the money form's own
   * functions, and a second wire for them is how two ways to open one form start to drift.
   */
  const requestRecord = useCallback((intent?: RecordMoneyIntent) => {
    setVisited(v => v.has('ledger') ? v : new Set(v).add('ledger'));
    // Set BEFORE the nonce so the panel, reading both at the same render, can never see a new
    // nonce beside the previous request's intent.
    setRecordIntent(intent ?? null);
    setRecordNonce(n => n + 1);
  }, []);
  /* ⚰⚰ THE PROMISE HAND-OFF WAS DELETED HERE (owner ruling, §135 walk 2026-09-03).
     It carried a typed name and amount out of the conversation, marked Fundraising visited,
     switched the tab and bumped a nonce that panel listened for — all so a coach who answered
     "a sponsor came through" and then said *actually, nothing came through* could reach a second
     form. Its own header called the tab switch "honest, because a pledge lives where its status
     does"; the walk's answer was that the coach should never have had to assert the arrival in
     the first place. The promise is a row in "Not paid yet" now and the form is the
     conversation's, so there is no second form to reach and nothing to carry to it. */

  /* ⚠⚠ NO LONGER GATED ON A LIVE SEASON (owner ruling 5, money redesign P4, 2026-08-17). This read
     `!!summary?.orgLinked && !page.isReadOnly` — so both club tabs VANISHED the moment a season
     finished, and a coach between seasons could see the club's money on the register but could not
     open the workspace to read what those instalments were or how a request was decided. The record
     did not go read-only; it disappeared.

     That predates the history-in-place ruling, and it fails its test: club money is a RECORD, not an
     instrument — nothing here recomputes, nothing runs live — so it renders in place with every
     write control withdrawn. The panel takes `isReadOnly` from the SERVER (which resolves the
     working season) rather than guessing, and the two write routes still refuse a finished season
     outright. ⚠ Not a cross-season view: the working season between seasons IS the finished one.
     (Settled up here, above the early returns, because the header Record's press below reads it.) */
  const showOrgTabs = !!summary?.orgLinked;
  // A coach can still land on the club tab from a moment when it WAS available — the org later
  // unlinked. Rather than a dead end (tab bar shows no active tab, nothing renders below it), fall
  // back to Overview, the same way the old per-route cards simply didn't offer the link at all.
  const effectiveSection: SectionId =
    ORG_ONLY_SECTIONS.has(activeSection) && !showOrgTabs ? 'overview' : activeSection;

  /**
   * The header Record's press. Tab-aware (P2): the tab the coach is standing on pre-answers the first
   * question where it honestly can, and the answer stays changeable — see the map's header.
   *
   * ⚖⚖ AND BILL-AWARE WHEN THE COACH IS STANDING ON ONE (owner, §114 walk 2026-08-27: *"should the
   * payable that I am on go in as pre-populated?"*). The tab could already pre-answer *what happened*;
   * on a commitment's own page the screen names ONE bill, so it can honestly pre-answer *which one*
   * too — and the coach was being made to search a list for the record they were already looking at.
   * ⚠ PRE-FILLED, NOT LOCKED. A lock says "this door is about this record", which is true of a row's
   * Record and false of this one: it is the product-wide door, and a coach standing on a bill may
   * well be recording a dues payment. Every answer here stays changeable, including the branch.
   * ⚠ IT DOES NOT PRE-PICK AN INSTALLMENT, and that is Part A's distinction surviving rather than
   * being quietly erased: the per-row Record is the precise door — it knows which piece — and this
   * one is deliberately "the row's minus the precision". Behaving exactly as if the coach had picked
   * the bill in the picker is the whole claim; see `spendLeadGroup.onPick`, which this must not
   * drift from.
   *
   * ⚠ IN THE SIGNAL TOO, as `pressHeaderRecord`, so the Ledger's pinned copy of this button presses
   * THIS door rather than re-deriving its intent beside it — two copies of "what Record arrives
   * answered with" is how the pinned one would drift.
   */
  const pressHeaderRecord = useCallback(() => {
    const branch = RECORD_BRANCH_BY_SECTION[effectiveSection];
    if (!branch) { requestRecord(undefined); return; }
    const bill = effectiveSection === 'ledger' ? seasonSearchParams.get('bill') : null;
    requestRecord(bill ? { branch, ids: { spendExpenseId: bill } } : { branch });
  }, [effectiveSection, seasonSearchParams, requestRecord]);

  const recordSignal = useMemo(
    () => ({
      summary, openNonce: recordNonce, intent: recordIntent, request: requestRecord, pressHeaderRecord,
    }),
    [summary, recordNonce, recordIntent, requestRecord, pressHeaderRecord],
  );

  /**
   * ⚠⚠ THE LAST RESPONSE TO ARRIVE MUST NOT WIN (/review, 2026-08-23 — the same defect the Dues
   * panel and the register each carry their own guard against).
   *
   * This read now has THREE triggers: mount, coming back to Overview, and — new in P2 — the
   * revision bridge, which fires on every money write anywhere in the hub. And P2 is what made
   * writes common here: a coach emptying a Sunday-night pile records from one door, over and over.
   * Two overlapping reads mean a slow earlier one can land last and replace fresh figures with
   * stale ones — the Record chooser's live hints and Overview's tiles silently reverting to
   * pre-write numbers, with nothing on screen to say so.
   *
   * ⚠ A ref, not state: bumping a counter must never itself cause a render.
   */
  const summarySeq = useRef(0);
  const load = useCallback(async (quiet = false) => {
    if (!quiet) { setLoading(true); setError(''); }
    const seq = ++summarySeq.current;
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/money-summary`);
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Failed to load');
      const data = await res.json();
      // Every await is behind us; a superseded read stops here rather than writing stale figures.
      if (seq !== summarySeq.current) return;
      setSummary(data);
    } catch (e: unknown) {
      if (seq !== summarySeq.current) return;
      // A QUIET refresh must never take the page down. Both `loading` and `error` replace the
      // whole tab area — panels included — so a failed background refresh would evict a coach's
      // half-filled form on another tab. It leaves the last good summary on screen instead.
      if (!quiet) setError(e instanceof Error ? e.message : 'Failed to load money summary.');
    } finally {
      // The newest read owns the spinner — an older one must not switch it off underneath it.
      if (!quiet && seq === summarySeq.current) setLoading(false);
    }
  }, [orgSlug, teamId]);

  useEffect(() => { load(); }, [load]);

  // The revision bridge's callback — after `load` so the closure never reads a TDZ binding.
  const quietReload = useCallback(() => { void load(true); }, [load]);

  // Coming BACK to Overview re-reads the summary — quietly, without unmounting anything.
  // Every fact on that screen comes from this one payload: which anchor the coach sees, the
  // headline tiles, every rail row. The hub keeps visited panels mounted and never remounts
  // the page on a tab switch, and the fetch is keyed on the SEASON, so a coach who generated
  // installments on the Budget tab used to come back to an Overview still telling them to
  // generate installments — for the rest of the session (found in review, 2026-08-12).
  const onOverview = activeSection === 'overview';
  const wasOnOverview = useRef(true);
  useEffect(() => {
    if (onOverview && !wasOnOverview.current) load(true);
    wasOnOverview.current = onOverview;
  }, [onOverview, load]);

  if (ctxLoading) return <LoadingState label="Loading your team's money…" />;
  if (!page.hasAccess) {
    return (
      <div className={styles.notAssigned}>
        <h2>Team not found</h2>
        <p>You are not assigned to this team.</p>
      </div>
    );
  }

  const canWrite = (page.capabilities?.money === 'write');
  // The hub's data doors are money-scoped: no money access, no menus at all. Export survives
  // for a read-only money assistant; Import (a write) does not — that split lives in the menus.
  const canViewMoney = !!page.capabilities && page.capabilities.money !== 'off';

  // The page gates on the grant its nav door gates on (staff access review, 2026-09-10): the
  // summary read used to be refused and rendered as a load error with a Retry that could only fail
  // again. Placed after every hook above.
  if (page.capabilities && !canViewMoney) {
    return (
      <div className={`${styles.page} ${styles.pageWide}`}>
        <CoachPageHeader icon={DollarSign} title="Money" helpLabel="Money" help={{ module: 'coaches', sectionIds: ['premium-money'], fullGuideHref: `/${orgSlug}/coaches/help#premium-money` }} />
        <CoachNotGranted
          icon={<DollarSign size={20} aria-hidden />}
          section="Money"
          what="The team’s budget, dues, expenses and every payment in and out."
          blocker="Ask your head coach to turn on team money access for you."
        />
      </div>
    );
  }

  /* ⚖ ONE ROW, BOTH PORTALS (owner, 2026-10-18): the club's Accounting tabs and these read the same
     shape — Overview · Budget · <the portal's own> · Ledger · <the club-and-team loop> · Budget vs.
     Actual — and a shared tab wears the club's word ("Budget", once "Budget Plan"). Labels are
     sentence case, like every nav label; `check:spelling` holds the old spellings out. The order is
     the season's (plan → collect → spend → review), which the Overview's setup index repeats. */
  const tabs: { id: SectionId; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'budget', label: 'Budget' },
    { id: 'dues', label: 'Player dues' },
    { id: 'fundraisers', label: 'Fundraising' },
    /* ⚖⚖ ONE LEDGER WHERE THE SPLIT'S TWO TABS WERE (fold, owner-ruled 2026-08-28). "Ledger" is
       the word the org accounting module and house league already use for the same idea — a dated
       book of entries — so a treasurer moving between club and team meets one word for one
       concept. What was Transactions is its Timeline view; what was Payables is its Bills /
       Payment schedule views. */
    { id: 'ledger', label: 'Ledger' },
    /* ⚠ ONE WORD, AND IT IS THE ONE COACHES USE (owner ruling 1, 2026-08-17). "Allocations" and
       "Payments" named two lists; "Club" names the relationship both lists are about — and the
       register's own chip and filter on these exact rows have read `Club` / `from Club` since P3,
       so naming the tab anything else would leave the book and the workspace calling one thing two
       things. This is also the tab the split promised back: 8 org-linked, 7 standalone. */
    ...(showOrgTabs ? [{ id: 'club' as const, label: 'Club' }] : []),
    { id: 'budget-vs-actual', label: 'Budget vs. Actual' },
  ];

  // ONE set of destinations for both Overview shapes — the operate dashboard and the
  // setup layout address the same surfaces, so a divergence here would be a bug in one
  // of them. Every Money link either shape renders comes from this object and nowhere
  // else; a second hand-built `sectionHref(...)` beside a consumer is how the two fall
  // out of step. Org-only entries follow their href: absent means the gate said no.
  const moneyHrefs: DashboardHrefs = {
    dues: sectionHref('dues'),
    budget: sectionHref('budget'),
    budgetVsActual: sectionHref('budget-vs-actual'),
    // ⚠ Each fundraising row states its OWN kind rather than one leaving the filter off: the two
    // rows exist precisely because they land on different views, and "no kind" means "show
    // everything", which would make the Fundraisers row and a hypothetical unfiltered row the
    // same door wearing two names.
    fundraisers: sectionHref('fundraisers', { kind: 'fundraiser' }),
    sponsorships: sectionHref('fundraisers', { kind: 'sponsor' }),
    /* ⚠ The KEY NAMES predate the fold and stay (internal identifiers reaching every Overview
       consumer); the DESTINATIONS all moved to the one Ledger with an explicit `?view=` — a link
       that names its view can never be silently re-aimed by the panel's per-device view memory. */
    transactions: sectionHref('ledger', { view: 'timeline' }),
    payables: sectionHref('ledger', { view: 'bills' }),
    budgetStarter: sectionHref('budget', { starter: '1' }),
    budgetGenerate: sectionHref('budget', { generate: '1' }),
    payablesSchedule: sectionHref('ledger', { view: 'due' }),
    bankView: sectionHref('ledger', { view: 'bank' }),
    /* ⚠ `scheduled=1` IS NOT REDUNDANT even though the overlay defaults to on. A coach who turned
       it off would otherwise follow a link about money that has not moved yet and land on a book
       that deliberately excludes it — the link would appear broken, and the row they clicked would
       be the one thing missing. The address states the intent. (`filter`/`scheduled` force the
       Timeline view in the panel, so no `view` param is needed — stating one anyway would be a
       second way of saying the same thing.) */
    registerFrom: {
      all:     sectionHref('ledger', { filter: 'all', scheduled: '1' }),
      dues:    sectionHref('ledger', { filter: 'dues', scheduled: '1' }),
      expense: sectionHref('ledger', { filter: 'expense', scheduled: '1' }),
      club:    sectionHref('ledger', { filter: 'club', scheduled: '1' }),
    },
    bill: expenseId => sectionHref('ledger', { view: 'bills', bill: expenseId }),
    // One destination where two were (P4). Both rail rows collapse into it — see MoneyRail.
    ...(showOrgTabs ? {
      club: sectionHref('club'),
      clubBill: (splitId: string) => sectionHref('club', { clubBill: splitId }),
    } : {}),
  };

  // Wide column: Money is now a tabbed hub whose panels include the densest tables in the
  // portal (Dues, Expenses and Budget vs. Actual each already opted into pageWide on their
  // own). At 960px the 8-tab row also truncated with no cue — see the tab-bar rules.
  return (
    <MoneyRefreshProvider>
    {/* ⚠⚠ THE BRIDGE HAD TO BE RENDERED, AND WAS NOT (found while wiring P2's doors, 2026-08-23).
        `MoneySummaryRevisionBridge` was written with a full header explaining the defect it closes
        — the Record chooser's live hints going stale after the first save — and then never placed
        in the tree, leaving its callback unused and the defect open. P2 makes it matter more, not
        less: money is now recorded from Player dues, a drive's leaderboard and a bill's row, and
        every one of those writes has to reach the hints the next open reads. */}
    <MoneySummaryRevisionBridge onBump={quietReload} />
    <RecordMoneyProvider value={recordSignal}>
    {/* The club's hand-off (Stage 5c): Record it opens this hub's own Record money, filled in. */}
    <ClubHandoffDoor orgSlug={orgSlug} teamId={teamId} canWrite={canWrite} onNotice={setDataNotice} />
    <div className={`${styles.page} ${styles.pageWide}`}>
      {/* Page-header ruling 2026-08-11: title + archive chip + help, nothing under the title —
          the masthead above owns the season. The old in-header breadcrumb repeated the masthead's
          team name and this h1 one line away (and was display:none anyway).

          Page-level ACTION ruling 2026-08-13: a hub header names the CONTAINER, so it carries
          only hub-wide doors, and after the export placement pass there is exactly ONE — Import ▾.
          Every tab-scoped action lives in that tab's own toolbar beside the thing it names, and
          EXPORT WENT DOWN THERE TOO: what a tab exports depends on the view, the sub-tab and the
          filters the coach has set, none of which a header above the tab bar can see. Budget vs.
          Actual proved it by growing a second Export button.

          `actionsPhoneHidden` is rule 11: importing needs a file picker a phone does not have,
          so the whole row leaves the phone header rather than collapsing to an icon. The import
          stays reachable at 390px through every Money empty state that can accept one — that
          mitigation is mandatory. */}
      <CoachPageHeader
        icon={DollarSign}
        title="Money"
        /* ⚠ Record moved HERE from the tab row (owner ruling 2026-08-23, resolving §80's
           deviation ④): a hub-wide door belongs with the hub's other doors, and in the tab row
           it crowded a phone's strip to two visible tabs. On phones it collapses to a bare "+"
           (the aria-label carries the words) and the row now RENDERS at phone width for it —
           Import alone keeps rule 11's wide-only hiding, per-action. `actionsPhoneHidden` still
           applies when there is no Record to show (read-only money), so that coach keeps the
           empty-row-free phone header. */
        actions={canViewMoney ? (
          <>
            {canWrite && (
              <button
                type="button"
                className={`${styles.btnPrimary} ${styles.recordMoneyBtn}`}
                aria-label="Record money"
                /* Tab-aware and bill-aware — the reasoning sits on `pressHeaderRecord`, which the
                   Ledger's pinned copy of this button presses too. */
                onClick={pressHeaderRecord}
              >
                <Plus size={15} aria-hidden />
                <span className={styles.headerBtnLabel}>Record</span>
              </button>
            )}
            <span className={styles.headerActionWideOnly}>
              <MoneyImportMenu
                orgSlug={orgSlug}
                teamId={teamId}
                canWriteMoney={canWrite}
                onNotice={setDataNotice}
                onImported={() => { void load(true); }}
              />
            </span>
          </>
        ) : undefined}
        actionsPhoneHidden={!canWrite}
        actionsPhoneInTitleRow
        bestOnAComputer={tableUp}
        helpLabel="Money"
        help={effectiveSection === 'ledger' && ledgerOnBank
          ? { module: 'coaches', sectionIds: ['premium-money-bank'], fullGuideHref: `/${orgSlug}/coaches/help#premium-money-bank` }
          : { module: 'coaches', sectionIds: ['premium-money'], subtopicId: HELP_SUBTOPIC_BY_SECTION[effectiveSection], fullGuideHref: `/${orgSlug}/coaches/help#premium-money` }}
      />

      {/* What the header's data menus have to say — an import result, or why an export couldn't be
          built. Announced, because the act that produced it (a menu pick) leaves nothing on screen
          for a screen-reader user to notice. */}
      {dataSaid && <PageNotice notice={dataSaid} />}

      {loading ? (
        <LoadingState label="Loading your team's money…" />
      ) : error ? (
        <CoachLoadError message={error} onRetry={() => { void load(); }} />
      ) : summary && (
        <>
          <HubTabBar
            tabs={tabs.map(t => ({ ...t, href: sectionHref(t.id) }))}
            activeId={effectiveSection}
            ariaLabel="Money"
            remeasureKey={summary}
            /* ⚖ THE BAND (navigation Phase 4b, R1, owner 2026-11-11 — supersedes the 2026-08-19 "never sticky" note, which
               ruled against pinning this bar on ONE tab of seven). Every coach tab bar pins the same way now, in the band
               under the strip on a computer, so that inconsistency cannot arise; the register still pins its own toolbar and
               column heads UNDER the band (`--coach-band-h`). See HubTabBar's `band` prop doc. */
            band
          />

          {/* Overview forks by stage, but no longer by SHAPE: an operating season gets the
              three story cards and the merged ledger above the rail; a season still being
              set up gets the anchor card above the same rail. Both end in one index; the
              1·Plan → 4·Review card stack that used to sit under the setup view is gone
              (owner ruling 2026-08-12 — it was a second navigation system one line under
              the tab bar, and on an empty team every card in it said "nothing yet"). */}
          {effectiveSection === 'overview' && summary.stage === 'operate' && (
            <OverviewDashboard
              summary={summary}
              /* ⚠ The finished-season suppression here is DELETED (2026-08-18). The Next-N-days
                 ledger is an instrument whose API resolves the ACTIVE year, and in an archive it
                 showed TODAY's payments — but this screen is no longer rendered for a season that
                 has ended, so there is no archive left to hide it from. */
              payablesApiUrl={`/api/coaches/${orgSlug}/teams/${teamId}/upcoming-payables`}
              hrefs={moneyHrefs}
              bank={{ orgSlug, teamId }}
            />
          )}

          {effectiveSection === 'overview' && summary.stage !== 'operate' && (
            <SetupOverview
              summary={summary}
              hrefs={moneyHrefs}
              rosterHref={`${base}/roster`}
              canWrite={canWrite}
              showPayables
              payablesApiUrl={`/api/coaches/${orgSlug}/teams/${teamId}/upcoming-payables`}
              bank={{ orgSlug, teamId }}
            />
          )}

          {/* Panels: lazy-mount on first visit, then keep mounted (display:none while
              inactive) so switching tabs never loses an in-progress form or re-fetches. */}
          {PANELS.map(({ id, Component }) => {
            if (ORG_ONLY_SECTIONS.has(id) && !showOrgTabs) return null;
            if (!visited.has(id)) return null;
            return (
              <div key={id} style={{ display: effectiveSection === id ? 'block' : 'none' }}>
                <Component params={paramsPromise} tabActive={effectiveSection === id} onBankView={id === 'ledger' ? setLedgerOnBank : undefined}
                  onTableUp={setTableUp} />
              </div>
            );
          })}
        </>
      )}
    </div>
    </RecordMoneyProvider>
    </MoneyRefreshProvider>
  );
}