'use client';
/**
 * PEOPLE'S READS AND WRITES (Board Ready Stage 3, Session 1). One read for the place (`usePeople`), one for a person
 * (`usePerson`), and every press through `send`, so a refusal is always the server's sentence.
 */
import { useCallback, useEffect, useState } from 'react';
import { useOrg } from '@/lib/org-context';
import { jsonInit, moneyFetch, refusalText } from '@/lib/money-fetch';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';
import type { DuplicatePair, PersonView } from '@/lib/club-people-model';
import type { DocumentTypesRead } from '@/lib/club-document-types-server';
import type { DocumentsTabRead, PersonDocumentsRead } from '@/lib/club-people-documents-server';
import { picksFromLevels, teamPickOneOptions } from '@/lib/team-order';
import { TEAM_STRUCTURE_WORDS as TW } from '@/lib/team-structure-words';

// The server's own shapes (a type import is erased: nothing server-side reaches the page).
import type { PeopleRead, WhereOption } from '@/lib/club-people-server';
export type { PeopleRead, RoleNameRow, WhereOption } from '@/lib/club-people-server';

/** The Where picker's choices (the team picker standard, Team Structure Stage 3b item 4): "Not a team", then the house
 *  league and its teams, then the rep teams in the club's one order under their level headings. `kept`: a place no longer
 *  offered (a finished season's team) that a role still sits on, named by its saved words. */
export function whereChoices(where: readonly WhereOption[], kept?: { value: string; label: string } | null) {
  const rep = where.filter(w => w.kind === 'rteam');
  const repOptions = teamPickOneOptions(picksFromLevels(rep.map(w => w.team ?? { id: w.value.slice(6), name: w.label, levelId: null, level: null })), TW.noLevel)
    .map(o => ({ ...o, id: `rteam:${o.id}`, group: o.group ?? W.where.rep }));
  return [
    { id: '', label: W.add.nowhere },
    ...(kept ? [{ id: kept.value, label: kept.label }] : []),
    // House league under one heading per season (four running seasons read as one 40-row run before; the /ux pass at 390).
    ...where.filter(w => w.kind !== 'rteam').map(w => ({ id: w.value, label: w.label, group: w.seasonName ?? W.where.league })),
    ...repOptions,
  ];
}
/** `canDelete`: may delete this person and their saved files (saved files on and no level limit); `scoped`: a member limited to some
 *  levels, who adds no role, changes no role and deletes nothing (Club seats Stage 3, ruling 2). */
export interface PersonRead extends PeopleRead { person: PersonView; canOpenFiles?: boolean; canDelete?: boolean; scoped?: boolean }

export const peopleApi = (slug: string, path = '') => `/api/admin/people${path}?orgSlug=${encodeURIComponent(slug)}`;

function useRead<T>(path: (slug: string) => string | null) {
  const { currentOrg } = useOrg();
  const slug = currentOrg?.slug ?? '';
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const url = slug ? path(slug) : null;
  const reload = useCallback(async () => {
    if (!url) return;
    const r = await moneyFetch<T>(url);
    if (!r.ok) { setError(refusalText(r.data, W.list.loadFailed)); return; }
    setError(null);
    setData(r.data);
  }, [url]);
  useEffect(() => { void reload(); }, [reload]);
  return { slug, data, error, reload };
}

export const usePeople = () => useRead<PeopleRead>(slug => peopleApi(slug));
export const usePerson = (id: string) => useRead<PersonRead>(slug => peopleApi(slug, `/${encodeURIComponent(id)}`));
export const useDocumentTypes = () => useRead<DocumentTypesRead>(slug => peopleApi(slug, '/document-types'));
export const usePersonDocuments = (id: string) => useRead<PersonDocumentsRead>(slug => peopleApi(slug, `/${encodeURIComponent(id)}/documents`));
export const useDocumentsTab = () => useRead<DocumentsTabRead>(slug => peopleApi(slug, '/documents'));
export const useDuplicatePairs = () => useRead<{ pairs: DuplicatePair[] }>(slug => peopleApi(slug, '/duplicates'));

export type Sent<T = Record<string, unknown>> = { ok: true; data: T } | { ok: false; status: number; error: string; code: string | null };

export async function send<T = Record<string, unknown>>(url: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown): Promise<Sent<T>> {
  try {
    const init = body instanceof FormData ? { method, body } : body === undefined ? { method } : jsonInit(method, body);
    const r = await moneyFetch<T>(url, init);
    if (r.ok) return { ok: true, data: r.data };
    const code = (r.data as { code?: unknown })?.code;
    return { ok: false, status: r.status, error: refusalText(r.data, W.add.saveFailed), code: typeof code === 'string' ? code : null };
  } catch {
    return { ok: false, status: 0, error: W.add.saveFailed, code: null };
  }
}
