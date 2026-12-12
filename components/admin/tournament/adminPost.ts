/**
 * POST to an admin route; throws with the route's own words when it refuses (the record's helper, shared once the sealed
 * record's site question needed it too — Phase E). The caller shows the message; `fallback` is said when the route sent none.
 */
export async function adminPost(path: string, body: unknown, fallback: string, signal?: AbortSignal): Promise<void> {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
  const json = await res.json().catch(() => null) as { error?: string } | null;
  if (!res.ok) throw new Error(json?.error ?? fallback);
}
