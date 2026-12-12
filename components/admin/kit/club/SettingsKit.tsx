'use client';
/**
 * ORGANIZATION SETTINGS on the kit (Club Tier Stage 1, screens session; specimen 9 "the decisions only"). Owner only.
 *
 * ⚖ SINCE THE PUBLIC SITE BUILDER (ruled 2026-10-21, Option A): everything families see moved to Public site — the
 * site's on/off switch and directory listing (the Visibility row, still the owner's), and the logo, colours, banner and
 * type (the Look row, the owner's OR an admin's). Card style left the club's controls (A5): only tournament pages wear
 * it, and each tournament picks its own on its Branding page (the saved club value stays their fallback).
 *
 * What stays here is what changes the club everywhere, not only on its site: its NAME and its WEB ADDRESS (changing it
 * breaks every link families saved), with the one Save and its unsaved-changes guard; a door card to Public site for
 * the owner who comes here out of habit; and the deletion request.
 *
 * ⚖ TWO-STEP SIGN-IN (Board Ready, Part 3; ruled 2026-11-11): the club's two switches have a card here, and an ADMIN
 * reads that card, read-only. Every other card stays the owner's, except the privacy link below.
 *
 * ⚖ YOUR PRIVACY POLICY (Board Ready 4.P; ruled 2026-11-21, "Owner and admin"): the club's own privacy-policy link, the one
 * card here an ADMIN can change, with its own Save (PrivacyPolicyCard). The admin's Settings is now that card and the
 * read-only two-step card.
 */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Globe } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { usePageTitle } from '@/lib/usePageTitle';
// ⚖ Inside Organization (Club Tier Stage 13i, A5) the place names this tab, so only its actions remain (TabPageHeader).
import { TabPageHeader } from '@/components/admin/kit/club/PlaceFrame';
import { stepOf } from '@/components/coaches/backStep';
import KitDialog from './KitDialog';
import { DeletionRequestWindow, DeletionSentLine, useDeletionRequest } from '@/components/billing/DeletionRequest';
import { ORG_DELETION_WORDS as DW, deletionPaidUntil, deletionPlanName } from '@/lib/org-deletion-words';
import { ownPlanOf } from '@/lib/free-time';
import BirthdayCutoffCard, { loadBirthdayCutoffs, type CardData } from './BirthdayCutoffCard';
import PayoutsCard, { loadPayouts, type PayoutsView } from './PayoutsCard';
import TwoStepRequirementCard, { loadTwoStepSwitches, type TwoStepSwitches } from './TwoStepRequirementCard';
import ClubTimeCard, { loadClubTimeSetting, type ClubTimeSetting } from './ClubTimeCard';
import PrivacyPolicyCard, { loadPrivacyPolicy, type PrivacyPolicyView } from './PrivacyPolicyCard';
import RefundPolicyCard, { loadRefundPolicy, type RefundPolicyView } from './RefundPolicyCard';
import PeopleSettingsCard from './PeopleSettingsCard';
import GstHstCard, { loadGstHst, type GstHstView } from './GstHstCard';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { refundCardShows } from '@/lib/refund-words';
import PageNotice, { useNotice } from './PageNotice';
import ck from './ClubKit.module.css';
import styles from './Settings.module.css';
import { WEB_ADDRESS_WORDS as WA } from '@/lib/web-address-words';
import { cleanSlugInput } from '@/lib/slug';
import LoadingState from '@/components/shared/LoadingState';
import { NotYours } from './NotYours';

interface OrgSettings {
  name: string;
  slug: string;
}

export default function SettingsKit() {
  const router = useRouter();
  const { currentOrg, userRole, loading, refresh } = useOrg();
  usePageTitle('Settings');
  const slug = currentOrg?.slug ?? '';
  const orgQuery = slug ? `?orgSlug=${encodeURIComponent(slug)}` : '';

  const [settings, setSettings] = useState<OrgSettings | null>(null);
  const [cutoffData, setCutoffData] = useState<CardData | null>(null);
  // Payouts (Club Tier Stage 12a): null while online payments aren't offered here — the card then stays away.
  const [payouts, setPayouts] = useState<PayoutsView | null>(null);
  const [twoStep, setTwoStep] = useState<TwoStepSwitches | null>(null);
  /** "Booking on the club’s time" (Scheduling simplicity pass, Session A): the owner's and the admins' switch. */
  const [clubTime, setClubTime] = useState<ClubTimeSetting | null>(null);
  const [twoStepLoaded, setTwoStepLoaded] = useState(false);
  const [privacy, setPrivacy] = useState<PrivacyPolicyView | null>(null);
  // Paid club events (Board Ready Stage 5 Part 4, Session 2): the club's GST/HST registration — read and drawn only while
  // `paidEventsOpen()`; null otherwise (and while a read failed, which the card says itself).
  const paid = paidEventsOpen();
  // The refund policy and its words per source (Refund wording per source, 2026-11-30): wherever `refundCardShows`, paid
  // events open or not. The Payouts card then reads the policy only, and is read again after each save here.
  const refundShows = !!currentOrg && refundCardShows(currentOrg);
  const [refund, setRefund] = useState<RefundPolicyView | null>(null);
  const [refundSaves, setRefundSaves] = useState(0);
  const [gst, setGst] = useState<GstHstView | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [name, setName] = useState('');
  const [urlSlug, setUrlSlug] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useNotice();
  // The deletion request (Settings in both workspaces Session 1, gate 4 "as recommended" 2026-11-20): this card keeps its
  // place and words; it opens the ONE shared window (/legal v0.2) and shows the recorded "Request sent" line (mig 514).
  const [deleteOpen, setDeleteOpen] = useState(false);
  const deletion = useDeletionRequest(userRole === 'owner' ? (currentOrg?.slug ?? '') : '');
  const [guardOpen, setGuardOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  // The club's own web address, only while it is handed out (Club Tier Stage 4e): the field's hint then names it. A plan
  // without the Public site, or a failed read, simply leaves today's hint.
  const [ownAddress, setOwnAddress] = useState<string | null>(null);

  function adopt(data: OrgSettings) {
    setSettings(data);
    setName(data.name);
    setUrlSlug(data.slug);
  }

  useEffect(() => {
    if (!orgQuery || !userRole) return;
    let stale = false;
    // An admin reads the two-step card (ruled 2026-11-11) and changes the privacy link (ruled 2026-11-21); nothing else on
    // this page is theirs.
    if (userRole === 'admin') {
      Promise.all([loadTwoStepSwitches(orgQuery), loadPrivacyPolicy(orgQuery), refundShows ? loadRefundPolicy(orgQuery) : null, paid ? loadGstHst(orgQuery) : null, loadClubTimeSetting(orgQuery)])
        .then(([t, p, r, g, c]) => { if (!stale) { setTwoStep(t); setPrivacy(p); setRefund(r); setGst(g); setClubTime(c); setTwoStepLoaded(true); } });
      return () => { stale = true; };
    }
    // The treasurer reads this page only for the GST/HST card, and only while paid events are open (Part 4, ruling 10).
    // (`twoStepLoaded` is the page's "everything read" flag for every seat.)
    if (userRole === 'treasurer') {
      if (!paid) return;
      loadGstHst(orgQuery).then(g => { if (!stale) { setGst(g); setTwoStepLoaded(true); } });
      return () => { stale = true; };
    }
    if (userRole !== 'owner') return;
    // The birthdays, two-step and Payouts cards read with the settings and the page waits for all of them, so every card
    // shows at once.
    Promise.all([
      fetch(`/api/admin/org-settings${orgQuery}`).then(r => (r.ok ? r.json() : Promise.reject(new Error()))),
      loadBirthdayCutoffs(orgQuery),
      loadPayouts(slug),
      loadTwoStepSwitches(orgQuery),
      loadPrivacyPolicy(orgQuery),
      refundShows ? loadRefundPolicy(orgQuery) : null,
      paid ? loadGstHst(orgQuery) : null,
      loadClubTimeSetting(orgQuery),
    ])
      .then(([d, cutoffs, payoutsView, twoStepView, privacyView, refundView, gstView, clubTimeView]: [OrgSettings, CardData | null, PayoutsView | null, TwoStepSwitches | null, PrivacyPolicyView | null, RefundPolicyView | null, GstHstView | null, ClubTimeSetting | null]) => {
        if (!stale) { adopt(d); setCutoffData(cutoffs); setPayouts(payoutsView); setTwoStep(twoStepView); setPrivacy(privacyView); setRefund(refundView); setGst(gstView); setClubTime(clubTimeView); setTwoStepLoaded(true); }
      })
      .catch(() => { if (!stale) setLoadFailed(true); });
    return () => { stale = true; };
  }, [orgQuery, slug, userRole, paid, refundShows]);

  useEffect(() => {
    if (!orgQuery) return;
    let stale = false;
    fetch(`/api/admin/public-site/own-address${orgQuery}`)
      .then(r => (r.ok ? r.json() : null))
      .then((d: { connection?: { fullName: string; status: string } | null } | null) => {
        if (!stale) setOwnAddress(d?.connection && (d.connection.status === 'connected' || d.connection.status === 'needs_attention') ? d.connection.fullName : null);
      })
      .catch(() => { if (!stale) setOwnAddress(null); });
    return () => { stale = true; };
  }, [orgQuery]);

  const isDirty = !!settings && (name !== settings.name || urlSlug !== settings.slug);

  // The unsaved-changes guard — today's, kept: a refresh or tab close asks the browser's question; a
  // link or Back inside the app asks ours.
  useEffect(() => {
    if (!isDirty) return;
    const onUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    const onClick = (e: MouseEvent) => {
      // A click already answered leaves nothing — a plan lock opening its panel over this page (PlanPanelHost).
      if (e.defaultPrevented) return;
      const a = (e.target as HTMLElement).closest('a[href]') as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute('href') ?? '';
      if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:') || href === window.location.pathname) return;
      e.preventDefault();
      e.stopPropagation();
      setPendingHref(href);
      setGuardOpen(true);
    };
    // ⚠ THE GUARD'S OWN ENTRY IS MARKED (slice 6). Every club window now stands one Back step above
    // the page (KitDialog → the portal's dialog floor), and a window TIDIES its step away as it closes
    // — a `history.back()` that lands on this entry exactly as a Back pressed with the window open
    // does. Unmarked, the two were one event here: cancelling any window on a page with unsaved
    // changes asked "Save your changes?". A pop that lands ON the marked entry came from a window
    // above it (answered by the window's own step); a Back on the page itself lands BELOW it.
    // ⚠ READ THE LANDING OFF THE EVENT, never `history.state` (/review, 2026-09-28). The portal's Back
    // stack answers the same popstate and, closing a window, puts that window's entry back (a push until
    // 2026-10-09; a step forward since, which lands here as a popstate of its own — ignored below) —
    // when its listener ran first (any window opened before this listener was last added: a window
    // earlier on the page, or an edit → Save → edit), `history.state` was already the window's, the
    // mark was missed, and a stray guard entry went on top that nothing ever consumed.
    // ⚠ The mark lasts only while nothing re-stamps the entry: Next replaces it with its own state on a
    // `router.refresh()` or a navigation. Nothing here does either while the form is dirty — add one
    // and this guard belongs on the shared stack (`useBackStep`) instead.
    const GUARD_ENTRY = { settingsGuard: true };
    window.history.pushState(GUARD_ENTRY, '', window.location.href);
    const onPop = (e: PopStateEvent) => {
      if ((e.state as { settingsGuard?: boolean } | null)?.settingsGuard) return;
      // ⚠ A landing on a WINDOW's entry is the Back stack's own (2026-10-09): it answers a Back pressed in a window by
      // stepping forward onto the window's entry again (`useBackStep`'s header) — never a Back on this page.
      if (stepOf(e.state) !== null) return;
      window.history.pushState(GUARD_ENTRY, '', window.location.href);
      // Back while another window is open (the deletion
      // request) stays put and asks nothing — never a second question stacked on the first.
      if (document.querySelector('[data-kit-dialog]')) return;
      setPendingHref(null);
      setGuardOpen(true);
    };
    window.addEventListener('beforeunload', onUnload);
    document.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onPop);
    };
  }, [isDirty]);

  if (loading || !currentOrg || !userRole) return <LoadingState label="Loading the settings…" />;

  // ⚖ Ask 6 = A (Club Tier Stage 13a, F-A5-9): the ONE "not yours" screen, the owner's-only voice.
  // An admin: the two-step card alone, read-only (Board Ready, Part 3).
  if (userRole === 'admin') {
    return (
      <div className={`${ck.page} ${styles.narrow}`}>
        <TabPageHeader eyebrow="Organization" title="Settings" />
        {!twoStepLoaded ? <LoadingState label="Loading the settings…" /> : (
          <>
            {/* The privacy card says so itself when its read fails. */}
            <PrivacyPolicyCard orgQuery={orgQuery} initial={privacy} />
            {twoStep ? <TwoStepRequirementCard orgQuery={orgQuery} initial={twoStep} /> : (
              <div className={`${ck.notice} ${ck.noticeBad}`} role="alert">
                <AlertTriangle size={15} aria-hidden />
                <div className={ck.noticeBody}>The settings didn’t load. Refresh the page to try again.</div>
              </div>
            )}
            {/* Booking on the club's time (Scheduling simplicity pass, A4): an admin changes it too. Only once the club has a permit. */}
            <ClubTimeCard orgQuery={orgQuery} initial={clubTime} />
            {/* The owner's refund policy, read here; with paid club events, the GST/HST card the admin changes. */}
            {refundShows && <RefundPolicyCard orgQuery={orgQuery} clubName={currentOrg.name} initial={refund} canChange={false} />}
            {paid && <GstHstCard orgQuery={orgQuery} initial={gst} canChange />}
            {hasModuleEntitlement(currentOrg, 'module_people') && <PeopleSettingsCard orgQuery={orgQuery} />}
          </>
        )}
      </div>
    );
  }
  // The treasurer: today's "not yours" screen, except while paid events are open — then the one card that is theirs.
  if (userRole === 'treasurer' && paid) {
    return (
      <div className={`${ck.page} ${styles.narrow}`}>
        <TabPageHeader eyebrow="Organization" title="Settings" />
        {!twoStepLoaded ? <LoadingState label="Loading the settings…" /> : <GstHstCard orgQuery={orgQuery} initial={gst} canChange />}
      </div>
    );
  }
  if (userRole !== 'owner') return <NotYours page="settings" />;

  async function patch(body: Record<string, unknown>): Promise<{ ok: boolean; data: Record<string, unknown> }> {
    const res = await fetch(`/api/admin/org-settings${orgQuery}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({})) as Record<string, unknown>;
    return { ok: res.ok, data };
  }

  async function saveAll(): Promise<boolean> {
    if (!settings || saving) return false;
    setSaving(true);
    try {
      const { ok, data } = await patch({ name, slug: urlSlug });
      if (!ok) throw new Error(typeof data.error === 'string' ? data.error : 'Save failed.');
      setSettings(s => (s ? { ...s, name, slug: urlSlug } : s));
      setNotice({ tone: 'good', text: 'Settings saved.' });
      void refresh();
      if (typeof data.slug === 'string' && data.slug !== currentOrg!.slug) router.push(`/${data.slug}/admin/org/settings`);
      return true;
    } catch (err) {
      setNotice({ tone: 'bad', text: err instanceof Error ? err.message : 'Something went wrong. Try again.' });
      return false;
    } finally {
      setSaving(false);
    }
  }

  function discard() {
    if (settings) adopt(settings);
  }

  return (
    <div className={`${ck.page} ${styles.narrow}`}>
      <TabPageHeader eyebrow="Organization" title="Settings" />

      {notice && <PageNotice notice={notice} />}
      {loadFailed && (
        <div className={`${ck.notice} ${ck.noticeBad}`} role="alert">
          <AlertTriangle size={15} aria-hidden />
          <div className={ck.noticeBody}>The settings didn’t load. Refresh the page to try again.</div>
        </div>
      )}
      {!settings && !loadFailed && <LoadingState label="Loading the settings…" />}

      {settings && (
        <>
          {/* ── Organization details ──────────────────────────────────────────────────────── */}
          <section className={styles.card} aria-labelledby="settings-details">
            <h2 id="settings-details" className={styles.cardTitle}>Organization details</h2>
            <div className={ck.field}>
              <label className={ck.label} htmlFor="settings-name">Organization name<span className={ck.required} aria-hidden>*</span></label>
              <input id="settings-name" className={ck.input} value={name} onChange={e => setName(e.target.value)} required maxLength={40} />
              <p className={ck.hint}>Shown in the navigation bar and on public pages. {name.length} / 40</p>
            </div>
            <div className={ck.field}>
              {/* One name on both sides (Stage 5 addendum, A75): "Web address", as Settings & access says it. */}
              <label className={ck.label} htmlFor="settings-slug">{WA.name}<span className={ck.required} aria-hidden>*</span></label>
              <input
                id="settings-slug"
                className={ck.input}
                value={urlSlug}
                onChange={e => setUrlSlug(cleanSlugInput(e.target.value))}
                required
                maxLength={60}
                pattern="[a-z0-9-]+"
              />
              {urlSlug !== settings.slug ? (
                <div className={`${ck.notice} ${ck.noticeWarn}`} role="status">
                  <AlertTriangle size={15} aria-hidden />
                  <div className={ck.noticeBody}>{ownAddress ? WA.clubWarningOwn(ownAddress, settings.slug) : WA.clubWarning}</div>
                </div>
              ) : (
                <p className={ck.hint}>{ownAddress ? WA.clubHintOwn(ownAddress, settings.slug) : WA.clubHint}</p>
              )}
            </div>
          </section>

          {/* ── The one Save (the name and the web address) ──────────────────────────── */}
          <div className={styles.saveBar}>
            {isDirty && <span className={styles.unsaved}>Unsaved changes</span>}
            {isDirty && <button type="button" className="btn btn-ghost" onClick={discard} disabled={saving}>Discard</button>}
            <button type="button" className="btn btn-lime" onClick={() => void saveAll()} disabled={saving || !isDirty} id="settings-save-btn">
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>

          {/* ── Your privacy policy (Board Ready 4.P): the club's own link families see; saves by itself ── */}
          <PrivacyPolicyCard orgQuery={orgQuery} initial={privacy} />

          {/* ── When birthdays count from (Club Tier Stage 4c-2): saves by itself through the pill, apart from the Save above ── */}
          <BirthdayCutoffCard orgQuery={orgQuery} initial={cutoffData} />

          {/* ── Two-step sign-in (Board Ready, Part 3): the club's two switches; saves by itself ── */}
          <TwoStepRequirementCard orgQuery={orgQuery} initial={twoStep} />

          {/* ── Booking on the club's time (Scheduling simplicity pass, Session A): the one switch, once the club has a permit;
               saves by itself ── */}
          <ClubTimeCard orgQuery={orgQuery} initial={clubTime} />

          {/* ── Your public site: a door (Public site builder, 2026-10-21) — what families see moved there. Only on a plan
               with the site (Public tournament pages 1a, owner 2026-11-02): on Tournament Plus it opened to a load failure. ── */}
          {hasModuleEntitlement(currentOrg, 'module_public_site') && (
          <section className={`${styles.card} ${styles.doorCard}`} aria-labelledby="settings-public-site">
            <Globe size={20} className={styles.doorIcon} aria-hidden />
            <div className={styles.doorText}>
              <h2 id="settings-public-site" className={styles.cardTitle}>Your public site</h2>
              <p className={ck.hint}>Its logo, colours, type, and whether it is online are set in Public site.</p>
            </div>
            <Link href={`/${slug}/admin/public-site`} className="btn btn-outline">Open Public site</Link>
          </section>
          )}

          {/* ── The refund policy, just before Payouts (which reads it); with paid club events open, the GST/HST
               registration between them ── */}
          {refundShows && (
            <RefundPolicyCard orgQuery={orgQuery} clubName={currentOrg.name} initial={refund} canChange
              onSaved={() => setRefundSaves(n => n + 1)} />
          )}
          {paid && <GstHstCard orgQuery={orgQuery} initial={gst} canChange />}

          {/* ── People and documents (Board Ready Stage 3, Session 2): Due soon, reminders, how long saved files are kept; saves by itself ── */}
          {hasModuleEntitlement(currentOrg, 'module_people') && <PeopleSettingsCard orgQuery={orgQuery} />}

          {/* ── Payouts: the club's own Stripe account (Club Tier Stage 12a) — after the public-site door, before Delete ── */}
          {payouts && <PayoutsCard orgSlug={slug} clubName={currentOrg?.name ?? ''} home="club" initial={payouts} policySaves={refundSaves} />}

          {/* ── Delete the organization ────────────────────────────────────────────────────── */}
          <section className={`${styles.card} ${styles.danger}`} aria-labelledby="settings-delete">
            <h2 id="settings-delete" className={styles.cardTitle}>Delete organization</h2>
            {/* Owner 2026-11-20 (call 1, on /legal's addendum): the ruled sentence the other workspaces show — nothing is deleted
                until the owner confirms, and records and backups survive, so "permanently … can't be undone" over-promised. */}
            <p className={ck.hint}>{DW.section.body(currentOrg.name)}</p>
            {deletion.read.status === 'loading' ? <LoadingState inline label="Loading…" />
              : deletion.read.status === 'error' ? <p role="alert" className={ck.hint}>{DW.section.loadFailed}</p>
              : deletion.read.data.request ? <DeletionSentLine request={deletion.read.data.request} orgName={currentOrg.name} ownerCount={deletion.read.data.ownerCount} />
              : (
              <div className={styles.imageActions}>
                <button type="button" className={`btn btn-outline ${styles.dangerText}`} onClick={() => setDeleteOpen(true)}>Request account deletion…</button>
              </div>
            )}
          </section>
        </>
      )}

      {deleteOpen && deletion.read.status === 'ready' && (() => {
        const paidUntil = deletionPaidUntil(currentOrg, ownPlanOf(currentOrg));
        return <DeletionRequestWindow orgSlug={slug} orgName={currentOrg.name} workspace="club" facts={deletion.read.data}
          paid={paidUntil ? { plan: deletionPlanName(ownPlanOf(currentOrg)), until: paidUntil } : null}
          onClose={() => setDeleteOpen(false)} onSent={request => { deletion.sent(request); setDeleteOpen(false); }} />;
      })()}

      {guardOpen && (
        <KitDialog
          kind="question"
          title="Save your changes?"
          onClose={() => { setGuardOpen(false); setPendingHref(null); }}
          busy={saving}
          footer={
            <>
              <button type="button" className="btn btn-outline" onClick={() => { setGuardOpen(false); setPendingHref(null); }}>Stay on page</button>
              {/* ⚠ LEAVING NAVIGATES WITH THIS QUESTION STILL OPEN (slice 6). Closing it first let its
                  Back step tidy its history entry before the router had pushed the new address, and
                  that Back cancels the navigation (KitDialog's header). The page unmounts as it
                  leaves, so the question goes with it; discarding a page being left is moot. Back
                  (no link waiting) keeps today's behaviour: discard, close, stay. */}
              <button type="button" className="btn btn-ghost" onClick={() => { if (pendingHref) { router.push(pendingHref); return; } discard(); setGuardOpen(false); }}>
                Discard and leave
              </button>
              <button
                type="button"
                className="btn btn-lime"
                onClick={async () => { if (!(await saveAll())) return; if (pendingHref) { router.push(pendingHref); return; } setGuardOpen(false); }}
                disabled={saving}
              >
                {saving ? 'Saving…' : 'Save and continue'}
              </button>
            </>
          }
        >
          <p>You have changes that haven’t been saved. They’re lost if you leave now.</p>
        </KitDialog>
      )}
    </div>
  );
}
