'use client';
/**
 * The club's Photos tab, the browser half's shared pieces (Club Website Stage 3, Session 3E): the routes' addresses, the date
 * lines and the "sent 12 days ago" sentence. Types come from the server modules as types only.
 */
import { daysBetweenDateStrings, formatStoredDate, orgDayKey, tournamentToday } from '@/lib/timezone';
import { CLUB_PHOTO_WORDS as W, PHOTO_LABEL_WORDS, PHOTO_NO_GAME, sentAgo, type CoachPhotoEventKind, type PhotoLabel } from '@/lib/club-photo-words';

export const photosApi = (orgSlug: string, path = '', params: Record<string, string> = {}): string => {
  const q = new URLSearchParams({ orgSlug, ...params });
  return `/api/admin/photos${path}?${q.toString()}`;
};
export const photoImg = (orgSlug: string, photoId: string, preview = true): string =>
  photosApi(orgSlug, `/${photoId}`, preview ? { size: 'preview' } : {});

export async function postJson(url: string, body: unknown): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({})) as Record<string, unknown>;
  return { ok: res.ok, status: res.status, data };
}

/** "Nov 27" (this year's dates read without one, as the drawings do). */
export const day = (key: string | null | undefined): string => formatStoredDate(key ?? null, { withYear: false });
/** "Feb 25, 2027" (a clear date always says its year). */
export const dayWithYear = (key: string | null | undefined): string => formatStoredDate(key ?? null);

/** "today", "12 days ago", "3 weeks ago", "on Nov 2". */
export function agoText(at: string): string {
  const key = orgDayKey(at);
  return sentAgo(daysBetweenDateStrings(key, tournamentToday()), day(key));
}

/** A group's title: "Whitecliff game, Nov 25", "Fall Classic", "No game, Nov 26". */
export function groupTitle(g: { kind: CoachPhotoEventKind; label: string; on: string | null }): string {
  if (g.kind === 'tournament') return g.label || 'Tournament';
  if (g.kind === 'game') return g.on ? W.gameTitle(g.label, day(g.on)) : g.label;
  return g.on ? W.noGameTitle(day(g.on)) : PHOTO_NO_GAME;
}

/** A shelf photo's title: 'Team photo' for a team photo, a no-team photo's label, else its group's title. */
export function shelfTitle(r: { kind: CoachPhotoEventKind; label: string; on: string | null; photoLabel: PhotoLabel | null }): string {
  if (r.photoLabel === 'team_photo') return W.teamPhotoTitle;
  if (r.kind === 'none' && r.photoLabel) return PHOTO_LABEL_WORDS[r.photoLabel];
  return groupTitle(r);
}
