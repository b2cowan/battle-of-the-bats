# People under 18: PM brief

**What it is.** When a club adds a young helper to People, they tick "Under 18". That person is then kept apart from every adult: never merged with anyone who shares an email, never connected to a sign-in. A parent's email is optional and used only to remind about documents.

**Why it matters.** Today People asks for a parent's email and treats it as the person. A teen entered with a coaching parent's address becomes the parent's row, a second sibling can't be added, and the parent can end up seeing the teen's documents. This is live now. The camp instructors-and-helpers work (Session 5) can't start until it's fixed.

**What a club sees.** One new tick on Add a person and on a person's page; the email field relabelled "Parent's email (optional)"; two siblings at one address are two people; a teen with no address shows "Nobody to remind" on the documents list; the import accepts an "Under 18" column.

**Who it affects.** Club admins using People. Parents with a coaching seat stop seeing a teen's files. No change for adult helpers.

**Customer impact.** Removes a privacy exposure for children's information on a screen that is already on production; a small, visible tick.

**Priority.** First: it blocks camps Session 5 and the exposure is live.

**Success.** An under-18 is never matched, merged or joined by email (a test fails the build if a path tries); siblings at one address add cleanly; no account can read a teen's file through a parent's address; the live hint no longer asks for a parent's email.
