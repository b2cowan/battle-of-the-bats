'use client';

/** One event's sign-up questions (Board Ready Stage 5 Part 3 Session 3): "← Event │ Sign-up questions". The gate is the layout's. */
import { use } from 'react';
import EventQuestionsScreen from '@/components/admin/kit/club/events/EventQuestionsScreen';

export default function EventQuestionsPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = use(params);
  return <EventQuestionsScreen key={eventId} eventId={eventId} />;
}
