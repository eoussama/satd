import type { TAxis } from "@satd/snap";

import { t } from "@satd/language";
import { EAxis } from "@satd/snap";



/**
 * @description
 * How far from the corner of the game's screen a guide can be, in canvas units: far beyond anything a screen is laid out with
 */
export const GUIDE_LIMIT = 9999;

/**
 * @description
 * How far from its line a guide is still taken, in CSS pixels
 */
export const GUIDE_REACH = 3;

/**
 * @description
 * How far from its line a guide is still taken by a finger, in CSS pixels
 */
export const GUIDE_TOUCH_REACH = 12;

/**
 * @description
 * How much of a TextDraw has to be free beside a guide that runs over it for the guide to be taken there, for each pixel of its reach.
 * Where less than that is left on both sides whoever presses there means the TextDraw.
 */
export const GUIDE_ROOM = 4;

/**
 * @description
 * How far past the edge of a ruler a finger still takes it, in CSS pixels
 */
export const RULER_TOUCH_SLACK = 8;

/**
 * @description
 * How opaque the band along a guide is that the pointer is over
 */
export const GUIDE_BAND_ALPHA = 0.35;

/**
 * @description
 * How far the number of a guide stands from the pointer that moves it, across and down, in CSS pixels
 */
export const GUIDE_LABEL_OFFSET = { x: 14, y: 14 } as const;

/**
 * @description
 * What is said beside the pointer of a guide that is gone once it is let go of there
 */
export const GUIDE_LOST = t("guide.letGoToDelete");

/**
 * @description
 * The levels of the command menu the place of a new guide is typed on, by the axis the guide is on
 */
export const GUIDE_LEVELS: Readonly<Record<TAxis, string>> = {
  [EAxis.X]: "guide.new-vertical",
  [EAxis.Y]: "guide.new-horizontal",
};
