import type { TBackground } from "../enums/background.enum.ts";
import type { TReach } from "../enums/reach.enum.ts";
import type { IChoice } from "../types/choice.type.ts";

import { t } from "@satd/language";
import { EBackground } from "../enums/background.enum.ts";
import { EReach } from "../enums/reach.enum.ts";



/**
 * @description
 * What the option for the background says it is, by what the project shows behind its TextDraws
 */
export const BACKDROP_HINTS: Readonly<Record<TBackground, string>> = {
  [EBackground.BLACK]: t("shot.blackLiesBehindTheTextdrawsAsOn"),
  [EBackground.WHITE]: t("shot.whiteLiesBehindTheTextdrawsAsOn"),
  [EBackground.COLOR]: t("shot.theColorOfTheProjectLiesBehind"),
  [EBackground.CHECKERBOARD]: t("shot.theCheckerboardLiesBehindTheTextdrawsAs"),
  [EBackground.PICTURE]: t("shot.thePictureLiesBehindTheTextdrawsAs"),
};

/**
 * @description
 * What the option for the background says while it is off
 */
export const NO_BACKDROP_HINT = t("shot.nothingLiesBehindTheTextdrawsAndThe");

/**
 * @description
 * What the option for the HUD says while it is on
 */
export const HUD_HINT = t("shot.whatTheGameAndSaMpShow");

/**
 * @description
 * What the option for the HUD says while it is off
 */
export const NO_HUD_HINT = t("shot.whatTheGameAndSaMpShow2");

/**
 * @description
 * What of the screen a picture can be of
 */
export const AREA_CHOICES: ReadonlyArray<IChoice<TReach>> = [
  { value: EReach.ALL, label: t("common.screen"), hint: t("shot.allOfTheGamesScreen") },
  { value: EReach.SELECTED, label: t("common.selection"), hint: t("shot.whatTheSelectedTextdrawsTakeOfThe") },
];
