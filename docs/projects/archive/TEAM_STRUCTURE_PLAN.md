# Team Structure — Plan

> **Status:** on the board (`team-structure`); this header never restates it.
> **Created:** 2026-11-24 · **Branch:** dev · **PM brief:** [TEAM_STRUCTURE_PM_BRIEF.md](TEAM_STRUCTURE_PM_BRIEF.md)
> **Trigger:** the Milton Bats demo, 2026-11-24. They have two levels (Rep and Select). Each level has an age group
> from U11 to U19, and each age group has two teams (Purple, the older birth year; White, the younger). A VP of Rep and
> a VP of Select each run one level. Other clubs have more than two levels.

## 1. Goal

A club can describe its rep teams the way it actually runs them: its levels, the age groups inside each level, and
the teams inside each age group. It can also name the person who runs each level. That person gets the tools for
their level's teams and nothing club-wide. Every screen that lists teams then reads that one structure: the admin
board, the money filters, schedules, emails, tryouts and the public site. Today those screens show one heading
followed by a long stacked list.

This is a standalone project, not a stage of Club Website Enhancements. The public site is the last thing to read the
structure, so it is drawn last. The website project's Teams section waits on this project's end state (§6 Stage 4)
and does not invent its own.

## 2. What exists today (verified in code 2026-11-24)

**The structure is one flat layer.**
- `rep_team_groups` (`id, org_id, name, display_order`) has no parent and no kind, so groups cannot nest.
  `rep_teams.group_id` is nullable, so a team is in zero or one group. Names are unique per club; a group holding
  teams cannot be deleted (`DATA_DICTIONARY.md` ~2909-2929, ~2875).
- `rep_teams.division` is free text ("U13 Tier 1", Milton "U13"), linked to nothing (`DATA_DICTIONARY.md` ~2867).
  Tournament own-team entry matches a rep team to a tournament division **on this text**
  (`lib/club-own-teams-entry.ts`).
- Birth years are per season: `rep_program_years.born_from_year/born_to_year`.
- Purple/White (the "side") exists only in the team name. There is no gender, tier or level column.
- Milton's seed carries the level in both places: as the group (`repGroups: ['Rep','Select']`) and in the name
  ("Milton Bats U13 Rep Purple"), so a name standing alone is unique.

**Screens read it as heading, then list.**
- Public: `lib/club-site-home.ts` `clubTeamBands()` builds one band per group, sorted by name, with "Other teams"
  last. The Teams page, the club home Teams section and the Tryouts page all use it.
- Admin: `lib/club-board-view.ts` `boardBands()` ("Rep · 10 teams", "Ungrouped" last), a group filter, and the Team
  groups panel on Rep Teams.
- Also read the group: the Accounting Teams filter, the budget report's group column, the dome bill's fair shares,
  the Families book and the club schedule's team order. Permits, club schedules, team books and the budget band,
  tournament own-team entry, assistant invites, dues reminders and document templates honour the group *limit* (§2
  below). The coach portal's team switcher does not use groups.
- Communications has no "email a rep group" audience. A house league division audience exists and is the precedent.

**People who run a level: half built.**
- `org_member_rep_group_scopes (member_id, group_id)` limits a member to some groups, many-to-many. No rows means
  unrestricted. Owner, admin and treasurer are never limited. Limits are set in Manage member, owner or admin only,
  and audited.
- ⚠ **A limited member can only read.** `lib/club-team-route.ts:39` refuses every rep-team write unless the role is
  owner or admin, and those roles cannot be limited. So Milton's VP of Select either sees and edits the whole club,
  or sees only Select and changes nothing.
- A limited member is refused Families and Sponsorships, and gets no club group email.
- There is no VP, convenor or director role. `organization_members.title` is a free-text label.

**Precedent: house league** has `league_seasons → league_divisions` (name, capacity, birth years, price, publish
state) `→ league_teams.division_id`, and group email can target a division.

## 3. Rulings and promises that bound this

- **The club team limit counts every team the same, whatever the club calls it** (BD 2026-11-19, `BUSINESS_DECISIONS.md`
  ~315, ~325). A level is a label; it never changes what a team counts as.
- **A member limited to some teams never has Families** (`docs/agents/legal/IN_CLUB_VISIBILITY_PROMISES.md`;
  `lib/families-access.ts`). Giving a level lead their level's families changes a promise, so it goes to `/legal`
  before it is drawn as a yes.
- **Coach books stay the team's** (owner 2026-11-06): the club sees one cash figure. A level lead is club-side, so they
  see what the club sees, never more.
- **The Coaches Portal is not in scope.** A coach's team switcher, season rules and closed-season page are unchanged.
- **One spelling.** Whatever word a club's levels are shown under goes through `check:spelling`, and the product's
  own chrome uses one word for it (§7 O1).
- **No release timing** in this plan: stages are ordered by dependency and rework risk.

## 4. PM Brief

See [TEAM_STRUCTURE_PM_BRIEF.md](TEAM_STRUCTURE_PM_BRIEF.md). In short: clubs set up levels and age groups once;
every team list then reads as a tidy grid in place of a stacked list; a VP of each level runs their own teams without
being handed the whole club.

## 5. Plans and gates

Rep teams belong to the Club plans (`module_rep_teams`, `lib/plan-config.ts`); the canonical list is
`docs/agents/strategy/PLAN_PRICING_FACTS.md`. This project **adds no new gate**. Levels and level leads come with Rep
Teams. If anyone proposes selling level leads separately, that is a `/strategy` entry, not a stage here.

## 6. Stage ladder (PROPOSED 2026-11-24, not accepted)

Every stage after Stage 0 is one deep dive at a time: its own drawing from real captures → `/ux` and `/design` before
hand-off → the owner's asks ruled → a build prompt → the build → `/simplify` and `/review`, plus `/legal` where §6
says → `/docs` → one walk.

- [x] **Stage 0 — The walk, the census and the end state, in one publish.** Nothing built. **Ruled 2026-12-03: all 21
  asks A (§7).**
  *(Drawn 2026-12-03:
  [TEAM_STRUCTURE_STAGE0_DRAWINGS.html](TEAM_STRUCTURE_STAGE0_DRAWINGS.html), https://claude.ai/artifact/NdkBpSVh8uTAQabfaGmv8c.
  Source and build: `.probe/team-structure/` (src.html, extra.css, build.cjs, gen2.cjs). `/design`, `/ux` and `/legal`
  run and applied before hand-off. What the sheet changes in this plan, pending the rulings: the age group is READ
  from the season's birth years, not stored (ask b; AD-1 revised); every team list is one row per team with the age
  group said once, not teams side by side (ask c, `/design`); four new asks: migration (r), spanning birth years (s),
  rollover and the name (t), order inside an age group (u). `/legal` agreed with j, k, l and n on conditions written
  into the drawing's tab 6: level email goes as the club through the family envelope, families = guardians of this
  season's rostered players only, the lead's audience derived from their own limit server-side, tryout access never
  opens registration answers or family files, every lead edit audited; a new `/legal` pass on Stage 2's build prompt.)*
  - Walk today's rep-team surfaces for the dressed Milton club on a phone and a computer: the admin Rep Teams board and
    groups panel, Manage member's group limit, Accounting's Teams filter, the budget report, the dome bill, Families,
    the club schedule, permits, Communications' audiences, and the public Teams, home and Tryouts pages.
  - Census from code, not from §2 (§2 is a lead): every reader of `rep_team_groups`, `group_id`, `division` and the
    group limit, with what each one does with it.
  - Draw the end state of every one of those surfaces once, phone first: one club with two levels (Milton), and one
    with four levels and a boys/girls split (to test O3).
  - Bring the model decision (O2) and the owner calls in §7, each with a recommendation.
  - Milton's answers on how the two VPs split the work go into the drawing's feedback slot (board: owner step).
- [x] **Stage 1 — The structure itself.** Build prompt: [TEAM_STRUCTURE_STAGE1_BUILD_PROMPT.md](TEAM_STRUCTURE_STAGE1_BUILD_PROMPT.md).
  **Built 2026-12-04 (Session B), committed 2cf6acb96; walk §623 PASSED 42 of 42 (2026-12-04).** Migration
  596, applied to production 2026-12-05 (28e6aa89b) (two tables, `rep_teams.label_id` deferred, the same-club trigger, the checked mark, the one-call
  check). One age read for every surface (`lib/team-age-group.ts`, `lib/team-age-group-server.ts`); Check your age
  groups and Levels and age groups (`components/admin/kit/club/team-structure/`); Add team starts the first season through
  the one shared path (`lib/rep-first-season.ts`, also the first-season route); one label rule (`refuseLabel`); Start
  next season's landing and label; the scheduler, Permits and tournament entry read birth years, never names (`ageOf`,
  `sortByAge` and the NAME step gone, grep guard); coach Team settings and the Overview badge; every other club-team
  Division reader shows the age group once checked and today's Division until then. Reviewed (`/simplify`, `/review`:
  one Critical fixed, the auth context dropping the checked mark). Five owner calls on the walk. The Milton seed run followed
  (2026-12-05); `check:layout` was not run for this stage (stale fixtures; the repair signs everyone out).
  - [x] Migration: the club age list (ages, ordered) and the club label list (ordered); a team's optional label.
    Groups stay `rep_team_groups`, shown as "Level". **No stored age group** (§8 AD-1): it is read from the season's
    birth years. `division` is not migrated or parsed (ask r).
  - [x] `docs/agents/db/DATA_DICTIONARY.md` updated; `npm run refresh:snapshots` (dev and prod).
  - [x] One shared read: a team's age group for a season (live season, else latest; spanning years → older; none or
    outside the list → "Age not set").
  - [x] "Check your age groups" (first visit, ask r) and the Levels and age groups window replacing Team groups (folds
    in parked S2-07: the window says what a level limits).
  - [x] Add team (Level, Label, birth years) and Team details (Division gone on club teams; "That's U11").
  - [x] Start next season: where the team lands, the suggested label, the name read-only with a rename door (ask t).
  - [x] The schedule engine and tournament own-team entry read the age group (not the name, not `division`).
  - [x] Coach Team settings on a club team shows the age group read-only; standalone teams keep their typed division.
  - [x] The Milton seed sets age lists and labels as data (the riverdale demo has since been retired).
- [x] **Stage 2 — People who run a level.** `/legal` before the drawing is handed off. Gate prompt:
  [TEAM_STRUCTURE_STAGE2_GATE_PROMPT.md](TEAM_STRUCTURE_STAGE2_GATE_PROMPT.md) (written 2026-12-04; a gate, not a build).
  - [x] **Gate drawn 2026-12-04** (Session A, nothing built):
    [TEAM_STRUCTURE_STAGE2_GATE_DRAWINGS.html](TEAM_STRUCTURE_STAGE2_GATE_DRAWINGS.html),
    https://claude.ai/artifact/AE3jjHuf7HcgGLzouB7MAk (source and build `.probe/team-structure-s2/`: body.html, build.cjs,
    shots.json, extra3.css). Drawn from a real limited member on dev (Dana Whitfield, Staff, "VP of Select", limited to
    Select; created 2026-12-04 at the owner's yes, ids in `.probe/team-structure-s2/fixture.json`; Terms accepted once by
    script at the owner's yes). `/legal` ([TEAM_STRUCTURE_STAGE2_LEVEL_LEADS_REVIEW.md](../../agents/legal/TEAM_STRUCTURE_STAGE2_LEVEL_LEADS_REVIEW.md)),
    `/ux` and `/design` run and applied before hand-off. **AD-2 holds as written: a lead is a Staff member with Rep Teams
    and a level limit; no new role.** Census: 59 owner-or-admin copies; one per-team rule replaces 21; ~20 club-wide stay
    owner/admin. Eight asks awaiting rulings: **x** split 2a/2b, **y** two-step reset and the approval switch stay
    owner/admin, **z** audit every club-side team change, **aa** Accounting and Members never for a limited member, **ab**
    "Not yours" names the level, **ac** drop the consent IP from the club tryout list, **ad** field time read-only, **af**
    one email allowance for the club (2b). **Ruled 2026-12-04, all A (§7).**
  - [x] **Stage 2a build** — build prompt [TEAM_STRUCTURE_STAGE2A_BUILD_PROMPT.md](TEAM_STRUCTURE_STAGE2A_BUILD_PROMPT.md)
    (written 2026-12-04, the owner's go): Run or Look only on the person, one "may change this team" rule, Manage member,
    a lead's screens, the leaks, every club-side team change audited, the consent IP out of the tryout list.
    **Built on dev 2026-12-04 (Session B), committed 1d9b0f200 (2026-12-04); walk §624 published** (https://claude.ai/artifact/FaPvumUNnoZKbYyeycoqiW, 30 boxes,
    five calls). Migration 598, applied to production 2026-12-05 (28e6aa89b) (`organization_members.runs_rep_groups`,
    default false, no CHECK; read beside the limit in `getAuthContextWithRole`, never in `getAcceptedMember`, so a missing
    column can't fail every gate). One rule, `mayChangeClubTeam` (`lib/club-team-access.ts`): owner, admin, or a limited
    member who runs the team's level; asked by `resolveClubTeam` and `refuseUnlessMayChangeTeam` (`lib/club-team-route.ts`)
    on every per-team route, and by `useClubTeamAccess` on every screen door. Owner/admin only, each with its own check:
    add team, archive and bring back (refused in the details PATCH, absent on screen), bring in a coach's team, levels, age
    groups, labels, the shared library (tabs absent for a limited member), coach settings, the reminder wave, a coach's
    two-step reset (ruling y), club-wide templates. Manage member: Every level / Only these levels with team counts, Run
    the teams / Look only, no picker for owner/admin/treasurer and a limit refused for them (a role change into one clears
    it), Accounting and Members refused to a limited member both ways (`LIMIT_BARRED_PROGRAMS`), the Members row "Runs
    Select" / "Sees Select". A lead lands on Rep teams; the orientation line on Rep teams and the Overview; their count,
    the Outstanding column and phone money line, no pill or No level; "With the club" read only with no link; "What the
    club sees" drops the money lines for anyone who can't move money; another level's team → the "is in Rep" card (403
    names the team and level, same club only). Leaks closed: the Calendar (shown rows only; the clash pool still reads the
    club, an out-of-scope other side reads "A team"), the Overview's This week, the attention count, the levels GET, the
    permits dates-taken notice. 21 audit actions (`CLUB_TEAM_AUDIT_ACTIONS`) on every club-side team change, by anyone;
    the scope row names its levels and the Run choice. The consent IP out of every club tryout answer and the export
    (`clubTryoutRow`). The silent outside-the-permit count asks only for someone who opens every tournament.
    **Found in the build, not in the prompt:** deleting a level cascaded its scope rows, so a member limited only to it
    became UNLIMITED. Deleting a level anyone is limited to is now refused by name (the drawing's "warns" made a refusal);
    the edge "someone whose levels are all gone" can no longer happen, so its sentence was not built. Notices that reach a
    lead: an assistant waiting for approval (already filtered to their levels, `clubModuleUserIds`); a coach accepting or
    declining a club invite (to the person who sent it only); nothing for a tryout sign-up or a signed document (no such
    notice exists). "Your access changed" is the words of a refused write; the page does not yet reload itself keeping
    typed text (reload by hand). **`/review` added:** a limited member reads Accounting, Members, Families, Sponsorships and
    `manage_members` as Off wherever a gate opens (`capabilitiesForLimited` in `getAuthContextWithRole` and
    `requireCapability`), not only where a grant is refused; the member PATCH writes in a fail-closed order; the permits
    dates-taken notice no longer names another level's team.
    **Walk §624 passed 2026-12-04, 30 of 30; calls ruled, all the recommendation:** keep the by-name refusal; "limited" as
    its own fact **with Stage 3**; consent IP off the Coaches Portal tryout check-in as a TODO chore; reword the Privacy
    Policy line in the next version (no notice); "Added the team" recorded now (built same day, uncommitted at writing; browser look owed).
  - [x] **Stage 2b** — email a level (rulings k, af); build prompt [TEAM_STRUCTURE_STAGE2B_BUILD_PROMPT.md](TEAM_STRUCTURE_STAGE2B_BUILD_PROMPT.md)
    (written 2026-12-04 at the owner's ask, the go). **Calls 1–3 ruled 2026-12-04, all the recommendation:** (1) a lead needs
    BOTH Run the teams and the Communications switch; (2) a lead reads the sends to their own levels by anyone (date, who,
    subject, counts), never a family name; (3) the level's coaches email stays outside the family allowance.
    **Built on dev and committed 4a75256df 2026-12-05; walk §628 published** (https://claude.ai/artifact/7KrQ4KDqme4pLyK86y6tk8,
    33 boxes, two calls). **No migration.** A `level` family scope (`lib/families-audience.ts`) resolved on the server to the
    `teams` scope over the level's LIVE teams (`resolveLevelScope`, `offeredEmailLevels` in `lib/families-email.ts`; one rule
    for "the levels a seat may pick", `offeredLevels` in `lib/club-group-email-rules.ts`); stored as the `teams` send it became,
    label "Families · Select". The lead is a fourth seat (`Seat.levels: 'any' | { own } | null`, `seatOf`): limited, runs
    their levels (`runsSomeLevel`), the switch on, Rep teams open to them, the plan carries Families and Rep teams; every
    route builds it from this request's member (`memberPlaceFacts`; the coach sender's `seatFor`). Family route: a lead is held
    to `level` (403 for every other scope, the same 403 for a level not theirs or invented), replies forced to the club (409
    with no public contact), names withheld from every answer, resend only their own send through the list's own query
    (`levelSendsOnly`). Coach side: group `level_coaches` ({levelId} in `group_params`), each coach recorded with their
    team line from that level only. A lead's list: club-wide `teams` sends wholly inside their levels' teams (archived
    included), no one-family message, no season. Windows: the owner's "A level" row and picker, "A level’s coaches";
    the lead's two fixed choices per level, their families window (no Who, no reply switch, the club's allowance line) and
    one coach row. Manage member: Communications offerable to a limited member, amber reason, no On for Look only; the Run
    line names email. **Found in the build:** Members › Audit log does not list family sends (the prompt's "you'll find it
    there" was wrong; owner call on the walk). `/review` added: a limited league seat who runs a level read board mail it
    received (closed); a coach's other-level team line in an owner's level send (narrowed); a lead without Rep teams (no lead).
    `/legal`: five conditions hold, no policy version (`TEAM_STRUCTURE_STAGE2_LEVEL_LEADS_REVIEW.md`, last section).
  - [x] What a level lead can open and change (O5), drawn as one table of rights by area.
  - [x] The write guard admits a level lead on their own level's teams (`lib/club-team-route.ts:39` and every route
    that copies its rule; census in Stage 0).
  - [x] Fold in: S2-08 (create, rename and delete of a group checks the limit), Stage 13's silent count request for a
    limited admin (`CLUB_TIER_STAGE13_NAVIGATION_JOURNEYS_PLAN.md` ~680), Access Sweep 3's club-wide permit a limited
    member can save, and journey J10's one line of orientation for a limited member.
  - [x] Communications: "email a level" as an audience, for the club and for the level's own lead.
  - [x] `/legal`: the in-club visibility promises, and whether a level lead may have their level's families.
- [x] **Stage 3 — Every admin screen that lists teams, as one set.** The Rep Teams board as a grid (level → age group
  → teams side by side), and the same order everywhere else: Accounting's filter, the budget report, the dome bill,
  Families, the club schedule, permits and tryouts. One shared ordering helper replaces `boardBands()` and its copies.
  - [x] **Gate drawn 2026-12-05** (nothing built): [TEAM_STRUCTURE_STAGE3_GATE_DRAWINGS.html](TEAM_STRUCTURE_STAGE3_GATE_DRAWINGS.html),
    https://claude.ai/artifact/EAmzUZZVPvSodqMyBYcSSu (source and build `.probe/team-structure-s3/`: src.html, gen3.cjs,
    build.cjs, extra4.css; captures there). `/design` and `/ux` run and applied before hand-off; `/legal` not needed (no
    list shows a person it didn't, except ask ao's "Run by" line, in-club). **Census corrects this list:** ~26 admin readers,
    **nine different orders, none by age group**: every list orders by the team's NAME (`getRepTeams` `.order('name')`,
    text order, so "U9" lists after "U17"; `readClubTeams` computes `age` and never sorts on it, against its own comment;
    `teamsByGroup` level A to Z). Rulings c and e are not built (every board row says "2027 · LIVE"). No club-wide admin
    tryouts list (public only, Stage 4); Budget and BvA list no teams; Families lists families (its team lists are the
    Email families picker and the no-family worklist). Added: New allocation, fair shares and the bill, the permit's use
    strip (its own order), Document templates, Calendar/Payment-requests/permits held-for filters, Past seasons (no stable
    order), tournament registrations. The Teams export and board report order overdue-first with a "Group" column. Ten
    hand-made "checked ? age group : Division" choices (4 admin, 3 public, 2 coach, 1 entry); ~10 copies of the banding;
    ~30 "group" strings (`lib/club-money-words.ts`, `lib/club-schedule-words.ts`, two export headings, help). "Limited"
    is inferred in ~7 functions plus ~20 inline `!!repGroupIds` tests (37 files). Archived teams ARE listed today, behind
    the board pill's "Archived" (the way back to Bring back).
  - [x] Asks **ag–ap** RULED 2026-12-06, all A as recommended (§7). The stage splits in two (ap):
  - [x] **Stage 3a — "limited" as its own fact** (ruling ap; walk §624 call 2). Build prompt
    [TEAM_STRUCTURE_STAGE3A_BUILD_PROMPT.md](TEAM_STRUCTURE_STAGE3A_BUILD_PROMPT.md) (written 2026-12-06 at the owner's ask,
    the go). Its own session and its own `/review`, first. No visible change.
    **Built on dev 2026-12-06; walk §630 published** (https://claude.ai/artifact/Qzdx3bZ6iRq4uAakTCKkSn, 14 boxes,
    [TEAM_STRUCTURE_STAGE3A_WALK.html](TEAM_STRUCTURE_STAGE3A_WALK.html)); **walk §630 PASSED 14/14 2026-12-06, no calls; committed 1d5610ff9 2026-12-06 with the §628 A1 hunks (Staff limited to levels is offered the Communications switch) that shared its files.** **Migration 605** (dev only;
    production with the promote, BEFORE the code, `MANUAL_PROD_STEPS.json` pending): `organization_members.limited_to_levels`,
    backfilled from the level rows (dev 1, production 0), two CHECKs (owner/admin/treasurer never limited, equal to
    `GROUP_UNSCOPED_ROLES` by a guard test; Run only while limited). **One rule** `isLimitedToLevels` (lib/member-access.ts):
    the fact is not false OR any level row. **⚖ Departure from the prompt, argued at the `/db` call:** the prompt said read
    the fact "instead" of the rows; reading the fact alone would make rows written without it (a script, code from before
    605 still serving) UNLIMITED, so either one narrows and neither widens. Sign-in reads both through `readLevelLimit`
    (a failed row read throws; a failed fact read is limited, no levels, Look only; not in `getAcceptedMember`); `[]` is
    a real answer (no teams). Writes (the member PATCH): limited ON first, Run off, the member row, the levels, limited OFF
    after the rows are gone, Run on last; a role into owner/admin/treasurer clears the fact and Run in the role's own write
    (also support's ownership transfer, a coach's waiting board role, the coach-row conversion); a role OUT of one with levels
    in the same save carries the fact in the role's write (`/review`: the CHECK refused it otherwise). Probe on dev:
    `.in('group_id', [])` returns 0 rows, no error. **Census (every "limited" reader, 2026-12-06):** changed:
    `getAuthContextWithRole`, `requireCapability`, the member PATCH's `limitedToSomeGroups` and writes, the Members list
    (`limitedOf`, new `limitedToLevels`, Run from the row), Manage member (opens a limited-to-none member on Only these
    levels; Every level frees them, even with no levels left; their other edits still save), `getRepTeams` and
    `getRepPastProgramYears` (**leaked**: an empty list skipped the filter and returned every team; Past seasons leaked
    TODAY for a lead whose levels had no teams, and ignored a failed read), `clubModuleUserIds` (team money notices: no rows
    read as every team), the sponsor-payment landing's `isLimited`, the prospect-demo restore (a lost level is now "fewer",
    not "may see more"). Already right (`!!repGroupIds`, `=== null`, or `.in` with `[]`): `repGroupScopeGuard`,
    `runsSomeLevel` (needs a level to run), `runsALevel` (lands on the hub), the levels GET, the admin layout and nav
    (`limitedToTeamGroups`), permits, `club-team-route`, `club-own-teams-entry`, `league-club-schedule-server`,
    assistant coaches, rep-team links, accounting team options, attention summary, club brief, `club-band-read`, Families,
    Sponsorships, the level email, the member removal (the fact keeps a half-removed member limited), the level-delete
    refusal (kept, ruling §624 call 1; comment says it is no longer the only guard). No SQL function, view or policy reads
    the scope table. **Left, recorded:** the Members row shows no "Runs/Sees" line for someone limited to NO levels (no
    words for it; no screen can make the state); a member with rows but no fact who is removed while the removal fails
    half-way reads unlimited (only a script or pre-605 code makes that state); team money notices read stored Accounting,
    not `capabilitiesForLimited` (a lead holding a pre-ruling grant hears their own levels' money; pre-existing, not
    widening); two saves at once can leave a member limited to none (narrower; a retry fixes it). `/review` high-risk, 3
    lenses (widening, write order and CHECKs, contract): no widening; 2 confirmed and fixed, 4 small fixes, the rest above.
    Tests: `tests/unit/team-structure-stage3a.test.ts` (24) plus five guards updated.
  - [x] **Stage 3b — every admin team list in one order** (rulings ag–ao). Build prompt
    [TEAM_STRUCTURE_STAGE3B_BUILD_PROMPT.md](TEAM_STRUCTURE_STAGE3B_BUILD_PROMPT.md) (written 2026-12-06, runs after 3a is
    committed).
    - [x] **Session 1 — the one order, Rep teams, Accounting and the exports. Built on dev 2026-12-06** (calls 3b-1 to 3b-3
      in §7). No migration. **The order** `lib/team-order.ts` (pure, the screen and the server share it): level by
      `display_order` (ties by name, No level last), age group youngest first (spanning years read as the older; "Age not
      set" last in its level), label by its order (none last), the name with numbers in order (`Intl.Collator`, numeric),
      then the day the team was added. Before the club checks: level, then name. `bandTeams` names a row by its label only
      under an age group and only when the label is unique there. **The places** `lib/team-order-server.ts`
      `readTeamPlaces`: levels, labels and the age read in one pass; a failed age read orders as before the check
      (`ordered` false), keeping today's Division. **Run by** `readLevelRunners` (ruling ao): active, accepted members
      who run a level, not the owner/admin/treasurer, names only (never an email), only for the levels the reader's teams
      are in; a lead who runs a level does not see themselves. **A lead** gets teams narrowed by `getRepTeams` before
      anything is ordered, the levels list narrowed to theirs, Accounting's board summary narrowed by `levelScope`.
      **Rep teams:** the season said once, the Age group column (checked clubs), Team · Head coach · Roster · Record · Next
      event · Outstanding, level bands with Run by, the row chips (Archived, another season, "N to sign"), the Level pill
      (`components/admin/kit/club/LevelPill.tsx`, remembered per club, person and screen on the device; No level and
      Archived never remembered). **Accounting › Teams:** the same bands, the Level pill in place of the Group filter,
      the team pill's headings are levels; the export and the board report gain **Level**, **Age group** (checked clubs)
      and **Overdue** (3b-2), the late-first order gone (the Overdue column carries it). **The one decision**
      `ageOrDivision` (twelve places, each keeping its words): the board, its route, the past page header, tournament
      entry and its matcher, the public team list, team page and tryout page, the coach team page and settings.
      **Retired:** `teamsByGroup`, `boardBands`, `documentsText`, `TEAMS_WORDS.group/everyGroup/noGroup/band`,
      `NO_GROUP_WORD`, the season half of a lead's count ("10 teams in Select"). **Guard**
      `tests/unit/team-order-guard.test.ts`: four scans (rep_teams read by name, a sort on a team name, a numeric name
      compare in a team file, a hand-made level band), each equal to its exceptions list with a class and reason;
      Session 2 empties the `session2` class. **Census of the lists Session 2 must take, found by the guard beyond tab 6:**
      the Get started checklist (`lib/club-checklist.ts`), a label's delete refusal (`labels/[labelId]` route), photos
      (`lib/club-photos-club.ts`, `lib/club-photo-answers.ts`). Ruled to keep their own order: year-close, Payees,
      Reminders, money owed by due date, an allocation by state, Coming due, the Overview band. **Departures:** the base
      read `getRepTeams` keeps `.order('name')` (lists stop trusting it); `readClubTeams` (schedules) is Session 2's,
      because the schedule engine breaks ties by a team's place in it. Tests: `tests/unit/team-order.test.ts` (16, Milton,
      Riverdale, an unchecked club), the guard (9), six older guards re-pinned. **Recorded, not fixed:** the Past seasons
      row "2026 · U11 · 14 players" is a three-item dot caption from Stage 1, outside the dot-join baseline.
      **`/simplify` (4 lenses) applied:** the list pieces shared in `components/admin/kit/club/TeamList.tsx` (band caption,
      age cell, age line, a row's title, the phone's money trail) — Session 2's lists compose these; one `useLevelFilter`
      hook for the pill; `readTeamPlaces(…, { levelScope })` returns a lead's levels already cut (a list can't forget);
      `placeByName`; Run by read beside the board, not after it; the names-only rule shared (`memberPersonName`); the
      levels read reuses `getRepTeamGroups`; dead fields and words removed. **Skipped, for Session 2 to weigh:** the
      server handing pages a ready "age group or Division" (the twelve places keep their decision; `checked`'s two
      meanings are written on `ageOrDivision`); the Overview reading places on every load (≈5 small reads beside the slow
      cash read; its board-report export needs the order); the age read re-reading `rep_teams` and seasons the caller
      already holds (`readClubTeamAges`, Stage 1's module); Rep teams still reading `/groups` beside `levels` (its windows
      need the full level rows); the screen re-sorting rows the server ordered (kept: the screen can never disagree).
      **`/review` (high-risk) found and fixed:** the board-report PDF exhibit crashed on the Overdue column; an unchecked
      club's board report printed portrait (its column list is now a constant with its own page shape); a failed levels
      or labels read failed the Accounting pages (both now degrade to none, logged); a band's birth years came from its
      first team only (now said only while every team in the band agrees; test 16). Held: no lead widening (teams,
      levels and runners narrowed on the server), no age layer before checking, the twelve places unchanged, nothing
      relied on the old order. **Advisories left:** the Level column is blank for a club with no levels; name order can
      differ slightly between browsers' collators; ties on the added day fall to the id; a remembered level re-applies
      when it comes back. **`/docs`:** Rep teams "Reading the Teams board" split into three answers (columns, levels and
      the pill, once checked); Accounting's Teams tab, team pill, board report, export recipe and the exports guide
      updated; no anchor renamed. **Walk §632** published 2026-12-06 (37 boxes), **passed by the owner 2026-12-07** (41 boxes after the pill took several levels; ledger §632).
    - **Session 2, items 1–3, built on dev 2026-12-07** (item 4, the team pickers, split to its own session as the prompt
      allows). No migration. **Item 1, every other list:** New allocation (level bands, an age sub-heading with its own
      tick, "Bill every U11 team in Rep", ruling g; the row is the label; the season said once only when every listed team
      shares it, ruling e), Email families · Some rep teams (level and age ticks, a dash when some), Fair shares, the bill,
      By team (Age group column and a phone age line once checked), New schedule (its list and its rule pickers; the SAVED
      order is unchanged), the schedule export (Level; Age group once checked, in both the saved and the draft file),
      a permit's Held for (level headings) and use strip (level headings only for a reader limited to no levels),
      Document templates · Applies to (ruling am), Calendar's and Payment requests' Team filters (order only), Families'
      worklist, Past seasons, Add our teams, photos, the Get started checklist and a label's delete refusal. Shared pieces:
      `placeOr`, `pickSections`, `inPickOrder` (`lib/team-order.ts`); `readTeamPlacesByIds`, `teamPicks`,
      `teamPicksByIds`, `PLACE_TEAM_COLUMNS`/`placeTeamOf` (`lib/team-order-server.ts`); `scheduleBands`
      (`lib/club-schedule-view.ts`); FormTable sub-headings; SendRow's mixed tick and depth. **Departure:** the schedule
      engine's `readClubTeams`/`teamOrder` order stays (its ties and the bill's rounding cents depend on it); screens show
      `scheduleBands`. **Guard:** the `session2` class is empty and gone; `club-photo-answers` reclassed people,
      `club-schedule-server` and `permit-server` not-a-list (engine input; schedule names). **Item 2, the words (ruling
      ai):** about 30 strings, prose only (identifiers keep "group"); "No level", "By level", "Level", "All levels", "A team
      outside your levels", the export's "Level"; the public-site row now says "Your 8 teams, each with its tryout state"
      (no "in your levels", which read oddly for a club with none). Help keywords keep the old words as search synonyms.
      **Item 3, the edges:** every list re-reads the order on each load; picks and open windows are held by team id.
      **Deferred to the pickers session:** the schedule page's Level filter onto the shared Level pill, headings in the
      MultiSelectDropdown filters, the slot window's "Give it to" list. **`/marketing`:** all 15 strings OK (§10).
      **`/simplify` applied:** one place-row reader at four sites, one picker tail, an unused `levelSections` removed, a
      dead `group` field removed from team-options, photo look-ups skip the place reads, `LEVEL_NONE` for the band key.
      **`/review` (high-risk, five lenses) found and fixed:** a member limited to some levels who holds Accounting read
      other levels' names on a permit's use strip (now no headings for a limited reader; `readTeamPlaces` with a scope
      never names a level outside it); a failed teams read showed an Age group column of "Age not set" (now orders as
      before checking); "… for every team below" said over a row on another season; New schedule's rule pickers and draft
      export kept the old order; By level's row was blank for a club with no levels; age sub-headings out-dented for a club
      with no levels; the Calendar filter's picks unscoped for a lead; an age tick's screen-reader name lacked its level.
      **Advisories left:** house league follows the last level's rows with no heading of its own (its one row says
      "House league"; owner question in the walk); two teams of the same name in different levels share one chip on the
      use strip (as before); age groups sharing a youngest age could interleave; FormTable's phone-window and fold paths
      ignore sub-headings (no caller uses both). **`/docs`:** New allocation, Email families, a schedule's page and its
      export, New schedule, Fair shares, permits' use, Document templates and Past seasons. **`/legal`:** not needed.
      **Walk §636** published 2026-12-07 (50 boxes, one owner question: a "Programs" heading for house league on a
      schedule's page); `check:layout` not run (its test sign-in expired; refreshing signs every session out).
      **§636 passed 50 of 50 (owner 2026-12-08); question 1 ruled B**, built the same day: "Programs" over house league in
      By team (computer and phone) and Fair shares, only where the levels are headed, no count or total (never the bill: house league is not billed). Not
      changed: the schedule page's Team filter (owner 2026-12-08: leave it). Not seen in a browser.
      **At the commit:** the multi-pick field moved from `PermitWindows.tsx` to its own `PickField.tsx`, no change on
      screen. Email families borrowing it made six screens read as PDF-capable and the pre-commit PDF check refused.
      **`/review` of `2eccf144a` and `893147f5d` (2026-12-08, high-risk, five lenses): no Critical or High; fixes then approved by
      the owner.** As reported: (1) Medium: Fair shares team names misalign once age groups are checked (`.fairTable td:first-child`,
      from `8ac9a3412`). Low: (2) `PickField` drops the full team name for a screen reader; (3) its age heading id holds
      spaces; (4) Type to find misses a label that is not in the team's name; (5) New schedule, a club with no levels:
      House league sits under the last age group; (6) `check:layout` at 361: four 16px age/level ticks in New allocation;
      (7) the bill's closing line counts house league as a team.
      **Owner "fix items 1-7" (2026-12-08): 1–5 fixed on dev. 6 and 7 were not defects** and nothing changed for them:
      6, the 44px target is the label round each box, and every other box on that window is already in the layout baseline
      (these four read as new only under their new names); 7, house league is never billed, so the bill never lists it.
      The bill's "Programs" heading, which could never show, is removed. With 5, a checked club with no levels also heads
      house league on By team at a phone width. Not seen in a browser.
      A second review of just these fixes (2026-12-08) found no blocking defect and one small edge, fixed: a schedule that
      is all house league no longer offers a share box on its heading or on the phone row (the save discards it). Left as
      is: the house league heading counts it as "1 team", as clubs with levels already do.
    - **Item 4, the team pickers, built on dev 2026-12-07 in three sittings (all 22 lists of the drawing's "Every list"
      tab).** No migration. **First:** our pick-one field (`SingleSelectDropdown` `face="field"`, `findable`, a select's
      keys; `lib/pick-find.ts`, `teamPickOptions`); the goal window's Shown by and a permit's Held for. **Second:** every
      other pick-one list but the trophy case, and all seven tick lists, on one shared rule, `lib/pick-headings.ts`
      (runs, the heading's tick, a level that stores itself as `headId` with its teams covered, a whole level read as its
      name); `MultiSelectDropdown` and `PickField` both draw it. **Third:** the five long lists through `tickOf`/`tickBox`
      (`FormTable` groups, Schedule send's level rows, Add our teams split by level, which never picks a division);
      `PickField` rises in the portal's sheet on a phone (every `PickField`, so Days and Facilities too); the trophy case's
      Add a trophy and Add several on our field, "Type a name" last below a line (`apart`). **Departures:** no
      type-to-find on the long lists (the drawing shows none); age ticks only on Email families and New allocation (call 4).
      **Changed the same day (owner, on screen):** Email families' Some rep teams is no longer a long list in the window. One
      "Pick teams" box under that choice opens the headed tick list (`PickField`, now with a second heading for age groups),
      so it has Type to find and the pinned level. §636 section B was corrected to it on 2026-12-08.
      **`/marketing`:** all four new or moved words kept (§10). **`/simplify` applied** (`tickOf` shared by five lists,
      `setKeys`); not done: Add our teams onto `FormTable`. **`/review` (high-risk, four lenses), fixed:** a lead read
      other levels' names in Photos, News's photo picker and an event's team list (and "No level" on an event); Enter in
      a search saved a covered team beside its level; a tick-box filter's Escape closed the window; a list left open
      across a width change; two levels of one name merged; a divider's index after a level's teams. **Accepted:** a
      trophy row's team cannot go back to blank; the permit Team field's only loading cue is its grey; a field holding
      only a level no longer offered reads blank (as before). **`/docs`:** Calendar filters, a schedule's page and its rules, Take time back, Send for review, Add a permit, Photos and Answers, News photos, Events, Payment requests, Add our teams and the rep-team link FAQs, Document templates; no anchor renamed; no article describes the trophy case. **Walk §638** published 2026-12-07;
      `check:layout` not run (its test sign-in expired, as for §636).
    - **New schedule's team list and the bill gain their age groups (owner on screen, 2026-12-07).** Session 2 built level
      bands only, short of the gate drawing's tab 5. New schedule: an age sub-heading inside each level with its own tick
      (**owner ruled the tick, widening call 4 to a third list**), rows by label, the season said once above when shared
      (checked clubs only; unchecked unchanged). Bill the teams: an Age group column, rows by label. Send for review
      keeps level headings and full names (a pick list). §636 walk D step 3 corrected, help updated. Not seen in a
      browser; no walk step opens the bill.
    - **Every team dropdown groups as Email families does (owner 2026-12-08: "do every team dropdown, not just this
      one").** Replaces call 4 below (age ticks only in the long lists) and "full names" for rows under an age heading:
      once checked, an age group heading inside each level (a tick in tick lists, a plain heading in pick-one), the row
      reading the label, the closed control the full name. One place works them out (`pickAges`/`bandPickAges`,
      `lib/team-order.ts`). A member limited to some levels gets no age headings where level headings are withheld
      (Photos, News, Events). Not changed: Send for review and Add our teams (lists in a window), the sponsor window's
      place picker, house league lists. `check:layout` not run.
    - **Walk §638 passed 48 of 48 (owner 2026-12-08)**, its steps corrected for the age headings above.
  - **Added to Session 2 (owner 2026-12-07): one standard for team pickers**, two shapes (pick one; pick several with a
    tick on each level heading), drawn https://claude.ai/artifact/3jGnorh76tXHBAATT94gD1; 22 lists.
    **Four calls RULED 2026-12-07, all as recommended:** (1) "Type to find" in every team list longer than 7 choices;
    (2) the level heading stays at the top while the list scrolls; (3) a whole level ticked reads as the level's name on
    the closed box, not a count; (4) age group ticks only in the long lists (Email families, New allocation).
    Scope and rules: the Stage 3b build prompt, Session 2 item 4.
- [x] **Stage 4 — The public Teams page, the club home's Teams section and Tryouts.** Drawn inside the Club Website
  Enhancements whole-site pass, using Stage 0's end state as a fixed input. Built here, because it reads this
  structure, or there if that project reaches it first. Either way it is drawn once.
  - **Gate prompt:** [TEAM_STRUCTURE_STAGE4_GATE_PROMPT.md](TEAM_STRUCTURE_STAGE4_GATE_PROMPT.md) (written 2026-12-08; a gate,
    not a build). **Its own drawing session:** the website's whole-site pass was ruled 2026-11-24, before this project's
    Stage 0, and left these pages to it, so "inside the whole-site pass" above is superseded. All three pages already exist
    (Club Tier 4b and 4c); Stage 4 moves them onto the structure.
  - **Build prompt:** [TEAM_STRUCTURE_STAGE4_BUILD_PROMPT.md](TEAM_STRUCTURE_STAGE4_BUILD_PROMPT.md) (written 2026-12-08 on the
    owner's word; not a go to build). Session 1 the one order on the public site and the Teams page (the guard widened to
    public pages); Session 2 Tryouts and the home's Teams section; Session 3 the Level pill. No migration expected.
  - **Gate drawing, 2026-12-08:** https://claude.ai/artifact/2HG1xkvStaEkXU4TTr56vr (source `.probe/team-structure-s4/build.cjs`;
    walked on dev the same day, Milton, UAT Rep Club, UAT Lakeshore Lynx, 390 and 1,280px). `/design`, `/ux` and `/marketing`
    read it before hand-off; `/legal` not needed (no list gains anything about a person). **Seven asks, RULED 2026-12-08, all A (§7b is the record)**
    (recommendation first): **S4-1** the home's Teams section = one line per level ("10 teams · born 2008–2017", a chip naming
    the one open age group, "U11 tryouts open"; "All teams" in the head), replacing DC-01's tiles; a club with no levels gets
    one line per age group. **S4-2** "Other teams" stays on public pages (ask ai read as the club's screens). **S4-3** ruling p
    covers Tryouts too (the sign-up never checks the birth year). **S4-4** house league: last under a pick, and one quiet line
    with no pick ("Looking for house league? See House league."). **S4-5** a team with no live season is listed in its
    place (ruling b), no born line, no chip. **S4-6** a team with no birth years shows after the matches under "The club
    hasn't listed birth years for these teams yet." **S4-7** (added 2026-12-08 at the owner's request, drawing tab 7) a public Level pill beside "Born in" on Teams and Tryouts: the club screens' several-at-once pill and phone sheet in the club's colours, shown only when the page holds 2+ levels, kept in the web address (not on the device); "Other teams" is a choice, house league never; both pills apply together with ruling p still marking; a new empty line + "Show all levels" when the two leave nothing; the home's level lines still scroll, not tick. Earns its place at 3+ levels; little at Milton's two. Drawn but not asked (say so if wrong): Tryouts gains a computer table
    with a When column; Tryouts rows drop the season when the page line says it once (kept when two seasons are open); the
    marked row wears the club's edge wash with `aria-current`; the age cell is not a door; the full name stays on each row
    for find-in-page and screen readers. Walk findings: public order is already level then name with numbers, so Milton's
    order doesn't move (the shape does); "Born in" filters on both pages today; an undated team shows for every year; the
    born line reads only a live season while the age group falls back to the latest; Milton dev still listed the walk's
    "U9 Rep Purple" (§636 step 3b-3 was to archive it); archived 2026-12-08 on the owner's word, as the owner (audited). Census: Teams, Tryouts and the home move onto `lib/team-order.ts`
    (Tryouts needs the team id carried through `lib/club-tryouts.ts`); Open now, the sitemap, the trophy case, News and the
    games list stay. Milton's two questions (the VPs' split; does a team move up) sit in the drawing's feedback slot.
  - **Built on dev 2026-12-08, all three sessions in one sitting (the owner's go: "execute" the build prompt).** Walk
    **§643** published (34 boxes, two owner questions). No migration. Committed `c34cb646b` 2026-12-08 on the owner's go.
    - *Session 1:* the public Teams page reads the one order through `readTeamPlaces` (`readClubTeams` no longer sorts by
      name; `clubTeamBands` keeps its input order); one pure shaper, `publicTeamList` in `lib/club-public-team-list.ts`
      (unchecked = today's list and filter, proven by a copy of the old page in the tests; checked = level band, age run
      with its live-only born line, label rows, ruling p marking, S4-6 undated list); one drawing shared by Teams and
      Tryouts, `components/public/ClubTeamList.tsx` (the stylesheet moved there); the S4-4 line, shown only when the
      House league tab shows (`houseLeagueTabShows`); level and age anchors, with `AnchorToVisible` for the phone/computer
      twins. The team-order guard now reads `app/[orgSlug]` and `components/public`; its one public exception left is
      `lib/family-view.ts` (the signed-in family's own view, out of this stage).
    - *Session 2:* `lib/club-tryouts.ts` carries the team id and label; Tryouts takes the same shape (phone rows: born line,
      then the day and place; computer: Age group · Team · When · Tryouts); the season said once (rows keep it when two
      seasons are open); the home's Teams section is `homeTeamLines` (per level; per age group for a club with no levels;
      the tiles only for a club with neither).
    - *Session 3:* the Level pill (`ClubListTools`, the club screens' `MultiSelectDropdown` with a new `onClosed`, which on
      a phone waits for the sheet's own Back step before writing the address); the levels in the address by name
      (`?level=girls-aaa,girls-aa`, "other"; the id only on a name clash); the page renders every level and a style rule
      hides the unticked ones, so nothing flashes; the ticks follow the address inside the tool line, so Back resets them.
    - *Departures (said on the walk):* an unchecked club with levels gets the home's level lines (S4-1; the prompt's family
      section said "nothing new but the Level pill"; §643 question 1); a Level tick hides the House league band a year adds
      (§643 question 2); the Age group and When columns are drawn only while some team fills them (found while writing the
      walk: UAT Rep Club's empty Age group column, Milton's empty When column); the house league line (S4-4) shows on an
      unchecked club with a House league tab too (the ruling names no checked condition).
    - *Checks:* typecheck clean; the list tests (21) and every touched guard pass; `/marketing` kept every sentence (§10);
      `/docs` updated the club guide's public-page articles and Rep teams' levels article; `check:layout --only` on the four
      public screens (the house league link's tap height fixed; the pill's option boxes recorded as the shared pill's).
      `/legal` not needed. **`/simplify` (4 lenses):** one `TeamFrames` draws both pages' phone and computer pair; one
      wait for a sheet's Back step (`afterSheetBack`, both shared pills); the home's second banding, an unused year-address
      builder and a dead prop removed; the House league tab rule asked in one place; the teams and places reads run beside
      the tryouts read. **`/review` (high-risk, 4 lenses; no security finding):** fixed — a team or tab clicked with the
      Level list open was swallowed (reproduced); a year picked right after a level dropped the level from the address, and
      a pick undone before the page returned came back (both reproduced); a birth-year pair the cut-off made unshowable was
      marked and counted for every year; an empty When column under a year; a checked club with no levels and no age groups
      got one "Other teams" home line; a failed tryout read claimed no birth years were listed; a link ending "#%" broke the
      page; a level named "Other" took Other teams' address; five help sentences. A browser probe went 13 of 18 before to
      22 of 22 after. **Ruled by the owner (B, §7b):** on a phone a Level pick no longer adds a Back step (Chrome's history
      rule would have skipped past the site); a computer keeps Back-undoes. Walk §643 D rewritten to match; the probe, with the phone's Back steps added,
      passes 28 of 28.
      Left as they are: under Born in a phone row with no age group follows the group above with no break.

## 7. Owner calls — RULED 2026-12-03 (Stage 0 asks a–u, all A as recommended)

Owner's pasted answers on the Stage 0 drawings: every ask **A**. What each ruling says (letters are the drawing's):
- **a = A** a grid, exactly two layers: level, then age group, then teams. (O2)
- **b = A** a team's age group is READ from its season's birth years against the club's age list and birthday rule; never
  typed, never stored; follows the players at rollover. "The season" = the live season; a team with none reads its
  latest season and carries the "No live season" chip. Option D (a team set to play up) not taken.
- **c = A** one row per team on EVERY team list (admin, pickers, public): the level as a band, the age group said once
  beside its teams (spanning cell), the label as the team. Teams side by side was drawn and declined (no exception
  registered). Money and coaches read down columns.
- **d = A** "Level" in the product's own words and help; the club names each level. (O1)
- **e = A** the season said once above the Rep teams list; a row carries a chip only when its season differs;
  Documents only when something waits.
- **f = A** the phone row shows overdue in red when any, otherwise what's owing.
- **g = A** pickers take a whole level (tick leading its band) or a whole age group (tick leading its sub-row).
- **h = A** boys/girls go in the level's name ("Girls AAA"); no third layer. (O3)
- **i = A** house league keeps its own divisions; the age list is rep teams', tryouts' and tournament entry's. (O4)
- **j = A** a level lead changes their level's teams, seasons (start next, close, reopen), coaches, tryouts and documents;
  reads the club's one money figure per team; no adding/archiving teams; nothing in other levels; one person may run
  several levels. Not C (moving money). (O5)
- **k = A** "A level" as an email audience for the club and for that level's lead (own level only): families of players
  on the level's teams this season + those teams' coaches, as two sends, as the club (family envelope, club's
  unsubscribe, replies to the club), no addresses shown. `/legal` re-reads Stage 2's build prompt.
- **l = A** no Families book for a level lead; the in-club promise stands.
- **m = A** who runs a level is set on the PERSON (Manage member); the level shows it, doesn't set it.
- **n = A** the product never puts a lead's name on the public site. (O6)
- **o = A** one tryout for a whole age group → `IDEAS_BACKLOG.md`, not this project. (O7)
- **p = A** the public page keeps the same order; "Born in" keeps the matching age group with both teams and marks the
  team that plays that year.
- **q = A** Add team's missing same-club group check is fixed NOW as a chore, apart from this project.
- **r = A** on the day Stage 1 ships, groups become levels by themselves; the age list is proposed from the teams' own
  birth years and an owner/admin checks it once ("Check your age groups"); lists keep today's order until then.
- **s = A** birth years spanning two age groups read as the OLDER one.
- **t = A** a team's name (and web address) stays the club's words; Start next season shows where the team lands,
  suggests its label, and links to rename.
- **u = A** inside an age group, teams order by the club's label order, then name.

**Stage 1 gate asks — RULED 2026-12-04, all A** (owner's pasted answers on the gate drawings,
https://claude.ai/artifact/3XT1akTWCDyxP5F8HBDDV8):
- **4 = A** Add team asks for the birth years of the team's first season (that season's year shown, changeable) and,
  when they are given, starts that season: the same record "Start the first season" makes, with its coach rows written
  and the staff told. Left blank, the team is added with no season, as before.
- **v = A** "Check your age groups" proposes two-year age groups named by the older age (U11 = 10 and 11) covering the
  ages the teams use, with one-year age groups one tap away; a team whose own birth years already span two years
  proposes that span.
- **w = A** the defect found at the gate (renaming or deleting a team group checked the group but not its club) is
  fixed now as a chore, apart from this project (done 2026-12-04).

**Stage 2 gate asks — RULED 2026-12-04, all A** (owner's pasted answers on the gate drawing,
https://claude.ai/artifact/AE3jjHuf7HcgGLzouB7MAk):
- **x = A** Stage 2 splits: **2a** (the shared change rule, Manage member's Run or look, landing and orientation, the
  leaks, the audit rows) then **2b** (email a level, for the club and for a lead; `/legal` re-reads its prompt).
- **y = A** a coach's two-step sign-in reset and the club's assistant-approval switch stay owner and admin; a lead
  invites, removes and approves on their own teams.
- **z = A** every club-side team change is recorded in the Audit log, by anyone (details, seasons, coaches, tryouts,
  documents); the owner reads it, a lead does not.
- **aa = A** Accounting and Members are never given to anyone limited to some levels (as Families and Sponsorships),
  refused on the server too; a club that wants a level treasurer makes them a treasurer.
- **ab = A** a lead opening another level's team by link sees the shipped "isn't one of your pages" card naming the
  team's level ("… is in Rep. You run Select…"); the server refuses every read and change.
- **ac = A** the consent IP address comes out of the club's tryout list for everyone; a lead sees the guardian's
  contact as admins do.
- **ad = A** field time is read-only for a lead (their teams' time and the club's permit list).
- **af = A** (2b) one email allowance for the whole club, shared with leads; a lead's window says how many the club
  has sent today.

**Stage 3 gate asks — RULED 2026-12-06, all A as recommended** (owner: "i agree with your recommendations in the drawing",
on https://claude.ai/artifact/EAmzUZZVPvSodqMyBYcSSu):
- **ag = A** ONE order for teams, decided on the server and used by every admin list, picker, filter and export: level
  (the club's order; two in the same place by name; No level last), then age group (youngest first; Age not set last in
  its level), then label (the club's order; no label last), then name (numbers in order, so U9 before U17). Accounting's
  A to Z goes. Lists whose order means something else keep it (Gaps by date, the money worklists by shortfall). The
  screens call the same rule as the server, and the build fails when a list sorts teams on its own.
- **ah = A** before a club checks its age groups, every list uses the same order without the age and label steps: level,
  then name with numbers in order. No Age column, Division as today, nothing else new until the club checks. (Ruling r's
  "lists keep today's order" is read as "nothing NEW appears", not "nine orders stay".)
- **ai = A** "No level" everywhere a team has no level, and every customer-facing "group" that means a level becomes
  "level" in the same build (about 30 strings, the help articles, the two export headings), through `/marketing`.
  Owner call 5 on walk §623 lands here.
- **aj = A** on a phone: the level bands, as on a computer, with the Level pill to narrow. The pill remembers its choice
  per club and per person, on that device, each screen its own; a remembered level that has gone shows All levels
  without a word; No level and Archived are never remembered; the count line says when the list is narrowed ("Select,
  10 of 20 teams"); Add team starts in the pill's level.
  - **aj amended 2026-12-07 (owner, "wouldn't this be better as a multi select?", then "yes, build it now"):** the Level
    pill takes SEVERAL. Nothing ticked = All levels; levels and No level add up; **Archived** sits below a line, is only
    ever ticked alone, and ticking it clears the levels. The ticked levels are remembered (never No level or Archived);
    the count line names up to three ("Senior and Junior, 8 of 11 teams"), past that the numbers alone; Add team starts in
    a level only when that one is all that is ticked. On a phone the boxes rise in the portal's sheet (the 2026-10-18
    convention). Applies wherever the Level pill is, the schedule's included when Session 2 adds it.
- **ak = A** a 40-team list: nothing folds and nothing pages; the Level pill narrows. Revisit with a real 40-team club.
- **al = A** the Teams export and the board report list teams in the screen's order, with "Level" and "Age group"
  columns and full names; the file keeps its Owing and Overdue columns.
- **am = A** Document templates' Applies to: order only (the level as a heading, teams in the one order, full names). A
  template for a whole level or age group goes to `IDEAS_BACKLOG.md`.
- **an = A** one shared "age group or Division" answer for all ten places that decide it by hand (admin, public, coach,
  tournament entry), with no visible change on the coach and public ones (the same words come out).
- **ao = A** "Run by" on a level's band, shown to anyone who can open Rep teams: "Run by Chris Navarro, VP of Rep" (name
  and Title); two people both named; three or more "Run by Chris Navarro and 2 others"; no Title = the name alone;
  someone who may only look, or whose invite is waiting, is never named; a level nobody runs says nothing; a lead sees
  nothing on their own band.
- **ap = A** "limited" becomes its own fact in its own session FIRST (Stage 3a, its own `/review`), the lists after
  (Stage 3b). Visible change: none (Manage member and the Members row read the same as today).

**Stage 3b build calls — RULED 2026-12-06, all as recommended** (owner: "go ahead, all three as recommended", at the
session 1 plan):
- **3b-1** before a club checks its age groups, Rep teams has the NEW row shape (the season said once, the Record column,
  Run by, the shorter rows, Documents only when something waits); only the age layer waits for the check (the Age column,
  the age line, the label as the team, "Age not set"). Ruling ah's "nothing else new" is read as "nothing from the age
  layer": one board, not two.
- **3b-2** the Teams export and the board report gain an **Overdue** column (ruling al said the file "keeps" one; the code
  had none, so it is added, matching the screen's overdue line).
- **3b-3** the walk adds a U9 age group and one U9 team on Milton dev, sees it list first, then archives it (Milton has no
  rep team under U11, so the old "U9 after U17" order can't be seen there otherwise). No seed change.
- Departures argued at the plan, accepted with the go: the twelve (not ten) "age group or Division" places share one
  decision with four outcomes, each keeping its own words; the base team read keeps its name order and every list stops
  trusting it; the schedules' team list (`readClubTeams`) moves to session 2, because the schedule maker breaks ties by a
  team's place in it.

<details><summary>The seven calls as first written (2026-11-24), kept for the reasoning</summary>

- [x] **O1 What the product calls a level.** The club's own word (Level, Tier, Program, Stream, Division) on its
  screens, with one fixed word in the product's own chrome and help? Watch for "Division": tournaments and house league
  already use it for something else.
- [x] *(ruled: ask a)* **O2 A grid or a tree.** A grid (levels × age groups, teams side by side) fits Milton and most clubs, and every
  screen can draw it the same way. A tree (groups inside groups, any depth) fits anything but every screen has to draw
  any depth. Working recommendation: the grid.
- [x] *(ruled: ask h)* **O3 Boys and girls.** A third axis, or levels named "Girls Rep" and "Boys Rep"? Test it on the four-level
  drawing.
- [x] *(ruled: ask i)* **O4 Age groups as one club list.** One list (U7 to U19, each knowing its birth years for a season) shared by
  rep teams, tryouts and tournament entry? Do house league divisions also read it, or stay their own?
- [x] *(ruled: asks j and l)* **O5 What a level lead runs.** Teams, staff, tryouts, schedules and permits for their level: yes in the working
  proposal. Their level's money: reading the club's figure for those teams, or more? Their level's families: a `/legal`
  question first. Can one person lead two levels? (The limit already allows several.)
- [x] *(ruled: ask n)* **O6 The lead on the public site.** Does "VP of Select" with a name show on the public Teams page or the About
  contacts? That puts a person's name on a public page by role, so it is a `/legal` look.
- [x] *(ruled: ask o)* **O7 A tryout for a whole age group** (one U13 Rep tryout that fills Purple and White). Out of scope here, but
  the structure must not make it harder. An idea for `IDEAS_BACKLOG.md` if the owner wants it kept.

</details>

### 7b. Stage 4 calls — RULED 2026-12-08 (S4-1 to S4-7, all A as recommended)

Owner's pasted answers on the Stage 4 gate drawing (https://claude.ai/artifact/2HG1xkvStaEkXU4TTr56vr), every ask **A**.
The drawing is the picture; these entries are the record.
- **S4-1 = A** the home's Teams section is one line per level: the level's name, its team count and birth years ("10 teams ·
  born 2008–2017"), a chip naming the age group when only one is open ("U11 tryouts open", else "Tryouts open"), the line
  opening the Teams page scrolled to that level; "All teams" in the section head. Replaces Club Tier DC-01's tiles. A club
  with no levels gets one line per age group; one with neither levels nor checked age groups keeps today's team list.
- **S4-2 = A** a team with no level reads "Other teams" on public pages, as today. Ask ai ("No level") stays the club's screens.
- **S4-3 = A** ruling p covers Tryouts: under Born in, the age group keeps both teams and the one for that year is marked.
- **S4-4 = A** house league, for a club with both: under a Born in pick its division is a last band, as today; with no pick,
  one quiet line under the count, "Looking for house league? See House league."
- **S4-5 = A** a team with no live season is listed in its place, read from its latest season (ruling b), with no born line
  and no chip.
- **S4-6 = A** under a Born in pick, a team with no birth years shows after the matches, under "The club hasn't listed birth
  years for these teams yet.", in its own level band, not counted as a place.
- **S4-7 = A** a public Level pill beside Born in on Teams and Tryouts: the club screens' several-at-once pill (quiet at rest,
  names up to three, tinted when narrowed) and its phone sheet, in the club's colours; shown only when the page holds two or
  more levels; the choice kept in the web address, not remembered on the device. "Other teams" is a choice when some team
  has none; house league and Archived never are. Both pills apply together (ruling p still marks); the count line reads
  "Girls AAA and Girls AA, 5 of 9 teams" / "1 place in Girls AA for a player born in 2016"; when the two leave nothing, one
  line and "Show all levels". The home's level lines still scroll to the band, not tick the pill.
- **S4-7, Back (2026-12-08, from `/review`; owner: "b"):** a Level pick is undone by the browser's Back **on a computer
  only**. On a phone the address is replaced, as "Born in" does, so Back goes to the page before: a history step added
  after the pop-up list's own Back is one Chrome skips, which would have jumped past the club's site.
- **§643 question 1 = A (2026-12-08):** a club that has not checked its age groups still gets the home's level lines
  (S4-1 holds for it too): they read well before checking (a count and the birth years), and the home does not change
  shape the day the club checks. Its Teams and Tryouts pages stay as before, plus the Level pill.
- **§643 question 2 = A (2026-12-08):** while a level is ticked, the House league band that a Born in year adds is hidden.
- **Drawn, not asked, and not objected to** (carried into the build as drawn): Tryouts gains a computer table with a When
  column; Tryouts rows drop the season when the page line says it once (kept when two seasons are open); the marked row
  wears the club's edge wash with `aria-current`; the age cell is not a door; the full name stays on each row for
  find-in-page and screen readers; Tryouts has no visible page title (the lit tab names it).
- **Milton's two answers (feedback slot):** (1) the VP of Rep runs Rep and the VP of Select runs Select: the level limits of
  Stage 3a fit them as built. (2) A team keeps its players (plus tryout changes) and moves up: U11 Purple becomes U13 White,
  U13 White becomes U13 Purple. Purple is the older birth year, White the younger, so the label follows the year, not the
  team. Start next season already suggests exactly this (`suggestLabel`, ruling t); the team's NAME stays the club's words
  (ruling t), so a Milton team named "U11 Rep Purple" keeps that name on its own page until the club renames it at rollover.

## 8. Architectural decisions (ruled 2026-12-03 with the Stage 0 asks)

- **AD-1 (ruled, REVISED by ask b):** a grid, not a tree: levels (the existing `rep_team_groups`, shown as "Level"), a
  club age list (ages, e.g. U11 = 10 and 11), and an optional label from a club list. **The age group is not stored on
  the team**: it is read from the team's season birth years (`rep_program_years.born_from_year/born_to_year`) against
  the age list and the org's birthday rule. The 2026-11-24 wording below ("a real age group per team") is superseded.
- *(as first proposed)* a grid, not a tree: levels (the existing groups, renamed), a real age group per team, and an
  optional side label. **Rationale:** every list screen can draw a fixed two-layer grid, and the existing group limit
  keeps working unchanged because it already scopes by group. A tree would make every one of the ten-plus readers
  handle any depth.
- **AD-2 (ruled, asks j and m):** a level lead is a limited member who may write within their limit, not a new role.
  **Rationale:** roles already carry capabilities and the limit already exists. A new role would have to be taught to
  every role check in the club side.
- **AD-3:** nothing is parsed out of a team name. **Rationale:** names are the club's words. Milton puts the level in
  the name only so a name standing alone stays unique.

## 9. Findings routed, not acted on

- [x] `DATA_DICTIONARY.md` ~327 says a group limit grants "visibility AND edit"; the code allows reading only
  (`lib/club-team-route.ts:39`). Corrected by Stage 1 on 2026-12-04 (line 335 now says reading only); confirmed at the
  Stage 2 gate. Stage 2's build updates it again when a limit learns to write.
- [x] (Stage 2 gate, 2026-12-04; fixed in 2a) Manage member saves a level limit on an admin or treasurer, audits it, and sign-in
  ignores it (`app/api/admin/members/[memberId]/route.ts:302, 535-573`; `lib/api-auth.ts:375-378`;
  `ManageMemberDialog.tsx:160, 528`). Production: 0 limit rows. A 2a build fix (hide the fold, refuse on the server).
- [x] (Stage 2 gate; fixed in 2a) The club Calendar shows every level's events and tryouts to anyone with Rep Teams
  (`lib/club-calendar.ts:158-166`); the attention summary counts tryouts club-wide (`attention-summary/route.ts:58-79`);
  the levels and labels GETs return every name; club-wide document templates are reachable by a limited member
  (`document-templates/[templateId]/route.ts:17-20`). All 2a.
- [x] (Stage 2 gate; fixed in 2a, 21 actions) No club-side team change writes the Audit log (details, seasons, coaches, tryouts, documents);
  Privacy Policy §3 says we record "who changed a roster". Ask z.
- [x] (Stage 2 gate; fixed in 2a, the "is in Rep" card) Another level's team answers 403 (`lib/club-team-route.ts:99-100`), another club's 404; the
  screen says both at once. Ask ab.
- [x] (Stage 2 gate; fixed in 2a) The team page's "What the club sees" panel lists money powers and Families lines a lead can't use;
  the team page and Rep teams hide the club's money figure unless Accounting, though the server answers it
  (`canOpenRepMoney`). 2a.
- [ ] (Stage 2 gate, not this project) Accounting holders: team-ledger reads return a coach's book entries
  (`app/api/admin/accounting/ledgers/**`); `team-budget-items` isn't narrowed to a limited member's levels. For the
  coach-money owners, not Stage 2.
- [x] (ticked at the close, 2026-12-08: folded into Stages 1 and 2) Parked S2-07 and S2-08 in `CLUB_TIER_PRODUCTION_READINESS_PLAN.md` ~670 move here (Stages 1 and 2). That plan's
  line points here once this plan is accepted.
- [x] (Stage 0 census, 2026-12-03) Add team (`app/api/admin/rep-teams/teams/route.ts` ~135) writes `groupId` without
  checking the group is the org's; the PATCH checks. Ask q = A: fixed as a chore, committed with Stage 1 (2026-12-04);
  mig 596's trigger backs it in the database.
- [x] (census) The schedule engine reads a team's age from its NAME (`ageOf(name)`, `lib/club-schedule-engine.ts`
  ~353, 420, 976, 1765), against AD-3. Done in Stage 1 (2026-12-04): ordered by the live season's birth years (`clubTeamAge`).
- [x] (census) Accounting orders groups A to Z (`teamsByGroup`, `lib/club-team-needs.ts` ~75; Accounting Teams filter);
  every other reader uses `display_order`. Fixed by Stage 3b session 1 (2026-12-06): `teamsByGroup` retired, Accounting
  reads the one order.
- [x] (census) ~30 copies of the owner-or-admin write rule (`lib/club-team-route.ts:39` plus inline copies under
  `app/api/admin/rep-teams/**` and 7 screen `canWrite` flags): Stage 2's real size. Done in 2a: one per-team rule; the
  club-wide actions stay owner and admin.
- [x] (walk) There is no club-wide admin tryouts list and no budget group column (§6 Stage 3 named both). Stage 3's
  list corrected in the drawing's tab 5.
- [x] (Stage 1 gate, 2026-12-04) Renaming or deleting a team group checked only the group's id, not its club
  (`lib/db.ts` `updateRepTeamGroup` / `deleteRepTeamGroup`). Ask w = A: fixed 2026-12-04 as a chore, both scoped to the
  club, a 404 for another club's group, guarded in `tests/unit/club-stage2-server-guard.test.ts`.
- [x] (Stage 1 review, 2026-12-04) The new changes to levels, age groups and labels are audited but not listed in Members ›
  Audit log (`AUDIT_LOG_ACTIONS`, `lib/member-audit.ts`): owner call 4 on walk §623 = add now; listed 2026-12-04 (twelve
  actions, sentences, a "To" of Levels / Age groups / Labels). Browser look owed.
- [x] (Stage 1 review) Accounting's and the club schedule's lists still say "group" / "No group" (pinned by their guards):
  Stage 3, which redraws them (owner call 5 on walk §623, ruled 2026-12-04: rename WITH Stage 3, not now). Done in 3b.
- [x] (Stage 1 review) One "what to show for this club team" function would replace the ten hand-made "checked ? age group :
  Division" choices (`/simplify` altitude): done in Stage 3b session 1 (`ageOrDivision`, twelve places). The label rule is soft (a birth-year edit, a re-aged age group or
  two saves at once can make a pair); the dictionary says so.
- [ ] (walk, another project) The Summer 2027 field-time schedule on Milton dev reads "0 teams" with 147 slots handed
  out. Not this project's; for the scheduling project.

## 10. Words for /marketing

> Customer-visible wording written during a build, settled in ONE `/marketing` pass per stage, before the walk.
- [x] **Stage 1, settled 2026-12-04** (one `/marketing` pass; every string lives in `lib/team-structure-words.ts`, the
  route refusals beside their routes, the reasons in `lib/team-age-group.ts`). Changed by the pass: "1 team with birth
  years fits an age group" (was "The 1 team…"); "…have no age group yet and list under “Age not set”" (was "have none
  yet"); "Every team list now uses them" (was "reads them"); "Until you use it, team lists stay as they are" (was "every
  team list keeps its order"); "…so U13 can be renamed or have its ages changed, but not deleted" (names the age group);
  "Add birth years to start the team’s 2027 season now, the same as “Start the first season” on its page. Leave them
  empty to start it later."; the label clash "U13 Rep already has a Purple team (…)"; "Rep has 1 team. Move it to another
  level first" (it/them by count); the roll's warning "The new season started, but the team’s label wasn’t changed.
  Change it in Team details."; Add our teams' "Its birth years need to fit an age group to enter."; and a one-spelling
  breach fixed — five team-route refusals still said "team group" ("Choose a level, or none.", "That level isn’t one of
  this club’s.", "You can move a team only into a level you manage."). Everything else kept as written.
- [x] **Stage 2a, settled 2026-12-04** (one `/marketing` pass; every string in `lib/level-lead-words.ts`, the audit sentences
  in `lib/member-audit.ts`). Changed by the pass: the not-your-level card "The club’s owner and admins can open it." (was "An
  owner or admin of the club…"); Accounting's row "…the club’s books and bank accounts belong to the whole club." and both
  refusals in the Sponsorships shape ("…, because …. Remove the team limit first."); the level delete "Can’t delete Select
  yet. Dana is limited to it. Change their levels in Manage member first."; "Only the club’s owner and admins can archive…"
  and "…can reset a coach’s two-step sign-in." (both missing "can"); the 503 "…, so nothing was deleted. Try again."; the
  403 "This team isn’t in one of your levels." (was "a level you have"); audit "Removed Dana as a coach" / "Removed a
  coach"; a member's levels "Limited to Select, runs the teams" / "…, looks only" / "No longer limited to some levels" /
  older rows "Levels limit changed", legacy label "Member’s levels changed"; one invite action renamed `withdrawn` (the
  log's guard keeps "cancel" for billing). The team page line is "What the team owes the club" (the pass proposed "Owed to
  the club by this team"; the list it sits in is noun phrases). Everything else kept as written.
- [x] **Stage 2b, settled 2026-12-05** (one `/marketing` pass; strings in `lib/families-words.ts`, `lib/club-group-email-words.ts`,
  `lib/level-lead-words.ts`). Changed by the pass: the lead's statement opens "Sends one email to each family on Select’s
  teams this season, from …" (was "Goes to the families on …"); the sent list's To reads "Families · Select" (was "Level ·
  Select") and "Coaches · Select" (was "Select coaches", which a level named Rep would have made "Rep coaches"); Manage
  member's lines "Can email the families and coaches of the levels they run, from the club, and read the emails sent to those
  levels. With Communications off, they can’t email anyone." and "With Look only, they can’t email families or coaches.
  Choose Run the teams under Rep teams to let them email their levels."; the Run line gains "With Communications on, email
  their families and coaches." (the session's wording: call 1 makes a bare "Email Select’s families" untrue). "Pick a level."
  (family window) and "Choose a level." (coach route) each keep their own file's verb. Everything else kept as written.

- [x] **Stage 3b session 1, settled 2026-12-06** (one `/marketing` pass; strings in `lib/team-list-words.ts`, the lead's
  count in `lib/level-lead-words.ts`). Kept as written: the season line "2027 season", the row chips "2026 season" / "No
  live season" / "No season yet", "3 to sign", the count "Select, 10 of 20 teams" / "Archived, 2 teams", "Run by Dana
  Whitfield, Select Director" / "… and Sam Ortiz" / "… and 2 others", the Level pill ("Level", "All levels", "No level",
  "Archived", with counts), the headings, the export's Level / Age group / Overdue, "$356.25 of $712.50 collected", a
  lead's "10 teams in Select". Changed by the pass: "3 to sign" is said in full on hover and to a screen reader, "3
  documents waiting to be signed" (an admin could read "to sign" as their own job; families sign). Removed: two unused
  strings ("Show teams in", and a "Division" heading — Division is the tournament and house-league word). "Age group" and
  "Level" now have one home (`team-structure-words.ts`).
- [x] **Stage 3b session 2, settled 2026-12-07** (one `/marketing` pass, rulings ag–ao). All 15 new or changed strings kept as
  written: the schedule fallback "A level", "Each level gets …", "… so no team takes its time early.", "Facilities for a
  level", "take 7% off a level or a team", "By level", the Level filter and its "All levels", "No level", the gaps line
  "kept for a level Purple isn’t in", the coach trade refusals "kept for another level", the API refusals ("… names a level
  that isn’t the club’s.", "One or more levels aren’t this club’s."), the export's "Level" and "Age group", "A team outside
  your levels", New allocation's "Bill every U11 team in Rep" and "2027 Season for every team below", the hub's "20 teams in
  2 levels". Changed after the pass on its note: the public-site row drops "in your levels" ("Your 8 teams, each with its
  tryout state"). A one-spelling grep found no customer-facing "group" meaning a level left.
- [x] **Stage 3b item 4 (the team pickers), second and third sittings, settled 2026-12-07** (one `/marketing` pass). All four
  kept as written: the quiet count at the end of a level heading in a team tick list ("Rep 11 teams", "Select 1 team",
  `levelTeamCount`, also on Add our teams' level rows); Schedule send's band row "Rep · 11 teams" (the existing
  `bandCaption`: a list band keeps its dot, a dropdown heading keeps its spaced quiet count, two places, not drift); the
  permit window's Team placeholder "Choose a team" (was "Loading…"; the schedule and permit family says "Choose"); the
  trophy case's "Type a name", now last below a line (same words, new place). Known split, not changed: "pick a team" is
  "Choose" in the schedule, permit and template files and "Pick" in trophies, sponsorships and families, each file keeping
  its own verb; one phrase is the owner's call. **Ruled 2026-12-08 (§638 question 1, A): "Choose a team" everywhere**,
  changed in trophies, sponsorships and families the same day. **Then Email families' several-teams words too (owner
  2026-12-08):** "Choose the teams", the box "Choose teams" and "Choose at least one team.", with its help article. Walk
  §636's text keeps "Pick teams", as walked. **And the team refusals (owner 2026-12-08):** "Choose the team the permit is
  for.", "Choose the team again." (permits) and "Choose the teams again." (a schedule's rules).
- [x] **Stage 4 words (/marketing, 2026-12-08)** (public Teams, Tryouts and home; strings in `lib/club-public-team-list.ts`).
  All kept as written; nothing changed by the pass.
  - `houseLeagueLine` "Looking for house league? See House league." KEEP: the link names the tab as it is spelled
    ("House league", home section and `/league` title); lower-case in the question, as a family would say it.
  - `undatedLine` "The club hasn’t listed birth years for these teams yet." KEEP: plain, no blame, "birth years" is the one
    spelling on every public page.
  - Home line "10 teams · born 2008–2017" KEEP: lower-case "born" after the dot is the existing `joinSub` rule
    (`lib/club-born-public.ts`); the age run's own "Born 2016–2017" starts a line, so it keeps the capital.
  - `HOME_TEAMS_WORDS` "U11 tryouts open" / "Tryouts open" / "All teams" KEEP: "Tryouts open" is the chip every other
    public page already wears; the age group in front of it reads naturally in lower case.
  - `PUBLIC_LEVEL_WORDS` "Level", "All levels", "Show all levels" KEEP: the first two are the club screens' own words.
  - `placesIn` "1 place in Girls AA for a player born in 2016" KEEP: the existing "3 places for a player born in 2014"
    with the levels added. Past three names the levels drop and the existing sentence returns, which is the same limit the
    pill itself uses to name them.
  - `nothingLeft` "No places in Girls AAA for a player born in 2019." KEEP (past three: "…in these levels…"): matches the
    existing "No places for a player born in 2019." and its full stop; "Show all levels" is the way out, as "Pick another
    year." is there.
  - Count line "Girls AAA and Girls AA, 5 of 9 teams" KEEP: the admin's `narrowed`, same sentence on both sides.
  - Tryouts' When column KEEP: "When" already heads the date column in the budget tables and the team schedule's detail rows.
  - One-spelling grep: no competing "birth years" (only "Player birthdates" on a tournament form and "Birth date not on
    file" on a child's page, both other subjects), no "No level" or "team group" on a public page ("Other teams" holds).

## Progress

- 2026-12-08: **CLOSED by the owner** ("you can close the project now"). Not done at the close, carried as one line under
  Chores in `TODO.md`: the release of Stages 3 and 4 (migration 605 before the code), the owner's two looks (the Audit
  log's team and level rows; the e14167a7e fixes), the next Privacy Policy version's roster/schedule wording, the
  signed-in family view's own team order. The §9 team-ledger read is its own chore line.
- 2026-12-08: walk §643 passed 34 of 34, both questions A (§7b). Stages 0 to 4 are all complete; closing the project is
  the owner's word.
- 2026-12-08: Stage 4 built on dev, all three sessions (the public Teams page, Tryouts and the home's Teams section on the
  one order; Born in marks; the Level pill in the address); `/marketing`, `/docs`; walk §643 published. No migration.
- 2026-12-08: walks §636 (50 of 50) and §638 (48 of 48) passed; their follow-ups reviewed and committed (e14167a7e,
  8ae764713, 48909f4f2). Stage list ticked to match: Stages 0 to 3 complete, Stage 4 open.
- 2026-12-07: Stage 3b item 4, the team pickers, built on dev (three sittings, all 22 lists): levels as headings, a tick
  on a level, type to find past seven, the phone sheet, the trophy case; `/marketing`, `/simplify`, `/review` (9 fixed),
  `/docs`. No migration. Walk §638 owed.
- 2026-12-07: Stage 3b session 2 items 1–3 built on dev: every other admin team list on the one order, "level" for every
  "group" that means one, the mid-season edges; `/marketing`, `/simplify`, `/review` (8 fixed), `/docs`. No migration.
  Item 4 (the team pickers) is its own session.
- 2026-12-06: Stage 3b session 1 built on dev: the one order and its guard, Rep teams and Accounting › Teams redrawn,
  the Level pill, Run by, the exports' Level, Age group and Overdue columns, one "age group or Division" decision in
  twelve places. No migration.
- 2026-12-06: Stage 3a built on dev: migration 605 ("limited" is a fact the club sets, read with the rows), sign-in and
  every reader (two list leaks closed, one live), the writes in a fail-closed order, three other role paths; `/review`
  (no widening; 2 fixed); walk §630 published, PASSED 14/14 the same day. No visible change.
- 2026-11-24: logged from the Milton demo. §2 checked against the code. Nothing drawn, nothing built.
- 2026-12-04: Stage 1 gate (Session A): items settled in code, `/db`, gate drawings; asks 4, v, w ruled A. Stage 1 built on
  dev (Session B): migration 596, the age read, the two windows, Add team's first season, the roll's landing, every reader;
  `/marketing`, `/simplify`, `/review`, `/docs`; walk §623 published.
- 2026-12-04: Stage 2a built on dev (Session B): migration 598, the one change rule, Manage member's Run or Look only, a lead's
  screens, the leaks, 21 audit actions, the consent IP out; the level-delete hole found and closed; `/marketing`, `/legal`,
  `/docs`, `/simplify`, `/review`; walk published.
- 2026-12-05: Stage 2b built on dev: calls 1–3 ruled (all the recommendation), the level audience, the lead's seat and
  door, a level's coaches, the windows, Manage member; `/marketing`, `/simplify`, `/review`, `/docs`, `/legal`; walk §628
  published. No migration.
- 2026-12-04: Stage 2 gate (Session A): who a lead is, the 59-copy census, leaks, carried items, the level email and
  money reads, `/legal`, live captures as a limited member on dev; one drawing, eight asks (x to af). Nothing built.
- 2026-12-03: Stage 0 drawn (walk of Milton on dev at 390 and 1280, code census, end state of every surface, 21 asks).
  Nothing built. Awaiting rulings.
