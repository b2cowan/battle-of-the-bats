'use client';

import { useEffect, useState } from 'react';
import { repKit } from '@/components/admin/kit/club/RepKit';
import { SEAL_PREVIEW_WORDS as W } from '@/lib/tournament-status-words';
import type { SealPreviewRow } from '@/lib/tournament-seal-preview';
import styles from './SealPreview.module.css';

/**
 * THE SEAL WINDOW'S CHAMPIONS LIST (Club Website Stage 8 follow-ups A; ruling A2, drawing tab 2 "Before sealing"): each
 * division and tier, and who will be recorded as its champion — or "No champion" and why. Sealing stays allowed with a
 * gap; the window names it first. Read from the seal route's own preview, so it lists exactly what the seal writes.
 */
export default function SealPreview({ tournamentId, orgQuery }: { tournamentId: string; orgQuery: string }) {
  const [rows, setRows] = useState<SealPreviewRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    const join = orgQuery ? `${orgQuery}&` : '?';
    fetch(`/api/admin/seal-tournament${join}tournamentId=${encodeURIComponent(tournamentId)}`, { signal: ctrl.signal })
      .then(async res => {
        if (!res.ok) throw new Error(String(res.status));
        const body = await res.json() as { rows?: SealPreviewRow[] };
        setRows(body.rows ?? []);
      })
      .catch(err => { if (!ctrl.signal.aborted) { console.error('[seal preview]', err); setFailed(true); } });
    return () => ctrl.abort();
  }, [tournamentId, orgQuery]);

  if (failed) return <p className={repKit.cellSub} role="alert">{W.failed}</p>;
  if (!rows) return <p className={repKit.cellSub} role="status">{W.loading}</p>;
  if (rows.length === 0) return null;
  return (
    <div className={repKit.tableFrame}>
      <table className={repKit.table}>
        <thead>
          <tr>
            <th scope="col">{W.heads.division}</th>
            <th scope="col">{W.heads.tier}</th>
            <th scope="col" className={styles.wrapHead}>{W.heads.champion}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>{r.division}</td>
              <td>{r.tierLabel ?? W.noTier}</td>
              <td>
                {r.champion
                  ? <b>{r.champion}</b>
                  : <>
                    <span className={`${repKit.chip} ${repKit.chipWarn}`}>{W.noChampion}</span>
                    {r.gap && <span className={repKit.cellSub}>{W.gap[r.gap]}</span>}
                  </>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
