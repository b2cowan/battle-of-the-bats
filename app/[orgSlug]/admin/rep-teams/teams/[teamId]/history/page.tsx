'use client';
/** A rep team's History: its closed seasons, the same table as Past seasons with the record and tryouts beside (Club seats 5B). */
import { useCallback, useState, use } from 'react';
import { Archive } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { moneyFetch } from '@/lib/money-fetch';
import { PAST_SEASON_WORDS as W } from '@/lib/past-season-words';
import type { RepTeam, RepTeamHistoryYear } from '@/lib/types';
import { TabPageHeader } from '@/components/admin/kit/club/PlaceFrame';
import { useHandNamedPlace } from '@/components/admin/AdminBarPlace';
import { EmptyCard, LoadFailed, PageLoading, repKit, useDeferredLoad, useLatestRead } from '@/components/admin/kit/club/RepKit';
import PastSeasons, { type AgeGroups } from '@/components/admin/kit/club/PastSeasons';

export default function TeamHistoryPage({
  params: paramsPromise,
}: {
  params: Promise<{ orgSlug: string; teamId: string }>;
}) {
  const { teamId } = use(paramsPromise);
  const { currentOrg } = useOrg();
  const slug = currentOrg?.slug ?? '';
  const base = `/${slug}/admin/rep-teams`;
  const [data, setData] = useState<{ team: RepTeam; years: RepTeamHistoryYear[]; ageGroups: AgeGroups } | null>(null);
  const [failed, setFailed] = useState(false);
  const beginRead = useLatestRead();

  const load = useCallback(async () => {
    const newest = beginRead();
    const r = await moneyFetch<{ team?: RepTeam; history?: RepTeamHistoryYear[]; ageGroupsChecked?: boolean; ageGroups?: Record<string, string | null> }>(
      `/api/admin/rep-teams/teams/${encodeURIComponent(teamId)}/history?orgSlug=${encodeURIComponent(slug)}`).catch(() => null);
    if (!newest()) return;
    if (r?.ok && r.data.team && r.data.history) {
      setData({ team: r.data.team, years: r.data.history, ageGroups: r.data.ageGroupsChecked ? r.data.ageGroups ?? {} : null });
    } else setFailed(true);
  }, [beginRead, slug, teamId]);
  useDeferredLoad(!!slug, load);

  // ⚖ Admin header Phase 3 (A8): the header names the page, "← {team} │ History"; on a phone (the arrow alone) the team
  // rides the small line. The address said "← Team" until the team arrives.
  useHandNamedPlace(data ? {
    title: 'History', back: { href: `${base}/teams/${teamId}`, label: data.team.name }, facts: [data.team.name],
  } : null);

  if (!data) return failed ? <LoadFailed title={W.historyFailed} onRetry={() => { setFailed(false); void load(); }} /> : <PageLoading label={W.historyLoading} />;

  return (
    <div className={repKit.page}>
      {/* Only where the header keeps the club's name (Phase 3: it names this page otherwise). */}
      <TabPageHeader
        crumbs={[{ href: base, label: 'Rep teams' }, { label: currentOrg?.name ?? '' }]}
        title="History"
        backTo={{ href: `${base}/teams/${teamId}`, label: data.team.name }}
      />
      {data.years.length === 0
        ? <EmptyCard icon={<Archive size={28} aria-hidden />} title={W.noneTitle}>{W.none}</EmptyCard>
        : <PastSeasons withRecord teamName={data.team.name} years={data.years} ageGroups={data.ageGroups} hrefOf={id => `${base}/teams/${teamId}/history/${id}`} />}
    </div>
  );
}
