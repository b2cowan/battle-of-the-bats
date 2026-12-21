'use client'; // Load-bearing: the guide is drawn in the browser so the loading line can show. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import accountingHelp from '@/lib/help-content/accounting';

export default function AccountingHelpPage() {
  return <HelpPageLayout {...accountingHelp} />;
}
