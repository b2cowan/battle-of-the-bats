'use client';

/** One event (Board Ready Stage 5, Part 1): a record page one level down, "← Events │ name". The gate is the layout's. */
import { use } from 'react';
import EventPage from '@/components/admin/kit/club/events/EventPage';

export default function EventRecordPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = use(params);
  return <EventPage key={eventId} eventId={eventId} />;
}
