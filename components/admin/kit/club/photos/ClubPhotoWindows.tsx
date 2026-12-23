'use client';
/**
 * The club's photo windows (Club Website Stage 3, Sessions 3E and 3F): Look at these (the pick, W1, one photo at a time, 800 wide
 * and full screen on a phone, with Where it shows: the team's photo or Keep it for later), a photo's own window (Put it on the
 * team page, Choose it again, Keep it in Photos and Take it down in its foot, Delete this
 * photo at the body's end — each asking first where the drawing does), and Upload photos (the club's own: under a team, or under no team with the tick).
 * At the pick, an owner or admin records a family's written answer from each "No answer on file" row (2026-11-30): the record
 * window rises over the pick, which stays as it was underneath.
 * 3F-2 (4c): a photo's window lists who holds it back, by name and why, and "Untick a player who isn't in it" raises Who isn't in
 * this photo? over it — only those players, all ticked, an amber line under each one unticked, "An untick can't be undone." in
 * its foot. Never on a photo our staff took off (the server refuses it too). The same people as the pick (C4 A).
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { NEWS_CLUB_WORDS as N, inNewsPosts } from '@/lib/club-news-words';
import { newsPostPath, newsWithPhoto } from '../news/news-client';
import KitDialog, { DialogCancel } from '../KitDialog';
import { Callout, ClubRow, ClubRowBand, ClubRowList, NoticePill, RecordDelete } from '../RepKit';
import { PhotoFromList, PhotoFromRow, usePhotoFrom, type PhotoFromKit } from '@/components/shared/photos/PhotoFrom';
import LoadingState from '@/components/shared/LoadingState';
import ck from '../ClubKit.module.css';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import {
  CLUB_PHOTO_WORDS as W, COACH_PHOTO_WORDS as C, PHOTO_LABEL_WORDS, PHOTO_NO_ONE_RECOGNIZABLE, PHOTO_SEND_MAX, PHOTO_SENDER_TICK,
  PHOTO_FROM_WORDS as F, photoCantShowText, photoWordsShown, type PhotoLabel,
} from '@/lib/club-photo-words';
import { fitForSending, pickPhotos, type PickedPhoto } from '@/lib/club-photo-send';
import type { ClubPhotoDetail, ClubPhotoGroup, ClubPhotoHold, ClubPhotoTeam } from '@/lib/club-photos-club';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import { picksFromLevels, teamPickOneOptions } from '@/lib/team-order';
import { TEAM_STRUCTURE_WORDS as TW } from '@/lib/team-structure-words';
import type { RosterPhotoAnswer } from '@/lib/club-photo-answers';
import { agoText, day, dayWithYear, groupTitle, photoImg, photosApi, postJson, shelfTitle } from './club-photos-client';
import { RecordWindow, useCopyQuestion } from './ClubPhotoAnswers';
import WrittenNoWindow from './WrittenNoWindow';
import css from './ClubPhotos.module.css';

// ── Look at these ───────────────────────────────────────────────────────────────────────────────────────────────────

export function LookAtThese({ orgSlug, group, records, teams, club, onClose, onChanged }: {
  orgSlug: string; group: ClubPhotoGroup; records: boolean;
  /** The rep teams in their working season, and the club's name: what the record window needs. */
  teams: readonly ClubPhotoTeam[]; club: string;
  onClose: () => void; onChanged: (message?: string) => void;
}) {
  const phone = useIsPhone();
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  const photos = group.photos.filter(p => !done.has(p.id));
  const photo = photos[0];
  /** The last action met a photo someone else had already dealt with. */
  const [skipped, setSkipped] = useState(false);
  const [roster, setRoster] = useState<RosterPhotoAnswer[] | null>(null);
  const [rosterFailed, setRosterFailed] = useState(false);
  /** The photo's season is the team's working season (an answer is recorded there only); else a row records a written No. */
  const [working, setWorking] = useState(true);
  /** A row's record window, raised over the pick: the unticks, label and place stay as they were underneath. */
  const [recording, setRecording] = useState<RosterPhotoAnswer | null>(null);
  /** After a record: the roster is read again, and its new answer is said inside the window. */
  const [reads, setReads] = useState(0);
  /** The roster on screen predates a recorded answer: nothing is chosen or recorded off it until a read succeeds. */
  const [stale, setStale] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const controls = useRef<HTMLDivElement>(null);
  const [unticked, setUnticked] = useState<ReadonlySet<string>>(new Set());
  const [label, setLabel] = useState<PhotoLabel | null>(null);
  /** k5: where the pick puts it. The team's photo is offered only while nobody ticked holds it back. */
  const [where, setWhere] = useState<'team_page' | 'later' | 'news'>('later');
  const router = useRouter();
  const [teamPhotoNow, setTeamPhotoNow] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!group.teamId || !group.programYearId) { setRoster([]); return; }
    let live = true;
    fetch(photosApi(orgSlug, '/roster', { teamId: group.teamId, programYearId: group.programYearId }), { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: { roster: RosterPhotoAnswer[]; teamPhotoNow?: boolean; working?: boolean }) => { if (live) { setRoster(d.roster); setTeamPhotoNow(d.teamPhotoNow === true); setWorking(d.working !== false); setRosterFailed(false); setStale(false); } })
      .catch(() => { if (live) setRosterFailed(true); });
    return () => { live = false; };
  }, [orgSlug, group.teamId, group.programYearId, reads]);

  // The button that was pressed (a row's record, or Try again) is gone or off by now, so focus can't go back to it: this
  // window takes it. Left on the page, the next Escape would close the pick and lose the ticks.
  useEffect(() => {
    if (reads > 0) controls.current?.closest<HTMLElement>('[data-kit-dialog]')?.focus({ preventScroll: true });
  }, [reads]);

  // A new photo starts as the drawing does: everyone ticked, no label, kept for later.
  const photoId = photo?.id;
  useEffect(() => { setUnticked(new Set()); setLabel(null); setWhere('later'); setError(null); setShowAll(false); setSaid(null); }, [photoId]);

  // The working season's team (none for a rolled-over season), and the question its record window copies.
  const team = teams.find(t => t.id === group.teamId && t.programYearId === group.programYearId);
  const copyQuestion = useCopyQuestion(team ? photoWordsShown(club, { kind: 'roster', team: team.name, year: team.year }) : undefined);
  const recorded = (message: string) => {
    setRecording(null); setSaid(message); setStale(true); setReads(r => r + 1);
    onChanged(); // the page behind counts who has no answer
  };
  const readAgain = () => { setRosterFailed(false); setReads(r => r + 1); };

  // The page behind reloads once, when the window closes (or the last photo is done), never once per photo.
  const next = (id: string, message: string) => {
    setDone(d => new Set([...d, id]));
    if (photos.every(p => p.id === id)) { onChanged(message); onClose(); }
  };
  /** No longer waiting: say so and move on, never as if this action did it. */
  const gone = (id: string) => { setSkipped(true); next(id, W.gone); };
  const close = () => { if (done.size > 0) onChanged(); onClose(); };

  const act = async (body: unknown, url: string, then: (data: Record<string, unknown>) => void) => {
    setBusy(true); setError(null); setSkipped(false);
    try {
      const r = await postJson(url, body);
      if (r.ok) then(r.data);
      else if (r.status === 409 && photo) gone(photo.id);
      else setError(W.failed);
    } catch { setError(W.failed); } finally { setBusy(false); }
  };

  if (!photo) return null;
  const n = group.photos.length - photos.length + 1;
  const ticked = (roster ?? []).filter(p => !unticked.has(p.id));
  const holds = ticked.filter(p => p.answer !== 'yes').map(p => ({ name: p.name, why: p.answer === 'no' ? 'said_no' as const : 'no_answer' as const }));
  const rowAct = working ? W.rowRecord : W.rowRecordNo;
  // The team's photo needs a team, a roster read, someone counted, and nobody counted holding it back (a held photo is never
  // put on a page, owner 2026-11-29). An untick that clears the last hold offers it again; a new hold takes the choice back.
  const teamPhotoOpen = !!group.teamId && roster !== null && ticked.length > 0 && holds.length === 0;
  const placing = where === 'team_page' && teamPhotoOpen && working;
  const choose = () => act({ action: 'choose', label, unticked: [...unticked], where: placing ? 'team_page' : 'later' }, photosApi(orgSlug, `/${photo.id}`),
    data => {
      // "In a News post" (w16): kept, then the News page opens Write a post with it (or Post this win, for a win's photo).
      if (where === 'news') { router.push(newsWithPhoto(orgSlug, photo.id)); return; }
      if (data.placed === true) setTeamPhotoNow(true); // the next photo in this group would replace this one
      next(photo.id, data.placed === true ? W.chosenPlacedToast : data.held === true ? W.chosenHeldToast : W.chosenToast);
    });
  const passOne = () => act({ pass: [photo.id] }, photosApi(orgSlug),
    data => (Number(data.passed) > 0 ? next(photo.id, W.passedToast) : gone(photo.id)));
  const passAll = () => act({ pass: photos.map(p => p.id) }, photosApi(orgSlug), data => {
    const passed = Number(data.passed ?? 0);
    onChanged(passed > 0 ? W.passedAllToast(passed) : W.gone);
    onClose();
  });
  const passAllText = group.kind === 'tournament' ? W.passAllTrip(photos.length) : group.kind === 'game' ? W.passAll(photos.length) : W.passAllDay(photos.length);
  const title = group.team ? `${group.team}, ${groupTitle(group)}` : groupTitle(group);
  // The players who hold it back are listed first, by their answer (so a row never moves when it's unticked): the warning may
  // only count them. On a phone the rest, unless unticked, fold into "N more, all yes" (tab 6 phone).
  const rows = [...(roster ?? [])].sort((a, b) => Number(a.answer === 'yes') - Number(b.answer === 'yes'));
  const folded = phone && !showAll ? rows.filter(p => p.answer !== 'yes' || unticked.has(p.id)) : rows;
  const hidden = rows.length - folded.length;

  return (
    <>
    {/* Keyed to the photo (levelKey): on a phone the whole body scrolls, so each photo starts at its top (4f). */}
    <KitDialog kind="form" size="wide" title={title} onClose={close} busy={busy} levelKey={photo.id}
      status={said ? <NoticePill buzz inline message={said} onDone={() => setSaid(null)} /> : undefined}
      identity={W.lookSub(n, group.photos.length, photo.sender, agoText(photo.sentAt))}
      footerStart={<button type="button" className="btn btn-outline" disabled={busy} onClick={() => void passOne()}>{W.passOne}</button>}
      footer={(
        <>
          {!phone && <DialogCancel>{W.back}</DialogCancel>}
          <button type="button" className="btn btn-lime" disabled={busy || stale || roster === null} onClick={() => void choose()}>{phone ? W.choosePhone : W.choose}</button>
        </>
      )}>
      <div className={css.lookGrid}>
        <div className={css.lookPicture}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a club photo never goes through the image optimizer */}
          <img src={photoImg(orgSlug, photo.id, false)} alt="" className={css.bigPhoto} />
          <p className={`${css.hint} ${css.deskOnly}`}>{W.lookSize(photo.width, photo.height, dayWithYear(photo.clearAfter))}</p>
          {photos.length > 1 && (
            <button type="button" className={`${css.textButton} ${css.deskOnly}`} disabled={busy} onClick={() => void passAll()}>{passAllText}</button>
          )}
        </div>
        <div ref={controls} className={css.lookControls}>
          <span className={ck.label}>{W.whoLabel}</span>
          {group.teamId ? (
            <>
              <p className={`${ck.hint} ${css.deskOnly}`}>{W.whoHint}</p>
              {rosterFailed && (
                <Callout tone="bad" role="alert" action={<button type="button" className="btn btn-outline" onClick={readAgain}>{W.tryAgain}</button>}>
                  {W.loadFailed}
                </Callout>
              )}
              {!roster && !rosterFailed && <LoadingState inline label={W.whoLoading} />}
              {roster && roster.length === 0 && <p className={ck.hint}>{W.whoNobody}</p>}
              {roster && roster.length > 0 && (
                // Keyed to the photo, so each one's list starts at the top, on the players who hold it back.
                <ul key={photo.id} className={css.tickList}>
                  {folded.map(p => (
                    <li key={p.id} className={css.pickLi}>
                      <label className={css.tickRow}>
                        <input type="checkbox" checked={!unticked.has(p.id)} disabled={busy}
                          onChange={e => setUnticked(s => { const c = new Set(s); if (e.target.checked) c.delete(p.id); else c.add(p.id); return c; })} />
                        <span>
                          <span>{p.name}</span>
                          {p.answer !== 'yes' && <span className={css.warnLine}>{p.answer === 'no' ? W.whoSaidNo : W.whoNoAnswer}</span>}
                        </span>
                      </label>
                      {/* Beside the label, never inside it: reaching for it can't untick the player. */}
                      {records && p.answer === null && (!working || team) && (
                        <button type="button" className={`${css.textButton} ${css.rowDoor}`} disabled={busy || stale}
                          aria-haspopup="dialog" aria-label={W.rowRecordFor(rowAct, p.name)} onClick={() => setRecording(p)}>
                          {rowAct}
                        </button>
                      )}
                    </li>
                  ))}
                  {hidden > 0 && (
                    <li><button type="button" className={css.moreRow} onClick={() => setShowAll(true)}>{W.whoMore(hidden)}</button></li>
                  )}
                </ul>
              )}
              {roster && roster.length > 0 && <p className={`${ck.hint} ${css.phoneOnly}`}>{W.whoKept}</p>}
              {holds.length > 0 && (
                <div className={css.deskOnly}>
                  <Callout tone="warn">{photoCantShowText(holds)}</Callout>
                </div>
              )}
            </>
          ) : <p className={ck.hint}>{W.noTeamLine}</p>}

          <span className={ck.label}>{W.whereLabel}</span>
          {/* k5: the team's photo (F3, a team photo only), In a News post (Stage 4, w16), or Keep it for later. A no-team photo
              becomes the banner from the site editor's chooser (F2), so its pick keeps it. */}
          {group.teamId && group.team && working && (
            <label className={css.tickRow}>
              <input type="radio" name="where" checked={placing} disabled={busy || !teamPhotoOpen} onChange={() => setWhere('team_page')} />
              <span>
                <span>{W.teamPhotoChoice(group.team)}</span>
                {!teamPhotoOpen && roster !== null && <span className={ck.hint}>{ticked.length === 0 ? W.holdNobody : W.teamPhotoWaits}</span>}
                {teamPhotoOpen && teamPhotoNow && <span className={ck.hint}>{W.teamPhotoReplaces}</span>}
              </span>
            </label>
          )}
          <label className={css.tickRow}>
            <input type="radio" name="where" checked={where === 'news'} disabled={busy} onChange={() => setWhere('news')} />
            <span>
              <span>{N.inAPost}</span>
              <span className={ck.hint}>{N.newsChoiceHint}</span>
            </span>
          </label>
          <label className={css.tickRow}>
            <input type="radio" name="where" checked={!placing && where !== 'news'} disabled={busy} onChange={() => setWhere('later')} /> <span>{W.keepForLater}</span>
          </label>

          <span className={ck.label}>{W.labelLabel}</span>
          <div className={css.labelChips} role="group" aria-label={W.labelLabel}>
            {(Object.keys(PHOTO_LABEL_WORDS) as PhotoLabel[]).map(k => (
              <button key={k} type="button" className={css.labelChip} aria-pressed={label === k} disabled={busy}
                onClick={() => setLabel(l => (l === k ? null : k))}>{PHOTO_LABEL_WORDS[k]}</button>
            ))}
          </div>
          {skipped && <Callout tone="warn" role="status">{W.gone}</Callout>}
          {error && <Callout tone="bad" role="alert">{error}</Callout>}
        </div>
      </div>
    </KitDialog>
    {recording && working && team && (
      <RecordWindow raised orgSlug={orgSlug} team={team} club={club} player={recording} history={null} failed={false}
        onClose={() => setRecording(null)} onRecorded={recorded} onCopy={copyQuestion} />
    )}
    {recording && !working && (
      <WrittenNoWindow raised orgSlug={orgSlug} openOnPlace={recording.id} onClose={() => setRecording(null)} onRecorded={recorded} />
    )}
    </>
  );
}

// ── A photo's own window ────────────────────────────────────────────────────────────────────────────────────────────

export function PhotoWindow({ orgSlug, photoId, onClose, onChanged }: {
  orgSlug: string; photoId: string; onClose: () => void; onChanged: (message?: string) => void;
}) {
  const [detail, setDetail] = useState<ClubPhotoDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState<'take_down' | 'delete' | 'untick' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** After an untick: the window's own word (above its foot), the details read again, and the page behind told on close. */
  const [said, setSaid] = useState<string | null>(null);
  const [reads, setReads] = useState(0);
  const unticked = useRef(false);

  useEffect(() => {
    let live = true;
    fetch(photosApi(orgSlug, `/${photoId}`, { detail: '1' }), { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: ClubPhotoDetail) => { if (live) setDetail(d); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [orgSlug, photoId, reads]);
  const close = () => { if (unticked.current) onChanged(); onClose(); };

  const act = async (action: 'place' | 'take_down' | 'choose_again' | 'keep' | 'delete', message: string) => {
    setBusy(true); setError(null);
    try {
      const r = await postJson(photosApi(orgSlug, `/${photoId}`), { action });
      if (r.ok || r.status === 409) { onChanged(r.ok ? message : W.gone); onClose(); return; }
      setError(r.data.code === 'held' ? waits : W.failed);
      setAsking(null);
    } catch { setError(W.failed); setAsking(null); } finally { setBusy(false); }
  };

  /** Why Put it on the team page or Choose it again waits, or can never happen: a player with no name kept (a roster place deleted
   *  before the photo kept who it counted) holds the photo for good. Otherwise the list above says who, and the untick clears them. */
  const left = !!detail?.holds.some(h => h.why === 'left_team');
  const waits = detail?.can.place ? (left ? W.placeLeft : W.placeNobody) : left ? W.chooseAgainLeft : W.chooseAgainNobody;
  const title = detail
    ? (detail.photoLabel === 'team_photo' && detail.team ? W.teamPhotoOf(detail.team) : W.photoTitle(shelfTitle(detail)))
    : W.photoTitleBare;
  // Where Take down takes it from: its live page place, and every News post it is in (Session 4B carry-in 4).
  const downFrom = detail ? { page: detail.livePage, team: detail.team, posts: detail.posts.length } : null;
  const s = detail?.status;
  // The photo's own acts stand in the foot, where they can't scroll away under a tall picture (owner, 2026-11-29). Delete,
  // the rare door, ends the body. With two acts Close drops out (the × closes), so a phone never holds three buttons; with
  // none there is no foot, because a lone Close doesn't earn a pinned row.
  const can = detail?.can;
  const acts = can ? [can.place, can.chooseAgain, can.keep, can.takeDown].filter(Boolean).length : 0;
  const waiting = (!!can?.chooseAgain || !!can?.place) && !!detail?.holds.length;
  return (
    <>
      <KitDialog kind="form" title={title} onClose={close} busy={busy}
        status={said ? <NoticePill buzz inline message={said} onDone={() => setSaid(null)} /> : undefined}
        identity={detail ? W.photoSub(detail.team, detail.sender, day(detail.sentOn)) : undefined}
        footerStart={error ? <span role="alert">{error}</span> : waiting ? <span>{waits}</span> : undefined}
        footer={can && acts > 0 ? (
          <>
            {acts === 1 && <DialogCancel>{W.close}</DialogCancel>}
            {can.keep && <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void act('keep', W.keptToast)}>{W.keepIt}</button>}
            {can.takeDown && <button type="button" className="btn btn-outline" disabled={busy} onClick={() => setAsking('take_down')}>{W.takeDown}</button>}
            {can.place && <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void act('place', W.placedToast)}>{W.putOnTeamPage}</button>}
            {can.chooseAgain && <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void act('choose_again', W.chosenAgainToast)}>{W.chooseAgain}</button>}
          </>
        ) : undefined}>
        {failed && <Callout tone="bad" role="alert">{W.loadFailed}</Callout>}
        {/* The picture's place is held while the details load, so the window doesn't open as an empty strip and then jump. */}
        {!detail && !failed && <div className={css.photoWaiting}><LoadingState inline label={W.photoLoading} /></div>}
        {detail && s && (
          <div className={css.photoBody}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a club photo never goes through the image optimizer */}
            <img src={photoImg(orgSlug, detail.id, false)} alt="" width={detail.width} height={detail.height} className={css.bigPhoto} />
            {s.kind === 'on_site' && <p className={ck.hint}>{s.place === 'banner' ? W.bannerSince(day(s.since)) : s.place === 'news' ? W.inPostSince(day(s.since)) : W.onTeamPageSince(day(s.since))}</p>}
            {s.kind === 'held' && (
              <Callout tone="warn">{detail.holds.length ? W.heldListed(detail.holds.length) : detail.nobody ? W.holdNobody : W.heldNoReason}</Callout>
            )}
            {s.kind !== 'held' && detail.nobody && <p className={ck.hint}>{W.holdNobody}</p>}
            {(s.kind === 'off_answer' || s.kind === 'off_club') && (
              <Callout tone="warn">
                {(detail.told ? W.offSinceTold : W.offSince)(day(s.since),
                  s.kind === 'off_club' ? W.whyTakenDown : s.name && detail.holds.length === 0 ? W.whyAnswer(s.name) : W.whyAnAnswer)}
                <span className={css.calloutSmall}>{W.clears(dayWithYear(detail.clears))}</span>
              </Callout>
            )}
            {s.kind === 'off_replaced' && (
              <Callout tone="warn">
                {(detail.told ? W.offSinceTold : detail.replacedSaidNo ? W.offSince : W.offReplaced)(day(s.since), W.whyReplaced(s.place === 'banner'))}
                <span className={css.calloutSmall}>{W.clears(dayWithYear(detail.clears))}</span>
              </Callout>
            )}
            {s.kind === 'off_coach' && <Callout tone="warn">{(detail.told ? W.coachOffTold : W.coachOffWindow)(s.who ?? 'a coach', day(s.since))}</Callout>}
            {s.kind === 'off_staff' && <Callout tone="warn">{W.staffOffWindow(day(s.since), s.urgent, detail.can.keep)}</Callout>}
            {s.kind === 'kept' && <p className={ck.hint}>{W.keptLine(dayWithYear(detail.clears))}</p>}
            {s.kind === 'passed' && <p className={ck.hint}>{W.passedLine(dayWithYear(detail.clears))}</p>}
            {s.kind === 'waiting' && <p className={ck.hint}>{W.lookSize(detail.width, detail.height, dayWithYear(detail.clears))}</p>}

            {/* w21: every post the photo is in, a door to each, so a club acting on a parent's email finds them all. */}
            {detail.posts.length > 0 && (
              <div>
                <span className={ck.label}>{inNewsPosts(detail.posts.length)}</span>
                <ClubRowList label={inNewsPosts(detail.posts.length)}>
                  {detail.posts.map(p => (
                    <ClubRow key={p.id} as="link" href={newsPostPath(orgSlug, p.id)} title={p.title} caption={p.up ? N.onSite : N.draft} chevron />
                  ))}
                </ClubRowList>
              </div>
            )}
            {/* Put a kept photo into a post from here too (w16's door): never one our staff told the club about. */}
            {s.kind !== 'waiting' && s.kind !== 'passed' && !detail.told && (
              <Link className={css.textButton} href={newsWithPhoto(orgSlug, detail.id)}>{N.putInPost}</Link>
            )}

            {detail.holds.length > 0 && (
              <div>
                <span className={ck.label}>{W.holdingLabel}</span>
                <ul className={`${css.historyList} ${css.holdList}`}>
                  {detail.holds.map((h, i) => (
                    <li key={h.subjectId ?? `nameless-${i}`}>
                      <b>{h.name || W.holdGoneNameless}</b>
                      {holdWhy(h) && <span className={css.holdWhy}>{holdWhy(h)}</span>}
                    </li>
                  ))}
                </ul>
                {detail.can.untick && (
                  <button type="button" className={css.textButton} disabled={busy} onClick={() => setAsking('untick')}>{W.untickDoor}</button>
                )}
              </div>
            )}

            {detail.can.delete && (
              <div className={css.rareDoor}>
                <RecordDelete onClick={() => setAsking('delete')} disabled={busy}>{W.deletePhoto}</RecordDelete>
                <p className={ck.hint}>{W.deleteHint}</p>
              </div>
            )}
          </div>
        )}
      </KitDialog>
      {asking === 'take_down' && detail && downFrom && (
        <KitDialog kind="question" raised title={W.takeDownTitle(downFrom)} onClose={() => setAsking(null)} busy={busy}
          footer={(
            <>
              <DialogCancel>{W.cancel}</DialogCancel>
              <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void act('take_down', W.takenDownToast)}>{W.takeDown}</button>
            </>
          )}>
          <p>{detail.told ? W.takeDownToldBody(downFrom) : W.takeDownBody(downFrom)}</p>
        </KitDialog>
      )}
      {asking === 'untick' && detail && (
        <UntickWindow orgSlug={orgSlug} photoId={photoId} title={title} holds={detail.holds.filter(h => h.subjectId !== null)}
          onClose={() => setAsking(null)}
          // A refused "Put it on the team page" left its reason in the foot; the untick changes who holds it, so it goes.
          onDone={n => { unticked.current = true; setError(null); setAsking(null); setSaid(W.untickDone(n)); setReads(r => r + 1); }} />
      )}
      {asking === 'delete' && (
        <KitDialog kind="question" raised title={W.deleteTitle} onClose={() => setAsking(null)} busy={busy}
          footer={(
            <>
              <DialogCancel>{W.cancel}</DialogCancel>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void act('delete', W.deletedToast)}>{W.deleteConfirm}</button>
            </>
          )}>
          <p>{W.deleteBody(detail?.fromCoach ?? true)}</p>
        </KitDialog>
      )}
    </>
  );
}

/** A holding player's why, in the warning colour: one reason, and "Left the team" beside it when they were marked so, or
 *  "No longer on the roster" beside a No when their roster place was removed (4h tab 3). */
function holdWhy(h: ClubPhotoHold): string {
  if (h.why === 'left_team') return '';
  if (h.why === 'gone') return W.holdWhyGone;
  const reason = h.why === 'said_no' ? W.holdWhySaidNo : W.holdWhyNoAnswer;
  if (h.removed) return W.holdWhyAndGone(reason);
  return h.left ? W.holdWhyAndLeft(reason) : reason;
}

/** What unticking this player would mean if they ARE in the photo (/legal 3F-2: a line for every reason a player holds it). */
function untickWarning(h: ClubPhotoHold): string {
  if (h.why === 'said_no') return W.untickWarnSaidNo(h.first);
  if (h.why === 'gone') return W.untickWarnGone(h.first);
  return W.untickWarnNoAnswer(h.first);
}

/**
 * Who isn't in this photo? (3F-2, 4c; the 3F-2 drawing's tab 5): a form raised over the photo's window. Only the players holding
 * it back, all ticked (ticked = counted, as at the pick); an amber line under each one unticked; "An untick can't be undone." in
 * the foot. It places nothing: Choose it again stays a separate step.
 */
function UntickWindow({ orgSlug, photoId, title, holds, onClose, onDone }: {
  orgSlug: string; photoId: string; title: string; holds: readonly ClubPhotoHold[];
  onClose: () => void; onDone: (n: number) => void;
}) {
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const flip = (id: string) => setOff(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const send = async () => {
    if (off.size === 0) return;
    setBusy(true); setError(null);
    try {
      const r = await postJson(photosApi(orgSlug, `/${photoId}`), { action: 'untick', subjects: [...off] });
      if (r.ok) { onDone(Number(r.data.unticked ?? off.size)); return; }
      setError(r.status === 403 ? W.untickRefused : r.status === 409 ? W.gone : W.failed);
    } catch { setError(W.failed); } finally { setBusy(false); }
  };
  return (
    <KitDialog kind="form" raised title={W.untickTitle} identity={title} onClose={onClose} busy={busy} dirty={off.size > 0}
      footerStart={<span>{W.untickFinal}</span>}
      footer={(
        <>
          <DialogCancel>{W.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy || off.size === 0} onClick={() => void send()}>{W.untickButton(off.size)}</button>
        </>
      )}>
      <p>{W.untickIntro}</p>
      <ul className={`${css.tickList} ${css.untickList}`}>
        {holds.map(h => {
          const id = h.subjectId!;
          const isOff = off.has(id);
          return (
            <li key={id}>
              <label className={css.tickRow}>
                <input type="checkbox" checked={!isOff} onChange={() => flip(id)} />
                <span>
                  {h.name}
                  {isOff
                    ? <span className={css.untickWarn}>{untickWarning(h)}</span>
                    : <span className={css.warnLine}>{holdWhy(h)}</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className={ck.hint}>{W.untickKept}</p>
      {error && <Callout tone="bad" role="alert">{error}</Callout>}
    </KitDialog>
  );
}

// ── Upload photos (the club's own) ──────────────────────────────────────────────────────────────────────────────────

const ROWS: PhotoFromKit = { List: ClubRowList, Row: ClubRow, Band: ClubRowBand };

export function UploadPhotos({ orgSlug, teams, full, limit, onClose, onChanged, raised = false }: {
  orgSlug: string; teams: readonly ClubPhotoTeam[]; full: boolean; limit: number;
  onClose: () => void; onChanged: (message?: string) => void;
  /** Opened from inside another window (News's Add from Photos, Stage 4): one layer above it. */
  raised?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<PickedPhoto[]>([]);
  const [team, setTeam] = useState<string>('none');
  const [tick, setTick] = useState(false);
  const [progress, setProgress] = useState<{ at: number; of: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isFull, setIsFull] = useState(full);

  // The previews are revoked when a photo leaves the window, and all of them when the window goes.
  const held = useRef<PickedPhoto[]>([]);
  useEffect(() => { held.current = items; }, [items]);
  useEffect(() => () => { for (const i of held.current) URL.revokeObjectURL(i.url); }, []);
  const from = usePhotoFrom(team === 'none' ? null : photosApi(orgSlug, '/upload', { teamId: team }));

  const add = (files: FileList | null) => {
    if (!files) return;
    const { added, notes } = pickPhotos(files, items.length);
    setItems(i => [...i, ...added]);
    setNotice(notes.join(' ') || null);
  };
  const remove = (item: PickedPhoto) => {
    URL.revokeObjectURL(item.url);
    setItems(list => list.filter(x => x.key !== item.key));
  };

  const ready = items.filter(i => i.status === 'ready');
  const upload = async () => {
    const sent = new Set<string>();
    let filled = false;
    const todo = ready;
    for (let n = 0; n < todo.length; n += 1) {
      setProgress({ at: n + 1, of: todo.length });
      const item = todo[n];
      const body = new FormData();
      body.append('file', await fitForSending(item.file), item.file.name || 'photo.jpg');
      body.append('key', item.key);
      body.append('team', team);
      body.append('from', from.option.value);
      body.append('tick', tick ? 'yes' : 'no');
      let res: Response | null = null;
      try { res = await fetch(photosApi(orgSlug, '/upload'), { method: 'POST', body }); } catch { res = null; }
      if (res?.ok) { sent.add(item.key); continue; }
      const code = res ? ((await res.json().catch(() => ({}))) as { code?: string }).code : null;
      if (code === 'full') { setIsFull(true); filled = true; break; }
      if (code === 'unreadable') setItems(i => i.map(x => (x.key === item.key ? { ...x, status: 'unreadable' } : x)));
    }
    setProgress(null);
    const ok = sent.size;
    if (ok === todo.length && ok > 0) { onChanged(W.uploaded(ok)); onClose(); return; }
    if (ok > 0) onChanged();
    for (const i of todo) if (sent.has(i.key)) URL.revokeObjectURL(i.url);
    setItems(i => i.filter(x => !sent.has(x.key)));
    setNotice(W.uploadPart(ok, todo.length, filled));
  };

  const busy = progress !== null;
  const teamFiled = team !== 'none';
  const { listing } = from;
  return (
    <KitDialog kind="form" raised={raised} title={listing ? F.listTitle : W.uploadTitle} onClose={onClose} busy={busy} dirty={items.length > 0}
      identity={listing ? teams.find(t => t.id === team)?.name : undefined}
      levelKey={listing ? 'list' : 'form'}
      back={listing ? { label: W.uploadTitle, onBack: from.closeList } : undefined}
      footerStart={progress ? <span>{W.uploading(progress.at, progress.of)}</span> : undefined}
      footer={listing ? undefined : (
        <>
          <DialogCancel>{W.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime"
            disabled={busy || isFull || ready.length === 0 || !tick || (teamFiled && from.status === 'loading')}
            onClick={() => void upload()}>{W.upload(ready.length)}</button>
        </>
      )}>
      {listing ? (
        <PhotoFromList from={from} kit={ROWS} room="admin" />
      ) : (<>
      {isFull && <Callout tone="warn"><b>{W.full(limit)}</b><span className={css.calloutSmall}>{W.fullHint}</span></Callout>}
      <input ref={input} type="file" accept="image/*,.heic,.heif" multiple hidden onChange={e => { add(e.target.files); e.target.value = ''; }} />
      <div className={ck.field}>
        <button type="button" className="btn btn-outline" disabled={busy || items.length >= PHOTO_SEND_MAX} onClick={() => input.current?.click()}>{W.choosePhotos}</button>
        <p className={ck.hint}>{W.chooseHint}</p>
      </div>
      {items.length > 0 && (
        <ul className={css.uploadThumbs}>
          {items.map(i => (
            <li key={i.key} className={css.uploadThumb} data-unreadable={i.status === 'unreadable' || undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element -- the club's own pick, shown from the browser before it is sent */}
              <img src={i.url} alt="" />
              <button type="button" className={css.thumbRemove} aria-label={C.remove} disabled={busy}
                onClick={() => remove(i)}><X size={14} aria-hidden /></button>
              {i.status === 'unreadable' && <span className={css.thumbName}>{C.unreadable(i.file.name || 'This photo')}</span>}
            </li>
          ))}
        </ul>
      )}
      {notice && <Callout tone="warn" role="status">{notice}</Callout>}
      <div className={ck.field}>
        <span className={ck.label} id="club-photo-team-label">{W.fileUnder}</span>
        {/* The team picker standard (Stage 3b item 4): our dropdown, "No team" first, then the club's order under level
            headings, Type to find past seven. */}
        <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy="club-photo-team-label" findable
          label={W.fileUnder} disabled={busy} value={team}
          options={[{ id: 'none', label: W.noTeamOption }, ...teamPickOneOptions(picksFromLevels(teams), TW.noLevel)]}
          onChange={v => { setTeam(v); setTick(false); }} />
        <p className={ck.hint}>{W.fileUnderHint}</p>
      </div>
      {teamFiled && (
        <PhotoFromRow
          from={from}
          loadingWords={W.fromLoading}
          failedWords={W.fromFailed}
          retryClassName="btn btn-outline"
          disabled={busy}
        />
      )}
      <label className={css.tickBox}>
        <input type="checkbox" checked={tick} disabled={busy} onChange={e => setTick(e.target.checked)} />
        <span>
          <span>{teamFiled ? PHOTO_SENDER_TICK : PHOTO_NO_ONE_RECOGNIZABLE}</span>
          <span className={ck.hint}>{teamFiled ? W.teamUploadSmall : W.noOneSmall}</span>
        </span>
      </label>
      </>)}
    </KitDialog>
  );
}
