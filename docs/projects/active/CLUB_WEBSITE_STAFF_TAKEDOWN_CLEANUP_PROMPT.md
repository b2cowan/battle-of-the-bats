# Club Website · staff take-down windows: the cleanup follow-ups (prompt for a new chat)

Written 2026-12-09 at the end of the Session 2 `/simplify` pass (Club Website Stage 8 follow-ups, Phase D). These are the
items that pass found and deliberately left alone, because each one reaches past Session 2's own change.

**Start only after Club Website Stage 8 follow-ups Session 2 is committed** (check `git log` for "Session 2" / "take-down",
and that `app/platform-admin/orgs/[id]/SiteItemTakedownWindow.tsx` and `lib/club-site-staff.ts` are tracked and clean). Until
then those files are another session's uncommitted work, and this one would edit them under it.

---

Paste this into the new chat:

> Read and follow docs/projects/active/CLUB_WEBSITE_STAFF_TAKEDOWN_CLEANUP_PROMPT.md.
>
> Goal: the three staff take-down windows in the support console (photos, Instagram, News post or trophy) share one set of
> parts, the club record stops loading three full lists just to decide whether to draw three links, and the club's screens
> recognise our hold by a marker rather than by the wording of a database message. Nothing a club or a staff member sees
> changes.
>
> Rules for this chat: PM UX summary first (say plainly that nothing visible changes and what could break), then the plan,
> and wait for my go before any code. Say out loud anything in this prompt that disagrees with the code. Other sessions
> share this working copy and dev: stage explicit paths only, commit shared files through a private index with HEAD
> recorded first and a compare-and-swap update-ref, check `git show --stat HEAD` after, no commit without my word, no
> Co-Authored-By line.

## The items

### 1. One kit for the three staff windows (behaviour-neutral)

The same pieces now exist three times, near line for line:
- **Client:** `Frame`, `WhyField`, `Choices`, `post()`, the `use…Door` hook (`usePhotoDoor`, `useInstagramDoor`,
  `useSiteItemDoor`) and `dayWords`, in `app/platform-admin/orgs/[id]/PhotoTakedownWindow.tsx`,
  `InstagramSwitchWindow.tsx` and `SiteItemTakedownWindow.tsx`.
- **Server:** `REASON_MAX`, `Actor`, `Fail`, `reasonOf` (`cleanReason` in the photo file), `SAY_WHY`, `GONE`, `requestOf` /
  `openRequestOf`, in `lib/club-photos-staff.ts`, `lib/club-news-instagram-server.ts` and `lib/club-site-staff.ts`.

Move each into one shared module (client parts beside the windows; server parts in `lib/`), and have all three import them.
**No word changes**: every title, button, hint and error stays exactly as it is (diff the rendered strings). The windows
were drawn from the shipped code because the staff console asks for a sign-in code, so the owner walks all three after.

### 2. A lighter door check on the club record

The club record's Access tab decides whether to draw each of the three take-down links by loading that door's full list
(every showing photo; every News post with an Instagram post; every News post and trophy with its words). It does this on
every club record view and again after every step (the shared `photoVersion` counter). Give each door's GET a cheap answer
for the link (for example `?probe=1` returning `{ door }` from counts) and keep the full read for when the window opens.
**All three doors together**, so they stay one pattern. Rename `photoVersion` if it now serves all three.

### 3. The hold refusal, recognised by a marker (needs a migration)

`isHoldRefusal` in `lib/club-site-holds.ts` matches `check_violation` plus the wording of the hold triggers' messages
(mig 623). A guard in `tests/unit/club-site-staff-hold-guard.test.ts` pins the wording today; a marker is sturdier. Write a
new migration (check `ls supabase/migrations` for the next free number; it runs after 623) that re-creates
`news_posts_staff_hold` and `club_trophies_staff_hold` raising with a distinct marker (a `HINT` such as `club_site_hold`,
or a custom SQLSTATE), and have `isHoldRefusal` read that. Run `/db` on the shape first; apply to dev only on my word; in
the same unit of work update `DATA_DICTIONARY.md`, run `npm run refresh:snapshots` and add a `MANUAL_PROD_STEPS.json`
entry ordered after 623. Update the guard so it checks the marker. Re-run `tests/sql/club-site-staff-hold-fixture.sql` on
dev (8/8).

### 4. Check, then report: `consoleDay` given a day key

`consoleDay` in `lib/console-dates.ts` runs `orgDayKey` on its input to decide whether to print the year. Given a bare day
key ("2027-01-01") rather than an instant, that reads it as UTC midnight and shifts it to the day before in Toronto, so a
January 1 date would print with the wrong year decision. The new window avoids it with its own `dayWords`. **Find every
caller that passes a day key** and report; fix the helper (treat a `YYYY-MM-DD` input as the day itself) only if a caller
does, and say which screens that touches.

### 5. Small: the trophy inbox's refusal words

`components/admin/kit/club/trophies/TrophyInbox.tsx` maps `held` by hand where `TrophyWindows.tsx` has `refusalWords`.
Share one, if it stays simple.

## Not in this work

- Anything that changes what a club or a staff member reads, or how the hold behaves.
- The audit writes staying in the routes (all three routes do it the same way; leave it).
- Phase E (a club taking a sealed record off its site).

## Closing steps

`/review` on the diff; `npm run verify:changed` and `npm run typecheck` (shared modules change); no `/design`, `/legal`,
`/marketing` or `/docs` unless a word or a screen changed (it should not). Hand me a short walk of the three staff windows
and the club record's Access tab (one action per step, exact logins, a Copy-summary button), not marked passed. Records: a
line in the Owner QA Ledger; no board change (this is part of the Club Website project).
