import 'server-only';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import { cache } from 'react';
import { formatStoredDate } from './timezone';
import {
  isDoorDocument, isPublishedVersion, legalToday, pageVersionInForce, publishedFilePath, upcomingVersions,
  versionSpan, type LegalPageKey,
} from './legal-documents';
import { readDraftForPreview } from './legal-draft-preview';
import { legalPagePath } from './legal-paths';
import { legalPagesMode } from './legal-pages-switch';
import { LEGAL_TITLES, legalEarlierVersionLine, legalUpcomingLine } from './legal-words';
import { marketingMetadata } from './marketing-metadata';

/**
 * WHAT A LEGAL ROUTE SHOWS (GST/HST Stage 6 step 6.2, Chunk 2a). One decision, made once per request:
 *
 *   · off                       → null (the route answers "not found")
 *   · preview                   → the draft, filtered, under the Draft banner; no `[version]` page exists
 *   · published, no version     → the frozen file of `current`
 *   · published, a listed date  → that frozen file; the current one reads like the main page, an earlier one carries the
 *                                 earlier-version line (4b)
 *   · anything else             → null
 *
 * The Data Terms and the list (Board Ready 0a-5) have no preview, and "current" is `pageVersionInForce`: null until their first
 * text publishes, so both answer "not found" until then. A date newer than the one in force is served only as an UPCOMING version
 * at its own address (Session 3A2): "Takes effect {date}", and the page in force names it in one line. "Today" is the Toronto day,
 * asked on every request (the routes are dynamic), so a version takes over at midnight on its date with no release.
 *
 * `draft` is true ONLY when the text came from the draft file, so the banner cannot show on production.
 */
/** A line under the title that points at another version: its words and where its link goes. */
export type LegalVersionNote = { text: string; href: string };

export interface LegalPageData {
  markdown: string;
  draft: boolean;
  /** (4a), as text; null in the preview, whose date line is the blank-date mark. */
  effectiveText: string | null;
  /** "Takes effect {date}", as the date text, on an UPCOMING version's own address (Session 3A2); it replaces (4a). */
  takesEffectText: string | null;
  /** (4b), when the version is no longer current: its line and the current page's address. */
  earlier: LegalVersionNote | null;
  /** On the page in force, when a later version is registered: "A new version takes effect on {date}." and its address. */
  upcoming: LegalVersionNote | null;
  /** Earlier versions and the preview stay out of search results. */
  noindex: boolean;
}

const longDate = (ymd: string) => formatStoredDate(ymd, { longMonth: true });

export function loadLegalPage(
  doc: LegalPageKey, version?: string, env: Record<string, string | undefined> = process.env, today: string = legalToday(),
): LegalPageData | null {
  const mode = legalPagesMode(env);
  if (mode === 'off') return null;

  if (mode === 'preview') {
    if (version || !isDoorDocument(doc)) return null; // a version's own address exists only once it is published
    const markdown = readDraftForPreview(doc, env);
    return markdown === null ? null
      : { markdown, draft: true, effectiveText: null, takesEffectText: null, earlier: null, upcoming: null, noindex: true };
  }

  const current = pageVersionInForce(doc, today);
  if (!current) return null;
  const v = version ?? current;
  if (!isPublishedVersion(doc, v)) return null;
  // An UPCOMING version (Session 3A2) is served at its own address only; an earlier one needs its span.
  const upcoming = upcomingVersions(doc, today);
  const span = v < current ? versionSpan(doc, v) : null;
  if (v > current ? !upcoming.includes(v) : v < current && !span?.to) return null;

  const base = {
    markdown: readFileSync(path.join(process.cwd(), publishedFilePath(doc, v)), 'utf8'),
    draft: false, effectiveText: null, takesEffectText: null, earlier: null, upcoming: null, noindex: true,
  };
  if (v > current) return { ...base, takesEffectText: longDate(v) };
  if (v === current) {
    const next = upcoming[0];
    return {
      ...base, effectiveText: longDate(v), noindex: false,
      upcoming: next ? { text: legalUpcomingLine(longDate(next)), href: legalPagePath(doc, next) } : null,
    };
  }
  return { ...base, earlier: { text: legalEarlierVersionLine(longDate(span!.from), longDate(span!.to!)), href: legalPagePath(doc) } };
}

/**
 * `loadLegalPage` once per request: the route's `generateMetadata` and its body both ask, and each ask reads the file (and, in the
 * preview, filters the draft). `cache` dedupes within one render, so the switch is still read at request time.
 */
export const loadLegalPageOnce = cache((doc: LegalPageKey, version?: string) => loadLegalPage(doc, version));

/**
 * Title and address through the marketing helper; the preview and earlier versions are `noindex`. A "not found" answer carries no
 * title, description or address at all (Board Ready 0a-5): a page that is dark must not name itself in the tab or a link preview.
 */
export function legalPageMetadata(doc: LegalPageKey, version?: string): Metadata {
  const data = loadLegalPageOnce(doc, version);
  if (data === null) return { robots: { index: false, follow: false } };
  return marketingMetadata({
    title: LEGAL_TITLES[doc],
    path: legalPagePath(doc, version),
    noindex: data === null || data.noindex,
  });
}
