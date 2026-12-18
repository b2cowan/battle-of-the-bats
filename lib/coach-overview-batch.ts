import { matchOverviewPart, type OverviewPartAnswer } from './coach-overview-parts';

/**
 * The coach overview's batcher (Lighter page loads Stage 4b; docs/projects/active/PAGE_LOAD_COST_PLAN.md).
 *
 * `overviewFetch(url)` stands in for `fetch(url)` at the overview's panel calls and answers with the same `Response` the
 * route would give. Calls for the overview's parts (`lib/coach-overview-parts.ts`) made in the same instant — the setup
 * strip's `Promise.all`, the next event's effects in one commit — go to the server as ONE call
 * (`…/overview?part=…`), which runs each part's own route; each caller gets its part back as a `Response` with the
 * route's status and body, so every caller's code (its `res.ok`, its 403 path, its `res.json()`) is unchanged.
 *
 * Falls back to the part's own call whenever the one call is not possible or did not answer that part: one part alone,
 * the call failing (nobody signed in, the club's plan stopped, too many parts, the network), or a part missing from the
 * answer. So the worst case is today's behaviour plus one call.
 *
 * ⚠ Nothing is kept: the queue holds requests for one microtask and is emptied when it sends; every answer is read
 * fresh, and a refresh after a change (a lone call) goes to the part's own route, as before.
 */
type Waiting = { part: string; url: string; resolve: (res: Response) => void; reject: (err: unknown) => void };

const TEAM_PATH = /^(\/api\/coaches\/[^/?#]+\/teams\/[^/?#]+)\/(.+)$/;
const pending = new Map<string, Waiting[]>();

export function overviewFetch(url: string): Promise<Response> {
  const m = TEAM_PATH.exec(url);
  if (!m || !matchOverviewPart(m[2])) return fetch(url);
  const [, base, part] = m;
  return new Promise<Response>((resolve, reject) => {
    let queue = pending.get(base);
    if (!queue) {
      const fresh: Waiting[] = [];
      pending.set(base, fresh);
      queueMicrotask(() => {
        pending.delete(base);
        void send(base, fresh);
      });
      queue = fresh;
    }
    queue.push({ part, url, resolve, reject });
  });
}

function alone(w: Waiting): void {
  fetch(w.url).then(w.resolve, w.reject);
}

async function send(base: string, waiting: Waiting[]): Promise<void> {
  const parts = [...new Set(waiting.map(w => w.part))];
  if (parts.length < 2) {
    waiting.forEach(alone);
    return;
  }
  let answers: Record<string, OverviewPartAnswer> | undefined;
  try {
    const res = await fetch(`${base}/overview?${parts.map(p => `part=${encodeURIComponent(p)}`).join('&')}`);
    if (res.ok) answers = ((await res.json()) as { parts?: Record<string, OverviewPartAnswer> }).parts;
  } catch {
    // The one call failed: every part asks its own route below.
  }
  for (const w of waiting) {
    const a = answers?.[w.part];
    if (!a || typeof a.status !== 'number') { alone(w); continue; }
    try {
      w.resolve(new Response(JSON.stringify(a.body ?? null), { status: a.status, headers: { 'content-type': 'application/json' } }));
    } catch {
      // A status a Response cannot carry with a body (204, 304, out of range): that part asks its own route, and the
      // waiters after it are still answered.
      alone(w);
    }
  }
}
