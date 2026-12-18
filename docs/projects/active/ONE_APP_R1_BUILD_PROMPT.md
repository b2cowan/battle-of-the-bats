# One app — Release 1: Today, the Inbox, then Schedule

Four pieces, in this order. Each is its own go and its own fresh chat. Paste one line:

1. "Execute Session 1 of docs/projects/active/ONE_APP_R1_BUILD_PROMPT.md" (Today and the Inbox)
2. "Execute Session 2 of docs/projects/active/ONE_APP_R1_BUILD_PROMPT.md" (followers' alerts in the Inbox)
3. "Draw the Schedule screen from docs/projects/active/ONE_APP_R1_BUILD_PROMPT.md" (drawing only; ends with asks)
4. "Execute Session 3 of docs/projects/active/ONE_APP_R1_BUILD_PROMPT.md" (Schedule and the final bottom bar; needs 3 ruled)

**The go:** the owner asked for this prompt on 2026-12-16 after ruling the drawing. Pasting a line is the go for that
piece only. No commit, push or release without the owner's yes.

## Ruled (owner, 2026-12-16; binding)

Drawing: [ONE_APP_R1_TODAY_INBOX_DRAWING.html](ONE_APP_R1_TODAY_INBOX_DRAWING.html)
(<https://claude.ai/artifact/1KeGSMgQZEfM75FnkVxkor>). Where a ruling differs from the drawn recommendation, the ruling wins.

1. The signed-in bar ends as **Today · Schedule · Inbox · Account**. Scores loses its tab to Schedule.
2. The app opens on **Today** for everyone signed in, including someone with one team. The browser keeps landing as now.
3. **Followers' alerts are saved** and listed in the Inbox.
4. The signed-out bar stays **Home · Scores · Sign in**.
5. The red number on Inbox **counts everything unread**, not only what needs you.
6. Two or more hats see **one "Needs you" list**, then what is next by time. Not a block per team or club.

**Until Session 3 the signed-in bar reads Today · Scores · Inbox · Account**, so a release between sessions never shows a
half-built Schedule.

## Read first

`ONE_APP_PLAN.md` §6 and §9; `ONE_APP_PM_BRIEF.md`; `CLAUDE.md`'s season rules; `docs/agents/design/` navigation and
notice standards. The drawing's HTML is the layout; it is hand-drawn in the app's colours, so **build from the shipped
components**, not by copying its markup.

## The map (read 2026-12-16 by a helper: a lead, open the lines before building on it)

- **Bar:** `components/consumer/ConsumerNav.tsx` (`ALL_TABS`, badges keyed by address, signed-out "Sign in" tab), mounted by
  the consumer layout, coach journey chrome, root layout (tournament) and coach portal shell. Warm skin and route sets:
  `lib/consumer-routes.ts`. New top-level addresses also need `lib/reserved-slugs.ts`.
- **Landing:** `lib/auth-destination.ts` (one workspace → straight in), `lib/app-front-door.ts` + `proxy.ts` (the app's `/`),
  `app/page.tsx` (`/?source=pwa`), `lib/login-destination.ts` (after sign-in). Guard: `app-store-no-plans-guard`.
- **Notices:** `lib/notify.ts`, `app/api/notifications/route.ts` (reads **one bell at a time**: a club, or the free coach's),
  `lib/notification-bell-scope.ts`, `lib/needs-attention.ts` (self-clearing), `components/notifications/*` (feed, opened
  notice; `portal` is only `'coach' | 'admin'`), `lib/notification-view.ts`.
- **Followers:** `lib/fan-notify.ts` (push only, nothing stored), `fan_follows`, `lib/follow-feed.ts`, plan gate
  `fan_score_alerts`.
- **"Needs you" and "next":** `lib/coach-next-event.ts`, `lib/coach-team-masthead.ts`, `lib/coach-overview.ts`,
  `lib/lineup-analysis.ts`, `lib/club-team-needs.ts`, `app/api/admin/club-brief`, `app/api/admin/attention-summary`,
  `app/api/admin/tournament-worklist`, `lib/league-morning.ts`, `app/api/official/[orgSlug]/score`. All per club or team.
  `lib/family-home.ts` is the one existing by-person read (families, switched off).
- **Hats:** `getUserAccessContexts` in `lib/user-contexts.ts`; signed-in Home: `app/api/consumer/home`,
  `components/consumer/HomePersonalization.tsx`.
- **"Home" rows in the phone sheets:** `CoachesBottomNav`, `CoachFreeBottomNav`, `AdminKitBottomNav`; order pinned by
  `nav-standard-guard` and two coach bar tests.

## What every session keeps to

- **Nobody sees more than their role already shows.** Today and the Inbox gather what a person can already open, place by
  place, with the same role checks and money-visibility filtering. A person removed from a team or club gets nothing from
  it. A team with no live season adds nothing to Today. Prove it with tests across two clubs and two roles.
- **One rule per fact.** Reuse the read that already decides what needs someone, what is next and what is unread. No second
  copy of those rules for Today.
- **A row only where a read can fill it.** "Families haven't answered" and "dues received" have none: leave them out. List
  anything else drawn that you can't fill.
- **The portals don't change**: their bars, their bells and their counts stay as they are, apart from the door rename below.
- One request fills Today and one fills the Inbox; a phone never fans out per team. Measure with a person in several clubs.
- Phone first, 44px targets, warm and dark, times as `formatTime()` writes them, one spelling per word.
- Writes are awaited (the host drops work left running after a reply).
- Other sessions share this working copy (store-ready may be running): explicit paths only.
- Each session ends with: `/simplify`, `/review`, `/docs`, `npm run typecheck`, `verify:changed`, the layout check on the
  new and touched screens, the board line in the same commit, and a checkable walk (20 to 50 boxes, one action a step,
  exact test logins, Copy summary) at phone width in the browser and on the Android app.

## Session 1 — Today and the Inbox

**Today** (signed-in only)
- "Needs you": one list across every hat, filtered by the person's job, each row opening the exact place and leaving once
  done. Coaches, club admins, organizers, scorekeepers and officials each get what their existing reads already compute.
  Pending invitations are a row here too.
- "Next": the soonest event as a card (time, place, attendance as staff marked it; "not marked", never "hasn't answered",
  while families are off), then the following ones. A live followed game shows its score first.
- "Your teams" / "Your places" / "Following", then the quiet-day state: says nothing needs you, leads with the next thing.
- A search button at the top reaches find (today's Home stays at its address for that).
- **Before removing Home from the signed-in bar, list everything signed-in Home does today** and give each a place on Today
  or through search. Report anything without one and ask; don't drop it.

**Inbox** (signed-in only)
- One list from every club plus the free coach's bell: "Needs you" pinned, then by day; each row names its sender;
  Unread/All, mark all read, and the settings button to the existing alert settings.
- A tapped row opens in place with the existing opened notice and is marked read; going there is a second, named tap.
  Where a notice leads is decided per row by which bell it came from.
- The empty state is the drawn one, without the sentence about followers' alerts being lost if Session 2 has shipped.
- **Badge: every unread notice across all of it** (ruling 5). A "Needs you" notice that has been read but not done stays
  pinned and no longer counts.

**Bar and doors**
- Signed in: Today · Scores · Inbox · Account (interim). Signed out: unchanged. Invitations keep a visible badge (on
  Today, where Home's was).
- **The app** (store app and installed web app) opens on Today for everyone signed in, including after sign-in unless the
  person was heading somewhere specific. **A browser lands as it does now.**
- In the coach and admin phone sheets the "Home" row becomes "Today", and so does any other door that reads "Home" and
  leads to the signed-in Home. Update the pinned tests deliberately.
- Reserve the new addresses, after counting any existing club that already uses them (counts only on production).
- **Desktop is not drawn.** Recommended and buildable: the same four destinations in the top bar, one column of content.
  List it as an owner call in the walk.

## Session 2 — followers' alerts in the Inbox

- **Run `/legal` first**, on what is stored about a follower, for how long, what the Privacy Policy must say, and whether
  a new policy version and notice are needed. Never reuse a served version date.
- **Ask before building:** should an alert be saved for a signed-in follower who has not switched phone alerts on?
  Recommended yes, following their per-team alert choices; otherwise their Inbox stays empty.
- **Ruled (owner 2026-12-18):** yes, save for a signed-in follower with phone alerts off (the account's Scores and News
  switches still apply; they are account-wide, not per team); keep each row **90 days**. `/legal` review:
  [ONE_APP_R1_FOLLOWER_INBOX_REVIEW.md](../../agents/legal/ONE_APP_R1_FOLLOWER_INBOX_REVIEW.md) (7 MUSTs, the policy words).
  A paused account saves nothing, as the staff bell does.
- **Built 2026-12-18** (migs 661 on dev, 662 held for the owner's yes). Walk:
  [ONE_APP_R1_S2_WALK.html](ONE_APP_R1_S2_WALK.html) (<https://claude.ai/artifact/XnvJXHMeBpmNcRyt4QYh7e>), 42 boxes.
  Owner rulings 2026-12-18, all yes: the nightly clean-up job (mig 662, its own commit), the policy words (in the next
  version's draft, OPENING_EMAIL_POLICY_VERSION_DRAFT.md), the table's two access rules (accepted, its own commit).
- Signed-in followers only. Saved for what is already sent: scores, schedule changes, playoffs, champions, announcements,
  under the same plan gate and alert choices as sending.
- **One row per game**: a newer score replaces it and marks it unread again, so a game counts once on the badge.
- **A follower's alert never appears in a portal bell or its count**, even for someone who also runs that club. Decide where
  it is stored with that as the test.
- Account deletion and club deletion remove the rows; the data dictionary and snapshots move in the same commit; migration
  applied to dev and listed as owed for production.

## Schedule drawing (before Session 3)

Phone size, through `/design`, ending in asks with recommendations. It must answer: what Schedule holds for each hat (team
events, followed teams' games, tournament days, club events for staff); filtering by team or person; **where Scores lives
inside Today** now that signed-in people lose that tab; and the desktop version. Leave room for families (release 2)
without drawing their replies as part of this build.

## Session 3 — Schedule and the final bar

Build what was ruled from that drawing, move Scores into Today as ruled, and switch the signed-in bar to
**Today · Schedule · Inbox · Account**. The signed-out bar does not change. Same season rule: a closed season adds nothing.
