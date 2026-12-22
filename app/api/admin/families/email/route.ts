import { NextResponse } from 'next/server';
import { requireClubFamilyEmail } from '@/lib/club-communications-auth';
import { familyEmailPreview, resendMissedFamilies, sendFamilyEmailToClub } from '@/lib/families-email';
import { isSeasonDoorScope, parseScope } from '@/lib/families-audience';
import { levelLogReaderFor } from '@/lib/families-emails-log';
import { FAMILY_EMAIL_WORDS as W } from '@/lib/families-words';
import { SAY } from '@/lib/club-group-email-words';
import { familyKindAllowed, isLevelLead } from '@/lib/club-group-email-rules';
import { clubWindowKinds } from '@/lib/club-communications-place';
import { withObservability } from '@/lib/observability';
import { writeOrgAudit } from '@/lib/org-audit';

export const dynamic = 'force-dynamic';
// A club's whole book goes inside the request, a hundred families to a provider request (Put to the owner 3): seconds
// for hundreds of families, with room for a slow provider.
export const maxDuration = 120;

const notOffered = () => NextResponse.json({ error: SAY.notOffered, code: 'not_offered' }, { status: 403 });

/**
 * The club's family window (Club Tier Stage 7c, Asks 6 and 7 — lib/families-email.ts holds the rules).
 *   GET  — ?kind=every|teams|season|list|level (&teamIds=a,b | &seasonId=… | &list=owes|forms|consent|notback | &levelId=…):
 *          what the window shows for that choice of Who — the choices, the count and the opted out, the head coaches a copy
 *          reaches, Nobody to send to, Last sent, the cap.
 *   POST — { kind, teamIds | seasonId | list | levelId, subject, body, copyCoaches, expected }: re-count, claim, send, complete the log.
 * ⚖ Since Club Communications Stage 1 (direction ruling 4, legal §2c): the OWNER and ADMINS send, with the Communications
 * switch on, and the Families book is NOT asked (`requireClubFamilyEmail`). "Families from a list" is the book's alone
 * (ask 3): offered, sent and finished only by a holder of it. A league seat uses its season's window; staff and every
 * other seat are refused (owner 2026-11-17, as ruled: a book holder who is not owner or admin loses this door).
 * ⚖ Since Team Structure Stage 2b (ruling k, calls 1 to 3, 2026-12-04): a LEVEL LEAD (`door: 'level'`) uses this door for
 * the `level` audience of a level they run and NOTHING else — every other kind is a 403, the level is checked against
 * their limit as read on this request (legal condition 3), a level not theirs is the same 403 whether it exists or not,
 * replies always go to the club, the preview is counts only, and they finish only their own level email.
 * ⚖ Since Club seats Stage 3, ruling 4 (owner 2026-12-21): whoever holds WEBSITE AND ANNOUNCEMENTS (`kinds === 'every'`) uses this
 * door for "Every family" and NOTHING else (a team, a season, a list or a one-family choice is the same 403), the Public site's
 * own switch is not asked, they choose where replies go, and every answer is counts only: no family named in the preview, the
 * send result, the record or the unreached list. Their stopped "Every family" email they finish, and no other.
 */
export const GET = withObservability(async (req: Request) => {
  const gate = await requireClubFamilyEmail(req);
  if ('failure' in gate) return gate.failure;
  const { ctx, facts } = gate;
  const lead = isLevelLead(facts.seat);
  const kinds = clubWindowKinds(facts);
  const params = new URL(req.url).searchParams;
  const scope = parseScope({
    kind: params.get('kind') ?? (lead && !kinds ? 'level' : 'every'), teamIds: params.get('teamIds') ?? '', seasonId: params.get('seasonId') ?? '',
    list: params.get('list') ?? '', levelId: params.get('levelId') ?? '',
  });
  // A season's divisions, teams and statuses stay on the season's own door (9d1·6).
  if (!scope || isSeasonDoorScope(scope)) return NextResponse.json({ error: W.loadFailed }, { status: 400 });
  if (!familyKindAllowed(facts.seat, kinds, scope.kind)) return notOffered();
  if (scope.kind === 'list' && !facts.holdsBook) return notOffered();
  // A level is resolved against the levels THIS seat may pick, read on this request; one not offered is refused.
  const preview = await familyEmailPreview(ctx, scope, { holdsBook: facts.holdsBook, seat: facts.seat, kinds });
  return 'status' in preview ? NextResponse.json(preview.body, { status: preview.status }) : NextResponse.json(preview);
}, { route: '/api/admin/families/email' });

export const POST = withObservability(async (req: Request) => {
  const gate = await requireClubFamilyEmail(req);
  if ('failure' in gate) return gate.failure;
  const { ctx, facts } = gate;
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
  // "Send to the N it missed" on a stopped email (9d1·10): the same row and words, never counted. A list email is the
  // book's: without it, the row is not this sender's to finish (it reads as not stopped, nothing about it leaks). A lead
  // finishes their own level email only, while its teams are still in a level they run (the same check as the send).
  if (body.action === 'resend') {
    if (typeof body.sendId !== 'string') return NextResponse.json({ error: 'Not found' }, { status: 404 });
    // A Website and announcements holder finishes an "Every family" email only (and sees counts, never names).
    const everyOnly = clubWindowKinds(facts) === 'every';
    const lead = everyOnly ? null : await levelLogReaderFor(ctx.org.id, facts.seat, ctx.user.id);
    const r = await resendMissedFamilies(ctx, body.sendId, { noLists: !facts.holdsBook, lead, everyOnly });
    if (!r.ok) return NextResponse.json(r.body, { status: r.status });
    await writeOrgAudit(ctx.org.id, ctx.user.id, null, 'families_emailed', { resend: true, families: r.families, reached: r.reached, ...(lead ? { lead: true } : {}), ...(everyOnly ? { website: true } : {}) });
    return NextResponse.json(r);
  }
  // "Families from a list" posted by hand without the book (T10).
  if (body.kind === 'list' && !facts.holdsBook) return notOffered();
  const result = await sendFamilyEmailToClub(ctx, body, { seat: facts.seat, kinds: clubWindowKinds(facts) });
  if (!result.ok) return NextResponse.json(result.body, { status: result.status });
  // The club's audit log: counts only — never the words, never an address. A level's send names the level.
  await writeOrgAudit(ctx.org.id, ctx.user.id, null, 'families_emailed', {
    kind: body.kind, list: body.kind === 'list' ? body.list : undefined,
    ...(result.level ? { levelId: result.level.id, level: result.level.name, lead: isLevelLead(facts.seat) } : {}),
    families: result.families, reached: result.reached, failed: result.failed, optedOut: result.optedOut, coaches: result.coaches,
    // Sent under Website and announcements (not the book): marked, as the resend is, so the log tells the two apart.
    ...(clubWindowKinds(facts) === 'every' ? { website: true } : {}),
  });
  return NextResponse.json(result);
}, { route: '/api/admin/families/email' });
