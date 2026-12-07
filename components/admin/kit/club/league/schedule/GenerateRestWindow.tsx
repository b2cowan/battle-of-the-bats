'use client';
import { useCallback, useMemo, useRef, useState } from 'react';
import KitDialog, { DialogCancel } from '../../KitDialog';
import ck from '../../ClubKit.module.css';
import { repKit, useDeferredLoad } from '../../RepKit';
import LoadingState from '@/components/shared/LoadingState';
import s from '../time/LeagueTime.module.css';
import g from './GenerateGames.module.css';
import GenerateDrafts from './GenerateDrafts';
import { DRAFTS_A_PAGE } from '@/lib/league-generate-drafts';
import { lengthRows, postGenerate, readReply, rowsOf } from './GenerateGamesWindow';
import GameLengthField from './GameLengthField';
import {
  GENERATE_WORDS as W, gameLengthFacts, openingGameMinutes, type GenerateRestReply, type RestDraftsReply,
} from '@/lib/league-game-generator';
import type { LeagueTime } from '@/lib/league-time';
import type { LeagueHealthGame, LeagueHealthPractice, LeagueHealthRules } from '@/lib/league-schedule-health';
import { orgDayKey, utcToZonedInputs } from '@/lib/timezone';
import { dayWords } from '@/lib/calendar-recipe';
import { formatTimeRange } from '@/lib/utils';

/**
 * GENERATE THE REST (Scheduling, end to end, Stage 3: ruling 6 and asks S3·7 and S3·8 of 2026-11-27; drawing tab 5). Offered
 * in Tools for the division picked when it has games, open game slots from now, and games still to play. Two steps:
 *   1 · what is still to play (a game waiting for a date, a cancelled game with no make-up, a match-up the raised plan adds)
 *       and the open slots it can go into, the door to more time in the line;
 *   2 · the drafts, the same window, cards, switch and statement as Generate games', each scored as the whole season after
 *       its games. On a published division the save's games wait in Changes to send, like any change (S3·8): no email here.
 * STAGE 8 (S8·GL5, GL7): step 1 shows Each game too, opening on the division's saved length; a change reads the open game
 * slots again at the new length, and is saved with the games this places (from then on). Games already on the schedule keep
 * their own times.
 */
export default function GenerateRestWindow({
  seasonName, division, time, api, orgQuery, practices, rules, existing, place, onOpenTime, onSeePermit, onChanged, onSaved, onClose,
}: {
  seasonName: string;
  division: { id: string; name: string; teams: readonly { id: string; name: string }[]; /** Its saved game length. */ gameMinutes?: number | null };
  /** House league's time as the page read it (Each game's rows and line); null while it reads. */
  time: LeagueTime | null;
  api: string;
  orgQuery: string;
  practices: readonly LeagueHealthPractice[];
  rules: LeagueHealthRules;
  /** The division's games as Schedule health reads them (the season the drafts are scored as). */
  existing: readonly LeagueHealthGame[];
  place: (venueId: string, facilityId: string | null, sectionMask?: number) => string;
  onOpenTime: (divisionId: string) => void;
  onSeePermit: (permitId: string) => void;
  /** The division's games moved under the drafts: the page reads them again, so `existing` is the season as it is now. */
  onChanged: () => void;
  onSaved: (said: string) => void;
  onClose: () => void;
}) {
  const [level, setLevel] = useState<'what' | 'drafts'>('what');
  const [rest, setRest] = useState<GenerateRestReply | null>(null);
  const [drafts, setDrafts] = useState<RestDraftsReply | null>(null);
  const [chosen, setChosen] = useState(0);
  const [remade, setRemade] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  /** A new length's open game slots are still being read: no drafts until the list shows that length. */
  const [reading, setReading] = useState(false);
  /** Each game as picked here; undefined = not touched, so the server cuts to the division's saved length. */
  const [picked, setPicked] = useState<number | null | undefined>(undefined);
  const name = division.name;
  const team = (id: string) => division.teams.find(t => t.id === id)?.name ?? '';
  // `gameMinutes: undefined` is left out of the request (the server then cuts to the saved length).
  const post = useCallback((body: Record<string, unknown>) => postGenerate(api, orgQuery, division.id, { ...body, gameMinutes: picked }),
    [api, orgQuery, division.id, picked]);
  // Each game's rows: the division's game time, as Generate games' step 1 reads it.
  const lengthOf = useMemo(() => (time ? lengthRows(rowsOf(time, r => r.use?.divisionId === division.id && r.use.kind === 'games')) : []), [time, division.id]);
  const longest = useMemo(() => gameLengthFacts(lengthOf, null).longest, [lengthOf]);
  const opening = openingGameMinutes(division.gameMinutes ?? null, longest);
  const minutes = picked !== undefined ? picked : rest ? rest.gameMinutes : opening.minutes;
  const facts = useMemo(() => gameLengthFacts(lengthOf, minutes, true), [lengthOf, minutes]);
  // The drafts' inputs held steady across renders, so each card's health and facts are worked out once per page of drafts.
  const divisionPractices = useMemo(() => practices.filter(x => x.divisionId === division.id), [practices, division.id]);
  const open = rest?.open.length ?? 0;
  const mode = useMemo(() => (drafts ? { kind: 'rest' as const, existing, plan: drafts.plan, open } : null), [drafts, existing, open]);

  const asked = useRef(0);
  const loadRest = useCallback(async () => {
    const mine = ++asked.current;
    setFailed(false);
    setError(null);
    const { ok, data } = await readReply<GenerateRestReply>(await post({ step: 'rest' }));
    if (mine !== asked.current) return; // a newer length's read answers instead
    setReading(false);
    if (ok && data) setRest(data); else { setError(data?.error ?? null); setFailed(true); }
  }, [post]);
  // A new length reads the open game slots again: `post` carries it, so `loadRest` changes and the deferred read re-runs.
  useDeferredLoad(true, loadRest);
  const pickLength = (m: number | null) => { setDrafts(null); setReading(true); setFailed(false); setPicked(m); };

  async function makeDrafts(page: number, again = false) {
    setBusy(true);
    setError(null);
    const { ok, data } = await readReply<RestDraftsReply>(await post({ step: 'rest_drafts', page }));
    setBusy(false);
    if (!ok || !data) { setError(data?.error ?? W.draftsFailed); return; }
    if (!data.drafts.length) { setError(W.restNone(name)); setLevel('what'); return; }
    setDrafts(data);
    setChosen(0);
    setRemade(again);
    setLevel('drafts');
  }

  async function save() {
    const d = drafts?.drafts[chosen];
    if (!d) return;
    setBusy(true);
    setError(null);
    const { ok, data } = await readReply<{ saved: number }>(await post({ step: 'rest_save', seed: d.seed, fingerprint: d.fingerprint }));
    setBusy(false);
    if (ok && data) { onSaved(W.restSaved(data.saved, !!rest?.published)); return; }
    // S3·9's rule here too: the schedule moved under the drafts — make them again, nothing saved. What is still to play is
    // read first (the cards' open slots count from it), and the page reads its games again (the cards score the season
    // after them).
    if (data?.code === 'changed') { onChanged(); await loadRest(); void makeDrafts(0, true); return; }
    setError(data?.error ?? W.failed);
  }

  const errorLine = error && <p className={repKit.formError} role="alert">{error}</p>;
  let body: React.ReactNode;
  let footer: React.ReactNode;
  let footerStart: React.ReactNode = null;
  let title = W.restTitle(name);
  let eyebrow = W.restEyebrow(seasonName, 1);
  const cancel = <DialogCancel>{W.cancel}</DialogCancel>;

  if (level === 'what') {
    if (!rest) {
      body = failed ? <>{errorLine}<p className={ck.hint}>{W.restLoadFailed}</p></> : <LoadingState inline label="Loading what is still to play…" />;
      footer = <>{cancel}{failed && <button type="button" className="btn btn-lime" onClick={() => void loadRest()}>{W.tryAgain}</button>}</>;
    } else {
      const n = rest.items.length;
      const fits = n > 0 && n <= rest.open.length;
      body = <>
        {errorLine}
        {failed && <p className={ck.hint}>{W.restLoadFailed}</p>}
        <p className={ck.hint}>{W.restPlan(name, rest.plan)} {n > 0 && W.restStill(n)}</p>
        <div className={g.restTables}>
          {n > 0 && (
            <div className={repKit.tableFrame}>
              <table className={repKit.table}>
                <thead><tr><th scope="col">{W.restGame}</th><th scope="col">{W.restWhat}</th><th scope="col">{W.restWas}</th></tr></thead>
                <tbody>
                  {rest.items.map((x, i) => (
                    <tr key={`${x.gameId ?? 'new'}-${i}`}>
                      <td>{team(x.homeTeamId)} vs {team(x.awayTeamId)}</td>
                      <td>{x.what === 'postponed' ? W.restPostponed : x.what === 'cancelled' ? W.restCancelled : W.restNew}</td>
                      <td>{x.wasOn ? dayWords(orgDayKey(x.wasOn)) : <span className={repKit.dim}>{W.restNoDate}</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {lengthOf.length > 0 && (
            <GameLengthField id="rest-each-game" value={minutes} facts={facts} disabled={busy}
              noLongerFits={picked === undefined ? opening.noLongerFits : null} onChange={pickLength} />
          )}
          <h3 className={s.stretchTitle}>{W.restOpenTitle(name)}</h3>
          <div className={repKit.tableFrame}>
            <table className={repKit.table}>
              <thead><tr><th scope="col">{W.restDate}</th><th scope="col">{W.restTime}</th><th scope="col">{W.restPlace}</th></tr></thead>
              <tbody>
                {rest.open.map(o => (
                  <tr key={o.slotId}>
                    <td>{dayWords(orgDayKey(o.startsAt))}</td>
                    <td>{formatTimeRange(utcToZonedInputs(o.startsAt).time, utcToZonedInputs(o.endsAt).time)}</td>
                    <td>{o.place}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {rest.unpaired.map(t => <p key={t} className={ck.hint}>{W.restUnpaired(team(t))}</p>)}
        <p className={ck.hint}>
          {fits ? `${W.restLine(n, rest.open.length)} ${W.restLeft(rest.open.length - n)}` : W.restShort(n, rest.open.length, name)}{' '}
          <button type="button" className={s.lineDoor} onClick={() => onOpenTime(division.id)}>{W.changeIt}</button>
        </p>
      </>;
      footerStart = <span>{W.nothingSavedYet}</span>;
      // A new length that could not be read leaves the old list on screen: the way on is to read it again.
      footer = <>{cancel}{failed
        ? <button type="button" className="btn btn-lime" onClick={() => void loadRest()}>{W.tryAgain}</button>
        : fits && <button type="button" className="btn btn-lime" onClick={() => void makeDrafts(0)} disabled={busy || reading}>{busy ? W.makingDrafts : W.generateDrafts}</button>}</>;
    }
  } else if (drafts && rest && mode) {
    title = W.restDraftsTitle;
    eyebrow = W.restEyebrow(seasonName, 2);
    const d = drafts.drafts[chosen] ?? drafts.drafts[0];
    const n = d?.games.length ?? 0;
    body = <>
      {errorLine}
      <GenerateDrafts
        divisionId={division.id} divisionName={name} teams={division.teams}
        drafts={drafts.drafts} shared={drafts.shared} first={drafts.page * DRAFTS_A_PAGE} more={drafts.more}
        chosen={chosen} onChoose={setChosen} onMore={() => void makeDrafts(drafts.page + 1)} busy={busy}
        notice={remade ? { lead: W.restChanged(name), rest: '' } : null}
        practices={divisionPractices} rules={rules}
        mode={mode} place={place} onSeePermit={onSeePermit}
        statement={rest.published
          ? { lead: W.restSaveLeadPublished(n), rest: W.restSaveRestPublished(n) }
          : { lead: W.restSaveLeadDraft(n, name) }}
      />
    </>;
    footer = <>
      <button type="button" className="btn btn-outline" onClick={() => { setError(null); setLevel('what'); }} disabled={busy}>{W.back}</button>
      <button type="button" className="btn btn-lime" onClick={() => void save()} disabled={busy || !d}>{busy ? W.saving : W.save(n)}</button>
    </>;
  }

  return (
    <KitDialog kind="form" size={level === 'drafts' ? 'xwide' : 'medium'} eyebrow={eyebrow} title={title} onClose={onClose} busy={busy}
      levelKey={level} footer={footer} footerStart={footerStart}>
      {body}
    </KitDialog>
  );
}
