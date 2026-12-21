'use client';
/**
 * THE CLUB'S MONEY SETTINGS, AS ROWS THAT OPEN RECORD WINDOWS (Club seats Stage 2, Session 2B; owner rulings 2026-12-19).
 *
 * One component, two homes, never both (lib/money-setup.ts):
 *   - ACCOUNTING › SETUP (ruling 1): Fiscal year, Refund policy, GST/HST, Online payments.
 *   - ORGANIZATION › SETTINGS, "Money" group, on a plan without Accounting (League Plus; owner ruling 2026-12-19, ask 2B-1):
 *     the same rows without the fiscal year (that is Accounting's).
 *
 * ⚖ ONE WAY OF SAVING (ruling 4): each row shows its saved answer in its own column and opens a record window that reads first;
 * the pencil turns the whole window into its form, ✓ in the same spot turns it back, and it saves as you go (the pill). No Done
 * foot. Online payments' one lime button still goes to Stripe.
 *
 * ⚖ WHO READS, WHO CHANGES (ruling 3; the drawing's table): every change stays with whoever makes it today. Reads widen —
 * anyone who opens Accounting reads the refund policy and the online payments card. GST/HST: the owner, an Admin and the
 * treasurer read and change it (its route's seats), shown whenever the club has Sponsorships or paid events (ruling 6).
 * The fiscal year is anyone with Accounting's, as in Budget › Tools.
 *
 * A link with `?open=<window>` (lib/money-setup.ts `moneySetupHref`) opens that row's window on arrival: every product link and
 * notice that used to send someone to Settings' cards lands here with the right window open (ruling 8). The window only opens
 * if the row is there for this seat.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useOrg } from '@/lib/org-context';
import { refundCardShows } from '@/lib/refund-words';
import { gstHstShows, isMoneySetupWindow, moneySetupPath, type MoneySetupWindow } from '@/lib/money-setup';
import { MONEY_SETUP_WORDS as W } from '@/lib/money-setup-words';
import { monthName } from '@/lib/club-money-words';
import { ClubRow, ClubRowList, ClubSection } from '../RepKit';
import KitDialog from '../KitDialog';
import { FiscalYearWindow } from '../money/FiscalYearParts';
import RefundPolicyCard, { REFUND_POLICY_WORDS, loadRefundPolicy, type RefundPolicyView } from '../RefundPolicyCard';
import GstHstCard, { GST_HST_WORDS, loadGstHst, type GstHstView } from '../GstHstCard';
import PayoutsCard, { loadPayouts, type PayoutsView } from '../PayoutsCard';
import LoadingState from '@/components/shared/LoadingState';
import ck from '../ClubKit.module.css';

/** What a row reads: `undefined` while it isn't shown to this seat, `null` when its read failed (the row says so). */
type Read<T> = T | null | undefined;

type Reads = {
  firstMonth: Read<number>;
  refund: Read<RefundPolicyView>;
  gst: Read<GstHstView>;
  payouts: Read<PayoutsView>;
};

/** The fiscal year's first month, as Budget › Tools' window reads it. Null on a failed read. */
function loadFirstMonth(orgQuery: string): Promise<number | null> {
  return fetch(`/api/admin/accounting/fiscal-years${orgQuery}`)
    .then(r => (r.ok ? r.json() : Promise.reject(new Error())))
    .then((d: { firstMonth?: unknown }) => (typeof d.firstMonth === 'number' ? d.firstMonth : null))
    .catch(() => null);
}

/** The online payments row's answer: one fact (ruling 4). */
function onlineAnswer(v: PayoutsView): string {
  if (v.windDown) return W.online.off;
  switch (v.state) {
    case 'taking_payments': return W.online.on;
    case 'setting_up': return 'Setting up';
    case 'needs_attention': return 'Needs attention';
    default: return W.online.off;
  }
}

export default function MoneySettings({ home, embedded = false }: {
  /** Where these rows are: Accounting › Setup, or Settings' Money group on a plan without Accounting. */
  home: 'accounting' | 'settings';
  /** Inside Settings: a titled group among Settings' own (no loading line of its own; nothing when it has no rows). */
  embedded?: boolean;
}) {
  const { currentOrg, userRole, canOpen } = useOrg();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const slug = currentOrg?.slug ?? '';
  const orgQuery = slug ? `?orgSlug=${encodeURIComponent(slug)}` : '';
  const path = currentOrg ? moneySetupPath(currentOrg) : '';
  const eyebrow = W.eyebrow(path);
  const isOwner = userRole === 'owner';
  const opensAccounting = canOpen('module_accounting');

  // Who sees each row (re-derived from each route's seat check, ruling 3).
  const showsFiscal = home === 'accounting' && opensAccounting;
  const showsRefund = !!currentOrg && refundCardShows(currentOrg)
    && (isOwner || (home === 'accounting' ? opensAccounting : userRole === 'admin'));
  const showsGst = !!currentOrg && gstHstShows(currentOrg) && (userRole === 'owner' || userRole === 'admin' || userRole === 'treasurer');
  const changesGst = showsGst;

  const [reads, setReads] = useState<Reads | null>(null);
  const [open, setOpen] = useState<MoneySetupWindow | null>(null);
  const [refundSaves, setRefundSaves] = useState(0);
  // The refund window opened from Online payments' "Write the refund policy": straight into its boxes, for the owner.
  const [refundWrite, setRefundWrite] = useState(false);

  useEffect(() => {
    if (!orgQuery || !userRole) return;
    let stale = false;
    void Promise.all([
      showsFiscal ? loadFirstMonth(orgQuery) : undefined,
      showsRefund ? loadRefundPolicy(orgQuery) : undefined,
      showsGst ? loadGstHst(orgQuery) : undefined,
      // The card's own read answers null where online payments aren't offered or this seat can't read them: no row then.
      loadPayouts(slug).then(v => v ?? undefined),
    ]).then(([firstMonth, refund, gst, payouts]) => { if (!stale) setReads({ firstMonth, refund, gst, payouts }); });
    return () => { stale = true; };
  }, [orgQuery, slug, userRole, showsFiscal, showsRefund, showsGst]);

  // `?open=<window>`: the window a link asked for, once the rows are read, if this seat has that row. The address loses the
  // parameter, so a refresh or Back does not open it again.
  // The last one handled is remembered, not a once-only flag, so a later link into this same page still opens its window.
  const asked = searchParams.get('open');
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!isMoneySetupWindow(asked)) { handled.current = null; return; }
    if (!reads || handled.current === asked) return;
    handled.current = asked;
    const has = asked === 'fiscal-year' ? reads.firstMonth !== undefined
      : asked === 'refund' ? reads.refund !== undefined
      : asked === 'gst-hst' ? reads.gst !== undefined
      : reads.payouts !== undefined;
    if (has) setOpen(asked);
    const rest = new URLSearchParams(searchParams.toString());
    rest.delete('open');
    router.replace(`${pathname}${rest.size ? `?${rest}` : ''}`, { scroll: false });
  }, [reads, asked, searchParams, pathname, router]);

  const reloadFirstMonth = useCallback(() => {
    // A failed re-read keeps the answer the row had (the save itself landed).
    void loadFirstMonth(orgQuery).then(m => setReads(r => (r ? { ...r, firstMonth: m ?? r.firstMonth } : r)));
  }, [orgQuery]);
  const onPayoutsChanged = useCallback((v: PayoutsView) => setReads(r => (r ? { ...r, payouts: v } : r)), []);

  if (!currentOrg || !userRole) return embedded ? null : <LoadingState label={W.loading} />;
  if (!reads) return embedded ? null : <LoadingState label={W.loading} />;
  const any = reads.firstMonth !== undefined || reads.refund !== undefined || reads.gst !== undefined || reads.payouts !== undefined;
  if (!any) return null;

  const ownerName = reads.payouts?.ownerName ?? null;
  const row = (key: MoneySetupWindow, title: string, caption: string, answer: ReactNode, read: unknown) => (read === null
    ? <ClubRow key={key} title={title} caption={caption} answer={W.answerFailed} />
    : <ClubRow key={key} as="button" aria-haspopup="dialog" onClick={() => setOpen(key)} chevron title={title} caption={caption} answer={answer} />);
  const sub = (text: string) => <span className={ck.hint}>{text}</span>;

  const rows = (
    <ClubRowList inset>
      {reads.firstMonth !== undefined && row('fiscal-year', W.fiscalYear.title, W.fiscalYear.caption,
        reads.firstMonth ? W.fiscalYear.answer(monthName(reads.firstMonth)) : null, reads.firstMonth)}
      {reads.refund !== undefined && row('refund', W.refund.title, W.refund.caption,
        reads.refund?.policy ? W.refund.written : <><span>{W.refund.none}</span>{sub(W.refund.noneSub)}</>, reads.refund)}
      {reads.gst !== undefined && row('gst-hst', W.gstHst.title, W.gstHst.caption,
        reads.gst ? W.gstHst.answer(reads.gst.registered, reads.gst.from) : null, reads.gst)}
      {reads.payouts !== undefined && reads.payouts !== null && row('online-payments', W.online.title, W.online.caption,
        <>
          <span>{onlineAnswer(reads.payouts)}</span>
          {!reads.payouts.isOwner && reads.payouts.state !== 'taking_payments' && sub(W.online.ownerOnlySub)}
        </>, reads.payouts)}
    </ClubRowList>
  );

  const close = () => setOpen(null);
  const windows = (
    <>
      {open === 'fiscal-year' && <FiscalYearWindow q={orgQuery.slice(1)} onChanged={reloadFirstMonth} onClose={close} />}
      {open === 'refund' && reads.refund && (
        <RefundPolicyWindow eyebrow={eyebrow} orgQuery={orgQuery} clubName={currentOrg.name} initial={reads.refund} canChange={isOwner}
          ownerName={ownerName}
          startEditing={refundWrite && isOwner}
          // A policy can turn paused payments back on: the Online payments row reads again too (/review 2B).
          onSaved={() => {
            setRefundSaves(n => n + 1);
            void loadRefundPolicy(orgQuery).then(r => { if (r) setReads(x => (x ? { ...x, refund: r } : x)); });
            void loadPayouts(slug).then(v => { if (v) setReads(x => (x ? { ...x, payouts: v } : x)); });
          }}
          onClose={() => { setRefundWrite(false); close(); }} />
      )}
      {open === 'gst-hst' && reads.gst !== undefined && (
        <GstHstWindow eyebrow={eyebrow} orgQuery={orgQuery} initial={reads.gst} canChange={changesGst}
          onSaved={g => setReads(x => (x ? { ...x, gst: g } : x))} onClose={close} />
      )}
      {open === 'online-payments' && reads.payouts && (
        <PayoutsCard orgSlug={slug} clubName={currentOrg.name} home="club" initial={reads.payouts} policySaves={refundSaves}
          asWindow={{ onClose: close }} onChanged={onPayoutsChanged}
          // The refund policy is its own row and window here: the card's doors to it open that window instead.
          // Only when the policy has been read (a failed read keeps this window open rather than closing onto nothing).
          onOpenRefund={write => { if (reads.refund) { setRefundWrite(write); setOpen('refund'); } }} />
      )}
    </>
  );

  return (
    <>
      {embedded ? <ClubSection title={W.settingsGroup} list>{rows}</ClubSection> : <ClubSection list>{rows}</ClubSection>}
      {windows}
    </>
  );
}

/** The refund policy as a record window: it reads first; the owner's pencil turns it into its boxes (the card's own). */
function RefundPolicyWindow({ eyebrow, orgQuery, clubName, initial, canChange, ownerName, startEditing = false, onSaved, onClose }: {
  eyebrow: string; orgQuery: string; clubName: string; initial: RefundPolicyView; canChange: boolean; ownerName: string | null;
  startEditing?: boolean;
  onSaved: () => void; onClose: () => void;
}) {
  const [editing, setEditing] = useState(startEditing);
  // Words for whoever can't change it: the owner by name (ruling 2's pattern); the owner reading before the pencil reads none.
  const lockLine = canChange ? null
    : ownerName ? `Only ${ownerName}, the club’s owner, changes the refund policy.` : REFUND_POLICY_WORDS.ownerChanges;
  return (
    <RefundPolicyCard orgQuery={orgQuery} clubName={clubName} initial={initial} canChange={canChange && editing} lockLine={lockLine}
      onSaved={onSaved}
      frame={(body, pill) => (
        // Pressing ✓ or ✕ leaves the box first, and leaving a box saves it (the card's own rule).
        <KitDialog kind="form" record size="medium" eyebrow={eyebrow} title={REFUND_POLICY_WORDS.title} onClose={onClose}
          edit={canChange ? { editing, label: editing ? 'Done editing the refund policy' : 'Edit the refund policy', onToggle: () => setEditing(e => !e) } : undefined}
          status={editing ? pill : undefined}>
          {body}
        </KitDialog>
      )} />
  );
}

/** GST/HST as a record window: it reads first; the pencil turns it into the switch, the number and the day (the card's own).
 *  ✓ keeps the form open while Registered waits for its number and day (ruling 6: held, and said). */
function GstHstWindow({ eyebrow, orgQuery, initial, canChange, onSaved, onClose }: {
  eyebrow: string; orgQuery: string; initial: GstHstView | null; canChange: boolean; onSaved: (g: GstHstView) => void; onClose: () => void;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <GstHstCard orgQuery={orgQuery} initial={initial} canChange={canChange && editing} lockLine={canChange ? null : GST_HST_WORDS.lockLine}
      onSaved={onSaved}
      frame={(body, pill, held) => (
        <KitDialog kind="form" record size="medium" eyebrow={eyebrow} title={GST_HST_WORDS.title} onClose={onClose}
          edit={canChange ? { editing, label: editing ? 'Done editing GST/HST' : 'Edit GST/HST', onToggle: () => setEditing(e => (e && held ? true : !e)) } : undefined}
          status={editing ? pill : undefined}>
          {body}
        </KitDialog>
      )} />
  );
}

