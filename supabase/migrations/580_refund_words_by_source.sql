-- 580_refund_words_by_source.sql
--
-- Refund wording per source (owner ruling 2026-11-30; plan docs/projects/active/BOARD_READY_PLAN.md "Refund wording per
-- source"; build prompt BOARD_READY_REFUND_WORDING_BUILD_PROMPT.md; /legal docs/agents/legal/REFUND_WORDING_BY_SOURCE_REVIEW.md).
-- The club keeps its one refund policy and may write different words for tournaments, house league, sponsorships and club
-- events; each online payment keeps the words its payer was shown, so the receipt and a card dispute quote those, never
-- today's policy (lib/refund-words.ts is the one rule for which words apply).
--
-- ⚠ ORDER on production: BEFORE the release that carries this code, after 578. Safe with older code running: the new
-- column is nullable, the house-league open's new argument has a default (the call live code makes today still resolves),
-- and an older caller of the seven-argument sign-up sends no words and is not compared.
--
--   club_refund_source_words           NEW: a club's optional words per source (a blank is no row). Never satisfies the
--                                      pause rule: the club policy stays required (org_payment_accounts / club_refund_policies).
--   online_payments.refund_policy      NEW, nullable: the words the payer was shown, written when the page opens.
--   online_payments_guard()            ▶ 580: refund_policy joins the frozen columns (530's body otherwise).
--   online_payment_league_open(...)    ▶ 580: a new last argument p_refund_policy DEFAULT NULL (498's body otherwise; the
--                                      old signature dropped).
--   club_event_payments.refund_fixed_line  NEW, nullable: the cancel-or-move line the family read with the words (/legal M4).
--   club_event_signup_place(7 args)    ▶ 580: resolves the events words, refuses a press that read different ones (ES015),
--                                      keeps the fixed line (578's body otherwise; same signature).
--
-- Re-runnable. Functions and the guard are invisible to check:migrations (MANUAL_PROD_STEPS.json).

begin;
set local lock_timeout = '15s';

-- ─── 1 · A source's own words ───────────────────────────────────────────────────────────────────────────────────────

create table if not exists public.club_refund_source_words (
  org_id      uuid not null references public.organizations(id) on delete cascade,
  source      text not null check (source in ('tournament', 'league', 'sponsorship', 'event')),
  words       text not null check (char_length(btrim(words)) between 1 and 300),
  updated_by  uuid references auth.users(id) on delete set null,
  updated_at  timestamptz not null default now(),
  primary key (org_id, source)
);
alter table public.club_refund_source_words enable row level security;
revoke all on public.club_refund_source_words from anon, authenticated;
grant select, insert, update, delete on public.club_refund_source_words to service_role;
comment on table public.club_refund_source_words is
  'A club''s own refund words for one source of payment (mig 580): tournament, league, sponsorship or event. No row = that source uses the club''s one refund policy (club_refund_policies). Written only by the owner (Settings › Refund policy). Used only while the Settings card can show the source (plan or add-on, and open) and the club has a policy (lib/refund-words.ts); otherwise kept, not used.';

-- ─── 2 · The words each online payment keeps ────────────────────────────────────────────────────────────────────────

alter table public.online_payments add column if not exists refund_policy text;
alter table public.online_payments drop constraint if exists online_payments_refund_policy_len;
alter table public.online_payments add constraint online_payments_refund_policy_len
  check (refund_policy is null or char_length(btrim(refund_policy)) between 1 and 300);
comment on column public.online_payments.refund_policy is
  'The refund words the payer was shown on the pay page before paying (mig 580): the source''s own words, else the club policy. Written when the payment page opens and frozen by online_payments_guard; the receipt email and "Copy the facts" quote it, never today''s policy. NULL on a payment opened before mig 580 or by older code: nothing is quoted, never backfilled.';

CREATE OR REPLACE FUNCTION public.online_payments_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
BEGIN
  IF coalesce(current_setting('flhq.online_payment_write', true), 'off') = 'on' THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'open' OR NEW.paid_at IS NOT NULL OR NEW.landed_at IS NOT NULL OR NEW.receipt_no IS NOT NULL
       OR NEW.stripe_payment_intent_id IS NOT NULL OR NEW.processing_cost_entry_id IS NOT NULL
       OR NEW.bank_last4 IS NOT NULL OR NEW.clearing_at IS NOT NULL OR NEW.returned_at IS NOT NULL
       OR NEW.return_reason IS NOT NULL OR NEW.return_detail IS NOT NULL OR NEW.reversed_at IS NOT NULL
       OR NEW.stripe_dispute_id IS NOT NULL OR NEW.over_amount IS NOT NULL OR NEW.over_whole IS NOT NULL
       OR NEW.stripe_fee_amount IS NOT NULL OR NEW.stripe_extra_entry_id IS NOT NULL
       OR NEW.dispute_fee_entry_id IS NOT NULL OR NEW.reversal_fee_entry_id IS NOT NULL THEN
      RAISE EXCEPTION 'An online payment starts open; Stripe''s answer records the rest.';
    END IF;
    IF (NEW.flow = 'tournament_team' AND (NEW.team_id IS NULL OR NEW.tournament_id IS NULL))
       OR (NEW.flow = 'league_signup' AND NEW.season_id IS NULL)
       OR (NEW.flow = 'sponsorship' AND NEW.sponsor_deal_id IS NULL) THEN             -- ▶ 530
      RAISE EXCEPTION 'An online payment opens on what it pays for.';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.base_amount IS DISTINCT FROM OLD.base_amount OR NEW.fee_amount IS DISTINCT FROM OLD.fee_amount
     OR NEW.application_fee_amount IS DISTINCT FROM OLD.application_fee_amount
     OR NEW.stripe_fee_amount IS DISTINCT FROM OLD.stripe_fee_amount
     OR NEW.stripe_extra_entry_id IS DISTINCT FROM OLD.stripe_extra_entry_id
     OR NEW.dispute_fee_entry_id IS DISTINCT FROM OLD.dispute_fee_entry_id
     OR NEW.reversal_fee_entry_id IS DISTINCT FROM OLD.reversal_fee_entry_id
     OR NEW.total_amount IS DISTINCT FROM OLD.total_amount OR NEW.fee_payer IS DISTINCT FROM OLD.fee_payer
     OR NEW.fee_pct IS DISTINCT FROM OLD.fee_pct OR NEW.fee_flat IS DISTINCT FROM OLD.fee_flat
     OR NEW.org_id IS DISTINCT FROM OLD.org_id OR NEW.stripe_account_id IS DISTINCT FROM OLD.stripe_account_id
     OR NEW.flow IS DISTINCT FROM OLD.flow OR NEW.scope IS DISTINCT FROM OLD.scope OR NEW.livemode IS DISTINCT FROM OLD.livemode
     OR NEW.rail IS DISTINCT FROM OLD.rail
     OR NEW.stripe_checkout_session_id IS DISTINCT FROM OLD.stripe_checkout_session_id
     OR NEW.stripe_payment_intent_id IS DISTINCT FROM OLD.stripe_payment_intent_id
     OR NEW.stripe_charge_id IS DISTINCT FROM OLD.stripe_charge_id OR NEW.receipt_no IS DISTINCT FROM OLD.receipt_no
     OR NEW.landed_at IS DISTINCT FROM OLD.landed_at OR NEW.paid_at IS DISTINCT FROM OLD.paid_at
     OR NEW.paid_on IS DISTINCT FROM OLD.paid_on OR NEW.processing_cost_entry_id IS DISTINCT FROM OLD.processing_cost_entry_id
     OR NEW.signup_key IS DISTINCT FROM OLD.signup_key
     OR NEW.bank_last4 IS DISTINCT FROM OLD.bank_last4 OR NEW.clearing_at IS DISTINCT FROM OLD.clearing_at
     OR NEW.returned_at IS DISTINCT FROM OLD.returned_at OR NEW.return_reason IS DISTINCT FROM OLD.return_reason
     OR NEW.return_detail IS DISTINCT FROM OLD.return_detail OR NEW.reversed_at IS DISTINCT FROM OLD.reversed_at
     OR NEW.stripe_dispute_id IS DISTINCT FROM OLD.stripe_dispute_id
     OR NEW.over_amount IS DISTINCT FROM OLD.over_amount OR NEW.over_whole IS DISTINCT FROM OLD.over_whole
     OR NEW.refund_policy IS DISTINCT FROM OLD.refund_policy                                        -- ▶ 580
     OR NEW.sponsor_fee_tax IS DISTINCT FROM OLD.sponsor_fee_tax                                    -- ▶ 530
     OR NEW.sponsor_invoice IS DISTINCT FROM OLD.sponsor_invoice                                    -- ▶ 530
     OR (NEW.sponsor_deal_id IS DISTINCT FROM OLD.sponsor_deal_id AND NEW.sponsor_deal_id IS NOT NULL) -- ▶ 530
     OR (NEW.team_id IS DISTINCT FROM OLD.team_id AND NEW.team_id IS NOT NULL)
     OR (NEW.tournament_id IS DISTINCT FROM OLD.tournament_id AND NEW.tournament_id IS NOT NULL)
     OR (NEW.season_id IS DISTINCT FROM OLD.season_id AND NEW.season_id IS NOT NULL)
     OR (NEW.status IS DISTINCT FROM OLD.status AND NOT (OLD.status = 'open' AND NEW.status = 'expired')) THEN
    RAISE EXCEPTION 'An online payment changes only through its landing or its refund.';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.online_payments_guard() FROM PUBLIC, anon, authenticated;

-- ─── 3 · The house-league open keeps them too ───────────────────────────────────────────────────────────────────────

DROP FUNCTION IF EXISTS public.online_payment_league_open(uuid, uuid, text, uuid, text, text, text, numeric, numeric, text, numeric, numeric, boolean, text, jsonb, text);
CREATE OR REPLACE FUNCTION public.online_payment_league_open(
  p_id uuid, p_org uuid, p_stripe_account text, p_season uuid, p_signup_key text, p_description text, p_payer_email text,
  p_fee_amount numeric, p_application_fee numeric, p_fee_payer text, p_fee_pct numeric, p_fee_flat numeric,
  p_livemode boolean, p_session text, p_items jsonb, p_rail text DEFAULT 'card',
  p_refund_policy text DEFAULT NULL -- ▶ 580
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_base numeric(12,2); v_shares numeric(12,2); v_count integer; v_known integer; v_fee numeric(12,2) := round(p_fee_amount, 2);
  v_app numeric(12,2) := round(p_application_fee, 2); -- ▶ 498
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'A house-league payment covers at least one child';
  END IF;
  IF v_app IS NULL OR v_app <= 0 OR v_app > v_fee THEN -- ▶ 498
    RAISE EXCEPTION 'The application fee must be above zero and no more than the fee';
  END IF;
  SELECT count(*), sum(round((i ->> 'amount')::numeric, 2)), sum(round(coalesce((i ->> 'feeShare')::numeric, 0), 2))
    INTO v_count, v_base, v_shares FROM jsonb_array_elements(p_items) i;
  IF v_shares IS DISTINCT FROM v_fee THEN RAISE EXCEPTION 'The children''s fee shares must add up to the fee'; END IF;
  SELECT count(*) INTO v_known FROM jsonb_array_elements(p_items) i
    JOIN league_registrations r ON r.id = (i ->> 'registrationId')::uuid AND r.org_id = p_org AND r.season_id = p_season;
  IF v_known <> v_count THEN RAISE EXCEPTION 'Every child must be a registration of this season'; END IF;
  -- A family never opens a payment for a child who can't take it (accepted, and no more than is still owing). The pay
  -- route re-reads the same before Stripe is asked; this is the backstop, and the landing still refuses a late change.
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_items) i
               JOIN league_registrations r ON r.id = (i ->> 'registrationId')::uuid
               JOIN league_seasons s ON s.id = r.season_id
              WHERE r.status <> 'active'
                 OR round((i ->> 'amount')::numeric, 2) > coalesce(r.fee_amount, s.registration_fee, 0) - league_reg_received(r.id)) THEN
    RAISE EXCEPTION 'A child in this payment no longer owes it';
  END IF;
  -- A child is in at most ONE open or clearing payment, whatever sign-up key opened it — two payable pages for one child,
  -- or a page while a bank debit clears, would let a family pay twice (▶ 382: §0j 6).
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_items) i
               JOIN online_payment_items oi ON oi.registration_id = (i ->> 'registrationId')::uuid
               JOIN online_payments p ON p.id = oi.online_payment_id AND p.status IN ('open', 'clearing')) THEN
    RAISE EXCEPTION 'A payment for a child in this sign-up is already open';
  END IF;

  INSERT INTO online_payments(id, org_id, stripe_account_id, flow, season_id, signup_key, scope, description, payer_email,
    base_amount, fee_amount, application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, livemode,
    stripe_checkout_session_id, rail, refund_policy)
  VALUES (p_id, p_org, p_stripe_account, 'league_signup', p_season, p_signup_key, 'full', left(p_description, 500),
    nullif(btrim(coalesce(p_payer_email, '')), ''), v_base, v_fee, v_app,
    CASE WHEN p_fee_payer = 'family' THEN v_base + v_fee ELSE v_base END, p_fee_payer, p_fee_pct, p_fee_flat,
    coalesce(p_livemode, false), p_session, coalesce(p_rail, 'card'), nullif(btrim(p_refund_policy), '')); -- ▶ 580

  PERFORM set_config('flhq.online_payment_write', 'on', true);
  INSERT INTO online_payment_items(online_payment_id, org_id, registration_id, description, amount, fee_share)
  SELECT p_id, p_org, (i ->> 'registrationId')::uuid, left(i ->> 'description', 300), round((i ->> 'amount')::numeric, 2),
         round(coalesce((i ->> 'feeShare')::numeric, 0), 2)
    FROM jsonb_array_elements(p_items) i
   -- Each insert takes the registration's key-share lock through its FK; id order, as the landing locks them.
   ORDER BY (i ->> 'registrationId')::uuid;
  PERFORM set_config('flhq.online_payment_write', 'off', true);
  RETURN p_id;
END $$;
REVOKE ALL ON FUNCTION public.online_payment_league_open(uuid, uuid, text, uuid, text, text, text, numeric, numeric, text, numeric, numeric, boolean, text, jsonb, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.online_payment_league_open(uuid, uuid, text, uuid, text, text, text, numeric, numeric, text, numeric, numeric, boolean, text, jsonb, text, text) TO service_role;

-- ─── 4 · A paid event sign-up ───────────────────────────────────────────────────────────────────────────────────────

alter table public.club_event_payments add column if not exists refund_fixed_line text;
alter table public.club_event_payments drop constraint if exists club_event_payments_refund_fixed_line_len;
alter table public.club_event_payments add constraint club_event_payments_refund_fixed_line_len
  check (refund_fixed_line is null or char_length(btrim(refund_fixed_line)) between 1 and 400);
comment on column public.club_event_payments.refund_fixed_line is
  'The fixed cancel-or-move line the family read under the refund words ("If {club} cancels or moves this event, it refunds what you paid.", mig 580, /legal M4): kept with refund_policy so the two are quoted together. NULL on a sign-up held before mig 580 or by older code.';

-- p_paid gains useEventWords (may Club events have their own words: the plan and the paid switch, which only the code
-- knows), expectPolicy (the words the family read on the check step; ES015 when they differ, checked inside the lock) and
-- fixedLine (kept on the record).
create or replace function public.club_event_signup_place(
  p_org uuid, p_event uuid, p_ref text, p_contact jsonb, p_people jsonb, p_answers jsonb, p_paid jsonb
)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_event public.club_events%rowtype;
  v_form uuid; v_sub uuid; v_signup uuid;
  v_want int := jsonb_array_length(coalesce(p_people, '[]'::jsonb));
  v_left int;
  v_p jsonb; v_a jsonb; v_q record; v_pos int := 0; v_person uuid;
  v_ids uuid[] := '{}';
  v_email text := lower(btrim(p_contact->>'email'));
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_adults int; v_children int; v_ua int; v_uc int; v_total int := 0;
  v_reg boolean := false; v_from date; v_number text; v_class text; v_bp int; v_tax_name text; v_tax int := 0;
  v_policy text; v_seller text; v_own text;
begin
  select * into v_event from club_events e where e.id = p_event and e.org_id = p_org for update;
  if not found or not v_event.signups_on or v_event.shown_to <> 'everyone' or v_event.cancelled_at is not null
     or now() >= club_event_signups_close_at(v_event)
     or (v_event.price_kind <> 'free' and p_paid is null) then
    raise exception using errcode = 'ES001', message = 'club_event_signups_closed';
  end if;
  if v_want < 1 or v_want > 50 then
    raise exception 'club_event_signup_place: 1 to 50 people';
  end if;
  if v_event.signup_spots is not null then
    v_left := v_event.signup_spots - club_event_people_coming(p_event);
    if v_want > v_left then
      raise exception using errcode = 'ES002', message = 'club_event_full', detail = greatest(v_left, 0)::text;
    end if;
  end if;

  -- The price, before anything is written: a priced event that isn't ready refuses (ES013), never falls back to free.
  if v_event.price_kind <> 'free' then
    select count(*) filter (where not (x->>'child')::boolean), count(*) filter (where (x->>'child')::boolean)
      into v_adults, v_children from jsonb_array_elements(p_people) x;
    v_ua := case when v_event.price_kind = 'one' then v_event.price_cents else v_event.price_adult_cents end;
    v_uc := case when v_event.price_kind = 'one' then v_event.price_cents else v_event.price_child_cents end;
    v_total := v_adults * v_ua + v_children * v_uc;
  end if;
  if v_total > 0 then
    select r.policy into v_policy from club_refund_policies r where r.org_id = p_org;
    -- ▶ 580: the events' own words replace the club policy while the code says Club events can have them (useEventWords:
    -- the plan and the paid switch, which only the code knows). Never without a club policy.
    if v_policy is not null and coalesce((p_paid->>'useEventWords')::boolean, false) then
      select w.words into v_own from club_refund_source_words w where w.org_id = p_org and w.source = 'event';
      v_policy := coalesce(v_own, v_policy);
    end if;
    select s.gst_hst_registered, s.gst_hst_registered_from, s.gst_hst_number into v_reg, v_from, v_number
      from club_sponsorship_settings s where s.org_id = p_org;
    v_reg := coalesce(v_reg, false) and v_from is not null and v_from <= v_today;
    v_class := case when not v_reg then 'none' when v_event.tax_class = 'taxable' then 'taxable' else 'exempt' end;
    if v_class = 'taxable' then
      v_bp := nullif(p_paid->>'taxRateBp', '')::int;
      v_tax_name := p_paid->>'taxName';
      if v_bp is null or v_bp < 1 or coalesce(v_tax_name, '') not in ('GST', 'HST') then
        raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'tax';
      end if;
      v_tax := club_event_tax_inside(v_total, v_bp);
    end if;
    if v_policy is null then raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'policy'; end if;
    if nullif(btrim(v_event.how_to_pay), '') is null then
      raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'how_to_pay';
    end if;
    select o.name into v_seller from organizations o where o.id = p_org;
  end if;
  if p_paid ? 'expectTotal' and (nullif(p_paid->>'expectTotal', '')::int is distinct from v_total
                                 or coalesce(nullif(p_paid->>'expectTax', '')::int, 0) <> v_tax) then
    raise exception using errcode = 'ES014', message = 'club_event_price_changed';
  end if;
  -- ▶ 580: the words the family read must be the words that apply now (older code sends none and is not compared).
  if v_total > 0 and p_paid ? 'expectPolicy'
     and btrim(coalesce(p_paid->>'expectPolicy', ''), E' \t\r\n') is distinct from btrim(v_policy, E' \t\r\n') then
    raise exception using errcode = 'ES015', message = 'club_event_refund_words_changed';
  end if;

  v_form := club_form_for_event(p_org, p_event);
  insert into club_form_submissions (org_id, form_id, ref, guardian_email)
  values (p_org, v_form, p_ref, v_email)
  returning id into v_sub;

  insert into club_event_signups (org_id, event_id, submission_id, ref, contact_name, contact_email)
  values (p_org, p_event, v_sub, p_ref, btrim(p_contact->>'name'), v_email)
  returning id into v_signup;

  for v_p in select x from jsonb_array_elements(p_people) x loop
    v_pos := v_pos + 1;
    insert into club_event_signup_people (org_id, event_id, signup_id, first_name, last_name, is_child, position)
    values (p_org, p_event, v_signup, btrim(v_p->>'firstName'), btrim(v_p->>'lastName'), (v_p->>'child')::boolean, v_pos)
    returning id into v_person;
    v_ids := v_ids || v_person;
  end loop;

  for v_a in select x from jsonb_array_elements(coalesce(p_answers, '[]'::jsonb)) x loop
    select q.id, q.asked into v_q from club_form_questions q
     where q.id = (v_a->>'questionId')::uuid and q.form_id = v_form and q.archived_at is null;
    if not found then raise exception using errcode = 'CF001', message = 'club_form_question_gone'; end if;
    v_person := case when v_q.asked = 'per_subject' then v_ids[(v_a->>'person')::int] end;
    if v_q.asked = 'per_subject' and v_person is null then
      raise exception 'club_event_signup_place: a For each person answer names no person';
    end if;
    insert into club_form_answers (org_id, form_id, question_id, submission_id, subject_table, subject_id,
                                   value_text, value_choice_ids, value_bool, value_date)
    select p_org, v_form, v_q.id, v_sub,
           case when v_person is null then null else 'club_event_signup_people' end, v_person,
           v.value_text, v.value_choice_ids, v.value_bool, v.value_date
      from club_form_answer_value(v_a) v;
  end loop;

  if v_total > 0 then
    insert into club_event_payments (org_id, event_id, signup_id, event_name, event_starts_on, ref, contact_name, contact_email,
      price_kind, adult_count, child_count, adult_cents, child_cents, total_cents,
      tax_class, tax_name, tax_rate_bp, tax_cents, tax_number, seller_name, refund_policy, refund_fixed_line, how_to_pay, held_until)
    values (p_org, p_event, v_signup, v_event.name, v_event.starts_on, p_ref, btrim(p_contact->>'name'), v_email,
      v_event.price_kind, v_adults, v_children, v_ua, v_uc, v_total,
      v_class, v_tax_name, v_bp, v_tax, case when v_class = 'none' then null else v_number end, v_seller, v_policy,
      nullif(left(btrim(coalesce(p_paid->>'fixedLine', '')), 400), ''),
      btrim(v_event.how_to_pay),
      -- Held to the end of the sign-up day plus the club's days, or the end of Sign up by if sooner (ruling 7).
      least(((v_today + v_event.hold_days + 1)::timestamp at time zone 'America/Toronto'), club_event_signups_close_at(v_event)));
  end if;

  return v_signup;
end $$;
revoke all on function public.club_event_signup_place(uuid, uuid, text, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.club_event_signup_place(uuid, uuid, text, jsonb, jsonb, jsonb, jsonb) to service_role;

commit;
