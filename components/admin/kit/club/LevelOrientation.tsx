'use client';
import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { useClubTeamAccess } from '@/lib/use-club-team-access';
import { LEVEL_LEAD_WORDS as LL } from '@/lib/level-lead-words';
import styles from './LevelOrientation.module.css';

/**
 * ONE LINE OF ORIENTATION FOR SOMEONE LIMITED TO SOME LEVELS (Team Structure Stage 2a, journey J10; drawing tab 3 note 1):
 * at the top of Rep teams and the Overview, every visit, quiet, in the club's own level names. "You run Select." for
 * someone who runs their levels; "You see Select's teams." for someone who only looks. Nothing for anyone else.
 *
 * `levels` = the names when the page already holds them (Rep teams reads the levels for its own list); otherwise the line
 * reads them itself, from the levels list the server narrows to the member's own. A failed read draws no line.
 */
export default function LevelOrientation({ levels }: { levels?: readonly string[] }) {
  const { currentOrg } = useOrg();
  const { limited, runsLevels } = useClubTeamAccess();
  const [read, setRead] = useState<string[] | null>(null);
  const slug = currentOrg?.slug ?? '';

  useEffect(() => {
    if (!limited || levels || !slug) return;
    let stale = false;
    fetch(`/api/admin/rep-teams/groups?orgSlug=${encodeURIComponent(slug)}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (!stale) setRead(((d?.groups ?? []) as { name: string }[]).map(g => g.name)); })
      .catch(() => {});
    return () => { stale = true; };
  }, [limited, levels, slug]);

  const names = levels ?? read;
  if (!limited || !names || names.length === 0) return null;
  const words = runsLevels ? LL.orientRun(names) : LL.orientLook(names);
  return (
    <p className={styles.line} data-level-orientation>
      <Info size={15} className={styles.mark} aria-hidden />
      <span><span className={styles.lead}>{words.lead}</span> {words.rest}</span>
    </p>
  );
}
