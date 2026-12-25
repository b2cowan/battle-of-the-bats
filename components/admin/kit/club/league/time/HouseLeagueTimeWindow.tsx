'use client';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { CalendarPlus, ChevronRight, Undo2 } from 'lucide-react';
import KitDialog, { DialogReason } from '../../KitDialog';
import ck from '../../ClubKit.module.css';
import { RecordAction, repKit, useDeferredLoad } from '../../RepKit';
import LoadingState from '@/components/shared/LoadingState';
import { CoachToolbarMenu, CoachToolbarMenuItem, CoachToolbarMenuSeparator } from '@/components/coaches/CoachToolbarMenu';
import { screenParts } from '@/components/admin/tournament/ScreenParts';
import { houseLeagueUse } from '@/lib/club-schedule-words';
import {
  askCounts, groupTick, hasNotGiven, hoursAWeek, hoursOf, keyOfUse, leaguePiece, partTick, pieceChanges, pieceDayWords, pieceMinutes,
  piecePartWords, practicesRemovedBy, pruneStage, rowChanges, toggleParts, LEAGUE_TIME_WORDS as W,
  type LeagueTime, type LeagueTimeChange, type LeagueUse, type PiecePart, type PieceStage, type PieceStretch, type Tick,
} from '@/lib/league-time';
import { formatTimeRange } from '@/lib/utils';
import { OWN_TIME_WORDS } from '@/lib/league-own-time';
import s from './LeagueTime.module.css';
import AskForTime from './AskForTime';
import { blankOwnTime, ownTimeDraftOf, useOwnTimeLevel, type OwnTimeDraft } from './OwnTimeLevel';
import type { LeagueOwnTime } from '@/lib/league-time';

/**
 * HOUSE LEAGUE'S TIME (Club Tier Stage 11b Part 3, frame k2; words HOUSE_LEAGUE_STAGE9D2_11B_COPY.md). Everything the
 * club gave house league, by the club's stretches, and how it is divided: each division's game time and practice time,
 * and Not used yet — which offers Use it for (one pair per division, then Choose parts…) to whoever runs the season. The
 * registrar reads it with no Give it to. The server (lib/league-time-server.ts) decides what is shown and refuses a Save
 * that went stale.
 *
 * ⚖ A DIVISION'S PIECE IS A LEVEL, never a second window (drawings "A piece's window", ruled 2026-10-27): a division's
 * row › opens it behind "← House league's time". Its parts are grouped without their use, so a part can be mixed ("8 of
 * 12 dates"); a part another division holds has no box, its holder a link to that piece (Back returns). Ticks STAGE —
 * per part, per weekday, per stretch, tri-state — and ONE Save sends them all (mig 394: every change or none). Cancel
 * and Back leave the level and drop its ticks; × asks first while anything is staged. Saving time back that has
 * practices still to come asks first, in red, naming the teams — and never promises a notice (Part 5 tells them).
 * Choose parts… asks which piece in one small step, then opens it with nothing new ticked.
 *
 * ⚖ Nothing to give (k4, adapted 2026-10-27, then /ux + /design; Scheduling end to end Stage 6, ruled 2026-11-30): the
 * club gave nothing → the empty state says so, with Ask for time for a league admin, and the season's own door. Everything
 * divided is not empty: the divisions' rows show with no Not used yet, and an owner or an admin reads k4's "no time left".
 * ⚖ ONE DOOR AT THE BODY'S FOOT (ruling 11, S6·9; `OwnTimeLevel.tsx`): "Add your own time" for whoever runs the season,
 * "Give house league time" for an owner or an admin. It opens the form as a level here: on a place the club holds a
 * permit for, a league admin is refused by the permit's name (with Ask for time), and an owner or an admin gives the
 * CLUB's time from that permit; anywhere else the time is the season's own. There is no door to the club's Schedules
 * any more (it replaced "Give house league more time"). The season's own time reads "Your own time at {place}", the place
 * the door to change or remove it (S6·3).
 * ⚖ A Save says what it saw (`from`, per slot): else the server refuses `changed` and the window reads again.
 */

type Level =
  | { kind: 'top' }
  | { kind: 'choose'; pick: string | null }
  | { kind: 'piece'; use: LeagueUse; stage: PieceStage }
  /** Stage 6: Add your own time (own null), or the season's own time to change. The draft rides with the level. */
  | { kind: 'own'; own: { scheduleId: string; time: LeagueOwnTime } | null; draft: OwnTimeDraft };

export default function HouseLeagueTimeWindow({ orgSlug, seasonId, seasonName, seasonStart, seasonEnd, canDivide, canAsk, canAddOwn, givesTime, openOn, openAdd, onClose, onChanged }: {
  orgSlug: string;
  seasonId: string;
  seasonName: string;
  /** The season's dates (Stage 6): the form's First day and Last day start inside them. */
  seasonStart: string | null;
  seasonEnd: string | null;
  /** Opens on this piece, House league's time behind it (Practice time's "+ Give U12 more time", Part 4). */
  openOn?: LeagueUse;
  /** Opens on the Add time form, House league's time behind it (Stage 6, ruling 12: the season's "Give this season time"). */
  openAdd?: boolean;
  /** Runs this season (owner, admin, league admin on a live season): Give it to and the piece's ticks show. */
  canDivide: boolean;
  /** Stage 6 (ruling 11): whoever runs the season on a plan with the club's scheduler — the door "Add your own time" ends
   *  the body, and the season's own time opens its change form. */
  canAddOwn: boolean;
  /** An owner or an admin (S6·9): the door reads "Give house league time", and on a permitted place the form gives the club's
   *  time from the permit. It replaces the old door to Schedules. */
  givesTime: boolean;
  /** Stage 13d (A3): the one gate's `askForTime` — the league admin's "Ask for time" beside the no-time sentence. */
  canAsk: boolean;
  onClose: () => void;
  /** A Save landed: the page reads its time line again. */
  onChanged?: () => void;
}) {
  const [time, setTime] = useState<LeagueTime | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [levels, setLevels] = useState<Level[]>(() => (openOn ? [{ kind: 'top' }, { kind: 'piece', use: openOn, stage: {} }]
    : openAdd && canAddOwn ? [{ kind: 'top' }, { kind: 'own', own: null, draft: blankOwnTime(seasonStart, seasonEnd) }] : [{ kind: 'top' }]));
  /** The question on Save: the practices it would remove, and the changes waiting on the answer. */
  const [asking, setAsking] = useState<{ changes: LeagueTimeChange[]; teams: string[]; count: number; parts: number; all: boolean; minutes: number } | null>(null);
  const url = `/api/admin/house-league/seasons/${seasonId}/time?orgSlug=${encodeURIComponent(orgSlug)}`;

  const load = useCallback(async () => {
    const r = await fetch(url, { cache: 'no-store' }).catch(() => null);
    const data = r ? await r.json().catch(() => null) : null;
    if (!r?.ok || !data) { setFailed((data as { error?: string } | null)?.error ?? W.loadFailed); return; }
    setTime(data as LeagueTime);
  }, [url]);

  useDeferredLoad(true, load);

  const level = levels[levels.length - 1];
  const below = levels[levels.length - 2] ?? null;
  const divisionName = useMemo(() => new Map((time?.divisions ?? []).map(d => [d.id, d.name])), [time]);
  const labelOfUse = (u: LeagueUse) => houseLeagueUse(divisionName.get(u.divisionId) ?? W.aDivision, u.kind);
  const levelLabel = (l: Level) => (l.kind === 'piece' ? labelOfUse(l.use) : l.kind === 'choose' ? W.choose.title
    : l.kind === 'own' ? (l.own?.time.venueName || (givesTime ? OWN_TIME_WORDS.titleGives : OWN_TIME_WORDS.title)) : W.title);

  const push = (l: Level) => { setFailed(null); setLevels(ls => [...ls, l]); };
  const up = () => { setFailed(null); setLevels(ls => (ls.length > 1 ? ls.slice(0, -1) : ls)); };
  const setStage = (stage: PieceStage) => setLevels(ls => ls.map((l, i) => (i === ls.length - 1 && l.kind === 'piece' ? { ...l, stage } : l)));

  /** One Save: every change or none. Its outcome, with the refusal's code. */
  async function save(changes: LeagueTimeChange[], failedWords: string = W.giveFailed): Promise<{ ok: boolean; code: string | null }> {
    setBusy(true);
    setFailed(null);
    const r = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ changes }),
    }).catch(() => null);
    const data = (r ? await r.json().catch(() => null) : null) as { error?: string; code?: string } | null;
    if (!r?.ok) setFailed(data?.error ?? failedWords);
    await load();
    setBusy(false);
    if (r?.ok) onChanged?.();
    return { ok: !!r?.ok, code: data?.code ?? null };
  }

  const piece = useMemo(() => (time && level.kind === 'piece' ? leaguePiece(time.sources, level.use) : []), [time, level]);
  // Stage 6: the Add your own time level (a hook: its parts are drawn in this one window).
  const openOwn = (own: { scheduleId: string; time: LeagueOwnTime } | null) =>
    push({ kind: 'own', own, draft: own ? ownTimeDraftOf(own.time) : blankOwnTime(seasonStart, seasonEnd) });
  const ownLevel = useOwnTimeLevel({
    active: level.kind === 'own' && !!time, orgSlug, seasonId, seasonStart, seasonEnd,
    own: level.kind === 'own' ? level.own : null,
    draft: level.kind === 'own' ? level.draft : blankOwnTime(seasonStart, seasonEnd),
    onDraft: draft => setLevels(ls => ls.map((l, i) => (i === ls.length - 1 && l.kind === 'own' ? { ...l, draft } : l))),
    givesTime, canAsk, askedAt: time?.askedAt ?? null,
    onBack: up,
    onSaved: async () => { await load(); onChanged?.(); setLevels(ls => (ls.length > 1 ? ls.slice(0, -1) : ls)); },
  });
  /** The door that ends the body (ruling 11): one door, named for who presses it (S6·9). */
  const ownDoor = canAddOwn && (
    <div className={s.more}>
      <RecordAction icon={<CalendarPlus size={13} aria-hidden />} disabled={busy} onClick={() => openOwn(null)}>
        {givesTime ? OWN_TIME_WORDS.doorGives : OWN_TIME_WORDS.door}
      </RecordAction>
    </div>
  );
  // The level's ticks against the time as it is now: another piece's Save may have taken what a tick here meant to take.
  const stage = level.kind === 'piece' ? pruneStage(piece, level.stage) : {};

  async function savePiece(confirmed = false) {
    if (level.kind !== 'piece' || !time) return;
    const changes = pieceChanges(piece, level.use, stage);
    if (!changes.length) return;
    const removed = practicesRemovedBy(changes, time.practices);
    if (removed.length && !confirmed) {
      setAsking({
        changes, count: removed.length,
        teams: [...new Set(removed.map(p => p.team).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en-CA', { numeric: true })),
        ...askCounts(piece, stage, new Set(removed.map(p => p.slotId))),
      });
      return;
    }
    setAsking(null);
    // The level saved is this one, whatever is on top when the answer comes back (the ticks and links wait while busy).
    const at = levels.length - 1;
    const r = await save(changes, W.piece.saveFailed);
    // Landed: back up from it. Refused `changed`: its ticks went stale with the time — it reads again, nothing staged.
    // Anything else (the network, a server error) keeps the ticks, so the league admin can press Save again.
    if (r.ok) { setFailed(null); setLevels(ls => ls.slice(0, Math.max(1, at))); }
    else if (r.code === 'changed') setLevels(ls => ls.map((l, i) => (i === at && l.kind === 'piece' ? { ...l, stage: {} } : l)));
  }

  const empty = time !== null && time.sources.length === 0;
  // Everything divided: an owner or an admin reads k4's "no time left" over the one door that gives more (S6·9).
  const allDivided = !!time && !empty && !hasNotGiven(time.sources);
  const staged = !!time && levels.some(l => l.kind === 'piece' && Object.keys(pruneStage(leaguePiece(time.sources, l.use), l.stage)).length > 0);

  // ── The level on screen: its head, body and foot ──────────────────────────────────────────────────────────────
  let title: ReactNode = W.title;
  let identity: ReactNode = null;
  let body: ReactNode;
  let footer: ReactNode;
  let footerStart: ReactNode = null;

  if (level.kind === 'own' && ownLevel) {
    title = ownLevel.title;
    identity = ownLevel.identity;
    body = ownLevel.body;
    footer = ownLevel.footer;
    footerStart = ownLevel.footerStart;
  } else if (level.kind === 'piece' && time) {
    const count = Object.keys(stage).length;
    const division = divisionName.get(level.use.divisionId) ?? W.aDivision;
    title = labelOfUse(level.use);
    identity = W.piece.figure(pieceMinutes(piece, stage));
    body = (
      <PieceLevel stretches={piece} stage={stage} busy={busy} canTick={canDivide} hint={canDivide ? W.piece.hint(division, level.use.kind) : null}
        manySources={time.sources.length > 1} nothing={W.piece.nothing(division, level.use.kind)}
        labelOfUse={labelOfUse} onStage={setStage} onOpen={use => push({ kind: 'piece', use, stage: {} })} />
    );
    if (canDivide) {
      footerStart = <span>{count ? W.piece.changes(count) : W.nothingSaved}</span>;
      footer = <>
        <button type="button" className="btn btn-outline" onClick={up} disabled={busy}>{W.piece.cancel}</button>
        <button type="button" className="btn btn-lime" onClick={() => void savePiece()} disabled={busy || !count}>{W.piece.save}</button>
      </>;
    }
  } else if (level.kind === 'choose' && time) {
    title = W.choose.title;
    body = (
      <fieldset className={s.choices}>
        <legend className={ck.hint}>{W.choose.hint}</legend>
        {time.divisions.flatMap(d => (['games', 'practices'] as const).map(kind => {
          const k = `${d.id}:${kind}`;
          return (
            <label key={k} className={s.choice}>
              <input type="radio" name="league-time-choose" checked={level.pick === k}
                onChange={() => setLevels(ls => ls.map((l, i) => (i === ls.length - 1 ? { kind: 'choose', pick: k } : l)))} />
              <span>{houseLeagueUse(d.name, kind)}</span>
            </label>
          );
        }))}
      </fieldset>
    );
    footer = <>
      <button type="button" className="btn btn-outline" onClick={up}>{W.piece.cancel}</button>
      <button type="button" className="btn btn-lime" disabled={!level.pick} onClick={() => {
        const [divisionId, kind] = (level.pick ?? '').split(':');
        // The piece replaces the step: its Back goes to House league's time, not to the question already answered.
        setLevels(ls => [...ls.slice(0, -1), { kind: 'piece', use: { divisionId, kind: kind as LeagueUse['kind'] }, stage: {} }]);
      }}>{W.choose.next}</button>
    </>;
  } else if (level.kind !== 'top') {
    // Opened on a piece (`openOn`) and still reading: only the loading line, no Back over a level not yet drawn (/review).
    body = !failed ? <LoadingState inline label="Loading house league’s time…" /> : null;
    footer = <button type="button" className="btn btn-outline" onClick={onClose}>{W.close}</button>;
  } else {
    footer = empty
      ? <button type="button" className="btn btn-lime" onClick={onClose}>{W.close}</button>
      : <button type="button" className="btn btn-lime" onClick={onClose}>{W.done}</button>;
    // The club's time changes in the club's schedule; the season's own changes here (drawing tab 1, note 3).
    footerStart = time && !empty ? <span>{canAddOwn ? OWN_TIME_WORDS.foot : W.foot}</span> : null;
    body = <>
      {!time && !failed && <LoadingState inline label="Loading house league’s time…" />}
      {empty && (givesTime
        ? <div className={s.empty}><p className={s.emptyNote}>{W.noneGivenClub}</p></div>
        : <div className={s.empty}>
            <p className={s.emptyNote}>{W.noneGivenLeagueAdmin}</p>
            {/* Stage 13d (A3): the one gate's `askForTime` (a league admin, never the registrar) — no names (C6 A). */}
            {/* org-slug-ok: the control adds `orgQuery` to its one call */}
            {canAsk && <AskForTime api={`/api/admin/house-league/seasons/${seasonId}`}
              orgQuery={`?orgSlug=${encodeURIComponent(orgSlug)}`} askedAt={time?.askedAt ?? null} />}
          </div>)}
      {time && time.sources.map(source => (
        <section key={source.scheduleId} className={s.source}>
          {source.own
            // Stage 6 (S6·3): the season's own time; the place's name is the door to change it (drawing tab 1, note 6).
            ? <p className={ck.hint}>
                {OWN_TIME_WORDS.sectionLead}
                {canAddOwn
                  ? <button type="button" className={s.ownPlace} disabled={busy} onClick={() => openOwn({ scheduleId: source.scheduleId, time: source.own! })}>{source.own.venueName}</button>
                  // Not a door for a reader who can't change it (/design 2026-11-30): plain bold, never underlined.
                  : <b>{source.own.venueName}</b>}
                {/* dot-join-ok: the place and its dates, one quiet line (drawing tab 1, two items) */}
                {' · '}{source.dates}
              </p>
            /* ⚖ Stage 5 (hub tab 6 ch1): "From the club, at {place}, {dates}." — the schedule's name was the club's label, and
               the hours-sum line goes (each row says its own hours). The door to the club's schedule, a week at a time, stays
               for everyone who reads this window (P2, owner 2026-12-09): it is where a league admin changes one date. */
            : <p className={ck.hint}>
                {W.source(source.venues, source.dates)}{' '}
                <Link href={`/${orgSlug}/admin/house-league/seasons/${seasonId}/club-schedule/${source.scheduleId}`} className={s.sourceLink}>{W.weekDoor} ›</Link>
              </p>}
          {source.stretches.map(stretch => (
            <div key={stretch.key} className={s.stretch}>
              <h3 className={s.stretchTitle}>{stretch.title}</h3>
              <div className={ck.list}>
                {stretch.rows.map(row => (
                  <div key={row.key} className={ck.row}>
                    <div className={ck.rowMain}>
                      <span className={ck.rowTitle}>{row.label}</span>
                      <span className={s.detail}>{row.detail}</span>
                      <span className={s.hoursUnder}>{hoursAWeek(row.minutesAWeek)}</span>
                    </div>
                    <span className={s.hours}>{hoursAWeek(row.minutesAWeek)}</span>
                    {!row.use && canDivide && time.divisions.length > 0 && (
                      <CoachToolbarMenu label={W.useItFor} overWindow align="end" disabled={busy} drawerOnPhone drawerTitle={W.useItFor}>
                        {time.divisions.flatMap(d => (['games', 'practices'] as const).map(kind => (
                          <CoachToolbarMenuItem key={`${d.id}:${kind}`} label={houseLeagueUse(d.name, kind)}
                            onSelect={() => void save(rowChanges(row, { divisionId: d.id, kind }))} />
                        )))}
                        <CoachToolbarMenuSeparator />
                        <CoachToolbarMenuItem label={W.chooseParts} onSelect={() => push({ kind: 'choose', pick: null })} />
                      </CoachToolbarMenu>
                    )}
                    {row.use && (
                      <button type="button" className={s.open} aria-label={W.piece.open(row.label)}
                        onClick={() => push({ kind: 'piece', use: row.use!, stage: {} })}>
                        <ChevronRight size={16} aria-hidden />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      ))}
      {/* Everything divided: the owner's "no time left" sentence; the one door below gives more (S6·9 folds the old door to
          Schedules into it). */}
      {allDivided && givesTime && <p className={`${ck.hint} ${s.more}`}>{W.noneLeftClub}</p>}
      {time && ownDoor}
    </>;
  }

  const levelKey = level.kind === 'piece' ? `piece:${keyOfUse(level.use)}:${levels.length}`
    : level.kind === 'own' ? `own:${level.own?.scheduleId ?? 'new'}:${levels.length}` : `${level.kind}:${levels.length}`;
  const hasFoot = footer != null || footerStart != null;

  return (
    <>
      <KitDialog kind="form" size="medium" eyebrow={level.kind === 'top' ? seasonName : null} title={title} identity={identity}
        onClose={onClose} busy={busy || !!ownLevel?.busy} dirty={staged || !!ownLevel?.dirty} footer={footer} footerStart={footerStart}
        back={below && time ? { label: levelLabel(below), onBack: up } : undefined} levelKey={levelKey}>
        {failed && (hasFoot && level.kind !== 'top'
          ? <DialogReason className={repKit.formError}>{failed}</DialogReason>
          : <p className={`${ck.notice} ${ck.noticeBad}`} role="alert">{failed}</p>)}
        {body}
      </KitDialog>
      {ownLevel?.dialogs}
      {asking && level.kind === 'piece' && (
        <KitDialog kind="question" onClose={() => setAsking(null)} busy={busy}
          title={W.ask.title(divisionName.get(level.use.divisionId) ?? W.aDivision, level.use.kind, asking.parts, asking.all)}
          footer={<>
            <button type="button" className="btn btn-outline" onClick={() => setAsking(null)} disabled={busy}>{W.piece.cancel}</button>
            <button type="button" className="btn btn-danger" onClick={() => void savePiece(true)} disabled={busy}>{W.ask.confirm(asking.count)}</button>
          </>}>
          <p>{W.ask.body(asking.minutes)}</p>
          <p className={`${ck.notice}`}>{W.ask.note(asking.teams)}</p>
        </KitDialog>
      )}
    </>
  );
}

const allParts = (stretches: readonly PieceStretch[]) => stretches.flatMap(x => x.days.flatMap(d => d.parts));

/** A box that can be some-ticked (a weekday, a stretch, a mixed part). */
function TickBox({ tick, onToggle, label, disabled }: { tick: Tick; onToggle: () => void; label: string; disabled: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = tick === 'mixed'; }, [tick]);
  return <input ref={ref} type="checkbox" className={screenParts.check22} checked={tick === 'on'} onChange={onToggle} aria-label={label} disabled={disabled} />;
}

/**
 * A DIVISION'S PIECE (drawings "A piece's window" b–g): each stretch, its weekdays, their parts. Whoever runs the season
 * ticks; the registrar reads only the parts the piece holds, with no boxes (g).
 */
function PieceLevel({ stretches, stage, busy, canTick, hint, manySources, nothing, labelOfUse, onStage, onOpen }: {
  stretches: PieceStretch[];
  stage: PieceStage;
  /** A Save is running: the ticks, the holders' links and the rare door wait for it (/review). */
  busy: boolean;
  canTick: boolean;
  hint: string | null;
  manySources: boolean;
  /** The registrar's read when the piece holds nothing. */
  nothing: string;
  labelOfUse: (u: LeagueUse) => string;
  onStage: (stage: PieceStage) => void;
  onOpen: (use: LeagueUse) => void;
}) {
  const mineAnywhere = allParts(stretches).some(p => p.mine.length);

  if (!canTick) {
    const rows = stretches
      .map(x => ({ x, parts: x.days.flatMap(d => d.parts).filter(p => p.mine.length) }))
      .filter(r => r.parts.length);
    if (!rows.length) return <p className={ck.hint}>{nothing}</p>;
    return (
      <div className={s.piece}>
        {rows.map(({ x, parts }) => (
          <section key={x.key} className={s.pieceStretch}>
            <h3 className={s.stretchTitle}>{manySources ? `${x.source} · ${x.title}` : x.title}</h3>
            {parts.map(p => {
              // One denominator in both views: the dates this piece could hold (its own and the ones not given yet).
              const all = p.mine.length + p.free.length;
              return (
                <div key={p.key} className={s.part}>
                  <span className={s.partText}>{pieceDayWords(p.weekday)} · {piecePartWords(p)}</span>
                  <span className={s.partRight}>{p.mine.length < all ? W.piece.ofDates(p.mine.length, all) : hoursOf(p.minutes)}</span>
                </div>
              );
            })}
          </section>
        ))}
      </div>
    );
  }

  /** What a part says on its right (a desk) or under it (a phone). */
  const right = (p: PiecePart, tick: Tick | null) => {
    if (tick === null) {
      const holder = p.held[0]?.use;
      return holder
        ? <button type="button" className={s.holder} disabled={busy} onClick={() => onOpen(holder)}>{W.piece.heldBy(labelOfUse(holder))}</button>
        : null;
    }
    return tick === 'mixed' ? W.piece.ofDates(p.mine.length, p.mine.length + p.free.length) : hoursOf(p.minutes);
  };

  return (
    <div className={s.piece}>
      {hint && <p className={ck.hint}>{hint}</p>}
      {stretches.map(x => {
        const parts = x.days.flatMap(d => d.parts);
        const sTick = groupTick(parts, stage);
        const title = manySources ? `${x.source} · ${x.title}` : x.title;
        return (
          <section key={x.key} className={s.pieceStretch}>
            <div className={s.stretchHead}>
              {sTick && <TickBox disabled={busy} tick={sTick} label={W.piece.tickAll(title)} onToggle={() => onStage(toggleParts(parts, stage))} />}
              <h3 className={s.stretchTitle}>{title}</h3>
            </div>
            {x.days.map(d => {
              const dTick = groupTick(d.parts, stage);
              const day = pieceDayWords(d.weekday);
              return (
                <div key={d.weekday} className={s.day}>
                  <div className={s.weekday}>
                    {dTick ? <TickBox disabled={busy} tick={dTick} label={W.piece.tickAll(day)} onToggle={() => onStage(toggleParts(d.parts, stage))} /> : <span className={s.noBox} />}
                    <span>{day}</span>
                  </div>
                  {d.parts.map(p => {
                    const tick = partTick(p, stage);
                    const words = right(p, tick);
                    const clock = formatTimeRange(p.start, p.end);
                    const changed = p.key in stage;
                    const inner = <>
                      {tick ? <TickBox disabled={busy} tick={tick} label={`${day} · ${piecePartWords(p)}`} onToggle={() => onStage(toggleParts([p], stage))} /> : <span className={s.noBox} />}
                      <span className={s.partText}>
                        <span>{clock}<span className={s.placeDesk}> · {p.place}</span></span>
                        <small className={s.partUnder}>{p.place}{words ? <> · {words}</> : null}</small>
                      </span>
                      <span className={s.partRight}>{words}</span>
                    </>;
                    const className = `${s.part} ${s.partSub}${changed ? ` ${s.partChanged}` : ''}${tick ? '' : ` ${s.partHeld}`}`;
                    // A part with a box is its own tick target, the whole row; a held part's only control is its holder.
                    return tick
                      ? <label key={p.key} className={className}>{inner}</label>
                      : <div key={p.key} className={className}>{inner}</div>;
                  })}
                </div>
              );
            })}
          </section>
        );
      })}
      {mineAnywhere && (
        <div className={s.more}>
          <RecordAction icon={<Undo2 size={13} aria-hidden />} disabled={busy}
            onClick={() => onStage(Object.fromEntries(allParts(stretches).filter(p => p.mine.length).map(p => [p.key, 'none' as const])))}>
            {W.piece.giveAllBack}
          </RecordAction>
        </div>
      )}
    </div>
  );
}
