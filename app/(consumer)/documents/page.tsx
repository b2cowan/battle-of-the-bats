import type { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@/lib/supabase-server';
import { getSignedInUser } from '@/lib/two-step-session';
import warm from '@/components/consumer/warmTheme.module.css';
import { readOwnDocuments } from '@/lib/club-people-own-server';
import { STATUS_WORDS } from '@/lib/club-people-documents';
import { OWN_DOCUMENTS_PATH, YOURS } from '@/lib/club-people-reminder-words';
import { formatStoredDate } from '@/lib/timezone';
import OpenOwnFile from './OpenOwnFile';
import styles from './documents.module.css';

/**
 * /documents — "Your documents" (Board Ready Stage 3, Session 3; ruling 12; drawing tab 8A). A signed-in person's own view of
 * what each club that lists them in People keeps or needs: the document, its status (Missing too, while they help), when it
 * expires, and Open for their own saved file (written on the club's Audit log first, like any open). Read-only: renewing is
 * replying to the club. Reached from the account menu. Never indexed, never cached.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: YOURS.title,
  robots: { index: false, follow: false },
};

export default async function YourDocumentsPage() {
  const supabase = await createClient();
  const user = await getSignedInUser(supabase);
  if (!user) {
    return (
      <div className={warm.warm}>
        <div className={styles.page}>
          <h1 className={styles.title} data-bar-named="">{YOURS.title}</h1>
          <Link href={`/auth/login?next=${encodeURIComponent(OWN_DOCUMENTS_PATH)}`} className={styles.signIn}>Sign in</Link>
        </div>
      </div>
    );
  }

  const clubs = await readOwnDocuments(user.id);
  return (
    <div className={warm.warm}>
      <div className={styles.page}>
        <h1 className={styles.title} data-bar-named="">{YOURS.title}</h1>
        {clubs.length === 0 && <p className={styles.lede}>{YOURS.nothing}</p>}
        {clubs.map(c => (
          <section key={c.orgId} className={styles.card} aria-labelledby={`club-${c.orgId}`}>
            <h2 id={`club-${c.orgId}`} className={styles.club}>{YOURS.at(c.club)}</h2>
            <p className={styles.lede}>{YOURS.lede(c.club, c.contact)}</p>
            {c.lines.length === 0 ? <p className={styles.empty}>{YOURS.empty}</p> : (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">{YOURS.colDocument}</th>
                    <th scope="col">{YOURS.colStatus}</th>
                    <th scope="col">{YOURS.colExpires}</th>
                    <th scope="col">{YOURS.colFile}</th>
                  </tr>
                </thead>
                <tbody>
                  {c.lines.map(l => (
                    <tr key={`${l.documentId ?? 'missing'}:${l.typeName}`}>
                      <th scope="row" className={styles.doc}>{l.typeName}</th>
                      <td data-label={YOURS.colStatus}><span className={`${styles.status} ${styles[l.status]}`}>{STATUS_WORDS[l.status]}</span></td>
                      <td data-label={YOURS.colExpires}>{l.status === 'missing' ? YOURS.none : l.expiresOn ? formatStoredDate(l.expiresOn) : YOURS.never}</td>
                      <td data-label={YOURS.colFile}>
                        {l.documentId && l.hasFile ? <OpenOwnFile documentId={l.documentId} /> : l.status === 'missing' ? YOURS.none : YOURS.noFile}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
