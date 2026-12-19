'use client';
/**
 * THE TROPHY CASE'S WINDOWS (Club Website Stage 8, Session 8A; the drawing's tab 8): Add to the trophy case (one, and Edit),
 * Add several from one tournament, and the raised questions they ask (Hide with a reason, Remove, and the player's name).
 *
 * ⚖ The News desk's kit and shape, not a second admin pattern: a `form` KitDialog (it fills a phone's screen, ← closes), the
 *   error in `footerStart`, Cancel before the lime primary, the rare door (Remove) ending the body with a raised question.
 * ⚖ The name question (T16, /legal MUST 1) is asked once in each window and never refuses: "Save anyway" re-sends with
 *   `allowName`. Add several asks ONE question listing each placing whose words matched.
 */
import { useId, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import KitDialog, { DialogCancel } from '../KitDialog';
import { Callout, RecordDelete } from '../RepKit';
import ChoicePair from '@/components/shared/ChoicePair';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import { picksFromLevels, teamPickOneOptions } from '@/lib/team-order';
import { TEAM_STRUCTURE_WORDS as TW } from '@/lib/team-structure-words';
import DateInput from '@/components/shared/DateInput';
import { tournamentToday } from '@/lib/timezone';
import ck from '../ClubKit.module.css';
import { day, dayWithYear, postJson } from '../photos/club-photos-client';
import { namesPlayerConfirmed } from '@/lib/club-news-words';
import { CLUB_PHOTO_WORDS as PW } from '@/lib/club-photo-words';
import {
  SEVERAL_MAX, TROPHY_FINISHES, TROPHY_LEVELS, TROPHY_MAX, readYear, trophyDayBounds,
  type TrophyFinish, type TrophyLevel,
} from '@/lib/club-trophies-rules';
import {
  DATE_REFUSED, FIELD_MISSING, SEVERAL_FIELD_WORDS, TOO_LONG, TOO_MANY_TEAMS, rowRefusal, TROPHY_FINISH_WORDS, TROPHY_LEVEL_WORDS, TROPHY_WORDS as W,
  TROPHY_8B_WORDS as W8, TROPHY_NEWS_WORDS as NW,
  addPlacings, alsoNewsHint, draftFailed, hiddenLine, nameAskBody, nameAskSeveralLead, nameAskSeveralRow, newsDraftHeadline, placingsAddedToast,
  staffToldTrophyBody, staffToldTrophyLead, takenOffTrophyNotice, teamCopyHint, yearRange,
} from '@/lib/club-trophies-words';
import { NEWS_HEADLINE_MAX } from '@/lib/club-news-rules';
import type {
  TrophyApproveItem, TrophyDeskRow, TrophyNameHit, TrophyNewsPost, TrophyPostSeed, TrophyTeamOption,
} from '@/lib/club-trophies-desk';
import type { WaitingItem } from '@/lib/club-trophy-reports';
import css from './Trophies.module.css';
import WinPictureBlock from '../WinPictureBlock';
import { WIN_PICTURE_WORDS as WPW, trophyPictureAnswer, type PictureFrame } from '@/lib/win-picture';

export const trophyApi = (orgSlug: string) => `/api/admin/trophy-case?orgSlug=${encodeURIComponent(orgSlug)}`;

type Refusal = { code?: string; field?: string; row?: number; hits?: TrophyNameHit[] };
/** `year`: the season a saved trophy belongs to, so the list can follow it there. */
type Changed = (message: string, year?: number) => void;

/** What a refusal says in the foot. */
function refusalWords(r: Refusal, thisYear: number): string {
  if (r.code === 'gone') return W.gone;
  if (r.code === 'held') return W.heldRefused;
  if (r.code === 'team_gone') return W.teamGone;
  if (r.code === 'offer_gone') return W8.offerGone;
  if (r.code === 'post_gone') return NW.postGone;
  if (r.code === 'too_long') return TOO_LONG;
  if (r.code === 'bad' && r.field === 'teams') return TOO_MANY_TEAMS;
  if (r.field === 'wonOn') return DATE_REFUSED[r.code ?? ''] ?? W.failed;
  if (r.code === 'bad' && r.field === 'year') return yearRange(thisYear);
  if (r.code === 'missing' || r.code === 'bad') return FIELD_MISSING[r.field ?? ''] ?? W.failed;
  return W.failed;
}

// ── Shared fields ──────────────────────────────────────────────────────────────────────────────────────────────

function Optional() {
  return <span className={css.optional}> {W.optional}</span>;
}

/** What the date box holds that it could not read, or null. The box keeps unreadable words on screen but hands the window
 *  nothing, and these windows are not forms, so the save asks the box itself (/review 2026-12-07). */
function unreadDate(box: RefObject<HTMLDivElement | null>): string | null {
  const input = box.current?.querySelector<HTMLInputElement>('input:not([type="hidden"])');
  if (!input || !(input.validity.customError || input.validity.badInput)) return null;
  input.focus();
  return input.validity.customError ? input.validationMessage : DATE_REFUSED.bad;
}

/** When it was won: the year, typed, then the day if the club knows it (owner 2026-12-07). */
function WhenFields({ year, setYear, wonOn, setWonOn, dayBox, disabled }: {
  year: string; setYear: (v: string) => void; wonOn: string; setWonOn: (v: string) => void;
  dayBox: RefObject<HTMLDivElement | null>; disabled: boolean;
}) {
  const dayId = useId();
  const [today] = useState(tournamentToday);
  const bounds = trophyDayBounds(year, today);
  const season = readYear(year, Number(today.slice(0, 4)));
  return (
    <div className={css.pair}>
      <label className={ck.field}>
        <span className={ck.label}>{W.year}</span>
        <input className={ck.input} value={year} inputMode="numeric" disabled={disabled}
          onChange={e => setYear(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} />
      </label>
      {/* Typing counts as a change at once, before the box is left: Save wakes, and closing asks. */}
      <div className={ck.field} ref={dayBox} onInput={() => setWonOn(wonOn)}>
        <label className={ck.label} htmlFor={dayId}>{W.wonOn}<Optional /></label>
        <DateInput id={dayId} className={ck.input} value={wonOn} min={bounds.min} max={bounds.max} disabled={disabled}
          assumeYear={season ?? undefined}
          aria-describedby={`${dayId}-hint`} onChange={setWonOn} />
        <span className={ck.hint} id={`${dayId}-hint`}>{W.wonOnHint}</span>
      </div>
    </div>
  );
}

/** The event's fields. `beforeWhere` is the single trophy's finish, which the drawing puts between the level and Where. */
function EventFields({ event, setEvent, level, setLevel, where, setWhere, disabled, beforeWhere }: {
  event: string; setEvent: (v: string) => void; level: TrophyLevel | ''; setLevel: (v: TrophyLevel | '') => void;
  where: string; setWhere: (v: string) => void; disabled: boolean; beforeWhere?: ReactNode;
}) {
  return (
    <>
      <label className={ck.field}>
        <span className={ck.label}>{W.event}</span>
        <input className={ck.input} value={event} maxLength={TROPHY_MAX.event} disabled={disabled} onChange={e => setEvent(e.target.value)} />
        <span className={ck.hint}>{W.eventHint} {W.nameHint}</span>
      </label>
      <label className={ck.field}>
        <span className={ck.label}>{W.eventLevel}</span>
        <select className={ck.select} value={level} disabled={disabled} onChange={e => setLevel(e.target.value as TrophyLevel | '')}>
          <option value="">{W.pickLevel}</option>
          {TROPHY_LEVELS.map(l => <option key={l} value={l}>{TROPHY_LEVEL_WORDS[l]}</option>)}
        </select>
        <span className={ck.hint}>{W.eventLevelHint}</span>
      </label>
      {beforeWhere}
      <label className={ck.field}>
        <span className={ck.label}>{W.where}<Optional /></span>
        <input className={ck.input} value={where} maxLength={TROPHY_MAX.where} disabled={disabled} onChange={e => setWhere(e.target.value)} />
      </label>
    </>
  );
}

function FinishSelect({ value, onChange, disabled, label }: { value: TrophyFinish | ''; onChange: (v: TrophyFinish | '') => void; disabled: boolean; label?: string }) {
  return (
    <select className={ck.select} value={value} disabled={disabled} aria-label={label} onChange={e => onChange(e.target.value as TrophyFinish | '')}>
      <option value="">{W.pickFinish}</option>
      {TROPHY_FINISHES.map(f => <option key={f} value={f}>{TROPHY_FINISH_WORDS[f]}</option>)}
    </select>
  );
}

/** The name question, one window's worth. */
function NameAsk({ hits, several, onBack, onGo, busy }: {
  hits: TrophyNameHit[]; several: { teamName: (row: number) => string } | null; onBack: () => void; onGo: () => void; busy: boolean;
}) {
  return (
    <KitDialog kind="question" raised title={W.nameAskTitle} onClose={onBack} busy={busy}
      footer={(
        <>
          <DialogCancel>{W.nameAskBack}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy} onClick={onGo}>{W.nameAskGo}</button>
        </>
      )}>
      {several ? (
        <>
          <p>{nameAskSeveralLead}</p>
          <ul className={css.askList}>
            {hits.map((h, i) => (
              <li key={i}>{nameAskSeveralRow(h.row === null ? SEVERAL_FIELD_WORDS[h.field] : several.teamName(h.row), h.name, h.team)}</li>
            ))}
          </ul>
        </>
      ) : <p>{nameAskBody(hits[0]?.name ?? null, hits[0]?.team ?? null)}</p>}
    </KitDialog>
  );
}

// ── Add one, and Edit ──────────────────────────────────────────────────────────────────────────────────────────

/** 8B: what a new trophy's window opens on — an item from To approve ("Edit"), or a Waiting row ("Add it yourself"); 8C-2: a News
 *  post's "Add to the trophy case" (the post linked, its year, its one team). */
export type TrophySeed = { item: TrophyApproveItem } | { waiting: WaitingItem } | { post: TrophyPostSeed };

/** The "News post" picker's choices: none, then the club's written posts under On the site, Drafts and Taken down. */
function newsPostOptions(posts: readonly TrophyNewsPost[]) {
  const group = { on_site: NW.postsOnSite, draft: NW.postsDrafts, taken_down: NW.postsDown } as const;
  return [
    { id: '', label: NW.noNewsPost },
    ...(['on_site', 'draft', 'taken_down'] as const).flatMap(state => posts.filter(p => p.state === state)
      .map(p => ({ id: p.id, label: p.headline, sub: dayWithYear(p.day), group: group[state] }))),
  ];
}

export function TrophyWindow({ orgSlug, teams, thisYear, row, seed, top, newsPosts = null, pictureFrame = null, onClose, onChanged }: {
  orgSlug: string; teams: TrophyTeamOption[]; thisYear: number; row: TrophyDeskRow | null; seed?: TrophySeed;
  /** Stage 9, Session 9D: the club's look and address for a saved trophy's picture (the desk's); null makes no picture block. */
  pictureFrame?: PictureFrame | null;
  /** 8B: what heads the body (the changed notice on a phone, where the row has no room for it). */
  top?: ReactNode;
  /** 8C-2: the club's written posts; null for a seat that doesn't open News (no News lines). */
  newsPosts?: TrophyNewsPost[] | null;
  onClose: () => void; onChanged: Changed;
}) {
  const teamLabel = useId();
  const postLabel = useId();
  const dayBox = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const isNew = !row;
  const item = seed && 'item' in seed ? seed.item : null;
  const waiting = seed && 'waiting' in seed ? seed.waiting : null;
  const fromPost = seed && 'post' in seed ? seed.post : null;
  // A Waiting row's team is picked when the club still keeps it; an item's team is the saved copy's words (they are the club's to edit).
  const waitingTeam = waiting && teams.some(t => t.id === waiting.teamId) ? waiting.teamId : '';
  const postTeam = fromPost?.repTeamId && teams.some(t => t.id === fromPost.repTeamId) ? fromPost.repTeamId : '';
  const start = row ?? item;
  const waitingYear = waiting ? (waiting.seasonYear ?? Number(waiting.lastDay.slice(0, 4))) : null;
  const [year, setYear] = useState(String(start?.year ?? waitingYear ?? fromPost?.year ?? thisYear));
  const [wonOn, setWonOn] = useState(start?.wonOn ?? (waiting && waitingYear !== null && Math.abs(Number(waiting.lastDay.slice(0, 4)) - waitingYear) <= 1 ? waiting.lastDay : ''));
  const [mode, setMode] = useState<'pick' | 'type'>(item ? 'type' : waiting ? (waitingTeam ? 'pick' : 'type') : isNew && teams.length > 0 ? 'pick' : 'type');
  const [teamId, setTeamId] = useState(waitingTeam || postTeam);
  const [newsPostId, setNewsPostId] = useState(row?.newsPostId ?? fromPost?.postId ?? '');
  const [alsoNews, setAlsoNews] = useState(false);
  const [teamName, setTeamName] = useState(start?.teamName ?? (waiting && !waitingTeam ? waiting.teamName : ''));
  const [ageGroup, setAgeGroup] = useState(start?.ageGroup ?? '');
  const [teamLevel, setTeamLevel] = useState(start?.teamLevel ?? '');
  const [event, setEvent] = useState(start?.event ?? waiting?.event ?? '');
  const [level, setLevel] = useState<TrophyLevel | ''>(start?.eventLevel ?? (waiting ? 'tournament' : ''));
  const [finish, setFinish] = useState<TrophyFinish | ''>(start?.finish ?? '');
  const [finishText, setFinishText] = useState(start?.finishText ?? '');
  const [where, setWhere] = useState(start?.where ?? waiting?.where ?? '');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ask, setAsk] = useState<null | { kind: 'name'; hits: TrophyNameHit[]; then: 'save' | 'put_back' } | { kind: 'hide' } | { kind: 'remove' }>(null);
  const [reason, setReason] = useState('');
  const picked = teams.find(t => t.id === teamId) ?? null;
  const hidden = row?.state === 'hidden';
  // The News lines (8C-2) show only for a seat that opens News, and never on a trophy our staff hold (mig 623: a story post or
  // "Also post it in News" would be a way round the hold). The link is sent only when they showed.
  const newsLines = !!newsPosts && !row?.held;
  /** The draft's sentence once the trophy is complete (the server writes the same one from what it saves); null until then. */
  const draftTeam = (mode === 'pick' ? picked?.name : teamName.trim()) ?? '';
  const draftSentence = newsPosts && draftTeam && event.trim() && level && finish && (finish !== 'other' || finishText.trim())
    ? newsDraftHeadline({
      teamName: draftTeam, ageGroup: mode === 'pick' ? picked?.ageGroup ?? null : ageGroup.trim() || null,
      eventLevel: level, event: event.trim(), finish, finishText: finishText.trim() || null, year: Number(year) || thisYear,
    }, thisYear, NEWS_HEADLINE_MAX)
    : null;
  const postOptions = useMemo(() => (newsPosts ? newsPostOptions(newsPosts) : []), [newsPosts]);
  // The picture is made from the trophy as SAVED (the desk's row), never from the boxes being typed in.
  const picture = useMemo(() => (row && pictureFrame ? trophyPictureAnswer(row, pictureFrame) : null), [row, pictureFrame]);

  const edit = <T,>(set: (v: T) => void) => (v: T) => { set(v); setDirty(true); setError(null); };

  async function save(allowName = false) {
    // 'pick' is a new trophy's only (an edit opens on the saved copy's words).
    if (mode === 'pick' && !teamId) { setError(FIELD_MISSING.team); return; }
    const unread = unreadDate(dayBox);
    if (unread) { setError(unread); return; }
    setBusy(true); setError(null);
    /** Going to the draft in News: the window stays up, and held, until that page replaces this one. */
    let leaving = false;
    try {
      const team = mode === 'pick' ? { repTeamId: teamId } : { teamName, ageGroup, teamLevel };
      const r = await postJson(trophyApi(orgSlug), {
        action: 'save', ...(row ? { trophyId: row.id } : {}), ...team,
        ...(item ? { fromOffer: { key: item.key, answeredAt: item.answeredAt } } : {}),
        ...(waiting ? { fromWaiting: waiting.eventId } : {}),
        year, wonOn, event, eventLevel: level, finish, finishText: finish === 'other' ? finishText : '', where, allowName,
        // 8C-2: sent only when the News lines showed, so a seat without News never changes a link. A draft is started only when
        // the trophy ends up with no post (the server's rule; the tick hides once a post is picked).
        ...(newsLines ? { newsPostId, alsoNews } : {}),
      });
      if (r.ok) {
        const saved = r.data as { draftId?: string; draftFailed?: true };
        // "Also post it in News" opens the draft it started, in News, for the club to edit and post (tab 5). ⚠ Never close the
        // window first: its Back step tidies history one tick later and cancels the navigation (KitDialog's header).
        if (saved.draftId) { leaving = true; router.push(`/${orgSlug}/admin/public-site/news?post=${saved.draftId}`); return; }
        onChanged(saved.draftFailed ? draftFailed(isNew) : isNew ? W.addedToast : W.savedToast, Number(year));
        onClose();
        return;
      }
      const data = r.data as Refusal;
      if (data.code === 'name_ask' && data.hits) { setAsk({ kind: 'name', hits: data.hits, then: 'save' }); return; }
      setError(refusalWords(data, thisYear));
    } catch { setError(W.failed); } finally { if (!leaving) setBusy(false); }
  }

  async function act(action: 'hide' | 'put_back' | 'remove', allowName = false) {
    if (!row) return;
    setBusy(true); setError(null);
    try {
      const r = await postJson(trophyApi(orgSlug), { action, trophyId: row.id, ...(action === 'hide' ? { reason } : {}), ...(action === 'put_back' ? { allowName } : {}) });
      if (r.ok) {
        onChanged(action === 'hide' ? W.hiddenToast : action === 'remove' ? W.removedToast : W.putBackToast);
        onClose();
        return;
      }
      const data = r.data as Refusal;
      if (data.code === 'name_ask' && data.hits) { setAsk({ kind: 'name', hits: data.hits, then: 'put_back' }); return; }
      if (action === 'hide' && data.field === 'reason') { setError(refusalWords(data, thisYear)); return; }
      setAsk(null);
      setError(refusalWords(data, thisYear));
    } catch { setError(W.failed); } finally { setBusy(false); }
  }

  const foot = isNew ? (
    <>
      <DialogCancel>{W.cancel}</DialogCancel>
      <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void save()}>{W.addIt}</button>
    </>
  ) : hidden ? (
    <>
      <button type="button" className="btn btn-outline" disabled={busy || !dirty} onClick={() => void save()}>{W.saveChanges}</button>
      {/* A trophy our staff hold has no Put it back (mig 623; D1): only FieldLogicHQ puts it back. */}
      {!row?.held && <button type="button" className="btn btn-lime" disabled={busy || dirty} onClick={() => void act('put_back')}>{W.putBack}</button>}
    </>
  ) : (
    <>
      <button type="button" className="btn btn-outline" disabled={busy || dirty} onClick={() => { setReason(''); setError(null); setAsk({ kind: 'hide' }); }}>{W.hideIt}</button>
      <button type="button" className="btn btn-lime" disabled={busy || !dirty} onClick={() => void save()}>{W.saveChanges}</button>
    </>
  );

  return (
    <>
      <KitDialog kind="form" title={isNew ? W.addTitle : row.event} onClose={onClose} busy={busy} dirty={dirty}
        footerStart={error && !ask ? <span role="alert">{error}</span> : undefined} footer={foot}>
        <div className={css.form}>
          {top}
          {row?.hidden &&<p className={`${ck.notice} ${ck.noticeWarn}`} role="note">{hiddenLine(dayWithYear(row.hidden.on), row.hidden.by, row.hidden.reason)}</p>}
          {/* Our staff's step (Phase D, Session 3): the ten days run, or it is off and only they put it back. */}
          {row?.told && (
            <Callout tone="warn" role="status">
              <b>{staffToldTrophyLead(row.year, row.event, [row.ageGroup, row.teamLevel].filter(Boolean).join(' ') || row.teamName)}</b>{' '}
              {staffToldTrophyBody(day(row.told))}
              <span className={css.noticeSmall}>{PW.staffNoticeMistake}</span>
            </Callout>
          )}
          {row?.staffHidden && <p className={`${ck.notice} ${ck.noticeWarn}`} role="status">{takenOffTrophyNotice(row.year)}</p>}
          {/* The club hid it itself after being told: the hold stays, so say why there is no Put it back. */}
          {row?.held && row.state === 'hidden' && !row.staffHidden && <p className={`${ck.notice} ${ck.noticeWarn}`} role="status">{W.heldRefused}</p>}
          {row?.namesConfirmed && <p className={ck.hint}>{namesPlayerConfirmed(dayWithYear(row.namesConfirmed.on), row.namesConfirmed.by)}</p>}
          <WhenFields year={year} setYear={edit(setYear)} wonOn={wonOn} setWonOn={edit(setWonOn)} dayBox={dayBox} disabled={busy} />

          <div className={ck.field}>
            <span className={ck.label} id={teamLabel}>{W.team}</span>
            {isNew && !item && teams.length > 0 && (
              <ChoicePair labelledBy={teamLabel} value={mode} disabled={busy} onChange={edit(setMode)}
                options={[{ value: 'pick', label: W.ourTeam }, { value: 'type', label: W.typeTeam }]} />
            )}
            {isNew && teams.length === 0 && <span className={ck.hint}>{W.noTeams}</span>}
            {mode === 'pick' ? (
              <>
                {/* The team picker standard (Stage 3b item 4): our dropdown, the club's one order under level headings. */}
                <div className={css.below}>
                  <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy={teamLabel} findable label={W.team}
                    placeholder={W.pickTeam} disabled={busy} options={teamPickOneOptions(picksFromLevels(teams), TW.noLevel)}
                    value={teamId} onChange={edit(setTeamId)} />
                </div>
                {picked && <span className={ck.hint}>{teamCopyHint(picked.ageGroup, picked.level)}</span>}
              </>
            ) : (
              <div className={css.teamTyped}>
                <label className={ck.field}>
                  <span className={ck.label}>{W.teamName}</span>
                  <input className={ck.input} value={teamName} maxLength={TROPHY_MAX.team} disabled={busy} onChange={e => edit(setTeamName)(e.target.value)} />
                </label>
                <div className={css.pair}>
                  <label className={ck.field}>
                    <span className={ck.label}>{W.ageGroup}<Optional /></span>
                    <input className={ck.input} value={ageGroup} maxLength={TROPHY_MAX.age} disabled={busy} onChange={e => edit(setAgeGroup)(e.target.value)} />
                  </label>
                  <label className={ck.field}>
                    <span className={ck.label}>{W.teamLevel}<Optional /></span>
                    <input className={ck.input} value={teamLevel} maxLength={TROPHY_MAX.level} disabled={busy} onChange={e => edit(setTeamLevel)(e.target.value)} />
                  </label>
                </div>
              </div>
            )}
          </div>

          <EventFields event={event} setEvent={edit(setEvent)} level={level} setLevel={edit(setLevel)} where={where} setWhere={edit(setWhere)} disabled={busy}
            beforeWhere={(
              <>
                <label className={ck.field}>
                  <span className={ck.label}>{W.finish}</span>
                  <FinishSelect value={finish} onChange={edit(setFinish)} disabled={busy} />
                </label>
                {finish === 'other' && (
                  <label className={ck.field}>
                    <span className={ck.label}>{W.finishText}</span>
                    <input className={ck.input} value={finishText} maxLength={TROPHY_MAX.finishText} placeholder={W.finishTextPlaceholder} disabled={busy}
                      onChange={e => edit(setFinishText)(e.target.value)} />
                  </label>
                )}
              </>
            )} />

          {/* 8C-2 (T10; tab 8): its News post, or a draft started on save (see newsLines). */}
          {newsLines && (
            <>
              <div className={ck.field}>
                <span className={ck.label} id={postLabel}>{NW.newsPost}<Optional /></span>
                <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy={postLabel} findable label={NW.newsPost}
                  placeholder={NW.noNewsPost} disabled={busy} options={postOptions} value={newsPostId}
                  onChange={edit(setNewsPostId)} />
                <span className={ck.hint}>{NW.newsPostHint}</span>
              </div>
              {!newsPostId && (
                <label className={css.tickRow}>
                  <input type="checkbox" checked={alsoNews} disabled={busy} onChange={e => edit(setAlsoNews)(e.target.checked)} />
                  <span>
                    <span>{NW.alsoNews}</span>
                    <span className={css.tickSmall}>{draftSentence ? alsoNewsHint(draftSentence) : NW.alsoNewsHintEmpty}</span>
                  </span>
                </label>
              )}
            </>
          )}

          {/* Stage 9, Session 9D (drawing tab 5): the window's last block, above its rare Remove door. */}
          {picture && <WinPictureBlock answer={picture} note={WPW.trophyNote} waitFor={dirty ? WPW.saveFirst : null} />}

          {row && (
            <div className={css.rareDoor}>
              <RecordDelete onClick={() => { setError(null); setAsk({ kind: 'remove' }); }} disabled={busy}>{W.remove}</RecordDelete>
              <p className={ck.hint}>{row.fromAnswer ? W.removeAnswerHint : W.removeHint}</p>
            </div>
          )}
        </div>
      </KitDialog>

      {ask?.kind === 'name' && (
        <NameAsk hits={ask.hits} several={null} busy={busy} onBack={() => setAsk(null)}
          onGo={() => { const then = ask.then; setAsk(null); void (then === 'put_back' ? act('put_back', true) : save(true)); }} />
      )}
      {ask?.kind === 'hide' && (
        <KitDialog kind="question" raised followKeyboard title={W.hideTitle} onClose={() => setAsk(null)} busy={busy}
          footerStart={error ? <span role="alert">{error}</span> : undefined}
          footer={(
            <>
              <DialogCancel>{W.cancel}</DialogCancel>
              <button type="button" className="btn btn-lime" disabled={busy || !reason.trim()} onClick={() => void act('hide')}>{W.hideIt}</button>
            </>
          )}>
          <p>{W.hideBody}</p>
          <label className={ck.field}>
            <span className={ck.label}>{W.hideReason}</span>
            <input className={ck.input} value={reason} maxLength={TROPHY_MAX.reason} disabled={busy} onChange={e => { setReason(e.target.value); setError(null); }} />
            <span className={ck.hint}>{W.hideReasonHint}</span>
          </label>
        </KitDialog>
      )}
      {ask?.kind === 'remove' && (
        <KitDialog kind="question" raised title={W.removeTitle} onClose={() => setAsk(null)} busy={busy}
          footerStart={error ? <span role="alert">{error}</span> : undefined}
          footer={(
            <>
              <DialogCancel>{W.cancel}</DialogCancel>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void act('remove')}>{W.removeIt}</button>
            </>
          )}>
          <p>{row?.fromAnswer ? W.removeAnswerBody : W.removeBody}</p>
        </KitDialog>
      )}
    </>
  );
}

// ── Add several from one tournament (T13) ──────────────────────────────────────────────────────────────────────

type SeveralRow = { key: number; teamId: string; teamName: string; finish: TrophyFinish | ''; finishText: string };
const TYPE_A_NAME = '__type';

export function SeveralWindow({ orgSlug, teams, thisYear, onClose, onChanged }: {
  orgSlug: string; teams: TrophyTeamOption[]; thisYear: number; onClose: () => void; onChanged: Changed;
}) {
  const dayBox = useRef<HTMLDivElement>(null);
  const [year, setYear] = useState(String(thisYear));
  const [wonOn, setWonOn] = useState('');
  const [event, setEvent] = useState('');
  const [level, setLevel] = useState<TrophyLevel | ''>('');
  const [where, setWhere] = useState('');
  const blank = (key: number): SeveralRow => ({ key, teamId: teams.length > 0 ? '' : TYPE_A_NAME, teamName: '', finish: '', finishText: '' });
  const [rows, setRows] = useState<SeveralRow[]>(() => [blank(1), blank(2)]);
  const [next, setNext] = useState(3);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hits, setHits] = useState<TrophyNameHit[] | null>(null);
  const teamRowId = useId();
  /** Each row's team list (the team picker standard, Stage 3b item 4): the one order under level headings, "Type a name"
   *  last below a line. */
  const teamChoices = [...teamPickOneOptions(picksFromLevels(teams), TW.noLevel), { id: TYPE_A_NAME, label: W.typeTeam, apart: true }];

  const touch = <T,>(set: (v: T) => void) => (v: T) => { set(v); setDirty(true); setError(null); };
  const change = (key: number, patch: Partial<SeveralRow>) => {
    setRows(rs => rs.map(r => (r.key === key ? { ...r, ...patch } : r)));
    setDirty(true); setError(null);
  };
  /** A row counts once it names a team (picked or typed). */
  const named = (r: SeveralRow) => (r.teamId === TYPE_A_NAME ? !!r.teamName.trim() : !!r.teamId);
  const filled = rows.filter(named);
  const teamNameOf = (r: SeveralRow) => (r.teamId === TYPE_A_NAME ? r.teamName.trim() : teams.find(t => t.id === r.teamId)?.name ?? '');
  /** A sent row (an index into `filled`) by its team's name, as the refusal and the name question say it. */
  const rowLabel = (row: number) => teamNameOf(filled[row] ?? rows[0]) || `${W.team} ${row + 1}`;

  async function save(allowName = false) {
    if (filled.length === 0) { setError(FIELD_MISSING.teams); return; }
    const unread = unreadDate(dayBox);
    if (unread) { setError(unread); return; }
    setBusy(true); setError(null);
    try {
      const r = await postJson(trophyApi(orgSlug), {
        action: 'several', year, wonOn, event, eventLevel: level, where, allowName,
        teams: filled.map(t => ({
          ...(t.teamId === TYPE_A_NAME ? { teamName: t.teamName } : { repTeamId: t.teamId }),
          finish: t.finish, finishText: t.finish === 'other' ? t.finishText : '',
        })),
      });
      if (r.ok) { onChanged(placingsAddedToast(Number(r.data.added) || filled.length), Number(year)); onClose(); return; }
      const data = r.data as Refusal;
      if (data.code === 'name_ask' && data.hits) { setHits(data.hits); return; }
      const words = refusalWords(data, thisYear);
      setError(typeof data.row === 'number' ? rowRefusal(rowLabel(data.row), words) : words);
    } catch { setError(W.failed); } finally { setBusy(false); }
  }

  return (
    <>
      <KitDialog kind="form" size="medium" title={W.severalTitle} onClose={onClose} busy={busy} dirty={dirty}
        footerStart={error ? <span role="alert">{error}</span> : undefined}
        footer={(
          <>
            <DialogCancel>{W.cancel}</DialogCancel>
            <button type="button" className="btn btn-lime" disabled={busy || filled.length === 0} onClick={() => void save()}>{addPlacings(filled.length)}</button>
          </>
        )}>
        <div className={css.form}>
          <WhenFields year={year} setYear={touch(setYear)} wonOn={wonOn} setWonOn={touch(setWonOn)} dayBox={dayBox} disabled={busy} />
          <EventFields event={event} setEvent={touch(setEvent)} level={level} setLevel={touch(setLevel)} where={where} setWhere={touch(setWhere)} disabled={busy} />

          <fieldset className={css.teams}>
            <legend className={ck.label}>{W.severalTeams}</legend>
            <ul className={css.teamRows}>
              {rows.map((r, i) => (
                <li key={r.key} className={css.teamRow}>
                  <div className={css.teamPick}>
                    {teams.length > 0 && (
                      <>
                        <span id={`${teamRowId}-${r.key}`} className="sr-only">{`${W.team} ${i + 1}`}</span>
                        <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy={`${teamRowId}-${r.key}`} findable
                          label={`${W.team} ${i + 1}`} placeholder={W.pickTeam} disabled={busy} options={teamChoices}
                          value={r.teamId} onChange={v => change(r.key, { teamId: v })} />
                      </>
                    )}
                    {r.teamId === TYPE_A_NAME && (
                      <input className={ck.input} value={r.teamName} maxLength={TROPHY_MAX.team} disabled={busy}
                        placeholder={W.teamName} aria-label={`${W.teamName} ${i + 1}`} onChange={e => change(r.key, { teamName: e.target.value })} />
                    )}
                  </div>
                  <div className={css.teamFinish}>
                    <FinishSelect value={r.finish} disabled={busy} label={`${W.finish} ${i + 1}`} onChange={v => change(r.key, { finish: v })} />
                    {r.finish === 'other' && (
                      <input className={ck.input} value={r.finishText} maxLength={TROPHY_MAX.finishText} disabled={busy}
                        placeholder={W.finishTextPlaceholder} aria-label={`${W.finishText} ${i + 1}`}
                        onChange={e => change(r.key, { finishText: e.target.value })} />
                    )}
                  </div>
                  <button type="button" className={css.rowRemove} disabled={busy || rows.length === 1} aria-label={`${W.removeTeamRow} ${i + 1}`}
                    onClick={() => { setRows(rs => rs.filter(x => x.key !== r.key)); setDirty(true); }}>
                    <X size={18} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            {rows.length < SEVERAL_MAX && (
              <button type="button" className={`btn btn-outline ${css.addRow}`} disabled={busy}
                onClick={() => { setRows(rs => [...rs, blank(next)]); setNext(n => n + 1); }}>{W.anotherTeam}</button>
            )}
          </fieldset>
        </div>
      </KitDialog>
      {hits && (
        <NameAsk hits={hits} busy={busy} onBack={() => setHits(null)} onGo={() => { setHits(null); void save(true); }}
          several={{ teamName: rowLabel }} />
      )}
    </>
  );
}
