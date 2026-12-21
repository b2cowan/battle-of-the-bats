'use client'; // Load-bearing: the guide is drawn in the browser so the loading line can show. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import familiesHelp from '@/lib/help-content/families';

export default function FamiliesHelpPage() {
  return <HelpPageLayout {...familiesHelp} />;
}
