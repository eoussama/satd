import type { TBackground } from "../enums/background.enum.ts";
import type { TReach } from "../enums/reach.enum.ts";
import type { IChoice } from "../types/choice.type.ts";

import { EBackground } from "../enums/background.enum.ts";
import { EReach } from "../enums/reach.enum.ts";



/**
 * @description
 * What the option for the background says it is, by what the project shows behind its TextDraws
 */
export const BACKDROP_HINTS: Readonly<Record<TBackground, string>> = {
  [EBackground.BLACK]: "Black lies behind the TextDraws, as on the canvas.",
  [EBackground.WHITE]: "White lies behind the TextDraws, as on the canvas.",
  [EBackground.COLOR]: "The color of the project lies behind the TextDraws, as on the canvas.",
  [EBackground.CHECKERBOARD]: "The checkerboard lies behind the TextDraws, as on the canvas.",
  [EBackground.PICTURE]: "Your picture lies behind the TextDraws, as on the canvas.",
};

/**
 * @description
 * What the option for the background says while it is off
 */
export const NO_BACKDROP_HINT = "Nothing lies behind the TextDraws, and the picture is see-through there.";

/**
 * @description
 * What the option for the HUD says while it is on
 */
export const HUD_HINT = "What the game and SA-MP show is in the picture, as over the canvas.";

/**
 * @description
 * What the option for the HUD says while it is off
 */
export const NO_HUD_HINT = "What the game and SA-MP show over the canvas is left out.";

/**
 * @description
 * What of the screen a picture can be of
 */
export const AREA_CHOICES: ReadonlyArray<IChoice<TReach>> = [
  { value: EReach.ALL, label: "Screen", hint: "All of the game's screen." },
  { value: EReach.SELECTED, label: "Selection", hint: "What the selected TextDraws take of the screen, with whatever else is there." },
];
