# PM brief — A tournament's contact must be someone with access

**What it does:** if the person picked as a tournament's (or division's) contact is suspended, or never accepted their
invitation, the product stops using their address. Coaches' replies and new-registration alerts go to the next contact
in line (normally the organization's owner), and the organizer is told on the settings page and when suspending.

**Why it matters:** today a suspended person's address still shows to teams and the public, and they still receive new
registrations with the registrant's details. Someone removed from the organization is already handled: removing them
clears the pick.

**Who benefits:** organizers and their teams, on every plan.

**Expected impact:** nothing changes for anyone with a contact who can sign in. A suspension now moves replies to the
owner, and reinstating moves them back. Changing someone's role does not drop them. While paused, the public page shows no contact unless
an older one is saved.

**Priority:** Low to Medium. No tournament on production is affected today (checked 2026-11-30, counts only); it
matters once organizations start naming volunteers as contacts and later pause them.

**Success criteria:** with a suspended contact, no email, page or alert carries their address; the settings page says
who gets replies instead; reinstating restores them.

**Ruled (owner, 2026-11-30, both as recommended):** (1) a role change does not drop the contact; only being unable to
sign in does; (2) the pick comes back on reinstatement. The build waits for its own go. Steps:
`TOURNAMENT_CONTACT_STANDING_PLAN.md`.
