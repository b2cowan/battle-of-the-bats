'use client';
/**
 * SETUP › INVOICE DETAILS (Board Ready Stage 6, Part 1; round 1 tab 6, round 2 tab 3, asks 9 and 4). A record window: it
 * reads first, one pencil, and saves as you go. The owner, admins and the treasurer change it; anyone else with
 * Sponsorships reads it with the lock line and no pencil (round 2 ask 4). The mailing address is the club's one column
 * (the offer email's foot and every invoice read it; sending waits on it, ask 13). The edit state was not drawn: its fields
 * are the read rows' own labels, in the same order.
 *
 * ⚖ GST/HST ASKED ONCE (Club seats Stage 2, ruling 6, words ruling 2): the GST/HST row READS the club's one answer, set in
 * Accounting › Setup (Settings › Money without Accounting) — a link there for someone who can open it, "Set by whoever manages
 * the club's money." for anyone else. The pencil edits the address, the ways to pay and the contact; never GST/HST.
 */
import { useState } from 'react';
import Link from 'next/link';
import KitDialog from '../KitDialog';
import { SavePill } from '../RepKit';
import ck from '../ClubKit.module.css';
import { SPONSORSHIPS_WORDS as W } from '@/lib/club-sponsorships-words';
import type { SponsorshipSettings } from '@/lib/club-sponsorships';
import { GST_READ_WORDS as GR } from '@/lib/money-setup-words';
import { canOpenGstHst, moneySetupHref, moneySetupPath } from '@/lib/money-setup';
import { useOrg } from '@/lib/org-context';
import { send, sponsorshipsApi } from './api';
import css from './Sponsorships.module.css';

type Field = 'mailingAddress' | 'etransferTo' | 'chequesPayableTo' | 'paymentDueDays' | 'contactName' | 'contactEmail';
const draftOf = (s: SponsorshipSettings): Record<Field, string> => ({
  mailingAddress: s.mailingAddress ?? '', etransferTo: s.etransferTo ?? '',
  chequesPayableTo: s.chequesPayableTo ?? '', paymentDueDays: String(s.paymentDueDays), contactName: s.contactName ?? '', contactEmail: s.contactEmail ?? '',
});

export default function InvoiceDetailsWindow({ slug, settings, canChange, onSaved, onClose }: {
  slug: string;
  settings: SponsorshipSettings;
  canChange: boolean;
  onSaved: (s: SponsorshipSettings) => void;
  onClose: () => void;
}) {
  const { currentOrg, userRole, userCapabilities } = useOrg();
  const [saved, setSaved] = useState(settings);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(() => draftOf(settings));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPatch, setLastPatch] = useState<Record<string, unknown> | null>(null);
  const dirty = (Object.keys(draft) as Field[]).some(k => draft[k] !== draftOf(saved)[k]);

  async function save(patch: Record<string, unknown>) {
    setSaving(true); setError(null); setLastPatch(patch);
    const r = await send<{ settings: SponsorshipSettings }>(sponsorshipsApi(slug, '/settings'), 'PATCH', patch);
    setSaving(false);
    if (!r.ok) { setError(r.error); return false; }
    setSaved(r.data.settings);
    setDraft(d => ({ ...d, ...Object.fromEntries(Object.keys(patch).filter((k): k is Field => k in d).map(k => [k, draftOf(r.data.settings)[k]])) }));
    onSaved(r.data.settings);
    return true;
  }
  const commit = (k: Field) => { if (draft[k] !== draftOf(saved)[k]) void save({ [k]: draft[k] }); };
  const field = (k: Field, label: string, opts: { type?: string; placeholder?: string; area?: boolean; inputMode?: 'numeric' } = {}) => (
    <div className={ck.field}>
      <label className={ck.label} htmlFor={`inv-${k}`}>{label}</label>
      {opts.area
        ? <textarea id={`inv-${k}`} className={ck.textarea} rows={2} maxLength={300} value={draft[k]} placeholder={opts.placeholder}
          onChange={e => setDraft(d => ({ ...d, [k]: e.target.value }))} onBlur={() => commit(k)} />
        : <input id={`inv-${k}`} className={ck.input} type={opts.type ?? 'text'} inputMode={opts.inputMode} value={draft[k]} placeholder={opts.placeholder}
          onChange={e => setDraft(d => ({ ...d, [k]: e.target.value }))} onBlur={() => commit(k)} />}
    </div>
  );

  // Where GST/HST is set: a link for someone who can open it, who sets it for anyone else (ruling 2).
  const gstDoor = currentOrg && userRole && canOpenGstHst({ role: userRole, capabilities: userCapabilities }, currentOrg)
    ? <Link href={moneySetupHref(currentOrg, 'gst-hst')} className={ck.link}>{GR.setIn(moneySetupPath(currentOrg))}</Link>
    : GR.setBy;
  const gstRow = (
    <>
      <dt>{GR.label}</dt>
      <dd>{saved.registered && saved.gstHstFrom ? GR.registered(saved.gstHstNumber, saved.gstHstFrom) : GR.notRegistered}
        <span className={css.factSub}>{gstDoor}</span></dd>
    </>
  );

  const read = (
    <>
      <dl className={css.facts}>
        <dt>{W.invoice.mailing}</dt>
        <dd>{saved.mailingAddress ?? <span className={ck.muted}>{W.invoice.notSet}</span>}<span className={css.factSub}>{W.invoice.mailingSub}</span></dd>
        {gstRow}
        <dt>{W.invoice.etransfer}</dt>
        <dd>{saved.etransferTo ?? <span className={ck.muted}>{W.invoice.notSet}</span>}</dd>
        <dt>{W.invoice.cheques}</dt>
        <dd>{saved.chequesPayableTo ?? <span className={ck.muted}>{W.invoice.notSet}</span>}</dd>
        <dt>{W.invoice.due}</dt>
        <dd>{W.invoice.dueRead(saved.paymentDueDays)}</dd>
        <dt>{W.invoice.contact}</dt>
        <dd>{[saved.contactName, saved.contactEmail].filter(Boolean).join(' · ') || <span className={ck.muted}>{W.invoice.notSet}</span>}</dd>
      </dl>
      {canChange
        ? (
          <div className={css.factsNotes}>
            <p className={ck.hint}>{W.invoice.taxHint} {W.invoice.gstSub}.</p>
            <p className={ck.hint}>{W.invoice.mailingNeeded}</p>
          </div>
        )
        : <p className={css.lock}>{W.invoice.lockLine}</p>}
    </>
  );

  const edit = (
    <div className={css.form}>
      {field('mailingAddress', W.invoice.mailing, { area: true, placeholder: W.invoice.mailingPlaceholder })}
      <p className={ck.hint}>{W.invoice.mailingSub}. {W.invoice.mailingNeeded}</p>
      {/* GST/HST stays a read line while editing: it is set where the club's money settings live (ruling 6). */}
      <dl className={css.facts}>{gstRow}</dl>
      <p className={ck.hint}>{W.invoice.taxHint} {W.invoice.gstSub}.</p>
      <div className={css.twoCol}>
        {field('etransferTo', W.invoice.etransfer, { type: 'email', placeholder: W.invoice.etransferPlaceholder })}
        {field('chequesPayableTo', W.invoice.cheques)}
      </div>
      <div className={css.twoCol}>
        {field('paymentDueDays', W.invoice.dueLabel, { inputMode: 'numeric' })}
        <span />
      </div>
      <p className={ck.hint}>{W.invoice.dueHint}</p>
      <div className={css.twoCol}>
        {field('contactName', `${W.invoice.contact} · ${W.invoice.contactName}`)}
        {field('contactEmail', `${W.invoice.contact} · ${W.invoice.contactEmail}`, { type: 'email' })}
      </div>
    </div>
  );

  return (
    <KitDialog kind="form" record eyebrow={W.invoice.eyebrow} title={W.invoice.title} onClose={onClose} size="medium" busy={saving}
      edit={canChange ? { editing, label: editing ? W.invoice.done : W.invoice.edit, disabled: saving, onToggle: () => setEditing(e => (e && error ? true : !e)) } : undefined}
      status={editing ? <SavePill inline saving={saving} dirty={dirty} error={error} onRetry={() => { if (lastPatch) void save(lastPatch); }} /> : undefined}>
      {editing ? edit : read}
    </KitDialog>
  );
}
