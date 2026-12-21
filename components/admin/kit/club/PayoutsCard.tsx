'use client';
/**
 * THE PAYOUTS CARD (Club Tier Stage 12a — drawn 12a §1–§4, words CLUB_TIER_STAGE12A_COPY.md §2–§5 and §7).
 *
 * The club's own Stripe account: five states (not set up, setting up, taking payments, needs attention, disconnected),
 * "Before you set up payouts" ahead of Stripe (the club learns the fee before Stripe's own onboarding, owner 2026-10-24),
 * the record (who pays the fee, A14; the refund-policy sentence, A9) that reads first and edits whole, and Disconnect as
 * the rare door at the end of the body.
 *
 * Two homes, one card (A8): the club's Settings page (League and Club) and its own page under tournament Settings & access
 * (Tournament Plus). The OWNER acts (A1); the treasurer reads the state and gets "needs attention" (`canSeePayouts`).
 * The card renders nothing while the launch switch is off or the plan lacks the feature — the API answers 404 then.
 */
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Check, ExternalLink, Pencil, Unplug } from 'lucide-react';
import { formatStoredDate } from '@/lib/timezone';
import { leaveForStripe, opensInSecureTab } from '@/lib/leave-for-stripe';
import { LEAVING_WORDS, PAYMENTS_TERMS_SUMMARY, PAYMENTS_TERMS_VERSION, PAYOUTS_ADDRESS_WORDS, TERMS_WORDS, money, payoutsWords, type PayoutsHome } from '@/lib/online-payment-words';
import { BILLING_ADDRESS_FORM_WORDS } from '@/lib/billing-location';
import { isAddressRefusal, useBillingAddressGate } from '@/components/billing/BillingAddressDialog';
import type { PayoutsState } from '@/lib/online-payment-account';
import { SPONSOR_FEE_PAYERS, type OnlineFeePayer, type SponsorFeePayer } from '@/lib/online-payment-fee';
import { SPONSORSHIPS_WORDS } from '@/lib/club-sponsorships-words';
import { ownWordsLine, type RefundSource } from '@/lib/refund-words';
import KitDialog from './KitDialog';
import { askForCodeAgain, CODE_AGAIN_MANUAL_HEADER } from '@/components/shared/CodeAgainProvider';
import { TWO_STEP_CODE_REFUSAL, TWO_STEP_FRESH_CODE } from '@/lib/code-again';
import PayoutsDisclosure from './money/PayoutsDisclosure';
import { Callout, RecordAction, RepChip, SavePill, type ChipTone } from './RepKit';
import ck from './ClubKit.module.css';
import styles from './Settings.module.css';
import pc from './PayoutsCard.module.css';
import dl from './money/PayoutsList.module.css';

export type PayoutsView = {
  state: PayoutsState;
  isOwner: boolean;
  testMode: boolean;
  rateLabel: string;
  /** 12c Part 6: the bank debit's rate, when the account takes it (or before setup); null prints card only. */
  bankRateLabel?: string | null;
  example: { baseCents: number; feeCents: number; bankFeeCents?: number | null };
  feePayer: OnlineFeePayer;
  /** Board Ready Stage 6 (ask 3; round 2 tab 1): the sponsorships row shows only on a plan that carries Sponsorships. */
  sponsorshipsOnPlan?: boolean;
  /** Who pays the card fee on a sponsorship: the club by default; the registration choice never decides it. */
  sponsorFeePayer?: SponsorFeePayer;
  refundPolicy: string;
  /** Settings has the "Refund policy" card (League and Club): this card reads the policy only and points up to it. */
  policyElsewhere?: boolean;
  /** The sources with their own words, as that card has them; this card names them. */
  ownWordSources?: RefundSource[];
  requirementsDue: number;
  deadline: string | null;
  /** Stripe still has card payments on (teams see Pay now) — "needs attention" then means "still on", not "paused". */
  paymentsOn: boolean;
  /** Paused for the refund policy alone (owner 2026-11-17: required): the card's reason, and its button opens the record. */
  pausedForPolicy?: boolean;
  connectedAt: string | null;
  disconnectedAt: string | null;
  disconnectedBy: string | null;
  teamsStillOwing: number | null;
  /** 12c Part 6: bank debits still clearing (the Disconnect window says they finish). */
  debitsClearing?: number | null;
  /** 12d-2 (words §4.1): house-league families still owing, open pay pages (closed by Disconnect), open card disputes and
   *  the soonest answer-by. Null when not counted (not the owner, disconnected, or the count failed). */
  familiesOwing?: number | null;
  openPages?: number | null;
  openDisputes?: number | null;
  firstDisputeDue?: string | null;
  openInquiries?: number | null;
  firstInquiryDue?: string | null;
  /** 12d-2 (words §3.3): the club has Accounting, where its payouts list lives; without it the owner's card carries it. */
  hasAccounting?: boolean;
  /** 12d-2: the club has connected payouts at some time (a payouts list exists). */
  everConnected?: boolean;
  /** 12d-2: the plan no longer offers online payments while the account stays connected (the wind-down card). */
  windDown?: boolean;
  /** 12d-2 (words §4.2): an ending the owner didn't choose is coming (a comp ending, a failed subscription payment). */
  ending?: { title: string; body: string } | null;
  /** 12d-2 Part 4 (words §5.1): who agreed to the payments terms, when, to which version — the owner's. */
  terms?: {
    standing: 'agreed' | 'draft' | 'stale' | 'none';
    agreedBy: string;
    agreedAt: string;
    agreedVersionDate: string | null;
    currentVersionDate: string | null;
    /** The published page of the version this owner agreed to; null for the draft (2026-11-24). */
    agreedHref: string | null;
    /** Stage 3 Session B (U4): a League or Club whose priced event sign-ups are closed until it agrees (paid events open, and
     *  the agreed version predates the event-tickets terms). The notice then says so; Tournament Plus never reads true. */
    eventsClosed?: boolean;
  } | null;
  /** The published Payments Terms page of the version a tick records now (`PAYMENTS_TERMS_VERSION`), built by the server. */
  termsHref: string;
  /** Stage 3 Session B (U2, U5): the club has Events and priced events are open (League and Club only). */
  pricedEvents?: boolean;
  /** GST/HST Stage 2 Part 2b (owner ruling A), kept by Stripe-owned pricing Stage 4 call (a): connected, but no billing address
   *  on our records — the tax inside our fee needs its province. The owner's. */
  addressMissing?: boolean;
  /** Club seats Stage 2 (ruling 2): the club's owner by name, for a reader who can't turn it on; null for the owner. */
  ownerName?: string | null;
  /** Where this club's money settings live ("Accounting › Setup"; lib/money-setup.ts). */
  setupPath?: string;
};

const PILL_TONE: Record<PayoutsState, ChipTone> = {
  not_set_up: 'neutral', setting_up: 'info', taking_payments: 'good', needs_attention: 'warn', disconnected: 'neutral',
};

/** The card's read. Null when online payments are not offered here (switch off, plan, or a role that can't see them). */
export function loadPayouts(orgSlug: string): Promise<PayoutsView | null> {
  return fetch(`/api/admin/payouts?orgSlug=${encodeURIComponent(orgSlug)}`, { credentials: 'same-origin' })
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null);
}

async function post(orgSlug: string, body: Record<string, unknown>, manualCode = false): Promise<{ url?: string | null; error?: string }> {
  // org-slug-ok: sent in the body
  const res = await fetch('/api/admin/payouts', {
    method: 'POST', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(manualCode ? { [CODE_AGAIN_MANUAL_HEADER]: 'manual' } : {}) },
    body: JSON.stringify({ orgSlug, ...body }),
  });
  const data = await res.json().catch(() => ({}));
  // The code rides on the error, so a caller can tell "ask for the billing address" (Part 2b) from a sentence to show.
  if (!res.ok) throw Object.assign(new Error(data.error ?? 'Something went wrong. Try again.'), { code: data.code });
  return data;
}

/** The "Refund policy" card on the same page, from this card: its heading, or its box to write the first policy in. Where the
 *  policy is a row that opens its own window (Club seats Stage 2), the caller's `onOpenRefund` opens it instead. */
function goToRefundCard(write: boolean) {
  const heading = document.getElementById('settings-refund');
  if (!heading) return;
  heading.scrollIntoView({ block: 'start' });
  const box = write ? heading.closest('section')?.querySelector<HTMLTextAreaElement>('textarea[data-refund-policy]') : null;
  (box ?? heading).focus({ preventScroll: true });
}

/** The page reads the card's view with everything else and hands it in (`loadPayouts`), so the card never appears a beat late. */
export default function PayoutsCard({ orgSlug, clubName, home, initial, policySaves = 0, asWindow, onOpenRefund, onChanged }: {
  orgSlug: string; clubName: string; home: PayoutsHome; initial: PayoutsView | null;
  /** Counts the saves on the "Refund policy" card above: each one reads this card again. */
  policySaves?: number;
  /** Club seats Stage 2 (ruling 4): the card as a RECORD WINDOW (Accounting › Setup, or Settings without Accounting). Its pencil
   *  becomes the window's; the eyebrow carries the chips; "Who does what" stays folded at its foot. Absent: the card on a page
   *  (a Tournament plan's own Online payments page). */
  asWindow?: { onClose: () => void };
  /** Where the refund policy is its own row and window: "See Refund policy" and "Write the refund policy" open it. */
  onOpenRefund?: (write: boolean) => void;
  /** The card's state changed (a save, a disconnect, the terms agreed): the row behind the window reads it again. */
  onChanged?: (view: PayoutsView) => void;
}) {
  // League and Club name families and teams; Tournament Plus names teams (copy 12a §20, 12b).
  const W = payoutsWords(home);
  const [view, setView] = useState<PayoutsView | null>(initial);
  const [opening, setOpening] = useState(false);
  const openingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  // The dashboard asked for a code first (Board Ready two-step, Part 2): its Stripe tab could not wait behind the window.
  const [codeTaken, setCodeTaken] = useState(false);
  const [before, setBefore] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [editing, setEditing] = useState(false);
  // 12d-2 Part 4 (words §5.3): the terms window asks again. Reading the terms agreed to is a link to that version's page.
  const [termsWindow, setTermsWindow] = useState<'agree' | null>(null);

  const reload = useCallback(async () => {
    const v = await loadPayouts(orgSlug);
    setView(v);
  }, [orgSlug]);
  // Every change to what the card shows reaches the row behind its window (Accounting › Setup), from an effect, never from
  // inside a state update (/review 2B: that told another component during this one's render).
  useEffect(() => { if (view) onChanged?.(view); }, [view, onChanged]);
  const openRefund = (write: boolean) => (onOpenRefund ? onOpenRefund(write) : goToRefundCard(write));

  // A save on the Refund policy card: read again, so the two cards never show different words. A failed read keeps what is
  // shown (it never takes the card away).
  useEffect(() => {
    if (!policySaves) return;
    let stale = false;
    // The two fee choices are changed on this card only: a read that set off before one was saved never puts the old back.
    void loadPayouts(orgSlug).then(v => {
      if (v && !stale) setView(old => (old ? { ...v, feePayer: old.feePayer, sponsorFeePayer: old.sponsorFeePayer } : v));
    });
    return () => { stale = true; };
  }, [policySaves, orgSlug]);

  // Back from Stripe: the browser restores this page from its cache with "Opening Stripe…" still on. Clear it.
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) { openingRef.current = false; setOpening(false); }
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);

  if (!view) return null;
  const { state, isOwner } = view;

  /** Onboarding returns here; the Express Dashboard opens alongside the organizer's unchanged page. */
  async function goToStripe(action: 'continue' | 'dashboard') {
    if (openingRef.current) return;
    openingRef.current = true;
    setOpening(true);
    setError(null);
    setCodeTaken(false);
    let stripeTab: Window | null = null;
    try {
      // Inside the store app the phone's secure tab opens Stripe (no browser tab to reserve; lib/leave-for-stripe.ts).
      if (action === 'dashboard' && !opensInSecureTab()) {
        // Reserve the tab during the click, before any await (Safari/mobile popup blockers).
        // Keep its handle for failure cleanup; window.open's noopener feature would return null.
        stripeTab = window.open('about:blank', '_blank');
        if (!stripeTab) throw new Error('Allow pop-ups for this site, then try again.');
        stripeTab.opener = null;
      }
      // The dashboard's tab is already open, so the code window must not open behind it: the tab closes, the window asks,
      // and the next press opens Stripe (a new tab needs a press of its own). Onboarding stays in this tab: the window
      // answers it in place.
      let url: string | null | undefined;
      try {
        ({ url } = await post(orgSlug, { action }, action === 'dashboard'));
      } catch (e) {
        const refusal = (e as { code?: string }).code;
        if (stripeTab && (refusal === TWO_STEP_FRESH_CODE || refusal === TWO_STEP_CODE_REFUSAL)) {
          stripeTab.close();
          stripeTab = null;
          if (await askForCodeAgain(refusal === TWO_STEP_FRESH_CODE ? 'fresh' : 'reask')) setCodeTaken(true);
          return;
        }
        throw e;
      }
      if (stripeTab) {
        if (!url) throw new Error('Something went wrong. Try again.');
        if (!stripeTab.closed) {
          // Navigate the reserved tab without a Referer or access back to the organizer's tab.
          const link = stripeTab.document.createElement('a');
          link.href = url;
          link.target = '_self';
          link.rel = 'noopener noreferrer';
          link.referrerPolicy = 'no-referrer';
          stripeTab.document.body.appendChild(link);
          link.click();
        }
      } else if (url) void leaveForStripe(url);
      else { openingRef.current = false; setOpening(false); await reload(); }
    } catch (e) {
      stripeTab?.close();
      setError(e instanceof Error ? e.message : String(e));
      openingRef.current = false;
      setOpening(false);
    } finally {
      if (action === 'dashboard') {
        openingRef.current = false;
        setOpening(false);
      }
    }
  }

  // A wound-down club (the plan no longer offers online payments) is not told a policy turns them back on (/review).
  const forPolicy = state === 'needs_attention' && !!view.pausedForPolicy && !view.windDown;
  const primary = () => {
    if (forPolicy && view.policyElsewhere) openRefund(true);
    else if (forPolicy) setEditing(true);
    else if (state === 'not_set_up' || state === 'disconnected') setBefore(true);
    else if (state === 'taking_payments') void goToStripe('dashboard');
    else void goToStripe('continue');
  };

  const body =
    state === 'not_set_up' ? W.notSetUp.lead
      : state === 'setting_up' ? W.settingUpBody(formatStoredDate(view.connectedAt, { withYear: false }))
        : state === 'taking_payments' ? W.takingBody(clubName)
          : state === 'needs_attention'
            ? forPolicy ? W.policyNeedsBody : (view.paymentsOn ? W.needsBodyStillOn(view.deadline ? formatStoredDate(view.deadline, { withYear: false }) : null) : W.needsBody)
            : W.disconnectedBody(formatStoredDate(view.disconnectedAt, { withYear: false }), view.disconnectedBy);
  const hasRecord = state === 'setting_up' || state === 'taking_payments' || state === 'needs_attention';
  // 12d-2 (ask 4, the drawing's wind-down card): the plan no longer offers online payments, but the account stays connected —
  // refunds, disputes and payouts carry on, and nothing here sets up again (that needs the plan).
  // Only a club that was taking payments reads as the wind-down card; Stripe asking for something (needs attention,
  // setting up) keeps its own words and pill, with the wind-down line beside them (/review of Part 3).
  const wind = !!view.windDown && state === 'taking_payments';
  const windLine = !!view.windDown && (state === 'needs_attention' || state === 'setting_up');
  const WD = LEAVING_WORDS.windDown;
  const showPrimary = !view.windDown || hasRecord;
  // Payouts card redraw (drawings tabs 1-2): a taking-payments card says where payouts go and what receipts say as record rows
  // instead of a paragraph, and while the record is being edited the Stripe door and Disconnect step aside.
  const payoutRows = state === 'taking_payments' && !wind;
  const editingRecord = editing && isOwner && hasRecord;
  // The review's call: a card that is setting up or needs attention keeps its primary button while editing (it is the owner's
  // way forward); only the taking-payments card's "Open Stripe" steps aside. Disconnect steps aside in all three.
  // Paused for the policy: the button IS "write it", so it steps aside once the record is open.
  const hidePrimary = editingRecord && (state === 'taking_payments' || (forPolicy && !view.policyElsewhere));

  const chips = (
    <>
      <RepChip tone={wind ? 'neutral' : PILL_TONE[state]}>{wind ? WD.pill : W.pill[state]}</RepChip>
      {view.testMode && <RepChip tone="info">{W.testChip}</RepChip>}
    </>
  );
  const titleText = wind ? WD.title : state === 'needs_attention' && view.paymentsOn ? W.needsTitleStillOn : W.title[state];
  const canEditRecord = hasRecord && isOwner;
  // Club seats Stage 2 (ruling 2): whoever reads it but can't turn it on is told who can, by name, and where.
  const ownerOnlyLine = W.ownerOnly(view.setupPath ?? W.eyebrow, view.ownerName ?? null, home);

  const content = (
    <>
        {view.testMode && <p className={ck.hint}>{W.testLine}</p>}
        {/* 12d-2 Part 4 (words §5.2, ask 6): the terms changed — a notice, payments stay on. The owner's. */}
        {isOwner && view.terms?.standing === 'stale' && state !== 'disconnected' && (
          <div className={`${ck.notice} ${ck.noticeWarn}`} role="status">
            <div className={ck.noticeBody}>
              {(view.terms.eventsClosed ? TERMS_WORDS.noticeBodyEvents : TERMS_WORDS.noticeBody)(longDay(view.terms.currentVersionDate))}{' '}
              <button type="button" className={pc.linkButton} onClick={() => setTermsWindow('agree')}>{TERMS_WORDS.readAndAgree}</button>
            </div>
          </div>
        )}
        {view.ending && (
          <div className={`${ck.notice} ${ck.noticeWarn}`} role="status">
            <div className={ck.noticeBody}><b>{view.ending.title}</b> {view.ending.body}</div>
          </div>
        )}
        {/* GST/HST Stage 2 Part 2b (owner ruling A): connected before payouts asked for the address. Saving it reads the card
            again, and the line goes. */}
        {isOwner && view.addressMissing && <AddressMissingLine orgSlug={orgSlug} />}
        {!payoutRows && <p className={pc.body}>{wind ? `${WD.body} ${LEAVING_WORDS.move.connected}` : body}</p>}
        {windLine && <p className={ck.hint}>{WD.title}. {WD.body}</p>}
        {/* The record's fee row carries the rates, so the line shows only where there is no record yet. */}
        {state === 'not_set_up' && !view.windDown && (
          <dl className={pc.record}>
            <div className={pc.recordRow}>
              <dt>{W.record.feeLabel}</dt>
              <dd>
                {W.record.feeRates(view.rateLabel, view.bankRateLabel ?? null)}
                <span className={`${ck.hint} ${pc.otherFees}`}>{W.notSetUp.feeWho}</span>
              </dd>
            </div>
            <div className={pc.recordRow}>
              <dt>{W.notSetUp.askLabel}</dt>
              <dd>{W.notSetUp.askValue}</dd>
            </div>
          </dl>
        )}
        {hasRecord && (
          <PayoutsRecord orgSlug={orgSlug} home={home} view={view} editing={editing && isOwner}
            onSaved={next => setView(v => (v ? { ...v, ...next } : v))}
            onTerms={setTermsWindow} clubName={clubName} payoutRows={payoutRows} openRefund={openRefund} />
        )}

        {isOwner ? (showPrimary && !hidePrimary && (
          <div className={pc.actions}>
            <button type="button" className="btn btn-lime" onClick={primary} disabled={opening}>
              {opening ? W.opening : forPolicy ? W.writePolicy : W.button[state]}
              {state === 'taking_payments' && <>
                <ExternalLink size={14} aria-hidden />
                <span className="sr-only"> (opens in a new tab)</span>
              </>}
            </button>
          </div>
        )) : (
          state !== 'taking_payments' && (asWindow
            ? <Callout tone="info" role="note">{ownerOnlyLine}</Callout>
            : <p className={ck.hint}>{ownerOnlyLine}</p>)
        )}
        {error && <p className={`${ck.notice} ${ck.noticeBad}`} role="alert">{error}</p>}
        {!error && codeTaken && <p className={`${ck.notice} ${ck.noticeGood}`} role="status">Code accepted. Press the button again to open Stripe.</p>}

        {/* 12d-2 (words §3.3): the payouts list, collapsed, for a club without Accounting — before Disconnect, which still
            ends the card's body. */}
        {isOwner && view.everConnected && view.hasAccounting === false && <PayoutsDisclosure orgSlug={orgSlug} />}

        {/* Stage 3 Session B (U7, ruled Ask 2): who does what, by job, closed by default — above Disconnect, which still ends
            the card. The payouts list's own disclosure, worn as is. */}
        {!view.windDown && <WhoDoesWhat home={home} />}

        {isOwner && !editingRecord && (state === 'taking_payments' || state === 'needs_attention' || state === 'setting_up') && (
          <div className={pc.recordEnd}>
            <RecordAction icon={<Unplug size={13} aria-hidden />} onClick={() => setDisconnecting(true)}>{W.rareDisconnect}</RecordAction>
          </div>
        )}
    </>
  );

  return (
    <>
      {asWindow ? (
        // The record window (Club seats Stage 2, ruling 4): the card's pencil is the window's; the eyebrow carries the chips.
        <KitDialog kind="form" record size="medium" onClose={asWindow.onClose}
          eyebrow={<span className={pc.windowEyebrow}>{W.eyebrow}{chips}</span>}
          title={titleText}
          edit={canEditRecord ? { editing, label: editing ? W.record.done : W.record.edit, onToggle: () => setEditing(e => !e) } : undefined}>
          <div className={pc.windowBody}>{content}</div>
        </KitDialog>
      ) : (
        <section className={styles.card} aria-labelledby="settings-payouts" id="payouts">
          <div className={pc.head}>
            <span className={pc.eyebrow}>{W.eyebrow}</span>
            {chips}
            {canEditRecord && (
              <button
                type="button"
                className={pc.pencil}
                aria-label={editing ? W.record.done : W.record.edit}
                aria-pressed={editing}
                onClick={() => setEditing(e => !e)}
              >
                {editing ? <Check size={18} aria-hidden /> : <Pencil size={18} aria-hidden />}
              </button>
            )}
          </div>
          <h2 id="settings-payouts" className={styles.cardTitle}>{titleText}</h2>
          {content}
        </section>
      )}

      {before && (
        <BeforeWindow
          orgSlug={orgSlug}
          home={home}
          clubName={clubName}
          view={view}
          onClose={() => setBefore(false)}
        />
      )}
      {termsWindow && (
        <TermsWindow
          orgSlug={orgSlug}
          clubName={clubName}
          termsHref={view.termsHref}
          onClose={() => setTermsWindow(null)}
          onAgreed={async () => { setTermsWindow(null); await reload(); }}
        />
      )}
      {disconnecting && (
        <DisconnectWindow
          orgSlug={orgSlug}
          home={home}
          view={view}
          onClose={() => setDisconnecting(false)}
          onDone={async () => { setDisconnecting(false); setEditing(false); await reload(); }}
        />
      )}
    </>
  );
}

/** GST/HST Stage 2 Part 2b (owner ruling A): the line and its Billing address window. Mounted only while the address is
 *  missing, so the card reads no address otherwise. Saving reads the card again, and the line goes. */
function AddressMissingLine({ orgSlug }: { orgSlug: string }) {
  const address = useBillingAddressGate({ orgSlug });
  // Saving gives the gate the address, and the line goes at once. No card reload: Cancel then changes nothing, and a failed
  // reload can never blank the card (/review 2026-11-05). The card's own next read agrees (addressMissing false).
  if (address.location) return null;
  return (
    <>
      {/* The action opens a window, so it is the outlined button at the callout's right end, not an olive link. */}
      <Callout tone="warn" role="status"
        action={<button type="button" className="btn btn-outline" onClick={() => address.edit()}>{BILLING_ADDRESS_FORM_WORDS.title}</button>}>
        {PAYOUTS_ADDRESS_WORDS.missing}
      </Callout>
      {address.dialog}
    </>
  );
}

/** The record (copy §4): reads first; the card's pencil flips it whole. The fee choice and the policy autosave and tell nobody. */
function PayoutsRecord({ orgSlug, home, view, editing, onSaved, onTerms, clubName, payoutRows, openRefund }: {
  orgSlug: string; home: PayoutsHome; view: PayoutsView; editing: boolean; onSaved: (next: Partial<PayoutsView>) => void;
  /** The refund policy's own card or window (`PayoutsCard`'s `openRefund`). */
  openRefund: (write: boolean) => void;
  onTerms: (mode: 'agree') => void;
  /** The club's name for "Receipts say", and whether this state says where payouts go as rows (taking payments). */
  clubName: string; payoutRows: boolean;
}) {
  const stale = view.terms?.standing === 'stale';
  const W = payoutsWords(home);
  const [policy, setPolicy] = useState(view.refundPolicy);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSent, setLastSent] = useState<Record<string, unknown> | null>(null);
  // Required (owner 2026-11-17): a blank policy is never sent — the words come back, and the line says why.
  const [blankRefused, setBlankRefused] = useState(false);

  async function save(change: { feePayer?: OnlineFeePayer; sponsorFeePayer?: SponsorFeePayer; refundPolicy?: string }) {
    setLastSent(change);
    setSaving(true);
    setError(null);
    try {
      // org-slug-ok: sent in the body
      const res = await fetch('/api/admin/payouts', {
        method: 'PATCH', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orgSlug, ...change }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Couldn’t save');
      onSaved({
        ...(change.feePayer ? { feePayer: change.feePayer } : {}),
        ...(change.sponsorFeePayer ? { sponsorFeePayer: change.sponsorFeePayer } : {}),
        ...(change.refundPolicy !== undefined ? {
          refundPolicy: change.refundPolicy.trim(),
          // Paused for the policy alone means Stripe has payments on and wants nothing: written, the club takes payments again.
          // Stripe may still want something while payments stay on (/review): then the card reads its "still on" words.
          ...(view.pausedForPolicy ? { pausedForPolicy: false, paymentsOn: true, state: view.requirementsDue > 0 ? 'needs_attention' as const : 'taking_payments' as const } : {}),
        } : {}),
      });
      setDirty(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t save');
    } finally {
      setSaving(false);
    }
  }

  // Payouts card redraw (drawings tabs 1-2): read and edit are the SAME rows in the same order, so the card keeps its shape
  // when the pencil flips it. Rows nobody can edit stay, quieter; the other-Stripe-fees line is a footnote under the rows in both.
  const policyId = useId();
  const policyHintId = useId();
  const rates = W.record.feeRates(view.rateLabel, view.bankRateLabel ?? null);
  // Board Ready Stage 6 (round 2 tab 1, RELABELLED): beside the sponsorships row the shipped row names what it covers.
  const SP = SPONSORSHIPS_WORDS.payouts;
  const feeLabel = view.sponsorshipsOnPlan ? SP.registrationsLabel : W.record.feeLabel;
  const whereRows = payoutRows && (
    <>
      <div className={pc.recordRow}>
        <dt>{W.record.payoutsToLabel}</dt>
        <dd>{W.record.payoutsToValue}</dd>
      </div>
      <div className={pc.recordRow}>
        <dt>{W.record.receiptsLabel}</dt>
        <dd>{W.record.receiptsValue(clubName)}</dd>
      </div>
    </>
  );
  // 12d-1 words §3.4: the footnote under the record.
  const otherFees = <p className={`${ck.hint} ${pc.otherFees}`}>{W.record.otherFees}</p>;
  // The policy as this card reads it where the Refund policy card writes it (2026-11-30, tab 2): the words, the sources with
  // their own, and the way up. With no source words it reads as it always did; while editing it says where to change it.
  const ownLine = view.policyElsewhere ? ownWordsLine(view.ownWordSources ?? []) : null;
  const policyRead = (door: string | null) => (
    <>
      {view.refundPolicy ? view.refundPolicy : <span className={ck.hint}>{W.record.policyEmpty}</span>}
      {door && (
        <span className={`${ck.hint} ${pc.otherFees}`}>
          {ownLine ? `${ownLine} ` : ''}
          <button type="button" className={`${pc.linkButton} ${pc.policyDoor}`} onClick={() => openRefund(false)}>{door}</button>
        </span>
      )}
    </>
  );

  if (!editing) {
    return (
      <>
        <dl className={pc.record}>
          {whereRows}
          <div className={pc.recordRow}>
            <dt>{feeLabel}</dt>
            <dd>
              {W.record.feeRead[view.feePayer]}
              <span className={`${ck.hint} ${pc.otherFees}`}>{rates}</span>
            </dd>
          </div>
          {view.sponsorshipsOnPlan && (
            <div className={pc.recordRow}>
              <dt>{SP.sponsorshipsLabel}</dt>
              <dd>{SP.read[view.sponsorFeePayer ?? 'club']}</dd>
            </div>
          )}
          <div className={pc.recordRow}>
            <dt>{W.record.policyLabel}</dt>
            <dd>{policyRead(ownLine ? W.record.seePolicy : null)}</dd>
          </div>
          {view.terms && <TermsRow terms={view.terms} onTerms={onTerms} />}
        </dl>
        {otherFees}
      </>
    );
  }

  return (
    <>
      <dl className={pc.record}>
        {whereRows}
        <div className={pc.recordRow}>
          <dt>{feeLabel}</dt>
          <dd>
            <fieldset className={pc.choice}>
              <legend className="sr-only">{W.record.feeEditLabel}</legend>
              {/* 12d-2 (words §5.2 `terms.refuse.fee`): the choice waits for the current terms — the line replaces it. */}
              {stale && (
                <p className={ck.hint}>
                  {TERMS_WORDS.refuseFee}{' '}
                  <button type="button" className={pc.linkButton} onClick={() => onTerms('agree')}>{TERMS_WORDS.readAndAgree}</button>
                </p>
              )}
              {!stale && (['family', 'club'] as const).map(p => (
                <label key={p} className={pc.choiceRow}>
                  <input type="radio" name="payouts-fee-payer" checked={view.feePayer === p} disabled={saving} onChange={() => void save({ feePayer: p })} />
                  <span>
                    <span className={pc.choiceName}>{W.record.choice[p]}</span>
                    <span className={ck.hint}>{W.record.choiceHint[p]}</span>
                  </span>
                </label>
              ))}
              <p className={ck.hint}>{rates}</p>
              <p className={ck.hint}>{W.record.feeChangeNote}</p>
              {/* Board Ready Stage 6, round 2 ask 9: the card networks' limit, a hint only (the registration ruling stands). */}
              <p className={ck.hint}>{SP.registrationCapHint}</p>
            </fieldset>
          </dd>
        </div>
        {view.sponsorshipsOnPlan && (
          <div className={pc.recordRow}>
            <dt>{SP.sponsorshipsLabel}</dt>
            <dd>
              <fieldset className={pc.choice}>
                <legend className="sr-only">{SP.sponsorshipsLabel}</legend>
                {stale && (
                  <p className={ck.hint}>
                    {TERMS_WORDS.refuseFee}{' '}
                    <button type="button" className={pc.linkButton} onClick={() => onTerms('agree')}>{TERMS_WORDS.readAndAgree}</button>
                  </p>
                )}
                {/* The payer's option first, as the shipped row orders it; "The club pays it" is the default (ask 3). */}
                {!stale && SPONSOR_FEE_PAYERS.map(p => (
                  <label key={p} className={pc.choiceRow}>
                    <input type="radio" name="payouts-sponsor-fee-payer" checked={(view.sponsorFeePayer ?? 'club') === p} disabled={saving}
                      onChange={() => void save({ sponsorFeePayer: p })} />
                    <span>
                      <span className={pc.choiceName}>{p === 'sponsor' ? SP.sponsorPays : SP.clubPays}</span>
                      <span className={ck.hint}>{p === 'sponsor' ? SP.sponsorPaysHint : SP.clubPaysHint}</span>
                    </span>
                  </label>
                ))}
                <p className={ck.hint}>{SP.capHint}</p>
                <p className={ck.hint}>{SP.refundHint}</p>
                <p className={ck.hint}>{SP.cardOnlyHint}</p>
              </fieldset>
            </dd>
          </div>
        )}
        {view.policyElsewhere ? (
          <div className={pc.recordRow}>
            <dt>{W.record.policyLabel}</dt>
            <dd>{policyRead(W.record.changePolicy)}</dd>
          </div>
        ) : (
        <div className={pc.recordRow}>
          <dt id={policyId}>{W.record.policyLabel}</dt>
          <dd>
            <textarea
              className={ck.textarea}
              aria-labelledby={policyId}
              aria-describedby={policyHintId}
              rows={2}
              maxLength={300}
              value={policy}
              placeholder={W.record.policyPlaceholder}
              onChange={e => { setPolicy(e.target.value); setDirty(true); setBlankRefused(false); }}
              onBlur={() => {
                if (!dirty) return;
                if (!policy.trim()) { setPolicy(view.refundPolicy); setDirty(false); setBlankRefused(true); return; }
                void save({ refundPolicy: policy });
              }}
            />
            <p id={policyHintId} className={`${ck.hint} ${pc.fieldHint}`}>{blankRefused ? W.record.policyRequired : W.record.policyHint}</p>
            {/* Stage 3 Session B (U5): the product shows the policy, and never applies it. */}
            <p className={`${ck.hint} ${pc.fieldHint}`}>{view.pricedEvents ? W.refundNotAppliedEvents : W.refundNotApplied}</p>
          </dd>
        </div>
        )}
        {view.terms && <TermsRow terms={view.terms} onTerms={onTerms} />}
      </dl>
      {otherFees}
      <SavePill saving={saving} dirty={dirty} error={error} onRetry={() => { if (lastSent) void save(lastSent as never); }} />
    </>
  );
}

/** "Before you set up payouts" (copy §3): the fee, who pays it, where the money goes, refunds, the terms — then Stripe. */
function BeforeWindow({ orgSlug, home, clubName, view, onClose }: { orgSlug: string; home: PayoutsHome; clubName: string; view: PayoutsView; onClose: () => void }) {
  const W = payoutsWords(home);
  const [feePayer, setFeePayer] = useState<OnlineFeePayer>(view.feePayer);
  const [agreed, setAgreed] = useState(false);
  // Required (owner 2026-11-17): written here, before Stripe. A reconnect starts from the club's earlier words. Until the
  // owner types here the box follows the card, which reads again after a save on the Refund policy card above: opening this
  // window straight from that box must never send the old words back over the new ones.
  const [typed, setTyped] = useState<string | null>(null);
  const policy = typed ?? view.refundPolicy;
  const policyId = useId();
  const policyHintId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // GST/HST Stage 2 Part 2b (Ask 8): the club's billing address before Stripe. The window REPLACES this one while open (as
  // the plan move does) — this component stays mounted, so the fee choice and the terms tick survive it — and saving goes
  // straight on into the connect.
  const address = useBillingAddressGate({ orgSlug });
  // /review 2026-11-05: the press waits on the address read, so `busy` comes a beat late. One connect at a time, and none
  // once this window has closed (Cancel pressed while the read was out).
  const inFlight = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  // Back from Stripe: the page returns from the browser's cache with the window still "Opening Stripe…". Free it.
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) { inFlight.current = false; setBusy(false); }
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);

  async function go() {
    if (inFlight.current || !alive.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      // The version this window showed: the server refuses the connect if the payments terms moved meanwhile (6.3 A6).
      const { url } = await post(orgSlug, { action: 'connect', feePayer, refundPolicy: policy.trim(), agreeToTerms: true, termsVersion: PAYMENTS_TERMS_VERSION });
      if (url) void leaveForStripe(url);
      else window.location.reload();
    } catch (e) {
      inFlight.current = false;
      setBusy(false);
      // The server's own check (an address that stopped being valid, or another tab): the window, not an error.
      if (isAddressRefusal(e)) { address.refused(() => void go()); return; }
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  // The window takes this one's place only once it can draw. A failed address read leaves the gate asking with nothing to
  // show (/review 2026-11-05): this window stays, says so, and the next press reads again.
  if (address.open && address.dialog) return address.dialog;
  const readFailed = address.open && !address.dialog;

  return (
    <KitDialog
      kind="form"
      title={W.before.title}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>{W.before.cancel}</button>
          {/* 12d-2 (ask 6): absent until the box is ticked and the refund policy written (owner 2026-11-17), never disabled. */}
          {agreed && !!policy.trim() && (
            <button type="button" className="btn btn-lime" onClick={() => address.ensure(() => void go())} disabled={busy}>
              {busy ? W.opening : W.before.continue}
            </button>
          )}
        </>
      }
    >
      <div className={pc.before}>
        <section>
          <h3 className={ck.label}>{W.before.costLabel}</h3>
          <p>{W.before.costRate(view.rateLabel, view.bankRateLabel ?? null)}</p>
          <p className={ck.hint}>{W.before.otherFees}</p>
          <p className={ck.hint}>{W.before.costExample(money(view.example.baseCents / 100), money(view.example.feeCents / 100),
            view.example.bankFeeCents != null ? money(view.example.bankFeeCents / 100) : null)}</p>
          <p className={ck.hint}>{W.before.stripeTerms}</p>
        </section>
        <fieldset className={pc.choice}>
          <legend className={ck.label}>{W.before.whoLabel}</legend>
          {/* League and Club: what this choice covers, and that sponsorships have their own (2026-11-30, tab 3). */}
          {home === 'club' && <p className={ck.hint}>{W.before.whoCovers(view.sponsorshipsOnPlan ? view.sponsorFeePayer ?? 'club' : null)}</p>}
          <label className={pc.choiceRow}>
            <input type="radio" name="before-fee-payer" checked={feePayer === 'family'} onChange={() => setFeePayer('family')} />
            <span><span className={pc.choiceName}>{W.before.whoTeams}</span><span className={ck.hint}>{W.before.whoTeamsHint}</span></span>
          </label>
          <label className={pc.choiceRow}>
            <input type="radio" name="before-fee-payer" checked={feePayer === 'club'} onChange={() => setFeePayer('club')} />
            <span><span className={pc.choiceName}>{W.before.whoClub}</span><span className={ck.hint}>{W.before.whoClubHint}</span></span>
          </label>
          <p className={ck.hint}>{W.before.whoChangeLater}</p>
        </fieldset>
        <section>
          <h3 className={ck.label}>{W.before.moneyLabel}</h3>
          <p>{W.before.moneyBody}</p>
        </section>
        {/* Stage 3 Session B (U2, drawing tab 2 C): connecting changes every priced event. League and Club, paid events open. */}
        {view.pricedEvents && (
          <section>
            <h3 className={ck.label}>{W.before.pricedLabel}</h3>
            <p>{W.before.pricedBody}</p>
          </section>
        )}
        <section>
          <h3 className={ck.label}>{W.before.refundsLabel}</h3>
          <p>{W.before.refundsBody}</p>
          <label htmlFor={policyId} className={ck.label}>{W.before.policyLabel}</label>
          <textarea
            id={policyId}
            className={ck.textarea}
            aria-describedby={policyHintId}
            rows={2}
            maxLength={300}
            value={policy}
            placeholder={W.record.policyPlaceholder}
            onChange={e => setTyped(e.target.value)}
          />
          <p id={policyHintId} className={`${ck.hint} ${pc.fieldHint}`}>{W.before.policyHint}</p>
          <p className={`${ck.hint} ${pc.fieldHint}`}>{view.pricedEvents ? W.refundNotAppliedEvents : W.refundNotApplied}</p>
        </section>
        <label className={pc.terms}>
          <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} />
          <span>{W.before.termsCheckbox(clubName)}</span>
        </label>
        {/* The Payments Terms (published 2026-11-24): the very version this tick records, in a new tab so the refund policy
            typed above is not lost. The address comes from the server (the legal-links helper), never typed here. */}
        <a className={pc.linkButton} href={view.termsHref} target="_blank" rel="noopener noreferrer">{W.before.termsLink}</a>
        {error && <p className={`${ck.notice} ${ck.noticeBad}`} role="alert">{error}</p>}
        {!error && readFailed && <p className={`${ck.notice} ${ck.noticeBad}`} role="alert">{PAYOUTS_ADDRESS_WORDS.readFailed}</p>}
      </div>
    </KitDialog>
  );
}

/** "Payments terms" (words §5.1): agreed, to the draft, or behind — with the one door each reads. Agreed: "Read the terms" opens
 *  the published version THAT owner agreed to, in a new tab (2026-11-24). */
function TermsRow({ terms, onTerms }: { terms: NonNullable<PayoutsView['terms']>; onTerms: (mode: 'agree') => void }) {
  const day = longDay(terms.agreedAt);
  const version = terms.agreedVersionDate ? longDay(terms.agreedVersionDate) : null;
  const words = terms.standing === 'stale' ? TERMS_WORDS.rowStale(terms.agreedBy, day, version)
    : terms.standing === 'agreed' && version ? TERMS_WORDS.rowAgreed(terms.agreedBy, day, version)
      : TERMS_WORDS.rowDraft(terms.agreedBy, day);
  return (
    <div className={pc.recordRow}>
      <dt>{TERMS_WORDS.rowLabel}</dt>
      <dd>
        {words}
        {terms.standing === 'stale'
          ? <> · <button type="button" className={pc.linkButton} onClick={() => onTerms('agree')}>{TERMS_WORDS.readAndAgree}</button></>
          : terms.standing === 'agreed' && terms.agreedHref
            ? <> · <a className={pc.linkButton} href={terms.agreedHref} target="_blank" rel="noopener noreferrer">{TERMS_WORDS.readTerms}</a></>
            : null}
      </dd>
    </div>
  );
}

/** "The new payments terms" (words §5.3): the terms' own summary (left out while empty), the link to the version being agreed
 *  to (a new tab; the published page, never a copy), the box — and Agree, ABSENT until the box is ticked (ask 6). */
export function TermsWindow({ orgSlug, clubName, termsHref, onClose, onAgreed }: {
  orgSlug: string; clubName: string; termsHref: string; onClose: () => void; onAgreed: () => void;
}) {
  const W = payoutsWords('club');
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function agree() {
    setBusy(true);
    setError(null);
    try {
      await post(orgSlug, { action: 'agree_terms', agreeToTerms: true, termsVersion: PAYMENTS_TERMS_VERSION });
      setDone(true);
      onAgreed();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }
  return (
    <KitDialog
      kind="form"
      title={TERMS_WORDS.windowTitle}
      onClose={onClose}
      busy={busy}
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>{TERMS_WORDS.later}</button>
          {agreed && (
            <button type="button" className="btn btn-lime" onClick={() => void agree()} disabled={busy}>
              {busy ? TERMS_WORDS.working : TERMS_WORDS.agree}
            </button>
          )}
        </>
      )}
    >
      <div className={pc.before}>
        {PAYMENTS_TERMS_SUMMARY && (
          <section>
            <h3 className={ck.label}>{TERMS_WORDS.changedHeading}</h3>
            <p>{PAYMENTS_TERMS_SUMMARY}</p>
          </section>
        )}
        <section>
          <h3 className={ck.label}>{TERMS_WORDS.termsHeading}</h3>
          <a className={pc.linkButton} href={termsHref} target="_blank" rel="noopener noreferrer">{TERMS_WORDS.readTerms}</a>
        </section>
        <label className={pc.terms}>
          <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} disabled={busy} />
          <span>{W.before.termsCheckbox(clubName)}</span>
        </label>
        {done && <p className={ck.hint} role="status">{TERMS_WORDS.done}</p>}
        {error && <p className={`${ck.notice} ${ck.noticeBad}`} role="alert">{error}</p>}
      </div>
    </KitDialog>
  );
}

/** "Who does what" (Stage 3 Session B, U7; drawing tab 4): four lines by job, in the payouts list's disclosure, closed every
 *  time the card opens. Tournament Plus says teams and tournaments; League and Club name every program. */
function WhoDoesWhat({ home }: { home: PayoutsHome }) {
  const D = payoutsWords(home).whoDoes;
  return (
    <details className={dl.disclosure}>
      <summary className={dl.disclosureHead}><span className={dl.disclosureTitle}>{D.summary}</span></summary>
      <dl className={`${pc.whoDoes} ${dl.disclosureBody}`}>
        {D.rows.map(r => (
          <div key={r.label} className={pc.recordRow}>
            <dt>{r.label}</dt>
            <dd>{r.body}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

/** "October 27, 2026" — a stored day or moment, long (the words' {dateLong}). */
function longDay(value: string | null | undefined): string {
  return formatStoredDate(value ?? null, { longMonth: true });
}

/** Disconnect (copy §5): asks, with how many teams still owe. Stops new payments; nothing already paid changes. */
function DisconnectWindow({ orgSlug, home, view, onClose, onDone }: {
  orgSlug: string; home: PayoutsHome; view: PayoutsView; onClose: () => void; onDone: () => void;
}) {
  const L = LEAVING_WORDS.disconnect;
  const counted = view.teamsStillOwing != null;
  const clearing = view.debitsClearing ?? 0;
  const pages = view.openPages ?? 0;
  const disputes = view.openDisputes ?? 0;
  const inquiries = view.openInquiries ?? 0;
  const W = payoutsWords(home);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function go() {
    setBusy(true);
    try {
      await post(orgSlug, { action: 'disconnect' });
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }
  return (
    <KitDialog
      kind="question"
      title={W.disconnect.title}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>{W.disconnect.cancel}</button>
          <button type="button" className="btn btn-danger" onClick={() => void go()} disabled={busy}>{W.disconnect.confirm}</button>
        </>
      }
    >
      <p>{W.disconnect.stops}</p>
      {/* Stage 3 Session B (U2, drawing tab 2 E): and priced events go back to Hold my spots. League and Club, paid events open. */}
      {view.pricedEvents && <p>{W.disconnect.pricedEvents}</p>}
      {/* 12d-2 words §4.1: the club home counts families too (it said "No team owes" beside families still owing);
          Tournament Plus keeps its teams-only words. A count that failed is left out, never read as nobody. */}
      {counted && <p>{home === 'club' ? L.owing(view.familiesOwing ?? 0, view.teamsStillOwing ?? 0) : W.disconnect.owing(view.teamsStillOwing ?? 0)}</p>}
      {pages > 0 && <p>{L.pages(pages)}</p>}
      {clearing > 0 && <p>{W.disconnect.clearing(clearing)}</p>}
      {disputes > 0 && <p>{L.disputes(disputes, view.firstDisputeDue ? formatStoredDate(view.firstDisputeDue, { withYear: false }) : null)}</p>}
      {inquiries > 0 && <p>{L.inquiries(inquiries, view.firstInquiryDue ? formatStoredDate(view.firstInquiryDue, { withYear: false }) : null)}</p>}
      <p>{L.past}</p>
      {error && <p className={`${ck.notice} ${ck.noticeBad}`} role="alert">{error}</p>}
    </KitDialog>
  );
}
