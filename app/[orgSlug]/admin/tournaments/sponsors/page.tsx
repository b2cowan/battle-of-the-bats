'use client';

/**
 * A tournament-only organization's Sponsors page (Public tournament pages Part 3, ruling 2; the drawing's tab 7): the club's
 * Sponsors list and window, where "Shows on" offers only its tournaments. No deals, packages or invoices (display only, as
 * ruled 2026-11-10). The gate is the layout's.
 */
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { repKit } from '@/components/admin/kit/club/RepKit';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import { SponsorsList } from '@/components/admin/kit/club/sponsorships/SponsorsScreen';
import { useSponsorList } from '@/components/admin/kit/club/sponsorships/api';
import { TOURNAMENT_SPONSORS_WORDS as W } from '@/lib/tournament-sponsors-words';
import { TOURNAMENT_SPONSORS_TITLE } from '@/lib/admin-kit-nav';

export default function TournamentSponsorsPage() {
  const list = useSponsorList();
  return (
    <div className={repKit.page}>
      <AdminPageHeader title={TOURNAMENT_SPONSORS_TITLE} inlineActions />
      <p className={ck.hint}>{W.pageLine}</p>
      <SponsorsList {...list} tournamentsOnly />
    </div>
  );
}
