'use client';
/**
 * "Reminders aren't going out: the club has no contact email for people to reply to." (Board Ready Stage 3, Session 3; ruling
 * 10; drawing tab 4). One line for Settings › People and documents and the Documents tab. The door goes where the address is
 * kept: the public site's "Questions go to" (the drawing said "Organization details"; the code keeps the contact on the public
 * site, `clubPublicContact`).
 */
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { REMINDER_SIDE as RS } from '@/lib/club-people-reminder-words';
import ck from '../ClubKit.module.css';

export default function NoContactLine({ slug }: { slug: string }) {
  return (
    <p className={`${ck.notice} ${ck.noticeWarn}`} role="status">
      <AlertTriangle size={16} aria-hidden />
      <span className={ck.noticeBody}>{RS.noContact}</span>
      {slug && <Link className={ck.noticeLink} href={`/${slug}/admin/public-site`}>{RS.noContactDoor}</Link>}
    </p>
  );
}
