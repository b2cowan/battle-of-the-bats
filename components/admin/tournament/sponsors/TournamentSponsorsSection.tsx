'use client';
/**
 * THE TOURNAMENT'S SPONSORS SECTION — the Public site page's last section (Public tournament pages Part 2; drawing tab 3,
 * case "Club tournament", and its "No club", "Free plan" and "No sponsors yet" cases; tab 4 on a phone). This tournament's
 * part of the organization's one sponsor list, in the strip's order: the Sponsors tab's rows (a logo thumbnail, the name,
 * its last day here, the Deal chip), "+ Add a sponsor", and a foot line saying where the list is kept, with its door for
 * someone who opens Sponsorships. A free event holds one shipped lock line instead (ruling 4).
 */
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Plus } from 'lucide-react';
import { ClubRow, ClubRowList, ClubSection } from '@/components/admin/kit/club/RepKit';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import css from '@/components/admin/kit/club/sponsorships/Sponsorships.module.css';
import SponsorThumb from '@/components/admin/kit/club/sponsorships/SponsorThumb';
import PlanLockLine from '@/components/admin/tournament/PlanLockLine';
import LoadingState from '@/components/shared/LoadingState';
import { useSponsorshipsLink, useTournamentSponsorsLink } from '@/components/admin/kit/useAdminKitNav';
import { moneyFetch, refusalText } from '@/lib/money-fetch';
import { SPONSORSHIPS_WORDS as SW } from '@/lib/club-sponsorships-words';
import { TOURNAMENT_SPONSORS_WORDS as W } from '@/lib/tournament-sponsors-words';
import { TOURNAMENT_STRIP_MAX } from '@/lib/club-sponsorships';
import { rowCaption, type TournamentSponsorsRead } from '@/lib/tournament-sponsors';
import TournamentSponsorWindow from './TournamentSponsorWindow';

export default function TournamentSponsorsSection({ orgSlug, tournamentId, advanced, lockHref }: {
  orgSlug: string;
  tournamentId: string;
  /** The organization's plan carries the branding gate (Tournament Plus and up): else the section is one lock line. */
  advanced: boolean;
  lockHref: string;
}) {
  const sponsorships = useSponsorshipsLink();
  const sponsorsPage = useTournamentSponsorsLink();
  const api = useCallback((path = '') =>
    `/api/admin/tournaments/${encodeURIComponent(tournamentId)}/sponsors${path}?orgSlug=${encodeURIComponent(orgSlug)}`, [orgSlug, tournamentId]);
  const [data, setData] = useState<TournamentSponsorsRead | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | 'new' | null>(null);

  const reload = useCallback(async () => {
    if (!advanced) return;
    const r = await moneyFetch<TournamentSponsorsRead>(api());
    if (!r.ok) { setError(refusalText(r.data, SW.say.failed)); return; }
    setError(null);
    setData(r.data);
  }, [advanced, api]);
  // The page keys this section by tournament, so a switch mounts a fresh one and a late read of the last event lands nowhere.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- a tournament reads its own sponsors (the page's own pattern)
  useEffect(() => { void reload(); }, [reload]);

  if (!advanced) {
    return (
      <ClubSection id="sponsors" title={W.title}>
        <PlanLockLine href={lockHref}>{W.lock}</PlanLockLine>
      </ClubSection>
    );
  }
  if (error && !data) return <ClubSection id="sponsors" title={W.title}><p className={css.error} role="alert">{error}</p></ClubSection>;
  if (!data) return <ClubSection id="sponsors" title={W.title}><LoadingState label={SW.loading} /></ClubSection>;

  const { tournament, rows, tournamentOnly } = data;
  const canAdd = !tournament.finished;
  const add = canAdd ? (
    <button type="button" className={`btn btn-lime ${ck.iconOnlyPhone}`} onClick={() => setOpen('new')} aria-label={W.add}>
      <Plus size={14} aria-hidden /><span className={ck.btnWord}>{W.add}</span>
    </button>
  ) : undefined;
  const sponsorshipsHref = !tournamentOnly && sponsorships ? sponsorships.href : null;
  // The door to where the list is kept, only for someone it opens to (a door to nowhere is a bug): Sponsorships' Sponsors tab
  // in a club; a tournament-only organization's own Sponsors page (Part 3).
  const doorTo = sponsorshipsHref ? { href: `${sponsorshipsHref}/sponsors`, label: W.keptClubDoor }
    : tournamentOnly && sponsorsPage ? { href: sponsorsPage.href, label: sponsorsPage.label }
    : null;
  const door = doorTo
    ? <Link className={`${ck.link} ${css.noteDoor}`} href={doorTo.href}>{doorTo.label}<ChevronRight size={14} aria-hidden /></Link>
    : null;
  const openRow = open && open !== 'new' ? rows.find(r => r.id === open) ?? null : null;

  return (
    <>
      <ClubSection id="sponsors" title={W.title} actions={add} list>
        <p className={css.sectionNote}>{rows.length ? W.line : W.lineEmpty}</p>
        {tournament.finished && <p className={css.sectionNote}>{W.finished}</p>}
        {rows.length === 0 ? (
          <ClubRowList inset label={W.title}>
            <ClubRow title={<span className={ck.hint}>{W.empty}</span>} />
          </ClubRowList>
        ) : (
          <ClubRowList inset label={W.title}>
            {rows.map(r => (
              <ClubRow key={r.id} as="button" aria-haspopup="dialog" onClick={() => setOpen(r.id)} chevron muted={!r.showing}
                mark={<SponsorThumb logoUrl={r.logoUrl} />} markWide title={r.name} caption={rowCaption(r)}
                trail={!r.showing ? <span className={ck.chip}>{SW.sponsors.endedChip}</span>
                  : r.deal ? <span className={`${ck.chip} ${css.dealChip}`}>{SW.sponsors.dealChip}</span> : undefined} />
            ))}
          </ClubRowList>
        )}
        {data.showingCount > TOURNAMENT_STRIP_MAX && <p className={css.sectionNote}>{W.overFull(data.showingCount)}</p>}
        <p className={css.sectionNote}>{tournamentOnly ? W.keptSolo : W.keptClub}{door && <> {door}</>}</p>
      </ClubSection>
      {open && (open === 'new' || openRow) && (
        <TournamentSponsorWindow key={open} api={api} tournamentName={tournament.name} tournamentOnly={tournamentOnly}
          row={openRow} businesses={data.businesses} sponsorshipsHref={sponsorshipsHref}
          onChanged={() => void reload()} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
