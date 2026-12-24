# Tournament games leave the public key — product brief

**What changes for people.** Nothing a visitor, family or coach sees. Public schedules and brackets look and update exactly
as now. What changes is behind the scenes: tournament games can no longer be read by anyone who simply holds the app's
public key, and no longer by any signed-in account that has nothing to do with the tournament.

**Why it matters.** Today a person with a little technical skill can list every game of every tournament, including
divisions an organizer has not published yet (draft schedules, unreleased matchups). It is a confidentiality gap for
tournament hosts, and one that a prospect's IT person could find. Closing it removes it before a customer does.

**Customer impact.** None visible when it works. The two live screens that watch games as they change (the scorekeeper
board and the admin live log) must keep updating for the right people; that is what the testing is for.

**Priority.** Medium: small change, real exposure, no workaround needed. Ships with the next release.

**Success.** The public key returns nothing for games, including unpublished divisions; a signed-in outsider gets nothing;
scorekeepers and admins still see scores update live; public pages are unchanged; a test fails if the door is ever
re-opened.

**Needs your word:** one small add-on (T-2): also remove six unused "anyone can read" rules on neighbouring tournament
tables, so a future slip cannot reopen them (recommended yes).
