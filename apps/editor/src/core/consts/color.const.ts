import type { ISwatch } from "../types/color.type.ts";

import { t } from "@satd/language";
import { DEFAULT_TEXTDRAW } from "@satd/model";



/**
 * @description
 * The color a picker starts from when the colors it edits differ: opaque white
 */
export const PICKER_START = 0xFFFFFFFF;

/**
 * @description
 * The colors a picker offers at a click: the game's own.
 * First the three a TextDraw starts with, and white, which leaves a sprite or a model preview untinted.
 * Then the colors of the tokens that color text, as the game draws them (docs/rendering/tokens.md).
 */
export const SWATCHES: ReadonlyArray<ISwatch> = [
  { title: t("color.textColorOfANewTextdraw"), color: DEFAULT_TEXTDRAW.color },
  { title: t("color.boxColorOfANewTextdraw"), color: DEFAULT_TEXTDRAW.boxColor },
  { title: t("color.backgroundColorOfANewTextdraw"), color: DEFAULT_TEXTDRAW.backgroundColor },
  { title: t("color.whiteWhichLeavesAPictureUntinted"), color: 0xFFFFFFFF },
  { title: t("color.redOfR"), color: 0xB4191DFF },
  { title: t("color.greenOfG"), color: 0x36682CFF },
  { title: t("color.blueOfB"), color: 0x323C7FFF },
  { title: t("color.yellowOfY"), color: 0xE2C063FF },
  { title: t("color.purpleOfP"), color: 0xA86EFCFF },
];
