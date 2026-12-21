/**
 * lib/unsaved-forms.ts — how many forms on the page hold something not yet saved. `UnsavedChangesGuard` counts itself in while it
 * is active; the quiet refresh on return (`useFreshOnReturn`) reads the count so it never lands on a person's typing.
 */
let count = 0;

/** A form became unsaved. Returns the way to say it no longer is. */
export function holdUnsavedForm(): () => void {
  count += 1;
  let held = true;
  return () => { if (held) { held = false; count -= 1; } };
}

export const unsavedForms = (): number => count;
