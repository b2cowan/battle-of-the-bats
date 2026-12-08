'use client';
import { useState } from 'react';
import { WhereLine } from '@/components/venue/WhereField';
import { ClubTimeLine } from '@/components/venue/ClubTimeLine';
import { CLUB_TIME_WORDS, clubTimeLine, clubTimeSeriesLine } from '@/lib/club-time-words';
import type { ClubTime } from '@/lib/club-time';
import { TIME_HANDOFF_WORDS } from '@/lib/league-time-handoff';
import { useClashCheck } from '@/components/venue/useClashCheck';
import { pickedVenueKinds, type WhereValue } from '@/lib/where-field';
import { clashLine, leagueRefusalLine, leagueSeriesLine } from '@/lib/venue-clash-words';
import { PERMIT_WORDS } from '@/lib/permit-words';
import type { ClashFinding } from '@/lib/venue-clash';
import type { ClubVenueOption } from '@/lib/types';
import ck from '../../ClubKit.module.css';

/**
 * "See the permit" (9d-2a step 7; frames b4, c3, i): the quiet line's door to the one permit it is about. Absent when the
 * line is about several permits (`permitId` null — never a guess) or the host cannot open a permit (no `onOpen`).
 */
export function SeePermitDoor({ permitId, onOpen }: { permitId: string | null | undefined; onOpen?: (permitId: string) => void }) {
  if (!permitId || !onOpen) return null;
  return <button type="button" className={ck.link} onClick={() => onOpen(permitId)}>{PERMIT_WORDS.seeThePermit}</button>;
}

/**
 * "Ask the club for this time" (Scheduling simplicity pass, Session A; hub tab 4): the told line's second door, for a league
 * admin (the one ask they have, `askForTime`: House league's time ask, Club Tier 13d). Pressed once, it says when it was
 * asked and who sees it.
 */
function AskTimeDoor({ path }: { path: string }) {
  const [asked, setAsked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (asked) return <span>{TIME_HANDOFF_WORDS.ask.asked(asked)} {TIME_HANDOFF_WORDS.ask.seen}</span>;
  return (
    <>
      <button type="button" className={ck.link} disabled={busy} aria-busy={busy || undefined} onClick={async () => {
        setBusy(true); setFailed(false);
        const res = await fetch(path, { method: 'POST' }).catch(() => null);
        const data = res ? await res.json().catch(() => null) as { askedAt?: string | null; code?: string } | null : null;
        setBusy(false);
        const at = res?.ok || data?.code === 'asked_recently' ? data?.askedAt ?? null : null;
        if (at) setAsked(at); else setFailed(true);
      }}>{busy ? TIME_HANDOFF_WORDS.ask.asking : CLUB_TIME_WORDS.askForTime}</button>
      {failed && <span role="alert"> {TIME_HANDOFF_WORDS.ask.failed}</span>}
    </>
  );
}

/** One live-check answer per date (`/venue-check`). */
interface LeagueCheckResult {
  date: string;
  refusal: {
    partnerLabel: string; partnerKind: 'game' | 'practice';
    partnerStartsAt: string | null; partnerEndsAt: string | null; matchedOn: 'facility' | 'venue';
  } | null;
  crossProgram: ClashFinding[];
  /** Whose time the date is (Scheduling simplicity pass, Session A), else null. */
  clubTime?: ClubTime | null;
}
/** The save's placing refusal, said before the press (Scheduling end to end Stage 6, ruling 10, S6·4): a league admin on
 *  the club's ground off the division's time. */
interface LeaguePlacing { words: string; code: string }
interface LeagueCheck { results: LeagueCheckResult[]; placing: LeaguePlacing | null; booker: string; readsPermits: boolean; canAsk: boolean }
const readLeagueCheck = (json: unknown): LeagueCheck => {
  const j = json as { results?: unknown; placing?: unknown; booker?: unknown; readsPermits?: unknown; canAsk?: unknown } | null;
  const placing = j?.placing && typeof (j.placing as LeaguePlacing).words === 'string' ? j.placing as LeaguePlacing : null;
  return {
    results: Array.isArray(j?.results) ? j!.results as LeagueCheckResult[] : [], placing,
    booker: typeof j?.booker === 'string' ? j.booker : '', readsPermits: j?.readsPermits === true, canAsk: j?.canAsk === true,
  };
};
/** What Create compares with the line on screen: the cross-program findings, a refusal, and the placing answer. */
const countLeagueCheck = (c: LeagueCheck) =>
  c.results.reduce((n, x) => n + x.crossProgram.length + (x.refusal ? 1 : 0), 0) + (c.placing ? 1 : 0);

/**
 * House league's window line (specimen 3, Asks 4–5): the league's own refusals in red under the field, before
 * Create (Create greyed) — what it refuses is unchanged — and another program's booking in amber, never blocking.
 * ⚖ A REFUSAL IS SAID ONCE (owner 2026-12-01, over Stage 6's drawing, tab 6 note 3): the placing answer reads like the
 * double booking — here, in red, with the button greyed — rather than amber here and then again after the press.
 * The check runs as soon as a date, a time and one of the club's venues are set, and again on any change; Create
 * asks once more first (the hook's one rule). The words are `lib/venue-clash-words.ts`'s.
 */
export function useLeagueLine(opts: {
  checkPath: string;
  sport: string | null | undefined;
  where: WhereValue;
  /** The club's venues — the picked one's facilities give the line its noun ("can't share a field"). */
  venues: readonly ClubVenueOption[];
  kind: 'game' | 'practice';
  /** One booking… */
  occurrence?: { date: string; startTime: string; endTime: string } | null;
  /** …or a practice series (expanded on the server by the save's own generator)… */
  series?: { dayOfWeek: number; startDate: string; endDate: string; startTime: string; endTime: string } | null;
  /** …or the dates an edit of a series reaches (Stage 11b Part 4). */
  occurrences?: { date: string; startTime: string; endTime: string }[] | null;
  excludeGameId?: string | null;
  /** A game's division: the check asks about the side of its game time the save would put it on (`placeGame`). */
  divisionId?: string | null;
  /** The practices an edit moves: never a clash with themselves. */
  excludePracticeIds?: string[] | null;
  teamId?: string | null;
  /** Opens the permit the quiet line is about (the game window's "See the permit"); absent = no door. */
  onSeePermit?: (permitId: string) => void;
  /** The placing line's door to the division's open times (Stage 5's list; the game window's), with its words. */
  openTimesDoor?: { label: string; onOpen: () => void } | null;
}) {
  const { checkPath, sport, where, venues, kind, occurrence, series, occurrences, excludeGameId, divisionId, excludePracticeIds, teamId, onSeePermit, openTimesDoor } = opts;
  const ready = where.source === 'club' && !!where.orgVenueId && (
    series ? !!(series.startDate && series.endDate && series.startTime && series.endTime)
      : occurrences ? occurrences.length > 0 && occurrences.every(o => o.date && o.startTime)
        : !!(occurrence?.date && occurrence.startTime)
  );
  const { result: check, pending, checking, lineIsCurrent } = useClashCheck(
    ready ? {
      path: checkPath,
      body: {
        kind, orgVenueId: where.orgVenueId, orgVenueFacilityId: where.orgVenueFacilityId,
        ...(series ? { series } : { occurrences: occurrences ?? [occurrence] }),
        excludeGameId: excludeGameId ?? null, ...(divisionId ? { divisionId } : {}), excludePracticeIds: excludePracticeIds ?? [], teamId: teamId ?? null,
      },
    } : null,
    readLeagueCheck,
    countLeagueCheck,
  );
  const result = check?.results ?? null;
  const placing = check?.placing ?? null;

  const ctx = {
    sport, venueName: where.location, facilityName: where.orgVenueFacilityId ? where.fieldNumber : null,
    kinds: pickedVenueKinds(where, venues),
  };
  const refusalAt = (result ?? []).find(r => r.refusal);
  const refusal = refusalAt?.refusal
    ? leagueRefusalLine({
        sport, kinds: ctx.kinds, matchedOn: refusalAt.refusal.matchedOn, venueName: ctx.venueName, facilityName: ctx.facilityName,
        partnerLabel: refusalAt.refusal.partnerLabel, partnerKind: refusalAt.refusal.partnerKind, proposedKind: kind,
        startIso: refusalAt.refusal.partnerStartsAt, endIso: refusalAt.refusal.partnerEndsAt,
        date: series || occurrences ? refusalAt.date : null,
      })
    : null;
  const cross = result?.some(r => r.crossProgram.length)
    ? (series || occurrences
        ? leagueSeriesLine(result.map(r => ({ date: r.date, findings: r.crossProgram })), ctx)
        : clashLine(result[0]?.crossProgram ?? [], ctx))
    : null;
  // ⚖ Whose time it is (Scheduling simplicity pass, Session A; hub tab 4): the hours the club has (grey), or the club's time
  // it didn't give house league (amber, told) with house league's two doors under it. A refusal by the club's switch comes
  // back as the placing answer above, so this line never repeats it.
  const times = (result ?? []).map(r => r.clubTime ?? null);
  const timeCtx = { sport, booker: check?.booker ?? '', noun: kind, nounPlural: `${kind}s` };
  const timeSaid = times.some(Boolean)
    ? (series || occurrences ? clubTimeSeriesLine(times, (result ?? []).map(r => r.date), timeCtx) : clubTimeLine(times[0], timeCtx))
    : null;
  const told = timeSaid?.tone === 'warn';
  const askPath = checkPath.replace('/venue-check', '/time-ask');
  // The placing answer (Stage 6): with Stage 5's door to the open times, where the window has them and they aren't showing.
  return {
    /** The line itself carries the door to the open times (the placing refusal's, or the told line's), so a window drops
     *  its own copy of that door (/design 2026-12-07: the game window showed it twice). */
    opensTimes: !!openTimesDoor && ((!!placing && placing.code !== 'typed_place') || (!!timeSaid && !placing && told)),
    refused: !!refusal || !!placing,
    /** The placing sentence on screen, so a window whose save came back with it doesn't say it a second time. */
    placingSaid: placing?.words ?? null,
    line: refusal || placing || cross || timeSaid ? (
      <>
        {placing && <WhereLine tone="refuse" rest={placing.words}
          door={openTimesDoor && placing.code !== 'typed_place'
            ? <button type="button" className={ck.link} onClick={openTimesDoor.onOpen}>{openTimesDoor.label}</button> : undefined} />}
        {refusal && <WhereLine tone="refuse" lead={refusal.lead} rest={refusal.rest} />}
        {cross && <WhereLine tone={cross.tone} lead={cross.lead} rest={cross.rest} />}
        {/* Not under the placing refusal (owner 2026-12-01): two answers about the same time read as a disagreement. */}
        {timeSaid && !placing && (
          <ClubTimeLine line={timeSaid}
            doors={<>
              {check?.readsPermits && <SeePermitDoor permitId={timeSaid.permitId} onOpen={onSeePermit} />}
              {told && openTimesDoor && <button type="button" className={ck.link} onClick={openTimesDoor.onOpen}>{CLUB_TIME_WORDS.openTimes(check?.booker ?? '')}</button>}
              {told && check?.canAsk && <AskTimeDoor path={askPath} />}
            </>} />
        )}
      </>
    ) : null,
    // Create and ✓ also wait for the first answer: this line can refuse, so the button isn't ready until it has spoken.
    checking: checking || pending,
    lineIsCurrent,
  };
}
