import { Megaphone, Star } from 'lucide-react';
import type { Announcement, Division } from '@/lib/types';
import DivisionFilterBar from '@/components/DivisionFilterBar';
import PublicTournamentState from '@/components/public/PublicTournamentState';
import PublicPage from '@/components/public/PublicPage';
import PublicSectionHead from '@/components/public/PublicSectionHead';
import parts from '@/components/public/PublicParts.module.css';
import { orgLinks } from '@/lib/org-links';
import { ORG_TIME_ZONE } from '@/lib/timezone';
import { longWeekdayDay } from '@/lib/public-date-words';
import styles from '@/app/[orgSlug]/news/news.module.css';

type NewsContentProps = {
  orgSlug: string;
  tournamentSlug: string;
  pageEnabled: boolean;
  announcements: Announcement[];
  divisions: Division[];
  /** Visitor's saved division preference (cookie). Null in the admin preview. */
  prefName: string | null;
  /** `?view=all` escape hatch from the division filter. */
  view?: string;
  contactEmail: string | null;
  /** The tournament is over: an empty page says so instead of promising posts. */
  finished?: boolean;
  /** The club's zone (`orgTimeZone(org)`): the day an announcement is read in. Omitted = Toronto. */
  timeZone?: string;
};

function AnnouncementCard({
  ann, pinned, timeZone,
}: {
  ann: Announcement;
  pinned: boolean;
  timeZone: string;
}) {
  return (
    <div className={`card ${styles.annCard} ${pinned ? styles.pinnedCard : ''}`}>
      <div className={styles.annHeader}>
        <div className={styles.annMeta}>
          {pinned && (
            <span className="badge badge-primary">
              <Star size={9} fill="currentColor" />&nbsp;Pinned
            </span>
          )}
          <span className={styles.annDate}>{longWeekdayDay(ann.date, timeZone)}</span>
        </div>
      </div>

      <h2 className={styles.annTitle}>{ann.title}</h2>
      <p className={styles.annBody}>{ann.body}</p>
    </div>
  );
}

/**
 * Shared News & Announcements renderer used by BOTH the live public route
 * (app/[orgSlug]/[tournamentSlug]/news) and the admin tournament preview, so the
 * two render identically. Pure/presentational — callers fetch the data.
 */
export default async function NewsContent({
  orgSlug,
  tournamentSlug,
  pageEnabled,
  announcements: allAnnouncements,
  divisions,
  prefName,
  view,
  contactEmail,
  finished = false,
  timeZone = ORG_TIME_ZONE,
}: NewsContentProps) {
  const href = await orgLinks(orgSlug);
  if (!pageEnabled) {
    return (
      <PublicPage>
        <PublicTournamentState
          icon={<Megaphone size={40} />}
          eyebrow="News"
          title="News unavailable"
          description="The organizer has hidden public announcements for this tournament."
          contactEmail={contactEmail}
        />
      </PublicPage>
    );
  }

  const preferredGroup = prefName ? divisions.find(g => g.name === prefName) : null;
  const hasTaggedContent = allAnnouncements.some(a => a.divisionIds?.length);
  const isFiltering = !!preferredGroup && view !== 'all' && hasTaggedContent;

  const announcements = isFiltering
    ? allAnnouncements.filter(a => !a.divisionIds?.length || a.divisionIds.includes(preferredGroup!.id))
    : allAnnouncements;

  const pinned = announcements.filter(a => a.pinned);
  const regular = announcements.filter(a => !a.pinned);

  return (
    // The page's one column (R1–R3). No page title: the menu names the page (R2), so the heading is for screen readers.
    <PublicPage>
      <h1 className="sr-only">News & Announcements</h1>
      {hasTaggedContent && prefName && divisions.length > 0 && (
        <div className={styles.filter}><DivisionFilterBar
          orgSlug={orgSlug}
          // The filter bar is a client component: send it a division's id and name, not its fee schedule and settings.
          divisions={divisions.map(d => ({ id: d.id, name: d.name }))}
          activeName={prefName}
          isFiltering={isFiltering}
          viewAllHref={href(`/${tournamentSlug}/news?view=all`)}
          backHref={href(`/${tournamentSlug}/news`)}
        /></div>
      )}

      {announcements.length === 0 ? (
        <PublicTournamentState
          icon={<Megaphone size={40} />}
          eyebrow="News"
          title={isFiltering ? `No announcements for ${prefName}` : finished ? 'No announcements to show' : 'No announcements yet'}
          description={
            isFiltering
              ? 'There are no announcements tagged to this division.'
              : finished ? 'This tournament is finished.' : 'Tournament announcements will appear here when the organizer posts them.'
          }
          contactEmail={contactEmail}
          actions={isFiltering
            ? [{ href: href(`/${tournamentSlug}/news?view=all`), label: 'View All News', variant: 'ghost' as const }]
            : [
                // Not a dead end — route fans to the surfaces that do have content
                // (same Home-empty-state pattern, same ghost weight).
                { href: href(`/${tournamentSlug}/schedule`), label: 'View Schedule', variant: 'ghost' as const },
                { href: href(`/${tournamentSlug}/standings`), label: 'View Standings', variant: 'ghost' as const },
              ]}
        />
      ) : (
        <>
          {/* The section headings are the standard's (R4: PublicSectionHead, 16 px, sentence case like every other). */}
          {pinned.length > 0 && (
            <section className={parts.section} aria-labelledby="news-pinned">
              <PublicSectionHead id="news-pinned" title="Pinned announcements" />
              <div className={styles.annList}>
                {pinned.map(ann => (
                  <AnnouncementCard key={ann.id} ann={ann} pinned timeZone={timeZone} />
                ))}
              </div>
            </section>
          )}

          {regular.length > 0 && (
            <section className={parts.section} aria-labelledby={pinned.length > 0 ? 'news-recent' : undefined}>
              {pinned.length > 0 && <PublicSectionHead id="news-recent" title="Recent announcements" />}
              <div className={styles.annList}>
                {regular.map(ann => (
                  <AnnouncementCard key={ann.id} ann={ann} pinned={false} timeZone={timeZone} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </PublicPage>
  );
}
