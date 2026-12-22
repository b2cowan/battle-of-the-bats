'use client'; // Drawn in the browser like the club and coach guides, so each guide is built once on the server. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import repTeamsHelp from '@/lib/help-content/rep-teams';

export default function PlatformAdminRepTeamsHelpPage() {
  return <HelpPageLayout {...repTeamsHelp} />;
}
