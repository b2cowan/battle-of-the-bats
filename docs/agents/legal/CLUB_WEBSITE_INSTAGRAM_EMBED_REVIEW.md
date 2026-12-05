# Showing a club's own Instagram post in place, behind a tap (News post page)
**Last verified:** 2026-12-04 (policy text read in the product; Meta's pages read by a research helper the same day, most behaviour pages unreadable; Québec Law 25 and the OPC Code NOT re-read at the primary source, they rest on `CLUB_WEBSITE_STAGE0_RULINGS_REVIEW.md` of 2026-11-24)
**Re-verify by:** the first Québec club; the build prompt; Meta changing its oEmbed or embed terms (they changed three times in two years); Meta changing the post frame's address (the build's frame-only route); SCC judgment in file 41538; Bill C-36
**Depends on facts:** `LEGAL_FACTS.md` (two privacy roles; minors; Canada only; nothing sold; production has no families and no paying customers, counts 2026-12-02); `CLUB_WEBSITE_STAGE0_RULINGS_REVIEW.md` (A8, A12, A16); `CLUB_WEBSITE_STAGE4_NEWS_REVIEW.md`; `MINORS_IMAGES_AND_CLUB_FEED.md`

I am not a lawyer and this is not legal advice. Where a lawyer should look, it is said below; **the owner decides when** (no lawyer gate).

## Question(s) this answers
The owner ruled on 2026-12-04 ("proceed as recommended") to **reverse the 2026-11-24 middle path** (the club's own picture plus a plain link) and show a club's own pasted Instagram post **in place on the post's own News page, behind a per-post "Show this post" tap**. Design: nothing from Meta loads until the tap; the tap loads Instagram's embed script and shows Instagram's own box; the plain "See this post on Instagram" link always stays under it; embeds only on the post page (never a card, preview, share image, email, push, calendar or PDF); no call to Meta from our server; no analytics on it; nothing of Meta's content stored. Instagram first, Facebook later.

## Finding

### 1. Lawful, and consistent with our promises only if the policy changes first
- **Lawful** in Ontario and federally, as the 2026-11-24 review found: no statute requires a cookie banner; CASL does not reach it (no message is sent). The tap is what makes it defensible: before the tap nothing is sent to Meta.
- **Today's policy would be untrue the moment it ships.** It says "We do not use advertising or tracking cookies, and we do not use third-party analytics" (Privacy 2026-12-02 §4, lines 58-60), "We do not use advertising trackers or third-party analytics tools" (§3, 45-46), and the subprocessor page lists the outside services that touch us and says, of fonts, "your browser never contacts Google for our fonts" and, of maps, "Nothing is sent to a map service unless you click it" (lines 45-53). **An Instagram embed would be the first third-party code that runs in a visitor's browser on a page we serve** (the census found no other script, iframe or tracker on any public page; the only header is `frame-ancestors 'self'`, so nothing would block it).
- **The exposure is ours, not the club's.** Our code loads Meta's script; a club's choice to paste the link does not move it (same finding as 2026-11-24).
- **What Instagram sets or learns is NOT confirmed.** Consent-tool vendors (Consentify, Consenter, Consentstack) list `instagram.com/embed`, `platform.instagram.com` and the cookies `_fbp` and `ig_did`, but they sell consent products, and neither Meta nor any regulator was found saying it. **So the policy must not name cookies it cannot confirm, and must not say "no cookies" either.** Say what is true: Instagram's own code runs, it can set its own cookies and can learn the visit.

### 2. What must change (the words are in the last section)
| Where | Today | Change |
|---|---|---|
| Privacy §4 Cookies (2026-12-02 :58-60) and §3 (:45-46) | "We do not use advertising or tracking cookies … third-party analytics" | Keep the promise about **our own pages and our own use**, and add one bullet in §4 for the embed (below). Do not delete the promise. |
| Privacy §4 new bullet | none | "Instagram posts a club shows" (MUST wording below) |
| Subprocessors page, "Services that are not on this list, and why" (:42-55) | five bullets, none Meta | Add a sixth bullet. Meta is **not** a subprocessor (it handles nothing for us), so it belongs here, not in the list of companies. |
| Subprocessors "Changes to this list" (:58-69) | one row | A new dated frozen copy adds exactly one row. The 30-day owner email in that section is for "a new company starts handling the information organizations keep"; it does not apply, because Meta handles none. |
| Data Terms §4 / :38-42 | "a photo … comes off your website as soon as an answer changes to no" | **MUST add one sentence**: an Instagram post a club shows is the club's own; we cannot see who is in it, so it does not come down when an answer changes; the club takes it down. Otherwise the promise is false for the embed. |
| Terms (:84-85) | "What you post on your own social media pages is outside FieldLogicHQ: we don't control it" | Still true of Instagram, but now partly shown on our page: add that a post you show on a news post is yours to answer for (with the existing :77-79 and :81-82 wording). |
| Privacy §5 (:238-245) | "The club's own social media … Those posts are the club's: we don't control them." | Keep; consistent. |
| The club's tick (`lib/club-news-words.ts:296-298`) | "This is {club}'s own post"; "Only link to your own posts. Players in it may have said no to photos here; check before you post it." | See section 4: the **A16 confirm comes back**, reworded. |

### 3. Version: a new Privacy version is needed; it can share 2026-12-02 only if both ship in one release
- **Privacy §13** (:487-492) has no "material" or "minor" test. Its test: a change that means "we will use your information in a new way, or share it with a new kind of company" gets an email to account holders and, where the law requires, consent. A visitor's browser sending a request to Meta **after the visitor's own tap** is not us sharing an account holder's information. **My reading: not an email trigger.** But it does put a new kind of company (Meta) in contact with visitors through our page, so a careful reader could say it is. **Recommendation: post the new version with no email while production has no families and no paying customers** (the owner's own ruling of 2026-12-02 and the counts then: 0 photo answers, 0 photos, 0 notices ever sent), and send the email if any customer exists on the day it goes live. This is the owner's call; I flag it, a lawyer could settle it.
- **Terms §18**: a change like this is minor (it adds a sentence, no new obligation on an account holder), so `oldestAccepted` stays where it is and nobody accepts again.
- **Can it ride the unserved 2026-12-02 version?** The registry allows re-freezing an unserved version (done on 2026-12-03 for the sponsor-count sentence), and the 2026-12-02 file is registered but not served by production. **Yes, if the embed ships in the same release as that version. No, once production has served it** (a served version never changes; the next one takes its own promote-day date). As planned, Stages 4 and 5 promote first and the embed is a later add-on, so **expect a new dated version, not a re-freeze.** If the owner would rather hold the promote to bundle them, say so and I will draft it into 2026-12-02.
- **The subprocessors page** needs its own new dated frozen copy either way (one added row).

### 4. Children, players and the "our own post" tick
- The shipped middle path put the picture on our shelf, where the family's photo answer applies. **An embed removes that.** We never fetch the picture, so we cannot know who is in it, and we cannot honour a family's later "no". The Stage 4 review told the owner to drop the earlier attestation ("nobody in it has said no") **because we would be recording a claim about a page we do not serve** (`CLUB_WEBSITE_STAGE4_NEWS_REVIEW.md` :27-28). **Now we do serve it, so the club's attestation returns**, as the club's own confirmation, not ours.
- **MUST:** the add window asks the admin to confirm, as a second box or a reworded tick, in the club's name: that the post is the club's own **and** that nobody in it has said no to photos on the club's website. Recorded with a date and the wording version, as the tick is today (the version is a fixed constant, `NEWS_OWN_POST_VERSION`, so the version string must change with the words).
- **What we cannot promise.** Our "warn and confirm when a post names a rostered player" check reads the words the club types, not an Instagram caption we never fetch. **Never say or imply that the check covers an embedded post.** If hiding the caption works (not confirmed on a Meta page; one generator page says a caption attribute controls it) a hidden caption keeps a player's name out of our page; it must be a build spike, and the default must follow what it proves.
- **OPC Children's Privacy Code** (guidance, not law; re-read at the primary source not done today): third-party sharing off by default. A per-post tap meets "off until chosen" more closely than load-at-once did; it is still a choice a child can make. The 2026-11-24 verdict stands: "low-probability and high-embarrassment", not unlawful.
- Embeds only on the post's own page keeps the child-adjacent surfaces clean (no card, no preview, no share image, no email, no calendar), as the Data Terms already promise for photos (:48).

### 5. Québec and the other provinces
- Law 25 (not verified from the primary text, as before) requires technology that can identify, locate or profile a person to be off by default. **A per-post tap is the opt-in the earlier review said a Québec club would need.** **Recommendation: one rule everywhere (always a tap); no per-province setting.** That is simpler to build, simpler to say, and means the first Québec club needs no change. Whether the tap meets Law 25's notice wording is a lawyer's-eye item; the notice line beside the tap (below) is written to carry it.
- No other province's rule was checked; none is expected to be stricter than Québec's for this.

### 6. Meta's terms, a dead post, and what we may and may not do
- **Meta's oEmbed is for front-end display only; analytics or any other use of its metadata or content is "strictly prohibited"** (Meta's Graph reference, read by the helper 2026-12-04; the changelog dates the tokenless change 2026-05-15, the reference says 2026-06-15; either way it is live). **So: never call oEmbed from our server, for any reason, including an "is this post still there" check.** An existence check is a use other than display; do not build one. This confirms the Stage 4 rule ("no Meta call at all").
- **The build builds the box in the visitor's browser** at the tap (Instagram's own blockquote markup from the stored address, then Instagram's own script). That the blockquote needs only the address is **not confirmed on a Meta page** (secondary sources only); it is a spike before the drawing is final.
- **Store nothing of Meta's.** The one stored value stays the club's own post address (`news_posts.link_url`). Never cache the returned box (whether Meta allows it is unconfirmed; Platform Terms §3.d's deletion duty is about Platform Data and we hold none).
- **No counting or timing of the tap.** Sponsor counts are a different thing; do not count "Show this post" presses (Meta bars analytics derived from embed content; a tap count is ours, but there is no reason to take the risk).
- **A deleted, private or embed-off post:** Instagram's own behaviour for this is **not confirmed** (Facebook's documented behaviour is a replacement message). We cannot detect it, so: the plain link stays under the tap always, the admin sees the post load in the add window before saving (their own tap), and we **never write "this post is still available"**. The page must not break when the box comes up blank.
- **A post the club does not own:** Meta's pages are silent on pasting someone else's post. Ours is the tick: "only link to your own posts", with the club answerable (Terms :239 indemnity covers publishing "without the right or consent"). Keep the tick; nothing is verified by us.
- **The embed loads for the club's admin too**, on their tap in the add window; same words beside the tap.

## What the product does today
Checked 2026-12-04 against the code by a helper (lines opened by me for the policy sentences):
- A post's link renders as one plain `<a>` (`app/[orgSlug]/news/[postId]/page.tsx:101-103`, comment at :102 "nothing is fetched or embedded"); no script, iframe or outside image on the page; photos are same-origin.
- The link is checked by its address alone and saved without its query (`lib/club-news-rules.ts`); no Meta call anywhere.
- No public page loads a third-party script, iframe or tracker; fonts are fetched at build time; maps are plain links.
- Only header is `Content-Security-Policy: frame-ancestors 'self'` (`next.config.ts:105`).
- The policy and the subprocessor page say nothing about Instagram, Facebook or Meta.

## Recommendation
**Owner calls (1) to (4) below were RULED 2026-12-04, "proceed as recommended": no account-holder email while production has no customers (yes if any exists on the day); a new dated Privacy version; the second confirmation as its own box; caption hidden by default if the spike proves it works.**

**Proceed with tap-to-show, always a tap, Instagram only, on the post page only, after the words below are approved and the build spike answers four questions** (below). Owner calls: (1) email account holders on the new version, or not (recommended: not while production has none; yes if any exists); (2) wait for the unserved 2026-12-02 version or take a new dated one (recommended: a new dated one); (3) the A16 confirm as a second box (recommended) or folded into the tick; (4) caption: hidden by default if the spike proves it works, shown otherwise.

### MUSTs for the drawing and the build
1. **The tap's label names Instagram and says it loads:** "Show this Instagram post". Never "Play", "View", "See more", or any label that hides that something loads.
2. **A line beside the tap, always visible before the tap** (so the tap is informed): "Showing this post loads it from Instagram. Instagram can see that you opened this page and can set its own cookies. [Instagram's policy ↗]". No "safe", no "private", no "we don't track you".
3. **The plain link stays under the tap, before and after**: "See this post on Instagram ↗".
4. **Per post, not remembered.** No "always show", no stored preference, no cookie or browser storage written by us for this. (A remembered choice is a new storage fact for §4.)
5. **Nothing loads before the tap**, including on the post page's first paint and in the admin's list view; the script is added at the tap and not before. After a client-side navigation away, nothing of Instagram's is left running that we started.
6. **Never on a card, a preview, an `og:image`, a share image, an email, a push, a calendar, a PDF, or the sponsor and team pages.** The post page stays `noindex`; the card for an embed post shows our own words only (no picture).
7. **No call to Meta from our server; nothing of Meta's stored; no count of taps; no analytics on it.**
8. **The add window's second confirmation** (A16 returns) in the club's name, versioned.
9. **Policy and Data Terms sentences in force before the first embed can load on production** (the build refuses to switch it on until the dated versions are the current ones; same pattern as the sponsor-count sentence).
10. **A failed or blank box never breaks the page** and never shows our words claiming the post exists.
11. **Our "names a rostered player" warn-and-confirm is not described as covering an embed**, in the product or the help.

### SHOULDs
- Put the notice line (MUST 2) in the same type size as the button's neighbours; not a footnote.
- The help article says the same thing the policy does, in the club's voice, and says the post comes down when the club removes it from the News post or from Instagram.
- Facebook gets its own review: its embed is a different script, a different cookie story, and its documented replacement message for a deleted post.

### Build spike (answers before the drawing is final; none can be settled from our side of the page)
1. Does Instagram's embed script build the box from the blockquote with only the permalink and version? 2. Does the caption-off attribute work on that route? 3. Do videos and Reels play in place, and with sound? 4. Which outside hosts does a page have to allow (we have no script policy today, so nothing blocks it, but a Report-Only policy should be added in the same pass so a future policy does not break it silently)?

**Spike results, 2026-12-04 (what was seen, not what a page says).** A throwaway page in `.probe/ig-spike/` (git-ignored), served locally, driven by Playwright in Chromium and Edge at 320, 390 and 1280, plus the owner on their phone ("all fine"). Public posts from @instagram, @nasa and @natgeo (a photo, a carousel, a carousel with a video, a Reel, a 2015 photo) and a made-up address for a dead post. **Meta's oEmbed was never called.** Nothing was requested from Instagram before the tap, in any run.
1. **Yes, for `/p/` and `/reel/`.** The blockquote with only the address and version builds the box. **The account-prefixed form** (`instagram.com/{account}/p/{code}/`, which Instagram's own web pages now link to) **builds an empty 2 px box**: it must be tidied to `/p/{code}/` before it is used (owner ruled: accept and tidy).
2. **Yes, hiding works.** With the caption attribute absent the box's text has no caption at all (checked on four posts; the box is 200 to 470 px shorter on a phone). **The caption is hidden, as ruled.**
3. **Yes.** A Reel plays inside the box on a tap, **with sound** (not muted, volume full, time advancing; Edge desktop, then the owner's phone). A carousel swipes in place. Video comes from the same Instagram image host.
4. **Hosts.** With Instagram's script, our own page loads exactly one thing: `www.instagram.com/embed.js`. Everything else is requested by Instagram's own frame (its own document, under its own policy, not ours): `www.instagram.com` (the frame, an `/ajax/bootloader-endpoint/` call), `static.cdninstagram.com` (scripts, styles, images), `scontent-*.cdninstagram.com` (pictures and video; a Toronto server, so the host varies by region), `graph.instagram.com` (a call). **On the frame-only route (below) our page loads nothing from Instagram at all**; it only allows a frame from `https://www.instagram.com`.
- **Cookies seen** (a browser never signed in to Instagram, third-party cookies allowed): `mid` (400 days, HTTP-only) on every run, `csrftoken` (400 days) on some. **Not seen:** `_fbp`, `ig_did`, the cookies the consent vendors name. Safari and Firefox block or partition these by default; not measured. **This confirms the policy's approach:** say Instagram "can set its own cookies", name none.
- **⚠ Instagram's script, once loaded, stays in the visitor's tab until a full reload**, and it adds page-wide `error` and `unhandledrejection` listeners to OUR page (an error reporter). In the test it sent nothing: our page's own error text never left the page, and its script holds no sending code. But it cannot be removed, so **MUST 5 ("nothing of Instagram's is left running that we started") could not be kept on that route.**
- **The frame-only route, tested and RULED by the owner 2026-12-04:** at the tap, our page adds Instagram's own post frame (`https://www.instagram.com/{p|reel}/{code}/embed/`) and sizes it from the height message Instagram's frame sends. It looked, swiped and played the same; it **runs no Instagram code on our page**, leaves nothing behind when removed (no global, no listener, no request in the next seconds), and a dead post or a blocked Instagram fails cleanly (no height message → "Instagram didn't load here" at 10 seconds, button back). **Its cost:** the frame's address is not documented by Meta (the documented route is the script). If Meta changes it, every box falls back to "didn't load here" with the plain link; nothing breaks and nothing wrong is said.
- **Dead post:** Instagram's frame says "The link to this photo or video may be broken, or the post may have been removed", but at a height of 2 px: nobody sees it. On the script route a visitor would see a stray line and a second copy of the link. A private post was not tested (no access to one); expected to behave the same.

**Legal effect of the frame-only route.** It is the better privacy position: Meta's code runs only inside Meta's own frame, never on our page, so it cannot see our page's errors or anything else on it. **The approved words stay true and need no change**: "Instagram's own code runs in your browser" (it does, in its frame), and the subprocessor bullet's "your browser loads Instagram's own code and box from Instagram" (it does). The frame is requested with the site's origin only as its referrer (no page path), so "Instagram can see that you opened this page" slightly overstates; it errs in the safe direction, keep it. Still no oEmbed call, nothing stored, nothing counted. **Lawyer's eye, add (7):** Meta's terms say nothing found on building the documented embed's frame directly rather than through Meta's script; no rule against it was found, but it is not the documented integration.

### The words, ready for the owner to approve (customer text; spelling rule applies)
**Privacy §4, one new bullet after "Sponsor counts":**
"**Instagram posts a club shows.** A club can show one of its own Instagram posts on a news post. Nothing is loaded from Instagram until you press "Show this Instagram post". When you do, Instagram's own code runs in your browser: Instagram can see that you opened the page, can set its own cookies, and handles that under its own policy. We do not receive anything from it, we do not count it, and we do not store the post. Instagram is not one of the companies that handle information for us."

**Privacy §4 Cookies, after "third-party analytics":** add "on our own pages (see "Instagram posts a club shows" below for the one thing you choose to load)". Keep the bold promise sentence.

**Subprocessors, "Services that are not on this list, and why", a sixth bullet:**
"**Instagram (Meta), on a club's news post.** If you press "Show this Instagram post", your browser loads Instagram's own code and box from Instagram. Nothing is loaded before you press it. We do not send Instagram anyone's information, and Instagram handles nothing for us."
Changes row: `| <date> | Added Instagram's post box to "not on this list": shown only after a visitor presses a button. |`

**Data Terms, after :40-42:**
"An Instagram post your organization shows on a news post is your own post, shown from Instagram. We cannot see who is in it, so it does not come down when a family's answer changes to no: you take it down, from the news post or from Instagram."

**Terms, added to :84-85:**
"If you show one of your own social media posts on a news post, you are responsible for it as for any words or photo you publish."

**Add window, second confirmation:**
"Nobody in this post has said no to photos on our website." (Versioned; shown with the existing "This is {club}'s own post".)

**Beside the tap:**
"Showing this post loads it from Instagram. Instagram can see that you opened this page and can set its own cookies. Instagram's policy ↗"

## Sources
- [Meta, Graph API oEmbed reference (Post)](https://developers.facebook.com/docs/graph-api/reference/oembed-post/) — accessed 2026-12-04 (tokenless since 2026-06-15; 1,000 requests per endpoint per hour; front-end display only, other use "strictly prohibited")
- [Meta, Instagram oEmbed](https://developers.facebook.com/docs/instagram-platform/oembed/) — accessed 2026-12-04 (`omitscript`, `instgrm.Embeds.process()`, what displays, accounts that do not work)
- [Meta, Instagram changelog](https://developers.secure.facebook.com/documentation/instagram-platform/changelog/) — accessed 2026-12-04 (dates the tokenless change 2026-05-15)
- [Meta Platform Terms](https://developers.facebook.com/terms/) — accessed 2026-12-04 (§3.d deletion duty; no oEmbed-specific rule found)
- [Facebook embedded posts plugin](https://developers.facebook.com/docs/plugins/embedded-posts/) — accessed 2026-12-04 (public posts only; a message replaces a deleted post)
- Consent vendors, advocacy not authority: [Consentify](https://www.consentify.app/en/trackers/instagram-embed), [Consenter](https://documentation.consenter.eu/tools-configuration/instagram) — accessed 2026-12-04 (cookies named; **not confirmed by Meta or a regulator**)
- Earlier primary-source work, not repeated: [OPC, Children's Privacy Code, final report](https://www.priv.gc.ca/en/privacy-topics/privacy-for-businesses/protection-of-children-for-businesses/childrens-privacy-code/children-code-final-report-2026/) and `CLUB_WEBSITE_STAGE0_RULINGS_REVIEW.md` (accessed 2026-11-24)
- The product's own text: `lib/legal-documents/privacy/2026-12-02.md`, `subprocessors/2026-11-23.md`, `data-terms/2026-12-02.md`, `terms/2026-12-02.md`, `lib/legal-documents.ts`

## Lawyer's eye needed?
**Advisable, not a gate.** For exactly: (1) whether a per-post tap, with the notice line beside it, meets Québec Law 25's off-by-default and notice rules (primary text not read in this review); (2) whether Privacy §13's "a new kind of company" reaches a visitor's browser contacting Meta after a tap, i.e. whether the account-holder email is owed; (3) Meta's terms on embedding a post the club may not own, and on a blank box for a deleted post (Meta's pages are silent; secondary sources only); (4) the children's exposure of a post that shows players on a page we serve, and whether the club's confirmation is enough; (5) the cookie claim: nothing here depends on the vendors' cookie list being right, but a lawyer should know it is unconfirmed.

## Addendum 2026-12-04: the owner's four drawing calls (5 to 8), checked against the code and the MUSTs
Not legal advice; the owner decides when a lawyer looks. Code read today: `app/[orgSlug]/news/[postId]/page.tsx:101-113`, `components/public/ClubNewsParts.tsx:17-18, 43-52`, `lib/club-photo-words.ts:761`, `lib/club-news-words.ts:292-298`, `lib/club-news-desk.ts:270-276`, `lib/club-news-server.ts:262-267` (the link shows whether or not the tick is on), Privacy 2026-12-02 :244-249, Data Terms 2026-12-02 :36-44.

**Call 5, "Check how it looks" in the add window: fine.** Section 6's last bullet already covered the admin's own browser loading Instagram on their tap. Conditions: the notice line (MUST 2) sits beside the button, always visible, same size, and says "this window" in place of "this page": "Showing this post loads it from Instagram. Instagram can see that you opened it and can set its own cookies. Instagram's policy ↗". The label need not name Instagram (MUST 1 was for the public tap) because the line beside it does. Browser only, nothing stored, no count, no load in the list view. **Policy follow-through:** the Privacy bullet must say the club's administrator can press it too (words below).

**Call 6, both boxes or a plain link: fine, and it is safer than MUST 8 asked.** Confirmed: today's tick is not enforced; this makes the two boxes the gate for the embed only. New MUST 12: the button is decided on the server at render from the stored record (both attestations present, the second with its own date and its own wording version), never from the form alone; a post saved before the build, or with one box ticked, never shows the button; unticking later removes it. SHOULD: tell the admin at save why no button appears ("Without both boxes ticked this shows as a link only"), or they will believe it embeds. Facebook staying a plain link with the shipped tick only: fine.

**Call 7, take-down line under an Instagram post: fine, keep the words** ("Want a photo taken down? Email {Club} at {email}", subject "A photo in a News post"). It asks the club, and the club is who can act (Data Terms sentence: "you take it down"). A Reel is not a photo, but I would not add words to a shipped, spelling-checked line. Conditions, new MUST 13: (a) the line shows only when the button is offered (or the club's own photos show), not under a plain link; (b) the shipped D2 rule carries over: no families' email, no button, because the line is a family's only route to say no. **Policy change needed:** Privacy :246-249 ("If you write to us instead, we pass it to the club, and if the club has not acted within 10 days, our staff take the photo off") speaks of a photo we host. Do not extend it to the embed unless a staff take-down is built; say so in the Instagram bullet (owner call: a staff backstop for embeds, recommended not now). Added words below.

**Call 8, reading of MUST 6: right.** MUST 6 meant nothing of Instagram's (no picture, no caption, no link) on a card, preview or share image. The club's own first photo on the card stays under the existing photo rule (every family's yes, never in a share image or preview). MUST 6 now reads: "The card for an embed post shows our own words and, only under the photo rule, the club's own photo; never Instagram's picture, caption or link."

**Flagged line "Players in it may have said no to photos here; check before you post it": yes, trim for Instagram links.** The second box says it. Keep the full line for a Facebook link, where no second box exists (low exposure, a plain link, but it is the only place a Facebook poster is told). If the owner wants one line for both, it is lawful; the loss is small. **Version:** the stored version names the words the admin read, so the Instagram record takes a new version string covering the tick, the second box and the trimmed line (e.g. `instagram-embed 2026-12-04`); `NEWS_OWN_POST_VERSION` (`lib/club-news-words.ts:295`) changes only if the Facebook words change.

**Added policy words (go in the same new dated Privacy, Subprocessors and Data Terms versions; MUST 9 unchanged):**
- Privacy Instagram bullet, after the second sentence: "A club's administrator who is adding the post can press "Check how it looks", which loads it the same way." and at the end: "To ask for an Instagram post a club shows to be taken down, email the club. The club can take it off its news post or off Instagram; we cannot take it off Instagram, and our 10-day step for photos does not cover it."
- Subprocessors bullet: "If you press "Show this Instagram post" (or a club's administrator presses "Check how it looks")".
- Data Terms sentence, before "We cannot see who is in it": "Your organization confirms, when it adds the post, that nobody in it has said no to photos on your website."

**Lawyer's eye:** unchanged, plus whether the club's two-box confirmation is enough for a post that shows players (item 4).

**Owner ruling, 2026-12-04 (call 9, against this review's recommendation): the 10-day staff step DOES cover an embed.** If a family writes to us and the club has not acted within 10 days, our staff switch off that post's Instagram box on the club's news post; we cannot take anything off Instagram. The Privacy sentence above ("…we cannot take it off Instagram, and our 10-day step for photos does not cover it.") is **superseded and needs a redraft** before the build prompt; the Data Terms sentence may need a matching clause (the club takes it down; we switch off the box if it has not after 10 days).

## Addendum 2026-12-04 (b): call 9 redraft, words only
Not legal advice; the owner decides when a lawyer looks. Read today: Privacy 2026-12-02 :243-249, Data Terms 2026-12-02 :36-50 and :72-76, Terms 2026-12-02 :76-85 and §11 :195-204.

**What I checked.** (1) Privacy :246-249 is the only place the 10-day step is promised to families; the redraft copies its shape ("If you write to us instead, we pass it to the club, and if the club has not acted within 10 days, our staff …"). (2) The **Data Terms say nothing today about the 10-day step**, even for photos (the photo there comes off automatically when an answer changes). For the embed the step is the only remedy, and it is our staff acting on the club's own publication, so **the club must be told in its contract: a Data Terms clause is a MUST, not a may.** (3) **Terms :83-84 already reserves the 10-day step for photos** ("we may take it off your website (§11)"), and §11 :199 already lets us remove content "to protect children"; the review's Terms sentence is extended to name the embed so nobody has to argue that §11 reaches it.

**Sticky: yes, MUST 14.** A switch-off the club can undo by re-ticking the two boxes is not a remedy: the family is back where it started the moment the club clicks. So: once our staff switch a post's Instagram box off, **only our staff can switch it back on**; re-ticking, editing or re-saving the post does not bring the button back, and the add window says why ("Our staff have switched off this Instagram post here. To ask about it, email support."). **SHOULD:** the switch-off follows the Instagram address within that club, not only the one news post, so deleting the post and pasting the same link into a new one does not bring it back. Staff switch it back on only on a recorded reason (the family withdrew the request, or the post was changed on Instagram so the child is not in it); the support console's existing permanent record of staff changes holds it. The Data Terms clause says "it stays off until we agree it can show again", which carries this without promising a process.

**Versioning.** These words ride the same new dated Privacy, Data Terms and Terms versions as the rest of this review (MUST 9 unchanged). Privacy §13: adding a remedy for individuals is not a new use or new sharing; no email trigger beyond the review's call (1). Terms §18: minor (§11 already reserves removing content to protect children; this names one case), `oldestAccepted` stays. Data Terms: no new company handles Customer Data, so the 30-day email (:72-74) does not apply.

**Redrafted words (supersede the addendum's closing Privacy sentence; customer text, spelling rule applies):**

**Privacy Instagram bullet, the closing two sentences become:**
"To ask for an Instagram post a club shows to be taken down, email the club. The club can take it off its news post or off Instagram. If you write to us instead, we pass it to the club, and if the club has not acted within **10 days**, our staff stop the club's news post from showing it. The news post may still link to it on Instagram, and we cannot take anything off Instagram itself."

**Data Terms §4, after "…you take it down, from the news post or from Instagram.":**
"If a parent or guardian asks us to take it down and you have not acted within 10 days, our staff stop your news post from showing it, and it stays off until we agree it can show again. We cannot take anything off Instagram."

**Terms, the review's added sentence after :84 becomes:**
"If you show one of your own social media posts on a news post, you are responsible for it as for any words or photo you publish, and the same 10-day step applies: we may stop your news post from showing it (§11)."

**Subprocessors bullet:** unchanged (it describes loading, not taking down).

**For the build prompt (MUST 13 and 14 together):** a switched-off post shows no button and so no take-down line (MUST 13 (a)), unless the club's own photos show on it; the plain link stays. Staff switch-off and switch-on are each written to the support console's permanent record. Nothing is sent to Meta to do it.

**Lawyer's eye:** add (6) whether staff switching off a club's own publication on a family's request, without the club's agreement, needs more than Terms §11 and the new sentence (for example, a notice to the club when it happens; recommended: email the club's owners when staff switch one off, which the build prompt carries).

## Addendum 2026-12-04 — walk §625 passed 35/35; owner calls 3 and 5 (words only, no new promise)

Not legal advice; the owner decides when a lawyer looks. The 2026-12-05 Privacy and Data Terms files had never been served by production, so they could still change (new sha256 in `lib/legal-documents.ts`).

**Call 3 — the switched-off line: /marketing's line replaces /legal's.** Was: "Our staff have switched off this Instagram post here. To ask about it, email support." Now: **"FieldLogicHQ switched off this Instagram post on your site. To ask about it, email FieldLogicHQ support."** Read against MUST 14 and the redrafted Data Terms §4 sentence: same actor (our staff, named as the company, as the told notice already says "FieldLogicHQ will switch it off there"), same act, same sticky effect, no reason given (never the family's request), no promise of a process or a time to answer, no claim about Instagram itself. "On your site" is truer than "here" because the switch follows the Instagram address across the club's posts. It shows only in the club's add window, never to a visitor. The words version of the two boxes does not move (it does not cover this line). The News help article quotes the line and was changed to match.

**Call 5 — two placements moved, no word changed except where a sentence now follows another.**
- **Privacy, "Instagram posts a club shows":** the administrator's "Check how it looks" sentence moved from before "When you do, Instagram's own code runs…" to after "Instagram is not one of the companies that handle information for us.", so "When you do" is the visitor pressing "Show this Instagram post". The sentence is verbatim; the link was only re-wrapped.
- **Data Terms, the "never put a player's name…" bullet:** the Instagram sentences moved out of the photo half ("The first is a photo") to the end of the bullet, after "An event's page never shows who has signed up." They are the club's own publication, not a photo we show, so they no longer sit under "The first". They were put after, not inside, the "You choose what your organization publishes (… and those photos)" sentence so "those photos" still means the club's photos. "The second is your organization's own words" now follows the photo half directly. Sentences verbatim.

No new Privacy §13 trigger, no notice email, nothing for a lawyer beyond the open item (6) above. Calls 1, 2, 4 ruled as recommended (2026-12-04): switch open at once on dev and staging, production waits for the versions; no email to a club on a staff switch-off (so item (6)'s recommended email is NOT built, owner's call, production has no customers); the stricter frame setting is a follow-up that needs the box walked again before production.
