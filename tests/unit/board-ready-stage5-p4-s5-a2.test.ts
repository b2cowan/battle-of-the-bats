/**
 * Board Ready Stage 5 Part 4 Session 5, section A2 (mig 597): three items from the 4B Session 1 review's "left open" list, fixed
 * before paid events open (owner yes 2026-12-04). The database half, with the figures, is tests/sql/club-event-a2-review-fixture.sql.
 *   #1 a lost dispute after a part refund takes back only what the books still hold (the event arm of the shared reversal);
 *   #6/#7 a yes for everyone meets the "nothing left to refund" and "a refund is still on its way" guards.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { readSource } from './_source-code';

const MIG = readSource('supabase/migrations/597_a_lost_dispute_after_a_part_refund.sql');
const M584 = readSource('supabase/migrations/584_money_goes_back_on_a_club_event.sql');

const fnBody = (sql: string, head: string, grant: string) => {
  const s = sql.indexOf(head);
  assert.ok(s >= 0, `${head} is in the migration`);
  const e = sql.indexOf(grant, s);
  assert.ok(e > s, 'its grant follows it');
  return sql.slice(s, e);
};

describe('a lost dispute after a part refund (#1)', () => {
  const rev = fnBody(MIG, 'CREATE OR REPLACE FUNCTION public.online_payment_reverse(',
    'GRANT EXECUTE ON FUNCTION public.online_payment_reverse(uuid, text, text, text) TO service_role;');
  const old = fnBody(M584, 'CREATE OR REPLACE FUNCTION public.online_payment_reverse(',
    'GRANT EXECUTE ON FUNCTION public.online_payment_reverse(uuid, text, text, text) TO service_role;');

  it('the event arm takes the posted lines of the payment’s refunds off what it takes back, tickets and fee and tax alike', () => {
    assert.match(rev, /SELECT v_in - coalesce\(sum\(e\.amount\), 0\) INTO v_in FROM club_event_refunds r\s+JOIN accounting_entries e ON e\.id IN \(r\.tickets_entry_id, r\.fee_entry_id\)/);
    assert.match(rev, /SELECT v_tax - coalesce\(sum\(e\.amount\), 0\) INTO v_tax FROM club_event_refunds r\s+JOIN accounting_entries e ON e\.id = r\.tax_entry_id/);
    assert.match(rev, /v_in := greatest\(v_in, 0\); v_tax := greatest\(v_tax, 0\);/);
  });

  it('every other arm (league, sponsorship, tournament team) is 584’s body unchanged: shared payment code live today', () => {
    const strip = (s: string) => s.replace(/\r/g, '');
    const added = strip(rev).split('\n').filter((l) => !strip(old).split('\n').includes(l));
    // only the ▶ 597 block is new; nothing else in the function moved
    assert.ok(added.length > 0 && added.length <= 10, `only the event arm's block is new (${added.length} lines)`);
    assert.ok(added.every((l) => /597|v_in|v_tax|JOIN accounting_entries|WHERE r\.payment_id|share back|never that share/.test(l)),
      `an unexpected line changed:\n${added.join('\n')}`);
  });

  it('no later migration re-creates the reversal over it', () => {
    const later = readdirSync('supabase/migrations').filter((f) => /^\d{3}_/.test(f) && f >= '598');
    for (const f of later) assert.doesNotMatch(readSource(`supabase/migrations/${f}`), /FUNCTION public\.online_payment_reverse\(/i, f);
  });
});

describe('a yes for everyone meets both guards (#6, #7)', () => {
  const ans = fnBody(MIG, 'create or replace function public.club_event_withdraw_answer(',
    'grant execute on function public.club_event_withdraw_answer(uuid, uuid, boolean, boolean, uuid, text, integer) to service_role;');

  it('the "nothing left to refund" (ES050) and "a refund on its way" (ES049) guards stand before the everyone branch', () => {
    const es050 = ans.indexOf("errcode = 'ES050'");
    const es049 = ans.indexOf("errcode = 'ES049'");
    const everyone = ans.indexOf('if v_q.everyone then');
    assert.ok(es050 > 0 && es049 > 0 && everyone > 0);
    assert.ok(es050 < everyone && es049 < everyone, 'both guards come first');
    assert.equal(ans.split("errcode = 'ES050'").length - 1, 1, 'once');
    assert.equal(ans.split("errcode = 'ES049'").length - 1, 1, 'once');
  });

  it('a no still closes a request whose money is gone (the guards sit after the no)', () => {
    assert.ok(ans.indexOf('if not p_yes then') < ans.indexOf("errcode = 'ES050'"));
  });
});
