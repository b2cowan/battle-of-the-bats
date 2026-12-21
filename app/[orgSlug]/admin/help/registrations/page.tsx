'use client'; // Load-bearing: the guide is drawn in the browser so the loading line can show. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import registrationsHelp from '@/lib/help-content/registrations';

export default function RegistrationsHelpPage() {
  return <HelpPageLayout {...registrationsHelp} />;
}
