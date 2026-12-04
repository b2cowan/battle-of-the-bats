import Link from 'next/link';
import { Lock } from 'lucide-react';
import { LEVEL_LEAD_WORDS as LL } from '@/lib/level-lead-words';
import styles from './NotYours.module.css';

/** What the team routes answer for one of the club's teams outside the member's levels (`notYourLevel`, lib/club-team-route.ts). */
export type NotYourLevelRefusal = {
  code: 'not_your_level';
  teamName: string;
  levelName: string | null;
  yourLevels: string[];
  runs: boolean;
};

export function isNotYourLevel(body: unknown): body is NotYourLevelRefusal {
  return !!body && typeof body === 'object' && (body as { code?: unknown }).code === 'not_your_level'
    && typeof (body as { teamName?: unknown }).teamName === 'string';
}

/**
 * ANOTHER LEVEL'S TEAM, OPENED FROM A LINK (Team Structure Stage 2a, ruling ab; drawing tab 3 note 6): the shipped "isn't
 * one of your pages" card (its frame and styles, `NotYoursScreen`), naming the team and its level, with the way back to
 * the person's own teams. The route keeps refusing every read and change; this only says so. Another club's team stays a
 * plain "not found" (the route answers 404 and never names it).
 */
export default function NotYourLevel({ refusal, backHref }: { refusal: NotYourLevelRefusal; backHref: string }) {
  return (
    <div className={styles.page} data-not-yours="level">
      <div className={styles.card}>
        <Lock size={22} aria-hidden />
        <p className={styles.eyebrow}>Rep teams</p>
        <h2 className={styles.title}>{LL.notYourLevelHeading(refusal.teamName, refusal.levelName)}</h2>
        <p className={styles.text}>{LL.notYourLevelBody(refusal.yourLevels, refusal.runs)}</p>
        <div className={styles.actions}>
          <Link href={backHref} className="btn btn-lime">{LL.backToYourTeams(refusal.yourLevels)}</Link>
        </div>
      </div>
    </div>
  );
}

/** A team page's failed team read, as its load error: another club's team or a 404 is "not found"; one of this club's
 *  teams outside the member's levels also carries the card's facts (ruling ab). Shared by every team tab that reads it. */
export type TeamLoadError = { notFound: boolean; notYourLevel?: NotYourLevelRefusal };
export async function teamLoadError(res: Response): Promise<TeamLoadError> {
  const body = res.status === 403 ? await res.json().catch(() => null) : null;
  return {
    notFound: res.status === 404 || res.status === 403,
    ...(isNotYourLevel(body) ? { notYourLevel: body } : {}),
  };
}
