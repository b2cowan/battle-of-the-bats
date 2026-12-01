'use client';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import KitDialog, { DialogReason } from '../../KitDialog';
import ck from '../../ClubKit.module.css';
import { RecordDelete, repKit } from '../../RepKit';
import { PickField } from '../../PermitWindows';
import { AddVenueWindow } from '../../VenueLibraryWindows';
import VenuePicker from '../../events/VenuePicker';
import { clubVenueOptions } from '@/lib/where-field';
import DateInput from '@/components/shared/DateInput';
import TimeInput from '@/components/shared/TimeInput';
import { endMinFor } from '@/lib/date-field';
import { WEEKDAY_OPTIONS } from '@/lib/permit-words';
import { tournamentToday, utcToZonedInputs } from '@/lib/timezone';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import type { LibraryVenue } from '@/lib/venue-library';
import { LEAGUE_TIME_WORDS, type LeagueOwnTime } from '@/lib/league-time';
import {
  OWN_TIME_SLOT_MINUTES, OWN_TIME_WORDS as W, ownTimeComingOffLine, ownTimeCountLine, ownTimeHeldLine, ownTimePracticesOff,
  type OwnTimeComingOff, type OwnTimeForm, type OwnTimePreview,
} from '@/lib/league-own-time';
import AskForTime from './AskForTime';
import s from './LeagueTime.module.css';

/**
 * ADD YOUR OWN TIME — a level of House league's time (Scheduling end to end Stage 6, step 5; drawing
 * SCHEDULING_STAGE6_DRAWINGS.html tabs 1–5 and 8; rulings S6·1–S6·9). One form adds and changes: a venue and its
 * facilities, days, hours, the slot length and the dates — New schedule's row of hours, with no name, changeover or dates off.
 * The server answers as the fields change (lib/league-own-time-server.ts): the count, the slots another booking holds (left
 * out, listed), and a permitted place (a league admin: refused by the permit's name, with Ask for time; an owner or an admin:
 * the club's time from the permit, the olive note). The venue comes from the library-only Venue box, and "＋ Add a venue"
 * raises the library's own Add venue over the form (S1·2's pattern).
 *
 * ⚖ A hook, not a window: the level is drawn inside House league's time's one KitDialog (its head, foot and Back), so its
 * parts come back as pieces the window places. Its draft lives in the window's level (`draft`/`onDraft`), so ← back drops it.
 */

export type OwnTimeDraft = OwnTimeForm;

/** A fresh form: the season's days from today, nothing picked. */
export function blankOwnTime(seasonStart: string | null, seasonEnd: string | null): OwnTimeDraft {
  const today = tournamentToday();
  return {
    venueId: '', facilityIds: [], weekdays: [], startTime: '', endTime: '', slotMinutes: 60,
    startsOn: seasonStart && seasonStart > today ? seasonStart : today, endsOn: seasonEnd ?? '',
  };
}

/** The change form, on the time as it is stored. */
export const ownTimeDraftOf = (o: LeagueOwnTime): OwnTimeDraft => ({
  venueId: o.venueId, facilityIds: [...o.facilityIds], weekdays: [...o.weekdays], startTime: o.startTime, endTime: o.endTime,
  slotMinutes: o.slotMinutes, startsOn: o.startsOn, endsOn: o.endsOn,
});

const complete = (d: OwnTimeDraft) => !!(d.venueId && d.weekdays.length && d.startTime && d.endTime && d.endTime > d.startTime && d.startsOn && d.endsOn && d.endsOn >= d.startsOn);
const sameDraft = (a: OwnTimeDraft, b: OwnTimeDraft) => JSON.stringify(a) === JSON.stringify(b);

export function useOwnTimeLevel(p: {
  active: boolean;
  orgSlug: string;
  seasonId: string;
  /** The season's dates: the days First day and Last day can pick. */
  seasonStart: string | null;
  seasonEnd: string | null;
  /** The season's own schedule being changed (null: adding). */
  own: { scheduleId: string; time: LeagueOwnTime } | null;
  draft: OwnTimeDraft;
  onDraft: (d: OwnTimeDraft) => void;
  /** An owner or an admin: the door and the title read "Give house league time" (S6·9). */
  givesTime: boolean;
  /** A league admin (the one gate's `askForTime`): Ask for time beside the permit's answer. */
  canAsk: boolean;
  askedAt: string | null;
  onBack: () => void;
  /** A write landed: the window reads its time again, then this level closes. */
  onSaved: () => Promise<void> | void;
}) {
  const { active, orgSlug, seasonId, own, draft, onDraft, givesTime } = p;
  const q = `?orgSlug=${encodeURIComponent(orgSlug)}`;
  const api = `/api/admin/house-league/seasons/${seasonId}/time/own${q}`;
  const isPhone = useIsPhone();
  const [venues, setVenues] = useState<LibraryVenue[] | null>(null);
  const [addingVenue, setAddingVenue] = useState(false);
  const [preview, setPreview] = useState<OwnTimePreview | null>(null);
  const [previewFor, setPreviewFor] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<{ kind: 'change' | 'remove'; off: OwnTimeComingOff } | null>(null);
  const venueOf = useMemo(() => new Map((venues ?? []).map(v => [v.id, v])), [venues]);
  const venue = venueOf.get(draft.venueId) ?? null;
  const venueName = venue?.name ?? own?.time.venueName ?? '';
  const venueOptions = useMemo(() => clubVenueOptions(venues ?? []), [venues]);
  // None ticked is every facility at the venue (the shipped Facilities field's "every"): the server needs them named.
  const sent = useMemo<OwnTimeForm>(() => ({
    ...draft, facilityIds: draft.facilityIds.length ? draft.facilityIds : (venue?.facilities ?? []).map(f => f.id),
  }), [draft, venue]);
  const key = JSON.stringify(sent);

  // The club's active venues, once the level opens (the Venue library's picker read).
  useEffect(() => {
    if (!active || venues) return;
    let live = true;
    void fetch(`/api/admin/org/venues${q}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null)
      .then((list: LibraryVenue[] | null) => { if (live) setVenues(Array.isArray(list) ? list : []); });
    return () => { live = false; };
  }, [active, venues, q]);

  // The live answer: the count, the held slots, the permit. Half a second after the fields stop changing; a newer change
  // cancels the request in flight (each one plans the whole range on the server), never only drops its answer (/simplify).
  useEffect(() => {
    if (!active || !complete(draft) || !venues) return;
    const stop = new AbortController();
    const t = window.setTimeout(() => {
      void fetch(api, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: stop.signal,
        body: JSON.stringify({ action: 'preview', ...sent, ...(own ? { scheduleId: own.scheduleId } : {}) }),
      }).then(async r => ({ r, data: await r.json().catch(() => null) })).catch(() => null).then(x => {
        if (stop.signal.aborted) return;
        if (x?.r.ok && x.data) { setPreview(x.data as OwnTimePreview); setPreviewFor(key); setError(null); }
        else { setPreview(null); setPreviewFor(''); setError((x?.data as { error?: string } | null)?.error ?? W.notSaved); }
      });
    }, 500);
    return () => { stop.abort(); window.clearTimeout(t); };
  }, [active, api, key, sent, own, draft, venues]);

  const set = (patch: Partial<OwnTimeDraft>) => { setError(null); onDraft({ ...draft, ...patch }); };
  const ready = !!preview && previewFor === key && complete(draft);
  const changed = own ? !sameDraft(draft, ownTimeDraftOf(own.time)) : true;
  // The calendars offer only what the server takes (lib/league-own-time-server.ts `plan`): inside the season, from today on
  // an add; a change keeps its stored first day, even one before the season starts. A typed or phone-picked day outside
  // is still the server's to refuse.
  const today = tournamentToday();
  const seasonFirst = p.seasonStart ?? undefined;
  const lastPick = p.seasonEnd ?? undefined;
  const firstPick = own
    ? (seasonFirst && own.time.startsOn < seasonFirst ? own.time.startsOn : seasonFirst)
    : (seasonFirst && seasonFirst > today ? seasonFirst : today);

  const write = useCallback(async (body: Record<string, unknown>) => {
    setBusy(true);
    setError(null);
    const r = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    const data = (r ? await r.json().catch(() => null) : null) as { error?: string } | null;
    if (!r?.ok) { setBusy(false); setAsking(null); setError(data?.error ?? W.notSaved); return; }
    // The time is saved; a re-read that fails must never leave the form busy for good (/review 2026-11-30).
    try { await p.onSaved(); } finally { setBusy(false); setAsking(null); }
  }, [api, p]);

  async function save(confirmed = false) {
    if (!ready || busy) return;
    if (!own) { await write({ action: 'add', ...sent }); return; }
    const off = preview!.comingOff;
    if (!confirmed && off && (off.games.length || off.practices.length)) { setAsking({ kind: 'change', off }); return; }
    await write({ action: 'change', ...sent, scheduleId: own.scheduleId, version: own.time.version });
  }

  async function askRemove() {
    if (!own || busy) return;
    setBusy(true);
    const r = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'preview', remove: true, scheduleId: own.scheduleId }) }).catch(() => null);
    const data = (r ? await r.json().catch(() => null) : null) as { comingOff?: OwnTimeComingOff; error?: string } | null;
    setBusy(false);
    if (!r?.ok || !data?.comingOff) { setError(data?.error ?? W.notSaved); return; }
    setAsking({ kind: 'remove', off: data.comingOff });
  }

  if (!active) return null;

  const refused = ready && preview!.gives === 'refused';
  const club = ready && preview!.gives === 'club';
  const none = ready && preview!.free === 0;
  const title: ReactNode = own ? venueName || W.title : givesTime ? W.titleGives : W.title;
  const identity: ReactNode = own && ready ? W.sectionTag(preview!.free) : null;

  // ── The body ──
  const held = ready ? preview!.held : [];
  const heldShown = held.slice(0, 5);
  const heldBox = ready && held.length > 0 && !refused && (
    <div className={`${ck.notice} ${ck.noticeWarn}`} role="status">
      <div className={ck.noticeBody}>
        {none
          ? <><b className={s.ownNoteTitle}>{W.heldNone}</b> <span className={s.ownNoteSub}>{W.heldNoneSub}</span></>
          : <><b className={s.ownNoteTitle}>{W.heldSome(preview!.free, preview!.slots)}</b> <span className={s.ownNoteSub}>{W.heldSub(held.length)}</span></>}
        <ul className={s.ownHeld}>
          {heldShown.map(h => <li key={h.startsAt + h.ownerName}>{ownTimeHeldLine(h, iso => utcToZonedInputs(iso))}</li>)}
          {held.length > heldShown.length && <li>{W.heldMore(held.length - heldShown.length)}</li>}
        </ul>
      </div>
    </div>
  );
  const permitBox = refused && preview!.permit && (
    <div className={`${ck.notice} ${ck.noticeWarn}`} role="status">
      <div className={ck.noticeBody}>
        <b className={s.ownNoteTitle}>{W.permitTitle(venueName, preview!.permit.name, preview!.permit.endsOn)}</b> <span className={s.ownNoteSub}>{W.permitSub}</span>
        {p.canAsk && (
          <div className={s.ownAsk}>
            {/* org-slug-ok: the control adds `orgQuery` to its one call */}
            <AskForTime api={`/api/admin/house-league/seasons/${seasonId}`} orgQuery={q} askedAt={p.askedAt} />
          </div>
        )}
      </div>
    </div>
  );
  const countLine = ready && !refused && !none && (
    club
      // The kit's neutral notice, as the drawing names it (never a second olive of our own; /design 2026-11-30).
      ? <div className={ck.notice}><div className={ck.noticeBody}><b className={s.ownNoteTitle}>{W.fromPermit(preview!.permit?.name ?? '')}</b> <span className={s.ownNoteSub}>{ownTimeCountLine(preview!)} {W.fromPermitSub}</span></div></div>
      : <p className={s.ownCount}><b>{ownTimeCountLine(preview!)}</b> {own
          ? (preview!.comingOff?.slots ? W.changeOff(preview!.comingOff.slots) : null)
          : W.joins}</p>
  );
  const hideBelow = isPhone && refused;

  const body = (
    <div className={s.ownForm}>
      {!own && <p className={`${ck.hint} ${s.ownHint}`}>{givesTime ? W.hintGives : W.hint}</p>}
      <div className={s.ownPair}>
        <div className={ck.field}>
          <label className={ck.label} htmlFor="own-time-venue">Venue<span className={repKit.req} aria-hidden>*</span></label>
          <VenuePicker id="own-time-venue" venues={venueOptions} value={draft.venueId}
            current={own ? { id: own.time.venueId, name: own.time.venueName } : null}
            onChange={venueId => set({ venueId, facilityIds: [] })} onAddVenue={() => setAddingVenue(true)} />
        </div>
        <PickField id="own-time-facs" label="Facilities"
          options={(venue?.facilities ?? []).map(f => ({ id: f.id, label: f.name }))}
          selected={draft.facilityIds} onChange={ids => set({ facilityIds: ids })}
          everyLabel={!venue ? undefined : venue.facilities.length ? 'Every facility' : 'The whole venue'} disabled={!venue} placeholder="Choose a venue first" />
      </div>
      <div className={s.ownThree}>
        <PickField id="own-time-days" label="Days" required options={WEEKDAY_OPTIONS}
          selected={draft.weekdays.map(String)} onChange={ids => set({ weekdays: ids.map(Number).sort((x, y) => x - y) })} placeholder="Choose the days" />
        <label className={ck.field} htmlFor="own-time-from">
          <span className={ck.label}>From<span className={repKit.req} aria-hidden>*</span></span>
          <TimeInput id="own-time-from" step={300} className={ck.input} value={draft.startTime} onChange={v => set({ startTime: v })} />
        </label>
        <label className={ck.field} htmlFor="own-time-until">
          <span className={ck.label}>Until<span className={repKit.req} aria-hidden>*</span></span>
          <TimeInput id="own-time-until" step={300} className={ck.input} value={draft.endTime} min={endMinFor(draft.startTime) || undefined} onChange={v => set({ endTime: v })} />
        </label>
      </div>
      {!hideBelow && (
        <div className={s.ownThree}>
          <label className={ck.field} htmlFor="own-time-slot">
            <span className={ck.label}>Each slot</span>
            <select id="own-time-slot" className={ck.select} value={draft.slotMinutes} onChange={e => set({ slotMinutes: Number(e.target.value) })}>
              {[...new Set([...OWN_TIME_SLOT_MINUTES, draft.slotMinutes])].sort((x, y) => x - y).map(m => <option key={m} value={m}>{m} minutes</option>)}
            </select>
          </label>
          <label className={ck.field} htmlFor="own-time-first">
            <span className={ck.label}>First day</span>
            <DateInput id="own-time-first" className={ck.input} value={draft.startsOn} min={firstPick} max={lastPick} onChange={v => set({ startsOn: v })} />
          </label>
          <label className={ck.field} htmlFor="own-time-last">
            <span className={ck.label}>Last day</span>
            <DateInput id="own-time-last" className={ck.input} value={draft.endsOn} min={draft.startsOn || firstPick} max={lastPick}
              rangeStart={draft.startsOn || undefined} onChange={v => set({ endsOn: v })} />
          </label>
        </div>
      )}
      {permitBox}
      {heldBox}
      {countLine}
      {own && (
        <div className={s.more}>
          <RecordDelete onClick={() => void askRemove()} disabled={busy}>{W.remove}</RecordDelete>
        </div>
      )}
    </div>
  );

  // ── The foot ── Adding: what the count is checked against. Changing: how many fields changed, as the piece level's foot
  // says it (drawing tab 5; /design 2026-11-30).
  const changes = own ? (Object.keys(draft) as (keyof OwnTimeDraft)[])
    .filter(k => JSON.stringify(draft[k]) !== JSON.stringify(ownTimeDraftOf(own.time)[k])).length : 0;
  const footerStart: ReactNode = own
    ? <span>{changes ? LEAGUE_TIME_WORDS.piece.changes(changes) : LEAGUE_TIME_WORDS.nothingSaved}</span>
    : venueName && !refused ? <span>{W.checked(venueName)}</span> : null;
  const lime = own
    ? <button type="button" className="btn btn-lime" onClick={() => void save()} disabled={busy || !ready || !changed}>{W.change}</button>
    : refused || none
      ? null
      : <button type="button" className="btn btn-lime" onClick={() => void save()} disabled={busy || !ready}>
          {ready ? (club ? W.give(preview!.free) : W.add(preview!.free)) : W.addWaiting}
        </button>;
  // A refusal is said in the foot's reason slot, beside the button that met it — never at the top of a body that scrolls
  // (the one refusal line, KitDialog's DialogReason; /design 2026-11-30).
  const footer = <>
    {error && <DialogReason className={repKit.formError}>{error}</DialogReason>}
    <button type="button" className="btn btn-outline" onClick={p.onBack} disabled={busy}>Cancel</button>
    {lime}
  </>;

  const practicesOff = ownTimePracticesOff(asking?.off);
  const dialogs = <>
    {addingVenue && (
      // The library's own add (its route, its save rule), raised over the form so the days and hours stay typed.
      // ⚠ Without the "?": the window writes its own before the query ("??orgSlug" was refused, /review 2026-12-01).
      <AddVenueWindow q={q.slice(1)} raised onClose={() => setAddingVenue(false)}
        onAdded={v => {
          setVenues(list => [...(list ?? []).filter(x => x.id !== v.id), v].sort((a, b) => a.name.localeCompare(b.name)));
          set({ venueId: v.id, facilityIds: [] });
          setAddingVenue(false);
        }} />
    )}
    {asking && (
      <KitDialog kind="question" onClose={() => setAsking(null)} busy={busy}
        title={asking.kind === 'remove' ? W.askRemove(venueName) : W.askChange(asking.off.slots)}
        footer={<>
          <button type="button" className="btn btn-outline" onClick={() => setAsking(null)} disabled={busy}>Cancel</button>
          <button type="button" className="btn btn-danger" disabled={busy}
            onClick={() => void (asking.kind === 'remove'
              ? write({ action: 'remove', scheduleId: own!.scheduleId, version: own!.time.version })
              : save(true))}>
            {asking.kind === 'remove' ? W.removeAnd(practicesOff) : practicesOff ? W.saveAndRemove(practicesOff) : W.change}
          </button>
        </>}>
        {ownTimeComingOffLine(asking.off)
          ? <>
              <p>{W.askChangeBody(asking.off.slots, venueName)}</p>
              <p className={ck.notice}>{ownTimeComingOffLine(asking.off)}</p>
            </>
          : <p>{W.askRemoveEmpty(asking.off.slots)}</p>}
      </KitDialog>
    )}
  </>;

  return { title, identity, body, footer, footerStart, dialogs, busy, dirty: changed && complete(draft) };
}
