'use client';

import { useState } from 'react';
import { ClubRow, ClubRowBand, ClubRowFrame, ClubRowList, RowAction, repKit } from '@/components/admin/kit/club/RepKit';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import { TEAM_TIME_ASK_WORDS, type TeamTimeAsk } from '@/lib/team-time-asks';

const W = TEAM_TIME_ASK_WORDS.list;

/**
 * "TEAMS ASK FOR FIELD TIME" on the Schedules page (Club seats Stage 4, ruling 14): what each asking team asked for, for the
 * people who give time (the list's own gate: the server sends it to nobody else). Above the schedules, only while one waits.
 * Its one action is Leave it; giving the time is building a schedule, which this page already does.
 */
export default function TeamTimeAsks({ asks, q, onLeft }: { asks: readonly TeamTimeAsk[]; q: string; onLeft: () => Promise<void> | void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  async function leave(teamId: string) {
    setBusy(teamId);
    setFailed(false);
    // org-slug-ok: `q` is built from the org context's slug by the page
    const res = await fetch(`/api/admin/schedules/time-asks?${q}`, {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ teamId }),
    }).catch(() => null);
    if (res?.ok) await onLeft(); else setFailed(true);
    setBusy(null);
  }

  if (!asks.length) return null;
  return (
    <div className={ck.noteAbove} data-team-time-asks>
      <ClubRowFrame>
        <ClubRowList inset label={W.heading}>
          <ClubRowBand count={asks.length}>{W.heading}</ClubRowBand>
          {asks.map(a => (
            <ClubRow key={a.teamId} title={a.team} caption={W.line(a)}
              beside={<RowAction quiet disabled={busy !== null} onClick={() => void leave(a.teamId)} aria-label={W.leaveLabel(a.team)}>{W.leave}</RowAction>} />
          ))}
        </ClubRowList>
      </ClubRowFrame>
      <p className={`${ck.hint} ${ck.tableNote}`}>{W.hint}</p>
      {failed && <p className={repKit.formError} role="alert">{W.leaveFailed}</p>}
    </div>
  );
}
