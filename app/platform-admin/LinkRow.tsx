'use client';
/**
 * A table row that opens a record: the row is the pointer/touch shortcut, the name inside it stays the real link
 * (TABLE_AND_LIST_STANDARD §3.6). The click opens `href` unless it landed on something that does its own thing (the name,
 * the chevron, a button, a field) or ended a text selection (a copy gesture) — the rule lives in lib/row-door.ts. Works from
 * a server component. With no `href` (a row with no door, or one whose door is shut while a form in it is open) it is a
 * plain row: no pointer, no tint, no click.
 */
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { rowDoor } from '@/lib/row-door';
import kit from './console.module.css';

export default function LinkRow({ href, className, children }: { href?: string | null; className?: string; children: ReactNode }) {
  const router = useRouter();
  if (!href) return <tr className={className || undefined}>{children}</tr>;
  return (
    <tr className={className ? `${kit.clickableRow} ${className}` : kit.clickableRow} onClick={rowDoor(() => router.push(href))}>
      {children}
    </tr>
  );
}
