import LoadingState from '@/components/shared/LoadingState';

/**
 * Help answers the tap (owner 2026-12-21: More → Help closed the menu and showed nothing until the whole guide had
 * arrived, so the button read as dead). The guide is a server pass that sends every topic, so without this boundary the
 * old page stays on screen for the whole wait; with it the portal's Help frame and this line show at once, and a menu
 * link can load them ahead (node_modules/next/dist/docs/01-app/02-guides/prefetching.md).
 * The same file sits beside all three guides: here, `[orgSlug]/coaches/help` and `[orgSlug]/admin/help`.
 */
export default function HelpLoading() {
  return <LoadingState label="Loading help…" />;
}
