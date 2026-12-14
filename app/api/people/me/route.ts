import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { withObservability } from '@/lib/observability';
import { getSignedInUser } from '@/lib/two-step-session';
import { hasOwnDocuments } from '@/lib/club-people-own-server';
import { OWN_DOCUMENTS_PATH } from '@/lib/club-people-reminder-words';

/**
 * Does this account get the "Your documents" row in the shared account menu? Only when a club with People lists it (/legal:
 * "a person with no People row gets no menu entry"); otherwise 404 and the menu renders as before. Asked when the menu first
 * opens, like "Your family".
 */
export const GET = withObservability(async () => {
  const supabase = await createClient();
  const user = await getSignedInUser(supabase);
  if (!user || !(await hasOwnDocuments(user.id))) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  return NextResponse.json({ href: OWN_DOCUMENTS_PATH }, { headers: { 'Cache-Control': 'no-store' } });
}, { route: '/api/people/me' });
