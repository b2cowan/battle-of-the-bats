import 'server-only';
/**
 * PEOPLE REMINDERS — THE DAILY SWEEP (Board Ready Stage 3, Session 3; ruling 10; /legal B5). Run once a day by the scheduler
 * (POST /api/platform-admin/people-reminders, mig 643). For every club whose plan carries People, with reminders on and a club
 * contact: brings People up to date with the seats (the sync, so a role that ended today stops its reminder), then emails each
 * person helping now, with their own switch on, the milestone their CURRENT document of a type a live role needs reaches today.
 *
 *   · ONCE EACH: the (document, milestone) row is CLAIMED before the email goes (mig 642's unique pair); a send the mail
 *     service definitely refused (or that was throttled) gives it back, so tomorrow tries again. An answer that never came keeps
 *     it: a second email is the worse failure ("nothing nags after", /legal finding 4).
 *   · NONE WITHOUT A CLUB CONTACT: Reply-To must reach a person, and the removal line says "reply to this email" (/legal L47).
 *     Settings and the Documents tab say so to the club.
 *   · THE ADDED-YOUR-ADDRESS LINE: on the first email ever to a person the club typed in (Add a person, the import), i.e.
 *     `created_by` set and `first_mail_at` still null; the email sets `first_mail_at`.
 *   · Counts only come back (the route writes them on the platform audit log): never an address, a name, a club or a document.
 */
import { supabaseAdmin } from './supabase-admin';
import { sendEmail } from './email';
import { fetchAll, inParallel } from './supabase-paging';
import { clubPublicContact } from './club-email-context';
import { peopleClubs } from './club-people-own-server';
import { buildPeople } from './club-people-model';
import { markFirstMailed, syncPeople, typedUnmailedAdders } from './club-people-server';
import { readTypeRules } from './club-document-types-server';
import { readPeopleSettings } from './club-people-documents-server';
import { buildDocLines, DUE_SOON_CHOICES, heldFromRow, type HeldDoc } from './club-people-documents';
import { milestoneDue, reasonKindsFor, renderReminder, type Milestone } from './club-people-reminders';
import { addCalendarDays, tournamentToday } from './timezone';

export interface ReminderSweepResult {
  clubs: number;
  /** Clubs skipped because reminders are off, or because the club has no contact to reply to. */
  clubsOff: number;
  clubsNoContact: number;
  sent: number;
  failed: number;
  /** Clubs whose run threw (each club on its own: one failing never stops another). */
  clubErrors: number;
}

interface OrgRow { id: string; name: string }

/** The clubs that could owe a reminder today: they hold a current document expiring today or within the widest Due soon
 *  window (no milestone is reachable outside it, so a club with nothing near skips the sync). */
async function candidateClubs(today: string): Promise<OrgRow[]> {
  const until = addCalendarDays(today, Math.max(...DUE_SOON_CHOICES));
  const rows = await fetchAll<{ org_id: string }>((a, b) => supabaseAdmin.from('club_helper_documents').select('org_id')
    .gte('expires_on', today).lte('expires_on', until).is('superseded_by', null).order('id').range(a, b));
  // The one "does this club have People today" answer (free time counted), shared with "Your documents".
  const clubs = await peopleClubs([...new Set(rows.map(r => r.org_id))]);
  return [...clubs].map(([id, c]) => ({ id, name: c.name }));
}

/** One club's reminders for `today`. */
async function remindClub(org: OrgRow, today: string, out: ReminderSweepResult): Promise<void> {
  const [settings, contact] = await Promise.all([readPeopleSettings(org.id), clubPublicContact(org.id)]);
  if (!settings.remindersOn) { out.clubsOff++; return; }
  if (!contact) { out.clubsNoContact++; return; }
  const replyTo: string = contact;
  out.clubs++;

  const [{ helpers, roles }, types, adders, docsRes] = await Promise.all([
    syncPeople(org.id),
    readTypeRules(org.id),
    // The people the club typed in who have had no People email yet: their first one says who added them.
    typedUnmailedAdders(org.id),
    supabaseAdmin.from('club_helper_documents').select('id, helper_id, type_id, received_on, expires_on, superseded_by, created_at')
      .eq('org_id', org.id).is('superseded_by', null),
  ]);
  if (docsRes.error) throw docsRes.error;
  const people = buildPeople(helpers, roles).filter(p => p.live && p.remindersOn);
  const rootOf = new Map<string, string>();
  for (const p of people) { rootOf.set(p.id, p.id); for (const j of p.joined) rootOf.set(j.id, p.id); }
  const docsOf = new Map<string, HeldDoc[]>();
  for (const r of docsRes.data ?? []) {
    const root = rootOf.get(String(r.helper_id));
    if (!root) continue;
    const list = docsOf.get(root) ?? [];
    list.push(heldFromRow(r));
    docsOf.set(root, list);
  }

  // People five at a time; one person's reminders in order, so only their first email says who added the address.
  await inParallel(people, 5, person => remindPerson(person).catch(err => {
    out.failed++;
    console.error('[people-reminders] one person’s reminders failed (the others go on):', err instanceof Error ? err.message : String(err));
  }));

  async function remindPerson(person: (typeof people)[number]): Promise<void> {
    const held = docsOf.get(person.id);
    if (!held?.length) return;
    const { lines } = buildDocLines({ roles: person.roles, live: true, types, docs: held, today, dueSoonDays: settings.dueSoonDays });
    for (const line of lines) {
      if (!line.doc?.expiresOn || line.neededFor.length === 0) continue;
      const recordedOn = tournamentToday(new Date(line.doc.createdAt));
      const milestone = milestoneDue({ expiresOn: line.doc.expiresOn, recordedOn }, today, settings.dueSoonDays);
      if (!milestone) continue;
      const reasons = reasonKindsFor(person.roles, line.type.neededBy);
      if (reasons.size === 0) continue;
      const sent = await remindOne(org, replyTo, person, adders.get(person.id) ?? null, line.doc.id, line.type.name, line.doc.expiresOn, milestone, reasons);
      // Only the first email says who added the address.
      if (sent === 'sent') { adders.delete(person.id); out.sent++; } else if (sent === 'failed') out.failed++;
    }
  }
}

async function remindOne(
  org: OrgRow, contact: string, person: { id: string; first: string; email: string }, adder: string | null,
  documentId: string, docName: string, expiresOn: string, milestone: Milestone, reasons: ReturnType<typeof reasonKindsFor>,
): Promise<'sent' | 'failed' | 'already'> {
  // The claim: the unique pair refuses a second (another run, a retry) before any email is built.
  const { data: claimed, error } = await supabaseAdmin.from('club_helper_reminders')
    .upsert({ org_id: org.id, document_id: documentId, milestone }, { onConflict: 'document_id,milestone', ignoreDuplicates: true })
    .select('id');
  if (error) throw error;
  const claimId = claimed?.[0]?.id as string | undefined;
  if (!claimId) return 'already';
  const mail = renderReminder({ club: org.name, first: person.first, docName, milestone, expiresOn, reasons, addedBy: adder });
  let r: Awaited<ReturnType<typeof sendEmail>> | null = null;
  try {
    r = await sendEmail(person.email, mail.subject, mail.html, {
      kind: 'people_reminder', orgId: org.id, replyTo: contact, fromName: mail.fromName, text: mail.text,
      // The claim's own id: a claim given back and taken again tomorrow is a new send, never the mail service's stored answer.
      idempotencyKey: `people-reminder:${claimId}`, timeoutMs: 15_000,
    });
  } catch (err) {
    // A throw before the mail service was asked (a log write, the preview check; a timeout never throws here): nothing left,
    // so the claim goes back and the next run tries again.
    console.error('[people-reminders] a reminder could not be handed over:', err instanceof Error ? err.message : String(err));
  }
  if (!r || (r.status === 'provider_error' && (r.refused || r.throttled))) {
    // Definitely not sent: give the claim back so the next run can try (the expiry day's only on its day).
    await supabaseAdmin.from('club_helper_reminders').delete().eq('id', claimId);
    return 'failed';
  }
  if (r.status === 'sent' || r.status === 'skipped') {
    if (adder) await markFirstMailed(person.id);
    return 'sent';
  }
  // No answer, or an answer that doesn't say it was refused: it may have gone, so the claim stays (never twice).
  return 'failed';
}

/** The whole sweep, for `today` (the club's day). Each club on its own. */
export async function runPeopleReminders(now: Date = new Date()): Promise<ReminderSweepResult> {
  const today = tournamentToday(now);
  const out: ReminderSweepResult = { clubs: 0, clubsOff: 0, clubsNoContact: 0, sent: 0, failed: 0, clubErrors: 0 };
  for (const org of await candidateClubs(today)) {
    try {
      await remindClub(org, today, out);
    } catch (err) {
      out.clubErrors++;
      console.error('[people-reminders] one club\'s run failed (the others go on):', err instanceof Error ? err.message : String(err));
    }
  }
  return out;
}
