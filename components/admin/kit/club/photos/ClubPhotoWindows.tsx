'use client';
/**
 * The club's photo windows (Club Website Stage 3, Session 3E): Look at these (the pick, W1, one photo at a time, 800 wide and
 * full screen on a phone), a photo's own window (Choose it again, Keep it in Photos, Take it down, Delete this photo — each
 * asking first where the drawing does), and Upload photos (the club's own: under a team, or under no team with the tick).
 */
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import KitDialog, { DialogCancel } from '../KitDialog';
import { Callout, RecordDelete } from '../RepKit';
import LoadingState from '@/components/shared/LoadingState';
import ck from '../ClubKit.module.css';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import {
  CLUB_PHOTO_WORDS as W, COACH_PHOTO_WORDS as C, PHOTO_LABEL_WORDS, PHOTO_NO_ONE_RECOGNIZABLE, PHOTO_SEND_MAX, PHOTO_SENDER_TICK,
  PHOTO_NO_GAME, fromText, type PhotoFromOption, type PhotoLabel,
} from '@/lib/club-photo-words';
import { fitForSending, pickPhotos, type PickedPhoto } from '@/lib/club-photo-send';
import { joinWithAnd } from '@/lib/utils';
import type { ClubPhotoDetail, ClubPhotoGroup, ClubPhotoHold, ClubPhotoTeam } from '@/lib/club-photos-club';
import type { RosterPhotoAnswer } from '@/lib/club-photo-answers';
import { agoText, day, dayWithYear, groupTitle, photoImg, photosApi, postJson, shelfTitle } from './club-photos-client';
import css from './ClubPhotos.module.css';

/** "Leo Tran has no answer on file and Mia Laurent said no". */
function holdsSentence(holds: readonly { name: string; why: ClubPhotoHold['why'] }[]): string {
  const left = holds.filter(h => h.why === 'left_team').length;
  return joinWithAnd([
    ...holds.filter(h => h.why !== 'left_team').map(h => (h.why === 'said_no' ? W.holdSaidNo(h.name) : W.holdNoAnswer(h.name))),
    ...(left > 0 ? [W.holdLeftTeam(left)] : []),
  ]);
}

// ── Look at these ───────────────────────────────────────────────────────────────────────────────────────────────────

export function LookAtThese({ orgSlug, group, records, onClose, onChanged, onRecordAnswers }: {
  orgSlug: string; group: ClubPhotoGroup; records: boolean;
  onClose: () => void; onChanged: (message?: string) => void; onRecordAnswers: (who: { teamId: string; playerId: string }) => void;
}) {
  const phone = useIsPhone();
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  const photos = group.photos.filter(p => !done.has(p.id));
  const photo = photos[0];
  /** The last action met a photo someone else had already dealt with. */
  const [skipped, setSkipped] = useState(false);
  const [roster, setRoster] = useState<RosterPhotoAnswer[] | null>(null);
  const [rosterFailed, setRosterFailed] = useState(false);
  const [unticked, setUnticked] = useState<ReadonlySet<string>>(new Set());
  const [label, setLabel] = useState<PhotoLabel | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!group.teamId || !group.programYearId) { setRoster([]); return; }
    let live = true;
    fetch(photosApi(orgSlug, '/roster', { teamId: group.teamId, programYearId: group.programYearId }), { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: { roster: RosterPhotoAnswer[] }) => { if (live) setRoster(d.roster); })
      .catch(() => { if (live) setRosterFailed(true); });
    return () => { live = false; };
  }, [orgSlug, group.teamId, group.programYearId]);

  // A new photo starts as the drawing does: everyone ticked, no label.
  const photoId = photo?.id;
  useEffect(() => { setUnticked(new Set()); setLabel(null); setError(null); setShowAll(false); }, [photoId]);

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
  const firstBlank = ticked.find(p => p.answer === null);
  const choose = () => act({ action: 'choose', label, unticked: [...unticked] }, photosApi(orgSlug, `/${photo.id}`), () => next(photo.id, W.chosenToast));
  const passOne = () => act({ pass: [photo.id] }, photosApi(orgSlug),
    data => (Number(data.passed) > 0 ? next(photo.id, W.passedToast) : gone(photo.id)));
  const passAll = () => act({ pass: photos.map(p => p.id) }, photosApi(orgSlug), data => {
    const passed = Number(data.passed ?? 0);
    onChanged(passed > 0 ? W.passedAllToast(passed) : W.gone);
    onClose();
  });
  const passAllText = group.kind === 'tournament' ? W.passAllTrip(photos.length) : group.kind === 'game' ? W.passAll(photos.length) : W.passAllDay(photos.length);
  const title = group.team ? `${group.team}, ${groupTitle(group)}` : groupTitle(group);
  // On a phone the players who hold it back (or were unticked) come first, the rest fold into "N more, all yes" (tab 6 phone).
  const rows = roster ?? [];
  const folded = phone && !showAll ? rows.filter(p => p.answer !== 'yes' || unticked.has(p.id)) : rows;
  const hidden = rows.length - folded.length;

  return (
    <KitDialog kind="form" size="wide" title={title} onClose={close} busy={busy}
      identity={W.lookSub(n, group.photos.length, photo.sender, agoText(photo.sentAt))}
      footerStart={<button type="button" className="btn btn-outline" disabled={busy} onClick={() => void passOne()}>{W.passOne}</button>}
      footer={(
        <>
          {!phone && <DialogCancel>{W.back}</DialogCancel>}
          <button type="button" className="btn btn-lime" disabled={busy || roster === null} onClick={() => void choose()}>{phone ? W.choosePhone : W.choose}</button>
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
        <div className={css.lookControls}>
          <span className={ck.label}>{W.whoLabel}</span>
          {group.teamId ? (
            <>
              <p className={`${ck.hint} ${css.deskOnly}`}>{W.whoHint}</p>
              {rosterFailed && <Callout tone="bad" role="alert">{W.loadFailed}</Callout>}
              {!roster && !rosterFailed && <LoadingState inline label={W.whoLoading} />}
              {roster && roster.length === 0 && <p className={ck.hint}>{W.whoNobody}</p>}
              {roster && roster.length > 0 && (
                <ul className={css.tickList}>
                  {folded.map(p => (
                    <li key={p.id}>
                      <label className={css.tickRow}>
                        <input type="checkbox" checked={!unticked.has(p.id)} disabled={busy}
                          onChange={e => setUnticked(s => { const c = new Set(s); if (e.target.checked) c.delete(p.id); else c.add(p.id); return c; })} />
                        <span>
                          <span>{p.name}</span>
                          {p.answer !== 'yes' && <span className={css.warnLine}>{p.answer === 'no' ? W.whoSaidNo : W.whoNoAnswer}</span>}
                        </span>
                      </label>
                    </li>
                  ))}
                  {hidden > 0 && (
                    <li><button type="button" className={css.moreRow} onClick={() => setShowAll(true)}>{W.whoMore(hidden)}</button></li>
                  )}
                </ul>
              )}
              {holds.length > 0 && (
                <div className={css.deskOnly}>
                  <Callout tone="warn">
                    {W.cantShow(holdsSentence(holds))}
                    {records && firstBlank && (
                      <button type="button" className={css.textButton}
                        onClick={() => { if (done.size > 0) onChanged(); onRecordAnswers({ teamId: group.teamId!, playerId: firstBlank.id }); }}>
                        {W.recordLink(firstBlank.first)}
                      </button>
                    )}
                  </Callout>
                </div>
              )}
            </>
          ) : <p className={ck.hint}>{W.noTeamLine}</p>}

          <span className={ck.label}>{W.whereLabel}</span>
          {/* Pass 1 (k5): "Keep it for later" is the only place. Pass 2 (3F) adds the team photo; Stage 4 News. */}
          <label className={css.tickRow}><input type="radio" name="where" checked readOnly /> <span>{W.keepForLater}</span></label>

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
  );
}

// ── A photo's own window ────────────────────────────────────────────────────────────────────────────────────────────

export function PhotoWindow({ orgSlug, photoId, onClose, onChanged }: {
  orgSlug: string; photoId: string; onClose: () => void; onChanged: (message?: string) => void;
}) {
  const [detail, setDetail] = useState<ClubPhotoDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState<'take_down' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    fetch(photosApi(orgSlug, `/${photoId}`, { detail: '1' }), { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: ClubPhotoDetail) => { if (live) setDetail(d); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [orgSlug, photoId]);

  const act = async (action: 'take_down' | 'choose_again' | 'keep' | 'delete', message: string) => {
    setBusy(true); setError(null);
    try {
      const r = await postJson(photosApi(orgSlug, `/${photoId}`), { action });
      if (r.ok || r.status === 409) { onChanged(r.ok ? message : W.gone); onClose(); return; }
      setError(r.data.code === 'held' ? waits : W.failed);
      setAsking(null);
    } catch { setError(W.failed); setAsking(null); } finally { setBusy(false); }
  };

  /** Why Choose it again waits, or can never happen: a player who left holds the photo for good. */
  const waits = detail?.holds.some(h => h.why === 'left_team') ? W.chooseAgainLeft : W.chooseAgainWaits;
  const title = detail
    ? (detail.photoLabel === 'team_photo' && detail.team ? W.teamPhotoOf(detail.team) : W.photoTitle(shelfTitle(detail)))
    : W.photoTitleBare;
  const banner = detail?.teamId === null;
  const s = detail?.status;
  return (
    <>
      <KitDialog kind="form" title={title} onClose={onClose} busy={busy}
        identity={detail ? W.photoSub(detail.team, detail.sender, day(detail.sentOn)) : undefined}
        footer={<DialogCancel>{W.close}</DialogCancel>}>
        {failed && <Callout tone="bad" role="alert">{W.loadFailed}</Callout>}
        {/* The picture's place is held while the details load, so the window doesn't open as an empty strip and then jump. */}
        {!detail && !failed && <div className={css.photoWaiting}><LoadingState inline label={W.photoLoading} /></div>}
        {detail && s && (
          <div className={css.photoBody}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a club photo never goes through the image optimizer */}
            <img src={photoImg(orgSlug, detail.id, false)} alt="" width={detail.width} height={detail.height} className={css.bigPhoto} />
            {s.kind === 'on_site' && <p className={ck.hint}>{s.place === 'banner' ? W.bannerSince(day(s.since)) : W.onTeamPageSince(day(s.since))}</p>}
            {s.kind === 'held' && (
              <Callout tone="warn">{detail.holds.length ? W.heldNow(holdsSentence(detail.holds)) : W.heldNoReason}</Callout>
            )}
            {(s.kind === 'off_answer' || s.kind === 'off_club') && (
              <Callout tone="warn">
                {(detail.told ? W.offSinceTold : W.offSince)(day(s.since),
                  s.kind === 'off_club' ? W.whyTakenDown : s.name ? W.whyAnswer(s.name) : W.whyAnAnswer)}
                <span className={css.calloutSmall}>{W.clears(dayWithYear(detail.clears))}</span>
              </Callout>
            )}
            {s.kind === 'off_coach' && <Callout tone="warn">{(detail.told ? W.coachOffTold : W.coachOffWindow)(s.who ?? 'a coach', day(s.since))}</Callout>}
            {s.kind === 'off_staff' && <Callout tone="warn">{W.staffOffWindow(day(s.since), s.urgent, detail.can.keep)}</Callout>}
            {s.kind === 'kept' && <p className={ck.hint}>{W.keptLine(dayWithYear(detail.clears))}</p>}
            {s.kind === 'passed' && <p className={ck.hint}>{W.passedLine(dayWithYear(detail.clears))}</p>}
            {s.kind === 'waiting' && <p className={ck.hint}>{W.lookSize(detail.width, detail.height, dayWithYear(detail.clears))}</p>}

            {(detail.can.chooseAgain || detail.can.keep || detail.can.takeDown) && (
              <div className={css.photoActions}>
                {detail.can.chooseAgain && <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void act('choose_again', W.chosenAgainToast)}>{W.chooseAgain}</button>}
                {detail.can.keep && <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void act('keep', W.keptToast)}>{W.keepIt}</button>}
                {detail.can.takeDown && <button type="button" className="btn btn-outline" disabled={busy} onClick={() => setAsking('take_down')}>{W.takeDown}</button>}
              </div>
            )}
            {detail.can.chooseAgain && detail.holds.length > 0 && !error && <p className={ck.hint}>{waits}</p>}
            {error && <Callout tone="bad" role="alert">{error}</Callout>}
            {detail.can.delete && (
              <div className={css.rareDoor}>
                <RecordDelete onClick={() => setAsking('delete')} disabled={busy}>{W.deletePhoto}</RecordDelete>
                <p className={ck.hint}>{W.deleteHint}</p>
              </div>
            )}
          </div>
        )}
      </KitDialog>
      {asking === 'take_down' && detail && (
        <KitDialog kind="question" raised title={banner ? W.takeDownBannerTitle : W.takeDownTitle} onClose={() => setAsking(null)} busy={busy}
          footer={(
            <>
              <DialogCancel>{W.cancel}</DialogCancel>
              <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void act('take_down', W.takenDownToast)}>{W.takeDown}</button>
            </>
          )}>
          <p>{detail.told ? W.takeDownToldBody(banner ? null : detail.team) : banner ? W.takeDownBannerBody : W.takeDownBody(detail.team ?? '')}</p>
        </KitDialog>
      )}
      {asking === 'delete' && (
        <KitDialog kind="question" raised title={W.deleteTitle} onClose={() => setAsking(null)} busy={busy}
          footer={(
            <>
              <DialogCancel>{W.cancel}</DialogCancel>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void act('delete', W.deletedToast)}>{W.deleteConfirm}</button>
            </>
          )}>
          <p>{W.deleteBody}</p>
        </KitDialog>
      )}
    </>
  );
}

// ── Upload photos (the club's own) ──────────────────────────────────────────────────────────────────────────────────

const NO_GAME_OPTION: PhotoFromOption = { value: 'none', kind: 'none', label: PHOTO_NO_GAME, opponent: null, on: null, endOn: null };

export function UploadPhotos({ orgSlug, teams, full, limit, onClose, onChanged }: {
  orgSlug: string; teams: readonly ClubPhotoTeam[]; full: boolean; limit: number;
  onClose: () => void; onChanged: (message?: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<PickedPhoto[]>([]);
  const [team, setTeam] = useState<string>('none');
  const [from, setFrom] = useState<{ options: PhotoFromOption[]; picked: string } | null>(null);
  const [fromValue, setFromValue] = useState('none');
  const [tick, setTick] = useState(false);
  const [progress, setProgress] = useState<{ at: number; of: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isFull, setIsFull] = useState(full);

  // The previews are revoked when a photo leaves the window, and all of them when the window goes.
  const held = useRef<PickedPhoto[]>([]);
  useEffect(() => { held.current = items; }, [items]);
  useEffect(() => () => { for (const i of held.current) URL.revokeObjectURL(i.url); }, []);
  useEffect(() => {
    setTick(false);
    setFrom(null);
    setFromValue('none');
    if (team === 'none') return;
    let live = true;
    fetch(photosApi(orgSlug, '/upload', { teamId: team }), { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: { options: PhotoFromOption[]; picked: string }) => { if (live) { setFrom(d); setFromValue(d.picked); } })
      .catch(() => { if (live) setFrom({ options: [NO_GAME_OPTION], picked: 'none' }); });
    return () => { live = false; };
  }, [orgSlug, team]);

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
      body.append('from', fromValue);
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
  return (
    <KitDialog kind="form" title={W.uploadTitle} onClose={onClose} busy={busy} dirty={items.length > 0}
      footerStart={progress ? <span>{W.uploading(progress.at, progress.of)}</span> : undefined}
      footer={(
        <>
          <DialogCancel>{W.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy || isFull || ready.length === 0 || !tick || (teamFiled && !from)}
            onClick={() => void upload()}>{W.upload(ready.length)}</button>
        </>
      )}>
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
        <label className={ck.label} htmlFor="club-photo-team">{W.fileUnder}</label>
        <select id="club-photo-team" className={ck.select} value={team} disabled={busy} onChange={e => setTeam(e.target.value)}>
          <option value="none">{W.noTeamOption}</option>
          {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <p className={ck.hint}>{W.fileUnderHint}</p>
      </div>
      {teamFiled && from && (
        <div className={ck.field}>
          <label className={ck.label} htmlFor="club-photo-from">{W.fromLabel}</label>
          <select id="club-photo-from" className={ck.select} value={fromValue} disabled={busy} onChange={e => setFromValue(e.target.value)}>
            {from.options.map(o => <option key={o.value} value={o.value}>{fromText(o)}</option>)}
          </select>
        </div>
      )}
      <label className={css.tickBox}>
        <input type="checkbox" checked={tick} disabled={busy} onChange={e => setTick(e.target.checked)} />
        <span>
          <span>{teamFiled ? PHOTO_SENDER_TICK : PHOTO_NO_ONE_RECOGNIZABLE}</span>
          <span className={ck.hint}>{teamFiled ? W.teamUploadSmall : W.noOneSmall}</span>
        </span>
      </label>
    </KitDialog>
  );
}
