/**
 * ORGANIZATION › SETTINGS, IN WORDS (Club seats Stage 2, Session 2A; owner rulings 2026-12-19). Settings is four groups of
 * rows; each row shows its saved answer in a column of its own and opens a record window that reads first (ruling 4). The
 * group names, row names, captions and answers are the Stage 2 drawing's ("Organization" and "One way of saving" tabs);
 * the web address line and the Public site line are ruling 2's and ruling 10's words, quoted. Nothing sits between the
 * groups (ruling 11: no pointer lines, no "moved" line anywhere).
 *
 * Pure, so a plain Node test reads it. Typographic apostrophes, per the house.
 */
export const ORG_SETTINGS_WORDS = {
  /** The page's group headings, in their order. */
  groups: {
    club: 'The club',
    signIn: 'Sign-in and privacy',
    rules: 'Club rules',
    /** Named for what it deletes (Club seats Stage 5, name 10; "Delete organization" 2026-11-20). */
    deletion: (club: string) => `Delete ${club}`,
  },
  loadFailed: 'The settings didn’t load. Refresh the page to try again.',
  /** Every window here wears the place's name above its title. */
  eyebrow: 'Settings',
  /** A row whose read failed says so in its answer cell (never an empty answer, which would read as "nothing set"). */
  answerFailed: 'Didn’t load',

  details: {
    title: 'Club details',
    caption: 'Its name, and its address on FieldLogicHQ',
    edit: 'Change the club’s name',
    done: 'Done editing',
    name: 'Organization name',
    nameHint: 'Shown in the navigation bar and on public pages',
    nameCount: (n: number) => `Shown in the navigation bar and on public pages. ${n} / 40`,
    nameEmpty: 'Give the club a name. The old one stays until you do.',
    address: 'Web address',
    addressValue: (slug: string) => `fieldlogichq.ca/${slug}`,
    // ⚖ Ruling 10 (owner 2026-12-19): a club can no longer change its FieldLogicHQ web address.
    // A change by us is the exception: nothing a club reads offers it (owner 2026-12-19).
    addressFact: 'Made from the club’s name when it joined. To use the club’s own web address, connect it in Public site.',
    /** A club whose plan has no Public site (a lapsed plan): the line never sends it where it can't go. */
    addressFactNoSite: 'Made from the club’s name when it joined.',
    // Ruling 2: the one Public site line, inside this window (it replaces the "Your public site" card).
    publicSite: 'Your logo, colours and whether your site is online are set in Public site.',
    publicSiteDoor: 'Open Public site',
  },

  twoStep: {
    title: 'Two-step sign-in',
    caption: 'Who must use a code when they sign in',
    edit: 'Change two-step sign-in',
    notRequired: 'Not required',
    board: 'Required for the board',
    coaches: 'Required for coaches',
    both: 'Required for the board and coaches',
    /** The read view's two facts. */
    forBoard: 'For the board',
    forCoaches: 'For coaches',
    required: 'Required',
  },

  privacy: {
    caption: 'The link families see on sign-up forms',
    none: 'No link yet',
    edit: 'Change the link',
  },

  birthdays: {
    title: 'When birthdays count from',
    caption: 'Who can play, by birth year',
    edit: 'Change when birthdays count from',
    noSports: 'No sports yet',
  },

  deletion: {
    title: (club: string) => `Delete ${club}`,
    caption: 'Ask us to delete the club and everything in it',
    answer: 'Nothing is deleted until you confirm by email',
  },

  /** The one lock line a reader without the pencil sees. */
  ownerChanges: 'Only the owner changes this.',
} as const;

/** The two-step row's answer: one fact (who it is required for), from the two switches. */
export function twoStepAnswer(board: boolean, coaches: boolean): string {
  const W = ORG_SETTINGS_WORDS.twoStep;
  return board && coaches ? W.both : board ? W.board : coaches ? W.coaches : W.notRequired;
}
