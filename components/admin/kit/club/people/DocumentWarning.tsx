'use client';
/**
 * THE WARNING WHERE THE CLUB PUTS SOMEONE ON A TEAM (Board Ready Stage 3, Session 3; ruling 11; drawing tab 7; words record
 * L84–86). One amber line under the person, never a block. Asked only for someone who can open People (`usePeopleLink`, the
 * same answer the place's routes ask): anyone else's window never calls the check and shows nothing. Used by the house-league
 * team window, the rep invitation and the club's staff list; never by the coach portal.
 */
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useOrg } from '@/lib/org-context';
import { usePeopleLink } from '../../useAdminKitNav';
import { WARN } from '@/lib/club-people-reminder-words';
import { isValidEmail } from '@/lib/auth-errors';
import { STATUS_WORDS } from '@/lib/club-people-documents';
import type { TeamRole } from '@/lib/club-people-warning';
import type { WarnResult } from '@/lib/club-people-warning-server';
import css from './People.module.css';

export interface WarnAsk { key: string; role: TeamRole; email?: string | null; userId?: string | null; name?: string | null; personId?: string | null }


/** Who of these people is short of a document their role needs, by key. Empty for someone who can't open People. */
export function useDocumentWarnings(asks: readonly WarnAsk[]): Map<string, WarnResult> {
  const opens = !!usePeopleLink();
  const slug = useOrg().currentOrg?.slug ?? '';
  // Only complete addresses and accounts are asked about, and only when they change (a typed email asks once it looks whole).
  const ready = asks.filter(a => !!a.personId || !!a.userId || (!!a.email && isValidEmail(a.email.trim())));
  const sig = JSON.stringify(ready.map(a => [a.key, a.role, a.personId ?? null, a.userId ?? null, a.email?.trim().toLowerCase() ?? null, a.name?.trim() ?? null]));
  const [got, setGot] = useState<{ sig: string; list: WarnResult[] }>({ sig: '', list: [] });
  useEffect(() => {
    if (!opens || !slug || ready.length === 0) return;
    let stale = false;
    const t = setTimeout(() => {
      fetch(`/api/admin/people/check?orgSlug=${encodeURIComponent(slug)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ people: ready }),
      }).then(r => (r.ok ? r.json() as Promise<{ warnings: WarnResult[] }> : null))
        .then(d => { if (!stale && d) setGot({ sig, list: d.warnings }); })
        .catch(() => undefined); // a warning that can't be read is no warning: it never blocks
    }, 350);
    return () => { stale = true; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `sig` is the content of `ready`
  }, [opens, slug, sig]);
  return useMemo(() => new Map(opens && got.sig === sig ? got.list.map(w => [w.key, w]) : []), [opens, got, sig]);
}

const seatWord = (role: TeamRole) => (role === 'head_coach' ? 'head coach' : role === 'assistant_coach' ? 'assistant coach' : 'coach');
/** The drawn line for a camp (tab 8): "{Name} has no {document} on file. {First} is still added.", the house-league coach's own words. */
const plainLine = (role: TeamRole) => role === 'league_coach' || role === 'camp_instructor' || role === 'camp_helper';

/** The amber line: "{Name} has no {document} on file. …", with a way into People when the person is already there. */
export function DocumentWarningLine({ w, role, slug }: { w: WarnResult; role: TeamRole; slug: string }) {
  const text = plainLine(role) ? WARN.league(w.name, w.first, w.missing, w.expired) : WARN.rep(w.name, seatWord(role), w.missing, w.expired);
  return (
    <p className={css.warnLine} role="status">
      {text}
      {w.personId && slug && <> <Link className={css.warnLink} href={`/${slug}/admin/people/${w.personId}`} target="_blank" rel="noopener">{WARN.open}</Link></>}
    </p>
  );
}

/** The staff list's chip (tab 7): the worst status, the document under it. */
export function DocumentStatusChip({ w }: { w: WarnResult }) {
  const expired = w.expired[0];
  const status = w.missing.length ? STATUS_WORDS.missing : STATUS_WORDS.expired;
  const doc = w.missing[0] ?? expired?.doc ?? '';
  // Every document they lack counts: the first by name, the rest as a number.
  const more = w.missing.length + w.expired.length - 1;
  return (
    <span className={css.warnChip}>
      <span className={css.warnChipStatus}>{status}</span>
      <span className={css.warnChipDoc}>{more > 0 ? WARN.more(doc, more) : doc}</span>
    </span>
  );
}
