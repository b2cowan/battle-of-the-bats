import { NextResponse } from 'next/server';
import {
  getRepTeamEventAttendance,
  getRepTeamEventsWithPracticePlans,
  hasRepTeamPastSeasonPracticePlans,
  getRepTeamEvaluationSessionsForEvent,
  getRepRosterPlayers,
  getRepTeamDevelopmentGoalsForPlayers,
  getDrillsForTeam,
  getRepTeamCircuits,
  getRepTeamPlanTemplates,
  getRepTeamTagLibrary,
  getRepTeamEventTagsMap,
  setRepTeamEventTagsOfKind,
  isTeamFocusTag,
  updateRepTeamEventPracticePlan,
  updateRepTeamEventPracticeRecap,
} from '@/lib/db';
import { withObservability } from '@/lib/observability';
import { resolvePracticePlanRouteContext } from '@/lib/practice-plan-route-context';
import { getScoutingBridgeForPractice } from '@/lib/coach-opponent-nudge';
import {
  denyUnless, canManageSchedule, canViewSchedule, canWritePracticePlans, canReadPastPracticePlans,
  canViewDevelopmentGoals, canViewMeasurables, redactRoster,
} from '@/lib/coach-capabilities';
import {
  MAX_RECAP_LEN, dropUntouchedBlocks, isPracticePlanEmpty, sanitizePracticePlan,
} from '@/lib/rep-practice-plan';
import { staffPeopleFromMembers, stripStaffPersonForWire } from '@/lib/practice-plan-staff';
import { getTeamStaffPanelList } from '@/lib/coach-membership';
import { MAX_TAGS_PER_ITEM, uniqueIds } from '@/lib/rep-drills';

/**
 * The practice plan on one event (Practice Plans 1a).
 *
 * ── The capability model (plan §8, D3) — server side of a parity that has bitten three chunks ──
 *   READ (plan + print)      → `schedule`. It is content about an event: an assistant who can
 *                              already open Tuesday's practice can read its plan. This is what
 *                              makes "assistants run stations" work with NO new capability key.
 *   FOCUS AREAS              → `notes`. Coach-judgment content about a minor, gated exactly as
 *                              Development gates it. An assistant without `notes` gets the blocks
 *                              and the names, never the focus text — the field is never sent, so
 *                              it cannot leak through a client that forgets to hide it.
 *   ATTENDANCE               → `attendance`. Mirrors the existing gate.
 *   WRITE                    → `canWritePracticePlans` = "Schedule: View + edit" (R7, owner-approved
 *                              2026-09-10). Was HEAD COACH ONLY via `canWriteDevelopment`, a gate
 *                              borrowed from Skills & goals; a drill sheet is not coach-judgment
 *                              content about a minor. Every assistant holding schedule editing
 *                              gained this on deploy (the plan's assumption 3).
 *
 * ⚠ D7 — a plan belongs to ONE practice. This route is the ONLY write path, and it writes exactly
 * one event id. It accepts no `scope` parameter and touches no recurrence machinery, so a
 * "this & future"/"all" edit can never reach a plan and overwrite a season of thinking.
 */
/** The GET/PUT/PATCH context — shared with `…/practice-plan/send` (`lib/practice-plan-route-context.ts`). */
const resolveContext = resolvePracticePlanRouteContext;

export const GET = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string; eventId: string }> },) => {
  const { orgSlug, teamId, eventId } = await params;
  const resolved = await resolveContext(orgSlug, teamId, eventId);
  if ('error' in resolved) return resolved.error!;
  const { ctx, assignment, programYear, event } = resolved;
  const caps = assignment.capabilities;

  // READ half of the 2026-08-03 split. Reading the plan is what a helper is here for; the PUT below
  // is unchanged and still head-coach-only, so opening this door widens nothing that can be written.
  const denied = denyUnless(canViewSchedule(caps), 'You do not have access to the schedule.');
  if (denied) return denied;

  const showFocus = canViewDevelopmentGoals(caps);
  const showAttendance = caps.attendance;
  /**
   * ⚠ **A1 (2026-08-03) DELETED THE "may this caller see names?" QUESTION FROM THIS ROUTE.**
   *
   * There used to be twenty lines here about gating the player list on `roster` — an independent
   * grant a head coach could switch off, which this handler once failed to consult (it gated on
   * `schedule` alone and leaned on `redactRoster`, which strips PII and notes FIELDS and never
   * looked at `roster`, so on a `{id, firstName, lastName, number}` projection it was a no-op).
   * That grant is retired: players' names, numbers and positions are baseline for everyone with
   * portal access, so no bundle reaches this route and may not read a name. The `canViewSchedule`
   * gate above is the only remaining question about who gets here.
   *
   * `redactRoster` below stays, and is now the whole protection — see the note on it.
   */

  // Only `goals` depends on the roster, so it chains off that read; everything else starts
  // immediately rather than queuing behind a round trip it has no need of.
  const playersPromise = getRepRosterPlayers(programYear.id)
    .then(all => all.filter(p => p.status === 'active'));
  const [
    players, goals, attendance, previousEvents, sessions, members, drills, circuits,
    templates, focusTags, staffTags, equipmentTags, eventTagMap, scoutingBridge, hasPastSeasonPlans,
  ] = await Promise.all([
    playersPromise,
    // ⚠ Gated at the SOURCE: an assistant without `notes` never receives focus text, so no client
    // mistake can surface it. The rail simply isn't there for them.
    showFocus
      ? playersPromise.then(p => getRepTeamDevelopmentGoalsForPlayers(p.map(x => x.id)))
      : Promise.resolve([]),
    showAttendance ? getRepTeamEventAttendance(eventId) : Promise.resolve([]),
    // Non-fatal: this read names `practice_plan` in a filter, so on a database that hasn't had
    // migration 213 applied yet it errors rather than returning nothing. The copy-picker and the
    // staff suggestions it feeds are both optional conveniences — losing them must not take the
    // whole plan screen down with them. (The migration still has to precede the code to prod;
    // this is defence in depth, not a substitute for that.)
    // Only a coach writing a plan starts one from another practice, so a helper, and a phone running practice (`?for=run`),
    // is not sent a season of plans.
    !canWritePracticePlans(caps) || new URL(req.url).searchParams.get('for') === 'run'
      ? Promise.resolve([])
      : getRepTeamEventsWithPracticePlans(programYear.id, { excludeEventId: eventId }).catch(() => []),
    // ⚠ Gated at the SOURCE on the same predicate the session page itself uses (`/review` of the
    // staff access pass, 2026-09-10): an evaluation session is development content — its note is
    // coach commentary — and the "Recorded here" list links into a page a schedule-only helper
    // cannot open. `goals` and `attendance` above were already gated this way; this one was not.
    canViewMeasurables(caps)
      ? getRepTeamEvaluationSessionsForEvent(eventId, teamId, programYear.id)
      : Promise.resolve([]),
    // The staff as MEMBERSHIPS (the access truth since mig 245), identities resolved ONCE here —
    // the picker's people, the send sheet's audiences and the helper's head-coach line all read
    // this one list (a second identity resolution per read was the /simplify catch, 2026-09-18).
    getTeamStaffPanelList(teamId, ctx.org.id),
    // The picker's source: this team's own drills PLUS the club's shared set, active only — a
    // retired drill must never be offered while building a practice. Non-fatal for the same reason
    // as the previous-plans read above: on a database without migration 218 the table doesn't
    // exist, and losing the picker must not take the whole plan screen down with it.
    getDrillsForTeam(ctx.org.id, teamId).catch(() => []),
    // The circuit library (stage 4, L9) — the docked panel's second face and the picker's third
    // tab. Active only, non-fatal, exactly as the drills.
    getRepTeamCircuits(teamId).catch(() => []),
    // The plan library (Phase 3) — the other half of "Start this plan from…". Active only: a
    // retired template must never be offered while building a practice. Non-fatal for the same
    // reason as the reads above.
    getRepTeamPlanTemplates(teamId).catch(() => []),
    // The team's whole 'focus' vocabulary — every tag it has, not only those already in use, so
    // the picker can never hide a word the coach already created and invite a duplicate.
    getRepTeamTagLibrary(teamId, 'focus', ctx.org.id).catch(() => []),
    // The team's whole 'staff'/'equipment' vocabularies (mig 266) — same reasoning as `focusTags`
    // above: every id the picker offers, not only the ones already on this plan, so it can never
    // hide a name/item another block already uses and invite a near-duplicate.
    getRepTeamTagLibrary(teamId, 'staff', ctx.org.id).catch(() => []),
    getRepTeamTagLibrary(teamId, 'equipment', ctx.org.id).catch(() => []),
    // THIS practice's own tags. ⚠ The same `rep_team_event_tags` rows a game's tags live in, told
    // apart by the tag's kind — a practice carrying a 'focus' tag IS a tagged plan (mig 221).
    getRepTeamEventTagsMap([eventId]).catch(() => ({} as Record<string, string[]>)),
    // The practice-week scouting bridge (Scouting book P3): the booked game this practice
    // prepares for, when its opponent's book has content. Rides `schedule` with the rest of
    // the plan read — the book's own glance surfaces gate exactly the same way. Fails soft
    // internally (null), so it can never take the plan screen down with it.
    getScoutingBridgeForPractice(teamId, programYear.id, event.startsAt),
    /**
     * ⚠ **THE ONLY THING ON THIS ROUTE THAT LOOKS PAST THE LIVE SEASON, and it is one boolean**
     * (P3 C2). "Start this plan from…" is offered only when there is something to start from, and
     * that test used to mean a template or another practice THIS season — so the coach the third
     * source exists for (first practice of a brand-new season, no templates yet) would never have
     * been shown the button. This answers "is there anything under 'A past season'?" without
     * fetching or parsing a single past plan; the rows themselves come from a separate route the
     * dialog calls only when that tab is opened.
     *
     * ⚠ Gated on BOTH halves the tab needs — writing tonight's plan AND reading a finished
     * season's — so nobody who cannot use the tab pays the query, and a helper (who can do
     * neither) never learns whether past plans exist.
     *
     * ⚠ This route is therefore on `CROSS_SEASON_PLAN_READERS` in the history-endpoint guard, and
     * that is the point of listing it: a boolean is still a read that reaches outside the working
     * season, and a guard keyed on one function name would have gone blind to a second. What it is
     * NOT is a route that can be HANDED a season — the decided-absence test above it still holds,
     * and must: this file also owns the PUT and the PATCH.
     */
    canWritePracticePlans(caps) && canReadPastPracticePlans(caps)
      ? hasRepTeamPastSeasonPracticePlans(teamId, programYear.id).catch(() => false)
      : Promise.resolve(false),
  ]);

  // Roster ORDER, always — never sorted by anything, and no sort affordance is ever offered
  // (§4, the no-ranking guarantee). Names + number only; the rail needs identity, not PII.
  //
  // ⚠ `redactRoster` is a SECOND line, not the first one. It nulls PII and notes FIELDS, so on this
  // narrow projection it is a no-op — it is here to catch the day someone spreads `...p` for a new
  // field and brings guardian details along. ⚠ Since A1 it is also the ONLY line: names are baseline,
  // so everyone reaching this route gets the list, and PII/notes redaction is the whole protection.
  const roster = redactRoster(
    players.map(p => ({
      id: p.id,
      playerFirstName: p.playerFirstName,
      playerLastName: p.playerLastName,
      playerNumber: p.playerNumber,
    })),
    caps,
  );

  /**
   * The season's staff as PEOPLE (mig 303) — the picker's first group, the send sheet's audiences
   * — in the wire shape (no addresses). The reader decides "mine" for themselves from the same
   * facts every screen has (`viewerUserId` + each staff tag's `userId`, through
   * `practicePlanLevels`): one owner of that answer, the client, because the send sheet has to
   * answer it for every OTHER recipient anyway. Identity, never a name — the label match this
   * replaced ("Craig" ≠ "Craig Whitfield", a blank display name never matched;
   * COACH_PRACTICE_WHO_RUNS_IT_PLAN F01) is gone with no fallback (decision E). Emphasis only,
   * never a grant.
   */
  const staffPeople = staffPeopleFromMembers(members, staffTags);

  /**
   * The tag ids on this practice, narrowed to the 'focus' vocabulary.
   *
   * ⚠ Narrowed, not trusted: `rep_team_event_tags` is shared with game tags, and a practice that
   * somehow carried one would otherwise arrive in the plan's tag picker — where saving would then
   * silently drop it, because the write below only re-accepts focus ids. Filtering on the way out
   * as well as on the way in keeps the picker showing exactly what it is able to save.
   */
  const focusTagIds = new Set(focusTags.map(t => t.id));
  const planTagIds = (eventTagMap[eventId] ?? []).filter(id => focusTagIds.has(id));

  return NextResponse.json({
    event,
    plan: event.practicePlan,
    // "How it went" (D17). Rides `schedule` with the rest of the practice's content: it is a note
    // about the PRACTICE, never about a child, so there is no per-player gate to apply.
    recap: event.practiceRecap,
    // What tonight is about, in the team's own shared vocabulary — the same list the focus rail
    // matches against and the looking-back list filters by.
    planTagIds,
    focusTags,
    // `updatedAt` dates each row of Save as template's "Your templates" list and its Replace question.
    templates: templates.map(t => ({ id: t.id, name: t.name, plan: t.plan, tags: t.tags, updatedAt: t.updatedAt })),
    // The 'staff'/'equipment' libraries (mig 266) — same shape and same reasoning as `focusTags`.
    staffTags,
    equipmentTags,
    roster,
    // Only what the rail needs. The grouping tag (D16, now mig 221) rides along so the rail can
    // soften off-type areas — it is a label on the AREA, never a judgement about the player, and it
    // sits behind the same `notes` gate as the focus text itself.
    goals: goals.map(g => ({
      id: g.id, playerId: g.playerId, focusArea: g.focusArea, status: g.status,
      tagId: g.tagId, tagName: g.tagName,
    })),
    attendance,
    // Only what the copy picker needs — never the whole event rows again.
    previousPlans: previousEvents.map(e => ({
      eventId: e.id, name: e.name, startsAt: e.startsAt, eventType: e.eventType, plan: e.practicePlan,
    })),
    sessions,
    scoutingBridge,
    /** Is the picker's third source worth offering? See the read that produces it. */
    hasPastSeasonPlans,
    // ⚠ Sent to anyone who can READ the plan (`schedule`), which is deliberate: an assistant sees
    // the same station text a picked drill produced anyway, so withholding the library would hide
    // nothing while breaking the preview. Drills carry no player data of any kind (D20), so there
    // is no PII here to gate — unlike focus areas, which stay behind `notes` above.
    drills,
    // The same read gate as `drills`, for the same reason: a circuit carries no people (L9).
    circuits,
    // The reader's own id: what decides "mine" on every screen, and what the send sheet excludes
    // exactly as the route will (without it the sheet counted the sender while five went — probe).
    viewerUserId: ctx.user.id,
    staffPeople: staffPeople.map(stripStaffPersonForWire),
    /** The last "Send to staff" (mig 303), for the toolbar's sent state — null until the first. */
    sent: event.practicePlanSent,
    canWrite: canWritePracticePlans(caps),
    canViewFocus: showFocus,
    canViewAttendance: showAttendance,
    /**
     * May this viewer move the practice on — "Next block" and "Rotate now"?
     *
     * ⚠ It records NOTHING (D4); the run screen's cursor is client state. So this is not a security
     * gate, it is an honesty one: a HELPER runs one station and does not decide when the whole team
     * rotates, and a button that looks like it moves everybody but is theirs to press would be
     * worse than no button. Keyed on `scheduleManage` as the nearest thing already true — someone
     * trusted to change the team's schedule is trusted to move tonight's practice along — rather
     * than minting a grant for a control that writes nothing.
     */
    canAdvance: canManageSchedule(caps),
    /**
     * Who DOES move it on, named, so the helper's screen can say so instead of showing an amber
     * "rotation due" state with no action and no explanation. Falls back to null rather than to a
     * guess: an invented name on the one line a helper would act on is worse than a vaguer sentence.
     */
    headCoachName: members.find(m => m.coachRole === 'head_coach')?.displayName ?? null,
  });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/practice-plan' });

export const PUT = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string; eventId: string }> },) => {
  const { orgSlug, teamId, eventId } = await params;
  const resolved = await resolveContext(orgSlug, teamId, eventId);
  if ('error' in resolved) return resolved.error!;
  const { ctx, assignment, programYear } = resolved;

  // R7: the grant that already says "edit". The 1a note here ("widening this is a one-line
  // change if coaches ask for it") was cashed on 2026-09-10 — the assistant who runs Tuesday
  // practice writes Tuesday's plan.
  const denied = denyUnless(canWritePracticePlans(assignment.capabilities), 'Writing the plan needs Schedule: View + edit. Ask your head coach.');
  if (denied) return denied;

  let body: { plan?: unknown; dropUntouchedBlockIds?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  // THE BLOCK NOBODY TYPED IN (Practice plans Stage 1, ruling 2, 2026-12-30). A coach who stops writing sends the ids of
  // the empty blocks they added, NEVER the plan: their page may have been open for an hour, and its copy would undo what
  // another coach wrote since. Each one goes only if it is still empty in the plan stored now, and the write lands only
  // on the event just read. One that misses is left for the next visit.
  if (Array.isArray(body.dropUntouchedBlockIds)) {
    const stored = resolved.event.practicePlan;
    const kept = stored && dropUntouchedBlocks(stored, new Set(body.dropUntouchedBlockIds.map(String)));
    if (stored && kept && kept !== stored) {
      await updateRepTeamEventPracticePlan(
        eventId, teamId, programYear.id, isPracticePlanEmpty(kept) ? null : kept, resolved.event.updatedAt,
      );
    }
    return NextResponse.json({ ok: true });
  }

  // A MISSING `plan` key is refused, not treated as "clear it". Without this, a truncated body, a
  // client bug or a mangled retry would sanitise to null and silently wipe a coach's whole plan
  // with a cheerful 200. Clearing is still possible — it just has to be said out loud, as an
  // explicit `null` (which is what an emptied plan sends).
  if (!('plan' in body)) {
    return NextResponse.json({ error: 'plan is required (send null to clear it)' }, { status: 400 });
  }

  // Every player reference is re-checked against the CURRENT roster, so a stale client — or a
  // hand-rolled request — can't attach a player from another team, or one who has left this one.
  // Staff/equipment tag ids get the same re-check (mig 266) — the library, not just this team's
  // own tags, since a coach may pick a club-shared entry exactly as the picker offered it.
  const [rosterPlayers, staffTags, equipmentTags] = await Promise.all([
    getRepRosterPlayers(programYear.id),
    getRepTeamTagLibrary(teamId, 'staff', ctx.org.id),
    getRepTeamTagLibrary(teamId, 'equipment', ctx.org.id),
  ]);
  const rosterIds = new Set(rosterPlayers.filter(p => p.status === 'active').map(p => p.id));
  const plan = sanitizePracticePlan(
    body.plan, rosterIds,
    new Set(staffTags.map(t => t.id)), new Set(equipmentTags.map(t => t.id)),
  );

  const event = await updateRepTeamEventPracticePlan(eventId, teamId, programYear.id, plan);
  if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
  return NextResponse.json({ event, plan: event.practicePlan });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/practice-plan' });

/**
 * The two things about a practice that are NOT the plan: what it was about, and how it went.
 *
 * ⚠ **A separate verb from the plan PUT, deliberately.** The plan autosaves about a second after
 * the last keystroke; the recap is written days later, from a different screen state. Folding them
 * into one body would let an autosaving editor that never loaded the recap send it back as
 * `undefined` and wipe it — the same class of bug the PUT's own "a missing `plan` key is refused"
 * guard exists to prevent, one field along.
 *
 * ⚠ Each key is independent and ABSENT means "not editing this". `recap: null` clears it.
 *
 * Head coach only, matching the plan. Both fields describe the practice, so neither carries the
 * per-player gating focus areas do.
 */
export const PATCH = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string; eventId: string }> },) => {
  const { orgSlug, teamId, eventId } = await params;
  const resolved = await resolveContext(orgSlug, teamId, eventId);
  if ('error' in resolved) return resolved.error!;
  const { ctx, assignment } = resolved;

  const denied = denyUnless(
    canWritePracticePlans(assignment.capabilities),
    'Writing up a practice needs Schedule: View + edit. Ask your head coach.',
  );
  if (denied) return denied;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (body.recap === undefined && body.tagIds === undefined) {
    return NextResponse.json({ error: 'Nothing to change.' }, { status: 400 });
  }

  if (body.tagIds !== undefined) {
    const tagIds = uniqueIds(body.tagIds, MAX_TAGS_PER_ITEM);
    /**
     * ⚠ **Every id is PROVED to belong to this org's 'focus' vocabulary, never trusted.**
     *
     * RLS on `rep_team_event_tags` is reached through the EVENT, not the tag, so the database
     * cannot catch a route that links one club's practice to another club's tag — mig 221 says so
     * in as many words. `isTeamFocusTag` is that check, and it also refuses a GAME tag, which
     * would otherwise appear on the schedule's game-tag filters as if the coach had put it there.
     */
    const checked = await Promise.all(tagIds.map(id => isTeamFocusTag(id, ctx.org.id, teamId)));
    const allowed = tagIds.filter((_, i) => checked[i]);
    if (allowed.length !== tagIds.length) {
      return NextResponse.json({ error: 'One of those tags isn’t yours.' }, { status: 400 });
    }
    // ⚠ Scoped to 'focus'. The unscoped writer replaces EVERY tag on the event, so it would
    // silently delete this practice's game tags — see setRepTeamEventTagsOfKind.
    await setRepTeamEventTagsOfKind(eventId, 'focus', allowed);
  }

  let event = resolved.event;
  if (body.recap !== undefined) {
    const raw = body.recap;
    if (raw !== null && typeof raw !== 'string') {
      return NextResponse.json({ error: 'Invalid note.' }, { status: 400 });
    }
    // Trimmed to nothing is NULL, not an empty string — "nothing written down for this one" is a
    // state the UI states honestly, and it must have exactly one representation.
    const recap = raw === null ? null : (raw.trim().slice(0, MAX_RECAP_LEN) || null);
    // Season-scoped at the WRITE, not only at the resolver above (2026-08-15) — a scoped write
    // states its own scope rather than trusting whatever called it.
    const updated = await updateRepTeamEventPracticeRecap(eventId, teamId, resolved.programYear.id, recap);
    if (!updated) return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    event = updated;
  }

  return NextResponse.json({ event, recap: event.practiceRecap });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/practice-plan' });
