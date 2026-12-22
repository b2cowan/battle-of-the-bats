import type { HelpFaq, HelpSection } from './index';
import { resolveFaqId, resolveSectionId, resolveSubtopicId } from './index';
import { resolvePageFaqId } from './articles';

/**
 * HELP HIDDEN IN THE STORE APP (One app, Stage A2; owner 2026-12-14 walk call 1: "hide the buying instructions, keep the
 * plan facts"; plan docs/projects/active/ONE_APP_PLAN.md §8.3).
 *
 * A section, a sub-topic or a FAQ marked `hideInApp` (lib/help-content/index.ts) is cut out HERE, once, for the guide
 * (`components/help/HelpPageLayout.tsx`) and the "?" panel (`components/help/HelpDrawer.tsx`) alike — so a hidden article
 * leaves the contents list, its own page, the panel and search results TOGETHER, and there is never a blank page or a
 * dead link. A browser (`inApp` false) is handed the very same array back, untouched.
 *
 * ⚠ Ids are pinned BEFORE the cut, exactly as `held.ts` does: a section, sub-topic or FAQ without its own id is named by
 * its position, and removing one must not rename the rest (that would re-point a link that has nothing to do with it).
 * ⚠ `inApp` comes from `useInStoreApp()` (the phone decides, never the server), so the server's HTML is the browser's
 * form; whatever the server renders for a hidden section carries `data-store-hidden` so nothing flashes first.
 */

/** Every section, sub-topic and FAQ named by its own id or its position, so a cut that follows renames nothing.
 *  Idempotent: an id already pinned is kept, so the two cuts below can run one after the other. */
function pinIds(sections: HelpSection[]): HelpSection[] {
  return sections.map((section, i) => {
    const id = resolveSectionId(section, i);
    return {
      ...section,
      id,
      subtopics: section.subtopics?.map((topic, j) => ({ ...topic, id: resolveSubtopicId(id, topic, j) })),
      faqs: section.faqs?.map((faq, j) => ({ ...faq, id: resolveFaqId(id, faq, j) })),
    };
  });
}

export function sectionsForApp(sections: HelpSection[], inApp: boolean): HelpSection[] {
  if (!inApp) return sections;
  return pinIds(sections)
    .filter(section => !section.hideInApp)
    .map(section => ({
      ...section,
      subtopics: section.subtopics?.filter(topic => !topic.hideInApp),
      faqs: section.faqs?.filter(faq => !faq.hideInApp),
    }));
}

/**
 * HELP NOT OFFERED AT PHONE WIDTH (One app Track C, ruling P5, owner 2026-12-19: "a topic about a computer-only control is
 * not offered on a phone"; built C2-B). A section or sub-topic marked `computerOnly` (lib/help-content/index.ts) teaches a
 * control a phone does not have; at 900px and under it is cut here, with the same guarantees as the store app's cut above
 * (ids pinned first; the contents, its page, the "?" panel and search lose it together). `phone` comes from
 * `useIsPhoneNavAfterHydration()`, false on the server and through hydration; what the server draws for such a topic carries
 * `data-computer-only`, hidden at that width by the stylesheet before first paint. Runs after `sectionsForApp`.
 */
export function sectionsForWidth(sections: HelpSection[], phone: boolean): HelpSection[] {
  if (!phone) return sections;
  return pinIds(sections)
    .filter(section => !section.computerOnly)
    .map(section => ({ ...section, subtopics: section.subtopics?.filter(topic => !topic.computerOnly) }));
}

export function pageFaqsForApp(faqs: HelpFaq[], inApp: boolean): HelpFaq[] {
  if (!inApp) return faqs;
  return faqs
    .map((faq, i) => ({ ...faq, id: resolvePageFaqId(faq, i) }))
    .filter(faq => !faq.hideInApp);
}
