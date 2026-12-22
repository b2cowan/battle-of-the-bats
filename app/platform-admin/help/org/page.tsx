'use client'; // Drawn in the browser like the club and coach guides, so each guide is built once on the server. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import orgHelp from '@/lib/help-content/org';
import { withoutHeldHelp } from '@/lib/help-content/held';

export default function PlatformAdminOrgHelpPage() {
  return <HelpPageLayout {...withoutHeldHelp(orgHelp)} />;
}
