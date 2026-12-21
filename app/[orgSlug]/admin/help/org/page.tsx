'use client'; // Load-bearing: the guide is drawn in the browser so the loading line can show. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import orgHelp from '@/lib/help-content/org';
import { withoutHeldHelp } from '@/lib/help-content/held';

export default function OrgHelpPage() {
  return <HelpPageLayout {...withoutHeldHelp(orgHelp)} />;
}
