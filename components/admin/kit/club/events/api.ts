'use client';
/**
 * EVENTS' READS AND WRITES (Board Ready Stage 5, Part 1). One read for the list and one for an event, and every press through
 * `send`, so a refusal is the server's sentence (with its field words when it names fields) and a failure to reach it is the
 * one "That didn't save" line.
 */
import { useCallback, useEffect, useState } from 'react';
import { useOrg } from '@/lib/org-context';
import { jsonInit, moneyFetch, refusalText } from '@/lib/money-fetch';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import type { ClubEvent, ClubEventDraft, EventFieldErrors } from '@/lib/club-events';
import type { HeldLine } from '@/lib/club-event-field-time';
import type { EventListing, ListingOptions } from '@/lib/club-event-listing';
import type { ClubVenueOption } from '@/lib/types';
import type { MoveDraft } from '@/lib/club-event-move';
import { MOVE_WORDS as MV } from '@/lib/club-event-move-words';
import type { ClubShutReason, PaidShutReason } from '@/lib/club-event-shut';

export type EventVenue = ClubVenueOption;

/** A venue just added from "＋ Add a venue", put in the Where list in its name order. */
export const withVenue = (venues: readonly EventVenue[], v: EventVenue): EventVenue[] =>
  [...venues.filter(x => x.id !== v.id), v].sort((a, b) => a.name.localeCompare(b.name));

export const eventsApi = (slug: string, path = '') => `/api/admin/events${path}?orgSlug=${encodeURIComponent(slug)}`;
export const eventsQuery = (slug: string) => `orgSlug=${encodeURIComponent(slug)}`;

/** The list's read: every event, the Where list's venues and the club's day. `error` is the one load-failure line. */
export function useClubEvents() {
  const { currentOrg } = useOrg();
  const slug = currentOrg?.slug ?? '';
  const [data, setData] = useState<{ events: ClubEvent[]; venues: EventVenue[]; today: string; shut?: ClubShutReason | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    if (!slug) return;
    try {
      const r = await moneyFetch<{ events: ClubEvent[]; venues: EventVenue[]; today: string; shut?: ClubShutReason | null }>(eventsApi(slug));
      if (!r.ok) { setError(W.list.loadFailed); return; }
      setError(null);
      setData(r.data);
    } catch {
      setError(W.list.loadFailed);
    }
  }, [slug]);
  useEffect(() => { void reload(); }, [reload]);
  return { slug, data, error, reload, setData };
}

/** One event as its page reads it: the event, the Where list, and (Part 2) its field time and ruling 12's closed line. */
export type EventRead = {
  event: ClubEvent; venues: EventVenue[];
  fieldTime?: HeldLine[]; closed?: string | null;
  /** Session 3: the page's Listed on lines ([] = nothing listed). */
  listedOn?: string[];
  /** Part 3: the event's page inside the club's site, `/events/{slug}` (null: a Club staff event that was never Everyone). */
  publicPath?: string | null;
  /** Part 3 Session 3: the Sign-up card's question names (never an answer). */
  signupQuestions?: { label: string; asked: 'per_subject' | 'once'; health: boolean }[];
  /** Why a family would be refused now (lib/club-event-shut.ts), or null. */
  shut?: PaidShutReason | null;
  /** Session 4B Session 2 (ruling 1): the sign-ups a move would tell (paid events open, a live Everyone event), or null. */
  standing?: { signups: number; priced: number; familyFee: boolean; payingNow: number; teams: number; teamsNotAnswered: string[]; promised: number; teamsPromised: number } | null;
  /** Board Ready Stage 7 (C14): a camp's GST/HST fact while the club is registered (null otherwise, and on every other kind). */
  campTax?: { rate: { name: 'GST' | 'HST'; bp: number } | null; /** Session 4: someone has paid, so the choice is held. */ locked: boolean } | null;
};

/** One event's read. `missing` = not this club's, or deleted. */
export function useClubEvent(eventId: string) {
  const { currentOrg } = useOrg();
  const slug = currentOrg?.slug ?? '';
  const [data, setData] = useState<EventRead | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    if (!slug) return;
    try {
      const r = await moneyFetch<EventRead>(eventsApi(slug, `/${eventId}`));
      if (r.status === 404) { setMissing(true); return; }
      if (!r.ok) { setError(W.list.loadFailed); return; }
      setError(null);
      setData(r.data);
    } catch {
      setError(W.list.loadFailed);
    }
  }, [slug, eventId]);
  useEffect(() => { void reload(); }, [reload]);
  return { slug, data, missing, error, reload, setData };
}

export type EventSent = { ok: true; event: ClubEvent | null; letGo: string | null } | { ok: false; status: number; error: string; fieldErrors: EventFieldErrors };

export async function sendEvent(url: string, method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', body?: ClubEventDraft | (ClubEventDraft & { slotIds: string[]; listing: EventListing }) | { take: string[] } | { letGo: string[] }, signal?: AbortSignal): Promise<EventSent> {
  try {
    const init = body === undefined ? { method } : jsonInit(method, body);
    const r = await moneyFetch<{ event?: ClubEvent; fieldErrors?: EventFieldErrors; letGo?: string | null }>(url, { ...init, signal });
    if (r.ok) return { ok: true, event: r.data.event ?? null, letGo: r.data.letGo ?? null };
    return { ok: false, status: r.status, error: refusalText(r.data, W.say.failed), fieldErrors: r.data.fieldErrors ?? {} };
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    return { ok: false, status: 0, error: W.say.failed, fieldErrors: {} };
  }
}

/** What a paid event's cancel did with its money (the route's CancelResult, less the event): the after-the-press window's rows. */
export type CancelMoney = {
  refunded: { n: number; cents: number }; couldnt: { n: number; cents: number }; onItsWay: number;
  direct: { n: number; cents: number }; clearing: { n: number; cents: number }; held: number;
  /** Online payments Stage 1 Session B (O0-1): refunds held while the payer's bank disputes the payment. */
  waitsForDispute: { n: number; cents: number };
  /** Part 5 Session 3 part 4 (mig 641): the team lists the cancel ended, and how many teams were told (`failed` names the rest). */
  teams?: { n: number; paid: { n: number; cents: number }; sent: { n: number; cents: number }; told: number; failed: string[] };
};

/** Cancel, or put it back (ruling 11): what was emailed (`notices`, null when nobody was to be told), or that the emails
 *  didn't go; or the refusal's words. */
export async function sendCancel(slug: string, eventId: string, cancelled: boolean):
  Promise<{ ok: true; notices: { sent: number; failed: number } | null; noticesFailed: boolean; money: CancelMoney | null } | { ok: false; error: string }> {
  try {
    const r = await moneyFetch<Partial<CancelMoney> & { notices?: { sent: number; failed: number } | null; noticesFailed?: boolean }>(
      eventsApi(slug, `/${eventId}/cancel`), jsonInit('POST', { cancelled }));
    // Session 4A: a paid event's cancel answers with what its money did (present only when the money's own door answered).
    const money = r.ok && r.data.refunded ? r.data as CancelMoney : null;
    return r.ok ? { ok: true, notices: r.data.notices ?? null, noticesFailed: !!r.data.noticesFailed, money } : { ok: false, error: refusalText(r.data, W.say.failed) };
  } catch {
    return { ok: false, error: W.say.failed };
  }
}

/** Session 4B Session 2 (ruling 1): Move this event — the event as it now is and the page's notice, or the refusal (its field
 *  words when it names a field). `refundAll`: the window's full-refund tick (mig 648). */
export async function sendMove(slug: string, eventId: string, draft: MoveDraft, refundAll: boolean):
  Promise<{ ok: true; event: ClubEvent; notice: { tone: 'good' | 'bad'; text: string } } | { ok: false; error: string; fieldErrors: EventFieldErrors }> {
  try {
    const r = await moneyFetch<{ event: ClubEvent; notice: { tone: 'good' | 'bad'; text: string }; fieldErrors?: EventFieldErrors }>(
      eventsApi(slug, `/${eventId}/move`), jsonInit('POST', { ...draft, refundAll }));
    return r.ok ? { ok: true, event: r.data.event, notice: r.data.notice } : { ok: false, error: refusalText(r.data, MV.window.refuse.failed), fieldErrors: r.data.fieldErrors ?? {} };
  } catch {
    return { ok: false, error: MV.window.refuse.failed, fieldErrors: {} };
  }
}

/** Session 3: save an event's whole listing while editing (ruling 13). The listing as stored and the window's options, or the refusal's words. */
export async function sendListing(slug: string, eventId: string, listing: EventListing):
  Promise<{ ok: true; listing: EventListing; options: ListingOptions } | { ok: false; error: string }> {
  try {
    const r = await moneyFetch<{ listing: EventListing; options: ListingOptions }>(eventsApi(slug, `/${eventId}/listing`), jsonInit('PUT', { listing }));
    return r.ok ? { ok: true, listing: r.data.listing, options: r.data.options } : { ok: false, error: refusalText(r.data, W.say.failed) };
  } catch {
    return { ok: false, error: W.say.failed };
  }
}

/** Part 5 Session 2 (ruling 35): when the club finishes editing (Done editing, the window's close, Add event), each team newly
 *  offered is told once. Fire and forget, kept alive through a navigation: a failed tell is tried again at the next finish. */
export function tellOfferedTeams(slug: string, eventId: string): void {
  try {
    void fetch(eventsApi(slug, `/${eventId}/teams`), { ...jsonInit('POST', { act: 'tell' }), keepalive: true }).catch(() => undefined);
  } catch { /* the next finish tries again */ }
}

/** Part 5 Session 2: Remind the coach (ruling 35) and Remove a name (drawing tab 6). The refusal's words, or null. */
export async function sendTeamAct(slug: string, eventId: string, body: { act: 'remind'; teamId: string }
  | { act: 'take_off_person'; signupId: string; personId: string; expectCents?: number }
  | { act: 'answer_request'; requestId: string; yes: boolean; expectCents?: number }):
  Promise<{ failed: string | null; notTold: boolean }> {
  try {
    const r = await moneyFetch<{ ok?: true; notTold?: boolean; error?: string }>(eventsApi(slug, `/${eventId}/teams`), jsonInit('POST', body));
    return r.ok ? { failed: null, notTold: !!r.data.notTold } : { failed: refusalText(r.data, W.say.failed), notTold: false };
  } catch {
    return { failed: W.say.failed, notTold: false };
  }
}
