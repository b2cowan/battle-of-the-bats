import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * Board Ready Stage 5 Part 5, Session 3 part 2b (mig 633): the database rules a team's bill for event tickets keeps on the
 * team's side. Source holds, the way 628 and 629 are held: a later edit that drops one fails here, not on a club's books.
 */

const sql = readFileSync('supabase/migrations/633_a_team_bill_belongs_to_a_season.sql', 'utf8')
  .replace(/--[^\n]*/g, ''); // comments say what the code does; the assertions read only the code

/** The body of one function as the migration creates it. */
function fn(name: string): string {
  const start = sql.indexOf(`create or replace function public.${name}(`);
  assert.ok(start >= 0, `${name} is created`);
  const end = sql.indexOf('end $$;', start);
  return sql.slice(start, end);
}

describe('mig 633 · a team bill on the team\'s side', () => {
  it('the season follows the money: the trigger fires on the send and the state, and nothing else', () => {
    assert.match(sql, /create trigger club_event_team_bill_seasons before insert or update of team_sent_at, state\s+on public\.club_event_payments/);
    assert.match(sql, /create trigger club_event_team_bills_wait_for_a_season after insert or update of status/);
  });

  it('How is optional on We\'ve sent it, and never a card', () => {
    assert.match(sql, /and \(team_sent_method is null or team_sent_method in \('etransfer', 'cash', 'cheque', 'other'\)\)/);
  });

  // Part 4 (mig 641) replaced club_event_paid_cancel: a cancel now ends a team's bill (tests/unit/board-ready-stage5-p5-move-cancel.test.ts).
  // This holds 633's own text, the way 628 and 629 are held; the take-off refusal still stands.
  it('as 633 wrote them: a club refund, take-off or cancel refuses a team\'s bill (ES068)', () => {
    assert.match(fn('club_event_refund_take_off'), /if v_m\.team_name is not null then raise exception using errcode = 'ES068'/);
    assert.match(fn('club_event_paid_cancel'), /m\.event_id = p_event and m\.team_name is not null\) then\s+raise exception using errcode = 'ES068'/);
  });

  it('We\'ve sent it, Take it back and File it re-assert the club AND the team, under the row\'s lock', () => {
    for (const name of ['club_event_team_bill_sent', 'club_event_team_bill_take_back', 'club_event_team_bill_file']) {
      assert.match(fn(name), /m\.id = p_payment and m\.org_id = p_org and m\.rep_team_id = p_team and m\.team_name is not null/, name);
      assert.match(fn(name), /for update;/, name);
    }
    assert.match(fn('club_event_team_bill_file'), /m\.team_program_year_id = p_season and m\.state in \('held', 'paid'\)/);
    assert.match(fn('club_event_team_bill_take_back'), /if v_m\.state = 'paid' then return jsonb_build_object\('ok', false, 'code', 'received'\)/);
  });

  it('the season lock comes before the rows, wherever a team bill is written (no deadlock with a season starting)', () => {
    const received = fn('club_event_payment_received');
    assert.ok(received.indexOf('pg_advisory_xact_lock_shared') >= 0 && received.indexOf('pg_advisory_xact_lock_shared') < received.indexOf('from club_events e where e.id = v_m.event_id for update'));
    const sent = fn('club_event_team_bill_sent');
    assert.ok(sent.indexOf('pg_advisory_xact_lock_shared') < sent.indexOf('for update'));
  });

  it('a received bill\'s team line takes the bill\'s budget word (ask 70)', () => {
    assert.match(fn('club_event_payment_received'), /v_m\.team_budget_category_id, v_m\.team_budget_item_id/);
  });

  it('every new function is the service role\'s only', () => {
    for (const sig of [
      'club_event_team_bill_file(uuid, uuid, uuid, uuid, uuid, uuid)',
      'club_event_team_bill_sent(uuid, uuid, uuid, date, text, text, uuid, text)',
      'club_event_team_bill_take_back(uuid, uuid, uuid)',
    ]) {
      assert.ok(sql.includes(`revoke all on function public.${sig} from public, anon, authenticated;`), sig);
      assert.ok(sql.includes(`grant execute on function public.${sig} to service_role;`), sig);
    }
  });
});
