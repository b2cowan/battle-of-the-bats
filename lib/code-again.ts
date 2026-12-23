/**
 * "TYPE YOUR CODE AGAIN" — the one window's codes and words (Board Ready · two-step sign-in, Part 2; owner rulings
 * 2026-11-11, plan BOARD_READY_PLAN.md §5 Stage 0a "Part 2"). Client-safe: the server's refusals, the shared window
 * (components/shared/CodeAgainWindow.tsx), the product-wide listener (components/shared/CodeAgainProvider.tsx) and the
 * tests read this one copy.
 *
 * ⚖ The rule (ask 4): six actions ask for a code when this session last proved one more than 15 minutes ago — payout or
 * bank details (every button that hands out a Stripe link where the bank account can change), adding an owner or admin
 * (and staff's two member-power doors), resetting someone's two-step (Part 3's door), turning your own off, new backup
 * codes, and setting up a new phone (tab 5's note). A person with two-step off is never asked for the app's code: there is
 * none to type. Since Club seats Stage 3C, three of those steps (making an Admin, making a co-owner, and the new Step down as
 * owner) ask such a person for a code we email instead (`TWO_STEP_EMAIL_CODE`, below); every other action is unchanged.
 * Recording a payment never asks.
 *
 * ⚖ One window for both asks (call 4): the 15-minute actions (`two_step_fresh_code`) and the 30-day re-ask on a page that
 * was already open (`two_step_code`, from the shared sign-in check). The press is sent again once, after the code.
 * A refusal to SET IT UP (`two_step_set_up`) cannot be answered in a window; the listener shows a notice with the link.
 */

/** A route's refusal when the session's last code is older than 15 minutes. */
export const TWO_STEP_FRESH_CODE = 'two_step_fresh_code';
/** The shared sign-in check's refusals (lib/two-step-gate.ts TWO_STEP_REFUSAL), repeated here client-safe. */
export const TWO_STEP_CODE_REFUSAL = 'two_step_code';
export const TWO_STEP_SET_UP_REFUSAL = 'two_step_set_up';

/**
 * ⚖ AN EMAILED CODE FOR ANYONE WITHOUT TWO-STEP (Club seats Stage 3, ruling 5, owner 2026-12-21): the three steps that
 * hand out a club's power — making an Admin (by role change or by invitation), making a co-owner, stepping down as owner —
 * email a 6-digit code to a person with no authenticator and ask for it in this same window. With two-step on they ask for
 * the app's code exactly as before. Server half: lib/step-code-server.ts.
 */
export const TWO_STEP_EMAIL_CODE = 'two_step_email_code';

/** The refusals the window answers in place. */
export const CODE_AGAIN_REFUSALS: readonly string[] = [TWO_STEP_FRESH_CODE, TWO_STEP_CODE_REFUSAL, TWO_STEP_EMAIL_CODE];

/** Where the window checks a code (or a backup code) for everyone but staff's "sign in again". */
export const CODE_AGAIN_ROUTE = '/api/auth/two-step/code-again';

/** Where the window's "Email a new code" asks for another emailed code. */
export const STEP_CODE_SEND_ROUTE = '/api/auth/two-step/email-code';

/** The three steps an emailed code confirms (ruling 5). A code works for one of them, for one person and one target. */
export type StepCodeStep = 'make_admin' | 'make_co_owner' | 'step_down';

/** The emailed code's refusal body (a 401 the window opens on). `challenge` is null when no code could be sent. */
export type StepCodeRefusalBody = {
  error: string;
  code: typeof TWO_STEP_EMAIL_CODE;
  challenge: string | null;
  /** The sign-in address, masked: "m•••••@example.com". */
  to: string | null;
  /** Why no code went, when `challenge` is null. */
  unsent?: 'too_many_sends' | 'not_sent';
  /** Development only, a reserved test address only (no inbox exists): the code, so a walk can be done. */
  devCode?: string;
};

/** Why the window's code was not accepted (the check route's `code`). */
export type CodeAgainRefusal = 'wrong_code' | 'wrong_backup_code' | 'no_authenticator' | 'too_many_tries' | 'not_checked' | 'code_expired';

/** What the window takes: the app's six digits, a backup code, an emailed code with its challenge, or (staff on dev with no
 *  authenticator only) the password. */
export type CodeAgainProof = { code: string } | { backupCode: string } | { password: string } | { emailCode: string; challenge: string };

/** "morgan@example.com" → "m•••••@example.com" (the window's line; the first letter and the domain only). */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at < 1) return '•••••';
  return `${email[0]}•••••${email.slice(at)}`;
}

/** The words, drafts for Part 4's copy pass. One home. */
export const CODE_AGAIN_WORDS = {
  freshTitle: 'Type your code to continue',
  freshLead: 'For your security, this needs a fresh code from your authenticator app. You last typed one more than 15 minutes ago.',
  reaskTitle: 'Type your code to keep going',
  reaskLead: 'It’s been 30 days since you last typed a code on this device. Type the one your authenticator app shows now.',
  confirm: 'Continue',
  checking: 'Checking…',
  codeLabel: 'Code',
  codePlaceholder: '6-digit code',
  backupLabel: 'Backup code',
  backupPlaceholder: 'XXXX-XXXX',
  useBackup: 'Use a backup code',
  useApp: 'Use my authenticator app',
  backupLead: 'Type one of the codes you saved when you set up two-step sign-in. It works once.',
  wrongCode: 'That code didn’t work. The codes change every 30 seconds. Type the one showing now.',
  wrongBackup: 'That backup code didn’t work. Each code works once.',
  noAuthenticator: 'Your old phone was removed while you set up a new one. Use a backup code, then finish the set-up.',
  tooManyTries: 'Too many tries. Wait 15 minutes, then try again.',
  notChecked: 'We couldn’t check that just now. Try again in a moment.',
  backupLeft: (left: number) => `That backup code won’t work again. You have ${left} left.`,
  setUpNotice: 'Set up two-step sign-in to continue.',
  setUpLink: 'Set it up',
  // The emailed code (Club seats Stage 3, ruling 5; the drawing's one new line, tab "Stepping down").
  emailLead: (to: string) => `You don’t use two-step sign-in, so we emailed a 6-digit code to ${to}. It works for 10 minutes.`,
  emailAgain: 'Email a new code',
  emailSending: 'Sending…',
  emailSent: (to: string) => `We emailed a new code to ${to}. Only the newest code works.`,
  emailWrong: 'That code didn’t work. Type the 6 digits from our newest email.',
  emailExpired: 'That code has expired. Email a new code.',
  emailTooManySends: 'We’ve sent several codes already. Wait 15 minutes, then try again.',
  emailNotSent: 'We couldn’t email a code just now. Try again in a moment.',
  emailReplaced: 'This code was already used or replaced. Close this window and try the step again.',
  emailDevCode: (code: string) => `This is a test address with no inbox, so on this development server the code is ${code}.`,
} as const;
