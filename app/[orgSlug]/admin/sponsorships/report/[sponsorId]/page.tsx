'use client';

/**
 * Sponsorships › Report › one sponsor's page (Club Website Enhancements Stage 5, Session 5C; drawing tab 7, S12). A record
 * page under the Report tab ("← Report │ business"); the frame and the gate are the layout's.
 */
import { use } from 'react';
import SponsorReportScreen from '@/components/admin/kit/club/sponsorships/SponsorReportScreen';

export default function SponsorshipsSponsorReportPage({ params }: { params: Promise<{ sponsorId: string }> }) {
  const { sponsorId } = use(params);
  return <SponsorReportScreen key={sponsorId} sponsorId={sponsorId} />;
}
