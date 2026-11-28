/**
 * The results email a tournament sends its team contacts carries no FieldLogicHQ promotion (owner 2026-11-28, Public
 * tournament pages Ask 12, ask 9; /legal docs/agents/legal/CASL_TOURNAMENT_EMAIL_LOOK.md finding 2). Those addresses are
 * the organizer's, held by us only as its service provider: a pitch for FieldLogicHQ there is a promotional email with no
 * unsubscribe, against the Data Terms ("never use it to advertise") and the Privacy Policy. It carried two
 * ("Keep this team going… Explore the Coaches Portal", "Running your own tournament?"); both came out.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';

const email = readCode('lib/email.ts');
const start = email.indexOf('export function tournamentResultsFinalizedHtml');
const end = email.indexOf('\nexport ', start + 10);
const builder = email.slice(start, end);
const route = readCode('app/api/admin/tournaments/route.ts');

describe('the results-finalized email', () => {
  it('is found', () => {
    assert.ok(start > 0 && end > start, 'tournamentResultsFinalizedHtml moved: point this guard at it');
  });

  it('says nothing that sells FieldLogicHQ', () => {
    for (const words of [/pricing/i, /running your own/i, /helps organizers/i, /keep this team going/i, /stays free/i,
      /explore the coaches portal/i, /no commitment/i, /tools you'd want/i, /upgrade/i, /free trial/i, /sign up/i]) {
      assert.doesNotMatch(builder, words, `the results email reads ${words}`);
    }
  });

  it('takes no link to our pricing or the interest page', () => {
    assert.doesNotMatch(builder, /fieldLogicUrl|teamUrl/, 'a promotion link came back as a parameter');
    const send = route.slice(route.indexOf("key: 'tournament_results_finalized'") - 2000, route.indexOf("key: 'tournament_results_finalized'") + 800);
    assert.doesNotMatch(send, /\/pricing|\/coaches\/start/, 'the send builds a pricing or interest link again');
  });

  it('keeps its service links: the results, the schedule, the teams and the coach portal footer', () => {
    for (const link of ['p.resultsUrl', 'p.scheduleUrl', 'p.teamsUrl', 'coachPortalFooter(']) {
      assert.ok(builder.includes(link), `the results email lost ${link}`);
    }
  });
});
