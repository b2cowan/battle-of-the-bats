'use client';
import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import KitDialog, { DialogCancel } from '../../KitDialog';
import ck from '../../ClubKit.module.css';
import { repKit } from '../../RepKit';
import WhereField from '@/components/venue/WhereField';
import { AddVenueWindow } from '../../VenueLibraryWindows';
import DateInput from '@/components/shared/DateInput';
import TimeInput from '@/components/shared/TimeInput';
import { endFollowingStart } from '@/lib/date-field';
import { addBookingDefaults } from '@/lib/league-add-defaults';
import { tournamentToday, utcToZonedInputs } from '@/lib/timezone';
import { fieldNounFor } from '@/lib/sports';
import { EMPTY_WHERE, clubVenueOptions, pickClubVenue, whereLibraryBody, whereOfLibraryRow, type WhereValue } from '@/lib/where-field';
import { PRACTICE_WINDOW_WORDS as W } from '@/lib/league-practice-time';
import type { ClubVenueOption, LeaguePractice, LeagueTeam } from '@/lib/types';
import { useLeagueLine } from '../schedule/useLeagueLine';
import g from '../schedule/GameWindow.module.css';
import seg from '../LeagueSeason.module.css';
import p from './PracticeWindow.module.css';

const F = W.form;
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

interface Draft {
  /** The team it is for — chosen on Add (the schedule draws every team's practices together), fixed on an edit. */
  teamId: string;
  recurring: boolean;
  date: string;
  dayOfWeek: string;
  from: string;
  to: string;
  startTime: string;
  endTime: string;
  where: WhereValue;
  notes: string;
}

/** A hand-booked practice opened to edit (Stage 11b Part 4, h2's pencil): this one, or this one and the rest of its
 *  series — `reach` is each practice it moves and its club day (asked first, so the line checks exactly them). */
export interface PracticeEdit { practice: LeaguePractice; scope: 'one' | 'rest'; reach: { id: string; date: string }[] }

/** What a save wrote: how many practices, and the first clash the league warns of (it saves anyway). */
export interface PracticeSaved { count: number; warning: string | null }

/**
 * ADD A PRACTICE, AND A PRACTICE'S PENCIL (owner, 2026-12-01: the same window as a game's — it was the screen's one
 * older form). Add asks the team and Single or Recurring series; the pencil's form is the record turned into fields with
 * ✓ in the pencil's spot (a record reads first and edits whole). What Add starts filled in with is
 * `addBookingDefaults`; the pencil's form starts from the practice.
 * ⚖ The league's line under Venue and its one rule are the game window's (`useLeagueLine`); a refusal is said once.
 */
export default function PracticeFormWindow({ team = null, teams, divisionName, divisionId, venues, sport, api, orgQuery, checkPath, orgSlug, seasonStart, seasonEnd, practiceMinutes, editing = null, hearLine, onSeePermit, onSaved, onUnchanged, onChanged, onVenueAdded, onClose }: {
  /** The practice's team on an edit; null on Add, which asks (`teams`). */
  team?: LeagueTeam | null;
  /** Add's choice of team: the division's (9d-2a step 3 — Add › A practice). */
  teams: LeagueTeam[];
  divisionName: string;
  /** The shown division, for a team that names none. */
  divisionId: string;
  venues: ClubVenueOption[];
  sport: string | null | undefined;
  /** `/api/admin/house-league/seasons/{id}/practices`, and the org's `?orgSlug=`. */
  api: string;
  orgQuery: string;
  checkPath: string;
  orgSlug: string;
  seasonStart: string | null;
  seasonEnd: string | null;
  /** The division's practice length from Practice time; undefined where none is saved. */
  practiceMinutes?: number;
  editing?: PracticeEdit | null;
  /** 4d: on an edit, who is told (`practiceHearWords(…, 'edit', …)`), under Notes. */
  hearLine?: string;
  /** "See the permit" on the line's club-time answer, as the game window's (owner, walk §640 call 1). */
  onSeePermit: (permitId: string) => void;
  /** A venue added from the Where list (Club seats Stage 1, ask 9): the page reads the library again. */
  onVenueAdded?: () => void;
  onSaved: (saved: PracticeSaved) => Promise<unknown> | void;
  /** ✓ on a form nothing was typed into. */
  onUnchanged?: () => void;
  /** A save that failed may have moved part of a series: the season reads again. */
  onChanged: () => Promise<unknown>;
  onClose: () => void;
}) {
  const [add] = useState(() => addBookingDefaults({ seasonStart, seasonEnd, today: tournamentToday(), minutes: practiceMinutes }));
  const [seed] = useState<Draft>(() => {
    const was = editing?.practice;
    const start = was?.scheduledAt ? utcToZonedInputs(was.scheduledAt) : null;
    const end = was?.endsAt ? utcToZonedInputs(was.endsAt) : null;
    return {
      teamId: team?.id ?? teams[0]?.id ?? '',
      recurring: false,
      date: was ? start?.date ?? '' : add.date,
      dayOfWeek: '2',
      from: add.seriesFrom,
      to: add.seriesTo,
      startTime: start?.time || add.startTime,
      endTime: was ? end?.time ?? '' : add.endTime,
      where: was ? whereOfLibraryRow(was, venues) : EMPTY_WHERE,
      notes: was?.notes ?? '',
    };
  });
  const [draft, setDraft] = useState<Draft>(seed);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Presses of Save: each brings its error into view again. */
  const [presses, setPresses] = useState(0);
  /** A save has gone to the server and not landed, so part of a series may have moved: the form as it opened is no
   *  longer "unchanged" (typing the old values back has to be sent). */
  const [unlanded, setUnlanded] = useState(false);
  /** The error sits at the top of a form that scrolls (a series on a phone is long): it is brought into view. */
  const intoView = useCallback((el: HTMLParagraphElement | null) => el?.scrollIntoView({ block: 'nearest' }), []);

  const rest = editing?.scope === 'rest';
  const series = !editing && draft.recurring;
  const dirty = JSON.stringify(draft) !== JSON.stringify(seed);
  /** Add, or a pencil's form with something to save: the only times a booking is being placed, so the only times the
   *  line is asked (the game window's rule: a form nothing was typed into never holds its ✓ over a standing clash). */
  const placing = !editing || dirty || unlanded;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => { setDraft(d => ({ ...d, [k]: v })); setError(null); };
  /** The start as it was before the box was emptied: the end still follows it (an end left behind a new, later start
   *  would save a practice running into the next day). */
  const clearedStart = useRef('');
  const setStart = (v: string) => {
    const was = draft.startTime || clearedStart.current;
    clearedStart.current = v ? '' : was;
    setDraft(d => ({ ...d, startTime: v, endTime: v ? endFollowingStart(was, v, d.endTime) : d.endTime }));
    setError(null);
  };

  // The line under the field (Club Tier Stage 6a): a series is checked date by date — the same dates the save will
  // write — and its refusal names the date; another program's booking names its dates in amber. An edit checks the
  // dates it reaches, leaving out the practices it moves.
  const { refused, placingSaid, line, checking, lineIsCurrent } = useLeagueLine({
    checkPath, sport, where: draft.where, venues, kind: 'practice', teamId: draft.teamId,
    series: series
      ? { dayOfWeek: Number(draft.dayOfWeek), startDate: draft.from, endDate: draft.to, startTime: draft.startTime, endTime: draft.endTime }
      : null,
    occurrence: !placing || rest || series ? null : { date: draft.date, startTime: draft.startTime, endTime: draft.endTime },
    occurrences: placing && rest ? editing!.reach.map(r => ({ date: r.date, startTime: draft.startTime, endTime: draft.endTime })) : null,
    excludePracticeIds: editing ? editing.reach.map(r => r.id) : null,
    onSeePermit,
  });
  const blocked = refused || checking || !draft.teamId;

  async function save() {
    if (blocked || saving) return;
    if (editing && !dirty && !unlanded) { onUnchanged?.(); return; }
    setPresses(n => n + 1);
    const missing = series
      ? (!draft.from || !draft.to || !draft.startTime || !draft.endTime ? W.refusals.badSeries : null)
      : (!draft.startTime || (!rest && !draft.date) ? W.refusals.badTime : null);
    if (missing) { setError(missing); return; }
    setError(null);
    const shared = { startTime: draft.startTime, endTime: draft.endTime || null, ...whereLibraryBody(draft.where) };
    const body = editing
      ? { action: 'edit', scope: editing.scope, scheduledDate: draft.date, ...shared, notes: draft.notes }
      : {
        teamId: draft.teamId,
        divisionId: teams.find(t => t.id === draft.teamId)?.divisionId ?? (divisionId || null),
        recurring: draft.recurring, ...shared, notes: draft.notes || null,
        ...(draft.recurring ? { dayOfWeek: Number(draft.dayOfWeek), startDate: draft.from, endDate: draft.to } : { scheduledDate: draft.date }),
      };
    // Busy from the press: while the line is asked once more the window can't be closed under the save.
    setSaving(true);
    try {
      if (!(await lineIsCurrent())) return;
      const res = await fetch(`${api}${editing ? `/${editing.practice.id}` : ''}${orgQuery}`, {
        method: editing ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? W.couldNotSave);
        setUnlanded(true);
        // A series that moved part of the way before a failure reads as it now is (/review).
        if (editing) void onChanged();
        return;
      }
      // Busy until the host has read the season again: the window stays until what it saved can be read.
      await onSaved({ count: data.count ?? 1, warning: Array.isArray(data.warnings) && data.warnings.length ? data.warnings[0] : null });
    } catch {
      setError(W.dropped);
      setUnlanded(true);
      // The save may have landed with its answer lost: the season reads again, so a second press isn't made blind.
      void onChanged();
    } finally {
      setSaving(false);
    }
  }

  const noun = fieldNounFor(sport);
  const inClub = venues.length > 0;
  const [addingVenue, setAddingVenue] = useState(false);
  // A venue added here is offered at once (the page's library re-read lands later, and a failed one must not lose it).
  const [addedVenues, setAddedVenues] = useState<ClubVenueOption[]>([]);
  const whereVenues = addedVenues.length ? [...venues.filter(v => !addedVenues.some(a => a.id === v.id)), ...addedVenues] : venues;
  const timeFields = (
    <>
      <label className={ck.field}>
        <span className={ck.label}>{F.startTime}</span>
        <TimeInput className={ck.input} value={draft.startTime} onChange={setStart} />
      </label>
      <label className={ck.field}>
        <span className={ck.label}>{F.endTime}</span>
        <TimeInput className={ck.input} value={draft.endTime} onChange={v => set('endTime', v)} />
      </label>
    </>
  );
  const form = (
    <>
      {/* Said once (owner 2026-12-01): a placing refusal the line under Venue is already saying is not repeated here. */}
      {error && error !== placingSaid && <p key={presses} ref={intoView} className={repKit.formError} role="alert">{error}</p>}
      {rest && <p className={ck.hint}>{W.editRestHint}</p>}
      {!editing && (
        <>
          <label className={ck.field}>
            <span className={ck.label}>{F.team}</span>
            <select className={ck.select} value={draft.teamId} onChange={e => set('teamId', e.target.value)}>
              {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <div className={`${seg.seg} ${p.kind}`} role="group" aria-label={F.kind}>
            <button type="button" aria-pressed={!draft.recurring} onClick={() => set('recurring', false)}>{F.single}</button>
            <button type="button" aria-pressed={draft.recurring} onClick={() => set('recurring', true)}>{F.series}</button>
          </div>
        </>
      )}
      {series ? (
        <>
          <label className={ck.field}>
            <span className={ck.label}>{F.dayOfWeek}</span>
            <select className={ck.select} value={draft.dayOfWeek} onChange={e => set('dayOfWeek', e.target.value)}>
              {DAY_NAMES.map((n, i) => <option key={n} value={String(i)}>{n}</option>)}
            </select>
          </label>
          <div className={g.pair}>
            <label className={ck.field}>
              <span className={ck.label}>{F.fromDate}</span>
              <DateInput className={ck.input} value={draft.from} openOn={add.openOn} onChange={v => set('from', v)} />
            </label>
            <label className={ck.field}>
              <span className={ck.label}>{F.toDate}</span>
              <DateInput className={ck.input} value={draft.to} openOn={add.openOn} rangeStart={draft.from || undefined} onChange={v => set('to', v)} />
            </label>
          </div>
          <div className={g.pair}>{timeFields}</div>
        </>
      ) : rest ? <div className={g.pair}>{timeFields}</div> : (
        <div className={g.three}>
          <label className={ck.field}>
            <span className={ck.label}>{F.date}</span>
            <DateInput className={ck.input} value={draft.date} openOn={add.openOn} onChange={v => set('date', v)} />
          </label>
          {timeFields}
        </div>
      )}
      <div className={ck.field}>
        <WhereField
          idPrefix="hl-practice"
          sport={sport}
          value={draft.where}
          onChange={w => set('where', w)}
          clubVenues={whereVenues}
          inClub={inClub || whereVenues.length > 0}
          // Library venues only on the club side (Club seats Stage 1, ask 16); adding one on the spot (ask 9).
          libraryOnly
          onAddVenue={() => setAddingVenue(true)}
          classes={{ field: ck.field, label: ck.label, input: ck.input, select: ck.select, hint: ck.hint }}
          line={line}
          footHint={!inClub ? (
            <p className={ck.hint}>
              <Link className={ck.link} href={`/${orgSlug}/admin/permits/venues`}>Set up your {noun.toLowerCase()}s once</Link> to pick them from a list.
            </p>
          ) : null}
        />
        {addingVenue && (
          // org-slug-ok: the window joins `q` ("orgSlug=…") onto its endpoint.
          <AddVenueWindow q={orgQuery.replace(/^\?/, '')} raised onClose={() => setAddingVenue(false)}
            onAdded={v => {
              const option = clubVenueOptions([v])[0];
              if (option) { setAddedVenues(a => [...a.filter(x => x.id !== option.id), option]); set('where', pickClubVenue(option, null)); }
              setAddingVenue(false);
              onVenueAdded?.();
            }} />
        )}
      </div>
      <label className={ck.field}>
        <span className={ck.label}>{W.notes}</span>
        <textarea className={ck.textarea} value={draft.notes} onChange={e => set('notes', e.target.value)} rows={2} />
      </label>
      {/* 4d: who is told, one quiet line under Notes on an edit (a notes-only save leaves nothing waiting). */}
      {editing && hearLine && <p className={ck.hint}>{hearLine}</p>}
    </>
  );

  if (editing) {
    return (
      <KitDialog kind="form" size="medium" record eyebrow={W.eyebrow(divisionName)} title={W.title(team?.name ?? 'Team')}
        onClose={onClose} busy={saving} dirty={dirty} levelKey="edit"
        edit={{ editing: true, label: W.edit, onToggle: () => void save(), disabled: saving || blocked }}>
        {form}
      </KitDialog>
    );
  }
  return (
    <KitDialog kind="form" size="medium" eyebrow={W.eyebrow(divisionName)} title={F.addTitle} onClose={onClose} busy={saving} dirty={dirty}
      footer={<>
        <DialogCancel>{F.cancel}</DialogCancel>
        <button type="button" className="btn btn-lime" onClick={() => void save()} disabled={saving || blocked}>
          {saving ? F.saving : draft.recurring ? F.createSeries : F.create}
        </button>
      </>}>
      {form}
    </KitDialog>
  );
}
