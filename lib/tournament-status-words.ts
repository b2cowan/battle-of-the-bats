/**
 * A TOURNAMENT'S STATUS, IN WORDS — one home (Tournament admin redesign Stage 4, 2026-10-06): what each
 * status means for the public site and the slot, and the sentence every change says BEFORE it happens
 * (A20: a status change asks first). Every door reads it — the event's record (both lists), the finished
 * board's Archive (the Tournament plan), the game-day board's Mark complete and Event Settings' switch
 * (P5, owner 2026-10-06: the same words everywhere; whether Event Settings keeps its switch is Stage 5's).
 * The words are `/marketing`'s (2026-10-06).
 *
 * ⚠ THEY MUST STAY TRUE TO THE ROUTE that does the change (`app/api/admin/tournaments/route.ts`,
 * set-status), checked 2026-10-06:
 *   - only Active and Completed are public (lib/public-tournament-data PUBLIC_STATUSES): Draft and Archived
 *     take the site and every shared link offline at once;
 *   - only Draft and Active hold a slot (one at a time, A23, 2026-10-10 — `lib/tournament-slot.ts`, the rule's one
 *     home): a change INTO Draft or Active from outside them needs a free one and is refused when none is free;
 *   - Activate AND Reopen (any change to Active) are refused without dates and a division
 *     (`lib/tournament-activation.ts`, the rule's one home since Stage 5 — the board, the record and the route read it);
 *   - registration takes the status Active, an open division, AND a day before the start date
 *     (app/api/register) — so a reopened finished event takes no registrations;
 *   - Completed locks games, teams, divisions, check-in and imports (their routes refuse with 409);
 *   - Mark complete emails each accepted team's coach ONCE, only with "notify teams on complete" on,
 *     coach emails not paused and the plan's Summary (the dashboard route's `notifyTeamsOnComplete`) —
 *     and so does Bring back, which is a change TO Completed (an event archived unfinished never sent them);
 *   - a sealed event never goes back to Active or Draft, from any status;
 *   - a sealed record survives deleting the event; sealing does not change the status; the club can take the record off
 *     its site and put it back (Phase E), and the delete can take it off in the same step (E2).
 * ⚠ It says nothing about COACHES on purpose: the coach side has no archived gate (a coach still opens
 * their registration's record), which /review caught a sentence claiming on 2026-09-29.
 * ⚠ The status word for a running event is "Active", never "Live": "Live" is ONE GAME in progress
 * (G1, `PHASE_LABEL`), and a public site is "online" / "offline".
 */
import { formatStoredDate } from './timezone.ts';
import { holdsSlot } from './tournament-slot.ts';

export type StatusChange = 'activate' | 'complete' | 'draft' | 'reopen' | 'archive' | 'bringBack' | 'seal' | 'delete';

/** Each change's button — and its confirm's button, which repeats the verb (the /design review). */
export const STATUS_ACTION: Record<StatusChange, string> = {
  activate: 'Activate',
  complete: 'Mark complete',
  draft: 'Move back to draft',
  reopen: 'Reopen',
  archive: 'Archive',
  bringBack: 'Bring back',
  seal: 'Seal',
  delete: 'Delete',
};

/** The status word, said once (a band, a chip). */
export const STATUS_WORD = { draft: 'Draft', active: 'Active', completed: 'Completed', archived: 'Archived' } as const;

/** The event that holds a slot, as a refusal names it. */
export type SlotHolderRef = { name: string; status: string };

/**
 * A route's refusal when every slot on the plan is held (New tournament, the clone, a status change — and every New
 * tournament door before it opens). It names the event that holds the slot and the way out: marking a live event
 * complete frees it, and its site stays online (one at a time, A23; /marketing 2026-10-10). Archive is not offered as
 * the way out: it takes a site offline, which one at a time exists to avoid (A55).
 */
export function slotsInUseRefusal(limit: number, holder?: SlotHolderRef | null): string {
  if (limit !== 1) {
    return holder?.status === 'draft'
      ? `Your plan has ${limit} tournament slots, and drafts hold them all. Archive or delete one to start another.`
      : `Your plan has ${limit} tournament slots, and they’re all in use. Mark one complete when it’s done, and you can start another.`;
  }
  if (holder?.status === 'draft') {
    return `Your plan runs one tournament at a time, and ${holder.name} holds the slot as a draft. Archive or delete it to start a different one.`;
  }
  return `Your plan runs one tournament at a time, and ${holder?.name ?? 'another tournament'} holds the slot. Mark it complete when it’s done, and you can start the next one.`;
}

/** What a locked (completed) event's screens and routes say when an edit is refused. */
export const LOCKED_RESULTS = 'This tournament is completed, so its results are locked. Reopen it from the Tournaments list to make changes.';
export const LOCKED_IMPORTS = 'This tournament is completed, so its results are locked. Reopen it from the Tournaments list to import.';

/** The archive sentence (F32, rewritten 2026-10-06: the way back is now the record's Bring back). Its slot clause only
 *  for an event that holds one — a finished event holds none (A23), and Bring back needs none. */
export function archiveSentence(freesSlot: boolean): string {
  return freesSlot
    ? 'Its public site goes offline right away, so every link you’ve shared stops working, and its tournament slot is freed. Its teams, games, and payments are kept, and you can bring it back from the Tournaments list.'
    : 'Its public site goes offline right away, so every link you’ve shared stops working. Its teams, games, and payments are kept, and you can bring it back from the Tournaments list.';
}

/** The event's record: its blocks, its fields, and what it says before a tap. */
export const RECORD_WORDS = {
  noun: 'tournament',
  // The door into the event's own admin (a button that navigates out of the window; the list had no way in).
  manage: 'Manage',
  openTournament: 'Open tournament',
  openHint: 'Teams, schedule, scores and settings',
  status: 'Status',
  nextYear: 'Next year',
  permanentRecord: 'Permanent record',
  details: 'Details',
  edit: 'Edit the details',
  name: 'Name',
  year: 'Year',
  publicLink: 'Public link',
  dates: 'Dates',
  startDate: 'Start date',
  endDate: 'End date',
  datesNotSet: 'Dates not set',
  linkWarning: 'Changing the public link breaks every link you’ve already shared.',
  nameHeld: 'Give the tournament a name to save it.',
  yearHeld: 'Enter a year between 2000 and 2100.',
  datesHeld: 'The end date can’t be before the start date.',
  linkHeld: 'Use lowercase letters, numbers, and hyphens in the public link.',
  deleteTournament: 'Delete this tournament',
  sealSentence: 'Seal it to keep a permanent record of its results, shown on your club’s site until you take it off. Sealing can’t be undone.',
  sealed: (date: string) => `Sealed ${date}`,
  publicRecord: 'its public record',
  lockSeal: 'Seal a permanent record',
  lockSlots: 'More tournament slots',
  lockReuse: 'Reuse this setup',
  sealedNoReopen: 'Its results are sealed, so it can’t be reopened.',
  /** A finished event moving back into the slot (A23): said in the record before any tap, and by the route. */
  needsSlot: (change: 'reopen' | 'draft', holder: string) =>
    `${change === 'reopen' ? 'Reopening' : 'Moving it back to draft'} needs a free slot, and ${holder} holds it.`,
  linkTaken: (holder: string) => `Its public link is now used by ${holder}. Change this event’s public link in Details before you bring it back.`,
  /** "To activate it, first add its dates and a division." */
  blocked: (verb: 'activate' | 'reopen', missing: Array<'dates' | 'division'>) => {
    const words = missing.map(m => (m === 'dates' ? 'its dates' : 'a division'));
    return `To ${verb} it, first add ${words.join(' and ')}.`;
  },
  // ── Changing the public link asks first (build-time words, 2026-10-06 — for /marketing's next pass) ──
  linkQuestion: 'Change the public link?',
  linkQuestionBody: (from: string, to: string) => `Every link you’ve shared to ${from} stops working. The new link is ${to}.`,
  linkQuestionAction: 'Change the link',
} as const;

/**
 * A SEALED RECORD ON THE CLUB'S SITE, OR OFF IT (Club Website Stage 8 follow-ups, Phase E; owner rulings E1-E4,
 * 2026-12-09). Said by the record's Permanent record section, the Tournaments list's Kept records band and the delete
 * question. /marketing 2026-12-12: one voice, "your site" (the plan's "our site" could read as FieldLogicHQ's); the
 * buttons keep the possessive ("Take off site" reads as "off-site").
 * ⚠ /legal (2026-12-09), binding on every word here: say "off your site" / "hidden", NEVER "removed", "deleted" or
 * "erased"; never promise that search engines, caches, archives or a link already shared stop showing it; the question
 * says the copy stays with us and can be put back. ⚠ True to the route: off = the record's page is "not found", it leaves
 * Past tournaments and the Tournaments tab's count; a COMPLETED tournament then lists there as an ordinary past row (E1).
 */
export const SEALED_SITE_WORDS = {
  takeOff: 'Take off your site',
  putBack: 'Put back on your site',
  offSite: 'Off your site',
  /** A sealed tournament's own row (E5): the seal said on the row, when its record is off the site. One fact, no dot. */
  sealedOffSite: 'Sealed, record off your site',
  takeOffQuestion: (name: string) => `Take ${name} off your site?`,
  /** `stillListed`: the tournament is Completed, so Past tournaments lists it again as an ordinary finished one (E1). */
  takeOffBody: (stillListed: boolean) => [
    'Its sealed public record leaves your club’s site and its Past tournaments list.',
    stillListed ? 'The tournament itself stays in Past tournaments, opening its own site, until you archive or delete it.' : '',
    'We keep the sealed copy, and you can put it back at any time. A link someone already shared, or a copy a search engine kept, may still show it.',
  ].filter(Boolean).join(' '),
  putBackQuestion: (name: string) => `Put ${name} back on your site?`,
  putBackBody: 'Its sealed public record shows on your club’s site and in its Past tournaments list again.',
  /** The delete question's checkbox, for a sealed tournament whose record is on the site (E2: left unticked = it stays). */
  alsoTakeOff: 'Also take it off your site',
} as const;

/** The facts a record's Status sentence depends on. */
export type StatusFacts = {
  status: 'draft' | 'active' | 'completed' | 'archived';
  startDate: string | null;
  endDate: string | null;
  today: string;
  finiteSlots: boolean;
  sealed: boolean;
};

/** What the status means for the public site and the slot — opening with the day it finished where
 *  there is one, and never repeating the chip (the /design review). */
export function statusSentence(f: StatusFacts): string {
  // Only once its last day has come: an event archived (or marked complete) before its dates never finished.
  const finished = f.endDate && f.endDate <= f.today ? `Finished ${formatStoredDate(f.endDate, { withYear: false })}. ` : '';
  switch (f.status) {
    case 'draft':
      return `Its public site isn’t published yet.${f.finiteSlots ? ' It holds a tournament slot.' : ''}`;
    case 'active': {
      const reg = f.startDate && f.today < f.startDate
        ? ` Registration stays open in its open divisions until it starts on ${formatStoredDate(f.startDate, { withYear: false })}.`
        : '';
      return `Its public site is online.${reg}${f.finiteSlots ? ' It holds a tournament slot.' : ''}`;
    }
    case 'completed':
      return `${finished}Its public site is online and its results are read-only.${f.finiteSlots ? ' It doesn’t hold a tournament slot.' : ''}${f.sealed ? ` ${RECORD_WORDS.sealedNoReopen}` : ''}`;
    case 'archived':
      return `${finished}Its public site is offline.${f.finiteSlots ? ' It doesn’t hold a tournament slot.' : ''}`;
  }
}

/** The facts a confirm's words depend on — all read before the question is asked. */
/**
 * THE SEAL WINDOW'S CHAMPIONS LIST (Club Website Stage 8 follow-ups A; ruling A2: sealing is allowed with a gap, and the
 * window names it first). The table reads the same rule the seal writes (lib/tournament-seal.ts). A completed
 * tournament's results are locked (LOCKED_RESULTS), so the unapproved line says to reopen first: "Approve it in Results"
 * alone, as drawn, would be a dead end. [marketing]
 */
export const SEAL_PREVIEW_WORDS = {
  heads: { division: 'Division', tier: 'Tier', champion: 'Will be recorded as champion' },
  noTier: '—',
  noChampion: 'No champion',
  loading: 'Checking who will be recorded as champion…',
  failed: 'The champions list didn’t load. Close this and try again before sealing.',
  gap: {
    tied: 'The final is tied.',
    unapproved: 'The final’s score is still waiting for approval. To count it, reopen the tournament and approve it in Results.',
    unplayed: 'The final hasn’t been played.',
    withdrawn: 'The final’s winner has withdrawn or been removed.',
    no_playoffs: 'This division had no playoffs.',
  },
  // What the public record would hold back (owner 2026-12-08). Said here because a finished tournament can't publish a
  // schedule and a sealed one can't be reopened: this is the last moment to act. An archived one offers only Bring back.
  unpublished: (names: string, one: boolean, archived: boolean) => {
    const way = archived ? 'bring the tournament back, reopen it' : 'reopen the tournament';
    return one
      ? `The schedule for ${names} isn’t published, so it won’t show on the public record. To show it, ${way} and publish it before you seal.`
      : `The schedules for ${names} aren’t published, so they won’t show on the public record. To show them, ${way} and publish them before you seal.`;
  },
  standingsOff: (archived: boolean) => `Your Standings page is off, so the public record won’t show any results while it stays off. ${archived
    ? 'To turn it on, before or after sealing, bring the tournament back first.'
    : 'You can turn it on after sealing.'}`,
} as const;

export type ConfirmFacts = {
  name: string;
  /** YYYY-MM-DD, or null. */
  startDate: string | null;
  today: string;
  /** The plan has a finite number of slots (the Tournament plan). */
  finiteSlots: boolean;
  /** The event's status now — Archive frees a slot only from one that holds it (A23). */
  status?: string | null;
  /** Mark complete will send the results email (the dashboard route's own rule). */
  willEmailTeams?: boolean;
  /**
   * The divisions open for registration, by name — Activate names them (Stage 5, E2: the draft's Ready to activate
   * card). Absent = not read here, and the question says "its open divisions" as the record does.
   */
  openDivisions?: readonly string[] | null;
  /** The plan includes sealing (Tournament Plus+). */
  canSeal?: boolean;
  sealed?: boolean;
  /** Delete only: the sealed record is (or, ticked in the question, will be) off the club's site (Phase E). */
  recordOffSite?: boolean;
};

const startsLater = (f: ConfirmFacts) => Boolean(f.startDate && f.today < f.startDate);
const startDay = (f: ConfirmFacts) => formatStoredDate(f.startDate, { withYear: false });
/** "U11", "U11 and U13", "U11, U13, and U15" (the house's serial comma). */
const andList = (names: readonly string[]) =>
  names.length <= 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;

/** Activate's sentence: where teams can register, named when the caller read the open divisions. */
function activateBody(f: ConfirmFacts): string {
  if (!startsLater(f)) return `Its public site goes online. Registration stays closed: it started on ${startDay(f)}.`;
  if (!f.openDivisions) return `Its public site goes online, and teams can register in its open divisions until it starts on ${startDay(f)}.`;
  if (f.openDivisions.length === 0) return 'Its public site goes online. No division is open for registration yet: open one on Teams when you’re ready.';
  return `Its public site goes online, and teams can register in ${andList(f.openDivisions)} until it starts on ${startDay(f)}.`;
}

/** Each change's question: its title, its body, and the button that repeats the verb that opened it. */
export function statusConfirm(change: StatusChange, f: ConfirmFacts): { title: string; body: string; action: string; danger: boolean } {
  switch (change) {
    case 'activate':
      return {
        title: `Activate ${f.name}?`,
        body: activateBody(f),
        action: STATUS_ACTION.activate,
        danger: false,
      };
    case 'complete':
      return {
        title: `Mark ${f.name} complete?`,
        body: [
          'Its results become read-only and final, and registration closes. Its public site stays online.',
          f.willEmailTeams ? 'Each team’s coach gets an email with the final results.' : '',
          // One at a time (A23): marking it complete is what frees the slot for next year's event.
          f.finiteSlots ? 'It frees your plan’s tournament slot, so you can start the next one.' : '',
          // The same question opens from the record, the game-day board and Event settings, so it names the
          // place every one of them shares (/marketing 2026-10-07).
          'You can reopen it from the Tournaments list.',
        ].filter(Boolean).join(' '),
        action: STATUS_ACTION.complete,
        danger: false,
      };
    case 'draft':
      return {
        title: `Move ${f.name} back to draft?`,
        body: 'Its public site goes offline right away and registration closes, so every link you’ve shared stops working. Its teams, games, and payments are kept, and you can activate it again from here.',
        action: STATUS_ACTION.draft,
        danger: true,
      };
    case 'reopen':
      return {
        title: `Reopen ${f.name}?`,
        body: startsLater(f)
          ? `Its results become editable again and it moves back to your Tournaments list. Its public site stays online, and teams can register again in its open divisions until it starts on ${startDay(f)}.`
          : 'Its results become editable again and it moves back to your Tournaments list. Its public site stays online, and registration stays closed.',
        action: STATUS_ACTION.reopen,
        danger: false,
      };
    case 'archive':
      return { title: `Archive ${f.name}?`, body: archiveSentence(f.finiteSlots && holdsSlot(f.status)), action: STATUS_ACTION.archive, danger: true };
    case 'bringBack':
      return {
        title: `Bring ${f.name} back?`,
        // Coming back as Completed is a change TO Completed: the route emails the results then, once, on the
        // same rule as Mark complete (an event archived before it was ever completed has never sent them).
        body: [
          'It comes back as Completed, and its public site goes back online at the same links.',
          f.willEmailTeams ? 'Each team’s coach gets an email with the final results.' : '',
        ].filter(Boolean).join(' '),
        action: STATUS_ACTION.bringBack,
        danger: false,
      };
    case 'seal':
      return {
        title: `Seal ${f.name}?`,
        body: 'Sealing keeps a permanent record of its results as they are now, shown in your public ledger until you take it off your site. The record can’t be changed, sealing can’t be undone, and the tournament can’t be reopened afterwards. Check that every score is final first.',
        action: STATUS_ACTION.seal,
        danger: false,
      };
    case 'delete': {
      const erase = 'This erases the tournament and everything in it: every team, game, result, schedule, division, and rule. It can’t be recovered.';
      return {
        title: `Delete ${f.name}?`,
        // A sealed one says which way its record goes (E2): on the site by default, or kept with us off it.
        body: f.sealed
          ? `${erase} ${f.recordOffSite ? 'Its sealed record stays with us, off your site.' : 'Its sealed public record stays on your site.'}`
          : f.canSeal ? `${erase} To keep its results, seal it first.` : erase,
        action: STATUS_ACTION.delete,
        danger: true,
      };
    }
  }
}
