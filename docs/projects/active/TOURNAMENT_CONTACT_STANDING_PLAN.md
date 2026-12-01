# A tournament's contact must be someone with access — Implementation Plan

> **Status:** the project's status lives on the board (Tournament follow-up fixes, item C1). This plan holds the steps.
> **Created:** 2026-11-30 · **Branch:** dev · **PM brief:** `TOURNAMENT_CONTACT_STANDING_PM_BRIEF.md`
> **Parent:** `TOURNAMENT_FOLLOW_UPS_PLAN.md`; from Public tournament pages, Ask 12 (closed 2026-11-30). Routed here by the owner 2026-11-29
> (`PUBLIC_TOURNAMENT_EMAIL_LOOK_BUILD_PROMPT.md`, Part 3 notes).

## Goal

A tournament's chosen contact, and a division's, is used only while that person can actually sign in to the
organization. While they can't, every email, page and alert behaves as if nobody was chosen, and the organizer is told.

## The premise, corrected (checked 2026-11-30)

The defect was recorded as "a contact member who has **left** the organization stays the contact". **Removal does not
do that.** `tournaments.default_contact_member_id` and `divisions.contact_member_id` are foreign keys to the member row
with `ON DELETE SET NULL` (dev and prod constraint snapshots), and removing a member, cancelling or declining an
invitation, the run-out invitation sweep and the platform account delete all delete that row.

The gap is a person whose row **survives**:

| Case | Today |
|---|---|
| Suspended | Stays the contact. No warning at suspend (`ManageMemberDialog.tsx`, the suspend question) |
| Invited, never accepted | Selectable in Event settings and Divisions (neither list filters status) and used at once |
| Role changed to one the list doesn't offer | Stays the contact (ruled to stay, ruling 1); the Event settings box has no matching option, which is the part to fix |

No reader checks status: `readTournamentContactChain` (`lib/db.ts:1875`) and `getMemberEmail`
(`app/api/register/route.ts:133`) read the member row by id only. So a suspended person's sign-in address is printed on
the public pages (when "show on public" is on) and in coach emails, receives replies, and receives **new-registration
alerts carrying the registrant's details**, whatever the two switches say.

**Size today (counts only, 2026-11-30):** production, 3 tournaments, all 3 contacts are owners, none suspended,
invited or typed-only. Dev, 74 tournaments, 33 chosen contacts, none suspended, invited or on another role.
Nobody is affected today.

## Rulings (owner, 2026-11-30: "both as recommended")

1. **Only someone who can't sign in stops being the contact** (suspended, or never accepted). A role change keeps
   them, and the settings box shows them by name.
2. **The pick comes back on reinstatement.** Nothing is erased; the rule is read at send time.

The build waits for its own go.

## Phases

One build session and a short walk. No database change, no plan gate (every plan).

### Phase 1 — One rule, read everywhere
- [ ] One helper: "the sign-in email of this member id, if they belong to this organization and are active" (no role
      test, ruling 1). Org-check it too: the chain filters by id only.
- [ ] `readTournamentContactChain` (`lib/db.ts`) uses it (covers team emails, receipts, public pages, coach portal, the
      settings reply line). Keep `strict` throwing on a read error.
- [ ] Registration alert (`app/api/register/route.ts`) uses it for the tournament contact **and** the division contact.
- [ ] The draft board's "Who teams can write to" (`app/api/admin/tournament-dashboard/route.ts:862-879`, and the
      source it is given) uses it, so it never names a contact the emails skip.
- [ ] Grep `contact_member_id` / `default_contact_member_id` for any other reader before closing.

### Phase 2 — The organizer can see it
- [ ] Event settings (`.../tournaments/settings/event/page.tsx`): offer only eligible people; a stored pick who isn't
      (or whose role isn't listed, e.g. an owner) still shows by name, marked, with an amber line naming where replies
      go. Today an unlisted stored id has no option, so the box falls to the "(owner)" entry (React select behaviour,
      read not run), which can name a different owner. All 3 production contacts are stored owners.
- [ ] Divisions (`.../divisions/page.tsx:64`, `DivisionRecord.tsx`): same status rule.
- [ ] Member list read supplies `status` to both screens (confirm the GET already returns it).
- [ ] Suspend question: when they are a contact, say how many tournaments and divisions, and where replies go meanwhile
      (reuse the impact GET in `app/api/admin/members/[memberId]/route.ts`).
- [ ] Removal question: "those go back to the tournament's default contact" is wrong for a tournament (it **is** the
      default contact; it falls back to the owner). Reword both halves.
- [ ] ⚠ The member route and `ManageMemberDialog.tsx` carry another session's uncommitted work (2026-11-30): wait for
      that commit or partial-commit around it.

### Phase 3 — Close
- [ ] Guard: extend `tests/unit/tournament-email-look-face.test.ts` (or its sibling): suspended and invited contacts are
      skipped by the chain and the alert; reinstated ones return.
- [ ] `/marketing` (words below), `/docs` (`lib/help-content/tournaments.tsx`, contact and reply paragraphs), `/legal`
      re-read of `docs/agents/legal/CASL_TOURNAMENT_EMAIL_LOOK.md` finding 6 (it repeats the "has since left" wording),
      `/review`, layout check on the two screens if changed.
- [ ] Short owner walk (suspend a contact, read the settings line, register a team, reinstate).

## Words for /marketing
- [ ] The marked name in the contact box (suspended / invitation not accepted) — Event settings, Divisions — organizers
- [ ] The amber line under it — Event settings — organizers
- [ ] The contact sentence in the suspend and removal questions — Members — owners and admins

## Architectural Decisions
- **Decide at read time, don't clear data.** One place covers every way of losing access, including ones added later,
  and reinstating restores the pick (ruling 2). Precedent: the club group email refuses a sender who isn't active
  (`lib/club-group-email.ts`, `sender_gone`).
- **The existing fallback order stands** (Part 3 ruling, "follow the page"): chosen → older typed address → owner; the
  public page never falls to the owner. So with a suspended contact and no typed address, coach emails go to the owner
  and the public page shows no contact, exactly as after a removal today.

## Out of scope, recorded
- Game-day reminders already queued keep their address until a re-publish or game edit (Part 2's accepted limit).
- The older typed address (`tournaments.contact_email`) has no screen that edits it (`set-contact-email` has no caller)
  and wins over the owner once a pick is cleared. Production holds none; take it with the retired-branding clean-up.
- A platform ban (sign-in only) is not read by this rule.
- Typed contact lists elsewhere (club public contact, sponsorships) have no member link and are not this defect.
