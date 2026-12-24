/**
 * lib/unsaved-forms.ts — how many forms on the page hold something not yet saved. `UnsavedChangesGuard` counts itself in while it
 * is active; the quiet refresh on return (`useFreshOnReturn`) reads the count so it never lands on a person's typing.
 */
let count = 0;
const listeners = new Set<() => void>();
function change(by: number) {
  count += by;
  for (const listener of listeners) listener();
}

/** A form became unsaved. Returns the way to say it no longer is. */
export function holdUnsavedForm(): () => void {
  change(1);
  let held = true;
  return () => { if (held) { held = false; change(-1); } };
}

export const unsavedForms = (): number => count;

/** Told when the count changes (`useSyncExternalStore`'s subscribe). */
export function subscribeUnsavedForms(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
