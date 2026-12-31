'use client';
/**
 * A CAMP'S SIGN-UPS, THE CLUB'S READS AND PRESSES (Board Ready Stage 7 Session 3, second half; drawing tabs 2 and 5). One read
 * for Events › Sign-ups and a camp page's Sign-ups half, and every press through `send`, so a refusal is the server's sentence and
 * a failure to reach it is the one "That didn't save" line.
 */
import { useCallback, useEffect, useState } from 'react';
import { useOrg } from '@/lib/org-context';
import { jsonInit, moneyFetch, refusalText } from '@/lib/money-fetch';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import type { CampSignupsRead, CampRecord, CampDecideAct, CampSignupErrors } from '@/lib/club-camp-signup';
import type { CampClubMoney } from '@/lib/club-camp-money';
import type { DisputeRecord } from '@/lib/online-payment-dispute';
import { useDeferredLoad } from '../RepKit';
import { eventsApi } from './api';
import { openSignedFile } from '../openSignedFile';
import type { CampStaffRead } from '@/lib/club-camp-staff-server';
import { STAFF_WORDS } from '@/lib/club-camp-staff-words';

export type { CampSignupsRead, CampRecord, CampDecideAct };
export type { CampAdminCamp, CampAdminRow, CampAdminSession } from '@/lib/club-camp-signup';

/** Every camp's sign-ups (or one camp's), read now. `error` is the one load-failure line. */
export function useCampSignups(eventId?: string, enabled = true) {
  const { currentOrg } = useOrg();
  const slug = currentOrg?.slug ?? '';
  const [data, setData] = useState<CampSignupsRead | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    if (!slug || !enabled) return;
    try {
      const q = eventId ? `&eventId=${encodeURIComponent(eventId)}` : '';
      const r = await moneyFetch<CampSignupsRead>(`${eventsApi(slug, '/camp-signups')}${q}`);
      if (!r.ok) { setError(W.list.loadFailed); return; }
      setError(null);
      setData(r.data);
    } catch {
      setError(W.list.loadFailed);
    }
  }, [slug, eventId, enabled]);
  useEffect(() => { void reload(); }, [reload]);
  return { slug, data, error, reload };
}

/** `stale`: the server answered 409, the sign-up's money moved since the window read it (read it again). */
type Sent = { ok: true; told?: boolean } | { ok: false; error: string; stale?: boolean };

async function send(url: string, body: unknown): Promise<Sent> {
  try {
    const r = await moneyFetch<{ ok?: true; told?: boolean; error?: string }>(url, jsonInit('POST', body));
    return r.ok ? { ok: true, told: r.data.told } : { ok: false, error: refusalText(r.data, W.say.failed), stale: r.status === 409 };
  } catch {
    return { ok: false, error: W.say.failed };
  }
}

/** Approve · Decline · Put on the waitlist · Offer the spot · Give more time · Take the offer back · Take off, on one child in one session.
 *  `tell` (Put on the waitlist): "Email the family" is ticked; the answer's `told` says whether it went. */
export const sendCampDecide = (slug: string, eventId: string, rowId: string, act: CampDecideAct, tell = false) =>
  send(eventsApi(slug, `/${eventId}/camp-signups/rows/${rowId}`), { act, tell });

/** Move to another session (`tell` as above; `asked`: the family asked for it). */
export const sendCampMove = (slug: string, eventId: string, rowId: string, sessionId: string, tell: boolean, asked: boolean) =>
  send(eventsApi(slug, `/${eventId}/camp-signups/rows/${rowId}`), { act: 'move', sessionId, tell, asked });

/** Send the link again. */
export const sendCampLink = (slug: string, eventId: string, signupId: string) =>
  send(eventsApi(slug, `/${eventId}/camp-signups/signups/${signupId}`), { act: 'send_link' });

/** Decline the whole sign-up: `rows` are the ones the window named, and anything else since refuses all of it. */
export const sendCampDeclineAll = (slug: string, eventId: string, signupId: string, rows: string[], tell: boolean) =>
  send(eventsApi(slug, `/${eventId}/camp-signups/signups/${signupId}`), { act: 'decline_all', rows, tell });

/** Record the photo answer a child's guardian gave in writing. */
export const sendCampPhoto = (slug: string, eventId: string, signupId: string,
  body: { child: string; answer: 'yes' | 'no'; name: string; email: string; on: string; tick: true }) =>
  send(eventsApi(slug, `/${eventId}/camp-signups/signups/${signupId}`), { act: 'photo', ...body });

/** Cancel one session, or put it back: how many families were emailed. */
export async function sendSessionCancel(slug: string, eventId: string, sessionId: string, cancelled: boolean):
  Promise<{ ok: true; notices: { sent: number; failed: number } } | { ok: false; error: string }> {
  try {
    const r = await moneyFetch<{ notices: { sent: number; failed: number } }>(eventsApi(slug, `/${eventId}/sessions/${sessionId}`), jsonInit('POST', { cancelled }));
    return r.ok ? { ok: true, notices: r.data.notices } : { ok: false, error: refusalText(r.data, W.say.failed) };
  } catch {
    return { ok: false, error: W.say.failed };
  }
}

// ─── C21: families still owing the rest, and Send a reminder (Session 5 second half) ───────────────────────────────

export type CampReminderRead = { open: boolean; families: number; lastOn: string | null };

/** The camp page's reminder line: read once the page has shown (null until read, or when it couldn't be). */
export function useCampReminder(slug: string, eventId: string, enabled: boolean) {
  const [read, setRead] = useState<CampReminderRead | null>(null);
  const reload = useCallback(async () => {
    if (!slug || !enabled) return;
    try {
      const r = await moneyFetch<CampReminderRead>(eventsApi(slug, `/${eventId}/camp-signups/reminder`));
      setRead(r.ok ? r.data : null);
    } catch {
      setRead(null);
    }
  }, [slug, eventId, enabled]);
  useDeferredLoad(!!slug && enabled, reload);
  return { read, reload };
}

/** Send a reminder: how many families it went to, and how many didn't send. */
export async function sendCampReminder(slug: string, eventId: string): Promise<{ ok: true; sent: number; failed: number } | { ok: false; error: string }> {
  try {
    const r = await moneyFetch<{ sent: number; failed: number }>(eventsApi(slug, `/${eventId}/camp-signups/reminder`), { method: 'POST' });
    return r.ok ? { ok: true, sent: r.data.sent, failed: r.data.failed } : { ok: false, error: refusalText(r.data, W.say.failed) };
  } catch {
    return { ok: false, error: W.say.failed };
  }
}

/** "+ Add a sign-up": the field errors when it names fields; `sent` says whether the link went (null: not asked for). */
export async function sendCampAdd(slug: string, eventId: string, body: { children: unknown[]; contact: { name: string; email: string; phone: string }; sendLink: boolean }):
  Promise<{ ok: true; sent: boolean | null } | { ok: false; error: string; errors: CampSignupErrors }> {
  try {
    const r = await moneyFetch<{ sent?: boolean | null; errors?: CampSignupErrors }>(eventsApi(slug, `/${eventId}/camp-signups`), jsonInit('POST', body));
    return r.ok ? { ok: true, sent: r.data.sent ?? null } : { ok: false, error: refusalText(r.data, W.say.failed), errors: r.data.errors ?? {} };
  } catch {
    return { ok: false, error: W.say.failed, errors: {} };
  }
}

/** Open a file a family attached to this sign-up (each opening is recorded). Throws when it didn't open. */
export const openCampAnswerFile = (slug: string, eventId: string, signupId: string, fileId: string) =>
  openSignedFile(eventsApi(slug, `/${eventId}/camp-signups/signups/${signupId}/files/${fileId}`));

/** One sign-up, opened: its guardian, children and answers (`health`: whether health answers were read for this person;
 *  `photoYes`: whether they may record a Yes to photos). */
export type CampRecordRead = { record: CampRecord; health: boolean; photoYes: boolean };
export function readCampRecordOnce(slug: string, eventId: string, signupId: string): Promise<CampRecordRead | null> {
  // Two reads of the same sign-up at the same moment share one request: opening the window records a health opening, and two
  // racing reads both missed the half-hour check and recorded it twice (owner 2026-12-22, a doubled Audit log line).
  const key = `${slug}/${eventId}/${signupId}`;
  const already = recordReads.get(key);
  if (already) return already;
  const read = (async () => {
    try {
      const r = await moneyFetch<CampRecordRead>(eventsApi(slug, `/${eventId}/camp-signups/signups/${signupId}`));
      return r.ok ? r.data : null;
    } catch {
      return null;
    } finally {
      recordReads.delete(key);
    }
  })();
  recordReads.set(key, read);
  return read;
}
const recordReads = new Map<string, Promise<CampRecordRead | null>>();

// ─── One sign-up's money (Session 4) ───────────────────────────────────────────────────────────────────────────────

const moneyPath = (slug: string, eventId: string, signupId: string) => eventsApi(slug, `/${eventId}/camp-signups/signups/${signupId}/money`);

export type CampMoneyRead = { money: CampClubMoney | null; dispute: DisputeRecord | null };
/** One sign-up's money, read when the window opens and again after a press. */
export function useCampMoney(slug: string, eventId: string, signupId: string) {
  const [read, setRead] = useState<CampMoneyRead | null>(null);
  const [failed, setFailed] = useState(false);
  const reload = useCallback(async () => {
    try {
      const r = await moneyFetch<CampMoneyRead>(moneyPath(slug, eventId, signupId));
      if (r.ok) { setRead(r.data); setFailed(false); } else setFailed(true);
    } catch {
      setFailed(true);
    }
  }, [slug, eventId, signupId]);
  useDeferredLoad(true, reload);
  return { read, failed, reload };
}

/** Mark received · undo it · refund · say no · mark refunded. */
export const sendCampMoney = (slug: string, eventId: string, signupId: string, body: Record<string, unknown>) => send(moneyPath(slug, eventId, signupId), body);

/** One child's receipt, as the club opens it. */
export const campReceiptHref = (slug: string, eventId: string, signupId: string, childKey: string) =>
  `${eventsApi(slug, `/${eventId}/camp-signups/signups/${signupId}/receipt`)}&child=${childKey}`;

// ─── The camp's instructors and helpers (Session 5) ────────────────────────────────────────────────────────────────

export type { CampStaffRead, CampStaffLine, CampStaffPerson } from '@/lib/club-camp-staff-server';

const staffPath = (slug: string, eventId: string, staffId?: string) => eventsApi(slug, `/${eventId}/camp-staff${staffId ? `/${staffId}` : ''}`);

/** The camp page's part: its lines, the People to pick from and C19's count. `held`: the server answered nothing (camps held). */
export function useCampStaff(slug: string, eventId: string) {
  const [read, setRead] = useState<CampStaffRead | null>(null);
  const [failed, setFailed] = useState(false);
  const reload = useCallback(async () => {
    if (!slug) return;
    try {
      const r = await moneyFetch<CampStaffRead>(staffPath(slug, eventId));
      if (r.ok) { setRead(r.data); setFailed(false); } else setFailed(true);
    } catch {
      setFailed(true);
    }
  }, [slug, eventId]);
  useDeferredLoad(!!slug, reload);
  return { read, failed, reload };
}

type StaffSent<T> = { ok: true; value: T } | { ok: false; error: string };
async function staffSend<T>(url: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown): Promise<StaffSent<T>> {
  try {
    const r = await moneyFetch<T & { error?: string }>(url, body === undefined ? { method } : jsonInit(method, body));
    return r.ok ? { ok: true, value: r.data } : { ok: false, error: refusalText(r.data, STAFF_WORDS.say.failed) };
  } catch {
    return { ok: false, error: STAFF_WORDS.say.failed };
  }
}

/** Put a person on the camp: `mailed` is whether the instructor's invite went (null for a helper). */
export const sendCampStaffAdd = (slug: string, eventId: string, body: {
  kind: 'instructor' | 'helper'; personId?: string | null; add?: { first: string; last: string; email: string; under18: boolean } | null;
  sessionIds: string[];
}) => staffSend<{ mailed: boolean | null }>(staffPath(slug, eventId), 'POST', body);

export const sendCampStaffSessions = (slug: string, eventId: string, staffId: string, sessionIds: string[]) =>
  staffSend<{ sessionIds: string[] }>(staffPath(slug, eventId, staffId), 'PATCH', { act: 'sessions', sessionIds });

export const sendCampStaffInviteAgain = (slug: string, eventId: string, staffId: string) =>
  staffSend<{ mailed: boolean }>(staffPath(slug, eventId, staffId), 'PATCH', { act: 'send_again' });

export const sendCampStaffRemove = (slug: string, eventId: string, staffId: string) =>
  staffSend<{ removed: true }>(staffPath(slug, eventId, staffId), 'DELETE');
