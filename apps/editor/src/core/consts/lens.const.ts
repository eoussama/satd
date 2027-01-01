import type { TSampleKind } from "../enums/sample-kind.enum.ts";

import { t } from "@satd/language";
import { ESampleKind } from "../enums/sample-kind.enum.ts";



/*
 * What only the magnifier of the color picker asks for, which is loaded with it.
 */

/**
 * @description
 * How many pixels of the game's screen the magnifier of the color picker shows. There is one in the middle.
 */
export const LENS_PIXELS = { width: 11, height: 9 } as const;

/**
 * @description
 * How far the magnifier is from the pointer, across and down, and how far it is over a finger, which covers what is under it, in CSS pixels
 */
export const LENS_OFFSETS = { pointer: 16, finger: 40 } as const;

/**
 * @description
 * How many pixels of the game's screen an arrow key moves the color picker, and how many with Shift
 */
export const SAMPLE_STEPS = { small: 1, large: 10 } as const;

/**
 * @description
 * How near the edge of the view the color picker comes with the arrow keys before the canvas follows it, in CSS pixels
 */
export const SAMPLE_MARGIN = 24;

/**
 * @description
 * How large what shows where the arrow keys have the color picker is at least, in CSS pixels
 */
export const SAMPLE_MARK = 9;

/**
 * @description
 * What each thing is called that a color can be of, by its name: under the magnifier, and as it is said to a screen reader after the color
 */
export const SAMPLE_WORDS: Readonly<Record<TSampleKind, { readonly title: (name: string) => string; readonly said: (name: string) => string }>> = {
  [ESampleKind.TEXT]: { title: name => t("lens.textOfName", { name }), said: name => t("lens.textOfName2", { name }) },
  [ESampleKind.OUTLINE]: { title: name => t("lens.outlineOfName", { name }), said: name => t("lens.outlineOfName2", { name }) },
  [ESampleKind.SHADOW]: { title: name => t("lens.shadowOfName", { name }), said: name => t("lens.shadowOfName2", { name }) },
  [ESampleKind.BOX]: { title: name => t("lens.boxOfName", { name }), said: name => t("lens.boxOfName2", { name }) },
  [ESampleKind.PICTURE]: { title: name => t("lens.pictureOfName", { name }), said: name => t("lens.pictureOfName2", { name }) },
  [ESampleKind.MODEL]: { title: name => t("lens.modelOfName", { name }), said: name => t("lens.modelOfName2", { name }) },
  [ESampleKind.HUD]: { title: name => name, said: name => name },
  [ESampleKind.BACKGROUND]: { title: () => t("common.background"), said: () => "background" },
  [ESampleKind.NOTHING]: { title: () => t("lens.nothingHere"), said: () => t("lens.nothingHere2") },
};

/**
 * @description
 * What is said where the browser keeps what a picture shows to itself
 */
export const KEPT_MESSAGE = t("lens.thisBrowserIsSetToKeepSites");
