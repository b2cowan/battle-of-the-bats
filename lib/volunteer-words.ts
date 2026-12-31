import type { VolunteerJob } from './volunteer-jobs';
import { possessive } from './utils';
import { GAME_DAY_WORDS } from './game-day-words';

/**
 * A VOLUNTEER'S WORDS — /marketing 2026-10-07 (Tournament admin redesign Stage 6). One home, so the
 * invite, Members, the emails, the accept page and the Workspaces card say a volunteer's job the same
 * way. The role itself is "Volunteer" (`ROLE_LABEL.official`, lib/member-access.ts); "Scorekeeper" and
 * "Gate" are the two JOB names — the tabs, the Account sheet, the Staff kit's cards.
 *
 * Client-safe: imports words and types only.
 */

/** The two jobs' names, as a volunteer's tabs, Account sheet and the Staff kit cards say them. */
export const VOLUNTEER_DUTY = { scoring: 'Scorekeeper', gate: 'Gate' } as const;

/** The jobs a volunteer holds, in "Helping with" order, as names ("Scorekeeper · Gate"). */
export function volunteerDuties(job: VolunteerJob | null): string[] {
  if (job === 'both') return [VOLUNTEER_DUTY.scoring, VOLUNTEER_DUTY.gate];
  if (job === 'scoring') return [VOLUNTEER_DUTY.scoring];
  if (job === 'gate') return [VOLUNTEER_DUTY.gate];
  return [];
}

/** "Helping with" — the invite's and Manage's field (Scoring · The gate · Both). */
export const HELPING_WITH = {
  label: 'Helping with',
  option: { scoring: 'Scoring', gate: 'The gate', both: 'Both' } satisfies Record<VolunteerJob, string>,
  /** Under the field: what the volunteer will be able to do — true after the save, not a promise. */
  hint: {
    scoring: 'They’ll enter scores. They won’t see check-in.',
    gate: 'They’ll check teams in. They won’t see or enter scores.',
    both: 'They’ll enter scores and check teams in.',
  } satisfies Record<VolunteerJob, string>,
  /** The invite's tail (anyone who may invite may change it later — P1). Manage leaves it off. */
  // Names no tab: the same invite opens from a club's The board and a tournament organizer's Members (Club seats 2A).
  changeLater: 'You can change it any time.',
  /** Manage, for an old volunteer row that holds neither job (only a hand-made override could). */
  none: 'Choose…',
} as const;

/** The member route's refusal (P2). */
export const VOLUNTEER_REFUSAL = {
  noJob: 'A volunteer needs at least one job. To end their access, remove them.',
} as const;

/** What the role opens, said to the invitee (the accept page, the invitation card) once the job is known. */
export const VOLUNTEER_OPENS: Record<VolunteerJob, string> = {
  // Straight apostrophes, as every role's sentence beside it in `roleOpensSentence`.
  scoring: "You'd enter game scores on game day, from your phone.",
  gate: "You'd check teams in at the gate on game day, from your phone.",
  both: "You'd enter game scores and check teams in at the gate on game day, from your phone.",
};

/**
 * The invitation email's note, by job: `invite` for a new account, `existing` for an account the person already has (they
 * sign in and accept — Board Ready trust close-out 13; a club's own coach too, since P2b retired the "added" email).
 */
export const VOLUNTEER_EMAIL_NOTE: Record<'invite' | 'existing', Record<VolunteerJob, string>> = {
  invite: {
    scoring: 'You’ll enter game scores from your phone. Once your account is set up, it opens straight to today’s games.',
    gate: 'You’ll check teams in at the gate from your phone. Once your account is set up, it opens straight to Check-in.',
    both: 'You’ll enter game scores and check teams in at the gate, from your phone. Once your account is set up, it opens straight to today’s games, one tap from Check-in.',
  },
  existing: {
    scoring: 'You’ll enter game scores from your phone. Once you accept, it opens straight to today’s games.',
    gate: 'You’ll check teams in at the gate from your phone. Once you accept, it opens straight to Check-in.',
    both: 'You’ll enter game scores and check teams in at the gate, from your phone. Once you accept, it opens straight to today’s games, one tap from Check-in.',
  },
};

/** Every invitation email's two buttons, for every role (one spelling, sentence case). */
export const INVITE_EMAIL_ACTION = { accept: 'Accept invitation', signInToAccept: 'Sign in to accept' } as const;

/** The scorekeeper's words (Stage 6 V1 + V2). The game-state chips are `GAME_STATE_WORD` (lib/game-day-words). */
export const SCOREKEEPER_WORDS = {
  title: 'Field scores',
  sheetHead: 'Enter the score',
  /** The one lime, by what it will do. */
  submit: { review: 'Submit for review', final: 'Finalize score', correction: 'Save correction' },
  /** The note directly above it, said before the press. */
  note: {
    review: 'The organizer reviews this score before it’s final.',
    final: 'This score is final as soon as you save it.',
    correction: 'This replaces the score that’s waiting for the organizer.',
  },
  /** The floating notice after a save — what happened, to which game ("Wolves 7, Royals 4"). */
  saved: { review: (score: string) => `Sent for review · ${score}`, final: (score: string) => `Final · ${score}` },
  /** When the organizer sends a score back while the screen is open (A32) — news the volunteer didn't cause. */
  sentBack: (game: string) => `Sent back to score again · ${game}`,
  /** What a tap on a card does. */
  cardAction: {
    review: 'Enter score for review',
    final: 'Enter final score',
    correct: 'Correct the score',
    locked: 'Final score locked',
    cancelled: 'Cancelled game',
  },
  emptyNoGames: 'Try another date, or ask the organizer.',
  bothRequired: 'Both scores are required.',
} as const;

/**
 * What Field scores says when a save did not simply work (One app C7-A, /marketing 2026-12-30). `title` is bold, `text` follows.
 * ⚠ Never "not saved" unless we know it isn't (only `noSignal`), never "saved" unless the club has it: lib/volunteer-save.ts.
 * C7-C replaces the no-signal lines with "Waiting to send".
 */
export const SCORE_SAVE_WORDS = {
  noSignal: { title: 'Not saved: no signal.', text: 'Your numbers are still here. Try again when you have a signal.' },
  /** No signal now, after a press that got no answer: that one may have landed. */
  noSignalAfter: { title: 'No signal.', text: 'It may have saved earlier. Press again when you have a signal.' },
  noAnswer: { title: 'No answer yet.', text: 'It may have saved. Press again to be sure; it won’t be entered twice.' },
  unsure: { title: 'We couldn’t confirm that.', text: 'It may have saved. Press again to be sure; it won’t be entered twice.' },
  changed: (score: string) => ({ title: `Another score was entered: ${score}.`, text: '' }),
  changedForfeit: { title: 'A forfeit was entered for this game.', text: 'It’s waiting for the organizer.' },
  sentBack: { title: 'The organizer sent this score back.', text: 'Check your numbers, then try again.' },
  alreadyFinal: (score: string) => ({ title: `This game is already final: ${score}.`, text: 'Ask the organizer if that’s wrong.' }),
  finalForfeit: { title: 'This game is already final as a forfeit.', text: 'Ask the organizer if that’s wrong.' },
  cancelled: { title: 'This game was cancelled.', text: 'Ask the organizer if that’s wrong.' },
  teamsChanged: { title: 'The teams in this game changed.', text: 'Check them, then enter the score again.' },
  /** The title alone sits on each of the event's unscored cards, whose chip says `closed`, never "Needs a score". */
  finished: { title: 'This tournament is finished, so scores are closed.', text: 'Ask the organizer if one is wrong.' },
  closed: 'Closed',
  refreshFailed: (at: string) => ({ title: 'Couldn’t refresh.', text: `These are the games as of ${at}` }), // the clock's own "p.m." ends it
  dayNotLoaded: { title: 'Couldn’t load this day’s games.', text: 'Check your signal, then try again.' },
  keep: 'Keep that score',
  keepForfeit: 'Keep the forfeit',
  useMine: 'Use mine',
  close: 'Close',
} as const;

/** The gate's presses, by the name the check-in route knows them. */
export type GateAct = 'check_in' | 'no_show' | 'undo' | 'mark_paid' | 'unmark_paid' | 'confirm_roster' | 'save_gate_roster';

const GATE_NOT: Record<GateAct, string> = {
  check_in: 'Not checked in', no_show: 'Not marked no-show', undo: 'Not undone', mark_paid: 'Not marked paid',
  unmark_paid: 'Not marked unpaid', confirm_roster: 'Roster not confirmed', save_gate_roster: 'Roster not saved',
};
const GATE_BUTTON: Record<GateAct, string> = {
  check_in: GAME_DAY_WORDS.checkIn, no_show: 'No-show', undo: GAME_DAY_WORDS.undo, mark_paid: 'Mark paid', unmark_paid: 'Mark unpaid',
  confirm_roster: 'Confirm roster', save_gate_roster: 'Save roster',
};

/** A press the club refused: it did not happen. Also the check-in route's own answer to a failed write. */
export const GATE_REFUSED: Record<GateAct, (team: string) => string> = {
  check_in: team => `${team} isn’t checked in. Try again.`,
  no_show: team => `${team} isn’t marked no-show. Try again.`,
  undo: team => `Couldn’t undo that for ${team}. Try again.`,
  mark_paid: team => `${team} isn’t marked paid. Try again.`,
  unmark_paid: team => `${team} is still marked paid. Try again.`,
  confirm_roster: team => `${possessive(team)} roster isn’t confirmed. Try again.`,
  save_gate_roster: team => `${possessive(team)} roster didn’t save. Try again.`,
};
export const GATE_ROUTE_REFUSED = {
  event: 'Couldn’t check this tournament. Try again.',
  team: 'Couldn’t load this team. Try again.',
  /** Some of its rows may be in; saving again finishes it. */
  rosterPart: 'Couldn’t save the whole roster. Save it again to finish.',
} as const;

/** A press with no signal or no answer (One app C7-A). With `team`, the line above the list, where taps come fast; without,
 *  beside the button in the team's sheet. `after`: an earlier press of the same button got no answer, so it may have landed. */
export function gateMissed(miss: 'noSignal' | 'noAnswer', act: GateAct, { team, after = false }: { team?: string; after?: boolean } = {}): string {
  // Only beside the editor: above the list the sheet is closed, and the typed names went with it.
  const names = act === 'save_gate_roster' && !team ? ' Your names are still here' : '';
  if (miss === 'noSignal' && after) {
    return `${team ? `${team}: no signal.` : 'No signal.'} It may have gone through earlier. Try again when you have a signal.`;
  }
  if (miss === 'noSignal') {
    const not = GATE_NOT[act];
    return `${team ? `${team}: ${not[0].toLowerCase()}${not.slice(1)}, no signal.` : `${not}: no signal.`}${names && `${names}.`} Try again.`;
  }
  const head = team ? `${team}: no answer yet on ${GATE_BUTTON[act]}.` : 'No answer yet.';
  return names ? `${head} The roster may have saved.${names}; save again to be sure.` : `${head} It may have gone through. Try again to be sure.`;
}

/** The gate's words around Stage 1's board (Stage 6 V3). */
export const GATE_WORDS = {
  title: 'Check-in',
  finished: 'This tournament is finished, so check-in is closed. Ask the organizer if a team still needs checking in.',
  draft: 'This tournament is still a draft, so check-in hasn’t opened. Ask the organizer if teams are arriving.',
  noEvents: 'No tournaments to check in for right now.',
} as const;

/** A camp instructor's one screen: the bar's name, the tab and the page's own title. */
export const INSTRUCTOR_WORDS = { title: 'My sessions' } as const;

/** The organizer's Staff kit and the page it prints for the volunteer table (Stage 6 V7). */
export const STAFF_KIT_WORDS = {
  title: 'Staff kit',
  intro: 'Hand these to your volunteers. Each one signs in with the email you invited and sees only their job.',
  noEvent: 'Select a tournament to hand out volunteer links.',
  card: {
    scorekeeper: { title: VOLUNTEER_DUTY.scoring, blurb: 'Enter game scores from any field.' },
    gate: { title: VOLUNTEER_DUTY.gate, blurb: 'Check teams in as they arrive.' },
  },
  copy: 'Copy link',
  copied: 'Copied',
  open: 'Open',
  invite: 'Invite a volunteer',
  print: 'Print',
  /** The printed page: "{Club} · Volunteers", the event and its dates, the codes, three steps, a footer. */
  printEyebrow: (club: string) => (club ? `${club} · Volunteers` : 'Volunteers'),
  steps: [
    'Scan the code for your job with your phone’s camera.',
    'Sign in with the email the organizer invited.',
    'That’s it — your screen opens on today’s games or teams.',
  ],
  printedOn: (date: string) => `Printed ${date}`,
} as const;

/** The shells' hop to the other job — the header's door above 900, and the wrong-job wall's door. */
export const VOLUNTEER_HOP = { toGate: 'Check-in →', toScoring: 'Scorekeeper →' } as const;

/** The wall a volunteer meets on the other job's screen (a gate volunteer scanning the scorekeeper's code). */
export const VOLUNTEER_WALL = {
  label: 'No access',
  scoring: 'Scoring isn’t one of your jobs here. Ask the organizer if you should be entering scores.',
  gate: 'Check-in isn’t one of your jobs here. Ask the organizer if you should be checking teams in.',
} as const;

/** What a volunteer can open, as Members' list says it ("What they can open", and the phone row's short form). */
export const VOLUNTEER_ACCESS: Record<VolunteerJob | 'none', { long: string; short: string }> = {
  scoring: { long: 'Scores', short: 'scores' },
  gate: { long: 'The gate', short: 'the gate' },
  both: { long: 'Scores and the gate', short: 'scores and the gate' },
  none: { long: 'Nothing yet', short: 'nothing yet' },
};
