/**
 * lib/score-alerts-row.ts — WHAT THE "SCORE ALERTS" ROW ON ALL FOLLOWING SAYS (One app C3, ruling 8, 2026-12-23). The row
 * replaced the footnote "Score alerts are managed in Account · Notifications": it says what is on and opens Notification
 * settings, which is still the only place a switch is (the single-home rule). Pure, so the words are tested by value.
 */

/** The settings page, scrolled to its Followed teams card, with the way back to All following (lib/consumer-page-bar.ts). */
export const SCORE_ALERTS_HREF = `/account/notifications?focus=fan&back=${encodeURIComponent('/following')}`;

export interface ScoreAlertsState {
  gameAlerts: boolean;
  eventNews: boolean;
  /** The account's Pause switch: nothing is sent while it is on, whatever the two switches say. */
  paused: boolean;
  /** No event they follow a team in sends phone alerts (its plan has none), so a switch that is on sends nothing. */
  noneSend: boolean;
}

/** `state` null: it could not be read, so the row says what the settings are and claims nothing about them. */
export function scoreAlertsLine(signedIn: boolean, state: ScoreAlertsState | null): string {
  if (!signedIn) return 'Sign in to get them on this phone';
  if (!state) return 'Choose what you hear about';
  if (state.paused) return 'All notifications are paused';
  if (!state.gameAlerts && !state.eventNews) return 'Game alerts and event news are off';
  if (state.noneSend) return 'The events you follow don’t send phone alerts';
  if (state.gameAlerts && state.eventNews) return 'Game alerts and event news are on';
  return state.gameAlerts ? 'Game alerts are on, event news is off' : 'Event news is on, game alerts are off';
}
