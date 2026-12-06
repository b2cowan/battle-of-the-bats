import { NextResponse } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { withObservability } from '@/lib/observability';
import { lookAtFeeReturn, recordFeeReturnedByHand } from '@/lib/our-fee-return-by-hand-server';
import { feeReturnWords, FEE_HAND } from '@/lib/our-fee-record';
import { formatStoredDate } from '@/lib/timezone';

/**
 * Record a fee Stripe returned, by hand (Board Ready Stage 5 Part 4 Session 6). The ONE write on Our fee record: Super admin only
 * (`fee_record`), checked before anything is read, on both handlers.
 *   · GET  `?refund=<id>` — step one: reads Stripe and says what recording would write (or why not). Changes nothing.
 *   · POST `{ refundId, reason, expectCents }` — step two: reads again, refuses if Stripe's figure is not the one shown, then records it.
 * The answers carry the words and the figure, never a person's details.
 */
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

type Body = { refundId?: unknown; reason?: unknown; expectCents?: unknown };

export const GET = withObservability(async (req: Request) => {
  const auth = await requirePlatformPower('fee_record');
  if (auth.response) return auth.response;
  const look = await lookAtFeeReturn(new URL(req.url).searchParams.get('refund'));
  if (!look.ok) return NextResponse.json({ error: look.error }, { status: look.status });
  if (look.kind === 'ready') return NextResponse.json({ ok: true, kind: 'ready', cents: look.cents, sentence: FEE_HAND.sentence(look.cents, look.feeCents, look.cents > 0 && look.returnedAt ? formatStoredDate(look.returnedAt) : null) });
  const words = feeReturnWords(look.kind);
  return NextResponse.json({ ok: true, kind: look.kind, cents: null, title: words.title, sentence: words.sentence });
}, { route: '/api/platform-admin/online-payments/fees/record-return' });

export const POST = withObservability(async (req: Request) => {
  const auth = await requirePlatformPower('fee_record');
  if (auth.response) return auth.response;
  // `?? {}`: a body of literal null parses, and must still meet the refusal rather than a 500.
  const body = ((await req.json().catch(() => null)) ?? {}) as Body;
  const answer = await recordFeeReturnedByHand({ refundId: body.refundId, reason: body.reason, expectCents: body.expectCents, actorEmail: auth.user.email ?? '' });
  if (!answer.ok) return NextResponse.json({ error: answer.error }, { status: answer.status });
  const words = feeReturnWords(answer.kind, answer.cents);
  return NextResponse.json({ ok: true, kind: answer.kind, cents: answer.cents, title: words.title, sentence: words.sentence });
}, { route: '/api/platform-admin/online-payments/fees/record-return' });
