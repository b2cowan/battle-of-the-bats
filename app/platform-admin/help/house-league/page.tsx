'use client'; // Drawn in the browser like the club and coach guides, so each guide is built once on the server. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import houseLeagueHelp from '@/lib/help-content/house-league';

export default function PlatformAdminHouseLeagueHelpPage() {
  return <HelpPageLayout {...houseLeagueHelp} />;
}
