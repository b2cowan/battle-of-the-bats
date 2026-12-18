import CoachesHomeRedirector from '@/components/coaches/CoachesHomeRedirector';

/**
 * The /coaches entry point is a REDIRECTOR (owner call, Batch 3 QA 2026-07-29 — replaces the old My Teams card grid): a coach
 * lands in a team, never on a landing page, by one rule (`coachLandingPath`): the LAST team they were in → their first active
 * team → their first closed team's Season's End. Team switching lives in the sidebar dropdown and the More sheet.
 *
 * ⚖ A RETURNING COACH NEVER REACHES THIS PAGE (Lighter page loads 4a, owner (a) 2026-12-18): when the browser remembers their
 * last team (a first-party cookie, the team id only), the request gate (`proxy.ts`) sends `/{org}/coaches` straight to it
 * before anything renders. A send-on from this page was measured first and saved nothing: the redirect waited for the whole
 * coaches layout, which then rendered again for the team. This page is the first visit (and a browser that forgot): the
 * browser fallback reads the browser's own memory, picks by the rule above and writes the cookie for next time.
 */
export default async function CoachesHome({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  return <CoachesHomeRedirector orgSlug={orgSlug} />;
}
