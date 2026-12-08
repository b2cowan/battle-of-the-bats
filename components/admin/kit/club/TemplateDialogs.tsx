'use client';
/**
 * DOCUMENT TEMPLATES — THE WINDOWS (Club Tier Stage 2, specimen 8; J4-009, B11).
 *
 *   TemplateDialog   — the row's chevron opens the template: Download, Switch off / on, and Delete
 *                      (which asks, as today). "Applies to" can be changed here too — the server
 *                      checks the team is one of the club's (session 1).
 *                      ⚠ Departure, told at build time: the drawing names only the three actions; the
 *                      editable "Applies to" is the server's own B11 edit, given its one home.
 *   UploadTemplateDialog — Name, Type, "Applies to" (a dropdown of the club's teams, grouped as on
 *                      Rep Teams, with "Every team" first — no more raw team-id box), and the file.
 *                      Creating asks: an explicit Upload.
 *
 *   ⚖ Club Tier Stage 14 S4 (Ask 10 A, owner 2026-11-04; S4 Part 0 call 8 — not drawn, built as a plain field): both
 *   windows carry "Signed" — "Signed each season" or "Good until replaced". It starts at the type's default (waiver and
 *   code of conduct each season, medical consent and other until replaced) and follows the type until the admin
 *   changes it. It decides "Needs signing for {season}" / "On file" on the coach's player page, the Rep Teams board
 *   and the Families book (lib/forms-coverage.ts).
 */
import { useId, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import KitDialog from './KitDialog';
import ck from './ClubKit.module.css';
import { repKit } from './RepKit';
import { formatStoredDate } from '@/lib/timezone';
import type { RepDocumentType } from '@/lib/types';
import { possessive } from '@/lib/utils';
import { DOCUMENT_TYPE_LABEL, DOCUMENT_TYPE_ORDER, VALIDITY_LABEL, VALIDITY_HINT } from '@/lib/document-state';
import { DOCUMENT_VALIDITIES, defaultValidity, type DocumentValidity } from '@/lib/forms-coverage';
import { picksFromLevels, teamPickOneOptions, type PickAge } from '@/lib/team-order';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import { TEAM_STRUCTURE_WORDS as TW } from '@/lib/team-structure-words';


export interface TemplateRow {
  id: string; teamId: string | null; name: string; documentType: RepDocumentType;
  fileName: string; fileSize: number; isActive: boolean; createdAt: string;
  validity: DocumentValidity;
}

/** "Signed": each season, or until replaced. */
function ValiditySelect({ value, onChange, disabled }: {
  value: DocumentValidity; onChange: (v: DocumentValidity) => void; disabled?: boolean;
}) {
  return (
    <label className={ck.field}>
      <span className={ck.label}>Signed</span>
      <select className={ck.select} value={value} onChange={e => onChange(e.target.value as DocumentValidity)} disabled={disabled}>
        {DOCUMENT_VALIDITIES.map(v => <option key={v} value={v}>{VALIDITY_LABEL[v]}</option>)}
      </select>
      <span className={ck.hint}>{VALIDITY_HINT[value]}</span>
    </label>
  );
}
export interface PickerTeam extends Partial<PickAge> { id: string; name: string; groupId: string | null; groupName: string | null; isArchived?: boolean }

const EVERY_TEAM = '';

/** The "Applies to" dropdown: Every team first, then the club's teams grouped as on Rep Teams. Someone limited to some
 *  levels (Team Structure Stage 2a) is offered only their levels' teams (the list the server sends them) and never Every
 *  team — a club-wide template stays the owner's and an admin's (`everyTeam` false: "Choose a team" instead).
 *  ⚖ The team picker standard (Stage 3b item 4, ruled 2026-12-07): our dropdown, never the browser's; the server's one
 *  order (ruling am) under level headings, full names, No level last, Type to find past seven. Nothing is sorted here. */
function AppliesToSelect({ value, teams, onChange, labelledBy, disabled, everyTeam = true }: {
  value: string; teams: PickerTeam[]; onChange: (v: string) => void; labelledBy: string; disabled?: boolean; everyTeam?: boolean;
}) {
  // An archived team is offered only when it is the one already chosen: a template made for it
  // must still say so (the field would otherwise fall back to "Every team" and misstate its reach).
  const offered = teams.filter(t => !t.isArchived || t.id === value);
  const byId = new Map(offered.map(t => [t.id, t]));
  const options = [
    ...(everyTeam ? [{ id: EVERY_TEAM, label: 'Every team' }] : []),
    ...teamPickOneOptions(picksFromLevels(offered.map(t => ({ id: t.id, name: t.name, levelId: t.groupId, level: t.groupName, title: t.title, sub: t.sub }))), TW.noLevel)
      .map(o => {
        // An archived team's row says so in full, never its short title.
        const label = pickerLabel(byId.get(o.id) ?? { id: o.id, name: o.label, groupId: null, groupName: null });
        return { ...o, label, row: label === o.label ? o.row : undefined };
      }),
  ];
  return (
    <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy={labelledBy} findable label="Applies to"
      placeholder="Choose a team" options={options} value={value} onChange={onChange} disabled={disabled} />
  );
}

function pickerLabel(t: PickerTeam): string {
  return t.isArchived ? `${t.name} (archived)` : t.name;
}

function appliesHint(teamId: string, teams: PickerTeam[]): string {
  if (!teamId) return 'Every team’s families see it.';
  return `Only ${possessive(teams.find(t => t.id === teamId)?.name ?? 'that team')} families see it.`;
}

function bytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function TemplateDialog({
  template, teams, canWrite, everyTeam = true, busy, onClose, onDownload, onPatch, onDelete,
}: {
  template: TemplateRow;
  teams: PickerTeam[];
  canWrite: boolean;
  /** May make a template apply to every team (owner and admin; Stage 2a). */
  everyTeam?: boolean;
  busy: boolean;
  onClose: () => void;
  onDownload: () => void;
  onPatch: (body: { isActive?: boolean; teamId?: string | null; validity?: DocumentValidity }) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [asking, setAsking] = useState(false);
  const appliesId = useId();

  if (asking) {
    return (
      <KitDialog
        kind="question"
        title={`Delete ${template.name}?`}
        onClose={() => setAsking(false)}
        busy={busy}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setAsking(false)} disabled={busy}>Keep it</button>
            <button type="button" className="btn btn-danger" onClick={() => void onDelete()} disabled={busy}>{busy ? 'Deleting…' : 'Delete'}</button>
          </>
        }
      >
        <p>This can’t be undone. The file is removed and families stop seeing it. Copies families have already signed stay on their records.</p>
      </KitDialog>
    );
  }

  return (
    <KitDialog
      kind="form"
      eyebrow="Document template"
      title={template.name}
      identity={`${DOCUMENT_TYPE_LABEL[template.documentType] ?? template.documentType} · added ${formatStoredDate(template.createdAt)}`}
      onClose={onClose}
      busy={busy}
      footerStart={canWrite ? <button type="button" className="btn btn-danger" onClick={() => setAsking(true)} disabled={busy}>Delete</button> : undefined}
      footer={
        <>
          {canWrite && (
            <button type="button" className="btn btn-outline" onClick={() => void onPatch({ isActive: !template.isActive })} disabled={busy}>
              {template.isActive ? 'Switch off' : 'Switch on'}
            </button>
          )}
          <button type="button" className="btn btn-lime" onClick={onDownload} disabled={busy}>
            <Download size={14} aria-hidden /> Download
          </button>
        </>
      }
    >
      <div className={ck.field}>
        <span className={ck.label} id={appliesId}>Applies to</span>
        <AppliesToSelect
          labelledBy={appliesId}
          value={template.teamId ?? EVERY_TEAM}
          teams={teams}
          everyTeam={everyTeam}
          disabled={!canWrite || busy}
          onChange={v => void onPatch({ teamId: v || null })}
        />
        <span className={ck.hint}>{appliesHint(template.teamId ?? '', teams)}</span>
      </div>
      <ValiditySelect
        value={template.validity ?? defaultValidity(template.documentType)}
        disabled={!canWrite || busy}
        onChange={v => void onPatch({ validity: v })}
      />
      <div className={repKit.facts}>
        <span className={repKit.factsLabel}>File</span>
        {template.fileName} · {bytes(template.fileSize)}
      </div>
      <div className={`${repKit.facts} ${repKit.factsNext}`}>
        <span className={repKit.factsLabel}>Status</span>
        {!template.isActive
          ? 'Off — families don’t see it, and it doesn’t count on the Rep teams board.'
          : (template.validity ?? defaultValidity(template.documentType)) === 'signed_each_season'
            ? 'On — families see it and sign it each season.'
            : 'On — families see it. A signed copy stays on file until it’s replaced.'}
      </div>
    </KitDialog>
  );
}

export function UploadTemplateDialog({
  orgSlug, teams, everyTeam = true, onClose, onUploaded,
}: {
  orgSlug: string;
  teams: PickerTeam[];
  /** May upload for every team (owner and admin; Stage 2a). Without it a team must be chosen. */
  everyTeam?: boolean;
  onClose: () => void;
  onUploaded: (name: string) => void;
}) {
  const [name, setName] = useState('');
  const [type, setType] = useState<RepDocumentType | ''>('');
  // Follows the type's default until the admin picks one.
  const [validity, setValidity] = useState<DocumentValidity | null>(null);
  const shownValidity: DocumentValidity = validity ?? (type ? defaultValidity(type) : 'signed_each_season');
  const [teamId, setTeamId] = useState(EVERY_TEAM);
  const appliesId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const ready = !!name.trim() && !!type && !!file && (everyTeam || !!teamId);

  async function upload() {
    if (!ready || busy || !file || !type) return;
    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('name', name.trim());
      form.append('documentType', type);
      form.append('validity', shownValidity);
      if (teamId) form.append('teamId', teamId);
      const res = await fetch(`/api/admin/rep-teams/document-templates?orgSlug=${encodeURIComponent(orgSlug)}`, { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? 'The template could not be uploaded.'); return; }
      onUploaded(name.trim());
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KitDialog
      kind="form"
      title="Upload a template"
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="btn btn-lime" onClick={upload} disabled={!ready || busy}>{busy ? 'Uploading…' : 'Upload'}</button>
        </>
      }
    >
      {error && <p className={repKit.formError} role="alert">{error}</p>}
      <label className={ck.field}>
        <span className={ck.label}>Name<span className={repKit.req} aria-hidden>*</span></span>
        <input className={ck.input} value={name} maxLength={120} placeholder="e.g. Participant waiver 2027" onChange={e => setName(e.target.value)} />
      </label>
      <label className={ck.field}>
        <span className={ck.label}>Type<span className={repKit.req} aria-hidden>*</span></span>
        <select className={ck.select} value={type} onChange={e => setType(e.target.value as RepDocumentType)}>
          <option value="">Choose a type</option>
          {DOCUMENT_TYPE_ORDER.map(t => <option key={t} value={t}>{DOCUMENT_TYPE_LABEL[t]}</option>)}
        </select>
      </label>
      {type && <ValiditySelect value={shownValidity} onChange={setValidity} disabled={busy} />}
      <div className={ck.field}>
        <span className={ck.label} id={appliesId}>Applies to<span className={repKit.req} aria-hidden>*</span></span>
        <AppliesToSelect labelledBy={appliesId} value={teamId} teams={teams} onChange={setTeamId} everyTeam={everyTeam} />
        {(everyTeam || teamId) && <span className={ck.hint}>{appliesHint(teamId, teams)}</span>}
      </div>
      <label className={ck.field}>
        <span className={ck.label}>File<span className={repKit.req} aria-hidden>*</span></span>
        <input ref={fileRef} className={ck.input} type="file" accept=".pdf,.jpg,.jpeg,.png,.docx" onChange={e => setFile(e.target.files?.[0] ?? null)} />
        <span className={ck.hint}>PDF, JPG, PNG or Word · up to 10 MB</span>
      </label>
    </KitDialog>
  );
}
