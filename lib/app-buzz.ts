/**
 * lib/app-buzz.ts — the light buzz in the store app once something a person did has TAKEN EFFECT (One app, Track C,
 * Session C2-C; ruled by the owner 2026-12-23, all four as recommended; brief
 * docs/projects/active/ONE_APP_C1_C2_BUILD_PROMPT.md "Session C2-C").
 *
 * ⚖ The rulings:
 *  1. WHERE: a save that worked, an approval, a check-in, a score entry, and an irreversible action once it has happened.
 *     Never on a tap itself, never on moving between screens. Call it only AFTER the server answered OK.
 *  2. WHICH BUZZ: the phone's own "confirm" feedback through the shell (`FlhqShell.buzz`, the app's own Android code),
 *     NOT the official haptics plugin, which drives the vibrator directly and ignores the phone's Touch feedback switch.
 *  3. Success only: a failure keeps its red line, no buzz.
 *  4. The phone's Touch feedback setting is the only off switch; there is no app setting.
 *
 * Where it fires: `PageNotice` on every good notice (its tone says it is a success, so ~48 screens need no call), and
 * `NoticePill` ONLY where the screen passes `buzz` (the pill carries failures too on some screens, unflagged, so it
 * cannot tell: /review 2026-12-23). Direct calls where a success shows no line: the gate's check-in board, the coach's
 * tryout check-in, the tournament registrations screen's organizer actions (a task returns `false` when nothing took
 * effect). NOT game-day attendance: the game console's standing "no sound or vibration" ban (Game-Day Mode, carried
 * from the practice run) holds until the owner rules otherwise. A new success that shows no good notice and should buzz
 * calls `buzzDone()` itself after the OK, or passes `buzz` to its pill.
 *
 * Does nothing in a browser, in an app build before 0.8 (no `buzz` on the shell), while the page is hidden, or when the
 * phone declines (Touch feedback off). The page bundles no Capacitor code: the shell's bridge puts its plugins on
 * `window.Capacitor.Plugins`, as alerts, files and Stripe already use (lib/native-push-client.ts).
 */
import { isAppShell } from './app-shell';

/** One press can reach two success paths in the same moment (a direct call and a notice line); they make one buzz.
 *  Short on purpose (/review 2026-12-23): two quick taps on different rows (the gate's Check in) each buzz. */
const ONE_PRESS_MS = 150;
let lastAt = 0;

type ShellPlugins = { FlhqShell?: { buzz?: () => Promise<unknown> } };

/** The light buzz: call after the server has answered OK. Safe to call anywhere; never throws. */
export function buzzDone(): void {
  if (typeof window === 'undefined' || !isAppShell()) return;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
  const shell = (window as unknown as { Capacitor?: { Plugins?: ShellPlugins } }).Capacitor?.Plugins?.FlhqShell;
  if (typeof shell?.buzz !== 'function') return;
  const now = Date.now();
  if (now - lastAt < ONE_PRESS_MS) return;
  lastAt = now;
  try {
    void Promise.resolve(shell.buzz()).catch(() => {});
  } catch {
    // A buzz is never worth an error on the page.
  }
}
