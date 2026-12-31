'use client';
/**
 * PDF SETTINGS' FOUR WINDOWS (Club seats Stage 5, Session 5B, ask 7, owner 2026-12-30): Header, Footer, Colour and layout,
 * Guardian contacts. Each saves as you go: a switch or a choice when it is pressed, a line of text when you leave it. The
 * window's SavePill says so, and Preview PDF sits in the foot so a change can be looked at from where it was made.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Eye } from 'lucide-react';
import { ViewSwitch } from '@/components/coaches/kit';
import { parseHex } from '@/lib/tournament-settings-words';
import { PDF_SETTINGS_WORDS as W } from '@/lib/pdf-settings-words';
import { tournamentToday } from '@/lib/timezone';
import { SavePill, repKit } from './RepKit';
import ChoiceField from './ChoiceField';
import KitDialog from './KitDialog';
import SwitchRow from './sponsorships/SwitchRow';
import { useSavesAsYouGo } from './useSavesAsYouGo';
import { HexField, sameHex } from './LookControls';
import ck from './ClubKit.module.css';
import look from './LookControls.module.css';
import css from './PdfSettings.module.css';

export type PdfPart = 'header' | 'footer' | 'look' | 'guardians';

/** The settings as the page holds them: what prints, with a blank kept blank so its placeholder can say what prints instead. */
export type PdfForm = {
  headerLine1: string; headerLine2: string; footerText: string;
  showDateStamp: boolean; showPageNumbers: boolean;
  orientation: 'portrait' | 'landscape'; reportDensity: 'readable' | 'compact'; accentColor: string;
  includeGuardianContacts: boolean;
};
/** One save: null when it landed, else the words of the refusal. */
export type SavePdfPart = (patch: Partial<PdfForm>) => Promise<string | null>;

const TITLE: Record<PdfPart, string> = { header: W.header, footer: W.footer, look: W.look, guardians: W.guardians };

/** A colour input reports every shade it is dragged through, which moves what it shows; it is SAVED once, when the picker is
 *  done (the browser's own `change` event, which React folds into `onChange`). */
function ColourInput({ value, onShade, onPicked }: { value: string; onShade: (hex: string) => void; onPicked: (hex: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const done = () => onPicked(el.value);
    el.addEventListener('change', done);
    return () => el.removeEventListener('change', done);
  });
  return <input ref={ref} type="color" aria-label={W.colour} value={value} onChange={e => onShade(e.target.value)} />;
}

export default function PdfSettingsWindow({ part, form, orgName, orgColour, runsRepTeams, previewing, onSave, onPreview, onClose }: {
  part: PdfPart; form: PdfForm; orgName: string; orgColour: string | null; runsRepTeams: boolean;
  previewing: boolean; onSave: SavePdfPart;
  /** Makes the sample from what is stored; false when it couldn't be made. */
  onPreview: () => Promise<boolean>; onClose: () => void;
}) {
  const { saving, error, asked, save, settle, retry, leave } = useSavesAsYouGo<PdfForm>(onSave);
  /** What this window shows and compares with: what is stored, with what it was just asked to store. */
  const now: PdfForm = { ...form, ...asked };
  const [text, setText] = useState({ headerLine1: form.headerLine1, headerLine2: form.headerLine2, footerText: form.footerText });
  const [colour, setColour] = useState(form.accentColor);
  const [previewFailed, setPreviewFailed] = useState(false);
  const previewAsked = useRef(false);

  type TextKey = keyof typeof text;
  /** What is typed and not yet asked for. A colour that isn't one yet is left out. */
  const typed = (): Partial<PdfForm> | null => {
    const p: Partial<PdfForm> = {};
    for (const k of Object.keys(text) as TextKey[]) if (text[k].trim() !== now[k]) p[k] = text[k].trim();
    const hex = parseHex(colour);
    if (hex && !sameHex(hex, now.accentColor)) p.accentColor = hex;
    return Object.keys(p).length > 0 ? p : null;
  };
  const line = (key: TextKey, label: string, more: { placeholder?: string; hint?: string; maxLength: number }): ReactNode => (
    <div className={ck.field}>
      <label className={ck.label} htmlFor={`pdf-${key}`}>{label}</label>
      <input id={`pdf-${key}`} className={ck.input} value={text[key]} maxLength={more.maxLength} placeholder={more.placeholder} autoComplete="off"
        aria-describedby={more.hint ? `pdf-${key}-hint` : undefined}
        onChange={e => { const v = e.target.value; setText(t => ({ ...t, [key]: v })); }}
        onBlur={() => { const v = text[key].trim(); if (v !== now[key]) void save({ [key]: v }); }}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />
      {more.hint && <p className={ck.hint} id={`pdf-${key}-hint`}>{more.hint}</p>}
    </div>
  );

  const commitColour = (hex: string) => { setColour(hex); if (!sameHex(hex, now.accentColor)) void save({ accentColor: hex }); };
  /** Prints what is on screen, so it waits for what was just typed, and makes nothing when that didn't save. */
  async function preview() {
    if (previewAsked.current) return;
    previewAsked.current = true;
    setPreviewFailed(false);
    try {
      if (await settle()) setPreviewFailed(!(await onPreview()));
    } finally {
      previewAsked.current = false;
    }
  }

  return (
    <KitDialog kind="form" size="medium" record eyebrow={W.title} title={TITLE[part]} onClose={() => void leave(typed(), onClose)}
      status={<SavePill inline saving={saving} dirty={typed() !== null} error={error} onRetry={retry} />}
      footer={(
        <button type="button" className="btn btn-outline" disabled={previewing} onClick={() => void preview()}>
          <Eye size={14} aria-hidden /> {previewing ? W.previewing : W.preview}
        </button>
      )}>
      {part === 'header' && <>
        {line('headerLine1', W.name, { placeholder: orgName, hint: runsRepTeams ? W.nameHintTeams : W.nameHint, maxLength: 120 })}
        {line('headerLine2', W.secondLine, { placeholder: W.secondLineExample, maxLength: 120 })}
      </>}
      {part === 'footer' && <>
        {line('footerText', W.footerText, { placeholder: W.footerExample, maxLength: 200 })}
        <SwitchRow id="pdf-date" name={W.date} hint={W.dateHint(tournamentToday())} on={now.showDateStamp} onChange={v => void save({ showDateStamp: v })} />
        <SwitchRow id="pdf-pages" name={W.pages} hint={W.pagesHint} on={now.showPageNumbers} onChange={v => void save({ showPageNumbers: v })} />
      </>}
      {part === 'look' && <>
        <div className={ck.field}>
          <span className={ck.label}>{W.colour}</span>
          <div className={look.ownColourHex}>
            <label className={`${look.ownColour} ${css.colour}`}>
              <ColourInput value={colour} onShade={setColour} onPicked={commitColour} />
            </label>
            <span className={css.hex} onBlur={() => { const hex = parseHex(colour); if (hex) commitColour(hex); }}
              onKeyDown={e => { if (e.key === 'Enter' && e.target instanceof HTMLElement) { e.preventDefault(); e.target.blur(); } }}>
              <HexField id="pdf-colour-hex" label={W.colour} value={colour} onChange={setColour} />
            </span>
            {orgColour && !sameHex(orgColour, colour) && (
              <button type="button" className={ck.link} onClick={() => commitColour(orgColour)}>{W.useClubColour}</button>
            )}
          </div>
          <p className={ck.hint}>{W.colourHint}</p>
        </div>
        <fieldset className={`${ck.field} ${css.choice}`}>
          <legend className={ck.label}>{W.direction}</legend>
          <ViewSwitch label={W.direction} value={now.orientation} onChange={v => void save({ orientation: v })}
            views={[{ id: 'portrait', label: W.portrait }, { id: 'landscape', label: W.landscape }] as const} />
          <p className={ck.hint}>{W.directionHint}</p>
        </fieldset>
        <ChoiceField id="pdf-spacing" label={W.spacing} value={now.reportDensity} onChange={v => void save({ reportDensity: v })}
          options={[{ value: 'readable', name: W.readable, sub: W.readableSub }, { value: 'compact', name: W.compact, sub: W.compactSub }]} />
      </>}
      {part === 'guardians' && (
        <SwitchRow id="pdf-guardians" name={W.guardiansSwitch} hint={W.guardiansHint} on={now.includeGuardianContacts}
          onChange={v => void save({ includeGuardianContacts: v })} />
      )}
      {previewFailed && <p className={repKit.formError} role="alert">{W.previewFailed}</p>}
    </KitDialog>
  );
}
