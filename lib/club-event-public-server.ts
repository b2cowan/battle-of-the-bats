import 'server-only';
/**
 * THE PUBLIC READS OF A CLUB'S EVENTS (Board Ready Stage 5 Part 3 Session 2). The only door a public page has to a club event:
 * the event's own page (its body, its metadata and its preview card) and the house league season schedule's row (E11). Each
 * asks the club's page rule (`publicClubRefusal(…, 'events')`: the site switch, the plan's Events, the release hold) and an
 * Everyone event only (`eventReaches(…, 'public')`), in the events lib's own reads.
 * tests/unit/board-ready-stage5-p2-listing.test.ts names the public files that may come here and holds that nothing else does.
 */
import { cache } from 'react';
import { getClubBySlug } from './club-page-meta';
import { publicClubRefusal } from './public-club-access';
import { readClubEvents, readEventPagePaths, readListedEvents, readPublicEvent, readSignupEvents } from './club-events-server';
import { eventReaches } from './club-event-team-row';
import { eventPagePath } from './club-event-public';
import type { OpenNowEvent } from './club-open-now';
import { comingUpWhen, type ClubEvent } from './club-events';
import { isCampKind } from './club-event-camp';
import { signupByDay, signupTakesChanges } from './club-event-signup';
import { campsOpen } from './camps-open';
import { openEventSignup, readEventSignupForm, readPeopleComingMany, readSignupBox, type OpenedSignup } from './club-event-signup-server';
import type { SignupBox } from './club-event-signup';
import { openCampSignup, readCampBox, readCampSignupForm, type CampBox, type MyCampSignup } from './club-camp-signup-server';
import type { SignupFormView } from './club-form-signup';
import type { TeamClubEvent } from './club-event-team-row';
import type { Organization } from './types';
import { orgTimeZone, tournamentToday } from './timezone';

/** An event at its public address, with its club and the club's own today (Club time zone 2D): one clock read, in the club's
 *  zone, for the page, its title and its card, so none of them can disagree about whether the event has ended. */
export type EventAt = { org: Organization; event: ClubEvent; today: string };

/**
 * The event at a public address, with its club — or null for every address that shows nothing (no club, a closed site, no
 * Events or the hold, a Club staff event, a deleted or unknown one). Once per request: the page, its title and its card ask
 * it, on the club read the layout already made (`getClubBySlug`, cached). `today` is the club's day at this read (2D): "has
 * it ended" is the page's own rule. The family's link (30 days after) is NOT read on it: the camp and event emails choose which
 * link to send on Toronto's day until Stage 3, so the link's doors keep Toronto's too (else an email could carry a dead link).
 */
export const readClubEventPage = cache(async (orgSlug: string, eventSlug: string): Promise<EventAt | null> => {
  const org = await getClubBySlug(orgSlug);
  if (!org || publicClubRefusal(org, 'events')) return null;
  const event = await readPublicEvent(org, eventSlug);
  return event ? { org, event, today: tournamentToday(undefined, orgTimeZone(org)) } : null;
});

/** The event page's sign-up box (Session 3B; drawing tabs 2 and 3), counted at this request (ruling 5): for the event this
 *  door already read, so a Club staff event, the hold and a plan without Events never get a box. */
export const readEventPageBox = (event: ClubEvent, orgId: string): Promise<SignupBox> => readSignupBox(event, orgId);

/** A camp's box (Board Ready Stage 7 Session 3; drawing tab 3): each session's spots counted now, for the camp this door
 *  already read (so the hold, a Club staff camp and a plan without Events never get one). */
export const readEventPageCampBox = (event: ClubEvent, orgId: string): Promise<CampBox> => readCampBox(orgId, event);

/**
 * Open now's events (Session 3B; club website E5): the club's Everyone events whose sign-up box is OPEN at this request —
 * the event page's own box, so the row leaves the moment the page says full, closed or cancelled. A club whose page rule
 * shuts its events (no Events, the hold) lists none. Read by the club home and the tournament host card (lib/club-home-data.ts).
 */
export async function readOpenNowEvents(org: Organization, today: string): Promise<OpenNowEvent[]> {
  const events = await readSignupEvents(org, today);
  // One count read for the page's events (Lighter page loads Stage 3; was one per event), still at this request. The
  // club card is read once per request already (`readEventCardClub`, cached). The event page's own box reads its own.
  const now = new Date().toISOString();
  const counted = await readPeopleComingMany(events.map(({ event }) => event.id));
  const boxes = await Promise.all(events.map(({ event }) => readSignupBox(event, org.id, now, counted)));
  // A camp (Stage 7 Session 3) is open while its own box is: by its sign-up day, or its last session's first day (owner 2026-12-25).
  // One whose sign-ups have closed reads nothing more: it stays in this list until its last day.
  const camps = await Promise.all(events.map(({ event }) => (isCampKind(event.kind) && signupTakesChanges(event, now) ? readCampBox(org.id, event, now) : Promise.resolve(null))));
  return events.flatMap(({ event, slug }, i) => {
    const box = boxes[i];
    const camp = camps[i];
    if (camp?.kind === 'open') return [{ id: event.id, name: event.name, path: eventPagePath(slug), byDay: signupByDay(event) }];
    return box.kind === 'open' ? [{ id: event.id, name: event.name, path: eventPagePath(slug), byDay: box.byDay }] : [];
  });
}

/** A Coming up row (club website Stage 4, E2/N19): an Everyone event not yet over, with its page (null without one). */
export type ComingUpEvent = {
  id: string; name: string; startsOn: string; endsOn: string; cancelled: boolean; pagePath: string | null;
  /** The row's caption: its day, time and place (`comingUpWhen`). */
  when: string;
};

/**
 * Coming up on the club's News page and the home's News part (club website Stage 4; E2: every public event is there): the
 * club's Everyone events that have not ended, soonest first. A cancelled one stays, marked, until its day has passed (N19).
 * A club whose page rule shuts its events (no Events, the hold) lists none. Read by lib/club-news-server.ts only.
 */
export async function readComingUpEvents(org: Organization, today: string): Promise<ComingUpEvent[]> {
  if (publicClubRefusal(org, 'events')) return [];
  const events = (await readClubEvents(org.id))
    .filter(e => eventReaches({ shownTo: e.shownTo }, 'public') && e.endsOn >= today)
    // Stage 7 (C18's hold): a camp or clinic is on no public surface until camps open.
    .filter(e => !isCampKind(e.kind) || campsOpen())
    .sort((a, b) => (a.startsOn === b.startsOn ? a.id.localeCompare(b.id) : a.startsOn.localeCompare(b.startsOn)));
  const pages = await readEventPagePaths(org.id, events.map(e => e.id));
  return events.map(e => ({
    id: e.id, name: e.name, startsOn: e.startsOn, endsOn: e.endsOn, cancelled: e.cancelledAt !== null, pagePath: pages.get(e.id) ?? null,
    // A camp's sessions each keep their own time (its page lists them), so its row names its days and place only.
    when: comingUpWhen(e.camp ? { ...e, allDay: true } : e),
  }));
}

/** A season schedule's event row: the event as a team schedule lists it, and its page inside the club's site (null without one). */
export type SeasonEventRow = { event: TeamClubEvent; pagePath: string | null };

/**
 * E11 (ruling 7): the Everyone events listed on this house league season's division, for its public schedule — the families'
 * listing read itself (`readListedEvents`, the 'public' audience), never a copy; each with its page. A club whose page rule
 * shuts its events (no Events, the hold) lists none.
 */
export async function readSeasonEventRows(org: Organization, seasonId: string, divisionId: string | null): Promise<SeasonEventRow[]> {
  if (publicClubRefusal(org, 'events')) return [];
  const events = await readListedEvents(org.id, { kind: 'league', seasonId, divisionId }, 'public');
  const pages = await readEventPagePaths(org.id, events.map(e => e.id));
  return events.map(event => ({ event, pagePath: pages.get(event.id) ?? null }));
}

/**
 * The sign-up page (Part 3 Session 3, ruling 5): the event page's own read first (so every address that shows nothing shows
 * nothing here too), then the box counted now and the club's questions as a family meets them.
 */
export async function readEventSignupPage(orgSlug: string, eventSlug: string):
  Promise<EventAt & { box: SignupBox; form: SignupFormView } | null> {
  const found = await readClubEventPage(orgSlug, eventSlug);
  if (!found) return null;
  const [box, form] = await Promise.all([readSignupBox(found.event, found.org.id), readEventSignupForm(found.event.id)]);
  return { ...found, box, form };
}

/**
 * A family's Your sign-up (ruling 5): the event's public read, then the family's link through its one door. A link that opens
 * nothing — and an address that shows nothing — read the same: "This link no longer works."
 */
export async function readEventSignupMine(orgSlug: string, eventSlug: string, token: string):
  Promise<EventAt & { mine: OpenedSignup; box: SignupBox; form: SignupFormView } | null> {
  const found = await readClubEventPage(orgSlug, eventSlug);
  if (!found) return null;
  const mine = await openEventSignup(token, { orgId: found.org.id, event: found.event });
  if (!mine.ok) return { ...found, mine, box: { kind: 'none' }, form: { questions: [], documents: [], stamp: '' } };
  // The box is read only for "Sign up again", which a sign-up still coming never shows.
  const box: SignupBox = mine.signup.state === 'coming' ? { kind: 'none' } : await readSignupBox(found.event, found.org.id);
  return { ...found, mine, box, form: mine.form };
}

/** A camp's sign-up page (Stage 7 Session 3): the event page's own read, then the camp's box and its questions. Null for
 *  every address that shows nothing, and for an event that isn't a camp. */
export async function readCampSignupPage(orgSlug: string, eventSlug: string):
  Promise<EventAt & { box: CampBox; form: SignupFormView } | null> {
  const found = await readClubEventPage(orgSlug, eventSlug);
  if (!found || !isCampKind(found.event.kind)) return null;
  const [box, form] = await Promise.all([readCampBox(found.org.id, found.event), readCampSignupForm(found.event.id)]);
  return { ...found, box, form };
}

/** A family's camp Your sign-up (C16): the camp's public read, then the link through the camp's one door. */
export async function readCampSignupMine(orgSlug: string, eventSlug: string, token: string):
  Promise<EventAt & { mine: { ok: true; signup: MyCampSignup } | { ok: false }; box: CampBox } | null> {
  const found = await readClubEventPage(orgSlug, eventSlug);
  if (!found || !isCampKind(found.event.kind)) return null;
  const [mine, box] = await Promise.all([openCampSignup(token, { orgId: found.org.id, event: found.event }), readCampBox(found.org.id, found.event)]);
  return { ...found, mine, box };
}
