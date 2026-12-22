import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { requirePeople } from '@/lib/club-people-auth';
import { readDocumentsTab } from '@/lib/club-people-documents-server';
import { lastPeopleSend } from '@/lib/club-group-email-read';
import { clubPublicContact } from '@/lib/club-email-context';
import { canOpenModule } from '@/lib/member-access';

/**
 * PEOPLE › DOCUMENTS (Board Ready Stage 3, Session 2; ruling 8). The club's list: every person helping now who needs a
 * document or holds one, with its status from dates. No file, no address, no file name: a list for chasing, not a record.
 * Session 3 adds whether the club has a contact (no reminder goes without one) and the latest "Email everyone who needs a
 * document" (when, by whom, how many). Anyone who opens People.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const org = gate.ctx.org;
  // ⚖ A level head's list is THEIR LEVELS' coaches only, narrowed inside the read (`gate.scope`; Club seats Stage 3, ruling 2,
  // owner 2026-12-21). `lastSent` is a when/by/how-many line, no name.
  const [tab, lastSent, contact] = await Promise.all([readDocumentsTab(org, gate.scope), lastPeopleSend(org.id), clubPublicContact(org.id)]);
  return NextResponse.json({ ...tab, lastSent, hasContact: !!contact, communicationsOn: canOpenModule(gate.ctx, org, 'module_communications') });
}, { route: '/api/admin/people/documents' });
