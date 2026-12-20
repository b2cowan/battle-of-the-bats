'use client';
/**
 * ORGANIZATION › SETTINGS on the kit — the club itself (Club seats Stage 2, Session 2A; owner rulings 2026-12-19).
 *
 * ⚖ GROUPS OF ROWS THAT OPEN RECORD WINDOWS (ruling 4, "one way of saving"): every setting is a row showing its saved
 * answer in a column of its own (`ClubRow answer`), and the row opens a record window that reads first; a pencil turns
 * the whole window into its form, ✓ in the same spot turns it back, and it saves as you go (the window's SavePill). No
 * page-wide Save, no unsaved-changes guard, no Done foot. The questions that protect something stay: turning two-step off
 * still asks (and the route asks for a fresh code); a new birthday date still asks Keep / Change; delete stays its own
 * window, confirmed by email.
 *
 * ⚖ FOUR GROUPS AND NOTHING BETWEEN THEM (ruling 11, the owner's own: no pointer lines, no "moved" line anywhere):
 *   The club — Club details (the name; the web address as a fact, ruling 10; the one Public site line, ruling 2)
 *   Sign-in and privacy — Two-step sign-in, Your privacy policy
 *   Club rules — When birthdays count from (once the club runs a sport: the route's `applies`)
 *   Delete organization
 *
 * WHO SEES WHAT (re-derived from the code 2026-12-19; who may CHANGE anything is unchanged, ruling 3):
 *   - The OWNER: every row.
 *   - An ADMIN: Sign-in and privacy — two-step read (no pencil, ruled 2026-11-11), the privacy link changed (2026-11-21).
 *   - A TREASURER: the GST/HST card alone, only while paid events are open (Board Ready Stage 5 Part 4, ruling 10).
 *   - Anyone else: the ONE "not yours" screen (Ask 6 = A, Club Tier Stage 13a).
 *
 * ⏳ STAGE 2 IN THREE SESSIONS: the refund policy, GST/HST, online payments, people-and-documents and booking-on-the-club's-
 * time cards are NOT moved in 2A. They keep rendering here, as they were, until 2B (Accounting › Setup) and 2C (People ›
 * Setup, Permits & venues › Setup) give them their homes — so no setting is ever unreachable between sessions. 2B and 2C
 * delete them from this page in the same commit that their new home gains them; the treasurer's branch goes with 2B.
 */
import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { usePageTitle } from '@/lib/usePageTitle';
// ⚖ Inside Organization (Club Tier Stage 13i, A5) the place names this tab, so only its actions remain (TabPageHeader).
import { TabPageHeader } from '@/components/admin/kit/club/PlaceFrame';
import { ClubRow, ClubRowList, ClubSection } from './RepKit';
import { DeletionRequestWindow, useDeletionRequest } from '@/components/billing/DeletionRequest';
import { ORG_DELETION_WORDS as DW, deletionPaidUntil, deletionPlanName, deletionReplyTo } from '@/lib/org-deletion-words';
import { ORG_SETTINGS_WORDS as W, twoStepAnswer } from '@/lib/org-settings-words';
import { PRIVACY_POLICY_WORDS } from '@/lib/privacy-policy';
import { ownPlanOf } from '@/lib/free-time';
import ClubDetailsWindow from './settings/ClubDetailsWindow';
import TwoStepWindow, { loadTwoStepSwitches, type TwoStepSwitches } from './settings/TwoStepWindow';
import PrivacyPolicyWindow, { loadPrivacyPolicy, type PrivacyPolicyView } from './settings/PrivacyPolicyWindow';
import BirthdaysWindow, { birthdaysAnswer, loadBirthdayCutoffs, type CardData } from './settings/BirthdaysWindow';
import PayoutsCard, { loadPayouts, type PayoutsView } from './PayoutsCard';
import ClubTimeCard, { loadClubTimeSetting, type ClubTimeSetting } from './ClubTimeCard';
import RefundPolicyCard, { loadRefundPolicy, type RefundPolicyView } from './RefundPolicyCard';
import PeopleSettingsCard from './PeopleSettingsCard';
import GstHstCard, { loadGstHst, type GstHstView } from './GstHstCard';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { refundCardShows } from '@/lib/refund-words';
import ck from './ClubKit.module.css';
import styles from './Settings.module.css';
import LoadingState from '@/components/shared/LoadingState';
import { NotYours } from './NotYours';

type Open = 'details' | 'twoStep' | 'privacy' | 'birthdays' | 'delete' | null;

export default function SettingsKit() {
  const { currentOrg, userRole, loading, refresh } = useOrg();
  usePageTitle('Settings');
  const slug = currentOrg?.slug ?? '';
  const orgQuery = slug ? `?orgSlug=${encodeURIComponent(slug)}` : '';

  /** The club's saved name, as the settings route reads it (the owner's alone). */
  const [clubName, setClubName] = useState<string | null>(null);
  const [cutoffData, setCutoffData] = useState<CardData | null>(null);
  const [twoStep, setTwoStep] = useState<TwoStepSwitches | null>(null);
  const [privacy, setPrivacy] = useState<PrivacyPolicyView | null>(null);
  /** Everything this seat reads has answered (or failed): the page draws every row at once. */
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [open, setOpen] = useState<Open>(null);
  // The deletion request (Settings in both workspaces Session 1, gate 4 "as recommended" 2026-11-20): the row opens the ONE
  // shared window (/legal v0.2); once sent, the row says so (mig 514) and opens nothing.
  const deletion = useDeletionRequest(userRole === 'owner' ? slug : '');

  // ⏳ Not moved in 2A (see the header): read and drawn as before.
  const [payouts, setPayouts] = useState<PayoutsView | null>(null);
  /** "Booking on the club’s time" (Scheduling simplicity pass, Session A): the owner's and the admins' switch. */
  const [clubTime, setClubTime] = useState<ClubTimeSetting | null>(null);
  // Paid club events (Board Ready Stage 5 Part 4, Session 2): the club's GST/HST registration — read and drawn only while
  // `paidEventsOpen()`; null otherwise (and while a read failed, which the card says itself).
  const paid = paidEventsOpen();
  // The refund policy and its words per source (Refund wording per source, 2026-11-30): wherever `refundCardShows`. The
  // Payouts card reads the policy only, and is read again after each save here.
  const refundShows = !!currentOrg && refundCardShows(currentOrg);
  const [refund, setRefund] = useState<RefundPolicyView | null>(null);
  const [refundSaves, setRefundSaves] = useState(0);
  const [gst, setGst] = useState<GstHstView | null>(null);

  useEffect(() => {
    if (!orgQuery || !userRole) return;
    let stale = false;
    if (userRole === 'admin') {
      Promise.all([loadTwoStepSwitches(orgQuery), loadPrivacyPolicy(orgQuery), refundShows ? loadRefundPolicy(orgQuery) : null, paid ? loadGstHst(orgQuery) : null, loadClubTimeSetting(orgQuery)])
        .then(([t, p, r, g, c]) => { if (!stale) { setTwoStep(t); setPrivacy(p); setRefund(r); setGst(g); setClubTime(c); setLoaded(true); } });
      return () => { stale = true; };
    }
    // The treasurer reads this page only for the GST/HST card, and only while paid events are open (Part 4, ruling 10).
    if (userRole === 'treasurer') {
      if (!paid) return;
      loadGstHst(orgQuery).then(g => { if (!stale) { setGst(g); setLoaded(true); } });
      return () => { stale = true; };
    }
    if (userRole !== 'owner') return;
    Promise.all([
      fetch(`/api/admin/org-settings${orgQuery}`).then(r => (r.ok ? r.json() : Promise.reject(new Error()))) as Promise<{ name: string }>,
      loadBirthdayCutoffs(orgQuery),
      loadPayouts(slug),
      loadTwoStepSwitches(orgQuery),
      loadPrivacyPolicy(orgQuery),
      refundShows ? loadRefundPolicy(orgQuery) : null,
      paid ? loadGstHst(orgQuery) : null,
      loadClubTimeSetting(orgQuery),
    ])
      .then(([d, cutoffs, payoutsView, twoStepView, privacyView, refundView, gstView, clubTimeView]) => {
        if (!stale) { setClubName(d.name); setCutoffData(cutoffs); setPayouts(payoutsView); setTwoStep(twoStepView); setPrivacy(privacyView); setRefund(refundView); setGst(gstView); setClubTime(clubTimeView); setLoaded(true); }
      })
      .catch(() => { if (!stale) setLoadFailed(true); });
    return () => { stale = true; };
  }, [orgQuery, slug, userRole, paid, refundShows]);

  // Two-step Part 4 (tab 8): the owner's one-time Overview card closes for good once they open Settings. Best effort, once a visit.
  const ownerReadsTwoStep = !!twoStep?.canChange;
  useEffect(() => {
    if (!ownerReadsTwoStep) return;
    void fetch(`/api/admin/org-settings/two-step/overview${orgQuery}`, { method: 'POST' }).catch(() => {});
  }, [ownerReadsTwoStep, orgQuery]);

  if (loading || !currentOrg || !userRole) return <LoadingState label="Loading the settings…" />;

  const failedNotice = (
    <div className={`${ck.notice} ${ck.noticeBad}`} role="alert">
      <AlertTriangle size={15} aria-hidden />
      <div className={ck.noticeBody}>{W.loadFailed}</div>
    </div>
  );

  /** Sign-in and privacy: the owner's and an admin's group. A row whose read failed says so and opens nothing. */
  const signInGroup = (
    <ClubSection title={W.groups.signIn} list>
      <ClubRowList inset>
        {twoStep
          ? <ClubRow as="button" aria-haspopup="dialog" onClick={() => setOpen('twoStep')} chevron title={W.twoStep.title} caption={W.twoStep.caption}
              answer={twoStepAnswer(!!twoStep.board.since, !!twoStep.coaches.since)} />
          : <ClubRow title={W.twoStep.title} caption={W.twoStep.caption} answer={W.answerFailed} />}
        {privacy
          ? <ClubRow as="button" aria-haspopup="dialog" onClick={() => setOpen('privacy')} chevron title={PRIVACY_POLICY_WORDS.title} caption={W.privacy.caption}
              answer={privacy.url ?? <span className={ck.muted}>{W.privacy.none}</span>} />
          : <ClubRow title={PRIVACY_POLICY_WORDS.title} caption={W.privacy.caption} answer={W.answerFailed} />}
      </ClubRowList>
    </ClubSection>
  );

  const windows = (
    <>
      {open === 'twoStep' && twoStep && <TwoStepWindow orgQuery={orgQuery} initial={twoStep} onChanged={setTwoStep} onClose={() => setOpen(null)} />}
      {open === 'privacy' && privacy && <PrivacyPolicyWindow orgQuery={orgQuery} initial={privacy} onSaved={setPrivacy} onClose={() => setOpen(null)} />}
      {open === 'details' && clubName !== null && (
        <ClubDetailsWindow orgQuery={orgQuery} slug={slug} name={clubName} hasPublicSite={hasModuleEntitlement(currentOrg, 'module_public_site')}
          onSaved={n => { setClubName(n); void refresh(); }} onClose={() => setOpen(null)} />
      )}
      {open === 'birthdays' && cutoffData && <BirthdaysWindow orgQuery={orgQuery} initial={cutoffData} onChanged={setCutoffData} onClose={() => setOpen(null)} />}
      {open === 'delete' && deletion.read.status === 'ready' && (() => {
        const paidUntil = deletionPaidUntil(currentOrg, ownPlanOf(currentOrg));
        return <DeletionRequestWindow orgSlug={slug} orgName={currentOrg.name} workspace="club" facts={deletion.read.data}
          paid={paidUntil ? { plan: deletionPlanName(ownPlanOf(currentOrg)), until: paidUntil } : null}
          onClose={() => setOpen(null)} onSent={request => { deletion.sent(request); setOpen(null); }} />;
      })()}
    </>
  );

  // ⚖ An ADMIN: Sign-in and privacy (Board Ready Part 3 and 4.P), and — until 2B / 2C move them — the cards they had here.
  if (userRole === 'admin') {
    return (
      <div className={`${ck.page} ${styles.narrow}`}>
        <TabPageHeader eyebrow="Organization" title="Settings" />
        {!loaded ? <LoadingState label="Loading the settings…" /> : (
          <div className={styles.groups}>
            {signInGroup}
            {/* ⏳ Not moved in 2A: booking on the club's time (an admin changes it, once the club has a permit); the owner's
                refund policy, read; with paid club events, GST/HST, which an admin changes; people and documents. */}
            <ClubTimeCard orgQuery={orgQuery} initial={clubTime} />
            {refundShows && <RefundPolicyCard orgQuery={orgQuery} clubName={currentOrg.name} initial={refund} canChange={false} />}
            {paid && <GstHstCard orgQuery={orgQuery} initial={gst} canChange />}
            {hasModuleEntitlement(currentOrg, 'module_people') && <PeopleSettingsCard orgQuery={orgQuery} />}
          </div>
        )}
        {windows}
      </div>
    );
  }
  // The treasurer: today's "not yours" screen, except while paid events are open — then the one card that is theirs (until 2B).
  if (userRole === 'treasurer' && paid) {
    return (
      <div className={`${ck.page} ${styles.narrow}`}>
        <TabPageHeader eyebrow="Organization" title="Settings" />
        {!loaded ? <LoadingState label="Loading the settings…" /> : <GstHstCard orgQuery={orgQuery} initial={gst} canChange />}
      </div>
    );
  }
  if (userRole !== 'owner') return <NotYours page="settings" />;

  const del = deletion.read;
  const deleteTitle = <span className={styles.dangerRow}>{W.deletion.title}</span>;

  return (
    <div className={`${ck.page} ${styles.narrow}`}>
      <TabPageHeader eyebrow="Organization" title="Settings" />
      {loadFailed && failedNotice}
      {!loaded && !loadFailed && <LoadingState label="Loading the settings…" />}

      {loaded && clubName !== null && (
        <div className={styles.groups}>
          <ClubSection title={W.groups.club} list>
            <ClubRowList inset>
              <ClubRow as="button" aria-haspopup="dialog" onClick={() => setOpen('details')} chevron title={W.details.title} caption={W.details.caption} answer={clubName} />
            </ClubRowList>
          </ClubSection>

          {signInGroup}

          {/* When birthdays count from (Club Tier Stage 4c-2): only once the club runs a sport the cut-off reads for. A failed
              read leaves the row away, as the card did (secondary). */}
          {cutoffData?.applies && (
            <ClubSection title={W.groups.rules} list>
              <ClubRowList inset>
                <ClubRow as="button" aria-haspopup="dialog" onClick={() => setOpen('birthdays')} chevron title={W.birthdays.title} caption={W.birthdays.caption}
                  answer={birthdaysAnswer(cutoffData).map(line => <span key={line}>{line}</span>)} />
              </ClubRowList>
            </ClubSection>
          )}

          {/* ⏳ Not moved in 2A (see the header): booking on the club's time (once the club has a permit), the refund policy
              (Payouts reads it), GST/HST with paid club events, people and documents, and Payouts — as they were. */}
          <ClubTimeCard orgQuery={orgQuery} initial={clubTime} />
          {refundShows && (
            <RefundPolicyCard orgQuery={orgQuery} clubName={currentOrg.name} initial={refund} canChange
              onSaved={() => setRefundSaves(n => n + 1)} />
          )}
          {paid && <GstHstCard orgQuery={orgQuery} initial={gst} canChange />}
          {hasModuleEntitlement(currentOrg, 'module_people') && <PeopleSettingsCard orgQuery={orgQuery} />}
          {payouts && <PayoutsCard orgSlug={slug} clubName={currentOrg.name} home="club" initial={payouts} policySaves={refundSaves} />}

          {/* Delete organization: the ONE shared window, confirmed by email (owner 2026-11-20). Once a request is sent the row
              says when and to whom we reply, and opens nothing. */}
          <ClubSection title={W.groups.deletion} list>
            <ClubRowList inset>
              {del.status === 'ready' && !del.data.request
                ? <ClubRow as="button" aria-haspopup="dialog" onClick={() => setOpen('delete')} chevron title={deleteTitle} caption={W.deletion.caption} answer={W.deletion.answer} />
                : <ClubRow title={deleteTitle} caption={W.deletion.caption}
                    answer={del.status === 'loading' ? <LoadingState inline label="Loading…" />
                      : del.status === 'error' ? DW.section.loadFailed
                      : del.data.request ? DW.section.sent(del.data.request.sentAt, deletionReplyTo(currentOrg.name, del.data.ownerCount, del.data.request.requesterEmail))
                      : null} />}
            </ClubRowList>
          </ClubSection>
        </div>
      )}
      {windows}
    </div>
  );
}
