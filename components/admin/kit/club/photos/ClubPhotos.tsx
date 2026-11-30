'use client';
/**
 * THE CLUB'S PHOTOS TAB (Club Website Stage 3, Session 3E; the Stage 3 drawing's tabs 6, 9, 10 and the 3E drawing, ruled
 * 2026-11-28). One view switch, To look at · Answers · On the site, under the Public site's tab row. Owners, admins and the
 * News and Photos holder (Q5); recording an answer is owners and admins only (/legal S2) — the server says which (`records`).
 *
 * Nothing here is emailed to anyone (W4, W5, Privacy :427); every status lives on this screen. Photos are drawn with a plain
 * <img> from the club's own photo route (no-store, never the Next image optimizer), and never with a name in their alt text.
 */
import { useCallback, useEffect, useState } from 'react';
import { Images } from 'lucide-react';
import { ViewSwitch } from '@/components/coaches/kit';
import LoadingState from '@/components/shared/LoadingState';
import { useClubBrief } from '../ClubBriefProvider';
import { TabActions } from '../PlaceFrame';
import { WaitingCount } from '../money/MoneyKit';
import { Callout, ClubRow, ClubRowBand, ClubRowList, EmptyCard, LoadFailed, NoticePill, RepChip, useLatestRead } from '../RepKit';
import { CLUB_PHOTO_CHIP_WORDS, CLUB_PHOTO_WORDS as W, placedPhotoName } from '@/lib/club-photo-words';
import type { ClubPhotoDecision, ClubPhotoGroup, ClubPhotoInbox, ClubPhotoTeam, ClubShelfBand, ClubShelfLine, ClubWithdrawn } from '@/lib/club-photos-club';
import { agoText, day, dayWithYear, groupTitle, photoImg, photosApi, shelfTitle } from './club-photos-client';
import ClubPhotoAnswers from './ClubPhotoAnswers';
import WrittenNoWindow from './WrittenNoWindow';
import { LookAtThese, PhotoWindow, UploadPhotos } from './ClubPhotoWindows';
import css from './ClubPhotos.module.css';

type View = 'look' | 'answers' | 'site';
export type InboxRead = ClubPhotoInbox & { count: number; teams: ClubPhotoTeam[]; records: boolean; club: string };
type ShelfRead = { bands: ClubShelfBand[]; withdrawn: ClubWithdrawn[] };

export default function ClubPhotos({ orgSlug }: { orgSlug: string }) {
  const { reload: reloadBrief } = useClubBrief();
  const [view, setView] = useState<View>('look');
  const [inbox, setInbox] = useState<InboxRead | null>(null);
  const [inboxFailed, setInboxFailed] = useState(false);
  const [shelf, setShelf] = useState<ShelfRead | null>(null);
  const [shelfFailed, setShelfFailed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [look, setLook] = useState<ClubPhotoGroup | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  /** The player a "Record {first}'s written answer" link asked for; Answers opens on them. */
  const [answersFor, setAnswersFor] = useState<{ teamId: string; playerId: string } | null>(null);
  /** The pick's link for a photo from a season that has rolled over (or an archived team): that player's written No. */
  const [writtenNoFor, setWrittenNoFor] = useState<string | null>(null);
  const beginInbox = useLatestRead();
  const beginShelf = useLatestRead();

  const loadInbox = useCallback(async () => {
    const current = beginInbox();
    try {
      const res = await fetch(photosApi(orgSlug), { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json() as InboxRead;
      if (current()) { setInbox(data); setInboxFailed(false); }
    } catch {
      if (current()) setInboxFailed(true);
    }
  }, [orgSlug, beginInbox]);
  const loadShelf = useCallback(async () => {
    const current = beginShelf();
    try {
      const res = await fetch(photosApi(orgSlug, '', { view: 'shelf' }), { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json() as ShelfRead;
      if (current()) { setShelf(data); setShelfFailed(false); }
    } catch {
      if (current()) setShelfFailed(true);
    }
  }, [orgSlug, beginShelf]);

  useEffect(() => { void loadInbox(); }, [loadInbox]);
  useEffect(() => { if (view === 'site') void loadShelf(); }, [view, loadShelf]);

  /** After any change: the inbox, the shelf if it is showing (it reloads on every switch to it), and the sidebar's count. */
  const changed = useCallback((message?: string) => {
    if (message) setToast(message);
    void loadInbox();
    if (view === 'site') void loadShelf();
    reloadBrief();
  }, [loadInbox, loadShelf, reloadBrief, view]);

  const count = inbox?.count ?? 0;
  return (
    <>
      <TabActions>
        <button type="button" className="btn btn-outline" onClick={() => setUploading(true)} disabled={!inbox}>{W.uploadButton}</button>
      </TabActions>
      <div className={css.switchRow}>
        <ViewSwitch<View>
          fill
          label={W.photosTab}
          value={view}
          onChange={v => { setAnswersFor(null); setView(v); }}
          views={[
            { id: 'look', label: W.viewToLook, mark: count > 0 ? <span className={css.viewCount}><WaitingCount n={count} /></span> : undefined },
            { id: 'answers', label: W.viewAnswers },
            { id: 'site', label: W.viewOnSite },
          ]}
        />
      </div>

      {view === 'look' && (inboxFailed && !inbox
        ? <LoadFailed title={W.loadFailed} onRetry={() => void loadInbox()} />
        : inbox ? <ToLookAt inbox={inbox} orgSlug={orgSlug} onLook={setLook} onPhoto={setPhoto} onUpload={() => setUploading(true)} />
        : <LoadingState label={W.photosLoading} />)}
      {view === 'answers' && <ClubPhotoAnswers orgSlug={orgSlug} openOn={answersFor} onChanged={changed} />}
      {view === 'site' && (shelfFailed && !shelf
        ? <LoadFailed title={W.loadFailed} onRetry={() => void loadShelf()} />
        : shelf ? <OnTheSite shelf={shelf} orgSlug={orgSlug} onPhoto={setPhoto} />
        : <LoadingState label={W.photosLoading} />)}

      {look && inbox && (
        <LookAtThese
          orgSlug={orgSlug}
          group={look}
          records={inbox.records}
          onClose={() => setLook(null)}
          onChanged={changed}
          onRecordAnswers={who => { setLook(null); setAnswersFor(who); setView('answers'); }}
          onRecordWrittenNo={placeId => { setLook(null); setWrittenNoFor(placeId); }}
        />
      )}
      {writtenNoFor && (
        <WrittenNoWindow orgSlug={orgSlug} openOnPlace={writtenNoFor} onClose={() => setWrittenNoFor(null)}
          onRecorded={message => { setWrittenNoFor(null); changed(message); }} />
      )}
      {photo && <PhotoWindow orgSlug={orgSlug} photoId={photo} onClose={() => setPhoto(null)} onChanged={changed} />}
      {uploading && inbox && (
        <UploadPhotos orgSlug={orgSlug} teams={inbox.teams} full={inbox.kept >= inbox.limit} limit={inbox.limit}
          onClose={() => setUploading(false)} onChanged={changed} />
      )}
      {toast && <NoticePill message={toast} onDone={() => setToast(null)} />}
    </>
  );
}

/** A thumbnail from the club's own photo route: a plain <img>, never a name in its alt text. */
export function Thumb({ orgSlug, photoId, size = 'row' }: { orgSlug: string; photoId: string; size?: 'row' | 'mini' }) {
  // eslint-disable-next-line @next/next/no-img-element -- a club photo never goes through the image optimizer (it keeps a copy past a No)
  return <img className={size === 'mini' ? css.mini : css.thumb} src={photoImg(orgSlug, photoId)} alt="" loading="lazy" decoding="async" />;
}

function ToLookAt({ inbox, orgSlug, onLook, onPhoto, onUpload }: {
  inbox: InboxRead; orgSlug: string; onLook: (g: ClubPhotoGroup) => void; onPhoto: (id: string) => void; onUpload: () => void;
}) {
  const empty = inbox.kept === 0 && inbox.waiting === 0;
  const nothing = inbox.waiting === 0 && inbox.coachOff.length === 0 && inbox.staffOff.length === 0;
  const decision = (d: ClubPhotoDecision, line: string) => (
    <ClubRow key={`${d.photoId}:${line}`} as="button" onClick={() => onPhoto(d.photoId)} aria-haspopup="dialog" chevron
      mark={<Thumb orgSlug={orgSlug} photoId={d.photoId} />} markWide
      title={placedPhotoName(d.place, d.team)} caption={line} />
  );
  return (
    <div className={css.view}>
      {!empty && <p className={css.lede}>{W.lede}</p>}
      {inbox.notices.map(n => (
        <Callout key={n.requestId} tone="warn" role="status">
          <b>{W.staffNoticeLead(n.place === 'banner' || !n.team ? W.noticeBanner : W.noticeTeamPhoto(n.team))}</b>
          {W.staffNoticeBody(day(n.deadline))}
          <span className={css.calloutSmall}>{W.staffNoticeMistake}</span>
        </Callout>
      ))}
      {inbox.noEmail && <Callout tone="warn">{W.noEmail}</Callout>}
      {inbox.kept >= inbox.limit && (
        <Callout tone="warn"><b>{W.full(inbox.limit)}</b><span className={css.calloutSmall}>{W.fullHint}</span></Callout>
      )}
      {inbox.refused > 0 && <Callout tone="warn">{W.refused(inbox.refused)}</Callout>}

      {empty ? (
        <EmptyCard icon={<Images size={20} aria-hidden />} title={W.emptyTitle}
          action={<button type="button" className="btn btn-outline" onClick={onUpload}>{W.uploadButton}</button>}>
          {W.emptyBody}
        </EmptyCard>
      ) : nothing ? (
        <p className={css.quiet}>{W.nothingWaiting}</p>
      ) : (
        <ClubRowList label={W.viewToLook}>
          {inbox.staffOff.length > 0 && <ClubRowBand count={inbox.staffOff.length}>{W.bandStaffOff}</ClubRowBand>}
          {inbox.staffOff.map(d => decision(d, W.staffOffLine(day(d.on))))}
          {inbox.coachOff.length > 0 && <ClubRowBand count={inbox.coachOff.length}>{W.bandCoachOff}</ClubRowBand>}
          {inbox.coachOff.map(d => decision(d, W.coachOffLine(d.who ?? 'a coach', day(d.on))))}
          {inbox.bands.flatMap(b => [
            <ClubRowBand key={`band:${b.teamId ?? 'none'}`} count={b.count}>{b.team ?? W.bandNoTeam}</ClubRowBand>,
            ...b.groups.map(g => (
              <ClubRow key={g.key} as="button" onClick={() => onLook(g)} aria-haspopup="dialog" chevron
                mark={<span className={css.minis}>{g.photos.slice(0, 3).map(p => <Thumb key={p.id} orgSlug={orgSlug} photoId={p.id} size="mini" />)}</span>}
                markWide
                title={groupTitle(g)}
                caption={(
                  <>
                    <span className={css.sentBy}>{W.groupSent(g.sender, agoText(g.firstSentAt))}</span>
                    <span className={css.sentPhone}>{W.groupSent(null, agoText(g.firstSentAt))}</span>
                    {g.noAnswer > 0 && <span className={css.warnLine}>{W.groupNoAnswer(g.noAnswer)}</span>}
                  </>
                )} />
            )),
          ])}
        </ClubRowList>
      )}
      {!empty && inbox.kept < inbox.limit && <p className={css.hint}>{W.keptCount(inbox.kept, inbox.limit)}</p>}
    </div>
  );
}

function shelfLineText(line: ClubShelfLine): string {
  switch (line.kind) {
    case 'on_site': return line.place === 'banner' ? W.bannerSince(day(line.since)) : W.onTeamPageSince(day(line.since));
    case 'held': return W.heldRowLine;
    case 'held_answer': return W.heldAnswerLine(line.name, dayWithYear(line.clears));
    case 'held_coach': return W.heldCoachLine(line.who ?? 'a coach', dayWithYear(line.clears));
    case 'held_staff': return W.heldStaffLine(dayWithYear(line.clears));
    case 'kept': return W.keptLine(dayWithYear(line.clears));
    case 'passed': return W.passedLine(dayWithYear(line.clears));
  }
}

const CHIP_TONE = { on_site: 'good', held: 'warn', kept: 'neutral', passed: 'neutral' } as const;

function OnTheSite({ shelf, orgSlug, onPhoto }: { shelf: ShelfRead; orgSlug: string; onPhoto: (id: string) => void }) {
  if (shelf.bands.length === 0) return <div className={css.view}><p className={css.quiet}>{W.onSiteEmpty}</p></div>;
  return (
    <div className={css.view}>
      {shelf.withdrawn.map(w => (
        <Callout key={w.answerId} tone="warn" role="status">
          <b>{W.withdrawn(w.name, day(w.on))}</b>{W.withdrawnBody(w.count, w.first)}
          <span className={css.calloutSmall}>{W.withdrawnSmall}</span>
        </Callout>
      ))}
      <ClubRowList label={W.viewOnSite}>
        {shelf.bands.flatMap(b => [
          <ClubRowBand key={`band:${b.teamId ?? 'none'}`} count={b.rows.length}>{b.team ?? W.bandNoTeam}</ClubRowBand>,
          ...b.rows.map(r => (
            <ClubRow key={r.id} as="button" onClick={() => onPhoto(r.id)} aria-haspopup="dialog" chevron
              mark={<Thumb orgSlug={orgSlug} photoId={r.id} />} markWide
              title={shelfTitle(r)} caption={shelfLineText(r.line)}
              trail={<RepChip tone={CHIP_TONE[r.chip]}>{CLUB_PHOTO_CHIP_WORDS[r.chip]}</RepChip>} />
          )),
        ])}
      </ClubRowList>
      <p className={css.hint}>{W.rowHintOnSite}</p>
    </div>
  );
}
