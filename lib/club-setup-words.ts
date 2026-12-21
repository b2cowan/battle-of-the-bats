/**
 * THE SETUP STEPS' WORDS — one name per step, wherever a step is shown (Club Tier Stage 13b, A2).
 * The owner's setup page (`ClubSetupKit`) and the admin's read-only "Still to do" on the Overview (`ClubStillToDo`) both read
 * this, so the same step is never called two things. The drawn words (Stage 1, specimen 10) — title, what it asks, its button.
 */
import { CLUB_SCREENS_WORDS } from './club-own-screens-words';

export type SetupStepKey = 'board' | 'teams' | 'coaches' | 'venues' | 'permits' | 'handout' | 'public' | 'budget';

export const STEP_COPY: Record<SetupStepKey, { title: string; ask: string; button: string }> = {
  board: { title: 'Staff your board', ask: 'Invite an admin and a treasurer so the work isn’t all yours.', button: 'The board' },
  teams: { title: 'Add your teams', ask: 'Each team and the season it is playing.', button: 'Rep teams' },
  coaches: { title: 'Name a head coach for every team', ask: 'Each coach gets the Premium Coaches Portal, included in your plan.', button: 'Invite a coach' },
  // Scheduling end to end Stage 7 (S7·3): the three steps between the coaches and the public page. Words settled by /marketing 2026-12-03.
  venues: { title: 'Add your venues', ask: 'Each place you play, with its fields, diamonds or courts.', button: 'Venues' },
  // ⚖ Simplicity pass stage 5 (ask 11 = A): worded as a choice — a club with no permit is not one step short (the step is
  // already done once a schedule is sent). The words are CLUB_SCREENS_WORDS.noPermit's.
  permits: { title: CLUB_SCREENS_WORDS.noPermit.setupTitle, ask: CLUB_SCREENS_WORDS.noPermit.setupAsk, button: 'Permits' },
  // Scheduling simplicity pass 4a: "give" is the club's word for this act (plan §2); was "Hand out the time".
  handout: { title: 'Give out the time', ask: 'A schedule gives that time to your teams and to house league.', button: 'Schedules' },
  public: { title: 'Put your club online', ask: 'Add a tagline and a contact email to your public page.', button: 'Public site' },
  budget: { title: 'Plan the club’s budget', ask: 'What the season costs, and what each team contributes.', button: 'Budget' },
};

/** The hand-out step's sentence names only what the club runs (S7·3): rep teams, house league, or both. */
export function handoutAsk(runs: { repTeams: boolean; houseLeague: boolean }): string {
  const to = runs.repTeams && runs.houseLeague ? 'to your teams and to house league'
    : runs.repTeams ? 'to your teams'
    : runs.houseLeague ? 'to house league'
    : null;
  return to ? `A schedule gives that time ${to}.` : 'A schedule gives out the time the club holds.';
}

/**
 * The setup checklist's own name — ONE spelling for the page's eyebrow and tab title (`ClubSetupKit`) and the phone's title bar
 * over it (`AdminChrome`, One app C1-C, ask 1, 2026-12-19).
 */
export const CLUB_CHECKLIST_NAME = 'Set up your club';
