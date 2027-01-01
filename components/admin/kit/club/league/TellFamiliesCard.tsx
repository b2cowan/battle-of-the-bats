'use client';
/**
 * TELL FAMILIES IT'S OPEN — a house league season's Overview while registration is open (⚖ Club seats Stage 4, ruling 10; drawing tab
 * "Tell families it's open"). Three rows in the season's own checklist look: ticks are states, not controls. Each row carries the
 * viewer's button, or says who can. The words and rules are lib/league-tell-families.ts; the server decides who may email.
 *
 * It holds "View season page" and "Poster and picture" while it shows, so the page's header leaves its own two out.
 */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Minus } from 'lucide-react';
import { ClubSection } from '@/components/admin/kit/club/RepKit';
import EmailFamiliesWindow from '@/components/admin/kit/club/families/EmailFamiliesWindow';
import { PLACE } from '@/lib/club-group-email-words';
import { SHARE_KIT_WORDS as KIT } from '@/lib/share-kit';
import { TELL_FAMILIES_WORDS as W, type TellFamilies } from '@/lib/league-tell-families';
import { clubDay } from '@/lib/league-registration-state';
import s from './LeagueSeason.module.css';
import PageNotice, { saidPartly, useNotice } from '@/components/shared/PageNotice';

type Mark = 'done' | 'todo' | 'optional';
const MARK: Record<Mark, { label: string; className: string }> = {
  done: { label: 'Done', className: ` ${s.tickDone}` },
  todo: { label: 'Not done', className: '' },
  optional: { label: 'Optional', className: ` ${s.tickOptional}` },
};

function Row({ mark, title, line, door }: { mark: Mark; title: string; line: string; door?: React.ReactNode }) {
  return (
    <li className={`${s.step} ${s.stepWraps}${mark === 'done' ? '' : ` ${s.stepOpen}`}`}>
      <span className={`${s.tick}${MARK[mark].className}`} role="img" aria-label={MARK[mark].label}>
        {mark === 'done' ? <Check size={13} aria-hidden /> : mark === 'optional' ? <Minus size={13} aria-hidden /> : null}
      </span>
      <span className={s.stepText}>
        <span className={s.stepTitle}>{title}</span>
        <span className={s.stepLine}>{line}</span>
      </span>
      {door}
    </li>
  );
}

export default function TellFamiliesCard({ tell, seasonName, pageHref, orgSlug, canPoster, onPoster, onChanged }: {
  tell: TellFamilies;
  seasonName: string;
  /** The season's public page. */
  pageHref: string;
  orgSlug: string;
  /** Whoever can run the season makes the poster and picture (the same gate as its window's route). */
  canPoster: boolean;
  onPoster: () => void;
  /** An email went out: read the season again, so its row ticks. */
  onChanged: () => void;
}) {
  const router = useRouter();
  const [writing, setWriting] = useState(false);
  const [said, setSaid] = useNotice();
  return (
    <>
      <ClubSection id="tell-families" title={W.title}>
        <ul className={s.checklist}>
          <Row
            mark={!tell.siteOn ? 'todo' : 'done'} title={W.site.title}
            line={!tell.siteOn ? W.site.off(seasonName) : tell.opensOn ? W.site.ahead(seasonName, clubDay(tell.opensOn)) : W.site.open(seasonName)}
            // The site off: the page isn't there to open.
            door={tell.siteOn && <a href={pageHref} target="_blank" rel="noopener noreferrer" className="btn btn-outline">{W.site.door}</a>}
          />
          <Row
            mark={tell.emailedOn ? 'done' : 'todo'} title={W.email.title}
            line={tell.emailedOn ? W.email.sent(clubDay(tell.emailedOn)) : tell.canEmail ? W.email.can : W.email.cant(tell.ownerName)}
            door={tell.canEmail && <button type="button" className="btn btn-outline" aria-haspopup="dialog" onClick={() => setWriting(true)}>{W.email.door}</button>}
          />
          <Row
            mark="optional" title={KIT.button} line={canPoster ? W.poster.can : W.poster.cant(tell.ownerName)}
            door={canPoster && <button type="button" className="btn btn-outline" aria-haspopup="dialog" onClick={onPoster}>{KIT.button}</button>}
          />
        </ul>
        <p className={s.emptyLine}>{W.foot}</p>
      </ClubSection>
      {/* The club's own every-family window, exactly as Communications opens it: it composes nothing (legal MUST 11). */}
      {writing && (
        <EmailFamiliesWindow q={`orgSlug=${encodeURIComponent(orgSlug)}`} eyebrow={PLACE.eyebrow}
          onClose={() => setWriting(false)}
          onShowNoFamily={() => { setWriting(false); router.push(`/${orgSlug}/admin/families?show=nofamily`); }}
          onSent={(text, sent) => { setWriting(false); setSaid(saidPartly(text, !!sent?.partial)); onChanged(); }} />
      )}
      {said && <PageNotice notice={said} />}
    </>
  );
}
