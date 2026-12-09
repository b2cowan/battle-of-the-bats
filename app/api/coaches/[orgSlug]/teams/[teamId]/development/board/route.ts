import { NextResponse } from 'next/server';
// ⚠ No direct auth imports: every read here resolves through the working-season read below, which is the
// only thing that can hand back a PAST season's capabilities (governing rule 1). Leftover
// `getAuthContext` / `getActiveRepProgramYear` imports from before that conversion were unused.
import {
  getRepRosterPlayers,
  getRepTeamMeasurableTypes,
  getRepTeamMeasurablesForPlayers,
  getRepTeamNotAssessedForPlayers,
  getRepTeamObservationsForPlayers,
  getRepTeamDevelopmentGoalsForPlayers,
  getRepTeamLatestGoalReviewDates,
  getRepTeamContinuityLinks,
  getPriorContinuityIdentities,
  getRepProgramYears,
  getRepTeamPracticesWithPlanOrRecap,
  getRepTeamEventTagsByKind,
} from '@/lib/db';
import { withObservability } from '@/lib/observability';
import { resolveCoachTeamRead } from '@/lib/coach-team-read';
import {
  denyUnless, canViewDevelopmentGoals, canViewMeasurables, canManageSchedule, canWriteDevelopment,
} from '@/lib/coach-capabilities';
import { linkCurrentId, linkPriorId } from '@/lib/continuity-match';
import {
  planCoverageFinding, summarizePlanCoverage, uncoveredFocusTags,
} from '@/lib/rep-practice-coverage';
import { summarizePracticePlan } from '@/lib/rep-practice-plan';
import { practiceTruth } from '@/lib/practice-truth';
import { sectionUsable, toSectionRead } from '@/lib/report-section-state';
import { groupBySession, latestSessionResult } from '@/lib/measurable-series';
import { teamMetricCounts, teamSkillCounts, type TeamMetricCounts } from '@/lib/development-report';
import { audienceOptions, isForPlayer, playerAudienceCodes, typesForSport } from '@/lib/test-audience';
import type { RepTeamEvent, RepTeamMeasurableType } from '@/lib/types';

/** The practice read's cap. The shared read says whether the season held more (F05). */
const PRACTICE_CAP = 200;

/** The Team board: every active player's development at a glance — active focus areas,
 *  latest value per test, last-evaluated date. ROSTER ORDER ONLY (never sort-by-result;
 *  this is a coverage view, not a leaderboard — binding design decision 2026-07-17).
 *  Goals ride the notes capability; measurables ride record access — each column is
 *  filtered server-side per caller.
 *
 *  `?history=1` adds the per-player `historyLinked` season label. It's opt-in because resolving
 *  it scans the team's prior-season identities. ⚠ DORMANT since re-evaluation stage 4 (owner
 *  ruling G1 with E9, 2026-09-16): the Coverage report was its only caller and its Returning-player
 *  column is gone — a confirmed link is an identity fact, and its home is the team-level roster or
 *  settings page E9 named, which does not exist yet. The option is kept for that page (the shape
 *  is already right — a season label per player, no PII); nothing asks for it today.
 *
 *  `?plans=1` adds the three practice-plan answers the Development report gained in Practice
 *  Plans Phase 3 — coverage ("In a plan"), the focus-area tags no plan was about, and the
 *  tag-filtered practice review, each practice labelled by what its records support. Opt-in for the same reason: it walks the season's
 *  practice plans, and the board page and the hub tile render none of it.
 *
 *  `?plans=1` also adds each goal's `lastReviewedOn` (Coach Awards and Goals Stage 3, L4) — Coverage › Current
 *  focus's "Last reviewed" column. It rides the GOALS gate, not the schedule one: a review is part of a goal's record,
 *  so a coach who reads the goals reads when they were last reviewed, with or without the practice grant. The overview
 *  never asks for it (it reads review DATES that are due, which every goal already carries as `reviewOn`).
 *
 *  ⚠ All three come from ONE walk of the plans (`summarizePlanCoverage`) rather than three reads.
 *  A second copy of that walk is exactly how two sections end up disagreeing about what counts. */
export const GET = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> },) => {
  const { orgSlug, teamId } = await params;
  const search = new URL(req.url).searchParams;
  const withHistory = search.get('history') === '1';
  const withPlans = search.get('plans') === '1';

  // Season-scoped (Chunk F): `?year=` decides which season is being read, and the grants come
  // from THAT season's assignment row (governing rule 1) rather than the coach's current ones.
  const seasonCtx = await resolveCoachTeamRead(orgSlug, teamId);
  if ('error' in seasonCtx) return seasonCtx.error;
  const caps = seasonCtx.capabilities;

  const showGoals = canViewDevelopmentGoals(caps);
  const showMeasurables = canViewMeasurables(caps);
  /**
   * Identity rule (sibling-route invariant): this board and `/roster` must answer the same
   * question, because both hand back every active player.
   *
   * ⚠ **A1 (2026-08-03) REVERSED WHAT THAT MEANS FOR A NOTES-ONLY ASSISTANT, and the change is the
   * point.** The rule used to be "no roster visibility → no player list, ever", and it denied a
   * notes-only assistant here on the grounds that `/roster` denied them too. That was never quite
   * true in the UI: the Development nav door already opened on `notes || roster`, so a notes-only
   * assistant saw a door that 403'd on arrival. `notes` is now one of `hasRecordAccess`'s own
   * terms, so `/roster` admits them and this board admits them — the two routes and the door
   * finally agree, which is what the invariant was always asking for.
   */
  const denied = denyUnless(showMeasurables, 'You do not have access to the team board.');
  if (denied) return denied;

  // Types only need teamId — fetched alongside the programYear→players chain, not after it.
  const typesPromise = showMeasurables
    ? getRepTeamMeasurableTypes(teamId, { includeRetired: true })
    : Promise.resolve([]);
  const programYear = seasonCtx.programYear;
  if (!programYear) {
    await typesPromise.catch(() => {});
    return NextResponse.json({ error: 'No active program year for this team' }, { status: 404 });
  }

  /**
   * ── Practice-plan coverage (Phase 3) ──
   *
   * ⚠ Gated on `schedule`, INDEPENDENTLY of the roster gate this route already applies. A practice
   * plan is practice content: an assistant who cannot open Tuesday's practice must not read its
   * blocks, its tags or its write-up here just because they can see the team board. Absent the
   * grant, the sections are simply not sent — the client cannot render what it never received.
   *
   * ⚠ Started HERE, beside `typesPromise`, and awaited in the batch below — it needs nothing but
   * the program year, which is already in hand. An earlier draft awaited it *after* that batch,
   * so the Development report (which always asks for `?plans=1`) paid for a full extra round trip
   * in series for no reason. Same idiom, same reason, as `typesPromise` above.
   */
  const showPlans = withPlans && canManageSchedule(caps);
  /**
   * F05 (2026-09-11): a failed or capped read is CARRIED AS A STATE, never swallowed into an
   * empty list. Until now a swallowing catch here made a database error indistinguishable from a
   * season with no plans — and the coverage column, the count-only finding and the uncovered-tags
   * list were then computed from the nothing that arrived, so a failed read could name a child as
   * "not in a plan yet". The shared read says whether the season held more than the cap; the
   * report withholds every conclusion from a read that is `failed` or `incomplete`.
   */
  const practicesPromise: Promise<{ rows: RepTeamEvent[]; failed: boolean; truncated: boolean }> = showPlans
    ? getRepTeamPracticesWithPlanOrRecap(programYear.id, { limit: PRACTICE_CAP })
      .then(r => ({ ...r, failed: false }))
      .catch(() => ({ rows: [], failed: true, truncated: false }))
    : Promise.resolve({ rows: [], failed: false, truncated: false });

  const players = (await getRepRosterPlayers(programYear.id)).filter(p => p.status === 'active');
  const playerIds = players.map(p => p.id);
  // History-linked column (3D report, opt-in): confirmed links resolved to the prior side's
  // season label. `years` is fetched once and shared with getPriorContinuityIdentities (which
  // otherwise fetches it internally) to avoid a duplicate round trip. No PII on the wire.
  const years = withHistory ? await getRepProgramYears(teamId) : [];
  const withReviewDates = withPlans && showGoals;
  const [rawTypes, measurables, goals, observations, links, priorIdentitiesResult, practiceResult, notAssessedMarks, lastReviewByGoal] = await Promise.all([
    typesPromise,
    showMeasurables ? getRepTeamMeasurablesForPlayers(playerIds) : Promise.resolve([]),
    showGoals ? getRepTeamDevelopmentGoalsForPlayers(playerIds) : Promise.resolve([]),
    // Observations ride the notes gate with goals (Phase 2) — the Players view's "latest observation".
    showGoals ? getRepTeamObservationsForPlayers(playerIds) : Promise.resolve([]),
    withHistory ? getRepTeamContinuityLinks(teamId) : Promise.resolve([]),
    withHistory ? getPriorContinuityIdentities(teamId, programYear.id, years) : Promise.resolve({ priorProgramYearIds: [], identities: [] }),
    practicesPromise,
    // "Not assessed" is a session fact about a result that was not taken — it rides the results gate
    // exactly as the readings do (Phase 3: the Coverage cell and the Players view read it, dated by
    // the session that marked it).
    showMeasurables ? getRepTeamNotAssessedForPlayers(playerIds) : Promise.resolve([]),
    withReviewDates ? getRepTeamLatestGoalReviewDates(teamId, playerIds) : Promise.resolve(new Map<string, string>()),
  ]);
  // "Who is it for?" — read once in the team's sport, so every screen counts the same players.
  const sport = seasonCtx.team.sport;
  const positionOptions = audienceOptions(sport);
  const types = typesForSport(rawTypes as RepTeamMeasurableType[], sport);
  const codesByPlayer = new Map(players.map(p => [p.id, playerAudienceCodes(p, sport)]));
  const priorIdentities = priorIdentitiesResult.identities;
  const practices = practiceResult.rows;
  const practiceRead = toSectionRead({ failed: practiceResult.failed, truncated: practiceResult.truncated, count: practices.length });

  // ⚠ This one genuinely DEPENDS on the practices above (it needs their resolved ids), so it stays
  // sequential. `getRepTeamEventTagsByKind` already no-ops on an empty id list, so there is no
  // caller-side length guard to write. A failed tag read is a STATE too (F05): the practices still
  // list without their tags, and the tag-matched answers are withheld rather than computed on air.
  const tagResult = await getRepTeamEventTagsByKind(practices.map(e => e.id), 'focus')
    .then(tags => ({ tags, failed: false }))
    .catch(() => ({ tags: {} as Record<string, { id: string; name: string }[]>, failed: true }));
  const practiceTags = tagResult.tags;
  const tagRead = toSectionRead({ failed: tagResult.failed, count: Object.keys(practiceTags).length });

  // ONE walk, three answers. `goals` is already filtered to what this caller may see, so an
  // assistant without `notes` gets an empty uncovered list rather than a leak.
  //
  // ⚠ Only from a read the report may draw on. A truncated list of plans cannot say who was NOT
  // named in one, and a failed read cannot say anything — `answerable: false` keeps every
  // downstream answer (column, finding, uncovered tags) silent, the way too few plans already does.
  const coverage = sectionUsable(practiceRead)
    ? summarizePlanCoverage(
      practices.map(e => ({ plan: e.practicePlan, tagNames: (practiceTags[e.id] ?? []).map(t => t.name) })),
    )
    : { ...summarizePlanCoverage([]), answerable: false };
  const now = new Date();

  /**
   * Latest RESULT per (player, type) — the HEADLINE of the latest session, never the last row typed
   * (Phase 2: a player's three sprints are one result). Rows are grouped through the ONE home
   * (`groupBySession`) so the board, the profile and the PDF agree on what "latest" is. A range
   * test's latest is its attempts in range (`inRange` of `attempts`); the screen says so.
   */
  const typeById = new Map(types.map(t => [t.id, t]));
  /** The per-(player, metric) map every column below is bucketed into — one get-or-create, four callers. */
  const perPlayer = <V,>(map: Map<string, Map<string, V>>, playerId: string): Map<string, V> => {
    let perType = map.get(playerId);
    if (!perType) { perType = new Map(); map.set(playerId, perType); }
    return perType;
  };
  const readingsByPlayer = new Map<string, Map<string, typeof measurables>>();
  for (const e of measurables) {
    const perType = perPlayer(readingsByPlayer, e.playerId);
    const list = perType.get(e.measurableTypeId) ?? [];
    list.push(e);
    perType.set(e.measurableTypeId, list);
  }
  const latestByPlayer = new Map<string, Map<string, { value: number; unit: string; recordedOn: string; attempts: number; inRange: number | null }>>();
  const lastRecordedByPlayer = new Map<string, string>();
  for (const [playerId, perTypeReadings] of readingsByPlayer) {
    for (const [typeId, list] of perTypeReadings) {
      const def = typeById.get(typeId);
      if (!def) continue;
      const latest = latestSessionResult(groupBySession(list, def));
      if (!latest || latest.headline == null) continue;
      const perType = perPlayer(latestByPlayer, playerId);
      const isRange = def.aim === 'range';
      perType.set(typeId, {
        // For a range test the cell is "k of N in range" — the numeric value is the average, for the line.
        value: isRange ? (latest.average ?? latest.headline) : latest.headline,
        unit: latest.unit, recordedOn: latest.recordedOn, attempts: latest.attempts.length,
        inRange: isRange ? latest.headline : null,
      });
      const last = lastRecordedByPlayer.get(playerId);
      if (!last || latest.recordedOn > last) lastRecordedByPlayer.set(playerId, latest.recordedOn);
    }
  }
  // Latest OBSERVATION per (player, skill) — newest-first from the read, so first wins.
  const latestObservationByPlayer = new Map<string, Map<string, { descriptor: string | null; note: string | null; observedOn: string }>>();
  for (const o of observations) {
    const perType = perPlayer(latestObservationByPlayer, o.playerId);
    if (!perType.has(o.measurableTypeId)) perType.set(o.measurableTypeId, { descriptor: o.descriptor, note: o.note, observedOn: o.observedOn });
  }
  // The LATEST "not assessed" date per (player, metric) — the Coverage cell shows it only when no
  // result was recorded for that metric at all; a result always wins (the cell's own rule).
  const notAssessedByPlayer = new Map<string, Map<string, string>>();
  for (const m of notAssessedMarks) {
    const perType = perPlayer(notAssessedByPlayer, m.playerId);
    const last = perType.get(m.measurableTypeId);
    if (!last || m.sessionDate > last) perType.set(m.measurableTypeId, m.sessionDate);
  }
  /**
   * ── Team progress (owner rulings T1–T8, 2026-09-16): counts of motion per METRIC, naming nobody. ──
   * Computed HERE, in the walk this route already makes — the readings per (player, metric) are in
   * hand, and the fold runs each player's readings through the same series reader the chart draws
   * from. ⚠ COUNTS ON THE WIRE, NEVER A PER-PLAYER FIRST (the `inPlan` rule below, one section
   * up): the wire shape is the no-ranking guarantee, and a per-player change beside a name would be
   * a ranking by eye. A skill rides the notes gate exactly as its observations do — absent without
   * it — and reads coverage only (T6): who has been observed, and when; never a count per descriptor.
   */
  const team: Record<string, TeamMetricCounts> = {};
  // (`showMeasurables` is already true here — the route denied without it above.)
  for (const def of types) {
    // The counts are about the players the metric is for. "Last recorded" is about the records, so
    // anyone's counts there.
    if (def.kind === 'skill' && !showGoals) continue;
    const counted = def.forPositions.length
      ? players.filter(p => isForPlayer(def.forPositions, codesByPlayer.get(p.id)!))
      : players;
    if (def.kind === 'skill') {
      const observedOn = (p: { id: string }) => latestObservationByPlayer.get(p.id)?.get(def.id)?.observedOn ?? null;
      const notAssessed = counted.filter(p => !latestObservationByPlayer.get(p.id)?.has(def.id) && notAssessedByPlayer.get(p.id)?.has(def.id)).length;
      team[def.id] = {
        ...teamSkillCounts(counted.map(observedOn), notAssessed),
        lastRecordedOn: players.reduce<string | null>((last, p) => { const on = observedOn(p); return on && (!last || on > last) ? on : last; }, null),
      };
      continue;
    }
    const readings = (p: { id: string }) => readingsByPlayer.get(p.id)?.get(def.id) ?? [];
    const notAssessed = counted.filter(p => !readingsByPlayer.get(p.id)?.get(def.id)?.length && notAssessedByPlayer.get(p.id)?.has(def.id)).length;
    team[def.id] = {
      ...teamMetricCounts(counted.map(readings), def, notAssessed),
      lastRecordedOn: players.reduce<string | null>((last, p) => readings(p).reduce<string | null>((l, r) => (!l || r.recordedOn > l ? r.recordedOn : l), last), null),
    };
  }

  // `id` + `reviewOn` ride along for the Skills & goals Overview's "review due" line (stage 0,
  // 2026-09-14) — the same read the Players view draws, no second query. `lastReviewedOn` only with `?plans=1` (above).
  type BoardGoal = { id: string; focusArea: string; status: string; reviewOn: string | null; lastReviewedOn?: string | null };
  const goalsByPlayer = new Map<string, BoardGoal[]>();
  for (const g of goals) {
    const list = goalsByPlayer.get(g.playerId) ?? [];
    list.push({
      id: g.id, focusArea: g.focusArea, status: g.status, reviewOn: g.reviewOn ?? null,
      ...(withReviewDates ? { lastReviewedOn: lastReviewByGoal.get(g.id) ?? null } : {}),
    });
    goalsByPlayer.set(g.playerId, list);
  }

  // Confirmed link per player → the prior side's season label (accept-boundary alias: a
  // link may be keyed by the roster id OR its originating tryout registration).
  const confirmedByCurrent = new Map(links
    .filter(l => l.status === 'confirmed')
    .map(l => [linkCurrentId(l), l]));
  const priorYearById = new Map(priorIdentities.map(p => [p.id, p.programYearId]));
  const labelByYearId = new Map(years.map(y => [y.id, y.name]));
  const historyLabelFor = (p: { id: string; tryoutRegistrationId: string | null }): string | null => {
    if (!withHistory) return null;
    const link = confirmedByCurrent.get(p.id)
      ?? (p.tryoutRegistrationId ? confirmedByCurrent.get(p.tryoutRegistrationId) : undefined);
    if (!link) return null;
    const priorYearId = priorYearById.get(linkPriorId(link));
    return (priorYearId && labelByYearId.get(priorYearId)) || 'a previous season';
  };

  return NextResponse.json({
    showGoals,
    showMeasurables,
    /** Each goal carries `lastReviewedOn` (Stage 3, L4): `?plans=1` with the goals gate. */
    showReviewDates: withReviewDates,
    /**
     * The Development grant — decided HERE, the way the sessions and player reads decide it: the
     * Coverage report offers its "Record in Skills & goals →" door only to a coach who can open the
     * room (re-evaluation stage 4, G1 — a door a coach cannot open is not offered).
     */
    canWrite: canWriteDevelopment(caps),
    types,
    positionOptions,
    /** Team progress — metric id → counts (above). Nameless by construction; a skill only with the notes gate. */
    team,
    rows: players.map(p => ({
      playerId: p.id,
      firstName: p.playerFirstName,
      lastName: p.playerLastName,
      number: p.playerNumber,
      /** The positions this player counts for — "Who is it for?" (`lib/test-audience.ts`). */
      positions: codesByPlayer.get(p.id)!,
      goals: goalsByPlayer.get(p.id) ?? [],
      latest: Object.fromEntries(latestByPlayer.get(p.id) ?? []),
      latestObservation: Object.fromEntries(latestObservationByPlayer.get(p.id) ?? []),
      lastRecordedOn: lastRecordedByPlayer.get(p.id) ?? null,
      historyLinked: historyLabelFor(p),
      /**
       * ⚠ **ONE BOOLEAN, and that is the whole no-ranking guarantee in the wire format** (§4).
       * Not a count of plans, not a percentage, not a streak, not a date — any of those would be
       * a number beside a child's name that another child's row could be read against. The page
       * renders it as a quiet ✓ or the flag "— not in a plan yet", and nothing else.
       *
       * `null` when the question is unanswerable at all (too few plans, or no plan names anyone),
       * so the column is ABSENT rather than a screen of flags that say nothing true.
       */
      inPlan: showPlans && coverage.answerable ? coverage.namedPlayerIds.has(p.id) : null,
    })),

    // ── The three Phase 3 sections. Absent entirely without `schedule` + `?plans=1`. ──
    showPlans,
    /**
     * Count-only and NAMELESS, silent until it means something. This is the findings rule applied
     * in place rather than a seventh Insights tile, which is explicitly cut.
     */
    planFinding: showPlans ? planCoverageFinding(coverage, playerIds) : null,
    /**
     * Focus-area TAGS no planned practice was about. ⚠ Tags, never focus areas and never players:
     * a focus area is the coach's own words about one child, and an UNTAGGED one is never reported
     * at all, because absence of data must not read as absence of need.
     */
    // ⚠ Also withheld when the TAG read failed: with no tags loaded, every active focus tag would
    // read as a gap — a confident wrong answer built out of an error.
    uncoveredFocus: showPlans && showGoals && sectionUsable(tagRead)
      ? uncoveredFocusTags(goals.filter(g => g.status === 'working'), coverage)
      : [],
    /**
     * F05 — how each read went, so the report can say "couldn't load" and "incomplete" instead of
     * rendering either as "nothing here". `practiceRead.truncated` means the season holds more
     * practices than the cap below; the list is the most recent ones and the report says so.
     */
    practiceRead,
    practiceCap: PRACTICE_CAP,
    tagRead,
    /**
     * Practice review — every practice with a plan or a recap, each STAMPED with what its records
     * support (F03, 2026-09-11): an upcoming plan, a past plan with no recap, or a recap. Only the
     * last may describe what happened, and it earns that because a coach sat down afterwards and
     * wrote it. The old heading, "Practices you've run", claimed that of all three.
     *
     * ⚠ Kept apart from coverage on purpose (the §10.2 "Recorded here" precedent). A recap
     * existing here does NOT license the coverage column to claim the plan happened.
     */
    practices: practices.map(e => ({
      eventId: e.id,
      name: e.name,
      startsAt: e.startsAt,
      tags: practiceTags[e.id] ?? [],
      recap: e.practiceRecap,
      hasPlan: !!e.practicePlan,
      // ONE clock — the server's — for every row, so the labels cannot disagree with each other.
      truth: practiceTruth(e, now),
      // "6 blocks · 90 min planned" — the vocabulary is "planned", never "done".
      planSummary: e.practicePlan ? summarizePracticePlan(e.practicePlan) : null,
    })),
  });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/development/board' });
