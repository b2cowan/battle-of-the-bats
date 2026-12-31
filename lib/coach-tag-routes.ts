import 'server-only';
import { NextResponse } from 'next/server';
import { resolveLiveCoachTeamContext } from './coach-route-context';
import {
  getRepTeamTags,
  getRepTeamTagLibrary,
  createRepTeamTag,
  renameRepTeamTag,
  deleteRepTeamTag,
  mergeRepTeamTags,
  getRepTeamTagUsageCounts,
  setRepTeamTagUser,
} from './db';
import { getPracticeStaffPeople, isOnTeamStaff, stripStaffPersonForWire } from './practice-plan-staff';
import type { PracticeStaffPerson } from './practice-plan-send';
import { captureError, withObservability } from './observability';
import {
  denyUnless, canManageSchedule, canViewMoney, canWriteMoney, canViewDevelopmentGoals, canViewSchedule,
  type CoachCapabilities,
} from './coach-capabilities';
import { resolveCoachTeamRead } from './coach-team-read';
import { countTeamPlanTagUsage, repointTeamPlansOnMerge, repointTeamPlansOnDelete } from './rep-practice-plan-tag-repoint';
import { rewordFocusTagAcrossTeam, rewordFocusTagOnMerge } from './rep-drill-refresh';
import type { TagWordChange } from './rep-drills';
import type { RepTagKind } from './types';

/**
 * ONE implementation behind every coach tag library — game, money, and the shared 'focus'
 * vocabulary (Practice Plans Phase 3).
 *
 * ⚠ **Why this exists.** There were three hand-copied route groups differing only in the tag
 * `kind`, which capability gates them, and one noun in their error copy — and Phase 3 needed a
 * fourth and a fifth. Five copies of an auth chain is five places for one of them to quietly stop
 * checking something; the `focus-tags` route carried a TODO asking for exactly this collapse
 * before a fourth appeared.
 *
 * ⚠ **The three real differences are parameters, not forks**, and they are all security-relevant,
 * so each one is named on the descriptor rather than hidden in a branch:
 *   · `kind`      — which vocabulary. Never derived from a request; always a literal at the call site.
 *   · `canRead`   — money tags ride MONEY, not schedule. The focus vocabulary is readable with
 *                   `notes` alone so a notes-only assistant can see what a focus area is grouped
 *                   under, but minting one is a schedule act.
 *   · `canWrite`  — who may mint, rename, merge and delete.
 *
 * ⚠ **EVERY WRITE resolves the LIVE season, always** — enforced at the source by
 * `tests/unit/coach-history-endpoint-guard.test.ts`. The READ resolves the team's WORKING season,
 * which between seasons is the finished one: a coach reading a completed season's game log still
 * sees the tags those games were filed under. Keeping both halves in one file makes that asymmetry
 * visible instead of a coincidence of two files.
 *
 * ⚠ **`seasonAwareRead` IS GONE** (P2, 2026-08-16). It was a per-library opt-in to the season DIAL,
 * and the dial is deleted — no read here can address a season the coach names, so there is nothing
 * left for a library to opt into. The 'focus' vocabulary's decided absence from the archive
 * survives as what it always really was: an instrument, whose write path still demands a live year.
 */

/** How many tags one team may keep per kind. Merge two to add another. */
const MAX_TAGS_PER_KIND = 50;

export interface CoachTagRouteConfig {
  kind: RepTagKind;
  /** The route path, for observability tagging. */
  route: string;
  /** Plural noun for the cap message — "game tags", "money tags", "tags". */
  pluralNoun: string;
  canRead: (caps: CoachCapabilities) => boolean;
  canWrite: (caps: CoachCapabilities) => boolean;
  readDenied: string;
  writeDenied: string;
  /**
   * ⚠ **'staff' and 'equipment'**, whose ids nothing else moves; 'focus' uses the merge hook alone, for the WORDS its
   * drills left on plans (below). Every other kind links by a real FK (`rep_team_event_tags`,
   * drill/template tag tables), so `merge_rep_team_tags` alone re-points history. Staff/equipment
   * picks live as ids inside `PracticePlan` jsonb — no FK, nothing for the RPC to reach. These
   * hooks run in the SAME request as the tag write, so a plan referencing the loser never survives
   * the merge/delete outliving its target. See `lib/rep-practice-plan-tag-repoint.ts`.
   */
  repointForMerge?: (teamId: string, winnerTagId: string, loserTagId: string) => Promise<void>;
  repointForDelete?: (teamId: string, tagId: string) => Promise<void>;
  /**
   * 'focus' ONLY (Practice plans Stage 1, Session 1C, fix 4): a drill placed on a plan leaves its tags there as WORDS, so
   * a rename must change the word on what hasn't happened yet. Ids need nothing here: a renamed tag keeps its id.
   */
  rewordForRename?: (teamId: string, change: TagWordChange) => Promise<void>;
  /**
   * 'staff' ONLY (mig 303): a tag in this library can BE a person — two HOOKS, the same shape as
   * the repoint pair above, so the shared factory never learns what a person is. `list` feeds the
   * GET's `people` (asked for with `?people=1` — the manager wants them, the picker's own
   * dropdown refresh does not); `isOnStaff` is the proof every write runs before it links a word
   * to someone. Linking itself is its own verb (`coachTagPersonRoute`), never a shape of PATCH.
   */
  people?: {
    list: (teamId: string, orgId: string, tags: readonly { id: string; userId?: string | null }[]) => Promise<PracticeStaffPerson[]>;
    isOnStaff: (orgId: string, teamId: string, userId: string) => Promise<boolean>;
  };
}

type TeamParams = { params: Promise<{ orgSlug: string; teamId: string }> };
type TagParams = { params: Promise<{ orgSlug: string; teamId: string; tagId: string }> };

// ── The three tag libraries, declared once ───────────────────────────────────
// One place that knows what vocabularies exist and who may touch each. A new one is a descriptor
// plus three three-line route files — which is the point.

/** Game tags — how a coach describes a fixture ("League", "Provincials"). */
export const GAME_TAG_LIBRARY = {
  kind: 'game',
  pluralNoun: 'game tags',
  canRead: canManageSchedule,
  canWrite: canManageSchedule,
  readDenied: 'You do not have access to the schedule.',
  writeDenied: 'You do not have access to the schedule.',
} as const satisfies Omit<CoachTagRouteConfig, 'route'>;

/** Money tags — ⚠ the one deliberate capability difference: these ride MONEY, not schedule. */
export const EXPENSE_TAG_LIBRARY = {
  kind: 'expense',
  pluralNoun: 'money tags',
  canRead: canViewMoney,
  canWrite: canWriteMoney,
  readDenied: 'You do not have access to team finances.',
  writeDenied: 'You do not have permission to change team finances.',
} as const satisfies Omit<CoachTagRouteConfig, 'route'>;

/**
 * The shared 'focus' vocabulary (Phase 3) — ONE list behind drills, plan templates, practice plans
 * and players' focus areas.
 *
 * ⚠ The read/write gates are deliberately DIFFERENT capabilities. Reading is what lets the focus
 * rail explain itself, so an assistant with `notes` alone must be able to see which areas match
 * tonight; MINTING team vocabulary is a practice-planning act and rides `schedule`.
 *
 * ⚠⚠ **WHAT HAPPENED TO ITS `seasonAwareRead: false`** (`/review` 2026-08-16 — asked, and worth
 * answering here rather than leaving a deleted ruling unexplained). That flag was `false` BY
 * DECISION (owner, 2026-08-01): a tag library is an INSTRUMENT and must never be addressable in a
 * past season. **That ruling is intact and still build-enforced** — no read here can be handed a
 * year, and `coach-history-endpoint-guard.test.ts` fails if one learns to be.
 *
 * What DID change is the between-seasons case: the GET used to require an ACTIVE year and 404 when
 * a team had none, and now it answers for the team's working season whatever state that season is
 * in. That follows directly from the model the owner approved — a team between seasons is a team,
 * and its vocabulary belongs to the TEAM rather than to a year. MINTING still demands a live season
 * (every write below keeps `resolveLiveTeamContext`), which is the half the instrument ruling was
 * actually protecting. No current screen reaches this read on a finished season; the behaviour is
 * stated here so a future one does not have to guess whether it was decided or drifted.
 */
export const FOCUS_TAG_LIBRARY = {
  kind: 'focus',
  pluralNoun: 'tags',
  canRead: (c: CoachCapabilities) => canManageSchedule(c) || canViewDevelopmentGoals(c),
  canWrite: canManageSchedule,
  readDenied: 'You do not have access to this team’s practice planning.',
  writeDenied: 'You do not have access to the schedule.',
  repointForMerge: rewordFocusTagOnMerge,
  rewordForRename: rewordFocusTagAcrossTeam,
} as const satisfies Omit<CoachTagRouteConfig, 'route'>;

/**
 * 'staff' and 'equipment' (mig 266) — real libraries behind the practice plan's remaining two
 * free-text fields. Same read/write gates as `FOCUS_TAG_LIBRARY` — a picker on the same screen
 * should not answer "who can use this" differently kind to kind.
 *
 * ⚠⚠ **The `repointForMerge`/`repointForDelete` hooks are load-bearing, not optional polish.** See the type's
 * own doc and `lib/rep-practice-plan-tag-repoint.ts` — without them a merge or delete here leaves a
 * dangling id sitting inside a coach's saved plan.
 */
export const STAFF_TAG_LIBRARY = {
  kind: 'staff',
  pluralNoun: 'staff tags',
  canRead: (c: CoachCapabilities) => canManageSchedule(c) || canViewDevelopmentGoals(c),
  canWrite: canManageSchedule,
  readDenied: 'You do not have access to this team’s practice planning.',
  writeDenied: 'You do not have access to the schedule.',
  repointForMerge: (teamId, winnerTagId, loserTagId) =>
    repointTeamPlansOnMerge(teamId, 'staff', winnerTagId, loserTagId),
  repointForDelete: (teamId, tagId) => repointTeamPlansOnDelete(teamId, 'staff', tagId),
  people: { list: getPracticeStaffPeople, isOnStaff: isOnTeamStaff },
} as const satisfies Omit<CoachTagRouteConfig, 'route'>;

export const EQUIPMENT_TAG_LIBRARY = {
  kind: 'equipment',
  pluralNoun: 'equipment tags',
  canRead: (c: CoachCapabilities) => canManageSchedule(c) || canViewDevelopmentGoals(c),
  canWrite: canManageSchedule,
  readDenied: 'You do not have access to this team’s practice planning.',
  writeDenied: 'You do not have access to the schedule.',
  repointForMerge: (teamId, winnerTagId, loserTagId) =>
    repointTeamPlansOnMerge(teamId, 'equipment', winnerTagId, loserTagId),
  repointForDelete: (teamId, tagId) => repointTeamPlansOnDelete(teamId, 'equipment', tagId),
} as const satisfies Omit<CoachTagRouteConfig, 'route'>;

/**
 * The LIVE-season coach context every write here resolves through — shared with the other coach
 * routes rather than hand-declared for a fourth time (`lib/coach-route-context.ts`).
 *
 * ⚠ A tag vocabulary describes the season a coach is IN, so this is the variant that requires an
 * ACTIVE program year. Deliberately NOT `resolveCoachTeamRead`, which admits a finished working
 * season by design — minting vocabulary into a season that has ended is not a thing.
 */
const resolveLiveTeamContext = resolveLiveCoachTeamContext;

/** The one-person-per-tag-per-team index (mig 303) — told apart from the NAME index by its name,
 *  because both raise the same 23505 and the coach needs the right sentence. */
function isPersonCollision(error: unknown): boolean {
  const e = error as { code?: string; message?: string; details?: string } | null;
  return e?.code === '23505' && `${e.message ?? ''} ${e.details ?? ''}`.includes('rep_team_tags_team_user_uniq');
}

/** The unique index on (team, kind, lower(name)) turned into a sentence a coach can act on. */
function tagWriteError(error: unknown, name: string, fallback: string): NextResponse {
  if ((error as { code?: string })?.code === '23505') {
    return NextResponse.json({ error: `A tag named “${name}” already exists` }, { status: 409 });
  }
  return NextResponse.json(
    { error: error instanceof Error ? error.message : fallback },
    { status: 400 },
  );
}

function readTagName(body: unknown): { name: string } | { error: NextResponse } {
  const raw = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (name.length < 1 || name.length > 40) {
    return { error: NextResponse.json({ error: 'Tag name must be 1–40 characters' }, { status: 400 }) };
  }
  return { name };
}

/** `/tags` — GET the library, POST to mint one. */
export function coachTagCollectionRoutes(config: CoachTagRouteConfig) {
  const GET = withObservability(async (req: Request, { params }: TeamParams) => {
    const { orgSlug, teamId } = await params;

    // ⚠ ONE posture for every library now (P2, 2026-08-16): the team's WORKING season. The fork
    // this replaced existed to serve the season dial, and the dial is gone — a library's read can
    // no longer address a season the caller names, whichever vocabulary it is. Between seasons it
    // resolves the finished year rather than 404ing, which is what lets a coach read a completed
    // season's game log with its tags intact.
    const resolved = await resolveCoachTeamRead(orgSlug, teamId);
    if ('error' in resolved) return resolved.error;
    const orgId = resolved.ctx.org.id;
    const capabilities: CoachCapabilities = resolved.capabilities;

    const denied = denyUnless(config.canRead(capabilities), config.readDenied);
    if (denied) return denied;

    // The team's own tags PLUS the club's shared set — ONE list, because the picker shows one
    // list and fetching the halves separately is how they start disagreeing.
    const tags = await getRepTeamTagLibrary(teamId, config.kind, orgId);
    // P0 of One Tag Idiom (2026-09-01): every library answer carries TEAM-scoped usage counts —
    // the manager's delete sentence and merge choice read them; pickers ignore them by ruling.
    // staff/equipment ids sit in plan jsonb, so their counts come from the plan walk (that module
    // is server-only, which is why the dispatch sits here and not in db.ts).
    const counts = config.kind === 'staff' || config.kind === 'equipment'
      ? await countTeamPlanTagUsage(teamId, config.kind)
      : await getRepTeamTagUsageCounts(teamId, config.kind, tags.map(t => t.id));
    // The season's staff as people (mig 303) — only the library whose words can BE people carries
    // them, only when asked (`?people=1`: the manager; the picker's per-keystroke refresh is not
    // made to resolve every identity), only their wire shape (no addresses leave this route), and
    // ⚠ only to a reader who can open the PLAN (`canViewSchedule`): this library's own read gate
    // admits a development-only assistant so the focus rail can name a tag, and that reader must
    // not learn the staff's identities and roles through a word list (/review, 2026-09-18).
    const wantPeople = new URL(req.url).searchParams.get('people') === '1';
    const people = config.people && wantPeople && canViewSchedule(capabilities)
      ? (await config.people.list(teamId, orgId, tags)).map(stripStaffPersonForWire)
      : undefined;
    return NextResponse.json({ tags: tags.map(t => ({ ...t, count: counts[t.id] ?? 0 })), ...(people ? { people } : {}) });
  }, { route: config.route });

  const POST = withObservability(async (req: Request, { params }: TeamParams) => {
    const { orgSlug, teamId } = await params;
    const resolved = await resolveLiveTeamContext(orgSlug, teamId);
    if ('error' in resolved) return resolved.error!;
    const { ctx, assignment } = resolved;
    const denied = denyUnless(config.canWrite(assignment.capabilities), config.writeDenied);
    if (denied) return denied;

    const body = await req.json().catch(() => ({}));
    const parsed = readTagName(body);
    if ('error' in parsed) return parsed.error;

    // Mint a word that IS a person (mig 303) — the picker's "People on this team" path. Proved
    // against the season's staff like the PATCH below; a 409 here means this person is already one
    // of the team's words (the picker should have offered that one instead of minting).
    let userId: string | null = null;
    if (config.people && body && typeof body === 'object' && typeof (body as { userId?: unknown }).userId === 'string') {
      userId = (body as { userId: string }).userId;
      if (!(await config.people.isOnStaff(ctx.org.id, teamId, userId))) return notOnStaff();
    }

    // The cap counts the team's OWN tags — the club's shared set must not eat a team's allowance.
    const existing = await getRepTeamTags(teamId, config.kind);
    if (existing.length >= MAX_TAGS_PER_KIND) {
      return NextResponse.json(
        // ⚠ "Delete OR merge" — both are true, and this is the wording game and money tags already
        // shipped with. Unifying the routes briefly narrowed it to "Merge two", which quietly told
        // coaches on two committed surfaces that an option they still have does not exist.
        { error: `You can keep up to ${MAX_TAGS_PER_KIND} ${config.pluralNoun}. Delete or merge one to add another.` },
        { status: 400 },
      );
    }

    try {
      const tag = await createRepTeamTag({
        orgId: ctx.org.id, teamId, kind: config.kind, name: parsed.name, createdBy: ctx.user.id, userId,
      });
      return NextResponse.json({ tag });
    } catch (error: unknown) {
      // ⚠ A 409 here is the case-insensitive unique index working — it is what makes "Hitting" and
      // "hitting" impossible rather than merely discouraged. (With a person: the one-person-per-
      // team index — the same 409, a different sentence.)
      if (userId && isPersonCollision(error)) {
        return NextResponse.json({ error: 'That person is already one of your staff names.' }, { status: 409 });
      }
      return tagWriteError(error, parsed.name, 'Could not save tag');
    }
  }, { route: config.route });

  return { GET, POST };
}

/** `/tags/[tagId]` — PATCH to rename, DELETE to remove. */
export function coachTagItemRoutes(config: CoachTagRouteConfig) {
  const PATCH = withObservability(async (req: Request, { params }: TagParams) => {
    const { orgSlug, teamId, tagId } = await params;
    const resolved = await resolveLiveTeamContext(orgSlug, teamId);
    if ('error' in resolved) return resolved.error!;
    const denied = denyUnless(config.canWrite(resolved.assignment.capabilities), config.writeDenied);
    if (denied) return denied;

    const parsed = readTagName(await req.json().catch(() => ({})));
    if ('error' in parsed) return parsed.error;

    try {
      /**
       * ⚠ THE PLANS FIRST, THE TAG LAST (the merge's order). The walk finds plans by the word they carry, so while the tag
       * keeps its old name a failure partway is put right by pressing Save again. A taken name is refused before any plan
       * is touched.
       */
      let previousName: string | undefined;
      if (config.rewordForRename) {
        const tags = await getRepTeamTags(teamId, config.kind);
        previousName = tags.find(t => t.id === tagId)?.name;
        const key = parsed.name.toLowerCase();
        if (tags.some(t => t.id !== tagId && t.name.trim().toLowerCase() === key)) {
          return tagWriteError({ code: '23505' }, parsed.name, '');
        }
        if (previousName && previousName !== parsed.name) {
          try {
            await config.rewordForRename(teamId, { from: previousName, to: parsed.name });
          } catch (walkError) {
            void captureError(walkError, { route: config.route, method: 'PATCH', statusCode: 500 });
            return NextResponse.json({ error: 'The new name didn’t reach every upcoming practice. Press Save again to finish.' }, { status: 500 });
          }
        }
      }
      // Scoped by team_id, so a coach can never rename the club's SHARED tags (team_id NULL) —
      // those belong to an org admin, and a 404 is the honest answer rather than a silent no-op.
      const updated = await renameRepTeamTag(tagId, teamId, parsed.name);
      if (!updated) return NextResponse.json({ error: 'Tag not found' }, { status: 404 });
      return NextResponse.json({ tag: updated, previousName });
    } catch (error: unknown) {
      return tagWriteError(error, parsed.name, 'Could not rename tag');
    }
  }, { route: config.route });

  const DELETE = withObservability(async (_req: Request, { params }: TagParams) => {
    const { orgSlug, teamId, tagId } = await params;
    const resolved = await resolveLiveTeamContext(orgSlug, teamId);
    if ('error' in resolved) return resolved.error!;
    const denied = denyUnless(config.canWrite(resolved.assignment.capabilities), config.writeDenied);
    if (denied) return denied;

    // ⚠ Delete drops the tag's RELATIONAL links with NO re-pointing (game/expense/focus). Merge is
    // the history-preserving path for those; this is for a tag that was never really used.
    // 'staff'/'equipment' have no relational link to drop — the hook strips the id from every
    // plan's jsonb directly, run BEFORE the row disappears so a failed strip still leaves a
    // resolvable (if now-orphaned) tag rather than a silently dangling id.
    //
    // ⚠ TRY/CATCH, matching PATCH and merge below — `repointForDelete` walks every one of the team's
    // practice events and writes each one back; unlike the single-row `deleteRepTeamTag` this
    // used to be the only work here, a failure partway through is a real, reachable case, and
    // without this it would fall through to a bare framework 500 instead of the same clean
    // `{ error }` shape every other write on this route gives the coach.
    try {
      if (config.repointForDelete) await config.repointForDelete(teamId, tagId);
    } catch (error: unknown) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Could not remove that tag from every plan' },
        { status: 400 },
      );
    }
    const deleted = await deleteRepTeamTag(tagId, teamId);
    if (!deleted) return NextResponse.json({ error: 'Tag not found' }, { status: 404 });
    return NextResponse.json({ ok: true });
  }, { route: config.route });

  return { PATCH, DELETE };
}

/** The one sentence for a person who is not on this team's staff — the POST and the person route share it. */
const notOnStaff = () => NextResponse.json({ error: 'That person isn’t on this team’s staff.' }, { status: 400 });

/**
 * `/tags/[tagId]/person` — PUT `{ userId: string | null }`: this word IS this person (or nobody).
 *
 * Its own verb (mig 303), not a shape of PATCH: the manager's row renames OR links, never both in
 * one request, and a PATCH that guessed the act from which keys happened to be present would have
 * picked silently when both were. Only a library with `people` hooks mounts it. The person must be
 * on THIS team's staff this season — the column is a bare FK to auth.users and would hold anyone.
 */
export function coachTagPersonRoute(config: CoachTagRouteConfig) {
  const PUT = withObservability(async (req: Request, { params }: TagParams) => {
    const { orgSlug, teamId, tagId } = await params;
    if (!config.people) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const resolved = await resolveLiveTeamContext(orgSlug, teamId);
    if ('error' in resolved) return resolved.error!;
    const denied = denyUnless(config.canWrite(resolved.assignment.capabilities), config.writeDenied);
    if (denied) return denied;

    const body = await req.json().catch(() => ({})) as { userId?: unknown };
    const userId = body.userId === null ? null : typeof body.userId === 'string' ? body.userId : undefined;
    if (userId === undefined) return NextResponse.json({ error: 'userId must be a person or null' }, { status: 400 });
    if (userId && !(await config.people.isOnStaff(resolved.ctx.org.id, teamId, userId))) return notOnStaff();

    try {
      const updated = await setRepTeamTagUser(tagId, teamId, userId);
      if (!updated) return NextResponse.json({ error: 'Tag not found' }, { status: 404 });
      return NextResponse.json({ tag: updated });
    } catch (error: unknown) {
      if (isPersonCollision(error)) {
        return NextResponse.json({ error: 'That person is already one of your staff names — unlink them there first, or merge the two.' }, { status: 409 });
      }
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not link that person' }, { status: 400 });
    }
  }, { route: config.route });

  return { PUT };
}

/**
 * `/tags/merge` — fold one tag into another, keeping every link.
 *
 * ⚠ Atomic in the database (`merge_rep_team_tags`, mig 181, replaced by mig 221 so it re-points
 * drills, plan templates and focus areas as well as events). A half-finished merge would strand a
 * coach's history under a tag that no longer exists, which is worse than no merge at all.
 */
export function coachTagMergeRoute(config: CoachTagRouteConfig) {
  const POST = withObservability(async (req: Request, { params }: TeamParams) => {
    const { orgSlug, teamId } = await params;
    const resolved = await resolveLiveTeamContext(orgSlug, teamId);
    if ('error' in resolved) return resolved.error!;
    const denied = denyUnless(config.canWrite(resolved.assignment.capabilities), config.writeDenied);
    if (denied) return denied;

    const body = await req.json().catch(() => ({}));
    const winnerTagId = typeof body.winnerTagId === 'string' ? body.winnerTagId : '';
    const loserTagId = typeof body.loserTagId === 'string' ? body.loserTagId : '';
    if (!winnerTagId || !loserTagId) {
      return NextResponse.json({ error: 'winnerTagId and loserTagId are required' }, { status: 400 });
    }
    if (winnerTagId === loserTagId) {
      return NextResponse.json({ error: 'Choose two different tags to merge' }, { status: 400 });
    }

    try {
      // ⚠ THE JSONB WALK RUNS INSIDE `mergeRepTeamTags`, between its ownership proof and the
      // destructive RPC. Not BEFORE the proof — an unproven pair would let a cross-team id slip a
      // rewrite into another team's plans ahead of the check meant to catch it. And not AFTER the
      // RPC, which is how this was first built and was the bug: the RPC hard-deletes the loser row,
      // so a walk that throws afterwards leaves the merge committed, ids dangling inside old plans,
      // and the coach told "Merge failed" — the one thing that did not happen. Ordered this way a
      // failure destroys nothing and the coach can simply try again. Mirrors the DELETE route.
      await mergeRepTeamTags(winnerTagId, loserTagId, teamId, config.repointForMerge
        ? () => config.repointForMerge!(teamId, winnerTagId, loserTagId)
        : undefined);
      return NextResponse.json({ ok: true });
    } catch (error: unknown) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Merge failed' },
        { status: 400 },
      );
    }
  }, { route: config.route });

  return { POST };
}
