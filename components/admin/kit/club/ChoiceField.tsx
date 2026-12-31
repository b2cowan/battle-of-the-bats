'use client';
import type { ReactNode } from 'react';
import SublinedChoice, { type SublinedOption } from '@/components/coaches/SublinedChoice';
import shared from '@/app/[orgSlug]/coaches/coaches.module.css';
import { repKit } from './RepKit';
import ck from './ClubKit.module.css';

/**
 * A pick-one field whose answers carry a second line: the portal's two-line dropdown (the Role picker's shape), never a
 * native `<select>` running a name and its detail together with a dash (owner 2026-10-22; everywhere, 2026-12-31).
 * ⚠ RE-PICKING THE ANSWER ALREADY CHOSEN DOES NOTHING, as in a native select: a caller's change may clear what depends
 * on the answer (Add an entry's budget word, a bill's typed amount). A `<div>`, not a wrapping `<label>`: a label would
 * hand every press inside the open list back to the button.
 */
export default function ChoiceField<T extends string>({ id, label, value, onChange, options, required = false, placeholder, hint, disabled, showClosedSub, className = ck.field, children }: {
  id: string; label: string; value: T | null; onChange: (v: T) => void; options: ReadonlyArray<SublinedOption<T>>;
  required?: boolean; placeholder?: string; disabled?: boolean;
  /** A sentence under the field, read with it. */
  hint?: string;
  /** The closed field says the detail too, where the name alone can repeat. */
  showClosedSub?: boolean;
  /** The field's own block, where it isn't the kit's. */
  className?: string;
  /** What else stands under the field. */
  children?: ReactNode;
}) {
  return (
    <div className={className}>
      <label className={ck.label} htmlFor={id}>{label}{required && <span className={repKit.req} aria-hidden>*</span>}</label>
      <SublinedChoice id={id} label={label} variant="toolbar" triggerClassName={`${ck.select} ${shared.convChoiceToolbarField}`}
        placeholder={placeholder} options={options} value={value} onChange={v => { if (v !== value) onChange(v); }}
        disabled={disabled} showClosedSub={showClosedSub} describedBy={hint ? `${id}-hint` : undefined} />
      {hint && <span id={`${id}-hint`} className={ck.hint}>{hint}</span>}
      {children}
    </div>
  );
}
