'use client'; // Drawn in the browser like the club and coach guides, so each guide is built once on the server. Why: app/coaches/help/page.tsx
import HelpPageLayout from '@/components/help/HelpPageLayout';
import registrationsHelp from '@/lib/help-content/registrations';

export default function PlatformAdminRegistrationsHelpPage() {
  return <HelpPageLayout {...registrationsHelp} />;
}
