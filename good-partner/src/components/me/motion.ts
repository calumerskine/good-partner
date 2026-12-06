// The Me tab's own motion numbers (11 §4.5). Shared tokens stay in `constants/motion.ts`. No timeline here has more
// than two cues, so there is no cue table: sheets are the kit's, Notices are F5's.
import { Motion } from "@/constants/motion";

/** The graph draws once per mount on arrival, this long after the camera lands (kept from the old region). */
export const ME_SPIDER_DELAY = Motion.stagger.base;
