'use client'; // Load-bearing: the guide is drawn in the browser so the loading line can show. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import houseLeagueHelp from '@/lib/help-content/house-league';

export default function HouseLeagueHelpPage() {
  return <HelpPageLayout {...houseLeagueHelp} />;
}
