'use client';

/**
 * app/(consumer)/account/notifications/AccountNotificationsClient.tsx
 *
 * The universal notification-settings page (Notification Settings Phase 1, locked D1):
 * one card per workspace the signed-in person belongs to, each rendering the shared
 * PreferencesTable scoped to that context, plus a single user-global device panel.
 *
 * Every bell in the product deep-links here with ?focus=<key> so the reader lands on
 * the card they came from (admin bell → org card; coaches bell → coach card).
 */

import { useEffect, useMemo, useState } from 'react';
import { BellOff, ChevronRight } from 'lucide-react';
import { isStandalonePWA } from '@/lib/device';
import PushDeviceTester from '@/components/notifications/PushDeviceTester';
import PreferencesTable, { type PreferenceSection } from '@/components/notifications/PreferencesTable';
import PreferenceGroups, { type PreferenceGroup } from '@/components/notifications/PreferenceGroups';
import FanAlertsCard, { type FanCardData } from '@/components/notifications/FanAlertsCard';
import { useOrgPreferences } from '@/components/notifications/useOrgPreferences';
import { NOTIFICATION_SECTIONS, simpleGroupsFor } from '@/lib/notification-labels';
import { CHAT_PAUSED } from '@/lib/chat-pause';
import type { NotificationEventType } from '@/lib/types';
import PageNotice from '@/components/shared/PageNotice';
import styles from './AccountNotifications.module.css';

export type NotificationCard = {
  kind: 'organization' | 'coaches_premium';
  /** Stable deep-link target — 'org-<slug>' or 'coach-<slug>'. Bells pass this as ?focus=. */
  focusKey: string;
  orgSlug: string;
  orgName: string;
  role: string;
  badgeLabel: string;
  subtitle: string;
  /** Reserved module capabilities the org holds (org card only) — gates optional sections. */
  modules: string[];
  /** A coach card for a CLUB's team (not the coach's own standalone portal): its club holds the
   *  season doors, so the "Your club" row (the club's season notices) belongs on it. */
  clubTeam?: boolean;
  /** The coach holds a club team's money (head coach, or given money access): the club-money notices
   *  can reach them, so "Your club" lists them too (Club Tier Stage 3a, Ask 5c). */
  clubMoney?: boolean;
  /** The coach marks attendance on a team whose families can answer (Stage 4b, Part 8): the "Family answers" row shows. */
  familyAnswers?: boolean;
};

/** The club scheduler's notices to a club team's staff who see the schedule (Club Tier 11a) — "Your club" lists them:
 *  a schedule sent for review, a final one, and its changes. The bill it made is the money holder's alone (owner
 *  2026-11-14, Q-B): the send never tells staff without Money, so they are not offered a switch that can do nothing. */
const CLUB_SCHEDULE_EVENTS: NotificationEventType[] = [
  'club_schedule_review', 'club_schedule_final', 'club_schedule_changes', 'club_guardians_asked', 'club_payment_handed_off',
  // Coach trades (Club schedules Stage 4): to whoever can change the team's schedule.
  'club_schedule_trade_offered', 'club_schedule_trade_sent', 'club_schedule_trade_accepted', 'club_schedule_trade_declined',
  'club_schedule_trade_withdrawn', 'club_schedule_trade_ended',
  // Board Ready Stage 5 Part 5: a club event offered to the team (to its head coaches).
  'club_event_team_list', 'club_event_team_answer', 'club_event_team_moved', 'club_event_team_cancelled',
];
const CLUB_BILL_EVENTS: NotificationEventType[] = ['club_bill_arrived'];

/** The five notices a club sends a team's money people (Stage 3a) — "Your club" lists them. */
const CLUB_MONEY_EVENTS: NotificationEventType[] = [
  'club_money_received', 'club_money_undone', 'club_request_approved', 'club_request_declined', 'club_request_reversed',
];

/** A hand-back that asked for money back (Club Tier Stage 11d): the club's answer, and an ask that lapsed — to the same
 *  money people, so "Your club" lists them beside the five. */
const CLUB_HAND_BACK_EVENTS: NotificationEventType[] = ['club_hand_back_answered', 'club_hand_back_lapsed', 'club_hand_back_unasked'];

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '—';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function CardHeader({ card }: { card: NotificationCard }) {
  const badgeClass = card.kind === 'coaches_premium' ? styles.badgeCoach : styles.badgeOrg;
  return (
    <div className={styles.cardHeader}>
      <div className={`${styles.badge} ${badgeClass}`}>{initials(card.orgName)}</div>
      <div className={styles.cardHeaderText}>
        <div className={styles.cardName}>{card.orgName}</div>
        <div className={styles.cardKind}>{card.subtitle}</div>
      </div>
      {card.badgeLabel && <span className={styles.roleTag}>{card.badgeLabel}</span>}
    </div>
  );
}

/** Shared collapsible that holds the full per-event grid — the source of truth the
 *  Simple-view rollups summarize. Children stay mounted (native details), so the grid's
 *  save/push state survives collapsing. */
function CustomizeGrid({ sections, p }: { sections: PreferenceSection[]; p: ReturnType<typeof useOrgPreferences> }) {
  return (
    <details className={styles.customize}>
      <summary className={styles.customizeSummary}>
        <ChevronRight size={15} className={styles.customizeChev} aria-hidden />
        Customize individual notifications
      </summary>
      <div className={styles.customizeBody}>
        <PreferencesTable
          sections={sections}
          prefs={p.prefs}
          systemDefaultFor={p.systemDefaultFor}
          onToggle={p.handleToggle}
          loading={false}
          saving={p.saving}
          pushSupported={p.pushSupported}
          enablingPush={p.enablingPush}
        />
      </div>
    </details>
  );
}

function OrgCard({ card }: { card: NotificationCard }) {
  const sections: PreferenceSection[] = useMemo(
    () =>
      NOTIFICATION_SECTIONS
        .filter(s => (s.module === null || card.modules.includes(s.module)) && (!s.roles || s.roles.includes(card.role)))
        .map(s => ({ label: s.label, eventTypes: s.eventTypes })),
    [card.modules, card.role],
  );
  const eventTypes = useMemo(() => sections.flatMap(s => s.eventTypes), [sections]);
  const groups = useMemo<PreferenceGroup[]>(() => simpleGroupsFor(eventTypes), [eventTypes]);
  const hasChat = !CHAT_PAUSED && eventTypes.includes('chat_message');

  const p = useOrgPreferences({ orgSlug: card.orgSlug, role: card.role, eventTypes });

  return (
    <>
      <CardHeader card={card} />
      <div className={styles.cardBody}>
        {p.error && (
          <PageNotice notice={{ tone: 'bad', text: p.error }} inline />
        )}
        {p.loading ? (
          <PreferencesTable
            sections={sections} prefs={p.prefs} systemDefaultFor={p.systemDefaultFor}
            onToggle={p.handleToggle} loading saving={p.saving}
            pushSupported={p.pushSupported} enablingPush={p.enablingPush}
          />
        ) : (
          <>
            <PreferenceGroups
              groups={groups} prefs={p.prefs} systemDefaultFor={p.systemDefaultFor}
              onGroupToggle={p.handleGroupToggle} pushSupported={p.pushSupported} enablingPush={p.enablingPush}
            />
            {hasChat && (
              <p className={styles.chatPointer}>
                Chat notifications are managed in the <strong>Chat</strong> tab — and @mentions always reach you.
              </p>
            )}
            <CustomizeGrid sections={sections} p={p} />
            <p className={styles.footNote}>
              Bell is on for every event. Push is on for the time-sensitive alerts and off for the rest —
              it only reaches devices you&apos;ve turned on above. Email is off except{' '}
              <strong>Payment failed</strong> (owners and admins).
            </p>
          </>
        )}
      </div>
    </>
  );
}

function CoachCard({ card }: { card: NotificationCard }) {
  // Two rows: the weekly digest, and the practice plan a coach sends to the staff (mig 303).
  // 'tryout_offer_response' used to sit here (gated by R4 on the tryouts capability) and was
  // removed 2026-08-26 with the tryout decision emails: it fired when a family answered an offer
  // email, and nothing sends one any more. A settings page must not advertise a toggle for an
  // event that can never arrive.
  //
  // ⚠ The practice-plan row governs the BELL and the PUSH only. When the sending coach ticks
  // "Also email them", that email is the coach's own act and arrives whatever these switches say
  // (owner ruling J, 2026-09-17 — the dues-reminder ground); the row's blurb says so.
  //
  // ⚖ A CLUB team's coach gets a third row (Club Tier Stage 2, specimen 4): the club closed, started
  // or reopened the team's season. It ships with its event (the club's season doors send it) and
  // appears only where it can arrive — a standalone portal's head coach holds those doors themselves.
  const clubTeam = card.clubTeam === true;
  const clubMoney = clubTeam && card.clubMoney === true;
  const clubEvents = useMemo<NotificationEventType[]>(
    () => (clubMoney ? ['club_season_changed', 'club_coach_listed', ...CLUB_SCHEDULE_EVENTS, ...CLUB_BILL_EVENTS, ...CLUB_MONEY_EVENTS, ...CLUB_HAND_BACK_EVENTS] : ['club_season_changed', 'club_coach_listed', ...CLUB_SCHEDULE_EVENTS]),
    [clubMoney],
  );
  // Families say if they're coming (Stage 4b, Part 8): the "Family answers" row, only where such a bell can arrive.
  const familyAnswers = card.familyAnswers === true;
  const eventTypes = useMemo<NotificationEventType[]>(
    () => [
      ...(clubTeam ? ['coach_insights_digest', 'practice_plan_sent', ...clubEvents] : ['coach_insights_digest', 'practice_plan_sent']),
      ...(familyAnswers ? ['family_availability_response'] : []),
    ] as NotificationEventType[],
    [clubTeam, clubEvents, familyAnswers],
  );
  const groups = useMemo<PreferenceGroup[]>(
    () => [
      {
        label: 'Weekly summary',
        blurb: 'Your Sunday “week in review.” Turn Push off to stop the weekly phone alert.',
        eventTypes: ['coach_insights_digest'],
        lead: true,
      },
      {
        label: 'Practice plans',
        blurb: 'When a coach sends you the practice plan, with the stations you’re running. An email the coach chooses to send arrives whatever you set here.',
        eventTypes: ['practice_plan_sent'],
      },
      ...(familyAnswers ? [{
        label: 'Family answers',
        blurb: 'When a family says Out, or changes an answer in the 48 hours before an event.',
        eventTypes: ['family_availability_response'] as NotificationEventType[],
      }] : []),
      ...(clubTeam ? [{
        label: 'Your club',
        blurb: clubMoney
          ? 'When your club closes, starts or reopens your team’s season, sends your team its schedule or a bill for its time, and when it receives, undoes, approves, declines or reverses your team’s money, or answers a hand-back that asks for money back.'
          : 'When your club closes, starts or reopens your team’s season, or sends your team its schedule — the portal’s screens change when it does.',
        eventTypes: clubEvents,
      }] : []),
    ],
    [clubTeam, clubMoney, clubEvents, familyAnswers],
  );

  const p = useOrgPreferences({ orgSlug: card.orgSlug, role: card.role, eventTypes });

  return (
    <>
      <CardHeader card={card} />
      <div className={styles.cardBody}>
        {p.error && (
          <PageNotice notice={{ tone: 'bad', text: p.error }} inline />
        )}
        {p.loading ? (
          <PreferencesTable
            sections={[{ label: 'Weekly summary', eventTypes, lead: true }]}
            prefs={p.prefs} systemDefaultFor={p.systemDefaultFor}
            onToggle={p.handleToggle} loading saving={p.saving}
            pushSupported={p.pushSupported} enablingPush={p.enablingPush}
          />
        ) : (
          <>
            <PreferenceGroups
              groups={groups} prefs={p.prefs} systemDefaultFor={p.systemDefaultFor}
              onGroupToggle={p.handleGroupToggle} pushSupported={p.pushSupported} enablingPush={p.enablingPush}
            />
            {/* Not while chat is paused (2026-10-18): there is no Chat tab to point at. */}
            {!CHAT_PAUSED && (
              <p className={styles.chatPointer}>
                Chat notifications are managed in the <strong>Chat</strong> tab — and @mentions always reach you.
              </p>
            )}
          </>
        )}
      </div>
    </>
  );
}

/** Account-level master pause (owner-approved 2026-07-20). Non-destructive: it suppresses
 *  delivery of everything except the protected floor (failed-payment + @mentions) without
 *  touching any per-event setting. State is lifted so the cards below can show a "paused" note. */
function PauseMasterCard({ paused, onChange }: { paused: boolean; onChange: (v: boolean) => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    if (saving) return;
    const next = !paused;
    onChange(next); // optimistic
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/consumer/notification-pause', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paused: next }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      onChange(!!data.paused);
    } catch {
      onChange(!next); // revert
      setError('Couldn’t save that — try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={`${styles.pauseCard} ${paused ? styles.on : ''}`}>
      {/* The whole row is the switch (One app C3, ruling 13): never a 26px target. */}
      <button
        type="button"
        role="switch"
        aria-checked={paused}
        aria-label="Pause all notifications"
        className={styles.pauseMain}
        disabled={saving}
        onClick={toggle}
      >
        <span className={styles.pauseIcon} aria-hidden><BellOff size={20} /></span>
        <span className={styles.pauseText}>
          <span className={styles.pauseTitle}>Pause notifications</span>
          {/* A computer keeps the line and the two chips below; a phone says it in one sentence (ruling 13). */}
          <span className={`${styles.pauseSub} ${styles.pauseSubWide}`}>
            {paused
              ? <>Paused — only the alerts below still get through.</>
              : <>Mutes everything except the alerts below.<span className={styles.pauseSubExtra}> <strong>Off</strong> — you&rsquo;re receiving normally.</span></>}
          </span>
          <span className={`${styles.pauseSub} ${styles.pauseSubPhone}`}>
            {paused && 'Paused. '}Failed payments and @mentions still reach you.
          </span>
        </span>
        <span className={styles.pauseToggle} aria-hidden />
      </button>
      <div className={styles.protectedChips}>
        <span className={styles.protectedChip}>Failed payment · still on</span>
        <span className={styles.protectedChip}>@mentions · still on</span>
      </div>
      {error && <div className={styles.pauseError}><PageNotice notice={{ tone: 'bad', text: error }} inline /></div>}
    </div>
  );
}

export default function AccountNotificationsClient({
  cards,
  fanCard,
  teamCoachBell = false,
  userEmail,
  focus,
  paused: initialPaused,
}: {
  cards: NotificationCard[];
  /** The Followed-teams card (Slice 3) — null when the account follows nothing. */
  fanCard: FanCardData | null;
  /** The account coaches a free team, so it has a free coach's bell — which Pause alone governs
   *  (owner P4, 2026-10-15: no card of its own). It earns the Pause switch with no card and no follow. */
  teamCoachBell?: boolean;
  userEmail: string;
  focus: string | null;
  /** Account-level master pause (server-rendered initial state). */
  paused: boolean;
}) {
  const [paused, setPaused] = useState(initialPaused);
  // Deep-link: land on the card the bell came from. Scroll once on mount.
  //
  // Deliberately NOT `el.scrollIntoView({behavior:'smooth'})`: WebKit (iOS Safari,
  // and especially standalone/home-screen PWAs, which this app is) has a
  // long-standing bug where firing a smooth scrollIntoView before the page has
  // finished settling locks in an unwanted zoom + scroll offset that the user
  // can't recover from (no URL bar in standalone mode to reset it). Deferring a
  // frame + using window.scrollTo with an explicit offset avoids the WebKit
  // anchor confusion; standalone mode additionally skips the smooth animation
  // since that's the specific trigger there.
  useEffect(() => {
    if (!focus) return;
    const raf = requestAnimationFrame(() => {
      const el = document.getElementById(focus);
      if (!el) return;
      const standalone = isStandalonePWA();
      // Clear the sticky consumer-shell top bar (id set in ConsumerNav) AND the pinned
      // "Back to your …" return bar beneath it (AccountReturnBar, sticky since 2026-09-03 — a
      // coach arriving from their bell must land on their card with the way home still visible),
      // + a little breathing room.
      const topbarHeight = document.getElementById('consumer-topbar')?.getBoundingClientRect().height ?? 0;
      const returnBarHeight = document.getElementById('account-return-bar')?.getBoundingClientRect().height ?? 0;
      const top = el.getBoundingClientRect().top + window.scrollY - topbarHeight - returnBarHeight - 16;
      window.scrollTo({ top, behavior: standalone ? 'auto' : 'smooth' });
    });
    return () => cancelAnimationFrame(raf);
  }, [focus]);

  const fanSection = fanCard ? (
    <section
      id="fan"
      className={`${styles.card} ${focus === 'fan' ? styles.cardFocused : ''}`}
    >
      <FanAlertsCard data={fanCard} />
    </section>
  ) : null;

  // The warm paper wrapper moved to the /account layout (Desktop Phase 2) — the one owner
  // of the ground for the whole settings space; this component renders content only.
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        {/* h2, not h1: the desktop settings shell's "Account" h1 carries the screen; the
            sibling section panes (Appearance / Get the app / Help) are h2 as well. */}
        <h2 className={styles.title} data-bar-named="">Notification settings</h2>
        {/* Not at phone width (One app C3, ruling 13): Account already shows who is signed in. */}
        <p className={`${styles.subtitle} ${styles.signedInAs}`}>
          Signed in as {userEmail}
          {cards.length > 0 && ' — one card per workspace you belong to.'}
        </p>
      </div>

      {/* Nothing at all to govern: no workspace card, no follow, no free coach's bell. A free coach whose team
          is still pending follows nothing and holds no club role, and used to land here (`ad0267e4`, plan
          §9.2) — but their bell's notices are muted by Pause, so the switch is theirs too (P4). */}
      {cards.length === 0 && !fanCard && !teamCoachBell ? (
        <div className={styles.emptyState}>
          <p className={styles.emptyTitle}>Nothing to manage here yet</p>
          <p className={styles.emptyText}>
            Notification settings appear once you follow a team, join an organization, or coach a
            team. Follow a team on any tournament&rsquo;s public site and its alerts show up here.
          </p>
        </div>
      ) : (
        <>
          {/* Account-level master pause sits above everything — the one control that
              governs all the cards below. */}
          <PauseMasterCard paused={paused} onChange={setPaused} />
          {paused && (
            <p className={styles.pausedNote}>
              <BellOff size={13} aria-hidden />
              Notifications are paused — the settings below are saved and resume the moment you
              turn the switch off. Failed-payment alerts and @mentions still come through.
            </p>
          )}
          {/* S3: a fan-only account (zero org/coach cards) leads with what they came
              for — their Followed teams — and the device-plumbing tester follows.
              Accounts WITH workspace cards keep the tester first (device health is
              the setup step those users are usually here to debug). */}
          {/* With zero cards this branch was reached by a follow (fanSection is set) or by a free coach's
              bell alone — no card to show then, only Pause above and the device tester below. */}
          {cards.length === 0 && fanSection && (
            <div
              className={`${styles.cardsWrap} ${paused ? styles.cardsLocked : ''}`}
              inert={paused ? true : undefined}
            >
              {fanSection}
            </div>
          )}
          <PushDeviceTester />
          <div
            className={`${styles.cardsWrap} ${paused ? styles.cardsLocked : ''}`}
            inert={paused ? true : undefined}
          >
            {cards.length > 0 && fanSection}
            {cards.map(card => (
              <section
                key={card.focusKey}
                id={card.focusKey}
                className={`${styles.card} ${card.focusKey === focus ? styles.cardFocused : ''}`}
              >
                {card.kind === 'organization'
                  ? <OrgCard card={card} />
                  : <CoachCard card={card} />}
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
