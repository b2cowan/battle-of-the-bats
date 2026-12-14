'use client';

import { createContext, useContext } from 'react';
import type { HelpModuleKey } from '@/lib/help-content/registry';

/**
 * Lightweight context for the in-context help drawer.
 *
 * Kept in its own module — separate from HelpDrawerProvider — so that the "?"
 * HelpButton (rendered in every work-page header) can import the hook + types
 * WITHOUT pulling the drawer, the content registry, and all guide content into
 * the bundle of every page that shows a header. Only the provider (mounted once)
 * imports the drawer and therefore the content. The `HelpModuleKey` import below
 * is type-only and erased at compile time, so it adds no runtime weight here.
 */
export interface HelpRequest {
  /** Which help content module to read from. */
  module: HelpModuleKey;
  /** Section anchor id(s) this page maps to, shown in order. */
  sectionIds: string[];
  /** Sub-topic anchor id to open pre-expanded — set it when the page maps to a
   *  section with sub-topics, so the drawer opens on THIS page's answer instead
   *  of the section's first sub-topic. */
  subtopicId?: string;
  /** Label shown in the drawer header (defaults to the work-page name). */
  label?: string;
  /** Optional href to the full guide section for the "Open full guide" footer link. */
  fullGuideHref?: string;
  /** The "?" that opens this is not offered inside the store app (One app A2, owner 2026-12-14: Plan & billing's help is the
   *  buying walkthrough's door). Set by `lib/admin-page-help.ts`; read by `PageHelpDoor`, which draws the door with
   *  `data-store-hidden` so nothing flashes, and by `AdminPageHelpDoor`, which draws none once the phone knows it is the app. */
  hideInApp?: boolean;
}

export interface HelpDrawerContextValue {
  openHelp: (req: HelpRequest) => void;
  closeHelp: () => void;
}

// Safe no-op default so a HelpButton renders harmlessly even if it is somehow
// mounted outside a provider (it simply won't open anything).
export const HelpDrawerContext = createContext<HelpDrawerContextValue>({
  openHelp: () => {},
  closeHelp: () => {},
});

export function useHelpDrawer() {
  return useContext(HelpDrawerContext);
}
