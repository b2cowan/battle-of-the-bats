import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { staffDeadline, staffTakeOffOpen } from './club-photo-staff-clock';
import { forgetClubNews, newsPostTitles } from './club-news-server';
import { finishShown } from './club-trophies-words';
import type { TrophyFinish } from './club-trophies-rules';
import { fetchAll } from './supabase-paging';
import { formatStoredDate, isCalendarDate, orgDayKey, tournamentToday } from './timezone';
import { GONE, openRequestOf, reasonOf, SAY_WHY, type StaffEmailActor, type StaffFail } from './club-staff-takedown';
import { isUuid } from './utils';

/**
 * OUR STAFF TAKE A NEWS POST OR A TROPHY OFF A CLUB'S SITE (Club Website Stage 8 follow-ups, Phase D, Session 2; T17, D1, D2;
 * mig 623). The photo and Instagram steps' shape (`lib/club-photos-staff.ts`, `lib/club-news-instagram-server.ts`):
 *   Step 1  TELL THE CLUB: the club sees it in the product (Session 3 draws its notice); nobody is emailed by the product, our
 *           staff write to the club's owner by hand (D2). The urgent tick tells AND takes it off in one step.
 *   Step 2  TAKE IT OFF: only after the 10th day (the photo clock; the database keeps a ten-day floor too).
 *   Put it back: our staff only, on a recorded reason (D1). An item we took off goes back where it was; one we never took off
 *           (the club acted, or it was a draft) is only released, and the club decides (owner 2026-12-09, Q2).
 * THE HOLD STARTS AT TELL (owner 2026-12-09, Q1): from then until our put back, nothing the club presses brings the item back on
 * the site; the database refuses it on the tables themselves (mig 623), whatever route writes.
 * ⚠ NEVER KEPT: the parent's name, the child's name, or a copy of the words. The request keeps which item, the dates and which
 * staff member; staff READ the words live here, to check them, and nothing of them is stored or written to the Story.
 */

const REQUEST_COLUMNS = 'id, item_kind, news_post_id, trophy_id, parent_wrote_on, told_at, told_by_email, urgent, taken_off_at, taken_off_by_email, put_back_at';

export type SiteItemKind = 'news_post' | 'trophy';

type RequestRow = {
  id: string; item_kind: SiteItemKind; news_post_id: string | null; trophy_id: string | null; parent_wrote_on: string;
  told_at: string; told_by_email: string; urgent: boolean; taken_off_at: string | null; taken_off_by_email: string | null;
  put_back_at: string | null;
};

/** A News post or a trophy as staff pick it in step 1, and read it in step 2 (`words`: what it says today, read live). */
export interface StaffSiteItem {
  kind: SiteItemKind;
  id: string;
  /** "News post, Dec 2: “Great week for our U13s”" · "Trophy: 2026 Champions, Spring Classic". */
  name: string;
  /** "On the News page since Dec 2" · "A draft" · "Taken down on Dec 5" · "On the trophy case since Nov 30" · "Hidden". */
  sub: string;
  up: boolean;
  /** Not on the site: how, and since when (null when it is up). */
  off: { how: StaffOffHow; at: string | null } | null;
  /** What it says now, for staff to check (never stored). */
  words: { title: string; body: string | null };
}
/** How an item is off the site: the club took it down or hid it, the win rule took it down, it is a draft, or ours. */
export type StaffOffHow = 'club_took_down' | 'club_hid' | 'win_rule' | 'draft' | 'staff' | 'deleted';

/** waiting: inside the 10 days · ready: after them · club_acted: off the site without us (taken down, hidden, a draft, or
 *  deleted: the hold stays until released) · taken_off: ours, can go back. */
export type StaffSiteState = 'waiting' | 'ready' | 'club_acted' | 'taken_off';
export interface StaffSiteRequest {
  id: string; kind: SiteItemKind; itemId: string | null; item: StaffSiteItem | null; state: StaffSiteState;
  toldAt: string; toldBy: string; deadline: string; urgent: boolean; takenOffAt: string | null; takenOffBy: string | null;
}

/** What the Story records: which kind and the item's id; never a person, never the words. */
export interface StaffSiteFacts { kind: SiteItemKind; itemId: string | null }

/** A stored time as the club's day, "Dec 2"; the year only when it is not this one. */
const monthDay = (iso: string | null): string => {
  if (!iso) return '';
  const key = orgDayKey(iso);
  return formatStoredDate(key, { withYear: key.slice(0, 4) !== tournamentToday().slice(0, 4) });
};

async function openRequests(orgId: string): Promise<RequestRow[]> {
  return fetchAll<RequestRow>((from, to) => supabaseAdmin.from('club_site_staff_requests').select(REQUEST_COLUMNS)
    .eq('org_id', orgId).is('put_back_at', null).order('id').range(from, to));
}

type PostRow = { id: string; kind: string; state: string; headline: string | null; details: string | null; own_line: string | null;
  taken_down_reason: string | null; posted_at: string | null; created_at: string; taken_down_at: string | null };
type TrophyRow = { id: string; year: number; event_name: string; team_name: string; finish: TrophyFinish; finish_text: string | null;
  state: string; created_at: string; hidden_at: string | null; hidden_by_staff: boolean };

/** The club's News posts that carry its words (a club post, or a win and its own line) and its trophies: on the site first, then
 *  drafts, taken-down posts and hidden trophies. A skipped win (never on the site, no words) and Tryouts/Spots (no words) are
 *  left out. */
async function readItems(orgId: string): Promise<StaffSiteItem[]> {
  const [posts, trophies] = await Promise.all([
    fetchAll<PostRow>((from, to) => supabaseAdmin.from('news_posts')
      .select('id, kind, state, headline, details, own_line, taken_down_reason, posted_at, created_at, taken_down_at')
      .eq('org_id', orgId).in('kind', ['club', 'win']).order('id').range(from, to)),
    fetchAll<TrophyRow>((from, to) => supabaseAdmin.from('club_trophies')
      .select('id, year, event_name, team_name, finish, finish_text, state, created_at, hidden_at, hidden_by_staff')
      .eq('org_id', orgId).order('id').range(from, to)),
  ]);
  const kept = posts.filter(p => p.taken_down_reason !== 'skipped');
  const titles = await newsPostTitles(orgId, kept.map(p => p.id));
  const items: Array<StaffSiteItem & { at: string }> = [];
  for (const p of kept) {
    const title = titles.get(p.id)?.title;
    if (!title) continue; // a win whose game is gone: nothing to name, nothing on any page
    const day = monthDay(p.posted_at ?? p.created_at);
    const up = p.state === 'on_site';
    const how: StaffOffHow = p.state === 'draft' ? 'draft' : p.taken_down_reason === 'staff' ? 'staff'
      : p.taken_down_reason === 'club' ? 'club_took_down' : 'win_rule';
    items.push({
      kind: 'news_post', id: p.id, up, at: p.posted_at ?? p.created_at,
      off: up ? null : { how, at: p.state === 'draft' ? null : p.taken_down_at },
      name: `News post, ${day}: “${title}”`,
      sub: up ? `On the News page since ${day}` : p.state === 'draft' ? 'A draft' : `Taken down on ${monthDay(p.taken_down_at)}`,
      words: { title, body: p.kind === 'club' ? p.details : p.own_line },
    });
  }
  for (const t of trophies) {
    const up = t.state === 'on_site';
    const title = `${t.year} ${finishShown(t.finish, t.finish_text)}, ${t.event_name}`;
    items.push({
      kind: 'trophy', id: t.id, up, at: t.created_at,
      off: up ? null : { how: t.hidden_by_staff ? 'staff' : 'club_hid', at: t.hidden_at },
      name: `Trophy: ${title}`,
      sub: up ? `On the trophy case since ${monthDay(t.created_at)}` : `Hidden since ${monthDay(t.hidden_at)}`,
      words: { title, body: t.team_name },
    });
  }
  // On the site first (News before trophies, newest first), then the rest the same way.
  items.sort((a, b) => (a.up !== b.up ? (a.up ? -1 : 1) : a.kind !== b.kind ? (a.kind === 'news_post' ? -1 : 1) : b.at.localeCompare(a.at)));
  return items;
}

/** The item a request points at (null once the club deleted it). */
const itemIdOf = (r: Pick<RequestRow, 'item_kind' | 'news_post_id' | 'trophy_id'>): string | null =>
  (r.item_kind === 'news_post' ? r.news_post_id : r.trophy_id);

/** The door's data: the club's items and its open requests. */
export async function staffSiteDoor(orgId: string, today: string = tournamentToday()): Promise<{ items: StaffSiteItem[]; requests: StaffSiteRequest[] }> {
  const [items, open] = await Promise.all([readItems(orgId), openRequests(orgId)]);
  const byId = new Map(items.map(i => [i.id, i]));
  const requests = open.map((r): StaffSiteRequest => {
    const itemId = itemIdOf(r);
    const item = itemId ? byId.get(itemId) ?? null : null;
    const deadline = staffDeadline(r.told_at);
    return {
      id: r.id, kind: r.item_kind, itemId, item,
      state: r.taken_off_at ? 'taken_off' : !item?.up ? 'club_acted' : staffTakeOffOpen(deadline, today) ? 'ready' : 'waiting',
      toldAt: r.told_at, toldBy: r.told_by_email, deadline, urgent: r.urgent, takenOffAt: r.taken_off_at, takenOffBy: r.taken_off_by_email,
    };
  });
  return { items, requests };
}

/**
 * Does the Access tab draw this door's link? The same answer as `staffSiteDoor`'s `door` (any News post that carries the club's
 * words, any trophy, or any open request), found by asking whether one exists rather than reading them all. A club post carries
 * words when it has a headline; a win only when its game is still there, so wins are asked last, and only when nothing else answered.
 */
export async function staffSiteDoorProbe(orgId: string): Promise<boolean> {
  const one = async (query: PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>): Promise<boolean> => {
    const { data, error } = await query;
    if (error) throw error;
    return !!data?.length;
  };
  const notSkipped = 'taken_down_reason.is.null,taken_down_reason.neq.skipped';
  const [request, trophy, clubPost] = await Promise.all([
    one(supabaseAdmin.from('club_site_staff_requests').select('id').eq('org_id', orgId).is('put_back_at', null).limit(1)),
    one(supabaseAdmin.from('club_trophies').select('id').eq('org_id', orgId).limit(1)),
    one(supabaseAdmin.from('news_posts').select('id').eq('org_id', orgId).eq('kind', 'club').not('headline', 'is', null).neq('headline', '')
      .or(notSkipped).limit(1)),
  ]);
  if (request || trophy || clubPost) return true;
  const wins = await fetchAll<{ id: string }>((from, to) => supabaseAdmin.from('news_posts').select('id')
    .eq('org_id', orgId).eq('kind', 'win').or(notSkipped).order('id').range(from, to));
  return wins.length > 0 && (await newsPostTitles(orgId, wins.map(w => w.id))).size > 0;
}

type Actor = StaffEmailActor;
type Fail = StaffFail;

const isKind = (v: unknown): v is SiteItemKind => v === 'news_post' || v === 'trophy';

/** Step 1: tell the club (urgent: and take it off at once, in the same database step). */
export async function tellClubSiteItem(orgId: string, actor: Actor,
  body: { kind?: unknown; itemId?: unknown; parentWroteOn?: unknown; reason?: unknown; urgent?: unknown },
  today: string = tournamentToday()): Promise<{ ok: true; facts: StaffSiteFacts; takenOff: boolean; deadline: string } | Fail> {
  const reason = reasonOf(body.reason);
  if (!reason) return SAY_WHY;
  const wrote = typeof body.parentWroteOn === 'string' ? body.parentWroteOn : '';
  if (!isCalendarDate(wrote) || wrote > today) return { ok: false, status: 400, error: 'Pick the day the parent wrote, today or earlier.' };
  if (!isKind(body.kind) || !isUuid(body.itemId)) return { ok: false, status: 400, error: 'Pick the News post or trophy.' };
  const { data, error } = await supabaseAdmin.rpc('club_site_staff_tell', {
    p_org_id: orgId, p_kind: body.kind, p_item_id: body.itemId, p_parent_wrote_on: wrote, p_email: actor.email,
    p_reason: reason, p_urgent: body.urgent === true,
  });
  if (error) throw error;
  if (data === 'open') return { ok: false, status: 409, error: 'This one already has an open request. Reload the window.' };
  if (data === 'gone') return { ok: false, status: 409, error: 'That item is no longer on the club’s site. Reload the window.' };
  const takenOff = data === 'taken_off';
  if (body.kind === 'news_post') forgetClubNews(orgId);
  return { ok: true, facts: { kind: body.kind, itemId: body.itemId }, takenOff, deadline: staffDeadline(new Date().toISOString()) };
}

async function requestOf(orgId: string, requestId: unknown): Promise<RequestRow | null> {
  if (!isUuid(requestId)) return null;
  const { data, error } = await supabaseAdmin.from('club_site_staff_requests').select(REQUEST_COLUMNS)
    .eq('org_id', orgId).eq('id', requestId).maybeSingle();
  if (error) throw error;
  return (data as RequestRow | null) ?? null;
}

const openRequest = (orgId: string, body: { requestId?: unknown; reason?: unknown }) => openRequestOf((id) => requestOf(orgId, id), body);

const factsOf = (r: RequestRow): StaffSiteFacts => ({ kind: r.item_kind, itemId: itemIdOf(r) });

/** Step 2: take it off, only after the 10th day. */
export async function takeSiteItemOff(orgId: string, actor: Actor, body: { requestId?: unknown; reason?: unknown },
  today: string = tournamentToday()): Promise<{ ok: true; facts: StaffSiteFacts } | Fail> {
  const got = await openRequest(orgId, body);
  if ('ok' in got) return got;
  const { r, reason } = got;
  if (r.taken_off_at) return { ok: false, status: 409, error: 'It is already off the site. Reload the window.' };
  if (!staffTakeOffOpen(staffDeadline(r.told_at), today)) return { ok: false, status: 409, error: 'The club still has its 10 days.' };
  const { data, error } = await supabaseAdmin.rpc('club_site_staff_take_off', { p_request_id: r.id, p_email: actor.email, p_reason: reason });
  if (error) throw error;
  if (data === 'too_soon') return { ok: false, status: 409, error: 'The club still has its 10 days.' };
  if (data === 'already_off') return { ok: false, status: 409, error: 'It is already off the site. Nothing to take off.' };
  if (data !== 'taken_off') return { ok: false, status: 409, error: 'It is already off the site. Reload the window.' };
  if (r.item_kind === 'news_post') forgetClubNews(orgId);
  return { ok: true, facts: factsOf(r) };
}

/** Our staff end the hold: put back an item we took off, or release one we never did (Q2). */
export async function putSiteItemBack(orgId: string, actor: Actor, body: { requestId?: unknown; reason?: unknown }):
  Promise<{ ok: true; facts: StaffSiteFacts; outcome: 'put_back' | 'not_a_win' | 'released' } | Fail> {
  const got = await openRequest(orgId, body);
  if ('ok' in got) return got;
  const { r, reason } = got;
  const { data, error } = await supabaseAdmin.rpc('club_site_staff_put_back', { p_request_id: r.id, p_email: actor.email, p_reason: reason });
  if (error) throw error;
  if (data !== 'put_back' && data !== 'not_a_win' && data !== 'released') return GONE;
  if (r.item_kind === 'news_post') forgetClubNews(orgId);
  return { ok: true, facts: factsOf(r), outcome: data };
}
