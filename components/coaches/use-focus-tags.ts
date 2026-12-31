'use client';
import { useCallback, useEffect, useState } from 'react';
import type { PickableTag } from './TagPicker';
import { followTagIds, rewordPlanTags, type TagChange } from '@/lib/rep-drills';
import type { PracticePlan } from '@/lib/rep-practice-plan';

/**
 * The team's shared 'focus' vocabulary, for any surface that offers a `TagPicker`.
 *
 * ⚠ **Why this exists.** The same twelve lines — fetch the library, POST a new tag, fold the result
 * into local state without duplicating it — were written out independently on the practice plan,
 * the drill library, the template room and the template editor. The SERVER side of this exact
 * vocabulary was just collapsed into one factory for the same reason ("five copies of an auth chain
 * is five places for one to quietly stop checking something"); the client side had simply not
 * followed. A bug fixed in one copy — a duplicate-tag race, a trim rule — has to be found and
 * re-applied in the other three otherwise.
 *
 * ⚠ **It fetches EVERY tag the team has, not just the ones already in use on this screen.** A
 * picker built from what is on screen hides vocabulary a focus area or a template already uses and
 * quietly invites the coach to mint a duplicate — which is the whole drift tags exist to prevent.
 * (The filter CHIPS on a room are derived from what is on screen; that is a different question.)
 *
 * ⚠ **Failure is silent and safe.** If the library cannot be read the picker degrades to "no tags
 * yet" and the thing being edited still saves — losing the vocabulary must never take the surface
 * down with it.
 *
 * @param seed when the caller already received the library on its own GET (the practice plan does),
 *   pass it to skip the extra round trip; the hook still owns creation and local merging.
 */
export function useFocusTags(
  orgSlug: string,
  teamId: string,
  opts: { seed?: PickableTag[]; skipFetch?: boolean } = {},
) {
  return useTeamTagLibrary(orgSlug, teamId, 'focus-tags', opts);
}

/**
 * A focus tag renamed or merged from an open template or circuit (Practice plans Stage 1, Session 1C, fix 4). The server
 * has reworded every stored copy, so the one open here must follow, or its next autosave writes the old word back, or
 * names a tag a merge removed. (A practice's page has its own: a practice that has started keeps the word it was run under.)
 */
export function useFollowFocusTag({ plan, setPlan, tagIds, setTagIds, touch, reload }: {
  plan: PracticePlan;
  setPlan: (next: (plan: PracticePlan) => PracticePlan) => void;
  tagIds: readonly string[];
  setTagIds: (next: (tagIds: string[]) => string[]) => void;
  touch: () => void;
  reload: () => unknown;
}) {
  return (change?: TagChange) => {
    void reload();
    if (!change) return;
    const merged = change.fromId !== change.toId && tagIds.includes(change.fromId);
    if (merged) setTagIds(ids => followTagIds(ids, change));
    const reworded = rewordPlanTags(plan, change).changed;
    if (reworded) setPlan(p => rewordPlanTags(p, change).plan);
    if (merged || reworded) touch();
  };
}

/**
 * The 'staff' vocabulary (mig 266) — real, team-wide, behind the practice plan's staff pickers.
 * ⚠ Rename/merge here also rewrite every plan that used the tag, unlike every kind above it — see
 * `lib/rep-practice-plan-tag-repoint.ts`. Nothing about THIS hook differs; the asymmetry is
 * server-side.
 */
export function useStaffTags(
  orgSlug: string,
  teamId: string,
  opts: { seed?: PickableTag[]; skipFetch?: boolean } = {},
) {
  return useTeamTagLibrary(orgSlug, teamId, 'staff-tags', opts);
}

/** The 'equipment' vocabulary (mig 266) — see `useStaffTags`, same reasoning. */
export function useEquipmentTags(
  orgSlug: string,
  teamId: string,
  opts: { seed?: PickableTag[]; skipFetch?: boolean } = {},
) {
  return useTeamTagLibrary(orgSlug, teamId, 'equipment-tags', opts);
}

/**
 * Shared implementation behind `useFocusTags`/`useStaffTags`/`useEquipmentTags` — one fetch/create/
 * merge-local-state routine for every coach tag library, the client-side half of the same collapse
 * `lib/coach-tag-routes.ts` already did server-side. `routeSegment` is the library's own path
 * segment ('focus-tags', 'staff-tags', 'equipment-tags').
 */
function useTeamTagLibrary(
  orgSlug: string,
  teamId: string,
  routeSegment: string,
  opts: { seed?: PickableTag[]; skipFetch?: boolean } = {},
) {
  const [tags, setTags] = useState<PickableTag[]>(opts.seed ?? []);
  const base = `/api/coaches/${orgSlug}/teams/${teamId}/${routeSegment}`;

  const reload = useCallback(async () => {
    try {
      const res = await fetch(base);
      if (!res.ok) return;
      const json = await res.json();
      setTags(json.tags ?? []);
    } catch { /* the picker degrades to "no tags yet"; the edit still saves */ }
  }, [base]);

  const { skipFetch } = opts;
  useEffect(() => {
    if (skipFetch) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(base);
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled) setTags(json.tags ?? []);
      } catch { /* as above */ }
    })();
    return () => { cancelled = true; };
  }, [base, skipFetch]);

  /**
   * Mint one. ⚠ Returns null rather than throwing on refusal — the picker treats that as "not
   * created" and leaves the coach's typing in place. The server answers 409 on a name that already
   * exists (case-insensitively), which is the guard that makes "Hitting" and "hitting" impossible.
   */
  const createTag = useCallback(async (name: string, opts?: { userId?: string }): Promise<PickableTag | null> => {
    // `userId` (staff only, mig 303): mint the word already linked to a person — the picker's
    // "People on this team" path. The route proves the person is on the team's staff.
    const res = await fetch(base, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(opts?.userId ? { name, userId: opts.userId } : { name }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const tag: PickableTag = json.tag;
    setTags(prev => (prev.some(t => t.id === tag.id) ? prev : [...prev, tag]));
    return tag;
  }, [base]);

  return { tags, setTags, createTag, reload };
}
