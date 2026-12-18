import 'server-only';
import { roleLabel } from './member-access';
import { isTeamWorkspaceOrg } from './team-workspace-kind';
import { clubTwoStepWaiting, orgTwoStepFacts } from './two-step-club-status';

/**
 * THE OVERVIEW'S TWO-STEP NOTICE, its facts (Board Ready · two-step sign-in, Part 4; owner ruling 2026-11-12: one notice spot,
 * two-step first). ONE reader for `GET /api/admin/org-settings/two-step/overview` and the hub page, which hands the answer to
 * the notice on the server (Lighter page loads 4a) — the two can never answer differently.
 *
 *   - `prompt`: the OWNER's one-time card, while neither switch is on and they have not closed it;
 *   - `waiting`: while a switch is on, the people who still need to set it up, soonest deadline first; null when nobody is.
 *
 * Never for a test organization or a coach's own team workspace (the rule never requires it there). The caller has already
 * decided the viewer is the club's owner or an admin.
 */
export type TwoStepOverview = {
  prompt: boolean;
  waiting: { count: number; people: { name: string; role: string; deadline: string; overdue: boolean }[] } | null;
};

const NAMES_SHOWN = 3;

/** Which read failed, so the route can say so. */
/** A failed read, carrying what the route says to the browser (`message`) and the underlying failure it reports. */
export class TwoStepOverviewReadError extends Error {
  constructor(message: string, readonly failure: unknown) {
    super(message);
  }
}

export async function readTwoStepOverview(orgId: string, role: 'owner' | 'admin'): Promise<TwoStepOverview> {
  let org;
  try { org = await orgTwoStepFacts(orgId); } catch (e) { throw new TwoStepOverviewReadError('We couldn’t read the setting.', e); }
  if (!org || org.is_test_organization === true
    || isTeamWorkspaceOrg({ accountKind: org.account_kind ?? null, planId: org.plan_id ?? null })) {
    return { prompt: false, waiting: null };
  }

  const anyOn = Boolean(org.two_step_board_required_since || org.two_step_coaches_required_since);
  const prompt = role === 'owner' && !anyOn && !org.two_step_prompt_closed_at;
  if (!anyOn) return { prompt, waiting: null };

  let people;
  try { people = await clubTwoStepWaiting(org); } catch (e) { throw new TwoStepOverviewReadError('We couldn’t read who still needs it.', e); }
  if (people.length === 0) return { prompt: false, waiting: null };
  return {
    prompt: false,
    waiting: {
      count: people.length,
      people: people.slice(0, NAMES_SHOWN).map(p => ({ name: p.name, role: roleLabel(p.role), deadline: p.deadline, overdue: p.overdue })),
    },
  };
}
