'use client';

/**
 * People › one person (Board Ready Stage 3; drawing tabs 3 and 9). A RECORD page one level down: the bar names it
 * ("← People │ name", no tab row). The frame and the gate are the layout's.
 */
import { use } from 'react';
import PersonScreen from '@/components/admin/kit/club/people/PersonScreen';

export default function PeoplePersonPage({ params }: { params: Promise<{ personId: string }> }) {
  const { personId } = use(params);
  return <PersonScreen key={personId} personId={personId} />;
}
