/**
 * A CLUB'S OWN INSTAGRAM POST SHOWN IN PLACE, BEHIND A TAP (Club Website Stage 4 add-on; owner rulings 2026-12-04, calls 1–9 and
 * the two spike rulings; /legal CLUB_WEBSITE_INSTAGRAM_EMBED_REVIEW.md MUSTs 1–14; drawing CLUB_WEBSITE_INSTAGRAM_EMBED_DRAWINGS.html).
 *
 * Pure: the one decision (MUST 12) and the policy switch (MUST 9). The server read is `lib/club-news-instagram-server.ts`; the
 * panel is `components/public/InstagramPanel.tsx`. ⚠ FRAME ONLY (ruled): never Instagram's script, never its blockquote, never
 * oEmbed, never a call to Meta from our server (tests/unit/club-news-instagram-guard.test.ts fails the build on any of them).
 */
import { stripeKeyIsTest } from './stripe-mode';
import { photoPolicyInForce } from './club-photos-switch';
import { instagramPostOf, type NewsLinkCheck } from './club-news-rules';
import { NEWS_INSTAGRAM_VERSION, NEWS_OWN_POST_VERSION } from './club-news-words';

/**
 * The version date of the Terms, Privacy Policy and Data Terms that carry the Instagram words (/legal's review and its addenda,
 * frozen 2026-12-04 as `2026-12-05`). ⚠ PROVISIONAL, as those files are: the release that first takes them to production
 * renames them to its own promote day, and THIS CONSTANT MOVES IN THE SAME COMMIT (the guard test fails while it names a date
 * that is not a registered version of all three). null = not frozen: no button anywhere, dev included (a test proves it).
 */
export const INSTAGRAM_POLICY_VERSION: string | null = '2026-12-06';

type Env = Record<string, string | undefined>;

/**
 * MUST 9, policy first: may any page offer the box? Off while the version is null. With a LIVE Stripe key (production) only once
 * the dated versions are in force (their own day counts, the photo switch's rule); with a TEST key (dev, staging) at once, so the
 * build can be walked before a release (the photo switch's pattern, said out loud 2026-12-04).
 */
export function instagramBoxOn(env: Env = process.env, version: string | null = INSTAGRAM_POLICY_VERSION, today?: string): boolean {
  if (version === null) return false;
  if (stripeKeyIsTest(env.STRIPE_SECRET_KEY)) return true;
  return photoPolicyInForce(version, today);
}

// ── The two boxes' records, at a save (lib/club-news-desk.ts saveClubPost) ─────────────────────────────────────────────

/** A post's stored link and both boxes' records, as a save reads them. */
export type LinkRecordRow = {
  link_url: string | null; link_own_post_at: string | null; link_own_post_version?: string | null;
  link_nobody_said_no_at?: string | null; link_nobody_said_no_version?: string | null;
};
/**
 * A box's record (time and words' version): kept as it was while the same link stays ticked under the same words, so an edit
 * never re-dates the club's attestation; stamped now when the box is newly ticked, the link changes, or the words the club read
 * changed (the version names the words shown: an Instagram link's trimmed tick is `NEWS_INSTAGRAM_VERSION`, a Facebook link's is
 * `NEWS_OWN_POST_VERSION`). Cleared when unticked or without a link.
 */
export function boxRecord(
  url: string | null, ticked: boolean, version: string,
  existing: { url: string | null; at: string | null; version: string | null } | null, now: string,
): { at: string | null; version: string | null } {
  if (!url || !ticked) return { at: null, version: null };
  if (existing?.at && existing.url === url && existing.version === version) return { at: existing.at, version };
  return { at: now, version };
}
/** Both boxes' columns for one save. The second box exists only for an Instagram link (call 6; MUST 8). */
export function linkRecords(link: NewsLinkCheck | null, ownPost: boolean, nobodySaidNo: boolean, existing: LinkRecordRow | null, now: string) {
  const url = link?.ok ? link.url : null;
  const instagram = link?.ok === true && link.network === 'instagram';
  const own = boxRecord(url, ownPost, instagram ? NEWS_INSTAGRAM_VERSION : NEWS_OWN_POST_VERSION,
    existing ? { url: existing.link_url, at: existing.link_own_post_at, version: existing.link_own_post_version ?? null } : null, now);
  const nobody = boxRecord(instagram ? url : null, nobodySaidNo, NEWS_INSTAGRAM_VERSION,
    existing ? { url: existing.link_url, at: existing.link_nobody_said_no_at ?? null, version: existing.link_nobody_said_no_version ?? null } : null, now);
  return {
    link_own_post_at: own.at, link_own_post_version: own.version,
    link_nobody_said_no_at: nobody.at, link_nobody_said_no_version: nobody.version,
  };
}

/** What the club's News tab and a post's window say about our staff's step for one Instagram post (call 9): told (the 10 days
 *  run; `deadline` is their last day, a day key) or switched off (sticky, MUST 14). Never the reason, never who asked. */
export interface InstagramStaffNotice { code: string; postId: string | null; state: 'told' | 'switched_off'; deadline: string }

/** A post's stored record, as the page reads it fresh at render (never from the form, never from the cached News core). */
export interface InstagramRecord {
  linkUrl: string | null;
  ownPostAt: string | null;
  ownPostVersion: string | null;
  nobodyAt: string | null;
  nobodyVersion: string | null;
}

/**
 * MUST 12, decided at render from the stored record: the Instagram post to offer behind "Show this Instagram post", or null for
 * today's plain link only. Every input must hold: the link is one Instagram post; BOTH boxes are stamped, both on the current
 * Instagram words version (a post saved before the build, or with one box, never gets it; unticking removes it); our staff
 * have not switched it off (MUST 14); the policy switch is on (MUST 9); and the club shows a families' email (MUST 13 (b): the
 * take-down line is a family's only way to say no, so no email means no button, as with photos).
 */
export function instagramBoxOffered(input: {
  record: InstagramRecord; switchedOff: boolean; policyOn: boolean; familiesEmail: string | null;
}): { kind: 'p' | 'reel'; code: string } | null {
  const { record: r } = input;
  const post = instagramPostOf(r.linkUrl);
  if (!post) return null;
  if (!r.ownPostAt || r.ownPostVersion !== NEWS_INSTAGRAM_VERSION) return null;
  if (!r.nobodyAt || r.nobodyVersion !== NEWS_INSTAGRAM_VERSION) return null;
  if (input.switchedOff || !input.policyOn || !input.familiesEmail) return null;
  return post;
}
