/**
 * The app's one next step when there is nothing yet (One app C3, owner ruling 7, 2026-12-23): "Find a team to follow",
 * one main button (lime since 2026-12-24) with the search icon, opening Discover. Today, Schedule, Scores, Following and the signed-out
 * Notification settings all say it this way; the four wordings it replaced ("Find a team", "Browse tournaments",
 * "Browse tournaments →" and Scores' second Sign in button) are held out by tests/unit/one-app-c3a-words.test.ts.
 * The button itself is components/consumer/FindTeamButton.tsx.
 */
export const FIND_TEAM_TO_FOLLOW = { label: 'Find a team to follow', href: '/discover' } as const;
