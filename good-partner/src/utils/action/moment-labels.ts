import { Copy } from "@/constants/copy";
import type { TodayPage } from "@/utils/sanity/types/pages";

/** The moment tag's words: the CMS todayPage field, else the local fallback.
 *  `||`, so an emptied field falls back too rather than drawing a blank. */
export function momentLabels(page: TodayPage | undefined) {
  const t = Copy.today.momentLabels;
  const c = page?.momentLabels;
  return {
    solo: c?.solo || t.solo,
    presence: c?.presence || t.presence,
    conversation: c?.conversation || t.conversation,
  };
}
