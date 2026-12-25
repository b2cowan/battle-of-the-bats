import 'server-only';
import { sendEmail } from './email';
import { pausedAmong } from './notice-email-choice';
import { renderCoachClosureEmail, type CoachMailGame } from './place-closure-mail-words';
import type { RepReach } from './place-closure-window';
import type { OrgRole } from './types';

/**
 * THE REP COACH'S EMAIL, SENT (Club Website Stage 2, K10, K11). One email per marked team, to its head coach, or with no
 * head coach on file to its other coaches; nobody when it has none (the result says so). From "{Club} via FieldLogicHQ",
 * reply-to the admin who pressed (never the club's contact: the coach's question is for that person). The words are
 * `place-closure-mail-words.ts`'s, fixed. A coach who paused notifications isn't emailed (owner 2026-12-25). Never throws: a
 * failed send, or a team whose every coach paused, is that team's `sent: false`, so the admin tells it. `missed`: how many of its people the email didn't reach (a team can be
 * sent and still miss one), never why.
 */

export interface CoachMailTeam {
  teamId: string;
  teamName: string;
  reach: RepReach;
  to: { userId: string; name: string | null; email: string }[];
  /** One entry per GAME: a game marked by two closures of one press (D1) is listed once, with both marks. */
  games: (CoachMailGame & { markIds: string[] })[];
}

const firstName = (name: string | null) => (name ?? '').trim().split(/\s+/)[0] || null;

export async function sendClosureCoachEmails(p: {
  org: { id: string; name: string };
  actor: { id: string; email: string | null; role: OrgRole; name?: string | null };
  kind: 'closed' | 'reopened';
  teams: readonly CoachMailTeam[];
}): Promise<{ teamId: string; sent: boolean; missed: number; markIds: string[] }[]> {
  const out: { teamId: string; sent: boolean; missed: number; markIds: string[] }[] = [];
  // ⚖ No address a reply could reach: the email's reply line would be false, so it is not sent (/legal 2B, as the group
  // email's `noSenderAddress`). The result says the team wasn't emailed, so the admin tells it.
  if (!p.actor.email) return p.teams.map(t => ({ teamId: t.teamId, sent: false, missed: t.to.length, markIds: [] }));
  const paused = await pausedAmong(p.teams.flatMap(t => t.to.map(x => x.userId)));
  for (const t of p.teams) {
    if (!t.to.length || !t.games.length) { out.push({ teamId: t.teamId, sent: false, missed: 0, markIds: [] }); continue; }
    let got = 0;
    for (const person of t.to.filter(x => !paused.has(x.userId))) {
      try {
        const mail = renderCoachClosureEmail({
          kind: p.kind, club: p.org.name, sender: { name: p.actor.name ?? null, role: p.actor.role },
          recipient: { firstName: firstName(person.name), head: t.reach === 'head' }, team: t.teamName, games: t.games,
        });
        const r = await sendEmail(person.email, mail.subject, mail.html, {
          kind: 'place_closure_coach', orgId: p.org.id, replyTo: p.actor.email ?? null, fromName: mail.fromName, text: mail.text,
        });
        if (r.status === 'sent' || r.status === 'skipped') got++;
      } catch {
        // Logged by the team only, never an address.
        console.error('[place-closure] a coach email was refused by the transport (team', t.teamId, ')');
      }
    }
    out.push({ teamId: t.teamId, sent: got > 0, missed: t.to.length - got, markIds: got > 0 ? t.games.flatMap(g => g.markIds) : [] });
  }
  return out;
}
