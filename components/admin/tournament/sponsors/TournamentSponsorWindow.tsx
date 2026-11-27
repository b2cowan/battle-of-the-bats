'use client';
/**
 * ADD A SPONSOR / ONE SPONSOR, FROM A TOURNAMENT (Public tournament pages Part 2; drawing tab 5, screens A–D; tab 4 on a
 * phone, the One window rule's full screen with ←). Two shipped pieces: the Offer window's business picker over the
 * organization's one list (each business with where it shows now, "+ New business" at its foot), and the Sponsors tab's
 * logo box and last-day field. A business is picked from the list first, so nobody types it twice.
 *
 * An opened row reads first, then "Change this sponsor" (the Sponsors tab's pattern, saving as you go): this tournament's
 * last day, and "Take it off this tournament" — the place goes, the business stays in the list (ruling 3). Its name, logo
 * and link change here only for a business whose one place is this tournament with no deal; a deal's row offers no change.
 * The section reads again once, when the window closes after a change (or at once after Add and Take it off).
 */
import { useRef, useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import KitDialog, { DialogCancel } from '@/components/admin/kit/club/KitDialog';
import { SavePill } from '@/components/admin/kit/club/RepKit';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import BusinessPicker, { type PickedBusiness } from '@/components/admin/kit/club/sponsorships/BusinessPicker';
import SponsorThumb from '@/components/admin/kit/club/sponsorships/SponsorThumb';
import { send } from '@/components/admin/kit/club/sponsorships/api';
import css from '@/components/admin/kit/club/sponsorships/Sponsorships.module.css';
import SponsorLogoField from '@/app/[orgSlug]/admin/public-site/SponsorLogoField';
import DateInput from '@/components/shared/DateInput';
import { SPONSORSHIPS_WORDS as SW } from '@/lib/club-sponsorships-words';
import { TOURNAMENT_SPONSORS_WORDS as W } from '@/lib/tournament-sponsors-words';
import { sponsorDay, type TournamentPickBusiness, type TournamentSponsorRow } from '@/lib/tournament-sponsors';

export type SponsorsApi = (path?: string) => string;
type Draft = { name: string; link: string; logo: string; endsOn: string };

/** A business as the list keeps it: its logo and link, where else it shows, and who keeps those details. */
function ReadBusiness({ b, keepsLine }: { b: Pick<TournamentPickBusiness, 'name' | 'logoUrl' | 'link' | 'alsoOn'>; keepsLine: string | null }) {
  return (
    <div className={css.form}>
      <dl className={css.facts}>
        <dt>{SW.sponsor.logo}</dt>
        <dd><SponsorThumb logoUrl={b.logoUrl} alt={b.name} /></dd>
        <dt>{SW.sponsor.link}</dt>
        <dd>{b.link ?? '—'}</dd>
      </dl>
      {(b.alsoOn || keepsLine) && (
        <p className={ck.hint}>{[b.alsoOn ? W.alsoOn(b.alsoOn) : null, keepsLine].filter(Boolean).join(' ')}</p>
      )}
    </div>
  );
}

export default function TournamentSponsorWindow({ api, tournamentName, tournamentOnly, row, businesses, sponsorshipsHref, onChanged, onClose }: {
  api: SponsorsApi;
  tournamentName: string;
  tournamentOnly: boolean;
  /** An opened row, or null to add a sponsor. */
  row: TournamentSponsorRow | null;
  businesses: readonly TournamentPickBusiness[];
  /** The Sponsorships place, for someone who opens it (a deal row's door), else null. */
  sponsorshipsHref: string | null;
  onChanged: () => void;
  onClose: () => void;
}) {
  const keepsLine = tournamentOnly ? W.keepsSolo : W.keepsClub;
  const [picked, setPicked] = useState<PickedBusiness>(null);
  const [draft, setDraft] = useState<Draft>(() => ({ name: row?.name ?? '', link: row?.link ?? '', logo: row?.logoUrl ?? '', endsOn: row?.typed?.endsOn ?? '' }));
  const [saved, setSaved] = useState<Draft>(draft);
  const [editing, setEditing] = useState(!row);
  const [busy, setBusy] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const uploaded = useRef<string[]>([]);
  const changed = useRef(false);
  // The latest draft and the last saved one, read by each save when its turn comes (never a render's stale copy), and
  // one save at a time: a blur, a date pick and a logo that lands mid-save each go in order, never over one another.
  const draftRef = useRef(draft);
  const savedRef = useRef(saved);
  const chain = useRef<Promise<boolean>>(Promise.resolve(true));
  const pickedExisting = picked?.kind === 'existing' ? businesses.find(b => b.id === picked.id) ?? null : null;
  const dirty = (Object.keys(draft) as (keyof Draft)[]).some(k => draft[k] !== saved[k]);
  const set = (patch: Partial<Draft>) => { draftRef.current = { ...draftRef.current, ...patch }; setDraft(draftRef.current); };

  async function upload(file: File): Promise<string> {
    const fd = new FormData();
    fd.append('file', file);
    const res = await send<{ logoUrl: string }>(api('/logo'), 'POST', fd);
    if (!res.ok) throw new Error(res.error);
    uploaded.current.push(res.data.logoUrl);
    return res.data.logoUrl;
  }
  const discard = (urls: string[]) => { for (const u of urls) void send(api('/logo'), 'DELETE', { logoUrl: u }); };

  async function create() {
    setError(null);
    if (!picked) { setError(W.errPick); return; }
    setBusy(true);
    const res = await send(api(), 'POST', picked.kind === 'existing'
      ? { sponsorId: picked.id, endsOn: draft.endsOn || null }
      : { name: picked.name, link: draft.link, logoUrl: draft.logo || null, endsOn: draft.endsOn || null });
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    // Any logo uploaded and then replaced before Add (or uploaded for a new business, then an existing one picked) goes.
    discard(uploaded.current.filter(u => picked.kind === 'existing' || u !== draft.logo));
    onChanged();
    onClose();
  }
  function close() {
    if (!row) discard(uploaded.current);
    // A save still on its way when the window closes: the section reads again once it lands.
    else void chain.current.then(() => { if (changed.current) onChanged(); });
    onClose();
  }

  /** Saves what changed, as you go, one save at a time; resolves true once nothing is left unsaved. The business's own
   *  fields are sent only for a row the card owns (ruling 3). */
  function persist(patch: Partial<Draft> = {}): Promise<boolean> {
    if (Object.keys(patch).length) set(patch);
    const run = async (): Promise<boolean> => {
      if (!row) return true;
      const next = draftRef.current;
      const was = savedRef.current;
      const body: Record<string, unknown> = {};
      if (row.ownsDetails && next.name !== was.name) body.name = next.name;
      if (row.ownsDetails && next.link !== was.link) body.link = next.link;
      if (row.ownsDetails && next.logo !== was.logo) body.logoUrl = next.logo || null;
      if (next.endsOn !== was.endsOn) body.endsOn = next.endsOn || null;
      setError(null);
      if (!Object.keys(body).length) return true;
      setBusy(true);
      const res = await send(api(`/${row.id}`), 'PATCH', body);
      setBusy(false);
      if (!res.ok) { setError(res.error); return false; }
      savedRef.current = next;
      setSaved(next);
      changed.current = true;
      return true;
    };
    chain.current = chain.current.then(run, run);
    return chain.current;
  }
  async function takeOff() {
    if (!row) return;
    setBusy(true); setError(null);
    const res = await send(api(`/${row.id}`), 'DELETE');
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    onChanged();
    onClose();
  }

  const lastDayField = (save: boolean) => (
    <div className={ck.field}>
      <label className={ck.label} htmlFor="ts-end">{W.lastDay}</label>
      <DateInput id="ts-end" className={ck.input} value={draft.endsOn}
        onChange={v => { set({ endsOn: v }); if (save) void persist({ endsOn: v }); }} />
      <p className={ck.hint}>{W.lastDayHint}</p>
    </div>
  );
  const linkField = (save: boolean) => (
    <div className={ck.field}>
      <label className={ck.label} htmlFor="ts-link">{SW.sponsor.link}</label>
      <input id="ts-link" className={ck.input} type="url" maxLength={500} value={draft.link} placeholder={SW.sponsor.linkPlaceholder}
        onChange={e => set({ link: e.target.value })} onBlur={save ? () => void persist() : undefined} />
    </div>
  );
  const logoField = (save: boolean) => (
    <SponsorLogoField label={SW.sponsor.logo} value={draft.logo} canWrite upload={upload} onBusy={setLogoBusy}
      onChange={url => { set({ logo: url }); if (save) void persist({ logo: url }); }} />
  );
  const errorLine = error && <p className={css.error} role="alert">{error}</p>;
  const dealLine = row?.deal && (
    <p className={ck.hint}>
      {row.deal.packageName ? SW.sponsor.fromDeal(row.deal.packageName, null) : SW.sponsor.fromDealShort}
      {sponsorshipsHref && row.deal.dealId && <> <Link className={ck.link} href={`${sponsorshipsHref}/${row.deal.dealId}`}>{SW.sponsor.dealDoor}</Link></>}
    </p>
  );

  let content;
  if (!row) {
    // ── Add a sponsor (screens A–C) ──
    content = (
      <div className={css.form}>
        <div className={ck.field}>
          <label className={ck.label} htmlFor="ts-business">{W.business} <span className={ck.required} aria-hidden>*</span></label>
          <BusinessPicker id="ts-business" sponsors={businesses} value={picked} label={W.business} newHint={W.newBusinessHint}
            onChange={v => { setPicked(v); setError(null); }} />
        </div>
        {pickedExisting && <ReadBusiness b={pickedExisting} keepsLine={keepsLine} />}
        {picked?.kind === 'new' && <>{logoField(false)}{linkField(false)}</>}
        {lastDayField(false)}
        {errorLine}
      </div>
    );
  } else if (editing) {
    // ── One row, after "Change this sponsor" (screen D) ──
    content = (
      <div className={css.form}>
        {row.ownsDetails ? (
          <>
            <div className={ck.field}>
              <label className={ck.label} htmlFor="ts-name">{SW.sponsor.name} <span className={ck.required} aria-hidden>*</span></label>
              <input id="ts-name" className={ck.input} maxLength={80} value={draft.name} required
                onChange={e => set({ name: e.target.value })} onBlur={() => void persist()} />
            </div>
            {logoField(true)}
            {linkField(true)}
          </>
        ) : <ReadBusiness b={row} keepsLine={keepsLine} />}
        {dealLine}
        {lastDayField(true)}
        {errorLine}
        <div className={css.rareDoor}>
          <button type="button" className={css.dangerLink} disabled={busy} onClick={() => void takeOff()}><X size={14} aria-hidden />{W.takeOff}</button>
          <p className={ck.hint}>{tournamentOnly ? W.staysSolo : W.staysClub}</p>
        </div>
      </div>
    );
  } else {
    // ── One row, read (and a deal's row, which offers no change) ──
    content = (
      <div className={css.form}>
        <ReadBusiness b={{ ...row, name: saved.name, link: saved.link || null, logoUrl: saved.logo || null }} keepsLine={row.ownsDetails ? null : keepsLine} />
        {dealLine}
        {row.typed && (
          <dl className={css.facts}>
            <dt>{W.lastDay}</dt>
            <dd>{saved.endsOn ? sponsorDay(saved.endsOn) : SW.sponsor.noLastDay}</dd>
          </dl>
        )}
      </div>
    );
  }

  return (
    <KitDialog kind="form" size="medium" onClose={close} busy={busy || logoBusy}
      dirty={!row && (!!picked || !!draft.logo || !!draft.link || !!draft.endsOn)}
      eyebrow={W.eyebrow(tournamentName)} title={row ? saved.name : SW.sponsor.addTitle} record={!!row}
      edit={!row?.typed ? undefined : {
        editing, label: editing ? SW.pkg.done : SW.sponsor.edit, disabled: busy || logoBusy,
        // Done waits for its save: a refusal keeps the window editing, with the sentence showing, rather than reading
        // back as if the change had stuck. Nothing left unsaved (a typed-back name, a failed Take it off) lets it go.
        onToggle: () => { if (!editing) { setEditing(true); return; } void persist().then(ok => { if (ok) setEditing(false); }); },
      }}
      status={row && editing ? <SavePill inline saving={busy} dirty={dirty} error={error} onRetry={() => void persist()} /> : undefined}
      footer={!row ? (
        <>
          <DialogCancel />
          <button type="button" className="btn btn-lime" disabled={busy || logoBusy || !picked} onClick={() => void create()}>{SW.sponsor.addButton}</button>
        </>
      ) : undefined}>
      {content}
    </KitDialog>
  );
}
