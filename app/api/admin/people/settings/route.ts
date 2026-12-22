import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { refuseCode, refused, requirePeople } from '@/lib/club-people-auth';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';
import { actorOf } from '@/lib/club-people-server';
import { readPeopleSettings, savePeopleSettings } from '@/lib/club-people-documents-server';
import { clubPublicContact } from '@/lib/club-email-context';

/**
 * SETTINGS › PEOPLE AND DOCUMENTS (Board Ready Stage 3, Session 2; ruling 7): Due soon (30, 60 or 90 days), Send reminders,
 * and how long a saved file is kept after the person stops helping. The Settings page shows the card to the owner and admins;
 * the route asks the People gate, like every People route; reading is for anyone who opens People, CHANGING (how long files are kept,
 * whether reminders go) is the owner's and an admin's, the same people the Settings page shows the card to (/legal 2026-12-12).
 * PATCH changes any of the three and returns the saved settings.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const [settings, contact] = await Promise.all([readPeopleSettings(gate.ctx.org.id), clubPublicContact(gate.ctx.org.id)]);
  // Session 3 (ruling 10): with no contact the reminders don't go, and the card says so.
  return NextResponse.json({ ...settings, hasContact: !!contact });
}, { route: '/api/admin/people/settings' });

export const PATCH = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  // ⚖ Settings are club-wide: a level head never changes them (Club seats Stage 3, ruling 2, owner 2026-12-21).
  if (gate.scope || (gate.ctx.role !== 'owner' && gate.ctx.role !== 'admin')) return refused(W.settings.ownerAdmin, 403, 'no_place');
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  const out = await savePeopleSettings(await actorOf(gate.ctx), { dueSoonDays: b.dueSoonDays, remindersOn: b.remindersOn, fileClock: b.fileClock });
  if (!out.ok) return refuseCode(out);
  return NextResponse.json(out.value);
}, { route: '/api/admin/people/settings' });
