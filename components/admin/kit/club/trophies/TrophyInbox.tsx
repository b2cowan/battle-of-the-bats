'use client';
/**
 * THE TROPHY CASE'S INBOX (Club Website Stage 8, Session 8B; the drawing's tabs 7 and 9): "To approve" (a coach's answer, or one of
 * the product's own results), "Waiting on coaches" (an outside tournament that ended with no answer), and the changed notice a
 * saved product result carries when its source says something else now.
 *
 * ⚖ One tap, as drawn (owner 2026-12-07): "Add it" adds the item at the level it shows; "Edit" opens the Add window filled in;
 *   "Add all N" adds every item. Each still asks the one name question (T16), never refuses. Nothing goes in without the club.
 * ⚖ The coach's name is staff, shown here only (/legal Redraw §1). "Remind the coaches" reaches that team's current staff only.
 * ⚖ The changed notice's choices are decisions, not the row's door: pressing one never also opens the row (owner 2026-12-07).
 * ⚖ No dotted joins in a cell (owner 2026-11-26): a desk shows facts in columns; a phone row keeps two facts a line.
 * ⚖ A skip can be undone (owner 2026-12-07): the list's Skipped view holds what was skipped, each with Put it back.
 */
import { useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import { ClubRow, ClubRowList, ClubSection, RowAction, repKit } from '../RepKit';
import ck from '../ClubKit.module.css';
import { formatStoredDate } from '@/lib/timezone';
import { postJson } from '../photos/club-photos-client';
import { TROPHY_FINISHES, type TrophyFinish } from '@/lib/club-trophies-rules';
import {
  TROPHY_8B_WORDS as W8, TROPHY_LEVEL_WORDS, TROPHY_WORDS as W, addAll, changedNow, endedOn, finishShown, nameAskSeveralLead, nameAskSeveralRow,
  SEVERAL_FIELD_WORDS, skippedBy,
} from '@/lib/club-trophies-words';
import type { TrophyApproveItem, TrophyDeskRow, TrophyNameHit, TrophySkippedItem } from '@/lib/club-trophies-desk';
import type { WaitingItem } from '@/lib/club-trophy-reports';
import { trophyApi } from './TrophyWindows';
import css from './Trophies.module.css';

/** The finish: a numbered disc (1, 2, 3, or a plain ring) and the word, so colour is never the only sign (tab 4). */
export function FinishMark({ finish, finishText }: { finish: TrophyFinish; finishText: string | null }) {
  const n = TROPHY_FINISHES.indexOf(finish) + 1;
  return (
    <span className={css.finish}>
      <span className={`${css.medal} ${css[`medal${n}`]}`} aria-hidden>{n}</span>
      <span>{finishShown(finish, finishText)}</span>
    </span>
  );
}

/** The day it was won when the club said it, else the year alone. A day outside the season's year says its own year. */
export const whenWon = (r: { wonOn: string | null; year: number }) => (r.wonOn ? formatStoredDate(r.wonOn) : String(r.year));

type Done = (message: string) => void;
type Refusal = { code?: string; hits?: TrophyNameHit[] };

// ── Skipped (owner 2026-12-07) ─────────────────────────────────────────────────────────────────────────────────

/**
 * The list's Skipped view: what the club skipped from To approve (or removed after adding one of the product's own results), read
 * the way To approve read it, plus who skipped it and when. "Put it back" returns it to To approve, nothing more: it is still
 * added only from there. The caller has already narrowed the items (season, level, finish, search).
 */
export function SkippedList({ orgSlug, items, phone, everySeason, onDone }: {
  orgSlug: string; items: TrophySkippedItem[]; phone: boolean; everySeason: boolean; onDone: Done;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function putBack(item: TrophySkippedItem) {
    setBusy(true); setError(null);
    try {
      const r = await postJson(trophyApi(orgSlug), { action: 'unskip', key: item.key });
      if (r.ok) onDone(W8.unskippedToast);
      else if ((r.data as Refusal).code === 'offer_gone') onDone(W8.offerGone);
      else setError(W.failed);
    } catch { setError(W.failed); } finally { setBusy(false); }
  }

  const skipped = (i: TrophySkippedItem) => skippedBy(i.skipped.by, formatStoredDate(i.skipped.on));
  const button = (i: TrophySkippedItem) => <RowAction disabled={busy} onClick={() => void putBack(i)}>{W.putBack}</RowAction>;

  return (
    <>
      {error && <p className={`${ck.notice} ${ck.noticeBad}`} role="alert">{error}</p>}
      {phone ? (
        <ClubRowList inset label={W8.viewSkipped}>
          {items.map(i => (
            <ClubRow key={i.key} lead={<FinishMark finish={i.finish} finishText={i.finishText} />} leadOwnLine
              title={i.teamName} caption={<>{everySeason ? `${i.event}, ${whenWon(i)}` : i.event}<span className={css.sub}>{skipped(i)}</span></>}
              trail={<span className={css.trail}>{TROPHY_LEVEL_WORDS[i.eventLevel]}</span>}
              actions={button(i)} />
          ))}
        </ClubRowList>
      ) : (
        <div className={repKit.tableFrame}>
          <table className={`${repKit.table} ${css.grid}`}>
            <colgroup>
              <col className={css.colFinish} /><col /><col className={css.colTeam} /><col className={css.colFrom} /><col className={css.colFrom} />
              <col className={css.colPutBack} />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">{W.colFinish}</th><th scope="col">{W.colEvent}</th><th scope="col">{W.colTeam}</th>
                <th scope="col">{W.colAdded}</th><th scope="col">{W8.colSkipped}</th>
                <th scope="col"><span className={repKit.srOnly}>{W.putBack}</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map(i => (
                <tr key={i.key}>
                  <td><FinishMark finish={i.finish} finishText={i.finishText} /></td>
                  <td><span className={css.eventName}>{i.event}</span><span className={css.sub}>{whenWon(i)}</span><span className={css.sub}>{TROPHY_LEVEL_WORDS[i.eventLevel]}</span></td>
                  <td><span>{i.teamName}</span>{(i.ageGroup || i.teamLevel) && <span className={css.sub}>{[i.ageGroup, i.teamLevel].filter(Boolean).join(' ')}</span>}</td>
                  <td><span className={css.added}>{i.from}</span></td>
                  <td><span className={css.added}>{skipped(i)}</span></td>
                  <td><span className={css.inboxActions}>{button(i)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

// ── To approve ─────────────────────────────────────────────────────────────────────────────────────────────────

export function ToApprove({ orgSlug, items, phone, onEdit, onDone }: {
  orgSlug: string; items: TrophyApproveItem[]; phone: boolean; onEdit: (item: TrophyApproveItem) => void; onDone: Done;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ask, setAsk] = useState<{ items: TrophyApproveItem[]; hits: TrophyNameHit[] } | null>(null);

  async function add(list: TrophyApproveItem[], allowName = false) {
    setBusy(true); setError(null);
    try {
      const r = await postJson(trophyApi(orgSlug), { action: 'add_offers', allowName, items: list.map(i => ({ key: i.key, answeredAt: i.answeredAt })) });
      if (r.ok) { setAsk(null); onDone(list.length === 1 ? W.addedToast : `${Number(r.data.added) || list.length} placings added.`); return; }
      const data = r.data as Refusal;
      if (data.code === 'name_ask' && data.hits) { setAsk({ items: list, hits: data.hits }); return; }
      setAsk(null);
      if (data.code === 'offer_gone') { onDone(W8.offerGone); return; }
      setError(data.code === 'held' ? W.heldRefused : W.failed);
    } catch { setError(W.failed); } finally { setBusy(false); }
  }
  async function skip(item: TrophyApproveItem) {
    setBusy(true); setError(null);
    try {
      const r = await postJson(trophyApi(orgSlug), { action: 'skip', key: item.key, answeredAt: item.answeredAt });
      if (r.ok) onDone(W8.skippedToast);
      else if ((r.data as Refusal).code === 'offer_gone') onDone(W8.offerGone);
      else setError(W.failed);
    } catch { setError(W.failed); } finally { setBusy(false); }
  }

  const buttons = (i: TrophyApproveItem) => (
    <>
      <RowAction quiet disabled={busy} onClick={() => void skip(i)}>{W8.skipIt}</RowAction>
      <RowAction quiet disabled={busy} onClick={() => onEdit(i)}>{W8.editIt}</RowAction>
      <RowAction disabled={busy} onClick={() => void add([i])}>{W8.addIt}</RowAction>
    </>
  );

  return (
    <ClubSection id="trophy-approve" title={W8.toApprove} meta={items.length} list={phone}
      actions={items.length > 1 ? <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void add(items)}>{addAll(items.length)}</button> : undefined}>
      <p className={`${ck.hint} ${phone ? css.sectionLead : ''}`}>{W8.toApproveLead}</p>
      {error && <p className={`${ck.notice} ${ck.noticeBad}`} role="alert">{error}</p>}
      {phone ? (
        <ClubRowList inset label={W8.toApprove}>
          {items.map(i => (
            <ClubRow key={i.key} lead={<FinishMark finish={i.finish} finishText={i.finishText} />} leadOwnLine
              title={i.teamName} caption={<>{i.event}<span className={css.sub}>{i.from}</span></>}
              trail={<span className={css.trail}>{TROPHY_LEVEL_WORDS[i.eventLevel]}</span>}
              actions={buttons(i)} />
          ))}
        </ClubRowList>
      ) : (
        <div className={repKit.tableFrame}>
          <table className={`${repKit.table} ${css.grid}`}>
            <colgroup><col className={css.colFinish} /><col /><col className={css.colTeam} /><col className={css.colFrom} /><col className={css.colActions} /></colgroup>
            <thead>
              <tr>
                <th scope="col">{W.colFinish}</th><th scope="col">{W.colEvent}</th><th scope="col">{W.colTeam}</th>
                <th scope="col">{W.colAdded}</th><th scope="col"><span className={repKit.srOnly}>{W8.toApprove}</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map(i => (
                <tr key={i.key}>
                  <td><FinishMark finish={i.finish} finishText={i.finishText} /></td>
                  <td><span className={css.eventName}>{i.event}</span><span className={css.sub}>{TROPHY_LEVEL_WORDS[i.eventLevel]}</span></td>
                  <td><span>{i.teamName}</span>{(i.ageGroup || i.teamLevel) && <span className={css.sub}>{[i.ageGroup, i.teamLevel].filter(Boolean).join(' ')}</span>}</td>
                  <td><span className={css.added}>{i.from}</span></td>
                  <td><span className={css.inboxActions}>{buttons(i)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {ask && (
        <KitDialog kind="question" raised title={W.nameAskTitle} onClose={() => setAsk(null)} busy={busy}
          footer={(
            <>
              <DialogCancel>{W.nameAskBack}</DialogCancel>
              <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void add(ask.items, true)}>{W.nameAskGo}</button>
            </>
          )}>
          <p>{nameAskSeveralLead}</p>
          <ul className={css.askList}>
            {ask.hits.map((h, n) => {
              const i = ask.items[h.row ?? 0];
              return <li key={n}>{nameAskSeveralRow(`${i?.teamName ?? ''}, ${i?.event ?? ''} (${SEVERAL_FIELD_WORDS[h.field].toLowerCase()})`, h.name, h.team)}</li>;
            })}
          </ul>
        </KitDialog>
      )}
    </ClubSection>
  );
}

// ── Waiting on coaches ─────────────────────────────────────────────────────────────────────────────────────────

export function WaitingOnCoaches({ orgSlug, items, phone, onAddYourself, onDone }: {
  orgSlug: string; items: WaitingItem[]; phone: boolean; onAddYourself: (w: WaitingItem) => void; onDone: Done;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function remind(w: WaitingItem) {
    setBusy(w.eventId); setError(null);
    try {
      const r = await postJson(trophyApi(orgSlug), { action: 'remind', eventId: w.eventId });
      if (r.ok) { onDone(W8.remindedToast); return; }
      if ((r.data as Refusal).code === 'today') { setError(W8.remindedToday); return; }
      if ((r.data as Refusal).code === 'no_staff') { setError(W8.noCoachesToRemind); return; }
      onDone(W8.offerGone);
    } catch { setError(W.failed); } finally { setBusy(null); }
  }
  // As drawn: Remind the quiet one, Add it yourself the olive. "Reminded today" replaces Remind for a day (the database holds it too).
  const buttons = (w: WaitingItem) => (
    <>
      {w.remindedToday
        ? <span className={css.added}>{W8.remindedToday}</span>
        : <RowAction quiet disabled={!!busy} onClick={() => void remind(w)}>{W8.remindCoaches}</RowAction>}
      <RowAction disabled={!!busy} onClick={() => onAddYourself(w)}>{W8.addItYourself}</RowAction>
    </>
  );
  return (
    <ClubSection id="trophy-waiting" title={W8.waiting} meta={items.length} list={phone}>
      <p className={`${ck.hint} ${phone ? css.sectionLead : ''}`}>{W8.waitingLead}</p>
      {error && <p className={`${ck.notice} ${ck.noticeBad}`} role="alert">{error}</p>}
      {phone ? (
        <ClubRowList inset label={W8.waiting}>
          {items.map(w => (
            <ClubRow key={w.eventId} title={w.event} caption={w.teamName}
              trail={<span className={css.trail}>{endedOn(formatStoredDate(w.lastDay))}</span>}
              actions={buttons(w)} />
          ))}
        </ClubRowList>
      ) : (
        <div className={repKit.tableFrame}>
          <table className={`${repKit.table} ${css.grid}`}>
            <colgroup><col /><col className={css.colTeam} /><col className={css.colEnded} /><col className={css.colActions} /></colgroup>
            <thead>
              <tr>
                <th scope="col">{W.colEvent}</th><th scope="col">{W.colTeam}</th><th scope="col">{W8.colEnded}</th>
                <th scope="col"><span className={repKit.srOnly}>{W8.waiting}</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map(w => (
                <tr key={w.eventId}>
                  <td><span className={css.eventName}>{w.event}</span>{w.where && <span className={css.sub}>{w.where}</span>}</td>
                  <td>{w.teamName}</td>
                  <td>{formatStoredDate(w.lastDay)}</td>
                  <td><span className={css.inboxActions}>{buttons(w)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ClubSection>
  );
}

// ── The changed notice (T14) ───────────────────────────────────────────────────────────────────────────────────

export function ChangedNotice({ orgSlug, row, onDone }: { orgSlug: string; row: TrophyDeskRow; onDone: Done }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const c = row.changed;
  if (!c) return null;
  async function choose(choice: 'update' | 'keep' | 'remove') {
    setBusy(true); setError(null);
    try {
      const r = await postJson(trophyApi(orgSlug), { action: 'changed', trophyId: row.id, choice });
      if (r.ok) { onDone(choice === 'update' ? W8.updatedToast : choice === 'keep' ? W8.keptToast : W.removedToast); return; }
      setError(W.failed);
    } catch { setError(W.failed); } finally { setBusy(false); }
  }
  // A choice is a decision, never the row's door (owner 2026-12-07): stop the press reaching the row.
  return (
    <div className={`${ck.notice} ${ck.noticeWarn} ${css.changed}`} role="note" onClick={e => e.stopPropagation()}>
      <div className={ck.noticeBody}>
        <p className={css.changedText}><strong>{c.league ? W8.changedLeague : W8.changedTournament}</strong>{' '}
          {changedNow(c.teamName, c.now as Parameters<typeof changedNow>[1], finishShown(row.finish, row.finishText))}</p>
        <span className={css.inboxActions}>
          <RowAction quiet disabled={busy} onClick={() => setAsking(true)}>{W8.removeIt}</RowAction>
          <RowAction quiet disabled={busy} onClick={() => void choose('keep')}>{W8.keepIt}</RowAction>
          {c.canUpdate && <RowAction disabled={busy} onClick={() => void choose('update')}>{W8.updateIt}</RowAction>}
        </span>
        {error && <p className={`${ck.notice} ${ck.noticeBad}`} role="alert">{error}</p>}
      </div>
      {/* Remove asks first, as every removal in the case does (the trophy window's own question). */}
      {asking && (
        <KitDialog kind="question" raised title={W.removeTitle} onClose={() => setAsking(false)} busy={busy}
          footer={(
            <>
              <DialogCancel>{W.cancel}</DialogCancel>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void choose('remove')}>{W.removeIt}</button>
            </>
          )}>
          <p>{W.removeBody}</p>
        </KitDialog>
      )}
    </div>
  );
}
