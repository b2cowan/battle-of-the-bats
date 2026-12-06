'use client';
/**
 * A DEAL'S PLACE FIELD, as a search-and-select (owner, 2026-12-05): the same look and behaviour as the Business field above it
 * (PayeeCombobox's styles and overlay hooks — the list hangs over the window, Escape closes it). Closed, the field reads the
 * place picked; opened, typing narrows the list by the place's name or its season / division heading. Each place keeps its
 * grey line ("Taken: …", dates) and its heading, and a place already on the deal stays listed, greyed, saying why.
 */
import { useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { SublinedOption } from '@/components/coaches/SublinedChoice';
import styles from '@/components/accounting/PayeeCombobox.module.css';
import { useDismissable, useFieldMenu } from '@/lib/overlay-hooks';
import css from './Sponsorships.module.css';

export default function PlacePicker({ id, label, value, options, placeholder, disabled, invalid, onChange }: {
  id: string;
  /** The field's name, for a screen reader's list. */
  label: string;
  value: string | null;
  options: readonly SublinedOption<string>[];
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  onChange: (v: string) => void;
}) {
  // `text` is what is being typed; null = not typing, so the field reads the place picked.
  const [text, setText] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const close = () => { setOpen(false); setText(null); };
  useDismissable(open, rootRef, close);
  useFieldMenu(open, rootRef, menuRef, close);

  const chosen = options.find(o => o.value === value) ?? null;
  const typed = (text ?? '').trim().toLowerCase();
  const shown = useMemo(
    () => options.filter(o => !typed || o.name.toLowerCase().includes(typed) || (o.group ?? '').toLowerCase().includes(typed)),
    [options, typed],
  );
  const pick = (o: SublinedOption<string>) => { onChange(o.value); close(); };

  // The list's headings: ONE band per heading, in the order each first appears. (A heading can come round again in the
  // places' own order — "Practice Table League 2027" twice — and two bands with one heading are two React children with one
  // key, which leaves the old rows standing when the list narrows.)
  const bands: { group: string; items: SublinedOption<string>[] }[] = [];
  for (const o of shown) {
    const g = o.group ?? '';
    const band = bands.find(b => b.group === g);
    if (band) band.items.push(o);
    else bands.push({ group: g, items: [o] });
  }

  return (
    <div className={styles.root} ref={rootRef} data-kit-field>
      <div className={styles.inputWrap}>
        <input id={id} className={styles.input} type="text" role="combobox" aria-expanded={open} aria-controls={`${id}-list`}
          aria-label={label} aria-invalid={invalid || undefined} autoComplete="off" disabled={disabled}
          placeholder={placeholder} value={text ?? chosen?.name ?? ''}
          onChange={e => { setText(e.target.value); if (!open) setOpen(true); }}
          /* Not onFocus: the window focuses its first field the moment it opens (the Business field's rule). A click, typing
             or the Down arrow opens it; a click on a picked place selects it so the next letter starts a new search. */
          onClick={e => { setOpen(true); if (chosen && text === null) e.currentTarget.select(); }}
          onKeyDown={e => {
            if (e.key === 'ArrowDown') setOpen(true);
            // Tabbing on is moving away: a list left open would hang over the next field (a click away already closes it).
            if (e.key === 'Tab') close();
            if (e.key === 'Enter' && open) {
              e.preventDefault();
              const first = shown.find(o => !o.disabled);
              if (first) pick(first);
            }
          }} />
        <ChevronDown size={14} className={styles.chevron} aria-hidden />
      </div>
      {open && (
        <div className={styles.dropdown} ref={menuRef} id={`${id}-list`} role="listbox" aria-label={label}>
          {bands.map(b => (
            <div key={b.group} className={styles.section}>
              {b.group && <p className={styles.sectionLabel}>{b.group}</p>}
              {b.items.map(o => (
                <button key={o.value} type="button" role="option" aria-selected={o.value === value} disabled={o.disabled}
                  className={`${styles.option} ${o.disabled ? css.pickerOff : ''}`}
                  onMouseDown={e => { e.preventDefault(); pick(o); }}>
                  {o.name}
                  {o.sub && <span className={css.pickerSub}>{o.sub}</span>}
                </button>
              ))}
            </div>
          ))}
          {shown.length === 0 && <p className={styles.optionNote}>{text?.trim() ? `Nothing matches “${text.trim()}”.` : 'Nothing to pick yet.'}</p>}
        </div>
      )}
    </div>
  );
}
