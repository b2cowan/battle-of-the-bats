'use client';
/**
 * A WINDOW THAT SAVES EACH ANSWER ON ITS OWN (Club seats Stage 5, Session 5B; /review 2026-12-31): PDF settings, a tag, an
 * award type or a drill, and Rep teams › Setup. A switch or a choice saves when pressed, a line of text when you leave it.
 *
 *  - ONE AT A TIME. An answer given while another is on its way waits, then goes: two quick ones land in the order made.
 *  - WHAT DIDN'T SAVE IS KEPT. A refused answer goes again with the next one, or with Retry; a later save never hides it.
 *  - LEAVING SAVES. ×, ←, Escape and the phone's Back go through `leave` with whatever is still typed: a field that closes
 *    with its window never fires its own blur. A refusal holds the window ONCE, with the reason in its pill; leaving again leaves.
 *  - NOTHING IS DISABLED WHILE IT SAVES. Pressing a button straight from a field blurs the field first; a button disabled by
 *    that save swallows the press.
 *
 * `asked` holds what this window was asked to store, landed or not: show it over the stored value, and compare with it.
 */
import { useRef, useState } from 'react';

export function useSavesAsYouGo<P extends object>(write: (patch: Partial<P>) => Promise<string | null>) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asked, setAsked] = useState<Partial<P>>({});
  const waiting = useRef<Partial<P> | null>(null);
  const running = useRef<Promise<boolean> | null>(null);
  const held = useRef(false);

  async function drain(): Promise<boolean> {
    setSaving(true);
    setError(null);
    while (waiting.current) {
      const sending: Partial<P> = waiting.current;
      waiting.current = null;
      const refused = await write(sending);
      if (refused) {
        waiting.current = { ...sending, ...(waiting.current as Partial<P> | null) };
        setSaving(false);
        setError(refused);
        return false;
      }
    }
    setSaving(false);
    return true;
  }
  /** Everything asked for so far has landed (true), or something was refused (false). */
  function settle(): Promise<boolean> {
    if (!running.current) {
      if (!waiting.current) return Promise.resolve(true);
      running.current = drain().finally(() => { running.current = null; });
    }
    return running.current;
  }
  function save(patch: Partial<P>): Promise<boolean> {
    waiting.current = { ...waiting.current, ...patch };
    setAsked(a => ({ ...a, ...patch }));
    return settle();
  }
  /** Every way out of the window: `unsaved` is what is typed and not yet asked for, or null. */
  async function leave(unsaved: Partial<P> | null, close: () => void) {
    if (await (unsaved ? save(unsaved) : settle()) || held.current) close();
    else held.current = true;
  }
  return { saving, error, asked, save, settle, retry: () => { void settle(); }, leave };
}
