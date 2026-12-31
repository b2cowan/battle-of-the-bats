import { redirect } from 'next/navigation';

/**
 * The Assistant coaches tab retired (Club seats Stage 5B, ask 3, owner 2026-12-30). A coach's invite is approved on its team's
 * Coaches page, and Teams opens with what waits ("Waiting on you"), so a bookmark or an old bell notice lands there.
 */
export default async function AssistantCoachesMoved({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  redirect(`/${encodeURIComponent(orgSlug)}/admin/rep-teams`);
}
