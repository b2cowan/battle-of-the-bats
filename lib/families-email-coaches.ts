import 'server-only';
import { inParallel } from './supabase-paging';
import { loadHeadCoaches } from './club-team-board';
import { emailHtml } from './club-schedule-send';
import type { EmailBlock, EmailWords } from './club-schedule-words';
import { sendEmail } from './email';
import { pausedAmong } from './notice-email-choice';
import { normalizeGuardianEmail } from './guardian-email';
import { FAMILY_EMAIL_WORDS as W, SEASON_EMAIL_WORDS as SW } from './families-words';
import { supabaseAdmin } from './supabase-admin';
import { INBOX_COPY } from './club-group-email-words';

/**
 * EMAIL FAMILIES' COPY TO THE HEAD COACHES (Club Tier Stage 7c; owner 2026-10-22, Put to the owner 5). ⚠ COLLEAGUE MAIL,
 * a file of its own on purpose: the family send (lib/families-email.ts) is a GUARDED sender in the family-email manifest
 * and may never call the raw transport, and this copy must never wear the family envelope (no family footer, no
 * unsubscribe — a coach copied is not a family on a list). It goes the way the club already reaches coaches (Ask the
 * coaches, the scheduler's send): house mail, replies to the sender, a few at a time.
 *
 *   · each head coach ONCE, however many of the audience's teams they coach;
 *   · never the sender;
 *   · never a head coach who is also a guardian the send reaches — they get the family copy only.
 */

export interface CopiedCoach { userId: string; name: string | null; email: string }

/** The head coaches a copy goes to, for the teams the audience names. `familyAddresses`: every address the family send
 *  reaches (a coach who is one of them is a parent first). */
export async function headCoachesToCopy(orgId: string, teamIds: readonly string[], senderId: string, familyAddresses: ReadonlySet<string>): Promise<CopiedCoach[]> {
  if (teamIds.length === 0) return [];
  const heads = await loadHeadCoaches(orgId, teamIds);
  const byEmail = new Map<string, CopiedCoach>();
  for (const teamId of teamIds) {
    for (const p of heads.get(teamId)?.people ?? []) {
      const email = normalizeGuardianEmail(p.email);
      if (!email ||p.userId === senderId || familyAddresses.has(email) || byEmail.has(email)) continue;
      byEmail.set(email, { userId: p.userId, name: p.name, email });
    }
  }
  return [...byEmail.values()].sort((a, b) => a.email.localeCompare(b.email));
}

/**
 * A house-league team's coaches (Club Tier Stage 9d-1, 9d1·9: "Copy the team's coaches", offered on a team audience,
 * unticked): the picked teams' coaches with an address, each ONCE, never removed, never the sender, never a parent the
 * send reaches. Never counted as a family.
 */
export async function leagueCoachesToCopy(orgId: string, seasonId: string, teamIds: readonly string[], senderId: string, familyAddresses: ReadonlySet<string>): Promise<CopiedCoach[]> {
  if (teamIds.length === 0) return [];
  const { data, error } = await supabaseAdmin.from('league_team_coaches')
    .select('email, name, first_name, last_name, user_id')
    .eq('org_id', orgId).eq('season_id', seasonId).in('team_id', [...teamIds]).is('removed_at', null);
  if (error) throw error;
  const byEmail = new Map<string, CopiedCoach>();
  for (const c of data ?? []) {
    const email = normalizeGuardianEmail(c.email);
    if (!email || (c.user_id && c.user_id === senderId) || familyAddresses.has(email) || byEmail.has(email)) continue;
    const name = [c.first_name, c.last_name].filter(Boolean).join(' ') || c.name || null;
    byEmail.set(email, { userId: c.user_id ?? '', name, email });
  }
  return [...byEmail.values()].sort((a, b) => a.email.localeCompare(b.email));
}

/**
 * THE SAME COACHES, FOR THEIR TEAM'S GAME AND PRACTICE CHANGES (owner 2026-12-25): news they can read on their team page, so one
 * who paused notifications isn't emailed, and the club is told how many weren't reached. ⚠ The send's alone: the Changes to send
 * window's "teams' coaches get a copy" asks `leagueCoachesToCopy`, because a team dropping out of it before anything is sent would
 * show that its coach paused. An email a person writes to families copies every coach too.
 */
export async function leagueCoachesToTell(...who: Parameters<typeof leagueCoachesToCopy>): Promise<{ coaches: CopiedCoach[]; held: CopiedCoach[] }> {
  const all = await leagueCoachesToCopy(...who);
  const paused = await pausedAmong(all.map(c => c.userId));
  return { coaches: all.filter(c => !paused.has(c.userId)), held: all.filter(c => paused.has(c.userId)) };
}

/**
 * THE CLUB-INBOX COPY of a family email (Club Communications R4, 2026-11-17; legal addendum finding 7): one message to the
 * club's own public contact, built like the head coaches' copy — colleague mail, NEVER the family envelope (no unsubscribe,
 * no family names, no addresses, no link). Not a family, not counted; the caller records only the outcome.
 */
export async function sendClubInboxCopy(orgId: string, to: string, o: { orgName: string; audience: string; families: number; subject: string; body: string; replyName: string }, replyTo: string | null): Promise<'sent' | 'failed'> {
  const words: EmailWords = {
    subject: W.coachSubject(o.subject),
    greeting: 'Hi,',
    paragraphs: [INBOX_COPY.familyLead(o.orgName, o.families, o.audience), `${W.subject}: ${o.subject}`, ...o.body.split(/\n{2,}/).map(p => p.trim()).filter(Boolean)],
    lists: [],
    link: null,
    outro: W.coachOutro(o.replyName),
  };
  try {
    const r = await sendEmail(to, words.subject, emailHtml(words), { kind: 'club_inbox_copy', orgId, replyTo });
    return r.status === 'sent' || r.status === 'skipped' ? 'sent' : 'failed';
  } catch {
    console.error('[families-email-coaches] the club-inbox copy was refused by the transport');
    return 'failed';
  }
}

/** The copy's words. `league`: a house-league team's coach (9d-1), not a rep team's head coach. `blocks`: a schedule change's
 *  items, in place of a written body. */
export function coachCopyWords(o: { orgName: string; audience: string; families: number; subject: string; body: string; sender: string; coachName: string | null; league?: boolean; blocks?: EmailBlock[] }): EmailWords {
  return {
    subject: W.coachSubject(o.subject),
    greeting: W.coachGreeting(o.coachName?.split(' ')[0] ?? null),
    paragraphs: [o.league ? SW.coachLead(o.orgName, o.audience, o.families) : W.coachLead(o.orgName, o.audience, o.families), `${W.subject}: ${o.subject}`, ...o.body.split(/\n{2,}/).map(p => p.trim()).filter(Boolean)],
    ...(o.blocks ? { blocks: o.blocks } : {}),
    lists: [],
    link: null,
    outro: W.coachOutro(o.sender),
  };
}

/** Send the copies. Returns how many went. A transport that throws is one copy that didn't go, never an escaped error:
 *  the family send has already gone, and its log row must still be completed. */
export async function sendCoachCopies(orgId: string, coaches: readonly CopiedCoach[], words: (coach: CopiedCoach) => EmailWords, replyTo: string | null): Promise<number> {
  const results = await inParallel(coaches, 5, async c => {
    const w = words(c);
    try { return await sendEmail(c.email, w.subject, emailHtml(w), { kind: 'family_email_coach_copy', orgId, replyTo }); }
    catch (e) { console.error('[families-email] a head coach copy threw:', e); return { status: 'provider_error' as const }; }
  });
  return results.filter(r => r.status === 'sent' || r.status === 'skipped').length;
}
