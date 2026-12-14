import 'server-only';
import { NextResponse } from 'next/server';
import { resolveClubMoney } from './club-money-route';
import { onlinePaymentsOn, ONLINE_PAYMENTS_OFF_ERROR } from './online-payments-switch';
import { clubHasPayouts } from './online-payouts';
import type { AuthContextWithRole } from './api-auth';

/**
 * THE PAYMENTS VIEW'S GATE (Online payments Stage 4 Session B, B1): the tab's own — everyone who opens Accounting
 * (`canOpenModule(module_accounting)`, read only), in a club that has connected payouts at some time, while online payments
 * are offered at all. A cancelled club is refused by the billing rail (`getAuthContextWithRole`). Every route of the view asks
 * this, never its own list; nothing behind it writes.
 */
export async function resolveOnlinePayments(req: Request): Promise<{ error: Response } | { ctx: AuthContextWithRole }> {
  const gate = await resolveClubMoney(req, { scope: 'books', write: false });
  if ('error' in gate) return gate;
  if (!onlinePaymentsOn()) return { error: NextResponse.json({ error: ONLINE_PAYMENTS_OFF_ERROR }, { status: 404 }) };
  if (!(await clubHasPayouts(gate.ctx.org.id))) return { error: NextResponse.json({ error: 'No online payments.' }, { status: 404 }) };
  return gate;
}
