import 'server-only';
/**
 * PEOPLE — "EMAIL EVERYONE WHO NEEDS A DOCUMENT" (Board Ready Stage 3, Session 3, item 2; ruling 10; drawing tab 6).
 *
 * Drawn on the shipped colleague window (`EmailColleaguesWindow`, kind 'people') and recorded in the colleague record
 * (`club_group_email_sends` kind 'people', mig 642), so Communications lists it — to its sender and to whoever opens People
 * (`canReadSend`). Everything else is its own:
 *
 *   · WHO: everyone helping now with a document a live role of theirs needs that is Missing, Expired or Due soon; Missing or
 *     Expired only; or a pick from the first (`choosePeople`). Each person once. A person whose own "Send {name} reminders" is
 *     off is left out and named as such: they asked not to be emailed about their documents.
 *   · THE EMAIL: one each, the sender's words, then THAT person's own documents and nothing of anyone else's, the colleague
 *     lines, the generic stored reason (/legal finding 4), the "added your address" line on a first email to an address the
 *     club typed, the foot. No link (`renderPeopleEmail`). From "{Club} via FieldLogicHQ"; Reply-To the club or the sender.
 *   · WHO MAY SEND: anyone who opens People (owner 2026-12-14). The server reads the group again at Send and compares the
 *     PEOPLE; nothing goes on a change. The record stores no address and no document: names, "2 documents need attention".
 *   · Never finished or sent again from its record: each person's list was as it stood when it went.
 */
import { supabaseAdmin } from './supabase-admin';
import type { AuthContextWithRole } from './api-auth';
import { sendEmail } from './email';
import { clubPublicContact } from './club-email-context';
import { inParallel } from './supabase-paging';
import { writeOrgAudit } from './org-audit';
import { replyChoicesFrom } from './club-reply-choices';
import { SAY } from './club-group-email-words';
import { lastPeopleSend } from './club-group-email-read';
import { isOut, markRecipient, okay, refuse, replyModeOf, replyTargetOf, senderNameOf, storedLine, storedName, wordsOf, type Out } from './club-group-email';
import { markFirstMailed, typedUnmailedAdders } from './club-people-server';
import { readLiveDocLines } from './club-people-documents-server';
import { choosePeople, personKey, renderPeopleEmail, type PeopleGroup } from './club-people-reminders';
import { PEOPLE_MAIL } from './club-people-reminder-words';
import { PEOPLE_EMAILED_ACTION } from './member-audit';
import { pickPrint } from './club-group-email-rules';
import { canOpenModule } from './member-access';
import type { DocLine } from './club-people-documents';
import type { PeopleScope } from './club-people-scope';

/** Walk §675 call 1: the People email follows the Communications switch, as every other group email does. Asked first by all
 *  four doors (the window's options, its count, its preview and the send), so a refused sender never reads a list. */
export const commsOffFor = (ctx: AuthContextWithRole): Out | null =>
  canOpenModule(ctx, ctx.org, 'module_communications') ? null : refuse(403, 'comms_off', PEOPLE_MAIL.commsOff);

interface MailPerson { id: string; name: string; first: string; email: string; userId: string | null; remindersOn: boolean; lines: DocLine[] }

/** Everyone helping now, with their lines (the Documents tab's own lines, so the list and the email agree). The window reads
 *  the stored rows; the send brings People up to date first, and its recount refuses if that changed anyone. */
async function world(ctx: AuthContextWithRole, scope: PeopleScope | null, read: 'stored' | 'synced' = 'stored'): Promise<MailPerson[]> {
  // ⚖ A level head's list, count, preview and send reach THEIR LEVELS' coaches only: the scope narrows the read itself, so no
  // door of this file can reach the whole club (Club seats Stage 3, ruling 2, owner 2026-12-21; /legal MUST 1).
  const { people } = await readLiveDocLines(ctx.org, read, scope);
  // A person with nobody to remind (a person under 18 with no parent address) cannot be emailed: they are not in the send.
  return people.flatMap(({ person: p, lines }) => (p.reminderTo ? [{
    id: p.id, name: p.name, first: p.first, email: p.reminderTo, userId: p.userId, remindersOn: p.remindersOn, lines,
  }] : []));
}

/** One person as a response may show them: a key, a name and how many of their documents need attention. Never an address. */
const shown = (p: { id: string; name: string; need: readonly unknown[] }) => ({
  key: personKey(p.id), name: p.name || PEOPLE_MAIL.noName, line: PEOPLE_MAIL.needs(p.need.length),
});

/** The group a request asks for, or the refusal. A pick names its people by key. */
function groupOf(body: Record<string, unknown>): { group: PeopleGroup; keys: string[] } | Out {
  const group = body.group;
  if (group !== 'attention' && group !== 'overdue' && group !== 'picked') return refuse(400, 'group', SAY.failed);
  if (group !== 'picked') return { group, keys: [] };
  const keys = Array.isArray(body.keys) ? [...new Set((body.keys as unknown[]).filter((k): k is string => typeof k === 'string').slice(0, 2000))] : [];
  if (keys.length === 0) return refuse(400, 'pick', PEOPLE_MAIL.pick);
  return { group, keys };
}

async function audienceOf(ctx: AuthContextWithRole, scope: PeopleScope | null, body: Record<string, unknown>, read: 'stored' | 'synced' = 'stored') {
  const g = groupOf(body);
  if (isOut(g)) return g;
  const chosen = choosePeople(await world(ctx, scope, read), g.group, g.keys);
  return { ...g, ...chosen };
}

// ── Options (GET): the Who rows with their live counts, the pick list, the reply choice, Last sent ─────────────────────────

export async function peopleMailOptions(ctx: AuthContextWithRole, scope: PeopleScope | null): Promise<Out> {
  const off = commsOffFor(ctx);
  if (off) return off;
  const [people, clubContact, name, last] = await Promise.all([
    world(ctx, scope), clubPublicContact(ctx.org.id), senderNameOf(ctx.org.id, ctx.user), lastPeopleSend(ctx.org.id),
  ]);
  const attention = choosePeople(people, 'attention');
  const overdue = choosePeople(people, 'overdue');
  return okay({
    kind: 'people',
    // The subject starts as "A reminder from {Club}" (the words record), whatever the reply choice can offer.
    subjectPrefill: PEOPLE_MAIL.subjectPrefill(ctx.org.name),
    replies: replyChoicesFrom(ctx.org.name, clubContact, ctx.user.email),
    senderNamed: !!name,
    // Everyone who opens People sees THAT it was sent: when, by whom, how many. The subject stays in Communications.
    lastSent: last ? { at: last.at, by: last.by, subject: null, reached: last.reached } : null,
    people: { attention: attention.people.length, overdue: overdue.people.length },
    pick: attention.people.map(shown),
    copy: false,
  });
}

// ── "See who gets it" and the count the Send button carries (POST action 'count') ───────────────────────────────────────

export async function peopleMailCount(ctx: AuthContextWithRole, scope: PeopleScope | null, body: Record<string, unknown>): Promise<Out> {
  const off = commsOffFor(ctx);
  if (off) return off;
  const a = await audienceOf(ctx, scope, body);
  if (isOut(a)) return a;
  return okay({
    kind: 'people', count: a.people.length, people: a.people.map(shown), noAddress: 0, invited: [], pending: 0, pendingNamed: null,
    off: a.off.map(shown),
  });
}

// ── "See the email" (POST action 'preview'): the first person's own email, or the shape of one ─────────────────────────────

export async function peopleMailPreview(ctx: AuthContextWithRole, scope: PeopleScope | null, body: Record<string, unknown>): Promise<Out> {
  const off = commsOffFor(ctx);
  if (off) return off;
  const a = await audienceOf(ctx, scope, body);
  if (isOut(a)) return a;
  const [clubContact, name] = await Promise.all([clubPublicContact(ctx.org.id), senderNameOf(ctx.org.id, ctx.user)]);
  const p = a.people[0] ?? null;
  const mail = renderPeopleEmail({
    club: ctx.org.name, mode: replyModeOf(body, clubContact), sender: { name: name ?? '', role: ctx.role },
    subject: typeof body.subject === 'string' && body.subject.trim() ? body.subject.trim() : '(subject)',
    body: typeof body.body === 'string' && body.body.trim() ? body.body.trim() : '(message)',
    first: p?.first ?? null, lines: p?.need ?? [], addedBy: null,
  });
  return okay({ subject: mail.subject, html: mail.html, fromName: mail.fromName });
}

// ── The send (POST action 'send') ────────────────────────────────────────────────────────────────────────────────────────

export async function sendPeopleEmail(ctx: AuthContextWithRole, scope: PeopleScope | null, body: Record<string, unknown>): Promise<Out> {
  const off = commsOffFor(ctx);
  if (off) return off;
  const a = await audienceOf(ctx, scope, body, 'synced');
  if (isOut(a)) return a;
  const [clubContact, senderName] = await Promise.all([clubPublicContact(ctx.org.id), senderNameOf(ctx.org.id, ctx.user)]);
  if (!senderName) return refuse(409, 'need_name', SAY.needName);
  const mode = replyModeOf(body, clubContact);
  const target = replyTargetOf(mode, ctx.user.email ?? null, clubContact);
  if ('ok' in target) return target;
  const words = wordsOf(body);
  if ('ok' in words) return words;

  // The recount: the PEOPLE the sender was shown against the people now. Nothing goes on any change.
  const expected = Array.isArray(body.expected)
    ? new Set((body.expected as unknown[]).map(e => (e as { key?: unknown })?.key).filter((k): k is string => typeof k === 'string'))
    : new Set<string>();
  if (expected.size === 0) return refuse(400, 'expected', SAY.failed);
  const now = a.people.map(p => personKey(p.id));
  if (now.length !== expected.size || now.some(k => !expected.has(k))) {
    return refuse(409, 'changed', PEOPLE_MAIL.changed, { count: a.people.length, people: a.people.map(shown) });
  }
  if (a.people.length === 0) return refuse(409, 'nobody', PEOPLE_MAIL.nobody);

  // The people the club typed in who have had no People email yet: their first one says who added them (/legal B5).
  const adderOf = await typedUnmailedAdders(ctx.org.id);

  // The claim: the just-sent check, and the send + its words + its people, in one transaction (mig 492, widened by mig 642).
  // Each person with their record row's id, made once, so the send never looks a person up by position.
  const rows = a.people.map(p => ({ p, id: crypto.randomUUID() }));
  const groupKind = `people_${a.group}`;
  const claim = await supabaseAdmin.rpc('club_group_email_claim', {
    p_org: ctx.org.id, p_actor: ctx.user.id, p_kind: 'people', p_group_kind: groupKind,
    // A pick is its own group (as Coaches’ picks are): another pick sent a minute later is not "just sent".
    p_group_key: a.group === 'picked' ? `${groupKind}:${pickPrint(a.keys)}` : groupKind,
    p_label: (a.group === 'picked' ? PEOPLE_MAIL.groupLabel.picked(a.people.length) : PEOPLE_MAIL.groupLabel[a.group]).slice(0, 500),
    p_params: a.group === 'picked' ? { picked: a.keys.length } : {}, p_reaches_rep: false, p_reaches_house_league: false,
    p_sender_name: senderName.slice(0, 200), p_sender_role: ctx.role, p_reply_to: mode, p_club_copy: false,
    p_subject: words.subject, p_body: words.message,
    p_recipients: rows.map(({ p, id }) => ({
      id, user_id: p.userId, league_coach_id: null, helper_id: p.id, name: storedName(p.name),
      line: storedLine(PEOPLE_MAIL.needs(p.need.length)), basis: 'documents', board_role: null, rep: false, house_league: false,
    })),
    p_left_out_count: a.off.length,
  });
  if (claim.error) throw claim.error;
  const c = claim.data as { ok: boolean; sendId?: string };
  if (!c.ok || !c.sendId) return refuse(409, 'just_sent', SAY.justSent);
  const sendId = c.sendId;

  const sender = { name: senderName, role: ctx.role };
  const outcomes = await inParallel(rows, 5, async ({ p, id }) => {
    const addedBy = adderOf.get(p.id) ?? null;
    const mail = renderPeopleEmail({
      club: ctx.org.name, mode, sender, subject: words.subject, body: words.message, first: p.first || null, lines: p.need, addedBy,
    });
    let s: 'sent' | 'failed' = 'failed';
    try {
      const r = await sendEmail(p.email, mail.subject, mail.html, {
        kind: 'club_people_email', orgId: ctx.org.id, replyTo: target.replyTo, fromName: mail.fromName, text: mail.text,
        idempotencyKey: `people-email:${sendId}:${id}`,
      });
      s = r.status === 'sent' || r.status === 'skipped' ? 'sent' : 'failed';
    } catch {
      console.error('[club-people-email] a message was refused by the transport (send', sendId, ')');
    }
    // Only the first email says who added the address.
    if (s === 'sent' && addedBy) await markFirstMailed(p.id);
    await markRecipient(id, s);
    return s;
  });
  const reached = outcomes.filter(s => s === 'sent').length;
  const failed = outcomes.length - reached;
  if (reached === 0) {
    // Nobody got it, so it was no send: the claim goes and it never reads as Last sent.
    await supabaseAdmin.from('club_group_email_sends').delete().eq('id', sendId).eq('org_id', ctx.org.id).eq('status', 'sending').is('retried_at', null);
    return refuse(502, 'not_delivered', SAY.notDelivered);
  }
  const { error: doneErr } = await supabaseAdmin.from('club_group_email_sends').update({ reached_count: reached, failed_count: failed, status: 'done' }).eq('id', sendId);
  if (doneErr) console.error('[club-people-email] the log could not be completed (the send went):', doneErr.message);
  await writeOrgAudit(ctx.org.id, ctx.user.id, null, PEOPLE_EMAILED_ACTION, { sendId, group: a.group, count: a.people.length, reached, failed });
  const missed = a.people.filter((_, i) => outcomes[i] !== 'sent');
  return okay({
    sendId, kind: 'people', count: a.people.length, reached, failed, copy: null,
    missedNamed: missed.length > 0 && missed.length <= 3 ? missed.map(p => p.name || PEOPLE_MAIL.noName) : null,
  });
}
