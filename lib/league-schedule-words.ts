import { endSentence, joinWithAnd, pluralize, possessive } from './utils';
import { CLUB_EMAIL_CAP } from './families-words';

/**
 * THE WORDS OF PUBLISH SCHEDULE AND CHANGES TO SEND (House League 9d-2b; settled by /marketing 2026-10-28,
 * HOUSE_LEAGUE_STAGE9D2_11B_COPY.md "Stage 9d-2b" — that file wins over a drawing). The count is FAMILIES (a household,
 * grouped by the guardian's email), never one per child. Pure: the screens, the routes and the tests read the same lines.
 */

const families = (n: number) => pluralize(n, 'family', 'families');

/**
 * PLACING ONE GAME OR PRACTICE BY HAND (Scheduling end to end Stage 6, ruling 10, S6·4a, S6·4b; drawing tab 6; narrowed by
 * the simplicity pass, Session A, ask 2). A league admin on a plan with the club's scheduler: house league's own time that
 * isn't the division's is refused in house league's words (A2: a game's is `CHANGES_TO_SEND_WORDS.outsideTime`, a practice's
 * is below); the club's time it didn't give house league speaks through `lib/club-time-words.ts` (never "permit", ask 3); a
 * typed place is refused. The live line under Where says it in red with Create greyed (owner 2026-12-01); the save's
 * refusal says the same words. ⚰ `gameOnPermit` / `practiceOnPermit` (2026-11-30, the whole-venue refusal naming the permit).
 */
export const PLACING_WORDS = {
  /** [marketing] the practice sibling of `outsideTime` (A2, simplicity pass Session A). */
  practiceOutsideTime: (division: string) =>
    `That’s outside ${possessive(division)} practice time. Put a practice there on its practice time, or give it more in House league’s time.`,
  typedPlace: 'Pick the place from the venue list. If it isn’t there yet, add it in Permits & venues first.',
};

/** e1 · e2: the draft, and Publish schedule. */
export const SCHEDULE_PUBLISH_WORDS = {
  /** The state beside the page's title (redrawn 2026-10-31): the word alone, in the one state chip. */
  tagDraft: 'Draft',
  tagPublished: 'Published',
  teamsFirst: (division: string) => `Publish ${possessive(division)} teams first, so every family knows its child’s team.`,
  button: 'Publish schedule',
  buttonPhone: 'Publish',
  /** The Publish window's own result line (a confirmation of the press, so it names the state itself). */
  publishedOn: (day: string) => `Published ${day}`,
  /** The line under the tag says only what the tag doesn't: when, and how many families were told. */
  wentLiveOn: (day: string) => `On the public schedule since ${day}`,
  toldOn: (day: string, n: number) => `Told ${families(n)} on ${day}`,
  notSent: (n: number) => ` · ${pluralize(n, 'change')} not sent`,
  partialOn: (day: string, reached: number, n: number, missed: number) => `Told ${reached} of ${families(n)} on ${day} · ${missed} didn’t send.`,
  seeThem: 'See them',
  /** A build word: the link's name for a screen reader. */
  seeThemAria: 'See the families it missed',
  seeEmail: 'See the email',
  /** A build word: the sample didn't read. */
  sampleFailed: 'The email didn’t load. Go back and try again.',
  title: (division: string) => `Publish ${possessive(division)} schedule?`,
  body: (games: number, teams: number) =>
    `${pluralize(games, 'game')} go on the public schedule. Each family gets one email with its children’s games, and the ${possessive(pluralize(teams, 'team'))} coaches see them on their team page. After this, changes wait for you to send them.`,
  foot: (n: number) => `Reaches ${families(n)}. An automatic notice: it doesn’t count toward today’s ${CLUB_EMAIL_CAP}.`,
  footPhone: (n: number, teams: number) => `${n} ${n === 1 ? 'family gets' : 'families get'} one email each. The ${pluralize(teams, 'coach', 'coaches')} see their games.`,
  keepDraft: 'Keep as a draft',
  notYet: 'Not yet',
  publish: 'Publish',
  publishing: 'Publishing…',
  done: (day: string, n: number) => `Published ${day} · ${families(n)} emailed.`,
  /** A clock time ends in its own period ("8:14 p.m."), so the sentence does not add a second one. */
  already: (by: string | null, division: string, at: string | null) =>
    `${endSentence(`${by ?? 'Someone'} published ${possessive(division)} schedule${at ? ` at ${at}` : ''}`)} Nothing more was sent.`,
  changed: (division: string) => `${division} changed while this window was open. Close it and look again.`,
  noGames: (division: string) => `${division} has no games to publish yet.`,
  finished: 'This season is finished. Reopen it to change it.',
  failed: 'That didn’t publish. Try again.',
  /** A build word (9d-2b review): the answer never came (a timeout, a dropped connection) — it may have gone. */
  unsure: 'We couldn’t confirm that it published. Reload this page to check before you try again.',
} as const;

/** f1 · f2 · f5: a published game's edit, and Changes to send. */
export const CHANGES_TO_SEND_WORDS = {
  title: 'Changes to send',
  /** The header's button; its count is the amber pill beside it. */
  button: 'Changes to send',
  /** "Orioles vs Twins · Thu, Jun 24: 6:00 p.m. → 7:30 p.m." (`→` as the club's Send the changes). */
  rowFromTo: (game: string, day: string, from: string, to: string) => `${game} · ${day}: ${from} → ${to}`,
  /** A new day: "Orioles vs Twins · Thu, Jun 24: now Thu, Jul 1, 6:00 p.m." */
  rowNow: (game: string, day: string, now: string) => `${game} · ${day}: now ${now}`,
  state: { cancelled: 'cancelled', postponed: 'postponed', added: 'added', back_on: 'back on' } as Record<string, string>,
  /** "Blue Jays and Red Sox families · 22 families" */
  who: (home: string, away: string, n: number) => `${home} and ${away} families · ${families(n)}`,
  byClub: (division: string) => `The club moved ${possessive(division)} game time.`,
  /** "The Kims have Ava on the Twins and Henry on the Rays. They get one email with both changes." */
  oneHousehold: (family: string, parts: readonly { child: string; team: string }[]) => {
    const list = parts.map(p => `${p.child} on the ${p.team}`);
    return `The ${family} have ${joinWithAnd(list)}. They get one email with ${parts.length === 2 ? 'both' : 'all their'} changes.`;
  },
  seeTheirEmail: 'See their email',
  /** A build word: the sample didn't read. */
  sampleFailed: 'The email didn’t load. Go back and try again.',
  undo: 'Undo',
  undoAria: (game: string) => `Undo the change to ${game}`,
  undone: (game: string) => `Undone. ${game} is back as families last heard.`,
  /**
   * The foot (Scheduling simplicity pass 4d, /legal 2026-12-12): `n` is every household that gets EITHER part (games or
   * practices), `familyTeams` the teams those families are on (this team · these teams), `coachTeams` only the teams whose
   * coaches really get a copy — none, and the sentence is left out. "are notified", never "will" (the standing condition).
   */
  foot: (n: number, familyTeams: number, coachTeams: number) => [
    n === 0
      ? `No family registered on ${familyTeams === 1 ? 'this team' : 'these teams'} has an email we can use, so no family is notified.`
      : n === 1
      ? `1 family registered on ${familyTeams === 1 ? 'this team' : 'these teams'} is notified, one email.`
      : `${families(n)} registered on ${familyTeams === 1 ? 'this team' : 'these teams'} are notified, one email each.`,
    coachTeams === 1 ? 'The team’s coaches get a copy.' : coachTeams > 1 ? `The ${coachTeams} teams’ coaches get a copy.` : '',
    `Doesn’t count toward today’s ${CLUB_EMAIL_CAP}.`,
  ].filter(Boolean).join(' '),
  /**
   * 4d: a house league practice row, in the game rows' grammar ("team · day: what changed"): "Blues practice · Thu, Jan 7:
   * cancelled", "Reds practices · Thursdays from Jan 14: 7:00 p.m. → 8:00 p.m.". `dates` says practice or practices.
   */
  // dot-join-ok: the team, then what changed, in the game rows' own grammar (two items)
  practiceRow: (team: string, dates: number, when: string, what: string) => `${team} ${dates === 1 ? 'practice' : 'practices'} · ${when}: ${what}`,
  /** "Blues families · 5 families" (a practice row's line under: one team hears it). */
  // dot-join-ok: who hears it and how many (two items)
  practiceWho: (team: string, n: number) => `${team} families · ${families(n)}`,
  /** In place of Undo (call 2, /marketing): the admin changes the practice back, and the row goes by itself. */
  practiceBack: 'Change a practice back and its row goes.',
  /** The games went, but the practice changes moved under the open window: their claim was refused, nothing about them went. */
  practicesLeft: 'The practice changes changed while this window was open, so they weren’t sent. Any that still apply are waiting in Changes to send.',
  notYet: 'Not yet',
  send: (n: number) => `Send ${pluralize(n, 'change')}`,
  sending: 'Sending…',
  /** Every family reached (f5's done line, and f2's when nothing failed). A partial send says `reachedLine`. */
  sent: (n: number) => `Sent to ${families(n)}.`,
  /** f5 when some didn't go: "Reached 19 of 21 families · 2 didn't send. Your 3 other changes keep waiting." */
  sentNowPartly: (reached: number, n: number, missed: number, others: number) =>
    `${reachedLine(reached, n, missed)}${others > 0 ? ` Your ${pluralize(others, 'other change')} keep${others === 1 ? 's' : ''} waiting.` : ''}`,
  played: 'This game has already been played, so it isn’t emailed.',
  empty: 'Nothing is waiting to send.',
  already: (by: string | null, at: string | null) =>
    `${endSentence(`${by ?? 'Someone'} sent these${at ? ` at ${at}` : ''}`)} Nothing more was sent.`,
  netNothing: 'Nothing was waiting, so nothing was sent.',
  /** Under the waiting count (f1). */
  listNote: 'Until you send, the public schedule and the coaches’ pages still show the old games.',
  /** The list's marker on a game whose change waits: "Moved · not sent". A place change is a move to families. */
  marker: (kind: string | null) => `${MARKER_WORD[kind ?? ''] ?? 'Changed'} · not sent`,
  /** 9d2b·B: a league admin places a game only on the division's game time. */
  outsideTime: (division: string) =>
    `That’s outside ${possessive(division)} game time. Pick one of its open times, or give it more in House league’s time.`,
  /** The window's stale press (the 9d-2a review): what it saw is not the game any more. */
  gameChanged: 'This game changed while its window was open. Close it and look again.',
  undoPlayed: 'This game has already been played, so its result stays.',
  /** [marketing] 9d-2b Part 5: a change the club made can't be undone onto time it gave away (mig 411's 'club'). */
  undoClub: 'The club changed this game’s time, so Undo can’t put it back. Give it a new date instead.',
  /** Build words for a refusal the window never offers (9d2·9): reached only by a stale window or a hand-made call. */
  deletePublished: 'This schedule is published, so its games are cancelled, not deleted.',
  /** f5's change was saved, and its send was refused or failed: it waits with the rest. */
  sendNowFailed: 'Saved, but it didn’t send. It’s waiting in Changes to send.',
  /** A build word: deleting a team takes its games with it, and a published game is never just removed (9d2·9). */
  teamHasPublishedGames: (team: string) =>
    `${team} has games on the published schedule, so it can’t be deleted. Families have been told about them.`,
  failed: 'That didn’t send. Try again.',
  /** A build word (9d-2b review): the answer never came (a timeout, a dropped connection) — it may have gone. */
  unsure: 'We couldn’t confirm that it sent. Reload this page to check before you try again.',
} as const;

/** The list's word for a held kind ("Postponed" and "Back on" are build words in the settled pattern). */
const MARKER_WORD: Record<string, string> = {
  moved: 'Moved', place: 'Moved', given_date: 'Moved', cancelled: 'Cancelled', added: 'Added', postponed: 'Postponed',
  back_on: 'Back on',
};

/** g2 · g3: what families and coaches read. */
export const SCHEDULE_PUBLIC_WORDS = {
  coming: (division: string) => `${possessive(division)} schedule is coming`,
  comingHint: 'Registered families get an email when it’s up.',
  comingTab: (division: string) => `${division} · coming`,
  moved: 'Moved',
  /** "Was Thu, Jun 17 · 6:00 p.m." — the date families heard before the move. */
  movedWas: (day: string, clock: string) => `Was ${day} · ${clock}`,
  coachUnpublished: (division: string) => `${possessive(division)} schedule isn’t published yet. Your games show here when it is.`,
  coachNoneAhead: 'No games from today on.',
  coachSeeSeason: 'See the season’s schedule',
} as const;

/** "Blue Jays’ schedule is up" · "The schedule is up for Blue Jays and Rays" — one team named once. */
const teamsSubject = (teams: readonly string[], one: (t: string) => string, several: (list: string) => string) => {
  const once = [...new Set(teams)];
  return once.length === 1 ? one(once[0]) : several(joinWithAnd(once));
};

/**
 * f3: THE FAMILIES' EMAILS — one per family per Publish or send, one part per child (Part 4). A game's line in a part is
 * ONE item: a moved game's Now and Was are its second and third lines ("\n"), so two moved games never read as four.
 */
export const SCHEDULE_EMAIL_WORDS = {
  publishedSubject: (teams: readonly string[]) =>
    teamsSubject(teams, t => `${possessive(t)} schedule is up`, list => `The schedule is up for ${list}`),
  publishedPart: (club: string, season: string, child: string, team: string) =>
    `${club} published the ${season} schedule. Here are ${possessive(child)} games with ${team}:`,
  /** "Tue, Jun 1 · 6:00 p.m. · Cardinals vs Rays · Maple Grove Park · Diamond 1" */
  gameLine: (day: string, clock: string, game: string, place: string) => [day, clock, game, place].filter(Boolean).join(' · '),
  changedSubject: (teams: readonly string[]) =>
    teamsSubject(teams, t => `${possessive(t)} games changed`, list => `Games changed for ${list}`),
  changedPart: (club: string, child: string, team: string) => `${club} changed ${possessive(child)} games with ${team}:`,
  /** "Orioles vs Twins / Now: Thu, Jun 24, 7:30 p.m. · Diamond 1 / Was: 6:00 p.m." — Was names only what changed. */
  moved: (game: string, now: string, was: string) => `${game}\nNow: ${now}\nWas: ${was}`,
  cancelled: (game: string, when: string) => `${endSentence(`Cancelled: ${game}${when ? `, ${when}` : ''}`)} The club will tell you if it is replayed.`,
  postponed: (game: string, day: string) => `${endSentence(`Postponed: ${game}${day ? `, ${day}` : ''}`)} A new date is to come.`,
  added: (game: string, when: string) => endSentence(`Added: ${game}${when ? `, ${when}` : ''}`),
  backOn: (game: string, when: string) => endSentence(`Back on: ${game}${when ? `, ${when}` : ''}`),
  /** [marketing] words to settle: a game that had no date has one, and the reverse (9d-2b Part 7 review). */
  dated: (game: string, when: string) => endSentence(`New date: ${game}${when ? `, ${when}` : ''}`),
  undated: (game: string) => `Date to come: ${game}. The club will tell you the new date.`,
  seeSchedule: 'See the full schedule →',
  /** 4d (/marketing): a household whose games AND practices changed in one Send gets one email under this subject; one kind
   *  keeps its own subject ("Blues’ games changed", "Blues’ practices changed"). */
  bothSubject: (teams: readonly string[]) =>
    teamsSubject(teams, t => `${possessive(t)} schedule changed`, list => `Schedule changed for ${list}`),
  /** 4d (/legal, a must): whenever the email has practice lines — families have no page that shows practices. */
  seeGamesSchedule: 'See the games schedule →',
} as const;

/** "Thu, Jun 24, 6:00 p.m. · Diamond 1": a game's when and where in one clause. A clock ends in its own period, so a
 *  sentence that closes on it does not add another (`endSentence`). */
export const whenAndPlace = (day: string, clock: string, place: string) =>
  `${[day, clock].filter(Boolean).join(', ')}${place ? ` · ${place}` : ''}`;

/** f4: the season's Email families history — the two Automatic rows (the "Teams published: {division}" pattern). */
export const SCHEDULE_NOTICE_WORDS = {
  publishedSubject: (division: string | null) => (division ? `Schedule published: ${division}` : 'Schedule published'),
  changesSubject: (division: string | null) => (division ? `Schedule changes: ${division}` : 'Schedule changes'),
  publishedBody: (division: string | null) =>
    `FieldLogicHQ sent this when ${division ? `${possessive(division)} schedule was` : 'the schedule was'} published: one email per family, about their own children’s teams. Automatic emails don’t count toward the season’s ${CLUB_EMAIL_CAP}.`,
  changesBody: (division: string | null) =>
    `FieldLogicHQ sent this when ${division ? `${possessive(division)} schedule changes were` : 'the schedule changes were'} sent: one email per family, about their own children’s teams. Automatic emails don’t count toward the season’s ${CLUB_EMAIL_CAP}.`,
  /** "U12 Division · 66 families · reached 66" */
  to: (division: string | null, families: number, reached: number) =>
    `${division ? `${division} · ` : ''}${pluralize(families, 'family', 'families')} · reached ${reached}`,
} as const;

/** A send's outcome, said once (f2 "Sending · done"; e2 "Done"): every family reached, or how many weren't. */
export const reachedLine = (reached: number, n: number, missed: number) =>
  `Reached ${reached} of ${pluralize(n, 'family', 'families')} · ${missed} didn’t send.`;

/** After a send's result: the coaches whose copy didn't reach them. It never says why (they may have paused notifications). */
export const coachesMissedLine = (n: number) =>
  (n > 0 ? ` ${pluralize(n, 'coach', 'coaches')} couldn’t be reached, so tell ${n === 1 ? 'that coach' : 'them'} yourself.` : '');
