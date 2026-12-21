'use client'; // Load-bearing: the guide is drawn in the browser so the loading line can show. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import tournamentsHelp from '@/lib/help-content/tournaments';

export default function TournamentsHelpPage() {
  return <HelpPageLayout {...tournamentsHelp} />;
}
