'use client';
/**
 * The Sponsorships place's callout: white, an olive rule on the left, a bold line over a quiet one, and at most one door
 * (round 1 tab 1's "You already have 6 sponsors on your website"; the Report tab's states and the sponsor's page,
 * Club Website Stage 5C). On a phone the door becomes a full-width button a thumb's height (the `.calloutDoor` rule).
 */
import type { ReactNode } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import css from './Sponsorships.module.css';

export default function SponsorshipsCallout({ title, sub, door, className }: {
  title: ReactNode;
  sub: ReactNode;
  door?: { href: string; label: string };
  className?: string;
}) {
  return (
    <div className={className ? `${css.callout} ${className}` : css.callout} role="note">
      <div className={css.calloutBody}>
        <strong>{title}</strong>
        <span>{sub}</span>
      </div>
      {door && <Link className={css.calloutDoor} href={door.href}>{door.label}<ChevronRight size={14} aria-hidden /></Link>}
    </div>
  );
}
