'use client';
/**
 * ⚠ `'use client'` IS LOAD-BEARING on all the guide pages (owner 2026-12-21: More → Help sat on the old screen for
 * seconds). Drawn by the server, every opening re-sent the WHOLE guide as part of the reply (1.5 MB on the dev server),
 * and the loading line waits inside that same reply. Drawn here, the reply is small, `loading.tsx` shows at once, and
 * the guide arrives as a file the browser keeps. Pinned by tests/unit/help-open-feedback-guard.test.ts.
 */
import HelpPageLayout from '@/components/help/HelpPageLayout';
import coachesHelp from '@/lib/help-content/coaches';

export default function CoachesStandaloneHelpPage() {
  return <HelpPageLayout {...coachesHelp} />;
}
