'use client';
/**
 * THE CLUB'S ANSWERS (Club Website Stage 3, Session 3E; the 3E drawing's tabs 2–3, rulings A1–A7). One team at a time, picked
 * with the team pill whose menu gives each team's no-answer count, opening on the team looked at last (A2). Bands No answer
 * on file · No · Yes; a row is the player with "{date} · {how it came}" under it on a phone (A1), a table of Player · How it
 * came · Date on a computer (A3). A row opens the player: an owner or admin gets Record a written answer or Record a change
 * (the tick in §10's words; a No takes photos off at once), a News and Photos holder the same answer and history with no form
 * and no parent's name or email (/legal). The roster only: a tryout applicant is never listed (the 3C gate, T1).
 *
 * Under the list, for owners and admins only, one door: Record a written No for a player not listed here (3F-2, 4b) — a player
 * who has left a team, or who played in an earlier season. The door shows with no team in season too: that is when a past
 * season's player needs it. (The pick opens the same two record windows over a photo: RecordWindow from a "No answer on
 * file" row, the written No's for a photo from a rolled-over season.)
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import KitDialog, { DialogCancel } from '../KitDialog';
import { Callout, ClubRow, ClubRowBand, ClubRowList, LoadFailed, useLatestRead } from '../RepKit';
import repKit from '../RepKit.module.css';
import ck from '../ClubKit.module.css';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import LoadingState from '@/components/shared/LoadingState';
import { useCopyToClipboard } from '@/lib/hooks/useCopyToClipboard';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { tournamentToday } from '@/lib/timezone';
import { CLUB_PHOTO_WORDS as W, clubAnswerHowText } from '@/lib/club-photo-words';
import type { ClubPhotoTeam } from '@/lib/club-photos-club';
import { picksFromLevels, teamPickOneOptions } from '@/lib/team-order';
import { TEAM_STRUCTURE_WORDS as TW } from '@/lib/team-structure-words';
import type { PhotoAnswerHistoryEntry, PhotoRosterPlace, RosterPhotoAnswer } from '@/lib/club-photo-answers';
import { day, photosApi, postJson } from './club-photos-client';
import WrittenNoWindow from './WrittenNoWindow';
import WrittenFromFields, { writtenError } from './WrittenFromFields';
import css from './ClubPhotos.module.css';
import PageNotice, { saidDone, saidFailed, useNotice } from '@/components/shared/PageNotice';

type AnswersRead = {
  teams: ClubPhotoTeam[]; team: ClubPhotoTeam | null; answers?: RosterPhotoAnswer[]; noAnswer?: Record<string, number>;
  question?: string; records: boolean; club?: string;
};
type Band = 'none' | 'no' | 'yes';
const BANDS: readonly Band[] = ['none', 'no', 'yes'];
const BAND_WORD: Record<Band, string> = { none: W.bandNone, no: W.bandNo, yes: W.bandYes };
const bandOf = (a: RosterPhotoAnswer): Band => (a.answer === null ? 'none' : a.answer);
/** A row's line (A1): the day and how it came, or how alone with no answer. */
const caption = (a: RosterPhotoAnswer) => (a.on ? W.rowCaption(day(a.on), clubAnswerHowText(a.how)) : clubAnswerHowText(a.how));
/** The phone shows a band's first five, then "and N more with Yes" (the drawing). */
const FOLD = 5;

const rememberKey = (orgSlug: string) => `club-photo-answers-team:${orgSlug}`;

/** "Copy the question" (A7): copies it and says how it went — the page's notice, or a line inside the window that asked. */
export function useCopyQuestion(question: string | undefined) {
  const { copy } = useCopyToClipboard();
  return async (): Promise<string | null> => {
    if (!question) return null;
    try { await copy(question); return W.copied; } catch { return W.copyFailed; }
  };
}

export default function ClubPhotoAnswers({ orgSlug, onChanged }: {
  orgSlug: string;
  onChanged: (message?: string) => void;
}) {
  const phone = useIsPhone();
  const [read, setRead] = useState<AnswersRead | null>(null);
  const [failed, setFailed] = useState(false);
  // A2: open on the team looked at last (this browser's memory of it; the server falls back to the first team). Read at
  // the first render: this view mounts only in the browser, on the switch to it.
  const [teamId, setTeamId] = useState<string | null>(() => {
    try { return window.localStorage.getItem(rememberKey(orgSlug)); } catch { return null; }
  });
  // The team travels with the player: a list still loading behind the window can't rename it.
  const [open, setOpen] = useState<{ team: ClubPhotoTeam; player: RosterPhotoAnswer } | null>(null);
  const [unfolded, setUnfolded] = useState<ReadonlySet<Band>>(new Set());
  const [toast, setToast] = useNotice();
  /** The written No (4b), from the door under the list. */
  const [writtenNo, setWrittenNo] = useState(false);
  const begin = useLatestRead();

  const load = useCallback(async (id: string | null) => {
    const current = begin();
    try {
      const res = await fetch(photosApi(orgSlug, '/answers', id ? { teamId: id } : {}), { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json() as AnswersRead;
      if (!current()) return;
      setRead(data);
      setFailed(false);
    } catch {
      if (current()) setFailed(true);
    }
  }, [orgSlug, begin]);
  useEffect(() => { void load(teamId); }, [load, teamId]);

  const pick = (id: string) => {
    setTeamId(id);
    setUnfolded(new Set());
    try { window.localStorage.setItem(rememberKey(orgSlug), id); } catch { /* a private window keeps no memory */ }
  };

  const copyQuestion = useCopyQuestion(read?.question);

  const banded = useMemo(() => {
    const out: Record<Band, RosterPhotoAnswer[]> = { none: [], no: [], yes: [] };
    for (const a of read?.answers ?? []) out[bandOf(a)].push(a);
    return out;
  }, [read]);

  // A failed switch says so too, rather than leaving the last team on screen under the pill.
  if (failed && (!read || (teamId && read.team?.id !== teamId))) return <LoadFailed title={W.loadFailed} onRetry={() => void load(teamId)} />;
  if (!read) return <LoadingState label={W.answersLoading} />;
  const door = read.records ? (
    <div className={css.writtenNoDoor}>
      <ClubRowList label={W.writtenNoTitle}>
        <ClubRow as="button" aria-haspopup="dialog" chevron title={W.writtenNoDoor} caption={W.writtenNoDoorLine} onClick={() => setWrittenNo(true)} />
      </ClubRowList>
    </div>
  ) : null;
  const writtenNoWindow = writtenNo && (
    <WrittenNoWindow orgSlug={orgSlug} onClose={() => setWrittenNo(false)}
      onRecorded={message => { setWrittenNo(false); setToast(saidDone(message)); void load(read.team?.id ?? null); onChanged(); }} />
  );
  const pill = toast && <PageNotice notice={toast} />;
  if (!read.team) return <div className={css.view}><p className={css.quiet}>{W.noTeams}</p>{door}{writtenNoWindow}{pill}</div>;
  const team = read.team;
  const answers = read.answers ?? [];
  const callUps = answers.filter(a => a.callUp).length;
  // The team picker standard (Stage 3b item 4): the club's order under level headings, Type to find past seven.
  const options = teamPickOneOptions(picksFromLevels(read.teams), TW.noLevel).map(o => {
    const n = read.noAnswer?.[o.id] ?? 0;
    return { ...o, detail: n > 0 ? W.teamNoAnswer(n) : W.teamAllAnswered };
  });

  return (
    <div className={css.view}>
      <div className={css.answersBar}>
        {read.teams.length > 1
          ? <SingleSelectDropdown lead shrink findable label={W.teamPill} options={options} value={team.id} onChange={pick} />
          : <span />}
        <button type="button" className="btn btn-outline" onClick={() => void copyQuestion().then(said => setToast(said ? (said === W.copyFailed ? saidFailed(said) : saidDone(said)) : null))}>{W.copyQuestion}</button>
      </div>
      {answers.length === 0 && <Callout tone="olive">{W.newSeason(team.year)}</Callout>}

      {phone ? (
        <ClubRowList label={W.teamSeason(team.name, team.year)}>
          <li className={css.frameHead}>
            <b>{W.season(team.year)}</b>
            <span>{answers.length ? W.rosterCount(answers.length - callUps, callUps) : W.noRoster}</span>
          </li>
          {BANDS.flatMap(b => {
            const rows = banded[b];
            if (rows.length === 0) return [];
            const shown = b === 'none' || unfolded.has(b) ? rows : rows.slice(0, FOLD);
            return [
              <ClubRowBand key={`band:${b}`} count={rows.length}>{BAND_WORD[b]}</ClubRowBand>,
              ...shown.map(a => <ClubRow key={a.id} as="button" aria-haspopup="dialog" chevron title={a.name} caption={caption(a)} onClick={() => setOpen({ team, player: a })} />),
              ...(shown.length < rows.length ? [
                <li key={`more:${b}`}><button type="button" className={css.moreRow} onClick={() => setUnfolded(s => new Set([...s, b]))}>{W.more(rows.length - shown.length, BAND_WORD[b])}</button></li>,
              ] : []),
            ];
          })}
        </ClubRowList>
      ) : (
        <div className={css.tableBox}>
          <div className={css.tableHead}>
            <b>{W.teamSeason(team.name, team.year)}</b>
            <span>{answers.length ? W.rosterCount(answers.length - callUps, callUps) : W.noRoster}</span>
          </div>
          {answers.length > 0 && (
            <table className={repKit.table}>
              <thead>
                <tr>
                  <th scope="col">{W.colPlayer}</th><th scope="col">{W.colHow}</th><th scope="col">{W.colDate}</th>
                  <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
                </tr>
              </thead>
              <tbody>
                {BANDS.flatMap(b => (banded[b].length === 0 ? [] : [
                  <tr key={`band:${b}`} className={repKit.band}><td colSpan={4}>{BAND_WORD[b]}<span className={css.bandCount}>{banded[b].length}</span></td></tr>,
                  ...banded[b].map(a => (
                    <tr key={a.id} className={repKit.rowOpens} onClick={() => setOpen({ team, player: a })}>
                      <td>
                        <button type="button" className={`${repKit.nameButton} ${repKit.nameLink}`} aria-haspopup="dialog"
                          onClick={e => { e.stopPropagation(); setOpen({ team, player: a }); }}>{a.name}</button>
                      </td>
                      <td>{clubAnswerHowText(a.how)}</td>
                      <td>{a.on ? day(a.on) : ''}</td>
                      <td className={repKit.go}><span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span></td>
                    </tr>
                  )),
                ]))}
              </tbody>
            </table>
          )}
          <p className={css.hint}>{W.rowHint}</p>
        </div>
      )}
      <p className={css.hint}>{W.rosterOnly}</p>
      {door}

      {open && (
        <PlayerWindow orgSlug={orgSlug} team={open.team} records={read.records} club={read.club ?? ''} player={open.player}
          onClose={() => setOpen(null)}
          onRecorded={message => { setOpen(null); setToast(saidDone(message)); void load(open.team.id); onChanged(); }}
          onCopy={copyQuestion} />
      )}
      {writtenNoWindow}
      {pill}
    </div>
  );
}

// ── A player's window ───────────────────────────────────────────────────────────────────────────────────────────────

type HistoryRead = { place: PhotoRosterPlace; history: PhotoAnswerHistoryEntry[]; records: boolean };

function historyLine(e: PhotoAnswerHistoryEntry): string {
  const how = e.how.kind === 'recorded' ? W.historyRecorded(e.how.by) : e.how.kind === 'changed' ? W.historyChanged(e.how.by) : clubAnswerHowText(e.how);
  return W.rowCaption(day(e.on), how);
}

function PlayerWindow({ orgSlug, team, records, club, player, onClose, onRecorded, onCopy }: {
  orgSlug: string; team: ClubPhotoTeam; records: boolean; club: string; player: RosterPhotoAnswer;
  onClose: () => void; onRecorded: (message: string) => void; onCopy: () => Promise<string | null>;
}) {
  const [history, setHistory] = useState<HistoryRead | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    fetch(photosApi(orgSlug, '/answers', { teamId: team.id, player: player.id }), { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: HistoryRead) => { if (live) setHistory(d); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [orgSlug, team.id, player.id]);

  const first = player.first;
  if (!records) {
    // The News and Photos holder: the answer and its history, no form, no parent's name or email.
    return (
      <KitDialog kind="form" title={player.name} identity={W.holderSub(team.name, team.year)} onClose={onClose}
        footer={<DialogCancel>{W.close}</DialogCancel>}>
        {failed && <Callout tone="bad" role="alert">{W.loadFailed}</Callout>}
        <span className={ck.label}>{W.onFileNow}</span>
        <ul className={css.historyList}>
          {(history?.history ?? []).length === 0 && history && <li><b>{W.bandNone}</b><span>{clubAnswerHowText(player.how)}</span></li>}
          {(history?.history ?? []).map((e, i) => (
            <li key={`${e.on}:${i}`} data-earlier={i > 0 || undefined}>
              <b>{i === 0 ? BAND_WORD[e.answer ?? 'none'] : W.earlier}</b>
              <span>{historyLine(e)}</span>
            </li>
          ))}
        </ul>
        <p className={ck.hint}>{W.holderHint(first)}</p>
      </KitDialog>
    );
  }
  return (
    <RecordWindow orgSlug={orgSlug} team={team} club={club} player={player} history={history} failed={failed}
      onClose={onClose} onRecorded={onRecorded} onCopy={onCopy} />
  );
}

export function RecordWindow({ orgSlug, team, club, player, history, failed, raised = false, onClose, onRecorded, onCopy }: {
  orgSlug: string; team: ClubPhotoTeam; club: string; player: RosterPhotoAnswer; history: HistoryRead | null; failed: boolean;
  /** Opened over a photo's pick, which stays as it was underneath. */
  raised?: boolean;
  onClose: () => void; onRecorded: (message: string) => void; onCopy: () => Promise<string | null>;
}) {
  const [copied, setCopied] = useState<string | null>(null);
  const change = player.answer !== null;
  const first = player.first;
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null); // A6: neither picked to start
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [on, setOn] = useState(tournamentToday());
  const [tick, setTick] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const missing: string[] = [];
  if (!answer) missing.push(W.missingAnswer);
  if (!name.trim()) missing.push(W.missingName);
  // The tick is never listed: its unticked box sits right above the foot (owner, 2026-12-01).
  const ready = missing.length === 0 && tick;
  const send = async () => {
    if (!ready) return;
    setBusy(true); setError(null);
    try {
      const r = await postJson(photosApi(orgSlug, '/answers'), { teamId: team.id, player: player.id, answer, name, email, on, tick: true });
      if (r.ok) {
        const tookOff = Number(r.data.tookOff ?? 0);
        onRecorded(answer === 'yes' ? W.recordedYes(first, team.year) : tookOff > 0 ? W.recordedNo(first) : W.recordedNoNone(first, team.year));
        return;
      }
      setError(writtenError(r.data.code));
    } catch { setError(W.failed); } finally { setBusy(false); }
  };

  const current = history?.history[0];
  return (
    <KitDialog kind="form" raised={raised} title={change ? W.changeTitle : W.recordTitle} identity={W.recordSub(player.name, team.name)} onClose={onClose} busy={busy}
      dirty={!!answer || !!name || !!email || tick}
      footerStart={missing.length > 0 ? <span>{W.missing(missing)}</span> : undefined}
      footer={(
        <>
          <DialogCancel>{W.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy || !ready} onClick={() => void send()}>{change ? W.recordChange : W.record}</button>
        </>
      )}>
      {failed && <Callout tone="bad" role="alert">{W.loadFailed}</Callout>}
      {change ? (
        <>
          <span className={ck.label}>{W.onFileFor(team.year)}</span>
          <ul className={css.historyList}>
            <li>
              <b>{BAND_WORD[bandOf(player)]}</b>
              <span>{caption(player)}</span>
              {current?.from && <span>{W.historyFrom(current.from.name, current.from.email)}</span>}
            </li>
          </ul>
          <p>{W.changeUse(first)}</p>
        </>
      ) : (
        <>
          <Callout tone="warn">
            <b>{W.noAnswerCallout(first)}</b>
            <span className={css.calloutSmall}>{clubAnswerHowText(player.how)}.</span>
          </Callout>
          <p>{W.recordUse}</p>
          <button type="button" className={css.textButton} onClick={() => void onCopy().then(setCopied)}>{W.copyQuestion}</button>
          {copied && <p className={ck.hint} role="status">{copied}</p>}
        </>
      )}
      <fieldset className={css.choices}>
        <legend className={ck.label}>{change ? W.newAnswer : W.answerFor(team.year)}</legend>
        <label className={css.tickRow}><input type="radio" name="photo-answer" checked={answer === 'yes'} onChange={() => setAnswer('yes')} /> <span>{W.yesLine(club, first)}</span></label>
        <label className={css.tickRow}><input type="radio" name="photo-answer" checked={answer === 'no'} onChange={() => setAnswer('no')} /> <span>{W.noLine}</span></label>
      </fieldset>
      <WrittenFromFields idPrefix="photo" emailHint={W.emailHint}
        name={name} onName={setName} email={email} onEmail={setEmail} on={on} onDate={setOn} />
      <label className={css.tickBox}>
        <input type="checkbox" checked={tick} onChange={e => setTick(e.target.checked)} />
        <span>
          <span>{change ? W.changeTick(first) : W.recordTick(first)}</span>
          <span className={ck.hint}>{change ? W.changeTickSmall('you', first) : W.recordTickSmall(first)}</span>
        </span>
      </label>
      {error && <Callout tone="bad" role="alert">{error}</Callout>}
    </KitDialog>
  );
}
