import 'server-only';
/**
 * PEOPLE FILE RETENTION — THE DAILY SWEEP (Board Ready Stage 3, Session 4; /legal B2). Run once a day by the scheduler
 * (POST /api/platform-admin/people-retention, mig 651). The rule is `lib/club-people-retention.ts`; this reads the rows, deletes
 * what is due and drains the removal queue.
 *
 *   · EVERY CLUB THAT HOLDS A SAVED FILE, whatever its plan today: the promise on the add-file notice is the club's and ours, and a
 *     club whose plan lapsed still gets its files deleted when its clock says. A club that carries People today is brought up to
 *     date with its seats first (the sync), so a role that ended this morning counts; any other club is read as last stored.
 *   · THE FILE ONLY: the document row keeps its dates; the storage object is queued by mig 639's trigger and removed here.
 *   · THE AUDIT LINE FIRST (`people_file_deleted`, by 'clock'): no line, no deletion. A club whose line cannot be written is
 *     retried tomorrow and counted, never skipped silently.
 *   · A REMOVAL THAT FAILS stays queued and is counted; the next run (and any delete a person makes) tries again, so a stuck
 *     object does not wait for a person to press something (/legal B1).
 *   · Counts only come back (the route writes them on the platform audit log): never a club, a name, a path or a document.
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll } from './supabase-paging';
import { writeOrgAuditFirst } from './org-audit';
import { peopleClubs } from './club-people-own-server';
import { buildPeople, type PersonView } from './club-people-model';
import { readStoredPeople, syncPeople } from './club-people-server';
import { drainFileRemovals, readPeopleSettings } from './club-people-documents-server';
import { fileRemovalDue, lastRoleEnd } from './club-people-retention';

export interface RetentionSweepResult {
  /** Clubs read (a saved file held, or a removal waiting). */
  clubs: number;
  /** Files deleted by the clock or by a renewal's own date. */
  deleted: number;
  /** Files due that were not deleted this run (the Audit log line could not be written, or the row could not be changed). */
  skipped: number;
  /** Storage removals that failed and stay queued. */
  removalsFailed: number;
  /** Clubs whose run threw (each club on its own: one failing never stops another). */
  clubErrors: number;
}

interface FileRow { id: string; helper_id: string; created_at: string; file_remove_after: string | null }

/** The clubs that hold a saved file or a queued removal. */
async function candidateClubs(): Promise<string[]> {
  const [files, queued] = await Promise.all([
    fetchAll<{ org_id: string }>((a, b) => supabaseAdmin.from('club_helper_documents').select('org_id').not('file_path', 'is', null).order('id').range(a, b)),
    fetchAll<{ org_id: string }>((a, b) => supabaseAdmin.from('club_helper_file_removals').select('org_id').order('path').range(a, b)),
  ]);
  return [...new Set([...files, ...queued].map(r => r.org_id))];
}

async function sweepClub(orgId: string, entitled: boolean, now: Date, out: RetentionSweepResult): Promise<void> {
  out.clubs++;
  const [settings, filesRes] = await Promise.all([
    readPeopleSettings(orgId),
    supabaseAdmin.from('club_helper_documents').select('id, helper_id, created_at, file_remove_after').eq('org_id', orgId).not('file_path', 'is', null),
  ]);
  if (filesRes.error) throw filesRes.error;
  const files = (filesRes.data ?? []) as FileRow[];
  if (files.length > 0) {
    let people: PersonView[];
    if (entitled) {
      const { helpers, roles } = await syncPeople(orgId);
      people = buildPeople(helpers, roles);
    } else {
      people = await readStoredPeople(orgId);
    }
    const personOf = new Map<string, PersonView>();
    for (const p of people) { personOf.set(p.id, p); for (const j of p.joined) personOf.set(j.id, p); }
    for (const f of files) {
      const person = personOf.get(f.helper_id);
      if (!person) continue;
      const due = fileRemovalDue(settings.fileClock, { live: person.live, lastEndedAt: lastRoleEnd(person.roles) },
        { addedAt: f.created_at, removeAfter: f.file_remove_after }, now);
      if (!due) continue;
      // The line first: no line, no deletion. Ids only, never a name or a file name.
      if (!(await writeOrgAuditFirst(orgId, null, f.helper_id, 'people_file_deleted', { documentId: f.id, by: 'clock' }))) { out.skipped++; continue; }
      const { data, error } = await supabaseAdmin.from('club_helper_documents')
        .update({ file_path: null, file_name: null, file_size: null, file_type: null, file_remove_after: null, updated_at: now.toISOString() })
        .eq('org_id', orgId).eq('id', f.id).not('file_path', 'is', null).select('id');
      if (error) { out.skipped++; console.error('[people-retention] a file could not be cleared (tried again tomorrow):', error.message); continue; }
      if (data?.length) out.deleted++;
    }
  }
  // Every club, even one with nothing due: a removal that failed earlier waits here, not on someone pressing Delete.
  out.removalsFailed += (await drainFileRemovals(orgId)).failed;
}

/** The whole sweep, for `now`. Each club on its own. */
export async function runPeopleRetention(now: Date = new Date()): Promise<RetentionSweepResult> {
  const out: RetentionSweepResult = { clubs: 0, deleted: 0, skipped: 0, removalsFailed: 0, clubErrors: 0 };
  const orgIds = await candidateClubs();
  const entitled = await peopleClubs(orgIds);
  for (const orgId of orgIds) {
    try {
      await sweepClub(orgId, entitled.has(orgId), now, out);
    } catch (err) {
      out.clubErrors++;
      console.error('[people-retention] one club\'s run failed (the others go on):', err instanceof Error ? err.message : String(err));
    }
  }
  return out;
}
