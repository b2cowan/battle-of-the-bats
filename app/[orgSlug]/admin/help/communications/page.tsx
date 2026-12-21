'use client'; // Load-bearing: the guide is drawn in the browser so the loading line can show. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import communicationsHelp from '@/lib/help-content/communications';

export default function CommunicationsHelpPage() {
  return <HelpPageLayout {...communicationsHelp} />;
}
