'use client'; // Drawn in the browser like the club and coach guides, so each guide is built once on the server. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import communicationsHelp from '@/lib/help-content/communications';

export default function PlatformAdminCommunicationsHelpPage() {
  return <HelpPageLayout {...communicationsHelp} />;
}
