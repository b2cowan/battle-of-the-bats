/**
 * lib/export/deliver-file.ts — THE one way the product hands a person a file it made in the page (a PDF, a spreadsheet,
 * a CSV, a calendar file, a picture, backup codes). One app, Android session 3 (2026-12-16; plan
 * docs/projects/active/ONE_APP_PLAN.md §9, A1 test F).
 *
 * In a browser nothing changes: a hidden link with `download` is clicked on a blob address, exactly as every export did
 * before this file existed.
 *
 * Inside the store app that link does nothing (Android's web view has no downloads of its own: A1, "a tap does nothing").
 * So the page writes the file to the app's own cache (@capacitor/filesystem; no permission, the cache is the app's) and opens
 * the phone's share sheet on it (@capacitor/share), where the person saves, sends or opens it (owner's answer 1,
 * 2026-12-16: the share sheet, which the iPhone uses too). The page reaches both through `window.Capacitor.Plugins`, as alerts
 * do (lib/native-push-client.ts); the page bundles no Capacitor code. Closing the sheet without choosing is not an error.
 *
 * Nothing fails silently: most callers do not wait for the file (the old downloads returned at once), so a file the app
 * could not write or share says so itself, in the phone's own message box.
 *
 * No 'use client': the CSV and spreadsheet builders that call this are imported by server routes too; everything here
 * that needs a page runs only when a file is handed over.
 *
 * tests/unit/deliver-file-guard.test.ts fails a client file that makes a blob download or calls jsPDF's own `.save(`.
 */

/** The one sentence the app shows when a file could not be handed over (words: /marketing, session 3). */
export const DELIVER_FILE_WORDS = {
  failed: 'That file couldn’t be opened on this phone. Try again.',
} as const;

import { isAppShell } from '../app-shell';

interface FilesystemPlugin {
  writeFile(o: { path: string; data: string; directory: 'CACHE'; recursive?: boolean }): Promise<{ uri: string }>;
}
interface SharePlugin {
  share(o: { title?: string; text?: string; url?: string; files?: string[]; dialogTitle?: string }): Promise<unknown>;
}

function nativeFilePlugins(): { fs: FilesystemPlugin; share: SharePlugin } | null {
  if (typeof window === 'undefined' || !isAppShell()) return null;
  const P = (window as unknown as { Capacitor?: { Plugins?: Record<string, unknown> } }).Capacitor?.Plugins;
  const fs = P?.Filesystem as FilesystemPlugin | undefined;
  const share = P?.Share as SharePlugin | undefined;
  return fs && share ? { fs, share } : null;
}

/** True inside the store app when it can hand over a file (the shell carries the file and share plugins). */
export function canDeliverFilesInApp(): boolean {
  return nativeFilePlugins() !== null;
}

/**
 * Inside the store app: share a LINK through the phone's share sheet (Android's web view has no `navigator.share`, so the
 * product's share buttons would fall back to copying). Null outside the app or on a shell without the plugin, so the
 * caller keeps its browser path.
 */
export async function shareLinkInApp(url: string, title: string, text: string): Promise<'shared' | 'idle' | null> {
  const native = nativeFilePlugins();
  if (!native) return null;
  try {
    await native.share.share({ url, title, text, dialogTitle: title });
    return 'shared';
  } catch {
    return 'idle';
  }
}

/** A name the phone's file system accepts: no folders, nothing Android or a share target trips on. */
export function safeFileName(name: string): string {
  const cleaned = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').replace(/^\.+/, '').trim();
  return cleaned.slice(0, 120) || 'file';
}

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  return btoa(binary);
}

/** Share was closed without a choice: Capacitor rejects with "Share canceled" (Android and iPhone). Not a failure. */
function isShareCancel(e: unknown): boolean {
  return /cancel/i.test(e instanceof Error ? e.message : String(e));
}

/**
 * Hand the person a file. Browser: the download, as before. App: the share sheet on a copy in the app's cache; a failure
 * is said in the phone's message box, so a caller that does not wait loses nothing.
 */
export async function deliverFile(blob: Blob, filename: string): Promise<void> {
  try {
    await handOver(blob, filename);
  } catch (e) {
    if (!nativeFilePlugins()) throw e; // a browser: as before
    window.alert(DELIVER_FILE_WORDS.failed);
  }
}

async function handOver(blob: Blob, filename: string): Promise<void> {
  const native = nativeFilePlugins();
  if (!native) {
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: filename, style: 'visibility:hidden' });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    // Freed a moment later, not at once: some browsers (Safari) start the download after the click returns.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const name = safeFileName(filename);
  // One folder per hand-over, so two files with the same name never meet and the share target reads the right one.
  const path = `handed/${Date.now().toString(36)}/${name}`;
  const { uri } = await native.fs.writeFile({ path, data: await blobToBase64(blob), directory: 'CACHE', recursive: true });
  try {
    await native.share.share({ title: name, files: [uri], dialogTitle: name });
  } catch (e) {
    if (!isShareCancel(e)) throw e;
  }
}
