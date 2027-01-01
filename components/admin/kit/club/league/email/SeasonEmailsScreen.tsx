'use client';
/**
 * A HOUSE-LEAGUE SEASON'S EMAIL FAMILIES (Club Tier Stage 9d-1, frame e — owner 9d1·1, 9d1·3, 9d1·4, 9d1·8, 2026-10-26).
 * The rail's "Email families" opens this: the season's sent history, with the club's one email window as its one primary
 * button. Typed emails and one-family messages (never their words) from the club's record, the automatic notices sent
 * to many families at once (Publish teams), tagged Automatic, and the old composer's log read-only under "Earlier emails ·
 * counted per child" (hidden when the season has none). The season's allowance — three emails in any 24 hours — is the
 * page's first line (the admin header has no subtitle, ruling F3: a live fact moves to the body it describes).
 *
 * Gated by the season's email right (the runners and the registrar, every status — §0c: a finished season can still be
 * emailed), never the Families grant (9d1·2). The old page's composer, preview and per-child send are gone.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { Mail } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { TabActions } from '@/components/admin/kit/club/PlaceFrame';
import { useHouseLeagueAccess } from '@/components/admin/kit/useHouseLeagueSeasons';
import { ALLOWANCE_WORDS, FAMILY_EMAIL_WORDS as EW, SEASON_EMAIL_WORDS as SW } from '@/lib/families-words';
import { isFinishedLeagueSeason } from '@/lib/house-league-access';
import type { EmailLogRow } from '@/lib/families-emails-log';
import type { EmailAllowance } from '@/lib/families-email';
import ck from '../../ClubKit.module.css';
import PageNotice, { saidPartly, useNotice } from '@/components/shared/PageNotice';
import { EmptyCard, LoadFailed, PageLoading, repKit, useDeferredLoad, useLatestRead } from '../../RepKit';
import { NotYours } from '../../NotYours';
import { moneyFetch } from '../../money/MoneyKit';
import EmailFamiliesWindow, { type EmailSent } from '../../families/EmailFamiliesWindow';
import { EmailLogList, EmailRecord } from '../../families/EmailLog';
import fam from '../../families/Families.module.css';
import { useSeasonEmailOpen } from '../../../useCommunicationsFacts';

interface History {
  season: { id: string; name: string; status: string };
  rows: EmailLogRow[];
  earlier: EmailLogRow[];
  allowance: EmailAllowance;
  hasFamilies: boolean;
}

export default function SeasonEmailsScreen() {
  const { seasonId } = useParams<{ seasonId: string }>();
  const { currentOrg, loading: orgLoading } = useOrg();
  const isPhone = useIsPhone();
  const gate = useHouseLeagueAccess();
  const emailOpen = useSeasonEmailOpen();
  const slug = currentOrg?.slug ?? '';
  const q = `orgSlug=${encodeURIComponent(slug)}`;
  const seasonHref = `/${slug}/admin/house-league/seasons/${seasonId}`;
  const [history, setHistory] = useState<History | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<EmailLogRow | null>(null);
  const [emailing, setEmailing] = useState(false);
  const [said, setSaid] = useNotice();
  // "Open the email" is pressed after the list is read again, so it looks in the list as it is then.
  const rows = useRef<EmailLogRow[]>([]);
  useEffect(() => { rows.current = history?.rows ?? []; }, [history]);

  const beginRead = useLatestRead();
  const load = useCallback(async () => {
    if (!slug || !seasonId) return;
    const current = beginRead();
    setFailed(false);
    const r = await moneyFetch<History>(`/api/admin/house-league/seasons/${seasonId}/emails/history?${q}`).catch(() => null);
    if (!current()) return;
    if (!r?.ok) { setFailed(true); return; }
    setHistory(r.data);
  }, [slug, seasonId, q, beginRead]);
  useDeferredLoad(!orgLoading && !!slug && !!gate?.email, load);

  const season = history?.season ?? null;
  const finished = !!season && isFinishedLeagueSeason(season);
  // Club Communications ask 5: the Communications switch off = no group email from this screen (the history still reads).
  const door = history?.hasFamilies && emailOpen ? (
    <button type="button" className={`btn btn-lime ${ck.iconOnlyPhone}`} onClick={() => setEmailing(true)} aria-haspopup="dialog"
      aria-label={isPhone ? SW.historyTitle : undefined}>
      <Mail size={14} aria-hidden /><span className={ck.btnWord}>{isPhone ? SW.historyButtonPhone : SW.historyTitle}</span>
    </button>
  ) : undefined;
  // ⚖ The season's frame names the page (Club Tier Stage 13i, A4); Email families keeps its own door, at its row's right.
  const header = <TabActions>{door}</TabActions>;

  if (orgLoading || !gate) return <PageLoading header={header} label="Loading Email families…" />;
  if (!gate.email) return <NotYours page="seasonEmails" />;
  if (failed && !history) return <div className={repKit.page}>{header}<LoadFailed title={SW.loadFailed} onRetry={() => void load()} /></div>;
  if (!history || !season) return <PageLoading header={header} label="Loading Email families…" />;

  const allowance = ALLOWANCE_WORDS.subtitle(history.allowance.used, history.allowance.nextAt);
  const empty = history.rows.length === 0 && history.earlier.length === 0;

  return (
    <div className={repKit.page}>
      {header}
      <p className={fam.lede}>{isPhone ? allowance.charAt(0).toUpperCase() + allowance.slice(1) : SW.historyLede(season.name, allowance)}</p>
      {finished && <p className={`${ck.hint} ${fam.finishedNote}`}>{SW.finished}</p>}
      {failed && <p className={repKit.formError}>{SW.loadFailed} <button type="button" className={repKit.inlineLink} onClick={() => void load()}>{EW.tryAgain}</button></p>}
      {!history.hasFamilies ? (
        <EmptyCard title={finished ? SW.noFamiliesDone(season.name) : SW.noFamiliesTitle(season.name)}>{finished ? undefined : SW.noFamiliesBody}</EmptyCard>
      ) : empty ? (
        <EmptyCard title={SW.emptyTitle} action={door}>{SW.emptyBody(season.name)}</EmptyCard>
      ) : (
        <>
          <EmailLogList rows={history.rows} earlier={history.earlier} isPhone={isPhone} label={SW.historyTitle} onOpen={setOpen} />
          <p className={`${ck.hint} ${ck.tableNote}`}>{SW.footnote}</p>
        </>
      )}
      {open && (
        <EmailRecord row={open} eyebrow={season.name}
          detailUrl={`/api/admin/house-league/seasons/${seasonId}/emails/history?${q}&send=${encodeURIComponent(open.id)}`}
          // A schedule notice (9d-2b) finishes from its own rows; a typed email from its send.
          // The practice times' notice is the runners' (the registrar sees it in the history but cannot finish it — the server refuses).
          // The Communications switch off: a typed email is not theirs to finish (ask 5); an automatic notice still is.
          resend={open.kind === 'notice' && open.noticeKind === 'practices_sent' && !gate.run ? null
            : open.kind !== 'notice' && !emailOpen ? null
            : { url: `/api/admin/house-league/seasons/${seasonId}/emails?${q}`, body: open.kind === 'notice' ? { action: 'resendNotice', noticeId: open.id } : { action: 'resend', sendId: open.id }, owner: 'season' }}
          teamsHref={`${seasonHref}/teams`}
          onClose={() => setOpen(null)}
          onResent={(text, stay) => { setOpen(null); setSaid(saidPartly(text, !!stay)); void load(); }} />
      )}
      {emailing && (
        <EmailFamiliesWindow
          q={q}
          season={{ id: season.id, name: season.name, registrationsHref: `${seasonHref}/registrations`, teamsHref: `${seasonHref}/teams` }}
          onClose={() => setEmailing(false)}
          onShowNoFamily={() => { setEmailing(false); window.location.assign(`${seasonHref}/registrations`); }}
          onSent={(text, sent?: EmailSent) => { setEmailing(false); setSaid({
              ...saidPartly(text, !!sent?.partial),
              action: sent?.partial && sent.sendId ? {
                label: SW.openEmail,
                run: () => { const row = rows.current.find(r => r.id === sent.sendId); if (row) setOpen(row); },
              } : undefined,
            }); void load(); }}
        />
      )}
      {said && <PageNotice notice={said} />}
    </div>
  );
}
