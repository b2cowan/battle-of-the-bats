# Club Website · Instagram post in place — the build (paste into a fresh chat)

You are building the Stage 4 add-on **"a club's own Instagram post shown in place, behind a tap"**, in one session, on `dev`.
Speak to the owner as a product owner; disagree out loud before doing something you think is wrong. **Nothing is committed
without the owner's word.** Written 2026-12-04, after the build spike.

## ⛔ Blocking gate — read before writing a line of code
1. **Build to the drawing.** `docs/projects/active/CLUB_WEBSITE_INSTAGRAM_EMBED_DRAWINGS.html`
   (published https://claude.ai/artifact/QHhyX1XX8ccmtcn5AVfMyV), tab by tab. Its Start tab and tab 2 carry the spike's
   corrections (540 px, 320 phones, frame only). Where this prompt and the drawing disagree, this prompt wins and you say so.
2. **The 14 MUSTs**, in `docs/agents/legal/CLUB_WEBSITE_INSTAGRAM_EMBED_REVIEW.md` (1–11 in the review, 12–13 in the first
   addendum, 14 in addendum (b)), restated for the frame-only route below. The customer words are verbatim from that file and
   the drawing's tab 7: **do not write new customer words** without `/marketing`, and legal words never without `/legal`.
3. **The rulings** in the plan's ladder item "Stage 4 add-on — a club's own Instagram post shown in place"
   (`CLUB_WEBSITE_ENHANCEMENTS_PLAN.md`): calls 1–9, and the two spike rulings (frame only; accept and tidy the address).
4. The review's **"Build spike"** section: what was measured. Do not re-run the spike; argue from it.

## What the visitor and the admin get (PM summary — present this before coding, AGENCY_RULES)
- **Visitor, on a News post that carries the club's Instagram link:** a notice line, then a **Show this Instagram post**
  button, then the plain **See this post on Instagram ↗** link. Nothing goes to Instagram until the tap. The tap shows
  Instagram's own box (caption hidden) in the page; a Reel plays in place with sound; a carousel swipes. If nothing arrives
  within about 10 seconds: "Instagram didn't load here…" and the button comes back. Every visit starts at the button.
- **Admin, in Write a post:** pasting an Instagram link brings "Check how it looks" (loads the box in their own browser on
  their tap), the shipped own-post tick and a second box. Only with both ticked does the page offer the button; otherwise
  the post saves and shows the plain link, and the window's foot says so.
- **Our staff:** a switch that takes one post's Instagram box off the club's page after the 10-day step (call 9). It stays
  off until staff turn it back on.
- **Unchanged:** the News card, the home page, team pages, share previews, emails, calendars, PDFs. Facebook stays a link.

## The route (owner ruling 2026-12-04, after the spike): FRAME ONLY
**Never load `instagram.com/embed.js`, never use the blockquote, never call oEmbed.** At the tap, our own client component
adds **one `<iframe>`**:
- `src = https://www.instagram.com/{p|reel}/{code}/embed/` — **no `captioned/`** (caption hidden, ruled), no query string,
  no `rd`/`rp` parameters (those tell Instagram our page path; we don't send them).
- `title="Instagram post"`, `referrerPolicy="strict-origin"`, `allow="autoplay; encrypted-media; fullscreen; picture-in-picture"`,
  `width:100%; max-width:540px; height:0` until sized, Instagram's own `1px solid #dbdbdb` edge, no `min-width`.
- **Size it from Instagram's own message:** a `message` listener that accepts only `event.origin === 'https://www.instagram.com'`
  **and** `event.source === thatIframe.contentWindow`, parses `{type:'MEASURE', details:{height}}`, and sets the height. Read
  nothing else from the message, store nothing, log nothing.
- **Failure = no MEASURE within 10 seconds** (a dead post, a private one, embedding off, Instagram blocked or down all look
  the same: the spike saw a dead post send only `LOADING`, and a blocked one send nothing). Remove the frame, show the drawn
  "Instagram didn't load here…" words, bring the button back. Never say why; never say the post exists.
- **Clean-up (MUST 5):** on unmount (client navigation away) and on failure, remove the iframe and the listener and clear
  the timer. With this route nothing else of Instagram's ever touches our page (the spike: no global, no listener, no request
  after removal).
- Why not Instagram's script: it cannot be unloaded, and it adds page-wide `error`/`unhandledrejection` listeners to our page.
  The cost of the frame route: Meta does not document the frame address; if it changes, every box shows "didn't load here"
  plus the link. Nothing breaks and nothing wrong is said. Write that in a code comment where the URL is built.

## The 14 MUSTs, as this build meets them
1. The button says **"Show this Instagram post"** (the add window's says "Check how it looks"; its notice names Instagram).
2. The notice line sits **above the button at every width, always visible, 14 px**, verbatim (post page: "…that you opened
   this page…"; add window: "…that you opened it…"), with "Instagram's policy ↗" (44 px tap area on a phone). It stays
   above the box after the tap.
3. **"See this post on Instagram ↗"** stays under the panel, before and after.
4. **Per post, never remembered.** No cookie, no `localStorage`, no `sessionStorage`, no URL state written by us for this.
5. **Nothing loads before the tap** (first paint, the admin's News list, the window before "Check how it looks"), and
   everything is removed on leaving (above). Server-render only the notice, the button and the link; the frame exists only
   after a tap.
6. **Only on the post's own page and in the add window's preview.** Never on a card, the home page, a team or sponsor page,
   an `og:image`/share image, an email, a push, a calendar, a PDF. The post page stays `noindex`. The card for such a post
   shows our own words and, only under the photo rule, the club's own first photo; never Instagram's picture, caption or link
   (call 8: no change to the card).
7. **No call to Meta from our server; nothing of Meta's stored; no count or timing of taps; no analytics on it.** The
   sponsor counting must not count these taps either.
8. **The add window's second box:** "Nobody in this post has said no to photos on our website." — its own box, Instagram
   links only, recorded with its own date and its own words version.
9. **Policy first.** A switch in the pattern of `photoPolicyInForce()` (`lib/club-photos-switch.ts:42`, built on
   `pageVersionInForce()` at `lib/legal-documents.ts:225`): the button is offered only once the new dated Privacy, Data Terms
   and Terms versions are in force. Ship the constant as `null` (off) until `/legal` freezes those versions; a test proves
   `null` means no button anywhere.
10. **A failed or blank box never breaks the page** and never shows our words claiming the post exists.
11. **Never say or imply** that our "names a rostered player" check reads an Instagram post or caption — in the window, the
    help, or anywhere.
12. **The page decides at render, from the stored record:** the button shows only when the post's link is Instagram, the
    own-post stamp AND the second-box stamp are both present, the second carries the Instagram words version, the staff
    switch (14) is not off, the policy switch (9) is on, and the club shows a families' email (13b). A post saved before the
    build, or with one box, never gets the button; unticking later removes it.
13. **The take-down line** ("Want a photo taken down? Email {club} at {email}", shipped `NewsTakeDownLine` in
    `components/public/ClubNewsParts.tsx:43-51`) shows where the button is offered **or** the club's own photos show; never
    under a plain link. (b) **No families' email means no button**, as with photos (the shipped D2 rule): today the post page
    only looks up the email when there are photos (`app/[orgSlug]/news/[postId]/page.tsx:80`); widen that lookup.
14. **The staff switch-off is sticky** (call 9, /legal addendum (b)): once staff switch a post's Instagram box off, only staff
    can turn it back on; re-ticking, editing or re-saving does nothing. **SHOULD:** it follows the Instagram post's code within
    that club, so deleting the News post and pasting the same link into a new one stays off. The add window says why:
    "Our staff have switched off this Instagram post here. To ask about it, email support." (new words: `/marketing` first).

## Shipped pieces to reuse (verified 2026-12-04)
- **The News post page:** `app/[orgSlug]/news/[postId]/page.tsx` — the plain link at :101-104 (keep it; it is MUST 3's
  link), the take-down line at :111-113. The panel goes where the link sits, after the club's words and the door, before
  "Filed under".
- **The button:** the club kit's secondary button, `kit.btn kit.btnSecondary` (`components/public/ClubKit.module.css:168`,
  as "Show older news" uses it at `app/[orgSlug]/news/page.tsx:99-102`), **plus `kit.btnPhoneFull`** (`ClubKit.module.css:332-335`)
  for full width on a phone. "Show older news" itself is not full width; don't copy its `styles.more`.
- **The News window:** `components/admin/kit/club/news/NewsWindows.tsx`, `PostWindow` (:263). The link field :451-456; the
  shipped own-post tick :457-462 (a plain checkbox in `css.tickRow`, `News.module.css:30-31`) — **the second box is a second
  row of the same tick**, with a 44 px floor on a phone for both rows (drawing tab 4). The foot's **left slot** is `KitDialog`'s
  `footerStart` (:411): the "Tick both to show the post itself on your site…" line goes there when no error shows (an error
  wins the slot).
- **The tick's words and record:** `lib/club-news-words.ts:295-297` (`NEWS_OWN_POST_VERSION`, `ownPostTick`, `OWN_POST_SMALL`);
  `ownPostRecord()` at `lib/club-news-desk.ts:268-277` (stamps `link_own_post_at` / `link_own_post_version`, keeps the stamp
  when the address is unchanged). For an Instagram link the small line is trimmed to "Only link to your own posts." and the
  Instagram record takes a new version string (e.g. `instagram-embed 2026-12-0X`); `NEWS_OWN_POST_VERSION` stays for Facebook.
- **The link check:** `cleanNewsLink()` at `lib/club-news-rules.ts:55`, Instagram paths at :47.
- **The staff take-down:** the photo flow is the pattern — `app/platform-admin/orgs/[id]/PhotoTakedownWindow.tsx`, the route
  `app/api/platform-admin/orgs/[id]/photos/route.ts` (told → taken off after 10 days → put back), each step written with
  `writePlatformAuditLog()` (`lib/platform-audit.ts:29`). Mirror it for an Instagram box; reuse the window if it can take a
  second kind of item without a special case piled on it, otherwise a sibling window.

## Work list (one session)
1. **Address (ruled: accept and tidy).** `cleanNewsLink` also accepts `/{account}/p/{code}/` and `/{account}/reel/{code}/`
   and returns `https://www.instagram.com/{p|reel}/{code}/`. The spike: the account form builds an **empty** box, so the tidy
   is required, not cosmetic. Unit tests for both forms, a query string (`?igsh=`), and the refused forms unchanged.
2. **Data (through `/db`):** the second box's date and words version on `news_posts` (both-or-neither, like the shipped
   pair, and only with an Instagram link); the staff switch-off record keyed by club and Instagram code (who, when, reason;
   switched back on = who, when, reason). Migration on dev only; `DATA_DICTIONARY.md` and `npm run refresh:snapshots` in the
   same unit (AGENCY_RULES). Read the shipped columns from the snapshots, not the migration files.
3. **Server:** save the second box (stamp kept when the address is unchanged, as the tick); the render-time decision of
   MUST 12 in one function, unit-tested over every input; the post page fetches the families' email when photos **or** the
   button need it.
4. **The public panel:** a client component (notice, button, live status area, the frame, failure, clean-up) inside the
   server-rendered post page. Accessibility from drawing tab 2: the status area is polite, says "Loading from Instagram…",
   the tap moves focus there, focus never goes into Instagram's frame.
5. **The add window:** "Check how it looks" → the same component in its window form ("Check again" after it loads; editing
   the link resets it; closing the window removes it); the second box; the foot line; the Facebook quiet line
   ("Facebook posts show as a link on your site."); the switched-off line (MUST 14).
6. **Staff switch** in platform admin, mirroring the photo take-down (MUST 14), audit-logged; the club sees the switched-off
   line in its window.
7. **Report-Only content policy (draft from the spike):** on the frame-only route our page loads nothing from Instagram and
   only needs `frame-src https://www.instagram.com`. Add **`Content-Security-Policy-Report-Only: frame-src 'self' https://www.instagram.com`**
   beside the shipped `frame-ancestors 'self'` (`next.config.ts:100-111`), first **censusing every frame the product already
   uses** (a helper: Stripe, any embedded PDF or video, help pages) and adding each to the list, so the console stays quiet.
   **No `report-uri`/`report-to`:** reports stay in the visitor's console; an endpoint would collect visitors' page addresses,
   which is a `/legal` question. Update `tests/unit/security-headers.test.ts`, which pins the headers. An enforced policy is a
   later, separate decision.
8. **Guards (build-enforced):** a unit/guard test that fails if `embed.js`, `instgrm`, `instagram-media`, `api/oembed`,
   `graph.facebook.com` or `instagram_oembed` appear anywhere in app code; one that fails if the Instagram frame or link
   appears in the card, home, team, sponsor, share-image, email, calendar or PDF code; one that the panel writes no storage.
9. **Legal documents (MUST 9; `/legal` owns the words):** new dated frozen Privacy, Data Terms, Terms and Subprocessors
   versions with the review's words as amended by addendum (b), registered in `lib/legal-documents.ts` (`LEGAL_DOCUMENTS`
   :87, `DATA_TERMS_VERSIONS` :151, `SUBPROCESSOR_LIST_VERSIONS` :162). Dated for the promote day, not today. No account-holder
   email while production has no customers (ruled; send it if any exists that day). Point the MUST 9 switch at those dates.
10. **Help (`/docs`):** the `club-site-news` section of `lib/help-content/org.tsx` (articles from :2934; `club-site-news-take-down`
    :3059 and `club-site-news-names` :3038 are the two that change most): what the box is, the two boxes, what a visitor
    sees, the take-down (the club takes it down; our staff switch the box off after 10 days; nothing comes off Instagram).
    **MUST 11:** never say the roster check reads an Instagram post. Run `npm run check:spelling`.
11. **Checks:** `npm run verify:changed`; `npm run typecheck` (shared modules and the headers change); the dev server must
    be restarted at hand-off (new files, `next.config.ts`).
12. **Records:** the plan's ladder item, the board line (`OWNER_BRIEF_PROJECTS.json`, club-website, replace the text), a
    QA-ledger walk (exact logins; a post with both boxes, one box, a Facebook link, a dead post, a phone at 320, the staff
    switch and its stickiness, a client navigation away and back). Run `/review` before handing off; `/legal` checks the
    built words against the review.

## Spike facts the build relies on (so nobody re-derives them)
- Box width: the whole column up to 540 px (542 with its edge); at 1280 it is 540 in the 720 column. Instagram's own script
  forces a 326 px minimum that made a 320 phone scroll sideways; the frame route has no minimum and drew cleanly at 270 px.
- Height on a 390 phone, caption hidden: about 540–660 px depending on the post; the add window's box about 600 px.
- Caption hidden: the frame without `captioned/` carries no caption text at all (four posts checked).
- A Reel plays in place with sound on the tap (measured); a carousel swipes, and its video played on the owner's phone
  (my own click on it opened Instagram in a new tab instead, so walk it); video comes from `scontent-*.cdninstagram.com`, inside
  Instagram's frame (not our policy's business).
- Cookies Instagram set (Chromium, third-party cookies allowed): `mid` (400 days), sometimes `csrftoken`. The policy names
  none, by design.
- The owner checked the throwaway page on their phone: all fine.

## Do not
Load Instagram's script. Call Meta from our server, for any reason (including "is this post still there"). Store anything
of Meta's. Count or time taps. Show the box anywhere but the post's own page and the add window's preview. Remember a
visitor's choice. Build Facebook's box (it gets its own review). Undo a staff switch-off from the club's side. Commit without
the owner's word.
