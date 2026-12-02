# Club Website Stage 4, Session 4C close: the public News pages read against the 2026-12-02 version
**Last verified:** 2026-12-02
**Re-verify by:** the first production club that turns News on; a change to a post page's title, preview or link; Bill C-36; first Québec club; SCC judgment in 41538
**Depends on facts:** the Terms, Privacy Policy and Data Terms **2026-12-02** (frozen, `13dfbc2d1`); the owner ruling of 2026-12-02 (warn and confirm, never refuse); `CLUB_WEBSITE_STAGE4_NEWS_REVIEW.md` (its last section); no family has answered the photo question on production (counts, owner, 2026-12-02)

Not legal advice. A lawyer has not read this. No new version is drafted: where a sentence is wanted, it is a finding.

## Question(s) this answers
Eight read-throughs the 4C close asked for: the post page's preview title, the new "who confirmed a name" record (mig 588), the parent's line, the outbound link, the "no longer on the site" page, the short addresses, a win's photo route, and the cached public core.

## Finding

**No MUST-FIX. One SHOULD with an owner call (the preview title). Nothing needs a new policy version.**

### 1. The post page's title carries the club's headline (the one real question)
What the code does: a post's `<title>` and `og:title` are "{headline} · {club}" (`app/[orgSlug]/news/[postId]/page.tsx` generateMetadata through `clubPageMetadata`, `lib/club-site.ts:12`). The description is the fixed "News from {club}." and the picture is the club's own card, never a photo. The page is `noindex`. A post that is down names only the club.
- **Is it a broken promise? No.** The frozen words promise (a) a photo is never used in a share image or link preview (Privacy 2026-12-02 :228; Data Terms :48), still true; (b) FieldLogicHQ's own logic never puts a name in a post or a photo's description or file name, still true; (c) a club's own words are the club's own and we warn when they name someone on its roster (:231-235, :252), still true. Nothing says a title or preview never carries a club's headline, and the 2026-12-02 ruling limits our promises to what our own logic writes. A headline the club confirmed is the club's word.
- **What it changes in reach.** A title travels farther than a page: it sits in browser history and tabs, and a messaging app or social site unfurls it and keeps its own copy. `noindex` keeps it out of search; it does nothing for a link scraper. "A name on the open web can't be taken back" (Privacy :235) is already the stated position, and a club that typed a name in a public headline and confirmed it has accepted that. The harm that matters most (a name beside a child's photo) is not in the preview, which never holds a photo.
- **Recommendation (SHOULD, owner's call, not a gate):** keep the headline in the title for an ordinary post (a shared link that says what it is, is the point of News). For a post that carries a confirmed-name record (mig 588), use a fixed title instead ("News · {club}"), so our own logic never puts a name the club confirmed into a preview. This costs one boolean in the public read (never the person, never the day) and keeps `names_player_confirmed_*` out of every public page, which a guard test now holds. If the owner prefers the simplest rule, **a fixed title for every post** is also sound and needs no boolean. If the owner keeps today's behaviour, say so in the plan (the headline is the club's word, as ruled); no sentence is owed.
- **Lawyer's eye:** whether a club-chosen name in a link preview, on a platform that built the preview, changes the "service provider" posture. Low; same family as the existing flag on a name beside a photo.

### 2. The record of who confirmed (mig 588) is covered; nothing else is owed
- Privacy :44 already says "We keep records of changes made in an organization's space (for example, who changed a roster or a schedule) so clubs can see what happened and we can support them." Who confirmed a post that names a player, and when, is exactly that, and only the club's own window reads it.
- Checked in the code: it holds a person and a day, never the player's name (the name is already in the post's own words and goes with the post when it is deleted); a draft never shows the line; the public pages and the cached public core never select it (guard test); on account deletion the person goes to empty and the day stays (the same shape as `posted_by`). No new kind of data, no new use, no new company: **minor, nothing to publish or send**, as the 2026-12-02 version already says for the ruling.
- This closes the SHOULD at the end of the 2026-12-02 ruling section. A record is a record of the club's choice, not a promise by us that the check is complete (the hint and Privacy :232-234 already say it can miss a nickname or a first name alone; keep that wording).

### 3. The parent's line and the contact address: consistent, with one fix made
"Want a photo taken down? Email {club} at {email}" sits under every post with a showing photo, with a mailto subject "A photo in a News post". It is a plain link that opens the family's own mail program; nothing reaches FieldLogicHQ, so no CASL message and no new record. A club with no usable contact address shows its posts without photos (Stage 3's D2), so the line is never a dead end. **The 4C close found the team page decided "has an address" more loosely than the News pages** (a trimmed string, not the shape check); it now uses the same check, so a malformed address can no longer show a take-down line (or a photo) that goes nowhere. Good.

### 4. The outbound link: fine as built
A post's link to the club's own Instagram or Facebook post is a plain `https` link, exact hosts, no query or fragment, fixed link text, `rel="noopener noreferrer"`, and nothing is fetched from Meta by our server or the visitor's browser. `noreferrer` also stops the visitor's browser sending the post's address to Meta on the click. A visitor who clicks leaves our page by their own choice. This matches the Stage 0 "middle path" ruling (no Privacy §4 or subprocessor change). The "our own post" tick keeps the club's attestation (A16). Nothing owed.

### 5. "This post is no longer on the site."
It tells a visitor who holds the address that a post once stood there, and nothing else (no words, no photo, no date, no reason). That is the same disclosure the address already made when it worked. **/review found one wrong case, now fixed:** a club post the club reopened as a draft (owner Q-C) kept its first day and so read "no longer on the site"; a draft now reads "not found", like any draft. A skipped win never read it. Good.

### 6. The short addresses stop forwarding after a tournament's last day
No data, no promise: a printed link to `/schedule` simply stops following a finished tournament. **/review found it could stop for the wrong reason** (an old tournament left marked running, sorted first, hid one running now); it now forwards to the first marked-running tournament that has not ended. Not a legal matter beyond "a printed QR code does not lead to a surprise page".

### 7. A hidden win's photo route (known low gap): same answer as 4B close item 4
If an automatic win is hidden by the coach-typed opponent or place rule (our own logic's promise: an automatic post never carries a name), its photos stay servable at the photo address for someone who holds that unguessable id, because the photo's own rule (`photo_may_show`: a recorded No, a take-down, the post being up) still says yes. No page lists them and the name is not beside any photo. **Acceptable, unchanged from 4B close.** If it is ever fixed it is a one-line: serve a post's photo only while the public read would list the post.

### 8. The cached public core (60 seconds) holds more than it renders
The cached read that every public News page uses holds, server side, the posts' user ids, draft and taken-down headlines and unposted wins. No public page, client component or response renders any of it (`readClubNews` and `readClubNewsPost` return only what a page shows; guard tests hold the confirm columns out). It is held in our own server's cache, not sent to a visitor or another company, so it is **not a disclosure**, and PIPEDA's safeguards principle (4.7) is met as for any other server-side read. **SHOULD (hygiene, not legal):** at the next pass over that read, narrow the cached value to what public pages use, so a later careless spread cannot leak it. Routed to the plan, not a gate.

## What the product does today
Checked this session: the post page (`app/[orgSlug]/news/[postId]/page.tsx`: fixed description, `noindex`, fixed photo alt "Club photo", plain outbound link, down-post page), `lib/club-news-server.ts` (the one read; the cached core; the draft/down split), `lib/club-news-desk.ts` (the gate, the record, the window's read), migrations 585, 587 and 588, and the frozen 2026-12-02 Privacy, Data Terms and Terms. Not checked: a browser; production (nothing read); the Québec statute; Meta's current embed terms (nothing is embedded).

## Recommendation
1. **Owner call, preview title (item 1):** my recommendation is a fixed title for any post that carries a confirmed-name record, the headline otherwise. The simplest equally sound rule is a fixed title for all posts. Keeping today's behaviour is lawful and needs no sentence.
2. Apply nothing else from this read; no new policy version, no notice.
3. Carry the SHOULD in item 8 and the item 7 one-liner to the plan as hygiene.

## Sources
- Terms, Privacy Policy and Data Terms 2026-12-02 (`lib/legal-documents/*/2026-12-02.md`), read at Privacy :44, :226-236, :252 and Data Terms :48
- `CLUB_WEBSITE_STAGE4_NEWS_REVIEW.md`, last two sections (4B close and the 2026-12-02 ruling)
- PIPEDA Schedule 1, principles 4.3 (consent) and 4.7 (safeguards), as already cited in the earlier Stage 4 reviews; statute text not re-opened this session

## Lawyer's eye needed?
No gate. For when the owner chooses: (a) item 1, a club-chosen name in a platform-built link preview; (b) the same family as before, a name beside a child's photo in a club's own words and whether the confirm question is knowing consent. Not legal advice.
