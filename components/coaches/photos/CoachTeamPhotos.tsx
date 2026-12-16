'use client';
import { useCallback, useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import CoachPageHeader from '@/components/coaches/CoachPageHeader';
import CoachPageSection from '@/components/coaches/CoachPageSection';
import CoachChip from '@/components/coaches/kit/CoachChip';
import CoachEmptyState from '@/components/coaches/CoachEmptyState';
import CoachLoadError from '@/components/coaches/CoachLoadError';
import PageNotice, { useNotice } from '@/components/shared/PageNotice';
import { CoachRow, CoachRowList } from '@/components/coaches/CoachRowList';
import QuestionShell, { QuestionCancel } from '@/components/coaches/QuestionShell';
import {
  COACH_PHOTO_CHIP_TONE, COACH_PHOTO_CHIP_WORDS, COACH_PHOTO_WORDS as W, PHOTO_NO_GAME, photoEventDate, sentAgo, type CoachPhotoChip,
} from '@/lib/club-photo-words';
import type { CoachPhoto as Photo, CoachPhotoGroup as Group } from '@/lib/club-photos-coach';
import { daysBetweenDateStrings, formatStoredDate, orgDayKey, tournamentToday } from '@/lib/timezone';
import { useCoachPhotoSend } from './CoachPhotoSend';
import { forgetTeamPhotoShelf } from './useTeamPhotoShelf';
import coach from '@/app/[orgSlug]/coaches/coaches.module.css';
import css from './CoachPhotos.module.css';

/**
 * THE TEAM'S PHOTOS PAGE (Club Website Stage 3, Session 3D; drawing tab 5, tab 9's take-off, tab 10's empty state). What
 * became of everything filed under the team this season, a row per game, tournament or send day, newest first. The coach's
 * own "Send photos to the club" switch (W2) decides seeing as well as sending (owner 2026-11-28): without it the page says so
 * and shows no photo. A group opens to each
 * photo; a photo on the site has "Take it off the site" (D1: protective and one-way). The chips are the server's, and
 * "Held" is one word for every reason (a coach never learns why).
 */

type ListState = { open: false } | { open: true; club: string; canSend: false } | { open: true; club: string; canSend: true; onSite: number; groups: Group[] };

const day = (iso: string | null) => formatStoredDate(iso, { withYear: false });

function ago(iso: string): string {
  return sentAgo(daysBetweenDateStrings(orgDayKey(iso), tournamentToday()), day(iso));
}

/** "Whitecliff game, Wed, Nov 25" · "Fall Classic, Nov 14–15" · "No game, Nov 26" (the stored label is already name-free). */
function photoGroupTitle(g: Pick<Group, 'kind' | 'label' | 'on' | 'endOn'>): string {
  const date = photoEventDate(g.kind, g.on, g.endOn);
  const label = g.label || PHOTO_NO_GAME;
  return date && date !== '—' ? `${label}, ${date}` : label;
}

function photoLine(p: Photo): string {
  switch (p.chip) {
    case 'awaiting': return W.lineSent(ago(p.sentAt));
    case 'kept': return W.lineKept(formatStoredDate(p.clearAfter));
    case 'on_site': return p.place === 'banner' ? W.lineOnBanner : p.place === 'news' ? W.lineInPost
      : p.inPost ? W.lineOnTeamPageAndPost : W.lineOnTeamPage;
    case 'held': return W.lineHeld;
    case 'taken_off': return W.lineTakenOff(p.takenOffBy ?? W.someone);
    case 'passed': return W.linePassed(day(p.decidedAt));
    case 'removed': return W.lineRemoved(day(p.decidedAt));
  }
}

/** A group's one line and chip: a single photo speaks for itself; a group all in one state says it once. */
function groupSummary(g: Pick<Group, 'photos' | 'lastSentAt'>): { chip: CoachPhotoChip | null; line: string } {
  const n = g.photos.length;
  if (n === 1) return { chip: g.photos[0].chip, line: photoLine(g.photos[0]) };
  const chips = new Set(g.photos.map(p => p.chip));
  if (chips.size > 1) return { chip: null, line: W.groupOpen(n) };
  const chip = g.photos[0].chip;
  if (chip === 'awaiting') return { chip, line: W.groupSent(n, ago(g.lastSentAt)) };
  if (chip === 'passed') {
    const latest = g.photos.map(p => p.decidedAt ?? '').sort().at(-1) ?? null;
    return { chip, line: W.groupPassed(n, day(latest)) };
  }
  return { chip, line: W.groupOpen(n) };
}

function Chip({ chip }: { chip: CoachPhotoChip }) {
  return <CoachChip tone={COACH_PHOTO_CHIP_TONE[chip]}>{COACH_PHOTO_CHIP_WORDS[chip]}</CoachChip>;
}

export default function CoachTeamPhotos({ orgSlug, teamId, teamName, teamBase }: {
  orgSlug: string; teamId: string; teamName: string; teamBase: string;
}) {
  const base = `/api/coaches/${orgSlug}/teams/${teamId}/photos`;
  const [state, setState] = useState<ListState | null>(null);
  const [failed, setFailed] = useState(false);
  const [groupKey, setGroupKey] = useState<string | null>(null);
  const [photoId, setPhotoId] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useNotice();

  /** `quiet`: a refresh after a send or a take-off. If it fails, the page keeps what it shows (and a send window that is
   *  still open stays open) rather than turning into the load error on the same weak signal. */
  const load = useCallback(async (quiet = false) => {
    try {
      const res = await fetch(`${base}?list=1`);
      if (!res.ok) throw new Error(String(res.status));
      setState(await res.json() as ListState);
      setFailed(false);
    } catch {
      if (!quiet) setFailed(true);
    }
  }, [base]);
  useEffect(() => { void load(); }, [load]);

  const club = state?.open ? state.club : '';
  const sender = useCoachPhotoSend({ orgSlug, teamId, teamName, club, onSent: () => { void load(true); } });

  // The send button's home, once something has been sent: the header on a computer, a full-width block under it on a phone
  // (the tournament record's pattern). With nothing sent, the empty card holds the only one.
  const hasSent = !!state?.open && state.canSend && state.groups.length > 0;

  // No help door yet: the coach's article ("Sending photos to your club") is Session 3F's.
  const header = (
    <CoachPageHeader
      icon={ImageIcon}
      title={W.pageTitle}
      backTo={{ href: teamBase, label: 'Overview' }}
      actions={hasSent ? <button type="button" className={coach.btnPrimary} onClick={sender.pick}>{W.sendButton}</button> : undefined}
      actionsPhoneHidden
    />
  );

  if (failed) return <div className={coach.page}>{header}<CoachLoadError message={W.loadFailed} onRetry={() => { setFailed(false); setState(null); void load(); }} /></div>;
  if (!state) return <div className={coach.loadingState}>Loading photos…</div>;
  if (!state.open) return <div className={coach.page}>{header}<p className={coach.detailPlaceholder}>{W.closed}</p></div>;
  // The switch decides seeing as well as sending (owner 2026-11-28): without it, none of the team's photos.
  if (!state.canSend) return <div className={coach.page}>{header}<p className={coach.detailPlaceholder}>{W.sendingOff}</p></div>;

  const group = state.groups.find(g => g.key === groupKey) ?? null;
  const photo = group?.photos.find(p => p.id === photoId) ?? null;

  async function takeOff() {
    if (!photo || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`${base}/${photo.id}/take-off`, { method: 'POST' });
      setAsking(false);
      // A 404: already off (a teammate, or the club, got there first). Either way the list is read again.
      // Already off is the outcome the coach wanted, so it reads as done; only a failure stays until read.
      setNote(res.ok || res.status === 404
        ? { tone: 'good', text: res.ok ? W.takenOffToast : W.takeOffGone }
        : { tone: 'bad', text: W.takeOffFailed });
      forgetTeamPhotoShelf(orgSlug, teamId);
      await load(true);
    } catch {
      setAsking(false);
      setNote({ tone: 'bad', text: W.takeOffFailed });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={coach.page}>
      {header}
      {hasSent && (
        <div className={css.sendBlock}>
          <button type="button" className={`${coach.btnPrimary} ${css.sendButton}`} onClick={sender.pick}>{W.sendButton}</button>
          <p className={coach.formHint}>{W.sendHint(club)}</p>
        </div>
      )}
      {note && <PageNotice notice={note} />}

      {!hasSent ? (
        <CoachEmptyState
          icon={<ImageIcon size={20} aria-hidden />}
          headline={W.emptyHeadline}
          description={W.emptyBody(club)}
          primaryAction={{ label: W.sendButton, onClick: sender.pick }}
        />
      ) : (
        <>
          <CoachPageSection title={W.sentLabel}>
            <CoachRowList label={W.sentLabel}>
              {state.groups.map(g => {
                const summary = groupSummary(g);
                return (
                  <CoachRow
                    key={g.key}
                    as="button"
                    aria-haspopup="dialog"
                    onClick={() => { setGroupKey(g.key); setPhotoId(g.photos.length === 1 ? g.photos[0].id : null); setNote(null); }}
                    title={photoGroupTitle(g)}
                    caption={summary.line}
                    trail={summary.chip ? <Chip chip={summary.chip} /> : undefined}
                    door="chevron"
                  />
                );
              })}
            </CoachRowList>
          </CoachPageSection>
          {/* UNDER the card, never inside it: the list runs flush to the section card's bottom edge,
              so anything after it in there is pulled up over the last row. */}
          <p className={coach.formHint}>{W.clearFoot}</p>
        </>
      )}

      <QuestionShell
        open={!!group}
        onClose={() => { setGroupKey(null); setPhotoId(null); }}
        onBack={photo && group && group.photos.length > 1 ? () => setPhotoId(null) : undefined}
        backLabel={group ? photoGroupTitle(group) : undefined}
        levelKey={photo ? `photo:${photo.id}` : `group:${groupKey}`}
        ariaLabel={group ? photoGroupTitle(group) : W.pageTitle}
        eyebrow={teamName}
        title={group ? photoGroupTitle(group) : ''}
      >
        {photo ? (
          <div>
            {photo.hasFile
              /* eslint-disable-next-line @next/next/no-img-element */
              ? <img className={css.photoBig} src={`${base}/${photo.id}`} alt="Photo" />
              : <div className={css.tileBlank} aria-hidden />}
            <div className={css.photoFacts}>
              <p><Chip chip={photo.chip} /></p>
              <p className={coach.formHint}>
                {photo.chip === 'on_site' && photo.place === 'team_page' && photo.placedAt
                  ? W.onTeamPageSince(teamName, day(photo.placedAt))
                  : photoLine(photo)}
              </p>
              {photo.chip === 'on_site' && photo.place === 'team_page' && photo.inPost && <p className={coach.formHint}>{W.lineInPost}</p>}
            </div>
            {photo.chip === 'on_site' && (photo.place === 'team_page' || photo.place === 'news') && (
              <button type="button" className={`${coach.btnSecondary} ${css.takeOff}`} onClick={() => setAsking(true)}>{W.takeOff}</button>
            )}
          </div>
        ) : group ? (
          <ul className={css.groupGrid}>
            {group.photos.map(p => (
              <li key={p.id}>
                <button type="button" className={css.groupTile} onClick={() => setPhotoId(p.id)}>
                  {p.hasFile
                    /* eslint-disable-next-line @next/next/no-img-element */
                    ? <img src={`${base}/${p.id}?size=preview`} alt="Photo" loading="lazy" decoding="async" />
                    : <span className={css.tileBlank} aria-hidden />}
                  <Chip chip={p.chip} />
                  <span className={css.tileLine}>{photoLine(p)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </QuestionShell>

      <QuestionShell
        kind="question"
        open={asking}
        onClose={() => { if (!busy) setAsking(false); }}
        busy={busy}
        ariaLabel={W.takeOffTitle}
        title={W.takeOffTitle}
        footer={(
          <>
            <QuestionCancel className={coach.btnSecondary}>{W.cancel}</QuestionCancel>
            <button type="button" className={coach.btnDanger} onClick={() => { void takeOff(); }} disabled={busy}>{W.takeOffConfirm}</button>
          </>
        )}
      >
        <p>{W.takeOffBody(club, { page: photo?.place === 'team_page', post: photo?.place === 'news' || !!photo?.inPost })}</p>
      </QuestionShell>

      {sender.element}
    </div>
  );
}
