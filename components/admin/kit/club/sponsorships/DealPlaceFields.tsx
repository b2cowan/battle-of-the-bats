'use client';
/**
 * A DEAL'S PLACES — the fields Offer a deal and Change this deal share (Sponsorship deals on several places, Session B;
 * drawing tabs 3 and 4; asks P2 A, P3 A; the /design build rules). Two shapes, chosen by the window:
 *   · ONE place (`PlaceSingle`): the field each window shipped with, word for word — the Offer window's "Shows on" beside
 *     Package, Change this deal's "Shows on" — plus the one quiet door under it (`AddPlaceMenu`).
 *   · SEVERAL (`PlaceList`): "Shows on" under Package, one field per place in order, each labelled with its kind, its plain ✕
 *     beside it (FieldRows, the permit pattern; the last field has none), its own grey "Taken: …" line, "Last year: …" from
 *     Offer again, the shipped "Pick where it shows." under an empty one. The club is plain text ("Your home page"). The
 *     taken rule sentence is said ONCE under the list; a list changed from the package's says so in one quiet line.
 *   · "+ Add a place" is a menu of the five kinds (`SublinedChoice variant="menu"`): "The club" is greyed once it is on the
 *     deal ("Already on this deal"), and nothing more is offered at 10. Picking a kind adds an empty field.
 * A place picked in one field is greyed in the others of its kind ("Already on this deal"): a deal holds a place once.
 */
import { Plus } from 'lucide-react';
import SublinedChoice, { type SublinedOption } from '@/components/coaches/SublinedChoice';
import shared from '@/app/[orgSlug]/coaches/coaches.module.css';
import ck from '../ClubKit.module.css';
import { ADD_DOOR_CLASS, FieldRow, FieldRows } from '../FieldRows';
import { DEAL_WORDS as D } from '@/lib/club-sponsorship-deal-words';
import { SPONSORSHIPS_WORDS as W } from '@/lib/club-sponsorships-words';
import { DEAL_PLACES_MAX, holdersOf, placeLabel, type DealHold } from '@/lib/club-sponsorship-deals';
import { eventDates, SPONSOR_PLACE_KINDS, targetKey, tournamentDates, type PlaceTargets, type SponsorPlaceKind } from '@/lib/club-sponsorships';
import { joinWithAnd } from '@/lib/utils';
import { placeSubLine, takenWords } from './deals-api';
import type { PlaceRow } from './places';
import css from './Sponsorships.module.css';

/**
 * Which window's picker: the Offer window's (live places only, grouped by season or division, "Taken: …, invoiced" on the
 * grey line) or Change this deal's (the season or division on the grey line, a place the deal holds kept though its season
 * has finished, a deleted one named). Each as shipped, so a one-place deal reads as it did.
 */
export type PlaceLook = 'offer' | 'edit';

type Kind = Exclude<SponsorPlaceKind, 'club'>;
type Choice = { id: string; label: string; sub: string; group: string; live: boolean };

function choicesOf(t: PlaceTargets, kind: Kind, look: PlaceLook): Choice[] {
  if (kind === 'division') return t.divisions.map(x => ({ id: x.id, label: `${x.name} division`, sub: look === 'edit' ? x.seasonName : '', group: x.seasonName, live: x.live }));
  if (kind === 'team') return t.teams.map(x => ({ id: x.id, label: x.name, sub: look === 'edit' ? x.divisionName : '', group: x.divisionName, live: x.live }));
  if (kind === 'tournament') return t.tournaments.map(x => ({ id: x.id, label: x.name, sub: tournamentDates(x), group: '', live: x.live }));
  return t.events.map(x => ({ id: x.id, label: x.name, sub: eventDates(x), group: '', live: x.live }));
}

/**
 * Is this place deleted since the deal was made? Read from the deal's `gone` ("kind:<id>", the deal route's `targetsFound`):
 * the same answer the business's link pauses on, never worked out again from the pick list (which leaves out a staff-only
 * event that still exists).
 */
export const placeGone = (gone: ReadonlySet<string> | undefined, r: PlaceRow): boolean =>
  r.kind !== 'club' && !!r.targetId && !!gone?.has(targetKey(r.kind, r.targetId));

function optionsFor(t: PlaceTargets, rows: readonly PlaceRow[], index: number, look: PlaceLook, holds: readonly DealHold[]): SublinedOption<string>[] {
  const row = rows[index];
  if (row.kind === 'club') return [];
  const kind = row.kind;
  const all = choicesOf(t, kind, look);
  // Picked in another field of this kind: listed, greyed, said why.
  const others = new Set(rows.filter((r, i) => i !== index && r.kind === kind && r.targetId).map(r => r.targetId));
  const mark = (o: SublinedOption<string>): SublinedOption<string> => (others.has(o.value) ? { ...o, sub: D.offer.alreadyOn, disabled: true } : o);
  if (look === 'offer') {
    const live = all.filter(x => x.live);
    const groups = [...new Set(live.map(x => x.group))];
    // Group headings only where they say something: several seasons or divisions, or a team's division.
    const grouped = groups.length > 1 || (kind === 'team' && !!groups[0]);
    return live.map(x => mark({ value: x.id, name: x.label, sub: placeSubLine(x.sub, takenWords(holds, kind, x.id)), group: grouped ? x.group : undefined }));
  }
  const gone = row.targetId && !all.some(x => x.id === row.targetId)
    ? [{ value: row.targetId, name: placeLabel({ kind, targetName: row.name ?? null }), sub: '', disabled: true }] : [];
  return [...gone, ...all.filter(x => x.live || x.id === row.targetId).map(x => {
    const h = holdersOf(holds, kind, x.id)[0];
    return mark({ value: x.id, name: x.label, sub: placeSubLine(x.sub, h ? D.offer.taken(h.name, '') : '') });
  })];
}

/** One place's picker (a division, team, tournament or event), or the club's plain text. */
function PlaceField({ id, rows, index, look, targets, holds, disabled, placeholder, onPick }: {
  id: string; rows: readonly PlaceRow[]; index: number; look: PlaceLook; targets: PlaceTargets; holds: readonly DealHold[];
  disabled?: boolean; placeholder?: string; onPick: (index: number, targetId: string) => void;
}) {
  const row = rows[index];
  if (row.kind === 'club') return <p className={css.placeFixedRow}>{D.list.theClub}</p>;
  return (
    <SublinedChoice id={id} label={W.pkg.kindLabel[row.kind]} variant="toolbar" disabled={disabled}
      triggerClassName={`${ck.select} ${shared.convChoiceToolbarField}`}
      placeholder={placeholder ?? D.offer.placePick(row.kind)} value={row.targetId || null}
      onChange={v => onPick(index, v)} options={optionsFor(targets, rows, index, look, holds)} />
  );
}

/** The divisions others hold, for an empty division field's quiet line ("U9 and U10 already have a sponsor."). */
function takenDivisionsHint(t: PlaceTargets, holds: readonly DealHold[], row: PlaceRow): string | null {
  if (row.kind !== 'division' || row.targetId) return null;
  const names = t.divisions.filter(x => x.live && takenWords(holds, 'division', x.id)).map(x => x.name);
  if (!names.length) return null;
  return D.offer.takenHint(joinWithAnd(names));
}

/**
 * The deal's ONE place, as each window shipped it (a one-place deal reads exactly as before): the Offer window's "Shows on *"
 * with its taken line, "Last year: …", the taken divisions and the error; Change this deal's "Shows on" with the rule alone
 * (and "Deleted. Pick another …" while its place has gone: a paused link, owner 2026-12-04).
 * A club place is the plain "Your home page" (the Offer window's with "Set by the package.").
 */
export function PlaceSingle({ id, look, rows, targets, holds, gone, staffOnly, disabled, error, showLastYear, onPick }: {
  id: string; look: PlaceLook; rows: readonly PlaceRow[]; targets: PlaceTargets; holds: readonly DealHold[];
  /** Change this deal: the deal's deleted places (`DealRead.gone`). */ gone?: ReadonlySet<string>;
  /** The part of `gone` that is an event shown to club staff only (`DealRead.staffOnly`). */ staffOnly?: ReadonlySet<string>; disabled?: boolean;
  error: string | null; showLastYear?: boolean; onPick: (index: number, targetId: string) => void;
}) {
  const row = rows[0];
  if (row.kind === 'club') {
    return (
      <div className={ck.field}>
        <span className={ck.label}>{D.offer.showsOn}</span>
        <p className={css.placeFixed}>{D.list.theClub}</p>
        {look === 'offer' && <p className={ck.hint}>{D.offer.showsOnClubHint}</p>}
      </div>
    );
  }
  const taken = row.targetId ? takenWords(holds, row.kind, row.targetId) : '';
  const others = look === 'offer' ? takenDivisionsHint(targets, holds, row) : null;
  return (
    <div className={ck.field}>
      <label className={ck.label} htmlFor={id}>{D.offer.showsOn}{look === 'offer' && <> <span className={ck.required} aria-hidden>*</span></>}</label>
      <PlaceField id={id} rows={rows} index={0} look={look} targets={targets} holds={holds} disabled={disabled}
        placeholder={look === 'offer' ? D.offer.showsOn : undefined} onPick={onPick} />
      {look === 'edit' && !error && placeGone(gone, row) && <p className={ck.hint}>{D.deal.placeGone(row.kind as Kind, false, placeGone(staffOnly, row))}</p>}
      {taken && <p className={ck.hint}>{look === 'offer' ? `${taken}. ${D.offer.takenRule}` : D.offer.takenRule}</p>}
      {showLastYear && row.lastYear && <p className={ck.hint}>{D.again.lastYearPlace(row.lastYear)}</p>}
      {others && <p className={`${ck.hint} ${css.deskOnly}`}>{others}</p>}
      {error && <p className={css.error} role="alert">{error}</p>}
    </div>
  );
}

/** "+ Add a place": a menu of the five kinds; the club once; nothing at 10 (P1 A's limit, a deal's too). */
export function AddPlaceMenu({ id, rows, disabled, onAdd }: {
  id: string; rows: readonly PlaceRow[]; disabled?: boolean; onAdd: (kind: SponsorPlaceKind) => void;
}) {
  if (rows.length >= DEAL_PLACES_MAX) return null;
  const clubOn = rows.some(r => r.kind === 'club');
  return (
    <div>
      <SublinedChoice id={id} label={W.pkg.addPlace} variant="menu" value={null} placeholder={W.pkg.addPlace} disabled={disabled}
        triggerClassName={ADD_DOOR_CLASS} leading={<Plus size={14} aria-hidden />} caret={false} listWidth={280}
        onChange={k => onAdd(k)}
        options={SPONSOR_PLACE_KINDS.map(k => ({
          value: k, name: W.pkg.kindLabel[k], sub: k === 'club' && clubOn ? D.offer.alreadyOn : '', disabled: k === 'club' && clubOn,
        }))} />
    </div>
  );
}

/**
 * The deal's SEVERAL places (drawing tab 3, "Offering Gold"; tab 4, Change this deal): "Shows on", then each place's field
 * labelled with its kind, its ✕ (none on the last), and what is said under it; the rule sentence once; the changed line;
 * the door. `errorAt` is the place the window's error belongs under.
 */
export function PlaceList({ idPrefix, look, rows, targets, holds, gone: goneSet, staffOnly, disabled, errorAt, error, changedLine, showLastYear, onPick, onRemove, onAdd }: {
  idPrefix: string; look: PlaceLook; rows: readonly PlaceRow[]; targets: PlaceTargets; holds: readonly DealHold[];
  /** Change this deal: the deal's deleted places (`DealRead.gone`). */ gone?: ReadonlySet<string>;
  /** The part of `gone` that is an event shown to club staff only (`DealRead.staffOnly`). */ staffOnly?: ReadonlySet<string>; disabled?: boolean;
  errorAt: number | null; error: string | null; changedLine: string | null; showLastYear?: boolean;
  onPick: (index: number, targetId: string) => void; onRemove: (index: number) => void; onAdd: (kind: SponsorPlaceKind) => void;
}) {
  const anyTaken = rows.some(r => r.kind !== 'club' && !!r.targetId && !!takenWords(holds, r.kind, r.targetId));
  return (
    <div className={ck.field}>
      <span className={`${ck.label} ${css.groupHead}`}>{D.offer.showsOn}</span>
      <FieldRows label={D.offer.showsOn}>
        {rows.map((r, i) => {
          const fieldId = `${idPrefix}-place-${i}`;
          const taken = r.kind !== 'club' && r.targetId ? takenWords(holds, r.kind, r.targetId) : '';
          const gone = look === 'edit' && placeGone(goneSet, r);
          const others = look === 'offer' ? takenDivisionsHint(targets, holds, r) : null;
          // The ✕'s name for a screen reader: the place picked, else its kind ("Take U11 division off this deal").
          const picked = r.kind !== 'club' && r.targetId
            ? choicesOf(targets, r.kind, 'edit').find(x => x.id === r.targetId)?.label ?? placeLabel({ kind: r.kind, targetName: r.name ?? null })
            : null;
          const said = r.kind === 'club' ? D.list.theClub : picked ?? W.pkg.kindLabel[r.kind];
          const under = (
            <>
              {gone && errorAt !== i && <p className={ck.hint}>{D.deal.placeGone(r.kind as Kind, true, placeGone(staffOnly, r))}</p>}
              {taken && <p className={ck.hint}>{taken}.</p>}
              {showLastYear && r.lastYear && <p className={ck.hint}>{D.again.lastYearPlace(r.lastYear)}</p>}
              {others && <p className={`${ck.hint} ${css.deskOnly}`}>{others}</p>}
              {errorAt === i && error && <p className={css.error} role="alert">{error}</p>}
            </>
          );
          return (
            // A place is its kind and its pick; the list never reorders, so its position is its identity.
            <FieldRow key={i} under={under}
              remove={rows.length > 1 ? { label: D.offer.removePlace(said), disabled, onClick: () => onRemove(i) } : undefined}>
              {r.kind === 'club'
                ? <span className={ck.label}>{W.pkg.kindLabel.club}</span>
                : <label className={ck.label} htmlFor={fieldId}>{W.pkg.kindLabel[r.kind]} <span className={ck.required} aria-hidden>*</span></label>}
              <PlaceField id={fieldId} rows={rows} index={i} look={look} targets={targets} holds={holds} disabled={disabled} onPick={onPick} />
            </FieldRow>
          );
        })}
      </FieldRows>
      {anyTaken && <p className={ck.hint}>{D.offer.takenRule}</p>}
      {changedLine && <p className={ck.hint}>{changedLine}</p>}
      <AddPlaceMenu id={`${idPrefix}-add-place`} rows={rows} disabled={disabled} onAdd={onAdd} />
    </div>
  );
}
