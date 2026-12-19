'use client';
/**
 * components/public/InAppFootRows.tsx — the website footer's doors as a page's last rows, inside the app only (One app
 * C1-B; owner rulings P3 and P4, and the session's asks 1–4, 2026-12-19).
 *
 * Inside the app (the store app and the installed web app) a tournament's and a club's pages wear no website footer
 * (globals.css `[data-web-footer]`). What only the footer carried gets a place the app still shows:
 *   · a club's Home ends with its address (Copy), its social links and "Contacts and documents" (ClubHomeFootRows);
 *   · a tournament's Overview ends with its address and its host ("Hosted by {club}" opens the club, "Run by {organizer}"
 *     is words), and a game's page with the host alone.
 * The footer's page list repeats the tabs and its credit is not shown in the app, so neither has a row.
 *
 * In a browser the footer still carries all of it, so these rows draw only in the app (PublicParts `.appOnly`, decided by
 * the display mode and the no-flash attribute as the page first draws, never shown and then taken back). Drawn from the
 * shipped parts: the club kit's framed list and row (PublicDoorRow), and the address with Copy (ContactCopyRow).
 */
import { Globe } from 'lucide-react';
import { CLUB_SOCIAL, type ClubSocialKind } from '@/lib/club-site';
import type { PublicFrameHost } from '@/lib/public-frame';
import { CONTACT_WORDS, ContactCopyRow } from './ClubContactCard';
import PublicDoorRow, { PublicLinkList } from './PublicDoorRow';
import parts from './PublicParts.module.css';
import tryout from './TryoutPage.module.css';
import styles from './InAppFootRows.module.css';

export default function InAppFootRows({ label, email, host, doors = [], socials = [], clubName = '' }: {
  /** The rows' name for a screen reader (they carry no heading: each row says what it is). */
  label: string;
  /** "Questions? Email the tournament" / "… the club", the address and its Copy (worded here, by whose it is: a server page
   *  cannot read a client module's words). */
  email?: { whose: keyof typeof CONTACT_WORDS; address: string } | null;
  /** The tournament's host, as the footer said it (lib/public-frame.ts publicFrameHost), its door already addressed. */
  host?: PublicFrameHost | null;
  doors?: { href: string; label: string }[];
  socials?: { kind: ClubSocialKind; href: string }[];
  /** Names the social tiles aloud ("Lakeshore Lynx on Instagram"). */
  clubName?: string;
}) {
  if (!email && !host && doors.length === 0 && socials.length === 0) return null;
  return (
    <section className={`${parts.appOnly} ${styles.foot}`} aria-label={label} data-in-app-foot="">
      <PublicLinkList>
        {email && (
          <div className={`${tryout.contact} ${styles.contact}`}>
            <span>{CONTACT_WORDS[email.whose].lead}</span>
            <ContactCopyRow email={email.address} copyLabel={CONTACT_WORDS[email.whose].copyLabel} />
          </div>
        )}
        {host && (host.kind === 'hosted'
          ? <PublicDoorRow href={host.href} label={`Hosted by ${host.name}`} />
          : <PublicDoorRow href={null} label={`Run by ${host.name}`} className={styles.plain} />)}
        {doors.map(d => <PublicDoorRow key={d.href} href={d.href} label={d.label} />)}
        {socials.length > 0 && (
          <ul className={styles.socials}>
            {socials.map(({ kind, href }) => (
              <li key={kind}>
                <a href={href} target="_blank" rel="noopener noreferrer" className={styles.social}
                  aria-label={CLUB_SOCIAL[kind].name(clubName)}>
                  {CLUB_SOCIAL[kind].mark ?? <Globe size={18} aria-hidden />}
                </a>
              </li>
            ))}
          </ul>
        )}
      </PublicLinkList>
    </section>
  );
}
