'use client';
import { useSyncExternalStore } from 'react';
import { isAppShell } from '@/lib/app-shell';
/**
 * lib/device.ts — tiny browser device/standalone detection shared by the PWA
 * surfaces (FollowAlertsToggle, AlertsNudge, the install prompts). Every
 * "am I installed?" question goes through isStandalonePWA() (it also knows the
 * store app's marker, lib/app-shell.ts) — never a fresh display-mode test.
 */

/** True on iPhone/iPad/iPod (UA sniff — the only reliable signal for iOS Safari). */
export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}

/**
 * True on iPadOS 13+ with "Request Desktop Website" on (the default), where the UA
 * reads as macOS and isIOSDevice() misses it. Cross-checks touch points + the
 * iOS-Safari-only `standalone` property (undefined on real macOS) so a true Mac is
 * never matched. Used so iPad fans still get the "add to home screen" alerts
 * explainer instead of a dead push button (J6-048).
 */
export function isDesktopModeIPad(): boolean {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  return (
    /Macintosh/i.test(navigator.userAgent) &&
    navigator.maxTouchPoints > 1 &&
    typeof (window.navigator as { standalone?: boolean }).standalone !== 'undefined'
  );
}

/** iOS proper OR an iPad masquerading as desktop — the full "needs home-screen for push" set. */
export function isIOSLike(): boolean {
  return isIOSDevice() || isDesktopModeIPad();
}

/**
 * True when running as an installed app: the installed web app (display-mode standalone, or an iPhone home-screen
 * app) OR the store app (lib/app-shell.ts — the store app's web view is not "standalone" to the browser, so its
 * marker is the only way it is known). The ONE installed test: everything that asks "am I the app?" calls this.
 */
export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    isAppShell() ||
    (window.navigator as { standalone?: boolean }).standalone === true ||
    window.matchMedia?.('(display-mode: standalone)')?.matches === true
  );
}

function subscribeStandalone(change: () => void) {
  const media = window.matchMedia?.('(display-mode: standalone)');
  media?.addEventListener('change', change);
  return () => media?.removeEventListener('change', change);
}
const browserSnapshot = () => false;

/** No installed-app state in server HTML; also follows a display-mode change without a reload. */
export function useStandalonePWA(): boolean {
  return useSyncExternalStore(subscribeStandalone, isStandalonePWA, browserSnapshot);
}

/**
 * True on a phone or tablet — browser or installed app — and false on a computer.
 * The ONE handheld test: install eligibility builds on it, and the "turn on alerts
 * on this device" prompts gate on it (owner 2026-10-19: no device-alert prompts on
 * a desktop; a computer can still turn alerts on from Notification settings).
 */
export function isHandheldDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(pointer: coarse)')?.matches === true ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    isDesktopModeIPad()
  );
}

/**
 * True when a "Get the app" affordance makes sense: a phone/tablet BROWSER —
 * not desktop (nothing to install) and not the installed app itself. The ONE
 * definition of install eligibility (More-sheet row, and any future entry
 * point) so the gating rule can never drift between surfaces.
 */
export function isInstallEligibleBrowser(): boolean {
  if (isStandalonePWA()) return false;
  return isHandheldDevice();
}

const noSubscribe = () => () => {};

/** That answer for a "Download app" row: read after hydration, since the server cannot know. */
export function useInstallEligible(): boolean {
  return useSyncExternalStore(noSubscribe, isInstallEligibleBrowser, () => false);
}
