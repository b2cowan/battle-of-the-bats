'use client';
/**
 * A WRITTEN NO FOR A PLAYER NOT ON THE ANSWERS LIST (Club Website Stage 3, Session 3F-2, item 4b; the 3F-2 drawing's tabs 2–3,
 * ruled 2026-11-30 B1–B4 A). Owners and admins only: the door under Answers shows only to them, and the route refuses anyone else.
 *
 * One window, two levels, as the photo "From" picker: find the player by name (every rep roster the club has had, any season,
 * any status), then the picked player as one row with Change, what the No covers (each team and season with what is on file
 * and how many photos count them), and the record — who gave it, their email if any, the date, and the tick. One No covers
 * every team and season (B2 A); there is no Yes here (B3 A). A player whose every place is already No opens on the record,
 * with no form and no foot. Nothing is emailed to anyone.
 *
 * Item 4h (the 4h drawing's tabs 3–4, ruled 2026-11-30 N1–N4 A): the search also finds a child a photo still counts after their
 * roster place was removed ("(removed from the roster)"), and level 2 lists those photos by team and season. For such a child
 * the No goes on their own record, covers only those photos and is never a season's answer, so the tick's small line and the
 * opened-again line say so.
 */
import { useEffect, useRef, useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import { Callout, ClubRow, ClubRowBand, ClubRowList, LoadFailed } from '../RepKit';
import ck from '../ClubKit.module.css';
import LoadingState from '@/components/shared/LoadingState';
import SearchField from '@/components/shared/SearchField';
import { tournamentToday } from '@/lib/timezone';
import { CLUB_PHOTO_WORDS as W, clubAnswerHowText, photoWrittenNoTick } from '@/lib/club-photo-words';
import type { WrittenNoMatch } from '@/lib/club-photo-answers';
import type { ClubWrittenNoPlace, ClubWrittenNoRemoved } from '@/lib/club-photos-club';
import { day, dayWithYear, photosApi, postJson } from './club-photos-client';
import WrittenFromFields, { writtenError } from './WrittenFromFields';
import css from './ClubPhotos.module.css';

type PlayerRead = { childId: string; name: string; first: string; places: ClubWrittenNoPlace[]; removed: ClubWrittenNoRemoved[]; club: string };

/** A season's line in the search: team and year, "(left the team)" when marked so. Two shown, then "and N more". */
const SEASONS_SHOWN = 2;

/** "Yes on file, from the tryout form" / "No on file, from a written answer" / "No answer on file". */
function onFileLine(p: ClubWrittenNoPlace): string {
  if (p.answer === null) return W.writtenNoOnFile(null, null);
  return W.writtenNoOnFile(p.answer, p.how.kind === 'tryout_form' ? W.writtenNoFromTryout : W.writtenNoFromWritten);
}

/** A removed place's line (4h): "Removed from the roster, so no answer on file", or the No that covers it. */
function removedLine(g: ClubWrittenNoRemoved): string {
  if (g.answer === null) return W.writtenNoRemovedNoAnswer;
  return W.writtenNoOnFile('no', g.history[0]?.how.kind === 'tryout_form' ? W.writtenNoFromTryout : W.writtenNoFromWritten);
}

/** A season's answer history, newest first (the record window's style). */
function History({ list }: { list: ClubWrittenNoPlace['history'] }) {
  return (
    <ul className={css.historyList}>
      {list.map((h, i) => (
        <li key={i} data-earlier={i > 0 || undefined}>
          <b>{i === 0 ? (h.answer === 'yes' ? W.bandYes : W.bandNo) : `${W.earlier}: ${h.answer === 'yes' ? W.bandYes : W.bandNo}`}</b>
          <span>{W.rowCaption(day(h.on), clubAnswerHowText(h.how))}</span>
        </li>
      ))}
    </ul>
  );
}

export default function WrittenNoWindow({ orgSlug, openOnPlace, raised = false, onClose, onRecorded }: {
  orgSlug: string;
  /** Open straight on the child of this roster place (a row's "Record a No" on a past season's photo). */
  openOnPlace?: string | null;
  /** Opened over that photo's pick, which stays as it was underneath. */
  raised?: boolean;
  onClose: () => void;
  onRecorded: (message: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<{ q: string; players: WrittenNoMatch[] } | null>(null);
  const [findFailed, setFindFailed] = useState(false);
  const [pick, setPick] = useState<{ child: string } | { place: string } | null>(openOnPlace ? { place: openOnPlace } : null);
  const [player, setPlayer] = useState<PlayerRead | null>(null);
  const [playerFailed, setPlayerFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [on, setOn] = useState(tournamentToday());
  const [tick, setTick] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Level 1: the search, a beat after typing stops.
  const needle = query.trim();
  useEffect(() => {
    if (pick || needle.length === 0) return;
    let live = true;
    const t = window.setTimeout(() => {
      fetch(photosApi(orgSlug, '/written-no', { q: needle }), { cache: 'no-store' })
        .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((d: { players: WrittenNoMatch[] }) => { if (live) { setFound({ q: needle, players: d.players }); setFindFailed(false); } })
        .catch(() => { if (live) setFindFailed(true); });
    }, 250);
    return () => { live = false; window.clearTimeout(t); };
  }, [orgSlug, needle, pick]);

  // Level 2: the picked player.
  const pickKey = pick ? ('child' in pick ? `c:${pick.child}` : `p:${pick.place}`) : null;
  useEffect(() => {
    if (!pick) return;
    let live = true;
    fetch(photosApi(orgSlug, '/written-no', 'child' in pick ? { child: pick.child } : { place: pick.place }), { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: PlayerRead) => { if (live) { setPlayer(d); setPlayerFailed(false); } })
      .catch(() => { if (live) setPlayerFailed(true); });
    return () => { live = false; };
    // pickKey stands for pick: a new object with the same child must not reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgSlug, pickKey, attempt]);

  const backToFind = () => { setPick(null); setPlayer(null); setTick(false); setError(null); };
  // What was typed is about one player: picking another starts the record blank (walk §601, call 2). Cleared at the pick,
  // not on the way back, so the phone's Back and a re-pick of the same player lose nothing (/review).
  const typedFor = useRef<string | null>(null);
  const pickChild = (childId: string) => {
    if (typedFor.current !== childId) { setName(''); setEmail(''); setOn(tournamentToday()); typedFor.current = childId; }
    setPlayer(null); setPlayerFailed(false); setPick({ child: childId });
  };

  if (!pick) {
    const shown = found && found.q === needle ? found.players : null;
    return (
      <KitDialog kind="form" raised={raised} title={W.writtenNoTitle} identity={W.writtenNoSub} onClose={onClose} levelKey="find">
        <SearchField value={query} onChange={setQuery} label={W.writtenNoSearch} layout="fill" autoFocus />
        {needle.length === 0 && <p className={ck.hint}>{W.writtenNoEmpty}</p>}
        {findFailed && <Callout tone="bad" role="alert">{W.loadFailed}</Callout>}
        {needle.length > 0 && !shown && !findFailed && <LoadingState inline label={W.writtenNoLoading} />}
        {shown && shown.length === 0 && <p className={ck.hint} role="status">{W.writtenNoNoMatch}</p>}
        {shown && shown.length > 0 && (
          <div className={css.writtenNoList}>
            <ClubRowList label={W.writtenNoTitle}>
              <ClubRowBand>{W.writtenNoFound(shown.length)}</ClubRowBand>
              {shown.map(m => (
                <ClubRow key={m.childId} as="button" chevron title={m.name} onClick={() => pickChild(m.childId)}
                  caption={(
                    <>
                      {m.seasons.slice(0, SEASONS_SHOWN).map((s, i) => (
                        <span key={i} className={css.captionLine}>{W.writtenNoSeasonLine(s.team, s.year, s.mark)}</span>
                      ))}
                      {m.seasons.length > SEASONS_SHOWN && <span className={css.captionLine}>{W.writtenNoMoreSeasons(m.seasons.length - SEASONS_SHOWN)}</span>}
                    </>
                  )} />
              ))}
            </ClubRowList>
          </div>
        )}
      </KitDialog>
    );
  }

  // A child with no roster place left (4h) is named by the roster their photo's place was on; the newest season's first.
  const placeless = !!player && player.places.length === 0;
  const picked = player && (
    <span className={css.pickWords}><span className={css.pickTitle}>{player.name}</span><span className={css.pickLine}>
      {placeless && player.removed.length > 0 ? W.writtenNoRemovedFrom(player.removed[0].team) : W.writtenNoTeams(player.places.length, player.club)}
    </span></span>
  );
  const open = player ? [...player.places.filter(p => p.answer !== 'no'), ...player.removed.filter(g => g.answer === null)] : [];
  const allNo = !!player && open.length === 0;
  const missing: string[] = [];
  if (!name.trim()) missing.push(W.missingName);
  // The tick is never listed: its unticked box sits right above the foot (owner, 2026-12-01).
  const ready = !!player && !allNo && missing.length === 0 && tick;
  const send = async () => {
    if (!ready || !player) return;
    setBusy(true); setError(null);
    try {
      const r = await postJson(photosApi(orgSlug, '/written-no'), { child: player.childId, name, email, on, tick: true });
      if (r.ok) { onRecorded(W.writtenNoDone(Number(r.data.tookOff ?? 0), player.first)); return; }
      setError(writtenError(r.data.code));
    } catch { setError(W.failed); } finally { setBusy(false); }
  };

  return (
    <KitDialog kind="form" raised={raised} title={W.writtenNoTitle} identity={player?.name} onClose={onClose} busy={busy} levelKey="player"
      back={openOnPlace ? undefined : { label: W.writtenNoBack, onBack: backToFind }}
      dirty={!allNo && (!!name || !!email || tick)}
      footerStart={player && !allNo && missing.length > 0 ? <span>{W.missing(missing)}</span> : undefined}
      footer={player && !allNo ? (
        <>
          <DialogCancel>{W.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy || !ready} onClick={() => void send()}>{W.writtenNoRecord}</button>
        </>
      ) : undefined}>
      {playerFailed && <LoadFailed title={W.loadFailed} onRetry={() => { setPlayerFailed(false); setAttempt(n => n + 1); }} />}
      {!player && !playerFailed && <LoadingState inline label={W.writtenNoLoading} />}
      {player && (
        <>
          <div className={css.pickField}>
            <span className={ck.label}>{W.writtenNoPlayer}</span>
            {openOnPlace ? (
              <div className={css.pickRow}>{picked}</div>
            ) : (
              <button type="button" className={`${css.pickRow} ${css.pickDoor}`} onClick={backToFind}>
                {picked}
                <span className={css.pickChange}>{W.change}</span>
              </button>
            )}
          </div>
          {allNo ? (
            <>
              {player.places.map(p => (
                <div key={p.id}>
                  <span className={ck.label}>{W.teamSeason(p.team, p.year)}</span>
                  <History list={p.history} />
                </div>
              ))}
              {player.removed.map(g => (
                <div key={g.key}>
                  <span className={ck.label}>{W.writtenNoSeasonLine(g.team, g.year, 'removed')}</span>
                  <History list={g.history} />
                </div>
              ))}
              <p className={ck.hint}>{placeless ? W.writtenNoAllNoChild(player.first) : W.writtenNoAllNo}</p>
            </>
          ) : (
            <>
              <span className={ck.label}>{W.writtenNoCovers}</span>
              <ul className={css.historyList}>
                {player.places.map(p => (
                  <li key={p.id}>
                    <b>{W.teamSeason(p.team, p.year)}</b>
                    <span>{onFileLine(p)}</span>
                    <span>{W.writtenNoPhotos(p.photos, p.onSite)}</span>
                    {p.clearsLast && p.photos > p.onSite && <span>{W.writtenNoStays(p.photos - p.onSite, dayWithYear(p.clearsLast))}</span>}
                  </li>
                ))}
                {player.removed.map(g => (
                  <li key={g.key}>
                    <b>{W.teamSeason(g.team, g.year)}</b>
                    <span>{removedLine(g)}</span>
                    <span>{W.writtenNoPhotos(g.photos, g.onSite)}</span>
                    {g.clearsLast && g.photos > g.onSite && <span>{W.writtenNoStays(g.photos - g.onSite, dayWithYear(g.clearsLast))}</span>}
                  </li>
                ))}
              </ul>
              <Callout tone="warn">
                <b>{W.writtenNoCallout(player.first)}</b>
                <span className={css.calloutSmall}>{W.writtenNoCalloutSmall}</span>
              </Callout>
              <p>{W.writtenNoUse}</p>
              <WrittenFromFields idPrefix="written-no" emailHint={W.writtenNoEmailHint}
                name={name} onName={setName} email={email} onEmail={setEmail} on={on} onDate={setOn} />
              <label className={css.tickBox}>
                <input type="checkbox" checked={tick} onChange={e => setTick(e.target.checked)} />
                <span>
                  <span>{photoWrittenNoTick(player.first)}</span>
                  <span className={ck.hint}>{placeless ? W.writtenNoTickSmallChild(player.first)
                    : player.removed.some(g => g.answer === null) ? W.writtenNoTickSmallBoth(player.first) : W.writtenNoTickSmall}</span>
                </span>
              </label>
              {error && <Callout tone="bad" role="alert">{error}</Callout>}
            </>
          )}
        </>
      )}
    </KitDialog>
  );
}
