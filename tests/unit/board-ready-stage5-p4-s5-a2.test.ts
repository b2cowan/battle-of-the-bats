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
    // Take the two marked 597 changes OUT of the new body and put 584's text back: what is left must be 584's body, line for line,
    // so a line removed, moved or edited anywhere else fails (an earlier check looked only at lines that were added).
    const NL = String.fromCharCode(10);
    const floor = 'v_in := greatest(v_in, 0); v_tax := greatest(v_tax, 0);' + NL;
    const subtract = rev.indexOf('      -- ▶ 597 (review 2026-12-02, fix #1)');
    const subtractEnd = rev.indexOf(floor) + floor.length;
    assert.ok(subtract > 0 && subtractEnd > subtract, 'the event arm’s block is there');
    const feeStart = rev.indexOf("    IF v_op.flow = 'event' THEN -- ▶ 597");
    const endIf = '    END IF;' + NL;
    const feeEnd = rev.indexOf(endIf, rev.indexOf('    ELSE' + NL, feeStart)) + endIf.length;
    assert.ok(feeStart > subtractEnd && feeEnd > feeStart, 'the fee block’s event branch is there');
    const oldFee = old.slice(old.indexOf('    SELECT v_op.fee_amount - coalesce(sum(r.fee_refunded), 0) INTO v_fee_left'),
      old.indexOf('    IF v_fee_left > 0 THEN'));
    assert.ok(oldFee.length > 0, '584’s fee lines are found');
    assert.equal(rev.slice(0, subtract) + rev.slice(subtractEnd, feeStart) + oldFee + rev.slice(feeEnd), old);
  });

  it('the fee block counts an event’s own refunds, not the league’s empty refunds table', () => {
    assert.match(rev, /IF v_op\.flow = 'event' THEN -- ▶ 597[^\n]*\n\s+SELECT v_op\.fee_amount - coalesce\(sum\(r\.fee_back_cents\), 0\) \/ 100\.0 INTO v_fee_left\s+FROM club_event_refunds r\s+WHERE r\.payment_id = v_op\.club_event_payment_id AND r\.status = 'succeeded' AND r\.reason <> 'late_payment';/);
  });

  // 634 (Online payments Stage 1) re-creates it from 597's body and only adds: a lost dispute voids an event refund not sent.
  it('no later migration re-creates the reversal over it, but 634 and 668 (a camp is paid), which keep this fee block', () => {
    const later = readdirSync('supabase/migrations').filter((f) => /^\d{3}_/.test(f) && f >= '598' && !f.startsWith('634_') && !f.startsWith('668_'));
    for (const f of later) assert.doesNotMatch(readSource(`supabase/migrations/${f}`), /FUNCTION\s+(public\.)?online_payment_reverse\s*\(/i, f);
    for (const f of ['634_a_lost_dispute_voids_an_event_refund_not_sent.sql', '668_a_camp_is_paid.sql']) assert.match(readSource(`supabase/migrations/${f}`),
      /IF v_op\.flow = 'event' THEN -- ▶ 597[^\n]*\n\s+SELECT v_op\.fee_amount - coalesce\(sum\(r\.fee_back_cents\), 0\) \/ 100\.0 INTO v_fee_left\s+FROM club_event_refunds r\s+WHERE r\.payment_id = v_op\.club_event_payment_id AND r\.status = 'succeeded' AND r\.reason <> 'late_p/, f);
  });
});

describe('a refund that lands after the payment was taken back books no lines (#1b)', () => {
  const DONE_END = 'revoke all on function public.club_event_refund_done(uuid, date, text)';
  const done = fnBody(MIG, 'create or replace function public.club_event_refund_done(', DONE_END);
  const was = fnBody(readSource('supabase/migrations/592_a_paid_event_moves_through_one_door.sql'),
    'create or replace function public.club_event_refund_done(', DONE_END);

  it('skips the lines only when the payment is taken back and not received again', () => {
    assert.match(done, /if v_m\.reversed_at is not null and v_m\.received_again_at is null then\s+select null::uuid as tickets_entry, null::uuid as fee_entry, null::uuid as tax_entry, null::uuid as cost_entry into v_l;\s+else\s+select \* into v_l from club_event_refund_lines\(/);
  });

  it('is 592’s body otherwise: the credit note, the status and the receipt are as before', () => {
    const NL = String.fromCharCode(10);
    const a = done.indexOf('  -- ▶ 597 (review 2026-12-05)');
    const endIf = '  end if;' + NL;
    const b = done.indexOf(endIf, a) + endIf.length;
    assert.ok(a > 0 && b > a, 'the 597 block is there');
    const original = was.slice(was.indexOf('  select * into v_l from club_event_refund_lines('), was.indexOf('  update club_event_refunds set status'));
    assert.equal(done.slice(0, a) + original + done.slice(b), was);
  });

  /** A later migration that re-creates the function on purpose, and must carry the 597 skip forward. 647 (Online payments
   *  Stage 4 Session C) moved the refund's day to the record and stamps a closed-year line's sent day. */
  const SUCCESSORS = new Set(['647_a_hand_refund_in_a_closed_year_and_a_tournament_hand_refund.sql']);

  it('no later migration re-creates it over this one, except a named successor that keeps the skip', () => {
    for (const f of readdirSync('supabase/migrations').filter((x) => /^\d{3}_/.test(x) && x >= '598')) {
      const src = readSource(`supabase/migrations/${f}`);
      if (!SUCCESSORS.has(f)) { assert.doesNotMatch(src, /FUNCTION\s+(public\.)?club_event_refund_done\s*\(/i, f); continue; }
      const body = fnBody(src, 'create or replace function public.club_event_refund_done(', DONE_END);
      assert.match(body, /if v_m\.reversed_at is not null and v_m\.received_again_at is null then\s+select null::uuid as tickets_entry, null::uuid as fee_entry, null::uuid as tax_entry, null::uuid as cost_entry into v_l;\s+else\s+select \* into v_l from club_event_refund_lines\(/, f);
    }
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
