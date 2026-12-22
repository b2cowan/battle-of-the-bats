'use client'; // Drawn in the browser like the club and coach guides, so each guide is built once on the server. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import tournamentsHelp from '@/lib/help-content/tournaments';

export default function PlatformAdminTournamentsHelpPage() {
  return <HelpPageLayout {...tournamentsHelp} />;
}
