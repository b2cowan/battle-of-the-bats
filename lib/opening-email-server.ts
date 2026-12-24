import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { getClubSeason } from './club-page-meta';
import { clubContactAndMailingAddress, clubEmailFacts } from './club-email-context';
import { resolvePublicClub } from './public-club-page';
import { resolvePublicTryout } from './public-tryout';
import { readTeamTryout } from './club-tryouts';
import { isPublicLeagueSeason } from './league-game-changes-server';
import { clubDay, clubWallClock, registrationState } from './league-registration-state';
import { isTeamWorkspaceOrg } from './team-workspace-kind';
import { addCalendarDays, orgDayKey, orgTimeZone, tournamentToday } from './timezone';
import { withEarlyBird } from './league-early-bird';
import { saveWords } from './house-league-season';
import { orgHref } from './club-base';
import { publicTryoutHref } from './public-tryout-links';
import { EMAIL_BATCH_SIZE, sendEmailBatch } from './email';
import { familySenderName } from './email-club-identity';
import { warmEmailDocument } from './email-envelope-warm';
import { stoppedAmong } from './email-address-stops';
import { buildOpeningUnsubscribeUrl, generateOpeningUnsubscribeToken, oneClickUnsubscribeHeaders } from './unsubscribe-token';
import { askedOnDay, openingEmailHtml, openingEmailSubject, tryoutFactsLine } from './opening-email-message';
import type { Organization } from './types';
import {
  OPENING_EMAIL_WORDS_VERSION,
  openingEmailConsent,
  openingEmailOffered,
  tryoutSeasonLabel,
  type OpeningEmailClub,
  type OpeningEmailKind,
} from './opening-email';
import { openingEmailOn } from './opening-email-switch';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * "EMAIL ME WHEN IT OPENS" — THE SERVER'S SIDE (Club Website Stage 9, Session 9A; mig 656; /legal MUSTs 1–6, 8, 10, 11).
 *
 * The sign-up is resolved from the SAME public readers the page uses (`resolvePublicClub` / `resolvePublicTryout`), so the
 * route takes a sign-up exactly when the page shows the button: the club's public gate (its plan's modules), the coming
 * state, both identity facts and the policy switch (`openingEmailOffered`). The words kept are rebuilt here from those
 * reads, never taken from the visitor.
 *
 * Nothing here returns an address. The admin reads a COUNT (q4); no function lists the rows.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const SIGNUPS = 'club_opening_email_signups';
const STOPS = 'club_opening_email_stops';

/** A page a visitor may sign up on, with the exact words they were shown. */
export type OpeningEmailPage = {
  orgId: string;
  kind: OpeningEmailKind;
  seasonId: string | null;
  programYearId: string | null;
  words: string;
  /** The page's path on the platform address, as the record keeps it. */
  page: string;
  /** The date the page shows for it (mig 657): the Form opens day, or the last tryout day. The unsent clock reads it. */
  lastDateShown: string;
};

/** The club as the words name it, from one read of its public-site row (never `organizations.contact_email`). */
async function clubForWords(org: { id: string; name: string }): Promise<OpeningEmailClub> {
  const { contact, mailingAddress } = await clubContactAndMailingAddress(org.id);
  return { name: org.name, contact, mailingAddress };
}

/** A house league season page that offers "Email me" now, or null. */
export async function seasonOpeningPage(orgSlug: string, seasonSlug: string): Promise<OpeningEmailPage | null> {
  const org = await resolvePublicClub(orgSlug, 'league');
  if (!org) return null;
  const season = await getClubSeason(org.id, seasonSlug);
  if (!season || !isPublicLeagueSeason(season)) return null;
  const club = await clubForWords(org);
  // The club's own wall clock (Club time zone 2C), as the season page and the sign-up route read it: they never disagree.
  const coming = registrationState(season, clubWallClock(undefined, orgTimeZone(org))) === 'opensAhead';
  if (!openingEmailOffered({ switchOn: openingEmailOn(), club, coming })) return null;
  const words = openingEmailConsent(club, { kind: 'season', seasonName: season.name });
  if (!words || !season.registrationOpenAt) return null;
  return {
    orgId: org.id, kind: 'season', seasonId: season.id, programYearId: null, words, page: `/${org.slug}/league/${season.slug}`,
    // Stored as the club typed it (a literal Z): its first ten characters ARE the club's day.
    lastDateShown: season.registrationOpenAt.slice(0, 10),
  };
}

/** A club team's tryout page that offers "Email me" now, or null. Never a standalone coach's team (q9). */
export async function tryoutOpeningPage(orgSlug: string, teamSlug: string): Promise<OpeningEmailPage | null> {
  const resolved = await resolvePublicTryout(orgSlug, teamSlug);
  if (!resolved || isTeamWorkspaceOrg(resolved.org)) return null;
  const { org, team, seasons } = resolved;
  // The club's own today (Club time zone 2C), as the team's tryout page reads it.
  const zone = orgTimeZone(org);
  const { season, standing } = await readTeamTryout(team, seasons, tournamentToday(undefined, zone), zone);
  if (!season) return null;
  const club = await clubForWords(org);
  if (!openingEmailOffered({ switchOn: openingEmailOn(), club, coming: standing.state === 'notOpenYet' })) return null;
  const words = openingEmailConsent(club, { kind: 'tryout', teamName: team.name, seasonLabel: tryoutSeasonLabel(season) });
  if (!words || !standing.lastDay) return null;
  return {
    orgId: org.id, kind: 'tryout', seasonId: null, programYearId: season.id, words, page: `/${org.slug}/teams/${team.slug}/tryouts`,
    lastDateShown: standing.lastDay,
  };
}

/** Is this address on the club's stop list? Fails closed: a failed read counts as stopped, so nothing is kept or sent. */
async function isStopped(orgId: string, email: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from(STOPS).select('email').eq('org_id', orgId).eq('email', email).maybeSingle();
  if (error) { console.error('[opening-email] stop read failed:', error.message); return true; }
  return !!data;
}

/**
 * Keep the yes (MUST 4). A repeat for the same target is a no-op (the unique index), and an address on the club's stop list
 * is kept from this list (MUST 8): nothing is written. The caller answers the same either way (MUST 5).
 */
export async function keepOpeningEmailSignup(page: OpeningEmailPage, email: string): Promise<void> {
  if (await isStopped(page.orgId, email)) return;
  const { error } = await supabaseAdmin.from(SIGNUPS).insert({
    org_id: page.orgId,
    kind: page.kind,
    season_id: page.seasonId,
    program_year_id: page.programYearId,
    email,
    words_version: OPENING_EMAIL_WORDS_VERSION,
    words_shown: page.words,
    page: page.page,
    last_date_shown: page.lastDateShown,
  });
  // 23505 = already waiting for this target: the same answer, nothing new kept.
  if (error && error.code !== '23505') throw new Error(`opening email sign-up failed: ${error.message}`);
}

/**
 * Take an address off the club's list (MUST 10): the parent's own "Take my address off" (`visitor`) or the club's "Remove an
 * address" (`club`). The stop is written FIRST, so a failure part-way still keeps the address from the list; then every
 * waiting row for it at this club goes (a row being sent right now, or already sent, stays: a sent row is the proof of the
 * yes). Same result whether or not it was waiting.
 */
export async function stopOpeningEmailAddress(orgId: string, email: string, source: 'visitor' | 'club' | 'unsubscribe'): Promise<void> {
  const { error: stopError } = await supabaseAdmin.from(STOPS).insert({ org_id: orgId, email, source });
  if (stopError && stopError.code !== '23505') throw new Error(`opening email stop failed: ${stopError.message}`);
  const { error } = await supabaseAdmin.from(SIGNUPS).delete()
    .eq('org_id', orgId).eq('email', email).is('claimed_at', null).is('sent_at', null);
  if (error) throw new Error(`opening email take-off failed: ${error.message}`);
}

/**
 * Is this address already off the club's list? For the unsubscribe confirm page (a repeat visit lands on "done"). Throws on
 * a failed read, so the page says "something went wrong" rather than a false "done".
 */
export async function openingEmailAddressStopped(orgId: string, email: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from(STOPS).select('email').eq('org_id', orgId).eq('email', email).maybeSingle();
  if (error) throw new Error(`opening email stop read failed: ${error.message}`);
  return !!data;
}

/*
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE SEND (Session 9B; MUSTs 6, 7, 8, 12). One function per kind; both end in `sendClaimed`.
 *
 *   house league  the 5-minute job (`sendDueOpeningEmails`), once the season's Form opens has passed: a moved date is
 *                 simply read again on the next tick.
 *   tryouts       the club admin's Open sign-ups (the program-years PATCH, false → true), awaited; the job is the safety
 *                 net for a row the press could not reach, never a second send.
 *
 * Each run re-reads the target through the SAME public readers the page uses, so an email goes only when the page itself
 * now says "open" (the club's site and module still on, the season public, the team a club team). Then, ONE BATCH AT A
 * TIME (at most 100), so a crash or a timeout strands at most the batch in flight and the rest wait for the next run:
 *   1. CLAIM the batch atomically (`claimed_at IS NULL` in the UPDATE): a second tick, a retry or a re-opened switch finds
 *      nothing left to claim, so nothing ever sends twice.
 *   2. RE-CHECK THE STOPS after the claim, for this batch (a take-off can land at any moment before): the club's own list
 *      and FieldLogicHQ's "no more email" list. A stopped address's claimed row is deleted, never sent.
 *   3. SEND, and stamp `sent_at` only when the mail service took it.
 * The mail service's answer decides the rest (/legal's 9B read):
 *   · a definite NO (it refused the request, it was still too busy, or nothing was sent at all: a preview club or no mail
 *     key) — nothing went, so the claim is RELEASED and the next run tries again;
 *   · an UNCLEAR answer (a 5xx, a network error) — it may have gone, so the batch stays CLAIMED and unsent, never tried
 *     again (the promise was ONE email: MUST 6 outranks delivery); the clock deletes it unsent, and it is logged.
 * Either way the run stops there; what is left waits for the next run.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** What one send did. `refused` says why nothing was claimed (the target isn't open, a club fact is missing). */
export type OpeningSendResult = { sent: number; stopped: number; failed: number; refused: string | null };

const NOTHING = (refused: string): OpeningSendResult => ({ sent: 0, stopped: 0, failed: 0, refused });
const SITE = () => process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.fieldlogichq.ca';
/** A claimed row younger than this may still be mid-send: the clocks leave it alone. */
const MID_SEND_MS = 60 * 60 * 1000;
/** One run's ceiling (batches of 100): what is left rides the next run. */
const MAX_BATCHES_PER_RUN = 20;
/** How long one send may keep starting batches (the admin's Open sign-ups waits on it; the job gives its own). */
const SEND_BUDGET_MS = 20_000;
/** The job's whole budget for sends: well inside its route's two minutes, the clocks after it. */
export const JOB_SEND_BUDGET_MS = 75_000;

type ClaimedRow = { id: string; email: string; created_at: string };
type SendTarget = {
  org: Organization;
  kind: OpeningEmailKind;
  column: 'season_id' | 'program_year_id';
  id: string;
  name: string;
  facts: string | null;
  url: string;
};

/** Give a batch's claim back: nothing went, so the next run may try it. */
async function releaseClaim(ids: readonly string[]): Promise<void> {
  if (ids.length === 0) return;
  const { error } = await supabaseAdmin.from(SIGNUPS).update({ claimed_at: null }).in('id', [...ids]).is('sent_at', null);
  if (error) console.error('[opening-email] a claim could not be released (the rows stay claimed and unsent):', error.message);
}

/**
 * The addresses in a claimed batch that must not be mailed: the club's own stop list and FieldLogicHQ's "no more email"
 * list, read in slices of 25 (an address can be 254 characters, and the list rides in the request's address). THROWS when
 * either cannot be read, so the caller gives the claim back for a later run rather than guessing (a guess of "stopped"
 * would delete a visitor's yes for good; a guess of "not stopped" could mail someone who unsubscribed).
 */
async function stoppedIn(orgId: string, emails: readonly string[]): Promise<Set<string>> {
  const out = await stoppedAmong(emails);
  for (let i = 0; i < emails.length; i += 25) {
    const { data, error } = await supabaseAdmin.from(STOPS).select('email').eq('org_id', orgId).in('email', emails.slice(i, i + 25));
    if (error) throw new Error(`the club's stop list could not be read: ${error.message}`);
    for (const r of (data ?? []) as { email: string }[]) out.add(r.email);
  }
  return out;
}

/** What one request to the mail service came to. */
type Delivery = 'sent' | 'released' | 'refused' | 'held';

/**
 * Sends to the wall clock's limit (`deadline`, ms): a run stops starting batches past it, so the host never cuts one off
 * between the mail service taking it and `sent_at` being written. What is left rides the next run.
 */
async function sendClaimed(t: SendTarget, deadline: number): Promise<OpeningSendResult> {
  const { contact, mailingAddress } = await clubContactAndMailingAddress(t.org.id);
  // MUST 7: no foot, no email. Nothing is claimed, so the rows wait (and the clock deletes them if the club never adds it).
  if (!contact || !mailingAddress) return NOTHING('the club has no mailing address or contact email on its site');
  if (!generateOpeningUnsubscribeToken(t.org.id, 'probe@example.test')) return NOTHING('no unsubscribe link can be signed (UNSUBSCRIBE_SECRET)');

  const face = await clubEmailFacts(t.org);
  const subject = openingEmailSubject(t.kind, t.name);
  const out: OpeningSendResult = { sent: 0, stopped: 0, failed: 0, refused: null };

  const build = (r: ClaimedRow) => {
    const unsubscribeUrl = buildOpeningUnsubscribeUrl(t.org.id, r.email) ?? '';
    const html = warmEmailDocument(openingEmailHtml({
      kind: t.kind, name: t.name, facts: t.facts, url: t.url,
      club: t.org.name, mailingAddress, contact,
      askedOn: askedOnDay(orgDayKey(r.created_at)),
      unsubscribeUrl,
    }), face);
    return {
      kind: 'club_opening_email' as const, to: r.email, subject, html,
      replyTo: contact, fromName: familySenderName(t.org.name), headers: oneClickUnsubscribeHeaders(unsubscribeUrl),
    };
  };

  /** One request for these claimed rows. Stamps what went and gives back what surely didn't; `refused` and `held` stay claimed for the caller. */
  const deliver = async (rows: readonly ClaimedRow[]): Promise<Delivery> => {
    const ids = rows.map(r => r.id);
    let result: Awaited<ReturnType<typeof sendEmailBatch>>;
    try {
      result = await sendEmailBatch(rows.map(build), t.org.id);
    } catch (e) {
      // A network failure mid-request: it may have gone. Unclear → held, never re-sent.
      console.error(`[opening-email] ${rows.length} threw (${e instanceof Error ? e.message : String(e)}); held claimed and unsent, never re-sent (MUST 6)`);
      return 'held';
    }
    if (result.status === 'sent') {
      const { error } = await supabaseAdmin.from(SIGNUPS).update({ sent_at: new Date().toISOString() }).in('id', ids).not('claimed_at', 'is', null);
      // The email went; a failed stamp leaves the row claimed (never re-sent). Said loudly: the count will be short.
      if (error) console.error('[opening-email] sent, but the sent time could not be written:', error.message);
      return 'sent';
    }
    if (result.status === 'skipped' || (result.status === 'provider_error' && (result.throttled || result.notTried))) {
      // Nothing went (a preview club, no mail key, the service still too busy, or it was never asked): give it back.
      await releaseClaim(ids);
      console.error(`[opening-email] ${rows.length} not sent (${result.status}${result.throttled ? ', busy' : ''}${result.notTried ? ', not tried' : ''}${result.preview ? ', preview club' : ''}); released for the next run`);
      return 'released';
    }
    // The mail service refused the request itself (a 4xx about it): nothing went. The caller decides (one bad address
    // refuses a whole batch, so a batch is tried one by one).
    if (result.status === 'provider_error' && result.refused) return 'refused';
    console.error(`[opening-email] ${rows.length} not clearly taken (${result.status}); held claimed and unsent, never re-sent (MUST 6)`);
    return 'held';
  };

  for (let round = 0; round < MAX_BATCHES_PER_RUN && Date.now() < deadline; round++) {
    // 1. The next batch's ids, then the claim on exactly those (a row another run claimed meanwhile drops out).
    const { data: next, error: nextError } = await supabaseAdmin.from(SIGNUPS).select('id')
      .eq('org_id', t.org.id).eq(t.column, t.id).is('claimed_at', null).is('sent_at', null).order('id').limit(EMAIL_BATCH_SIZE);
    if (nextError) throw new Error(`opening email read failed: ${nextError.message}`);
    if (!next?.length) break;
    const { data: claimedData, error: claimError } = await supabaseAdmin.from(SIGNUPS)
      .update({ claimed_at: new Date().toISOString() })
      .in('id', (next as { id: string }[]).map(r => r.id)).is('claimed_at', null).is('sent_at', null)
      .select('id, email, created_at');
    if (claimError) throw new Error(`opening email claim failed: ${claimError.message}`);
    const claimed = (claimedData ?? []) as ClaimedRow[];
    if (claimed.length === 0) continue;

    // 2. The stops, read AFTER the claim. A list that can't be read gives the claim back and stops the run.
    let stops: Set<string>;
    try {
      stops = await stoppedIn(t.org.id, claimed.map(r => r.email));
    } catch (e) {
      await releaseClaim(claimed.map(r => r.id));
      throw new Error(`opening email stop re-check failed: ${e instanceof Error ? e.message : String(e)}`);
    }
    const stopped = claimed.filter(r => stops.has(r.email));
    const going = claimed.filter(r => !stops.has(r.email));
    if (stopped.length) {
      const { error } = await supabaseAdmin.from(SIGNUPS).delete().in('id', stopped.map(r => r.id)).is('sent_at', null);
      if (error) console.error('[opening-email] a stopped row could not be deleted (it stays claimed and unsent):', error.message);
      out.stopped += stopped.length;
    }
    if (going.length === 0) continue;

    // 3. The send, in the club's look, from the club, replies to the club.
    const outcome = await deliver(going);
    if (outcome === 'sent') { out.sent += going.length; continue; }
    if (outcome === 'released') break;
    if (outcome === 'held') { out.failed += going.length; break; }

    // 'refused': nothing went. One by one, so a single address the mail service won't take can't hold back the rest. That
    // address stays claimed (it would be refused every time) and the clock deletes it unsent.
    for (let i = 0; i < going.length; i++) {
      if (Date.now() >= deadline) { await releaseClaim(going.slice(i).map(r => r.id)); return out; }
      const one = going.length === 1 ? 'refused' : await deliver([going[i]]);
      if (one === 'sent') { out.sent++; continue; }
      if (one === 'refused') {
        out.failed++;
        console.error('[opening-email] an address the mail service refused; held claimed and unsent (the clock deletes it)');
        continue;
      }
      if (one === 'held') out.failed++;
      // Released or held: stop, and give back what was never tried.
      await releaseClaim(going.slice(i + 1).map(r => r.id));
      return out;
    }
  }
  return out;
}

/** A house league season's waiting rows, once its Form opens has passed and its public page says so. */
export async function sendSeasonOpeningEmails(seasonId: string, deadline: number = Date.now() + SEND_BUDGET_MS): Promise<OpeningSendResult> {
  const { data: row, error } = await supabaseAdmin.from('league_seasons')
    .select('slug, organizations!org_id(slug)').eq('id', seasonId).maybeSingle();
  if (error) throw new Error(`opening email season read failed: ${error.message}`);
  const r = row as { slug: string; organizations: { slug: string } | null } | null;
  if (!r?.organizations?.slug) return NOTHING('no such season');
  const org = await resolvePublicClub(r.organizations.slug, 'league');
  if (!org) return NOTHING('the club’s site or house league is off');
  const season = await getClubSeason(org.id, r.slug);
  if (!season || season.id !== seasonId || !isPublicLeagueSeason(season)) return NOTHING('the season is not public');
  if (registrationState(season) !== 'open') return NOTHING('registration is not open');
  const [withOffer] = await withEarlyBird([season]);
  // Fixed dates, never "ends in 3 days": the email is read later than it is sent.
  const facts = [
    season.registrationCloseAt ? `Sign up by ${clubDay(season.registrationCloseAt)}.` : null,
    withOffer.earlyBird ? `${saveWords(withOffer.earlyBird)} with the early bird, through ${clubDay(withOffer.earlyBird.until)}.` : null,
  ].filter(Boolean).join(' ') || null;
  return sendClaimed({
    org, kind: 'season', column: 'season_id', id: season.id, name: season.name, facts,
    url: `${SITE()}${orgHref({ slug: org.slug, ownHost: false }, `/league/${season.slug}`)}`,
  }, deadline);
}

/**
 * A club team's waiting rows, the moment its tryout sign-ups open: the program-years PATCH (false → true) calls this, awaited.
 * Never a standalone coach's team (q9). Only when the page now says "open" for THIS season.
 */
export async function sendTryoutOpeningEmails(programYearId: string, deadline: number = Date.now() + SEND_BUDGET_MS): Promise<OpeningSendResult> {
  const { data: row, error } = await supabaseAdmin.from('rep_program_years')
    .select('rep_teams!team_id(slug), organizations!org_id(slug)').eq('id', programYearId).maybeSingle();
  if (error) throw new Error(`opening email program year read failed: ${error.message}`);
  const r = row as { rep_teams: { slug: string } | null; organizations: { slug: string } | null } | null;
  if (!r?.rep_teams?.slug || !r.organizations?.slug) return NOTHING('no such team season');
  const resolved = await resolvePublicTryout(r.organizations.slug, r.rep_teams.slug);
  if (!resolved || isTeamWorkspaceOrg(resolved.org)) return NOTHING('the club’s site or rep teams are off');
  const { season, standing } = await readTeamTryout(resolved.team, resolved.seasons, tournamentToday());
  if (!season || season.id !== programYearId || standing.state !== 'open') return NOTHING('tryout sign-ups are not open');
  // Sign-ups opened after every day had passed: there is nothing to come to, so no email (the clock deletes the rows).
  if (standing.upcoming.length === 0) return NOTHING('no tryout day is still ahead');
  const facts = tryoutFactsLine(standing.upcoming.map(d => ({ day: orgDayKey(d.startsAt), place: d.location })));
  return sendClaimed({
    org: resolved.org, kind: 'tryout', column: 'program_year_id', id: season.id, name: resolved.team.name, facts,
    url: `${SITE()}${publicTryoutHref(resolved.org.slug, resolved.team.slug)}`,
  }, deadline);
}

/** Every row of a page-by-page read (the database answers at most 1,000 rows a request). */
async function allRows<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if ((data ?? []).length < 1000) return out;
  }
}

/** What the 5-minute job did. */
export type OpeningJobResult = { seasons: number; tryouts: number; refusedTargets: number; sent: number; stopped: number; failed: number; errors: number };

/**
 * THE 5-MINUTE JOB'S SENDS (owner yes 2026-12-17: one job, every 5 minutes). The targets with a row still waiting: each
 * season whose form is open now, and each team season whose sign-ups are open (the press's safety net). Each target is
 * re-checked by its own sender; one that fails is counted and the rest go on.
 */
export async function sendDueOpeningEmails(): Promise<OpeningJobResult> {
  const waiting = await allRows<{ season_id: string | null; program_year_id: string | null }>((from, to) =>
    supabaseAdmin.from(SIGNUPS).select('season_id, program_year_id').is('claimed_at', null).is('sent_at', null).order('id').range(from, to));
  const seasonIds = [...new Set(waiting.map(w => w.season_id).filter((v): v is string => !!v))];
  const yearIds = [...new Set(waiting.map(w => w.program_year_id).filter((v): v is string => !!v))];
  const out: OpeningJobResult = { seasons: 0, tryouts: 0, refusedTargets: 0, sent: 0, stopped: 0, failed: 0, errors: 0 };

  const dueSeasons: string[] = [];
  for (let i = 0; i < seasonIds.length; i += 100) {
    const { data, error } = await supabaseAdmin.from('league_seasons')
      .select('id, status, registration_open_at, registration_close_at').in('id', seasonIds.slice(i, i + 100));
    if (error) throw new Error(`opening email seasons read failed: ${error.message}`);
    for (const s of (data ?? []) as { id: string; status: string; registration_open_at: string | null; registration_close_at: string | null }[]) {
      if (registrationState({ status: s.status, registrationOpenAt: s.registration_open_at, registrationCloseAt: s.registration_close_at }) === 'open') dueSeasons.push(s.id);
    }
  }
  const dueYears: string[] = [];
  for (let i = 0; i < yearIds.length; i += 100) {
    const { data, error } = await supabaseAdmin.from('rep_program_years').select('id').eq('tryout_open', true).in('id', yearIds.slice(i, i + 100));
    if (error) throw new Error(`opening email team seasons read failed: ${error.message}`);
    dueYears.push(...((data ?? []) as { id: string }[]).map(y => y.id));
  }

  // One time budget for the whole run, so the job ends well inside its route's limit; what is left waits five minutes.
  const deadline = Date.now() + JOB_SEND_BUDGET_MS;
  const add = (r: OpeningSendResult, kind: 'seasons' | 'tryouts') => {
    out.sent += r.sent; out.stopped += r.stopped; out.failed += r.failed;
    if (r.refused === null) out[kind]++; else out.refusedTargets++;
  };
  for (const id of dueSeasons) {
    if (Date.now() >= deadline) break;
    try { add(await sendSeasonOpeningEmails(id, deadline), 'seasons'); } catch (e) { out.errors++; console.error('[opening-email] season send failed:', e instanceof Error ? e.message : String(e)); }
  }
  for (const id of dueYears) {
    if (Date.now() >= deadline) break;
    try { add(await sendTryoutOpeningEmails(id, deadline), 'tryouts'); } catch (e) { out.errors++; console.error('[opening-email] tryout send failed:', e instanceof Error ? e.message : String(e)); }
  }
  return out;
}

/*
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE CLOCKS (MUST 9; the drawing's tab 4). Run by the same job.
 *   · Each unsent row's `last_date_shown` (mig 657) follows its target while the target still shows a date: a season whose
 *     registration is open (the Form opens day), a team season's last tryout day. A cleared date, a closed or deleted season
 *     or a removed day leaves the last one.
 *   · Unsent season rows go 60 days after that date; unsent tryout rows once that day has passed. A row claimed in the last
 *     hour may be mid-send and is left for the next run.
 *   · Sent rows (the proof of the yes) go 3 years after the send.
 * The stop list is never touched: it stays while the club exists (MUST 8).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
export const UNSENT_SEASON_DAYS = 60;
export const PROOF_YEARS = 3;

export type OpeningClockResult = { moved: number; unsentDeleted: number; proofDeleted: number };

export async function runOpeningEmailClocks(today: string = tournamentToday(), now: Date = new Date()): Promise<OpeningClockResult> {
  const unsent = await allRows<{ id: string; season_id: string | null; program_year_id: string | null; last_date_shown: string }>((from, to) =>
    supabaseAdmin.from(SIGNUPS).select('id, season_id, program_year_id, last_date_shown').is('sent_at', null).order('id').range(from, to));

  // The date each target shows now, where it still shows one.
  const shows = new Map<string, string>();
  const seasonIds = [...new Set(unsent.map(r => r.season_id).filter((v): v is string => !!v))];
  for (let i = 0; i < seasonIds.length; i += 100) {
    const { data, error } = await supabaseAdmin.from('league_seasons').select('id, status, registration_open_at')
      .in('id', seasonIds.slice(i, i + 100)).eq('status', 'registration_open').not('registration_open_at', 'is', null);
    if (error) throw new Error(`opening email clock seasons read failed: ${error.message}`);
    for (const s of (data ?? []) as { id: string; registration_open_at: string }[]) shows.set(s.id, s.registration_open_at.slice(0, 10));
  }
  const yearIds = [...new Set(unsent.map(r => r.program_year_id).filter((v): v is string => !!v))];
  for (let i = 0; i < yearIds.length; i += 100) {
    const days = await allRows<{ program_year_id: string; starts_at: string }>((from, to) => supabaseAdmin.from('rep_tryout_sessions')
      .select('program_year_id, starts_at').in('program_year_id', yearIds.slice(i, i + 100)).neq('status', 'cancelled').order('starts_at').range(from, to));
    for (const d of days) {
      const day = orgDayKey(d.starts_at);
      if (day > (shows.get(d.program_year_id) ?? '')) shows.set(d.program_year_id, day);
    }
  }

  let moved = 0;
  for (const [target, day] of shows) {
    const ids = unsent.filter(r => (r.season_id ?? r.program_year_id) === target && r.last_date_shown !== day).map(r => r.id);
    for (let i = 0; i < ids.length; i += 100) {
      const { data, error } = await supabaseAdmin.from(SIGNUPS).update({ last_date_shown: day }).in('id', ids.slice(i, i + 100)).is('sent_at', null).select('id');
      if (error) throw new Error(`opening email clock move failed: ${error.message}`);
      moved += (data ?? []).length;
    }
  }

  const notMidSend = `claimed_at.is.null,claimed_at.lt.${new Date(now.getTime() - MID_SEND_MS).toISOString()}`;
  const seasonGone = await supabaseAdmin.from(SIGNUPS).delete({ count: 'exact' })
    .eq('kind', 'season').is('sent_at', null).lt('last_date_shown', addCalendarDays(today, -UNSENT_SEASON_DAYS)).or(notMidSend);
  if (seasonGone.error) throw new Error(`opening email season clock failed: ${seasonGone.error.message}`);
  const tryoutGone = await supabaseAdmin.from(SIGNUPS).delete({ count: 'exact' })
    .eq('kind', 'tryout').is('sent_at', null).lt('last_date_shown', today).or(notMidSend);
  if (tryoutGone.error) throw new Error(`opening email tryout clock failed: ${tryoutGone.error.message}`);
  const proofBefore = new Date(now);
  proofBefore.setUTCFullYear(proofBefore.getUTCFullYear() - PROOF_YEARS);
  const proofGone = await supabaseAdmin.from(SIGNUPS).delete({ count: 'exact' }).lt('sent_at', proofBefore.toISOString());
  if (proofGone.error) throw new Error(`opening email proof clock failed: ${proofGone.error.message}`);

  return { moved, unsentDeleted: (seasonGone.count ?? 0) + (tryoutGone.count ?? 0), proofDeleted: proofGone.count ?? 0 };
}

/**
 * The admin's figures (q4): how many wait, and — once it went (Session 9B) — how many it went to and when; and (owner
 * 2026-12-17, walk §689 call 1 = A) how many COULD NOT be sent. A count only, never who.
 */
export type OpeningEmailCounts = { waiting: number; sent: { count: number; at: string } | null; failed: number };

export async function openingEmailCounts(orgId: string, target: { seasonId: string } | { programYearId: string }): Promise<OpeningEmailCounts> {
  const column = 'seasonId' in target ? 'season_id' : 'program_year_id';
  const id = 'seasonId' in target ? target.seasonId : target.programYearId;
  const base = () => supabaseAdmin.from(SIGNUPS).select('id', { count: 'exact', head: true }).eq('org_id', orgId).eq(column, id);
  // Could not be sent = claimed for a send that never stamped `sent_at`, and past the hour a send in flight can take (the same
  // window the clocks leave alone). Such a row is never re-sent (MUST 6), so the figure stays until the clock clears the row.
  const heldBefore = new Date(Date.now() - MID_SEND_MS).toISOString();
  const [waiting, sent, last, failed] = await Promise.all([
    // Waiting = not yet claimed (9B): a row whose send was claimed and failed is not going anywhere, so it is not counted.
    base().is('claimed_at', null).is('sent_at', null),
    base().not('sent_at', 'is', null),
    supabaseAdmin.from(SIGNUPS).select('sent_at').eq('org_id', orgId).eq(column, id).not('sent_at', 'is', null)
      .order('sent_at', { ascending: false }).limit(1).maybeSingle(),
    base().not('claimed_at', 'is', null).is('sent_at', null).lt('claimed_at', heldBefore),
  ]);
  for (const r of [waiting, sent, last, failed]) if (r.error) throw new Error(`opening email count failed: ${r.error.message}`);
  const sentCount = sent.count ?? 0;
  const at = (last.data as { sent_at: string } | null)?.sent_at ?? null;
  return { waiting: waiting.count ?? 0, sent: sentCount > 0 && at ? { count: sentCount, at } : null, failed: failed.count ?? 0 };
}
