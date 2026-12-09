'use client';

import { useEffect, useState } from 'react';
import { Callout, repKit } from '@/components/admin/kit/club/RepKit';
import { SEAL_PREVIEW_WORDS as W } from '@/lib/tournament-status-words';
import type { SealHeldBack, SealPreviewRow } from '@/lib/tournament-seal-preview';
import { joinWithAnd } from '@/lib/utils';
import styles from './SealPreview.module.css';

/**
 * THE SEAL WINDOW'S CHAMPIONS LIST (Club Website Stage 8 follow-ups A; ruling A2, drawing tab 2 "Before sealing"): each
 * division and tier, and who will be recorded as its champion — or "No champion" and why. Sealing stays allowed with a
 * gap; the window names it first. Read from the seal route's own preview, so it lists exactly what the seal writes.
 * Above the list, what the public record would hold back (an unpublished schedule, Standings off), while the club can
 * still act (owner 2026-12-08). Above, so a long list never pushes it below the fold under a fixed Seal button.
 */
export default function SealPreview({ tournamentId, orgQuery, onReady }: {
  tournamentId: string; orgQuery: string;
  /** True once the list is on screen, false while it loads, if it failed, and when the window closes: Seal waits for it. */
  onReady?: (ready: boolean) => void;
}) {
  const [preview, setPreview] = useState<{ rows: SealPreviewRow[]; heldBack: SealHeldBack | null } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    const join = orgQuery ? `${orgQuery}&` : '?';
    fetch(`/api/admin/seal-tournament${join}tournamentId=${encodeURIComponent(tournamentId)}`, { signal: ctrl.signal })
      .then(async res => {
        if (!res.ok) throw new Error(String(res.status));
        const body = await res.json() as { rows?: SealPreviewRow[]; heldBack?: SealHeldBack };
        setPreview({ rows: body.rows ?? [], heldBack: body.heldBack ?? null });
      })
      .catch(err => { if (!ctrl.signal.aborted) { console.error('[seal preview]', err); setFailed(true); } });
    return () => ctrl.abort();
  }, [tournamentId, orgQuery]);

  useEffect(() => {
    onReady?.(preview !== null);
    return () => onReady?.(false);
  }, [preview, onReady]);

  if (failed) return <p className={repKit.cellSub} role="alert">{W.failed}</p>;
  if (!preview) return <p className={repKit.cellSub} role="status">{W.loading}</p>;
  const { rows, heldBack } = preview;
  const warnings = [
    ...(heldBack?.divisions.length
      ? [W.unpublished(joinWithAnd(heldBack.divisions), heldBack.divisions.length === 1, heldBack.archived)] : []),
    ...(heldBack?.standingsOff ? [W.standingsOff(heldBack.archived)] : []),
  ];
  return (
    <>
    {warnings.length > 0 && (
      <Callout tone="warn" role="note">
        {warnings.map(w => <p key={w}>{w}</p>)}
      </Callout>
    )}
    {rows.length > 0 && <div className={repKit.tableFrame}>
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
    </div>}
    </>
  );
}
