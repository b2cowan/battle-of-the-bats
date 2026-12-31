'use client';
/**
 * Rep Teams › Add a team › Start a new team (Club Tier Stage 2, specimen 1: "Add team keeps the team-cap window Stage 1
 * built"). Creating ASKS (house rule 2026-09-24) — an explicit Add, in the kit's form window, which on
 * a phone fills the screen and covers the bar (the drawer-layers ruling). At the plan's team limit
 * the refusal opens the team-cap window OVER this form, so what was typed is still here to add once
 * the club has moved up a band.
 *
 * TEAM STRUCTURE STAGE 1 (gate drawing tab 4, ruling 4 = A): Level (absent in a club with one level or none) and Label
 * replace Group and Division; the team's first season and its birth years arrive here. With birth years, adding the team
 * also starts that season — the same record "Start the first season" makes, through the same server path. Left empty,
 * the team is added with no season, as before. "That's U13." reads the age group from the birth years once the club's
 * list is checked; nothing is read from the name. Description stays on the team page.
 */
import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import KitDialog from './KitDialog';
import type { TeamCapRefusal } from './TeamCapDialog';
import ck from './ClubKit.module.css';
import { repKit } from './RepKit';
import { BornYearsBoxes, BornHeld } from './BornYears';
import { OFFERED_SPORT_OPTIONS, DEFAULT_SPORT } from '@/lib/sports';
import { TEAM_COLOUR_EXAMPLE } from '@/lib/club-board-view';
import { checkBornYears, cutoffFor } from '@/lib/born-years';
import { teamAgeGroup } from '@/lib/team-age-group';
import { TEAM_STRUCTURE_WORDS as W } from '@/lib/team-structure-words';
import { REP_TEAMS_WORDS } from '@/lib/rep-teams-words';
import type { AgeSetup } from './team-structure/ageSetup';
import s from './team-structure/TeamStructure.module.css';
import type { OrgPlan, RepTeamGroup } from '@/lib/types';

const TeamCapDialog = dynamic(() => import('./TeamCapDialog'));

function slugify(v: string): string {
  return v.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
}

export type AddedTeam = { id: string; name: string; seasonStarted: boolean; seasonName: string | null; seasonError: string | null };

export default function AddTeamDialog({
  orgSlug, org, isOwner, groups, setup, defaultGroupId, onClose, onCreated,
}: {
  orgSlug: string;
  org: { slug: string; name: string; planId: OrgPlan; subscriptionPeriod?: 'monthly' | 'annual' };
  isOwner: boolean;
  /** May archive a team: the owner and admins. Someone who runs every level may start a team and archives none (Stage 5B, ask 5). */
  groups: RepTeamGroup[];
  /** The club's age list, labels and season year (null while it loads: the window still adds a team without them). */
  setup: AgeSetup | null;
  /** The one level the board is filtered to, when exactly one is ticked — a new team usually belongs where you are looking. */
  defaultGroupId: string | null;
  onClose: () => void;
  onCreated: (team: AddedTeam) => void;
}) {
  const oneLevel = groups.length === 1 ? groups[0].id : null;
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [sport, setSport] = useState<string>(DEFAULT_SPORT);
  const [groupId, setGroupId] = useState(defaultGroupId ?? oneLevel ?? '');
  const [labelId, setLabelId] = useState('');
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState<number>(setup?.seasonYear ?? thisYear);
  const [bornFrom, setBornFrom] = useState('');
  const [bornTo, setBornTo] = useState('');
  const [color, setColor] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [labelError, setLabelError] = useState('');
  const [capRefusal, setCapRefusal] = useState<TeamCapRefusal | null>(null);

  const cutoff = cutoffFor(setup?.cutoffs, sport);
  const born = checkBornYears(bornFrom, bornTo, cutoff, thisYear);
  const hasYears = bornFrom.trim() !== '' || bornTo.trim() !== '';
  const thats = useMemo(() => {
    if (!setup?.checked || !hasYears || !born.ok) return null;
    const r = teamAgeGroup(setup.list, born.years, year, cutoff);
    return r.group ? W.thatsAgeGroup(r.group.name) : `${r.reason}.`;
  }, [setup, hasYears, born, year, cutoff]);

  const ready = name.trim().length > 0 && slug.trim().length > 0 && (!hasYears || born.ok);
  // The season years offered: this year, the year the club's seasons carry, and the next.
  const years = [...new Set([thisYear - 1, thisYear, setup?.seasonYear ?? thisYear, thisYear + 1])].sort((a, b) => a - b);

  async function add() {
    if (!ready || busy) return;
    setBusy(true);
    setError('');
    setLabelError('');
    try {
      const res = await fetch(`/api/admin/rep-teams/teams?orgSlug=${encodeURIComponent(orgSlug)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(), slug: slug.trim(), sport: sport || DEFAULT_SPORT,
          color: color.trim() || null, groupId: groupId || null, labelId: labelId || null,
          firstSeason: hasYears ? { year, bornFrom: bornFrom.trim() || null, bornTo: bornTo.trim() || null } : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && data.code === 'team_limit_reached') { setCapRefusal(data as TeamCapRefusal); return; }
      if (res.status === 409 && data.code === 'label_clash') { setLabelError(data.error); return; }
      if (!res.ok) { setError(data.error ?? 'The team could not be added. Please try again.'); return; }
      onCreated({
        id: data.team?.id, name: name.trim(), seasonStarted: data.seasonStarted === true,
        seasonName: data.programYear?.name ?? null, seasonError: data.seasonError ?? null,
      });
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const labels = setup?.labels ?? [];
  return (
    <>
      <KitDialog
        kind="form"
        size="medium"
        title={REP_TEAMS_WORDS.add}
        onClose={onClose}
        busy={busy}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>Cancel</button>
            <button type="button" className="btn btn-lime" onClick={add} disabled={!ready || busy}>
              {busy ? 'Adding…' : REP_TEAMS_WORDS.add}
            </button>
          </>
        }
      >
        {error && <p className={repKit.formError} role="alert">{error}</p>}
        <label className={ck.field}>
          <span className={ck.label}>Team name<span className={repKit.req} aria-hidden>*</span></span>
          <input
            className={ck.input}
            value={name}
            maxLength={100}
            placeholder="e.g. 13U AA"
            onChange={e => { setName(e.target.value); if (!slugEdited) setSlug(slugify(e.target.value)); }}
          />
        </label>
        <label className={ck.field}>
          <span className={ck.label}>Public address<span className={repKit.req} aria-hidden>*</span></span>
          <input
            className={ck.input}
            value={slug}
            onChange={e => { setSlugEdited(true); setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')); }}
          />
          <span className={ck.hint}>{orgSlug}/teams/{slug || 'team-name'} · lowercase letters, numbers and hyphens.</span>
        </label>
        {(groups.length > 1 || labels.length > 0) && (
          <div className={repKit.fieldGrid}>
            {groups.length > 1 && (
              <label className={ck.field}>
                <span className={ck.label}>{W.level}</span>
                <select className={ck.select} value={groupId} onChange={e => { setGroupId(e.target.value); setLabelError(''); }}>
                  <option value="">{W.noLevel}</option>
                  {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </label>
            )}
            {labels.length > 0 && (
              <label className={ck.field}>
                <span className={ck.label}>{W.label}</span>
                <select className={ck.select} value={labelId} onChange={e => { setLabelId(e.target.value); setLabelError(''); }}
                  aria-invalid={labelError ? true : undefined}>
                  <option value="">{W.none}</option>
                  {labels.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
                {labelError && <BornHeld>{labelError}</BornHeld>}
              </label>
            )}
          </div>
        )}
        <div className={repKit.fieldGrid}>
          <label className={ck.field}>
            <span className={ck.label}>{W.firstSeason}</span>
            <select className={ck.select} value={year} onChange={e => setYear(Number(e.target.value))}>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
          <div className={ck.field}>
            <span className={ck.label} id="add-team-born">{W.birthYears}</span>
            <BornYearsBoxes from={bornFrom} to={bornTo} onFrom={setBornFrom} onTo={setBornTo} cutoff={cutoff}
              held={hasYears && !born.ok} describedBy="add-team-born-note" />
            {hasYears && !born.ok && <BornHeld>{born.held}</BornHeld>}
            {thats && <span className={s.thats}>{thats}</span>}
          </div>
        </div>
        <p id="add-team-born-note" className={ck.hint}>{W.firstSeasonNote(year)}</p>
        <div className={repKit.fieldGrid}>
          <label className={ck.field}>
            <span className={ck.label}>Sport</span>
            <select className={ck.select} value={sport} onChange={e => setSport(e.target.value)}>
              {OFFERED_SPORT_OPTIONS.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </label>
          <label className={ck.field}>
            <span className={ck.label}>Colour</span>
            <span className={repKit.fieldRow}>
              <i className={repKit.colourSwatch} style={{ background: /^#[0-9a-fA-F]{6}$/.test(color) ? color : undefined }} aria-hidden />
              <input className={ck.input} value={color} maxLength={7} placeholder={TEAM_COLOUR_EXAMPLE} onChange={e => setColor(e.target.value)} />
            </span>
          </label>
        </div>
      </KitDialog>

      {capRefusal && (
        <TeamCapDialog
          refusal={capRefusal}
          org={org}
          isOwner={isOwner}
          onClose={() => setCapRefusal(null)}
          onArchive={() => { setCapRefusal(null); onClose(); }}
          // Moved up a band: the form is still open with what was typed — press Add a team again.
          onMoved={() => { setCapRefusal(null); setError(''); }}
        />
      )}
    </>
  );
}
