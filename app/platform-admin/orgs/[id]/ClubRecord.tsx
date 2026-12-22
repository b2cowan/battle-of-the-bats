'use client';
/**
 * A club's record, on the screen (Support console Stage 2; the server half and the rulings are in `page.tsx`).
 *
 * ⚖ A RECORD READS FIRST AND EDITS WHOLE (owner 2026-10-01) — with the console's one named exception (A6): the standard
 * autosaves, and a live change to a customer cannot, so the check mark opens ONE confirm window that says every change in
 * one sentence and asks why. The form holds only the fields this role may change; everything else reads. The tabs step
 * aside while editing. Actions are not edits and stay doors in both modes: Add a note and Email the owner in the head,
 * Make owner on a member's row, Cancel the subscription and Delete the club at the END of Access (a rare door ends the
 * body, never a pinned row).
 * ⚖ R6: a role without a power sees no control for it — absent, never disabled, and no banner.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Check, ChevronRight, Flag, Mail, Pencil, X } from 'lucide-react';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import UnsavedChangesGuard from '@/components/shared/UnsavedChangesGuard';
import { filterStory, type StoryEntry, type StoryKind } from '@/lib/platform-story-view';
import { consoleClock, consoleDate, consoleDay } from '@/lib/console-dates';
import { rememberConsoleRecent } from '@/lib/console-recent';
import { cap, CLUB_SECTIONS, humanize, limitWords, sectionLabel, STORY_KINDS } from '@/lib/platform-labels';
import { daysLeft, formatShortDay, freeThroughShort, type GiveBlock, type PlanBlock } from '@/lib/free-time';
import { pluralize, possessive } from '@/lib/utils';
import StoryTable from '../../StoryTable';
import LinkRow from '../../LinkRow';
import { mergeMoneyIntoStory } from '@/lib/console-money-story';
import type { OurMoneyRecord } from '@/lib/console-money';
import { PAYING_CLUB_PLAN_REFUSAL } from '@/lib/stripe-billing-state';
import MoneyTab, { lookCount, useClubMoney, useNeedsLook } from './MoneyTab';
import { reviewOf, useBillingAddress } from './BillingAddressPanel';
import RecordWindow, { type RecordWindowAnswer } from '../../RecordWindow';
import { BlockLine, ChangeEndWindow, EndNowWindow, GiveWindow, freeTimeSubject, freeTimeTitle } from './FreeTimeWindows';
import { PortalBlockLine, PortalChangeEndWindow, PortalEndNowWindow, PortalGiveWindow } from './PortalFreeTimeWindows';
import type { PortalRecordFreeTime } from '@/lib/portal-free-time-tab';
import { errorOf, sendJson } from '../../console-fetch';
import { roleLabel } from '@/lib/member-access';
import { subscriptionStatusChip } from '../../chips';
import kit from '../../console.module.css';
import styles from '../../record.module.css';
import { LEAVING_WORDS, PA_WORDS } from '@/lib/online-payment-words';
import { hasPlanFeature } from '@/lib/plan-features';
import type { ClubOnlinePayments } from '@/lib/platform-online-payments';
import type { OrgPlan } from '@/lib/types';
import OnlinePaymentsTab from './OnlinePaymentsTab';
import PhotoTakedownWindow from './PhotoTakedownWindow';
import InstagramSwitchWindow from './InstagramSwitchWindow';
import SiteItemTakedownWindow from './SiteItemTakedownWindow';
import { useDoorProbe } from './StaffTakedownKit';
import type { EndingSection } from '@/lib/online-payment-endings';
import type { StaffDeletionRequest } from '@/lib/org-deletion-requests';
import { wholeDaysUntil } from '@/lib/format-date';

const NOT_IN_STORY = 'Not in the Story yet: account emails such as password resets.';
/** For a role without the Stripe-reading power (A2): the money entries it does not see, said once (drawing D). */
const MONEY_ROLES_LINE = 'Money entries (charges, refunds and their reasons) are shown to Super admin, Billing and Support.';

type Tab = 'story' | 'money' | 'access' | 'people' | 'payments';
const TABS: Array<{ key: Tab; label: string }> = [
  { key: 'story', label: 'Story' },
  { key: 'money', label: 'Money' },
  { key: 'access', label: 'Access' },
  { key: 'people', label: 'People & tournaments' },
  // Club Tier 12d-2 (words §6.1 `pa.tab`): the fifth tab, only for a club that connected payouts at some time.
  { key: 'payments', label: PA_WORDS.tab },
];
/** The old record's tab names, so a link written before Stage 2 (Retention's) opens the right tab. */
const OLD_TABS: Record<string, Tab> = { billing: 'money', entitlements: 'access', support: 'access', activity: 'story' };

export type ClubRecordProps = {
  org: {
    id: string; name: string; slug: string; planId: string; planLabel: string; status: string; statusLabel: string;
    createdAt: string; currentPeriodEnd: string | null;
    /** When a cancelled account ended (the suspension's date) and when its data is kept until: null while it runs. */
    endedAt: string | null; dataKeptUntil: string | null;
    billingCycle: 'monthly' | 'annual' | null; stripeCustomerId: string | null; stripeSubscriptionId: string | null;
    /** A subscription not yet cancelled in Stripe: the plan and tournament limit change there, never here (owner Q9). */
    paysThroughStripe: boolean;
    tournamentLimit: number; teamLimit: number | null; storedTeamLimit: number | null; isClubBand: boolean;
    enabledAddons: string[]; planSections: string[];
    /** The plan the club is on RIGHT NOW (free time included) and its limits: the band follows these. */
    nowPlanId: string; nowPlanLabel: string; nowTournamentLimit: number; nowTeamLimit: number | null;
  };
  stripeBase: string;
  ownerEmail: string | null;
  ownerLastSignIn: string | null;
  teamCount: number;
  slotsHeld: number;
  members: Array<{ userId: string; email: string; name: string | null; role: string; status: string; lastSignInAt: string | null }>;
  tournaments: Array<{ id: string; name: string; status: string; startDate: string | null; endDate: string | null }>;
  overrides: Array<{
    id: string; type: string; value: string | null; addons: string[]; plan: string | null; expiresAt: string | null;
    /** The last free day (`YYYY-MM-DD`, Eastern) the end stands for. */
    lastDay: string | null;
    /** Billing-status free time that reopened the club after its plan ended: its end closes it again while unpaid. */
    reopenedEndedClub: boolean;
    reason: string | null; createdBy: string | null; createdAt: string; endedAt: string | null; running: boolean;
  }>;
  ownAddress: { address: string; status: string } | null;
  teamMoves: Array<{ id: string; teamName: string; at: string; state: 'moved' | 'waiting_on_coach' | 'waiting_on_club' }>;
  story: { entries: StoryEntry[]; total: number };
  planOptions: Array<{ id: string; label: string; tournamentLimit: number; teamLimit: number }>;
  can: { support: boolean; billing: boolean; sections: boolean; delete: boolean; emailOwner: boolean; portalFreeTime: boolean };
  /** A Coaches Portal's free time (Stage 4b): its own chip, band, Access row and windows. Null for a club. */
  portalFreeTime: PortalRecordFreeTime | null;
  /** The portal's free-time read failed: the record says so and offers no cancel, delete or plan door on a guess. */
  portalReadFailed: boolean;
  /** Plans end at the renewal date (Stage 1): a cancel waiting for its date — who asked (`door`, `by`), when, and why. */
  ending: {
    endsAt: string; reason: string | null; door: string | null; by: string | null; at: string | null;
    /** Stage 2: a waiting MOVE to the free plan — the plan it moves to on the date (its label); null for a waiting cancel. */
    movesTo: string | null;
    /** A cheaper move the cancel set aside; Keep puts it back (gap review G1). */
    heldMovePlanLabel: string | null;
    /** Part C (G3): more than three days past its date and still waiting — Stripe's message never arrived. */
    overdue: boolean;
    /** Whole days past its date (the band's "4 days over"), from the server's clock. */
    daysOver: number;
    /** The "tell the owner" choice the cancel was made with: the ending's "cancelled" email honours it. */
    notifyOwner: boolean;
    /** When the data is kept until, counted from the day it ends (Stage 0 ruling 6). */
    retentionUntil: string;
  } | null;
  /** The waiting-cancel read failed: said, and the Cancel door held back rather than offered on a guess. */
  endingReadFailed: boolean;
  /** Club Tier 12d-2: the Online payments tab's read (the roles that read Stripe's records; null = no tab — never
   *  connected, or a role without it; 'failed' = the tab shows, its read offers Read again). */
  onlinePayments: ClubOnlinePayments | 'failed' | null;
  /** Settings in both workspaces Session 1 (gate 2): the owner's open deletion request, closed here (answered / withdrawn). */
  deletionRequest: { request: StaffDeletionRequest | null; failed: boolean };
  /** The Money tab (Stage 3): our record's side, and whether this role reads Stripe's (A2). */
  money: { readsStripe: boolean; marksLooks?: boolean; ours: OurMoneyRecord };
  /** Giving free time (a giver only): what the console knows before the click, and the window's bounds. */
  freeTime: {
    block: GiveBlock | null;
    planBlock: PlanBlock | null;
    plansAbove: Array<{ id: string; label: string }>;
    earliest: string;
    /** Null: no limit (a super admin). */
    latest: string | null;
    capMonths: number;
    /** A super admin: no limit, and may give free time with no end date. */
    superAdmin: boolean;
  } | null;
};

type FreeTimeRow = ClubRecordProps['overrides'][number];

type Window =
  | { kind: 'save' }
  | { kind: 'discard' }
  | { kind: 'putBack'; entry: StoryEntry }
  | { kind: 'note' }
  | { kind: 'makeOwner'; member: ClubRecordProps['members'][number] }
  | { kind: 'release' }
  | { kind: 'give' }
  | { kind: 'changeEnd'; row: FreeTimeRow }
  | { kind: 'endNow'; row: FreeTimeRow }
  | { kind: 'portalGive' }
  | { kind: 'portalChange' }
  | { kind: 'portalEnd' }
  | { kind: 'cancel' }
  | { kind: 'keepPlan' }
  | { kind: 'endPlanNow' }
  | { kind: 'finishEnding' }
  | { kind: 'delete' }
  | { kind: 'photos' }
  | { kind: 'instagram' }
  | { kind: 'siteItems' }
  | { kind: 'closeDeletion'; status: 'answered' | 'withdrawn' }
  | null;

/** Who asked for a waiting cancel, as the callout says it: the door its log records. */
function askedBy(ending: NonNullable<ClubRecordProps['ending']>): string {
  if (ending.door === 'owner') return 'the owner';
  if (ending.door === 'stripe_portal') return 'the owner in Stripe’s billing portal';
  if (ending.door === 'operator') return ending.by ?? 'an operator';
  return ending.by ?? 'Stripe';
}

/** A record notice: the server's sentence (neutral), or a result with its tone — done (green), or a wait that is nobody's
 *  fault (the white callout with the amber edge; there is no amber notice — Stage 0 design pass). */
type RecordNotice = string | { tone: 'good' | 'wait'; lead: string; text: string };

function NoticeLine({ notice }: { notice: RecordNotice }) {
  if (typeof notice === 'string') return <div className={kit.notice} role="status">{notice}</div>;
  return (
    <div className={notice.tone === 'good' ? `${kit.notice} ${kit.noticeGood}` : `${kit.callout} ${kit.calloutWarn}`} role="status">
      <span><strong>{notice.lead}</strong> {notice.text}</span>
    </div>
  );
}


/** A limit as it reads in a field or a fact: "No limit", or the number. */
const limitText = (n: number | null | undefined) => cap(limitWords(n));
/** How many Story entries the record's first page shows, and each "Show more" adds. */
const STORY_PAGE = 50;

export default function ClubRecord(props: ClubRecordProps) {
  const { org, can } = props;
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const tabParam = search.get('tab');
  const asked = tabParam ? (OLD_TABS[tabParam] ?? tabParam) : null;
  // A tab this record doesn't show (Online payments for a club that never connected, or a role without it) opens the Story.
  const tab: Tab = TABS.some(t => t.key === asked && (t.key !== 'payments' || props.onlinePayments !== null)) ? (asked as Tab) : 'story';
  /** Find opens a charge on the Money tab: `?tab=money&charge=ch_…` (the charge route checks it is this club's). */
  const chargeParam = search.get('charge');
  /** The Clubs list's Sales tax filter opens a club here: `?tab=money&show=needs_look` (GST/HST Stage 3 Part 3b). */
  const startOnLook = search.get('show') === 'needs_look';
  const canEdit = can.support || can.billing || can.sections;

  const [editing, setEditing] = useState(false);
  const [win, setWin] = useState<Window>(null);
  const [notice, setNotice] = useState<RecordNotice | null>(null);
  // Bumped when a photo take-down step is done, so the Access tab asks again whether its door still has something to open.
  const [doorVersion, setDoorVersion] = useState(0);
  const doneWithNotice = (message: RecordNotice | null) => { setWin(null); setNotice(message); router.refresh(); };

  // Recent (Find's open-empty list) remembers this record in this browser only.
  useEffect(() => { rememberConsoleRecent({ kind: 'club', id: org.id, title: org.name }); }, [org.id, org.name]);

  const setTab = (next: Tab) => {
    const params = new URLSearchParams(search.toString());
    params.delete('via');
    if (next === 'story') params.delete('tab'); else params.set('tab', next);
    const qs = params.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ''}`, { scroll: false });
  };

  // ── The form (only what this role may change) ──
  const initial = useMemo(() => ({
    name: org.name,
    slug: org.slug,
    planId: org.planId,
    tournamentLimit: org.tournamentLimit >= 9999 ? '' : String(org.tournamentLimit),
    teamLimit: org.storedTeamLimit && org.storedTeamLimit > 0 ? String(org.storedTeamLimit) : '',
    sections: [...org.enabledAddons].filter(k => CLUB_SECTIONS.some(s => s.key === k)).sort(),
  }), [org]);
  const [form, setForm] = useState(initial);
  const startEditing = () => { setForm(initial); setNotice(null); setEditing(true); };

  /** The plan and tournament limit change here only when Stripe does not bill the club (owner Q9). */
  // Never on a Coaches Portal staff gave free time: its plan is the portal's own, and a plan move would write "active"
  // onto a portal that is stored cancelled (the server refuses it too).
  const canMovePlan = can.billing && !org.paysThroughStripe && !props.portalFreeTime?.freeTime && !props.portalReadFailed;
  const plan = props.planOptions.find(p => p.id === form.planId);
  const targetIsClubBand = form.planId === 'club' || form.planId === 'club_large';
  const changes = {
    name: can.support && form.name.trim() !== initial.name,
    slug: can.support && form.slug.trim().toLowerCase() !== initial.slug,
    plan: canMovePlan && form.planId !== initial.planId,
    tournamentLimit: canMovePlan && form.tournamentLimit.trim() !== initial.tournamentLimit,
    teamLimit: can.billing && targetIsClubBand && form.teamLimit.trim() !== initial.teamLimit,
  };
  const sectionsOn = can.sections ? form.sections.filter(k => !initial.sections.includes(k)) : [];
  const sectionsOff = can.sections ? initial.sections.filter(k => !form.sections.includes(k)) : [];
  const sectionsChanged = sectionsOn.length + sectionsOff.length > 0;
  const anyChange = Object.values(changes).some(Boolean) || sectionsChanged;

  const toggleEdit = () => {
    if (!editing) { startEditing(); return; }
    if (!anyChange) { setEditing(false); return; }
    setWin({ kind: 'save' });
  };

  /** The ✕ beside the check mark: back to reading without saving. Nothing held leaves at once; held changes ask once. */
  const discardEdit = () => {
    if (!anyChange) { stopEditing(); return; }
    setWin({ kind: 'discard' });
  };
  /** The ✕ unmounts as editing ends, so focus goes back to the pencil rather than falling to the top of the page. */
  const pencilRef = useRef<HTMLButtonElement>(null);
  const stopEditing = () => { setEditing(false); requestAnimationFrame(() => pencilRef.current?.focus()); };

  /** Every held change in one sentence (R3), built as pieces so a club's name is never read as markup. */
  const op = props.onlinePayments && props.onlinePayments !== 'failed' ? props.onlinePayments : null;
  const movesOffOnlinePayments = op?.outstanding && !op.account.disconnectedAt && !op.account.ended && !hasPlanFeature(form.planId as OrgPlan, 'online_payments')
    ? op.outstanding : null;

  function saveSentence(): ReactNode {
    const b = (text: string) => <strong>{text}</strong>;
    const { tournamentLimit: fromTournaments, teamLimit: fromTeams } = org;
    const turns = (keys: string[], word: string) => <>{b(keys.map(sectionLabel).join(', '))} turn{keys.length === 1 ? 's' : ''} {word}. </>;
    return (
      <>
        {changes.plan
          ? <>{org.name} moves from {b(org.planLabel)} to {b(plan?.label ?? form.planId)}. </>
          : <>{org.name} stays on {b(org.planLabel)}. </>}
        {changes.name && <>Its name becomes {b(form.name.trim())}. </>}
        {changes.slug && <>Its web name becomes {b(form.slug.trim().toLowerCase())}, and its addresses change with it. </>}
        {changes.tournamentLimit && <>Its tournament limit goes from {b(limitWords(fromTournaments))} to {b(form.tournamentLimit.trim() || 'no limit')}. </>}
        {changes.teamLimit && <>Its team limit goes from {b(limitWords(fromTeams))} to {b(form.teamLimit.trim() || `the plan’s ${plan?.teamLimit ?? ''}`.trim())} now. </>}
        {sectionsOn.length > 0 && turns(sectionsOn, 'on')}
        {sectionsOff.length > 0 && turns(sectionsOff, 'off')}
        {/* 12d-2 (ask 11): a move onto a plan without online payments says what stops, from the club's one count. */}
        {changes.plan && movesOffOnlinePayments && <>{LEAVING_WORDS.operator(movesOffOnlinePayments, 'on the move')} </>}
        The owner is not emailed.
      </>
    );
  }
  const entryCount = (changes.name ? 1 : 0) + (changes.slug ? 1 : 0) + (changes.plan || changes.tournamentLimit || changes.teamLimit ? 1 : 0)
    + sectionsOn.length + sectionsOff.length;
  const allUndoable = !changes.name && !changes.slug;

  async function save(reason: string) {
    const body: Record<string, unknown> = { reason };
    if (changes.name || changes.slug) { body.name = form.name; body.slug = form.slug; }
    if (changes.plan || changes.tournamentLimit || changes.teamLimit) {
      const lim = form.tournamentLimit.trim();
      body.plan = {
        planId: form.planId,
        tournamentLimit: lim ? Number(lim) : 9999,
        ...(targetIsClubBand && changes.teamLimit ? { teamLimit: form.teamLimit.trim() ? Number(form.teamLimit) : null } : {}),
      };
    }
    if (sectionsChanged) { body.sections = form.sections; body.sectionsWas = initial.sections; }
    const { ok, data } = await sendJson(`/api/platform-admin/orgs/${org.id}/record`, 'PATCH', body);
    if (!ok) {
      // Some parts saved before one failed: bring the record up to date, so trying again sends only what is left.
      if (Array.isArray(data.saved) && data.saved.length > 0) router.refresh();
      return errorOf(data, 'The changes could not be saved.');
    }
    const warnings = Array.isArray(data.warnings) ? (data.warnings as string[]) : [];
    setWin(null);
    setEditing(false);
    setNotice(warnings.length ? `Saved. ${warnings.join(' ')}` : null);
    router.refresh();
    return null;
  }

  // ── The Story: the first page from the server; the whole Story fetched ONCE when someone searches, filters or asks for
  //    more, then filtered on screen (`filterStory`), so the words never leave the browser.
  const [storyWords, setStoryWords] = useState('');
  const [storyKind, setStoryKind] = useState<StoryKind | ''>('');
  const [storyShown, setStoryShown] = useState(STORY_PAGE);
  const [fullStory, setFullStory] = useState<StoryEntry[] | null>(null);
  // A refresh after a save brings a new Story: drop the fetched copy (the lastPath pattern — never setState in an effect).
  const [storySource, setStorySource] = useState(props.story);
  if (storySource !== props.story) {
    setStorySource(props.story);
    setFullStory(null);
  }
  // Stripe's side, read ONCE for the Money tab and the Story alike, and only for a role with the Stripe-reading power.
  const moneyWanted = props.money.readsStripe && (tab === 'money' || tab === 'story');
  const club = useClubMoney(org.id, moneyWanted);
  const moneyRead = club.money?.state === 'read' ? club.money : null;
  // Our own billing-address record, read on every tab so a "Needs review" shows as a dot on Money before anyone opens it.
  const billing = useBillingAddress(org.id, props.money.readsStripe);
  // GST/HST Stage 3 Part 3a: the sales that need a look, read on open too, so the same dot lights for them (one dot, Ask 4).
  const needsLook = useNeedsLook(org.id, props.money.readsStripe);
  const moneyNeedsReview = !!reviewOf(billing) || lookCount(needsLook.look) > 0;
  // Merging Stripe's charges needs the whole Story: it is asked for alongside the Stripe read, not after it.
  const wantsWhole = !!storyWords.trim() || !!storyKind || storyShown > STORY_PAGE || moneyWanted;
  useEffect(() => {
    if (!wantsWhole || fullStory || props.story.entries.length >= props.story.total) return;
    let live = true;
    void sendJson(`/api/platform-admin/orgs/${org.id}/story`, 'GET').then(({ ok, data }) => {
      if (!live) return;
      if (ok && Array.isArray(data.entries)) setFullStory(data.entries as StoryEntry[]);
      else setNotice('The rest of the Story could not be read, so this shows only its newest entries. Reload to try again.');
    });
    return () => { live = false; };
  }, [wantsWhole, fullStory, props.story, org.id]);
  const storyBase = fullStory ?? props.story.entries;
  const storySourceEntries = useMemo(
    () => (moneyRead ? mergeMoneyIntoStory(storyBase, moneyRead.read, org.stripeSubscriptionId, moneyRead.portalSubscriptionIds) : storyBase),
    [moneyRead, storyBase, org.stripeSubscriptionId],
  );
  const storyMatches = filterStory(storySourceEntries, { kind: storyKind || null, words: storyWords });
  const storyTotal = fullStory || wantsWhole ? storyMatches.length : props.story.total;
  const story = { entries: storyMatches.slice(0, storyShown), total: storyTotal };

  // ── The band: Members, then Teams (a club band) or Tournaments first, then Renews ──
  const membersCell = (
    <div className={kit.bandCell}>
      <span className={kit.bandLabel}>Members</span>
      <span className={kit.bandValue}>{props.members.length}</span>
      <span className={kit.bandNote}>{props.ownerEmail ? (props.ownerLastSignIn ? `owner signed in ${consoleDay(props.ownerLastSignIn)}` : 'owner never signed in') : 'nobody is the owner'}</span>
    </div>
  );
  // The band takes the shape of the plan the club is on RIGHT NOW: a Club grant shows Teams beside Tournaments, as a Club
  // does. Its figures are worked out from the plan settings, never written as new words.
  const onFreePlan = org.nowPlanId !== org.planId;
  const teamsCell = (
    <div className={kit.bandCell}>
      <span className={kit.bandLabel}>Teams</span>
      <span className={kit.bandValue}>{props.teamCount}{org.nowTeamLimit != null && org.nowTeamLimit < 9999 ? ` of ${org.nowTeamLimit}` : ''}</span>
      <span className={kit.bandNote}>{onFreePlan ? `on ${org.nowPlanLabel}, while it is free` : `on the ${org.planLabel} plan`}</span>
    </div>
  );
  // A Coaches Portal staff gave free time (Stage 4b): hosting is held back while it runs (Q10).
  const portalFt = props.portalFreeTime?.freeTime ? props.portalFreeTime : null;
  const portalRunning = portalFt?.running ?? null;
  const tournamentsCell = portalRunning ? (
    <div className={kit.bandCell}>
      <span className={kit.bandLabel}>Tournaments</span>
      <span className={kit.bandValue}>{props.tournaments.length || '—'}</span>
      <span className={kit.bandNote}>hosting is not part of free time</span>
    </div>
  ) : (
    <div className={kit.bandCell}>
      <span className={kit.bandLabel}>Tournaments</span>
      <span className={kit.bandValue}>{org.nowTournamentLimit < 9999 ? `${props.slotsHeld} of ${org.nowTournamentLimit}` : props.tournaments.length}</span>
      <span className={kit.bandNote}>{org.nowTournamentLimit >= 9999 ? `no limit on ${org.nowPlanLabel}` : `the ${org.nowPlanLabel} limit`}</span>
    </div>
  );
  // Free time: the staff grants running. The title's chip names the grant that ends first.
  // A grant with no end date (lastDay null) sorts after every dated one, so the title's chip names a real end first.
  const runningFree = props.overrides.filter(o => o.running && o.type !== 'comp_period')
    .sort((a, b) => (a.lastDay ?? '9999').localeCompare(b.lastDay ?? '9999'));
  const firstEnding = runningFree[0] ?? null;
  const freeTimeCell = (
    <div className={`${kit.bandCell}${runningFree.length ? ` ${kit.bandGood}` : ''}`}>
      <span className={kit.bandLabel}>Free time</span>
      <span className={kit.bandValue}>{runningFree.length}</span>
      <span className={kit.bandNote}>
        {portalRunning ? (portalRunning.lastDay ? `ends ${formatShortDay(portalRunning.lastDay)} · ${leftWords(daysLeft(portalRunning.lastDay))}` : 'no end date')
          : firstEnding ? (firstEnding.lastDay
            ? `${freeTimeSubject(firstEnding, org.planLabel)} ends first, ${formatShortDay(firstEnding.lastDay)}`
            : `${freeTimeSubject(firstEnding, org.planLabel)}, no end date`)
          : 'none running'}
      </span>
    </div>
  );
  // When nothing renews, the last figure says what is true: the portal's free time, or the plan ending.
  const renewsCell = portalFt ? (
    <div className={kit.bandCell}>
      <span className={kit.bandLabel}>Billing</span>
      <span className={`${kit.bandValueText} ${styles.quietValue}`}>
        {portalRunning ? (portalRunning.lastDay ? freeThroughShort(portalRunning.lastDay) : 'Free, no end date') : 'Free time ended'}
      </span>
      <span className={kit.bandNote}>{portalRunning ? 'Given by staff, no Stripe subscription' : 'back on the free Coaches Portal, no Stripe subscription'}</span>
    </div>
  ) : props.ending?.overdue ? (
    // Part C (G3): past its date and Stripe never said it ended — what our record says, not a confirmed end.
    <div className={kit.bandCell}>
      <span className={kit.bandLabel}>{props.ending.movesTo ? 'Should have moved' : 'Should have ended'}</span>
      <span className={`${kit.bandValue} ${kit.bandValueSm}`}>{consoleDate(props.ending.endsAt)}</span>
      <span className={kit.bandNote}>{pluralize(props.ending.daysOver, 'day')} over · not confirmed</span>
    </div>
  ) : props.ending ? (
    // A cancel waits for its date (Plans end at renewal): the date it ends replaces the renewal it no longer has. A move
    // to the free plan (Stage 2) waits the same way: the date it moves.
    <div className={kit.bandCell}>
      <span className={kit.bandLabel}>{props.ending.movesTo ? 'Moves' : 'Ends'}</span>
      <span className={`${kit.bandValue} ${kit.bandValueSm}`}>{consoleDate(props.ending.endsAt)}</span>
      <span className={kit.bandNote}>{props.ending.movesTo ? `to ${props.ending.movesTo} · from Stripe` : 'cancelled · from Stripe'}</span>
    </div>
  ) : org.endedAt ? (
    // An ending that has happened: its own date, and when the data goes (the waiting-ending cell above is gone by now).
    <div className={kit.bandCell}>
      <span className={kit.bandLabel}>Ended</span>
      <span className={`${kit.bandValue} ${kit.bandValueSm}`}>{consoleDate(org.endedAt)}</span>
      <span className={kit.bandNote}>{org.dataKeptUntil ? `data kept until ${consoleDate(org.dataKeptUntil)}` : 'suspended'}</span>
    </div>
  ) : (
    <div className={kit.bandCell}>
      <span className={kit.bandLabel}>{org.status === 'canceled' ? 'Ended' : org.status === 'trialing' ? 'Trial ends' : 'Renews'}</span>
      {org.currentPeriodEnd
        ? <><span className={`${kit.bandValue} ${kit.bandValueSm}`}>{consoleDate(org.currentPeriodEnd)}</span>
          <span className={kit.bandNote}>{org.stripeSubscriptionId ? `${org.billingCycle ? `billed ${org.billingCycle === 'annual' ? 'annually' : 'monthly'}, ` : ''}from Stripe` : 'no Stripe subscription'}</span></>
        : <><span className={`${kit.bandValueText} ${styles.quietValue}`}>Not set</span>
          <span className={kit.bandNote}>no Stripe subscription</span></>}
    </div>
  );

  /** A window's confirm that sends one call, then closes and refreshes; the server's sentence on a refusal. */
  const act = (url: string, method: string, fallback: string, body: (reason: string) => unknown) => async (reason: string) => {
    const { ok, data } = await sendJson(url, method, body(reason));
    if (!ok) return errorOf(data, fallback);
    const warnings = Array.isArray(data.warnings) ? (data.warnings as string[]) : [];
    setWin(null);
    setNotice(warnings.length ? `Done. ${warnings.join(' ')}` : null);
    router.refresh();
    return null;
  };

  const counts: Partial<Record<Tab, number>> = {
    story: props.story.total, people: props.members.length + props.tournaments.length,
    payments: props.onlinePayments && props.onlinePayments !== 'failed' ? props.onlinePayments.openItems : 0,
  };

  return (
    <div className={kit.page}>
      <AdminPageHeader
        backTo={{ href: '/platform-admin/orgs', label: 'Clubs & portals' }}
        title={org.name}
        titleChips={<>
          <span className={kit.chip}>{org.planLabel}</span>
          {/* A free-time portal is STORED cancelled for its whole life (held open by its grant): the chip says what is true. */}
          {props.portalReadFailed
            ? <span className={`${kit.chip} ${kit.chipQuiet}`} title="The portal's free time could not be read. Reload to try again.">Status unread</span>
            : portalFt
            ? <span className={`${kit.chip} ${subscriptionStatusChip(portalRunning ? 'active' : 'canceled')}`}>{portalRunning ? 'Active' : 'Free time ended'}</span>
            : <span className={`${kit.chip} ${subscriptionStatusChip(org.status)}`}>{org.statusLabel}</span>}
          {(portalRunning || firstEnding) && (
            <>
              <button type="button" className={`${kit.chip} ${kit.chipOk} ${styles.ftChip}`} onClick={() => setTab('access')}
                title="Open the Free time list">Free time</button>
              <span className={styles.ftBeside}>
                {portalRunning ? (portalRunning.lastDay ? `Premium free through ${formatShortDay(portalRunning.lastDay)}` : 'Premium free, no end date')
                  : firstEnding!.lastDay
                    ? `${freeTimeSubject(firstEnding!, org.planLabel)} free through ${formatShortDay(firstEnding!.lastDay)}`
                    : `${freeTimeSubject(firstEnding!, org.planLabel)} free, no end date`}
              </span>
            </>
          )}
        </>}
      />
      {/* The owner line and the actions share ONE row (the actions used to ride the title's line and wrap onto a row of
          their own when a free-time sentence filled it, stacking three bands). */}
      <div className={styles.infoRow}>
        <p className={styles.caption}>
          {editing
            ? 'Editing. Nothing changes until you press the check mark and confirm. The ✕ puts everything back.'
            : <>Owner {props.ownerEmail ?? 'none'} · <code className={kit.code}>{org.slug}</code> · Created {consoleDate(org.createdAt)}</>}
        </p>
        {(canEdit || can.emailOwner || can.support) && (
          <span className={styles.headActions}>
            {canEdit && (
              <button
                type="button"
                ref={pencilRef}
                className={`${styles.pencil}${editing ? ` ${styles.pencilOn}` : ''}`}
                onClick={toggleEdit}
                aria-label={editing ? 'Done editing — review the changes' : 'Edit this record'}
                title={editing ? 'Done editing' : 'Edit'}
              >
                {editing ? <Check size={16} aria-hidden /> : <Pencil size={15} aria-hidden />}
              </button>
            )}
            {canEdit && editing && (
              <button type="button" className={styles.pencil} onClick={discardEdit} aria-label="Discard changes and stop editing" title="Discard changes">
                <X size={16} aria-hidden />
              </button>
            )}
            {can.emailOwner && props.ownerEmail && (
              <a className="btn btn-secondary" href={`mailto:${props.ownerEmail}`}><Mail size={14} aria-hidden /> Email the owner</a>
            )}
            {can.support && <button type="button" className="btn btn-secondary" onClick={() => setWin({ kind: 'note' })}>Add a note</button>}
          </span>
        )}
      </div>

      {props.portalReadFailed && (
        <div className={kit.notice} role="status">
          This portal&rsquo;s free time could not be read, so its status and the Cancel and Delete doors are held back. Reload to try again.
        </div>
      )}
      {props.endingReadFailed && (
        <div className={kit.notice} role="status">
          Whether a cancel is waiting could not be read, so the Cancel door is held back. Reload to try again.
        </div>
      )}
      {notice && <NoticeLine notice={notice} />}
      {props.deletionRequest.failed && (
        <div className={kit.notice} role="status">
          Whether the owner has asked us to delete this organization could not be read. Reload to try again.
        </div>
      )}
      {/* Settings in both workspaces Session 1 (gate 2): an owner's deletion request stays here until staff close it. The
          owner's page shows "Request sent" until then; the 30-day reply is ours to keep. */}
      {!editing && props.deletionRequest.request && (
        <div className={`${kit.callout} ${kit.calloutWarn}`}>
          <span>
            <strong>Deletion requested.</strong> {props.deletionRequest.request.requesterEmail} asked on {consoleDate(props.deletionRequest.request.sentAt)} for
            this organization to be deleted{props.deletionRequest.request.reason ? <>: “{props.deletionRequest.request.reason}”</> : '. No reason given.'} Reply
            within 30 days of the request; every active owner was copied.
          </span>
          {can.support && (
            <span className={kit.calloutEnd}>
              <button type="button" className={`${kit.door} ${kit.doorSm}`} onClick={() => setWin({ kind: 'closeDeletion', status: 'answered' })}>Mark answered</button>
              <button type="button" className={`${kit.door} ${kit.doorSm}`} onClick={() => setWin({ kind: 'closeDeletion', status: 'withdrawn' })}>Mark withdrawn</button>
            </span>
          )}
        </div>
      )}
      {/* Plans end at the renewal date: a waiting cancel says who asked, when and why, with its two exits (Stage 0 ruling 5).
          While it waits, operator plan moves stay refused, so Keep and End now are the only doors. */}
      {/* Part C (G3, Stage 0 Tab 6): an overdue ending is the red callout; its one door reads Stripe before it changes anything. */}
      {!editing && props.ending?.overdue && (
        <div className={`${kit.callout} ${kit.calloutBad}`}>
          <span>
            <strong>Overdue.</strong> {props.ending.movesTo
              ? <>This plan should have moved to {props.ending.movesTo} on {consoleDate(props.ending.endsAt)} and is still on its paid plan.</>
              : <>This plan should have ended on {consoleDate(props.ending.endsAt)} and is still open.</>} Stripe’s end-of-period message never reached us.
          </span>
          {can.billing && (
            <span className={kit.calloutEnd}>
              <button type="button" className={styles.redDoor} onClick={() => setWin({ kind: 'finishEnding' })}>Finish this ending now</button>
            </span>
          )}
        </div>
      )}
      {!editing && props.ending && !props.ending.overdue && (
        <div className={`${kit.callout} ${kit.calloutWarn}`}>
          <span>
            {/* Stage 2: a waiting move to the free plan is said as a move, never as a cancel (it is not a suspension). */}
            {props.ending.movesTo
              ? <><strong>Moving to {props.ending.movesTo}.</strong> Moves</>
              : <><strong>Ending.</strong> Ends</>} {consoleDate(props.ending.endsAt)}, at the period end.
            <> {props.ending.movesTo ? 'Asked' : 'Cancelled'} by {askedBy(props.ending)}{props.ending.at && <> on {consoleDate(props.ending.at)}</>}</>
            {props.ending.reason ? <>: “{props.ending.reason}”</> : '.'}
            {props.ending.heldMovePlanLabel && <> If the plan is kept, it renews as {props.ending.heldMovePlanLabel}, the move the owner chose.</>}
          </span>
          {can.billing && (
            <span className={kit.calloutEnd}>
              <button type="button" className={`${kit.door} ${kit.doorSm}`} onClick={() => setWin({ kind: 'keepPlan' })}>Keep the plan</button>
              <button type="button" className={styles.redDoor} onClick={() => setWin({ kind: 'endPlanNow' })}>End now…</button>
            </span>
          )}
        </div>
      )}

      {editing ? (
        <div className={`${kit.card} ${kit.cardPad}`}>
          <div className={styles.form}>
            <div className={styles.editGrid}>
              <label className={kit.fieldGroup}>
                <span className={kit.label}>Name{can.support && <span className={kit.req} aria-hidden>*</span>}</span>
                {can.support
                  ? <input className={`${kit.field} ${changes.name ? styles.changed : ''}`} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                  : <span className={styles.readValue}>{org.name}</span>}
              </label>
              <label className={kit.fieldGroup}>
                <span className={kit.label}>Web name{can.support && <span className={kit.req} aria-hidden>*</span>}</span>
                {can.support
                  ? <input className={`${kit.field} ${kit.code} ${changes.slug ? styles.changed : ''}`} value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value.toLowerCase() }))} required />
                  : <span className={`${styles.readValue} ${kit.code}`}>{org.slug}</span>}
              </label>
            </div>
            <div className={styles.editGrid}>
              <label className={kit.fieldGroup}>
                <span className={kit.label}>Plan</span>
                {canMovePlan ? (
                  <select
                    className={`${kit.select} ${changes.plan ? styles.changed : ''}`}
                    value={form.planId}
                    onChange={e => {
                      const next = props.planOptions.find(p => p.id === e.target.value);
                      setForm(f => ({ ...f, planId: e.target.value, tournamentLimit: next && next.tournamentLimit < 9999 ? String(next.tournamentLimit) : '', teamLimit: '' }));
                    }}
                  >
                    {props.planOptions.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                ) : <span className={styles.readValue}>{org.planLabel}</span>}
              </label>
              <div className={styles.editPair}>
                <label className={kit.fieldGroup}>
                  <span className={kit.label}>Tournament limit</span>
                  {canMovePlan
                    ? <input className={`${kit.field} ${changes.tournamentLimit ? styles.changed : ''}`} inputMode="numeric" placeholder="No limit" value={form.tournamentLimit}
                        onChange={e => setForm(f => ({ ...f, tournamentLimit: e.target.value.replace(/[^0-9]/g, '') }))} />
                    : <span className={styles.readValue}>{limitText(org.tournamentLimit)}</span>}
                </label>
                {targetIsClubBand && (
                  <label className={kit.fieldGroup}>
                    <span className={kit.label}>Team limit</span>
                    {can.billing
                      ? <input className={`${kit.field} ${changes.teamLimit ? styles.changed : ''}`} inputMode="numeric" placeholder={`The plan’s ${plan?.teamLimit ?? ''}`} value={form.teamLimit}
                          onChange={e => setForm(f => ({ ...f, teamLimit: e.target.value.replace(/[^0-9]/g, '') }))} />
                      : <span className={styles.readValue}>{limitText(org.teamLimit)}</span>}
                  </label>
                )}
              </div>
            </div>
            {can.billing && org.paysThroughStripe && (
              <p className={styles.refuseLine}>
                <Flag size={15} aria-hidden className={styles.refuseIcon} />
                <span>{PAYING_CLUB_PLAN_REFUSAL}</span>
              </p>
            )}
            <div className={kit.fieldGroup}>
              <span className={kit.label}>Sections</span>
              <div className={styles.sections}>
                {CLUB_SECTIONS.map(s => {
                  if (org.planSections.includes(s.key)) {
                    return <span key={s.key} className={styles.included}>{s.label}: in the plan</span>;
                  }
                  const on = form.sections.includes(s.key);
                  return can.sections ? (
                    <label key={s.key} className={kit.check}>
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setForm(f => ({ ...f, sections: on ? f.sections.filter(k => k !== s.key) : [...f.sections, s.key].sort() }))}
                      />
                      {s.label}
                    </label>
                  ) : <span key={s.key} className={styles.included}>{s.label}: {on ? 'on' : 'off'}</span>;
                })}
              </div>
            </div>
            <p className={kit.caption}>
              {anyChange ? `Changes held: ${[
                changes.name && 'name', changes.slug && 'web name', changes.plan && 'plan', changes.tournamentLimit && 'tournament limit',
                changes.teamLimit && 'team limit', ...sectionsOn.map(k => `${sectionLabel(k)} on`), ...sectionsOff.map(k => `${sectionLabel(k)} off`),
              ].filter(Boolean).join(', ')}. Press the check mark to review them.` : 'Nothing changed yet. The check mark leaves without saving.'}
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className={kit.band}>
            {membersCell}
            {org.isClubBand && teamsCell}
            {tournamentsCell}
            {freeTimeCell}
            {renewsCell}
          </div>

          <div className={kit.tabs} role="tablist">
            {TABS.filter(t => t.key !== 'payments' || props.onlinePayments !== null).map(t => (
              <button key={t.key} type="button" role="tab" aria-selected={tab === t.key}
                className={`${kit.tab}${tab === t.key ? ` ${kit.tabOn}` : ''}`} onClick={() => setTab(t.key)}>
                {t.label}{counts[t.key] ? <span className={kit.tabCount}>{counts[t.key]}</span> : null}
                {t.key === 'money' && moneyNeedsReview && <span className={kit.tabDot} role="img" aria-label="Needs review" title="Needs review" />}
              </button>
            ))}
          </div>

          {tab === 'story' && club.money?.state === 'unreachable' && (
            <div className={`${kit.callout} ${kit.calloutWarn}`}>
              <span>Stripe’s charges could not be read at {consoleClock(club.money.readAt)}. Everything we keep is below, including refunds made in this console.</span>
              <span className={kit.calloutEnd}><button type="button" className={`${kit.door} ${kit.doorSm}`} onClick={club.readAgain}>Read again</button></span>
            </div>
          )}
          {tab === 'story' && (
            <div className={kit.card}>
              <div className={kit.toolbar}>
                <span className={kit.count}>{story.total} {story.total === 1 ? 'entry' : 'entries'}, newest first</span>
                <span className={kit.toolbarEnd}>
                  <input type="text" inputMode="search" className={kit.search} placeholder="Search the story" aria-label="Search the story"
                    value={storyWords} onChange={e => setStoryWords(e.target.value)} maxLength={120} />
                  <select className={kit.select} aria-label="Type" value={storyKind} onChange={e => setStoryKind(e.target.value as StoryKind | '')}>
                    <option value="">All types</option>
                    {STORY_KINDS.map(k => <option key={k.key} value={k.key}>{k.label}</option>)}
                  </select>
                </span>
              </div>
              <StoryTable
                entries={story.entries}
                canPutBack={kind => (kind === 'section' ? can.sections
                  : kind === 'portal_end_now' || kind === 'portal_end' ? can.portalFreeTime : can.billing)}
                onPutBack={entry => setWin({ kind: 'putBack', entry })}
                emptyText={storyWords || storyKind ? 'Nothing in the Story matches.' : 'Nothing has happened here yet.'}
              />
              {story.entries.length < story.total && (
                <div className={styles.more}><button type="button" className="btn btn-secondary btn-sm" onClick={() => setStoryShown(n => n + STORY_PAGE)}>Show more</button></div>
              )}
              <div className={styles.tline}>{NOT_IN_STORY}{props.money.readsStripe ? '' : ` ${MONEY_ROLES_LINE}`}</div>
            </div>
          )}

          {tab === 'payments' && props.onlinePayments !== null && (
            <OnlinePaymentsTab orgId={org.id} initial={props.onlinePayments === 'failed' ? null : props.onlinePayments} />
          )}

          {tab === 'money' && (
            <MoneyTab
              key={chargeParam ?? ''}
              orgId={org.id}
              orgName={org.name}
              ours={props.money.ours}
              readsStripe={props.money.readsStripe}
              marksLooks={props.money.marksLooks}
              startOnLook={startOnLook}
              stripeBase={props.stripeBase}
              club={club}
              billing={billing}
              needsLook={needsLook}
              openChargeId={chargeParam}
              onChargeClosed={() => {
                if (!chargeParam) return;
                const params = new URLSearchParams(search.toString());
                params.delete('charge');
                router.replace(`${pathname}?${params.toString()}`, { scroll: false });
              }}
              onRefunded={() => router.refresh()}
            />
          )}

          {tab === 'access' && (
            <AccessTab {...props} onPortal={kind => setWin({ kind })}
              onGive={() => setWin({ kind: 'give' })} onChangeEnd={row => setWin({ kind: 'changeEnd', row })}
              onEndNow={row => setWin({ kind: 'endNow', row })} onRelease={() => setWin({ kind: 'release' })}
              onCancel={() => setWin({ kind: 'cancel' })} onDelete={() => setWin({ kind: 'delete' })}
              onPhotos={() => setWin({ kind: 'photos' })} doorVersion={doorVersion}
              onInstagram={() => setWin({ kind: 'instagram' })} onSiteItems={() => setWin({ kind: 'siteItems' })} />
          )}

          {tab === 'people' && (
            <PeopleTab {...props} onMakeOwner={member => setWin({ kind: 'makeOwner', member })} />
          )}
        </>
      )}

      {/* ── The windows ── */}
      {win?.kind === 'save' && (
        <RecordWindow
          title={`Save changes to ${org.name}`}
          sentence={saveSentence()}
          footNote={`${entryCount} Story ${entryCount === 1 ? 'entry' : 'entries'}${allUndoable ? (entryCount === 1 ? ', which can be put back.' : ', each can be put back.') : '.'}`}
          cancelLabel="Keep editing"
          confirmLabel="Save changes"
          onConfirm={save}
          onClose={() => setWin(null)}
        />
      )}
      {win?.kind === 'discard' && (
        <RecordWindow
          title={`Discard your changes to ${org.name}`}
          sentence={<>Your edits are dropped and {org.name} goes back to reading, exactly as it was. Nothing is saved.</>}
          cancelLabel="Keep editing"
          confirmLabel="Discard changes"
          askWhy={false}
          onConfirm={async () => { setWin(null); stopEditing(); return null; }}
          onClose={() => setWin(null)}
        />
      )}
      <UnsavedChangesGuard
        active={editing && anyChange}
        message={`You have unsaved changes to ${org.name}. Leave without saving them?`}
      />
      {win?.kind === 'putBack' && win.entry.putBack && (
        <RecordWindow
          title={win.entry.putBack.title}
          sentence={win.entry.putBack.sentence}
          whyPlaceholder={endsNow(win.entry.putBack.kind) ? 'Why are you ending it early?' : 'Why are you putting this back?'}
          footNote="Writes a new entry in the Story."
          // Ending free time from the Story is the Access list's End it now window (one window for one act).
          cancelLabel={endsNow(win.entry.putBack.kind) ? 'Keep it' : undefined}
          confirmLabel={endsNow(win.entry.putBack.kind) ? 'End it now' : 'Put it back'}
          onConfirm={act(`/api/platform-admin/orgs/${org.id}/put-back`, 'POST', 'It could not be put back.', reason => ({ key: win.entry.key, reason }))}
          onClose={() => setWin(null)}
        />
      )}
      {win?.kind === 'note' && <NoteWindow orgId={org.id} orgName={org.name} onDone={() => { setWin(null); router.refresh(); }} onClose={() => setWin(null)} />}
      {win?.kind === 'makeOwner' && (
        <MakeOwnerWindow
          orgId={org.id}
          orgName={org.name}
          member={win.member}
          onConfirm={act(`/api/platform-admin/orgs/${org.id}/transfer-ownership`, 'POST', 'The owner could not be changed.', reason => ({ newOwnerUserId: win.member.userId, reason }))}
          onClose={() => setWin(null)}
        />
      )}
      {win?.kind === 'release' && props.ownAddress && (
        <RecordWindow
          title={`Release ${props.ownAddress.address}`}
          sentence={<><strong>{props.ownAddress.address}</strong> stops working for {org.name}, and the name is free for anyone. <strong>This cannot be put back.</strong></>}
          footNote="The club can connect an address again from its own settings."
          cancelLabel="Keep it"
          confirmLabel="Release the address"
          danger
          onConfirm={act(`/api/platform-admin/orgs/${org.id}/own-address`, 'POST', 'The address could not be released.', reason => ({ reason }))}
          onClose={() => setWin(null)}
        />
      )}
      {win?.kind === 'give' && props.freeTime && (
        <GiveWindow org={org} freeTime={props.freeTime} rows={props.overrides} onChangeEnd={row => setWin({ kind: 'changeEnd', row })}
          onDone={warnings => { setWin(null); setNotice(warnings.length ? `Done. ${warnings.join(' ')}` : null); router.refresh(); }} onClose={() => setWin(null)} />
      )}
      {win?.kind === 'changeEnd' && props.freeTime && (
        <ChangeEndWindow org={org} row={win.row} freeTime={props.freeTime}
          onDone={() => { setWin(null); router.refresh(); }} onClose={() => setWin(null)} />
      )}
      {win?.kind === 'endNow' && (
        <EndNowWindow org={org} row={win.row} onDone={warnings => { setWin(null); setNotice(warnings.length ? `Done. ${warnings.join(' ')}` : null); router.refresh(); }} onClose={() => setWin(null)} />
      )}
      {win?.kind === 'portalGive' && props.portalFreeTime?.give && props.portalFreeTime.ownerUserId && (
        <PortalGiveWindow coachId={props.portalFreeTime.ownerUserId} coachName={props.portalFreeTime.coachName} give={props.portalFreeTime.give}
          onGiven={() => { setWin(null); router.refresh(); }} onClose={() => setWin(null)} />
      )}
      {win?.kind === 'portalChange' && portalRunning && props.portalFreeTime?.changeBounds && (
        <PortalChangeEndWindow orgId={org.id} orgName={org.name} coachName={props.portalFreeTime.coachName} row={portalRunning}
          bounds={props.portalFreeTime.changeBounds} onDone={() => { setWin(null); router.refresh(); }} onClose={() => setWin(null)} />
      )}
      {win?.kind === 'portalEnd' && portalRunning && props.portalFreeTime && (
        <PortalEndNowWindow orgId={org.id} orgName={org.name} coachName={props.portalFreeTime.coachName} row={portalRunning}
          onDone={() => { setWin(null); router.refresh(); }} onClose={() => setWin(null)} />
      )}
      {win?.kind === 'cancel' && (
        <CancelWindow orgId={org.id} orgName={org.name} onEndNow={() => setWin({ kind: 'endPlanNow' })}
          onDone={doneWithNotice} onClose={() => setWin(null)} />
      )}
      {win?.kind === 'endPlanNow' && (
        // A `mock_…` id is not a Stripe subscription (lead 8): only a real `sub_…` one is said to reach Stripe.
        <EndPlanNowWindow orgId={org.id} orgName={org.name} hasStripe={!!org.stripeSubscriptionId?.startsWith('sub_')} ending={props.ending}
          onDone={doneWithNotice} onClose={() => setWin(null)} />
      )}
      {win?.kind === 'finishEnding' && props.ending && (
        <FinishEndingWindow orgId={org.id} orgName={org.name} ending={props.ending} tournamentCount={props.tournaments.length}
          onDone={doneWithNotice} onClose={() => setWin(null)} />
      )}
      {win?.kind === 'keepPlan' && props.ending && (
        <KeepPlanWindow orgId={org.id} orgName={org.name} planLabel={org.planLabel} ending={props.ending}
          onDone={doneWithNotice} onClose={() => setWin(null)} />
      )}
      {win?.kind === 'closeDeletion' && props.deletionRequest.request && (
        <CloseDeletionRequestWindow orgId={org.id} request={props.deletionRequest.request} status={win.status}
          onDone={doneWithNotice} onClose={() => setWin(null)} />
      )}
      {win?.kind === 'delete' && (
        <DeleteWindow orgId={org.id} orgName={org.name} orgSlug={org.slug} hasStripeCustomer={!!org.stripeCustomerId}
          onDone={() => router.push('/platform-admin/orgs')} onClose={() => setWin(null)} />
      )}
      {win?.kind === 'photos' && (
        <PhotoTakedownWindow orgId={org.id} orgName={org.name}
          onDone={() => { setWin(null); setDoorVersion(v => v + 1); router.refresh(); }} onClose={() => setWin(null)} />
      )}
      {win?.kind === 'instagram' && (
        <InstagramSwitchWindow orgId={org.id} orgName={org.name}
          onDone={() => { setWin(null); setDoorVersion(v => v + 1); router.refresh(); }} onClose={() => setWin(null)} />
      )}
      {win?.kind === 'siteItems' && (
        <SiteItemTakedownWindow orgId={org.id} orgName={org.name}
          onDone={() => { setWin(null); setDoorVersion(v => v + 1); router.refresh(); }} onClose={() => setWin(null)} />
      )}
    </div>
  );
}

/** One row of a door group: the title, what it does in a sentence, a chevron; the whole row opens the window. `danger` wears the red. */
function DoorRow({ title, caption, onClick, danger }: { title: string; caption: string; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" className={styles.doorRow} onClick={onClick}>
      <span className={danger ? styles.doorRowTitleRed : styles.doorRowTitle}>{title}</span>
      <span className={styles.doorRowCaption}>{caption}</span>
      <ChevronRight size={18} aria-hidden="true" className={styles.doorRowChevron} />
    </button>
  );
}

// ── Access: plan and limits, sections, overrides, the own web address; the two door groups end it ───────────────────
function AccessTab(props: ClubRecordProps & {
  onGive: () => void; onChangeEnd: (row: FreeTimeRow) => void; onEndNow: (row: FreeTimeRow) => void;
  onPortal: (kind: 'portalGive' | 'portalChange' | 'portalEnd') => void;
  onRelease: () => void; onCancel: () => void; onDelete: () => void; onPhotos: () => void; doorVersion: number;
  onInstagram: () => void; onSiteItems: () => void;
}) {
  const { org, can } = props;
  // Our staff's photo take-down (Club Website Stage 3, 3E): the last rare door, only for a club with a photo on its site
  // now or a request still open. The door's own yes/no (`?probe=1`; the full list is read only when its window opens); it is
  // no while photos are off.
  const photoDoor = useDoorProbe(org.id, 'photos', can.support, props.doorVersion);
  // Its sibling for an Instagram post a club shows on a news post (Stage 4 add-on, call 9): a club with a news post showing one
  // behind a tap, or a request still open (the same version counter asks all three doors again after any window).
  const instagramDoor = useDoorProbe(org.id, 'instagram', can.support, props.doorVersion);
  // And for a News post's words or a trophy (Stage 8 follow-ups, Phase D; T17): a club with any News post or trophy, or a
  // request still open (held items stay listed until our staff lift the hold).
  const siteItemDoor = useDoorProbe(org.id, 'site-items', can.support, props.doorVersion);
  // Only a portal staff gave free time; any other portal (paying, comped) keeps Stage 4's list, door-less.
  const pft = props.portalFreeTime?.freeTime ? props.portalFreeTime : null;
  // Running free time only: ended free time stays in the Story, not here. Soonest end first.
  const running = props.overrides.filter(o => o.running).sort((a, b) => (a.lastDay ?? '9999').localeCompare(b.lastDay ?? '9999'));
  const giver = can.billing && props.freeTime;
  const block = props.freeTime?.block ?? null;
  // A cancel already waiting has its own doors on the record's callout (Keep, End now); none is offered on a failed read.
  const canCancel = can.billing && org.status !== 'canceled' && (org.planId !== 'tournament' || !!org.stripeSubscriptionId)
    && !props.ending && !props.endingReadFailed;
  return (
    <div className={kit.page}>
      <section className={kit.section}>
        <h2 className={kit.sectionTitle}>Plan and limits</h2>
        <div className={`${kit.card} ${kit.cardPad}`}>
          <div className={styles.facts}>
            <div className={styles.fact}><span className={kit.bandLabel}>Plan</span><span className={styles.factValue}>{org.planLabel}</span></div>
            <div className={styles.fact}><span className={kit.bandLabel}>Tournament limit</span><span className={styles.factValue}>{limitText(org.tournamentLimit)}</span></div>
            {org.isClubBand && (
              <div className={styles.fact}><span className={kit.bandLabel}>Team limit</span>
                <span className={styles.factValue}>{limitText(org.teamLimit)}{org.storedTeamLimit && org.storedTeamLimit > 0 ? ' (set for this club)' : ''}</span></div>
            )}
          </div>
        </div>
      </section>

      <section className={kit.section}>
        <h2 className={kit.sectionTitle}>Sections</h2>
        <div className={`${kit.card} ${kit.cardPad}`}>
          <div className={styles.facts}>
            {CLUB_SECTIONS.map(s => {
              const inPlan = org.planSections.includes(s.key);
              const on = inPlan || org.enabledAddons.includes(s.key);
              return (
                <div key={s.key} className={styles.fact}>
                  <span className={kit.bandLabel}>{s.label}</span>
                  <span className={styles.factValue}>{inPlan ? 'In the plan' : on ? 'On' : 'Off'}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {pft ? <PortalFreeTimeSection pft={pft} overrides={props.overrides} can={can} onPortal={props.onPortal} /> : (
      <section className={kit.section} id="free-time">
        <div className={styles.blockHead}>
          <h2 className={kit.sectionTitle}>Free time</h2>
          {giver && !block && <button type="button" className="btn btn-secondary btn-sm" onClick={props.onGive}>Give free time</button>}
        </div>
        {giver && block && <BlockLine block={block} />}
        <div className={`${kit.card} ${kit.cardPad}`}>
          {running.length === 0 && <p className={kit.caption}>No free time running.</p>}
          <div className={styles.list}>
            {running.map(o => {
              const left = o.lastDay ? daysLeft(o.lastDay) : null;
              const leftText = left == null ? null : left === 0 ? 'last day' : `${left} day${left === 1 ? '' : 's'} left`;
              const isStaff = o.type !== 'comp_period';
              return (
                <div key={o.id} className={styles.listRow}>
                  <span className={styles.listMain}>
                    <strong>{freeTimeTitle(o)}</strong>
                    <span className={styles.listSub}>
                      {o.type === 'comp_period'
                        ? <>{o.lastDay ? `Until ${formatShortDay(o.lastDay)}` : 'No end date'} · {o.reason ?? 'No reason kept'}</>
                        : <>
                          {o.lastDay ? freeThroughShort(o.lastDay) : 'No end date'}
                          {leftText && <> · <span className={left != null && left < 14 ? styles.soon : undefined}>{leftText}</span></>}
                          <> · {o.reason ?? 'No reason kept'} · by {o.createdBy ?? 'staff'}</>
                        </>}
                    </span>
                  </span>
                  {giver && !block && isStaff && (
                    <span className={styles.rowDoors}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => props.onChangeEnd(o)}>Change the end date</button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => props.onEndNow(o)}>End it now</button>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          {running.some(o => o.type !== 'comp_period') && (
            <p className={kit.caption}>“End it now” here and “Put it back” in the Story both open the same window. Ended free time stays in the Story, not here.</p>
          )}
        </div>
      </section>
      )}

      <section className={kit.section}>
        <h2 className={kit.sectionTitle}>Own web address</h2>
        <div className={`${kit.card} ${kit.cardPad}`}>
          {props.ownAddress ? (
            <div className={styles.factLine}>
              <code className={kit.code}>{props.ownAddress.address}</code>
              <span className={kit.chip}>{humanize(props.ownAddress.status)}</span>
              {can.support && <button type="button" className={`${kit.door} ${kit.doorSm}`} onClick={props.onRelease}>Release this address</button>}
            </div>
          ) : <p className={kit.caption}>This club has not connected its own web address.</p>}
        </div>
      </section>

      {/* Two groups, because they are two kinds of act (owner 2026-12-09, from a screenshot: "this looks like 1 run on red
          sentence"): hiding one piece of the club's public site (every one can be put back, so plain words) and ending the
          account (red: the one place red is used). Each row opens its window, as before; a group with no row is not drawn. */}
      {!props.portalReadFailed && (photoDoor || instagramDoor || siteItemDoor) && (
        <section className={kit.section}>
          <h2 className={kit.sectionTitle}>On the club’s public site</h2>
          <p className={styles.sectionCaption}>A row appears only when the club has something of that kind to take off.</p>
          <div className={kit.card}>
            {photoDoor && <DoorRow title="Photos" caption="Take a photo off the club’s site, or put one back." onClick={props.onPhotos} />}
            {instagramDoor && <DoorRow title="Instagram posts" caption="Switch off an Instagram post on the club’s site, or switch it back on." onClick={props.onInstagram} />}
            {siteItemDoor && <DoorRow title="News posts and trophies" caption="Take a News post or trophy off the club’s site, or put it back." onClick={props.onSiteItems} />}
          </div>
        </section>
      )}

      {!props.portalReadFailed && (canCancel || can.delete) && (
        <section className={kit.section}>
          <h2 className={kit.sectionTitle}>Ending the account</h2>
          <div className={kit.card}>
            {canCancel && <DoorRow danger title="Cancel the subscription" caption="Ends the club’s paid plan. The next window says exactly when." onClick={props.onCancel} />}
            {can.delete && <DoorRow danger title="Delete the club" caption="Suspends the club now. This cannot be put back." onClick={props.onDelete} />}
          </div>
        </section>
      )}
    </div>
  );
}

// ── People & tournaments: members (each opening the person record), tournaments, teams brought in ────────────────────
function PeopleTab(props: ClubRecordProps & { onMakeOwner: (m: ClubRecordProps['members'][number]) => void }) {
  const { can } = props;
  return (
    <div className={kit.page}>
      <section className={kit.section}>
        <h2 className={kit.sectionTitle}>Members</h2>
        <div className={kit.card}>
          <div className={kit.tableWrap}>
            <table className={kit.comfortable}>
              <thead><tr><th>Person</th><th>Role</th><th>Status</th><th>Last signed in</th><th aria-label="Make owner" /></tr></thead>
              <tbody>
                {props.members.length === 0 && <tr><td colSpan={5} className={kit.empty}>Nobody belongs to this club.</td></tr>}
                {props.members.map(m => (
                  <LinkRow key={m.userId} href={`/platform-admin/customer-users/${m.userId}`}>
                    <td>
                      <Link href={`/platform-admin/customer-users/${m.userId}`} className={kit.nameLink}>{m.name ?? m.email}</Link>
                      {m.name && <span className={kit.sub}>{m.email}</span>}
                    </td>
                    <td>{roleLabel(m.role)}</td>
                    <td>{humanize(m.status)}</td>
                    <td className={kit.nowrap}>{m.lastSignInAt ? consoleDate(m.lastSignInAt) : <span className={kit.muted}>Never</span>}</td>
                    <td className={kit.num}>
                      {can.support && m.role !== 'owner' && m.status === 'active' && (
                        <button type="button" className={`${kit.door} ${kit.doorSm}`} onClick={() => props.onMakeOwner(m)}>Make owner</button>
                      )}
                    </td>
                  </LinkRow>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className={kit.section}>
        <h2 className={kit.sectionTitle}>Tournaments</h2>
        <div className={kit.card}>
          <div className={kit.tableWrap}>
            <table className={kit.comfortable}>
              <thead><tr><th>Name</th><th>State</th><th>Dates</th></tr></thead>
              <tbody>
                {props.tournaments.length === 0 && <tr><td colSpan={3} className={kit.empty}>No tournaments that are not archived.</td></tr>}
                {props.tournaments.map(t => (
                  <tr key={t.id}>
                    <td>{t.name}</td>
                    <td>{humanize(t.status)}</td>
                    <td className={kit.nowrap}>{t.startDate ? `${consoleDate(t.startDate)}${t.endDate && t.endDate !== t.startDate ? ` – ${consoleDate(t.endDate)}` : ''}` : <span className={kit.muted}>No dates</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {props.teamMoves.length > 0 && (
        <section className={kit.section}>
          <h2 className={kit.sectionTitle}>Teams brought in</h2>
          <div className={`${kit.card} ${kit.cardPad}`}>
            <div className={styles.list}>
              {props.teamMoves.map(t => (
                <div key={t.id} className={styles.listRow}>
                  <span className={styles.listMain}>{t.teamName}
                    <span className={styles.listSub}>
                      {t.state === 'moved' ? 'Moved into this club, with its staff and every team record.'
                        : t.state === 'waiting_on_coach' ? 'Requested by this club — waiting on the coach.'
                        : 'Requested by the coach — waiting on this club.'} · {consoleDate(t.at)}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

// ── Add a note ───────────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * A Coaches Portal's free time on its Access list (Stage 4b, drawing B): the running grant with Change the end date and
 * End it now (the portal's own windows, which move the team's entitlement with the grant), and Give free time at the
 * head only for a later give (Super admin) or, while one runs, the line that points at its entry. A role without the
 * power reads the row with no doors (R6).
 */
function PortalFreeTimeSection({ pft, overrides, can, onPortal }: {
  pft: PortalRecordFreeTime; overrides: ClubRecordProps['overrides']; can: ClubRecordProps['can'];
  onPortal: (kind: 'portalGive' | 'portalChange' | 'portalEnd') => void;
}) {
  const running = pft.running;
  const grant = running ? overrides.find(o => o.id === running.id) : undefined;
  const left = running?.lastDay ? daysLeft(running.lastDay) : null;
  return (
    <section className={kit.section} id="free-time">
      <div className={styles.blockHead}>
        <h2 className={kit.sectionTitle}>Free time</h2>
        {can.portalFreeTime && pft.give && <button type="button" className="btn btn-secondary btn-sm" onClick={() => onPortal('portalGive')}>Give free time</button>}
      </div>
      {can.portalFreeTime && pft.giveLine && <PortalBlockLine block={pft.giveLine} />}
      <div className={`${kit.card} ${kit.cardPad}`}>
        {!running && <p className={kit.caption}>No free time running.</p>}
        {running && (
          <div className={styles.list}>
            <div className={styles.listRow}>
              <span className={styles.listMain}>
                <strong>Premium Coaches Portal · given by staff</strong>
                <span className={styles.listSub}>
                  {running.lastDay ? freeThroughShort(running.lastDay) : 'No end date'}
                  {left != null && <> · <span className={left < 14 ? styles.soon : undefined}>{leftWords(left)}</span></>}
{' · '}{grant?.reason ?? 'No reason kept'} · by {grant?.createdBy ?? 'staff'}
                </span>
              </span>
              {can.portalFreeTime && pft.changeBounds && (
                <span className={styles.rowDoors}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => onPortal('portalChange')}>Change the end date</button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => onPortal('portalEnd')}>End it now</button>
                </span>
              )}
            </div>
          </div>
        )}
        {running && <p className={kit.caption}>“End it now” here and “Put it back” in the Story both open the same window. Ended free time stays in the Story, not here.</p>}
      </div>
    </section>
  );
}

/** A Put it back that ends free time now opens as End it now (one window for one act). */
const endsNow = (kind: string) => kind === 'override' || kind === 'portal_end_now';
/** "9 days left", "1 day left", "last day". */
const leftWords = (n: number) => (n === 0 ? 'last day' : `${n} day${n === 1 ? '' : 's'} left`);

function NoteWindow({ orgId, orgName, onDone, onClose }: { orgId: string; orgName: string; onDone: () => void; onClose: () => void }) {
  const [body, setBody] = useState('');
  return (
    <RecordWindow
      title={`Add a note to ${orgName}`}
      sentence="Staff see it on the Story. The club never does."
      askWhy={false}
      confirmBlocked={!body.trim()}
      footNote="The note is its own why."
      confirmLabel="Add the note"
      onConfirm={async () => {
        const { ok, data } = await sendJson(`/api/platform-admin/orgs/${orgId}/notes`, 'POST', { body });
        if (!ok) return errorOf(data, 'The note could not be added.');
        onDone();
        return null;
      }}
      onClose={onClose}
    >
      <label className={kit.fieldGroup}>
        <span className={kit.label}>Note<span className={kit.req} aria-hidden>*</span></span>
        <textarea className={kit.textarea} value={body} onChange={e => setBody(e.target.value)} maxLength={4000} required aria-required />
      </label>
    </RecordWindow>
  );
}

type CancelPreflight = {
  activeTournamentCount?: number; retentionDays?: number; shutsDown?: string[]; onlinePayments?: EndingSection | null;
  /** A real Stripe subscription: the cancel waits for its renewal date. False: no paid period, it ends at the click. */
  waitsForRenewal?: boolean; renewsOn?: string | null;
  /** The route's own read of the record's status: past due (Stage 3 F2) means the date is not a promise. */
  subscriptionStatus?: string | null;
  /** On-sale pages S4 Part 3: whole-plan free time covers the period end (Cancel) or today (End now), so the ending sends the
   *  club back to free {plan} instead of suspending it. `stops`: what only the paid plan carried. */
  fallBackAtEnd?: FallBackRead | null; fallBackNow?: FallBackRead | null;
};
type FallBackRead = { planLabel: string; lastDay: string | null; stops: string[] };

/** "Its free time is still running, so it goes back to free Tournament Plus through Sep 30, 2027 instead: …" */
function fallBackLine(f: FallBackRead) {
  return <>Its free time is still running, so it goes back to free {f.planLabel}{f.lastDay ? <> through {formatShortDay(f.lastDay)}</> : null} instead: nothing is suspended or archived, and its site stays as it is.</>;
}

/** The cancel window's read; a refusal (free time, already cancelled) is the window's sentence and holds the confirm. */
function useCancelPreflight(orgId: string) {
  const [pre, setPre] = useState<CancelPreflight | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    void sendJson(`/api/platform-admin/orgs/${orgId}/cancel-subscription`, 'GET').then(({ ok, data }) => {
      if (ok) setPre(data as CancelPreflight); else setFailed(errorOf(data, 'The subscription could not be read.'));
    });
  }, [orgId]);
  return { pre, failed };
}

/** "Its 3 tournaments are archived and kept for 90 days." — said only when there are some. */
function archivedLine(pre: CancelPreflight | null) {
  return pre?.activeTournamentCount
    ? <> Its {pre.activeTournamentCount} tournament{pre.activeTournamentCount === 1 ? ' is' : 's are'} archived and kept for {pre.retentionDays} days.</>
    : null;
}

// ── Cancel the subscription: plans end at the renewal date (owner 2026-10-31). A paying Stripe subscription waits for its
// date and can be kept until then, by the owner or by us; with no paid period it ends at the click, as before. The quiet
// red link leads to End now — never the default, never beside Cancel (Stage 0 ruling 5). ─────────────────────────────────
function CancelWindow({ orgId, orgName, onEndNow, onDone, onClose }: {
  orgId: string; orgName: string; onEndNow: () => void; onDone: (message: string | null) => void; onClose: () => void;
}) {
  const { pre, failed } = useCancelPreflight(orgId);
  const [notify, setNotify] = useState(false);
  const endsOn = pre?.waitsForRenewal ? pre.renewsOn ?? null : null;
  // A subscription that waits for a date we don't hold can't be promised one, nor said to end now.
  const dateMissing = !!pre?.waitsForRenewal && !endsOn;
  // S4 Part 3: a fall-back stops only what the paid plan alone carried.
  const stopping = (endsOn ? pre?.fallBackAtEnd : pre?.fallBackNow)?.stops ?? pre?.shutsDown;
  const stops = stopping && stopping.length > 0 && (
    <div className={kit.fieldGroup}>
      <span className={kit.label}>{endsOn ? `What stops on ${consoleDay(endsOn)}` : 'What stops'}</span>
      <ul className={kit.caption}>{stopping.map(s => <li key={s}>{s}</li>)}</ul>
    </div>
  );
  return (
    <RecordWindow
      title={`Cancel the subscription for ${orgName}`}
      sentence={failed ? <>{failed}</> : !pre ? <>Reading the subscription…</>
        : dateMissing ? <>Stripe bills {orgName}, but its renewal date isn’t on our record, so this cancel can’t say when it would end. Check the Money tab.</>
        : endsOn ? <>
          {/* Stage 3 F2: a past-due club has not paid for the period, and Stripe's retries can end it before the date. */}
          {pre.subscriptionStatus === 'past_due'
            ? <>{possessive(orgName)} last payment failed. If Stripe collects it, the plan ends on {consoleDate(endsOn)}; if Stripe’s retries fail first, it ends sooner, on the day Stripe stops trying. Until then everything stays open.</>
            : <>Stripe stops charging {orgName} after {consoleDate(endsOn)}, the end of the period it paid for. Until then everything stays open.</>}
          {pre.fallBackAtEnd ? <> {fallBackLine(pre.fallBackAtEnd)}</>
            : pre.activeTournamentCount ? <> On that day its {pre.activeTournamentCount} tournament{pre.activeTournamentCount === 1 ? ' is' : 's are'} archived and kept for {pre.retentionDays} days.</> : null}
          {' '}The owner can keep the plan until then, and so can you.
        </> : <>
          {possessive(orgName)} subscription ends here: there is no paid period to wait for. <strong>This cannot be put back</strong>: the owner would have to buy again.
          {pre.fallBackNow ? <> {fallBackLine(pre.fallBackNow)}</> : archivedLine(pre)}
        </>}
      whyPlaceholder="Why are you cancelling?"
      footNote={endsOn ? `Reaches Stripe. Can be kept until ${consoleDay(endsOn)}.` : 'Never offered as Put it back.'}
      cancelLabel="Keep it"
      confirmLabel={endsOn ? 'Cancel at the period end' : 'Cancel the subscription'}
      danger
      confirmBlocked={!pre || !!failed || dateMissing}
      onConfirm={async reason => {
        const { ok, data } = await sendJson(`/api/platform-admin/orgs/${orgId}/cancel-subscription`, 'POST', { reason, notifyOwner: notify });
        if (!ok) return errorOf(data, 'The subscription could not be cancelled.');
        onDone(data.outcome === 'scheduled'
          ? data.recorded === false ? 'Scheduled in Stripe. Our record of it is still catching up: reload in a minute.' : null
          : typeof data.stripeWarning === 'string' ? `Cancelled here. Stripe needs it cancelled by hand: ${data.stripeWarning}` : null);
        return null;
      }}
      onClose={onClose}
    >
      {stops}
      {/* 12d-2 (words §4.3, ask 11): the same count the owner reads, in the console's words — "now" for a cancel that ends
          now, dated for one that waits (Plans end at the renewal date, Part C). */}
      {pre?.onlinePayments && <p className={kit.caption}>{LEAVING_WORDS.operator(pre.onlinePayments.outstanding, endsOn ? `on ${consoleDate(endsOn)}` : 'now')}</p>}
      <label className={kit.check}>
        <input type="checkbox" checked={notify} onChange={e => setNotify(e.target.checked)} />
        {endsOn
          ? <>Email the owner that the plan ends on {consoleDate(endsOn)} (this reaches an inbox and cannot be taken back)</>
          : <>Email the owner that it is cancelled (this reaches an inbox and cannot be taken back)</>}
      </label>
      {/* Also when the renewal date can't be read: that blocks Cancel, never the immediate door (/review 2026-11-02). */}
      {(endsOn || dateMissing) && (
        <p className={kit.caption}>
          Fraud, abuse or a chargeback? <button type="button" className={styles.redDoor} onClick={onEndNow}>End it today instead…</button>
        </p>
      )}
    </RecordWindow>
  );
}

// ── End now: today's immediate cancel, kept exactly, behind its own red window (platform admin only; abuse, fraud, a
// chargeback). With a cancel already waiting it finishes that one — the server promotes the waiting row, never a second. ──
function EndPlanNowWindow({ orgId, orgName, hasStripe, ending, onDone, onClose }: {
  orgId: string; orgName: string; hasStripe: boolean; ending: ClubRecordProps['ending'];
  onDone: (message: string | null) => void; onClose: () => void;
}) {
  const { pre, failed } = useCancelPreflight(orgId);
  const [notify, setNotify] = useState(false);
  const paidThrough = ending?.endsAt ?? (pre?.waitsForRenewal ? pre.renewsOn ?? null : null);
  const daysLost = wholeDaysUntil(paidThrough);
  return (
    <RecordWindow
      title={`End the plan for ${orgName} today`}
      sentence={failed ? <>{failed}</> : <>
        This ends the plan today{daysLost > 0 ? <>, {daysLost} day{daysLost === 1 ? '' : 's'} before the period it paid for is over</> : null}. Ending it refunds nothing by itself: fraud, abuse and disputed charges get no refund. If the club did nothing wrong, refund the unused part afterwards with Refund this charge on its Money tab, never from Stripe’s own dashboard, so a credit note is issued.
        {' '}{pre?.fallBackNow
          // S4 Part 3: free time catches End now too. To close a club for fraud or abuse, its free time is ended first.
          ? <>{fallBackLine(pre.fallBackNow)} To close it, end its free time first.</>
          : <>{orgName} is suspended now.{archivedLine(pre)}</>} <strong>This cannot be put back</strong>: the owner would have to buy again.
      </>}
      whyPlaceholder="Fraud, abuse, a chargeback…"
      footNote={`Ends immediately. Refunds nothing by itself; a refund when it is not the club’s doing goes through its Money tab. This cannot be put back.${hasStripe ? ' Reaches Stripe.' : ''}`}
      cancelLabel="Keep it"
      confirmLabel="End the plan now"
      danger
      confirmBlocked={!pre || !!failed}
      onConfirm={async reason => {
        const { ok, data } = await sendJson(`/api/platform-admin/orgs/${orgId}/cancel-subscription`, 'POST', { reason, notifyOwner: notify, endNow: true });
        if (!ok) return errorOf(data, 'The plan could not be ended.');
        onDone(typeof data.stripeWarning === 'string' ? `Ended here. Stripe needs it cancelled by hand: ${data.stripeWarning}` : null);
        return null;
      }}
      onClose={onClose}
    >
      {ending && <p className={kit.caption}>{ending.movesTo
        ? <>It was set to move to {ending.movesTo} on {consoleDate(ending.endsAt)}. Ending it now replaces that move.</>
        : <>It was already set to end on {consoleDate(ending.endsAt)}. This finishes it today instead.</>}</p>}
      {(pre?.fallBackNow?.stops ?? pre?.shutsDown ?? []).length > 0 && (
        <div className={kit.fieldGroup}>
          <span className={kit.label}>What stops now</span>
          <ul className={kit.caption}>{(pre?.fallBackNow?.stops ?? pre?.shutsDown ?? []).map(s => <li key={s}>{s}</li>)}</ul>
        </div>
      )}
      {pre?.onlinePayments && <p className={kit.caption}>{LEAVING_WORDS.operator(pre.onlinePayments.outstanding, 'now')}</p>}
      <label className={kit.check}>
        <input type="checkbox" checked={notify} onChange={e => setNotify(e.target.checked)} />
        Email the owner that the plan has ended (this reaches an inbox and cannot be taken back)
      </label>
    </RecordWindow>
  );
}

// ── Keep the plan: the operator's Keep {Plan}, undoing a waiting cancel on the owner's behalf (a typed Why, like every
// console record window). Stripe renews it on its date; a cheaper move the cancel set aside comes back (G1). ─────────────
// ── Close a deletion request (Settings in both workspaces Session 1, gate 2): answered or withdrawn, with the staff reason. ─
function CloseDeletionRequestWindow({ orgId, request, status, onDone, onClose }: {
  orgId: string; request: StaffDeletionRequest; status: 'answered' | 'withdrawn';
  onDone: (message: RecordNotice | null) => void; onClose: () => void;
}) {
  const answered = status === 'answered';
  return (
    <RecordWindow
      title={answered ? 'Mark the deletion request answered?' : 'Mark the deletion request withdrawn?'}
      sentence={answered
        ? <>Use this once we have replied to {request.requesterEmail}. The owner’s “Request sent” line goes, and they can send a new request.</>
        : <>Use this when the owner told us they no longer want the organization deleted. The owner’s “Request sent” line goes.</>}
      whyPlaceholder={answered ? 'What did we reply?' : 'What did the owner tell us?'}
      footNote="Writes a staff log entry. Sends nothing."
      cancelLabel="Not now"
      confirmLabel={answered ? 'Mark answered' : 'Mark withdrawn'}
      onConfirm={async reason => {
        const { ok, data } = await sendJson(`/api/platform-admin/orgs/${orgId}/deletion-request`, 'PATCH', { requestId: request.id, status, reason });
        if (!ok) return errorOf(data, 'The request could not be closed.');
        onDone(typeof data.notice === 'string' ? data.notice : null);
        return null;
      }}
      onClose={onClose}
    />
  );
}

function KeepPlanWindow({ orgId, orgName, planLabel, ending, onDone, onClose }: {
  orgId: string; orgName: string; planLabel: string; ending: NonNullable<ClubRecordProps['ending']>;
  onDone: (message: RecordNotice | null) => void; onClose: () => void;
}) {
  const [notify, setNotify] = useState(false);
  return (
    <RecordWindow
      title={`Keep ${planLabel} for ${orgName}`}
      sentence={ending.heldMovePlanLabel
        ? <>{orgName} stays on {planLabel} until {consoleDate(ending.endsAt)}. Then it renews as <strong>{ending.heldMovePlanLabel}</strong>, the move the owner chose.</>
        : <>{orgName} stays on {planLabel} and renews on {consoleDate(ending.endsAt)}. Stripe charges it again then. Nothing else changes.</>}
      whyPlaceholder="Why are you keeping the plan?"
      footNote="Reaches Stripe. Writes a new entry in the Story."
      cancelLabel="Not now"
      confirmLabel={ending.heldMovePlanLabel ? `Keep and renew as ${ending.heldMovePlanLabel}` : `Keep ${planLabel}`}
      onConfirm={async reason => {
        const { ok, data } = await sendJson(`/api/platform-admin/orgs/${orgId}/cancel-subscription`, 'DELETE', { reason, notifyOwner: notify });
        if (!ok) return errorOf(data, 'The plan could not be kept.');
        onDone(typeof data.notice === 'string' ? data.notice : null);
        return null;
      }}
      onClose={onClose}
    >
      {/* Part C (G6 b): off by default, like Cancel's — "Your plan will renew" reaches the owner only when ticked. */}
      <label className={kit.check}>
        <input type="checkbox" checked={notify} onChange={e => setNotify(e.target.checked)} />
        Email the owner that the plan renews on {consoleDate(ending.endsAt)} (this reaches an inbox and cannot be taken back)
      </label>
    </RecordWindow>
  );
}

// ── Finish this ending now (Part C, G3; Stage 0 Tab 6): an ending past its date that Stripe never confirmed. It reads Stripe
// first and does only what Stripe says — ended: the same ending its missed message would have run, the data clock from the
// day it should have ended; still live: the account is untouched and our record agrees with Stripe (owner 2026-11-02). A typed Why, like every record window — so 520px, the house width
// for a form (owner ruling 2026-11-02, d; the drawing's 416 is a question's). ─────────────────────────────────────────────
function FinishEndingWindow({ orgId, orgName, ending, tournamentCount: count, onDone, onClose }: {
  orgId: string; orgName: string; ending: NonNullable<ClubRecordProps['ending']>; tournamentCount: number;
  onDone: (message: RecordNotice | null) => void; onClose: () => void;
}) {
  return (
    <RecordWindow
      title="Finish this ending now?"
      sentence={<>
        <p>We read Stripe first.</p>
        {/* Stage 2: Finish over a waiting move runs the move on its date, never a suspension. */}
        {ending.movesTo ? <p>
          If Stripe has ended the subscription, {orgName} moves to {ending.movesTo} the way it would have on {consoleDate(ending.endsAt)}. It is not suspended.
          {' '}The tournaments it did not keep are archived and kept until {consoleDate(ending.retentionUntil)}.
        </p> : <p>
          If Stripe has ended the subscription, {orgName} is suspended the way it would have been on {consoleDate(ending.endsAt)}.
          {count > 0
            ? <> Its {count} tournament{count === 1 ? ' is' : 's are'} archived and kept until {consoleDate(ending.retentionUntil)}</>
            : <> Its data is kept until {consoleDate(ending.retentionUntil)}</>}
          {ending.notifyOwner ? <>, and the owner gets the “ended” email.</> : '.'}
        </p>}
        <p>If Stripe says the subscription is still live, the account is not touched, and our record is corrected to match Stripe.</p>
      </>}
      whyPlaceholder=""
      footNote="Reads Stripe before it changes anything."
      cancelLabel="Not now"
      confirmLabel="Read Stripe and finish"
      danger
      onConfirm={async reason => {
        const { ok, data } = await sendJson(`/api/platform-admin/orgs/${orgId}/finish-ending`, 'POST', { reason });
        if (!ok) return errorOf(data, 'The ending could not be finished.');
        onDone(data.notice as RecordNotice);
        return null;
      }}
      onClose={onClose}
    />
  );
}

// ── Delete the club (super admin; red; the web name typed to confirm) ────────────────────────────────────────────────
function DeleteWindow({ orgId, orgName, orgSlug, hasStripeCustomer, onDone, onClose }: {
  orgId: string; orgName: string; orgSlug: string; hasStripeCustomer: boolean; onDone: () => void; onClose: () => void;
}) {
  const [pre, setPre] = useState<{ hasActiveSubscription?: boolean; memberCount?: number; tournamentCount?: number; coachesLinkCount?: number; retentionRecordCount?: number; paymentsInFlight?: string | null; fileCount?: number | null } | null>(null);
  const [typed, setTyped] = useState('');
  const [notify, setNotify] = useState(false);
  const [dropStripe, setDropStripe] = useState(false);
  const [answer, setAnswer] = useState<RecordWindowAnswer | null>(null);
  useEffect(() => {
    void sendJson(`/api/platform-admin/orgs/${orgId}/delete`, 'GET').then(({ ok, data }) => { if (ok) setPre(data); });
  }, [orgId]);
  // 12d-2 (owner ruling 2): money in flight (an open dispute, a clearing debit) waits too.
  const inFlight = pre?.paymentsInFlight ?? null;
  const blocked = !!pre?.hasActiveSubscription || !!inFlight;
  // Board Ready Stage 0a: the files the club uploaded go with it, and the window counts them (null = could not be counted).
  const files = !pre || pre.fileCount === 0 ? '' : typeof pre.fileCount === 'number'
    ? `, ${pre.fileCount} stored file${pre.fileCount === 1 ? '' : 's'}`
    : ', its stored files (they could not be counted just now)';
  return (
    <RecordWindow
      title={`Delete ${orgName}`}
      sentence={pre?.hasActiveSubscription
        ? <>{orgName} still has a running subscription. <strong>Cancel the subscription first</strong>, then delete the club.</>
        : inFlight ? <>{inFlight}</>
        : <>{orgName} and everything in it — {pre?.memberCount ?? 0} member{pre?.memberCount === 1 ? '' : 's'}, {pre?.tournamentCount ?? 0} tournament{pre?.tournamentCount === 1 ? '' : 's'}
          {pre?.coachesLinkCount ? `, ${pre.coachesLinkCount} coaches portal link${pre.coachesLinkCount === 1 ? '' : 's'}` : ''}{files} — are removed. <strong>This cannot be taken back.</strong></>}
      answer={answer}
      footNote="Invoice history stays in Stripe."
      cancelLabel="Keep it"
      confirmLabel="Delete the club"
      danger
      confirmBlocked={blocked || typed.trim().toLowerCase() !== orgSlug}
      onConfirm={async reason => {
        const { ok, data } = await sendJson(`/api/platform-admin/orgs/${orgId}/delete`, 'DELETE', { reason, confirmSlug: typed.trim().toLowerCase(), notifyOwner: notify, deleteStripeCustomer: dropStripe });
        if (!ok) return errorOf(data, 'The club could not be deleted.');
        setAnswer(deletedAnswer(orgName, data));
        return null;
      }}
      // Once the club is gone there is no record to go back to: closing the answer goes to the club list.
      onClose={answer ? onDone : onClose}
    >
      <label className={kit.fieldGroup}>
        <span className={kit.label}>Type <code className={kit.code}>{orgSlug}</code> to confirm<span className={kit.req} aria-hidden>*</span></span>
        <input className={`${kit.field} ${kit.code}`} value={typed} onChange={e => setTyped(e.target.value)} autoComplete="off" disabled={blocked} />
      </label>
      <label className={kit.check}>
        <input type="checkbox" checked={notify} onChange={e => setNotify(e.target.checked)} disabled={blocked} />
        Email the owner that the account is closed (this reaches an inbox and cannot be taken back)
      </label>
      {hasStripeCustomer && (
        <label className={kit.check}>
          <input type="checkbox" checked={dropStripe} onChange={e => setDropStripe(e.target.checked)} disabled={blocked} />
          Also delete the Stripe customer (only when the customer asked to be forgotten)
        </label>
      )}
    </RecordWindow>
  );
}

/** What each store holds, in staff words, for a removal that failed. */
const FILE_STORE_WORDS: Record<string, string> = {
  'org-logos': 'logos',
  'org-assets': 'the public site’s banner',
  resources: 'rules files',
  'org-permit-documents': 'permit documents',
  'rep-team-documents': 'player and team documents',
  'tournament-registration-files': 'registration files',
  'club-people-files': 'documents kept for the people who help the club',
};

/**
 * The delete's answer (Board Ready Stage 0a): the club is gone, how many stored files went with it, and plainly which could
 * not be removed (the change log holds them under the club's id, for a retry). The Stripe customer's failure shows here too:
 * before, the window closed on success and that warning was never seen.
 */
function deletedAnswer(orgName: string, data: unknown): RecordWindowAnswer {
  const d = (data ?? {}) as { filesRemoved?: number; filesFailed?: { bucket: string; keyOrPrefix: string; message: string }[]; stripeCustomerWarning?: string | null };
  const removed = typeof d.filesRemoved === 'number' ? d.filesRemoved : 0;
  const failed = Array.isArray(d.filesFailed) ? d.filesFailed : [];
  return {
    title: `${orgName} is deleted`,
    body: (
      <>
        <div className={styles.sentence}>
          {orgName} is deleted{removed > 0 ? <>, and {removed} stored file{removed === 1 ? ' was' : 's were'} removed with it</> : ''}.
        </div>
        {failed.length > 0 && (
          <div className={`${kit.callout} ${kit.calloutBad}`} role="alert">
            <span>
              <strong>Some stored files could not be removed.</strong> The change log names this club’s id with them, so
              they can be removed later:
              <ul>
                {failed.slice(0, 10).map((f, i) => (
                  <li key={i}>{FILE_STORE_WORDS[f.bucket] ?? 'stored files'}: {f.message}</li>
                ))}
                {failed.length > 10 && <li>and {failed.length - 10} more</li>}
              </ul>
            </span>
          </div>
        )}
        {d.stripeCustomerWarning && (
          <div className={`${kit.callout} ${kit.calloutBad}`} role="alert">
            <span><strong>The Stripe customer was not deleted.</strong> {d.stripeCustomerWarning}</span>
          </div>
        )}
      </>
    ),
    closeLabel: 'Back to clubs',
  };
}

/**
 * Make owner (the People tab). It asks the route first what will happen (Close my account S3-8, drawing tab 6): a club is
 * transferred as it always was (every owner becomes an admin); a coach team is handed over, so the window says what happens to
 * the old owners and to the plan, or why this person can't be its owner (then Close alone, no Why).
 */
function MakeOwnerWindow({ orgId, orgName, member, onConfirm, onClose }: {
  orgId: string; orgName: string; member: { userId: string; email: string };
  onConfirm: (reason: string) => Promise<string | null>; onClose: () => void;
}) {
  type Preview = { status: 'loading' } | { status: 'club' } | { status: 'team'; sentence: string; plan: string } | { status: 'refused'; refusal: string } | { status: 'failed' };
  const [preview, setPreview] = useState<Preview>({ status: 'loading' });
  useEffect(() => {
    const abort = new AbortController();
    fetch(`/api/platform-admin/orgs/${orgId}/transfer-ownership?newOwnerUserId=${encodeURIComponent(member.userId)}`, { cache: 'no-store', signal: abort.signal })
      .then(async res => {
        const data = await res.json().catch(() => ({})) as { coachTeam?: boolean; refusal?: string | null; sentence?: string; plan?: string };
        if (abort.signal.aborted) return;
        if (!res.ok) setPreview({ status: 'failed' });
        else if (!data.coachTeam) setPreview({ status: 'club' });
        else if (data.refusal) setPreview({ status: 'refused', refusal: data.refusal });
        else setPreview({ status: 'team', sentence: data.sentence ?? '', plan: data.plan ?? '' });
      })
      .catch(() => { if (!abort.signal.aborted) setPreview({ status: 'failed' }); });
    return () => abort.abort();
  }, [orgId, member.userId]);

  const title = `Make ${member.email} the owner`;
  if (preview.status === 'refused') {
    return <RecordWindow title={title} sentence={null} confirmLabel="Make owner" onConfirm={onConfirm} onClose={onClose}
      answer={{ title, body: <p className={styles.refuseLine}>{preview.refusal}</p>, closeLabel: 'Close' }} />;
  }
  const sentence = preview.status === 'team'
    ? <>{preview.sentence}<br />{preview.plan}</>
    : preview.status === 'club'
      ? <><strong>{member.email}</strong> becomes the owner of {orgName}. Every current owner becomes an admin.</>
      : preview.status === 'failed' ? 'We couldn’t read what this change would do. Close this window and try again.' : 'Checking what this change does…';
  return (
    <RecordWindow
      title={title}
      sentence={sentence}
      confirmLabel="Make owner"
      confirmBlocked={preview.status === 'loading' || preview.status === 'failed'}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
