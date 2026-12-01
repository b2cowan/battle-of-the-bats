'use client';
/**
 * BACK FROM STRIPE'S PAGE UNPAID (Board Ready Stage 5 Part 4 Session 3; drawing tab 3: "the spots go back and no sign-up is
 * made"; /legal Session 3 words 5). The page asks the server once to close Stripe's page and make no sign-up, then says so.
 * `apiUrl` is null when there is nothing left to end (already gone): the words are the same either way.
 */
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import kit from './ClubKit.module.css';
import parts from './PublicParts.module.css';
import { PAID_WORDS as PW } from '@/lib/club-event-paid-words';

export default function ClubEventLeftPage({ apiUrl, eventHref }: { apiUrl: string | null; eventHref: string }) {
  const asked = useRef(false);
  useEffect(() => {
    if (!apiUrl || asked.current) return;
    asked.current = true;
    void fetch(apiUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'left' }) }).catch(() => null);
  }, [apiUrl]);
  const B = PW.online.back;
  return (
    <div className={kit.nameBlock}>
      <h1 className={kit.pageName}>{B.leftTitle}</h1>
      <p className={`${kit.body} ${parts.prose}`} style={{ margin: 0 }}>{B.left}</p>
      <p className={`${kit.body} ${parts.prose}`} style={{ margin: 0 }}><Link href={eventHref}>{B.backToEvent}</Link></p>
    </div>
  );
}
