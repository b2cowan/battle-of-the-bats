'use client';

import { useEffect, useRef, useState } from 'react';
import KitDialog from '@/components/shared/KitDialog';
import { InTheme } from '@/components/shared/CodeAgainProvider';
import { setAlertsScreenAsker, type AlertsScreen, type AlertsScreenAnswer } from '@/lib/native-push-client';
import { STORE_APP_ALERT_WORDS as W } from '@/lib/store-app-words';
import styles from './NativeAlertsWindow.module.css';

/**
 * THE STORE APP'S ALERT-PERMISSION SCREEN (One App, Android session 2; plan A2's "alert-permission screen"). Our own words
 * come first, Android's permission box second, so a person knows what they are agreeing to. Opened by
 * `enableNativeAlerts` (lib/native-push-client.ts) from a tap on an alerts switch, never at launch; two shapes:
 *   ask     — what the alerts are, that they are optional and can be stopped any time. Continue (then Android's box) or Not now.
 *   blocked — Android will not ask again after two refusals: say so and offer the phone's settings, never loop.
 * One line for a person who also installed FieldLogicHQ from their browser (they would get each alert twice).
 * The same question window every portal uses (KitDialog, `question`), worn in the theme of the screen it opened over.
 * Mounted once in the root layout; renders nothing until asked, and nothing at all outside the app.
 */
export default function NativeAlertsWindow() {
  const [screen, setScreen] = useState<AlertsScreen | null>(null);
  const answer = useRef<((a: AlertsScreenAnswer) => void) | null>(null);

  useEffect(() => {
    const ask = (s: AlertsScreen) => new Promise<AlertsScreenAnswer>(resolve => {
      answer.current?.('notNow'); // a second ask replaces the first
      answer.current = resolve;
      setScreen(s);
    });
    setAlertsScreenAsker(ask);
    return () => {
      setAlertsScreenAsker(null);
      answer.current?.('notNow');
      answer.current = null;
    };
  }, []);

  function done(a: AlertsScreenAnswer) {
    const resolve = answer.current;
    answer.current = null;
    setScreen(null);
    resolve?.(a);
  }

  if (!screen) return null;
  return (
    <InTheme>
      {screen === 'ask' ? (
        <KitDialog
          kind="question"
          title={W.askTitle}
          onClose={() => done('notNow')}
          footer={(
            <>
              <button type="button" className="btn btn-outline" onClick={() => done('notNow')}>{W.askNotNow}</button>
              <button type="button" className="btn btn-primary" onClick={() => done('continue')} data-autofocus="">{W.askContinue}</button>
            </>
          )}
        >
          <p>{W.askBody}</p>
          <p>{W.askGoogle}</p>
          <p className={styles.quiet}>{W.alsoInBrowser}</p>
        </KitDialog>
      ) : (
        <KitDialog
          kind="question"
          title={W.blockedTitle}
          onClose={() => done('notNow')}
          footer={(
            <>
              <button type="button" className="btn btn-outline" onClick={() => done('notNow')}>{W.askNotNow}</button>
              <button type="button" className="btn btn-primary" onClick={() => done('continue')} data-autofocus="">{W.openSettings}</button>
            </>
          )}
        >
          <p>{W.blockedBody}</p>
        </KitDialog>
      )}
    </InTheme>
  );
}
