import 'server-only';
/**
 * A TEAM'S BILL FOR EVENT TICKETS — the coach's two presses (Board Ready Stage 5 Part 5 Session 3, part 2b; mig 629, 633).
 *
 * ⚖ We've sent it and Take it back are a club bill's (Club Tier Stage 3a, Ask 1), on the bill's one payment: the team says it
 * SENT the money (the day, how, a reference); nothing is written to any book until the club confirms it received. Only the team's
 * money people press it (ruling 54; owner 2026-12-11, call 2: not the head coach as such), and a mistaken press is taken back until
 * the club confirms (owner 2026-12-11, call 3). No notice to the club (ask 75): Coming due's Sent band shows it at once.
 *
 * The season the payment counts in is the database's (`club_event_team_bill_seasons`, mig 633), never written here. The caller
 * (the coach's route) has proved a live seat on the team with money WRITE access; every write re-asserts the bill's team and club.
 */
import { supabaseAdmin } from './supabase-admin';
import { readMoveInput } from './club-money-moves';
import { PAY_METHODS } from './club-event-paid-words';
import { MONEY_STATE_CHANGED } from './club-money-words';
import { refused, type Moved } from './club-money-route';
import { TEAM_BILL_WORDS as BW } from './club-event-team-bill-words';

const W = BW.coach.refused;
/** The methods a team's bill takes (CHECK club_event_payments_team_sent_shape): no card. */
const TEAM_SENT_METHODS = new Set<string>(PAY_METHODS);

type Who = { orgId: string; orgName: string; teamId: string; paymentId: string };

/** The database's answer (mig 633 section 8): done, or what the bill is now, as one coded refusal. */
function answered(p: Who, data: unknown): Moved<object> {
  const a = data as { ok: boolean; code?: string } | null;
  if (a?.ok) return { ok: true };
  switch (a?.code) {
    case 'received': return refused(409, { error: W.received(p.orgName), code: MONEY_STATE_CHANGED, state: 'received', fixedBy: 'club' });
    case 'sent': return refused(409, { error: W.sent, code: MONEY_STATE_CHANGED, state: 'sent', fixedBy: 'coach' });
    case 'unsent': return refused(409, { error: W.unsent, code: MONEY_STATE_CHANGED, state: 'unpaid', fixedBy: null });
    default: return refused(404, { error: W.gone, code: 'not_found' });
  }
}

/** We've sent it: written once, on a bill still owed and not yet said sent. */
export async function coachSendTeamBill(p: Who & { userId: string; userName: string | null; on: unknown; method: unknown; reference: unknown }): Promise<Moved<object>> {
  const input = readMoveInput(p); if (!input.ok) return input;
  // A team's bill keeps a method only from its four (the CHECK), and the reference to 60 characters (the CHECK).
  if (input.method && !TEAM_SENT_METHODS.has(input.method)) return refused(400, { error: W.card, code: 'bad_method' });
  if (input.reference && input.reference.length > 60) return refused(400, { error: 'Keep the reference to 60 characters.', code: 'bad_reference' });
  const { data, error } = await supabaseAdmin.rpc('club_event_team_bill_sent', {
    p_org: p.orgId, p_payment: p.paymentId, p_team: p.teamId, p_on: input.on, p_method: input.method,
    p_reference: input.reference, p_by: p.userId, p_by_name: p.userName,
  });
  if (error) throw error;
  return answered(p, data);
}

/** Take it back: the team's own "sent", before the club confirms (a received bill is the club's to undo). */
export async function coachTakeBackTeamBill(p: Who): Promise<Moved<object>> {
  const { data, error } = await supabaseAdmin.rpc('club_event_team_bill_take_back', { p_org: p.orgId, p_payment: p.paymentId, p_team: p.teamId });
  if (error) throw error;
  return answered(p, data);
}
