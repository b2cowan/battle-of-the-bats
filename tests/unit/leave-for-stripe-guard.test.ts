import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { filesUnder, readCodeOnly, readSource } from './_source-code';

/**
 * ⚖ STRIPE NEVER LOADS IN THE STORE APP'S OWN WEB VIEW (ruled 2026-12-12: the pay page opens in the phone's secure in-app
 * browser and returns on our main address; built One app, Android session 3, 2026-12-16). lib/leave-for-stripe.ts is the
 * one door: `location.assign` in a browser, the shell's Custom Tab in the app. A Stripe page in the app's web view would
 * get the app's whole bridge, no wallet and no address bar (plan §9, A1 test E).
 *
 * Every client line that moves the page by script (`location.assign(`, `location.href =`) is named here, file by file, as
 * ONE of:
 *   - STRIPE_DOORS: a door to a Stripe page, which must import leave-for-stripe and hand Stripe's address to it;
 *   - STORE_HIDDEN_STRIPE: a door to OUR OWN plans' Stripe pages, which the app never shows (plans are not sold in the app,
 *     Ask 11), with the regex that proves the hiding;
 *   - NOT_STRIPE: a move to one of our own pages, or a file, with the reason.
 * A new line fails until it is named: a new door to Stripe is a decision (leave-for-stripe, or prove it is never in the app).
 */

const STRIPE_DOORS = [
  'components/public/TeamPayContent.tsx',        // tournament team fee
  'components/public/LeaguePayBlock.tsx',        // house-league fee
  'components/public/ClubEventSignupForm.tsx',   // paid event sign-up (closing the tab lands on the family's own page)
  'components/public/YourCampSignup.tsx',        // a camp's deposits and fees (closing the tab lands on the same page)
  'components/public/SponsorDealContent.tsx',    // sponsorship, by card (two doors)
  'components/admin/kit/club/PayoutsCard.tsx',   // payouts: connect, continue, the Express dashboard
  'components/admin/kit/club/money/PayoutsList.tsx', // a failed payout, open in Stripe
  'components/admin/kit/club/DisputeBlock.tsx',  // answer a dispute in Stripe
];

/** Doors whose tab closing moves the page to the family's own sign-up page. */
const OWN_PAGE_BACK = /(?:ClubEventSignupForm|YourCampSignup)\.tsx$/;

/** Our own plans' Stripe pages: never shown in the app. [file, how many script moves, the proof the app never gets there]. */
const STORE_HIDDEN_STRIPE: [file: string, count: number, proof: RegExp, why: string][] = [
  ['app/(consumer)/account/plans/PlansClient.tsx', 1, /data-store-hidden=""[^>]*>\s*<button[^>]*onClick=\{\(\) => openStripe/, 'the plan card\'s Stripe and Stop buttons are hidden in the app (2026-12-14 "a fact, no link"; S3 Q4)'],
  ['components/billing/BillingBody.tsx', 1, /useInStoreApp\(\)/, 'Plan & billing shows only the plan fact in the app (A2)'],
  ['components/billing/PlanMoveDialog.tsx', 2, /PlanMoveDialog/, 'opened only from BillingBody\'s full body, which the app never renders (A2)'],
  ['components/billing/PlanPanelDrawer.tsx', 1, /PlanPanelDrawer/, 'PlanPanelHost refuses to open in the app (A2)'],
  ['app/team/TeamSignupClient.tsx', 1, /TeamSignupClient/, '/coaches/start is a STORE_HIDDEN_PATH: the proxy sends the app to its front door'],
];

/** Moves to our own pages or files. [file, count, why]. */
const NOT_STRIPE: [file: string, count: number, why: string][] = [
  ['app/(consumer)/auth/close-account/open/page.tsx', 1, 'our own close-account link'],
  ['app/(consumer)/auth/login/page.tsx', 1, 'the club set-up step after sign-in'],
  ['app/(consumer)/auth/reset-confirm/page.tsx', 1, 'our own reset link'],
  ['app/(consumer)/auth/signup-confirm/page.tsx', 1, 'our own confirm link'],
  ['app/(consumer)/auth/two-step/page.tsx', 4, 'sign-in and two-step pages'],
  ['app/(consumer)/documents/OpenOwnFile.tsx', 2, 'a signed file address (storage), not Stripe; a pre-opened tab or this one'],
  ['app/(consumer)/family/claim/[token]/ClaimClient.tsx', 2, 'the family home after a claim'],
  ['app/(consumer)/start/claim/[slug]/ClaimDoor.tsx', 1, 'our own next step'],
  ['app/[orgSlug]/admin/onboarding/page.tsx', 2, 'the plan step is plain words in the app (A2, `inApp`); the other is the admin home'],
  ['app/[orgSlug]/admin/tournaments/registrations/page.tsx', 2, 'our own export files'],
  ['app/[orgSlug]/coaches/link-org/page.tsx', 1, 'the coaches portal'],
  ['app/[orgSlug]/coaches/teams/[teamId]/page.tsx', 1, 'the season-end page'],
  ['app/[orgSlug]/coaches/teams/[teamId]/season-end/page.tsx', 2, 'the team page'],
  ['app/[orgSlug]/coaches/teams/[teamId]/settings/page.tsx', 1, 'the team page'],
  ['app/platform-admin/login/page.tsx', 1, 'two-step'],
  ['components/admin/kit/club/MembersKit.tsx', 1, 'Today, after an owner steps down and leaves the club (Club seats 3C)'],
  ['components/admin/kit/club/league/email/SeasonEmailsScreen.tsx', 1, 'registrations'],
  ['components/admin/kit/club/openSignedFile.ts', 2, 'a signed file address (storage); a pre-opened tab or this one'],
  ['components/admin/kit/club/people/PersonDocuments.tsx', 1, 'a signed file address (storage)'],
  ['components/coaches/CoachWallSignOut.tsx', 1, 'after sign-out'],
  ['components/consumer/AccountSignOutButton.tsx', 1, 'after sign-out'],
  ['components/legal/TermsAcceptScreen.tsx', 1, 'after declining the terms'],
  ['components/public/FollowAccountNudge.tsx', 1, 'our own next step'],
  ['components/public/RegisterContent.tsx', 1, 'the coaches portal'],
  ['components/shared/AccountMenu.tsx', 1, 'after sign-out'],
  ['lib/auth.ts', 1, 'two-step'],
  ['lib/leave-for-stripe.ts', 1, 'the door itself: a browser goes to Stripe here'],
];

const MOVE = /location\.assign\(|location\.href\s*=(?!=)/g;
const moves = (file: string) => (readCodeOnly(file).match(MOVE) ?? []).length;

describe('Stripe pages open through lib/leave-for-stripe.ts (One app, Android session 3)', () => {
  it('every Stripe door hands Stripe\'s address to leaveForStripe and moves the page itself only to our own pages', () => {
    for (const file of STRIPE_DOORS) {
      const code = readCodeOnly(file);
      assert.match(code, /from '@\/lib\/leave-for-stripe'/, `${file} must import lib/leave-for-stripe`);
      assert.match(code, /leaveForStripe\(/, `${file} must open Stripe with leaveForStripe`);
      // The event form's (and a camp's Your sign-up's) only script move is the family's own page after the tab closes (onBack).
      const allowed = OWN_PAGE_BACK.test(file) ? 1 : 0;
      assert.equal(moves(file), allowed, `${file} moves the page by script outside leaveForStripe`);
    }
  });

  it('the dashboard doors skip their pre-opened browser tab inside the app', () => {
    for (const file of ['components/admin/kit/club/PayoutsCard.tsx', 'components/admin/kit/club/money/PayoutsList.tsx', 'components/admin/kit/club/DisputeBlock.tsx']) {
      assert.match(readCodeOnly(file), /opensInSecureTab\(\)/, `${file} must not reserve a browser tab in the app`);
    }
  });

  it('our own plans\' Stripe pages stay out of the app', () => {
    for (const [file, count, proof, why] of STORE_HIDDEN_STRIPE) {
      assert.equal(moves(file), count, `${file}: the count of script moves changed (${why}); classify the new one`);
      assert.match(readSource(file), proof, `${file}: the proof that the app never reaches it is gone (${why})`);
    }
  });

  it('every other script move is named (a new one is a decision)', () => {
    const named = new Map<string, number>([
      ...STRIPE_DOORS.map(f => [f, OWN_PAGE_BACK.test(f) ? 1 : 0] as [string, number]),
      ...STORE_HIDDEN_STRIPE.map(([f, n]) => [f, n] as [string, number]),
      ...NOT_STRIPE.map(([f, n]) => [f, n] as [string, number]),
    ]);
    const unnamed: string[] = [];
    for (const dir of ['app', 'components', 'lib']) {
      for (const file of [...filesUnder(dir, '.tsx'), ...filesUnder(dir, '.ts')]) {
        if (file.startsWith('app/api/')) continue; // server routes do not move a page
        const n = moves(file);
        if (n === 0) continue;
        if (named.get(file) !== n) unnamed.push(`${file} (${n}, named ${named.get(file) ?? 0})`);
      }
    }
    assert.deepEqual(unnamed, [], 'a script page move is not named in leave-for-stripe-guard: is it a Stripe page?');
  });

  it('the event sign-up answer carries the family\'s own page for a closed tab', () => {
    assert.match(readCodeOnly('app/api/public/events/[orgSlug]/[eventSlug]/sign-up/route.ts'), /pay: placed\.url, back: placed\.back/);
    assert.match(readCodeOnly('lib/club-event-signup-server.ts'), /back: `\$\{eventSignupPath\(org\.slug, eventSlug, token\)\}\?left=1`/);
  });

  it('no client code names a Stripe page address of its own', () => {
    const hits: string[] = [];
    for (const dir of ['app', 'components']) {
      for (const file of [...filesUnder(dir, '.tsx'), ...filesUnder(dir, '.ts')]) {
        if (file.startsWith('app/api/') || file.startsWith('app/platform-admin/')) continue; // server; platform admin is a computer tool
        if (/['"`]https:\/\/(?:checkout|billing|connect)\.stripe\.com/.test(readCodeOnly(file))) hits.push(file);
      }
    }
    assert.deepEqual(hits, []);
  });
});
