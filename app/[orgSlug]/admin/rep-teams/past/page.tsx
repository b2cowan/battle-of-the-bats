'use client';
/** Rep teams › Past seasons: every team's closed seasons, one framed table per team (owner 2026-12-25). */
import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Archive } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import { moneyFetch } from '@/lib/money-fetch';
import { PAST_SEASON_WORDS as W } from '@/lib/past-season-words';
import type { RepPastProgramYear } from '@/lib/types';
import { ageOrDivision } from '@/lib/team-order';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import { EmptyCard, LoadFailed, PageLoading, repKit, useDeferredLoad, useLatestRead } from '@/components/admin/kit/club/RepKit';
import PastSeasons, { type AgeGroups } from '@/components/admin/kit/club/PastSeasons';
import css from '@/components/admin/kit/club/PastSeasons.module.css';

function groupByTeam(years: RepPastProgramYear[]): Map<string, RepPastProgramYear[]> {
  const map = new Map<string, RepPastProgramYear[]>();
  for (const y of years) map.set(y.teamId, [...(map.get(y.teamId) ?? []), y]);
  return map;
}

export default function PastProgramYearsPage() {
  const { currentOrg } = useOrg();
  // dot-join-ok: the browser tab names the tab, then its place (a title, not a list of facts)
  usePageTitle('Past seasons · Rep teams');
  const slug = currentOrg?.slug ?? '';
  const base = `/${slug}/admin/rep-teams`;
  // Team Structure Stage 1: once the club has checked its age list the server reads each season's OWN age group (the
  // team's current one would be wrong for an old year); until then a team's typed division shows as it always did.
  const [data, setData] = useState<{ years: RepPastProgramYear[]; ageGroups: AgeGroups } | null>(null);
  const [failed, setFailed] = useState(false);
  const beginRead = useLatestRead();

  const load = useCallback(async () => {
    const newest = beginRead();
    const r = await moneyFetch<{ years?: RepPastProgramYear[]; ageGroupsChecked?: boolean; ageGroups?: Record<string, string | null> }>(
      `/api/admin/rep-teams/past?orgSlug=${encodeURIComponent(slug)}`).catch(() => null);
    if (!newest()) return;
    if (r?.ok && r.data.years) setData({ years: r.data.years, ageGroups: r.data.ageGroupsChecked ? r.data.ageGroups ?? {} : null });
    else setFailed(true);
  }, [beginRead, slug]);
  useDeferredLoad(!!slug, load);

  // ⚖ No title of its own: Rep teams' frame names the place and lights this tab (Club Tier Stage 13i, A2).
  if (!data) return failed ? <LoadFailed title={W.loadFailed} onRetry={() => { setFailed(false); void load(); }} /> : <PageLoading label={W.loading} />;
  if (data.years.length === 0) return <EmptyCard icon={<Archive size={28} aria-hidden />} title={W.noneTitle}>{W.none}</EmptyCard>;

  return (
    <div className={repKit.page}>
      {[...groupByTeam(data.years).entries()].map(([teamId, years]) => {
        const first = years[0];
        // The one decision (Team Structure Stage 3b, ruling an): before the club checks, the team's Division beside its
        // name; once checked, each season's own age group on its row (read from that season's birth years, below).
        const shown = ageOrDivision(!!data.ageGroups, undefined, first.teamDivision);
        return (
          <section key={teamId} className={css.team} aria-label={first.teamName}>
            <div className={css.teamHead}>
              {first.teamColor && <span className={css.teamDot} style={{ background: first.teamColor }} aria-hidden />}
              <h2>{first.teamName}</h2>
              {shown.kind === 'division' && <span className={css.teamDivision}>{shown.text}</span>}
              <Link href={`${base}/teams/${teamId}/history`} className={ck.link} aria-label={`${W.fullHistory}, ${first.teamName}`}>{W.fullHistory}</Link>
            </div>
            <PastSeasons teamName={first.teamName} years={years} ageGroups={data.ageGroups} hrefOf={id => `${base}/teams/${teamId}/history/${id}`} />
          </section>
        );
      })}
    </div>
  );
}
