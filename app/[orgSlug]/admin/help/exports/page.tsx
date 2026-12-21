'use client'; // Load-bearing: the guide is drawn in the browser so the loading line can show. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import exportsHelp from '@/lib/help-content/exports';

export default function ExportsHelpPage() {
  return <HelpPageLayout {...exportsHelp} />;
}
