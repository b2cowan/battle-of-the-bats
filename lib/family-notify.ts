import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { notify } from './notify';
import { getRepTeamCoaches } from './db';
import { getFamilySuppressionList, sendFamilyEmail } from './family-email';
import { pausedAmong } from './notice-email-choice';
import { systemMailFace } from './club-email-context';
import { formatInOrgZone } from './timezone';
import { endSentence } from './utils';
import { isVisibleToFamilies, verifiedLinksReachingRepTeam } from './family-access';

/**
 * lib/family-notify.ts — telling connected families when their team's plan changes.
 *
 * IN-APP + EMAIL ONLY. No push. The Android/prod VAPID delivery runbook is still open
 * (discovery G9) and there is no owner-verified delivery on record, so a family cannot be
 * promised a push notification yet. This is a deliberate hole, not an oversight — when the
 * runbook passes, the event type joins the push defaults and nothing else here changes.
 *
 * The email half goes through `lib/family-email.ts` rather than `notify()`'s email channel:
 * family email must honour the per-family opt-out list and must carry a working unsubscribe,
 * and `notify()` knows about neither because its email channel was built for staff. That
 * module is the single choke point where both rules live, so no sender has to remember them.
 *
 * Fire-and-forget: never throws. A notification failure must not roll back a coach's
 * schedule edit.
 */

/**
 * What a family hears about: the changes they have to ACT on. A final score was one of these until
 * 2026-10-06 (owner) — a result is something a family looks up, not something they act on, so it
 * notifies nobody, from End game or from the Schedule.
 */
export type FamilyGameUpdateKind = 'schedule_change' | 'cancelled' | 'reinstated' | 'added'
  // Scheduling simplicity pass Session B (rep home games ruling 6): what is ON the club's time changed — a practice became the
  // team's home game, or a home game became a practice again (it names no opponent). ⚖ A new opponent alone is no longer
  // told (§6b, owner 2026-12-11: "never for … opponent"); its kind went with it.
  | 'now_game' | 'now_practice';

export interface EventFacts {
  id: string;
  teamId: string;
  orgId: string;
  programYearId: string;
  eventType: string;
  name: string;
  startsAt: string;
  location: string | null;
  opponent: string | null;
  homeAway: string | null;
  status: string;
}

function describe(event: EventFacts, teamName: string, kind: FamilyGameUpdateKind, untilWords?: string): { title: string; body: string } {
  const opponent = event.opponent ? `${event.homeAway === 'away' ? 'at' : 'vs'} ${event.opponent}` : event.name;
  const when = formatInOrgZone(event.startsAt, {
    weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });

  const noun = event.eventType === 'practice' ? 'practice' : 'game';
  if (kind === 'cancelled') {
    return {
      title: `${teamName} — ${opponent} cancelled`,
      body: untilWords ? endSentence(`The ${when} ${noun} has been cancelled, and every week after, until ${untilWords}`) : `The ${when} ${noun} has been cancelled.`,
    };
  }
  // Club schedules Stage 5 (Ask 10 A): another team gave this team a practice. Its own team's day, time and place only.
  if (kind === 'added') {
    return {
      title: `${teamName} — ${noun} added`,
      body: endSentence(`A ${noun} has been added on ${when}${event.location ? ` at ${event.location}` : ''}${untilWords ? `, and every week after, until ${untilWords}` : ''}`),
    };
  }
  // [legal] [marketing] Session B: what is on the time changed; its day, time and place did not. The way back names no
  // opponent (the game is off the table, not moved).
  // /marketing 2026-12-08: a day, then "at" a time, as the club's summary reads ("The Thu, Apr 15 home game vs X at 6:00 p.m.").
  const at = event.location ? ` at ${event.location}` : '';
  const day = formatInOrgZone(event.startsAt, { weekday: 'short', month: 'short', day: 'numeric' });
  const time = formatInOrgZone(event.startsAt, { hour: 'numeric', minute: '2-digit' });
  if (kind === 'now_game') {
    return {
      title: `${teamName} — ${day} is now a home game`,
      body: endSentence(`The ${day} practice at ${time} is now a home game${event.opponent ? ` against ${event.opponent}` : ''}${at}`),
    };
  }
  if (kind === 'now_practice') {
    return {
      title: `${teamName} — ${day} is a practice again`,
      body: endSentence(`The ${day} home game at ${time} is a practice again${at}`),
    };
  }
  // A family told a game was off must be told when it is back on — otherwise the last thing
  // they heard remains wrong and they don't turn up.
  if (kind === 'reinstated') {
    return {
      title: `${teamName} — ${opponent} is back on`,
      body: endSentence(`The ${noun} is going ahead ${when}${event.location ? ` at ${event.location}` : ''}`),
    };
  }
  return {
    title: `${teamName} — schedule change`,
    body: endSentence(`${opponent} is now ${when}${event.location ? ` at ${event.location}` : ''}${untilWords ? `, and every week after, until ${untilWords}` : ''}`),
  };
}

/** One event's facts as a family message says them. Null: no such event. */
export async function readEventFacts(eventId: string): Promise<EventFacts | null> {
  const { data: eventRow } = await supabaseAdmin
    .from('rep_team_events')
    .select('id, team_id, org_id, program_year_id, event_type, name, starts_at, location, opponent, home_away, status')
    .eq('id', eventId)
    .maybeSingle();
  if (!eventRow) return null;
  const row = eventRow as Record<string, unknown>;
  return {
    id: row.id as string,
    teamId: row.team_id as string,
    orgId: row.org_id as string,
    programYearId: row.program_year_id as string,
    eventType: row.event_type as string,
    name: row.name as string,
    startsAt: row.starts_at as string,
    location: (row.location as string) ?? null,
    opponent: (row.opponent as string) ?? null,
    homeAway: (row.home_away as string) ?? null,
    status: (row.status as string) ?? 'scheduled',
  };
}

/**
 * Tell this team's connected families that something moved.
 *
 * Silent by design when the team's schedule is closed to `staff`: if a family cannot open
 * the schedule, telling them it changed is a notification that leads nowhere.
 */
export async function notifyFamiliesOfGameUpdate(params: {
  eventId: string;
  /** The event's facts read BEFORE a step that may delete it (Stage 5: a given practice nobody worked on is deleted by the
   *  accept, so its families' "it's off" is composed from the facts read first). Given, the event is not read again. */
  event?: EventFacts;
  kind: FamilyGameUpdateKind;
  /** The coach who made the change — never notified about their own action. */
  actorUserId?: string;
  /** A weekly coach trade (Club schedules Stage 4, Ask 8 A, the /legal note): the run's last day, said as "and every week
   *  after, until Mar 14" — one message for the run, never one per week. */
  untilWords?: string;
  /** People already told of this move by its own notice (a coach trade's): no bell here as well (Session 4C's decision —
   *  a coach who is also a linked parent on the team got the coach copy beside the trade notice). Email is untouched. */
  skipBellUserIds?: readonly string[];
}): Promise<void> {
  try {
    const event = params.event ?? await readEventFacts(params.eventId);
    if (!event) return;

    const { data: teamRow } = await supabaseAdmin
      .from('rep_teams')
      .select('id, name, schedule_visibility')
      .eq('id', event.teamId)
      .maybeSingle();
    if (!teamRow) return;
    const team = teamRow as { name: string; schedule_visibility: string | null };
    // ⚠ MIRRORED: the coach events GET route sends this same test as `familiesSeeSchedule`, and the schedule's event
    // window asks before a cancel / restore only when it is true. Change who is told here, change that flag with it.
    if (!isVisibleToFamilies(team.schedule_visibility)) return;

    const { data: orgRow } = await supabaseAdmin
      .from('organizations')
      .select('name, slug, logo_url, theme_preset, theme_primary, theme_accent')
      .eq('id', event.orgId)
      .maybeSingle();
    const orgFields = orgRow as { name: string; slug: string; logo_url: string | null; theme_preset: string | null; theme_primary: string | null; theme_accent: string | null } | null;
    const org = orgFields ?? { name: 'Your team', slug: '' };

    // Verified links only. A pending, declined or revoked family is not a recipient — the
    // same rule that governs whether they can read the schedule governs whether we mail
    // them about it.
    // ...and only a parent whose CHILD is on this team's live season (Stage 14 S6, Ask 13): last season's families are not told
    // about this season's games. Wherever the link was made (Stage 4a: a house-league parent of a rep player is told too).
    const links = await verifiedLinksReachingRepTeam<{ user_id: string | null; invited_email: string }>(
      event.teamId, 'user_id, invited_email',
    );
    if (links.length === 0) return;

    const described = describe(event, team.name, params.kind, params.untilWords);
    const title = described.title;
    // One attendance record, call C1: a new day clears nothing, so the notice never asks families to answer again.
    const body = described.body;
    const link = `/family/teams/${event.teamId}`;

    // ── In-app (bell). Push is deliberately not in this event's defaults. ──
    // (A parent with two children on the team has two links: one bell, not two.)
    const userIds = [...new Set(links
      .map(l => l.user_id)
      .filter((id): id is string => !!id && id !== params.actorUserId && !params.skipBellUserIds?.includes(id)))];

    // A COACH's copy opens their own Schedule, not the family app (coach-notifications review R4,
    // owner-approved D6 2026-09-03). Coaches are followed to their own team automatically, so
    // they sit in `links` beside the families — and one `notify()` call carries ONE link, which
    // used to eject every coach who tapped "Game moved" into the consumer shell. Split by hat;
    // the words are identical, only the door differs. Resolved from the same assignment table the
    // digest uses. A failed lookup degrades to the family link for everyone rather than to silence.
    let coachIds = new Set<string>();
    if (org.slug) {
      try {
        coachIds = new Set((await getRepTeamCoaches(event.programYearId)).map(c => c.userId));
      } catch (lookupErr) {
        console.error('[family-notify] coach lookup failed; coaches get the family link', lookupErr);
      }
    }
    const coachRecipients  = userIds.filter(id => coachIds.has(id));
    const familyRecipients = userIds.filter(id => !coachIds.has(id));
    // Google can read the store app's alert: a calendar entry with no opponent is called by the coach's typed name, which
    // can name a child, so the phone says what kind of entry it is instead (day, time and place stay).
    const phone = event.opponent
      ? undefined
      : describe({ ...event, name: event.eventType === 'practice' ? 'Practice' : event.eventType === 'game' ? 'Game' : 'Team event' }, team.name, params.kind, params.untilWords);
    const sends: Promise<void>[] = [];
    if (familyRecipients.length > 0) {
      sends.push(notify({
        orgId: event.orgId,
        eventType: 'family_game_update',
        title,
        body,
        phone,
        link,
        userIds: familyRecipients,
      }));
    }
    if (coachRecipients.length > 0) {
      sends.push(notify({
        orgId: event.orgId,
        eventType: 'family_game_update',
        title,
        body,
        phone,
        link: `/${org.slug}/coaches/teams/${event.teamId}/schedule`,
        userIds: coachRecipients,
      }));
    }
    await Promise.all(sends);

    // ── Email, through the one guarded sender. ──
    // The opt-out list is loaded ONCE and handed to each send, so the guard runs per
    // recipient without a query per recipient. Honest limit: because the set is a snapshot,
    // someone who unsubscribes DURING this loop can still receive this one message. The
    // window is seconds and the alternative is a database round-trip per recipient on a path
    // that already runs inside a coach's save; a same-second opt-out arriving one message
    // late is the right side of that trade.
    const suppressed = await getFamilySuppressionList(event.orgId);
    // The club's face and where a reply goes (S3b). A game-change notice is system mail: a reply reaches the club's public
    // contact when it has one, else the line says so. Read once for the whole send, never once per family.
    const face = orgFields
      ? await systemMailFace({
        id: event.orgId, name: org.name, logoUrl: orgFields.logo_url,
        themePreset: orgFields.theme_preset, themePrimary: orgFields.theme_primary, themeAccent: orgFields.theme_accent,
      })
      : null;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? '';
    // ⚖ A parent (or a coach following their own team) who paused notifications isn't emailed (owner 2026-12-25): `notify()` rang
    // no bell for them either, and the change is on the team page. An address two accounts share still hears for the other one.
    const paused = await pausedAmong(links.map(l => l.user_id));
    const recipients = Array.from(new Set(links.filter(l => !(l.user_id && paused.has(l.user_id))).map(l => l.invited_email).filter(Boolean)));

    // Sent in bounded parallel, NOT one at a time. This dispatcher runs inside the coach's
    // schedule save (awaited, because this host has no reliable after-response hook),
    // so a team with many connected families would otherwise add dozens of sequential provider
    // round-trips to a button press — long enough to look hung and be retried. Eight at a
    // time keeps a full team under a second or two without hammering the provider.
    const SEND_CONCURRENCY = 8;
    for (let i = 0; i < recipients.length; i += SEND_CONCURRENCY) {
      await Promise.allSettled(
        recipients.slice(i, i + SEND_CONCURRENCY).map(email =>
          sendFamilyEmail({
            kind: 'family_game_update',
            orgId: event.orgId,
            to: email,
            subject: title,
            suppressed,
            content: {
              teamName: team.name,
              orgName: org.name,
              title,
              body,
              cta: { href: `${appUrl}${link}`, label: 'See the full schedule' },
              reason: `you follow ${team.name}`,
              club: face?.club,
              replyLine: face?.replyLine,
            },
            replyTo: face?.replyTo,
          }).catch(err => {
            console.error('[family-notify] one recipient failed:', err);
          }),
        ),
      );
    }
  } catch (err) {
    // Never let a notification break the coach's edit.
    console.error('[family-notify] game update dispatch failed:', err);
  }
}
