'use client';
/**
 * SETTINGS › CLUB DETAILS (Club seats Stage 2, Session 2A; drawn on the Stage 2 drawing's Organization tab). A record
 * window (KitDialog `edit`, the 2026-10-01 standard): it reads first; the pencil turns it into its form; the name saves as
 * you go (on leaving the field, or Enter) with the window's SavePill; ✓ in the pencil's spot turns it back. No foot (Done
 * left every record window on 2026-10-09). The owner's alone, as the page is.
 *
 * ⚖ THE WEB ADDRESS IS A FACT, NOT A FIELD (owner ruling 2026-12-19, ruling 10): a club can no longer change its
 * FieldLogicHQ web address. It is made from the name at sign-up; the club connects its own in Public site, or asks us
 * (platform staff change it with a logged reason, `ClubRecord.tsx`). `/api/admin/org-settings` refuses a club's slug
 * change too, so this window never sends one. Tournament organizers and coaches' team workspaces keep changing theirs
 * (`WebAddressWindow`).
 *
 * The one Public site line (ruling 2) sits here, reading only: it replaced the "Your public site" card.
 */
import { useRef, useState } from 'react';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import KitDialog from '../KitDialog';
import { SavePill } from '../RepKit';
import ck from '../ClubKit.module.css';
import styles from '../Settings.module.css';
import { ORG_SETTINGS_WORDS } from '@/lib/org-settings-words';

const W = ORG_SETTINGS_WORDS.details;
const NAME_MAX = 40;

export default function ClubDetailsWindow({ orgQuery, slug, name, hasPublicSite, onSaved, onClose }: {
  orgQuery: string;
  slug: string;
  name: string;
  /** The plan carries Public site (`module_public_site`): the address line and the Public site line may send there. */
  hasPublicSite: boolean;
  onSaved: (name: string) => void;
  onClose: () => void;
}) {
  const [saved, setSaved] = useState(name);
  const [draft, setDraft] = useState(name);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = draft.trim() !== saved;
  // An emptied name is held, in words, and never sent (KitTitleField's rule): the saved name stays until a new one is typed.
  const held = dirty && !draft.trim() ? W.nameEmpty : null;

  // One save at a time; a second caller (✓ pressed while leaving the field started a save) waits on the same one.
  const inFlight = useRef<Promise<boolean> | null>(null);

  /** Saves the typed name; true when nothing is left unsaved. */
  function save(): Promise<boolean> {
    if (inFlight.current) return inFlight.current;
    const next = draft.trim();
    if (!next) return Promise.resolve(false);
    if (next === saved) return Promise.resolve(true);
    const run = send(next).finally(() => { inFlight.current = null; });
    inFlight.current = run;
    return run;
  }

  async function send(next: string): Promise<boolean> {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/org-settings${orgQuery}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: next }),
      });
      const body = await res.json().catch(() => ({})) as { error?: unknown };
      if (!res.ok) { setError(typeof body.error === 'string' ? body.error : 'Couldn’t save'); return false; }
      setSaved(next);
      setDraft(next);
      onSaved(next);
      return true;
    } catch {
      setError('Couldn’t save');
      return false;
    } finally {
      setSaving(false);
    }
  }

  const address = (
    <>
      <dt>{W.address}</dt>
      <dd>
        <span className={styles.mono}>{W.addressValue(slug)}</span>
        <span className={styles.factSub}>{hasPublicSite ? W.addressFact : W.addressFactNoSite}</span>
      </dd>
    </>
  );

  const read = (
    <>
      <dl className={styles.facts}>
        <dt>{W.name}</dt>
        <dd>{saved}<span className={styles.factSub}>{W.nameHint}</span></dd>
        {address}
      </dl>
      {hasPublicSite && (
        <p className={`${ck.hint} ${styles.factsNote}`}>
          {W.publicSite} <Link href={`/${slug}/admin/public-site`} className={styles.inlineDoor}>{W.publicSiteDoor}</Link>
        </p>
      )}
    </>
  );

  const edit = (
    <>
      <div className={ck.field}>
        <label className={ck.label} htmlFor="club-details-name">{W.name}<span className={ck.required} aria-hidden>*</span></label>
        <input id="club-details-name" className={ck.input} value={draft} maxLength={NAME_MAX} required readOnly={saving}
          aria-invalid={held ? true : undefined}
          aria-describedby={held ? 'club-details-name-held' : 'club-details-name-hint'}
          onChange={e => { setDraft(e.target.value); setError(null); }}
          onBlur={() => void save()}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void save(); } }} />
        {held ? (
          <span className={styles.fieldRefuse} id="club-details-name-held" role="alert">
            <AlertCircle size={14} aria-hidden className={styles.fieldRefuseIcon} /><span>{held}</span>
          </span>
        ) : <p className={ck.hint} id="club-details-name-hint">{W.nameCount(draft.length)}</p>}
      </div>
      {/* The address stays a fact while editing: there is nothing to type (ruling 10). */}
      <dl className={styles.facts}>{address}</dl>
    </>
  );

  return (
    // ✓ saves what is typed and leaves only once it is saved, so a failure stays on screen with its Retry. The window is
    // not `busy` while a name saves: leaving the field starts the save on ✓'s mousedown, and a busy window would disable
    // ✓ before its click landed (/review 2026-12-19). Closing (×, Escape, Back) saves too, as the window saves as you go:
    // it closes once saved, stays open on a failure, and an emptied name is simply not kept (the held line said so).
    <KitDialog kind="form" record size="medium" eyebrow={ORG_SETTINGS_WORDS.eyebrow} title={W.title}
      onClose={() => { if (!editing || held) onClose(); else void save().then(ok => { if (ok) onClose(); }); }}
      edit={{ editing, label: editing ? W.done : W.edit, onToggle: () => { if (!editing) setEditing(true); else void save().then(ok => { if (ok) setEditing(false); }); } }}
      status={editing ? <SavePill inline saving={saving} dirty={dirty} error={error} held={held} onRetry={() => void save()} /> : undefined}>
      {editing ? edit : read}
    </KitDialog>
  );
}
