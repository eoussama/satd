import type { TPawnArgument } from "../enums/index.ts";

import { t } from "@satd/language";
import { EPawnArgument } from "../enums/index.ts";



/**
 * @description
 * What each value a script passes is called where something is said of it, in the words an editor has beside the field that sets it
 */
export const ARGUMENT_NAMES: Readonly<Record<TPawnArgument, string>> = {
  [EPawnArgument.X]: t("pawn.argument.positionX"),
  [EPawnArgument.Y]: t("pawn.argument.positionY"),
  [EPawnArgument.TEXT]: "text",
  [EPawnArgument.LETTER_WIDTH]: t("pawn.letterSizeX"),
  [EPawnArgument.LETTER_HEIGHT]: t("pawn.letterSizeY"),
  [EPawnArgument.TEXT_WIDTH]: t("pawn.textSizeX"),
  [EPawnArgument.TEXT_HEIGHT]: t("pawn.textSizeY"),
  [EPawnArgument.ALIGNMENT]: "alignment",
  [EPawnArgument.COLOR]: "color",
  [EPawnArgument.USE_BOX]: t("pawn.argument.useBox"),
  [EPawnArgument.BOX_COLOR]: t("pawn.argument.boxColor"),
  [EPawnArgument.SHADOW]: "shadow",
  [EPawnArgument.OUTLINE]: "outline",
  [EPawnArgument.BACKGROUND_COLOR]: t("pawn.argument.backgroundColor"),
  [EPawnArgument.FONT]: "font",
  [EPawnArgument.PROPORTIONAL]: "proportional",
  [EPawnArgument.SELECTABLE]: "selectable",
  [EPawnArgument.PREVIEW_MODEL]: t("pawn.argument.modelNumber"),
  [EPawnArgument.PREVIEW_ROTATION_X]: t("pawn.argument.rotationX"),
  [EPawnArgument.PREVIEW_ROTATION_Y]: t("pawn.argument.rotationY"),
  [EPawnArgument.PREVIEW_ROTATION_Z]: t("pawn.argument.rotationZ"),
  [EPawnArgument.PREVIEW_ZOOM]: "zoom",
  [EPawnArgument.VEHICLE_COLOR_1]: t("pawn.vehicleColor1"),
  [EPawnArgument.VEHICLE_COLOR_2]: t("pawn.vehicleColor2"),
};
