'use client';

import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import CoachPageHeader from '@/components/coaches/CoachPageHeader';
import { CoachRow } from '@/components/coaches/CoachRowList';
import type { HelpRequest } from '@/components/help/help-drawer-context';
import { shareLink } from '@/lib/share-card';
import { publicHref, useClubPublicOrigin } from '@/lib/use-club-public-origin';
import { COACH_PHOTO_WORDS as PHOTO_WORDS } from '@/lib/club-photo-words';
import { useTeamPhotoShelf } from '@/components/coaches/photos/useTeamPhotoShelf';
import { useCoachPhotoSend } from '@/components/coaches/photos/CoachPhotoSend';
import coach from '@/app/[orgSlug]/coaches/coaches.module.css';
import photoCss from '@/components/coaches/photos/CoachPhotos.module.css';

/**
 * The client halves of the coach's tournament page (Club Tier Stage 7d, drawing 7) — the record
 * itself is a server component shared by both portals, so the two pieces that need the browser
 * live here.
 */

/**
 * The paid portal's title for one tournament: the ONE page header (CoachPageHeader), titled by the
 * TOURNAMENT (R4), with the back door to the list; its "?" is published to the masthead (the one help
 * door, T3). No action: the Fan view is navigation, so it sits in the chip row under the title. The free portal does not render this — its shell's sticky
 * header names the tournament with the team under it (Ask 12).
 */
export function CoachTournamentRecordHeader({
  title,
  backHref,
  help,
  photos,
}: {
  title: string;
  backHref?: string;
  help: HelpRequest;
  /**
   * "Send photos" (Club Website Stage 3, Session 3D; tab 5): passed by the page only for a coach who may send
   * (`canSendPhotos`, decided on the server), so its photos file under this tournament; drawn only where the club's photo
   * shelf is open (read only then). It opens straight into the phone's photos. Plain, never lime: the page's work is the
   * tournament, not the photos.
   */
  photos?: { orgSlug: string; teamId: string; teamName: string; registrationId: string };
}) {
  const shelf = useTeamPhotoShelf(photos?.orgSlug ?? '', photos?.teamId);
  const send = useCoachPhotoSend({
    orgSlug: photos?.orgSlug ?? '', teamId: photos?.teamId ?? '', teamName: photos?.teamName ?? '',
    club: shelf?.club ?? '', opened: { trip: photos?.registrationId },
  });
  const canSendPhotos = !!photos && !!shelf?.open;
  return (
    <>
      <CoachPageHeader
        title={title}
        backTo={backHref ? { href: backHref, label: 'Tournaments' } : undefined}
        help={help}
        helpLabel="Tournaments"
        actions={canSendPhotos ? <button type="button" className={coach.btnSecondary} onClick={send.pick}>{PHOTO_WORDS.tripButton}</button> : undefined}
        actionsPhoneHidden
      />
      {canSendPhotos && (
        <div className={photoCss.tripPhone}>
          <button type="button" className={coach.btnSecondary} onClick={send.pick}>{PHOTO_WORDS.tripButtonPhone}</button>
          <p className={coach.formHint}>{PHOTO_WORDS.tripHintPhone}</p>
        </div>
      )}
      {canSendPhotos && send.element}
    </>
  );
}

/** "Share this tournament" as a row in From the organizer — the native share sheet, else a copied link. */
export function CoachShareRow({ url, title, text }: { url: string; title: string; text: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'shared' | 'copied'>('idle');
  // `url` is the tournament's public page, `/{club}/{tournament}`: handed out at the club's own web address when it has one
  // (Club Tier 4e), else at the address the coach is on.
  const club = url.split('/')[1] ?? '';
  const origin = useClubPublicOrigin(club);
  async function share() {
    if (state === 'busy') return;
    setState('busy');
    const result = await shareLink(publicHref(origin, club, url.slice(club.length + 1)), title, text);
    setState(result === 'idle' ? 'idle' : result);
    if (result !== 'idle') window.setTimeout(() => setState('idle'), 2200);
  }
  return (
    <CoachRow
      as="button"
      onClick={() => { void share(); }}
      disabled={state === 'busy'}
      mark={state === 'copied' || state === 'shared' ? <Check size={15} /> : <Share2 size={15} />}
      title={state === 'copied' ? 'Link copied' : state === 'shared' ? 'Shared' : 'Share this tournament'}
      titleWeight="plain"
      door="chevron"
    />
  );
}
