'use client';
import { useEffect, useState } from 'react';

/**
 * Is the club's photo shelf open on this team, does this coach hold "Send photos to the club", and how many of the team's
 * photos show now (Club Website Stage 3, Session 3D)? Read by every door: the glance row, a game's "On this event" row, a
 * tournament record's header, the staff sheet's switch. `null` while it loads, when the read fails, or with no team (a door
 * that doesn't apply passes none): a door that can't tell stays absent.
 *
 * One read per team for 30 seconds, shared by every door on screen. A failed read is not kept, so a blip doesn't hide the
 * doors until the next one.
 */
export interface TeamPhotoShelf { open: boolean; club?: string; canSend?: boolean; onSite?: number }

const cache = new Map<string, { at: number; value: Promise<TeamPhotoShelf | null> }>();
const FRESH_MS = 30_000;

function readTeamPhotoShelf(orgSlug: string, teamId: string): Promise<TeamPhotoShelf | null> {
  const key = `${orgSlug}/${teamId}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < FRESH_MS) return hit.value;
  const value = fetch(`/api/coaches/${orgSlug}/teams/${teamId}/photos`)
    .then(r => (r.ok ? (r.json() as Promise<TeamPhotoShelf>) : null))
    .catch(() => null)
    .then(v => { if (!v) cache.delete(key); return v; });
  cache.set(key, { at: Date.now(), value });
  return value;
}

/** Read afresh next time: after a send or a take-off changes what the team's doors show. */
export function forgetTeamPhotoShelf(orgSlug: string, teamId: string): void {
  cache.delete(`${orgSlug}/${teamId}`);
}

export function useTeamPhotoShelf(orgSlug: string, teamId: string | null | undefined): TeamPhotoShelf | null {
  const [shelf, setShelf] = useState<TeamPhotoShelf | null>(null);
  useEffect(() => {
    if (!teamId) return;
    let live = true;
    void readTeamPhotoShelf(orgSlug, teamId).then(v => { if (live) setShelf(v); });
    return () => { live = false; };
  }, [orgSlug, teamId]);
  return teamId ? shelf : null;
}
