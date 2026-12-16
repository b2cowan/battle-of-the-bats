'use client';
/**
 * Desktop section rail for the Account settings shell (Phase 2). Plain links to real
 * routes — active state falls out of the pathname, so refresh, bookmarks, and the
 * browser back button all behave without any client section state. Hidden ≤1023px
 * (the phone stack keeps its own row list).
 *
 * Notifications hides when signed out, mirroring the stacked page (its row only
 * renders in the signed-in branch there too).
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { User, Bell, Sun, Smartphone, LifeBuoy, ShieldCheck, CreditCard } from 'lucide-react';
import styles from './account.module.css';

const SECTIONS = [
  { href: '/account', label: 'Profile', icon: User, signedInOnly: false },
  // Board Ready two-step sign-in, Part 2 (drawings tab 5): one more row, second in the rail as drawn.
  { href: '/account/security', label: 'Sign-in & security', icon: ShieldCheck, signedInOnly: true },
  { href: '/account/notifications', label: 'Notifications', icon: Bell, signedInOnly: true },
  // Close my account S3-6 (ask 4): only for a person who pays, or paid, for a coach team plan they don't own.
  { href: '/account/plans', label: 'Plans you pay for', icon: CreditCard, signedInOnly: true, payerOnly: true },
  { href: '/account/appearance', label: 'Appearance', icon: Sun, signedInOnly: false },
  { href: '/account/get-the-app', label: 'Get the app', icon: Smartphone, signedInOnly: false },
  { href: '/account/help', label: 'Help', icon: LifeBuoy, signedInOnly: false },
] as const satisfies readonly { href: string; label: string; icon: unknown; signedInOnly: boolean; payerOnly?: boolean }[];

export default function AccountRail({ signedIn, paysForPlans = false }: { signedIn: boolean; paysForPlans?: boolean }) {
  const pathname = usePathname();

  return (
    <nav className={styles.rail} aria-label="Account sections">
      {SECTIONS.filter(s => (signedIn || !s.signedInOnly) && (paysForPlans || !('payerOnly' in s))).map(({ href, label, icon: Icon }) => {
        // A page under a section (Close account, under Sign-in & security) keeps its section lit. Profile is every page's
        // parent, so it matches itself only.
        const active = pathname === href || (href !== '/account' && pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            className={`${styles.railItem}${active ? ` ${styles.railItemActive}` : ''}`}
            aria-current={active ? 'page' : undefined}
            // Inside the store app the person is already holding the app (lib/app-shell.ts).
            data-store-hidden={href === '/account/get-the-app' ? '' : undefined}
          >
            <Icon size={17} aria-hidden />
            {label}
          </Link>
        );
      })}
      {/* Not inside the store app (lib/app-shell.ts; plan §8.3): the start page sells plans. */}
      <p className={styles.railNote} data-store-hidden="">
        Run your own event?{' '}
        <Link href="/start" className={styles.pinLink}>Start a tournament →</Link>
      </p>
    </nav>
  );
}
