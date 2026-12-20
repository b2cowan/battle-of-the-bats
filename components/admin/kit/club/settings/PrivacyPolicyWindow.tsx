'use client';
/**
 * SETTINGS › "Your privacy policy" (Board Ready 4.P, owner 2026-11-21; a record window since Club seats Stage 2, Session 2A,
 * ruling 4). The web address of the club's own privacy policy: the house-league sign-up form, the tryout sign-up's consent
 * line and the guardian accept page show "{club}'s privacy policy" while it is set, and nothing while it is empty.
 *
 * ⚖ The OWNER'S AND AN ADMIN'S (owner ruling 2026-11-21, "Owner and admin"): `/api/admin/org-settings/privacy-policy`
 * refuses every other seat. It reads first; the pencil turns it into the one field, which saves as you go (on leaving it,
 * or Enter) through the window's SavePill — its own Save button left with the card.
 *
 * The field shows what families are shown (the route reads through `getOrgPrivacyPolicyHref`), so an unsafe value stored
 * before the setting existed reads as empty. The check before saving is the seam's own (`parsePrivacyPolicyInput`); the
 * server checks again. Words: `PRIVACY_POLICY_WORDS`.
 */
import { useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { parsePrivacyPolicyInput, PRIVACY_POLICY_WORDS as P } from '@/lib/privacy-policy';
import { ORG_SETTINGS_WORDS } from '@/lib/org-settings-words';
import KitDialog from '../KitDialog';
import { SavePill } from '../RepKit';
import ck from '../ClubKit.module.css';
import styles from '../Settings.module.css';

const W = ORG_SETTINGS_WORDS.privacy;
export type PrivacyPolicyView = { url: string | null };

/** The row's read, as the PAGE loads it (with the other rows, so it appears with everything else). A failed read is
 *  null: the row then says it didn't load, rather than "No link yet". */
export function loadPrivacyPolicy(orgQuery: string): Promise<PrivacyPolicyView | null> {
  return fetch(`/api/admin/org-settings/privacy-policy${orgQuery}`)
    .then(r => (r.ok ? r.json() : Promise.reject(new Error())))
    .then((d: { url?: unknown }) => ({ url: typeof d.url === 'string' ? d.url : null }))
    .catch(() => null);
}

export default function PrivacyPolicyWindow({ orgQuery, initial, onSaved, onClose }: {
  orgQuery: string;
  initial: PrivacyPolicyView;
  onSaved: (next: PrivacyPolicyView) => void;
  onClose: () => void;
}) {
  const [saved, setSaved] = useState<string | null>(initial.url);
  const [draft, setDraft] = useState(initial.url ?? '');
  const [editing, setEditing] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const dirty = draft.trim() !== (saved ?? '');

  // One save at a time; ✓ pressed while leaving the field started a save waits on the same one (/review 2026-12-19).
  const inFlight = useRef<Promise<boolean> | null>(null);

  /** Saves the typed link; true when nothing is left unsaved. */
  function save(): Promise<boolean> {
    if (inFlight.current) return inFlight.current;
    // Every try starts clean: a Retry after the draft went back to the saved value clears the old failure.
    setSaveError(null);
    if (!dirty) return Promise.resolve(true);
    // A link the server already refused is not sent again until it is changed (typing clears the refusal).
    if (fieldError) return Promise.resolve(false);
    const parsed = parsePrivacyPolicyInput(draft);
    if (!parsed.ok) { setFieldError(parsed.error); return Promise.resolve(false); }
    const run = send(parsed.value).finally(() => { inFlight.current = null; });
    inFlight.current = run;
    return run;
  }

  async function send(value: string | null): Promise<boolean> {
    setFieldError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/org-settings/privacy-policy${orgQuery}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: value }),
      });
      const body = await res.json().catch(() => ({})) as { url?: unknown; error?: unknown };
      if (res.status === 400 && typeof body.error === 'string') { setFieldError(body.error); return false; }
      if (!res.ok) throw new Error();
      const url = typeof body.url === 'string' ? body.url : null;
      setSaved(url);
      setDraft(url ?? '');
      onSaved({ url });
      return true;
    } catch {
      setSaveError('Couldn’t save');
      return false;
    } finally {
      setSaving(false);
    }
  }

  const read = (
    <>
      <dl className={styles.facts}>
        <dt>{P.label}</dt>
        <dd>{saved ? <span className={styles.mono}>{saved}</span> : <span className={ck.muted}>{W.none}</span>}</dd>
      </dl>
      <p className={`${ck.hint} ${styles.factsNote}`}>{P.hint}</p>
    </>
  );

  const edit = (
    <div className={ck.field}>
      <label className={ck.label} htmlFor="settings-privacy-url">{P.label}</label>
      <input
        id="settings-privacy-url"
        className={ck.input}
        type="url"
        inputMode="url"
        autoComplete="off"
        spellCheck={false}
        placeholder="https://"
        value={draft}
        readOnly={saving}
        aria-invalid={fieldError ? true : undefined}
        aria-describedby={fieldError ? 'settings-privacy-error' : 'settings-privacy-hint'}
        onChange={e => { setDraft(e.target.value); setFieldError(null); setSaveError(null); }}
        onBlur={() => void save()}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void save(); } }}
      />
      {fieldError ? (
        <span className={styles.fieldRefuse} id="settings-privacy-error" role="alert">
          <AlertCircle size={14} aria-hidden className={styles.fieldRefuseIcon} /><span>{fieldError}</span>
        </span>
      ) : (
        <p className={ck.hint} id="settings-privacy-hint">{P.hint}</p>
      )}
    </div>
  );

  return (
    // ✓ saves what is typed and leaves only once it is saved; not `busy` while saving, or leaving the field on ✓'s
    // mousedown would disable ✓ before its click (ClubDetailsWindow, /review 2026-12-19). Closing saves too, and stays
    // open on a failure or a refused link.
    <KitDialog kind="form" record size="medium" eyebrow={ORG_SETTINGS_WORDS.eyebrow} title={P.title}
      onClose={() => { if (!editing) onClose(); else void save().then(ok => { if (ok) onClose(); }); }}
      edit={{ editing, label: editing ? ORG_SETTINGS_WORDS.details.done : W.edit, onToggle: () => { if (!editing) setEditing(true); else void save().then(ok => { if (ok) setEditing(false); }); } }}
      // `dirty` is the truth, so a refused save reads "Unsaved changes", never "Saved".
      status={editing ? <SavePill inline saving={saving} dirty={dirty} error={saveError} onRetry={() => void save()} /> : undefined}>
      {editing ? edit : read}
    </KitDialog>
  );
}
