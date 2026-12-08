'use client';
import { useId, useState } from 'react';
import QuestionShell, { QuestionCancel, QuestionReason } from '@/components/coaches/QuestionShell';
import CoachFormDisclosure from '@/components/coaches/CoachFormDisclosure';
import TagPicker, { type PickableTag } from '@/components/coaches/TagPicker';
import { FOCUS_TAG_MANAGE } from '@/components/coaches/TagSearchCombobox';
import SheetRemoveButton from '@/components/coaches/SheetRemoveButton';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import SublinedChoice, { type SublinedOption } from '@/components/coaches/SublinedChoice';
import { todayLocal } from '@/lib/measurable-format';
import { pluralize } from '@/lib/utils';
import {
  FIRST_REVIEW_DEFAULT, FIRST_REVIEW_OPTIONS, firstReviewHint, firstReviewOn, type FirstReviewChoice,
} from '@/lib/development-goal-review-dates';
import type { RepPlayerDevelopmentGoal, RepTeamMeasurableType } from '@/lib/types';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';

export interface GoalSheetValues {
  focusArea: string;
  note: string | null;
  success: string | null;
  tagId: string | null;
  /** "Shown by" — the team's own test or skill, or null for "No test or skill" (Stage 1, mig 610). */
  shownByTypeId: string | null;
}

/**
 * What only an ADD carries (Coach Awards and Goals Stage 3, L1–L2); `onSubmit` gets null on Edit wording. ⚠ The first
 * review date is deliberately NOT part of `GoalSheetValues`: an edit PATCHes that whole object, and a `reviewOn: null`
 * there would clear a date the Review sheet set.
 */
export interface GoalSheetAdd {
  /** The Player field's choice, or null when the window has none (a player's page). */
  playerId: string | null;
  /** First review, or null for "No date". */
  reviewOn: string | null;
}

/** A player the overview's Player field lists (Stage 3, L1): roster order, with how many goals they are working on. */
export interface GoalSheetPlayer {
  id: string;
  name: string;
  workingGoals: number;
}

/**
 * "Add goal" / "Edit wording" — the goal's fields in a sheet over the Goals view (development
 * lifecycle re-evaluation stage 3, 2026-09-15: the sheet/page test — a new goal is a sheet, the
 * record is the page; the fields are unchanged, E5). The record is the focus and the status; the
 * note, what success looks like and the focus tag stay optional behind "More" (F08, F11, F17). A
 * goal can still be one line of text.
 *
 * The review date does NOT live here (owner, 2026-09-16): a later review could disagree with what
 * this sheet last saved. After the add it is set by "Review goal" (with a review) or by tapping the
 * date on the open goal (`ReviewDateDialog`, owner 2026-12-08: no review, no history line). ⚖ ONE exception (Coach Awards
 * and Goals Stage 3, L2 ruled 2026-12-06): while a goal is being ADDED, "First review" offers In two weeks / In a month
 * (chosen) / No date. A goal that does not exist yet has no review to disagree with; Edit wording never shows it.
 *
 * Opened from the Skills & goals overview (Stage 3, L1) it also asks "Player" first — the Give an award window's two-line
 * list, roster order. Opened from a player's page it has no Player field (the page IS the player).
 *
 * F11 (Phase 1): the focus TAG is the same picker the tryout hand-off uses, the same 'focus'
 * vocabulary the drills and the focus rail read — one tag, optional, never inferred from the text.
 * Remove (edit mode) sits at the footer's left; the host confirms and deletes.
 *
 * "Shown by" (Coach Awards and Goals Stage 1, G1/G2 ruled 2026-12-06): under More, so a goal stays
 * one line of text. One value, so a dropdown, opening on "No test or skill" and listing the team's
 * own tests and skills — retired ones left out, EXCEPT the one this goal already names, which stays
 * the current choice marked retired so saving the wording never silently unlinks it.
 * ⚖ The portal's own dropdown, not the browser's (owner 2026-12-07, joining the team picker standard: Team Structure
 * Stage 3b item 4): the closed field is the portal's select, the open list the headed rows every pick-one list wears,
 * Tests and Skills as its headings, with Type to find once a team's library passes seven.
 */
export default function GoalSheet({
  editing, players, orgSlug, teamId, focusTags, measurableTypes, onCreateTag, onTagsChanged, busy, error, onSubmit, onClose, onRemove,
}: {
  editing: RepPlayerDevelopmentGoal | null;
  /** The overview's opener: the roster to choose from. Absent on a player's page, where there is no Player field. */
  players?: readonly GoalSheetPlayer[];
  orgSlug: string;
  teamId: string;
  focusTags: PickableTag[];
  /** The team's tests and skills, retired ones included (the picker decides what it lists). */
  measurableTypes: readonly RepTeamMeasurableType[];
  onCreateTag: (name: string) => Promise<PickableTag | null>;
  onTagsChanged: () => void;
  busy: boolean;
  error: string;
  onSubmit: (v: GoalSheetValues, add: GoalSheetAdd | null) => void;
  onClose: () => void;
  onRemove?: () => void;
}) {
  const initial = {
    focus: editing?.focusArea ?? '', note: editing?.note ?? '', success: editing?.success ?? '',
    tagId: editing?.tagId ?? null,
    shownBy: editing?.shownByTypeId ?? '',
  };
  const [focus, setFocus] = useState(initial.focus);
  const [note, setNote] = useState(initial.note);
  const [success, setSuccess] = useState(initial.success);
  const [tagId, setTagId] = useState<string | null>(initial.tagId);
  const [shownBy, setShownBy] = useState(initial.shownBy);
  const [playerId, setPlayerId] = useState('');
  const [firstReview, setFirstReview] = useState<FirstReviewChoice>(FIRST_REVIEW_DEFAULT);
  const [localErr, setLocalErr] = useState('');
  // The coach's own day, read once when the window opens, so the hint and the saved date cannot disagree.
  const [today] = useState(todayLocal);
  const askPlayer = !editing && !!players;
  const firstReviewDate = firstReviewOn(firstReview, today);
  const firstReviewHelp = firstReviewHint(firstReviewDate);

  const dirty = focus !== initial.focus || note !== initial.note || success !== initial.success || tagId !== initial.tagId
    || shownBy !== initial.shownBy || playerId !== '' || firstReview !== FIRST_REVIEW_DEFAULT;
  const title = editing ? 'Edit the goal' : 'Add a goal';
  // The team's own, in library order; a retired one only when it is this goal's current choice.
  const pickable = measurableTypes.filter(t => t.isActive || t.id === initial.shownBy);
  const shownByOptions = [
    { id: '', label: 'No test or skill' },
    ...([['Tests', 'test'], ['Skills', 'skill']] as const).flatMap(([group, kind]) => pickable
      .filter(t => t.kind === kind)
      .map(t => ({ id: t.id, label: t.isActive ? t.name : `${t.name} (retired)`, group }))),
  ];
  const shownByLabel = useId();
  const playerFieldId = useId();
  const firstReviewLabel = useId();
  const firstReviewHintId = useId();
  const playerOptions = (players ?? []).map((p): SublinedOption<string> => ({
    value: p.id,
    name: p.name,
    sub: p.workingGoals === 0 ? 'No goal being worked on' : pluralize(p.workingGoals, 'working goal'),
  }));
  const moreSet = !!(initial.success || initial.tagId || initial.shownBy);

  return (
    <QuestionShell open onClose={onClose} dirty={dirty} ariaLabel={title} title={title} subtitle={editing?.focusArea} busy={busy}
      footerStart={editing && onRemove ? <SheetRemoveButton label="Remove goal" busy={busy} onRemove={onRemove} /> : undefined}
      footer={<>
        <QuestionCancel className={styles.btnSecondary} />
        <button type="submit" form="goal-sheet-form" className={styles.btnPrimary} disabled={busy}>{busy ? 'Saving…' : editing ? 'Save' : 'Add it'}</button>
      </>}>
      <form id="goal-sheet-form" className={`${styles.formBody} ${styles.formBodyTight}`} onSubmit={e => {
        e.preventDefault();
        if (askPlayer && !playerId) { setLocalErr('Choose a player first.'); return; }
        const f = focus.trim();
        if (!f) { setLocalErr('Type the focus area first.'); return; }
        setLocalErr('');
        onSubmit(
          { focusArea: f, note: note.trim() || null, success: success.trim() || null, tagId, shownByTypeId: shownBy || null },
          editing ? null : { playerId: askPlayer ? playerId : null, reviewOn: firstReviewDate },
        );
      }}>
        <div className={styles.formGrid}>
          {askPlayer && (
            <div className={`${styles.field} ${styles.formGridFull}`}>
              {/* SublinedChoice draws no heading of its own: this label is the field's. */}
              <label className={styles.label} htmlFor={playerFieldId}>Player</label>
              <SublinedChoice id={playerFieldId} label="Player" options={playerOptions} value={playerId || null}
                onChange={setPlayerId} placeholder="Choose a player…" />
            </div>
          )}
          <label className={`${styles.field} ${styles.formGridFull}`}>
            <span className={styles.label}>Focus area</span>
            <input className={styles.input} type="text" value={focus} maxLength={80} placeholder="e.g. First-step quickness off the bag"
              autoFocus={!askPlayer} onChange={e => setFocus(e.target.value)} />
          </label>
          <label className={`${styles.field} ${styles.formGridFull}`}>
            <span className={styles.label}>Note</span>
            <input className={styles.input} type="text" value={note} maxLength={280} placeholder="One short note the player would be happy to read"
              onChange={e => setNote(e.target.value)} />
          </label>
          {!editing && (
            <div className={`${styles.field} ${styles.formGridFull}`}>
              <span className={styles.label} id={firstReviewLabel}>First review</span>
              <SingleSelectDropdown face="field" fieldClassName={styles.select} labelledBy={firstReviewLabel}
                describedBy={firstReviewHelp ? firstReviewHintId : undefined}
                label="First review" options={FIRST_REVIEW_OPTIONS} value={firstReview}
                onChange={v => setFirstReview(v as FirstReviewChoice)} />
              {firstReviewHelp && <span className={styles.formHint} id={firstReviewHintId}>{firstReviewHelp}</span>}
            </div>
          )}
          <div className={styles.formGridFull}>
            <CoachFormDisclosure
              label="More — success, shown by, tag"
              title="More"
              meta={moreSet ? 'Set' : undefined}
              defaultOpen={moreSet}
            >
              <label className={styles.field}>
                <span className={styles.label}>What would success look like?</span>
                <input className={styles.input} type="text" value={success} maxLength={280} placeholder="e.g. sets feet without a cue in the partner drill"
                  onChange={e => setSuccess(e.target.value)} />
              </label>
              <div className={styles.field}>
                <span className={styles.label} id={shownByLabel}>Shown by</span>
                <SingleSelectDropdown face="field" fieldClassName={styles.select} labelledBy={shownByLabel} findable
                  label="Shown by" options={shownByOptions} value={shownBy} onChange={setShownBy} />
                <span className={styles.formHint}>Optional. A test or skill you already record. Its results then sit with this goal.</span>
              </div>
              <div className={styles.field}>
                <TagPicker
                  all={focusTags}
                  selected={tagId ? [tagId] : []}
                  onChange={next => setTagId(next[0] ?? null)}
                  onCreate={onCreateTag}
                  single
                  label="Focus tag"
                  placeholder="Group it with a focus word…"
                  emptyHint="No focus words yet — type one to make your team’s first."
                  manage={{ ...FOCUS_TAG_MANAGE, teamId, basePath: `/api/coaches/${orgSlug}/teams/${teamId}/focus-tags` }}
                  onManageChanged={onTagsChanged}
                />
              </div>
            </CoachFormDisclosure>
          </div>
        </div>
        <QuestionReason className={styles.errorText}>{localErr || error}</QuestionReason>
      </form>
    </QuestionShell>
  );
}
