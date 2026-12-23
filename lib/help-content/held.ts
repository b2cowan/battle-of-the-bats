import type { HelpPageContent } from './index';
import { resolveSectionId } from './index';
import { sponsorshipsOpen } from '../sponsorships-open';
import { eventsOpen } from '../events-open';
import { paidEventsOpen } from '../paid-events-open';
import { campsOpen } from '../camps-open';

/**
 * HELP FOR A HELD PLACE (owner 2026-11-22, lib/sponsorships-open.ts). The guide reads the same for everyone, so an article
 * about a place no customer can open is taken out of the content itself: the guide's menu, its search, and the "?" drawer
 * (which looks sections up through the registry) all lose it together. Flipping the switch brings it back untouched.
 * ⚠ The article's anchors (`#club-sponsorships`) stop resolving while it is held; the public-site article's one in-text
 * link to it is plain text until then.
 */
export const heldHelpSectionIds = (): readonly string[] => [
  ...(sponsorshipsOpen() ? [] : ['club-sponsorships']),
  // Board Ready Stage 5 (owner 2026-11-27, ask 7A): the Events article, held with the place until Part 3 (lib/events-open.ts).
  ...(eventsOpen() ? [] : ['club-events']),
  // Board Ready Stage 5 Part 4 Session 4B (owner 2026-12-03): the paid-events paragraphs, held with the paid-events switch until Session 5.
  ...(paidEventsOpen() ? [] : ['club-events-paid']),
  // Board Ready Stage 7 Session 2 (C18): camps and clinics, held with their own switch until Session 6 opens them on production.
  ...(campsOpen() ? [] : ['club-events-camps']),
  // Session 3: camp sign-ups, held by the same switch.
  ...(campsOpen() ? [] : ['club-events-camp-signups']),
  // Session 5: a camp's instructors and helpers, held by the same switch.
  ...(campsOpen() ? [] : ['club-events-camp-staff']),
  // Session 5, second half: a camp's money, refunds and receipts (Session 4's money), held by the same switch.
  ...(campsOpen() ? [] : ['club-events-camp-money']),
];

export function withoutHeldHelp(content: HelpPageContent): HelpPageContent {
  const held = heldHelpSectionIds();
  if (held.length === 0) return content;
  // Ids are pinned BEFORE the cut: a section without its own id is named by its position, and removing one must not rename the rest.
  const pinned = content.sections.map((s, i) => ({ ...s, id: resolveSectionId(s, i) }));
  return { ...content, sections: pinned.filter(s => !held.includes(s.id)) };
}
