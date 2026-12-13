'use client';
import { type ReactNode } from 'react';
import { useStandalonePWA } from '@/lib/device';
import parts from './PublicParts.module.css';

/** Frame-only mounts: a hidden browser surface must not fetch legacy follow data or open a portal.
 *  "Installed" is the ONE test (lib/device.ts): the installed web app or the store app. */
export default function PublicAppOnly({ children }: { children: ReactNode }) {
  const active = useStandalonePWA();
  return <div className={parts.appOnly}>{active ? children : null}</div>;
}
