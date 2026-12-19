'use client';
/**
 * A VENUE'S NAME IS A LINK TO ITS PAGE (Club seats Stage 1, Session 1C, rulings 4 and 7).
 *
 * Ruling 4: wherever the club admin reads a club venue's name, the name opens that venue's page
 * (`/{org}/admin/permits/venues/{id}`), at the week holding `day` when the thing named has a date (ruling 5).
 * Ruling 7: someone who cannot open venues (`usePermitsLink()` is null: plan, cancelled club, tournament tier,
 * `canReadVenueLibrary`) reads the SAME words as plain text, and so does any place that is not a club venue
 * (a typed place, a team's own place, a tournament copy: no `venueId`). Never a dead link, never different words.
 *
 * Inside a table row that opens on click, the link stops the click so the row does not also open.
 */
import Link from 'next/link';
import { repKit } from './RepKit';
import { usePermitsLink } from '../useAdminKitNav';
import { useOrg } from '@/lib/org-context';
import { venuePageHref } from '@/lib/admin-kit-nav';

export default function VenueName({ venueId, name, day, stopPropagation = true, className }: {
  venueId: string | null | undefined;
  name: string;
  /** Any day of the week the page should open at (the booking's day); omit for the page's current week. */
  day?: string | null;
  /** The click does not reach a row / card that opens on its own click. On by default; harmless elsewhere. */
  stopPropagation?: boolean;
  className?: string;
}) {
  const { currentOrg } = useOrg();
  const permitsLink = usePermitsLink();
  if (!venueId || !permitsLink || !currentOrg?.slug || !name) return <>{name}</>;
  return (
    <Link
      href={venuePageHref(`/${currentOrg.slug}/admin`, venueId, day)}
      className={className ? `${repKit.nameLink} ${className}` : repKit.nameLink}
      onClick={stopPropagation ? e => e.stopPropagation() : undefined}
    >{name}</Link>
  );
}
