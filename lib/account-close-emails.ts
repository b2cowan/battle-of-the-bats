import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { accountClosedFinalHtml, accountClosedHtml, sendEmail } from './email';
import { formatStoredDate } from './timezone';
import { PRIVACY_EMAIL } from './org-deletion-words';
import { CLOSED_EMAIL_WORDS, CLOSED_FINAL_EMAIL_WORDS } from './account-close-words';
import { isClosedPlaceholderEmail } from './kept-names';
import type { CloseDeps, PlanEndOutcome, PlanStanding } from './account-close';

/**
 * THE CLOSE ENGINE'S EMAILS (Close my account, Stage 4; pulled forward from Stage 5 by the owner 2026-12-15, plan §16 "Stage 4
 * scope"). `closeAccountNow(userId, via, CLOSE_EMAILS)`: the engine awaits `sendClosedEmail` last, and a send that does not go
 * ROLLS THE CLOSE BACK (the undo token lives only in this email). The day-14 email (13b) is built with the nightly wipe
 * (Stage 6): the engine claims it once and never lets it hold the wipe.
 */

const appUrl = () => process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.fieldlogichq.ca';

/** Where the email's button lands: the undo page (frame 9), which acts only on a press. */
export function reopenUrl(token: string): string {
  return `${appUrl()}/auth/reopen?token=${encodeURIComponent(token)}`;
}

/** A coach team's name as its people know it: the team's own name, else its organization's. */
export async function coachTeamNames(orgIds: string[]): Promise<Record<string, string>> {
  if (orgIds.length === 0) return {};
  const [{ data: ws }, { data: orgs }] = await Promise.all([
    supabaseAdmin.from('team_workspaces').select('workspace_org_id, rep_team_id').in('workspace_org_id', orgIds),
    supabaseAdmin.from('organizations').select('id, name').in('id', orgIds),
  ]);
  const teamIds = (ws ?? []).map(w => w.rep_team_id as string | null).filter((id): id is string => !!id);
  const { data: teams } = teamIds.length > 0 ? await supabaseAdmin.from('rep_teams').select('id, name').in('id', teamIds) : { data: [] };
  const teamName = new Map((teams ?? []).map(t => [t.id as string, t.name as string]));
  const orgName = new Map((orgs ?? []).map(o => [o.id as string, o.name as string]));
  const out: Record<string, string> = {};
  for (const id of orgIds) {
    const w = (ws ?? []).find(x => x.workspace_org_id === id);
    out[id] = (w?.rep_team_id ? teamName.get(w.rep_team_id as string) : null) ?? orgName.get(id) ?? 'Your team';
  }
  return out;
}

const longDay = (iso: string) => formatStoredDate(iso, { withYear: true, longMonth: true });

/** The plan lines the email and the closed screen say: a plan the close set not to renew, and one it ended today (a plan
 *  whose payments weren't going through, which the reopen link does not bring back; /accounting 2026-12-15). */
export async function closedPlanLines(plans: PlanEndOutcome[], paidFor: PlanEndOutcome[]): Promise<{
  owned: { team: string; date: string | null; standing?: PlanStanding }[]; paidFor: { team: string; date: string | null; standing?: PlanStanding }[]; endedNow: string[];
}> {
  const scheduled = (list: PlanEndOutcome[]) => list.flatMap(p => (p.outcome === 'scheduled' ? [p] : []));
  const a = scheduled(plans);
  const b = scheduled(paidFor);
  const ended = plans.filter(p => p.outcome === 'ended');
  const names = await coachTeamNames([...a, ...b, ...ended].map(p => p.orgId)).catch(() => ({} as Record<string, string>));
  const line = (p: { orgId: string; paidThrough: string | null; standing?: PlanStanding }) => ({
    team: names[p.orgId] ?? 'Your team', date: p.paidThrough ? longDay(p.paidThrough) : null, ...(p.standing ? { standing: p.standing } : {}),
  });
  return { owned: a.map(line), paidFor: b.map(line), endedNow: ended.map(p => names[p.orgId] ?? 'Your team') };
}

export const CLOSE_EMAILS: Pick<CloseDeps, 'sendClosedEmail' | 'sendFinalEmail'> = {
  async sendClosedEmail({ userId, closureId, token, purgeAfter, plans, paidFor }) {
    // The account's own address at close time (§8: the guard against a hijacked close is the mailbox). Read raw: the
    // account is already banned, so the reachable-address check would answer nothing.
    const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
    if (error) throw new Error(`Couldn’t read the account’s address: ${error.message}`);
    const to = data.user?.email;
    if (!to) throw new Error('The account has no address to send the undo link to');
    const lines = await closedPlanLines(plans, paidFor);
    const planLines = [
      ...lines.owned.map(l => CLOSED_EMAIL_WORDS.plan(l.team, l.date, l.standing)),
      ...lines.paidFor.map(l => CLOSED_EMAIL_WORDS.paidFor(l.team, l.date, l.standing)),
      ...lines.endedNow.map(team => CLOSED_EMAIL_WORDS.endedNow(team)),
    ];
    if (planLines.length > 0) planLines.push(CLOSED_EMAIL_WORDS.invoices);
    const undoUrl = reopenUrl(token);
    const result = await sendEmail(
      to,
      CLOSED_EMAIL_WORDS.subject(formatStoredDate(purgeAfter, { withYear: false })),
      accountClosedHtml({ undoUrl, until: longDay(purgeAfter), planLines, contact: PRIVACY_EMAIL }),
      { kind: 'account_closed', orgId: null, askedBy: userId, idempotencyKey: `account-closed-${closureId}` },
    );
    // A test login's address never reaches the mail service: on dev the link is written to the server log, so a walk can
    // reopen. Never in a production build.
    if (process.env.NODE_ENV !== 'production') console.info(`[account-close] dev only — the undo link for ${closureId}: ${undoUrl}`);
    if (result.status === 'sent') return;
    if (result.status === 'skipped' && process.env.NODE_ENV !== 'production') return;
    throw new Error(`The closed email did not go (${result.status})`);
  },

  async sendFinalEmail({ userId, closureId }) {
    // Read raw, as 13a does: the account is banned, so the reachable-address check would answer nothing. A wipe that resumes
    // after the sign-in was replaced finds the placeholder and sends nothing (the engine claims the send once anyway).
    const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
    if (error) throw new Error(`Couldn’t read the account’s address: ${error.message}`);
    const to = data.user?.email;
    if (!to || isClosedPlaceholderEmail(to)) throw new Error('The account has no address left to send the day-14 email to');
    const result = await sendEmail(
      to,
      CLOSED_FINAL_EMAIL_WORDS.subject,
      accountClosedFinalHtml({ contact: PRIVACY_EMAIL }),
      { kind: 'account_closed_final', orgId: null, askedBy: userId, idempotencyKey: `account-closed-final-${closureId}` },
    );
    // A test login's address never reaches the mail service: on dev the send is skipped and said in the server log, so a walk
    // knows what would have gone. Never in a production build.
    if (process.env.NODE_ENV !== 'production') console.info(`[account-close] dev only — the day-14 email for ${closureId}: ${result.status}`);
    if (result.status === 'sent') return;
    if (result.status === 'skipped' && process.env.NODE_ENV !== 'production') return;
    throw new Error(`The day-14 email did not go (${result.status})`);
  },
};
