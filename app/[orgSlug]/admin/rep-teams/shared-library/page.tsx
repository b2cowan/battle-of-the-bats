'use client';
import { useState, useEffect, useCallback, type CSSProperties } from 'react';
import { Pencil, Trash2, GitMerge, Plus, Check, X, Archive, RotateCcw, Library } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import AwardIconPicker from '@/components/coaches/AwardIconPicker';
import type { RepTeamTag, RepTeamAwardType, RepTeamDrill } from '@/lib/types';
import KitDialog from '@/components/shared/KitDialog';
import styles from '../rep-teams.module.css';
import LoadingState from '@/components/shared/LoadingState';

/** A library row, ruled with the kit's hairline (`--white-8` was the card's own white in Warm, so the old
 *  rule vanished there — Admin Design Continuity slice 3). */
const ROW: CSSProperties = { display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0', borderBottom: '1px solid var(--home-line)' };

// Org-authored shared library (Coach Tags & Player Awards, Phase 3). The org owner/admin curates a
// small set of game tags, money tags, and award types that EVERY team can use — a top-down
// alternative to bottom-up promotion (which doesn't scale past a handful of teams). Shared items
// appear in every team's picker in blue, above each team's own private items.

type TagKind = 'game' | 'expense';

function TagSection({
  kind, label, hint, orgQuery, canWrite,
}: {
  kind: TagKind; label: string; hint: string; orgQuery: string; canWrite: boolean;
}) {
  const [tags, setTags] = useState<RepTeamTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [mergingId, setMergingId] = useState<string | null>(null);
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deletingTag, setDeletingTag] = useState<RepTeamTag | null>(null);
  const [mergingPair, setMergingPair] = useState<{ loser: RepTeamTag; winner: RepTeamTag } | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`/api/admin/rep-teams/shared-tags${orgQuery}&kind=${kind}`);
      if (!res.ok) throw new Error('Could not load shared tags.');
      const data = await res.json();
      setTags(data.tags ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load shared tags.');
    } finally {
      setLoading(false);
    }
  }, [orgQuery, kind]);
  useEffect(() => { load(); }, [load]);

  const sorted = [...tags].sort((a, b) => a.name.localeCompare(b.name));

  async function addTag() {
    const name = newName.trim();
    if (!name) return;
    setAdding(true); setError('');
    try {
      const res = await fetch(`/api/admin/rep-teams/shared-tags${orgQuery}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, name }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not add tag');
      setNewName('');
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not add tag'); }
    finally { setAdding(false); }
  }

  async function saveRename(id: string) {
    const name = renameDraft.trim();
    if (!name) return;
    setBusyId(id); setError('');
    try {
      const res = await fetch(`/api/admin/rep-teams/shared-tags/${id}${orgQuery}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Rename failed');
      setRenamingId(null);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Rename failed'); }
    finally { setBusyId(null); }
  }

  async function removeTag(tag: RepTeamTag) {
    setBusyId(tag.id); setError('');
    try {
      const res = await fetch(`/api/admin/rep-teams/shared-tags/${tag.id}${orgQuery}`, { method: 'DELETE' });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Delete failed');
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Delete failed'); }
    finally { setBusyId(null); }
  }

  function requestMerge(loser: RepTeamTag) {
    const winner = tags.find(t => t.id === mergeTargetId);
    if (!winner) return;
    setMergingPair({ loser, winner });
  }

  async function executeMerge(loser: RepTeamTag, winner: RepTeamTag) {
    setBusyId(loser.id); setError('');
    try {
      const res = await fetch(`/api/admin/rep-teams/shared-tags/merge${orgQuery}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ winnerTagId: winner.id, loserTagId: loser.id }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Merge failed');
      setMergingId(null);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Merge failed'); }
    finally { setBusyId(null); }
  }

  return (
    <div className={styles.detailSection} style={{ marginBottom: '1.25rem' }}>
      <p className={styles.detailSectionTitle}>{label}</p>
      <p className={styles.muted} style={{ margin: '0 0 0.75rem', padding: 0, fontSize: '0.8rem' }}>{hint}</p>

      {loading ? <LoadingState inline label={`Loading ${label.toLowerCase()}…`} /> : (
        <>
          {sorted.length === 0 && <p className={styles.muted} style={{ fontSize: '0.85rem' }}>No shared {label.toLowerCase()} yet.</p>}
          {sorted.map(tag => (
            <div key={tag.id} style={ROW}>
              {renamingId === tag.id ? (
                <>
                  <input className={styles.input} style={{ flex: 1 }} value={renameDraft} maxLength={40} autoFocus
                    onChange={e => setRenameDraft(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') saveRename(tag.id); if (e.key === 'Escape') setRenamingId(null); }} />
                  <button className={`${styles.btnSecondary} ${styles.btnIcon}`} disabled={busyId === tag.id || !renameDraft.trim()} onClick={() => saveRename(tag.id)} aria-label="Save"><Check size={14} /></button>
                  <button className={`${styles.btnGhost} ${styles.btnIcon}`} aria-label="Cancel rename" onClick={() => setRenamingId(null)}><X size={14} /></button>
                </>
              ) : mergingId === tag.id ? (
                <>
                  <select className={styles.input} style={{ flex: 1 }} value={mergeTargetId} autoFocus onChange={e => setMergeTargetId(e.target.value)}>
                    <option value="">Merge “{tag.name}” into…</option>
                    {sorted.filter(t => t.id !== tag.id).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                  <button className={styles.btnSecondary} disabled={busyId === tag.id || !mergeTargetId} onClick={() => requestMerge(tag)}>Merge</button>
                  <button className={`${styles.btnGhost} ${styles.btnIcon}`} aria-label="Cancel merge" onClick={() => setMergingId(null)}><X size={14} /></button>
                </>
              ) : (
                <>
                  <span style={{ flex: 1, fontSize: '0.9rem' }}>{tag.name}</span>
                  {canWrite && (
                    <>
                      <button className={`${styles.btnGhost} ${styles.btnIcon}`} title="Rename" disabled={!!busyId} onClick={() => { setRenamingId(tag.id); setRenameDraft(tag.name); setMergingId(null); }}><Pencil size={14} /></button>
                      {sorted.length > 1 && (
                        <button className={`${styles.btnGhost} ${styles.btnIcon}`} title="Merge into another tag" disabled={!!busyId} onClick={() => { setMergingId(tag.id); setMergeTargetId(''); setRenamingId(null); }}><GitMerge size={14} /></button>
                      )}
                      <button className={`${styles.btnGhost} ${styles.btnIcon}`} title="Delete" disabled={!!busyId} onClick={() => setDeletingTag(tag)}><Trash2 size={14} /></button>
                    </>
                  )}
                </>
              )}
            </div>
          ))}

          {canWrite && (
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
              <input className={styles.input} style={{ flex: 1 }} placeholder={`Add a shared ${label.toLowerCase().replace(/s$/, '')}…`} value={newName} maxLength={40}
                onChange={e => setNewName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addTag(); }} />
              <button className={styles.btnPrimary} disabled={adding || !newName.trim()} onClick={addTag}><Plus size={14} /> Add</button>
            </div>
          )}
        </>
      )}
      {error && <p className={styles.errorText} style={{ marginTop: '0.5rem' }}>{error}</p>}

      {deletingTag && (
        <KitDialog
          kind="question"
          title={`Delete shared tag “${deletingTag.name}”?`}
          onClose={() => setDeletingTag(null)}
          openOn="panel"
          footer={(
            <>
              <button type="button" className="btn btn-outline" onClick={() => setDeletingTag(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  const target = deletingTag;
                  setDeletingTag(null);
                  void removeTag(target);
                }}
              >
                Delete
              </button>
            </>
          )}
        >
          <p>Anything tagged with it loses that tag. Use Merge instead to keep the history under another tag.</p>
        </KitDialog>
      )}

      {mergingPair && (
        <KitDialog
          kind="question"
          title={`Merge “${mergingPair.loser.name}” into “${mergingPair.winner.name}”?`}
          onClose={() => setMergingPair(null)}
          openOn="panel"
          footer={(
            <>
              <button type="button" className="btn btn-outline" onClick={() => setMergingPair(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-lime"
                onClick={() => {
                  const { loser, winner } = mergingPair;
                  setMergingPair(null);
                  void executeMerge(loser, winner);
                }}
              >
                Merge
              </button>
            </>
          )}
        >
          <p>Everything tagged “{mergingPair.loser.name}” will be re-tagged “{mergingPair.winner.name}”, and “{mergingPair.loser.name}” will be removed.</p>
        </KitDialog>
      )}
    </div>
  );
}

function AwardTypeSection({ orgQuery, canWrite }: { orgQuery: string; canWrite: boolean }) {
  const [types, setTypes] = useState<RepTeamAwardType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newName, setNewName] = useState('');
  const [newEmoji, setNewEmoji] = useState<string | null>('🏆');
  const [adding, setAdding] = useState(false);
  const [pickerFor, setPickerFor] = useState<'new' | string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmoji, setEditEmoji] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showRetired, setShowRetired] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`/api/admin/rep-teams/shared-award-types${orgQuery}`);
      if (!res.ok) throw new Error('Could not load shared award types.');
      const data = await res.json();
      setTypes(data.awardTypes ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load shared award types.');
    } finally {
      setLoading(false);
    }
  }, [orgQuery]);
  useEffect(() => { load(); }, [load]);

  const active = types.filter(t => t.isActive);
  const retired = types.filter(t => !t.isActive);

  async function addType() {
    const name = newName.trim();
    if (!name) return;
    setAdding(true); setError('');
    try {
      const res = await fetch(`/api/admin/rep-teams/shared-award-types${orgQuery}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, emoji: newEmoji }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not add award type');
      setNewName(''); setNewEmoji('🏆');
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not add award type'); }
    finally { setAdding(false); }
  }

  async function patchType(id: string, body: { name?: string; emoji?: string | null; isActive?: boolean }) {
    setBusyId(id); setError('');
    try {
      const res = await fetch(`/api/admin/rep-teams/shared-award-types/${id}${orgQuery}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Update failed');
      setEditId(null);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Update failed'); }
    finally { setBusyId(null); }
  }

  return (
    <div className={styles.detailSection}>
      <p className={styles.detailSectionTitle}>Award types</p>
      <p className={styles.muted} style={{ margin: '0 0 0.75rem', fontSize: '0.8rem' }}>
        Standardize the awards every team hands out (e.g. MVP, Hustle). Retiring keeps past awards intact — it just removes the type from the picker.
      </p>

      {loading ? <LoadingState inline label="Loading award types…" /> : (
        <>
          {active.length === 0 && <p className={styles.muted} style={{ fontSize: '0.85rem' }}>No shared award types yet.</p>}
          {active.map(t => (
            <div key={t.id} style={ROW}>
              {editId === t.id ? (
                <>
                  <button className={styles.btnSecondary} style={{ fontSize: '1.05rem', padding: '0.2rem 0.5rem' }} onClick={() => setPickerFor(t.id)}>{editEmoji ?? '—'}</button>
                  <input className={styles.input} style={{ flex: 1 }} value={editName} maxLength={40} autoFocus
                    onChange={e => setEditName(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') patchType(t.id, { name: editName.trim(), emoji: editEmoji }); if (e.key === 'Escape') setEditId(null); }} />
                  <button className={`${styles.btnSecondary} ${styles.btnIcon}`} aria-label="Save" disabled={busyId === t.id || !editName.trim()} onClick={() => patchType(t.id, { name: editName.trim(), emoji: editEmoji })}><Check size={14} /></button>
                  <button className={`${styles.btnGhost} ${styles.btnIcon}`} aria-label="Cancel edit" onClick={() => setEditId(null)}><X size={14} /></button>
                </>
              ) : (
                <>
                  <span style={{ fontSize: '1.05rem', width: '1.6rem', textAlign: 'center' }}>{t.emoji ?? '—'}</span>
                  <span style={{ flex: 1, fontSize: '0.9rem' }}>{t.name}</span>
                  {canWrite && (
                    <>
                      <button className={`${styles.btnGhost} ${styles.btnIcon}`} title="Edit name & icon" disabled={!!busyId} onClick={() => { setEditId(t.id); setEditName(t.name); setEditEmoji(t.emoji); }}><Pencil size={14} /></button>
                      <button className={`${styles.btnGhost} ${styles.btnIcon}`} title="Retire" disabled={!!busyId} onClick={() => patchType(t.id, { isActive: false })}><Archive size={14} /></button>
                    </>
                  )}
                </>
              )}
            </div>
          ))}

          {canWrite && (
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
              <button className={styles.btnSecondary} style={{ fontSize: '1.05rem', padding: '0.2rem 0.6rem' }} onClick={() => setPickerFor('new')}>{newEmoji ?? '＋'}</button>
              <input className={styles.input} style={{ flex: 1 }} placeholder="Add a shared award type…" value={newName} maxLength={40}
                onChange={e => setNewName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addType(); }} />
              <button className={styles.btnPrimary} disabled={adding || !newName.trim()} onClick={addType}><Plus size={14} /> Add</button>
            </div>
          )}

          {retired.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <button className={styles.btnGhost} style={{ fontSize: '0.8rem' }} onClick={() => setShowRetired(s => !s)}>
                {showRetired ? 'Hide' : 'Show'} retired ({retired.length})
              </button>
              {showRetired && retired.map(t => (
                <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0', opacity: 0.7 }}>
                  <span style={{ fontSize: '1.05rem', width: '1.6rem', textAlign: 'center' }}>{t.emoji ?? '—'}</span>
                  <span style={{ flex: 1, fontSize: '0.9rem' }}>{t.name}</span>
                  {canWrite && (
                    <button className={styles.btnGhost} title="Restore" disabled={!!busyId} onClick={() => patchType(t.id, { isActive: true })}><RotateCcw size={14} /> Restore</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {error && <p className={styles.errorText} style={{ marginTop: '0.5rem' }}>{error}</p>}

      {pickerFor && (
        <AwardIconPicker
          value={pickerFor === 'new' ? newEmoji : editEmoji}
          onSelect={(emoji) => { if (pickerFor === 'new') setNewEmoji(emoji); else setEditEmoji(emoji); setPickerFor(null); }}
          onClose={() => setPickerFor(null)}
        />
      )}
    </div>
  );
}

/**
 * The club's shared DRILL set (Practice Plans Phase 2 — owner ruling 2026-08-01, "both now").
 *
 * Drills every team's coaches can pull into a practice, curated here. Same storage shape as the
 * shared tags and award types above — stored with no owning team — which is why this is a third
 * section on an existing screen rather than a new admin area.
 *
 * ⚠ Coaches may USE these but never rename or retire them; that stays here. And nothing is ever
 * seeded: a supplied drill list would be one sport talking to a platform that serves many, so this
 * section starts empty and fills as the club decides what its standard actually is.
 *
 * ⚠ **A SHARED DRILL CARRIES NO TAGS, deliberately (Phase 3, mig 221).** When categories became the
 * shared 'focus' tag vocabulary, that vocabulary was scoped per TEAM — and a shared drill belongs to
 * no team, so there is no correct list to offer here. The tag table does support org-shared rows
 * (`team_id IS NULL`), so the club-wide vocabulary is a real future option; it simply has no UI and
 * auto-creating it from one team's typing would put words in the club's mouth. The category input
 * that Phase 2 had here was REMOVED rather than left writing to a dropped column.
 */
function SharedDrillSection({ orgQuery, canWrite }: { orgQuery: string; canWrite: boolean }) {
  const [drills, setDrills] = useState<RepTeamDrill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showRetired, setShowRetired] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`/api/admin/rep-teams/shared-drills${orgQuery}`);
      if (!res.ok) throw new Error('Could not load shared drills.');
      const data = await res.json();
      setDrills(data.drills ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load shared drills.');
    } finally {
      setLoading(false);
    }
  }, [orgQuery]);
  useEffect(() => { load(); }, [load]);

  const active = drills.filter(d => d.isActive);
  const retired = drills.filter(d => !d.isActive);

  async function addDrill() {
    const name = newName.trim();
    if (!name) return;
    setAdding(true); setError('');
    try {
      const res = await fetch(`/api/admin/rep-teams/shared-drills${orgQuery}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not add drill');
      setNewName('');
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not add drill'); }
    finally { setAdding(false); }
  }

  async function patchDrill(id: string, body: Record<string, unknown>) {
    setBusyId(id); setError('');
    try {
      const res = await fetch(`/api/admin/rep-teams/shared-drills/${id}${orgQuery}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Update failed');
      setEditId(null);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Update failed'); }
    finally { setBusyId(null); }
  }

  return (
    <div className={styles.detailSection}>
      <p className={styles.detailSectionTitle}>Drills</p>
      <p className={styles.muted} style={{ margin: '0 0 0.75rem', fontSize: '0.8rem' }}>
        Drills every team&rsquo;s coaches can pull into a practice. They appear in each coach&rsquo;s
        picker alongside that team&rsquo;s own. Coaches can use them but can&rsquo;t rename or retire
        them — that stays here. Retiring keeps every practice plan that already used one intact.
      </p>

      {loading ? <LoadingState inline label="Loading shared drills…" /> : (
        <>
          {active.length === 0 && (
            <p className={styles.muted} style={{ fontSize: '0.85rem' }}>
              No shared drills yet. Add the ones your club wants every team running the same way.
            </p>
          )}
          {active.map(d => (
            <div key={d.id} style={ROW}>
              {editId === d.id ? (
                <>
                  <input className={styles.input} style={{ flex: 1 }} value={editName} maxLength={120} autoFocus
                    onChange={e => setEditName(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') patchDrill(d.id, { name: editName.trim() });
                      if (e.key === 'Escape') setEditId(null);
                    }} />
                  <button className={`${styles.btnSecondary} ${styles.btnIcon}`} aria-label="Save" disabled={busyId === d.id || !editName.trim()}
                    onClick={() => patchDrill(d.id, { name: editName.trim() })}>
                    <Check size={14} />
                  </button>
                  <button className={`${styles.btnGhost} ${styles.btnIcon}`} aria-label="Cancel edit" onClick={() => setEditId(null)}><X size={14} /></button>
                </>
              ) : (
                <>
                  <span style={{ flex: 1, fontSize: '0.9rem' }}>{d.name}</span>
                  {canWrite && (
                    <>
                      <button className={`${styles.btnGhost} ${styles.btnIcon}`} title="Edit" disabled={!!busyId}
                        onClick={() => { setEditId(d.id); setEditName(d.name); }}>
                        <Pencil size={14} />
                      </button>
                      <button className={`${styles.btnGhost} ${styles.btnIcon}`} title="Retire" disabled={!!busyId}
                        onClick={() => patchDrill(d.id, { isActive: false })}>
                        <Archive size={14} />
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          ))}

          {canWrite && (
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
              <input className={styles.input} style={{ flex: 1, minWidth: '12rem' }} placeholder="Add a shared drill…"
                value={newName} maxLength={120}
                onChange={e => setNewName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addDrill(); }} />
              <button className={styles.btnPrimary} disabled={adding || !newName.trim()} onClick={addDrill}>
                <Plus size={14} /> Add
              </button>
            </div>
          )}

          {retired.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <button className={styles.btnGhost} style={{ fontSize: '0.8rem' }} onClick={() => setShowRetired(s => !s)}>
                {showRetired ? 'Hide' : 'Show'} retired ({retired.length})
              </button>
              {showRetired && retired.map(d => (
                <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0', opacity: 0.7 }}>
                  <span style={{ flex: 1, fontSize: '0.9rem' }}>{d.name}</span>
                  {canWrite && (
                    <button className={styles.btnGhost} title="Restore" disabled={!!busyId}
                      onClick={() => patchDrill(d.id, { isActive: true })}>
                      <RotateCcw size={14} /> Restore
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {error && <p className={styles.errorText} style={{ marginTop: '0.5rem' }}>{error}</p>}
    </div>
  );
}

/**
 * Club Shared Book — the club admin's half of the two-key switch (owner ruling §8 Q1). Lives
 * here because this page is already "what crosses team lines in this club". Off = the per-team
 * switch does not appear for any head coach and no club layer is assembled anywhere.
 *
 * ⚠ ABSENT, not locked, off the Club plan: the whole section renders nothing when the server
 * says the feature isn't included — the ruling is that a customer never sees a door they
 * cannot open. The server GET is the only source of that answer; the client never guesses
 * from a plan id.
 */
function ClubBookSharingSection({ orgQuery }: { orgQuery: string }) {
  const [available, setAvailable] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [canWrite, setCanWrite] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  /** Re-read the server's answer. Used on mount, and as the recovery path after a failed
   *  toggle — the switch must never settle on a value the client merely assumed. */
  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/org/coach-settings${orgQuery}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setAvailable(!!data.club_book?.available);
      setEnabled(!!data.club_book?.enabled);
      setCanWrite(!!data.can_write);
    } catch {
      /* absent rather than an error state — a settings switch that failed to load is not
         news the admin can act on, and showing it wrongly-off would be worse. */
    } finally {
      setLoaded(true);
    }
  }, [orgQuery]);

  // Deferred a microtask, the idiom the other coach settings screens use — the first setState
  // then lands outside the effect's own commit rather than inside it.
  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  if (!loaded || !available) return null;

  async function toggle(next: boolean) {
    setSaving(true);
    setError('');
    setEnabled(next); // optimistic
    try {
      const res = await fetch(`/api/admin/org/coach-settings${orgQuery}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ club_book_sharing_enabled: next }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? 'Could not change this setting.');
      setEnabled(json.club_book_sharing_enabled === true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change this setting.');
      // Ask the server rather than assuming the pre-toggle value: a write that committed but
      // whose response was lost would otherwise show "Off" while the club is in fact sharing.
      await load();
    } finally {
      setSaving(false);
    }
  }

  return (
    <section style={{ padding: '1rem', marginBottom: '1.25rem', background: 'var(--card-bg)', border: '1px solid var(--home-line)', borderRadius: '8px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <Library size={18} style={{ color: 'var(--text-tertiary)', marginTop: 2 }} />
          <div>
            <p style={{ margin: 0, fontWeight: 600 }}>Teams can share their opponent books with each other</p>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: 'var(--white-55)', maxWidth: 620 }}>
              When on, each head coach can choose to share their team&apos;s scouting book — book
              line, observations, and their record against each opponent — with your club&apos;s
              other sharing teams. A coach sees the club&apos;s books only while sharing their own,
              every note stays labelled with its team and writer, and no team can ever edit or
              delete another team&apos;s notes. Nothing is shared until a head coach opts in, and
              nothing ever leaves your club.
            </p>
          </div>
        </div>
        <label className={canWrite ? styles.switchLabel : `${styles.switchLabel} ${styles.switchLocked}`}>
          <input type="checkbox" checked={enabled} disabled={!canWrite || saving}
            onChange={e => toggle(e.target.checked)} />
          <span style={{ fontSize: '0.85rem' }}>{enabled ? 'On' : 'Off'}</span>
        </label>
      </div>
      {error && <p className={styles.errorText} style={{ marginTop: '0.5rem' }}>{error}</p>}
    </section>
  );
}

export default function AdminSharedLibraryPage() {
  const { currentOrg, userRole } = useOrg();
  const orgSlug = currentOrg?.slug ?? '';
  const orgQuery = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
  const canWrite = userRole === 'owner' || userRole === 'admin';

  if (!orgSlug) return <div className={styles.page}><LoadingState label="Loading the shared library…" /></div>;

  return (
    <div className={styles.page}>
      {/* Header — the way back is the eyebrow's "Rep Teams" (the same door). The old subtitle described the
          page and was not re-homed — the paragraph below says it at length, and each section is one of
          the three (F3). */}
      {/* ⚖ No title of its own: Rep teams' frame names the place and lights this tab (Club Tier Stage 13i, A2). */}

      <p className={styles.muted} style={{ margin: '0 0 1.25rem', fontSize: '0.85rem', maxWidth: 640 }}>
        Curate a small set of tags, award types and drills shared across every team in your organization. They appear in each team&rsquo;s picker alongside that team&rsquo;s own private ones. Teams can use them but can&rsquo;t rename or delete them — that stays here.
      </p>

      <ClubBookSharingSection orgQuery={orgQuery} />

      <TagSection kind="game" label="Game tags" hint="Applied to games on the schedule (e.g. Provincials, Rivalry Week)." orgQuery={orgQuery} canWrite={canWrite} />
      <TagSection kind="expense" label="Money tags" hint="Applied to expenses in the money area (e.g. Winter dome, Fundraiser)." orgQuery={orgQuery} canWrite={canWrite} />
      <AwardTypeSection orgQuery={orgQuery} canWrite={canWrite} />
      <SharedDrillSection orgQuery={orgQuery} canWrite={canWrite} />
    </div>
  );
}
