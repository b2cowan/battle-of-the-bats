import type { ReactNode } from 'react';
import type { ClubBrief } from './ClubBriefProvider';
import { WaitingCount } from './money/MoneyKit';

/**
 * The waiting counts the Public site's tabs wear (Photos: photos to look at; News: wins in Ready to post, Stage 4 w1). The
 * Editor, News and Photos pages all hand this to `markTabs`, so a tab that gains a count is added here, once.
 */
export function siteTabMarks(brief: ClubBrief | null): (id: string) => ReactNode {
  const photos = brief?.counts.clubPhotos ?? 0;
  const news = brief?.counts.clubNews ?? 0;
  function markFor(id: string): ReactNode {
    return id === 'photos' && photos > 0 ? <WaitingCount n={photos} />
      : id === 'news' && news > 0 ? <WaitingCount n={news} /> : null;
  }
  return markFor;
}
