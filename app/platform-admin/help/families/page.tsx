'use client'; // Drawn in the browser like the club and coach guides, so each guide is built once on the server. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import familiesHelp from '@/lib/help-content/families';

export default function PlatformAdminFamiliesHelpPage() {
  return <HelpPageLayout {...familiesHelp} />;
}
