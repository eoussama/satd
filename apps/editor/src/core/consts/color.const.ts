import type { ISwatch } from "../types/color.type.ts";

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
  { title: "Text color of a new TextDraw", color: DEFAULT_TEXTDRAW.color },
  { title: "Box color of a new TextDraw", color: DEFAULT_TEXTDRAW.boxColor },
  { title: "Background color of a new TextDraw", color: DEFAULT_TEXTDRAW.backgroundColor },
  { title: "White, which leaves a picture untinted", color: 0xFFFFFFFF },
  { title: "Red of ~r~", color: 0xB4191DFF },
  { title: "Green of ~g~", color: 0x36682CFF },
  { title: "Blue of ~b~", color: 0x323C7FFF },
  { title: "Yellow of ~y~", color: 0xE2C063FF },
  { title: "Purple of ~p~", color: 0xA86EFCFF },
];
