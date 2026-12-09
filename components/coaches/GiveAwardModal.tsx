'use client';
import { useId, useMemo, useState } from 'react';
import Link from 'next/link';
import { Printer, Share } from 'lucide-react';
import AwardShareWindow from '@/components/coaches/AwardShareWindow';
import shareStyles from '@/components/coaches/AwardShareWindow.module.css';
import { AWARD_SHARE_WORDS as SHARE_WORDS, type AwardShareLook } from '@/lib/award-share-picture';
import DateInput from '@/components/shared/DateInput';
import { useAwardTypePicker } from '@/components/coaches/AwardTypePicker';
import SublinedChoice, { type SublinedOption } from '@/components/coaches/SublinedChoice';
import type { RepTeamAwardType, RepPlayerAward } from '@/lib/types';
import {
  AWARD_FOR_WORDS, awardForSubline, awardNotePlaceholder, nearDuplicateAward, nearDuplicateSentence, type AwardForOption,
} from '@/lib/rep-award-occasion';
import { tournamentToday } from '@/lib/timezone';
import { AWARDS_BY_PLAYER_WORDS, lastAwardByPlayer, playerWithNumber } from '@/lib/awards-by-player';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import QuestionShell, { QuestionCancel, QuestionReason } from '@/components/coaches/QuestionShell';
import SheetRemoveButton from '@/components/coaches/SheetRemoveButton';

/**
 * "Give an award" moment (Coach Tags & Player Awards Phase 2) — opened either from a specific
 * event (eventContext set, no event-picker needed since the coach is already looking at it) or
 * generally from the awards report page (eventContext null — a free-text tournament/occasion,
 * or left blank for a general season recognition). Save closes it (owner, 2026-07-12); a second
 * award for the same event is a re-tap of "Give an award".
 *
 * ⚠ ANY EVENT (owner, 2026-09-25) — a practice, a team event or a whole tournament as well as a
 * game. The caller builds `eventContext.label` with `awardOccasionLabel` (never "vs …" by hand)
 * and passes the event's type, which only picks the note's example text here.
 *
 * ⚠ WHICH GAME (owner, 2026-10-02 — plan COACH_AWARD_OCCASION_PLAN.md). From the Awards page
 * (`eventContext` null, a new award) the window asks what the award is FOR: the season's events that
 * have happened (`forEvents`, built by `awardForOptions`), opening on the newest that can carry an
 * award; "Something else" (the typed occasion plus the day it happened); or "The season". A typed
 * occasion was the only way in before, so last night's game was given as words, dated today, and
 * given again from the game — two MVPs for one game on production (Alex Tennant, 2026-10-01).
 *
 * ⚠ THE DOUBLE-CHECK (ruling 4) speaks from both doors: the same award to the same player within two
 * days says so above Note. It never blocks — the exact same game is still refused by the server.
 *
 * ⚠ EDIT MODE (`editing` set — Awards One Tag Idiom Part A, 2026-09-11): the same form fixes a
 * mis-given award instead of creating a new one. Pre-filled from `editing`, titled "Edit award",
 * PATCHes `editing.id` rather than POSTing. Which EVENT the award is for is NOT editable — a wrong
 * event is remove-and-re-give, same as a tag on the wrong event — so the caller must pass an
 * `eventContext` that matches `editing` itself (or null for a general award).
 *
 * ⚖ THE AWARD'S DOORS ARE IN THIS WINDOW (owner 2026-12-08 — a NAMED REVERSAL of R0, 2026-09-11): the Awards
 * report's desktop row opens this window (the portal's row-opens-its-record rule) and its print · pencil · bin icons
 * are gone. "Remove award" (asking first) stands ALONE at the foot's left; "Share as a picture" then "Print certificate"
 * end the body (D5, owner 2026-12-08, amending the same day's foot — with Share added the foot wrapped), the order the
 * phone's award sheet uses. R0's reason — never two paths to one destructive click — still holds: a host that passes
 * `onRemove` must not also keep a bin of its own. Both hosts that edit pass both (the Awards report, and the schedule's
 * game window since the same day: each award under "Awards given" is a row that opens this window).
 *
 * ⚖ THE SHARE DOOR (Coach Awards and Goals Stage 4, R1/R2, L3/L4, D4): shown when the host passes `shareLook`, the
 * award's player is on the roster (L3 — a player who has left gets no door and no words; Print stays), and the player
 * is not marked "Leave out of share pictures" (L4 — then a quiet line says so, so a missing door never reads as a
 * fault). It opens `AwardShareWindow` RAISED over this one, so nothing typed here is lost; the picture is the SAVED
 * award, so with a change typed it asks first, as Print certificate does.
 *
 * ⚖ EACH PLAYER'S LAST AWARD (Coach Awards and Goals Stage 2, A4, owner 2026-12-06): Player is the For field's
 * two-line list — the name, the player's last award as the second line, its date at the right, or "No award yet this
 * season". This is where the choice is made, so this is where the fact sits. ROSTER ORDER, as before: nothing moves to
 * the top, nothing sorts by who has waited longest. The closed field shows the name only.
 *
 * ⚖ THE ONE WINDOW (One Window Stage 2c, owner ruling B3, 2026-10-19): a stray tap outside does nothing (it dropped a
 * half-given award before), and with anything changed — the player, the award, the occasion, its day or the note —
 * ×, Close, Escape and the phone's Back ask in the foot first. The icon chooser and the library drawer
 * (`picker.overlays`) open as siblings AFTER the window, so they stand over it.
 */
/** The "For" answers that are not one event. An event's own answer is its id (a uuid). */
const FOR_ELSE = 'else';
const FOR_SEASON = 'season';
/** The newest events listed first; the rest sit under "Earlier in the season", after the two
 *  answers that are not one event — so those two stay near the top however long the season runs.
 *  ⚠ FOUR, MEASURED: four events, the "Other" band and its two answers fill the list's height
 *  (`.convWhatList`, 21rem) exactly; at six, "Something else" and "The season" opened below the fold. */
const FOR_RECENT = 4;

/**
 * The "For" dropdown's answers, in the shared sub-lined dropdown (`SublinedChoice` — a native
 * <select> can't carry a second line or a greyed row with its reason). ⚠ It FLOATS over the window
 * rather than opening in flow: opening a field must not resize the window (§80 walk, 2026-08-23).
 */
function forChoices(events: readonly AwardForOption[]): SublinedOption<string>[] {
  const event = (o: AwardForOption, group?: string): SublinedOption<string> => ({
    value: o.eventId, name: o.label, sub: awardForSubline(o), group, disabled: o.state !== 'open',
  });
  return [
    ...events.slice(0, FOR_RECENT).map(o => event(o)),
    { value: FOR_ELSE, name: AWARD_FOR_WORDS.somethingElse, sub: AWARD_FOR_WORDS.somethingElseSub, group: AWARD_FOR_WORDS.otherGroup },
    { value: FOR_SEASON, name: AWARD_FOR_WORDS.season, sub: AWARD_FOR_WORDS.seasonSub, group: AWARD_FOR_WORDS.otherGroup },
    ...events.slice(FOR_RECENT).map(o => event(o, AWARD_FOR_WORDS.earlier)),
  ];
}

export default function GiveAwardModal({
  orgSlug,
  teamId,
  players,
  awardTypes,
  eventContext,
  forEvents,
  existingAwards,
  editing,
  certificateHref,
  shareLook,
  onRemove,
  onClose,
  onChanged,
}: {
  orgSlug: string;
  teamId: string;
  /** `firstName` / `leftOutOfPictures` (the awards list's own slice) are what the share door reads. */
  players: { id: string; name: string; number: string | null; firstName?: string; leftOutOfPictures?: boolean }[];
  awardTypes: RepTeamAwardType[];
  /** `day` (YYYY-MM-DD, org zone) lets the double-check compare against the event's own date. */
  eventContext: { id: string; label: string; eventType?: string | null; day?: string } | null;
  /** The "For" dropdown's events (`awardForOptions`) for a new award with no `eventContext`; null while
   *  they load. Left out, the dropdown offers only "Something else" and "The season". */
  forEvents?: AwardForOption[] | null;
  /** The team's awards, for the near-duplicate line. Left out, the line never shows. */
  existingAwards?: readonly RepPlayerAward[];
  /** Set to edit an already-given award in place instead of giving a new one. */
  editing?: RepPlayerAward | null;
  /** Edit mode: the award's certificate — "Print certificate", which ends the window's body (D5, 2026-12-08). */
  certificateHref?: string;
  /** Edit mode: the team's side of the share picture (the awards list's `share`). Left out, there is no share door. The
   *  door also needs the award's player in `players` (on the roster — L3) carrying `firstName`, and not marked (L4). */
  shareLook?: AwardShareLook | null;
  /** Edit mode: the host asks "Remove …?" and deletes — 'removed' closes the window, 'kept' (the coach said no)
   *  leaves it, anything else is the failure's sentence, shown in the foot. Passed only by a host with no bin of its own. */
  onRemove?: () => Promise<'removed' | 'kept' | string>;
  onClose: () => void;
  // Fired after EITHER a successful save or an inline type-creation — both change what the
  // parent's own awardTypes/awards state should show, so both need to trigger its refetch
  // (a type created here but never followed by a save must not go stale in the parent).
  onChanged: () => void;
}) {
  const base = `/api/coaches/${orgSlug}/teams/${teamId}/awards`;
  const [playerId, setPlayerId] = useState(editing?.playerId ?? '');
  const [typeId, setTypeId] = useState(editing?.awardTypeId ?? '');
  const [tournamentLabel, setTournamentLabel] = useState(editing?.tournamentLabel ?? '');
  const [note, setNote] = useState(editing?.note ?? '');
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState('');

  // "For" — only a NEW award with no event of its own asks. Until the coach picks, it reads the
  // newest event that can carry an award (ruling 2), or "The season" when there is none.
  const asksFor = !eventContext && !editing;
  const forOptions = forEvents === undefined ? [] : forEvents;
  const [forPicked, setForPicked] = useState<string | null>(null);
  const forValue = forPicked
    ?? (forOptions == null ? '' : forOptions.find(o => o.state === 'open')?.eventId ?? FOR_SEASON);
  const forEvent = forOptions?.find(o => o.eventId === forValue) ?? null;
  const choices = forOptions ? forChoices(forOptions) : [];
  const today = tournamentToday();
  const [occasionDay, setOccasionDay] = useState(today);
  // Anything the coach changed from where the window opened (the For dropdown's own pick alone is not typed work).
  const dirty = playerId !== (editing?.playerId ?? '') || typeId !== (editing?.awardTypeId ?? '')
    || tournamentLabel !== (editing?.tournamentLabel ?? '') || note !== (editing?.note ?? '') || occasionDay !== today;
  const ids = useId();

  // The Player list (A4). Each player's newest award of any kind, from the season's own awards.
  const lastAwards = existingAwards ? lastAwardByPlayer(existingAwards) : null;
  const playerOptions = players.map((p): SublinedOption<string> => {
    const last = lastAwards?.get(p.id);
    return {
      value: p.id,
      name: playerWithNumber(p),
      // Without the season's awards there is nothing true to say, so no second line at all.
      sub: lastAwards ? last?.label ?? AWARDS_BY_PLAYER_WORDS.noAwardYet : '',
      trail: last ? { text: last.date, tone: 'quiet' } : undefined,
    };
  });
  // An award being fixed for a player who has since left keeps its own player, listed last — the
  // server allows that keep (an award's OWN player always is), and a blank field would read as none.
  if (editing && !players.some(p => p.id === editing.playerId)) {
    playerOptions.push({ value: editing.playerId, name: editing.playerName ?? 'This player', sub: AWARDS_BY_PLAYER_WORDS.former });
  }

  // The day this award will carry — what the double-check compares against.
  const awardDay = eventContext?.day
    ?? editing?.awardedAt
    ?? (forEvent ? forEvent.day : forValue === FOR_ELSE ? occasionDay : today);
  const near = playerId && typeId && existingAwards
    ? nearDuplicateAward(existingAwards, { playerId, awardTypeId: typeId, day: awardDay, excludeId: editing?.id })
    : null;
  const nearWords = near
    ? nearDuplicateSentence(players.find(p => p.id === playerId)?.name ?? near.playerName ?? 'This player', near)
    : null;

  // The chips, "+ New" and the library's door — shared with the award's own sheet on a phone
  // (`AwardTypePicker`). `overlays` renders OUTSIDE this window, as the drawer always has.
  const picker = useAwardTypePicker({
    orgSlug, teamId, awardTypes,
    value: typeId,
    onChange: setTypeId,
    keepType: editing?.awardType ?? null,
    onLibraryChanged: onChanged,
  });

  async function handleSave() {
    setError('');
    if (!playerId) { setError('Pick a player.'); return; }
    if (!typeId) { setError('Pick an award.'); return; }
    if (asksFor && !forValue) return;
    if (asksFor && forValue === FOR_ELSE && (!occasionDay || occasionDay > today)) {
      setError(occasionDay ? AWARD_FOR_WORDS.futureDate : 'Pick the day it happened.');
      return;
    }
    setSaving(true);
    try {
      const res = editing
        ? await fetch(`${base}/${editing.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              playerId,
              awardTypeId: typeId,
              ...(eventContext ? {} : { tournamentLabel: tournamentLabel.trim() || null }),
              note: note.trim() || null,
            }),
          })
        : await fetch(base, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              playerId,
              awardTypeId: typeId,
              ...(eventContext
                ? { eventId: eventContext.id }
                : forEvent
                  ? { eventId: forEvent.eventId }
                  : forValue === FOR_ELSE
                    ? { tournamentLabel: tournamentLabel.trim() || undefined, awardedAt: occasionDay }
                    : {}),
              note: note.trim() || undefined,
            }),
          });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error ?? 'Could not save award');

      // Save closes the modal (owner preference) — the underlying screen's own award list
      // already updates via onChanged, so that's the confirmation; giving a second award for
      // the same game is just a re-tap of "Give an award", not a reason to keep this one open.
      onChanged();
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not save award');
    } finally {
      setSaving(false);
    }
  }

  // ── The share door (Stage 4; D5 places it, L3/L4 withhold it) ──
  // The picture is of the SAVED award — `editing` as it came in — never the fields being typed.
  const sharePlayer = editing && shareLook ? players.find(p => p.id === editing.playerId) ?? null : null;
  const shareSource = useMemo(() => editing && sharePlayer?.firstName && shareLook ? {
    playerId: editing.playerId,
    firstName: sharePlayer.firstName,
    jerseyNumber: sharePlayer.number,
    teamName: shareLook.teamName,
    seasonName: shareLook.seasonName,
    awardName: editing.awardType?.name ?? '',
    awardEmoji: editing.awardType?.emoji ?? null,
    eventId: editing.eventId,
    occasionLabel: editing.occasionLabel,
    tournamentLabel: editing.tournamentLabel,
    awardedAt: editing.awardedAt,
    note: editing.note,
  } : null, [editing, sharePlayer?.firstName, sharePlayer?.number, shareLook]);
  // L3: a player off the roster is not in `players` — no door and nothing said (Print stays). L4: the mark says why.
  const shareLeftOut = !!sharePlayer?.leftOutOfPictures;
  const canShareAward = !!shareSource && !shareLeftOut && !!editing?.awardType;
  const shareRoster = useMemo(() => players.filter(p => p.firstName).map(p => ({ id: p.id, firstName: p.firstName! })), [players]);
  const [shareStep, setShareStep] = useState<'ask' | 'open' | null>(null);

  async function handleRemove() {
    if (!onRemove) return;
    setError('');
    setRemoving(true);
    try {
      const outcome = await onRemove();
      if (outcome === 'removed') { onClose(); return; }
      if (outcome !== 'kept') setError(outcome);
    } finally {
      setRemoving(false);
    }
  }
  const busy = saving || removing;

  return (
    <>
    <QuestionShell open onClose={onClose} dirty={dirty} busy={busy}
      ariaLabel={editing ? 'Edit award' : 'Give an award'} title={editing ? 'Edit award' : 'Give an award'}
      // ⚠ Print certificate is the one LINK in this window — it leaves the page. With a change typed, the route guard
      // asks first (/review 2026-12-08: it dropped the edit silently; the certificate prints the SAVED award).
      leaveGuard={certificateHref ? { message: 'You have unsaved changes to this award. Leave without saving them?' } : undefined}
      // ⚖ D5 (owner 2026-12-08, amending the same day's foot): Remove award stands ALONE at the foot's left; Share and
      // Print end the body, the order the phone's award sheet uses.
      footerStart={editing && onRemove
        ? <SheetRemoveButton label="Remove award" busy={busy} onRemove={() => { void handleRemove(); }} />
        : undefined}
      footer={<>
        <QuestionCancel className={styles.btnGhost} />
        <button type="button" className={styles.btnPrimary} disabled={busy || (asksFor && !forValue)} onClick={handleSave}>{editing ? 'Save changes' : 'Save'}</button>
      </>}>
      <div className={styles.formBody}>
        {eventContext ? (
          <p className={styles.formHint}>For: <strong>{eventContext.label}</strong></p>
        ) : asksFor ? (
          <>
            <div className={styles.formSection}>
              {/* ⚠ The visible heading is this one — SublinedChoice's `label` is the accessible name
                  only. An <h4> like Player, Award and Note: a <label> here set in body type. */}
              <h4 className={styles.formSectionTitle}>For</h4>
              <SublinedChoice
                id={`${ids}-for`}
                label="For"
                options={choices}
                value={forValue || null}
                onChange={setForPicked}
                placeholder={AWARD_FOR_WORDS.loading}
                disabled={forOptions == null}
                // An event's day and result say WHICH game; the other two answers' second lines
                // explain the choice, which the closed field doesn't need to repeat.
                showClosedSub={forEvent != null}
              />
            </div>
            {forValue === FOR_ELSE && (
              <div className={styles.formSectionGrid}>
                <div className={styles.formSection}>
                  <h4 className={styles.formSectionTitle} id={`${ids}-occasion`}>Occasion</h4>
                  <input
                    className={styles.input}
                    aria-labelledby={`${ids}-occasion`}
                    value={tournamentLabel}
                    maxLength={80}
                    placeholder={AWARD_FOR_WORDS.occasionPlaceholder}
                    onChange={e => setTournamentLabel(e.target.value)}
                  />
                </div>
                <div className={styles.formSection}>
                  <h4 className={styles.formSectionTitle} id={`${ids}-date`}>Date<span aria-hidden> *</span></h4>
                  <DateInput className={styles.input} aria-labelledby={`${ids}-date`} value={occasionDay} max={today} required onChange={v => setOccasionDay(v)} />
                </div>
              </div>
            )}
          </>
        ) : (
          <div className={styles.formSection}>
            <h4 className={styles.formSectionTitle}>Tournament or occasion</h4>
            <input
              className={styles.input}
              value={tournamentLabel}
              maxLength={80}
              placeholder="e.g. Milton Slo-Pitch Classic — leave blank for a general recognition"
              onChange={e => setTournamentLabel(e.target.value)}
            />
          </div>
        )}

        <div className={styles.formSection}>
          <h4 className={styles.formSectionTitle}>Player<span aria-hidden> *</span></h4>
          <SublinedChoice
            id={`${ids}-player`}
            label="Player"
            options={playerOptions}
            value={playerId || null}
            onChange={setPlayerId}
            placeholder="Choose a player…"
          />
        </div>

        <div className={styles.formSection}>
          <h4 className={styles.formSectionTitle}>Award<span aria-hidden> *</span></h4>
          {picker.chips}
        </div>

        {nearWords && (
          <p className={styles.awardNear} role="status">
            <span className={styles.awardNearIcon} aria-hidden>!</span>
            <span>{nearWords.line}<small>{nearWords.hint}</small></span>
          </p>
        )}

        <div className={styles.formSection}>
          <h4 className={styles.formSectionTitle}>Note</h4>
          <textarea
            className={styles.textarea}
            value={note}
            maxLength={200}
            placeholder={awardNotePlaceholder(!!(eventContext ?? forEvent), eventContext?.eventType ?? forEvent?.eventType)}
            onChange={e => setNote(e.target.value)}
          />
        </div>

        {editing && (canShareAward || shareLeftOut || certificateHref) && (
          <div className={shareStyles.doors}>
            {canShareAward ? (
              <button type="button" className={styles.btnGhost} disabled={busy}
                onClick={() => setShareStep(dirty ? 'ask' : 'open')}>
                <Share size={14} aria-hidden /> {SHARE_WORDS.door}
              </button>
            ) : shareLeftOut && sharePlayer?.firstName ? (
              <p className={shareStyles.leftOut}>{SHARE_WORDS.leftOut(sharePlayer.firstName)}</p>
            ) : null}
            {certificateHref && (
              <Link href={certificateHref} className={styles.btnGhost} aria-disabled={busy || undefined}
                onClick={e => { if (busy) e.preventDefault(); }}>
                <Printer size={14} aria-hidden /> Print certificate
              </Link>
            )}
          </div>
        )}

        <QuestionReason className={styles.errorText}>{error}</QuestionReason>
      </div>
    </QuestionShell>
    {picker.overlays}
    {/* Beside the window, never in its body: a question over the form, then the share window raised over it. */}
    {shareStep === 'ask' && (
      <QuestionShell kind="question" open onClose={() => setShareStep(null)} ariaLabel={SHARE_WORDS.unsavedTitle}
        title={SHARE_WORDS.unsavedTitle}
        footer={<>
          <QuestionCancel className={styles.btnGhost}>{SHARE_WORDS.unsavedKeep}</QuestionCancel>
          <button type="button" className={styles.btnPrimary} onClick={() => setShareStep('open')}>{SHARE_WORDS.unsavedGo}</button>
        </>}>
        <p className={styles.formHint}>{SHARE_WORDS.unsavedBody}</p>
      </QuestionShell>
    )}
    {shareStep === 'open' && shareSource && shareLook && (
      <AwardShareWindow raised source={shareSource} look={shareLook} roster={shareRoster} onClose={() => setShareStep(null)} />
    )}
    </>
  );
}
