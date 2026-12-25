'use client';
/**
 * THE CLUB BAND — "The club today" (Club Tier Stage 13b, A1; owner Asks 2 and 4; hub tab 12 "Homes").
 *
 * One joined band above "This morning" on the Overview, for the owner and the club admin: Cash on hand · Owed to the club ·
 * This week · Needs someone. Each tile opens its lines; a tile the reader cannot open is ABSENT (the route leaves its key
 * out), never greyed. "This morning" and "Your programs" stay exactly as they are. The summary plan's tiles (players, free
 * time) join this same band later; the drawn ghost tile is not built.
 *
 * ⚖ Read from its OWN route, after "This morning" has rendered (`ready`) — never inside the brief, which loads on every
 * club screen. Loading is the band's own skeleton below the folded content; a failure is one quiet retry line and leaves
 * "This morning" alone; one part that fails costs its own tile ("Didn't load"), not the band.
 * ⚖ The club's money here is Accounting's own definitions; a team's figure is the team's standing WITH THE CLUB, never the
 * coach's books (D1, owner 2026-11-06).
 */
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { fmt } from '@/lib/coach-money-summary';
import { formatShortWeekdayDate } from '@/lib/timezone';
import { PAID_SHUT_WORDS, paidShutHref } from '@/lib/club-event-shut';
import { kit } from '@/components/coaches/kit';
import { CLUB_BAND_WORDS as W, owedToTheClub, type ClubBand as Band, type ClubBandPart } from '@/lib/club-band-view';
import { owedListHref } from '@/lib/club-owed-list';
import { useOrg } from '@/lib/org-context';
import ck from './ClubKit.module.css';
import styles from './ClubBand.module.css';

type Load = { state: 'loading' } | { state: 'error' } | { state: 'ready'; slug: string; band: Band };

export default function ClubBand({ slug, base, ready, action, refresh = 0 }: {
  slug: string;
  base: string;
  /** "This morning" has rendered (or failed): only then does the band ask. The parent mounts this for the owner / club admin only. */
  ready: boolean;
  /** The Overview's page action, at the right end of this heading (the page's first). */
  action?: React.ReactNode;
  /** Bumped when the page changed something the band counts: it reads again, keeping what it shows meanwhile. */
  refresh?: number;
}) {
  const { currentOrg, userRole } = useOrg();
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [revision, setRevision] = useState(0);
  const retry = useCallback(() => { setLoad({ state: 'loading' }); setRevision(n => n + 1); }, []);

  useEffect(() => {
    if (!ready || !slug) return;
    const controller = new AbortController();
    fetch(`/api/admin/club-band?orgSlug=${encodeURIComponent(slug)}`, { cache: 'no-store', signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error('band'); return r.json(); })
      .then(band => { if (!controller.signal.aborted) setLoad({ state: 'ready', slug, band: band as Band }); })
      // A failed RE-read keeps this club's figures on the page; only a band with nothing to show says it failed.
      .catch(() => { if (!controller.signal.aborted) setLoad(prev => (prev.state === 'ready' && prev.slug === slug ? prev : { state: 'error' })); });
    return () => controller.abort();
  }, [ready, slug, revision, refresh]);

  if (load.state === 'error') {
    return (
      <Shell action={action}>
        <p className={styles.retry} role="status">
          {W.failed}{' '}
          <button type="button" className={ck.link} onClick={retry}>{W.retry}</button>
        </p>
      </Shell>
    );
  }
  if (load.state === 'loading') {
    // Nothing until "This morning" has rendered; then the band's own skeleton, so the page does not jump twice. The
    // page's action never waits on a read: with one, the heading draws at once.
    if (!ready && !action) return null;
    return <Shell busy action={action}>{ready && <div className={styles.skeleton} />}</Shell>;
  }

  const { band } = load;
  // A part that failed costs its own tile ("Didn't load"), not the band. A tile built from two reads (Owed: teams + house
  // league; Needs someone: coach gaps, owing, forms) says "Didn't load" when ANY of them failed, never a figure that is
  // silently low or a "Nothing to chase" that is really "don't know".
  const failedTile = (part: ClubBandPart, label: string) => (band.failed.includes(part) ? <FailedTile key={part} label={label} /> : null);
  const readFailed = (part: ClubBandPart) => band.failed.includes(part);

  // ── Cash on hand ──
  const cash = band.cash ? (
    <DoorTile key="cash" label={W.cash.label} href={`${base}/accounting`}
      figure={band.cash.books === 0 ? W.cash.none : fmt(band.cash.amount)} words={band.cash.books === 0}>
      {band.cash.books > 0 && <span className={styles.caption}>{W.cash.books(band.cash.books)}</span>}
    </DoorTile>
  ) : failedTile('cash', W.cash.label);

  // ── Owed to the club: the teams' Owed (Accounting's) and house league's Still owing, each its own existing figure ──
  let owed: React.ReactNode = failedTile('owed', W.owed.label);
  if (band.owed && !readFailed('owed')) {
    // The one sum and caption Accounting's Overview reads too (`owedToTheClub`, Stage 13d-5).
    const added = owedToTheClub(band.owed);
    const total = added.total;
    const overdue = added.overdue ? fmt(added.overdue) : null;
    const desk = added.caption;
    owed = (
      <DoorTile key="owed" label={W.owed.label} href={owedListHref(base)}
        figure={total > 0 ? fmt(total) : W.owed.nothing} words={total <= 0} tone={overdue ? 'warn' : undefined}>
        {total > 0 && (
          <span className={styles.caption}>
            {/* dot-join-ok: the tile's quiet caption, two items: what makes up the figure, then its door */}
            <span className={styles.capDesk}>{desk} · {W.owed.door}</span>
            <span className={styles.capPhone}>{overdue ? W.owed.overdueShort(overdue) : desk}</span>
          </span>
        )}
      </DoorTile>
    );
  }

  // ── This week ──
  const week = band.week ? (
    <DoorTile key="week" label={W.week.label} href={`${base}/calendar`}
      figure={band.week.count === 0 ? W.week.nothing : W.week.on(band.week.count)} words={band.week.count === 0}>
      <span className={styles.caption}>
        {band.week.next ? (
          <>
            <span className={styles.capDesk}>{W.week.next(formatShortWeekdayDate(band.week.next.day), band.week.next.who)}</span>
            <span className={styles.capPhone}>{W.week.nextShort(formatShortWeekdayDate(band.week.next.day))}</span>
          </>
        ) : W.week.nothingSoon}
      </span>
    </DoorTile>
  ) : failedTile('week', W.week.label);

  // ── Needs someone: only what "This morning" does not already say ──
  const n = band.needs;
  const lines: { key: string; desk: string; phone: string; href: string; shut?: boolean }[] = [];
  // First, and in red: families are being turned away (owner 2026-12-16). The owner goes to the fix; anyone else to Events.
  if (n?.paidShut) {
    const reason = n.paidShut;
    const isOwner = userRole === 'owner';
    lines.push({
      key: 'paid-shut',
      desk: PAID_SHUT_WORDS.line(reason, isOwner),
      phone: PAID_SHUT_WORDS.lineShort,
      href: (isOwner && currentOrg && paidShutHref(reason, currentOrg)) || `${base}/events`,
      shut: true,
    });
  }
  if (n?.noHeadCoach && n.noHeadCoach.count > 0) {
    lines.push({
      key: 'coach',
      desk: W.needs.noHeadCoach(n.noHeadCoach.count, n.noHeadCoach.firstTeamName),
      phone: W.needs.noHeadCoachShort(n.noHeadCoach.count, n.noHeadCoach.firstTeamName),
      href: n.noHeadCoach.firstTeamId ? `${base}/rep-teams/teams/${n.noHeadCoach.firstTeamId}/coaches` : `${base}/rep-teams`,
    });
  }
  if (n?.leagueOwing && n.leagueOwing.players > 0) {
    lines.push({
      key: 'owing',
      desk: W.needs.leagueOwing(n.leagueOwing.players),
      phone: W.needs.leagueOwingShort(n.leagueOwing.players),
      href: n.leagueOwing.seasonId ? `${base}/house-league/seasons/${n.leagueOwing.seasonId}/money?tab=owing` : `${base}/house-league`,
    });
  }
  if (n?.formsMissing && n.formsMissing.forms > 0) {
    const text = W.needs.formsMissing(n.formsMissing.forms);
    lines.push({ key: 'forms', desk: text, phone: text, href: `${base}/families?show=forms` });
  }
  const needs = n && !readFailed('needs') ? (
    <div key="needs" className={styles.tile}>
      <span className={styles.label}>{W.needs.label}</span>
      {lines.length > 0 ? (
        <ul className={styles.lines}>
          {lines.map(l => (
            <li key={l.key} className={l.shut ? `${styles.line} ${styles.lineShut}` : styles.line}>
              <Link href={l.href}>
                <span className={styles.capDesk}>{l.desk}</span>
                <span className={styles.capPhone}>{l.phone}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <span className={styles.caption}>{W.needs.nobody}</span>}
    </div>
  ) : failedTile('needs', W.needs.label);

  // Nothing at all for this reader (no gate passed): the band is not drawn, and does not leave a heading over nothing. The
  // page's action still shows, on its own row.
  const tiles = [cash, owed, week, needs].filter(Boolean);
  if (tiles.length === 0) return action ? <div className={ck.sectionHead}>{action}</div> : null;

  return (
    <Shell day={band.today} action={action}>
      <div className={styles.band} data-tiles={Math.min(tiles.length, 4)} role="group" aria-label={W.title}>
        {tiles}
      </div>
    </Shell>
  );
}

/** The band's section: the eyebrow (dated once the band has loaded) over whatever the state draws. */
function Shell({ day, busy, action, children }: { day?: string; busy?: boolean; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={ck.section} aria-labelledby="hub-band" aria-busy={busy || undefined}>
      <div className={ck.sectionHead}>
        <span id="hub-band" className={kit.eye}>{day ? W.eyebrow(formatShortWeekdayDate(day)) : W.title}</span>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A tile that opens its lines: label with the arrow, one figure (words, muted, when there is nothing to count), a caption. */
function DoorTile({ label, href, figure, words, tone, children }: {
  label: string; href: string; figure: string; words?: boolean; tone?: 'warn'; children?: React.ReactNode;
}) {
  return (
    <Link href={href} className={styles.tile}>
      <span className={styles.label}>{label}<ArrowUpRight size={13} aria-hidden className={styles.arrow} /></span>
      {words
        ? <span className={`${styles.figure} ${styles.figureWords}`} data-tone="muted">{figure}</span>
        : <span className={styles.figure} data-tone={tone}>{figure}</span>}
      {children}
    </Link>
  );
}

function FailedTile({ label }: { label: string }) {
  return (
    <div className={styles.tile}>
      <span className={styles.label}>{label}</span>
      <span className={`${styles.figure} ${styles.figureWords}`} data-tone="muted">{W.tileFailed}</span>
    </div>
  );
}
