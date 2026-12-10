/**
 * CLUB NEWS, THE WORDS (Club Website Stage 4; plan §10's Stage 4 words and the drawing CLUB_WEBSITE_STAGE4_DRAWINGS.html, tabs
 * 3–10). Every sentence News shows lives here, once.
 *
 * ⚠ The automatic kinds' sentences are FIXED, over the club's own data: a team's name, a coach-typed opponent and place, a
 *   score, a division's and a season's names, days and times. No field that holds a person's name reaches them (the guard test
 *   reads every builder's parameters), and a win whose opponent or place names a rostered player is never written at all
 *   (lib/club-news-rules.ts findRosteredName). No AI writes any of it (hard limit).
 * ⚠ Dates and times arrive formatted by the caller through the project's helpers (`formatTime()`: "8:00 a.m.").
 * ⚠ Sentences marked "(new, /marketing)" were not worded on the drawing; they go to /marketing in one pass before the walk.
 */
import { joinWithAnd, pluralize, possessive } from './utils';
import { formatShortWeekdayDate } from './timezone';

// ── The automatic kinds (N6–N9; tab 7) ────────────────────────────────────────────────────────────────────────────

/** A rep win's headline: "Kestrel Bay U13 Ospreys beat Port Ellery 6–2". "beat" is the only verb (a1); without both scores
 *  typed, no score. */
export function winHeadline(w: { team: string; opponent: string; teamScore: number | null; opponentScore: number | null }): string {
  const score = w.teamScore != null && w.opponentScore != null ? ` ${w.teamScore}–${w.opponentScore}` : '';
  return `${w.team} beat ${w.opponent}${score}`;
}
/** A win's second line, when the coach typed a place. */
export const winPlaceLine = (place: string): string => `At ${place}.`;

/** Tryouts open: "Tryouts are open for the Kestrel Bay U13 Ospreys". */
export const tryoutsHeadline = (team: string): string => `Tryouts are open for the ${team}`;
/** The tryout days, up to three: "Tryout days: Sat, Dec 5, 9:00 a.m., Field 2; Sun, Dec 6, 10:00 a.m., Field 2." then
 *  "and 2 more days". Null when no day is set (the post then says only its headline). */
export function tryoutsDaysLine(days: readonly { day: string; time: string | null; place: string | null }[]): string | null {
  if (days.length === 0) return null;
  const shown = days.slice(0, 3).map(d => [d.day, d.time, d.place].filter(Boolean).join(', '));
  const more = days.length - shown.length;
  const tail = more === 1 ? ', and 1 more day' : more > 1 ? `, and ${more} more days` : '';
  return `Tryout days: ${shown.join('; ')}${tail}.`;
}
export const TRYOUTS_LINK = 'Tryout details and sign-up';

/** Spots left: "3 spots left in U11" ("1 spot left in U11", new, /marketing). */
export const spotsLeftHeadline = (left: number, division: string): string =>
  `${pluralize(left, 'spot')} left in ${division}`;
/** At the limit, only where the sign-up page has a waitlist: "U11 is full. The waitlist is open." */
export const spotsFullHeadline = (division: string): string => `${division} is full. The waitlist is open.`;
/** "2026 House League. Sign up by Jan 1, 2027." — the date only when the season has one. */
export const spotsLine = (season: string, closesLabel: string | null): string =>
  closesLabel ? `${season}. Sign up by ${closesLabel}.` : `${season}.`;
export const spotsLink = (division: string): string => `Sign up for ${division}`;

// ── What a visitor reads (tabs 3–5, 9, 10) ────────────────────────────────────────────────────────────────────────

export const NEWS_PUBLIC_WORDS = {
  tab: 'News',
  allNews: 'All news',
  latest: 'Latest news',
  older: 'Show older news',
  empty: 'No news yet.',
  goHome: 'Go to the home page',
  noClubNews: 'No club news yet.',
  tournamentDoor: 'Playing now: scores, schedule and news',
  comingUp: 'Coming up',
  cancelled: 'Cancelled',
  gone: 'This post is no longer on the site.',
  seeLatest: 'See the latest news',
  /** The post page's label before its team chips (tab 5). */
  filedUnder: 'Filed under',
  /** The post page's way back (tab 9's down state draws "‹ News"). */
  back: 'News',
} as const;

/** "4 photos": only photos showing now; a held photo is never counted anywhere public (/legal). */
export const newsPhotoCount = (n: number): string => pluralize(n, 'photo');
/** A post's date everywhere public (tabs 3–5, 10): "Sat, Nov 28"; the year only when it is not this year's. */
export function newsDay(day: string, today: string): string {
  const d = formatShortWeekdayDate(day);
  return day.slice(0, 4) === today.slice(0, 4) ? d : `${d}, ${day.slice(0, 4)}`;
}
/** "4 photos" shows only when more than one photo is showing (tab 4's n4); one photo is the picture itself. */
export const NEWS_COUNT_FROM = 2;
/** A home or team row's caption (tabs 3, 10): the day, then "4 photos" when two or more show (never a held one). */
export function newsRowCaption(day: string, today: string, showing: number): string {
  // dot-join-ok: the row's quiet caption, two items at most (drawn: "Nov 28 · 4 photos", tabs 3 and 10).
  return showing >= NEWS_COUNT_FROM ? `${newsDay(day, today)} · ${newsPhotoCount(showing)}` : newsDay(day, today);
}
/** The parent's email opens with this subject (Stage 3's team-photo one names the team; a post may hold several). */
export const NEWS_TAKE_DOWN_SUBJECT = 'A photo in a News post';
/** A post page's link preview description: FIXED words, never the post's own (a club's words may name a player since the
 *  2026-12-02 ruling; /legal: og:description carries no name). */
export const newsShareDescription = (club: string): string => `News from ${club}.`;
export const newsFiledUnder = (teams: readonly string[]): string => `Filed under ${joinWithAnd(teams)}`;
/** The link's fixed words: never the address, never a fetched title. */
export const NEWS_LINK_TEXT = { instagram: 'See this post on Instagram', facebook: 'See this post on Facebook' } as const;
/** Alt text: FIXED, never the post's words (hard limit). Since 2026-12-02 a club's headline may name a player (owner ruling), and
 *  the policy promises FieldLogicHQ never adds a name to a photo's description — so the headline never reaches the alt. */
export const NEWS_PHOTO_ALT = 'Club photo';

// ── The club's side (tabs 6–8) ────────────────────────────────────────────────────────────────────────────────────

export const NEWS_CLUB_WORDS = {
  ready: 'Ready to post',
  readySub: 'Wins from your rep teams’ results in the last 14 days. Nothing shows until you post one.',
  readySubAuto: 'Wins from the last 14 days that were played before you turned on “Post every win by itself”. Later wins post themselves.',
  onSite: 'On the site',
  onSiteSub: 'Newest first. Your home page shows up to three rows from the last 60 days: the next coming event, if there is one, then your newest posts.',
  downAndDrafts: 'Drafts and taken down',
  writesItself: 'Posts the site writes',
  writesItselfSub: 'The site writes each of these from your results, tryouts and sign-ups. The sentences are the same every time and never include a player’s name, number or stats. FieldLogicHQ doesn’t put ads or its own news on your site.',
  holderReadOnly: 'An owner or admin turns these on or off. You can take down one post from its own window.',
  intro: 'Posts families read on your site’s News page and home page. Don’t name a player, or point at one, in a post.',
  write: 'Write a post',
  postWin: 'Post this win',
  skipWin: 'Skip this win',
  skipped: 'Skipped',
  takeDown: 'Take it down',
  putBack: 'Put it back',
  /** A club post the club took down reopens as a draft (owner 2026-12-02, Q-C). */
  editIt: 'Edit it',
  delete: 'Delete it',
  details: 'Details',
  addFromPhotos: 'Add from Photos',
  addPhotos: 'Add photos',
  upload: 'Upload photos',
  inAPost: 'In a News post',
  automatic: 'Automatic',
  draft: 'Draft',
  saveDraft: 'Save as a draft',
  post: 'Post',
  saveChanges: 'Save changes',
  done: 'Done',
  posted: 'Posted',
  copyLink: 'Copy its link',
  viewIt: 'View it',
  /** In the window of a post that is up: the way back to its public page after the "Posted" window has closed. */
  viewOnSite: 'View it on your site',
  keepDraft: 'Keep this as a draft?',
  winsItself: 'Post every win by itself',
  spotsSub: 'Changes with every sign-up',
  tryoutsSub: 'Comes off when tryouts close',
  winLocked: 'From the game’s result. If the score changes, this changes with it; if it stops being a win, the post comes down.',
  // The photo window's third place (w16) and its door (Session 4B; the hint is new, /marketing: the drawn hint names the game,
  // which the pick does not know until the News page reads it).
  newsChoiceHint: 'Opens Write a post with this photo. If it was sent from a win that’s waiting in Ready to post, it opens Post this win instead.',
  putInPost: 'Put it in a News post',

  // ── Session 4B: the windows' fields and states. Words the drawing names but does not draw are marked (new, /marketing).
  headline: 'Headline',
  optional: 'optional',
  detailsPlaceholder: 'Anything families should know',
  photos: 'Photos',
  linkLabel: 'Link to your Instagram or Facebook post',
  linkPlaceholder: 'Paste the post’s link',
  winHeadlineLabel: 'Headline, written by the site',
  addLine: 'Add a line',
  ownLinePlaceholder: 'A line of your own, under the headline',
  sentFromGameLabel: 'Photos sent from this game',
  whatFamiliesSee: 'What families see',
  canShow: 'Can show',
  held: 'Held',
  postedHint: 'To share it on your own social media pages, copy its link.',
  linkCopied: 'Link copied.', // (new, /marketing)
  close: 'Close',
  cancel: 'Cancel',
  save: 'Save',
  on: 'On',
  off: 'Off', // (new, /marketing: the drawing shows only "On")
  winRowName: 'A rep team’s win',
  winRowSub: 'Unless you tick the box below, a win waits in Ready to post for 14 days until someone posts it.',
  winRowSubHolder: 'Waits in Ready to post.',
  winRowSubOn: 'Wins from the day it was turned on post by themselves.', // (new, /marketing)
  tryoutsRowName: 'Tryouts open',
  tryoutsRowSub: 'A post while a rep team’s tryouts are open.',
  spotsRowName: 'Spots left', // the drawing's switch says "Spots filled"; N8 and the notes say "Spots left" (said out loud, 4B)
  spotsRowSub: 'A post when a house league division with a sign-up limit has 5 or fewer spots left, until sign-ups close.',
  deleteHint: 'Delete asks once more, then removes the post for good. Its photos stay in Photos.',
  // (new, /marketing) — named on the drawing, not drawn:
  noTeam: 'No team',
  pickEmpty: 'No photos kept yet. Upload photos, or choose some in Photos first.',
  // The picker as one searchable grid (owner 2026-12-02, asks A1–A6; new, /marketing).
  pickSearch: 'Search photos',
  pickTeam: 'Team',
  pickAllTeams: 'All teams',
  pickNone: 'No photos match. Try a different search or another team.',
  pickClear: 'Clear search and teams',
  pickMoreFailed: 'The next photos didn’t load. Try Show more again.',
  removePhoto: 'Remove this photo',
  loading: 'Loading News…',
  takenDownByClub: 'Taken down',
  readyEmpty: 'No wins waiting. A rep team’s win waits here for 14 days.',
  readyEmptyAuto: 'No wins waiting. Wins from the day you turned on “Post every win by itself” post themselves.',
  onSiteEmpty: 'No posts on your site yet. Write one, or post a win when one is waiting in Ready to post.',
  keepDraftBody: 'Nothing has been posted. A draft waits under Drafts and taken down until you post it.',
  keepDraftYes: 'Keep it as a draft',
  keepDraftNo: 'Don’t keep it',
  deleteTitle: 'Delete this post?',
  deleteBody: 'It’s removed for good. Its photos stay in Photos.',
  deleteTold: 'A photo in this post is part of a parent’s request to FieldLogicHQ, so the post can’t be deleted yet. Nothing about the post has changed.',
  photosWaitBody: 'The post goes up with the photos that can show. The others join it when everyone in them has said yes.',
  photosStay: 'Photos in a post stay while the post is up.', // owner ruling 2026-12-01 (b), /legal's words
  pickRefused: 'Can’t go in a post',
  pickTold: 'A parent asked for it to come down',
  notAWin: 'This game is no longer a win, so it can’t be posted.',
  gone: 'This post changed since you opened it. Close this window and open it again.',
  failed: 'That didn’t go through. Try again.',
  loadFailed: 'News couldn’t load. Try again in a moment.',
  photosFailed: 'Your photos couldn’t load. Try again in a moment.',
  savedDraftToast: 'Saved as a draft.',
  savedToast: 'Changes saved.',
  takenDownToast: 'Taken down. You’ll find it under Drafts and taken down.',
  putBackToast: 'Back on the site.',
  /** The post's own window stays open and now reads as a draft; the section it sits in is "Drafts and taken down", so the
   *  toast says what happened to the post, not a place. */
  reopenedToast: 'Reopened as a draft. It isn’t on the site until you post it.',
  backToReadyToast: 'Back in Ready to post.',
  skippedToast: 'Skipped. You can put it back from Drafts and taken down until the game is 14 days old.',
  deletedToast: 'Deleted.',
  settingsSavedToast: 'Saved.',
  winPostedToast: 'Posted. It’s on your site now.',
  stillNotAWin: 'This game still isn’t a win, so the post can’t go back up.',
  // Our staff's hold (Stage 8 follow-ups, Phase D; T17, D1; owner 2026-12-09 Q1: it starts when the club is told). The row's two
  // words are drawing tab 5's (the News list, after); the refusal is new (/marketing) and follows the drawn window's sentence.
  takenDownByStaff: 'Taken down by FieldLogicHQ, at a parent’s request',
  byFieldLogicHQ: 'FieldLogicHQ',
  heldRefused: 'Only FieldLogicHQ can put this post back up. Once the name is out, email FieldLogicHQ support to ask for it to go back up.',
  // What the club reads once our staff took the post down (Session 3; the drawing's tab 5, the post still editable): it can edit or
  // delete, and asks us by email; there is no Put it back and no Post.
  takenDownNotice: 'FieldLogicHQ took this News post off your website because a parent or guardian asked for a child’s name to come off. You can edit it, but only FieldLogicHQ can put it back. Once the name is out, email FieldLogicHQ support to ask for it to go back up. You can also delete the post.',
  /** A win the site wrote, held: its headline is the site’s, but the club’s own line can be cleared (the drawing’s caption). */
  heldWinNotice: 'FieldLogicHQ took this News post off your website because a parent or guardian asked for a child’s name to come off. The site wrote this win, so it can’t be reworded. Your own line can be cleared while FieldLogicHQ holds it, and only FieldLogicHQ can put the post back.',
  /** The same, when the win carries no line of the club's own: nothing to clear, so nothing is promised. */
  heldWinNoticeNoLine: 'FieldLogicHQ took this News post off your website because a parent or guardian asked for a child’s name to come off. The site wrote this win, so it can’t be reworded, and only FieldLogicHQ can put the post back.',
  clearLine: 'Clear the line',
  /** The name question's lead button when the post is one our staff took down (the club saves; nothing goes up). */
  saveAnyway: 'Save it anyway',
} as const;

/** "Add 2 photos" (w7's foot follows the selection). */
export const addPhotosButton = (n: number): string => (n === 0 ? NEWS_CLUB_WORDS.addPhotos : `Add ${pluralize(n, 'photo')}`);
/** "30 of 80". */
export const headlineCount = (n: number, max: number): string => `${n} of ${max}`;
/** The picker's foot, left: what is chosen out of what the post has room for. */
export const pickChosen = (n: number, room: number): string => (n === 0 ? `Choose up to ${room}` : n >= room ? `${n} of ${room} chosen, the most this post can hold` : `${n} of ${room} chosen`);
/** Under the grid: "Show more · 40 of 1,386 shown" (the same button and words as Families). */
// dot-join-ok: the button's own words, the same as Families' Show more (owner-ruled drawing 2026-12-02, A3); two items, one quiet caption
export const pickShowMore = (shown: number, of: number): string => `Show more · ${shown.toLocaleString('en-CA')} of ${of.toLocaleString('en-CA')} shown`;
/** A held photo's caption in Add from Photos: "Held: 3 haven't said yes". */
export const pickWaits = (n: number): string => `Held: ${n} ${n === 1 ? 'hasn’t' : 'haven’t'} said yes`;
/** (new, /marketing) Post this win: the photos from the game still to be looked at in Photos. */
export const pickWaitingFromGame = (n: number): string =>
  `${pluralize(n, 'more photo')} from this game ${n === 1 ? 'waits' : 'wait'} in Photos, under To look at.`;
/** A post that is up: "On the site since Nov 28. Posted by Dana Whitfield. Changes show at once." */
export const upSince = (date: string, by: string | null): string =>
  `On the site since ${date}.${by ? ` Posted by ${by}.` : ''} Changes show at once.`;
/** A post that is down (6i). */
export const downSince = (date: string, by: string | null): string =>
  `Taken down ${date}${by ? ` by ${by}` : ''}. Families can’t see it; its address says it is no longer on the site.`;
/** (new, /marketing) A draft's window. */
export const draftSince = (date: string, by: string | null): string =>
  `A draft, last saved ${date}${by ? ` by ${by}` : ''}. Nothing shows until you post it.`;
/** The quiet line under "On the site since…" on a post whose words named a rostered player and the club said
 *  "Post it anyway" (owner 2026-12-02; /legal's SHOULD). Only the club's window shows it; never the player's name. */
export const namesPlayerConfirmed = (date: string, by: string | null): string =>
  `Names a player: confirmed${by ? ` by ${by}` : ''} on ${date}.`;
/** "Posted" (w17): the drawn body. */
export const postedBody = (headline: string): string => `“${headline}” is on your site now, in News and on your home page.`;
/** An automatic post's window (6j; the tryouts sentence is new, /marketing). */
export const autoHint = (kind: 'tryouts' | 'spots'): string => (kind === 'spots'
  ? 'Automatic. Written from this division’s sign-ups; the count changes with each one. It comes down by itself when sign-ups close.'
  : 'Automatic. Written from this team’s tryouts. It comes down by itself when tryouts close.');
export const autoTakeDownHint = (kind: 'tryouts' | 'spots'): string =>
  `Takes down this post only. ${kind === 'spots' ? 'Other divisions keep theirs.' : 'Other teams keep theirs.'} To stop this kind of post, an owner or admin turns it off under Posts the site writes.`;

/** The name question without naming anyone (/legal, Session 4B carry-in 6): a seat that can't read that roster. */
export const NAME_ASK_ANON = 'This post names a player on your roster. A name on the open web can’t be taken back.';
/** "next to a photo" / "next to 3 photos" (/legal's words, 2026-12-02 MUST 2). */
const nextToPhotos = (n: number): string => (n === 1 ? 'next to a photo' : `next to ${n} photos`);
export const nameAskAnonPhotos = (photos: number): string =>
  `This post names a player on your roster ${nextToPhotos(photos)}. Anyone can see it, and a name with a photo can’t be taken back.`;

/** "In 2 News posts". */
export const inNewsPosts = (n: number): string => `In ${pluralize(n, 'News post')}`;
/** "2 of 3 kinds post by themselves". */
export const kindsOn = (on: number): string => `${on} of 3 kinds post by themselves`;
/** A row's photo count for the club: "3 photos, 1 held back" / "3 photos, all held back". */
export function clubPhotoCount(total: number, held: number): string {
  const n = newsPhotoCount(total);
  if (held <= 0) return n;
  return held >= total ? `${n}, all held back` : `${n}, ${held} held back`;
}
/** Before Post, when a photo can't show yet (c1): "1 of 3 photos can't show yet." */
export const photosWaitLine = (held: number, total: number): string => `${held} of ${total} ${total === 1 ? 'photo' : 'photos'} can’t show yet.`;
/** Post this win: "3 photos sent from this game". */
export const sentFromGame = (n: number): string => `${pluralize(n, 'photo')} sent from this game`;

/** The honest hint under the words (/legal's words). */
export const NEWS_NAME_HINT =
  'Don’t name a player, and don’t point at one (a number, “our goalie”). We check your roster for full names; we can’t catch a nickname or a first name alone.';
/** The win's own line hint. */
export const NEWS_WIN_LINE_HINT = 'Don’t name a player or point at one (a number, “our goalie”).';

/** A rostered name in a club's own words: asked once, never refused, photos or not (owner ruling 2026-12-02, replacing N13's
 *  refusal with photos). With photos the words say the name sits beside them. Names the player only to a seat that can read
 *  that roster (Session 4B carry-in 6). */
export const NAME_ASK_TITLE = 'Post it with a player’s name?';
export const nameAskBody = (name: string, team: string, photos: number): string => (photos > 0
  ? `This post names ${name}, who is on your ${team} roster, ${nextToPhotos(photos)}. Anyone can see it, and a name with a photo can’t be taken back.`
  : `This post names ${name}, who is on your ${team} roster. A name on the open web can’t be taken back.`);
export const NAME_ASK_BACK = 'Go back';
export const NAME_ASK_POST = 'Post it anyway';

/** N14: the plain refusal while a pasted link is wrong. */
export const LINK_REFUSED = 'That doesn’t look like a link to one Instagram or Facebook post. Open the post, tap Share, tap Copy link, then paste it here.';
/** The "our own post" tick: its words and their version (kept with the tick, the sender-tick pattern). */
export const NEWS_OWN_POST_VERSION = 'own-post 2026-12-01';
export const ownPostTick = (club: string): string => `This is ${possessive(club)} own post`;
export const OWN_POST_SMALL =
  'Only link to your own posts. Players in it may have said no to photos here; check before you post it.';

// ── A club's own Instagram post shown in place, behind a tap (Stage 4 add-on; drawing CLUB_WEBSITE_INSTAGRAM_EMBED_DRAWINGS.html
//    tab 7). Lines marked Legal are /legal's words verbatim (CLUB_WEBSITE_INSTAGRAM_EMBED_REVIEW.md) and change only through
//    /legal; the others went through /marketing (2026-12-04). ⚠ MUST 11: nothing here says the roster check reads Instagram.

/** The words version BOTH boxes record for an Instagram link (the trimmed tick and the second box; /legal addendum). A change to
 *  either line, or to the second box, moves it, and the page then offers the box only after the club ticks again. */
export const NEWS_INSTAGRAM_VERSION = 'instagram-embed 2026-12-04';
/** The tick's small line for an Instagram link only (Legal, addendum 2026-12-04: the second box says the rest). */
export const OWN_POST_SMALL_INSTAGRAM = 'Only link to your own posts.';
/** The second box (Legal, MUST 8). */
export const NOBODY_SAID_NO = 'Nobody in this post has said no to photos on our website.';
/** Instagram's own privacy policy, linked from the notice line (MUST 2). */
export const INSTAGRAM_POLICY_URL = 'https://privacycenter.instagram.com/policy/';
export const INSTAGRAM_WORDS = {
  /** Post page · the button (Legal, MUST 1). */
  show: 'Show this Instagram post',
  /** Post page · the notice above the button (Legal, MUST 2); "Instagram's policy ↗" follows it. */
  noticePage: 'Showing this post loads it from Instagram. Instagram can see that you opened this page and can set its own cookies.',
  /** Add window · the notice beside "Check how it looks" (Legal, addendum 2026-12-04: "you opened it"). */
  noticeWindow: 'Showing this post loads it from Instagram. Instagram can see that you opened it and can set its own cookies.',
  policy: 'Instagram’s policy',
  /** The frame's own name for a screen reader. */
  frameTitle: 'Instagram post',
  loading: 'Loading from Instagram…',
  /** Post page · nothing arrived within 10 seconds (never says why; never says the post exists, MUST 10). */
  failedPage: 'Instagram didn’t load here. You can try the link below to open it on Instagram.',
  /** Add window. */
  check: 'Check how it looks',
  checkAgain: 'Check again',
  failedWindow: 'Instagram didn’t load here.',
  blankHint: 'If the box stays blank, Instagram may not be showing this post on other sites. Check that the post is public, or take the link out.',
  /** The window's foot, boxes not both ticked (call 6). */
  tickBoth: 'Tick both to show the post itself on your site. Until then, your post shows a link to it.',
  /** Under a Facebook link (call 6). */
  facebookLine: 'Facebook posts show as a link on your site.',
  /** MUST 14: the add window, once our staff switched this Instagram post off here (the switch-off is sticky). The photo
   *  notice's voice (owner call 3, 2026-12-04: /marketing's line, read by /legal, no promise changed). */
  switchedOff: 'FieldLogicHQ switched off this Instagram post on your site. To ask about it, email FieldLogicHQ support.',
} as const;
/** (new, /marketing 2026-12-04: "News post" capitalised as the club side writes it; "the Instagram link" named) Our staff told the club that a parent asked for an Instagram post to come down (call 9, the photo notice's
 *  shape, `lib/club-photo-words.ts` staffNotice*): the News tab and the post's window. */
export const instagramToldLead = (headline: string | null): string =>
  headline
    ? `A parent or guardian asked FieldLogicHQ to stop your News post “${headline}” from showing its Instagram post.`
    : 'A parent or guardian asked FieldLogicHQ to stop one of your News posts from showing its Instagram post.';
export const instagramToldBody = (by: string): string =>
  `Take the News post down, or take the Instagram link out of it. If the Instagram post still shows on your site after ${by}, FieldLogicHQ will switch it off there. It stays on Instagram until you take it down there.`;

/** The row's chip while the club's ten days run (the drawing's tab 5): the last day. */
export const nameToTakeOutBy = (by: string): string => `A name to take out by ${by}`;
/** Our staff told the club a parent asked for a child's name to come out of a News post (Phase D, Session 3; the drawing's tab 5):
 *  the News tab and the post's window. `posted` is the day the post went up. Never why, never who asked. */
export const staffToldLead = (posted: string): string =>
  `A parent or guardian asked FieldLogicHQ to take a child’s name out of your ${posted} News post.`;
/** The button on the News tab's notice (a notice, a name, an Instagram link): opens that post's own window so the club does not
 *  have to find the post in the list. Never in the window itself, which carries its own copy of the notice. */
export const STAFF_TOLD_OPEN_POST = 'Open the post';
export const staffToldBody = (by: string): string =>
  `Take the name out, or take the post down. If the name is still on your site after ${by}, FieldLogicHQ will take the whole post off.`;

/** Why a win came down by itself (c2). The score sentence is the drawing's; the rest are new (/marketing). */
export function takenDownWhy(why: { reason: 'not_a_win' | 'not_public'; cancelled: boolean; scrimmage: boolean; copied: boolean;
  teamScore: number | null; opponentScore: number | null }): string {
  if (why.reason === 'not_public') return 'Taken down automatically: the team’s schedule is no longer public.';
  if (why.cancelled) return 'Taken down automatically: the game was cancelled.';
  if (why.scrimmage) return 'Taken down automatically: the game was marked a scrimmage.';
  if (why.copied) return 'Taken down automatically: the game now comes from a tournament’s schedule.';
  // The score sentence only when the typed score really is not a win; a result changed to a loss or a tie with the old
  // winning score still typed says the generic line below, not a false "score was changed".
  if (why.teamScore != null && why.opponentScore != null && why.teamScore <= why.opponentScore) {
    return `Taken down automatically: the score was changed to ${why.teamScore}–${why.opponentScore}, so it’s no longer a win.`;
  }
  return 'Taken down automatically: the game is no longer recorded as a win.';
}
