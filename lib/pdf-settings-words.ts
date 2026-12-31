/** PDF settings' own words (Club seats Stage 5, Session 5B, asks 7 and 8, owner 2026-12-30). Pure and client-safe. */
export const PDF_SETTINGS_WORDS = {
  title: 'PDF settings',
  loading: 'Loading PDF settings…',
  loadFailed: 'We couldn’t load the PDF settings.',
  saveFailed: 'Couldn’t save this. Please try again.',
  preview: 'Preview PDF',
  previewing: 'Preparing…',
  previewFailed: 'The preview couldn’t be made. Please try again.',

  header: 'Header',
  headerSub: 'What the top of each PDF says',
  name: 'Name',
  nameHint: 'Left blank, your organization’s own name prints.',
  nameHintTeams: 'Left blank, your organization’s own name prints. A team’s own documents carry the team’s name instead.',
  secondLine: 'Second line',
  secondLineExample: 'For example: 2027 season',

  footer: 'Footer',
  footerSub: 'What the bottom of each page says',
  footerText: 'Footer text',
  footerExample: 'For example: yourclub.example',
  date: 'Date',
  dateHint: (today: string) => `“Exported: ${today}”`,
  pages: 'Page numbers',
  pagesHint: '“Page 1 of 3” on longer documents',
  /** The row's answer: the club's own line first, then what else the foot says. */
  footerAnswer: (p: { text: string | null; date: boolean; pages: boolean }) => {
    const rest = p.date && p.pages ? 'Date and page numbers' : p.date ? 'Date' : p.pages ? 'Page numbers' : null;
    if (p.text) return { main: p.text, sub: rest };
    return { main: rest ?? 'Nothing of yours', sub: null };
  },

  look: 'Colour and layout',
  lookSub: 'Table colour, page direction and spacing',
  colour: 'Table colour',
  colourHint: 'The top row of each table.',
  useClubColour: 'Use your organization’s colour',
  direction: 'Page direction',
  directionHint: 'For reports that fit either way. Schedules, results, rosters and brackets keep their own shape.',
  portrait: 'Portrait',
  landscape: 'Landscape',
  spacing: 'Spacing',
  readable: 'Readable',
  readableSub: 'More space, easier to scan',
  compact: 'Compact',
  compactSub: 'More rows on a page',
  lookAnswer: (orientation: 'portrait' | 'landscape', density: 'readable' | 'compact') =>
    `${orientation === 'landscape' ? 'Landscape' : 'Portrait'}, ${density}`,

  guardians: 'Guardian contacts',
  guardiansSub: 'On the coach’s Roster with contacts PDF',
  included: 'Included',
  leftOut: 'Left out',
  guardiansSwitch: 'Include guardian contacts',
  guardiansHint: 'Off: that PDF leaves out each guardian’s name, email and phone. It changes no other PDF.',

  // ── The line under the rows ──
  logoFromSite: 'Your logo comes from Public site.',
  logoNone: 'Add a logo in Public site and it prints at the top of every PDF. Until then your name prints alone.',
  logoNotOnPlan: 'Your name prints at the top of every PDF.',
  teamCrest: 'A team with its own crest prints that instead.',
  fileNames: (example: string) => `Files are named club, report, date: ${example}.`,

  // ── The free Tournament plan's note (not in the store app) ──
  freeTitle: 'Your own logo isn’t in the free plan',
  freeBody: 'You can set everything here. Upgrade to Tournament Plus to print your own logo at the top of your PDFs.',
  freeCta: 'View upgrade options',
} as const;
