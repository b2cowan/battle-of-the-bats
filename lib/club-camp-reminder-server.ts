import 'server-only';
/**
 * C21 — "5 FAMILIES STILL OWE THE REST", AND SEND A REMINDER (Board Ready Stage 7 Session 5, second half; carried from Session 4,
 * owner 2026-12-21). From 7 days before a camp's rest-due day until its first session starts, the club's This morning card and
 * the camp page say how many families have an accepted child still owing, and the camp page's Send a reminder sends each of them
 * one email: their Your sign-up link only, never an amount, a child or another family. At most one reminder a camp a day; each is
 * an Audit log line (`camp_rest_reminder_sent`, a count, never a person).
 *
 *   · Every export asks `campsOpen()` first (tests/unit/camps-switch-guard.test.ts holds the census and the first-lines rule).
 *   · What is owed is the database's (`club_camp_money`, nothing worked out again here); "still owing" is an accepted child with
 *     anything owed (`campOwingFamilies`), the same rule the Fee column's "owed" reads.
 *   · Who may send: anyone who opens Events, as every other camp money press (owner 2026-12-21, review call 2).
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { campsOpen } from './camps-open';
import { writeOrgAudit } from './org-audit';
import { readCampsRestDueBy } from './club-events-server';
import { campSpan, isCampKind } from './club-event-camp';
import { readCampMoney } from './club-camp-money-server';
import { CAMP_REMIND_DAYS, campOwingFamilies, campRemindOpen } from './club-camp-money';
import { CAMP_MONEY_WORDS as MW } from './club-camp-money-words';
import { eventSlugOf, sendCampBatch, type CampMail } from './club-camp-mail';
import { readClubEmailOrg, systemMailFace } from './club-email-context';
import { addCalendarDays, tournamentToday } from './timezone';
import type { ClubEvent } from './club-events';

export const CAMP_REMINDER_ACTION = 'camp_rest_reminder_sent';

type Org = { id: string; name: string; slug: string };
export type CampRestOwing = { families: number; eventId: string | null };
export const NO_CAMP_REST: CampRestOwing = { families: 0, eventId: null };

const remindOpen = (e: ClubEvent, today: string): boolean =>
  !!e.camp && campRemindOpen({ restDueOn: e.camp.settings.restDueOn, firstDay: campSpan(e.camp.sessions)?.first ?? null, cancelled: !!e.cancelledAt }, today);

/**
 * The sign-ups with an accepted child still owing, on one camp. A family that has asked to withdraw and is waiting for the club's
 * answer is left out (/legal S5B S1): their child is still accepted, but a payment reminder would answer the wrong question.
 */
async function owingSignups(eventId: string): Promise<Set<string>> {
  const [money, asking] = await Promise.all([
    readCampMoney(eventId, null),
    fetchAll<{ id: string; record: { signup_id: string | null } | null }>((a, b) => supabaseAdmin.from('club_camp_withdraw_requests')
      .select('id, record:club_camp_records!inner(signup_id, event_id)').eq('state', 'open').eq('club_camp_records.event_id', eventId).order('id').range(a, b)
      .overrideTypes<{ id: string; record: { signup_id: string | null } | null }[], { merge: false }>()),
  ]);
  const waiting = new Set(asking.map(a => a.record?.signup_id).filter((x): x is string => !!x));
  const owing = campOwingFamilies([...money.values()]);
  return new Set([...owing].filter(s => !waiting.has(s)));
}

/** The day the camp's last reminder went (the club's day), or null: `club_events.rest_reminded_on` (mig 677), the one answer to
 *  "a reminder went today", for the page and for the press. The Audit log line is only the record of who sent it. */
async function lastReminderOn(orgId: string, eventId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.from('club_events').select('rest_reminded_on').eq('org_id', orgId).eq('id', eventId).maybeSingle();
  if (error) throw error;
  return (data as { rest_reminded_on: string | null } | null)?.rest_reminded_on ?? null;
}

/** Take the camp's reminder for today: one conditional write, so of two presses in the same moment only one gets it. */
async function claimReminderDay(orgId: string, eventId: string, today: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('club_events').update({ rest_reminded_on: today })
    .eq('id', eventId).eq('org_id', orgId).or(`rest_reminded_on.is.null,rest_reminded_on.lt.${today}`).select('id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

/** Give today back, to the day the last reminder really went: nothing reached a family. Never throws (the send's own answer is what the person needs to see). */
async function releaseReminderDay(orgId: string, eventId: string, today: string, before: string | null): Promise<void> {
  const { error } = await supabaseAdmin.from('club_events').update({ rest_reminded_on: before })
    .eq('id', eventId).eq('org_id', orgId).eq('rest_reminded_on', today);
  if (error) console.error('[camp-reminder] the day could not be given back:', error);
}

/**
 * This morning's card (C21): families still owing across the club's camps inside their reminder window, and the camp to open (the
 * one whose rest is due soonest). Zero and null while camps are held or none is due.
 */
export async function countCampRestOwing(orgId: string, today = tournamentToday()): Promise<CampRestOwing> {
  if (!campsOpen()) return NO_CAMP_REST;
  const camps = (await readCampsRestDueBy(orgId, addCalendarDays(today, CAMP_REMIND_DAYS))).filter(e => remindOpen(e, today))
    .sort((a, b) => (a.camp!.settings.restDueOn ?? '').localeCompare(b.camp!.settings.restDueOn ?? ''));
  if (!camps.length) return NO_CAMP_REST;
  const owing = await Promise.all(camps.map(e => owingSignups(e.id)));
  return { families: owing.reduce((n, s) => n + s.size, 0), eventId: camps.find((_, i) => owing[i].size)?.id ?? null };
}

/** The camp page's line: whether the window is open, the families still owing, and the day the last reminder went. */
export async function readCampReminder(orgId: string, event: ClubEvent, today = tournamentToday()): Promise<{ open: boolean; families: number; lastOn: string | null } | null> {
  if (!campsOpen()) return null;
  if (!isCampKind(event.kind) || !event.camp) return null;
  const open = remindOpen(event, today);
  if (!open) return { open, families: 0, lastOn: null };
  const [owing, lastOn] = await Promise.all([owingSignups(event.id), lastReminderOn(orgId, event.id)]);
  return { open, families: owing.size, lastOn };
}

export type ReminderOutcome = { ok: true; value: { sent: number; failed: number } } | { ok: false; status: number; error: string };

/** Send a reminder (C21): one email to each family still owing, their Your sign-up link only. One a camp a day. */
export async function sendCampRestReminder(actorId: string, org: Org, event: ClubEvent, today = tournamentToday()): Promise<ReminderOutcome> {
  if (!campsOpen()) return { ok: false, status: 404, error: MW.check.gone };
  if (!isCampKind(event.kind) || !event.camp || !remindOpen(event, today)) return { ok: false, status: 409, error: MW.list.remindNone };
  const [lastOn, owingSet] = await Promise.all([lastReminderOn(org.id, event.id), owingSignups(event.id)]);
  if (lastOn === today) return { ok: false, status: 409, error: MW.list.remindToday };
  const owing = [...owingSet];
  if (!owing.length) return { ok: false, status: 409, error: MW.list.remindNone };
  const [signups, slug, face] = await Promise.all([
    fetchAllIn<{ id: string; ref: string; contact_email: string; link_version: number }>(owing, (chunk, a, b) => supabaseAdmin.from('club_camp_signups')
      .select('id, ref, contact_email, link_version').eq('org_id', org.id).eq('event_id', event.id).in('id', chunk).order('id').range(a, b)),
    eventSlugOf(org.id, event.id), readClubEmailOrg(org.id).then(systemMailFace),
  ]);
  const by = event.camp.settings.restDueOn!;
  const E = MW.email.restReminder;
  const mails: CampMail[] = signups.map(s => ({
    to: { id: s.id, ref: s.ref, contactEmail: s.contact_email, linkVersion: s.link_version },
    subject: E.subject(event.name), heading: E.heading, body: E.body(event.name, by, today),
  }));
  // The day is claimed before anything sends, so two presses in the same moment send once (owner ruling 2026-12-23, mig 677).
  if (!(await claimReminderDay(org.id, event.id, today))) return { ok: false, status: 409, error: MW.list.remindToday };
  // A send that reached nobody gives the day back and writes no line, so it can be pressed again (/review 2026-12-23).
  let sent = 0;
  try {
    sent = (await sendCampBatch({ org, slug, face }, 'club_camp_rest_reminder', mails)).filter(Boolean).length;
  } finally {
    if (sent === 0) await releaseReminderDay(org.id, event.id, today, lastOn);
  }
  const failed = mails.length - sent;
  if (sent > 0) await writeOrgAudit(org.id, actorId, event.id, CAMP_REMINDER_ACTION, { eventId: event.id, families: sent, failed });
  return { ok: true, value: { sent, failed } };
}
