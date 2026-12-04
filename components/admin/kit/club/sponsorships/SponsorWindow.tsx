'use client';
/**
 * A SPONSOR (Board Ready Stage 6, Part 1; round 1 tab 8). The shipped sponsor window — Name, Logo, Link, Last day — with
 * one new field, "Shows on", the same pick list a deal uses (the club by default, a division, a team, a tournament), and
 * "+ Show it somewhere else too". A new sponsor is a create window (Cancel · Add sponsor); an existing one reads first and
 * saves as you go. A place that came from a deal is the deal's: it shows its deal and can't be changed here, and Remove
 * isn't offered while a deal shows the sponsor.
 *
 * `tournamentsOnly` is a tournament-only organization's Sponsors page (Public tournament pages Part 3, ruling 2, the
 * drawing's tab 7): "Shows on" offers only its tournaments (a new sponsor starts on the first of them), no club, divisions,
 * teams or deal door. A place the sponsor already has elsewhere (from a club plan it has left) keeps its own choice.
 */
import { useState } from 'react';
import Link from 'next/link';
import { Plus, X } from 'lucide-react';
import KitDialog, { DialogCancel } from '../KitDialog';
import { ClubRow, ClubRowList, SavePill } from '../RepKit';
import ck from '../ClubKit.module.css';
import SponsorLogoField from '@/app/[orgSlug]/admin/public-site/SponsorLogoField';
import { SPONSORSHIPS_WORDS as W } from '@/lib/club-sponsorships-words';
import { TOURNAMENT_SPONSORS_WORDS as TW } from '@/lib/tournament-sponsors-words';
import { formatStoredDate } from '@/lib/timezone';
import { sponsorHasDeal, type ClubSponsor, type SponsorPlace } from '@/lib/club-sponsorships';
import { send, sponsorshipsApi, type PlaceTargets, type SponsorDeal } from './api';
import { useSponsorshipsLink } from '../../useAdminKitNav';
import { endsOnAfterPick, eventIdOfKey, placeFromKey, placeKey, placeName, placeOptions } from './places';
import SponsorThumb from './SponsorThumb';
import DateInput from '@/components/shared/DateInput';
import SublinedChoice, { type SublinedOption } from '@/components/coaches/SublinedChoice';
import shared from '@/app/[orgSlug]/coaches/coaches.module.css';
import css from './Sponsorships.module.css';

interface TypedRow { key: number; id?: string; place: string; endsOn: string }
const day = (d: string) => formatStoredDate(d, { withYear: true });
/** A place row's quiet line: its last day in the club's own date shape (the tab's caption's), never dotted onto the title. */
const lastDaySaid = (endsOn: string | null) => (endsOn ? W.placeSaid.until(day(endsOn)) : W.sponsor.noLastDay);

export default function SponsorWindow({ slug, sponsor, targets, deals = [], tournamentsOnly = false, onChanged, onClose }: {
  slug: string;
  sponsor: ClubSponsor | null;
  targets: PlaceTargets;
  /** Its deals (Part 2): the "From the deal" line names the deal's package and invoice, and its Deal door opens it. */
  deals?: SponsorDeal[];
  /** A tournament-only organization's Sponsors page: only its tournaments to pick. */
  tournamentsOnly?: boolean;
  onChanged: () => void;
  onClose: () => void;
}) {
  const creating = sponsor === null;
  // Where a new row starts: the club, or on the tournaments-only page the first tournament not yet picked (none when there
  // is no live tournament: the sponsor is added showing nowhere).
  const firstPlace = (taken: readonly string[]): string | null => (tournamentsOnly
    ? placeOptions(targets).tournaments.find(o => !taken.includes(o.key))?.key ?? null
    : 'club');
  const typedOf = (s: ClubSponsor | null): TypedRow[] => {
    if (s) return s.places.filter(p => p.source === 'typed').map((p, i) => ({ key: i + 1, id: p.id, place: placeKey(p), endsOn: p.endsOn ?? '' }));
    const first = firstPlace([]);
    return first ? [{ key: 1, place: first, endsOn: '' }] : [];
  };
  const [name, setName] = useState(sponsor?.name ?? '');
  const [link, setLink] = useState(sponsor?.link ?? '');
  const [logo, setLogo] = useState(sponsor?.logoUrl ?? '');
  const [rows, setRows] = useState<TypedRow[]>(() => typedOf(sponsor));
  const [saved, setSaved] = useState(() => JSON.stringify({ name: sponsor?.name ?? '', link: sponsor?.link ?? '', logo: sponsor?.logoUrl ?? '', rows: typedOf(sponsor) }));
  const [editing, setEditing] = useState(creating);
  const [busy, setBusy] = useState(false);
  const [logoBusy, setLogoBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const [uploaded, setUploaded] = useState<string[]>([]);
  const dealPlaces = sponsor?.places.filter(p => p.source === 'deal') ?? [];
  // A business with any deal stays (its offers and invoices are on record), withdrawn deals too (Part 2).
  const keeps = !!sponsor && (sponsorHasDeal(sponsor) || deals.length > 0);
  /** "From the deal · Division sponsor, invoice 2027-014. Change the place or the last day on the deal." */
  const fromDeal = (dealId: string | null) => {
    const d = deals.find(x => x.id === dealId);
    return d ? W.sponsor.fromDeal(d.packageName, d.invoice) : W.sponsor.fromDealShort;
  };
  // The deal page is Sponsorships': a door only for someone who opens it (never on a tournament-only organization's page).
  const sponsorships = useSponsorshipsLink();
  const dealDoor = (dealId: string | null) => (dealId && sponsorships
    ? <Link className={`${ck.link} ${css.touchLink}`} href={`${sponsorships.href}/${dealId}`}>{W.sponsor.dealDoor}</Link>
    : undefined);
  // One place, one row: the place's name, its last day beneath, and for a deal's place where it is changed.
  const placeRow = (p: SponsorPlace) => (
    <ClubRow key={p.id} title={placeName(p, targets)}
      caption={p.source === 'deal' ? `${lastDaySaid(p.endsOn)}. ${fromDeal(p.dealId)}` : lastDaySaid(p.endsOn)}
      trail={p.source === 'deal' ? dealDoor(p.dealId) : undefined} />
  );
  const current = (n = name, l = link, g = logo, r = rows) => JSON.stringify({ name: n, link: l, logo: g, rows: r });
  const dirty = current() !== saved;
  const options = placeOptions(targets, rows.map(r => r.place));

  /** `g` undefined: the logo isn't sent, and the sponsor keeps the one it has. */
  const body = (n: string, l: string, g: string | undefined, r: TypedRow[]) => ({
    name: n, link: l, ...(g === undefined ? {} : { logoUrl: g || null }),
    places: r.map(x => ({ ...(x.id ? { id: x.id } : {}), ...placeFromKey(x.place), endsOn: x.endsOn || null })),
  });

  async function persist(n = name, l = link, g = logo, r = rows) {
    if (creating) return;
    if (current(n, l, g, r) === saved) return;
    setBusy(true); setError(null);
    // The logo is sent only when this window changed it. It may have been replaced since the window opened (a paid deal
    // puts the business's logo up; someone else swaps it), and sending the old one back would delete the new one.
    const sendLogo = g !== (JSON.parse(saved) as { logo: string }).logo;
    const res = await send<{ sponsor: ClubSponsor | null }>(sponsorshipsApi(slug, `/sponsors/${sponsor!.id}`), 'PATCH', body(n, l, sendLogo ? g : undefined, r));
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    // Rows the window added get the ids the server gave them, so a later save updates them instead of re-making them.
    const typed = res.data.sponsor?.places.filter(p => p.source === 'typed') ?? [];
    const keyed = r.map(x => (x.id ? x : { ...x, id: typed.find(p => placeKey(p) === x.place && !r.some(o => o.id === p.id))?.id }));
    setRows(keyed);
    // A logo left alone here shows as the sponsor's own now (unless it was changed while this save was on its way).
    const logoNow = !sendLogo && res.data.sponsor ? res.data.sponsor.logoUrl ?? '' : g;
    if (logoNow !== g) setLogo(shown => (shown === g ? logoNow : shown));
    setSaved(current(n, l, logoNow, keyed));
    onChanged();
  }

  async function create() {
    setError(null);
    if (!name.trim()) { setError(W.sponsor.errName); return; }
    setBusy(true);
    const res = await send(sponsorshipsApi(slug, '/sponsors'), 'POST', body(name, link, logo, rows));
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    // Any logo uploaded and then replaced before Add is thrown away (the saved one is kept).
    for (const u of uploaded.filter(u => u !== logo)) void send(sponsorshipsApi(slug, '/sponsors/logo'), 'DELETE', { logoUrl: u });
    onChanged();
    onClose();
  }
  function close() {
    // A cancelled new sponsor leaves no file behind.
    if (creating) for (const u of uploaded) void send(sponsorshipsApi(slug, '/sponsors/logo'), 'DELETE', { logoUrl: u });
    onClose();
  }
  async function upload(file: File): Promise<string> {
    const fd = new FormData();
    fd.append('file', file);
    const res = await send<{ logoUrl: string }>(sponsorshipsApi(slug, '/sponsors/logo'), 'POST', fd);
    if (!res.ok) throw new Error(res.error);
    setUploaded(u => [...u, res.data.logoUrl]);
    return res.data.logoUrl;
  }
  async function remove() {
    setBusy(true);
    const res = await send(sponsorshipsApi(slug, `/sponsors/${sponsor!.id}`), 'DELETE');
    setBusy(false);
    if (!res.ok) { setError(res.error); setRemoving(false); return; }
    onChanged();
    onClose();
  }

  const setRow = (key: number, patch: Partial<TypedRow>, save = false) => {
    const next = rows.map(r => (r.key === key ? { ...r, ...patch } : r));
    setRows(next);
    if (save) void persist(name, link, logo, next);
  };
  const dropRow = (key: number) => { const next = rows.filter(r => r.key !== key); setRows(next); void persist(name, link, logo, next); };
  const nextPlace = firstPlace(rows.map(r => r.place));
  // The line under the places: the last day's, or on the tournaments-only page with no tournament to pick, why none is offered.
  const hint = !tournamentsOnly || rows.length ? W.sponsor.lastDayHint : !nextPlace ? TW.noTournaments : null;
  const addRow = () => { if (nextPlace) setRows(r => [...r, { key: Math.max(0, ...r.map(x => x.key)) + 1, place: nextPlace, endsOn: '' }]); };

  // The tournaments-only page offers its tournaments, and a place of another kind only where a row already has one.
  const offered = (key: string) => !tournamentsOnly || rows.some(r => r.place === key);
  const placeChoices: SublinedOption<string>[] = [
    ...(offered('club') ? [{ value: 'club', name: 'The club', sub: '' }] : []),
    ...options.divisions.filter(o => offered(o.key)).map(o => ({ value: o.key, name: o.name, sub: o.sub, group: 'Divisions' })),
    ...options.teams.filter(o => offered(o.key)).map(o => ({ value: o.key, name: o.name, sub: o.sub, group: 'Teams' })),
    ...options.tournaments.map(o => ({ value: o.key, name: o.name, sub: o.sub, ...(tournamentsOnly ? {} : { group: 'Tournaments' }) })),
    ...options.events.filter(o => offered(o.key)).map(o => ({ value: o.key, name: o.name, sub: o.sub, group: 'Events' })),
  ];
  const placeSelect = (r: TypedRow) => (
    <SublinedChoice id={`sp-place-${r.key}`} label={W.sponsor.showsOn} variant="toolbar"
      triggerClassName={`${ck.select} ${shared.convChoiceToolbarField}`}
      options={placeChoices} value={r.place} onChange={v => setRow(r.key, { place: v, endsOn: endsOnAfterPick(targets, eventIdOfKey(r.place), eventIdOfKey(v), r.endsOn) }, true)} />
  );

  const dealRows = dealPlaces.length > 0 && (
    <ClubRowList inset label={W.sponsor.showsOn}>
      {dealPlaces.map(placeRow)}
    </ClubRowList>
  );

  const fields = (
    <div className={css.form}>
      <div className={ck.field}>
        <label className={ck.label} htmlFor="sp-name">{W.sponsor.name} <span className={ck.required} aria-hidden>*</span></label>
        <input id="sp-name" className={ck.input} maxLength={80} value={name} placeholder={W.sponsor.namePlaceholder} required
          onChange={e => setName(e.target.value)} onBlur={() => void persist()} />
      </div>
      <SponsorLogoField label={W.sponsor.logo} value={logo} canWrite upload={upload} onBusy={setLogoBusy}
        onChange={url => { setLogo(url); void persist(name, link, url, rows); }} />
      <div className={ck.field}>
        <label className={ck.label} htmlFor="sp-link">{W.sponsor.link}</label>
        <input id="sp-link" className={ck.input} type="url" maxLength={500} value={link} placeholder={W.sponsor.linkPlaceholder}
          onChange={e => setLink(e.target.value)} onBlur={() => void persist()} />
      </div>
      {dealRows}
      {rows.map(r => (
        <div key={r.key} className={css.placeRow}>
          <div className={ck.field}>
            <label className={ck.label} htmlFor={`sp-place-${r.key}`}>{W.sponsor.showsOn}</label>
            {placeSelect(r)}
          </div>
          <div className={ck.field}>
            <label className={ck.label} htmlFor={`sp-end-${r.key}`}>{W.sponsor.lastDay}</label>
            <DateInput id={`sp-end-${r.key}`} className={ck.input} value={r.endsOn}
              onChange={v => setRow(r.key, { endsOn: v }, true)} />
          </div>
          {(rows.length > 1 || dealPlaces.length > 0) && (
            <button type="button" className={css.iconBtn} aria-label={W.sponsor.removePlace} onClick={() => dropRow(r.key)}><X size={16} aria-hidden /></button>
          )}
        </div>
      ))}
      {hint && <p className={ck.hint}>{hint}</p>}
      {nextPlace && (
        <div>
          <button type="button" className={`${css.linkButton} ${css.touchLink}`} onClick={addRow}><Plus size={14} aria-hidden />{tournamentsOnly ? TW.showOnAnother : W.sponsor.showElsewhere}</button>
        </div>
      )}
      {error && <p className={css.error} role="alert">{error}</p>}
      {!creating && (
        <div className={css.rareDoor}>
          {keeps
            ? <p className={ck.hint}>{W.sponsor.noRemoveDeals}</p>
            : <button type="button" className={css.dangerLink} onClick={() => setRemoving(true)}><X size={14} aria-hidden />{W.sponsor.remove}</button>}
        </div>
      )}
    </div>
  );

  const read = sponsor && (
    <>
      <dl className={css.facts}>
        <dt>{W.sponsor.logo}</dt>
        <dd><SponsorThumb logoUrl={sponsor.logoUrl} alt={sponsor.name} /></dd>
        <dt>{W.sponsor.link}</dt>
        <dd>{sponsor.link ?? '—'}</dd>
      </dl>
      <h3 className={`${css.sectionHeading} ${css.readHeading}`}>{W.sponsor.showsOn}</h3>
      {sponsor.places.length === 0 ? <p className={ck.hint}>{W.sponsors.shownNowhere}</p> : (
        <ClubRowList inset label={W.sponsor.showsOn}>
          {sponsor.places.map(placeRow)}
        </ClubRowList>
      )}
      {keeps && <p className={ck.hint}>{W.sponsor.noRemoveDeals}</p>}
    </>
  );

  return (
    <>
      <KitDialog kind="form" size="medium" onClose={close} busy={busy || logoBusy} dirty={creating && (!!name.trim() || !!logo || !!link)}
        eyebrow={W.sponsor.eyebrow} title={creating ? W.sponsor.addTitle : sponsor!.name} record={!creating}
        edit={creating ? undefined : { editing, label: editing ? W.pkg.done : W.sponsor.edit, disabled: busy || logoBusy, onToggle: () => { if (editing && error) return; void persist(); setEditing(e => !e); } }}
        status={!creating && editing ? <SavePill inline saving={busy} dirty={dirty} error={error} onRetry={() => void persist()} /> : undefined}
        footer={creating ? (
          <>
            <DialogCancel />
            <button type="button" className="btn btn-lime" disabled={busy || logoBusy} onClick={() => void create()}>{W.sponsor.addButton}</button>
          </>
        ) : undefined}>
        {editing ? fields : read}
      </KitDialog>
      {removing && sponsor && (
        <KitDialog kind="question" raised busy={busy} onClose={() => setRemoving(false)} title={W.sponsor.removeAsk(sponsor.name)}
          footer={(
            <>
              <DialogCancel />
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void remove()}>{W.sponsor.removeButton}</button>
            </>
          )}>
          <p className={ck.hint}>{W.sponsor.removeBody}</p>
        </KitDialog>
      )}
    </>
  );
}
