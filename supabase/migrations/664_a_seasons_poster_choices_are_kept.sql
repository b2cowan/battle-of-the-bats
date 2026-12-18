-- 664_a_seasons_poster_choices_are_kept.sql
--
-- Club Website Enhancements, poster choices (session 9E; owner rulings 2026-12-18, asks 3, 5 and 6, and the club's own line).
-- A house league season's "Poster and picture" window lets the club admin tick which of the season page's facts go on the
-- fence poster and type one line of its own. The ticks and the line are kept with the season, so the next visit opens as the
-- admin left it (ask 5). /dba 2026-12-18: a column on the season, not a row of its own (one season, one writer, one reader,
-- never searched across seasons; the table's draft_state and the organization's birthday_cutoffs are the same shape).
--
-- poster_choices  jsonb, nullable. Keys (every one optional; a missing key reads as the ruled default, so NULL = defaults and
--                 every season made before this migration opens with them):
--                   price, dates, divisions, early_bird, sponsors   boolean, default true
--                   description                                       boolean, default false
--                   own_line                                          text, at most 90 characters, default ''
-- The CHECK guards the shape and the 90-character cap ONLY. It never reads what the club wrote: the club's own line is printed
-- as typed and is never checked, filtered or refused (owner 2026-12-18). The route validates the booleans.
--
-- No grant change: anon and authenticated hold no SELECT on league_seasons (mig 311's revoke; mig 020's "public can read
-- non-draft seasons" policy is still defined, so that revoke is what keeps own_line private); the service role reads and writes it.

alter table public.league_seasons
  add column if not exists poster_choices jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'league_seasons_poster_choices_valid') then
    alter table public.league_seasons
      add constraint league_seasons_poster_choices_valid check (
        poster_choices is null or (
          jsonb_typeof(poster_choices) = 'object'
          and coalesce(char_length(poster_choices->>'own_line'), 0) <= 90
        )
      );
  end if;
end $$;

comment on column public.league_seasons.poster_choices is
  'The club''s poster choices for this season''s share-kit poster (mig 664): which page facts print and the club''s own line. Missing key = the ruled default.';
