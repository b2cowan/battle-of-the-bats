// A finished tournament never says something is still coming (owner 2026-12-21): each page's empty state, and its running
// wording beside it. The dates that make a tournament finished are public-teams.test.ts's.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { billingTestLoader as componentLoader } from './_billing-test-loader.ts';
import type PublicRules from '../../components/public/PublicRules.tsx';
import type NewsContent from '../../components/public/NewsContent.tsx';
import type PublicChampionsPage from '../../components/public/PublicChampionsPage.tsx';
import type PublicStandings from '../../components/public/PublicStandings.tsx';
import type PublicPlayoffs from '../../components/public/PublicPlayoffs.tsx';
import type PublicTeams from '../../components/public/PublicTeams.tsx';

const load = componentLoader({
  '@/lib/org-links': { orgLinks: async () => (path: string) => `/club${path}` },
  'next/navigation': { useRouter: () => ({ refresh() {}, push() {} }), usePathname: () => '/club/cup', useParams: () => ({ orgSlug: 'club' }) },
});
const body = <T,>(name: string) => (load(`components/public/${name}.tsx`) as { default: T }).default;
const html = (node: ReactNode) => renderToStaticMarkup(node);
const PROMISE = /\byet\b|will appear|coming soon|Check back|when (the organizer|it is ready)|are published|is published/i;

/** An empty tournament: one published division, nothing in it. */
const data = (status: 'active' | 'completed') => ({
  organization: { id: 'o', name: 'Club', slug: 'club' }, tournament: { id: 't', slug: 'cup', name: 'Cup', status },
  pageEnabled: true, divisions: [{ id: 'd', name: 'U11', scheduleVisibility: 'published', pools: [] }],
  games: [], teams: [], venues: [], resources: [], rules: [], registrationFields: [], standingsByDivision: {},
});

const pages: [string, RegExp, (finished: boolean) => Promise<string>][] = [
  ['Standings', /No standings to show/, async finished => html(createElement(body<typeof PublicStandings>('PublicStandings'),
    { orgSlug: 'club', tournamentSlug: 'cup', initialData: data(finished ? 'completed' : 'active') as never, isPreview: true }))],
  ['Playoffs', /No playoff bracket to show/, async finished => html(createElement(body<typeof PublicPlayoffs>('PublicPlayoffs'),
    { orgSlug: 'club', tournamentSlug: 'cup', initialData: data(finished ? 'completed' : 'active') as never, initialNow: '2026-12-21T12:00:00Z' }))],
  ['Teams', /No teams to show/, async finished => html(createElement(body<typeof PublicTeams>('PublicTeams'),
    { orgSlug: 'club', tournamentSlug: 'cup', initialData: data(finished ? 'completed' : 'active') as never }))],
  ['Rules', /No rules to show/, async finished => html(await body<typeof PublicRules>('PublicRules')(
    { orgSlug: 'club', tournamentSlug: 'cup', pageEnabled: true, rules: [], resources: [], divisions: [], prefName: null,
      contactEmail: null, finished }))],
  ['News', /No announcements to show/, async finished => html(await body<typeof NewsContent>('NewsContent')(
    { orgSlug: 'club', tournamentSlug: 'cup', pageEnabled: true, announcements: [], divisions: [], prefName: null,
      contactEmail: null, finished }))],
  ['Champions', /No champions to show/, async finished => html(createElement(body<typeof PublicChampionsPage>('PublicChampionsPage'),
    { standingsHidden: false, cards: [], homeHref: '/club/cup', finished }))],
];

describe('an empty page of a finished tournament promises nothing', () => {
  for (const [page, title, render] of pages) {
    it(page, async () => {
      const done = await render(true);
      assert.match(done, title);
      assert.match(done, /This tournament is finished\./);
      assert.doesNotMatch(done, PROMISE);
      const running = await render(false);
      assert.doesNotMatch(running, /This tournament is finished|to show/);
    });
  }
});

describe('sign-up and follow offers on a finished tournament', () => {
  const { getRegistrationState } = load('lib/registration-state.ts') as typeof import('../../lib/registration-state.ts');

  it('never calls a past tournament underway on the Register page', () => {
    const over = getRegistrationState({ status: 'active', startDate: '2020-06-01', endDate: '2020-06-02' }, [], []);
    assert.equal(over.cta, null);
    assert.match(over.detail, /This tournament is finished\./);
    const running = getRegistrationState({ status: 'active', startDate: '2020-06-01', endDate: '2999-06-02' }, [], []);
    assert.match(running.detail, /underway/);
  });

  it('does not offer an account for alerts once the event is over', () => {
    const layout = readFileSync('app/[orgSlug]/[tournamentSlug]/layout.tsx', 'utf8');
    assert.match(layout, /\{!effectivelyFinished && <PublicAppOnly><FollowAccountNudge/);
  });
});
