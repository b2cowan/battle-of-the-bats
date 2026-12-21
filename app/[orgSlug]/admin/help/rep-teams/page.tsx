'use client'; // Load-bearing: the guide is drawn in the browser so the loading line can show. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import repTeamsHelp from '@/lib/help-content/rep-teams';

export default function RepTeamsHelpPage() {
  return <HelpPageLayout {...repTeamsHelp} />;
}
