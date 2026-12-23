import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { getSessionTwoStep } from '@/lib/api-auth';
import { resendEmailedCode } from '@/lib/step-code-server';
import { CODE_AGAIN_WORDS as W } from '@/lib/code-again';

/**
 * POST { challenge } — the code window's "Email a new code" (Club seats Stage 3, ruling 5). The challenge is sealed by the
 * server, so the new code is for exactly the same person, session, club, step and target; the old code stops working.
 * Answers { challenge, to } for the window to hold, or a refusal it shows in place.
 */
export const POST = withObservability(async (req: Request) => {
  const state = await getSessionTwoStep();
  if (!state?.passed) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  const body = await req.json().catch(() => ({})) as { challenge?: unknown };
  const answer = await resendEmailedCode(state, body.challenge);
  if (answer.ok) return NextResponse.json(answer);
  return NextResponse.json(
    { error: answer.unsent === 'too_many_sends' ? W.emailTooManySends : answer.unsent === 'replaced' ? W.emailReplaced : W.emailNotSent, code: answer.unsent },
    { status: answer.unsent === 'too_many_sends' ? 429 : answer.unsent === 'replaced' ? 409 : 503 },
  );
}, { route: '/api/auth/two-step/email-code' });
