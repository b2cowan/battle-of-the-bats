'use client';
/**
 * lib/leave-for-stripe.ts — THE one way the product sends a person to a page Stripe hosts (Checkout, a Connect sign-up,
 * the Express dashboard). One app, Android session 3 (2026-12-16; plan docs/projects/active/ONE_APP_PLAN.md §9).
 *
 * In a browser nothing changes: `leaveForStripe` is `location.assign`. The dashboard doors that open Stripe in a new tab
 * beside the page keep their own pre-opened tab in a browser; they ask `opensInSecureTab()` first and skip it in the app.
 *
 * Inside the store app Stripe never loads in the app's own web view (ruled 2026-12-12: the pay page opens in the phone's
 * secure in-app browser). The shell carries @capacitor/browser (a Chrome Custom Tab on Android, SFSafariViewController on
 * an iPhone); the page reaches it through `window.Capacitor.Plugins`, as alerts do (lib/native-push-client.ts). Stripe's
 * page then has its own address bar, the phone's wallet and saved cards, and none of the app's bridge (the shell no longer
 * lists checkout.stripe.com as a host its web view may load).
 *
 * The way back: every Stripe page here returns to our main address (`?paid=`, `?left=1`, the payouts return), which the app
 * claims as a verified link, so the app opens on that address and the tab closes. When the person closes the tab instead
 * (Back, the X) the page they left is checked again: `onBack`, or a reload, so it never sits on "Opening…". The check
 * waits a moment and is skipped once the page is already leaving, because a return link that arrives at the same time is
 * loading the right page and a reload would cancel it.
 *
 * tests/unit/leave-for-stripe-guard.test.ts fails a client file that sends a Stripe address anywhere else.
 */

import { isAppShell } from './app-shell';

interface PluginHandle { remove: () => Promise<void> }
interface BrowserPlugin {
  open(options: { url: string; toolbarColor?: string }): Promise<void>;
  addListener(event: 'browserFinished', cb: () => void): Promise<PluginHandle>;
}

function browserPlugin(): BrowserPlugin | null {
  if (typeof window === 'undefined') return null;
  const P = (window as unknown as { Capacitor?: { Plugins?: Record<string, unknown> } }).Capacitor?.Plugins;
  return (P?.Browser as BrowserPlugin | undefined) ?? null;
}

/** True inside the store app when its secure tab is there: a door must not pre-open a browser tab of its own. */
export function opensInSecureTab(): boolean {
  return isAppShell() && browserPlugin() !== null;
}

/** The page's own colour for the tab's bar, when it is a plain hex colour (the plugin takes nothing else). */
function toolbarColor(): string | undefined {
  const c = document.querySelector('meta[name="theme-color"]:not([media])')?.getAttribute('content')?.trim();
  return c && /^#[0-9a-f]{6}$/i.test(c) ? c : undefined;
}

/** How long after the tab closes the page is checked again (a return link arriving at the same time wins). */
export const RECHECK_AFTER_MS = 1200;

let pageLeaving = false;
let watchingUnload = false;

export interface LeaveOptions {
  /** Inside the app, when the person closes Stripe's tab without a return link: check again. Default: reload the page. */
  onBack?: () => void;
}

/** Send the person to a Stripe page: this tab in a browser, the phone's secure tab inside the app. */
export async function leaveForStripe(url: string, opts: LeaveOptions = {}): Promise<void> {
  const browser = isAppShell() ? browserPlugin() : null;
  if (!browser) {
    window.location.assign(url);
    return;
  }
  if (!watchingUnload) {
    watchingUnload = true;
    window.addEventListener('beforeunload', () => { pageLeaving = true; });
    window.addEventListener('pagehide', () => { pageLeaving = true; });
  }
  const handle = await browser.addListener('browserFinished', () => {
    void handle.remove();
    window.setTimeout(() => {
      if (pageLeaving) return;
      if (opts.onBack) opts.onBack();
      else window.location.reload();
    }, RECHECK_AFTER_MS);
  });
  try {
    await browser.open({ url, toolbarColor: toolbarColor() });
  } catch {
    void handle.remove();
    // The shell could not open its tab: the phone's own browser (the shell hands any other host to it), never the app's
    // own web view.
    window.open(url, '_blank');
  }
}
