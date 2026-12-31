'use client';
/**
 * The windows of Tags, awards and drills (Club seats Stage 5B, ask 6): the one Add opens, and the one a row opens.
 *
 * ⚖ ONE WAY OF SAVING: adding takes a button; a record saves as you go (the name when you leave it, the icon when you pick
 * it) and the window's SavePill says so. A tag ends in Delete or Merge, each asked first; an award type or a drill ends in
 * Retire, which asks nothing: the line above it says what stays, and Restore is one press away on the page.
 */
import { useEffect, useState } from 'react';
import { Archive, GitMerge } from 'lucide-react';
import AwardIconPicker from '@/components/coaches/AwardIconPicker';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import { jsonInit, moneyFetch, refusalText } from '@/lib/money-fetch';
import { SHARED_LIBRARY_TITLE } from '@/lib/rep-teams-titles';
import { SHARED_LIBRARY_WORDS as W, type SharedGroup, type TagUsage } from '@/lib/shared-library-words';
import { RecordAction, RecordDelete, SavePill, repKit } from '../RepKit';
import KitDialog, { DialogCancel } from '../KitDialog';
import { useSavesAsYouGo } from '../useSavesAsYouGo';
import ck from '../ClubKit.module.css';
import css from './SharedLibrary.module.css';

export type SharedItem = { id: string; name: string; emoji: string | null; retired: boolean };
export const itemTitle = (i: Pick<SharedItem, 'name' | 'emoji'>) => (i.emoji ? `${i.emoji} ${i.name}` : i.name);

const API = '/api/admin/rep-teams';
/** One write, answered in words: null when it landed. */
export async function sendShared(url: string, init: RequestInit): Promise<string | null> {
  const r = await moneyFetch(`${API}/${url}`, init).catch(() => null);
  return r?.ok ? null : refusalText(r?.data, W.saveFailed);
}

/** One window's write: busy while it is on its way, the refusal in words, and `onOk` once it landed. */
function useSharedSend() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function send(url: string, init: RequestInit, onOk: () => void) {
    setBusy(true);
    setError(null);
    const refused = await sendShared(url, init);
    setBusy(false);
    if (refused) setError(refused); else onOk();
  }
  return { busy, error, setError, send };
}

function IconField({ value, disabled, onPick }: { value: string | null; disabled?: boolean; onPick: (emoji: string) => void }) {
  const [picking, setPicking] = useState(false);
  return (
    <div className={ck.field}>
      <span className={ck.label} id="shared-icon-label">{W.icon}</span>
      <div>
        <button type="button" className={`btn btn-outline ${value ? css.iconButton : ''}`} aria-haspopup="dialog" disabled={disabled}
          aria-label={value ? W.changeIcon : undefined} onClick={() => setPicking(true)}>{value ?? W.chooseIcon}</button>
      </div>
      {picking && <AwardIconPicker value={value} onClose={() => setPicking(false)} onSelect={e => { setPicking(false); onPick(e); }} />}
    </div>
  );
}

export function AddItemWindow({ group, orgQuery, onClose, onDone }: {
  group: SharedGroup; orgQuery: string; onClose: () => void; onDone: (line: string) => void;
}) {
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState<string | null>(null);
  const { busy, error, setError, send } = useSharedSend();

  async function submit() {
    const said = name.trim();
    if (!said) { setError(W.needName); return; }
    await send(`${group.path}${orgQuery}`, jsonInit('POST', {
      name: said, ...(group.path === 'shared-tags' ? { kind: group.kind } : {}), ...(group.icon ? { emoji } : {}),
    }), () => onDone(W.added(said)));
  }

  return (
    <KitDialog kind="form" size="medium" eyebrow={SHARED_LIBRARY_TITLE} title={group.newTitle} onClose={onClose} busy={busy} dirty={!!(name.trim() || emoji)}
      footer={<>
        <DialogCancel />
        <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void submit()}>{busy ? W.adding : W.add}</button>
      </>}>
      {group.icon && <IconField value={emoji} disabled={busy} onPick={setEmoji} />}
      <div className={ck.field}>
        <label className={ck.label} htmlFor="shared-new-name">{W.name} <span className={ck.required} aria-hidden>*</span></label>
        <input id="shared-new-name" className={ck.input} value={name} maxLength={group.maxLength} placeholder={group.example} autoComplete="off" required
          aria-invalid={!!error || undefined} aria-describedby={error ? 'shared-new-error' : undefined}
          onChange={e => { setName(e.target.value); setError(null); }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void submit(); } }} />
        {error && <p className={repKit.formError} id="shared-new-error" role="alert">{error}</p>}
      </div>
    </KitDialog>
  );
}

export function ItemWindow({ group, item, others, orgQuery, onClose, onChanged, onDone }: {
  group: SharedGroup; item: SharedItem;
  /** The group's other live items: what a tag can merge into. */
  others: readonly SharedItem[];
  orgQuery: string; onClose: () => void; onChanged: () => void; onDone: (line: string) => void;
}) {
  const [name, setName] = useState(item.name);
  const [asking, setAsking] = useState<null | 'delete' | 'merge'>(null);
  /** `undefined` while it is read; `null` when the read failed. */
  const [usage, setUsage] = useState<TagUsage | null | undefined>(undefined);
  const [saved, setSaved] = useState(item.name);
  const url = `${group.path}/${encodeURIComponent(item.id)}${orgQuery}`;
  const isTag = group.ends === 'delete';

  useEffect(() => {
    if (!isTag) return;
    let stale = false;
    void moneyFetch<{ usage?: TagUsage }>(`${API}/${url}`).then(r => (r.ok ? r.data.usage ?? null : null), () => null)
      .then(u => { if (!stale) setUsage(u); });
    return () => { stale = true; };
  }, [isTag, url]);

  const { saving, error, asked, save, settle, retry, leave } = useSavesAsYouGo<{ name: string; emoji: string }>(async patch => {
    const refused = await sendShared(url, jsonInit('PATCH', patch));
    if (refused) return refused;
    if (patch.name !== undefined) setSaved(patch.name);
    onChanged();
    return null;
  });
  const emoji = asked.emoji ?? item.emoji;
  const typed = name.trim();
  /** The name typed and not yet asked for, or null. A name left blank is held: it is never sent. */
  const unsaved = typed && typed !== (asked.name ?? saved) ? { name: typed } : null;
  // Its own busy: the last thing this window does. What was just typed lands first, and holds it when it doesn't.
  const retiring = useSharedSend();
  const retire = async () => {
    if (await settle()) await retiring.send(url, jsonInit('PATCH', { isActive: false }), () => onDone(W.retired(typed || saved)));
  };

  return (
    <>
      <KitDialog kind="form" size="medium" record eyebrow={group.one} title={itemTitle({ name: saved, emoji })} onClose={() => void leave(unsaved, onClose)} busy={retiring.busy}
        status={<SavePill inline saving={saving} dirty={typed !== saved} held={typed ? null : W.needName} error={error} onRetry={retry} />}>
        {group.icon && <IconField value={emoji} onPick={picked => void save({ emoji: picked })} />}
        <div className={ck.field}>
          <label className={ck.label} htmlFor="shared-item-name">{W.name} <span className={ck.required} aria-hidden>*</span></label>
          <input id="shared-item-name" className={ck.input} value={name} maxLength={group.maxLength} autoComplete="off" required
            onChange={e => setName(e.target.value)} onBlur={() => { if (unsaved) void save(unsaved); }}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />
        </div>
        {isTag
          ? usage !== undefined && <p className={ck.hint}>{usage ? W.usage(usage) : W.usageFailed}</p>
          : <p className={ck.hint}>{group.keeps}</p>}
        {retiring.error && <p className={repKit.formError} role="alert">{retiring.error}</p>}
        <div className={css.doors}>
          {isTag ? <>
            {others.length > 0 && <RecordAction icon={<GitMerge size={13} aria-hidden />} onClick={() => setAsking('merge')}>{W.merge}</RecordAction>}
            <RecordDelete onClick={() => setAsking('delete')}>{W.delete}</RecordDelete>
          </> : (
            <RecordAction icon={<Archive size={13} aria-hidden />} disabled={retiring.busy} onClick={() => void retire()}>{retiring.busy ? W.retiring : W.retire}</RecordAction>
          )}
        </div>
      </KitDialog>
      {asking === 'delete' && (
        <DeleteTag name={saved} usage={usage ?? undefined} canMerge={others.length > 0} url={url} onClose={() => setAsking(null)} onDone={onDone} />
      )}
      {asking === 'merge' && <MergeTag item={{ ...item, name: saved }} others={others} orgQuery={orgQuery} onClose={() => setAsking(null)} onDone={onDone} />}
    </>
  );
}

function DeleteTag({ name, usage, canMerge, url, onClose, onDone }: {
  name: string; usage?: TagUsage; canMerge: boolean; url: string; onClose: () => void; onDone: (line: string) => void;
}) {
  const { busy, error, send } = useSharedSend();
  const run = () => send(url, { method: 'DELETE' }, () => onDone(W.deleted(name)));
  return (
    <KitDialog kind="question" raised title={W.deleteTitle(name)} onClose={onClose} busy={busy}
      footer={<><DialogCancel /><button type="button" className="btn btn-danger" disabled={busy} onClick={() => void run()}>{busy ? W.deleting : W.delete}</button></>}>
      <p className={ck.hint}>{W.deleteBody(usage, canMerge)}</p>
      {error && <p className={repKit.formError} role="alert">{error}</p>}
    </KitDialog>
  );
}

function MergeTag({ item, others, orgQuery, onClose, onDone }: {
  item: SharedItem; others: readonly SharedItem[]; orgQuery: string; onClose: () => void; onDone: (line: string) => void;
}) {
  const [into, setInto] = useState('');
  const { busy, error, send } = useSharedSend();
  const winner = others.find(o => o.id === into);
  const run = () => winner && send(`shared-tags/merge${orgQuery}`, jsonInit('POST', { winnerTagId: winner.id, loserTagId: item.id }),
    () => onDone(W.merged(item.name, winner.name)));
  return (
    <KitDialog kind="question" raised title={W.mergeTitle(item.name)} onClose={onClose} busy={busy}
      footer={<><DialogCancel /><button type="button" className="btn btn-lime" disabled={busy || !winner} onClick={() => void run()}>{busy ? W.merging : W.mergeSubmit}</button></>}>
      <p className={ck.hint}>{W.mergeBody(item.name)}</p>
      <div className={ck.field}>
        <span className={ck.label} id="shared-merge-into">{W.mergeInto}</span>
        <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy="shared-merge-into" label={W.mergeInto} placeholder={W.mergePick} findable
          options={others.map(o => ({ id: o.id, label: o.name }))} value={into} onChange={setInto} disabled={busy} />
      </div>
      {error && <p className={repKit.formError} role="alert">{error}</p>}
    </KitDialog>
  );
}
