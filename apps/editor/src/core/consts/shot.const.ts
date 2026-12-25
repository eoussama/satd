import type { TBackground } from "../enums/background.enum.ts";

import { EBackground } from "../enums/background.enum.ts";



/**
 * @description
 * What the option for the background says it is, by what the project shows behind its TextDraws
 */
export const BACKDROP_HINTS: Readonly<Record<TBackground, string>> = {
  [EBackground.BLACK]: "Black lies behind the TextDraws, as on the canvas.",
  [EBackground.COLOR]: "The color of the project lies behind the TextDraws, as on the canvas.",
  [EBackground.CHECKERBOARD]: "The checkerboard lies behind the TextDraws, as on the canvas.",
  [EBackground.PICTURE]: "Your picture lies behind the TextDraws, as on the canvas.",
};

/**
 * @description
 * What the option for the background says while it is off
 */
export const NO_BACKDROP_HINT = "Nothing lies behind the TextDraws, and the picture is see-through there.";
