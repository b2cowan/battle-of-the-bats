/**
 * lib/volunteer-save.ts — ONE SAVE FROM A FIELD OR THE GATE, AND WHAT WE CAN HONESTLY SAY ABOUT IT (One app C7-A, ruled
 * 2026-12-30: nothing says "saved" until the club has it, and nothing says "not saved" unless we know it isn't).
 *
 * Three things can come back besides an answer:
 *   · `noSignal`    — the phone was already offline when the button was pressed: nothing left it;
 *   · `noAnswer`    — ten seconds passed, or the connection dropped after the press. It may well have landed: the reply waits
 *                     for every alert to go out, so a slow one usually has. Pressing again must be safe (it is, on both routes);
 *   · an answer that isn't the club's (a venue's Wi-Fi sign-in page answers 200 with a web page) counts as `noAnswer` too.
 * The words are lib/volunteer-words.ts. C7-C replaces the no-signal half with "Waiting to send". Client-safe.
 */

/** How long a volunteer's save, or the list's read, waits before it gives up. */
export const SAVE_GIVES_UP_MS = 10_000;

export type SaveMiss = 'noSignal' | 'noAnswer';
export type SaveAnswer<T> = { ok: boolean; status: number; body: T };

export async function sendSave<T extends object>(url: string, init: RequestInit): Promise<{ answer: SaveAnswer<T> } | { miss: SaveMiss }> {
  // Read BEFORE the press leaves: a signal lost afterwards says nothing about whether it landed.
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(SAVE_GIVES_UP_MS) });
    const body: unknown = await res.json();
    if (!body || typeof body !== 'object') return { miss: 'noAnswer' };
    return { answer: { ok: res.ok, status: res.status, body: body as T } };
  } catch {
    return { miss: offline ? 'noSignal' : 'noAnswer' };
  }
}
